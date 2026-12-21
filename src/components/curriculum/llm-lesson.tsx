import type { LessonContent } from '@/content/curriculum/schema';
import { referenceAnswer, type LlmExercise } from '@/lib/llm/lesson';
import type { LlmPartProps } from './llm-entry';
import { LlmPart } from './llm-lazy';
import type { OnItsWay } from './part-alone';
import { Rich } from './rich';
import styles from './curriculum.module.css';

/*
 * LLM-0: the llm-explorer capability's part of a lesson page, for both bodies (an llm-explorer lesson's activity body
 * and a python-code lesson's program body): the explorers by id, for the sections that show them, and the exercises.
 */

/** What stands in the place of each kind while it is on its way (after a link). The heights are the least each kind has in any lesson, at any width. */
export const LLM_NOTES: Readonly<Record<LlmPartProps['kind'], OnItsWay>> = {
  token: { words: '斷詞探索器正在載入…', height: 860 }, sampling: { words: '取樣探索器正在載入…', height: 880 }, embedding: { words: '向量空間正在載入…', height: 1000 },
  decoder: { words: '解碼探索器正在載入…', height: 490 }, chat: { words: '對話探索器正在載入…', height: 470 }, call: { words: '呼叫探索器正在載入…', height: 890 },
  evals: { words: '提示比較正在載入…', height: 440 },
  context: { words: '上下文探索器正在載入…', height: 820 },
  structured: { words: '結構化輸出正在載入…', height: 680 }, tool: { words: '工具呼叫正在載入…', height: 900 },
  passage: { words: '檢索探索器正在載入…', height: 1040 }, nearest: { words: '鄰近圖正在載入…', height: 1440 },
  chunk: { words: '切塊探索器正在載入…', height: 1210 }, hybrid: { words: '混合檢索正在載入…', height: 860 },
  guard: { words: '護欄探索器正在載入…', height: 1380 }, preference: { words: '偏好探索器正在載入…', height: 1200 }, grade: { words: '評估探索器正在載入…', height: 1730 }, adapter: { words: '微調探索器正在載入…', height: 800 }, inference: { words: '推論探索器正在載入…', height: 1040 }, quantize: { words: '量化探索器正在載入…', height: 840 }, golden: { words: '評估儀表板正在載入…', height: 1430 }, distance: { words: '分布距離正在載入…', height: 1300 },
  exercise: { words: '練習正在載入…', height: 180 },
};

export function llmExamples(content: LessonContent): [string, React.ReactNode][] {
  const llm = content.llm;
  if (!llm) return [];
  return [
    ...(llm.tokenizers ?? []).map(x => [x.id, <LlmPart key={x.id} kind="token" note={LLM_NOTES.token} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.samplers ?? []).map(x => [x.id, <LlmPart key={x.id} kind="sampling" note={LLM_NOTES.sampling} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.embeddings ?? []).map(x => [x.id, <LlmPart key={x.id} kind="embedding" note={LLM_NOTES.embedding} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.decoders ?? []).map(x => [x.id, <LlmPart key={x.id} kind="decoder" note={LLM_NOTES.decoder} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.chats ?? []).map(x => [x.id, <LlmPart key={x.id} kind="chat" note={LLM_NOTES.chat} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.calls ?? []).map(x => [x.id, <LlmPart key={x.id} kind="call" note={LLM_NOTES.call} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.evals ?? []).map(x => [x.id, <LlmPart key={x.id} kind="evals" note={LLM_NOTES.evals} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.contexts ?? []).map(x => [x.id, <LlmPart key={x.id} kind="context" note={LLM_NOTES.context} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.structured ?? []).map(x => [x.id, <LlmPart key={x.id} kind="structured" note={LLM_NOTES.structured} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.tools ?? []).map(x => [x.id, <LlmPart key={x.id} kind="tool" note={LLM_NOTES.tool} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.passages ?? []).map(x => [x.id, <LlmPart key={x.id} kind="passage" note={LLM_NOTES.passage} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.graphs ?? []).map(x => [x.id, <LlmPart key={x.id} kind="nearest" note={LLM_NOTES.nearest} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.chunkings ?? []).map(x => [x.id, <LlmPart key={x.id} kind="chunk" note={LLM_NOTES.chunk} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.hybrids ?? []).map(x => [x.id, <LlmPart key={x.id} kind="hybrid" note={LLM_NOTES.hybrid} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.guards ?? []).map(x => [x.id, <LlmPart key={x.id} kind="guard" note={LLM_NOTES.guard} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.preferences ?? []).map(x => [x.id, <LlmPart key={x.id} kind="preference" note={LLM_NOTES.preference} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.grades ?? []).map(x => [x.id, <LlmPart key={x.id} kind="grade" note={LLM_NOTES.grade} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.distances ?? []).map(x => [x.id, <LlmPart key={x.id} kind="distance" note={LLM_NOTES.distance} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.adapters ?? []).map(x => [x.id, <LlmPart key={x.id} kind="adapter" note={LLM_NOTES.adapter} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.inferences ?? []).map(x => [x.id, <LlmPart key={x.id} kind="inference" note={LLM_NOTES.inference} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.quantizers ?? []).map(x => [x.id, <LlmPart key={x.id} kind="quantize" note={LLM_NOTES.quantize} explorer={x}/>] as [string, React.ReactNode]),
    ...(llm.goldens ?? []).map(x => [x.id, <LlmPart key={x.id} kind="golden" note={LLM_NOTES.golden} explorer={x}/>] as [string, React.ReactNode]),
  ];
}

/** What the exercise checks by value, said once above the exercises. */
export const LLM_EXERCISE_NOTICE = '探索練習的答案由課內的示意資料算出（例如斷詞、機率、相似度、用量），再和你的答案比對：數字容許題目說明的誤差，清單比對每一項。課程不呼叫任何真實模型或 API。';

export function LlmExerciseView({ exercise }: { exercise: LlmExercise }) {
  const reference = referenceAnswer(exercise);
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <LlmPart kind="exercise" note={LLM_NOTES.exercise} exercise={exercise}/>
    <details className={styles.details}><summary>提示（{exercise.hints.length}）</summary><ul>{exercise.hints.map(h => <li key={h}><Rich text={h}/></li>)}</ul></details>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary>
      {exercise.kind === 'choice' ? <p>答案：<Rich text={exercise.options[exercise.answer]}/></p>
        : <ul>{(exercise.kind === 'table' ? exercise.blanks : [exercise.blank]).map(b => <li key={b.id}><Rich text={b.label}/>：<code>{reference[exercise.kind === 'table' ? b.id : 'value']}</code></li>)}</ul>}
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}
