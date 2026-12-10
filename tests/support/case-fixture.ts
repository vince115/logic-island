import type { LessonContent, LessonMeta } from '@/content/curriculum/schema';
import { saFromBlueprint } from '@/content/curriculum/lessons';
import type { CaseExercise, CaseLessonContent, CaseScenario } from '@/lib/case/types';

/*
 * SA-0a: case-analysis data checked by hand (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md, "SA-0a 實作紀錄"), and a
 * synthetic SA03-shaped lesson that uses every exercise kind and passes validateContent and the publish gate. No real
 * lesson file uses it, and it is never registered in the curriculum (the island is prepared, not published).
 */

/** Work items, deliverables and phases of a campus library project. */
export const campus = (): CaseScenario => ({
  id: 'campus', title: '校園圖書館借還書系統', description: '資訊組要把紙本借書登記改成系統，以下是專案的工作項目、交付物與階段。',
  cards: [
    { id: 'w1', text: '估算專案的預算與時程' }, { id: 'w2', text: '訪談館員，整理借還書流程的問題', source: '館員訪談' },
    { id: 'w3', text: '畫出資料表與借書畫面的設計' }, { id: 'w4', text: '撰寫借書功能的程式' },
    { id: 'w5', text: '撰寫並執行借書功能的單元測試' }, { id: 'w6', text: '把系統安裝到圖書館的伺服器並訓練館員' },
    { id: 'w7', text: '修正上線後回報的逾期罰款計算錯誤' },
    { id: 'd1', text: '可行性報告' }, { id: 'd2', text: '需求規格書' }, { id: 'd3', text: '系統設計書' }, { id: 'd4', text: '測試報告' },
    { id: 'p-plan', text: '規劃' }, { id: 'p-analysis', text: '分析' }, { id: 'p-design', text: '設計' }, { id: 'p-build', text: '實作' },
    { id: 'p-test', text: '測試' }, { id: 'p-deploy', text: '上線' },
    { id: 'g-backup', text: '備份舊系統資料' }, { id: 'g-migrate', text: '轉移資料' }, { id: 'g-train', text: '訓練館員' },
    { id: 'g-notice', text: '公告上線日期' }, { id: 'g-switch', text: '切換到新系統' },
  ],
});
/** Stories with estimates; the sprint's capacity for Must is 8 points. Must S1 + S2 = 3 + 3 = 6. */
export const stories = (): CaseScenario => ({
  id: 'stories', title: '第一個版本的使用者故事', description: '產品負責人列出五個故事與估點，第一個版本的容量是 8 點。',
  cards: [{ id: 'S1', text: 'S1 讀者可以用學號登入' }, { id: 'S2', text: 'S2 讀者可以查詢書目' }, { id: 'S3', text: 'S3 讀者可以線上續借' },
    { id: 'S4', text: 'S4 館員可以匯出月報表' }, { id: 'S5', text: 'S5 讀者可以替書評分' }],
  tables: [{ id: 'estimates', title: '故事的估點', head: ['故事', '估點'], rows: [['S1', '3'], ['S2', '3'], ['S3', '5'], ['S4', '2'], ['S5', '1']], numeric: ['估點'] }],
});
/**
 * Defects found in each phase and what fixing one costs there (illustrative). Cost per phase = count × unit cost:
 * 4 × 200 = 800, 6 × 500 = 3,000, 10 × 1,200 = 12,000, 5 × 3,000 = 15,000, 2 × 15,000 = 30,000; total 60,800.
 * Phases with more than 5 defects: 設計 (6) and 實作 (10), so 2. Unit cost ≥ 1,200: 實作, 測試, 上線後.
 * Kanban: only 開發 (5 cards, limit 4) is over its WIP limit.
 */
