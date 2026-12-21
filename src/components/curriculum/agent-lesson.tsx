import type { LessonContent } from '@/content/curriculum/schema';
import { designFields, type AgentExercise } from '@/lib/agent/lesson';
import type { AgentPartProps } from './agent-entry';
import { AgentPart } from './agent-lazy';
import type { OnItsWay } from './part-alone';
import { Rich } from './rich';
import styles from './curriculum.module.css';

/*
 * AG-1: the agent-explorer capability's part of a lesson page, for both bodies (an agent-explorer lesson's activity body and a python-code
 * lesson's program body): the explorers by id, for the sections that show them, and the exercises.
 */
/** What stands in the place of each kind while it is on its way (after a link). The heights are the least each kind has in any lesson, at any width. */
export const AGENT_NOTES: Readonly<Record<AgentPartProps['kind'], OnItsWay>> = {
  run: { words: '執行過程正在載入…', height: 1080 }, loop: { words: '每一輪的經過正在載入…', height: 1000 }, plan: { words: '計畫與執行正在載入…', height: 1000 }, patterns: { words: '工作流程模式正在載入…', height: 1000 },
  graph: { words: '狀態圖正在載入…', height: 1000 }, trim: { words: '上下文正在載入…', height: 1000 }, store: { words: '長期記憶正在載入…', height: 1000 }, repeats: { words: '重複提問正在載入…', height: 640 },
  faults: { words: '工具失敗的經過正在載入…', height: 1000 },
  calls: { words: '工具呼叫正在載入…', height: 1000 }, choice: { words: '工具說明正在載入…', height: 600 }, rounds: { words: '多輪檢索正在載入…', height: 1000 },
  approval: { words: '人工審批正在載入…', height: 1000 },
  team: { words: '多 Agent 分工正在載入…', height: 1000 },
  gates: { words: '護欄檢查正在載入…', height: 1000 }, exposure: { words: '外來文字的路徑正在載入…', height: 1000 }, scope: { words: '沙箱與權限正在載入…', height: 1150 },
  trials: { words: '重複執行的結果正在載入…', height: 1000 }, benchmark: { words: '基準測試正在載入…', height: 1000 },
  cost: { words: '成本與延遲正在載入…', height: 1600 },
  trace: { words: '執行追蹤正在載入…', height: 1200 },
  exercise: { words: '練習正在載入…', height: 260 },
};

export function agentExamples(content: LessonContent): [string, React.ReactNode][] {
  const agents = content.agents;
  if (!agents) return [];
  return [
    ...(agents.runs ?? []).map(x => x.view === 'loop' ? <AgentPart key={x.id} kind="loop" note={AGENT_NOTES.loop} explorer={x}/> : <AgentPart key={x.id} kind="run" note={AGENT_NOTES.run} explorer={x}/>),
    ...(agents.flows ?? []).map(x => x.view === 'approval' ? <AgentPart key={x.id} kind="approval" note={AGENT_NOTES.approval} explorer={x}/> : x.view === 'plan' ? <AgentPart key={x.id} kind="plan" note={AGENT_NOTES.plan} explorer={x}/> : x.view === 'graph' ? <AgentPart key={x.id} kind="graph" note={AGENT_NOTES.graph} explorer={x}/> : <AgentPart key={x.id} kind="patterns" note={AGENT_NOTES.patterns} explorer={x}/>),
    ...(agents.memories ?? []).map(x => x.view === 'store' ? <AgentPart key={x.id} kind="store" note={AGENT_NOTES.store} explorer={x}/> : <AgentPart key={x.id} kind="trim" note={AGENT_NOTES.trim} explorer={x}/>),
    ...(agents.policies ?? []).map(x => x.view === 'gates' ? <AgentPart key={x.id} kind="gates" note={AGENT_NOTES.gates} explorer={x}/> : x.view === 'scope' ? <AgentPart key={x.id} kind="scope" note={AGENT_NOTES.scope} explorer={x}/> : <AgentPart key={x.id} kind="exposure" note={AGENT_NOTES.exposure} explorer={x}/>),
    ...(agents.repeats ?? []).map(x => <AgentPart key={x.id} kind="repeats" note={AGENT_NOTES.repeats} explorer={x}/>),
    ...(agents.faults ?? []).map(x => <AgentPart key={x.id} kind="faults" note={AGENT_NOTES.faults} explorer={x}/>),
    ...(agents.calls ?? []).map(x => <AgentPart key={x.id} kind="calls" note={AGENT_NOTES.calls} explorer={x}/>),
    ...(agents.rounds ?? []).map(x => <AgentPart key={x.id} kind="rounds" note={AGENT_NOTES.rounds} explorer={x}/>),
    ...(agents.choices ?? []).map(x => <AgentPart key={x.id} kind="choice" note={AGENT_NOTES.choice} explorer={x}/>),
    ...(agents.teams ?? []).map(x => <AgentPart key={x.id} kind="team" note={AGENT_NOTES.team} explorer={x}/>),
    ...(agents.trials ?? []).map(x => <AgentPart key={x.id} kind="trials" note={AGENT_NOTES.trials} explorer={x}/>),
    ...(agents.benchmarks ?? []).map(x => <AgentPart key={x.id} kind="benchmark" note={AGENT_NOTES.benchmark} explorer={x}/>),
    ...(agents.costs ?? []).map(x => <AgentPart key={x.id} kind="cost" note={AGENT_NOTES.cost} explorer={x}/>),
    ...(agents.traces ?? []).map(x => <AgentPart key={x.id} kind="trace" note={AGENT_NOTES.trace} explorer={x}/>),
  ].map(part => [String(part.key), part]);
}

/** What the exercises check, said once above them. */
export const AGENT_EXERCISE_NOTICE = 'Agent 練習的答案由課內的示意資料當場算出（步驟、次數、token、機率），再和你的答案比對；數字容許題目說明的誤差。設計題會用你的設計實際跑一遍，做得到就通過，不必和參考解答相同。分類題依每一項的理由判斷。課程不呼叫任何真實模型或工具。';

export function AgentExerciseView({ exercise }: { exercise: AgentExercise }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <AgentPart kind="exercise" note={AGENT_NOTES.exercise} exercise={exercise}/>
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
