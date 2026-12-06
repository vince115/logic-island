import type { LessonContent, LessonMeta } from '@/content/curriculum/schema';
import { misFromBlueprint } from '@/content/curriculum/lessons';
import type { CaseExercise, CaseLessonContent, CaseScenario } from '@/lib/case/types';

/*
 * MIS-2 (CA7, CA9, CA8): case-analysis data worked out by hand (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §14) and
 * a synthetic MIS07-shaped lesson (kpi-dashboard) that uses every new part: derived columns of each kind, totals, the
 * ratio query, rankings within groups, a matrix counting several values, quality rules of each kind, the violations
 * query, the rules exercise, bar and line charts (one with a truncated axis), the chart query and a grid decision
 * table. It passes validateContent and the publish gate; no lesson file uses it and it is never in the curriculum.
 */

/**
 * §5.1's funnel: 20,000 → 8,000 → 1,600 → 800 → 600. Step conversion (change ratio, one decimal): blank, 40.0, 20.0,
 * 50.0, 75.0, so the worst step is 加入購物車 (20.0%); overall 600 ÷ 20,000 = 3.0%.
 */
export const funnel = (): CaseScenario => ({
  id: 'funnel', title: '島嶼書店的轉換漏斗', description: '一週內網站各階段的人數，每一階段都是從上一階段進來的人。',
  tables: [{ id: 'stages', title: '漏斗各階段人數', head: ['階段', '人數'], numeric: ['人數'], key: '階段',
    rows: [['造訪', '20000'], ['瀏覽商品', '8000'], ['加入購物車', '1600'], ['結帳', '800'], ['付款完成', '600']],
    derive: [{ name: '逐步轉換率（%）', op: 'change', a: '人數', mode: 'ratio', decimals: 1 }] }],
  charts: [{ id: 'funnel-bar', title: '各階段人數', table: 'stages', kind: 'bar', x: '階段', series: ['人數'], highlight: ['加入購物車'] }],
});
/**
 * Six months of one store (萬元). 毛利 = 營收 − 成本 (shown): 40, 47, 36, 54, 49, 60. 毛利率 = 毛利 ÷ 營收 × 100%, one
 * decimal: 33.3, 35.6, 28.6, 36.0, 34.0, 37.5. 月增率 (growth): blank, 10.0, −4.5 (−6 ÷ 132 = −4.545…), 19.0, −4.0, 11.1,
 * so the lowest is 3月. 營收差 (diff): blank, 12, −6, 24, −6, 16. 累計營收 (shown): 120, 252, 378, 528, 672, 832.
 * The bar chart starts its axis at 100: 6月 looks (160 − 100) ÷ (120 − 100) = 3.00 times 1月, but is 160 ÷ 120 = 1.33.
 */
