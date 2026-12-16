'use client';

import dynamic from 'next/dynamic';
import { useEffect, type ComponentProps } from 'react';
import { linksMayGo, useLinksWait } from '@/components/nav/links-wait';
import { alone } from './part-boundary';

/*
 * TERMINAL-LAZY: like sql-lazy.tsx. Every lesson is the same route, so a console imported directly put the simulated
 * shell and everything it can run (577 KB compressed) in every lesson's bundle. A console is 500 px high (553 on a phone).
 *
 * TERMINAL-PREFETCH: until a console is there, or its file could not be had, the lessons in the sidebar are not fetched ahead.
 */
const Console = alone(dynamic(() => import('./terminal-lesson').then(({ TerminalExerciseBox: Box }) => function Console(props: ComponentProps<typeof Box>) {
  useEffect(linksMayGo, []);
  return <Box {...props}/>;
}, failure => { linksMayGo(); throw failure; })), { words: '終端機正在載入…', height: 499 });

export function TerminalExerciseBox(props: ComponentProps<typeof Console>) {
  useLinksWait();
  return <Console {...props}/>;
}
