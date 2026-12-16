'use client';

import dynamic from 'next/dynamic';
import { alone } from './part-boundary';
import './db-activities.module.css';
import './llm-explorer.module.css';

/*
 * LLM-LAZY: like devops-lazy.tsx. Six lessons have a language explorer, and every lesson downloaded them all. They are one file now, loaded by
 * the lessons that show one (tests/llm-lazy.test.ts); a new explorer gets a file and a line of its own here.
 * The style sheets are imported here, below part-boundary, in the order llm-explorer.tsx had them in: named by the explorers only, they would
 * come last, and win where the lesson's rules of the same weight had (KNOWN_ISSUES 「樣式表的先後」).
 * The heights are the least each kind has in any lesson, at any width.
 */
export const TokenExplorerView = alone(dynamic(() => import('./llm-explorer').then(m => m.TokenExplorerView)), { words: '斷詞探索器正在載入…', height: 860 });
export const SamplingExplorerView = alone(dynamic(() => import('./llm-explorer').then(m => m.SamplingExplorerView)), { words: '取樣探索器正在載入…', height: 880 });
export const EmbeddingSpaceView = alone(dynamic(() => import('./llm-explorer').then(m => m.EmbeddingSpaceView)), { words: '向量空間正在載入…', height: 1000 });
export const DecoderExplorerView = alone(dynamic(() => import('./decoder-explorer').then(m => m.DecoderExplorerView)), { words: '解碼探索器正在載入…', height: 490 });
export const ChatExplorerView = alone(dynamic(() => import('./chat-explorer').then(m => m.ChatExplorerView)), { words: '對話探索器正在載入…', height: 470 });
export const CallExplorerView = alone(dynamic(() => import('./call-explorer').then(m => m.CallExplorerView)), { words: '呼叫探索器正在載入…', height: 890 });
export const LlmExerciseBox = alone(dynamic(() => import('./llm-explorer').then(m => m.LlmExerciseBox)), { words: '練習正在載入…', height: 180 });