export const months = (): CaseScenario => ({
  id: 'months', title: '海風茶飲中山店的月報', description: '上半年每個月的營收與成本（萬元）。',
  tables: [{ id: 'monthly', title: '中山店月報', head: ['月份', '營收（萬元）', '成本（萬元）'], numeric: ['營收（萬元）', '成本（萬元）'],
    rows: [['1月', '120', '80'], ['2月', '132', '85'], ['3月', '126', '90'], ['4月', '150', '96'], ['5月', '144', '95'], ['6月', '160', '100']],
    derive: [
      { name: '毛利（萬元）', op: 'sub', a: { column: '營收（萬元）' }, b: { column: '成本（萬元）' }, decimals: 0, show: true },
      { name: '毛利率（%）', op: 'div', a: { column: '毛利（萬元）' }, b: { column: '營收（萬元）' }, percent: true, decimals: 1 },
      { name: '月增率（%）', op: 'change', a: '營收（萬元）', mode: 'growth', decimals: 1 },
      { name: '營收差（萬元）', op: 'change', a: '營收（萬元）', mode: 'diff', decimals: 0 },
      { name: '累計營收（萬元）', op: 'cumulative', a: '營收（萬元）', decimals: 0, show: true },
    ] }],
  charts: [
    { id: 'trend', title: '營收與成本的走勢', table: 'monthly', kind: 'line', x: '月份', series: ['營收（萬元）', '成本（萬元）', '毛利（萬元）'] },
    { id: 'cut', title: '營收（截斷的數值軸）', table: 'monthly', kind: 'bar', x: '月份', series: ['營收（萬元）'], axisFrom: '100', highlight: ['1月', '6月'] },
  ],
});
/**
 * Six stores. By region: 營收 sums 北區 200, 南區 300, 東區 70; averages 100, 100, 70 (北區 and 南區 tie); ranges 40, 90, 0;
 * counts 2, 3, 1. 差額 = 營收 − 目標: 20, −20, 30, −10, −20, 10; its absolute value 20, 20, 30, 10, 20, 10. 達成率 (whole %):
 * 120, 80, 125, 90, 75, 117 (116.66…); 等級 (bins 100 → 3, 90 → 2, 0 → 1): 3, 1, 3, 2, 1, 3. 店員 = 營收 ÷ 25 rounded up:
 * 5 (4.8), 4 (3.2), 6, 4 (3.6), 3 (2.4), 3 (2.8), total 25; rounded half up it would be 5, 3, 6, 4, 2, 3 = 23.
 */
export const stores = (): CaseScenario => ({
  id: 'stores', title: '各門市的業績', description: '六家門市本月的營收與目標（萬元），以及每 25 萬元營收需要一位店員的排班規則。',
  tables: [{ id: 'branches', title: '門市業績', head: ['門市', '地區', '營收（萬元）', '目標（萬元）'], numeric: ['營收（萬元）', '目標（萬元）'],
    rows: [['A1', '北區', '120', '100'], ['A2', '北區', '80', '100'], ['B1', '南區', '150', '120'], ['B2', '南區', '90', '100'], ['B3', '南區', '60', '80'], ['C1', '東區', '70', '60']],
    derive: [
      { name: '差額（萬元）', op: 'sub', a: { column: '營收（萬元）' }, b: { column: '目標（萬元）' }, decimals: 0 },
      { name: '差距（萬元）', op: 'abs', a: { column: '差額（萬元）' }, decimals: 0 },
      { name: '達成率（%）', op: 'div', a: { column: '營收（萬元）' }, b: { column: '目標（萬元）' }, percent: true, decimals: 0 },
      { name: '等級', op: 'bin', a: '達成率（%）', bins: [{ min: '100', label: '3' }, { min: '90', label: '2' }, { min: '0', label: '1' }] },
      { name: '店員（人）', op: 'div', a: { column: '營收（萬元）' }, b: { value: '25' }, decimals: 0, round: 'up' },
      { name: '加成後營收（萬元）', op: 'mul', a: { column: '營收（萬元）' }, b: { value: '1.05' }, decimals: 1 },
    ] }],
});
/**
 * RFM with fixed thresholds (§5.6): R分 (bins 91 → 1, 31 → 2, 0 → 3), F分 (10 → 3, 4 → 2, 0 → 1); 族群 from the grid
 * table: C01 3/3 忠誠, C02 3/2 潛力, C03 2/2 潛力, C04 1/1 沉睡, C05 1/3 沉睡, C06 3/1 潛力. 總分 = R分 + F分: 6, 5, 4, 2, 4, 4.
 * Counts by 族群: 潛力 3, 沉睡 2, 忠誠 1; average M: 忠誠 5,000, 沉睡 4,250, 潛力 1,766.67.
 */
