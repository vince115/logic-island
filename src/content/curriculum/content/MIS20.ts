import type { LessonContent } from '../schema';
import type { CaseOption, CaseScenario, MatrixRule } from '@/lib/case/types';

/**
 * MIS20 管理資訊系統島綜合專題 (capstone, challenge-stages, 75 min; CA1, CA2, CA3, CA7, CA8, CA11). No new idea: the five
 * stages are the five chapters of one three-year information systems strategic plan, and each names the lessons it uses.
 * Organisation, people and numbers are fictional (示意): 「木岸家居」, a furniture maker and retailer with 1 factory, 1
 * warehouse, 12 shops, an online shop and about 180 people; an old accounting package, the shops' POS and the online shop
 * do not share data, and Excel fills the gaps.
 *
 * Scenarios: (1) ten interview statements; one made-to-order table in seven steps (work and waiting days, what it waits
 * for, a CA8 bar chart); (2) ten needs; (3) six candidates A–F (four years at 10%, hidden NPV; B mandatory, C and E need A);
 * (4) a risk register R1–R6 (hidden 等級 from a 3 × 3 CA2 grid) with four controls M1–M4 (hidden ALE before and after, net
 * benefit), and seven governance rules; (5) nine milestones and six KPIs at month 18 of 36 (hidden attainment).
 * The page never states an exercise's answer before its explanation. The one planned reveal: the milestones of stage 5 name
 * the projects stage 3 approves (ERP, POS, scheduling, dashboard), because the plan's last chapter is built from them.
 *
 * Values the explanations quote are the engine's (src/lib/case; tests/zz-writer-check.test.ts prints them):
 * - process: 處理 13 + 等待 31.5 = 44.5 days, waiting 70.8%; waiting for data 14.5 (44.5 − 14.5 = 30).
 * - NPV: A −843,590; B 60,413; C 2,410,218; D 819,889; E 2,083,635; F 2,487,603. Budget 12,000,000: best A B C E, cost
 *   11,500,000, NPV 3,710,676, unique among 11 feasible portfolios. Greedy by NPV: B D F, 8,500,000, 3,367,905 (342,771
 *   less): the foundation A ranks last by itself, so C and E are never reached. 342,771 is 6.9% of A's 5,000,000.
 * - controls: ALE before 540,000 / 1,200,000 / 200,000 / 900,000, after 90,000 / 480,000 / 50,000 / 450,000, net benefit
 *   M1 330,000, M2 270,000, M3 90,000, M4 −150,000. High risks R1, R4, R5; medium R2, R3, R6.
 * - KPI attainment: 訂製交期 35.7%, 免重打訂單 80.0%, 缺貨取消 50.0%, 主資料完整 92.1%, 準時到貨 25.0%, 滯銷庫存 25.0%.
 * Values the text works with that no exercise asks: ALE 100,000 × 0.5 = 50,000; attainment (56 − 50) ÷ (80 − 50) = 20.0%.
 */

// ---- stage 1: strategy and process ------------------------------------------------------------------------------------
/** Ten statements of the interviews: 策略 2, 流程 2, 系統與資料 3, 組織與人 3; shuffled. */
const voices: CaseScenario = {
  id: 'mis20-voices', title: '木岸家居：訪談聽到的十句話',
  description: '資訊經理用兩週訪談了各部門，把最常被提到的十句話照訪談的順序抄下來，還沒有整理。',
  cards: [
    { id: 'v-bonus', text: '「店長的獎金只看自己那家店的業績，要他把庫存讓給別家店，沒有人願意。」', source: '人資主任' },
    { id: 'v-code', text: '「同一張餐桌，門市、網路商店和倉庫用了三個不同的編號，要合起來算庫存，得對上半天。」', source: '會計主任' },
    { id: 'v-fast', text: '「三年內，我要顧客因為我們訂製得又快又準，才選擇木岸。」', source: '董事長' },
    { id: 'v-monday', text: '「排產會議每週一才開，星期二送來的訂單，要等到下個星期一才排得進去。」', source: '廠長' },
    { id: 'v-stock', text: '「網路商店的庫存一天才從 Excel 匯入一次，中午賣掉的椅子，網頁上到晚上還顯示有貨。」', source: '客服' },
    { id: 'v-blame', text: '「促銷的庫存數字錯了，門市說是倉庫的事，倉庫說是網路組的事，最後沒有人去改。」', source: '總經理' },
    { id: 'v-deposit', text: '「訂金有沒有進來，要等會計每週對一次帳才知道；沒確認之前，我不能下單買木料。」', source: '採購' },
    { id: 'v-focus', text: '「一般桌椅的價格拚不過大賣場，我們要靠訂製與設計，不跟他們比便宜。」', source: '總經理' },
    { id: 'v-ledger', text: '「會計軟體裝在一台舊電腦上，別的系統讀不到它，每個月都靠人把數字抄過去。」', source: '資訊經理' },
    { id: 'v-board', text: '「以前買過排程軟體，老師傅說不順手，沒有人教、也沒有人催，兩個月後又回到白板。」', source: '廠長' },
  ],
};

/**
 * One made-to-order table, seven steps (days). Hidden 合計 = 處理 + 等待. The chart draws the two written columns (CA8).
 */
const orderSteps: CaseScenario = {
  id: 'mis20-process', title: '一張訂製餐桌的七個步驟',
  description: '資訊經理跟著一張橡木餐桌的訂單，從門市量尺寸走到送貨安裝。「處理」是這一步真正有人在做的天數；「等待」是在這一步停著的天數，最後一欄寫出它主要在等什麼：等資料（等別人把單子、規格或帳目的結果交過來）、等木料、等機台，或等貨車。',
  tables: [{
    id: 'steps', title: '從下訂到送達', head: ['步驟', '負責', '處理（天）', '等待（天）', '在等什麼'],
    numeric: ['處理（天）', '等待（天）'],
    rows: [
      ['接單量尺寸', '門市', '1', '2', '資料'],
      ['重打訂單', '總部業務', '0.5', '3', '資料'],
      ['確認訂金', '會計', '0.5', '4', '資料'],
      ['採購木料', '採購', '0.5', '9', '木料'],
      ['排入生產', '工廠', '0.5', '5.5', '資料'],
      ['加工塗裝', '工廠', '9', '3', '機台'],
      ['送貨安裝', '倉庫', '1', '5', '貨車'],
    ],
    derive: [{ name: '合計（天）', op: 'add', a: { column: '處理（天）' }, b: { column: '等待（天）' }, decimals: 1 }],
  }],
  charts: [{ id: 'steps-bars', title: '每一步的處理與等待', table: 'steps', kind: 'bar', x: '步驟', series: ['處理（天）', '等待（天）'] }],
};

// ---- stage 2: the blueprint ------------------------------------------------------------------------------------------
/** Ten needs: ERP 3, CRM 2, SCM 3, BI 2; shuffled. */
const needs: CaseScenario = {
  id: 'mis20-needs', title: '木岸家居：藍圖要滿足的十個需求',
  description: '資訊經理把第一關找到的問題改寫成需求，和各部門確認過。每一個需求，要先決定主要由藍圖上的哪一個系統負責。',
  cards: [
    { id: 'n-call', text: '客服接起電話，就看得到這位顧客買過哪些家具、上次反映過什麼問題。' },
    { id: 'n-once', text: '門市接的訂單只輸入一次，總部、倉庫與會計看到的都是同一筆。' },
    { id: 'n-forecast', text: '木料供應商看得到我們未來八週的需求預測，可以提早備料。' },
    { id: 'n-post', text: '倉庫出貨過帳的那一刻，庫存減少、應收帳款增加，不必等月底再補。' },
    { id: 'n-monday', text: '每週一早上，總經理把十二家門市的營收、毛利和目標、去年同期放在一起看。' },
    { id: 'n-truck', text: '物流業者的車到了哪裡、幾點會到，資料自動傳回來，倉庫不必再打電話問。' },
    { id: 'n-visit', text: '顧客量過尺寸卻沒有下訂，兩週後提醒當時的店員和他聯絡。' },
    { id: 'n-reorder', text: '依每種木料的用量與到貨要等的天數，算出安全庫存與再訂購點。' },
    { id: 'n-slow', text: '比較過去三年各款式、各季節的銷售與折價，找出最容易滯銷的款式。' },
    { id: 'n-match', text: '採購單、驗收紀錄與供應商的發票由系統比對，相符才付款。' },
  ],
};

// ---- stage 3: the portfolio ------------------------------------------------------------------------------------------
const FOUR = (cost: number, benefits: number[]) => benefits.map(benefit => ({ cost, benefit }));
/**
 * Six candidates, four years at 10%. Hidden: the NPV of the cash flow the row's 代號 names. B is mandatory; C and E use
 * the data of A. A ranks last by its own NPV and is what C and E stand on.
 */
