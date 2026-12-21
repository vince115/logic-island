'use client';

import type { AgentExercise } from '@/lib/agent/lesson';
import type { RepeatsExplorer } from '@/lib/agent/repeats';
import type { RunExplorer } from '@/lib/agent/run';
import { AgentExerciseBox } from './agent-exercise';
import type { OnItsWay } from './part-alone';
import { RepeatsExplorerView } from './repeats-explorer';
import { RunExplorerView } from './run-explorer';

/*
 * AG-1: what agent-lazy.tsx loads. Only the lessons with an agent explorer get here, and they get all of the explorers: no dynamic() here, or
 * they would wait for one more round trip (llm-entry.tsx, LLM-ENTRY). A new kind goes here and into agent-lesson.tsx.
 */
export type AgentPartProps = { /** What stands in its place while its files are on their way. */ note: OnItsWay } & (
  | { kind: 'run'; explorer: RunExplorer } | { kind: 'repeats'; explorer: RepeatsExplorer }
  | { kind: 'exercise'; exercise: AgentExercise });

export function AgentPart(props: AgentPartProps) {
  switch (props.kind) {
    case 'run': return <RunExplorerView explorer={props.explorer}/>;
    case 'repeats': return <RepeatsExplorerView explorer={props.explorer}/>;
    case 'exercise': return <AgentExerciseBox exercise={props.exercise}/>;
  }
}
