import type { LessonContent } from '../schema';
import type { CaseScenario } from '@/lib/case/types';

/**
 * SA02 開發方法論：瀑布、迭代與敏捷. A case-analysis lesson (CA1 and CA2) on the island's running project, the campus
 * library system (示意資料, not any real school): its six months under waterfall and under iterative-incremental
 * development, the words on the team's Scrum whiteboard, its maintenance Kanban board after launch, and the method
 * decision table (this course's teaching model, not an industry rule) with the library and two contrasting projects.
 * Every exercise answer is computed or checked by src/lib/case (caseContentProblems checks them); none is written twice.
 */

/** The same six months of the library system, planned as a waterfall and as iterative-incremental development. */
const timeline: CaseScenario = {
  id: 'sa02-timeline', title: '同一個系統，兩種安排',
  description: '校園圖書館系統的前六個月，分別用瀑布與迭代增量開發時，每個月做的事與館員看得到的成果。',
  tables: [{
    id: 'plan', title: '六個月的進度：瀑布與迭代增量', head: ['時間', '瀑布：這個月做的事', '迭代增量：這個月交付的成果'],
    rows: [
      ['第 1 個月', '需求分析：訪談館員，寫需求規格書並簽核', '確認核心需求；做出借書與還書的第一版，請館員試用'],
      ['第 2 個月', '系統設計：資料表、畫面與模組的設計書', '依館員的意見修改借書畫面；加上館藏查詢'],
      ['第 3 個月', '實作：借還書、預約、逾期罰款與報表', '加上預約；借還書正式上線，取代紙本登記'],
      ['第 4 個月', '實作（續）與單元測試', '加上逾期罰款；館員反映預約通知太晚，排進下一輪修正'],
      ['第 5 個月', '整合測試與系統測試', '修正預約通知；加上館員報表'],
      ['第 6 個月', '驗收測試；完整系統上線，館員第一次操作', '依館員使用報表的情形調整欄位'],
    ],
  }],
};

/** Words the new engineer copied from the team's whiteboard: three roles, five events, three artifacts and three that Scrum does not define. */
const scrum: CaseScenario = {
  id: 'sa02-scrum', title: '資訊組白板上的詞',
  description: '資訊組第一次用 Scrum 開發圖書館系統。新來的工程師把團隊白板與會議通知上看到的詞抄成一張清單，想弄清楚哪些是 Scrum 規定的角色、事件與產出物，哪些不是。',
  cards: [
    { id: 's-po', text: 'Product Owner：由流通組組長擔任' },
    { id: 's-sm', text: 'Scrum Master：由資訊組的一位工程師兼任' },
    { id: 's-dev', text: 'Developers：四位工程師與一位負責測試的同事' },
    { id: 's-pm', text: '專案經理：每天早上把工作分派給每位工程師' },
    { id: 's-sprint', text: 'Sprint：固定兩週' },
    { id: 's-planning', text: 'Sprint Planning：每個 Sprint 第一天的上午' },
    { id: 's-daily', text: 'Daily Scrum：每天早上 9:15，十五分鐘' },
    { id: 's-review', text: 'Sprint Review：請館員試用這兩週完成的功能' },
    { id: 's-retro', text: 'Sprint Retrospective：團隊檢討這兩週的合作方式' },
    { id: 's-pb', text: 'Product Backlog：借還書、預約、罰款、報表等全部待做項目的排序清單' },
    { id: 's-sb', text: 'Sprint Backlog：這個 Sprint 選進來的項目與完成它們的計畫' },
    { id: 's-inc', text: 'Increment：這個 Sprint 完成、符合完成定義、館員可以實際使用的功能' },
    { id: 's-burn', text: '燃盡圖：每天更新剩餘工作量的折線圖' },
    { id: 's-story', text: '使用者故事：寫成「身為讀者，我想要線上續借」格式的待做項目' },
  ],
};

/** The maintenance board after launch. Over its limit: 開發 (4 cards, limit 3). 分析 (5 of 5) and 驗收 (2 of 2) are full, not over. */
const kanban: CaseScenario = {
  id: 'sa02-kanban', title: '上線後的維護看板',
  description: '圖書館系統上線後，資訊組用看板處理館員陸續提出的修改需求。「待辦」與「完成」兩欄不設上限，下表只列出有 WIP 上限的四欄；卡片數包括正在等待別人回覆而暫停的卡片。',
  tables: [{
    id: 'board', title: '看板快照', head: ['欄', '卡片', '卡片數', 'WIP 上限'], numeric: ['卡片數', 'WIP 上限'],
    rows: [
      ['分析', '預約到書通知、罰款上限調整、館際借閱申請、報表加上系所欄、續借次數限制', '5', '5'],
      ['開發', '逾期通知改寄電子郵件、條碼掃描加速、書目匯入、館員權限分級', '4', '3'],
      ['測試', '借閱紀錄匯出、罰款計算修正', '2', '3'],
      ['驗收', '預約取消功能、首頁公告', '2', '2'],
    ],
  }],
};

/**
 * The method decision table (teaching model): 需求穩定度 × 風險或法規要求 × 團隊 = 8 combinations. R1 (穩定, 高) → V 模型 and
 * R2 (穩定, 一般) → 瀑布 and R3 (會變動, 高) → 螺旋 cover two each (any team); R4 (會變動, 一般, 小而集中) → Scrum and
 * R5 (會變動, 一般, 大或分散) → 迭代增量 one each. Complete, no contradiction. The exercise blanks R2 and R3; the lookups
 * land on R1 (dorm), R4 (library, worked in the text) and R5 (club), which stay visible.
 */
