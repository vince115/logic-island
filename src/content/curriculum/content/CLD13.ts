import type { LessonContent } from '../schema';
import type { CaseScenario } from '@/lib/case/types';

/**
 * CLD13 雲端成本管理. A kpi-dashboard lesson on case-analysis (CA1 two classifications, CA7 derived columns, sums and
 * ratios, CA8 a bar and a line chart, CA9 tag rules) on 「燈塔書房」 and the made-up provider 「白鷺雲」. Prices are the
 * island's teaching numbers: std-2 11 元 an hour and std-4 22 in egret-central-1 (CLD02's production region), a disk
 * 3 元 per GB a month (CLD03), 鷺倉 0.8 (CLD06), a month is 730 hours; the others are new here. Values the explanations
 * quote are the engine's (src/lib/case/derive.ts, query.ts). The estimate: hosts 24,090, network 22,190 (30.3%), all
 * 73,340 元. Commitments (reserved 7 元 an hour, paid for all 730 hours): 31,130, 25,290, 24,730, 35,770 元 for 0, 2, 4
 * and 7 reserved hosts; a host pays off from 464.5 hours a month. The November bill: 124,000 元, not attributable 37,000
 * (29.8%: shop-egress, dev-web, old-import, poc-search), shop 53,000, data 24,000, marketing 10,000. The budget 110,000:
 * month-end forecasts 105,000 ×3, 111,000 (11/14), 115,500, 117,600, 120,000, 121,500, 124,000; used 83.6% on 11/23;
 * 14,000 over at the end. The text's worked cases are values no exercise asks for.
 */

/** Section 2: the planned architecture, one row per metered item (the costs are hidden, the exercise). */
const estimate: CaseScenario = {
  id: 'cld13-estimate', title: '書店網站正式環境的用量估算',
  description: '燈塔書房準備在 `egret-central-1` 重建正式環境，先估算一個月要付多少。每一列是一個會計費的項目：數量、每一個每月的用量、計量單位與單價。每月費用 ＝ 數量 × 每月用量 × 單價，一個月以 730 小時計。單價是本課虛構的教學數字，沒有包含稅金與技術支援。',
  tables: [{
    id: 'items', title: '計費項目（預估，每月）', numeric: ['數量', '每月用量', '單價（元）'],
    head: ['項目', '類別', '數量', '每月用量', '計量單位', '單價（元）'],
    rows: [
      ['應用主機（std-2）', '運算', '3', '730', '小時', '11'],
      ['應用主機的磁碟', '儲存', '3', '40', 'GB', '3'],
      ['資料庫（主要與備用）', '資料庫', '2', '730', '小時', '15'],
      ['資料庫的磁碟', '資料庫', '2', '200', 'GB', '4'],
      ['負載平衡器', '網路', '1', '730', '小時', '2'],
      ['NAT 閘道', '網路', '2', '730', '小時', '3'],
      ['NAT 閘道處理的流量', '網路', '1', '900', 'GB', '1.5'],
      ['流出到網際網路的流量', '網路', '1', '6000', 'GB', '2.5'],
      ['鷺倉的書封與試閱檔', '儲存', '1', '2500', 'GB', '0.8'],
      ['稽核與存取日誌', '儲存', '1', '300', 'GB', '4'],
    ],
    derive: [
      { name: '用量合計', op: 'mul', a: { column: '數量' }, b: { column: '每月用量' }, decimals: 0 },
      { name: '每月費用（元）', op: 'mul', a: { column: '用量合計' }, b: { column: '單價（元）' }, decimals: 0 },
    ],
  }],
};

/** Section 3: seven workloads, one pricing model each. */
const workloads: CaseScenario = {
  id: 'cld13-workloads', title: '七種工作，用哪一種計價模型',
  description: '白鷺雲的虛擬機有三種買法（本課的教學模型）。隨需：用一小時付一小時，隨時可以停，單價最高。預留：承諾用滿一年，單價大約是隨需的六到七折，但不論有沒有在用都要付。Spot：使用白鷺雲暫時閒置的容量，單價大約是隨需的三折，但容量要收回時，會在兩分鐘前通知，然後停掉主機。',
  cards: [
    { id: 'w-base', text: '書店網站平常就一直開著的四台應用主機，未來一年的架構已經確定。' },
    { id: 'w-sale', text: '週年慶的三天要多開十台應用主機，活動一結束就關掉。' },
    { id: 'w-db', text: '訂單資料庫的主機，全年無休，規格這兩年都沒有變過。' },
    { id: 'w-thumb', text: '替三十萬張舊書封重新產生縮圖：每張圖各自處理，做到一半被停掉，重做那一張就好，這個月內做完即可。' },
    { id: 'w-test', text: '每天夜裡把自動化測試分給二十台主機執行，某一台被收回時，測試會自動換一台重跑。' },
    { id: 'w-trial', text: '新的推薦服務先試營運兩個月，再決定要不要留下來，規格也還在調整。' },
    { id: 'w-close', text: '月底結帳程式要連續執行六小時，中斷就得從頭來，而且隔天早上八點前一定要完成。' },
  ],
};

/** Section 4: how many hosts the site needs over the day, and four commitments. */
const commit: CaseScenario = {
  id: 'cld13-commit', title: '應用主機要預留幾台',
  description: '重建之後，應用主機會依流量自動增減。第一張表是一個月裡三個時段各有幾小時、需要幾台 `std-2`。隨需每小時 11 元；預留一年每小時 7 元，但一台預留的主機每個月 730 小時都要付，不論有沒有在用。第二張表是四種方案：預留的台數先拿來用，不夠的部分用隨需補上，「隨需的機器小時」就是補上的量。例如預留 2 台時，白天還差 2 台、晚間尖峰還差 5 台，所以是 360 × 2 ＋ 130 × 5 ＝ 1,370 機器小時。',
  tables: [
    {
      id: 'demand', title: '每個時段需要的台數', head: ['時段', '每月小時', '需要的台數'], numeric: ['每月小時', '需要的台數'],
      rows: [['深夜', '240', '2'], ['白天', '360', '4'], ['晚間尖峰', '130', '7']],
      derive: [{ name: '機器小時', op: 'mul', a: { column: '每月小時' }, b: { column: '需要的台數' }, decimals: 0, show: true }],
    },
    {
      id: 'plans', title: '四種方案', head: ['方案', '預留的台數', '預留的機器小時', '隨需的機器小時'], numeric: ['預留的台數', '預留的機器小時', '隨需的機器小時'],
      rows: [['甲', '0', '0', '2830'], ['乙', '2', '1460', '1370'], ['丙', '4', '2920', '390'], ['丁', '7', '5110', '0']],
      derive: [
        { name: '預留費（元）', op: 'mul', a: { column: '預留的機器小時' }, b: { value: '7' }, decimals: 0 },
        { name: '隨需費（元）', op: 'mul', a: { column: '隨需的機器小時' }, b: { value: '11' }, decimals: 0 },
        { name: '每月合計（元）', op: 'add', a: { column: '預留費（元）' }, b: { column: '隨需費（元）' }, decimals: 0 },
        { name: '比方案甲省（元）', op: 'sub', a: { value: '31130' }, b: { column: '每月合計（元）' }, decimals: 0 },
      ],
    },
  ],
  charts: [{ id: 'demand-bars', title: '每個時段需要的台數', table: 'demand', kind: 'bar', x: '時段', series: ['需要的台數'] }],
};

