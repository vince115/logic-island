'use client';

import dynamic from 'next/dynamic';
import { again, aloneWith, type OnItsWay } from '@/components/curriculum/part-alone';
import { usePressKept } from '@/components/curriculum/press-kept';
import styles from './terminal-lab.module.css';

/*
 * TERMINAL-LAZY: every tool lab is drawn by the same page (tool-lab-page.tsx), so the terminal lab imported directly put
 * the simulated shell in the bundle of every lab, and in what a lesson that links to a lab fetches ahead of time.
 */
export const TERMINAL_LAB_FAILED = '模擬終端機沒有載入成功（可能是網路中斷），這個頁面的說明與連結照常可以使用。';

/** What stands in the lab's place when its file did not arrive. */
export const TerminalLabFailed = () => <div className={styles.lab}><div role="alert" className={styles.panel}>
  <p>{TERMINAL_LAB_FAILED}</p>
  <div className={styles.actions}><button type="button" onClick={() => void again()}>重新整理頁面</button></div>
</div></div>;

/** What is pressed below it stays in its place when the lab, higher than this, arrives (press-kept.ts). */
function OnTheWay({ words, height }: OnItsWay) { usePressKept(); return <p role="status" className={styles.help} style={{ minHeight: height }}>{words}</p>; }

const alone = aloneWith({ Failed: TerminalLabFailed, OnTheWay });
export const TerminalLab = alone(dynamic(() => import('./terminal-lab').then(m => m.TerminalLab)), { words: '終端機正在載入…', height: 400 });