export const rfm = (): CaseScenario => ({
  id: 'rfm', title: '會員的 RFM 分群', description: '六位會員最近一次消費距今的天數（R）、一年的消費次數（F）與金額（M），以本課固定的門檻分級後查表得到族群。',
  tables: [{ id: 'members', title: '會員資料', head: ['顧客', 'R（天）', 'F（次）', 'M（元）'], numeric: ['R（天）', 'F（次）', 'M（元）'],
    rows: [['C01', '10', '12', '5000'], ['C02', '20', '5', '2000'], ['C03', '45', '8', '3000'], ['C04', '120', '2', '500'], ['C05', '200', '15', '8000'], ['C06', '5', '1', '300']],
    derive: [
      { name: 'R分', op: 'bin', a: 'R（天）', bins: [{ min: '91', label: '1' }, { min: '31', label: '2' }, { min: '0', label: '3' }] },
      { name: 'F分', op: 'bin', a: 'F（次）', bins: [{ min: '10', label: '3' }, { min: '4', label: '2' }, { min: '0', label: '1' }] },
      { name: '族群', op: 'rule', table: 'segments', inputs: { r: 'R分', f: 'F分' } },
      { name: '總分', op: 'add', a: { column: 'R分' }, b: { column: 'F分' }, decimals: 0 },
    ] }],
  decisionTables: [{ id: 'segments', title: 'RFM 族群（本課的教學模型）', grid: true,
    conditions: [{ id: 'r', label: 'R分', values: ['3', '2', '1'] }, { id: 'f', label: 'F分', values: ['3', '2', '1'] }],
    actions: [{ id: 'loyal', label: '忠誠' }, { id: 'potential', label: '潛力' }, { id: 'sleeping', label: '沉睡' }],
    rules: [{ id: 'G1', when: { r: '3', f: '3' }, then: ['loyal'] }, { id: 'G2', when: { r: '3', f: '2' }, then: ['potential'] }, { id: 'G3', when: { r: '3', f: '1' }, then: ['potential'] },
      { id: 'G4', when: { r: '2' }, then: ['potential'] }, { id: 'G5', when: { r: '1' }, then: ['sleeping'] }] }],
});
/** §5.6's expected value: 甲 0.3 × 1,200,000 + 0.5 × 400,000 + 0.2 × (−300,000) = 500,000; 乙 160,000 + 300,000 + 20,000 = 480,000. */
export const options = (): CaseScenario => ({
  id: 'options', title: '兩個方案的期望值', description: '每個方案在三種情況下的機率與報酬（元）；每個方案的機率合計為 1。',
  tables: [{ id: 'payoffs', title: '方案的報酬', head: ['方案', '情況', '機率', '報酬（元）'], numeric: ['機率', '報酬（元）'], totals: [{ column: '機率', group: '方案', equals: '1' }],
    rows: [['甲', '好', '0.3', '1200000'], ['甲', '普通', '0.5', '400000'], ['甲', '差', '0.2', '-300000'], ['乙', '好', '0.2', '800000'], ['乙', '普通', '0.6', '500000'], ['乙', '差', '0.2', '100000']] }],
  cards: [{ id: 't-plan', text: '訂定年度行銷預算' }, { id: 't-run', text: '執行社群廣告' }],
});
/**
 * A customer master with problems of every kind (as-of 2026-11-30). Rules: 電話必填 → C002; 電話十位數字 → C003 (dashes);
 * Email 格式 → C003; Email 不重複（正規化）→ C001, C004; 縣市 → C005 (高雄); 年齡 0–120 → C004; 門市代碼 in stores → C004;
 * 電話 same as ERP → C003, C004 (C002 blank, C005 not in ERP: not judged); 一年內更新 → C003 (689 days; C005's date does not
 * exist, so it is not judged); 日期格式 → C005. Rows breaking any rule: C001–C005; C006 passes every rule.
 */
