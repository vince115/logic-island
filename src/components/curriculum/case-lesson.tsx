import type { LessonContent } from '@/content/curriculum/schema';
import { blanksOf, cardText, caseValueText, correctOption, decisionBlanks, matrixKey, referenceOrder, ruleLabel, scenarioOf } from '@/lib/case/check';
import { analyzeDecisionTable, comboText, actionsText } from '@/lib/case/decision';
import { displayedCards, displayedExercise } from '@/lib/case/display-order';
import { derivedText, resolveScenario } from '@/lib/case/derive';
import { analyzeFinance, rateText } from '@/lib/case/finance';
import { analyzePortfolio, groupedText, portfolioBudget, portfolioItems, totalText } from '@/lib/case/portfolio';
import { caughtRows, qualityRuleById, qualityRuleText, rowKeys } from '@/lib/case/quality';
import { caseQueryValue, decisionTableById, NEVER_PAYS_BACK, scoreColumns } from '@/lib/case/query';
import { add, toDecimal, ZERO, type Rat } from '@/lib/case/rational';
import { isSupplyTable } from '@/lib/case/supply';
import type { CaseExercise, CaseFinance, CaseLessonContent, CaseScenario, CaseTable, DecisionTable, DerivedColumn } from '@/lib/case/types';
import { queryColumns } from '@/lib/case/validate-stages';
import { isPlanTable } from '@/lib/case/velocity';
import { CaseChartView, DecisionGridView, QualityRulesView } from './case-chart';
import { PlanView } from './case-schedule';
import { SupplyInputs, SupplyWorked } from './case-supply';
import { CaseDataTable, DecisionTableGrid, ScrollTable } from './case-tables';
import { columnWidth } from './column-width';
import { CaseExerciseBox } from './case-lazy';
import { Rich } from './rich';
import styles from './curriculum.module.css';

/*
 * SA-0a: the case-analysis capability's part of a lesson page. Scenarios are drawn here on the server (tables, cards,
 * decision tables and cash flows are all text, so they are their own text version) and shown in sections by id; the
 * exercises' interactive part (case-board.tsx) loads lazily (case-lazy.tsx), only on the lessons that have one.
 * MIS-2: derived columns are computed here (derive.ts resolveScenario) and the board gets the computed scenario; a shown
 * derived column's formula is written under its table, a hidden one's with the exercises that use it. Charts, grids and
 * the rule library are drawn on the server too (case-chart.tsx).
 * UI-3 (CA4): a colour table draws swatches (case-tables.tsx); a contrast answer's reference names both roundings, and a
 * lesson with contrast queries says once, above its exercises, that levels compare the exact ratio.
 * MIS-4a (CA10): a supply chain's inputs and rules are drawn with its scenario (case-supply.tsx); its run (the virtual
 * supply tables resolveScenario appends) is drawn only by a worked example, with the lazily loaded explorer, and an
 * exercise that asks about the run says the numbers come from the rules, not from a table on the page. CA6: a schedule's
 * and a velocity's computed tables likewise (case-schedule.tsx).
 * MIS-4b (CA11): several cash flows are drawn one table each, under their labels; a portfolio's reference lists every best
 * portfolio with its totals, and a lesson with one says once, above its exercises, how a portfolio is checked.
 */

/** The decision-table cells exercises leave blank, by scenario: a scenario's table shows them as ？. */
export function hiddenCells(c: CaseLessonContent): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const e of c.exercises) if (e.kind === 'decision-table') {
    const s = scenarioOf(c.scenarios, e), set = out.get(`${s.id}/${e.table}`) ?? new Set<string>();
    for (const b of decisionBlanks(e, decisionTableById(s, e.table))) set.add(b.key);
    out.set(`${s.id}/${e.table}`, set);
  }
  return out;
}

/** Whole 元 with thousands separators: "-1234567" → "−1,234,567". */
const money = (s: string) => s.replace(/^-/, '−').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const whole = (r: Rat) => money(toDecimal(r, 0));

