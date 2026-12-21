'use client';

import dynamic from 'next/dynamic';
import type { CallsExplorer } from '@/lib/agent/calls';
import type { AnyChoiceExplorer } from '@/lib/agent/choice';
import type { AgentExercise } from '@/lib/agent/lesson';
import type { AnyRunExplorer } from '@/lib/agent/loop';
import type { FlowExplorer } from '@/lib/agent/plan';
import type { MemoryExplorer } from '@/lib/agent/trim';
import type { RepeatsExplorer } from '@/lib/agent/repeats';
import { AgentExerciseBox } from './agent-exercise';

/*
 * AG-1: what agent-lazy.tsx loads. Only the lessons with an agent explorer get here. The exercise box, which every one of them has, comes with
 * this file; each kind of explorer is a file of its own, loaded by the lessons that have one. A new kind goes here.
 */
const RunExplorerView = dynamic(() => import('./run-explorer').then(m => m.RunExplorerView));
const LoopExplorerView = dynamic(() => import('./loop-explorer').then(m => m.LoopExplorerView));
const PlanExplorerView = dynamic(() => import('./plan-explorer').then(m => m.PlanExplorerView));
const StateGraphExplorerView = dynamic(() => import('./state-graph-explorer').then(m => m.StateGraphExplorerView));
const PatternExplorerView = dynamic(() => import('./pattern-explorer').then(m => m.PatternExplorerView));
const TrimExplorerView = dynamic(() => import('./trim-explorer').then(m => m.TrimExplorerView));
const StoreExplorerView = dynamic(() => import('./store-explorer').then(m => m.StoreExplorerView));
const RepeatsExplorerView = dynamic(() => import('./repeats-explorer').then(m => m.RepeatsExplorerView));
const CallsExplorerView = dynamic(() => import('./calls-explorer').then(m => m.CallsExplorerView));
const ChoicesExplorerView = dynamic(() => import('./choice-explorer').then(m => m.ChoicesExplorerView));

export type AgentPartProps = { run: AnyRunExplorer } | { flow: FlowExplorer } | { memory: MemoryExplorer } | { repeats: RepeatsExplorer } | { calls: CallsExplorer } | { choice: AnyChoiceExplorer } | { exercise: AgentExercise };
export function AgentPart(props: AgentPartProps) {
  if ('run' in props) return props.run.view === 'loop' ? <LoopExplorerView explorer={props.run}/> : <RunExplorerView explorer={props.run}/>;
  if ('memory' in props) return props.memory.view === 'store' ? <StoreExplorerView explorer={props.memory}/> : <TrimExplorerView explorer={props.memory}/>;
  if ('flow' in props) return props.flow.view === 'patterns' ? <PatternExplorerView explorer={props.flow}/> : props.flow.view === 'graph' ? <StateGraphExplorerView explorer={props.flow}/> : <PlanExplorerView explorer={props.flow}/>;
  if ('repeats' in props) return <RepeatsExplorerView explorer={props.repeats}/>;
  if ('calls' in props) return <CallsExplorerView explorer={props.calls}/>;
  if ('choice' in props) return <ChoicesExplorerView explorer={props.choice}/>;
  return <AgentExerciseBox exercise={props.exercise}/>;
}
