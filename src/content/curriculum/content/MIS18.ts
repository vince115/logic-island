import type { LessonContent } from '../schema';
import type { CaseOption, CaseScenario } from '@/lib/case/types';

/**
 * MIS18 數位轉型. A case-analysis lesson (CA1 classification, ordering and values over a table; CA2 decision tables; CA7
 * hidden derived columns: growth by `change`, a sum and its difference; CA8 a line chart with the chart query, and a
 * decision table drawn as a grid) on 「石岸螺絲」, a fictional family-owned fastener maker (forty years, one factory, about
 * 180 people, eighty per cent of its revenue from overseas trading companies), whose second-generation chairman starts a
 * three-year transformation: phase 1 數位化, phase 2 數位優化 (predictive maintenance, ERP), phase 3 數位轉型 (a smart-bin
 * replenishment service charged monthly by use). Scenarios (fictional, 示意): twelve measures (four each of 數位化,
 * 數位優化, 數位轉型, by the lesson's working definitions); twelve changes the service needs (four each of 商業模式, 流程,
 * 組織文化); eight stakeholders with the influence × interest grid (two conditions, drawn as a grid) and 石岸's own
 * communication rules (three conditions, six rules, the decision-table exercise: R2 and R3's 態度 blank); ten things staff
 * said in the first year (two per ADKAR element); the roadmap's eleven items with what each waits for (a partial order);
 * ten indicators, two per goal (one leading, one lagging); and the factory's downtime per half-year (基準 and six
 * half-years; hidden 計畫保養成長率, 故障停機成長率, 總停機 and 總停機變化; a line chart of the two written columns with
 * the phase ends ★).
 * Values the explanations quote are the engine's (src/lib/case): 計畫保養 growth 0.0, 6.7, 50.0, 25.0, 5.0, 1.6 (highest
 * 第2年上); 故障停機 growth −1.3, −2.0, −6.2, −22.1, −24.5, −11.9 (lowest 第3年上; the largest fall in hours is 第2年下,
 * −60 against 第3年上's −52); 總停機 360, 356, 354, 368, 332, 286, 269, its change −4, −2, +14, −36, −46, −17 (rose only
 * in 第2年上); 故障停機 第3年下 ÷ 基準 = 141 ÷ 300 = 0.47 (the milestone 「一半以下」 is met; 1 − 0.47 = 0.53 is the share
 * saved). The comms table's three conditions give 8 combinations: R1 1, R2 1, R3 2, R4 1, R5 1, R6 2.
 * The text's worked examples are not rows of any table: a fall of 20 is −10.0% from 200 and −25.0% from 80. Kotter's
 * eight steps, Lewin's three stages, ADKAR (Prosci) and the Business Model Canvas's nine blocks are named in the text as
 * the lesson's summaries, no other claims about them.
 */

/** Section 1: twelve measures; four each of 數位化, 數位優化, 數位轉型 (the lesson's working definitions). */
const measures: CaseScenario = {
  id: 'mis18-measures', title: '轉型小組整理的十二項措施',
  description: '董事長請轉型小組把各部門提出的數位措施整理成一張清單，準備在經營會議上說明。下面十二項沒有依層次排列。',
  cards: [
    { id: 'm-drawing', text: '把四十年來的紙本產品圖面掃描成 PDF 檔，依料號存在共用資料夾。' },
    { id: 'o-maint', text: '主要機台裝上振動與溫度感測器，系統依資料的變化在故障之前排定保養，不再等機台壞了才修。' },
    { id: 't-bin', text: '在客戶的組裝線旁放置智慧料架，依實際用量自動補貨，每月依用量收取服務費，取代客戶一張一張下訂單。' },
    { id: 'm-inspect', text: '品檢員原本在紙本表格上記錄抽檢的尺寸，改成在平板上填寫同一張表格，抽檢的方式與頻率不變。' },
    { id: 'o-vision', text: '包裝線裝設機器視覺，逐顆檢查螺紋與尺寸，自動剔除不良品，取代人工抽檢。' },
    { id: 't-small', text: '開放國內的小型工廠與維修業者在網站上小量下單、選擇規格，三天內出貨；過去石岸只接貿易商的大單。' },
    { id: 'm-order', text: '業務助理把客戶傳真來的訂單輸入 Excel 訂單表，取代手寫的訂單簿；接單與報價的方式照舊。' },
    { id: 'o-erp', text: '導入 ERP，依訂單的交期與機台的即時狀態自動排程，接單、生產到出貨都用同一套資料。' },
    { id: 't-record', text: '把每批螺絲的材質、熱處理與檢驗資料整理成「品質履歷」，客戶付費訂閱，用在他們自己的品質稽核。' },
    { id: 'm-stock', text: '倉庫的紙本庫存卡改成共用的試算表，倉管人員照樣在每次進出貨時記一筆。' },
    { id: 'o-portal', text: '客戶可以在入口網站查詢訂單的生產進度與預計出貨日，不必再打電話問業務。' },
    { id: 't-bolt', text: '和兩家客戶合作開發內含感測器的監測螺栓，依回傳的鎖固數據提供保養建議，按年收取監測服務費。' },
  ],
};

/** Section 3: twelve changes the smart-bin service needs; four each of 商業模式, 流程, 組織文化. */
const changes: CaseScenario = {
  id: 'mis18-changes', title: '補貨服務需要的十二項改變',
  description: '第三階段，石岸要推出智慧料架補貨服務。轉型小組列出服務上線需要的十二項改變，準備依面向分給不同的負責人：商業模式的改變由董事長與業務部經理負責，流程的改變由各部門的主管負責，組織文化的改變由人資與轉型小組負責。',
  cards: [
    { id: 'p-reorder', text: '料架的感測器回報存量，低於安全存量時，系統自動開出補貨單，倉庫依補貨單揀貨出貨。' },
    { id: 'c-meeting', text: '每週的產銷會議先看各料架的用量與缺料警示，「我覺得」要附上資料才拿出來討論。' },
    { id: 'b-fee', text: '補貨服務每月依客戶的實際用量收費，不再一張訂單一個報價。' },
    { id: 'p-forecast', text: '生產計畫改成依各客戶料架的用量趨勢預估，每週更新，而不是等訂單進來才排產。' },
    { id: 'b-contract', text: '和客戶簽三年的服務合約，取代一筆一筆的訂單；合約期間由石岸負責讓料架不缺料。' },
    { id: 'c-bonus', text: '業務的獎金從「接到多少訂單」改成「客戶的續約率與服務營收」，鼓勵經營長期的關係。' },
    { id: 'p-billing', text: '月底的帳單由系統依各料架的出貨紀錄自動計算，業務助理只處理有疑問的帳單。' },
    { id: 'b-partner', text: '和一家物流公司合作，由對方負責料架的巡檢與配送，石岸專心生產與分析用量資料。' },
    { id: 'c-trial', text: '允許轉型小組先找三家客戶試行；試行失敗要檢討原因，但不追究個人的責任。' },
    { id: 'p-install', text: '新客戶簽約後，依「場勘、安裝料架、設定安全存量、試運轉」的標準程序導入。' },
    { id: 'b-report', text: '客戶可以加購「用量分析」：每季收到各產線的螺絲用量與損耗報告，另外收費。' },
    { id: 'c-skill', text: '每位業務與班長都要學會看用量的儀表板，資料的正確性列入班組的考核。' },
  ],
};

/**
 * Section 4: the stakeholders (read, not asked), the influence × interest grid (an example, drawn as a grid) and 石岸's
 * communication rules (the exercise's table; a teaching model and 石岸's own practice): R1 (高 高 支持: 1) close; R2 (高 高
 * 抗拒: 1) close + diagnose; R3 (高 低, any: 2) satisfied; R4 (低 高 支持: 1) inform; R5 (低 高 抗拒: 1) inform +
 * diagnose; R6 (低 低, any: 2) monitor. Complete, no contradiction.
 */
