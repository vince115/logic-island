import type { LessonContent } from '@/content/curriculum/schema';
import { blanksOf, correctOption, devopsQueryValue, formatDevopsValue, outcomeText, simulateMissed, simulatePlan } from '@/lib/devops/check';
import { strategyText } from '@/lib/devops/rollout';
import type { DevopsExercise, DevopsLessonContent } from '@/lib/devops/types';
import { alertConstraintTexts, dashboardById } from '@/lib/devops/dashboard-check';
import { conditionText } from '@/lib/devops/alerts';
import { evaluateOn, seriesOf } from '@/lib/devops/dashboard';
import { evaluateRedact, redactAnswer } from '@/lib/devops/logs-check';
import { policyText } from '@/lib/devops/sampling';
import { sampleForTask, samplingConstraintTexts } from '@/lib/devops/sampling-check';
import { burnConditionText, evaluateBurn } from '@/lib/devops/burn';
import { inMinutes, sloById } from '@/lib/devops/slo-check';
import { pipelineById, pipelineChecks, promotionText, tryPromotion } from '@/lib/devops/pipeline-check';
import { driftById, driftChecks, evaluateDrift, ruleText as driftRuleText } from '@/lib/devops/drift-check';
import { outcomeOf, planText as retrainText, retrainChecks, retrainingById, simulateRetraining } from '@/lib/devops/retrain-check';
import { ruleText, scalingChecks, simulateDays } from '@/lib/devops/scaling-check';
import { DeploymentHistoryView, DevopsExerciseBox, DriftExerciseBox, DriftView, LogViewer, MonitoringDashboardView, PipelineExerciseBox, PipelineRunsView, RetrainExerciseBox, RetrainingTimelineView, RolloutSimulatorView, ScalingExerciseBox, ScalingSimulatorView, SloExplorerView, TracesExplorerView } from './devops-lazy';
import { DriftCase } from './drift-case';
import { Rich } from './rich';
import styles from './curriculum.module.css';

/*
 * CICD-0: the devops-explorer capability's part of a lesson page: the histories, rollouts, dashboards, logs, traces and SLOs by id, for the sections that
 * show them, and the exercises, whose reference answers are computed here from the lesson's data.
 */

/** The checks of every stage: this page is drawn on the server, so nobody downloads them for it. */
const CHECKS = { ...scalingChecks, ...pipelineChecks, ...retrainChecks, ...driftChecks };

export function devopsExamples(content: LessonContent): [string, React.ReactNode][] {
  const devops = content.devops;
  if (!devops) return [];
  return [
    ...(devops.histories ?? []).map(x => [x.id, <DeploymentHistoryView key={x.id} explorer={x}/>] as [string, React.ReactNode]),
    ...(devops.rollouts ?? []).map(x => [x.id, <RolloutSimulatorView key={x.id} explorer={x}/>] as [string, React.ReactNode]),
    ...(devops.dashboards ?? []).map(x => [x.id, <MonitoringDashboardView key={x.id} explorer={x}/>] as [string, React.ReactNode]),
    ...(devops.logs ?? []).map(x => [x.id, <LogViewer key={x.id} explorer={x}/>] as [string, React.ReactNode]),
    ...(devops.traces ?? []).map(x => [x.id, <TracesExplorerView key={x.id} explorer={x} content={devops}/>] as [string, React.ReactNode]),
    ...(devops.slos ?? []).map(x => [x.id, <SloExplorerView key={x.id} explorer={x}/>] as [string, React.ReactNode]),
    ...(devops.scalings ?? []).map(x => [x.id, <ScalingSimulatorView key={x.id} explorer={x}/>] as [string, React.ReactNode]),
    ...(devops.pipelines ?? []).map(x => [x.id, <PipelineRunsView key={x.id} explorer={x}/>] as [string, React.ReactNode]),
    ...(devops.retrainings ?? []).map(x => [x.id, <RetrainingTimelineView key={x.id} explorer={x}/>] as [string, React.ReactNode]),
    ...(devops.drifts ?? []).map(x => [x.id, x.brief ? <DriftCase key={x.id} explorer={x}/> : <DriftView key={x.id} explorer={x}/>] as [string, React.ReactNode]),
  ];
}

