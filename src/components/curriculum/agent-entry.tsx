'use client';

import type { ApprovalExplorer } from '@/lib/agent/approval';
import type { CallsExplorer } from '@/lib/agent/calls';
import type { FaultsExplorer } from '@/lib/agent/faults';
import type { CostExplorer } from '@/lib/agent/cost';
import type { AnyChoiceExplorer } from '@/lib/agent/choice';
import type { ExposureExplorer } from '@/lib/agent/exposure';
import type { GatesExplorer } from '@/lib/agent/gates';
import type { ScopeExplorer } from '@/lib/agent/scope';
import type { GraphExplorer } from '@/lib/agent/graph';
import type { AgentExercise } from '@/lib/agent/lesson';
import type { LoopExplorer } from '@/lib/agent/loop';
import type { PatternExplorer } from '@/lib/agent/patterns';
import type { PlanExplorer } from '@/lib/agent/plan';
import type { RepeatsExplorer } from '@/lib/agent/repeats';
import type { RoundsExplorer } from '@/lib/agent/rounds';
import type { CompareExplorer } from '@/lib/agent/run';
import type { StoreExplorer } from '@/lib/agent/store';
import type { BenchExplorer } from '@/lib/agent/benchmark';
import type { TeamExplorer } from '@/lib/agent/team';
import type { TraceExplorer } from '@/lib/agent/trace';
import type { TrialsExplorer } from '@/lib/agent/trials';
import type { TrimExplorer } from '@/lib/agent/trim';
import { AgentExerciseBox } from './agent-exercise';
import { BenchmarkExplorerView } from './benchmark-explorer';
import { ApprovalExplorerView } from './approval-explorer';
import { CallsExplorerView } from './calls-explorer';
import { ChoicesExplorerView } from './choice-explorer';
import { ExposureExplorerView } from './exposure-explorer';
import { GatesExplorerView } from './gates-explorer';
import { FaultsExplorerView } from './faults-explorer';
import { CostExplorerView } from './cost-explorer';
import { LoopExplorerView } from './loop-explorer';
import type { OnItsWay } from './part-alone';
import { PatternExplorerView } from './pattern-explorer';
import { PlanExplorerView } from './plan-explorer';
import { RepeatsExplorerView } from './repeats-explorer';
import { RoundsExplorerView } from './rounds-explorer';
import { ScopeExplorerView } from './scope-explorer';
import { RunExplorerView } from './run-explorer';
import { StateGraphExplorerView } from './state-graph-explorer';
import { StoreExplorerView } from './store-explorer';
import { TeamExplorerView } from './team-explorer';
import { TraceExplorerView } from './trace-explorer';
import { TrialsExplorerView } from './trials-explorer';
import { TrimExplorerView } from './trim-explorer';

/*
 * AG-1: what agent-lazy.tsx loads. Only the lessons with an agent explorer get here, and they get all of the explorers: no dynamic() here, or
 * they would wait for one more round trip (llm-entry.tsx, LLM-ENTRY). A new kind goes here and into agent-lesson.tsx.
 */
export type AgentPartProps = { /** What stands in its place while its files are on their way. */ note: OnItsWay } & (
  | { kind: 'run'; explorer: CompareExplorer } | { kind: 'loop'; explorer: LoopExplorer } | { kind: 'plan'; explorer: PlanExplorer } | { kind: 'patterns'; explorer: PatternExplorer }
  | { kind: 'graph'; explorer: GraphExplorer } | { kind: 'trim'; explorer: TrimExplorer } | { kind: 'store'; explorer: StoreExplorer } | { kind: 'repeats'; explorer: RepeatsExplorer }
  | { kind: 'team'; explorer: TeamExplorer }
  | { kind: 'trials'; explorer: TrialsExplorer } | { kind: 'benchmark'; explorer: BenchExplorer }
  | { kind: 'approval'; explorer: ApprovalExplorer }
  | { kind: 'gates'; explorer: GatesExplorer } | { kind: 'exposure'; explorer: ExposureExplorer } | { kind: 'scope'; explorer: ScopeExplorer }
  | { kind: 'faults'; explorer: FaultsExplorer }
  | { kind: 'cost'; explorer: CostExplorer } | { kind: 'trace'; explorer: TraceExplorer }
  | { kind: 'calls'; explorer: CallsExplorer } | { kind: 'choice'; explorer: AnyChoiceExplorer } | { kind: 'rounds'; explorer: RoundsExplorer } | { kind: 'exercise'; exercise: AgentExercise });

export function AgentPart(props: AgentPartProps) {
  switch (props.kind) {
    case 'run': return <RunExplorerView explorer={props.explorer}/>;
    case 'loop': return <LoopExplorerView explorer={props.explorer}/>;
    case 'plan': return <PlanExplorerView explorer={props.explorer}/>;
    case 'patterns': return <PatternExplorerView explorer={props.explorer}/>;
    case 'graph': return <StateGraphExplorerView explorer={props.explorer}/>;
    case 'trim': return <TrimExplorerView explorer={props.explorer}/>;
    case 'store': return <StoreExplorerView explorer={props.explorer}/>;
    case 'repeats': return <RepeatsExplorerView explorer={props.explorer}/>;
    case 'faults': return <FaultsExplorerView explorer={props.explorer}/>;
    case 'calls': return <CallsExplorerView explorer={props.explorer}/>;
    case 'choice': return <ChoicesExplorerView explorer={props.explorer}/>;
    case 'rounds': return <RoundsExplorerView explorer={props.explorer}/>;
    case 'approval': return <ApprovalExplorerView explorer={props.explorer}/>;
    case 'team': return <TeamExplorerView explorer={props.explorer}/>;
    case 'gates': return <GatesExplorerView explorer={props.explorer}/>;
    case 'exposure': return <ExposureExplorerView explorer={props.explorer}/>;
    case 'scope': return <ScopeExplorerView explorer={props.explorer}/>;
    case 'trials': return <TrialsExplorerView explorer={props.explorer}/>;
    case 'benchmark': return <BenchmarkExplorerView explorer={props.explorer}/>;
    case 'cost': return <CostExplorerView explorer={props.explorer}/>;
    case 'trace': return <TraceExplorerView explorer={props.explorer}/>;
    case 'exercise': return <AgentExerciseBox exercise={props.exercise}/>;
  }
}
