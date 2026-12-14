import { COLOR_CELL } from '@/lib/case/contrast-query';
import { ANY, ruleValue } from '@/lib/case/decision';
import type { CaseTable, DecisionTable } from '@/lib/case/types';
import { columnWidth } from './column-width';
import { Rich } from './rich';
import styles from './curriculum.module.css';

/*
 * SA-0a: the case-analysis tables, without state, so the scenario views draw them on the server and the lazily loaded
 * exercise box (case-board.tsx) reuses them. A decision table is drawn the usual way (conditions and actions as rows,
 * rules as columns) and written out rule by rule below it; cells an exercise leaves blank show 「？」 in both.
 * MIS-2 (CA7): a table's derived columns (computed by derive.ts before it gets here) are shown only with `show`, their
 * heads marked 「（算出）」; the others stay hidden, for exercises to ask.
 * UI-3 (CA4): a colour column's cells (`colors`) draw a swatch before the hex text. The swatch is decorative (aria-hidden:
 * the hex text is what is read and what the exercises use), bordered in the cell's text colour so it shows against the
 * table in the light and the dark theme alike, and keeps its colour in forced-colours mode. Inline styles: no CSS module
 * changes, so no other page's stylesheet or JavaScript does.
 */

/** A wide table scrolls inside its own frame (never the page), and the frame can be scrolled from the keyboard. */
export function ScrollTable({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className={styles.tableWrap} role="region" aria-label={`${label}（可左右捲動）`} tabIndex={0}>{children}</div>;
}

/** A shown derived column's head ends with this. */
export const COMPUTED = '（算出）';
const SWATCH: React.CSSProperties = { display: 'inline-block', width: '1em', height: '1em', marginInlineEnd: '0.4em', verticalAlign: '-0.15em',
  border: '1px solid currentColor', borderRadius: '2px', forcedColorAdjust: 'none' };
/** CA4: a colour cell, its swatch (decorative) before its hex text. */
function ColorCell({ text }: { text: string }) {
  return <>{COLOR_CELL.test(text) && <span aria-hidden="true" data-swatch="" style={{ ...SWATCH, background: text }}/>}<Rich text={text}/></>;
}
export function CaseDataTable({ table }: { table: CaseTable }) {
  const numeric = new Set(table.numeric ?? []), derived = new Map((table.derive ?? []).map(d => [d.name, !!d.show])), colors = new Set(table.colors ?? []);
  const columns = table.head.flatMap((h, i) => derived.get(h) === false ? [] : [i]);
  const head = (c: number) => table.head[c] + (derived.has(table.head[c]) ? COMPUTED : '');
  const cell = (c: number, text: string) => colors.has(table.head[c]) ? <ColorCell text={text}/> : <Rich text={text}/>;
  return <ScrollTable label={table.title}><table className={styles.table}>
    <caption>{table.title}</caption>
    <thead><tr>{columns.map(c => <th key={c} scope="col" style={columnWidth([head(c), ...table.rows.map(r => r[c])])}>{head(c)}</th>)}</tr></thead>
    <tbody>{table.rows.map((row, r) => <tr key={r}>{columns.map((c, k) => k === 0
      ? <th key={c} scope="row">{cell(c, row[c])}</th>
      : <td key={c} style={numeric.has(table.head[c]) ? { textAlign: 'right' } : undefined}>{cell(c, row[c])}</td>)}</tr>)}</tbody>
  </table></ScrollTable>;
}

export const HIDDEN = '？';
/** A rule's cell as shown: a condition's value (－ for any), ✓ for an action it takes, or ？ when an exercise blanks it. */
export function decisionCell(t: DecisionTable, rule: DecisionTable['rules'][number], field: string, hidden: ReadonlySet<string>): string {
  if (hidden.has(`${rule.id}.${field}`)) return HIDDEN;
  if (t.conditions.some(c => c.id === field)) { const v = ruleValue(rule, field); return v === ANY ? '－' : v; }
  return rule.then.includes(field) ? '✓' : '';
}
/** One rule in words, with ？ for the blanks. */
export function decisionRuleText(t: DecisionTable, rule: DecisionTable['rules'][number], hidden: ReadonlySet<string>): string {
  const when = t.conditions.flatMap(c => { const v = decisionCell(t, rule, c.id, hidden); return v === '－' ? [] : [`「${c.label}」是「${v}」`]; });
  const blankActions = t.actions.filter(a => hidden.has(`${rule.id}.${a.id}`)).map(a => `「${a.label}」（？）`);
  const actions = t.actions.filter(a => !hidden.has(`${rule.id}.${a.id}`) && rule.then.includes(a.id)).map(a => `「${a.label}」`);
  const then = [...actions, ...blankActions];
  return `規則 ${rule.id}：${when.length ? `當 ${when.join('、')}` : '任何情況'}，${then.length ? `執行 ${then.join('、')}` : '不執行任何動作'}。`;
}

/** A decision table with its text version; `hidden` holds the `rule.field` cells an exercise leaves blank. */
export function DecisionTableGrid({ table, hidden = new Set() }: { table: DecisionTable; hidden?: ReadonlySet<string> }) {
  const fields = [...table.conditions, ...table.actions];
  return <figure className={styles.example}>
    <ScrollTable label={table.title}><table className={styles.table}>
      <caption>{table.title}</caption>
      <thead><tr><th scope="col" style={columnWidth(fields.map(f => `條件：${f.label}`))}>條件／動作</th>{table.rules.map(r => <th key={r.id} scope="col" style={columnWidth(fields.map(f => decisionCell(table, r, f.id, hidden)))}>{r.id}</th>)}</tr></thead>
      <tbody>
        {table.conditions.map(c => <tr key={c.id}><th scope="row">條件：{c.label}</th>{table.rules.map(r => <td key={r.id}>{decisionCell(table, r, c.id, hidden)}</td>)}</tr>)}
        {table.actions.map(a => <tr key={a.id}><th scope="row">動作：{a.label}</th>{table.rules.map(r => <td key={r.id}>{decisionCell(table, r, a.id, hidden)}</td>)}</tr>)}
      </tbody>
    </table></ScrollTable>
    <figcaption className={styles.muted}>
      <strong>{table.title}（文字版）</strong>：「－」表示不論這個條件是什麼都適用，「✓」表示執行這個動作{hidden.size ? '，「？」是練習要你補上的格子' : ''}。
      <ul>{table.rules.map(r => <li key={r.id}>{decisionRuleText(table, r, hidden)}</li>)}</ul>
    </figcaption>
  </figure>;
}