export const customers = (): CaseScenario => ({
  id: 'customers', title: '會員主檔的資料品質', description: 'CRM 的會員主檔、ERP 的客戶電話與門市清單；以規則庫檢查會員主檔（資料以 2026-11-30 為準）。',
  tables: [
    { id: 'crm', title: 'CRM 會員主檔', key: '編號', head: ['編號', '電話', 'Email', '縣市', '年齡', '門市代碼', '最後更新'],
      rows: [['C001', '0912345678', 'ming@example.com', '台北市', '34', 'S01', '2026-10-01'], ['C002', '', 'hua@example.com', '新北市', '28', 'S02', '2026-11-15'],
        ['C003', '0922-333-444', 'tong@example', '台中市', '45', 'S01', '2025-01-10'], ['C004', '0933444555', 'MING@example.com', '台北市', '130', 'S09', '2026-09-30'],
        ['C005', '0944555666', 'qiang@example.com', '高雄', '52', 'S02', '2026-02-30'], ['C006', '0955666777', 'yi@example.com', '新北市', '39', 'S01', '2026-11-01']] },
    { id: 'erp', title: 'ERP 客戶電話', key: '編號', head: ['編號', '電話'],
      rows: [['C001', '0912345678'], ['C003', '0922333444'], ['C004', '0933444000'], ['C006', '0955666777'], ['C009', '0999000111']] },
    { id: 'shops', title: '門市清單', head: ['代碼', '門市'], rows: [['S01', '中山店'], ['S02', '板橋店'], ['S03', '台中店']] },
  ],
  rules: [
    { id: 'phone-required', label: '電話必填', dimension: '完整性', table: 'crm', column: '電話', check: 'required' },
    { id: 'phone-digits', label: '電話是十位數字', dimension: '有效性', table: 'crm', column: '電話', check: 'format', format: 'digits', length: 10 },
    { id: 'email-format', label: 'Email 格式正確', dimension: '有效性', table: 'crm', column: 'Email', check: 'format', format: 'email' },
    { id: 'email-unique', label: 'Email 不重複', dimension: '唯一性', table: 'crm', column: 'Email', check: 'unique', normalize: true },
    { id: 'city', label: '縣市是清單中的名稱', dimension: '有效性', table: 'crm', column: '縣市', check: 'one-of', values: ['台北市', '新北市', '台中市', '高雄市'] },
    { id: 'age', label: '年齡在 0 到 120 之間', dimension: '正確性', table: 'crm', column: '年齡', check: 'range', min: '0', max: '120' },
    { id: 'shop', label: '門市代碼存在', dimension: '一致性', table: 'crm', column: '門市代碼', check: 'in', ref: { table: 'shops', column: '代碼' } },
    { id: 'erp-phone', label: '電話與 ERP 相同', dimension: '一致性', table: 'crm', column: '電話', check: 'same-as', ref: { table: 'erp', key: '編號', column: '電話' } },
    { id: 'fresh', label: '一年內更新過', dimension: '時效性', table: 'crm', column: '最後更新', check: 'not-older', days: 365, asOf: '2026-11-30' },
    { id: 'date-format', label: '更新日期是存在的日期', dimension: '有效性', table: 'crm', column: '最後更新', check: 'format', format: 'date' },
  ],
});

const common = (id: string, title: string, scenario: string) => ({ id, title, scenario, statement: `${title}：依情境的資料與本課固定的規則作答。`,
  hints: ['先讀情境的表格與算式，再回到題目。'], explanation: '答案由情境的資料與本課固定的規則算出。' });

