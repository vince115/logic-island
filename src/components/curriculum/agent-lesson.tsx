import type { LessonContent } from '@/content/curriculum/schema';
import { designFields, type AgentExercise } from '@/lib/agent/lesson';
import { AgentPart } from './agent-lazy';
import { Rich } from './rich';
import styles from './curriculum.module.css';

/*
 * AG-1: the agent-explorer capability's part of a lesson page, for both bodies (an agent-explorer lesson's activity body and a python-code
 * lesson's program body): the explorers by id, for the sections that show them, and the exercises.
 */
export function agentExamples(content: LessonContent): [string, React.ReactNode][] {
  const agents = content.agents;
  if (!agents) return [];
  return [...(agents.runs ?? []).map((x): [string, React.ReactNode] => [x.id, <AgentPart key={x.id} run={x}/>]), ...(agents.flows ?? []).map((x): [string, React.ReactNode] => [x.id, <AgentPart key={x.id} flow={x}/>]), ...(agents.memories ?? []).map((x): [string, React.ReactNode] => [x.id, <AgentPart key={x.id} memory={x}/>]), ...(agents.repeats ?? []).map((x): [string, React.ReactNode] => [x.id, <AgentPart key={x.id} repeats={x}/>]),
    ...(agents.calls ?? []).map((x): [string, React.ReactNode] => [x.id, <AgentPart key={x.id} calls={x}/>]), ...(agents.choices ?? []).map((x): [string, React.ReactNode] => [x.id, <AgentPart key={x.id} choice={x}/>])];
}

/** What the exercises check, said once above them. */
export const AGENT_EXERCISE_NOTICE = 'Agent 練習的答案由課內的示意資料當場算出（步驟、次數、token、機率），再和你的答案比對；數字容許題目說明的誤差。設計題會用你的設計實際跑一遍，做得到就通過，不必和參考解答相同。分類題依每一項的理由判斷。課程不呼叫任何真實模型或工具。';

export function AgentExerciseView({ exercise }: { exercise: AgentExercise }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <AgentPart exercise={exercise}/>
    <details className={styles.details}><summary>提示（{exercise.hints.length}）</summary><ul>{exercise.hints.map(h => <li key={h}><Rich text={h}/></li>)}</ul></details>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary>
      {exercise.kind === 'choice' ? <p>答案：<Rich text={exercise.options[exercise.answer]}/></p>
        : exercise.kind === 'classify' ? <ul>{exercise.items.map(i => <li key={i.id}><Rich text={i.text}/>：{exercise.categories[i.answer]}。<Rich text={i.why}/></li>)}</ul>
        : exercise.kind === 'design' ? <><p>一個可行的設計：</p><ul>{designFields(exercise.task).map(f => <li key={f.id}><Rich text={f.label}/>：<Rich text={f.options.find(o => o.value === exercise.answer[f.id])!.label}/></li>)}</ul></>
        : <ul>{exercise.blanks.map(b => <li key={b.id}><Rich text={b.label}/>：<code>{b.answer}</code></li>)}</ul>}
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}