/** Section 5: the November bill by resource with its two tags, and the tag rules. */
const bill: CaseScenario = {
  id: 'cld13-bill', title: '11 月的帳單與標籤',
  description: '燈塔書房要求每個資源都要有兩個標籤：`team` 是付這筆錢的團隊，只能填 `shop`、`data`、`marketing`；`env` 是環境，只能填 `prod`、`dev`。下面是主要帳號 11 月的帳單，依資源列出費用。白鷺雲的費用報表照標籤的文字分組：大小寫不同就是不同的團隊，空白的歸到「沒有標籤」。空白的格子表示建立資源時沒有加上那個標籤。',
  tables: [{
    id: 'lines', title: '11 月的帳單（依資源）', key: '資源', numeric: ['費用（元）'],
    head: ['資源', '服務', 'team', 'env', '費用（元）'],
    rows: [
      ['shop-web', '運算', 'shop', 'prod', '24000'],
      ['shop-db', '資料庫', 'shop', 'prod', '23500'],
      ['shop-egress', '網路', '', 'prod', '15000'],
      ['covers-bucket', '儲存', 'marketing', 'prod', '2000'],
      ['campaign-web', '運算', 'marketing', 'prod', '8000'],
      ['report-vm', '運算', 'data', 'prod', '8800'],
      ['report-db', '資料庫', 'data', 'prod', '11000'],
      ['etl-batch', '運算', 'data', 'prod', '4200'],
      ['dev-web', '運算', 'Shop', 'dev', '8000'],
      ['dev-db', '資料庫', 'shop', 'dev', '5500'],
      ['old-import', '運算', '', '', '8000'],
      ['poc-search', '運算', 'search-poc', 'dev', '6000'],
    ],
  }],
  rules: [
    { id: 't-team', label: '有 team 標籤', dimension: '標籤', table: 'lines', column: 'team', check: 'required' },
    { id: 't-team-known', label: 'team 是名單上的團隊', dimension: '標籤', table: 'lines', column: 'team', check: 'one-of', values: ['shop', 'data', 'marketing'] },
    { id: 't-env', label: '有 env 標籤', dimension: '標籤', table: 'lines', column: 'env', check: 'required' },
    { id: 't-env-known', label: 'env 是 prod 或 dev', dimension: '標籤', table: 'lines', column: 'env', check: 'one-of', values: ['prod', 'dev'] },
  ],
};

/** Section 6: the cumulative cost of November against the budget. */
const budget: CaseScenario = {
  id: 'cld13-budget', title: '11 月的累計花費與預算',
  description: '燈塔書房主要帳號 11 月的預算是 110,000 元。下表每隔幾天記下一次累計花費。財務設了兩種告警：實際花費達到預算的 80% 時通知；依目前的速度預測月底會超過預算時也通知。預測用最簡單的算法：預測月底 ＝ 累計花費 ÷ 已過的天數 × 30。告警只在表上的這些日期檢查。',
  tables: [{
    id: 'days', title: '11 月的累計花費', numeric: ['已過的天數', '累計花費（元）', '預算（元）'],
    head: ['日期', '已過的天數', '累計花費（元）', '預算（元）'],
    rows: [
      ['11/05', '5', '17500', '110000'], ['11/08', '8', '28000', '110000'], ['11/11', '11', '38500', '110000'],
      ['11/14', '14', '51800', '110000'], ['11/17', '17', '65450', '110000'], ['11/20', '20', '78400', '110000'],
      ['11/23', '23', '92000', '110000'], ['11/26', '26', '105300', '110000'], ['11/30', '30', '124000', '110000'],
    ],
    derive: [
      { name: '累計 × 30', op: 'mul', a: { column: '累計花費（元）' }, b: { value: '30' }, decimals: 0 },
      { name: '預測月底（元）', op: 'div', a: { column: '累計 × 30' }, b: { column: '已過的天數' }, decimals: 0 },
      { name: '已用比例（%）', op: 'div', a: { column: '累計花費（元）' }, b: { column: '預算（元）' }, decimals: 1, percent: true },
      { name: '超出預算（元）', op: 'sub', a: { column: '累計花費（元）' }, b: { column: '預算（元）' }, decimals: 0 },
    ],
  }],
  charts: [{ id: 'burn', title: '累計花費與預算', table: 'days', kind: 'line', x: '日期', series: ['累計花費（元）', '預算（元）'] }],
};

/** Section 7: nine resources and thirty days of measurements. */
const usage: CaseScenario = {
  id: 'cld13-usage', title: '九個資源最近 30 天的使用情形',
  description: '維運組從各個帳號挑出九個資源，匯出最近 30 天的監控數字，準備決定每一個怎麼處理。燈塔書房的判斷順序是：一、先問用途，備援或規定要保留的資源，沒有流量也不算閒置；二、30 天沒有任何人或程式使用，又沒有用途，就是閒置，先做快照再刪除；三、只在固定時段使用的，其他時間排程關機；四、CPU 與記憶體的尖峰都低於 40%，就換成小一級的機型（規格減半後，尖峰仍在 80% 以下）；五、其他的維持原樣。',
  cards: [
    { id: 'z-import', text: '`old-import`（std-2）：30 天沒有任何連線，CPU 平均 1%。它執行的匯入流程三個月前就下線了。' },
    { id: 'z-disk', text: '一顆 200 GB 的磁碟，狀態是 `available`，沒有掛在任何主機上，也沒有人登記用途。' },
    { id: 'z-ip', text: '兩個固定 IP，沒有綁在任何主機上，DNS 裡也沒有紀錄指向它們。' },
    { id: 'z-report', text: '`stock-report`（std-4）：每天都有人查庫存報表，CPU 尖峰 28%，記憶體尖峰 31%。' },
    { id: 'z-campaign', text: '`newsletter-web`（std-4）：每天有顧客瀏覽，CPU 尖峰 18%，記憶體尖峰 22%。' },
    { id: 'z-cache', text: '`search-cache`（mem-2）：CPU 平均 4%、尖峰 9%，記憶體尖峰 88%。' },
    { id: 'z-checkout', text: '`checkout`（std-2）：CPU 平均 12%，每天晚上八點到十點的尖峰 78%，記憶體尖峰 61%。' },
    { id: 'z-standby', text: '訂單資料庫在另一個可用區的同步備用：沒有任何應用程式連線，CPU 平均 3%。' },
    { id: 'z-dev', text: '倉庫系統測試環境的三台主機（std-2）：平日 9 點到 18 點 CPU 尖峰 65%，晚上與週末完全沒有人用。' },
  ],
};