export const misExercises = (): CaseExercise[] => [
  { ...common('m-drop', '流失最嚴重的階段', 'funnel'), kind: 'field',
    blank: { id: 'value', label: '逐步轉換率最低的階段', query: { query: 'rank', table: 'stages', by: { column: '逐步轉換率（%）' }, order: 'asc', label: '階段', position: 1 } },
    mistakes: [{ answer: { value: '付款完成' }, rule: 'value.wrong', why: '人數最少的階段不是轉換率最低的階段。' }] },
  { ...common('m-overall', '整體轉換率', 'funnel'), kind: 'number',
    blank: { id: 'value', label: '整體轉換率（%，一位小數）', query: { query: 'ratio', of: { query: 'cell', table: 'stages', column: '人數', where: [{ column: '階段', op: '==', value: '付款完成' }] },
      to: { query: 'cell', table: 'stages', column: '人數', where: [{ column: '階段', op: '==', value: '造訪' }] }, percent: true, decimals: 1 } },
    mistakes: [{ answer: { value: '75' }, rule: 'value.wrong', why: '把最後一步的轉換率當成整體轉換率。' }] },
  { ...common('m-months', '月報的指標', 'months'), kind: 'table', blanks: [
      { id: 'margin', label: '3月的毛利率（%）', query: { query: 'cell', table: 'monthly', column: '毛利率（%）', where: [{ column: '月份', op: '==', value: '3月' }] } },
      { id: 'lowest', label: '月增率最低的月份', query: { query: 'rank', table: 'monthly', by: { column: '月增率（%）' }, order: 'asc', label: '月份', position: 1 } },
      { id: 'diff', label: '6月比5月多了多少營收（萬元）', query: { query: 'cell', table: 'monthly', column: '營收差（萬元）', where: [{ column: '月份', op: '==', value: '6月' }] } },
    ],
    mistakes: [{ answer: { margin: '28.6', lowest: '5月', diff: '16' }, rule: 'value.wrong', why: '5月少了 6 萬元，但 3月是從比較高的 132 萬元減少，比率較低。' }] },
  { ...common('m-chart', '截斷的數值軸', 'months'), kind: 'table', blanks: [
      { id: 'looks', label: '圖上 6月的長條看起來是 1月的幾倍（兩位小數）', query: { query: 'chart', chart: 'cut', metric: 'visual-ratio', a: '6月', b: '1月', decimals: 2 } },
      { id: 'is', label: '6月的營收實際是 1月的幾倍（兩位小數）', query: { query: 'chart', chart: 'cut', metric: 'actual-ratio', a: '6月', b: '1月', decimals: 2 } },
    ],
    mistakes: [{ answer: { looks: '1.33', is: '1.33' }, rule: 'value.wrong', why: '長條從 100 開始畫，看起來的倍數不是實際的倍數。' }] },
  { ...common('m-regions', '各地區與各門市', 'stores'), kind: 'table', blanks: [
      { id: 'top', label: '營收合計最高的地區', query: { query: 'rank', table: 'branches', by: { column: '營收（萬元）' }, order: 'desc', label: '地區', group: '地區', agg: 'sum', position: 1 } },
      { id: 'spread', label: '門市營收差距（最大減最小）最大的地區', query: { query: 'rank', table: 'branches', by: { column: '營收（萬元）' }, order: 'desc', label: '地區', group: '地區', agg: 'range', position: 1 } },
      { id: 'grade3', label: '等級 3 的門市有幾家', query: { query: 'count', table: 'branches', where: [{ column: '等級', op: '==', value: 3 }], unit: '家' } },
      { id: 'staff', label: '全部門市需要的店員（人）', query: { query: 'sum', table: 'branches', column: '店員（人）', unit: '人' } },
    ],
    mistakes: [{ answer: { top: '南區', spread: '南區', grade3: '3', staff: '23' }, rule: 'value.wrong', why: '店員要無條件進位：4.8 人要排 5 人，不是四捨五入。' }] },
  { ...common('m-rfm', 'RFM 族群', 'rfm'), kind: 'table', blanks: [
      { id: 'potential', label: '潛力族群有幾位', query: { query: 'count', table: 'members', where: [{ column: '族群', op: '==', value: '潛力' }], unit: '位' } },
      { id: 'loyal', label: '忠誠族群的顧客', query: { query: 'select', table: 'members', column: '顧客', where: [{ column: '族群', op: '==', value: '忠誠' }] } },
      { id: 'sizes', label: '族群依人數由多到少', query: { query: 'rank', table: 'members', order: 'desc', label: '族群', group: '族群', agg: 'count' } },
      { id: 'richest', label: '平均消費金額最高的族群', query: { query: 'rank', table: 'members', by: { column: 'M（元）' }, order: 'desc', label: '族群', group: '族群', agg: 'avg', position: 1 } },
    ],
    mistakes: [{ answer: { potential: '3', loyal: 'C01', sizes: '潛力 → 沉睡 → 忠誠', richest: '沉睡' }, rule: 'value.wrong', why: '沉睡族群有一位大戶，但平均仍比忠誠族群低。' }] },
  { ...common('m-ev', '期望值', 'options'), kind: 'table', blanks: [
      { id: 'a', label: '方案甲的期望值（元）', query: { query: 'sum', table: 'payoffs', by: { product: ['機率', '報酬（元）'] }, where: [{ column: '方案', op: '==', value: '甲' }], unit: '元' } },
      { id: 'best', label: '期望值較高的方案', query: { query: 'rank', table: 'payoffs', by: { product: ['機率', '報酬（元）'] }, order: 'desc', label: '方案', group: '方案', agg: 'sum', position: 1 } },
    ],
    mistakes: [{ answer: { a: '1300000', best: '甲' }, rule: 'value.wrong', why: '把報酬直接相加，沒有乘上機率。' }] },
  { ...common('m-raci', '行銷工作的 RACI', 'options'), kind: 'matrix',
    rows: [{ id: 't-plan', label: '訂定年度行銷預算' }, { id: 't-run', label: '執行社群廣告' }],
    columns: [{ id: 'cmo', label: '行銷長' }, { id: 'pm', label: '行銷專員' }, { id: 'fin', label: '財務' }],
    values: [{ id: 'R', label: 'R' }, { id: 'A', label: 'A' }, { id: 'AR', label: 'A／R' }, { id: 'C', label: 'C' }, { id: 'I', label: 'I' }],
    rules: [
      { rule: 'count', label: '每項工作恰好一個 A（A／R 也算）', per: 'row', value: ['A', 'AR'], min: 1, max: 1 },
      { rule: 'count', label: '每項工作至少一個 R（A／R 也算）', per: 'row', value: ['R', 'AR'], min: 1 },
    ],
    reference: { 't-plan|cmo': 'AR', 't-plan|fin': 'C', 't-run|cmo': 'A', 't-run|pm': 'R' },
    mistakes: [{ answer: { 't-plan|cmo': 'AR', 't-plan|pm': 'A', 't-run|cmo': 'A', 't-run|pm': 'R' }, rule: 'matrix.count', why: '預算有兩個當責者：A／R 已經是 A。' }] },
  { ...common('m-quality', '品質檢查的結果', 'customers'), kind: 'table', blanks: [
      { id: 'dupes', label: 'Email 重複的會員', query: { query: 'violations', table: 'crm', rules: ['email-unique'], metric: 'rows' } },
      { id: 'clean', label: '通過所有規則的會員有幾位', query: { query: 'violations', table: 'crm', rules: ['phone-required', 'phone-digits', 'email-format', 'email-unique', 'city', 'age', 'shop', 'erp-phone', 'fresh', 'date-format'], metric: 'passing', unit: '位' } },
      { id: 'complete', label: '電話的完整率（%，一位小數）', query: { query: 'ratio', of: { query: 'count', table: 'crm', where: [{ column: '電話', op: '!=', value: '' }] }, to: { query: 'count', table: 'crm' }, percent: true, decimals: 1 } },
    ],
    mistakes: [{ answer: { dupes: 'C001', clean: '1', complete: '83.3' }, rule: 'value.wrong', why: '大小寫不同的 Email 正規化後是同一個。' }] },
  { ...common('m-rules', '選出電話的品質規則', 'customers'), kind: 'rules', table: 'crm', max: 3,
    bank: ['phone-required', 'phone-digits', 'age', 'city', 'shop'], reference: ['phone-required', 'phone-digits'],
    mistakes: [
      { answer: { 'phone-digits': 'yes' }, rule: 'rules.missed', why: '空白的電話不是格式問題，要另外選必填。' },
      { answer: { 'phone-required': 'yes', 'phone-digits': 'yes', age: 'yes' }, rule: 'rules.extra', why: '年齡的規則抓到電話沒有問題的會員。' },
      { answer: { 'phone-required': 'yes', 'phone-digits': 'yes', age: 'yes', city: 'yes' }, rule: 'rules.too-many', why: '最多選三條規則。' },
    ] },
];