const stakeholders: CaseScenario = {
  id: 'mis18-stakeholders', title: '第二階段的利害關係人與溝通規則',
  description: '第二階段開始時，轉型小組評估了主要利害關係人對轉型的影響力、關注度與目前的態度，再把影響力 × 關注度方格與石岸自己的溝通規則寫成決策表。方格與溝通規則是石岸的做法，也是本課的教學模型。',
  tables: [{
    id: 'people', title: '利害關係人的評估', head: ['利害關係人', '影響力', '關注度', '態度'],
    rows: [
      ['董事長', '高', '高', '支持'],
      ['生產部經理', '高', '高', '抗拒'],
      ['業務部經理', '高', '高', '支持'],
      ['財務經理', '高', '低', '抗拒'],
      ['主要客戶的採購', '高', '低', '支持'],
      ['品管組', '低', '高', '支持'],
      ['現場班長與師傅', '低', '高', '抗拒'],
      ['倉庫與行政人員', '低', '低', '支持'],
    ],
  }],
  decisionTables: [
    {
      id: 'grid', title: '影響力 × 關注度方格', grid: true,
      conditions: [
        { id: 'influence', label: '影響力', values: ['高', '低'] },
        { id: 'interest', label: '關注度', values: ['高', '低'] },
      ],
      actions: [{ id: 'close', label: '密切管理' }, { id: 'satisfied', label: '保持滿意' }, { id: 'inform', label: '隨時告知' }, { id: 'monitor', label: '持續觀察' }],
      rules: [
        { id: 'G1', when: { influence: '高', interest: '高' }, then: ['close'] },
        { id: 'G2', when: { influence: '高', interest: '低' }, then: ['satisfied'] },
        { id: 'G3', when: { influence: '低', interest: '高' }, then: ['inform'] },
        { id: 'G4', when: { influence: '低', interest: '低' }, then: ['monitor'] },
      ],
    },
    {
      id: 'comms', title: '石岸的溝通規則',
      conditions: [
        { id: 'influence', label: '影響力', values: ['高', '低'] },
        { id: 'interest', label: '關注度', values: ['高', '低'] },
        { id: 'stance', label: '目前的態度', values: ['支持', '抗拒'] },
      ],
      actions: [
        { id: 'close', label: '密切管理' }, { id: 'satisfied', label: '保持滿意' }, { id: 'inform', label: '隨時告知' },
        { id: 'monitor', label: '持續觀察' }, { id: 'diagnose', label: '一對一了解抗拒的原因' },
      ],
      rules: [
        { id: 'R1', when: { influence: '高', interest: '高', stance: '支持' }, then: ['close'] },
        { id: 'R2', when: { influence: '高', interest: '高', stance: '抗拒' }, then: ['close', 'diagnose'] },
        { id: 'R3', when: { influence: '高', interest: '低' }, then: ['satisfied'] },
        { id: 'R4', when: { influence: '低', interest: '高', stance: '支持' }, then: ['inform'] },
        { id: 'R5', when: { influence: '低', interest: '高', stance: '抗拒' }, then: ['inform', 'diagnose'] },
        { id: 'R6', when: { influence: '低', interest: '低' }, then: ['monitor'] },
      ],
    },
  ],
};

/** Section 5: ten things staff said in the first year; two per ADKAR element. */
const resistance: CaseScenario = {
  id: 'mis18-voices', title: '第一年在現場聽到的十句話',
  description: '第一階段上線後，轉型小組到現場訪談，記下十句同仁的話。每一句背後都有一種抗拒，轉型小組準備依 ADKAR 找出每個人卡在哪一個要素，再決定怎麼處理。',
  cards: [
    { id: 'k-class', text: '「我願意用平板開工單，可是訓練那天我在趕貨，沒有上到課，不知道要從哪裡開始。」' },
    { id: 'r-paper', text: '「系統上線三個月，經理開會還是看紙本報表，大家慢慢又回去用 Excel 了。」' },
    { id: 'a-why', text: '「我們的螺絲品質一直很好，客戶也沒有抱怨，我不懂公司為什麼要花這麼多錢搞轉型。」' },
    { id: 'b-gloves', text: '「步驟我都會，可是戴著沾油的手套在機台旁邊，平板怎麼點都點不準，一張工單要填好幾分鐘。」' },
    { id: 'd-watch', text: '「客戶要即時的交期，這我知道；可是機台裝了感測器，以後每停一分鐘是不是都算到我頭上？我不想配合。」' },
    { id: 'k-light', text: '「儀表板上的紅燈、黃燈各代表什麼，什麼時候該停機檢查，我到現在還搞不清楚。」' },
    { id: 'a-notice', text: '「公告只寫『配合公司數位轉型』，沒有人說清楚客戶要求了什麼，不改又會怎樣。」' },
    { id: 'r-thanks', text: '「照新流程做了半年，沒有人說做得好，考核也還是只看產量，做不做好像都一樣。」' },
    { id: 'b-time', text: '「課上過、步驟也記得，可是趕貨的時候一個人要顧四台機台，根本騰不出時間照新流程記錄。」' },
    { id: 'd-gain', text: '「為什麼要改，道理我都懂；可是用平板對我沒有好處，只是多一件事做，我寧願照原來的方式。」' },
  ],
};

/** Section 6: the roadmap's eleven items, in no order; each card says what it waits for. */
const roadmap: CaseScenario = {
  id: 'mis18-items', title: '三年路線圖的十一個項目',
  description: '轉型小組把三年的工作寫成十一張卡片，準備排成路線圖。卡片沒有依先後排列，每張都寫出它要等什麼；這份路線圖只排先後，不排日期。',
  cards: [
    { id: 'r-service', text: '推出智慧料架補貨服務，先找三家客戶試行。要等 ERP 能即時掌握庫存與訂單，全廠的故障停機也穩定下來，才能承諾客戶不缺料。' },
    { id: 'r-train', text: '培訓班長與師傅看懂停機、良率等資料的意義，請兩位資深師傅擔任種子講師。要等階段目標訂好，訓練才能從「為什麼要改、要看哪些數字」講起。' },
    { id: 'r-review', text: '第三階段結束時檢討 KPI 與里程碑，調整下一輪的路線圖。要等補貨服務的試行與新的考核制度都上路。' },
    { id: 'r-urgency', text: '董事長在全廠大會說明兩家國內客戶的新要求與低價競爭的壓力，並成立由各部門主管組成的轉型小組。這是第一步，不必等其他項目。' },
    { id: 'r-erp', text: '導入 ERP，串起接單、排程與出貨，客戶可以在入口網站查詢交期。要等工單已經電子化。' },
    { id: 'r-win', text: '公布試行產線故障停機減少的成果，表揚參與的班長與師傅。要等試行有了結果。' },
    { id: 'r-digitize', text: '工單與品檢紀錄改用平板填寫，主要機台裝上感測器開始收集運轉資料。要等階段目標訂好，才知道要蒐集哪些資料。' },
    { id: 'r-anchor', text: '把「用資料開會、提出改善」寫進績效考核與新人訓練。要等新的做法推廣到全廠，證明它有效。' },
    { id: 'r-vision', text: '轉型小組寫出願景與三個階段的目標，訂出每個階段的里程碑與 KPI，並量出 KPI 的基準值。要等轉型小組成立。' },
    { id: 'r-rollout', text: '預測保養推廣到全廠的機台。要等試行的成果公布，讓其他產線看到它真的有用。' },
    { id: 'r-pilot', text: '在一條產線試行依感測資料的預測保養。要等機台累積了運轉資料，班長與師傅也受過訓練。' },
  ],
};

/** Section 7: ten indicators, two per goal; leading: i-predict, i-plan, i-trial, i-refill, i-literacy. */
const indicators: CaseScenario = {
  id: 'mis18-indicators', title: '成效評估表上的十個指標',
  description: '轉型小組替五個目標各選了兩個指標，準備放上轉型的成效評估表。領先或落後要相對於一個目標來判斷，所以每張卡片先寫出它對著的目標，冒號後面才是指標。',
  cards: [
    { id: 'i-breakdown', text: '目標「降低故障停機」：全廠每月因機台故障而停機的時數。' },
    { id: 'i-trial', text: '目標「補貨服務的營收」：正在免費試用智慧料架的客戶數。' },
    { id: 'i-plan', text: '目標「準時交貨」：依 ERP 排程開工、沒有被臨時插單打亂的工單比例。' },
    { id: 'i-decide', text: '目標「用資料做決策的文化」：產銷會議的決議中，附有資料佐證的比例。' },
    { id: 'i-predict', text: '目標「降低故障停機」：依感測資料提前排定的保養，占全部保養工作的比例。' },
    { id: 'i-renew', text: '目標「補貨服務客戶的續約」：合約到期的客戶中，選擇續約的比例。' },
    { id: 'i-literacy', text: '目標「用資料做決策的文化」：完成儀表板訓練、能自己讀懂停機報表的班長比例。' },
    { id: 'i-ontime', text: '目標「準時交貨」：每月準時交貨的訂單占全部訂單的比例。' },
    { id: 'i-refill', text: '目標「補貨服務客戶的續約」：缺料警示發出後二十四小時內補貨完成的比例。' },
    { id: 'i-revenue', text: '目標「補貨服務的營收」：補貨服務每月的營收。' },
  ],
};

/**
 * Section 7 (示意數字): the factory's downtime per half-year. Hidden: 計畫保養成長率 and 故障停機成長率 (growth, one decimal),
 * 總停機 (their sum) and 總停機變化 (its change in hours). The chart draws the two written columns, ★ at the phase ends.
 */