const methods: CaseScenario = {
  id: 'sa02-methods', title: '依專案條件選擇開發方法',
  description: '資訊組替新專案選開發方法時，依三個條件查下面的決策表（本課為了練習整理的教學模型，不是業界規定）。資訊組的選擇原則是：風險或法規要求高的專案先看需求，需求穩定就用 V 模型，需求會變動就用螺旋；風險一般的專案，需求穩定就用瀑布；需求會變動時再看團隊，小而集中的團隊用 Scrum，大或分散的團隊用迭代增量。表中的「？」要在練習中補完。下面是三個要選方法的專案。',
  cards: [
    { id: 'p-library', text: '校園圖書館系統：借還書規則館員很清楚，但預約、逾期通知與館員報表的細節要邊用邊調整；出錯時可以暫時回到紙本登記；資訊組四位工程師與一位館員代表在同一間辦公室工作。' },
    { id: 'p-dorm', text: '宿舍門禁系統：門禁要和火災警報連動，緊急時自動開門，必須符合消防法規並通過驗收；功能清單由總務處依法規列好，開發期間不會改；由校方資訊中心、門禁設備廠商與總務處三方合作。' },
    { id: 'p-club', text: '社團活動報名平台：三個校區的學生會想先上線報名，再依各社團的回饋陸續加上繳費與點名，每學期的活動形式都在變；出錯時活動可以改回紙本報名；開發者是分散在三個校區的學生志工，加上一位資訊組工程師。' },
  ],
  decisionTables: [{
    id: 'choose', title: '選擇開發方法',
    conditions: [
      { id: 'req', label: '需求穩定度', values: ['穩定', '會變動'] },
      { id: 'risk', label: '風險或法規要求', values: ['高', '一般'] },
      { id: 'team', label: '團隊', values: ['小而集中', '大或分散'] },
    ],
    actions: [
      { id: 'waterfall', label: '瀑布' }, { id: 'v', label: 'V 模型' }, { id: 'spiral', label: '螺旋' },
      { id: 'iter', label: '迭代增量' }, { id: 'scrum', label: 'Scrum' },
    ],
    rules: [
      { id: 'R1', when: { req: '穩定', risk: '高' }, then: ['v'] },
      { id: 'R2', when: { req: '穩定', risk: '一般' }, then: ['waterfall'] },
      { id: 'R3', when: { req: '會變動', risk: '高' }, then: ['spiral'] },
      { id: 'R4', when: { req: '會變動', risk: '一般', team: '小而集中' }, then: ['scrum'] },
      { id: 'R5', when: { req: '會變動', risk: '一般', team: '大或分散' }, then: ['iter'] },
    ],
  }],
};

const METHOD_IDS = ['waterfall', 'v', 'spiral', 'iter', 'scrum'];
/** One rule of the decision-table exercise as a learner fills it: its three conditions and the one method it picks. */
const fill = (rule: string, req: string, risk: string, team: string, method: string): Record<string, string> => ({
  [`${rule}.req`]: req, [`${rule}.risk`]: risk, [`${rule}.team`]: team,
  ...Object.fromEntries(METHOD_IDS.map(a => [`${rule}.${a}`, a === method ? 'yes' : 'no'])),
});

const SCRUM_ANSWER: Record<string, string> = {
  's-po': 'role', 's-sm': 'role', 's-dev': 'role', 's-pm': 'none',
  's-sprint': 'event', 's-planning': 'event', 's-daily': 'event', 's-review': 'event', 's-retro': 'event',
  's-pb': 'artifact', 's-sb': 'artifact', 's-inc': 'artifact', 's-burn': 'none', 's-story': 'none',
};