const projects: CaseScenario = {
  id: 'mis20-projects', title: '木岸家居：六個候選專案',
  description: '六個專案各有一份商業個案（MIS17），現金流量用同樣的格式整理：第 0 年是期初投資，第 1 到第 4 年的成本是維護、授權與人力，效益是省下的工時、減少的折價與增加的毛利，折現率都是 10%。條件有兩個。第一，B 一定要做：舊 POS 的供應商明年底停止更新，刷卡服務的合約要求門市使用仍有安全更新的版本。第二，C 與 E 都要用 A 的訂單與庫存資料，選 C 或選 E，就要一起選 A。「期初投資」就是各專案第 0 年的成本。',
  cards: [
    { id: 'A', text: 'A ERP 核心：訂單、庫存、採購與會計改用同一個資料庫，取代會計軟體與各部門的 Excel。' },
    { id: 'B', text: 'B 門市 POS 更新：十二家門市換成仍有安全更新的新版，會員檔一起轉過去。' },
    { id: 'C', text: 'C 供應鏈協同與排程：工廠依訂單與產能排程，並和公司外面的合作對象交換資料。' },
    { id: 'D', text: 'D 會員與客服 CRM：門市與網路商店各自的會員資料合成一份。' },
    { id: 'E', text: 'E 營運儀表板：各系統的資料用同一個定義彙整，畫成主管看的圖表。' },
    { id: 'F', text: 'F 3D 擺設預覽 App：顧客用手機把家具擺進自己家裡的照片，再到網路商店下單。' },
  ],
  cashFlows: [
    { id: 'A', label: 'A ERP 核心', rateBasisPoints: 1000, years: [{ cost: 5000000, benefit: 0 }, ...FOUR(600000, [1000000, 1900000, 2400000, 2600000])] },
    { id: 'B', label: 'B 門市 POS 更新', rateBasisPoints: 1000, years: [{ cost: 2000000, benefit: 0 }, ...FOUR(200000, [850000, 850000, 850000, 850000])] },
    { id: 'C', label: 'C 供應鏈協同與排程', rateBasisPoints: 1000, years: [{ cost: 3000000, benefit: 0 }, ...FOUR(300000, [1400000, 2000000, 2300000, 2500000])] },
    { id: 'D', label: 'D 會員與客服 CRM', rateBasisPoints: 1000, years: [{ cost: 2500000, benefit: 0 }, ...FOUR(250000, [900000, 1300000, 1500000, 1600000])] },
    { id: 'E', label: 'E 營運儀表板', rateBasisPoints: 1000, years: [{ cost: 1500000, benefit: 0 }, ...FOUR(200000, [1000000, 1400000, 1500000, 1500000])] },
    { id: 'F', label: 'F 3D 擺設預覽 App', rateBasisPoints: 1000, years: [{ cost: 4000000, benefit: 0 }, ...FOUR(400000, [1900000, 2600000, 2800000, 2600000])] },
  ],
  tables: [{
    id: 'projects', title: '候選專案與期初投資', head: ['代號', '專案', '期初投資（元）'], numeric: ['期初投資（元）'],
    rows: [
      ['A', 'ERP 核心', '5000000'],
      ['B', '門市 POS 更新（必做）', '2000000'],
      ['C', '供應鏈協同與排程（要有 A）', '3000000'],
      ['D', '會員與客服 CRM', '2500000'],
      ['E', '營運儀表板（要有 A）', '1500000'],
      ['F', '3D 擺設預覽 App', '4000000'],
    ],
    derive: [{ name: 'NPV（元）', op: 'finance', flow: '代號', metric: 'npv', decimals: 0 }],
  }],
};

// ---- stage 4: risks and governance -----------------------------------------------------------------------------------
const THREE = ['低', '中', '高'];
/** 可能性 (row) × 衝擊 (column) → level. */
const LEVEL: Record<string, Record<string, string>> = {
  低: { 低: 'low', 中: 'low', 高: 'mid' }, 中: { 低: 'low', 中: 'mid', 高: 'high' }, 高: { 低: 'mid', 中: 'high', 高: 'high' },
};
/**
 * The register (hidden 等級, looked up in the 3 × 3 grid, CA2) and four controls that lower how often an event happens
 * (hidden ALE before and after, 減少的 ALE, 年淨效益).
 */
const risks: CaseScenario = {
  id: 'mis20-risks', title: '木岸家居：風險登錄表與控制措施',
  description: '資訊經理和各部門主管一起評估了六個風險，再替其中四個找出控制措施。登錄表的等級要用最後的 3 × 3 方格查。第二張表的四項措施都是降低發生的次數，單次損失不變；每一列都是只導入這一項的估計，年成本包含授權、服務費與同仁花的時間。',
  tables: [
    {
      id: 'register', title: '風險登錄表（處理之前）', head: ['代號', '風險', '可能性', '衝擊'],
      rows: [
        ['R1', '舊 POS 被入侵，會員資料外洩', '高', '高'],
        ['R2', '會員資料用在沒告知過的行銷', '低', '高'],
        ['R3', '離職員工的帳號還能登入', '中', '中'],
        ['R4', '廠商與同仁共用管理者帳號', '高', '中'],
        ['R5', '錯的品項編號轉進新系統', '中', '高'],
        ['R6', '勒索軟體加密工廠的檔案', '低', '高'],
      ],
      derive: [{ name: '等級', op: 'rule', table: 'level', inputs: { l: '可能性', i: '衝擊' } }],
    },
    {
      id: 'controls', title: '四項控制措施', head: ['代號', '單次損失（元）', '導入前（次／年）', '導入後（次／年）', '年成本（元）'],
      numeric: ['單次損失（元）', '導入前（次／年）', '導入後（次／年）', '年成本（元）'],
      rows: [
        ['M1', '900000', '0.6', '0.1', '120000'],
        ['M2', '2400000', '0.5', '0.2', '450000'],
        ['M3', '500000', '0.4', '0.1', '60000'],
        ['M4', '4500000', '0.2', '0.1', '600000'],
      ],
      derive: [
        { name: '導入前 ALE（元）', op: 'mul', a: { column: '單次損失（元）' }, b: { column: '導入前（次／年）' }, decimals: 0 },
        { name: '導入後 ALE（元）', op: 'mul', a: { column: '單次損失（元）' }, b: { column: '導入後（次／年）' }, decimals: 0 },
        { name: '減少的 ALE（元）', op: 'sub', a: { column: '導入前 ALE（元）' }, b: { column: '導入後 ALE（元）' }, decimals: 0 },
        { name: '年淨效益（元）', op: 'sub', a: { column: '減少的 ALE（元）' }, b: { column: '年成本（元）' }, decimals: 0 },
      ],
    },
  ],
  cards: [
    { id: 'M1', text: 'M1 逐人帳號與多因素驗證：每個人用自己的帳號登入，管理者另外多一道驗證。', source: '針對 R4' },
    { id: 'M2', text: 'M2 修補與隔離：每月更新門市的設備，並把 POS 的網路和其他設備分開。', source: '針對 R1' },
    { id: 'M3', text: 'M3 每季權限檢查：人資的離職名單和系統的帳號逐一核對，多的當天停用。', source: '針對 R3' },
    { id: 'M4', text: 'M4 全天候委外監控：由資安廠商監看所有電腦與伺服器，發現異常就隔離。', source: '針對 R6' },
  ],
  decisionTables: [{
    id: 'level', title: '木岸家居的風險等級（本課的教學模型）', grid: true,
    conditions: [{ id: 'l', label: '可能性', values: THREE }, { id: 'i', label: '衝擊', values: THREE }],
    actions: [{ id: 'low', label: '低' }, { id: 'mid', label: '中' }, { id: 'high', label: '高' }],
    rules: THREE.flatMap(l => THREE.map(i => ({ id: `${l}×${i}`, when: { l, i }, then: [LEVEL[l][i]] }))),
  }],
};

/** The plan's governance rules; the RACI exercise draws them for six matters and five roles. */
const policy: CaseScenario = {
  id: 'mis20-policy', title: '木岸家居：規劃的治理規則',
  description: '總經理請董事會核定的七條規則。練習要把它畫成六件事 × 五個角色的 RACI 矩陣。「使用部門的主管」指的是用這個系統、擁有這份資料的部門，例如品項主資料是產品部，會員資料是門市營運部。',
  cards: [
    { id: 'p-board', text: '董事會核准三年的規劃與預算，每季聽取進度；不親自執行任何一項工作。', source: '第 1 條' },
    { id: 'p-gm', text: '總經理是整個計畫的負責人：新系統能不能上線，由總經理依檢查表決定，並讓董事會知道。', source: '第 2 條' },
    { id: 'p-it', text: '資訊經理撰寫規劃、準備上線的檢查表；新系統怎麼設定與測試，由資訊經理拍板。', source: '第 3 條' },
    { id: 'p-data', text: '資料屬於使用它的部門：品項主資料的內容，以及會員資料的用途與保存期限，由該部門的主管拍板，也由他帶人維護。', source: '第 4 條' },
    { id: 'p-benefit', text: '每個專案的效益，由使用部門的主管負責達成，每季親自提出實際的數字，讓總經理知道。', source: '第 5 條' },
    { id: 'p-vendor', text: '導入廠商依合約執行設定與測試，可以提出建議，不能替公司拍板。', source: '第 6 條' },
    { id: 'p-one', text: '每一件事只能有一位拍板者；拍板者也可以自己執行。', source: '第 7 條' },
  ],
};

