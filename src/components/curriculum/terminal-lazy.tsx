'use client';

import dynamic from 'next/dynamic';
import { alone } from './part-boundary';

/*
 * TERMINAL-LAZY: like sql-lazy.tsx. Every lesson is the same route, so a console imported directly put the simulated
 * shell and everything it can run (577 KB compressed) in every lesson's bundle. A console is 500 px high (553 on a phone).
 */
export const TerminalExerciseBox = alone(dynamic(() => import('./terminal-lesson').then(m => m.TerminalExerciseBox)), { words: '終端機正在載入…', height: 499 });