const downtime: CaseScenario = {
  id: 'mis18-downtime', title: '全廠的停機時數（示意）',
  description: '第二階段一開始，石岸在一條產線試行預測保養，第二年下半年推廣到全廠。下表是導入前的半年（基準）與之後六個半年的全廠停機時數：計畫保養是事先排定、為了保養而停機的時數，故障停機是機台壞了才停下來的時數。第三階段的里程碑之一，是第三年下半年的故障停機降到基準的一半以下。',
  tables: [{
    id: 'downtime', title: '全廠每半年的停機時數', head: ['半年', '計畫保養（小時）', '故障停機（小時）'],
    numeric: ['計畫保養（小時）', '故障停機（小時）'],
    rows: [
      ['基準', '60', '300'], ['第1年上', '60', '296'], ['第1年下', '64', '290'], ['第2年上', '96', '272'],
      ['第2年下', '120', '212'], ['第3年上', '126', '160'], ['第3年下', '128', '141'],
    ],
    derive: [
      { name: '計畫保養成長率（%）', op: 'change', a: '計畫保養（小時）', mode: 'growth', decimals: 1 },
      { name: '故障停機成長率（%）', op: 'change', a: '故障停機（小時）', mode: 'growth', decimals: 1 },
      { name: '總停機（小時）', op: 'add', a: { column: '計畫保養（小時）' }, b: { column: '故障停機（小時）' }, decimals: 0 },
      { name: '總停機變化（小時）', op: 'change', a: '總停機（小時）', mode: 'diff', decimals: 0 },
    ],
  }],
  charts: [
    { id: 'downtime-line', title: '全廠每半年停機時數的折線圖', table: 'downtime', kind: 'line', x: '半年', series: ['計畫保養（小時）', '故障停機（小時）'], highlight: ['第1年下', '第2年下', '第3年下'] },
  ],
};

const LEVELS: CaseOption[] = [{ id: 'digitize', label: '數位化' }, { id: 'optimize', label: '數位優化' }, { id: 'transform', label: '數位轉型' }];
const MEASURES = {
  'm-drawing': 'digitize', 'm-inspect': 'digitize', 'm-order': 'digitize', 'm-stock': 'digitize',
  'o-maint': 'optimize', 'o-vision': 'optimize', 'o-erp': 'optimize', 'o-portal': 'optimize',
  't-bin': 'transform', 't-small': 'transform', 't-record': 'transform', 't-bolt': 'transform',
};
const DIMENSIONS: CaseOption[] = [{ id: 'model', label: '商業模式' }, { id: 'process', label: '流程' }, { id: 'culture', label: '組織文化' }];
const CHANGES = {
  'b-fee': 'model', 'b-contract': 'model', 'b-partner': 'model', 'b-report': 'model',
  'p-reorder': 'process', 'p-forecast': 'process', 'p-billing': 'process', 'p-install': 'process',
  'c-meeting': 'culture', 'c-bonus': 'culture', 'c-trial': 'culture', 'c-skill': 'culture',
};
/** R2 and R3's 態度 of the comms table, as the learner fills them. */
const COMMS = {
  'R2.influence': '高', 'R2.interest': '高', 'R2.stance': '抗拒',
  'R2.close': 'yes', 'R2.satisfied': 'no', 'R2.inform': 'no', 'R2.monitor': 'no', 'R2.diagnose': 'yes', 'R3.stance': '-',
};
const ADKAR: CaseOption[] = [
  { id: 'awareness', label: '認知（Awareness）' }, { id: 'desire', label: '意願（Desire）' }, { id: 'knowledge', label: '知識（Knowledge）' },
  { id: 'ability', label: '能力（Ability）' }, { id: 'reinforcement', label: '強化（Reinforcement）' },
];
const VOICES = {
  'a-why': 'awareness', 'a-notice': 'awareness', 'd-watch': 'desire', 'd-gain': 'desire', 'k-class': 'knowledge', 'k-light': 'knowledge',
  'b-gloves': 'ability', 'b-time': 'ability', 'r-paper': 'reinforcement', 'r-thanks': 'reinforcement',
};
const LEAD_LAG: CaseOption[] = [{ id: 'lead', label: '領先指標' }, { id: 'lag', label: '落後指標' }];
const INDICATORS = {
  'i-predict': 'lead', 'i-breakdown': 'lag', 'i-plan': 'lead', 'i-ontime': 'lag', 'i-trial': 'lead', 'i-revenue': 'lag',
  'i-refill': 'lead', 'i-renew': 'lag', 'i-literacy': 'lead', 'i-decide': 'lag',
};
/** The downtime answers as a learner types them (the reference is computed by the engine). */
const DOWNTIME = { lead: '第2年上', fall: '第3年上', up: '第2年上', ratio: '0.47' };
const ROADMAP = (order: string[]) => ({ order: order.join(',') });
/** Items in the order of the scenario's cards (shuffled), so the board does not list them by category. */
const itemsOf = (s: CaseScenario) => s.cards!.map(c => c.id);