// ---- stage 5: milestones and KPIs ------------------------------------------------------------------------------------
/** Nine milestones, shuffled; each card says what it waits for. This scenario names the projects stage 3 approved. */
const milestones: CaseScenario = {
  id: 'mis20-milestones', title: '木岸家居：九個里程碑',
  description: '董事會核准第三關的投資組合之後，資訊經理把三年的工作寫成九張卡片。卡片沒有依先後排列，每一張都寫出它要等什麼；只排先後，不排日期。',
  cards: [
    { id: 'g-link', text: '新 POS 與網路商店接上 ERP，全公司只剩一個庫存數字。要等新 POS 與 ERP 都上線。' },
    { id: 'g-base', text: '量出每個 KPI 導入前的基準值。要等規劃核准、KPI 的定義確定。' },
    { id: 'g-review', text: '第三年底檢討效益與 KPI，重新評估這次沒有入選的專案。要等排程與儀表板都用了一季。' },
    { id: 'g-pos', text: '新 POS 先在兩家門市試行，再換到其餘十家。要等品項主資料整理好，才不會把舊編號帶過去。' },
    { id: 'g-erp', text: '總部、倉庫與工廠改用 ERP，舊的 Excel 停止更新。要等主資料整理好，基準值也要先量完，之後才比得出差別。' },
    { id: 'g-start', text: '董事會核准規劃，成立由總經理主持、每月開會的指導委員會。這是第一步，不必等其他項目。' },
    { id: 'g-dash', text: '每週一的經營會議改看同一張儀表板。要等門市、網路商店與 ERP 的資料已經接在一起。' },
    { id: 'g-data', text: '各部門清理品項與供應商主資料，每一種指定一位擁有者。要等指導委員會成立，有人能裁決爭議。' },
    { id: 'g-plan', text: '工廠依系統裡的訂單每天排程，木料供應商看得到未來的需求。要等 ERP 的訂單與庫存穩定。' },
  ],
};

/** Month 18 of 36. Hidden: 已改善 = 現況 − 基準, 要改善 = 目標 − 基準, 達成率 = 已改善 ÷ 要改善. */
const kpis: CaseScenario = {
  id: 'mis20-kpis', title: '木岸家居：第 18 個月的六個 KPI',
  description: '規劃執行到一半（36 個月的第 18 個月），資訊經理整理出六個 KPI。「基準」是導入前量到的平均，「目標」是第 36 個月要達到的數字，「現況」是最近一季的平均。卡片是每個 KPI 的定義與負責人。',
  tables: [{
    id: 'kpis', title: '六個 KPI 的進度', head: ['KPI', '類型', '基準', '目標', '現況'], numeric: ['基準', '目標', '現況'],
    rows: [
      ['訂製交期', '落後', '42', '28', '37'],
      ['免重打訂單', '領先', '10', '90', '74'],
      ['缺貨取消', '落後', '8', '2', '5'],
      ['主資料完整', '領先', '60', '98', '95'],
      ['準時到貨', '領先', '70', '90', '75'],
      ['滯銷庫存', '落後', '20', '12', '18'],
    ],
    derive: [
      { name: '已改善', op: 'sub', a: { column: '現況' }, b: { column: '基準' }, decimals: 1 },
      { name: '要改善', op: 'sub', a: { column: '目標' }, b: { column: '基準' }, decimals: 1 },
      { name: '達成率（%）', op: 'div', a: { column: '已改善' }, b: { column: '要改善' }, percent: true, decimals: 1 },
    ],
  }],
  cards: [
    { id: 'k-days', text: '訂製交期（天）：訂製家具從下訂到送達安裝，平均要幾天。', source: '廠長' },
    { id: 'k-once', text: '免重打訂單（%）：只輸入一次、不必再重打的訂單，占全部訂單的比例。', source: '總部業務主管' },
    { id: 'k-cancel', text: '缺貨取消（%）：網路商店因為沒有貨而取消的訂單，占全部訂單的比例。', source: '網路組組長' },
    { id: 'k-master', text: '主資料完整（%）：必要欄位都填好的品項，占全部品項的比例。', source: '產品部主管' },
    { id: 'k-ontime', text: '準時到貨（%）：木料在約定的日期以前到貨的採購單，占全部採購單的比例。', source: '採購主管' },
    { id: 'k-slow', text: '滯銷庫存（%）：放了一年以上還沒賣掉的家具，占庫存金額的比例。', source: '倉庫主任' },
  ],
};

// ---- answers ---------------------------------------------------------------------------------------------------------
/** Items in the order of the scenario's cards (shuffled), so the board does not list them by category. */
const itemsOf = (s: CaseScenario) => s.cards!.map(c => c.id);
const VOICES = {
  'v-bonus': 'people', 'v-code': 'system', 'v-fast': 'strategy', 'v-monday': 'process', 'v-stock': 'system', 'v-blame': 'people',
  'v-deposit': 'process', 'v-focus': 'strategy', 'v-ledger': 'system', 'v-board': 'people',
};
const NEEDS = {
  'n-call': 'crm', 'n-once': 'erp', 'n-forecast': 'scm', 'n-post': 'erp', 'n-monday': 'bi', 'n-truck': 'scm', 'n-visit': 'crm',
  'n-reorder': 'scm', 'n-slow': 'bi', 'n-match': 'erp',
};
/** The values as a learner types them (the reference is computed by the engine). */
const FLOW = { total: '44.5', share: '70.8', info: '14.5' };
const RISK = { high: 'R1、R4、R5', before: '1200000', net: '330000', worth: 'M1、M2、M3' };
const KPI = { rate: '35.7', behind: '訂製交期、準時到貨、滯銷庫存', lead: '準時到貨' };
const ORDER = (...ids: string[]) => ({ order: ids.map(i => `g-${i}`).join(',') });

const RACI: CaseOption[] = [
  { id: 'R', label: 'R' }, { id: 'A', label: 'A' }, { id: 'AR', label: 'A／R' }, { id: 'C', label: 'C' }, { id: 'I', label: 'I' },
];
const MATTERS: CaseOption[] = [
  { id: 't-plan', label: '核准三年的規劃與預算' },
  { id: 't-live', label: '決定新系統能不能上線' },
  { id: 't-build', label: '設定與測試新系統' },
  { id: 't-item', label: '品項主資料的內容' },
  { id: 't-member', label: '會員資料的用途與保存期限' },
  { id: 't-benefit', label: '達成專案的效益' },
];
const ROLES: CaseOption[] = [
  { id: 'board', label: '董事會' }, { id: 'gm', label: '總經理' }, { id: 'it', label: '資訊經理' },
  { id: 'dept', label: '使用部門的主管' }, { id: 'vendor', label: '導入廠商' },
];
/** The labels name the rule a cell comes from, never the cell. */
const RACI_RULES: MatrixRule[] = [
  { rule: 'count', label: '每一件事恰好一個 A（A／R 也算 A）', per: 'row', value: ['A', 'AR'], min: 1, max: 1 },
  { rule: 'count', label: '每一件事至少一個 R（A／R 也算 R）', per: 'row', value: ['R', 'AR'], min: 1 },
  { rule: 'count', label: '第 1 條：董事會的欄沒有 R 或 A／R', per: 'column', value: ['R', 'AR'], max: 0, lines: ['board'] },
  { rule: 'count', label: '第 6 條：導入廠商的欄沒有 A 或 A／R', per: 'column', value: ['A', 'AR'], max: 0, lines: ['vendor'] },
  { rule: 'count', label: '規劃與預算，由第 1 條指定的人拍板', per: 'row', value: ['A', 'AR'], min: 1, lines: ['t-plan'], of: ['board'] },
  { rule: 'count', label: '上線的決定，由第 2 條指定的人拍板', per: 'row', value: ['A', 'AR'], min: 1, lines: ['t-live'], of: ['gm'] },
  { rule: 'count', label: '上線的決定，第 2 條說要知道的人有 C 或 I', per: 'row', value: ['C', 'I'], min: 1, lines: ['t-live'], of: ['board'] },
  { rule: 'count', label: '設定與測試，由第 3 條指定的人拍板', per: 'row', value: ['A', 'AR'], min: 1, lines: ['t-build'], of: ['it'] },
  { rule: 'count', label: '兩種資料，由第 4 條指定的人拍板', per: 'row', value: ['A', 'AR'], min: 1, lines: ['t-item', 't-member'], of: ['dept'] },
  { rule: 'count', label: '專案的效益，由第 5 條指定的人負責', per: 'row', value: ['A', 'AR'], min: 1, lines: ['t-benefit'], of: ['dept'] },
  { rule: 'count', label: '專案的效益，第 5 條說要知道的人有 C 或 I', per: 'row', value: ['C', 'I'], min: 1, lines: ['t-benefit'], of: ['gm'] },
];
/** One matrix that keeps every rule (the reference); cells left out are blank. */
const MATRIX: Record<string, string> = {
  't-plan|board': 'A', 't-plan|gm': 'C', 't-plan|it': 'R', 't-plan|dept': 'C',
  't-live|board': 'I', 't-live|gm': 'A', 't-live|it': 'R', 't-live|dept': 'C', 't-live|vendor': 'C',
  't-build|it': 'A', 't-build|dept': 'C', 't-build|vendor': 'R',
  't-item|it': 'C', 't-item|dept': 'AR',
  't-member|it': 'C', 't-member|dept': 'AR',
  't-benefit|gm': 'I', 't-benefit|it': 'C', 't-benefit|dept': 'AR',
};