/** What the exercises check, said once above them. */
export const DEVOPS_EXERCISE_NOTICE = 'DevOps 練習的答案由課內的示意資料算出（部署紀錄的 DORA 指標、逐分鐘的部署模擬、儀表板的告警評估），再和你的答案比對：數字要完全相同，時間一律以分鐘計；部署規劃題與告警規則題會用你的設定重新模擬或評估一次，再檢查題目的條件。課程不連線到任何真實的服務或平台。';
/** D4: the notice of a lesson with logs (lessons without logs keep DEVOPS_EXERCISE_NOTICE word for word). */
export const DEVOPS_LOGS_NOTICE = 'DevOps 練習的答案由課內的示意資料算出（部署紀錄的 DORA 指標、逐分鐘的部署模擬、儀表板的告警評估、日誌的篩選與關聯），再和你的答案比對：數字要完全相同；部署與告警的時間以分鐘計，日誌的時間寫成「分:秒」或秒數；部署規劃題與告警規則題會用你的設定重新模擬或評估一次，再檢查題目的條件；遮蔽題會把你的規則套用到課程的日誌，再檢查該隱藏的值都看不到、該保留的值都還在。課程不連線到任何真實的服務或平台。';
/** D5: the notice of a lesson with traces (lessons without them keep the notices above word for word). */
export const DEVOPS_TRACES_NOTICE = 'DevOps 練習的答案由課內的示意資料算出（儀表板的告警評估、日誌的篩選與關聯、追蹤的時間、自身時間與關鍵路徑、取樣與基數），再和你的答案比對：數字要完全相同；告警的時間以分鐘計，日誌的時間寫成「分:秒」或秒數，追蹤的時間以毫秒計；告警規則題與取樣規劃題會用你的設定重新評估或取樣一次，再檢查題目的條件。課程不連線到任何真實的服務或平台。';
/** D6: the notice of a lesson with SLOs (lessons without them keep the notices above word for word). */
export const DEVOPS_SLO_NOTICE = 'DevOps 練習的答案由課內的示意資料算出（儀表板的告警評估、SLI 與錯誤預算、消耗率與消耗率告警、SLA 的補償），再和你的答案比對：數字要完全相同，照題目的小數位數填；時間以分鐘計（時段的開始），消耗率填倍數（例如 14.4）；告警規則題與消耗率告警題會用你的設定重新評估一次，再檢查題目的條件。課程不連線到任何真實的服務或平台。';
/** D8: the notice of a lesson with a scaling (OPS08). */
export const DEVOPS_SCALING_NOTICE = '這些練習的答案由課內的模擬算出（逐分鐘的流量、佇列與擴展），再和你的答案比對：數字要完全相同，時間以分鐘計；設計題會用你的設定把每一天重新模擬一次。全部是模擬值，不是任何服務的量測。';
/** D7: the notice of a lesson with a pipeline (OPS09). */
export const DEVOPS_PIPELINE_NOTICE = '這些練習的答案由課內的示意資料算出（哪些階段重跑、模型的來源、同一份題目的評估），再和你的答案比對：數字要完全相同，時間以分鐘計；設計題會用你的規則逐一判斷每個挑戰者。全部是模擬值，不是任何服務的紀錄。';
/** OPS11: of a pipeline without a promotion rule to write: where a change stops, and after how long. */
export const DEVOPS_DELIVERY_NOTICE = '這些練習的答案由課內的示意資料算出（每次執行停在哪個階段、花了幾分鐘），再和你的答案比對：數字要完全相同，時間以分鐘計。全部是模擬值，不是任何服務的紀錄。';
/** OPS12: the notice of a lesson with a retraining: the days are simulated. */
export const DEVOPS_RETRAIN_NOTICE = '這些練習的答案由課內的示意資料算出（每天有沒有新資料、觸發了沒有、正式環境的分數），再和你的答案比對：數字要完全相同；設計題會用你的計畫把每個學期重新模擬一次。全部是模擬值，不是任何服務的紀錄。';
/** OPS14: the notice of a lesson with a drift: weeks, distances and scores. */
export const DEVOPS_DRIFT_NOTICE = '這些練習的答案由課內的示意資料算出（每週的 PSI、抽樣評分的正確率、告警的評估），再和你的答案比對：數字要完全相同，PSI 填三位小數，週次填數字；告警規則題會用你的規則把每一週重新評估一次。全部是模擬值，不是任何服務的紀錄。';
export const devopsExerciseNotice = (c: DevopsLessonContent) => c.drifts?.length ? DEVOPS_DRIFT_NOTICE : c.retrainings?.length ? DEVOPS_RETRAIN_NOTICE : c.pipelines?.length ? c.pipelines.every(p => p.product) ? DEVOPS_DELIVERY_NOTICE : DEVOPS_PIPELINE_NOTICE : c.scalings?.length ? DEVOPS_SCALING_NOTICE : c.slos?.length ? DEVOPS_SLO_NOTICE : c.traces?.length ? DEVOPS_TRACES_NOTICE : c.logs?.length ? DEVOPS_LOGS_NOTICE : DEVOPS_EXERCISE_NOTICE;

