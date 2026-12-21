'use client';

import dynamic from 'next/dynamic';
import './devops-explorer.module.css';
import { alone } from './part-boundary';

/*
 * P0: like terminal-lazy.tsx. Eleven lessons have a part of the devops-explorer, one to three kinds of explorer each, and
 * every lesson downloaded all of it. Now each kind is a file of its own (tests/devops-lazy.test.ts). They are named here one by one,
 * not behind one entry as ml-lazy.tsx does for its forty: the page's HTML then preloads the ones it shows, with their style sheet.
 * The style sheet is imported here, above part-boundary, for its place before curriculum.module.css: named by the explorers only, it came
 * last, and won where the lesson's rules of the same weight had (KNOWN_ISSUES 「樣式表的先後」). Every lesson has it in the shared file either way.
 * The heights are the least each kind has in any lesson, at any width.
 */
export const DeploymentHistoryView = alone(dynamic(() => import('./deployment-history').then(m => m.DeploymentHistoryView)), { words: '部署紀錄正在載入…', height: 860 });
export const RolloutSimulatorView = alone(dynamic(() => import('./rollout-simulator').then(m => m.RolloutSimulatorView)), { words: '部署模擬正在載入…', height: 1270 });
export const MonitoringDashboardView = alone(dynamic(() => import('./dashboard-view').then(m => m.MonitoringDashboardView)), { words: '監控儀表板正在載入…', height: 1610 });
export const LogViewer = alone(dynamic(() => import('./log-viewer').then(m => m.LogViewer)), { words: '日誌檢視正在載入…', height: 2930 });
export const TracesExplorerView = alone(dynamic(() => import('./trace-view').then(m => m.TracesExplorerView)), { words: '追蹤檢視正在載入…', height: 2160 });
export const SloExplorerView = alone(dynamic(() => import('./slo-view').then(m => m.SloExplorerView)), { words: 'SLO 圖表正在載入…', height: 1940 });
export const ScalingSimulatorView = alone(dynamic(() => import('./scaling-simulator').then(m => m.ScalingSimulatorView)), { words: '擴展模擬正在載入…', height: 1400 });
export const PipelineRunsView = alone(dynamic(() => import('./pipeline-runs').then(m => m.PipelineRunsView)), { words: '管線紀錄正在載入…', height: 460 });
export const RetrainingTimelineView = alone(dynamic(() => import('./retraining-timeline').then(m => m.RetrainingTimelineView)), { words: '再訓練的時間軸正在載入…', height: 1300 });
export const DriftView = alone(dynamic(() => import('./drift-view').then(m => m.DriftView)), { words: '漂移圖表正在載入…', height: 1300 });
export const DevopsExerciseBox = alone(dynamic(() => import('./devops-exercise').then(m => m.DevopsExerciseBox)), { words: '練習正在載入…', height: 180 });
/** The same box with D8's checks, for a lesson with a scaling (OPS08): the others do not download them. */
export const ScalingExerciseBox = alone(dynamic(() => import('./scaling-exercise').then(m => m.ScalingExerciseBox)), { words: '練習正在載入…', height: 180 });
/** With D7's over the days, for an exercise about a retraining (OPS12). */
export const RetrainExerciseBox = alone(dynamic(() => import('./retrain-exercise').then(m => m.RetrainExerciseBox)), { words: '練習正在載入…', height: 180 });
/** With D9's, for an exercise about a drift (OPS14). */
export const DriftExerciseBox = alone(dynamic(() => import('./drift-exercise').then(m => m.DriftExerciseBox)), { words: '練習正在載入…', height: 180 });
/** And with D7's, for an exercise about a pipeline (OPS09). */
export const PipelineExerciseBox = alone(dynamic(() => import('./pipeline-exercise').then(m => m.PipelineExerciseBox)), { words: '練習正在載入…', height: 180 });
