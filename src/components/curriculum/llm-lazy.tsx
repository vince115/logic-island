'use client';

import dynamic from 'next/dynamic';
import { alone } from './part-boundary';
import './db-activities.module.css';
import './llm-explorer.module.css';

/*
 * LLM-LAZY: the language explorers are loaded by the lessons that show one. Six did at first, and every lesson downloaded them all.
 *
 * LLM-ENTRY: every lesson of the site carries this file, so there is one dynamic() here, whatever the number of explorers, as in ml-lazy.tsx.
 * Which one to load is decided behind it, in llm-entry.tsx, and what stands there meanwhile comes from the lesson (llm-lesson.tsx): a new
 * explorer goes into those two. tests/llm-lazy.test.ts keeps it so.
 * The style sheets are imported here, below part-boundary, in the order llm-explorer.tsx had them in: named by the explorers only, they would
 * come last, and win where the lesson's rules of the same weight had (KNOWN_ISSUES 「樣式表的先後」).
 */
export const LlmPart = alone(dynamic(() => import('./llm-entry').then(m => m.LlmPart)), props => props.note);