export const MIS18: LessonContent = {
  lessonId: 'MIS18',
  motivation: '石岸螺絲是一家創立四十年的螺絲工廠：接單靠傳真與 Email，工單與品檢紀錄寫在紙上，機台壞了才修，資深的師傅聽聲音就知道機台哪裡不對。兩家國內的組裝廠客戶最近要求供應商即時回報交期與每批的品質資料，最好還能讓組裝線「永遠不缺料」；海外的訂單則面臨同業的低價競爭。董事長宣布三年內完成數位轉型，可是每個人心裡想的轉型都不一樣：有人以為是買平板，有人以為是導入 ERP，現場的師傅則擔心自己的經驗從此不值錢。這一課以石岸為例，先分清楚數位化、數位優化與數位轉型；再分析轉型在商業模式、流程與組織文化上的改變，以及成為資料驅動組織需要什麼；接著用變革管理的模型規劃利害關係人的溝通、處理抗拒；最後排出分階段的轉型路線圖，並設計衡量成效的指標與里程碑。',
  sections: [
    {
      id: 'mis18-levels', title: '數位化、數位優化與數位轉型',
      blocks: [
        { type: 'p', text: 'MIS03 談過資訊系統怎麼支援競爭策略，MIS04 談過怎麼改善業務流程。這一課把兩者放在一起，看一家傳統製造商怎麼用數位科技改變自己。「石岸螺絲」是一家創立四十年的家族企業，在工業區有一座工廠、約一百八十位員工，生產螺絲、螺帽與墊圈，八成的營收來自海外貿易商的大量訂單。董事長是第二代接班人，最近宣布「三年內完成數位轉型」，並成立跨部門的轉型小組。本課的公司、人物、做法與數字都是虛構的示意，只用來練習。' },
        { type: 'p', text: '「數位轉型」是近年最常聽到的詞之一，也常被用得很寬鬆：買了平板、導入 ERP、開了網路商店，都可能被叫做轉型。英文的 digitization、digitalization 與 digital transformation，各書、顧問公司與媒體的定義也不一致，有的把改變商業模式也算進 digitalization。為了能一致地判斷，本課固定使用下面三個工作定義：' },
        { type: 'table', head: ['層次', '改變的是什麼', '例子'], rows: [
          ['數位化（digitization）', '資訊的形式：類比或紙本轉成數位，做事的方式不變', '手寫的出貨單改成在電腦上填寫、列印'],
          ['數位優化（digitalization）', '流程：用數位科技改善或重新設計做事的方式，賣的東西與賺錢的方式不變', '用條碼追蹤半成品在各工序的位置'],
          ['數位轉型（digital transformation）', '商業模式與組織：創造價值、賺錢的方式改變，組織的能力與文化跟著改變', '從賣機台改成依機台的運轉時數收費'],
        ] },
        { type: 'p', text: '判斷一項措施屬於哪一個層次，依序問三個問題。賣的東西、服務的顧客或收錢的方式改變了嗎？改變了，就是數位轉型。沒有，那麼做事的流程改變了嗎？步驟、分工或資訊的流動改變了，就是數位優化。只有資料的形式從紙本變成數位檔，做事的步驟、頻率與分工都和以前一樣，就是數位化。判斷的依據是改變了什麼，不是用了什麼技術：同樣是感測器，裝在自己的機台上預測故障，是數位優化；裝在賣給客戶的產品裡、依回傳的資料收取服務費，就是數位轉型的一部分。' },
        { type: 'p', text: '這三個數位轉型層次不是一定要依序爬完的階梯，但後面的層次通常要靠前面的基礎：沒有數位化的資料，就無法依資料改善流程；流程不穩定，也無法對客戶承諾新的服務。轉型小組把各部門提出的措施整理成十二項，練習會請你判斷每一項屬於哪一個層次。' },
        { type: 'example', id: 'mis18-measures' },
        { type: 'callout', tone: 'warning', title: '「買了新系統，就是轉型了」', text: '系統是工具，不是轉型本身。導入 ERP、機台連網，如果賣的東西、服務的顧客與做事的習慣都沒有改變，比較接近數位化與數位優化；它們很重要，卻不是終點。反過來，轉型也不一定從昂貴的系統開始：先問顧客真正的問題是什麼，再決定需要哪些資料與系統。' },
      ],
    },
    {
      id: 'mis18-business', title: '商業模式創新',
      blocks: [
        { type: 'p', text: '商業模式（business model）說明一個組織怎麼為顧客創造價值、把價值送到顧客手上，並從中獲得收入。常用的整理工具是商業模式圖（Business Model Canvas），它把商業模式拆成九個要素：' },
        { type: 'list', items: [
          '目標客層：為哪些顧客服務。',
          '價值主張：替顧客解決什麼問題、滿足什麼需要。',
          '通路：怎麼接觸顧客、交付產品或服務。',
          '顧客關係：和顧客建立什麼樣的關係，例如一次交易或長期服務。',
          '收益流：顧客為了什麼付錢、怎麼付錢。',
          '關鍵資源：做到價值主張需要的資產，例如設備、資料與人才。',
          '關鍵活動：一定要做好的事。',
          '關鍵合作夥伴：靠哪些外部的夥伴一起完成。',
          '成本結構：主要的成本花在哪裡。',
        ] },
        { type: 'p', text: '商業模式創新（business model innovation）是改變其中幾個要素，尤其是價值主張、目標客層與收益流，而不只是把同樣的東西做得更便宜。數位科技讓幾種模式變得可行：' },
        { type: 'list', items: [
          '產品服務化：從賣產品，變成賣產品帶來的結果，例如空壓機的廠商不賣機器，改賣穩定供應的壓縮空氣。',
          '依用量計費與訂閱：顧客依實際的使用量或按期付費；供應商要能可靠地量到用量。',
          '平台：讓兩群以上的顧客在平台上互動，從媒合中獲得收入（MIS07）。',
          '資料服務：把營運中產生的資料整理成顧客願意付費的資訊。',
        ] },
        { type: 'p', text: '石岸的轉型小組從客戶的問題出發：組裝廠最怕產線缺料停工，為此囤了大量的螺絲，占用倉庫與資金。小組提出的方向是「智慧料架補貨服務」：在客戶的組裝線旁放置有感測器的料架，石岸依實際用量自動補貨，每月依用量收費。和現在的做法比較：' },
        { type: 'table', head: ['要素', '現在', '補貨服務'], rows: [
          ['目標客層', '海外貿易商', '國內有組裝線的工廠'],
          ['價值主張', '規格合格、價格便宜的螺絲', '組裝線不缺料，不必囤貨'],
          ['收益流', '依每批訂單的數量計價', '依實際用量按月收費'],
          ['關鍵資源', '機台與師傅', '再加上料架、用量資料與分析人才'],
        ] },
        { type: 'p', text: '新的商業模式也帶來新的風險：石岸要先投資料架與系統，收入卻分散在之後的每個月；客戶的用量資料要妥善保護（MIS16）；業務要從「接單」改成「經營長期的服務」。所以小組決定先找三家客戶試行，用數據證明可行，再擴大。這也說明商業模式不會自己改變：流程與組織要一起跟上，這是下一節的主題。' },
        { type: 'callout', tone: 'tip', title: '從顧客的問題出發', text: '商業模式創新的起點是顧客的問題，不是技術。「客戶最怕缺料停線」是問題，智慧料架才是解法；如果先決定要用感測器，再找地方用，很容易做出顧客不需要的服務。' },
      ],
    },
    {
      id: 'mis18-dimensions', title: '流程、組織文化與資料驅動組織',
      blocks: [
        { type: 'p', text: '一項數位轉型通常同時要改變三個面向。商業模式回答「賣什麼、賣給誰、怎麼收錢」；流程回答「每天的工作怎麼做」；組織文化回答「誰負責、怎麼評估、大家習慣怎麼做決定」。只改一個面向，轉型很難成功：有了新的商業模式，流程跟不上，承諾的服務就做不到；流程改了，考核與習慣沒變，大家很快又回到舊的做法。' },
        { type: 'table', head: ['面向', '要問的問題', '例子'], rows: [
          ['商業模式', '價值主張、顧客、收益流有沒有改變？', '從一次賣斷改成按月訂閱'],
          ['流程', '工作的步驟、分工、資訊的流動有沒有改變？', '報價由人工查表改成系統自動計算'],
          ['組織文化', '角色、技能、考核與決策的習慣有沒有改變？', '績效考核加入跨部門合作的項目'],
        ] },
        { type: 'p', text: '組織文化的改變裡，最常被提到的是成為資料驅動組織（data-driven organization）：各個層級的決策都以資料與分析為依據，而不是只憑年資、職位或直覺。買了 BI 工具不等於做到了，它需要幾個條件：' },
        { type: 'list', items: [
          '資料可得而且可信：資料有擁有者與品質規則（MIS06），需要的人在需要的時候看得到。',
          '看得懂資料：主管與第一線人員都有基本的資料素養，知道一個指標怎麼算、有什麼限制。',
          '用資料開會與決策：提案附上資料，會議先看事實，再討論意見。',
          '小規模試驗：資料不足時，先在一條產線或幾位客戶試行，依結果決定是否擴大。',
          '指標連到目標：衡量目標的結果與能提早預告的指標，而不是越多越好（MIS12）。',
          '主管以身作則：主管自己先用資料做決定，也願意接受和自己的直覺不同的資料。',
        ] },
        { type: 'p', text: '資料驅動不表示經驗不重要。石岸的師傅聽聲音就能判斷機台哪裡不對，這些經驗正好可以幫忙解讀感測器的資料、找出真正的原因；把經驗寫下來、和資料互相驗證，比用資料取代人更有效。資料驅動也不等於監控：機台的資料用來改善機台與流程，不拿來替每位師傅計時排名。這一點要事先說清楚，否則很容易變成抗拒的來源（MIS16 談過監控的倫理）。' },
        { type: 'p', text: '第三階段，石岸要推出智慧料架補貨服務。轉型小組列出服務上線需要的十二項改變，練習會請你判斷每一項主要改變的是哪一個面向。' },
        { type: 'example', id: 'mis18-changes' },
        { type: 'callout', tone: 'warning', title: '「資料驅動，就是讓數字做決定」', text: '數字回答「發生了什麼」，常常回答不了「為什麼」與「應該怎麼做」。資料可能不完整，指標可能被扭曲，沒有被量到的事（例如客戶的信任）也很重要。資料驅動是讓決策有依據、能被檢驗，判斷與責任仍然在人身上。' },
      ],
    },
    {
      id: 'mis18-change', title: '變革管理：利害關係人與溝通',
      blocks: [
        { type: 'p', text: '系統上線不等於轉型成功：大家不用、用錯，或者用了一陣子又回到舊的做法，投資就白費了。變革管理（change management）是有計畫地協助組織與每一個人，從現在的做法走到新的做法。常見的模型有幾個：Lewin 把變革分成解凍、改變、再凍結三個階段；Kotter 提出領導組織變革的八個步驟；ADKAR 則從個人的角度，說明一個人要具備哪些要素才能真正改變（下一節）。各書的譯名不同，下表是本課的說法，以及石岸的做法：' },
        { type: 'table', head: ['Kotter 的步驟', '石岸的做法'], rows: [
          ['1. 建立危機意識', '說明國內客戶的新要求與低價競爭的壓力，不改會失去什麼'],
          ['2. 成立領導團隊', '由董事長與各部門主管組成轉型小組'],
          ['3. 提出願景與策略', '三年內成為「讓客戶不缺料」的螺絲供應商，分三個階段'],
          ['4. 溝通願景', '全廠大會、班組會議與一對一面談，反覆說明'],
          ['5. 授權並排除障礙', '讓班長決定試行的細節，簡化平板上的表單'],
          ['6. 創造短期成效', '公布試行產線的成果，表揚參與的人'],
          ['7. 鞏固成果，推動更多變革', '用試行的經驗推廣到全廠，再推出新的服務'],
          ['8. 融入文化', '把用資料開會寫進考核與新人訓練'],
        ] },
        { type: 'p', text: '溝通與參與要從利害關係人分析開始。利害關係人（stakeholder）是會受轉型影響、或能影響轉型結果的人與組織，包括公司外部的客戶、供應商與銀行。常見的做法是依兩個面向評估每一方：影響力（能不能左右轉型的決定與資源）與關注度（有多在意轉型的結果），放進影響力 × 關注度方格，決定基本的管理策略：' },
        { type: 'table', head: ['策略', '對象', '做法'], rows: [
          ['密切管理', '影響力高、關注度高', '一起決策，定期面談，及早處理疑慮'],
          ['保持滿意', '影響力高、關注度低', '重大決定前說明影響，不用細節打擾'],
          ['隨時告知', '影響力低、關注度高', '固定更新進度，開放提問與回饋'],
          ['持續觀察', '影響力低、關注度低', '一般公告，留意關注度的變化'],
        ] },
        { type: 'p', text: '方格只看影響力與關注度，沒有看態度。石岸的轉型小組在方格之外加了一條規則：對轉型抗拒、而且關注度高的利害關係人，除了方格的策略，轉型小組還要一對一了解他抗拒的原因（用下一節的 ADKAR 找出他卡在哪裡）。關注度高的人最在意結果，他的疑慮常常點出計畫真正的問題；關注度低的人，抗拒多半還沒有表現在行動上，先依方格的策略處理，每個階段結束時再重新評估。利害關係人的位置會隨著轉型改變，例如財務經理在編下一年的預算時，關注度就會升高。' },
        { type: 'p', text: '下面是轉型小組在第二階段開始時的評估，以及寫成決策表的方格與溝通規則。這是石岸自己的做法，也是本課的教學模型，不是唯一的正確答案；溝通規則有兩處空白，練習會請你補完。' },
        { type: 'example', id: 'mis18-stakeholders' },
        { type: 'callout', tone: 'warning', title: '「溝通，就是發一份公告」', text: '公告只做得到告知。密切管理的人要一起討論、一起決定；抗拒的人要先被聽見。溝通也不是講一次就好：Kotter 特別強調願景要反覆、用各種管道溝通，主管的行動也要和說的一致，否則大家相信的是行動，不是公告。' },
      ],
    },
    {
      id: 'mis18-resistance', title: '抗拒的處理：ADKAR',
      blocks: [
        { type: 'p', text: '轉型一定會遇到抗拒。常見的原因有：不了解為什麼要改、擔心自己的技能或職位失去價值、不信任管理階層、做不到新的要求，或者之前的變革都虎頭蛇尾。抗拒不是敵人，而是資訊：它告訴轉型小組，計畫在哪裡還沒有照顧到人。處理抗拒之前要先診斷：同樣是「不想用平板」，原因不同，該做的事就完全不同。' },
        { type: 'p', text: 'ADKAR 是 Prosci 提出的個人變革模型，把一個人的改變分成五個依序的要素：' },
        { type: 'table', head: ['要素', '要有的是', '卡住時常聽到', '可以怎麼做'], rows: [
          ['認知（Awareness）', '知道為什麼要改', '「好好的為什麼要改？」', '說明原因與不改的後果'],
          ['意願（Desire）', '想要參與、支持', '「改了對我有什麼好處？」', '回應疑慮，讓他參與設計'],
          ['知識（Knowledge）', '知道怎麼做', '「新的做法要怎麼操作？」', '訓練、手冊與示範'],
          ['能力（Ability）', '實際做得到', '「會是會，可是做不來。」', '現場輔導，調整工具、時間與工作量'],
          ['強化（Reinforcement）', '持續做下去', '「做了也沒人在乎。」', '肯定與獎勵，主管以身作則，納入考核'],
        ] },
        { type: 'p', text: 'ADKAR 的重點是順序：一個人卡在前面的要素時，後面的做法幫不上忙。還不知道為什麼要改的人，多上幾堂操作課也不會想用；已經會用、卻因為工作量而做不到的人，再講一次轉型的願景也沒有用。所以轉型小組的做法是：先找出每個人卡在哪一個要素，再從那裡開始處理。' },
        { type: 'p', text: '第一階段上線後，轉型小組到現場訪談，記下十句同仁的話。練習會請你判斷，說每一句話的人卡在 ADKAR 的哪一個要素。' },
        { type: 'example', id: 'mis18-voices' },
        { type: 'callout', tone: 'tip', title: '先診斷，再處方', text: '面對抗拒，最常見的反應是「再辦一次訓練」或「主管下命令」。訓練只解決知識的問題；命令也許換來表面的配合，卻解決不了意願，壓力一消失就會回到舊的做法。先問對方卡在哪裡，再決定要說明、傾聽、訓練、輔導，還是肯定。' },
      ],
    },
    {
      id: 'mis18-roadmap', title: '轉型路線圖',
      blocks: [
        { type: 'p', text: '轉型路線圖（transformation roadmap）把轉型拆成幾個階段，寫出每個階段的目標、要做的項目、項目之間的先後關係、里程碑與負責人。它讓大家知道先做什麼、為什麼，以及什麼時候檢查成果。本課只排項目的先後，不排日期：排日期與找出要徑，是專案管理的工作。石岸的三個階段：' },
        { type: 'table', head: ['階段', '目標', '里程碑（示例）'], rows: [
          ['第一階段（第 1 年）', '數位化：資料蒐集得到', '工單不再用紙本，主要機台連網'],
          ['第二階段（第 2 年）', '數位優化：依資料改善流程', '預測保養用到全廠，ERP 串起接單到出貨'],
          ['第三階段（第 3 年）', '數位轉型：推出新的服務', '三家客戶試行補貨服務，故障停機降到基準的一半以下'],
        ] },
        { type: 'p', text: '排路線圖時常用的幾個原則：' },
        { type: 'list', items: [
          '從目標出發：先決定要解決的問題與衡量的 KPI，並量出導入前的基準值，否則之後無法證明改善了多少。',
          '先打資料的基礎：數位優化與轉型都靠可信的資料，資料的蒐集與治理要排在前面。',
          '先試行，再推廣：在一條產線或幾位客戶試行，用成果說服其他人（Kotter 的短期成效）。',
          '技術與人一起走：訓練、溝通與考核的調整，和系統的導入排在同一張路線圖上。',
          '每個里程碑都檢討：里程碑是可以檢查的狀態，到了就比較 KPI 與目標，決定繼續、調整或停止。',
        ] },
        { type: 'p', text: '依項目之間的相依關係排序：一個項目要等的項目都完成了，它才能開始；彼此沒有相依的項目可以同時進行，排在路線圖上時誰先都可以。轉型小組把三年的工作寫成十一張卡片，練習會請你排出先後。' },
        { type: 'example', id: 'mis18-items' },
        { type: 'callout', tone: 'warning', title: '「一次全部上線，最快」', text: '同時在全廠導入感測器、ERP 與新的服務，看起來省時間，實際上風險最高：問題同時出現時找不到原因，現場同時要學很多新做法，第一次失敗就可能讓大家對整個轉型失去信心。分階段、先試行，讓每個階段的成果成為下一個階段的基礎。' },
      ],
    },
    {
      id: 'mis18-kpi', title: '衡量轉型的成效',
      blocks: [
        { type: 'p', text: '轉型要花好幾年，投資也大，經營者一定會問：「有效嗎？」衡量轉型的成效，要替每個階段的目標選出指標，寫出導入前的基準值與每個里程碑的目標值。MIS12 談過領先指標與落後指標，它們在轉型裡特別重要：' },
        { type: 'list', items: [
          '落後指標（lagging indicator）衡量目標的結果，例如年度營收、客戶滿意度調查的分數；它可靠，但要等結果出來才知道，往往來不及調整。',
          '領先指標（leading indicator）衡量會影響結果、而且比結果更早變化的事，例如業務每月提出的報價數、新產品試產的次數；它能提早預告，但要確認它真的會帶動結果。',
          '每個目標最好各有一個落後指標與一個領先指標，互相檢查：只看領先指標，容易把「做了很多事」當成成果；只看落後指標，等看到結果時已經太晚。',
        ] },
        { type: 'p', text: '比較指標的變化時，要分清楚增加了多少（絕對值）與成長率（相對值）。本課固定的成長率算法是（本期 − 上期）÷ 上期 × 100%：同樣減少 20 件，從 200 件減少是 −10.0%，從 80 件減少是 −25.0%。看圖時也一樣：折線最陡的一段，是絕對值變化最大的一段，不一定是成長率變化最大的一段。' },
        { type: 'p', text: '轉型的成效也常常先變差、再變好，有人稱為 J 曲線：新的做法剛導入時，大家還不熟練，有些工作反而變多。這時候要把指標拆開來看，配合領先指標判斷方向對不對，並在路線圖上事先訂好檢查的時間點與停損的條件：不因為一季的數字就放棄，也不無限期地等下去。' },
        { type: 'p', text: '轉型小組替五個目標各選了兩個指標，練習會請你判斷每一個是領先指標還是落後指標。' },
        { type: 'example', id: 'mis18-indicators' },
        { type: 'p', text: '第二階段的預測保養，是石岸第一個看得到成果的項目。下表是全廠每半年的停機時數與它的折線圖，★ 標出每個階段結束的半年。練習會請你從中找出成長率的變化，並檢查第三階段的里程碑。' },
        { type: 'example', id: 'mis18-downtime' },
        { type: 'callout', tone: 'note', title: '指標一變成目標，就可能被扭曲', text: '如果只考核「每月提出的改善提案數」，有人可能把一個提案拆成好幾個，數字變好看了，改善卻沒有增加。所以領先指標要和它應該帶動的落後指標一起看，也要定期抽查資料是怎麼產生的。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'mis18-q-tools', prompt: '經營會議上，一位董事說：「我們已經導入 ERP，機台也都連網了，數位轉型應該算完成了吧？」依本課的工作定義，哪一個回應最恰當？',
      options: [
        '算完成了：導入的系統越多，轉型的程度就越高，接下來只要維護系統就好',
        '還沒有：要等每一台機台都換成最新的自動化設備，才算真正的數位轉型',
        '還沒有：這些主要是數位化與數位優化，賣的東西與收錢的方式都還沒改變',
        '算完成了：數位轉型是資訊部門的專案，系統上線、驗收通過之後，專案就結束了',
      ],
      answer: 2, explanation: 'ERP 與機台連網改變的是資料的形式與做事的流程，屬於數位化與數位優化；它們是轉型的基礎，不是終點。依本課的工作定義，數位轉型要改變為顧客創造價值、收錢的方式，例如石岸的補貨服務，組織的考核與決策習慣也要跟著改變。系統的數量與設備的新舊都不是判斷的依據；把轉型當成資訊部門的專案，正是只做到系統上線、卻沒有人改變做法的常見原因。',
    },
    {
      id: 'mis18-q-model', prompt: '下列哪一項最能代表石岸的「商業模式創新」？',
      options: [
        '從賣螺絲改成依實際用量按月收取補貨服務費，對客戶承諾組裝線不缺料',
        '報價單的簽核從紙本改成系統簽核，從三天縮短到半天，業務不必再跑公文',
        '品檢紀錄從紙本表格改成平板填寫，主管可以隨時在辦公室查詢抽檢的結果',
        '機台的保養從壞了再修改成依感測資料預測，故障停機的時數因此大幅減少',
      ],
      answer: 0, explanation: '商業模式創新改變的是價值主張、目標客層或收益流。補貨服務的價值主張從「規格合格的螺絲」變成「組裝線不缺料」，收益流從依訂單計價變成依用量按月收費，所以是商業模式的改變。系統簽核與預測保養改變的是流程，屬於數位優化；品檢紀錄改用平板，只改變紀錄的形式，屬於數位化。它們都有價值，但石岸賣的東西與收錢的方式都沒有改變。',
    },
    {
      id: 'mis18-q-kotter', prompt: '轉型小組想在預測保養的試行一結束，就直接下令推廣到全廠的機台。依 Kotter 的八個步驟，最需要提醒的是什麼？',
      options: [
        '應該先把不支持的班長調離產線，只留下願意配合的人，推廣才會順利',
        '應該等全廠的機台都換成新的機型，再一次導入預測保養，比較省事',
        '願景在全廠大會上講過一次就夠了，推廣只要依命令執行，不必再溝通',
        '先公布試行產線的成果、表揚參與的人，讓其他產線看到它真的有用',
      ],
      answer: 3, explanation: 'Kotter 的第六步是創造短期成效：看得見的成果能說服還在觀望的人，也讓支持的人有理由繼續。試行一結束就下令推廣，其他產線沒有看到成果，推廣只是命令，抗拒會更大。調走不支持的人，跳過了了解抗拒原因的機會；等全部換新機型，等於延後轉型；願景只講一次，違反了第四步要反覆溝通的精神。',
    },
    {
      id: 'mis18-q-adkar', prompt: '一位班長說：「我知道公司為什麼要改，也想試試看，可是儀表板上的燈號我看不懂。」依 ADKAR，他卡在哪一個要素？轉型小組最適合怎麼做？',
      options: [
        '認知：再開一次全廠大會，說明轉型的原因與不改的後果',
        '知識：安排針對儀表板燈號的訓練，並在機台旁實際示範',
        '意願：提高他的獎金，讓他更願意使用儀表板做判斷',
        '強化：在績效考核加入每週打開儀表板的次數作為項目',
      ],
      answer: 1, explanation: '他知道為什麼要改（認知），也想試試看（意願），缺的是「知道怎麼做」，卡在知識，所以要補上訓練與示範。再說明一次原因，他早就知道了；提高獎金處理的是意願，他並不缺；把打開儀表板的次數列入考核，是在還不會看的時候就強化，只會換來「打開了但看不懂」。ADKAR 的重點是從卡住的那一個要素開始處理。',
    },
    {
      id: 'mis18-q-grid', prompt: '主要客戶的採購經理對石岸的轉型影響很大（他決定明年的訂單），但他不關心石岸內部怎麼做，只在乎交期與品質。依影響力 × 關注度方格，對他最恰當的策略是什麼？',
      options: [
        '密切管理：邀請他參加每兩週一次的轉型小組會議，一起決定每一項細節',
        '隨時告知：每週寄給他轉型的進度報告，包括每一台機台的連網情形',
        '保持滿意：在影響交期與品質的重大決定之前說明，不必用內部的細節打擾他',
        '持續觀察：他不是石岸的員工，轉型是內部的事，不必特別和他溝通',
      ],
      answer: 2, explanation: '影響力高、關注度低的利害關係人，策略是保持滿意：讓他在乎的事（交期與品質）不受影響，重大決定之前先說明，但不必讓他處理不關心的細節。請他參加每兩週的會議或每週寄進度報告，只會讓他覺得被打擾；完全不溝通則忽略了他的影響力，一旦交期因為導入而延誤，他可能直接改向其他供應商下單。他的關注度如果升高，例如開始要求每批的品質資料時，就要重新評估。',
    },
    {
      id: 'mis18-q-data', prompt: '下列哪一個做法最能代表「資料驅動組織」？',
      options: [
        '產銷會議先看停機與用量的資料，提案要附上資料；資料不足時先小規模試驗，再依結果決定',
        '購買最好的 BI 工具，讓每一位員工都看得到所有的報表，決策仍由資深主管依經驗決定',
        '用感測器記錄每位師傅每分鐘的動作，依數字排名，每季淘汰最慢的幾個人',
        '所有的決策都交給演算法，主管不再參與判斷，以免受到個人經驗與偏誤的影響',
      ],
      answer: 0, explanation: '資料驅動組織的特徵是決策以資料為依據：會議先看事實、提案附上資料，資料不足時用小規模的試驗取得資料。只買工具、決策習慣不變，報表就只是擺設；用感測器替每位師傅計時排名，是監控，會引起抗拒，也偏離了用資料改善流程的目的；把所有決策交給演算法，則忽略了資料的限制，判斷與責任仍然要在人身上。',
    },
    {
      id: 'mis18-q-jcurve', prompt: '另一家工廠剛開始推廣預測保養，第一季的停機總時數比上一季增加。一位董事主張：「轉型讓停機變多了，應該立刻停止預測保養。」最恰當的回應是什麼？',
      options: [
        '同意：停機總時數增加，就代表預測保養失敗了，應該立刻回到壞了再修的做法',
        '同意：先全部停下來，等每一台機台都裝好感測器、累積夠多資料再重新開始',
        '不必理會：轉型本來就要花很多年，三年之內的數字都不必看，等到最後再說',
        '先拆開來看：增加的是不是事先排定的保養、故障停機有沒有減少，並依里程碑檢查',
      ],
      answer: 3, explanation: '停機總時數包括事先排定的計畫保養與機台壞了的故障停機。預測保養剛推廣時，排定的保養會先增加，故障停機要過一段時間才會減少，這是 J 曲線常見的樣子。所以要把指標拆開來看：計畫保養的增加是領先的訊號，故障停機是落後的結果，並依路線圖上的里程碑與停損條件檢查。看到一季的數字就停止，會放棄還沒來得及出現的成果；完全不看數字，又會讓失敗的做法無限期地繼續。',
    },
    {
      id: 'mis18-q-baseline', prompt: '另一家工廠在轉型的第一階段結束時，想證明平均交期縮短了，卻發現導入前沒有留下交期的紀錄。這說明了什麼？',
      options: [
        '沒有關係：大家都感覺交期變短了，在報告裡寫「明顯改善」就可以了',
        '路線圖一開始就要量出 KPI 的基準值；沒有基準，就無法證明改善了多少',
        '交期本來就不適合當作轉型的指標，應該改成計算導入的系統數量',
        '可以用第一階段結束時的交期當作基準，之後再和它比較，結果也一樣',
      ],
      answer: 1, explanation: '衡量成效要和基準比較：導入前是多少、現在是多少、成長率是多少。路線圖的第一批工作就是訂出 KPI 並量出基準值；少了基準，「感覺變好」無法被檢驗，也說服不了要繼續投資的人。改算系統的數量，衡量的是做了多少事，不是成果；用第一階段結束時的值當基準，第一階段的改善就永遠量不到了。',
    },
  ],
  cases: {
    scenarios: [measures, changes, stakeholders, resistance, roadmap, indicators, downtime],
    exercises: [
      {
        id: 'mis18-x-levels', title: '數位化、數位優化還是數位轉型', scenario: 'mis18-measures', kind: 'classify',
        statement: '把「轉型小組整理的十二項措施」依本課的工作定義，各歸到數位化、數位優化或數位轉型。依序問：賣的東西、服務的顧客或收錢的方式改變了嗎（數位轉型）？沒有的話，做事的流程改變了嗎（數位優化）？只有資料的形式改變了，就是數位化。',
        items: itemsOf(measures), categories: LEVELS, answer: MEASURES,
        hints: [
          '先找收錢的方式或顧客改變的四項：有按月或按年收的服務費、付費訂閱，或者過去沒有服務過的顧客。',
          '剩下的八項，再問做事的步驟有沒有改變：卡片寫「方式照舊」「方式與頻率不變」，或者只是把紙本換成檔案，就是數位化。',
        ],
        explanation: '數位化：掃描圖面、品檢表改用平板填寫、訂單輸入 Excel、庫存卡改成試算表，資料從紙本變成數位檔，抽檢的方式、接單與報價的方式、記錄庫存的時機都沒有改變。數位優化：依感測資料預測保養、機器視覺全檢、ERP 自動排程、客戶自己上網查進度，做事的流程改變了，石岸賣的仍是螺絲，收錢的方式也一樣。數位轉型：智慧料架依用量按月收費、開放小型工廠線上小量下單、付費訂閱的品質履歷、按年收費的監測螺栓，改變的是價值主張、顧客或收益流。同樣用了感測器，裝在自己的機台上是數位優化，裝在賣給客戶的螺栓裡並收取服務費就是數位轉型：判斷的是改變了什麼，不是用了什麼技術。',
        mistakes: [
          { answer: { ...MEASURES, 'm-inspect': 'optimize' }, rule: 'classify.category', why: '以為用了平板就是數位優化；表格、抽檢的方式與頻率都沒有改變，改變的只有紀錄的形式。' },
          { answer: { ...MEASURES, 'o-maint': 'transform' }, rule: 'classify.category', why: '以為用了感測器與預測就是數位轉型；石岸賣的仍是螺絲、收錢的方式也沒有變，改變的是保養的流程。' },
          { answer: { ...MEASURES, 't-bin': 'optimize' }, rule: 'classify.category', why: '以為只是把補貨的流程自動化；收錢的方式從「一張訂單一筆貨款」變成「依用量按月收服務費」，這是商業模式的改變。' },
        ],
      },
      {
        id: 'mis18-x-dimensions', title: '商業模式、流程還是組織文化', scenario: 'mis18-changes', kind: 'classify',
        statement: '把「補貨服務需要的十二項改變」各歸到它主要改變的面向：商業模式（賣什麼、賣給誰、怎麼收錢、和誰合作）、流程（每天的工作怎麼做）或組織文化（角色、技能、考核與決策的習慣）。',
        items: itemsOf(changes), categories: DIMENSIONS, answer: CHANGES,
        hints: [
          '先問這項改變是對著客戶與合作夥伴，還是對著內部的工作：收費、合約、加購的服務與合作的夥伴，是商業模式的要素。',
          '內部的改變再分兩種：說明工作的步驟與系統怎麼處理，是流程；說明大家怎麼被評估、要具備什麼能力、習慣怎麼做決定，是組織文化。',
        ],
        explanation: '商業模式：依用量按月收費（收益流）、三年的服務合約（顧客關係）、和物流公司合作巡檢與配送（關鍵合作夥伴）、加購的用量分析報告（價值主張與收益流）。流程：感測器觸發補貨單、依用量趨勢排產、系統自動計算帳單、新客戶的標準導入程序，說的都是工作的步驟與資訊怎麼流動。組織文化：會議先看資料、業務的獎金改看續約率與服務營收、允許試行失敗而不追究個人、學會看儀表板並把資料的正確性列入考核，改變的是習慣、能力與評估的方式。三個面向缺一不可：只有新的收費方式，沒有自動補貨的流程，料架就會缺料；流程有了，業務的獎金仍然只看接單，就沒有人願意經營長期的服務。',
        mistakes: [
          { answer: { ...CHANGES, 'p-reorder': 'model' }, rule: 'classify.category', why: '看到補貨服務就歸商業模式；這張卡說的是補貨單怎麼開出、倉庫怎麼揀貨，是做事的步驟。' },
          { answer: { ...CHANGES, 'b-fee': 'process' }, rule: 'classify.category', why: '以為改了計價就是改流程；收錢的方式本身改變了，這是商業模式的收益流。' },
          { answer: { ...CHANGES, 'c-meeting': 'process' }, rule: 'classify.category', why: '以為改了會議的進行方式就是流程；這裡改變的是決策的習慣：先看資料、用資料說話，屬於組織文化。' },
        ],
      },
      {
        id: 'mis18-x-stakeholders', title: '補完石岸的溝通規則', scenario: 'mis18-stakeholders', kind: 'decision-table', table: 'comms',
        statement: '「石岸的溝通規則」有兩處空白：規則 R2 整條，以及規則 R3 的「目前的態度」。依本節說明的規則補完：先依影響力 × 關注度方格決定基本的策略；對轉型抗拒、而且關注度高的利害關係人，另外一對一了解抗拒的原因。補完的表格要涵蓋三個條件的八種組合、沒有矛盾，而且每種組合的處理方式都和石岸的做法相同。',
        blanks: [{ rule: 'R2' }, { rule: 'R3', fields: ['stance'] }],
        hints: [
          '先數一數：R1、R4、R5 各涵蓋一種組合，R6 涵蓋兩種。影響力高、關注度高的兩種組合裡，哪一種還沒有規則？影響力高、關注度低的又有哪幾種？',
          '方格的策略不會因為對方抗拒而取消，抗拒的處理是另外加上去的，可以同時選兩個動作。「－」表示不論這個條件是什麼都適用。',
        ],
        explanation: 'R2 是「影響力高、關注度高、抗拒 → 密切管理，並一對一了解抗拒的原因」，例如生產部經理：他影響力大、最在意結果，抗拒的理由常常點出計畫真正的問題，更要讓他參與決策。R3 的「目前的態度」要選「－」：影響力高、關注度低的人，不論支持或抗拒，都先保持滿意，例如支持的主要客戶採購與抗拒的財務經理；只寫一種態度，另一種組合就沒有規則涵蓋。補完之後，八種組合裡 R1、R2、R4、R5 各一種，R3、R6 各兩種。這張表是石岸自己的做法與本課的教學模型：抗拒的處理只放在關注度高的人身上，是石岸的選擇；每個階段結束時，轉型小組都要重新評估每一方的位置。',
        mistakes: [
          { answer: { ...COMMS, 'R2.close': 'no' }, rule: 'decision.differs', why: '以為抗拒的人要先處理抗拒、暫時不讓他參與決策；生產部經理影響力高、關注度高，更要密切管理，抗拒才有機會化解。' },
          { answer: { ...COMMS, 'R2.diagnose': 'no' }, rule: 'decision.differs', why: '只照方格密切管理，沒有了解抗拒的原因：會議開得再多，也不知道他卡在哪裡。' },
          { answer: { ...COMMS, 'R2.stance': '-' }, rule: 'decision.contradiction', why: '把 R2 的態度寫成「－」；「影響力高、關注度高、支持」同時符合 R1 與 R2，一條只說密切管理，一條還要了解抗拒的原因。' },
          { answer: { ...COMMS, 'R3.stance': '抗拒' }, rule: 'decision.incomplete', why: '以為只有抗拒的人才要保持滿意；這樣「影響力高、關注度低、支持」的組合（例如主要客戶的採購）就沒有任何規則涵蓋。' },
        ],
      },
      {
        id: 'mis18-x-adkar', title: '卡在 ADKAR 的哪一個要素', scenario: 'mis18-voices', kind: 'classify',
        statement: '把「第一年在現場聽到的十句話」各歸到說話的人卡住的 ADKAR 要素：認知（不知道為什麼要改）、意願（知道原因，卻不想參與）、知識（想做，卻不知道怎麼做）、能力（知道怎麼做，卻做不到）或強化（做了，卻撐不下去）。依序檢查：他前面的要素是不是都已經具備了？',
        items: itemsOf(resistance), categories: ADKAR, answer: VOICES,
        hints: [
          '先找說得出原因的人：說得出「客戶要即時的交期」或「道理我都懂」的人，已經跨過了認知。',
          '再分後面四個：願意卻沒上到課、看不懂燈號，是知識；步驟都會卻被手套或工作量卡住，是能力；已經照做了一段時間，卻沒有人在乎，是強化。',
        ],
        explanation: '認知：「品質一直很好，為什麼要轉型」與「沒有人說清楚客戶要求了什麼」，都還不知道為什麼要改，要先說明原因與不改的後果。意願：擔心每停一分鐘都算到自己頭上、覺得用平板對自己沒有好處，兩位都知道原因，卻不想參與；前者要先說清楚機台資料不拿來替個人計時，後者要讓他參與設計，找出對他也有好處的做法。知識：沒有上到課、看不懂燈號，補上訓練與示範。能力：戴著油手套點不準、一個人顧四台機台騰不出時間，知道怎麼做卻做不到，要調整工具、表單與工作量。強化：經理開會還看紙本、做了半年沒有人肯定，主管要以身作則，並把新的做法納入考核。同樣是「不用平板」，十個人需要的處理方式不同，這正是先診斷再處方的原因。',
        mistakes: [
          { answer: { ...VOICES, 'k-class': 'ability' }, rule: 'classify.category', why: '以為不會操作就是能力不足；他沒有上到課，缺的是「知道怎麼做」，補上訓練就能往下走。' },
          { answer: { ...VOICES, 'b-time': 'desire' }, rule: 'classify.category', why: '以為沒照新流程記錄就是不想做；他知道步驟也願意，卡在工作量讓他做不到，要調整人力或簡化紀錄。' },
          { answer: { ...VOICES, 'd-watch': 'awareness' }, rule: 'classify.category', why: '以為他不了解為什麼要改；他說得出客戶的要求，卡在擔心被監看而不想配合。' },
        ],
      },
      {
        id: 'mis18-x-roadmap', title: '排出三年的轉型路線圖', scenario: 'mis18-items', kind: 'order',
        statement: '「三年路線圖的十一個項目」沒有依先後排列，每張卡片都寫出它要等什麼。依這些相依關係，把十一個項目從第一項排到最後一項。彼此沒有先後關係的項目（例如導入資料蒐集與培訓班長），哪一個先都算對。',
        items: ['r-service', 'r-train', 'r-review', 'r-urgency', 'r-erp', 'r-win', 'r-digitize', 'r-anchor', 'r-vision', 'r-rollout', 'r-pilot'],
        before: [
          ['r-urgency', 'r-vision'], ['r-vision', 'r-digitize'], ['r-vision', 'r-train'], ['r-digitize', 'r-pilot'], ['r-train', 'r-pilot'],
          ['r-pilot', 'r-win'], ['r-digitize', 'r-erp'], ['r-win', 'r-rollout'], ['r-erp', 'r-service'], ['r-rollout', 'r-service'],
          ['r-rollout', 'r-anchor'], ['r-service', 'r-review'], ['r-anchor', 'r-review'],
        ],
        hints: [
          '先找不必等任何項目的那一張，再找只等它的那一張；目標訂好之後，有兩個項目可以同時開始。',
          '試行要同時等資料與訓練；推出新的服務要同時等 ERP 與全廠的推廣；最後的檢討要等服務與考核制度都上路。',
        ],
        explanation: '一種排法是：說明危機並成立轉型小組 → 寫出願景、目標、KPI 與基準值 → 平板與機台連網 → 培訓班長與師傅 → 一條產線試行預測保養 → 公布試行的成果 → 導入 ERP → 推廣到全廠 → 推出補貨服務 → 新的做法寫進考核 → 第三階段的檢討。資料蒐集與培訓都只等目標，誰先都可以；ERP 只等工單電子化，可以排在試行之前或之後；推出服務與寫進考核都在推廣之後，彼此也沒有先後。這張路線圖把 Kotter 的步驟與技術的導入排在一起：危機意識與領導團隊在最前面，短期成效在推廣之前，融入文化在推廣證明有效之後；技術上則是先數位化、再優化，最後才是新的商業模式。',
        mistakes: [
          { answer: ROADMAP(['r-digitize', 'r-urgency', 'r-vision', 'r-train', 'r-pilot', 'r-win', 'r-erp', 'r-rollout', 'r-service', 'r-anchor', 'r-review']), rule: 'order.before', why: '先買設備、裝感測器，再訂目標：不知道要解決什麼問題，蒐集的資料常常用不上，也量不到導入前的基準值。' },
          { answer: ROADMAP(['r-urgency', 'r-vision', 'r-digitize', 'r-train', 'r-pilot', 'r-rollout', 'r-win', 'r-erp', 'r-service', 'r-anchor', 'r-review']), rule: 'order.before', why: '試行一結束就推廣到全廠：其他產線還沒看到成果，推廣只是命令，抗拒會更大。' },
          { answer: ROADMAP(['r-urgency', 'r-vision', 'r-digitize', 'r-train', 'r-pilot', 'r-win', 'r-service', 'r-erp', 'r-rollout', 'r-anchor', 'r-review']), rule: 'order.before', why: '急著推出新的商業模式：ERP 還不能即時掌握庫存，停機也還不穩定，承諾「不缺料」卻做不到，會失去客戶的信任。' },
        ],
      },
      {
        id: 'mis18-x-indicators', title: '領先指標還是落後指標', scenario: 'mis18-indicators', kind: 'classify',
        statement: '把「成效評估表上的十個指標」各歸到領先指標或落後指標。判斷時相對於卡片寫的目標：直接衡量這個目標的結果，是落後指標；會影響結果、而且比結果更早變化，是領先指標。每個目標都有一個領先指標與一個落後指標。',
        items: itemsOf(indicators), categories: LEAD_LAG, answer: INDICATORS,
        hints: [
          '先把十張卡片依目標兩兩配對，再問：這個目標達成了沒有，要看哪一個指標？那一個是落後指標。',
          '另一個指標通常是達成目標要先做到的事，例如先排定保養、先有客戶試用、先學會看報表。',
        ],
        explanation: '降低故障停機：故障停機的時數是結果（落後），預測保養的比例先提高，故障才會減少（領先）。準時交貨：準時交貨的比例是結果，依排程開工、沒有被插單打亂的工單比例會先反映出來。補貨服務的營收：每月的營收是結果，試用的客戶數先增加，幾個月後才會轉成付費。補貨服務客戶的續約：續約率要等合約到期才知道，二十四小時內補貨完成的比例每天都看得到，預告客戶滿不滿意。用資料做決策的文化：決議附有資料佐證的比例是結果，班長先學會讀報表，才可能用資料開會。成效評估表上每個目標都配一對，只看領先指標會把「做了很多事」當成果，只看落後指標則發現問題時已經太晚。',
        mistakes: [
          { answer: { ...INDICATORS, 'i-breakdown': 'lead' }, rule: 'classify.category', why: '以為停機時數能預告問題；它是保養做得好不好的結果，等它變好時，努力早就做完了。' },
          { answer: { ...INDICATORS, 'i-trial': 'lag' }, rule: 'classify.category', why: '以為試用的客戶數是成果；試用發生在付費之前，它增加，幾個月後的服務營收才會跟著增加。' },
          { answer: { ...INDICATORS, 'i-decide': 'lead' }, rule: 'classify.category', why: '以為會議的決議只是過程；「用資料做決策」這個目標要的結果，就是決議真的依資料做成。' },
        ],
      },
      {
        id: 'mis18-x-downtime', title: '從停機時數看轉型的成效', scenario: 'mis18-downtime', kind: 'table',
        statement: '依「全廠的停機時數」回答四件事。成長率依本課固定的算法：（本期 − 上期）÷ 上期 × 100%，取一位小數；基準沒有上一期，不參與比較。總停機 ＝ 計畫保養 ＋ 故障停機，和上一期比較時看增加或減少的小時數。倍數取兩位小數。',
        blanks: [
          { id: 'lead', label: '計畫保養成長率最高的半年', query: { query: 'rank', table: 'downtime', by: { column: '計畫保養成長率（%）' }, order: 'desc', label: '半年', position: 1 } },
          { id: 'fall', label: '故障停機成長率最低（減少的比例最大）的半年', query: { query: 'rank', table: 'downtime', by: { column: '故障停機成長率（%）' }, order: 'asc', label: '半年', position: 1 } },
          { id: 'up', label: '總停機比上一期增加的半年（以「、」分隔）', query: { query: 'select', table: 'downtime', column: '半年', where: [{ column: '總停機變化（小時）', op: '>', value: 0 }] } },
          { id: 'ratio', label: '第3年下的故障停機是基準的幾倍（兩位小數）', query: { query: 'chart', chart: 'downtime-line', metric: 'actual-ratio', a: '第3年下', b: '基準', series: '故障停機（小時）', decimals: 2 } },
        ],
        hints: [
          '成長率要每個半年各算一次再比較，分母是上一期的時數：減少最多小時的半年，不一定是減少比例最大的半年。',
          '總停機要把兩欄加起來，再和上一期比較；故障停機一直在減少，但計畫保養有一段增加得很多。倍數是第3年下的故障停機除以基準。',
        ],
        explanation: '計畫保養的成長率依序是 0.0%、6.7%、50.0%、25.0%、5.0%、1.6%，最高的是第2年上，那是試行預測保養的半年。故障停機的成長率依序是 −1.3%、−2.0%、−6.2%、−22.1%、−24.5%、−11.9%，減少比例最大的是第3年上：第2年下少了 60 小時，比第3年上的 52 小時多，但它的上一期是 272 小時，比例上反而少一些。領先的計畫保養在第2年上增加最快，落後的故障停機在一年後的第3年上減少最快，這正是領先指標先動、落後指標後動。總停機依序是 360、356、354、368、332、286、269 小時，只有第2年上比上一期增加（多了 14 小時）：排定的保養先增加，故障還沒來得及減少，是 J 曲線的那一段。第3年下的故障停機 141 小時是基準 300 小時的 0.47 倍，低於一半，第三階段的里程碑達成了；如果在第2年上就因為總停機增加而喊停，就看不到這個結果。',
        mistakes: [
          { answer: { ...DOWNTIME, fall: '第2年下' }, rule: 'value.wrong', why: '比較的是少了多少小時：第2年下少了 60 小時最多，但成長率要除以上一期的時數，它的上一期比較高。' },
          { answer: { ...DOWNTIME, up: '第1年下、第2年上、第2年下、第3年上、第3年下' }, rule: 'value.wrong', why: '把計畫保養增加的半年都算進來；總停機要把故障停機的減少一起算，只有一個半年，計畫保養增加的比故障停機減少的多。' },
          { answer: { ...DOWNTIME, ratio: '0.53' }, rule: 'value.wrong', why: '算成減少的比例（1 − 0.47）；題目問的是第3年下的故障停機是基準的幾倍。' },
        ],
      },
    ],
  },
};