function Reference({ exercise, content }: { exercise: DevopsExercise; content: DevopsLessonContent }) {
  if (exercise.kind === 'choice') return <p>答案：<Rich text={exercise.options[correctOption(exercise, content, CHECKS)].label}/></p>;
  if (exercise.kind === 'rollout-plan') {
    const { reference, shadow } = exercise.plan, r = simulatePlan(exercise.plan, content, reference, shadow), missed = simulateMissed(exercise.plan, content, reference);
    return <p>其中一種設定：{shadow && `影子複製 ${shadow.percent}%、觀察 ${shadow.minutes} 分鐘；`}{strategyText(reference)}；模擬結果：錯誤 {r.totals.errors}、丟棄 {r.totals.dropped}、尖峰 {r.totals.peakInstances} 個、額外的執行個體分鐘 {r.totals.extraInstanceMinutes}{r.completedAt !== undefined ? `，第 ${r.completedAt} 分鐘完成` : ''}{r.shadow && `；影子複製 ${r.shadow.requests} 個請求`}。{missed && `影子看不到的問題：${outcomeText(missed.outcome)}，錯誤 ${missed.totals.errors}。`}</p>;
  }
  if (exercise.kind === 'alert-rule') {
    const { plan } = exercise;
    if ('drift' in plan) {
      const s = driftById(content, plan.drift), r = evaluateDrift(s, plan.reference, plan.incidents);
      return <p>其中一條規則：{driftRuleText(s, plan.reference)}；評估結果：通知 {r.notifications} 次、誤報 {r.falseAlerts} 次；{r.incidents.map(i => `「${i.label}」${i.delay === undefined ? '漏掉' : `晚 ${i.delay} ${s.windowLabel}通知`}`).join('、')}。</p>;
    }
    const d = dashboardById(content, plan.dashboard), ref = plan.reference, r = evaluateOn(d, ref);
    return <p>其中一條規則：{conditionText(ref, seriesOf(d, ref.series))}；評估結果：通知 {r.notifications} 次、誤報 {r.falseAlerts} 次、漏掉 {r.missed} 個事故{r.incidents.length ? `；偵測延遲 ${r.incidents.map(i => `${i.label} ${i.delay === undefined ? '漏掉' : `${i.delay} 分鐘`}`).join('、')}` : ''}（條件：{alertConstraintTexts(plan.constraints).join('；')}）。</p>;
  }
  if (exercise.kind === 'redact') {
    const o = evaluateRedact(exercise.redact, content, redactAnswer(exercise.redact.reference)).outcome;
    return <><p>其中一組規則（一行一條）：</p><pre>{exercise.redact.reference.join('\n')}</pre>
      <p>改動了 {o?.masked ?? 0} 個值；必須隱藏的 {exercise.redact.mustHide.length} 個值都看不到，必須保留的 {exercise.redact.mustKeep.length} 個值都還在。</p></>;
  }
  if (exercise.kind === 'sampling-plan') {
    const r = sampleForTask(exercise.sampling, content, exercise.sampling.reference);
    return <p>其中一種設定：{policyText(exercise.sampling.reference)}；取樣結果：保留 {r.kept}／{r.traces} 個追蹤、有錯誤的 {r.keptErrors}／{r.errorTraces} 個
      {r.slow ? `、慢於 ${r.slow.threshold} ms 的 ${r.slow.kept}／${r.slow.total} 個` : ''}{r.keptSpansPerDay !== undefined ? `，估計每天 ${r.keptSpansPerDay.toLocaleString('en-US')} 個 span` : ''}
      （條件：{samplingConstraintTexts(exercise.sampling.constraints).join('；')}）。</p>;
  }
  if (exercise.kind === 'burn-alert') {
    const s = sloById(content, exercise.burn.slo), ref = exercise.burn.reference, r = inMinutes(evaluateBurn(s, ref), s.bucketMinutes);
    return <p>其中一種設定：{burnConditionText(ref)}；評估結果：通知 {r.notifications} 次、誤報 {r.falseAlerts} 次、漏掉 {r.missed} 個事故{r.incidents.length ? `；偵測延遲 ${r.incidents.map(i => `${i.label} ${i.delay === undefined ? '漏掉' : `${i.delay} 分鐘`}`).join('、')}` : ''}（條件：{alertConstraintTexts(exercise.burn.constraints).join('；')}）。</p>;
  }
  if (exercise.kind === 'scaling-plan') {
    const { reference } = exercise.scaling, days = simulateDays(exercise.scaling, content, reference);
    return <p>其中一種設定：{ruleText(reference.rule)}；佇列上限 {reference.queueMax} 個。{days.map(({ day, result: { totals: t } }) => `${day.label}：拒絕 ${t.rejected.toLocaleString('en-US')} 個、最久等 ${t.longestWait} 分鐘、${t.instanceMinutes} 執行個體分鐘`).join('；')}。</p>;
  }
  if (exercise.kind === 'promotion-rule') {
    const { promotion: task } = exercise;
    return <p>其中一種規則：{promotionText(pipelineById(content, task.pipeline).pipeline, task.reference)}。結果：{tryPromotion(task, content, task.reference).map(t => `${t.model} ${t.verdict.pass ? '晉升' : '擋下'}`).join('、')}。</p>;
  }
  if (exercise.kind === 'retrain-plan') {
    const { retrain: task } = exercise;
    return <p>其中一種計畫：{retrainText(retrainingById(content, task.terms[0].retraining), task.reference)}。結果：{task.terms.map(t => { const x = retrainingById(content, t.retraining), o = outcomeOf(x, simulateRetraining(x, task.reference)); return `${t.label}再訓練 ${o.retrains} 次、低於門檻 ${o.below} 天、最後是 ${o.live} 的模型`; }).join('；')}。</p>;
  }
  const blanks = exercise.kind === 'table' ? exercise.blanks : [exercise.blank];
  return <ul>{blanks.map(b => <li key={b.id}><Rich text={b.label}/>：<code>{formatDevopsValue(devopsQueryValue(b.query, content, CHECKS))}</code></li>)}</ul>;
}

