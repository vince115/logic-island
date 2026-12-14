'use client';

import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import base from './curriculum.module.css';

/* ENG-DL2, ENG-GEN2: a training in the reader's browser goes on a few milliseconds at a time, so the page stays usable. */
/** How often the page is drawn anew while it trains (ms). Measured at a 6× slower processor (DL2A_GRAPH_TRAINING_ENGINE.md). */
const REDRAW = 250, SLICE = 8;
export interface Run { done: boolean; go: (count: number) => void }
/** Runs trainings one after another. With reduced motion the page is drawn anew only when they stop or are paused. */
export function useRuns<T extends Run>(make: () => T[]) {
  // The trainings are kept as they are and go on in place; `draw` shows how far they have come. Their view has a key, so other choices start anew.
  const [runs] = useState(() => ({ list: make() })), [going, setGoing] = useState(false), [, draw] = useState(0), { list } = runs;
  useEffect(() => {
    if (!going) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let stop = false, timer: ReturnType<typeof setTimeout>, shown = performance.now();
    const slice = () => {
      if (stop) return;
      const end = performance.now() + SLICE;
      let next = list.find(t => !t.done);
      while (next && performance.now() < end) { next.go(1); if (next.done) next = list.find(t => !t.done); }
      if (!next) { draw(n => n + 1); setGoing(false); return; }
      if (!still && performance.now() - shown > REDRAW) { draw(n => n + 1); shown = performance.now(); }
      timer = setTimeout(slice, 0);
    };
    timer = setTimeout(slice, 0);
    return () => { stop = true; clearTimeout(timer); };
  }, [going, list]);
  return { list, going, setGoing, done: list.every(t => t.done) };
}
export const RunButtons = ({ going, setGoing, done, some }: { going: boolean; setGoing: (g: boolean) => void; done: boolean; some: boolean }) => <div className={base.vizControls}><button type="button" disabled={done} onClick={() => setGoing(!going)}>{going ? <Pause size={14} aria-hidden/> : <Play size={14} aria-hidden/>}{going ? '暫停' : done ? '訓練完了' : some ? '繼續訓練' : '開始訓練'}</button></div>;
