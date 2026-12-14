import { analyzeDecisionTable, actionsText } from '@/lib/case/decision';
import { chartCaption, chartGeometry, chartName } from '@/lib/case/chart';
import { tableById } from '@/lib/case/query';
import { qualityRuleText } from '@/lib/case/quality';
import type { CaseChart, CaseScenario, DecisionTable } from '@/lib/case/types';
import { decisionRuleText, ScrollTable } from './case-tables';
import { columnWidth } from './column-width';
import base from './curriculum.module.css';
import styles from './case-chart.module.css';

/*
 * MIS-2 (CA8, CA9): parts of a case scenario drawn on the server, with no client code. A chart is an SVG drawn from
 * chart.ts's geometry (role="img", named after the table that holds its numbers, which is its text version, already on
 * the page); its caption says the kind, the axes, the axis start and the highlighted categories in words. Series differ
 * by fill pattern or line style and marker, highlighted categories by a hatched band and a ★, never by colour alone;
 * colours are the site's theme tokens. A decision table with `grid` is drawn as a grid (rows: the first condition,
 * columns: the second) above its rule-by-rule text version. The rule library lists each data-quality rule in words.
 */

const safe = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, '_');
const MARKERS = [
  (x: number, y: number) => <circle cx={x} cy={y} r={4}/>,
  (x: number, y: number) => <rect x={x - 4} y={y - 4} width={8} height={8}/>,
  (x: number, y: number) => <polygon points={`${x},${y - 5} ${x + 5},${y + 4} ${x - 5},${y + 4}`}/>,
  (x: number, y: number) => <polygon points={`${x},${y - 5} ${x + 5},${y} ${x},${y + 5} ${x - 5},${y}`}/>,
];
const DASH = [undefined, '7 4', '2 4', '10 4 2 4'];

