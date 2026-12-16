'use client';

import dynamic from 'next/dynamic';
import { alone } from './part-boundary';
import './db-activities.module.css';
import './llm-explorer.module.css';

/*
 * AG-1: the agent explorers and their exercise box (with the engines under src/lib/agent) are loaded only by the lessons that show them. Every
 * lesson of the site carries this file, so there is one dynamic() here, whatever the number of explorers: which one to load is decided behind
 * it, in agent-entry.tsx. tests/agent-lazy.test.ts keeps it so. The style sheets are the language explorers', named here in llm-lazy.tsx's order.
 */
export const AgentPart = alone(dynamic(() => import('./agent-entry').then(m => m.AgentPart)), { words: '互動區正在載入…', height: 180 });
