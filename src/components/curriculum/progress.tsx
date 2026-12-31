'use client';

import { useEffect } from 'react';
import { CheckCircle2, Circle, CircleDot } from 'lucide-react';
import { PASS_RATIO, islandProgressState, markRead, start, statusOf } from '@/lib/progress';
import { toneProps } from '@/lib/world/tones';
import { useProgress } from './use-progress';
import { LoadingGate } from './hydration-gate';
import styles from './curriculum.module.css';

const LABELS = { 'not-started': '未開始', 'in-progress': '進行中', completed: '已完成' } as const;
const ICONS = { 'not-started': Circle, 'in-progress': CircleDot, completed: CheckCircle2 } as const;

/** This learner's status of one lesson (Not Started / In Progress / Completed). */
export function ProgressBadge({ lessonId }: { lessonId: string }) {
  const { progress } = useProgress();
  const status = statusOf(progress.lessons[lessonId]);
  const Icon = ICONS[status];
  return <span className={styles.progressBadge} data-status={status}><Icon size={14} aria-hidden />{LABELS[status]}</span>;
}

/**
 * The completion panel of a complete lesson: opening the lesson starts it; it is completed once the learner confirms
 * reading it and passes the quiz. The rule is stated next to the button.
 */
export function LessonCompletion({ lessonId, quizTotal, island }: { lessonId: string; quizTotal: number; island: { id?: string; name: string; lessonIds: string[]; unopened: number } }) {
  const { progress, writable, update } = useProgress();
  const entry = progress.lessons[lessonId];
  useEffect(() => { update(p => start(p, lessonId, new Date().toISOString())); }, [lessonId, update]);
  const status = statusOf(entry);
  const needed = Math.ceil(quizTotal * PASS_RATIO);
  return <section className={styles.completion} aria-labelledby="completion-heading" data-status={status}>
    <h2 id="completion-heading">學習進度</h2>
    <p className={styles.completionStatus}><ProgressBadge lessonId={lessonId}/></p>
    <ul className={styles.criteria}>
      <li data-done={entry?.readAt ? 'true' : 'false'}>讀完本課內容{entry?.readAt ? '（已確認）' : ''}</li>
      <li data-done={entry?.quiz && entry.quiz.correct >= needed ? 'true' : 'false'}>觀念測驗答對至少 {needed}／{quizTotal} 題{entry?.quiz ? `（最佳 ${entry.quiz.correct}／${entry.quiz.total}）` : ''}</li>
    </ul>
    {!entry?.readAt && <LoadingGate><button type="button" className={styles.primaryButton} onClick={() => update(p => markRead(p, lessonId, new Date().toISOString()))}>我已讀完本課內容</button></LoadingGate>}
    {!writable && <p className={styles.muted}>此瀏覽器的進度由較新版本的網站儲存，這個頁面不會覆寫它。</p>}
    <IslandProgress name={island.name} lessonIds={island.lessonIds} unopened={island.unopened} tone={island.id}/>
    <p className={styles.muted}>進度只存在這個瀏覽器（localStorage），換裝置或清除網站資料後不會保留。程式練習目前沒有線上評測，不列入完成條件。</p>
  </section>;
}

/**
 * How many of an island's open lessons (`lessonIds`) this learner has completed. `unopened`: how many more the plan
 * approves that cannot be opened yet (unopenedCount in src/content/world/catalog.ts). Learning progress counts the open
 * lessons only, and the unopened ones are named beside it, so finishing what is open reads 「已完成所有目前開放的課程」
 * with the planned count; 「全部完成！」 (or `completeText`) only once nothing more is planned. `inline`: inside a
 * <summary>, which holds no paragraph.
 */
export function IslandProgress({ name, lessonIds, unopened = 0, completeText, inline = false, tone }: { /** The subject whose colours the bar takes (src/lib/world/tones.ts). */ tone?: string; name: string; lessonIds: string[]; unopened?: number; completeText?: string; inline?: boolean }) {
  const { progress } = useProgress();
  const open = lessonIds.length, done = lessonIds.filter(id => statusOf(progress.lessons[id]) === 'completed').length;
  const state = islandProgressState(done, open, unopened), Line = inline ? 'span' : 'p';
  if (state === 'none') return <Line className={styles.islandProgress} data-state={state}>
    <span>{name}：尚未開放課程</span>
    {unopened > 0 && <span className={styles.islandPlanned}>{unopened} 堂規劃中</span>}
  </Line>;
  return <Line {...toneProps(tone)} className={styles.islandProgress} data-state={state} data-complete={state === 'complete' ? 'true' : undefined}>
    <span>{name}：已完成 {done}／{open} 堂</span>
    <span className={styles.islandBar} aria-hidden><span style={{ width: `${done / open * 100}%` }}/></span>
    {state === 'complete' && <strong>{completeText ?? `${name}全部完成！`}</strong>}
    {state === 'open-complete' && <strong>已完成所有目前開放的課程</strong>}
    {state === 'open-complete' && <span className={styles.islandPlanned}>還有 {unopened} 堂規劃中，開放後再繼續</span>}
    {state === 'learning' && unopened > 0 && <span className={styles.islandPlanned}>目前開放 {open} 堂，另有 {unopened} 堂規劃中</span>}
  </Line>;
}