export const defects = (): CaseScenario => ({
  id: 'defects', title: '各階段發現的缺陷', description: '同一個專案在各階段發現的缺陷數，以及在那個階段修正一個缺陷的成本。',
  tables: [
    { id: 'found', title: '缺陷與修正成本', head: ['階段', '缺陷數', '每個缺陷的修正成本（元）'],
      rows: [['需求', '4', '200'], ['設計', '6', '500'], ['實作', '10', '1200'], ['測試', '5', '3000'], ['上線後', '2', '15000']], numeric: ['缺陷數', '每個缺陷的修正成本（元）'] },
    { id: 'kanban', title: '看板快照', head: ['欄', '卡片數', 'WIP 上限'], rows: [['分析', '3', '3'], ['開發', '5', '4'], ['測試', '2', '3']], numeric: ['卡片數', 'WIP 上限'] },
  ],
});
/**
 * Choosing a method: conditions 需求穩定 (是/否), 團隊規模 (小/大), 法規要求嚴格 (是/否): 8 combinations. R1 (法規 是) → V 模型
 * covers 4; R2 (法規 否, 需求 是) → 迭代增量 covers 2; R3 (否, 小, 否) → Scrum; R4 (否, 大, 否) → 迭代增量. Complete, no
 * contradiction, 4 rules.
 */
export const methods = (): CaseScenario => ({
  id: 'methods', title: '方法論決策表', description: '資訊組依三個條件決定新專案用哪一種開發方法。',
  decisionTables: [{ id: 'choose', title: '選擇開發方法',
    conditions: [{ id: 'req', label: '需求穩定', values: ['是', '否'] }, { id: 'size', label: '團隊規模', values: ['小', '大'] }, { id: 'reg', label: '法規要求嚴格', values: ['是', '否'] }],
    actions: [{ id: 'v', label: 'V 模型' }, { id: 'scrum', label: 'Scrum' }, { id: 'iter', label: '迭代增量' }],
    rules: [{ id: 'R1', when: { reg: '是' }, then: ['v'] }, { id: 'R2', when: { req: '是', reg: '否' }, then: ['iter'] },
      { id: 'R3', when: { req: '否', size: '小', reg: '否' }, then: ['scrum'] }, { id: 'R4', when: { req: '否', size: '大', reg: '否' }, then: ['iter'] }] }],
});
/**
 * Cash flows at 5%: N = −100,000, 40,000, 40,000, 40,000; cumulative −100,000, −60,000, −20,000, 20,000 → payback
 * 2 + 20,000 ÷ 40,000 = 2.5 years. Costs 130,000, benefits 150,000 → ROI 20,000 ÷ 130,000 = 15.3846…% → 15.4%.
 * NPV = −100,000 + 40,000 × (1/1.05 + 1/1.05² + 1/1.05³) = −100,000 + 108,929.921… = 8,929.921… → 8,930 元.
 * Year 1 discounted: 40,000 ÷ 1.05 = 38,095.238… → 38,095.
 */
export const finance = (): CaseScenario => ({
  id: 'finance', title: '借還書系統的現金流量', description: '第 0 年投入建置成本，之後三年每年節省的人力是效益，維護費是成本。',
  finance: { rateBasisPoints: 500, years: [{ cost: 100000, benefit: 0 }, { cost: 10000, benefit: 50000 }, { cost: 10000, benefit: 50000 }, { cost: 10000, benefit: 50000 }] },
});
/** The same cash flows worked out on the page (an example only: no exercise may ask about it). */
export const workedFinance = (): CaseScenario => ({ ...finance(), id: 'worked', title: '算給你看：回收期、ROI 與 NPV', finance: { ...finance().finance!, worked: true } });
/** Net 20,000 a year after 100,000: cumulative −40,000 after year 3, so it never pays back within the data. */
export const slow = (): CaseScenario => ({
  id: 'slow', title: '效益太小的方案', description: '另一個方案每年只節省兩萬元。',
  finance: { rateBasisPoints: 500, years: [{ cost: 100000, benefit: 0 }, { cost: 0, benefit: 20000 }, { cost: 0, benefit: 20000 }, { cost: 0, benefit: 20000 }] },
});

const common = (id: string, title: string, scenario: string) => ({ id, title, scenario, statement: `${title}：依情境的資料作答。`,
  hints: ['先讀情境的表格與清單，再回到題目。'], explanation: '答案由情境的資料與本課固定的規則決定。' });