function FinanceView({ finance, label }: { finance: CaseFinance; label?: string }) {
  const f = finance.worked ? analyzeFinance(finance) : undefined;
  const t = f?.cumulative.findIndex(c => c.n >= 0n) ?? -1;
  return <>
    <ScrollTable label={label ? `「${label}」的現金流量表` : '現金流量表'}><table className={styles.table}>
      <caption>{label ? `「${label}」的現金流量` : '現金流量'}（單位：元；第 0 年是期初投資；折現率 {rateText(finance.rateBasisPoints)}）</caption>
      <thead><tr><th scope="col" style={columnWidth(['第 0 年'])}>年</th><th scope="col">成本</th><th scope="col">效益</th>
        {f && <><th scope="col" style={columnWidth(['淨現金流量'])}>淨現金流量</th><th scope="col">累計</th><th scope="col">折現值</th></>}</tr></thead>
      <tbody>{finance.years.map((y, i) => <tr key={i}><th scope="row">第 {i} 年</th><td>{money(String(y.cost))}</td><td>{money(String(y.benefit))}</td>
        {f && <><td>{whole(f.net[i])}</td><td>{whole(f.cumulative[i])}</td><td>{whole(f.discounted[i])}</td></>}</tr>)}</tbody>
    </table></ScrollTable>
    {f && <ul className={styles.list} aria-label={label ? `「${label}」的回收期、ROI 與 NPV` : undefined}>
      <li>回收期：{f.payback ? <>累計在第 {t} 年首次不小於 0，{t === 0 ? '第 0 年就已回收：0 年' : <>（{t} − 1）＋ {whole(f.cumulative[t - 1]).replace('−', '')} ÷ {whole(f.net[t])} ＝ {toDecimal(f.payback, 1)} 年（四捨五入到一位小數）</>}</> : `${NEVER_PAYS_BACK}（累計一直小於 0）`}。</li>
      <li>ROI：{f.roi ? <>（效益合計 {whole(f.totalBenefit)} − 成本合計 {whole(f.totalCost)}）÷ {whole(f.totalCost)} × 100% ＝ {toDecimal(f.roi, 1)}%（四捨五入到一位小數）</> : '沒有成本，ROI 無法計算'}。</li>
      <li>NPV：每年的淨現金流量 ÷（1 ＋ {rateText(finance.rateBasisPoints)}）的年數次方，再全部加總（以分數精確相加，最後才四捨五入到元）＝ {whole(f.npv)} 元。</li>
    </ul>}
  </>;
}

function Expanded({ table }: { table: DecisionTable }) {
  const a = analyzeDecisionTable(table);
  const outcomes = a.combinations.map(x => !x.rules.length ? '沒有規則：表不完整' : x.contradiction ? '矛盾：規則的動作不同' : actionsText(table, x.actions!));
  return <>
    <p className={styles.muted}>展開所有條件組合：共 {a.combinations.length} 種；沒有規則涵蓋的 {a.uncovered.length} 種，規則互相矛盾的 {a.contradictions.length} 種。</p>
    <ScrollTable label={`${table.title}：所有組合`}><table className={styles.table}>
      <caption>{table.title}：所有條件組合</caption>
      <thead><tr>{table.conditions.map(c => <th key={c.id} scope="col" style={columnWidth([c.label, ...c.values])}>{c.label}</th>)}<th scope="col" style={columnWidth(['符合的規則'])}>符合的規則</th><th scope="col" style={columnWidth(['動作', ...outcomes])}>動作</th></tr></thead>
      <tbody>{a.combinations.map((x, i) => <tr key={i}>{table.conditions.map(c => <td key={c.id}>{x.combo[c.id]}</td>)}
        <td>{x.rules.join('、') || '（沒有）'}</td><td>{outcomes[i]}</td></tr>)}</tbody>
    </table></ScrollTable>
  </>;
}

/** A table's shown derived columns in words, and the totals it keeps. */
function TableNotes({ table, scenario }: { table: CaseTable; scenario: CaseScenario }) {
  const shown = (table.derive ?? []).filter(d => d.show);
  if (!shown.length && !table.totals?.length) return null;
  return <ul className={styles.list} aria-label={`${table.title}的算式`}>
    {shown.map(d => <li key={d.name}>{derivedText(d, scenario)}</li>)}
    {table.totals?.map(t => <li key={`${t.column}/${t.group ?? ''}`}>{t.group ? `每個「${t.group}」的` : ''}「{t.column}」合計為 {t.equals}。</li>)}
  </ul>;
}