const COST = '每月費用（元）', NETWORK = [{ column: '類別', op: '==' as const, value: '網路' }];
const UNKNOWN = ['shop', 'data', 'marketing'].map(value => ({ column: 'team', op: '!=' as const, value }));
const MODEL: Record<string, string> = {
  'w-base': 'reserved', 'w-db': 'reserved', 'w-sale': 'demand', 'w-trial': 'demand', 'w-close': 'demand', 'w-thumb': 'spot', 'w-test': 'spot',
};
const ACTION: Record<string, string> = {
  'z-import': 'remove', 'z-disk': 'remove', 'z-ip': 'remove', 'z-report': 'shrink', 'z-campaign': 'shrink',
  'z-dev': 'schedule', 'z-cache': 'keep', 'z-checkout': 'keep', 'z-standby': 'keep',
};
/** The value exercises' answers, as a learner types them (the reference is computed by the engine). */
const ESTIMATE = { hosts: '24090', network: '22190', total: '73340', share: '30.3' };
const PLAN = { c: '24730', d: '35770', best: '丙', saved: '6400' };
const TAGS = { lines: 'shop-egress、dev-web、old-import、poc-search', cost: '37000', share: '29.8', shop: '53000' };
const ALERT = { forecast: '111000', early: '11/14', late: '11/23', over: '14000' };