export const exercises = (): CaseExercise[] => [
  { ...common('x-phases', '工作項目屬於哪個階段', 'campus'), kind: 'classify', items: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'],
    categories: [{ id: 'plan', label: '規劃' }, { id: 'analysis', label: '分析' }, { id: 'design', label: '設計' }, { id: 'build', label: '實作' },
      { id: 'test', label: '測試' }, { id: 'deploy', label: '上線' }, { id: 'maintain', label: '維護' }],
    answer: { w1: 'plan', w2: 'analysis', w3: 'design', w4: 'build', w5: 'test', w6: 'deploy', w7: 'maintain' }, accept: { w5: ['build'] },
    mistakes: [
      { answer: { w1: 'plan', w2: 'analysis', w3: 'design', w4: 'build', w5: 'design', w6: 'deploy', w7: 'maintain' }, rule: 'classify.category', why: '把撰寫單元測試當成設計。' },
      { answer: { w1: 'plan', w2: 'analysis', w3: 'design', w4: 'build', w5: 'test', w6: 'deploy' }, rule: 'classify.missing', why: '漏掉上線後的修正，維護也是生命週期的一部分。' },
    ] },
  { ...common('x-deliverables', '交付物配對階段', 'campus'), kind: 'classify', items: ['d1', 'd2', 'd3', 'd4'], distinct: true,
    categories: [{ id: 'plan', label: '規劃' }, { id: 'analysis', label: '分析' }, { id: 'design', label: '設計' }, { id: 'test', label: '測試' }],
    answer: { d1: 'plan', d2: 'analysis', d3: 'design', d4: 'test' },
    mistakes: [{ answer: { d1: 'plan', d2: 'design', d3: 'design', d4: 'test' }, rule: 'classify.distinct', why: '把需求規格書也放到設計，兩份交付物擠在同一個階段。' }] },
  { ...common('x-moscow', 'MoSCoW 與容量', 'stories'), kind: 'classify', items: ['S1', 'S2', 'S3', 'S4', 'S5'],
    categories: [{ id: 'must', label: 'Must' }, { id: 'should', label: 'Should' }, { id: 'could', label: 'Could' }, { id: 'wont', label: 'Won\'t' }],
    answer: { S1: 'must', S2: 'must', S3: 'should', S4: 'could', S5: 'wont' }, accept: { S3: ['must'], S4: ['should', 'must'], S5: ['could'] },
    limits: { table: 'estimates', match: '故事', column: '估點', max: { must: 8 } },
    mistakes: [{ answer: { S1: 'must', S2: 'must', S3: 'must', S4: 'could', S5: 'wont' }, rule: 'classify.limit', why: '續借也放進 Must，合計 11 點超過容量 8 點。' }] },
  { ...common('x-sdlc', '排出生命週期的階段', 'campus'), kind: 'order', items: ['p-test', 'p-plan', 'p-design', 'p-analysis', 'p-deploy', 'p-build'],
    before: [['p-plan', 'p-analysis'], ['p-analysis', 'p-design'], ['p-design', 'p-build'], ['p-build', 'p-test'], ['p-test', 'p-deploy']],
    mistakes: [
      { answer: { order: 'p-plan,p-analysis,p-design,p-test,p-build,p-deploy' }, rule: 'order.before', why: '先測試再實作：沒有程式可以測。' },
      { answer: { order: 'p-plan,p-analysis,p-design,p-build,p-test' }, rule: 'order.missing', why: '少排了上線。' },
    ] },
  { ...common('x-golive', '上線檢查清單', 'campus'), kind: 'order', items: ['g-switch', 'g-train', 'g-backup', 'g-notice', 'g-migrate'],
    before: [['g-backup', 'g-migrate'], ['g-migrate', 'g-switch'], ['g-train', 'g-switch'], ['g-notice', 'g-switch']],
    mistakes: [{ answer: { order: 'g-backup,g-train,g-notice,g-switch,g-migrate' }, rule: 'order.before', why: '資料還沒轉移就切換到新系統。' }] },
  { ...common('x-trace', '需求追溯矩陣', 'stories'), kind: 'matrix',
    rows: [{ id: 'R1', label: 'R1 登入' }, { id: 'R2', label: 'R2 查詢書目' }, { id: 'R3', label: 'R3 續借' }],
    columns: [{ id: 'D1', label: 'D1 帳號模組' }, { id: 'D2', label: 'D2 借閱模組' }, { id: 'T1', label: 'T1 登入測試' }, { id: 'T2', label: 'T2 查詢測試' }, { id: 'T3', label: 'T3 續借測試' }],
    values: [{ id: 'x', label: '✓' }],
    rules: [
      { rule: 'count', label: '每個需求至少對應一個設計元素', per: 'row', value: 'x', min: 1, of: ['D1', 'D2'] },
      { rule: 'count', label: '每個需求至少有一個測試', per: 'row', value: 'x', min: 1, of: ['T1', 'T2', 'T3'] },
      { rule: 'count', label: '每個測試都驗證某個需求（沒有孤兒測試）', per: 'column', value: 'x', min: 1, lines: ['T1', 'T2', 'T3'] },
      { rule: 'cell', label: '查詢書目由查詢測試驗證', row: 'R2', column: 'T2', value: 'x', must: true },
    ],
    reference: { 'R1|D1': 'x', 'R1|T1': 'x', 'R2|D1': 'x', 'R2|T2': 'x', 'R3|D2': 'x', 'R3|T3': 'x' },
    mistakes: [
      { answer: { 'R1|D1': 'x', 'R1|T1': 'x', 'R2|D1': 'x', 'R2|T2': 'x', 'R3|D2': 'x' }, rule: 'matrix.count', why: '續借沒有測試，續借測試也變成孤兒。' },
      { answer: { 'R1|D1': 'x', 'R1|T1': 'x', 'R2|D1': 'x', 'R2|T1': 'x', 'R3|D2': 'x', 'R3|T3': 'x', 'R1|T2': 'x' }, rule: 'matrix.cell', why: '把查詢書目接到登入測試。' },
    ] },
  { ...common('x-total-cost', '修正成本合計', 'defects'), kind: 'number',
    blank: { id: 'value', label: '各階段的修正成本合計（元）', query: { query: 'sum', table: 'found', by: { product: ['缺陷數', '每個缺陷的修正成本（元）'] }, unit: '元' } },
    mistakes: [{ answer: { value: '19900' }, rule: 'value.wrong', why: '只把每個缺陷的成本加起來，沒有乘上缺陷數。' }, { answer: { value: '很多' }, rule: 'value.format', why: '要填數字。' }] },
  { ...common('x-costliest', '最貴的階段', 'defects'), kind: 'field',
    blank: { id: 'value', label: '修正成本最高的階段', query: { query: 'rank', table: 'found', by: { product: ['缺陷數', '每個缺陷的修正成本（元）'] }, order: 'desc', label: '階段', position: 1 } },
    mistakes: [{ answer: { value: '實作' }, rule: 'value.wrong', why: '實作的缺陷最多，但成本最高的是上線後。' }] },
  { ...common('x-counts', '從表格讀出的值', 'defects'), kind: 'table', blanks: [
      { id: 'many', label: '缺陷數超過 5 的階段有幾個', query: { query: 'count', table: 'found', where: [{ column: '缺陷數', op: '>', value: 5 }], unit: '個' } },
      { id: 'test', label: '測試階段的缺陷數', query: { query: 'cell', table: 'found', column: '缺陷數', where: [{ column: '階段', op: '==', value: '測試' }] } },
      { id: 'pricey', label: '修正一個缺陷至少 1,200 元的階段', query: { query: 'select', table: 'found', column: '階段', where: [{ column: '每個缺陷的修正成本（元）', op: '>=', value: 1200 }] } },
      { id: 'wip', label: '超過 WIP 上限的欄', query: { query: 'select', table: 'kanban', column: '欄', where: [{ column: '卡片數', op: '>', other: 'WIP 上限' }] } },
    ],
    mistakes: [{ answer: { many: '3', test: '5', pricey: '實作、測試、上線後', wip: '開發' }, rule: 'value.wrong', why: '把等於 5 的測試也算成超過 5。' }] },
  { ...common('x-most', '缺陷最多的階段', 'defects'), kind: 'choice',
    query: { query: 'rank', table: 'found', by: { column: '缺陷數' }, order: 'desc', label: '階段', position: 1 },
    options: [{ value: '實作', label: '實作' }, { value: '測試', label: '測試' }, { value: '上線後', label: '上線後' }],
    mistakes: [{ answer: { choice: '2' }, rule: 'choice.wrong', why: '上線後的修正最貴，不是缺陷最多。' }] },
  { ...common('x-method', '查出適用的方法', 'methods'), kind: 'choice',
    query: { query: 'rule', table: 'choose', when: { req: '否', size: '小', reg: '否' } },
    options: [{ value: 'v', label: 'V 模型' }, { value: 'scrum', label: 'Scrum' }, { value: 'iter', label: '迭代增量' }],
    mistakes: [{ answer: { choice: '0' }, rule: 'choice.wrong', why: '法規要求不嚴格，不適用 R1。' }] },
  { ...common('x-complete', '補完決策表', 'methods'), kind: 'decision-table', table: 'choose', blanks: [{ rule: 'R3' }, { rule: 'R4', fields: ['size'] }],
    mistakes: [
      { answer: { 'R3.req': '否', 'R3.size': '-', 'R3.reg': '否', 'R3.v': 'no', 'R3.scrum': 'yes', 'R3.iter': 'no', 'R4.size': '大' }, rule: 'decision.contradiction', why: 'R3 不分團隊規模，和 R4 在大團隊時互相矛盾。' },
      { answer: { 'R3.req': '否', 'R3.size': '小', 'R3.reg': '否', 'R3.v': 'no', 'R3.scrum': 'yes', 'R3.iter': 'no', 'R4.size': '小' }, rule: 'decision.incomplete', why: 'R3 與 R4 都寫成小團隊，大團隊沒有規則。' },
      { answer: { 'R3.req': '否', 'R3.size': '小', 'R3.reg': '否', 'R3.v': 'no', 'R3.scrum': 'no', 'R3.iter': 'yes', 'R4.size': '大' }, rule: 'decision.differs', why: '小團隊、需求不穩定時政策是 Scrum。' },
      { answer: { 'R3.req': '否', 'R3.size': '小', 'R4.size': '大' }, rule: 'decision.missing', why: '還有空格沒有填。' },
    ] },
  { ...common('x-feasibility', '回收期、ROI 與 NPV', 'finance'), kind: 'table', blanks: [
      { id: 'payback', label: '回收期（年，一位小數）', query: { query: 'finance', metric: 'payback' } },
      { id: 'roi', label: 'ROI（%，一位小數）', query: { query: 'finance', metric: 'roi' } },
      { id: 'npv', label: 'NPV（元，整數）', query: { query: 'finance', metric: 'npv' } },
      { id: 'cum2', label: '第 2 年底的累計現金流量（元）', query: { query: 'finance', metric: 'cumulative', year: 2 } },
    ],
    mistakes: [{ answer: { payback: '3', roi: '15.4', npv: '8930', cum2: '-20000' }, rule: 'value.wrong', why: '回收期只數到累計轉正的那一年，沒有算出年中的比例。' },
      { answer: { payback: '2.5', roi: '15.4', npv: '20000', cum2: '-20000' }, rule: 'value.wrong', why: 'NPV 沒有折現，直接把淨現金流量相加。' }] },
  { ...common('x-never', '會不會回收', 'slow'), kind: 'field', blank: { id: 'value', label: '回收期', query: { query: 'finance', metric: 'payback' } },
    mistakes: [{ answer: { value: '5' }, rule: 'value.wrong', why: '資料只有三年，期間內累計一直是負的。' }] },
];