export function CaseScenarioView({ scenario: authored, hidden }: { scenario: CaseScenario; hidden: Map<string, Set<string>> }) {
  const scenario = resolveScenario(authored);
  return <div className={styles.example}>
    <h3>{scenario.title}</h3>
    <p className={styles.muted}><Rich text={scenario.description}/>（示意資料：人物、數字與情境都是虛構的。）</p>
    {scenario.cards?.length ? <ul className={styles.list} aria-label={`${scenario.title}的項目`}>{scenario.cards.map(c => <li key={c.id}><Rich text={c.text}/>{c.source && <span className={styles.muted}>（{c.source}）</span>}</li>)}</ul> : null}
    {scenario.supply && <SupplyInputs supply={scenario.supply} title={scenario.title}/>}
    {scenario.tables?.filter(t => !isPlanTable(t.id) && (!isSupplyTable(t.id) || scenario.supply?.worked)).map(t => <div key={t.id}><CaseDataTable table={t}/><TableNotes table={t} scenario={scenario}/></div>)}
    {scenario.charts?.map(c => <CaseChartView key={c.id} chart={c} scenario={scenario}/>)}
    {scenario.rules?.length ? <QualityRulesView scenario={scenario}/> : null}
    {scenario.decisionTables?.map(t => <div key={t.id}>
      {t.grid ? <DecisionGridView table={t}/> : <DecisionTableGrid table={t} hidden={hidden.get(`${scenario.id}/${t.id}`)}/>}
      {t.expand && <Expanded table={t}/>}
    </div>)}
    {scenario.finance && <FinanceView finance={scenario.finance}/>}
    {scenario.cashFlows?.map(f => <FinanceView key={f.id} finance={f} label={f.label}/>)}
    {scenario.supply && <SupplyWorked supply={scenario.supply} title={scenario.title}/>}
    <PlanView scenario={scenario}/>
  </div>;
}

export function caseExamples(content: LessonContent): [string, React.ReactNode][] {
  const cases = content.cases;
  if (!cases) return [];
  const hidden = hiddenCells(cases);
  return cases.scenarios.map(s => [s.id, <CaseScenarioView key={s.id} scenario={s.cards ? { ...s, cards: displayedCards(cases, s) } : s} hidden={hidden}/>]);
}

/** What the exercises check, said once above them. */
export const CASE_EXERCISE_NOTICE = '個案分析練習依規則檢查：分類看每個項目放的類別（有些項目可以放在不只一個類別，有限制時再看各類別的合計）；排序只檢查題目要求的先後關係，所以符合的排法都會通過；矩陣檢查題目列出的規則；數值題的答案由情境的資料算出，數字要完全相同（可以加上單位，例如 12.5 年、30%）；決策表題檢查你補完的表是否完整、沒有矛盾、而且每種條件組合的動作都和政策相同。不通過時會說出是哪一條規則、哪一個項目，但不會直接給答案。';
/** MIS-2 (CA9): what a rules exercise checks, added to the notice only on lessons that have one. */
export const RULES_EXERCISE_NOTICE = '選規則的練習比較你選的規則抓到的資料列和有問題的資料列：完全相同就通過，所以抓到同樣資料列的不同選法都對。';
/** UI-3 (CA4): what a contrast answer accepts, added to the notice only on lessons that ask one. */
export const CONTRAST_EXERCISE_NOTICE = '對比率（兩位小數）與相對亮度（四位小數）填無條件捨去或四捨五入的值都可以，對比率可以寫成「4.47:1」；是否達到 AA、AAA 一律以未捨入的精確對比率判斷，所以 4.497 即使四捨五入寫成 4.50，仍然未達 4.5:1。';
/** MIS-4b (CA11): what a portfolio exercise checks, added to the notice only on lessons that have one. */
export const PORTFOLIO_EXERCISE_NOTICE = '投資組合的練習先檢查必選、相依、互斥與預算，再比較價值合計：價值合計和最佳組合一樣高的選法都通過；不通過時只會說還有價值更高的組合，不會說是哪一個。';
const asksContrast = (cases: CaseLessonContent) => cases.exercises.some(e => [...blanksOf(e).map(b => b.query), ...e.kind === 'choice' ? [e.query] : []].some(q => q.query === 'contrast'));
export const caseExerciseNotice = (cases: CaseLessonContent) => CASE_EXERCISE_NOTICE + (cases.exercises.some(e => e.kind === 'rules') ? RULES_EXERCISE_NOTICE : '')
  + (asksContrast(cases) ? CONTRAST_EXERCISE_NOTICE : '') + (cases.exercises.some(e => e.kind === 'portfolio') ? PORTFOLIO_EXERCISE_NOTICE : '');

