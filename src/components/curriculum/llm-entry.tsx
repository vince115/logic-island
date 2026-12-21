'use client';

import type { AdapterExplorer } from '@/lib/llm/adapter';
import type { ServiceExplorer } from '@/lib/llm/call';
import type { ChunkExplorer } from '@/lib/llm/chunking';
import type { ContextExplorer } from '@/lib/llm/context';
import type { EvalExplorer } from '@/lib/llm/evals';
import type { DecoderExplorer, EmbeddingExplorer, LlmExercise, SamplingExplorer, TokenizerExplorer } from '@/lib/llm/lesson';
import type { GuardExplorer } from '@/lib/llm/guard';
import type { HybridExplorer } from '@/lib/llm/hybrid';
import type { GradeExplorer } from '@/lib/llm/scores';
import type { DistanceExplorer } from '@/lib/llm/distance';
import type { ChatExplorer } from '@/lib/llm/prompt';
import type { StructuredExplorer } from '@/lib/llm/structured';
import type { NearestExplorer } from '@/lib/llm/graph-search';
import type { InferenceExplorer } from '@/lib/llm/inference';
import type { QuantizeExplorer } from '@/lib/llm/quantize';
import type { GoldenExplorer } from '@/lib/llm/golden';
import type { RagExplorer } from '@/lib/llm/retrieval';
import type { ToolExplorer } from '@/lib/llm/tool';
import type { PreferenceExplorer } from '@/lib/llm/preference';
import { AdapterExplorerView } from './adapter-explorer';
import { InferenceExplorerView } from './inference-explorer';
import { QuantizeExplorerView } from './quantize-explorer';
import { GoldenExplorerView } from './golden-explorer';
import { CallExplorerView } from './call-explorer';
import { ChatExplorerView } from './chat-explorer';
import { ChunkExplorerView } from './chunk-explorer';
import { ContextExplorerView } from './context-explorer';
import { DecoderExplorerView } from './decoder-explorer';
import { EvalsExplorerView } from './evals-explorer';
import { DistanceExplorerView } from './distance-explorer';
import { GradeExplorerView } from './grade-explorer';
import { GuardExplorerView } from './guard-explorer';
import { HybridExplorerView } from './hybrid-explorer';
import { EmbeddingSpaceView, LlmExerciseBox, SamplingExplorerView, TokenExplorerView } from './llm-explorer';
import type { OnItsWay } from './part-alone';
import { StructuredExplorerView } from './structured-explorer';
import { NearestExplorerView } from './nearest-explorer';
import { PassageExplorerView } from './passage-explorer';
import { PreferenceExplorerView } from './preference-explorer';
import { ToolExplorerView } from './tool-explorer';

/*
 * LLM-ENTRY: what llm-lazy.tsx loads. Only the lessons with a language explorer get here, and they get all of the explorers: no dynamic()
 * here. The first version had one for each kind from the decoder on. A page's HTML asks for this file and what it imports, but not for what
 * its dynamic() calls load, so those lessons waited for one more round trip: 0.2 to 0.3 s on a slow network (TESTING_STATUS, LLM-ENTRY).
 */

export type LlmPartProps = { /** What stands in its place while its files are on their way. */ note: OnItsWay } & (
  | { kind: 'token'; explorer: TokenizerExplorer } | { kind: 'sampling'; explorer: SamplingExplorer } | { kind: 'embedding'; explorer: EmbeddingExplorer }
  | { kind: 'decoder'; explorer: DecoderExplorer } | { kind: 'chat'; explorer: ChatExplorer } | { kind: 'call'; explorer: ServiceExplorer }
  | { kind: 'evals'; explorer: EvalExplorer }
  | { kind: 'context'; explorer: ContextExplorer } | { kind: 'structured'; explorer: StructuredExplorer } | { kind: 'tool'; explorer: ToolExplorer }
  | { kind: 'passage'; explorer: RagExplorer } | { kind: 'nearest'; explorer: NearestExplorer }
  | { kind: 'chunk'; explorer: ChunkExplorer } | { kind: 'hybrid'; explorer: HybridExplorer }
  | { kind: 'guard'; explorer: GuardExplorer } | { kind: 'preference'; explorer: PreferenceExplorer } | { kind: 'grade'; explorer: GradeExplorer }
  | { kind: 'distance'; explorer: DistanceExplorer }
  | { kind: 'adapter'; explorer: AdapterExplorer }
  | { kind: 'inference'; explorer: InferenceExplorer }
  | { kind: 'quantize'; explorer: QuantizeExplorer }
  | { kind: 'golden'; explorer: GoldenExplorer }
  | { kind: 'exercise'; exercise: LlmExercise });

export function LlmPart(props: LlmPartProps) {
  switch (props.kind) {
    case 'token': return <TokenExplorerView explorer={props.explorer}/>;
    case 'sampling': return <SamplingExplorerView explorer={props.explorer}/>;
    case 'embedding': return <EmbeddingSpaceView explorer={props.explorer}/>;
    case 'decoder': return <DecoderExplorerView explorer={props.explorer}/>;
    case 'chat': return <ChatExplorerView explorer={props.explorer}/>;
    case 'call': return <CallExplorerView explorer={props.explorer}/>;
    case 'evals': return <EvalsExplorerView explorer={props.explorer}/>;
    case 'context': return <ContextExplorerView explorer={props.explorer}/>;
    case 'structured': return <StructuredExplorerView explorer={props.explorer}/>;
    case 'tool': return <ToolExplorerView explorer={props.explorer}/>;
    case 'passage': return <PassageExplorerView explorer={props.explorer}/>;
    case 'nearest': return <NearestExplorerView explorer={props.explorer}/>;
    case 'chunk': return <ChunkExplorerView explorer={props.explorer}/>;
    case 'hybrid': return <HybridExplorerView explorer={props.explorer}/>;
    case 'guard': return <GuardExplorerView explorer={props.explorer}/>;
    case 'preference': return <PreferenceExplorerView explorer={props.explorer}/>;
    case 'grade': return <GradeExplorerView explorer={props.explorer}/>;
    case 'distance': return <DistanceExplorerView explorer={props.explorer}/>;
    case 'adapter': return <AdapterExplorerView explorer={props.explorer}/>;
    case 'inference': return <InferenceExplorerView explorer={props.explorer}/>;
    case 'quantize': return <QuantizeExplorerView explorer={props.explorer}/>;
    case 'golden': return <GoldenExplorerView explorer={props.explorer}/>;
    case 'exercise': return <LlmExerciseBox exercise={props.exercise}/>;
  }
}