export const caseContent = (): CaseLessonContent => ({ scenarios: [campus(), stories(), defects(), methods(), finance(), workedFinance(), slow()], exercises: exercises() });
const show = (id: string) => ({ type: 'example' as const, id });

/** A synthetic SA03 (feasibility) lesson with every kind of exercise; passes validateContent and the publish gate. */
export const caseLesson = (): LessonContent => ({
  lessonId: 'SA03', motivation: '提出系統之前，先用技術可行性、經濟可行性與成本效益分析說服決策者：這個專案值得做、做得到、範圍清楚。',
  sections: [
    { id: 'phases', title: '專案的階段與交付物', blocks: [
      { type: 'p', text: '一個校園專案從規劃、分析、設計、實作、測試到上線與維護，每個階段都有自己的工作與交付物。先把工作項目歸到階段，才知道專案範圍包含哪些事，也能看出哪些工作被漏掉了。' },
      show('campus'), show('stories') ] },
    { id: 'data', title: '從資料算出答案', blocks: [
      { type: 'p', text: '缺陷越晚發現，修正越貴。下面的示意資料只用來練習查表與加總，不代表任何研究的數字；看板快照則用來找出超過 WIP 上限的欄。技術可行性與時程也常用這種表格來評估。' },
      show('defects'), show('methods') ] },
    { id: 'money', title: '回收期與 NPV', blocks: [
      { type: 'p', text: '經濟可行性用成本效益分析回答：多久回收（回收期）、報酬率多少（ROI）、把未來的錢折回現在值多少（NPV）。本課的規則是固定的，數字以分數精確計算，最後才四捨五入。' },
      show('finance'), show('worked'), show('slow') ] },
  ],
  examples: [],
  quiz: [
    { id: 'q1', prompt: '累計現金流量在第 3 年才轉正，第 2 年底是 −20,000 元、第 3 年的淨現金流量是 40,000 元，回收期是幾年？', options: ['2 年', '2.5 年', '3 年'], answer: 1, explanation: '第 2 年底還差 20,000 元，第 3 年每年 40,000 元，需要半年：2 ＋ 20,000 ÷ 40,000 ＝ 2.5 年。' },
    { id: 'q2', prompt: 'NPV 和直接把淨現金流量相加有什麼不同？', options: ['NPV 會把未來的錢依折現率折回現在', 'NPV 只算第 0 年', '兩者一樣'], answer: 0, explanation: '未來的一元不如現在的一元，所以每年的淨現金流量要除以（1 ＋ 折現率）的年數次方再相加。' },
    { id: 'q3', prompt: 'ROI 的分母是什麼？', options: ['成本合計', '效益合計', '淨現金流量'], answer: 0, explanation: 'ROI ＝（效益合計 − 成本合計）÷ 成本合計 × 100%，分母是投入的成本合計。' },
    { id: 'q4', prompt: '決策表「完整」是什麼意思？', options: ['每種條件組合都有規則', '每條規則都有動作', '條件都只有兩個值'], answer: 0, explanation: '展開所有條件組合，每一種都至少有一條規則涵蓋，才不會有情況找不到該做的事。' },
  ],
  exercises: [],
  cases: caseContent(),
});