/** The hidden derived columns an exercise's queries read, with the hidden ones they are computed from. */
function hiddenFormulas(exercise: CaseExercise, s: CaseScenario): [CaseTable, DerivedColumn[]][] {
  const queries = [...blanksOf(exercise).map(b => b.query), ...exercise.kind === 'choice' ? [exercise.query] : []];
  return (s.tables ?? []).flatMap((t): [CaseTable, DerivedColumn[]][] => {
    const hidden = new Map((t.derive ?? []).filter(d => !d.show).map(d => [d.name, d])), used = new Set<string>();
    const reads = (d: DerivedColumn): string[] => d.op === 'rule' ? Object.values(d.inputs) : d.op === 'change' || d.op === 'cumulative' || d.op === 'bin' ? [d.a]
      : d.op === 'finance' ? [d.flow] : [d.a, ...'b' in d ? [d.b] : []].flatMap(o => 'column' in o ? [o.column] : []);
    const visit = (name: string) => { const d = hidden.get(name); if (d && !used.has(name)) { used.add(name); reads(d).forEach(visit); } };
    queries.flatMap(queryColumns).filter(([table]) => table === t.id).forEach(([, columns]) => columns.forEach(visit));
    // CA11: a portfolio reads its table's cost and value columns.
    if (exercise.kind === 'portfolio' && exercise.table === t.id) [exercise.cost, ...scoreColumns(exercise.value)].forEach(visit);
    const list = (t.derive ?? []).filter(d => used.has(d.name));
    return list.length ? [[t, list]] : [];
  });
}

/** CA10, CA6: whether an exercise asks about a supply chain's run, a schedule or a velocity (their virtual tables). */
const asksTable = (exercise: CaseExercise, kind: (id: string) => boolean) => [...blanksOf(exercise).map(b => b.query), ...exercise.kind === 'choice' ? [exercise.query] : []]
  .some(q => queryColumns(q).some(([t]) => kind(t)));

