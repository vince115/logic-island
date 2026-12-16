'use client';

import dynamic from 'next/dynamic';
import type { ServiceExplorer } from '@/lib/llm/call';
import type { ContextExplorer } from '@/lib/llm/context';
import type { EvalExplorer } from '@/lib/llm/evals';
import type { DecoderExplorer, EmbeddingExplorer, LlmExercise, SamplingExplorer, TokenizerExplorer } from '@/lib/llm/lesson';
import type { ChatExplorer } from '@/lib/llm/prompt';
import { EmbeddingSpaceView, LlmExerciseBox, SamplingExplorerView, TokenExplorerView } from './llm-explorer';
import type { OnItsWay } from './part-alone';

/*
 * LLM-ENTRY: what llm-lazy.tsx loads. Only the lessons with a language explorer get here. The exercise box, which every one of them has,
 * and the first three explorers are one file, which comes with this one; each kind after them is a file of its own, loaded by the lessons
 * that have one, once this file is there.
 */
const DecoderExplorerView = dynamic(() => import('./decoder-explorer').then(m => m.DecoderExplorerView));
const ChatExplorerView = dynamic(() => import('./chat-explorer').then(m => m.ChatExplorerView));
const CallExplorerView = dynamic(() => import('./call-explorer').then(m => m.CallExplorerView));
const EvalsExplorerView = dynamic(() => import('./evals-explorer').then(m => m.EvalsExplorerView));
const ContextExplorerView = dynamic(() => import('./context-explorer').then(m => m.ContextExplorerView));

export type LlmPartProps = { /** What stands in its place while its files are on their way. */ note: OnItsWay } & (
  | { kind: 'token'; explorer: TokenizerExplorer } | { kind: 'sampling'; explorer: SamplingExplorer } | { kind: 'embedding'; explorer: EmbeddingExplorer }
  | { kind: 'decoder'; explorer: DecoderExplorer } | { kind: 'chat'; explorer: ChatExplorer } | { kind: 'call'; explorer: ServiceExplorer }
  | { kind: 'evals'; explorer: EvalExplorer }
  | { kind: 'context'; explorer: ContextExplorer }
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
    case 'exercise': return <LlmExerciseBox exercise={props.exercise}/>;
  }
}