/** The lesson's metadata: SA03's outline from the blueprint, built by saFromBlueprint (CA1 and CA3 are built). */
export function caseMeta(): LessonMeta {
  const o = saFromBlueprint('SA03', '從技術、經濟、營運與時程評估可行性，算出回收期、ROI 與 NPV（測試用大綱）。', 50);
  return { lessonId: 'SA03', islandId: 'systems-analysis', slug: o.slug, title: o.title, summary: o.summary, learningObjectives: o.objectives,
    difficulty: o.difficulty, estimatedMinutes: o.minutes, prerequisites: o.prerequisites, concepts: o.concepts, apcsRelevance: o.apcs, supportedLanguages: [],
    visualizationType: o.visualization, lessonStatus: 'complete', version: '1.0.0', capabilities: o.capabilities, activity: o.activity };
}

/**
 * MIS-4a (CA10, MIS0 §5.4): the hand-worked supply chain. D = 10, 10, 14, 10, 10, 10; two tiers, lead time 1 week,
 * forecast `last`. Retailer orders 10, 10, 22, 2, 10, 10 (range 20, 5.00 times the demand's 4); wholesaler without
 * sharing 10, 10, 46, 0 (−38 cut to 0), 26, 10 (range 46, 11.50 times); with sharing 10, 10, 30, 0 (−6 cut), 10, 10
 * (range 30, 7.50 times). Inventories (start 20 and 30): retailer 20, 20, 16, 28, 20, 20; wholesaler without sharing
 * 30, 30, 18, 62, 52, 68.
 */
export const supply = (share = false): CaseScenario => ({
  id: 'supply', title: '兩層的飲料杯供應鏈', description: '門市向批發商、批發商向工廠訂紙杯，每週一次。',
  supply: { tiers: [{ id: 'retailer', label: '零售商', leadTime: 1, start: 20 }, { id: 'wholesaler', label: '批發商', leadTime: 1, start: 30 }],
    demand: [10, 10, 14, 10, 10, 10], forecast: 'last', share },
});