export const CLD13: LessonContent = {
  lessonId: 'CLD13',
  motivation: '自己買伺服器時，錢在採購那天就花掉了；雲端則是每個小時都在花，而且任何一位工程師按幾下就能讓帳單變大。燈塔書房 11 月的帳單比預算多了 14,000 元，沒有人說得出是哪個團隊、從哪一天開始。本課從一張架構的用量估算開始，看懂帳單由哪些項目組成，包括最容易漏掉的流量費；再依工作的性質選隨需、預留或 Spot，算出該預留幾台；接著用標籤把費用分到團隊、用預算告警提早發現異常，最後從監控數字找出閒置與過大的資源，同時分辨哪些看起來閒著、其實不能關。',
  sections: [
    {
      id: 'cld13-meter', title: '帳單是由計量單位組成的',
      blocks: [
        { type: 'p', text: '雲端帳單的每一列都是同一個算式：數量 × 用量 × 單價。差別在用量的單位。看一張架構圖時，把每個方塊與每條線都換成計量單位，就能估算出費用：' },
        { type: 'table', head: ['計量方式', '常見的項目', '什麼時候會變多'], rows: [
          ['時間（每小時）', '虛擬機、資料庫、負載平衡器、NAT 閘道', '資源存在的每一個小時，不論有沒有人用'],
          ['容量（每 GB 每月）', '磁碟、物件儲存、備份與快照、日誌', '資料一直累積、沒有設定保存期限'],
          ['流量（每 GB）', '流出到網際網路、跨區域複製、NAT 閘道處理的資料', '顧客下載得多；服務之間傳送大量資料'],
          ['次數（每百萬次）', 'API 請求、函式呼叫', '流量成長；程式不停地重試'],
          ['承諾（每月固定）', '預留的容量、授權、技術支援', '買得比用得多'],
        ] },
        { type: 'p', text: '很多供應商的計價方式是：資料流入免費，流出到網際網路要收費，跨區域與跨可用區的傳輸也可能收費。架構圖上的方塊看得見，線條上的流量常被忘記，所以估算時要逐條線問：這裡每個月流過多少 GB？' },
        { type: 'p', text: '本課的價格都是虛構的教學數字，用來練習方法。實際估算時，要用供應商的官方價格頁或試算工具，並且記下查詢的日期：價格依區域不同，也會調整。' },
      ],
    },
    {
      id: 'cld13-estimate-section', title: '估算一個架構的每月費用',
      blocks: [
        { type: 'p', text: '估算不需要精準到個位數，目的是在建立之前知道數量級，以及錢主要花在哪裡。步驟是：' },
        { type: 'list', ordered: true, items: [
          '列出每一個會計費的項目，包括磁碟、備份、日誌與流量，不只是主機。',
          '寫下數量。為了高可用而多開的那一份也要算，例如資料庫的備用、每個可用區各一個的 NAT 閘道。',
          '寫下每月用量與單價，算出每一列，再依類別加總。',
          '找出最大的兩三項，先檢查它們的假設。6,000 GB 的流出流量是怎麼估的？錯一倍，總額就差很多。',
        ] },
        { type: 'example', id: 'cld13-estimate' },
        { type: 'p', text: '先算兩列。負載平衡器：1 × 730 × 2 ＝ 1,460 元。資料庫：主要與備用各一份，所以是 2 × 730 × 15 ＝ 21,900 元；只算一份會少算一半，這是估算高可用架構時最常見的錯誤。' },
        { type: 'callout', tone: 'note', title: '估算要寫下假設', text: '只寫下最後的總額沒有用，三個月後沒有人記得它包含什麼。把用量的來源、單價的日期、沒有算進去的項目（稅金、技術支援、開發環境）寫在同一份文件裡，實際帳單出來之後才能比對是哪個假設錯了。' },
      ],
    },
    {
      id: 'cld13-models', title: '計價模型：隨需、預留與 Spot',
      blocks: [
        { type: 'p', text: '同一台主機，用不同的方式購買，價錢可以差到三倍。便宜的代價是失去某種彈性：預留失去「不用就停」的彈性，Spot 失去「不會被中斷」的保證。' },
        { type: 'table', head: ['買法', '得到什麼', '放棄什麼', '適合'], rows: [
          ['隨需（on-demand）', '隨時開、隨時停，沒有承諾', '單價最高', '短期、不確定，或不能中斷又不常執行的工作'],
          ['預留（reserved）', '單價較低', '承諾一年或三年，不用也要付', '全年都在執行、規格穩定的工作'],
          ['Spot（可中斷）', '單價最低', '隨時可能被收回，只有很短的通知', '可以拆開、可以重做、不趕時間的工作'],
        ] },
        { type: 'p', text: '各家供應商的名稱與規則不同：有的承諾的是一種機型，有的承諾的是每小時的花費金額；有的可以轉換或轉讓，有的不行。簽一年以前，要先讀清楚能不能改。' },
        { type: 'example', id: 'cld13-workloads' },
        { type: 'p', text: '先看一個例子：客服部門每週一早上用一台主機轉檔上週的通話錄音，檔案一個一個處理，週三以前完成就好。每個檔案都能單獨重做，也不趕時間，所以適合 Spot。判斷時要問兩件事：中斷之後要重做多少？有沒有一定要完成的時間？' },
        { type: 'callout', tone: 'warning', title: '「Spot 最便宜，全部改用 Spot」', text: '白鷺雲收回容量時，可能同時收回同一種機型的很多台。把書店網站全部放在 Spot 上，最忙的晚上反而最容易一次失去所有主機。網站可以用隨需或預留維持基本台數，多出來的部分再考慮 Spot；資料庫這類存放唯一一份資料的主機則不適合。' },
      ],
    },
    {
      id: 'cld13-commit-section', title: '該預留幾台：看每一台用得到幾小時',
      blocks: [
        { type: 'p', text: '預留的主機每個月 730 小時都要付，所以問題變成：這一台每個月有多少小時真的用得到？預留一台的月費是 7 × 730 ＝ 5,110 元，相當於隨需 5,110 ÷ 11 ≒ 464.5 小時。一台主機每個月用到 465 小時以上，預留比較便宜；低於這個數字，隨需比較便宜。' },
        { type: 'example', id: 'cld13-commit' },
        { type: 'p', text: '一台一台想最清楚。第 1、2 台在三個時段都用得到，每月 730 小時，預留划算。第 5 到第 7 台只有晚間尖峰的 130 小時用得到，隨需只要 11 × 130 ＝ 1,430 元，預留卻要 5,110 元。第 3、4 台介於中間：先加總它們用得到的時段，再和 464.5 小時比較。' },
        { type: 'p', text: '方案乙：預留費 1,460 × 7 ＝ 10,220 元，隨需費 1,370 × 11 ＝ 15,070 元，合計 25,290 元，比全部隨需的 31,130 元便宜。練習要算另外兩個方案。' },
        { type: 'callout', tone: 'warning', title: '先縮小，再承諾', text: '預留鎖定的是未來一年的規格與數量。如果主機本來就開得太大，先買預留等於把浪費也鎖住一年。順序應該是：先刪掉閒置的、把過大的換小，觀察幾週確定用量穩定，再決定預留多少；而且先從確定用得到的部分買起，不必一次買滿。' },
      ],
    },
    {
      id: 'cld13-tags-section', title: '標籤：這筆錢是誰花的',
      blocks: [
        { type: 'p', text: '帳單只知道哪個資源花了多少錢，不知道為什麼。標籤（tag）是加在資源上的名稱與值，例如 `team=shop`、`env=prod`，費用報表可以依標籤分組，把錢分到團隊、環境或專案。有了對象，才有人會去問「這台還需要嗎」。' },
        { type: 'p', text: '標籤要有用，必須先講好規則：哪些標籤一定要有、值只能從名單選、大小寫固定。在費用報表裡，`Shop` 與 `shop` 是兩個團隊；某個人隨手填的名稱，別人看不懂是誰的。而且標籤通常從加上的那一刻開始生效，過去的帳單不會補上，所以要在建立資源時就加。' },
        { type: 'example', id: 'cld13-bill' },
        { type: 'p', text: '先看 `covers-bucket`：`team` 是 `marketing`、`env` 是 `prod`，都在名單上，2,000 元可以分給行銷團隊。再看一個不在這張帳單上的例子：有人替新的主機填了 `team=temp`。標籤有填，但 `temp` 不在名單上，報表上會多出一個沒有人認領的團隊。有填不等於填對，所以規則要分成「有沒有」與「對不對」兩條。' },
        { type: 'list', items: [
          '寫進 Terraform 模組：模組要求一定要傳入 `team` 與 `env`，沒有就不能套用（CLD11）。',
          '用變數的驗證規則或組織政策擋下不在名單上的值。',
          '有些費用由好幾個團隊共用，例如 NAT 閘道與技術支援，只填一個團隊並不公平；先約定怎麼分攤，例如依各團隊的流量比例。',
        ] },
      ],
    },
    {
      id: 'cld13-budget-section', title: '預算與告警：在月底之前知道',
      blocks: [
        { type: 'p', text: '月底才看帳單，發現的時候錢已經花了。預算（budget）是先寫下這個月打算花多少，告警則是在接近或可能超過時通知負責人。常用的有兩種：' },
        { type: 'table', head: ['告警', '什麼時候響', '優點與限制'], rows: [
          ['實際花費', '累計花費達到預算的某個比例，例如 80%', '簡單、不會誤報；但響的時候常常已經到月底'],
          ['預測花費', '依目前的速度，月底會超過預算', '較早發現；月初資料少、費用集中在某幾天時容易不準'],
        ] },
        { type: 'example', id: 'cld13-budget' },
        { type: 'p', text: '先看 11/11：累計 38,500 元，平均每天 3,500 元，預測月底 38,500 ÷ 11 × 30 ＝ 105,000 元，沒有超過預算。從 11/11 到 11/14 的三天花了 13,300 元，平均每天 4,433 元，速度變快了。圖上的線在這裡開始變陡，但光看線的高低，離預算還很遠。' },
        { type: 'callout', tone: 'warning', title: '告警不是上限', text: '預算告警通常只會通知，不會自動停止任何資源；帳單資料也可能晚幾個小時才更新。所以告警要寄給看得懂、也能處理的人，而不是一個沒有人看的信箱。真的需要上限的地方，例如練習用的帳號，要另外設定限制：不能開大機型、到期自動刪除。' },
      ],
    },
    {
      id: 'cld13-usage-section', title: '找出閒置與過大的資源',
      blocks: [
        { type: 'p', text: '最省錢的資源是不存在的資源。閒置（idle）的資源沒有人用，刪掉就好；過大（over-provisioned）的資源有人用，但規格遠超過需要，換成適當的規模（rightsizing）就能省一半。判斷要看監控數字，也要知道用途，兩者缺一不可。' },
        { type: 'list', items: [
          '看尖峰，不只看平均。平均 15% 的主機，每天中午可能忙到 90%；照平均縮小，尖峰時就會變慢。',
          'CPU 與記憶體都要看。有些主機的 CPU 幾乎不動，記憶體卻快滿了。',
          '看完整的週期。只看一週，會漏掉月底的結帳；只看 30 天，會漏掉週年慶。',
          '問用途。備援平常就該閒著，它的價值在另一台故障的時候。',
        ] },
        { type: 'example', id: 'cld13-usage' },
        { type: 'p', text: '先看一個不在清單裡的例子：圖書館合作網站的主機（std-4），CPU 尖峰 35%，記憶體尖峰 72%。CPU 看起來過大，但記憶體換成一半就不夠用，所以維持原樣；若要省錢，可以找 CPU 較少、記憶體相同的機型，例如 `mem-2`。' },
        { type: 'p', text: '刪除之前先留後路：磁碟先做快照，主機先停止一兩週，確認沒有人反應再刪除。停止的主機不收機型的費用，但磁碟與保留的固定 IP 仍然要付（CLD03），所以「停止」只是過程，不是結果。' },
        { type: 'callout', tone: 'note', title: '成本是取捨，不是越低越好', text: '關掉備用資料庫每個月可以省下一大筆，代價是可用區故障時網站停擺。把日誌只留七天也很省，代價是出事時查不到原因（CLD12）。節省的建議要把代價一起寫出來，讓負責的人決定，而不是只報一個省下的數字。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'cld13-q-missing', prompt: '工程師估算新架構時只列了主機、資料庫與負載平衡器，實際帳單卻多了三成。最可能漏掉什麼？',
      options: [
        '建立帳號的手續費，第一個月會一次全部收取',
        '流出的流量、NAT 閘道、備份與日誌',
        '主控台的使用費，登入的人越多，費用就越高',
        '資料從顧客流入的費用，它通常比流出貴很多',
      ],
      answer: 1, explanation: '架構圖上的線條與附屬的儲存最容易被忘記：流出流量、NAT 閘道、快照與備份、日誌，都各自計費。第一與第三個選項不是常見的計費項目；第四個選項說反了，很多供應商的資料流入免費，收費的是流出。',
    },
    {
      id: 'cld13-q-standby', prompt: '一個資料庫每小時 15 元，設定了另一個可用區的同步備用，兩份規格相同。以 730 小時計，這個資料庫的主機費用一個月大約是多少？',
      options: [
        '10,950 元，備用沒有人連線，所以不必付錢',
        '16,425 元，備用閒著，只收一半的費用',
        '21,900 元，備用也是一台一直在執行的主機',
        '32,850 元，同步複寫還要另外加收一份主機的費用',
      ],
      answer: 2, explanation: '備用隨時要能接手，所以和主要的一樣一直在執行：2 × 730 × 15 ＝ 21,900 元。第一個選項只算了一份，這是估算高可用架構最常見的錯誤；第二與第四個選項的算法在題目裡都沒有依據，題目說的是兩份規格相同的主機。',
    },
    {
      id: 'cld13-q-order', prompt: '燈塔書房想降低運算費用，有三件事可以做：買一年的預留、刪掉閒置的主機、把過大的主機換小。哪一個順序最合理？',
      options: [
        '先刪閒置的，再把過大的換小，用量穩定後才買預留',
        '先買預留拿到折扣，再慢慢處理閒置與過大的主機',
        '三件事同一天做完，這樣下個月就能看到最大的效果',
        '先把所有主機都換小，之後有人抱怨時再買更多預留',
      ],
      answer: 0, explanation: '預留會把數量與規格鎖住一年，先買就把浪費也鎖住了。第二個選項正是這個問題：之後刪掉的主機，預留費仍然要付；第三個選項沒有時間確認縮小之後的用量是否穩定；第四個選項沒有看監控數字就全部換小，會影響真正需要那個規格的主機。',
    },
    {
      id: 'cld13-q-spot', prompt: '下列哪一項工作最適合使用 Spot？',
      options: [
        '存放唯一一份會員資料、全年無休的資料庫主機',
        '顧客正在結帳時使用的三台應用主機',
        '明天早上八點前必須完成的六小時結帳程式',
        '可以一張一張重做、這個月內完成就好的縮圖',
      ],
      answer: 3, explanation: 'Spot 隨時可能被收回，適合可以拆開、可以重做、不趕時間的工作。第一個選項被收回時會影響唯一的一份資料；第二個選項可能在尖峰時一次失去所有主機；第三個選項中斷就要從頭來，而且有期限，省下的錢不值得冒這個險。',
    },
    {
      id: 'cld13-q-breakeven', prompt: '隨需每小時 10 元，預留每小時 6 元，預留要付滿一個月的 730 小時。一台主機每月大約要用超過多少小時，預留才比較便宜？',
      options: [
        '365 小時，用超過半個月就一定划算',
        '438 小時，也就是 6 × 730 ÷ 10',
        '730 小時，要整個月都開著才划算',
        '292 小時，也就是 4 × 730 ÷ 10',
      ],
      answer: 1, explanation: '預留一個月固定付 6 × 730 ＝ 4,380 元，相當於隨需 4,380 ÷ 10 ＝ 438 小時。第一個選項憑感覺取一半，沒有用到價格；第三個選項太嚴格，用到 600 小時時預留已經比較便宜；第四個選項用的是每小時的差價，不是預留的費用。',
    },
    {
      id: 'cld13-q-case', prompt: '費用報表上同時出現 `data` 與 `Data` 兩個團隊，其實是同一個。最好的長期作法是什麼？',
      options: [
        '每個月由財務手動把兩列相加，記在試算表的備註裡',
        '把報表改成不依標籤分組，只看整個帳號的總金額',
        '請大家記得以後都用小寫，並在會議上再提醒一次',
        '在建立資源時就檢查標籤的值，只接受名單上的寫法',
      ],
      answer: 3, explanation: '在建立時就擋下錯的值，問題不會再發生，也可以寫進共用的模組。第一個選項每個月都要重做，換了人就會忘記；第二個選項等於放棄知道錢是誰花的；第三個選項靠記憶，新來的同事與自動化程式都不會遵守。',
    },
    {
      id: 'cld13-q-alert', prompt: '團隊只設了一個告警：「實際花費達到預算的 100%」。它最大的問題是什麼？',
      options: [
        '它響的時候已經花完預算，來不及在這個月調整',
        '它會自動關閉所有資源，讓網站突然無法使用',
        '它在每個月的第一天就會響，所以大家會忽略它',
        '它只計算主機，不會算到儲存與流量的費用',
      ],
      answer: 0, explanation: '達到 100% 才通知，等於事後才知道。加上較低的比例（例如 50%、80%）與預測告警，才有時間處理。第二個選項不對，預算告警通常只會通知；第三個選項不對，月初的累計花費很低；第四個選項不對，預算看的是累計花費，不是只看主機。',
    },
    {
      id: 'cld13-q-peak', prompt: '一台主機 30 天的 CPU 平均是 11%，每天晚上八點到十點是 82%，記憶體尖峰是 58%。有人建議換成規格一半的機型。你會怎麼回覆？',
      options: [
        '同意，平均只有 11%，規格減半之後也才 22%',
        '同意，而且可以直接刪除，因為平均低於 20%',
        '不同意，尖峰已經 82%，減半後晚上會不夠用',
        '不同意，只要有人使用的主機，就都不應該調整',
      ],
      answer: 2, explanation: '縮小要看尖峰：規格減半後，原本 82% 的負載會超過新機型的能力，顧客最多的時段反而變慢。第一個選項只看平均；第二個選項把有人使用的主機當成閒置；第四個選項太保守，有人使用但尖峰也很低的主機仍然可以換小。可以考慮的是依時段自動增減台數。',
    },
    {
      id: 'cld13-q-tradeoff', prompt: '省錢建議的清單上有一項：「關閉訂單資料庫的同步備用，每月省 11,750 元」。寫這份建議的人還應該補上什麼？',
      options: [
        '什麼都不用補，省下的金額已經足夠讓主管做決定',
        '把金額改成一年的總和，數字比較大，比較容易通過',
        '改成先關閉，等到真的發生故障之後，再來評估有什麼影響',
        '可用區故障時會停多久、遺失多少資料，由誰決定接受',
      ],
      answer: 3, explanation: '備用的價值在故障的時候，拿掉它就是接受更長的停機與可能遺失的資料，要把代價寫清楚，由負責的人決定。第一與第二個選項只給了一半的資訊；第三個選項等於用真正的顧客訂單來測試。成本管理是取捨，不是把每一項都降到最低。',
    },
  ],
  cases: {
    scenarios: [estimate, workloads, commit, bill, budget, usage],
    exercises: [
      {
        id: 'cld13-x-estimate', kind: 'table', scenario: 'cld13-estimate', title: '正式環境一個月要多少錢',
        statement: '依「計費項目」，每一列的每月費用 ＝ 數量 × 每月用量 × 單價。算出應用主機（std-2）的費用、類別為「網路」的四個項目合計、全部十個項目的總額，以及網路占總額的比例。金額取整數，比例四捨五入到小數第一位。',
        blanks: [
          { id: 'hosts', label: '應用主機（std-2）的每月費用（元）', query: { query: 'cell', table: 'items', column: COST, where: [{ column: '項目', op: '==', value: '應用主機（std-2）' }], unit: '元' } },
          { id: 'network', label: '「網路」類的合計（元）', query: { query: 'sum', table: 'items', column: COST, where: NETWORK, unit: '元' } },
          { id: 'total', label: '十個項目的總額（元）', query: { query: 'sum', table: 'items', column: COST, unit: '元' } },
          { id: 'share', label: '網路占總額的比例（%）', query: { query: 'ratio', of: { query: 'sum', table: 'items', column: COST, where: NETWORK }, to: { query: 'sum', table: 'items', column: COST }, percent: true, decimals: 1, unit: '%' } },
        ],
        hints: [
          '應用主機有 3 台，每台 730 小時。',
          '網路有四列：負載平衡器、NAT 閘道（2 個）、NAT 處理的流量，以及流出的流量。',
          '課文已經算過負載平衡器 1,460 元與資料庫 21,900 元。',
        ],
        explanation: '應用主機是 3 × 730 × 11 ＝ 24,090 元。網路四列是負載平衡器 1,460、NAT 閘道 4,380、NAT 處理的流量 1,350、流出的流量 15,000，合計 22,190 元。其他是應用主機的磁碟 360、資料庫 21,900、資料庫的磁碟 1,600、鷺倉 2,000、日誌 1,200。全部加起來是 73,340 元，網路占 22,190 ÷ 73,340 ＝ 30.3%，和三台應用主機差不多多。其中流出流量一項就有 15,000 元，所以先檢查的應該是「每月 6,000 GB」這個假設，以及能不能用 CDN 或較小的圖片減少它，而不是先去省 360 元的磁碟。',
        mistakes: [
          { answer: { ...ESTIMATE, hosts: '8030' }, rule: 'value.wrong', why: '只算了一台：730 × 11 ＝ 8,030 元，還要乘上數量 3。' },
          { answer: { ...ESTIMATE, network: '7190' }, rule: 'value.wrong', why: '漏掉流出到網際網路的流量 15,000 元；它不是架構圖上的方塊，卻是網路費用裡最大的一項。' },
          { answer: { ...ESTIMATE, network: '20000', total: '71150', share: '28.1' }, rule: 'value.wrong', why: 'NAT 閘道只算了一個；每個可用區各有一個，數量是 2。' },
          { answer: { ...ESTIMATE, share: '43.4' }, rule: 'value.wrong', why: '把網路除以「其他項目的合計」；占總額的比例，分母是全部十個項目。' },
        ],
      },
      {
        id: 'cld13-x-model', kind: 'classify', scenario: 'cld13-workloads', title: '七種工作各用哪一種買法',
        statement: '依情境說明的三種計價模型，把七種工作各放進最適合的一種。先問這項工作會持續多久、確不確定；再問中斷之後要重做多少、有沒有期限。',
        items: ['w-base', 'w-sale', 'w-db', 'w-thumb', 'w-test', 'w-trial', 'w-close'],
        categories: [{ id: 'demand', label: '隨需' }, { id: 'reserved', label: '預留一年' }, { id: 'spot', label: 'Spot（可中斷）' }],
        answer: MODEL,
        hints: [
          '全年都在執行、規格也確定的，才值得承諾一年。',
          '被停掉也只要重做一小部分的，才適合 Spot。月底結帳程式被停掉要重做多少？',
        ],
        explanation: '預留：平常一直開著的四台應用主機與訂單資料庫，全年都用得到，規格也穩定。Spot：產生縮圖與夜間測試，都拆成許多小份，某一台被收回只要重做一點點，也沒有緊迫的期限。隨需：週年慶只有三天，承諾一年不划算；推薦服務還不確定會不會留下；月底結帳程式雖然是批次工作，但中斷就要從頭來，又有隔天早上八點的期限，用 Spot 省下的錢抵不過來不及的風險。「批次工作就用 Spot」是常見的誤解，關鍵在能不能中斷，不在是不是批次。',
        mistakes: [
          { answer: { ...MODEL, 'w-close': 'spot' }, rule: 'classify.category', why: '看到批次工作就選 Spot；這個程式中斷就要從頭來，而且有期限，隨時可能被收回的主機不適合。' },
          { answer: { ...MODEL, 'w-trial': 'reserved' }, rule: 'classify.category', why: '以為服務上線就該預留；試營運只有兩個月，規格也還在調整，承諾一年可能付到用不到的部分。' },
          { answer: { ...MODEL, 'w-db': 'demand' }, rule: 'classify.category', why: '資料庫全年無休、規格穩定，用隨需等於一直付最高的單價。' },
          { answer: { ...MODEL, 'w-sale': 'spot' }, rule: 'classify.category', why: '週年慶是最不能失去主機的三天，Spot 可能在流量最大的時候被收回。' },
        ],
      },
      {
        id: 'cld13-x-commit', kind: 'table', scenario: 'cld13-commit', title: '預留 4 台還是 7 台',
        statement: '依「四種方案」，每月合計 ＝ 預留的機器小時 × 7 ＋ 隨需的機器小時 × 11。算出方案丙與方案丁的每月合計，找出四個方案中最便宜的一個（填方案的代號），再算它比全部隨需的方案甲每月省多少。',
        blanks: [
          { id: 'c', label: '方案丙（預留 4 台）的每月合計（元）', query: { query: 'cell', table: 'plans', column: '每月合計（元）', where: [{ column: '方案', op: '==', value: '丙' }], unit: '元' } },
          { id: 'd', label: '方案丁（預留 7 台）的每月合計（元）', query: { query: 'cell', table: 'plans', column: '每月合計（元）', where: [{ column: '方案', op: '==', value: '丁' }], unit: '元' } },
          { id: 'best', label: '最便宜的方案', query: { query: 'rank', table: 'plans', by: { column: '每月合計（元）' }, order: 'asc', label: '方案', position: 1 } },
          { id: 'saved', label: '最便宜的方案比方案甲每月省（元）', query: { query: 'cell', table: 'plans', column: '比方案甲省（元）', where: [{ column: '方案', op: '==', value: '丙' }], unit: '元' } },
        ],
        hints: [
          '預留的機器小時不論有沒有用到都要付，所以方案丁是 7 台 × 730 小時。',
          '課文已經算過方案乙是 25,290 元，方案甲是 31,130 元。',
        ],
        explanation: '方案丙：2,920 × 7 ＋ 390 × 11 ＝ 20,440 ＋ 4,290 ＝ 24,730 元。方案丁：5,110 × 7 ＋ 0 ＝ 35,770 元，比完全不預留的方案甲 31,130 元還貴，因為第 5 到第 7 台每個月只用 130 小時，卻要付 730 小時。最便宜的是方案丙，比方案甲每月省 6,400 元。方案乙只比丙多 560 元，但承諾的台數少一半；如果對明年的流量沒有把握，選乙也很合理，多付的 560 元可以看成保留彈性的費用。',
        mistakes: [
          { answer: { ...PLAN, best: '丁', saved: '0' }, rule: 'value.wrong', why: '以為單價越低就越省，所以全部預留；尖峰才用得到的三台，閒著的 600 小時也要付。' },
          { answer: { ...PLAN, c: '20440' }, rule: 'value.wrong', why: '只算了預留費；晚間尖峰還缺 3 台，要用隨需補上 390 機器小時。' },
          { answer: { ...PLAN, d: '19810' }, rule: 'value.wrong', why: '用實際需要的 2,830 機器小時乘以 7；預留不論有沒有用到，每台每月都付 730 小時。' },
          { answer: { ...PLAN, best: '乙', saved: '5840' }, rule: 'value.wrong', why: '只預留深夜也用得到的 2 台；第 3、4 台每月用 490 小時，超過損益平衡的 464.5 小時，預留也划算。' },
        ],
      },
      {
        id: 'cld13-x-tags', kind: 'table', scenario: 'cld13-bill', title: '有多少錢分不到團隊',
        statement: '依「11 月的帳單」與標籤規則，找出 `team` 標籤空白或不在名單上的資源（填資源名稱，以頓號或逗號分隔，順序不拘），算出它們的費用合計與占整張帳單的比例（四捨五入到小數第一位），再算出費用報表上 `shop` 團隊的金額。報表照標籤的文字分組，大小寫不同就是不同的團隊。',
        blanks: [
          { id: 'lines', label: '`team` 空白或不在名單上的資源', query: { query: 'violations', table: 'lines', rules: ['t-team', 't-team-known'], metric: 'rows' } },
          { id: 'cost', label: '這些資源的費用合計（元）', query: { query: 'sum', table: 'lines', column: '費用（元）', where: UNKNOWN, unit: '元' } },
          { id: 'share', label: '占整張帳單的比例（%）', query: { query: 'ratio', of: { query: 'sum', table: 'lines', column: '費用（元）', where: UNKNOWN }, to: { query: 'sum', table: 'lines', column: '費用（元）' }, percent: true, decimals: 1, unit: '%' } },
          { id: 'shop', label: '報表上 `shop` 團隊的費用（元）', query: { query: 'sum', table: 'lines', column: '費用（元）', where: [{ column: 'team', op: '==', value: 'shop' }], unit: '元' } },
        ],
        hints: [
          '空白的有兩個。另外兩個有填，但不在名單上，其中一個要仔細看大小寫。',
          '整張帳單有十二列，合計 124,000 元。',
          '`shop` 的金額只加 `team` 剛好是 `shop` 的列，資源名稱開頭是 `shop` 不代表有標籤。',
        ],
        explanation: '分不到團隊的是 `shop-egress` 與 `old-import`（空白）、`dev-web`（`Shop` 大小寫不同）、`poc-search`（`search-poc` 不在名單上），合計 15,000 ＋ 8,000 ＋ 8,000 ＋ 6,000 ＝ 37,000 元，占 124,000 元的 29.8%。報表上 `shop` 是 24,000 ＋ 23,500 ＋ 5,500 ＝ 53,000 元。`shop-egress` 與 `dev-web` 從名稱就看得出屬於書店團隊，補上標籤之後，它實際花了 76,000 元，比報表多出四成；沒有標籤的錢不會消失，只是沒有人負責。`old-import` 連環境都沒有填，最值得先問：這台還需要嗎？',
        mistakes: [
          { answer: { ...TAGS, lines: 'shop-egress、old-import', cost: '23000', share: '18.5' }, rule: 'value.wrong', why: '只找空白的標籤；`Shop` 與 `search-poc` 有填，但不在名單上，報表一樣分不到正確的團隊。' },
          { answer: { ...TAGS, lines: 'shop-egress、old-import、poc-search', cost: '29000', share: '23.4', shop: '61000' }, rule: 'value.wrong', why: '把 `Shop` 當成 `shop`；報表照文字分組，大小寫不同就是兩個團隊。' },
          { answer: { ...TAGS, shop: '62500' }, rule: 'value.wrong', why: '把名稱以 `shop` 開頭的資源相加；分組看的是 `team` 標籤，不是資源的名稱。' },
        ],
      },
      {
        id: 'cld13-x-budget', kind: 'table', scenario: 'cld13-budget', title: '哪一種告警比較早響',
        statement: '依「11 月的累計花費」，預測月底 ＝ 累計花費 ÷ 已過的天數 × 30。算出 11/14 的預測月底；找出預測第一次超過預算的日期，以及實際花費第一次達到預算 80% 的日期（只看表上的日期，照表上的寫法填，例如 11/05）；再算出 11 月最後超出預算多少。',
        blanks: [
          { id: 'forecast', label: '11/14 的預測月底（元）', query: { query: 'cell', table: 'days', column: '預測月底（元）', where: [{ column: '日期', op: '==', value: '11/14' }], unit: '元' } },
          { id: 'early', label: '預測第一次超過預算的日期', query: { query: 'rank', table: 'days', by: { column: '已過的天數' }, order: 'asc', label: '日期', position: 1, where: [{ column: '預測月底（元）', op: '>', other: '預算（元）' }] } },
          { id: 'late', label: '實際花費第一次達到 80% 的日期', query: { query: 'rank', table: 'days', by: { column: '已過的天數' }, order: 'asc', label: '日期', position: 1, where: [{ column: '已用比例（%）', op: '>=', value: '80' }] } },
          { id: 'over', label: '11 月最後超出預算（元）', query: { query: 'cell', table: 'days', column: '超出預算（元）', where: [{ column: '日期', op: '==', value: '11/30' }], unit: '元' } },
        ],
        hints: [
          '預算 110,000 元的 80% 是 88,000 元。',
          '前三個日期的預測都是 105,000 元，沒有超過預算。',
        ],
        explanation: '11/14 的預測是 51,800 ÷ 14 × 30 ＝ 111,000 元，第一次超過 110,000 元，預測告警在這一天響。實際花費要到 11/23 的 92,000 元（83.6%）才超過 80%，晚了九天。11 月最後花了 124,000 元，超出 14,000 元。從 11/14 起，每天大約花 4,300 到 4,700 元，比之前的 3,500 元多了兩到三成；如果 11/14 收到通知就去查是哪個資源變貴，還有半個月可以處理，等到 11/23 只剩一週。預測也會誤報：月初有一筆年費，前幾天的預測就會很高，所以兩種告警要一起用。',
        mistakes: [
          { answer: { ...ALERT, early: '11/17' }, rule: 'value.wrong', why: '11/14 的預測是 111,000 元，已經超過 110,000 元；只多一點點也算超過。' },
          { answer: { ...ALERT, late: '11/26' }, rule: 'value.wrong', why: '11/23 的 92,000 元已經超過預算的 80%，也就是 88,000 元，不必等到接近 100%。' },
          { answer: { ...ALERT, forecast: '103600' }, rule: 'value.wrong', why: '把累計花費直接乘以 2；11/14 已經過了 14 天，不是 15 天，要除以 14 再乘以 30。' },
          { answer: { ...ALERT, early: '11/30' }, rule: 'value.wrong', why: '找的是累計花費超過預算的日期；題目問的是預測，它在半個月前就超過了。' },
        ],
      },
      {
        id: 'cld13-x-usage', kind: 'classify', scenario: 'cld13-usage', title: '刪除、關機、換小，還是不動',
        statement: '依情境說明的判斷順序，決定九個資源各要怎麼處理。先看用途，再看有沒有人用、是不是只在固定時段使用，最後看 CPU 與記憶體的尖峰。',
        items: ['z-import', 'z-cache', 'z-report', 'z-standby', 'z-disk', 'z-checkout', 'z-dev', 'z-campaign', 'z-ip'],
        categories: [
          { id: 'remove', label: '閒置：留快照後刪除' }, { id: 'schedule', label: '其他時間排程關機' },
          { id: 'shrink', label: '過大：換成小一級' }, { id: 'keep', label: '維持原樣' },
        ],
        answer: ACTION,
        hints: [
          '沒有流量不一定是閒置：哪一個資源的工作就是等另一台故障？',
          '換小要 CPU 與記憶體的尖峰都低於 40%，只有一項低不算。',
          '平均很低、尖峰很高的主機，換小之後尖峰時會怎麼樣？',
        ],
        explanation: '閒置的有三個：`old-import` 的流程已經下線，沒有掛載的磁碟與沒有綁定的固定 IP 也沒有人在用，它們仍然每天在收費。過大的有兩個：`stock-report` 與 `newsletter-web` 的 CPU 與記憶體尖峰都低於 40%，從 std-4 換成 std-2，每台每月從 16,060 元變成 8,030 元。測試環境只在上班時間用，排程關機後每台每月大約只開 200 小時，機型費用少七成以上。維持原樣的有三個，看起來都像可以省：`search-cache` 的 CPU 很閒，但記憶體尖峰 88%；`checkout` 的平均只有 12%，晚上的尖峰卻有 78%；資料庫的同步備用沒有連線，因為它的工作是在主要的那一台故障時接手。只看一個數字，這三個都會判斷錯。',
        mistakes: [
          { answer: { ...ACTION, 'z-standby': 'remove' }, rule: 'classify.category', why: '看到沒有連線就當成閒置；同步備用平常本來就沒有連線，刪掉之後可用區故障時就沒有東西能接手。' },
          { answer: { ...ACTION, 'z-checkout': 'shrink' }, rule: 'classify.category', why: '只看平均 12%；每天晚上的尖峰是 78%，規格減半之後，顧客結帳時主機會不夠用。' },
          { answer: { ...ACTION, 'z-cache': 'shrink' }, rule: 'classify.category', why: '只看 CPU；快取用的是記憶體，尖峰 88%，換成一半的記憶體就放不下了。' },
          { answer: { ...ACTION, 'z-dev': 'shrink' }, rule: 'classify.category', why: '上班時間的尖峰有 65%，換小會不夠用；浪費的是晚上與週末，應該排程關機。' },
        ],
      },
    ],
  },
};
