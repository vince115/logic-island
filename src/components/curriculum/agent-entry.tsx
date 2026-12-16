'use client';

import dynamic from 'next/dynamic';
import type { AgentExercise } from '@/lib/agent/lesson';
import type { RepeatsExplorer } from '@/lib/agent/repeats';
import type { RunExplorer } from '@/lib/agent/run';
import { AgentExerciseBox } from './agent-exercise';

/*
 * AG-1: what agent-lazy.tsx loads. Only the lessons with an agent explorer get here. The exercise box, which every one of them has, comes with
 * this file; each kind of explorer is a file of its own, loaded by the lessons that have one. A new kind goes here.
 */
const RunExplorerView = dynamic(() => import('./run-explorer').then(m => m.RunExplorerView));
const RepeatsExplorerView = dynamic(() => import('./repeats-explorer').then(m => m.RepeatsExplorerView));

export type AgentPartProps = { run: RunExplorer } | { repeats: RepeatsExplorer } | { exercise: AgentExercise };
export function AgentPart(props: AgentPartProps) {
  if ('run' in props) return <RunExplorerView explorer={props.run}/>;
  if ('repeats' in props) return <RepeatsExplorerView explorer={props.repeats}/>;
  return <AgentExerciseBox exercise={props.exercise}/>;
}