export const SA02: LessonContent = {
  lessonId: 'SA02',
  motivation: '同一個校園圖書館系統，可以先把需求全部寫完、最後才交給館員，也可以每兩週交出一小段讓館員試用；可以替每一份設計配好對應的測試，也可以先做原型排除最大的風險。這些安排就是開發方法論。選錯方法，常見的結果是館員到最後才發現系統不合用，或是團隊天天改方向、什麼都做不完。本課比較瀑布、V 模型、螺旋與迭代增量，認識敏捷宣言、Scrum 與 Kanban，最後用一張決策表，依需求穩定度、風險與團隊條件替專案選出方法，並寫出取捨理由。',
  sections: [
    {
      id: 'sa02-waterfall', title: '瀑布與 V 模型：一個階段做完再進下一個',
      blocks: [
        { type: 'p', text: '上一課的七個階段（規劃、分析、設計、實作、測試、上線、維護）在每一種開發方式裡都存在，差別在於怎麼安排：一次走完，還是切成小段反覆走；什麼時候讓使用者看到可以操作的成果；哪些決定要先寫成文件、經過簽核。這套安排稱為開發方法論（development methodology），也常稱為軟體開發流程模型（software process model）。本課的例子都是校園圖書館系統，以及兩個條件不同的校園專案；表格裡的人物、月份與數字都是示意資料。' },
        { type: 'p', text: '瀑布模型（waterfall model）把階段排成一直線：需求分析完成並簽核（sign-off）後才開始設計，設計書核准後才開始寫程式，全部寫完才進入測試，最後一次上線。每個階段的交付物是下一個階段的輸入，像水往下流不回頭，因此得名。實際的瀑布專案多半允許回到前一個階段修改，但要走正式的變更程序，越往後代價越高。' },
        { type: 'table', head: ['面向', '瀑布的長處', '瀑布的代價'], rows: [
          ['規劃與預算', '範圍在需求階段就定案，時程、預算與合約容易估算與管理', '一開始就要把需求說清楚；館員從沒用過系統，很難一次說完整'],
          ['文件', '每個階段都有完整的交付物，人員交接、稽核與日後維護有依據', '寫文件與審核花很多時間；文件和實際需要可能逐漸脫節'],
          ['回饋', '進度以階段來看很清楚：「設計完成了」', '館員要到測試或上線時才第一次操作系統，誤解在最後才被發現'],
          ['變更', '變更要經過正式程序，範圍不會隨意膨脹', '晚期的變更要回頭改設計、程式與測試，越晚越貴（上一課的缺陷修正成本）'],
        ] },
        { type: 'p', text: '瀑布適合的情境是：需求清楚而且穩定（例如把已經寫成規章的紙本流程原樣電子化）、團隊熟悉所用的技術、需要固定總價的合約或完整的文件。需求還說不清楚、使用者要看到東西才知道自己要什麼時，瀑布的回饋就來得太晚。' },
        { type: 'p', text: 'V 模型（V-model）是瀑布的延伸：把開發的每一層設計和一個測試層級配成一對。左邊往下是需求與設計，右邊往上是測試，畫起來像字母 V。它的重點是測試在左邊就開始準備：寫需求規格書的同時規劃驗收測試，做系統設計的同時規劃系統測試，因此每一項需求都能追到驗證它的測試。' },
        { type: 'table', head: ['開發的階段（V 的左邊）', '對應的測試層級（V 的右邊）', '在圖書館系統裡驗證什麼'], rows: [
          ['需求分析', '驗收測試（acceptance testing）', '館員照實際的工作流程操作，確認借書、還書、預約與罰款符合他們的需要'],
          ['系統設計', '系統測試（system testing）', '整個系統依規格運作，包括回應速度、權限等非功能需求'],
          ['架構設計（概要設計）', '整合測試（integration testing）', '借閱、館藏與通知幾個模組接在一起時，資料傳得正確'],
          ['模組設計（細部設計）', '單元測試（unit testing）', '計算逾期罰款的函式在各種逾期天數下都算對'],
        ] },
        { type: 'p', text: '不同教科書對 V 模型左邊的分層與名稱不完全相同，有的分得更細，但「每一層設計都有對應的測試，測試計畫提早寫好」這個原則是一致的。V 模型常用在安全或法規要求高、必須證明每一項需求都被驗證過的系統；它和瀑布一樣依序進行，所以需求變動時的代價也一樣高。' },
        { type: 'callout', tone: 'warning', title: '「瀑布已經過時，不該再用」', text: '不對。瀑布的弱點是回饋太晚，在需求不確定時代價很高；但需求清楚、變動少、需要完整文件與固定合約的專案，一次規劃到底反而最省事。方法沒有新舊之分，只有適不適合專案的條件。反過來也要小心：需求明明一直在變，卻因為「合約就是這樣寫的」硬走瀑布，最後交出一套完全符合規格、卻沒有人想用的系統。' },
      ],
    },
    {
      id: 'sa02-iterative', title: '螺旋與迭代增量：把風險與回饋提早',
      blocks: [
        { type: 'p', text: '瀑布把「看到可以用的系統」放在最後。另一類方法把開發切成好幾個循環，每個循環都走一小段分析、設計、實作與測試，讓使用者早一點看到成果，也讓團隊早一點發現錯誤。' },
        { type: 'p', text: '螺旋模型（spiral model）是以風險驅動（risk-driven）的循環：專案像螺旋一圈一圈往外繞，每一圈都做四件事：訂出這一圈的目標與可行的做法；找出最大的風險並設法降低它，常用的手段是做原型（prototype）或小規模的試驗；開發並驗證這一圈的成果；檢討後決定要不要繼續、下一圈做什麼。因為每一圈結束都要重新評估，風險太高的專案可以及早喊停。螺旋適合規模大、風險高、需求還不清楚的專案；代價是需要有經驗的人做風險分析，管理也比較複雜。' },
        { type: 'p', text: '舉例來說，如果圖書館系統最大的風險是「多年累積的紙本借閱紀錄能不能正確轉進新系統」，螺旋的第一圈就先拿一個月的紙本紀錄試著轉換，而不是先寫借書畫面；試完發現紀錄格式太亂，下一圈就先處理資料整理。' },
        { type: 'p', text: '迭代（iterative）與增量（incremental）是兩個常被放在一起的概念。增量是把系統切成幾塊，一塊一塊加上去：先做借還書，再加預約、罰款與報表。迭代是同一個部分做好幾輪，每一輪依回饋改進：借書畫面的第一版給館員試用，再依意見修改。迭代增量開發（iterative and incremental development）兩者並用：每個循環交付一個可以使用的增量，同時修改前面已經做好的部分。' },
        { type: 'example', id: 'sa02-timeline' },
        { type: 'p', text: '比較這兩欄：瀑布的館員到第 6 個月的驗收測試才第一次操作完整系統；迭代增量的館員第 1 個月就試用借還書，第 4 個月反映的預約通知問題在下一輪就修正。代價是館員每個月都要抽時間試用、提供意見，架構也要預留空間給後來才加上的功能；而瀑布那一欄每個階段的文件都完整，時程與預算從一開始就清楚。' },
        { type: 'callout', tone: 'note', title: '迭代增量不等於沒有計畫', text: '每個增量的範圍、先後順序與整體架構仍然要事先規劃；迭代增量只是把「一開始就全部定案」換成「每個循環結束後，依回饋調整下一步」。下一節的敏捷方法，都是迭代增量開發的一種。' },
      ],
    },
    {
      id: 'sa02-manifesto', title: '敏捷宣言：四個價值與它的原則',
      blocks: [
        { type: 'p', text: '一群軟體開發者把他們對開發方式的共同看法寫成敏捷軟體開發宣言（Manifesto for Agile Software Development），一般簡稱敏捷宣言。它不是一種具體的方法，而是一組價值觀；Scrum、Kanban、極限編程（Extreme Programming，XP）等方法都被歸在「敏捷」（agile）這個名稱下。宣言用「A 重於 B」的句型寫出四個價值，下表以自己的話整理：' },
        { type: 'table', head: ['更重視（左邊）', '勝過（右邊）', '在圖書館系統裡的樣子'], rows: [
          ['個人與互動', '流程與工具', '館員有疑問時直接和工程師談，比填單等候回覆更快釐清'],
          ['可用的軟體', '詳盡的文件', '讓館員試用能借書的第一版，比交一本厚厚的規格書更能確認需求'],
          ['與客戶合作', '合約協商', '和流通組一起調整功能的先後，而不是逐條爭論合約寫了什麼'],
          ['回應變化', '遵循計畫', '館員試用後發現預約比報表急，下一個循環就先做預約'],
        ] },
        { type: 'p', text: '宣言在四個價值後面說得很清楚：右邊的項目也有價值，只是左邊的項目更受重視。敏捷團隊照樣使用流程、工具、文件、合約與計畫；兩者衝突時，才優先選擇左邊。' },
        { type: 'p', text: '宣言另外列出十二條原則，用自己的話整理其中幾條：' },
        { type: 'list', items: [
          '盡早而且持續地交付有價值的軟體，讓使用者滿意。',
          '歡迎需求改變，即使到了開發後期；把變化轉成使用者的優勢。',
          '經常交付可以運作的軟體，間隔從幾週到幾個月，越短越好。',
          '業務人員與開發者在整個專案期間每天一起工作。',
          '可以運作的軟體是衡量進度的主要依據，而不是文件寫了幾頁。',
          '維持可以長期持續的步調，不靠一再加班趕工。',
          '團隊定期反省怎樣更有效率，並依此調整自己的做法。',
        ] },
        { type: 'callout', tone: 'warning', title: '「敏捷就是不寫文件、不做計畫、需求隨時改」', text: '不是。敏捷團隊仍然寫文件、做計畫，只是寫「夠用」的份量並經常更新；需求可以改，但通常是在每個循環開始時重新排序，而不是在循環進行中隨時插進來。把敏捷當成「不用想清楚就開始做」的理由，結果往往是架構混亂、誰也說不清楚做到哪裡，連館員都不知道下一次會拿到什麼。' },
      ],
    },
    {
      id: 'sa02-scrum-framework', title: 'Scrum：角色、事件與產出物',
      blocks: [
        { type: 'p', text: 'Scrum 是一個常見的敏捷框架（framework）。它只規定少數的角色、事件與產出物，其餘的做法（需求怎麼寫、工作怎麼估算、用什麼工具）由團隊自己決定。工作切成固定長度的 Sprint，每個 Sprint 一個月或更短，結束時交付一個可以使用的成果。以下依 Scrum 指南（Scrum Guide）的分法整理，並以圖書館系統為例。' },
        { type: 'table', head: ['角色', '負責什麼', '在圖書館系統裡'], rows: [
          ['Product Owner（產品負責人）', '讓產品的價值最大；管理 Product Backlog，決定項目的先後順序', '流通組組長：決定先做預約還是先做報表'],
          ['Scrum Master', '幫助團隊理解並實踐 Scrum、排除阻礙、促進改善；不是分派工作的主管', '資訊組的一位工程師兼任，主持事件、協助處理卡住的問題'],
          ['Developers（開發者）', '每個 Sprint 做出可以使用的成果，自己決定怎麼完成；包括寫程式、測試、設計等所有做事的人', '四位工程師與一位負責測試的同事'],
        ] },
        { type: 'table', head: ['事件', '目的', '時間'], rows: [
          ['Sprint', '裝著其他所有事件的固定時間盒（time-box），每個 Sprint 交付一個可以使用的成果', '一個月或更短，長度固定'],
          ['Sprint Planning', '決定這個 Sprint 的目標（Sprint Goal）、從 Product Backlog 選哪些項目、打算怎麼完成', 'Sprint 開始時'],
          ['Daily Scrum', '開發者檢視離 Sprint 目標還有多遠，調整接下來一天的計畫', '每天，最多 15 分鐘'],
          ['Sprint Review', '向利害關係人展示成果、收集回饋，一起調整 Product Backlog：檢視的是「產品」', 'Sprint 快結束時'],
          ['Sprint Retrospective', '團隊檢討合作方式、工具與流程，決定下一個 Sprint 改進什麼：檢視的是「做法」', 'Sprint 的最後一件事，在 Sprint Review 之後'],
        ] },
        { type: 'table', head: ['產出物（artifact）', '內容', '在圖書館系統裡'], rows: [
          ['Product Backlog', '產品所有待做項目的排序清單，持續更新', '借還書、預約、罰款、報表……依價值排好的清單'],
          ['Sprint Backlog', '這個 Sprint 選進來的項目，加上 Sprint 目標與完成它們的計畫', '這兩週要完成的借書與還書，以及拆好的工作'],
          ['Increment（增量）', '這個 Sprint 完成、符合完成定義（Definition of Done）、可以使用的成果', '館員可以實際操作的借還書功能'],
        ] },
        { type: 'p', text: 'Sprint Review 與 Sprint Retrospective 都在 Sprint 結束前舉行，最容易混淆：Review 看「做出了什麼、接下來做什麼」，館員等利害關係人會參加；Retrospective 看「我們怎麼一起工作」，通常只有 Scrum 團隊自己。另外，很多團隊會搭配燃盡圖、估點等做法來追蹤進度，但這些是團隊的選擇，不是 Scrum 規定的內容。下面是資訊組白板上的詞，練習時要把它們分類。' },
        { type: 'example', id: 'sa02-scrum' },
        { type: 'callout', tone: 'warning', title: '「Daily Scrum 是向主管報告進度的會」「Scrum Master 就是專案經理」', text: '都不對。Daily Scrum 是開發者彼此協調、調整當天計畫的短會，不是輪流向某個人報告；Scrum 沒有專案經理這個角色，工作由開發者自己安排，Scrum Master 的責任是讓團隊把 Scrum 做好、替團隊排除阻礙，而不是分派工作。只把舊的管理方式換上 Scrum 的名稱，得到的只是「每天多開一場會」。' },
      ],
    },
    {
      id: 'sa02-kanban-flow', title: 'Kanban：看板、拉式工作與 WIP 限制',
      blocks: [
        { type: 'p', text: 'Kanban（看板）的想法源自精實生產（lean manufacturing）的拉式管理，在軟體開發與維運中用來管理持續流入的工作。它不要求固定長度的循環，也不另外規定角色，可以從團隊現有的流程開始。核心做法有三個：' },
        { type: 'list', items: [
          '把流程畫成看板：每一欄是一個步驟（例如 待辦 → 分析 → 開發 → 測試 → 驗收 → 完成），每張卡片是一件工作，卡片在哪一欄一眼就看得到。',
          '拉式（pull）工作：一欄的人做完手上的工作，才從前一欄「拉」一張卡片過來；而不是上游做完就把工作「推」給下游，不管下游忙不忙。',
          '限制在製品（work in progress，WIP）：每一欄寫上 WIP 上限，表示這一欄同時最多可以有幾張卡片。到了上限就不能再拉新卡片，大家先把手上的工作做完，或去幫忙卡住的下游。',
        ] },
        { type: 'p', text: '為什麼限制同時進行的工作，反而讓每件工作更快完成？假設開發欄每週能完成三件工作（示意數字）。如果開發欄同時塞了九件，照這個速度，平均每件從開始到完成大約要三週；只放三件，大約一週。完成的速度沒變，同時進行的工作越多，每件工作就等得越久，排隊理論中的利特爾法則（Little\'s law）描述的就是這個關係。此外，同時做的事少，在工作之間切換的浪費也少；某一欄一直是滿的，則讓瓶頸現形，提醒團隊去處理它。從需求提出到完成的時間稱為前置時間（lead time），是 Kanban 團隊觀察流程的主要數字。' },
        { type: 'example', id: 'sa02-kanban' },
        { type: 'p', text: 'Kanban 和 Scrum 並不互斥：Scrum 團隊也可以用看板呈現 Sprint Backlog；也有團隊在系統上線後改用 Kanban 處理維護需求，因為這類工作隨時出現、大小不一，很難事先排進固定長度的 Sprint。' },
        { type: 'callout', tone: 'warning', title: '「欄位滿了，就把 WIP 上限調高」', text: '這樣做等於取消限制。上限擋住新工作正是它的作用：一欄滿了，表示下游消化不了或有卡片卡住，團隊該做的是找出原因、一起把卡住的工作完成。WIP 上限可以依經驗調整，但要等流程穩定後、根據觀察到的前置時間來調，而不是在每次塞車時臨時放寬。' },
      ],
    },
    {
      id: 'sa02-choose', title: '依專案條件選擇方法',
      blocks: [
        { type: 'p', text: '沒有一種方法適合所有專案。選擇時常看三個條件：需求有多穩定（一開始能不能說清楚、開發期間會不會變）；風險或法規要求有多高（出錯的後果多嚴重、是否必須證明每項需求都被驗證）；團隊的規模與分布（人數多寡、是否在同一個地方、是否跨單位或有外包）。下面的決策表是本課為了練習而整理的教學模型，不是業界規定，它把這三個條件對應到五種方法。' },
        { type: 'example', id: 'sa02-methods' },
        { type: 'p', text: '先替圖書館系統查一次。借還書規則館員很清楚，但預約、逾期通知與報表要邊用邊調整，所以需求是「會變動」；出錯時可以暫時回到紙本登記，風險是「一般」；四位工程師與一位館員代表在同一間辦公室，團隊是「小而集中」。這個組合落在 R4，方法是 Scrum：每兩週交付一段館員能試用的成果，在 Sprint Review 收集館員的意見，再由流通組組長調整 Product Backlog 的順序。' },
        { type: 'table', head: ['其他方法', '用在圖書館系統會怎樣'], rows: [
          ['瀑布', '館員要等到最後才看到預約與報表，需求的誤解在最後才被發現'],
          ['V 模型', '每一層都要正式的測試文件，對出錯時能回到紙本登記的系統來說，成本偏高'],
          ['螺旋', '風險不高，每一圈的正式風險分析顯得多餘'],
          ['迭代增量', '也可行；但團隊小而集中、能每天溝通時，Scrum 的短循環與固定事件讓回饋更快'],
        ] },
        { type: 'p', text: '真實的團隊常常混用方法。有的團隊對外用瀑布式的合約與里程碑，對內用 Sprint 開發；有的敏捷團隊仍依 V 模型的測試層級安排單元、整合、系統與驗收測試；圖書館系統上線後，維護需求改用 Kanban 管理。決策表給的是起點，最後的選擇還要看組織的習慣、合約的形式與團隊的經驗。' },
        { type: 'callout', tone: 'note', title: '決策表不取代判斷', text: '決策表把複雜的判斷簡化成三個條件，目的是讓你練習把條件說清楚、把規則寫完整，而不是取代判斷。條件的值本身就需要判斷（需求變動到什麼程度才算「會變動」？），表沒有考慮的因素也可能更重要：使用者能不能定期參與、合約是不是固定總價、團隊有沒有用過這種方法。寫下選擇時，要連同取捨的理由一起寫。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'sa02-q-waterfall', prompt: '圖書館系統若用瀑布開發，館員在需求訪談時漏說了「預約的書到館後保留三天」。這個遺漏最可能在什麼時候、以什麼代價被發現？',
      options: [
        '在設計階段就被發現，因為系統設計書會逐條核對館員的每一項工作規則',
        '到驗收或上線、館員實際操作時才發現，要回頭修改需求、設計、程式與測試',
        '在實作階段就被發現，因為工程師會依照館員在訪談時的口頭說明寫程式',
        '不會造成問題，因為需求規格書已經簽核，簽核後的遺漏不必再處理',
      ],
      answer: 1, explanation: '瀑布讓使用者在最後才操作系統，需求的遺漏通常在驗收或上線時才浮現；那時設計、程式與測試都已建立在不完整的需求上，修正要層層回頭，代價最高。設計書只能核對寫下來的規則，漏說的規則根本不在裡面；工程師依需求規格書寫程式，不是依訪談的口頭說明；簽核不會讓遺漏消失，系統仍然不符合館員的實際需要，最後還是得改。',
    },
    {
      id: 'sa02-q-vmodel', prompt: '依 V 模型，「館員照實際的工作流程操作，確認借書、預約與罰款都符合需要」這項測試，和左邊的哪一個階段配成一對？',
      options: [
        '模組設計：在這一層確認每一個函式都算對',
        '架構設計：在這一層確認各模組接起來時資料正確',
        '系統設計：在這一層確認整個系統依技術規格運作',
        '需求分析：在這一層確認系統滿足使用者的需要',
      ],
      answer: 3, explanation: '由使用者依實際工作確認系統合用，是驗收測試，它對應需求分析；V 模型要求在寫需求規格書時就規劃好驗收測試。模組設計對應單元測試、架構設計對應整合測試、系統設計對應系統測試，這三者驗證的是設計與規格有沒有做對，不是系統是否滿足館員的實際需要。',
    },
    {
      id: 'sa02-q-spiral', prompt: '某校要做全校共用的新選課平台，最大的不確定是「開放選課的第一分鐘，數千人同時登入時系統撐不撐得住」。若用螺旋模型，第一圈最應該做什麼？',
      options: [
        '先做一個模擬大量同時登入的原型做壓力試驗，確認這個最大的風險能否解決',
        '先把所有選課規則寫成完整的需求規格書並簽核，再依序開始設計與實作',
        '先做出選課畫面給學生試用，依學生對配色與排版的意見逐輪修改畫面',
        '先依合約訂好每一圈的交付日期，不論風險分析的結果都照原定時程進行',
      ],
      answer: 0, explanation: '螺旋以風險驅動，每一圈先找出最大的風險並設法降低，原型與試驗是常用的手段；這個平台最大的風險是同時登入的負載，第一圈就該驗證它。先寫完整規格再實作是瀑布的做法，最大的風險要到後期才驗證；先改畫面處理的是較小的風險，不是這個專案的關鍵；不論風險結果都照原計畫走，就失去螺旋每一圈結束時「決定是否繼續、如何調整」的意義。',
    },
    {
      id: 'sa02-q-increment', prompt: '下列哪一個敘述最能說明「增量」與「迭代」的差別？',
      options: [
        '增量是每個階段簽核後才進入下一個階段；迭代是所有階段同時進行',
        '增量是同一個畫面反覆修改到使用者滿意；迭代是一次加上一個新的模組',
        '增量是一塊一塊加上新的功能；迭代是同一部分做好幾輪、依回饋改進',
        '增量只適合小團隊，迭代只適合大團隊；同一個專案不能兩者並用',
      ],
      answer: 2, explanation: '增量是把系統切成幾塊逐一加上（先借還書、再預約、再報表），迭代是同一部分反覆做、依回饋改進（借書畫面改好幾版）。第一個選項描述的是瀑布的簽核，不是增量，迭代也不是讓所有階段同時進行；第二個選項把兩者的定義對調了；兩者和團隊大小無關，而且常常並用，就是迭代增量開發。',
    },
    {
      id: 'sa02-q-manifesto', prompt: '敏捷宣言說「可用的軟體重於詳盡的文件」。圖書館系統的團隊採用敏捷方法，下列哪一種做法最符合這句話？',
      options: [
        '完全不寫文件，需求與設計都只留在成員的腦中，需要時再用口頭說明',
        '先把全部功能的規格書寫完並請館長簽核，再開始寫第一行程式',
        '文件和可用的軟體一樣重要，兩者都要寫到最完整，才交給館員試用',
        '先交付館員能試用的借還書功能，文件只寫維護與交接真正需要的部分',
      ],
      answer: 3, explanation: '宣言的意思是兩者衝突時優先讓使用者拿到可用的軟體，同時承認右邊的文件也有價值，所以寫「夠用」的文件。完全不寫文件，人員異動或日後維護時就無從查起，宣言也明說右邊的項目有價值；先寫完全部規格再寫程式是瀑布的做法；要求兩者都寫到最完整才交付，等於沒有取捨，館員仍要等很久才看到東西。',
    },
    {
      id: 'sa02-q-scrum', prompt: '圖書館系統的 Sprint 快結束時，團隊開了兩場會：一場請館員試用新功能、討論接下來先做什麼；另一場團隊自己檢討「測試總是拖到最後一天」。這兩場分別是什麼？',
      options: [
        '前者是 Sprint Review，後者是 Sprint Retrospective',
        '前者是 Sprint Retrospective，後者是 Sprint Review',
        '前者是 Sprint Planning，後者是 Daily Scrum',
        '前者是 Daily Scrum，後者是 Sprint Planning',
      ],
      answer: 0, explanation: 'Sprint Review 檢視產品：展示增量、收集館員等利害關係人的回饋並調整 Product Backlog；Sprint Retrospective 檢視做法：團隊討論合作方式與流程，例如測試為什麼總是拖到最後。第二個選項把兩者對調了；Sprint Planning 在 Sprint 開始時決定要做什麼，Daily Scrum 是開發者每天的短會，兩者都不是 Sprint 結束時檢視產品與做法的事件。',
    },
    {
      id: 'sa02-q-wip', prompt: '維護看板上「測試」欄的 WIP 上限是 3，現在正好有 3 張卡片。一位開發者剛做完一張卡片的開發。依 Kanban 的拉式原則，他接下來最適合做什麼？',
      options: [
        '把做完的卡片直接推進測試欄，讓測試欄暫時有 4 張，之後再說',
        '從待辦欄再拉一張新卡片開始開發，讓自己一直保持忙碌',
        '先幫忙把測試欄的工作做完，等測試欄有空位再把卡片移過去',
        '把測試欄的 WIP 上限改成 5，讓卡片能順利往下游移動',
      ],
      answer: 2, explanation: '拉式原則是下游有空位時才由下游拉取；測試欄滿了表示瓶頸在測試，最有效的做法是一起把瓶頸消化掉。把卡片推進已滿的欄，就是超過 WIP 上限的推式做法；再拉新卡片會讓開發欄堆更多做完卻等著測試的卡片，每件工作的前置時間更長；臨時調高上限只是把瓶頸藏起來，卡住的原因還在。',
    },
    {
      id: 'sa02-q-choose', prompt: '圖書館系統上線後，兩位工程師要處理館員隨時提出的修改：有的十分鐘就改好，有的要做兩週，還常有緊急的錯誤要先處理。下列哪一種安排最合適？',
      options: [
        '改用瀑布：先把一整年的修改需求收集完整、寫成規格書並簽核，再一次開發上線',
        '改用 Kanban：修改需求排成看板上的卡片，依優先順序拉取，並以 WIP 上限控制同時進行的工作',
        '改用 V 模型：每一個十分鐘的小修改都依序寫需求、設計與測試計畫，再逐層驗證',
        '繼續用兩週的 Sprint，並規定 Sprint 進行中一律不處理任何緊急的錯誤',
      ],
      answer: 1, explanation: '工作隨時出現、大小差很多、常有緊急項目，正是 Kanban 拉式流程擅長的情況：急件可以排到最前面，WIP 上限避免兩個人同時開太多工作。瀑布要館員等一整年才看到修改；V 模型逐層的文件與測試對十分鐘的小修改負擔過重；Sprint 也能處理維護工作，但一律不處理緊急錯誤並不實際，而且臨時插入的工作一多，固定的 Sprint 計畫就一再被打亂。這也是同一個專案混用方法的例子：開發用 Scrum，維護用 Kanban。',
    },
  ],
  cases: {
    scenarios: [timeline, scrum, kanban, methods],
    exercises: [
      {
        id: 'sa02-x-scrum', kind: 'classify', scenario: 'sa02-scrum', title: 'Scrum 的角色、事件與產出物',
        statement: '把資訊組白板上的每一個詞分到 Scrum 的「角色」「事件」「產出物」，或「不是 Scrum 規定的」。',
        items: ['s-po', 's-sm', 's-dev', 's-pm', 's-sprint', 's-planning', 's-daily', 's-review', 's-retro', 's-pb', 's-sb', 's-inc', 's-burn', 's-story'],
        categories: [{ id: 'role', label: '角色' }, { id: 'event', label: '事件' }, { id: 'artifact', label: '產出物' }, { id: 'none', label: '不是 Scrum 規定的' }],
        answer: SCRUM_ANSWER,
        hints: [
          '角色是「誰負責什麼」，事件是「什麼時候做什麼」（都有時間盒），產出物是「團隊產生、大家看得到的東西」。',
          'Scrum 只規定三個角色、五個事件、三個產出物；白板上多出來的詞，可能是團隊自己搭配的做法，或是舊的管理方式留下來的角色。',
          'Sprint 也要分類：它在 Scrum 裡是一個事件，其他事件都發生在它裡面。',
        ],
        explanation: '角色是 Product Owner、Scrum Master 與 Developers；事件是 Sprint、Sprint Planning、Daily Scrum、Sprint Review 與 Sprint Retrospective，其中 Sprint 本身就是事件，是裝著其他四個事件的時間盒；產出物是 Product Backlog、Sprint Backlog 與 Increment。專案經理、燃盡圖與使用者故事都不是 Scrum 規定的：Scrum 裡的工作由開發者自己安排，沒有分派工作的專案經理；燃盡圖與使用者故事是常見的搭配做法，用不用由團隊決定。分清楚哪些是 Scrum 的規定、哪些是團隊的選擇，才不會把「我們沒畫燃盡圖」誤會成「我們沒在做 Scrum」，也不會把分派工作的專案經理換個名字就叫 Scrum Master。',
        mistakes: [
          { answer: { ...SCRUM_ANSWER, 's-burn': 'artifact' }, rule: 'classify.category', why: '把燃盡圖當成 Scrum 的產出物；它是很多團隊用來追蹤進度的做法，Scrum 只規定 Product Backlog、Sprint Backlog 與 Increment 三個產出物。' },
          { answer: { ...SCRUM_ANSWER, 's-pm': 'role' }, rule: 'classify.category', why: '以為 Scrum 也有專案經理；Scrum 的工作由開發者自己安排，分派工作的專案經理不是 Scrum 的角色。' },
          { answer: { ...SCRUM_ANSWER, 's-sprint': 'none' }, rule: 'classify.category', why: '把 Sprint 只當成一段時間長度；在 Scrum 裡，Sprint 本身就是一個事件，其他四個事件都在它裡面。' },
        ],
      },
      {
        id: 'sa02-x-wip', kind: 'field', scenario: 'sa02-kanban', title: '哪一欄超過了 WIP 上限',
        statement: '看「上線後的維護看板」的快照，找出卡片數超過 WIP 上限的欄。如果不只一欄，用頓號分隔。',
        blank: { id: 'value', label: '超過 WIP 上限的欄', query: { query: 'select', table: 'board', column: '欄', where: [{ column: '卡片數', op: '>', other: 'WIP 上限' }] } },
        hints: [
          '逐欄比較「卡片數」與「WIP 上限」，不是找卡片最多的欄。',
          'WIP 上限是「最多可以有幾張」：卡片數剛好等於上限是滿了，還沒有超過。',
        ],
        explanation: '只有「開發」超過：4 張卡片，上限是 3。「分析」有 5 張、卡片最多，但它的上限也是 5，剛好滿；「驗收」2 張、上限 2，也是剛好滿。超過上限表示有人沒照拉式原則，在開發欄已滿時又拉了新卡片；團隊該停止往開發欄拉卡片，一起把手上的工作做完，並找出卡住的原因，例如某張卡片在等廠商提供資料。剛好滿的欄沒有違規，但「分析」已滿表示它暫時不能再從待辦拉卡片，這正是 WIP 限制在提醒上游先不要再塞工作。',
        mistakes: [
          { answer: { value: '分析' }, rule: 'value.wrong', why: '找的是卡片最多的欄：分析有 5 張，但它的上限也是 5，沒有超過。' },
          { answer: { value: '開發、分析、驗收' }, rule: 'value.wrong', why: '把卡片數剛好等於上限的欄也算成超過；等於上限是滿了，還不是超過。' },
        ],
      },
      {
        id: 'sa02-x-dorm', kind: 'choice', scenario: 'sa02-methods', title: '宿舍門禁系統用哪一種方法',
        statement: '讀「依專案條件選擇開發方法」中的宿舍門禁系統，判斷它在決策表三個條件上的值，再查表選出資訊組會用的方法。',
        query: { query: 'rule', table: 'choose', when: { req: '穩定', risk: '高', team: '大或分散' } },
        options: [{ value: 'waterfall', label: '瀑布' }, { value: 'spiral', label: '螺旋' }, { value: 'v', label: 'V 模型' }, { value: 'scrum', label: 'Scrum' }],
        hints: [
          '門禁和火災警報連動、要依消防法規驗收：出錯的後果與法規要求，算「高」還是「一般」？',
          '需求穩定度看開發期間功能會不會改；團隊看成員是否在同一個地方、是否跨單位。三個值都決定後，再找涵蓋這個組合的規則。',
        ],
        explanation: '宿舍門禁系統是「需求穩定、風險高、團隊大或分散」，落在 R1：V 模型。門禁與緊急開門直接關係到安全，必須證明每一項法規要求都有對應的測試；V 模型在寫需求時就規劃驗收測試、每一層設計都配一個測試層級，正好提供這種證據。功能清單由法規定案、不會改，依序進行的缺點（變更的代價高）在這裡影響不大；三方合作的團隊在 R1 是「不論」，但跨單位反而更需要明確的文件與交接。取捨：V 模型的文件與測試成本高，用在風險一般的系統就是過度設計。',
        mistakes: [
          { answer: { choice: '0' }, rule: 'choice.wrong', why: '只看到需求穩定就選瀑布，漏看了法規與安全的要求：風險高、需求穩定時，原則是 V 模型。' },
          { answer: { choice: '1' }, rule: 'choice.wrong', why: '看到風險高就選螺旋；但門禁的功能由法規列好、開發期間不會改，需求是穩定的，螺旋是給需求會變動的高風險專案。' },
        ],
      },
      {
        id: 'sa02-x-club', kind: 'choice', scenario: 'sa02-methods', title: '社團活動報名平台用哪一種方法',
        statement: '讀「依專案條件選擇開發方法」中的社團活動報名平台，判斷它在決策表三個條件上的值，再查表選出資訊組會用的方法。',
        query: { query: 'rule', table: 'choose', when: { req: '會變動', risk: '一般', team: '大或分散' } },
        options: [{ value: 'scrum', label: 'Scrum' }, { value: 'spiral', label: '螺旋' }, { value: 'waterfall', label: '瀑布' }, { value: 'iter', label: '迭代增量' }],
        hints: [
          '風險看出錯的後果：活動可以改回紙本報名時，後果嚴重嗎？',
          '需求會變動、風險一般時，還要看團隊：開發者在不在同一個地方？',
        ],
        explanation: '社團活動報名平台是「需求會變動、風險一般、團隊大或分散」，落在 R5：迭代增量。先上線報名、再陸續加上繳費與點名，是增量；每學期依社團的回饋修改，是迭代。開發者是分散在三個校區的兼職志工，很難每天一起開 Daily Scrum、每兩週一起做 Sprint Review，所以表選擇事先規劃好每個增量的範圍與交付時間的迭代增量。取捨：如果志工能固定時間在線上同步，Scrum 也可行；決策表給的是起點，不是唯一的答案。',
        mistakes: [
          { answer: { choice: '0' }, rule: 'choice.wrong', why: '看到需求會變動就選 Scrum，漏看了團隊分散在三個校區：大或分散的團隊，原則是迭代增量。' },
          { answer: { choice: '1' }, rule: 'choice.wrong', why: '把「每學期都在變」當成風險高；但平台出錯時活動可以改回紙本報名，風險是一般，不會用到螺旋。' },
        ],
      },
      {
        id: 'sa02-x-policy', kind: 'decision-table', scenario: 'sa02-methods', table: 'choose', title: '補完方法論決策表',
        statement: '「選擇開發方法」決策表只寫好了 R1、R4、R5。依情境說明裡資訊組的選擇原則，補完 R2 與 R3 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種條件組合、沒有矛盾，而且每種組合選出的方法都符合選擇原則。',
        blanks: [{ rule: 'R2' }, { rule: 'R3' }],
        hints: [
          '把選擇原則逐句對到規則：R1、R4、R5 已經用掉哪幾句？剩下的兩句就是 R2 與 R3。',
          '原則裡沒有提到團隊的句子，團隊要選「－」；只寫其中一種團隊，另一種團隊的組合就沒有規則。',
          '填完後自己展開：需求兩種、風險兩種、團隊兩種，每一種組合都要落在規則裡，而且涵蓋它的規則不能給出不同的方法。',
        ],
        explanation: 'R2 是「需求穩定、風險一般、團隊不論」→ 瀑布；R3 是「需求會變動、風險高、團隊不論」→ 螺旋。展開後，R1、R2、R3 各涵蓋兩種組合（兩種團隊都算），R4、R5 各涵蓋一種，合起來剛好是全部的組合，而且沒有重疊。把 R2 與 R3 的內容對調也會通過，因為檢查的是每種組合選出的方法，不是規則的編號。這張表反映的取捨是：風險高時先問「能不能證明每項需求都被驗證」（V 模型）或「最大的風險能不能先排除」（螺旋），團隊規模退居其次；風險一般時，需求穩定就一次規劃到底最省事，需求會變動才需要短循環，再依團隊能不能密切協作，在 Scrum 與迭代增量之間選擇。',
        mistakes: [
          { answer: { ...fill('R2', '穩定', '一般', '-', 'waterfall'), ...fill('R3', '-', '高', '-', 'spiral') }, rule: 'decision.contradiction', why: 'R3 寫成「風險高就用螺旋」而不看需求，和 R1 在「需求穩定、風險高」的組合上矛盾：同一個專案會查到兩種方法。' },
          { answer: { ...fill('R2', '穩定', '一般', '小而集中', 'waterfall'), ...fill('R3', '會變動', '高', '-', 'spiral') }, rule: 'decision.incomplete', why: 'R2 只寫了小而集中的團隊，「需求穩定、風險一般、團隊大或分散」的專案就查不到方法。' },
          { answer: { ...fill('R2', '穩定', '一般', '-', 'waterfall'), ...fill('R3', '會變動', '高', '-', 'scrum') }, rule: 'decision.differs', why: '看到需求會變動就填 Scrum，忘了風險高的時候，原則要用螺旋先處理風險。' },
          { answer: { 'R2.req': '穩定', 'R2.risk': '一般', 'R2.team': '-' }, rule: 'decision.missing', why: '只填了 R2 的條件，R2 的動作與整條 R3 都還沒有選。' },
        ],
      },
    ],
  },
};