function Reference({ exercise, scenario }: { exercise: CaseExercise; scenario: CaseScenario }) {
  switch (exercise.kind) {
    case 'classify': {
      const label = (id: string) => exercise.categories.find(c => c.id === id)?.label ?? id;
      return <ul className={styles.list}>{exercise.items.map(i => <li key={i}>「<Rich text={cardText(scenario, i)}/>」→ {label(exercise.answer[i])}
        {exercise.accept?.[i]?.length ? `（也可以：${exercise.accept[i].map(label).join('、')}）` : ''}</li>)}</ul>;
    }
    case 'order': return <><ol className={styles.list}>{(referenceOrder(exercise) ?? []).map(i => <li key={i}><Rich text={cardText(scenario, i)}/></li>)}</ol>
      <p className={styles.muted}>其他符合同樣先後關係的排法也正確。</p></>;
    case 'matrix': {
      const placed = (row: string, column: string) => exercise.values.find(v => v.id === exercise.reference[matrixKey(row, column)])?.label ?? '';
      return <ScrollTable label={`${exercise.title}：參考答案`}><table className={styles.table}>
      <caption>參考答案（其他符合規則的填法也正確）</caption>
      <thead><tr><th scope="col" style={columnWidth(['列＼欄', ...exercise.rows.map(r => r.label)])}>列＼欄</th>{exercise.columns.map(c => <th key={c.id} scope="col" style={columnWidth([c.label, ...exercise.rows.map(r => placed(r.id, c.id))])}>{c.label}</th>)}</tr></thead>
      <tbody>{exercise.rows.map(r => <tr key={r.id}><th scope="row">{r.label}</th>{exercise.columns.map(c => <td key={c.id}>{placed(r.id, c.id)}</td>)}</tr>)}</tbody>
    </table></ScrollTable>;
    }
    case 'choice': return <p>答案：<Rich text={exercise.options[correctOption(exercise, scenario)].label}/></p>;
    case 'decision-table': {
      const t = decisionTableById(scenario, exercise.table), a = analyzeDecisionTable(t);
      return <><DecisionTableGrid table={t}/><p className={styles.muted}>這張表涵蓋全部 {a.combinations.length} 種組合、沒有矛盾。{a.combinations[0] ? `例如 ${comboText(t, a.combinations[0].combo)} 時：${actionsText(t, a.combinations[0].actions ?? [])}。` : ''}</p></>;
    }
    case 'rules': {
      const keys = rowKeys(scenario, exercise.table), rows = caughtRows(scenario, exercise.table, exercise.reference).map(i => keys[i]);
      return <><ul className={styles.list}>{exercise.reference.map(id => { const r = qualityRuleById(scenario, id); return <li key={id}>「{r.label}」：{qualityRuleText(r, scenario)}</li>; })}</ul>
        <p className={styles.muted}>這些規則抓到 {rows.join('、')}；其他抓到同樣資料列的選法也正確。</p></>;
    }
    case 'portfolio': {
      const a = analyzePortfolio(exercise, scenario), items = portfolioItems(exercise, scenario), budget = groupedText(totalText(portfolioBudget(exercise)));
      const total = (ids: string[], k: 'cost' | 'value') => groupedText(totalText(items.filter(x => ids.includes(x.id)).reduce((t, x) => add(t, x[k]), ZERO)));
      return <><ul className={styles.list}>{a.optimal.map(ids => <li key={ids.join()}>投資 {ids.map(i => <span key={i}>「<Rich text={cardText(scenario, i)}/>」</span>)}：成本合計 {total(ids, 'cost')}（預算 {budget}），價值合計 {total(ids, 'value')}。</li>)}</ul>
        <p className={styles.muted}>符合條件的組合共 {a.feasible} 個{a.optimal.length > 1 ? `，其中 ${a.optimal.length} 個的價值合計一樣高，都正確` : '，這是價值合計最高的一個'}。</p></>;
    }
    default: return <ul className={styles.list}>{blanksOf(exercise).map(b => <li key={b.id}><Rich text={b.label}/>：<code>{caseValueText(caseQueryValue(b.query, scenario))}</code></li>)}</ul>;
  }
}

export function CaseExerciseView({ exercise: authored, content }: { exercise: CaseExercise; content: CaseLessonContent }) {
  // MIS-5: the board and the reference answers list a classify exercise's items in an order that tells nothing.
  const exercise = displayedExercise(content, authored);
  const scenario = resolveScenario(scenarioOf(content.scenarios, exercise)), formulas = hiddenFormulas(exercise, scenario);
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <p className={styles.muted}>情境：{scenario.title}（見上方的範例）。</p>
    {asksTable(exercise, isSupplyTable) && <p className={styles.muted}>這題的數字來自「{scenario.title}」的供應鏈模擬：頁面沒有列出模擬的結果，依情境下方的訂貨規則逐週推算。</p>}
    {asksTable(exercise, isPlanTable) && <p className={styles.muted}>這題的數字要依「{scenario.title}」下方的規則自己算，頁面沒有列出。</p>}
    {formulas.map(([t, list]) => <div key={t.id}><p className={styles.muted}>這題用到「{t.title}」沒有列出的欄，依下面的規則自己算：</p>
      <ul className={styles.list}>{list.map(d => <li key={d.name}>{derivedText(d, scenario)}</li>)}</ul></div>)}
    <CaseExerciseBox exercise={exercise} scenario={scenario}/>
    <details className={styles.details}><summary>提示（{exercise.hints.length}）</summary><ul>{exercise.hints.map(h => <li key={h}><Rich text={h}/></li>)}</ul></details>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/>（違反：{ruleLabel(m.rule)}）</li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary>
      <Reference exercise={exercise} scenario={scenario}/>
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}