export const MIS20: LessonContent = {
  lessonId: 'MIS20',
  motivation: '「木岸家居」自己做家具，也自己賣：一座工廠、一座倉庫、十二家門市、一個網路商店，大約 180 位同仁。會計軟體、門市的 POS 和網路商店各用各的，中間靠 Excel 補。同一張訂單要重打兩三次，網頁上寫著有貨的椅子常常早就賣掉了，訂製一張餐桌要等一個多月。董事會對資訊經理說：「給我們一份三年的資訊系統規劃，下個月開會要決定。」這一次沒有人告訴你要用哪一個工具。問題要自己從訪談與流程裡找，系統、預算、風險和時程要接得起來，最後還要說得出三年後怎麼知道有沒有做到。前面各課學過的方法，這一課要接在一起用。',
  sections: [
    {
      id: 'mis20-how', title: '五個關卡，一份規劃書',
      blocks: [
        { type: 'p', text: '資訊系統策略規劃書（information systems strategic plan）是一份說明「未來幾年要建哪些系統、為什麼、花多少、誰負責、怎麼算做到」的文件。前面每一課教一種方法，用完就換下一個例子；這一課用同一家公司走完五個關卡，每一關就是規劃書的一章：' },
        { type: 'table', head: ['關卡', '這一章要回答', '用到哪幾課'], rows: [
          ['一　策略與流程', '公司想去哪裡？現在卡在哪裡？', 'MIS01–MIS04、MIS06'],
          ['二　系統藍圖', '哪些需求交給哪一種系統？資料以誰為準？', 'MIS06、MIS08–MIS12'],
          ['三　投資組合', '錢不夠全做，先做哪幾個？', 'MIS17'],
          ['四　風險與治理', '可能出什麼事？誰拍板、誰去做？', 'MIS14–MIS16'],
          ['五　轉型計畫與 KPI', '先做什麼？怎麼知道有沒有用？', 'MIS12、MIS18、MIS19'],
        ] },
        { type: 'p', text: '後面的章節建立在前面的結果上：專案來自藍圖，里程碑來自入選的專案，KPI 回頭檢查第一章的問題有沒有變小。卡住的時候，回到那一課看一下再回來。五個關卡可以分開做，不必一次做完。' },
        { type: 'callout', tone: 'note', title: '這一課沒有標準答案的部分', text: '數字題與組合題的答案可以算出來，但真正的規劃書裡，效益、機率與可能性都是估計，分類與分工也有判斷的成分。每一關的最後都有一則提醒，說明這個方法容易漏掉什麼。' },
      ],
    },
    {
      id: 'mis20-strategy', title: '第一關　策略與流程：先找出問題',
      blocks: [
        { type: 'p', text: '規劃書的第一章不談系統，先談公司。資訊系統由技術、人與組織一起組成（MIS01 的社會技術觀點），所以訪談聽到的話，不會都是系統的問題。把它們分成四種：' },
        { type: 'table', head: ['種類', '怎麼認', '哪一課'], rows: [
          ['策略目標', '公司想靠什麼贏過別人，想去哪裡', 'MIS03'],
          ['流程', '工作的步驟、批次或時間安排，讓事情停下來等', 'MIS04'],
          ['系統與資料', '系統彼此不相通，或同一份資料有好幾種寫法', 'MIS02、MIS06'],
          ['組織與人', '獎勵、責任、訓練或習慣，讓人不願意或不會做', 'MIS01、MIS18'],
        ] },
        { type: 'example', id: 'mis20-voices' },
        { type: 'p', text: '分類的用處在於決定用什麼方法處理。流程的問題要改規定，組織的問題要改獎勵與責任；只買系統，這兩種問題會原封不動搬進新系統裡。' },
        { type: 'p', text: '接著用一筆真實的訂單量流程。一件工作從開始到完成的時間叫週期時間（cycle time，也叫前置時間），等於處理時間加等待時間（MIS04）。等待占的比例越高，越值得先問「它在等什麼」，而不是叫大家做快一點。' },
        { type: 'example', id: 'mis20-process' },
        { type: 'p', text: '讀這張表的時候，把等待再分開看。等資料的時間，整合系統可能幫得上忙；等木料要找供應商一起想辦法；等機台是產能的問題，換一套軟體不會讓機台變多。' },
        { type: 'callout', tone: 'warning', title: '一張餐桌不能代表所有訂單', text: '跟著一筆訂單走，可以看清楚每一步在等什麼，但是天數只屬於這一筆。寫目標的時候，要用一段時間的平均當基準值，第五關會用到。' },
      ],
    },
    {
      id: 'mis20-blueprint', title: '第二關　系統藍圖：誰負責什麼，資料以誰為準',
      blocks: [
        { type: 'p', text: '系統藍圖（也叫應用架構圖）畫出三年後要有哪些系統、各負責什麼、資料怎麼流動。先把需求交給合適的系統。判斷時看這個需求的主要目的，不看它出現在哪一個畫面：' },
        { type: 'table', head: ['系統', '主要負責', '哪一課'], rows: [
          ['ERP 企業資源規劃', '公司內部每天的交易，各部門共用同一份紀錄', 'MIS08'],
          ['CRM 顧客關係管理', '和每一位顧客的往來與後續的聯絡', 'MIS09'],
          ['SCM 供應鏈管理', '和供應商、物流業者協調，規劃供應', 'MIS10'],
          ['BI 商業智慧', '彙整很多筆資料，給管理者比較與分析', 'MIS11、MIS12'],
        ] },
        { type: 'example', id: 'mis20-needs' },
        { type: 'p', text: '系統分好之後，還要決定資料以誰為準。主資料（master data）是很多部門共用、不常變動的基本資料，例如品項、顧客與供應商（MIS06、MIS08）。每一種只能有一個來源，其他系統來讀，不自己另存一份改：' },
        { type: 'table', head: ['資料', '唯一的來源', '其他系統怎麼用'], rows: [
          ['品項與編號', 'ERP', 'POS 與網路商店讀同一個編號'],
          ['庫存數量', 'ERP', '門市與網頁查詢，賣出時回報'],
          ['供應商', 'ERP', '採購與倉庫查詢，不另存一份'],
          ['會員與聯絡方式', 'CRM；上線以前由 POS 負責', '網路商店讀取，修改時送回'],
          ['KPI 的定義', 'BI 的定義卡', '各部門的報表照同一個定義'],
        ] },
        { type: 'p', text: '藍圖上的線也要寫清楚。POS 與網路商店把訂單送進 ERP，ERP 把庫存送回去；各系統每晚把資料複製到資料倉儲（data warehouse，專門用來分析的資料庫，MIS11），BI 只讀倉儲，不把算出來的數字寫回交易系統。這樣分析再怎麼查，都不會拖慢門市結帳，也不會改壞原始紀錄。' },
        { type: 'callout', tone: 'tip', title: '藍圖要畫終點，也要寫過渡', text: '三年的藍圖不會第一天就全部到位。像會員資料那一列，終點之外也寫了還沒到位以前由誰負責。少了這一句，過渡期間就會出現兩份都有人改的資料。' },
      ],
    },
    {
      id: 'mis20-portfolio', title: '第三關　投資組合：錢不夠全做的時候',
      blocks: [
        { type: 'p', text: '把藍圖拆成專案，再加上各部門自己提的想法，一共有六個候選。淨現值（NPV，net present value）把未來每一年的淨流量，依折現率換算成今天的價值再加總；大於 0 表示照這些估計，值得投資（MIS17）。' },
        { type: 'p', text: '預算有限時，要比較的是整個組合，不是一個一個專案。步驟和 MIS17 相同：' },
        { type: 'list', items: [
          '先放進一定要做的專案，算出剩下多少預算。這一類常常是合規的要求，也就是為了遵守法規、合約或內部的規定，和 NPV 高低無關。',
          '有相依關係的專案，看成一組來算：整組要花多少、整組的 NPV 是多少。',
          '列出放得進預算的組合，比較 NPV 的合計。',
        ] },
        { type: 'example', id: 'mis20-projects' },
        { type: 'p', text: '沒有入選的專案，也要寫進規劃書：為什麼這次不做、什麼條件改變時再重新評估。第二關有些需求會因此暫時沒有系統可用，要明白告訴提出需求的部門，不要讓他們以為三年內一定會有。' },
        { type: 'callout', tone: 'warning', title: 'NPV 精確到元，估計沒有那麼準', text: '現金流量裡的效益全是估計，NPV 只是照著它算。兩個組合差得不多時，先問：哪一個假設改變一點，名次就會對調？把那個假設寫出來給董事會看，這就是 MIS13 的敏感度分析。NPV 也看不到沒有寫進現金流量的事，例如同仁同時能應付幾個專案。' },
      ],
    },
    {
      id: 'mis20-risk', title: '第四關　風險與治理：可能出什麼事，誰負責',
      blocks: [
        { type: 'p', text: '規劃書要說明可能出什麼事、怎麼處理。風險登錄表（risk register）把每一個風險、可能性、衝擊、處理方式與負責人寫成一列（MIS08、MIS15）。先用可能性 × 衝擊的方格分出等級，決定先處理誰；再用金額比較控制措施值不值得。' },
        { type: 'p', text: '年度損失期望值（ALE，annualized loss expectancy）＝ 單次損失 × 一年平均發生的次數。例如一次損失 100,000 元、平均兩年發生一次（每年 0.5 次），ALE 是 50,000 元。控制措施的年淨效益 ＝ 導入前的 ALE − 導入後的 ALE − 每年的成本；大於 0，表示照這些估計，省下的損失比花的錢多（MIS15）。' },
        { type: 'example', id: 'mis20-risks' },
        { type: 'p', text: '隱私的風險不能只用金額看，因為受影響的是顧客，不只是公司。用 MIS16 的原則檢查每一個會碰到個人資料的專案：' },
        { type: 'list', items: [
          '目的限制：送貨用的地址，用來送貨；要拿去做別的事，要先回頭看當初怎麼告訴會員。',
          '最小化：只拿用途需要的。例如 3D 預覽 App 會拍到顧客的家，照片可以只在手機上處理，不必上傳。',
          '保存期限：每一種資料都寫明保存多久、到期由誰刪除。',
          '權限：只有工作需要的人看得到，離職或調職就收回。',
        ] },
        { type: 'p', text: '最後是誰負責。IT 治理（IT governance）決定資訊的事由誰拍板、怎麼監督（MIS14）；RACI 矩陣把每一件事的分工寫成一列：R 執行、A 當責（最後負責的人，只有一位）、C 事前諮詢、I 事後告知。' },
        { type: 'example', id: 'mis20-policy' },
        { type: 'callout', tone: 'warning', title: 'ALE 是粗略的數字', text: '一年 0.5 次這種數字，多半來自少數幾次經驗和主管的判斷。ALE 適合比較「哪一項措施比較值得」，不適合當成明年一定會賠多少錢。很少發生、一發生就可能讓公司停擺的事，算出來的 ALE 不一定高，還是要另外準備備份與復原計畫（MIS15）。' },
      ],
    },
    {
      id: 'mis20-roadmap', title: '第五關　轉型計畫與 KPI：先做什麼，怎麼算做到',
      blocks: [
        { type: 'p', text: '這一關的資料用第三關入選的專案寫成，所以先做完第三關的練習，再往下看。' },
        { type: 'p', text: '最後一章把入選的專案排成路線圖（roadmap，MIS18）。里程碑（milestone）是一個看得出「完成了沒有」的時間點，例如「十二家門市都換成新 POS」，而不是「持續改善門市系統」。排先後時看相依：這一項要用到誰的結果？' },
        { type: 'example', id: 'mis20-milestones' },
        { type: 'p', text: '每一個里程碑旁邊，都要寫出人的安排：誰的工作會改變、什麼時候訓練、遇到問題找誰。系統裝好了卻沒有人用，錢就白花了（MIS18 的變革管理）。' },
        { type: 'p', text: '里程碑只回答「做完了沒有」，KPI（關鍵績效指標）才回答「有沒有用」。領先指標先變動，讓你提早知道方向對不對；落後指標是最後的結果，出來得晚（MIS12）。看進度時，比較的是改善的幅度：' },
        { type: 'list', items: [
          '要改善多少 ＝ 目標 − 基準。已經改善多少 ＝ 現況 − 基準。',
          '達成率 ＝ 已經改善多少 ÷ 要改善多少。例如基準 50、目標 80、現況 56，達成率是 6 ÷ 30 ＝ 20.0%。',
          'MIS12 的營收達成率是實際 ÷ 目標，因為每個月的營收從 0 開始累積。這裡的 KPI 本來就有一個起點，所以要先扣掉基準。',
          '想要變小的指標（例如天數）也用同一個算式：兩個差都是負的，相除之後還是正的。',
        ] },
        { type: 'example', id: 'mis20-kpis' },
        { type: 'callout', tone: 'warning', title: 'KPI 一變成目標，就有人會去湊', text: '想讓交期的數字變漂亮，最快的方法是不接難做的訂單。所以重要的 KPI 旁邊要放一個護欄指標（MIS07、MIS12），例如同時看被婉拒的訂製訂單有幾張；定義與資料來源也要先寫好，中途不隨意更改。' },
      ],
    },
    {
      id: 'mis20-rules', title: '交出去之前：前後一致的檢查清單',
      blocks: [
        { type: 'p', text: '五章分開看都合理，合起來卻可能互相矛盾。交給董事會之前，用這張表兩章兩章對一次：' },
        { type: 'table', head: ['兩邊', '要一致的地方', '不一致時'], rows: [
          ['問題與需求', '每一個需求，都說得出它解決第一章的哪個問題', '多做沒有人要的功能'],
          ['需求與專案', '每一個需求都有專案負責，或寫明這次不做', '部門以為會有，等到第三年'],
          ['主資料與分工', '每一種主資料，有一個來源，也有一位拍板的人', '錯了沒有人改'],
          ['專案與風險', '每一個入選的專案，都寫出風險與負責人', '出事才開始找人'],
          ['預算與控制', '控制措施每年的費用，也算進預算', '上線後沒有錢維護'],
          ['專案與里程碑', '先後順序符合專案的相依關係', '做到一半停下來等'],
          ['問題與 KPI', '每一個 KPI，都對應第一章的問題或目標', '數字變好，問題還在'],
        ] },
        { type: 'p', text: '實際檢查時，挑一個專案從頭追到尾。以一定要做的 B 門市 POS 更新為例：第一章，網頁顯示有貨的商品，常常已經賣完了；第二章，POS 把訂單送進 ERP，讀 ERP 的品項編號；第三章，期初投資 2,000,000 元；第四章，風險 R1，負責人是門市營運部的主管；第五章，里程碑是十二家門市都換完，KPI 看缺貨取消。哪一格寫不出來，哪一章就還沒做完。' },
        { type: 'p', text: '規劃書核准之後也會過時。每一季對照 KPI，每一年重新估一次效益與風險；條件變了就改計畫，不要因為已經花了錢而硬撐（MIS17 的停損、MIS19 的事後檢討）。' },
        { type: 'callout', tone: 'tip', title: '完成這座島之後', text: '管理資訊系統的每一步，都在問同一個問題：這個系統讓組織的哪一件事變好了？接下來可以到系統分析與設計島，把其中一個專案變成需求與設計；到資料庫應用島，學主資料與報表背後的資料表；或到系統與雲端工程群島，看系統怎麼上線、怎麼維運。' },
      ],
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '木岸家居的三年資訊系統規劃：五個關卡',
    stages: [
      {
        title: '策略與流程', concepts: ['MIS01', 'MIS03', 'MIS04', 'MIS06'],
        goal: '把訪談的十句話分成策略目標、流程、系統與資料、組織與人；再算出一張訂製餐桌花在處理與等待的時間。',
        detail: '第一章先不談要買什麼系統。等待的時間要再問一句「在等什麼」：等資料、等木料和等機台，處理的方法都不一樣。',
      },
      {
        title: '系統藍圖', concepts: ['MIS08', 'MIS09', 'MIS10', 'MIS12'],
        goal: '把十個需求交給 ERP、CRM、SCM 或 BI，並替每一種主資料決定唯一的來源。',
        detail: '看需求的主要目的，不看它出現在哪一個畫面。每一種主資料只有一個來源，其他系統來讀；過渡期間由誰負責也要寫。',
      },
      {
        title: '投資組合', concepts: ['MIS17', 'MIS13'],
        goal: '在預算內，從六個候選專案選出 NPV 合計最高的組合，同時符合必做與相依的條件。',
        detail: '比較整個組合，不是一個一個專案。相依的專案看成一組，算整組的成本與價值；沒有入選的，寫明什麼時候再評估。',
      },
      {
        title: '風險與治理', concepts: ['MIS14', 'MIS15', 'MIS16'],
        goal: '用風險等級決定先處理誰，用 ALE 判斷控制措施值不值得，再填出誰拍板、誰執行的 RACI。',
        detail: '一件事只有一位拍板者，廠商可以執行，不能替公司決定。隱私的風險用目的、最小化、保存期限與權限檢查，不能只看金額。',
      },
      {
        title: '轉型計畫與 KPI', concepts: ['MIS12', 'MIS18', 'MIS19'],
        goal: '依相依關係排出九個里程碑，再用達成率找出進度不到一半的 KPI。',
        detail: '里程碑回答做完了沒有，KPI 回答有沒有用。看的是從基準往目標走了多遠，不是現況除以目標。',
      },
    ],
  },
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'mis20-q-trace', prompt: '你在審查另一家公司的規劃書。第三章有一個「AI 客服」專案，前兩章的訪談、流程與需求卻都沒有提到它要解決的問題。最好的處理是什麼？',
      options: ['先核准，做完之後再找它能解決的問題', '在第一章補寫一個剛好對得上的問題', '退回去查有沒有對應的問題，沒有就先不列', '移到附錄，由各部門自己決定要不要做'],
      answer: 2, explanation: '專案要追得回一個問題，才說得出它的效益與 KPI。也許訪談漏問了客服，那就補訪談；查過還是沒有，表示它是先有答案、再找問題。為了讓文件一致而補寫問題，檢查清單就失去作用了。',
    },
    {
      id: 'mis20-q-source', prompt: '一份規劃書的藍圖寫著「品項只以 ERP 為準」，時程卻讓網路商店在 ERP 上線之後，繼續維護自己的一份品項檔。最應該先做什麼？',
      options: ['決定哪一章要改，讓品項只剩一個來源', '兩份檔案都留下，每週派人核對一次差異', '照時程執行，因為時程通常比藍圖更務實', '增加一個資料倉儲，自動把兩份合併起來'],
      answer: 0, explanation: '兩章說的是相反的事，照著做就會有兩份都有人改的品項。每週核對只是把錯誤晚幾天發現；資料倉儲是用來分析的，不負責決定哪一份才對。如果過渡期間真的需要兩份，就寫明哪一份為準、到哪一天為止。',
    },
    {
      id: 'mis20-q-cut', prompt: '規劃核准之後，公司把三年的預算減少三分之一。資訊經理接下來怎麼做最合理？',
      options: ['每個專案各減三分之一，對各部門都公平', '先照原案進行，錢用完了再申請追加', '拿掉資安的支出，保住看得到效益的專案', '用新的預算重選組合，再修改後面兩章'],
      answer: 3, explanation: '專案各減三分之一，可能每一個都做不完。預算是第三章的條件，條件變了，最好的組合可能整個換掉，不一定是原來的組合少一個。組合一變，第四章的風險與第五章的里程碑、KPI 也要跟著改。',
    },
    {
      id: 'mis20-q-sensitive', prompt: '資訊經理發現，只要主要專案的效益晚一年出現，建議的組合就會輸給第二名。他應該怎麼寫進規劃書？',
      options: ['不寫，NPV 已經算到個位數，夠精確了', '寫出這個假設，以及改變時結論會怎樣', '不寫，董事會看到會失去對計畫的信心', '把效益調高一些，讓兩個組合差得更遠'],
      answer: 1, explanation: 'NPV 算到元，不代表估計準到元。決定的人需要知道結論靠哪一個假設撐著，才能決定要不要接受，或是先用試行驗證它。把估計調高只會讓問題在第二年才出現。',
    },
    {
      id: 'mis20-q-owner', prompt: '風險登錄表上有一個高風險，處理方式寫「加強注意」，負責人寫「全體同仁」。這一列最大的問題是什麼？',
      options: ['沒有算出 ALE，所以不能放進登錄表', '高風險一定要避免，不能用別的方式處理', '沒有人真的負責，也看不出何時算做完', '風險應該寫在投資那一章，不是這一章'],
      answer: 2, explanation: '所有人負責，等於沒有人負責；「加強注意」也沒有辦法檢查。要改成一位負責人、一個具體的做法與期限。ALE 有助於比較措施，但不是登錄的條件；高風險可以降低、轉移、避免，也可以由有權限的人決定接受。',
    },
    {
      id: 'mis20-q-purpose', prompt: '規劃執行到第二年，行銷主管想把會員的送貨地址拿來分析收入高低，做精準廣告。資訊經理應該最先問哪一個問題？',
      options: ['當初告訴會員的用途，有沒有包含這件事？', '哪一家廣告公司的分析模型最準確？', '做了之後，廣告的點擊率可以提高多少？', '資料倉儲還有沒有空間存放分析的結果？'],
      answer: 0, explanation: '地址是為了送貨才蒐集的。用在新的用途，先看目的限制（MIS16）：沒有包含，就不能直接拿來用。其他三個問題都假設「可以做」，順序錯了。規劃書寫明會員資料的用途由誰拍板，這時候就知道要找誰。',
    },
    {
      id: 'mis20-q-gaming', prompt: '另一家公司把「訂單只輸入一次的比例」當成 KPI。比例很快就達標，門市卻開始把填不完的訂單先寫在紙上，晚上再補輸入。最好的調整是什麼？',
      options: ['把目標再提高，讓門市更努力配合', '公布各門市的名次，讓大家互相督促', '取消所有 KPI，改由主管憑印象判斷', '加看隔天才補輸入的張數，並問原因'],
      answer: 3, explanation: '指標變好，工作卻沒有變少，表示有人在湊數字。加一個護欄指標，可以看到被藏起來的部分；問原因，也許會發現畫面的欄位太多。提高目標或公布名次，只會讓更多訂單寫到紙上。',
    },
    {
      id: 'mis20-q-success', prompt: '另一家家具公司的 ERP 準時上線，也沒有超支；一年後，當初想縮短的交期卻完全沒有變短。怎麼評價這個規劃最恰當？',
      options: ['成功，因為時間與預算都照計畫完成', '還不算成功，要回頭查交期沒變的原因', '失敗，應該立刻換掉 ERP 重新開始', '成功，因為交期本來就是工廠的責任'],
      answer: 1, explanation: '準時、不超支說的是專案做完了，交期才是當初投資的理由（MIS19）。可能是流程沒有跟著改，可能是同仁還在用 Excel，也可能等的根本是材料。先找原因，再決定改哪裡；馬上換系統，很可能把同一個問題再做一次。',
    },
  ],
  cases: {
    scenarios: [voices, orderSteps, needs, projects, risks, policy, milestones, kpis],
    exercises: [
      {
        id: 'mis20-x-voices', title: '第一關之一：十句話各是哪一種問題', scenario: 'mis20-voices', kind: 'classify',
        statement: '把訪談的十句話分成四種：策略目標（公司想靠什麼贏）、流程（步驟、批次或時間安排讓事情停下來等）、系統與資料（系統不相通，或同一份資料有好幾種寫法）、組織與人（獎勵、責任、訓練或習慣）。一句話如果牽涉兩種，選「不改掉它，問題就不會消失」的那一種。',
        items: itemsOf(voices),
        categories: [{ id: 'strategy', label: '策略目標' }, { id: 'process', label: '流程' }, { id: 'system', label: '系統與資料' }, { id: 'people', label: '組織與人' }],
        answer: VOICES,
        hints: [
          '先找說「公司想變成什麼樣子」的兩句，它們沒有在抱怨任何事。',
          '剩下的逐句問：如果明天系統全部接通、資料也一致，這個問題還在嗎？還在的話，再看是規定的時間要改，還是人的獎勵、責任或習慣要改。',
        ],
        explanation: '策略目標：訂製得又快又準、靠訂製與設計而不比便宜，這是差異化的策略（MIS03），後面每一個專案都要說得出怎麼支援它。流程：每週一才排產、每週才對一次帳，系統再快，訂單還是停在那裡等那一天。系統與資料：一張餐桌三個編號、庫存一天才匯入一次、會計軟體別的系統讀不到。組織與人：店長的獎金只看自己的店、庫存錯了沒有人負責、排程軟體沒有人教也沒有人催。組織與人的三句最容易分錯，因為它們提到庫存與軟體，看起來像系統的問題；只換系統，這三件事都會再發生一次。',
        mistakes: [
          { answer: { ...VOICES, 'v-board': 'system' }, rule: 'classify.category', why: '看到「排程軟體」就當成系統的問題；軟體買了，是沒有人教、也沒有人催，才回到白板。' },
          { answer: { ...VOICES, 'v-monday': 'system' }, rule: 'classify.category', why: '以為換了系統，星期二的訂單就排得進去；只要排產會議還是每週一才開，訂單就得等。' },
          { answer: { ...VOICES, 'v-blame': 'system' }, rule: 'classify.category', why: '庫存數字錯了看起來是資料的問題；這句話說的是沒有一個部門負責，所以錯了也沒有人改。' },
        ],
      },
      {
        id: 'mis20-x-process', title: '第一關之二：時間花在哪裡', scenario: 'mis20-process', kind: 'table',
        statement: '用「從下訂到送達」的七個步驟，算出這張餐桌的週期時間（所有步驟的處理加等待）、等待占週期時間的百分比（取一位小數），以及所有「在等資料」的步驟一共等了幾天。',
        blanks: [
          { id: 'total', label: '週期時間（天）', query: { query: 'sum', table: 'steps', column: '合計（天）', unit: '天' } },
          { id: 'share', label: '等待占週期時間的比例（%，一位小數）', query: {
            query: 'ratio', percent: true, decimals: 1,
            of: { query: 'sum', table: 'steps', column: '等待（天）' }, to: { query: 'sum', table: 'steps', column: '合計（天）' },
          } },
          { id: 'info', label: '在等資料的天數合計（天）', query: { query: 'sum', table: 'steps', column: '等待（天）', where: [{ column: '在等什麼', op: '==', value: '資料' }], unit: '天' } },
        ],
        hints: [
          '先把「處理」和「等待」兩欄各自加總，兩個合計相加就是週期時間。',
          '比例的分母是週期時間，不是處理時間。等資料的步驟，看最後一欄寫「資料」的那幾列，只加它們的等待。',
        ],
        explanation: '處理合計 13 天，等待合計 31.5 天，週期時間是 44.5 天；31.5 ÷ 44.5 ＝ 70.8%，也就是說，十天裡大約有七天沒有人在做這張餐桌。等資料的有四步：接單量尺寸 2、重打訂單 3、確認訂金 4、排入生產 5.5，合計 14.5 天，這是整合系統有機會縮短的部分，但是每週才對一次帳、每週才排一次產的規定也要一起改，不然資料早到了還是停在那裡。就算這 14.5 天全部消失，也還有 30 天，所以只導入 ERP 不夠：等木料的 9 天要和供應商共用需求，加工的 9 天是真的在做，叫師傅趕工可能影響品質。',
        mistakes: [
          { answer: { ...FLOW, total: '31.5' }, rule: 'value.wrong', why: '只加了等待的天數；週期時間是處理加等待。' },
          { answer: { ...FLOW, share: '242.3' }, rule: 'value.wrong', why: '用等待除以處理（31.5 ÷ 13）；等待的比例要除以整個週期時間，不會超過 100%。' },
          { answer: { ...FLOW, info: '9' }, rule: 'value.wrong', why: '只加了前三步，漏掉「排入生產」：工廠等的是訂單的規格與排程，也是資料。' },
        ],
      },
      {
        id: 'mis20-x-needs', title: '第二關：需求交給哪一個系統', scenario: 'mis20-needs', kind: 'classify',
        statement: '把十個需求各交給一個主要負責的系統：ERP（公司內部每天的交易，各部門共用同一份紀錄）、CRM（和每一位顧客的往來與後續的聯絡）、SCM（和供應商、物流業者協調，規劃供應）、BI（彙整很多筆資料，給管理者比較與分析）。',
        items: itemsOf(needs),
        categories: [{ id: 'erp', label: 'ERP' }, { id: 'crm', label: 'CRM' }, { id: 'scm', label: 'SCM' }, { id: 'bi', label: 'BI' }],
        answer: NEEDS, accept: { 'n-reorder': ['erp'] },
        hints: [
          '先問這個需求處理的是「一筆」還是「很多筆」。把很多筆彙整起來比較、找規律的，是給管理者用的分析。',
          '其他的，再看它主要在顧哪一邊：公司自己的部門、某一位顧客，還是木料與貨運的供應？',
        ],
        explanation: 'ERP：訂單只輸入一次、出貨過帳時庫存與應收同時更新、採購單與驗收及發票比對，三個都是一筆交易讓好幾個部門同時看到。CRM：客服看得到一位顧客的往來、提醒店員聯絡量過尺寸的顧客。SCM：和供應商共用需求預測、物流業者回傳車子的位置、算出安全庫存與再訂購點。BI：每週把十二家門市放在一起比較、從三年的資料找出滯銷的款式。再訂購點也有人放在 ERP，因為很多 ERP 內建這個功能，所以選 ERP 也算對；重點是只能有一個地方算，不能兩邊各算一個數字。',
        mistakes: [
          { answer: { ...NEEDS, 'n-monday': 'erp' }, rule: 'classify.category', why: '營收的原始資料確實在 ERP，但這個需求是彙整十二家門市、和目標與去年比較，是分析，不是記錄交易。' },
          { answer: { ...NEEDS, 'n-truck': 'crm' }, rule: 'classify.category', why: '顧客也關心幾點送到，但資料是和物流業者交換的，需要它的是倉庫；這是供應鏈上的協調。' },
          { answer: { ...NEEDS, 'n-post': 'bi' }, rule: 'classify.category', why: '庫存與應收是兩個數字，但這裡是出貨的當下寫進紀錄，不是事後彙整分析；BI 只讀，不負責過帳。' },
        ],
      },
      {
        id: 'mis20-x-portfolio', title: '第三關：在預算內選出投資組合', scenario: 'mis20-projects', kind: 'portfolio',
        statement: '董事會給的期初投資預算是 12,000,000 元，只限制第 0 年的成本（之後每年的成本已經算進現金流量）。條件：B 一定要做；選 C 或選 E，就要一起選 A。每個專案的價值是它的 NPV（折現率 10%，元，依現金流量自己算）。選出符合條件、NPV 合計最高的組合。',
        items: ['A', 'B', 'C', 'D', 'E', 'F'], table: 'projects', match: '代號', cost: '期初投資（元）', value: { column: 'NPV（元）' }, budget: '12000000',
        mandatory: ['B'], requires: [['C', 'A'], ['E', 'A']],
        hints: [
          '先放進 B，算出剩下多少預算。再算每個專案的 NPV：每年的淨流量是效益減成本，第 t 年除以 1.1 的 t 次方，第 0 年不折現。六個專案可以用試算表一起算。',
          'C 與 E 不能單獨選。把「A 和需要它的專案」當成一組，算整組的成本與整組的 NPV，再和另外幾個專案的組合比較。',
        ],
        explanation: '六個 NPV：A −843,590 元、B 60,413 元、C 2,410,218 元、D 819,889 元、E 2,083,635 元、F 2,487,603 元。放進 B 之後剩下 10,000,000 元。最好的組合是 A、B、C、E：期初投資 11,500,000 元，NPV 合計 3,710,676 元，在符合條件的 11 個組合裡只有它最高。如果照 NPV 由高到低、放得下就放，會先選 F，剩下 6,000,000 元；這時 C 加 A 要 8,000,000 元、E 加 A 要 6,500,000 元，都放不下，只能再選 D，得到 B、D、F，NPV 合計 3,367,905 元，少了 342,771 元。問題出在 A：ERP 核心自己的 NPV 是負的，排在最後一名，照名次挑永遠輪不到它，靠它才做得出來的 C 與 E 也跟著出局。基礎建設的價值，大部分記在使用它的專案上，所以要整組一起看。這個結論也不是很穩：A 的期初投資只要多花 342,771 元（約 6.9%），兩個組合就一樣好，規劃書要寫出來，並把 A 的報價確認清楚。D 和 F 這次沒有入選，所以和會員有關的兩個需求三年內沒有專用的系統，要告訴客服與門市，並寫明第三年重新評估。',
        mistakes: [
          { answer: { A: 'yes', C: 'yes', D: 'yes', E: 'yes' }, rule: 'portfolio.mandatory', why: '剛好用完 12,000,000 元，NPV 合計也更高，卻漏了一定要做的 B；合約要求的專案要先放進去。' },
          { answer: { B: 'yes', C: 'yes', E: 'yes', F: 'yes' }, rule: 'portfolio.requires', why: '選了 NPV 最高的三個專案再加上 B，沒有選 A；沒有 ERP 的訂單與庫存資料，排程與儀表板做不出來，估計的效益也不會出現。' },
          { answer: { A: 'yes', B: 'yes', C: 'yes', D: 'yes', E: 'yes' }, rule: 'portfolio.budget', why: '把 F 以外的專案都放進去，期初投資合計 14,000,000 元，超過預算。' },
          { answer: { B: 'yes', D: 'yes', F: 'yes' }, rule: 'portfolio.optimal', why: '依 NPV 由高到低、放得下就放；A 自己的 NPV 是負的，所以沒有考慮它，也就放棄了要靠 A 才能做的 C 與 E。' },
        ],
      },
      {
        id: 'mis20-x-risk', title: '第四關之一：風險等級與控制措施', scenario: 'mis20-risks', kind: 'table',
        statement: '用風險等級的方格查出登錄表上等級是「高」的風險，再用「四項控制措施」算出：M2 導入前的 ALE、M1 的年淨效益，以及年淨效益大於 0 的措施。代號用「、」分隔，沒有就填「沒有」。',
        blanks: [
          { id: 'high', label: '等級是「高」的風險（代號）', query: { query: 'select', table: 'register', column: '代號', where: [{ column: '等級', op: '==', value: '高' }] } },
          { id: 'before', label: 'M2 導入前的 ALE（元）', query: { query: 'cell', table: 'controls', column: '導入前 ALE（元）', where: [{ column: '代號', op: '==', value: 'M2' }], unit: '元' } },
          { id: 'net', label: 'M1 的年淨效益（元）', query: { query: 'cell', table: 'controls', column: '年淨效益（元）', where: [{ column: '代號', op: '==', value: 'M1' }], unit: '元' } },
          { id: 'worth', label: '年淨效益大於 0 的措施（代號）', query: { query: 'select', table: 'controls', column: '代號', where: [{ column: '年淨效益（元）', op: '>', value: '0' }] } },
        ],
        hints: [
          '查方格時，先找可能性那一列，再找衝擊那一欄。可能性與衝擊不必都是「高」，等級也可能是「高」。',
          'ALE ＝ 單次損失 × 一年的次數，導入前後各算一次。年淨效益是兩個 ALE 的差，再扣掉每年的成本。',
        ],
        explanation: '等級是高的有 R1（高 × 高）、R4（高 × 中）與 R5（中 × 高）。M2 導入前的 ALE 是 2,400,000 × 0.5 ＝ 1,200,000 元。M1 的 ALE 從 540,000 元降到 90,000 元，減少 450,000 元，扣掉年成本 120,000 元，年淨效益 330,000 元。M2 是 270,000 元，M3 是 90,000 元，都大於 0；M4 減少 450,000 元，年成本卻要 600,000 元，年淨效益 −150,000 元，照這些估計不值得。M4 不划算，不代表 R6 可以不管：可以先用便宜的方法，例如離線備份與還原演練，再由總經理決定要不要接受剩下的風險。R5 沒有對應的措施可以買，它要的是指定一位負責品項主資料的人，這就是下一題的 RACI。R2 的等級只有中，但是受影響的是會員，用途與保存期限的規定照樣要寫。',
        mistakes: [
          { answer: { ...RISK, high: 'R1、R4' }, rule: 'value.wrong', why: '漏了 R5：可能性是中、衝擊是高，方格上的等級是高。' },
          { answer: { ...RISK, before: '480000' }, rule: 'value.wrong', why: '用了導入後的 0.2 次；題目問的是導入前，一年 0.5 次。' },
          { answer: { ...RISK, net: '450000' }, rule: 'value.wrong', why: '只算了減少的 ALE，忘了扣掉 M1 每年 120,000 元的成本。' },
          { answer: { ...RISK, worth: 'M1、M2、M3、M4' }, rule: 'value.wrong', why: '只看 ALE 有沒有減少；M4 減少的損失比每年的成本小，年淨效益是負的。' },
        ],
      },
      {
        id: 'mis20-x-raci', title: '第四關之二：誰拍板，誰執行', scenario: 'mis20-policy', kind: 'matrix',
        statement: '依「規劃的治理規則」，替六件事填出五個角色的 RACI：R 執行、A 當責、A／R 當責兼執行、C 諮詢、I 告知，沒有參與的留白。拍板的人自己也執行時選「A／R」。檢查的規則列在矩陣上方，符合每一條的矩陣都算對；規則沒有要求的 C 與 I，填或不填都可以。',
        rows: MATTERS, columns: ROLES, values: RACI, rules: RACI_RULES, reference: MATRIX,
        hints: [
          '先逐列找 A。七條規則裡，第 1 條到第 5 條各寫了什麼事由誰決定或負責？一列只能有一個。',
          '再逐列找 R：實際動手的是誰？拍板的人也自己做，就選 A／R；只選 A，這一列就沒有人執行。',
          '最後看第 2 條與第 5 條：決定之後，規則說要讓誰知道？',
        ],
        explanation: '一種填法：核准規劃與預算，董事會 A，資訊經理撰寫（R），總經理與使用部門的主管提供意見（C）。新系統能不能上線，總經理 A，資訊經理準備檢查表（R），使用部門與廠商提供意見（C），董事會被告知（I）。設定與測試，資訊經理 A，導入廠商執行（R），使用部門確認做法（C）。品項主資料與會員資料，使用部門的主管拍板也帶人維護（A／R），資訊經理提供系統上的意見（C）。專案的效益，使用部門的主管 A／R，總經理每季收到實際的數字（I）。逐欄看會發現，資訊經理有三件事要執行或拍板，但是不負責資料的內容，也不負責效益：系統是工具，用它把事情做好的是使用部門。廠商那一欄有 R，沒有 A。',
        mistakes: [
          { answer: { ...MATRIX, 't-build|it': 'R', 't-build|vendor': 'A' }, rule: 'matrix.count', why: '廠商最懂這套系統，就讓廠商拍板；依第 6 條，廠商依合約執行，設定得對不對要由公司的人決定。' },
          { answer: { ...MATRIX, 't-benefit|it': 'A', 't-benefit|dept': 'R' }, rule: 'matrix.count', why: '把效益算在資訊經理身上；系統上線後，少重打訂單、少缺貨要靠使用部門改變做法，第 5 條也這樣規定。' },
          { answer: { ...MATRIX, 't-item|it': 'A' }, rule: 'matrix.count', why: '品項主資料由資訊經理和產品部主管一起當責；兩個人都負責，有爭議時就沒有人能決定，第 7 條只准一位。' },
        ],
      },
      {
        id: 'mis20-x-milestones', title: '第五關之一：排出九個里程碑', scenario: 'mis20-milestones', kind: 'order',
        statement: '「九個里程碑」的每張卡片都寫出它要等什麼。依這些相依關係，從第一項排到最後一項。彼此沒有先後關係的項目，哪一個先都算對。',
        items: itemsOf(milestones),
        before: [
          ['g-start', 'g-base'], ['g-start', 'g-data'], ['g-data', 'g-pos'], ['g-data', 'g-erp'], ['g-base', 'g-erp'],
          ['g-pos', 'g-link'], ['g-erp', 'g-link'], ['g-erp', 'g-plan'], ['g-link', 'g-dash'], ['g-plan', 'g-review'], ['g-dash', 'g-review'],
        ],
        hints: [
          '先找不必等任何項目的那一張，再找只等它的那兩張。',
          '有三張卡片各要等兩件事：總部改用 ERP、全公司只剩一個庫存數字，以及最後的檢討。各是哪兩件？',
        ],
        explanation: '一種排法是：核准規劃、成立指導委員會 → 量出 KPI 的基準值 → 清理主資料 → 門市換新 POS → 總部、倉庫與工廠改用 ERP → POS 與網路商店接上 ERP → 工廠每天排程、和供應商共用需求 → 經營會議看儀表板 → 第三年底檢討。基準值和主資料都只等第一步，誰先都可以；新 POS 與 ERP 都等主資料，也可以對調或重疊。最容易排錯的是儀表板：總經理最想先看到它，但資料還沒有接在一起時，畫面上的數字仍然是三套系統各說各話。基準值也常常被忘記，ERP 上線之後，就再也量不到「導入前」了。',
        mistakes: [
          { answer: ORDER('start', 'base', 'data', 'dash', 'pos', 'erp', 'link', 'plan', 'review'), rule: 'order.before', why: '先做總經理看得到的儀表板；各系統的資料還沒有接在一起，圖表畫得出來，數字卻對不上。' },
          { answer: ORDER('start', 'data', 'pos', 'erp', 'base', 'link', 'plan', 'dash', 'review'), rule: 'order.before', why: 'ERP 上線之後才量基準值；那時候量到的已經是導入後的數字，比不出改善了多少。' },
          { answer: ORDER('start', 'base', 'erp', 'data', 'pos', 'link', 'plan', 'dash', 'review'), rule: 'order.before', why: '先上線，再回頭清理主資料；三種編號會一起轉進 ERP，之後要在每天都有交易的系統裡改。' },
        ],
      },
      {
        id: 'mis20-x-kpis', title: '第五關之二：第 18 個月，走了多遠', scenario: 'mis20-kpis', kind: 'table',
        statement: '用「六個 KPI 的進度」算出訂製交期的達成率（取一位小數），再找出達成率未滿 50% 的 KPI，以及其中屬於領先指標的 KPI。達成率 ＝（現況 − 基準）÷（目標 − 基準）。名稱用「、」分隔，沒有就填「沒有」。',
        blanks: [
          { id: 'rate', label: '訂製交期的達成率（%，一位小數）', query: { query: 'cell', table: 'kpis', column: '達成率（%）', where: [{ column: 'KPI', op: '==', value: '訂製交期' }] } },
          { id: 'behind', label: '達成率未滿 50% 的 KPI', query: { query: 'select', table: 'kpis', column: 'KPI', where: [{ column: '達成率（%）', op: '<', value: '50' }] } },
          { id: 'lead', label: '其中的領先指標', query: { query: 'select', table: 'kpis', column: 'KPI', where: [{ column: '達成率（%）', op: '<', value: '50' }, { column: '類型', op: '==', value: '領先' }] } },
        ],
        hints: [
          '先算要改善多少（目標 − 基準），再算已經改善多少（現況 − 基準），最後相除。天數變少，兩個差都是負的。',
          '「未滿 50%」不包含剛好 50%。六個都算完，再看類型那一欄。',
        ],
        explanation: '訂製交期要從 42 天降到 28 天，要改善 14 天，現在 37 天，改善了 5 天，5 ÷ 14 ＝ 35.7%。其他五個：免重打訂單 80.0%、缺貨取消 50.0%、主資料完整 92.1%、準時到貨 25.0%、滯銷庫存 25.0%。未滿 50% 的是訂製交期、準時到貨與滯銷庫存，其中只有準時到貨是領先指標。時間剛好過了一半，落後指標本來就走得比較慢，不必急著判定失敗；真正要問的是領先指標。訂單與主資料都進步很多，交期卻只走了三分之一，而木料準時到貨只走了四分之一，接下來要先和供應商談，不是再改 ERP。達成率也只是提示：它假設改善是等速的，而且看不出有沒有人挑簡單的訂單來接。',
        mistakes: [
          { answer: { ...KPI, rate: '132.1' }, rule: 'value.wrong', why: '用現況除以目標（37 ÷ 28）；天數越少越好，這個數字既不是達成率，也沒有用到基準。' },
          { answer: { ...KPI, behind: '訂製交期、缺貨取消、準時到貨、滯銷庫存' }, rule: 'value.wrong', why: '把剛好 50.0% 的缺貨取消也算進去；題目問的是未滿 50%。' },
          { answer: { ...KPI, lead: '訂製交期、準時到貨' }, rule: 'value.wrong', why: '訂製交期是公司最在意的數字，但它是最後的結果，屬於落後指標；類型寫在表上。' },
        ],
      },
    ],
  },
};