export const misContent = (): CaseLessonContent => ({ scenarios: [funnel(), months(), stores(), rfm(), options(), customers()], exercises: misExercises() });
const show = (id: string) => ({ type: 'example' as const, id });

/** A synthetic MIS07 (電子商務與數位平台, kpi-dashboard) lesson with every CA7, CA8 and CA9 part; passes validateContent and the publish gate. */
export const misLesson = (): LessonContent => ({
  lessonId: 'MIS07', motivation: '電商模式不同，看的指標也不同：轉換漏斗告訴你顧客在哪一步離開，數位行銷指標告訴你每一分錢換到多少成果。',
  sections: [
    { id: 'conversion', title: '轉換漏斗與數位行銷指標', blocks: [
      { type: 'p', text: '電商模式（B2C、B2B、C2C、O2O）的網站都有轉換漏斗：造訪、瀏覽、加入購物車、結帳到付款。逐步轉換率是下一階段除以這一階段，整體轉換率是最後一階段除以第一階段，這些都是常用的數位行銷指標。' },
      show('funnel'), show('months') ] },
    { id: 'grouping', title: '依群組比較與分級', blocks: [
      { type: 'p', text: '平台與雙邊市場的資料常要依地區、族群或方案分組比較。本課的衍生欄依固定的門檻分級，再以決策表查出族群；期望值是機率乘上報酬的合計，每個方案的機率合計為 1。' },
      show('stores'), show('rfm'), show('options') ] },
    { id: 'quality-rules', title: '資料品質規則', blocks: [
      { type: 'p', text: '線上支付與會員資料都要先通過資料品質規則：完整性、唯一性、有效性、一致性與時效性各有規則，選對規則才能抓到有問題的資料，又不誤判沒有問題的資料。' },
      show('customers') ] },
  ],
  examples: [],
  quiz: [
    { id: 'q1', prompt: '漏斗各階段是 20,000、8,000、1,600、800、600 人，整體轉換率是多少？', options: ['3.0%', '75.0%', '20.0%'], answer: 0, explanation: '整體轉換率是最後一階段除以第一階段：600 ÷ 20,000 ＝ 3.0%。' },
    { id: 'q2', prompt: '長條圖的數值軸從 100 開始，160 與 120 的長條看起來差幾倍？', options: ['3 倍', '1.33 倍', '1.6 倍'], answer: 0, explanation: '長條從 100 開始畫，看起來是（160 − 100）÷（120 − 100）＝ 3 倍，實際只有 1.33 倍。' },
    { id: 'q3', prompt: '空白的電話應該由哪一種規則抓到？', options: ['必填', '格式', '唯一'], answer: 0, explanation: '本課的規則中，空白只由必填判斷，其他規則都會跳過空白的格子。' },
    { id: 'q4', prompt: '期望值怎麼算？', options: ['每種情況的機率乘上報酬再加總', '報酬直接相加', '取報酬最大的情況'], answer: 0, explanation: '期望值是每種情況的機率乘上報酬的合計，機率合計要是 1。' },
  ],
  exercises: [],
  cases: misContent(),
});

/** The lesson's metadata: MIS07's outline from the blueprint (kpi-dashboard on case-analysis; CA1, CA7 and CA8 are built). */
export function misMeta(): LessonMeta {
  const o = misFromBlueprint('MIS07', '以示意的電商與會員資料練習衍生欄、圖表與資料品質規則（測試用大綱）。', 50);
  return { lessonId: 'MIS07', islandId: 'information-systems', slug: o.slug, title: o.title, summary: o.summary, learningObjectives: o.objectives,
    difficulty: o.difficulty, estimatedMinutes: o.minutes, prerequisites: o.prerequisites, concepts: o.concepts, apcsRelevance: o.apcs, supportedLanguages: [],
    visualizationType: o.visualization, lessonStatus: 'complete', version: '1.0.0', capabilities: o.capabilities, activity: o.activity };
}