export function CaseChartView({ chart, scenario }: { chart: CaseChart; scenario: CaseScenario }) {
  const t = tableById(scenario, chart.table), g = chartGeometry(chart, t), id = `case-${safe(scenario.id)}-${safe(chart.id)}`;
  // An inline style, because the .bar class's fill would outrank a fill attribute.
  const fill = (k: number) => k ? { fill: `url(#${id}-p${k})` } : undefined;
  return <figure className={base.example} data-chart={chart.id}>
    <ScrollTable label={chart.title}>
      <svg className={styles.chart} viewBox={`0 0 ${g.width} ${g.height}`} width={g.width} height={g.height} role="img" aria-label={chartName(chart, t)}
        style={{ maxWidth: `${g.width}px`, minWidth: `${Math.min(g.width, Math.max(320, Math.round(g.width * 0.75)))}px` }}>
        <defs>
          <pattern id={`${id}-p1`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" className={styles.patternBack}/><line x1="0" y1="0" x2="0" y2="6" className={styles.patternInk}/></pattern>
          <pattern id={`${id}-p2`} width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" className={styles.patternBack}/><circle cx="3" cy="3" r="1.4" className={styles.patternDot}/></pattern>
          <pattern id={`${id}-p3`} width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" className={styles.patternBack}/><path d="M0 3H6M3 0V6" className={styles.patternInk}/></pattern>
          <pattern id={`${id}-band`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="8" className={styles.bandInk}/></pattern>
        </defs>
        {g.categories.filter(c => c.highlight).map(c => <rect key={c.label} x={c.slotX + 2} y={g.top} width={c.slotWidth - 4} height={g.bottom - g.top} fill={`url(#${id}-band)`} className={styles.band}/>)}
        {g.ticks.map(k => <g key={k.label}>
          <line x1={g.left} x2={g.right} y1={k.y} y2={k.y} className={styles.grid}/>
          <text x={g.left - 6} y={k.y + 4} textAnchor="end" className={styles.tick}>{k.label}</text>
        </g>)}
        <line x1={g.left} x2={g.left} y1={g.top} y2={g.bottom} className={styles.axis}/>
        <line x1={g.left} x2={g.right} y1={g.bottom} y2={g.bottom} className={styles.axis}/>
        {g.bars.map(b => <g key={`${b.series}-${b.category}`}>
          <rect x={b.x} y={b.y} width={b.width} height={b.height} className={styles.bar} style={fill(b.series)}/>
          {b.label && <text x={b.x + b.width / 2} y={b.y - 4} textAnchor="middle" className={styles.value}>{b.label}</text>}
        </g>)}
        {g.lines.map(l => <g key={l.series}>
          <path d={l.d} className={styles.line} strokeDasharray={DASH[l.series]}/>
          {l.points.map((p, i) => <g key={i} className={styles.marker}>{MARKERS[l.series](p.x, p.y)}
            {p.label && <text x={p.x} y={p.y - 9} textAnchor="middle" className={styles.value}>{p.label}</text>}</g>)}
        </g>)}
        {g.categories.map(c => <text key={c.label} x={c.x} y={g.bottom + 18} textAnchor="middle" className={styles.label}>{c.highlight ? `★${c.label}` : c.label}</text>)}
        {g.note && <text x={g.note.x} y={g.note.y} className={styles.note}>{g.note.text}</text>}
      </svg>
    </ScrollTable>
    <figcaption className={base.muted}><strong>{chart.title}（文字版）</strong>：{chartCaption(chart, t, g)}</figcaption>
  </figure>;
}

/** A two-condition decision table as a grid: each cell is the actions its combination gets. */
export function DecisionGridView({ table }: { table: DecisionTable }) {
  const [rows, columns] = table.conditions, a = analyzeDecisionTable(table);
  const cell = (r: string, c: string) => {
    const x = a.combinations.find(k => k.combo[rows.id] === r && k.combo[columns.id] === c)!;
    return !x.rules.length ? '（沒有規則）' : x.contradiction ? '（規則矛盾）' : actionsText(table, x.actions!).replace(/[「」]/g, '');
  };
  return <figure className={base.example}>
    <ScrollTable label={table.title}><table className={base.table}>
      <caption>{table.title}（格狀檢視：列是「{rows.label}」，欄是「{columns.label}」）</caption>
      <thead><tr><th scope="col" style={columnWidth([rows.label, ...rows.values])}>{rows.label}＼{columns.label}</th>{columns.values.map(v => <th key={v} scope="col" style={columnWidth([v, ...rows.values.map(r => cell(r, v))])}>{v}</th>)}</tr></thead>
      <tbody>{rows.values.map(r => <tr key={r}><th scope="row">{r}</th>{columns.values.map(c => <td key={c}>{cell(r, c)}</td>)}</tr>)}</tbody>
    </table></ScrollTable>
    <figcaption className={base.muted}>
      <strong>{table.title}（文字版）</strong>：格子是那一組條件執行的動作；「－」表示不論這個條件是什麼都適用。
      <ul>{table.rules.map(r => <li key={r.id}>{decisionRuleText(table, r, new Set())}</li>)}</ul>
    </figcaption>
  </figure>;
}

/** CA9: the scenario's rule library, each rule in words. */
export function QualityRulesView({ scenario }: { scenario: CaseScenario }) {
  return <ScrollTable label="資料品質規則庫"><table className={base.table}>
    <caption>資料品質規則庫（空白的格子只由「不可空白」的規則判斷，其他規則跳過它）</caption>
    <thead><tr>{['規則', '品質維度', '檢查'].map((h, i) => <th key={h} scope="col" style={columnWidth([h, ...scenario.rules!.map(r => [r.label, r.dimension, qualityRuleText(r, scenario)][i])])}>{h}</th>)}</tr></thead>
    <tbody>{scenario.rules!.map(r => <tr key={r.id}><th scope="row">{r.label}</th><td>{r.dimension}</td><td>{qualityRuleText(r, scenario)}</td></tr>)}</tbody>
  </table></ScrollTable>;
}
