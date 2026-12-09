'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { ExplorerData } from '@/lib/case/supply';
import styles from './curriculum.module.css';

/*
 * MIS-4a CA10: the week-by-week supply explorer is loaded only where a worked supply example is shown (MIS10), in its own
 * chunk, like case-lazy.tsx does for the exercise board (MIS0 §7). The page around it is server-drawn and complete
 * without it: the run's tables are already on the page, and no exercise depends on the explorer (§5.4). So its loading
 * and failure lines say that, in its own words (never the exercise board's): while it loads, and when its chunk does not
 * load (the network dropped), with a reload button. `loading` also gives it its own Suspense boundary (as case-lazy.tsx).
 * This ships in the shared lesson chunk, so it stays this small (curriculum.module.css is already there).
 */
type Props = { data: ExplorerData; title: string };
export const SupplyExplorerFailed: ComponentType<Props> = () => <div role="alert" className={styles.vizControls}>
  <p>逐週探索器沒有載入成功（可能是網路中斷）。上方的表格已列出這個範例的完整結果。</p>
  <button type="button" className={styles.secondaryButton} onClick={() => window.location.reload()}>重新整理頁面</button></div>;
export const SupplyExplorerLoading = () => <p className={styles.muted}>逐週探索器正在載入…上方的表格已列出這個範例的完整結果。</p>;
export const SupplyExplorer = dynamic<Props>(() => import('./supply-explorer').then(m => m.SupplyExplorer, () => SupplyExplorerFailed),
  { loading: SupplyExplorerLoading });
