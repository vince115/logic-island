'use client';

import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { withStatesPart } from '@/lib/webcode/states-frame';
import type { WebForcedState, WebStateTarget } from '@/lib/webcode/lesson';
import styles from './webcode-states.module.css';

/*
 * UI-0 (W17): the preview's state switcher, a chunk of its own that the preview (webcode-lesson.tsx LivePage) loads
 * (next/dynamic) only for a page or an exercise that lists `states`. It hands the preview the frame's states part
 * (states-frame.ts) before the frame is made, and posts the learner's choices to the frame: { kind: 'state', states },
 * one message per change, and once more to each new frame (a run, a reset) while a state is chosen. A choice is the
 * reader's view of the page, like the preview's width: it stays when the page is run again or reset.
 *
 * One radiogroup per listed element (its label), with native radio inputs (the arrow keys move between them):
 * 預設、滑過、鍵盤焦點、按下. Choosing one forces that state on the element's first match in the preview, as the check's
 * `state` step does, so a reader without a mouse (a phone) sees every state. It imports nothing of the lesson page (its
 * chunks stay as they were); only site tokens in its style sheet.
 */
const OPTIONS: [state: WebForcedState | '', text: string][] = [['', '預設'], ['hover', '滑過'], ['focus-visible', '鍵盤焦點'], ['active', '按下']];
/** What the preview hands the switcher: its frame and that frame's nonce, whether it has reported, and where the part goes. */
export interface StateSwitcherProps {
  targets: WebStateTarget[]; title: string; frame: RefObject<HTMLIFrameElement | null>; nonce: string; loaded: boolean;
  onPart: (support: { part: (harness: string) => string }) => void;
}
export function StateSwitcher({ targets, title, frame, nonce, loaded, onPart }: StateSwitcherProps) {
  const id = useId();
  const [chosen, setChosen] = useState<Record<string, WebForcedState>>({});
  // The frame that has been told a state (a new one has nothing forced, so nothing to clear).
  const told = useRef('');
  useEffect(() => { onPart({ part: withStatesPart }); }, [onPart]);
  useEffect(() => {
    if (!loaded || (!Object.keys(chosen).length && told.current !== nonce)) return;
    told.current = nonce;
    frame.current?.contentWindow?.postMessage({ li: nonce, kind: 'state', states: chosen }, '*');
  }, [loaded, chosen, nonce, frame]);
  function choose(selector: string, state: WebForcedState | '') {
    setChosen(now => {
      const next = { ...now };
      if (state) next[selector] = state; else delete next[selector];
      return next;
    });
  }
  return <div className={styles.states}>
    <p className={styles.note} id={`${id}-note`}>強制元素狀態（只改變預覽，像開發者工具的「強制狀態」；不影響檢查）</p>
    {targets.map((t, i) => <div key={t.selector} className={styles.group} role="radiogroup" aria-label={`${title}：${t.label}的狀態`} aria-describedby={`${id}-note`}>
      <span className={styles.name} aria-hidden>{t.label}</span>
      {OPTIONS.map(([state, text]) => <label key={state || 'default'} className={styles.option}>
        <input type="radio" name={`${id}-${i}`} value={state} checked={(chosen[t.selector] ?? '') === state} onChange={() => choose(t.selector, state)}/>{text}
      </label>)}
    </div>)}
  </div>;
}