/** The stage whose checks an exercise needs in the browser (none: those that every box has). */
function stageOf(e: DevopsExercise): 'scaling' | 'pipeline' | 'retrain' | 'drift' | 'none' {
  if (e.kind === 'scaling-plan') return 'scaling';
  if (e.kind === 'promotion-rule') return 'pipeline';
  if (e.kind === 'retrain-plan') return 'retrain';
  if (e.kind === 'alert-rule' && 'drift' in e.plan) return 'drift';
  const tasks = e.kind === 'choice' ? [e.query.task] : blanksOf(e).map(b => b.query.task);
  return tasks.includes('drift') ? 'drift' : tasks.includes('retrain') ? 'retrain' : tasks.includes('pipeline') ? 'pipeline' : tasks.includes('scaling') ? 'scaling' : 'none';
}

export function DevopsExerciseView({ exercise, content }: { exercise: DevopsExercise; content: DevopsLessonContent }) {
  const Box = { scaling: ScalingExerciseBox, pipeline: PipelineExerciseBox, retrain: RetrainExerciseBox, drift: DriftExerciseBox, none: DevopsExerciseBox }[stageOf(exercise)];
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <Box exercise={exercise} content={content}/>
    <details className={styles.details}><summary>提示（{exercise.hints.length}）</summary><ul>{exercise.hints.map(h => <li key={h}><Rich text={h}/></li>)}</ul></details>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary>
      <Reference exercise={exercise} content={content}/>
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}
