import { afterText, analyzeSchedule, changeText, isScheduleTable, scheduleRules } from '@/lib/case/schedule';
import type { CaseScenario, CaseSchedule, CaseTable, CaseVelocity } from '@/lib/case/types';
import { isPlanTable, VELOCITY_SUMMARY, velocityRules } from '@/lib/case/velocity';
import { CaseDataTable, ScrollTable } from './case-tables';
import { CaseExplorer } from './explorer-lazy';
import { Gantt, GANTT_KEY } from './gantt';
import styles from './curriculum.module.css';

/*
 * CA6: a scenario's project schedule and velocity on the page, drawn on the server (SA0 §6.4, §28). What a learner works
 * from is always shown: the tasks with their days and the tasks they wait for, the changes asked about, the sprints'
 * points, and the fixed rules (folded). What is computed (the tables scheduleTables and velocityTable append) is shown
 * only by a worked example, with the Gantt chart and the lazily loaded explorer; an exercise's scenario says it is left
 * out on purpose.
 */
const RIGHT: React.CSSProperties = { textAlign: 'right' };
const Rules = ({ title, rules }: { title: string; rules: string[] }) => <details className={styles.details}><summary>{title}</summary>
  <ol className={styles.list} aria-label={title}>{rules.map(r => <li key={r}>{r}</li>)}</ol></details>;
const Computed = ({ tables }: { tables: CaseTable[] }) => <>{tables.map(t => <CaseDataTable key={t.id} table={t}/>)}</>;

function ScheduleView({ schedule, title, id, tables }: { schedule: CaseSchedule; title: string; id: string; tables: CaseTable[] }) {
  const run = schedule.worked ? analyzeSchedule(schedule.tasks) : undefined;
  return <>
    {!run && <ScrollTable label={`${title}：工作清單`}><table className={styles.table}>
      <caption>工作清單（單位：天）</caption>
      <thead><tr><th scope="col">代號</th><th scope="col">工作</th><th scope="col">天數</th><th scope="col">前置工作</th></tr></thead>
      <tbody>{schedule.tasks.map(t => <tr key={t.id}><th scope="row">{t.id}</th><td>{t.name}</td><td style={RIGHT}>{t.days}</td><td>{afterText(t)}</td></tr>)}</tbody>
    </table></ScrollTable>}
    {schedule.changes?.length ? <ul className={styles.list} aria-label={`${title}的其他情況`}>{schedule.changes.map(c => <li key={c.label}>情況「{c.label}」：{changeText(schedule, c.days)}。</li>)}</ul> : null}
    <Rules title="本課固定的時程規則" rules={scheduleRules()}/>
    {run ? <>
      <Computed tables={tables}/>
      <figure className={styles.example}>
        <ScrollTable label={`${title}的甘特圖`}><Gantt run={run} title={title} id={id}/></ScrollTable>
        <figcaption className={styles.muted}>{GANTT_KEY}</figcaption>
      </figure>
      <CaseExplorer title={title} data={{ tasks: schedule.tasks }}/>
    </> : <p className={styles.muted}>算出的時程沒有列出：練習要你依上面的規則自己算。</p>}
  </>;
}

function VelocityView({ velocity, title, tables }: { velocity: CaseVelocity; title: string; tables: CaseTable[] }) {
  const from = velocity.sprints.length - velocity.last;
  return <>
    <ScrollTable label={`${title}：每個 Sprint 完成的點數`}><table className={styles.table}>
      <caption>每個 Sprint 完成的點數（★ 是計算速度時採計的）</caption>
      <thead><tr><th scope="col">Sprint</th><th scope="col">完成點數</th></tr></thead>
      <tbody>{velocity.sprints.map((p, i) => <tr key={i}><th scope="row">{i >= from ? '★ ' : ''}Sprint {i + 1}</th><td style={RIGHT}>{p}</td></tr>)}</tbody>
    </table></ScrollTable>
    <p>還沒完成的故事共 {velocity.remaining} 點。</p>
    <Rules title="本課固定的速度規則" rules={velocityRules(velocity)}/>
    {velocity.worked ? <Computed tables={tables}/> : <p className={styles.muted}>算出的速度沒有列出：練習要你依上面的規則自己算。</p>}
  </>;
}

/** The schedule and the velocity of a scenario (resolved: derive.ts resolveScenario appended their tables). */
export function PlanView({ scenario }: { scenario: CaseScenario }) {
  const tables = (scenario.tables ?? []).filter(t => isPlanTable(t.id));
  return <>
    {scenario.schedule && <ScheduleView schedule={scenario.schedule} title={scenario.title} id={`gantt-${scenario.id.replace(/[^A-Za-z0-9_-]/g, '_')}`} tables={tables.filter(t => isScheduleTable(t.id))}/>}
    {scenario.velocity && <VelocityView velocity={scenario.velocity} title={scenario.title} tables={tables.filter(t => t.id === VELOCITY_SUMMARY)}/>}
  </>;
}
