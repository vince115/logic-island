import { percentText, psiText, QUALITY, sourcesOf } from '@/lib/devops/drift-check';
import type { DriftExplorer } from '@/lib/devops/types';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './devops-explorer.module.css';

/* OPS14, D9 in one table, for a service that an exercise asks about: every distance and the score, week by week. Nothing to set, so it is drawn on the server and nobody downloads it. */
export function DriftCase({ explorer: s }: { explorer: DriftExplorer }) {
  const sources = sourcesOf(s);
  return <div className={base.example} data-devops-explorer="drift-case">
    <h3>{s.title}</h3>
    <p className={base.muted}><Rich text={s.description}/>（示意資料）</p>
    <div className={styles.tableWrap}><table className={styles.table}><caption>每{s.windowLabel}的數字</caption>
      <thead><tr>{[`第幾${s.windowLabel}`, ...sources.map(x => x.label)].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{sources[0].values.map((_, t) => <tr key={t}><th scope="row">{t + 1}</th>{sources.map(x => <td key={x.id}>{x.values[t] === undefined ? '尚未評分' : x.id === QUALITY ? percentText(x.values[t]) : psiText(x.values[t])}</td>)}</tr>)}</tbody>
    </table></div>
  </div>;
}
