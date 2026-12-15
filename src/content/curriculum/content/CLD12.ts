import type { LessonContent } from '../schema';
import type { CaseScenario } from '@/lib/case/types';

/**
 * CLD12 雲端安全基礎. A case-analysis lesson (CA1 two classifications, an ordering and value questions, CA2 a decision
 * table the learner reads, CA9 a security baseline over an inventory) on 「燈塔書房」 and the made-up provider 「白鷺雲」
 * (CLD01–CLD11's; production account lighthouse-prod). It picks up CLD06's public export file: orders-2026-11.csv in
 * lighthouse-exports. The severity rule, the baseline, the log's action names and the behaviour of encryption are this
 * course's teaching model. Scenarios: ten findings of a scanner with the severity decision table (8 combinations,
 * complete: S0 a setting the service needs → 不用處理; anyone × sensitive → 嚴重; anyone × other, holder × sensitive → 高;
 * holder × other → 中); eight incidents against encryption (3 in transit, 2 at rest, 3 neither); twelve resources with
 * the approved register and six baseline rules; fourteen audit-log events of 2026-12-01 (UTC); eight response steps.
 * Values the explanations quote are the engine's: at-rest violations lighthouse-orders, report-disk; exposure differs
 * lighthouse-exports, bastion-1; not registered tmp-vendor-1130; plain connections search-1; log under 365 days
 * tmp-vendor-1130 (30), lighthouse-import (90); no owner lighthouse-import; 5 of 12 pass (41.7%). The log: the file
 * became public at event 6 (02:26 UTC, 10:26 in Taiwan), by 黃冠宇 through role-export's session s-7f21 (event 3); three
 * anonymous reads succeeded (8, 10, 11) from two addresses; event 13 closed it. The text's worked cases are not items.
 */

/** Section 3: the severity rule and ten findings. */
const findings: CaseScenario = {
  id: 'cld12-findings', title: '掃描工具列出的十個發現',
  description: '燈塔書房用掃描工具檢查正式帳號 `lighthouse-prod` 與測試帳號，得到下面十個發現。安全小組用一張決策表決定每個發現多快要處理（本課的教學規則）。「誰連得到」看的是入口：從網際網路就連得到，不論後面還要不要登入，都算「網際網路上的任何人」；要先登入白鷺雲，或先進到內部網路才碰得到的，算「已經有帳號或已經在內部的人」。「牽涉的東西」看最壞的情況會拿到什麼：個人資料，或能管理帳號、主機的權限，算敏感。服務本來就需要、也經過核准的設定不是錯誤設定，記下理由就好，不用處理。',
  decisionTables: [{
    id: 'severity', title: '嚴重度與處理期限（燈塔書房的規則）',
    conditions: [
      { id: 'needed', label: '這個設定是服務需要的', values: ['是', '否'] },
      { id: 'reach', label: '誰連得到', values: ['網際網路上的任何人', '已經有帳號或已經在內部的人'] },
      { id: 'asset', label: '牽涉的東西', values: ['個人資料或管理權限', '其他'] },
    ],
    actions: [
      { id: 'critical', label: '嚴重：24 小時內處理' }, { id: 'high', label: '高：7 天內處理' },
      { id: 'medium', label: '中：30 天內處理' }, { id: 'none', label: '不用處理，記下理由' },
    ],
    rules: [
      { id: 'S0', when: { needed: '是' }, then: ['none'] },
      { id: 'S1', when: { needed: '否', reach: '網際網路上的任何人', asset: '個人資料或管理權限' }, then: ['critical'] },
      { id: 'S2', when: { needed: '否', reach: '網際網路上的任何人', asset: '其他' }, then: ['high'] },
      { id: 'S3', when: { needed: '否', reach: '已經有帳號或已經在內部的人', asset: '個人資料或管理權限' }, then: ['high'] },
      { id: 'S4', when: { needed: '否', reach: '已經有帳號或已經在內部的人', asset: '其他' }, then: ['medium'] },
    ],
  }],
  cards: [
    { id: 'f-export', text: '儲存桶 `lighthouse-exports` 的 `orders-2026-11.csv` 不必登入就能下載，裡面有顧客的姓名與地址。' },
    { id: 'f-bastion', text: '跳板機 `bastion-1` 的安全群組允許 `0.0.0.0/0` 連 TCP 22；這台主機的執行角色可以修改整個正式帳號。工程師只從辦公室連它。' },
    { id: 'f-covers', text: '儲存桶 `lighthouse-covers` 的 `published/` 底下不必登入就能讀取，放的是已上架的書封。' },
    { id: 'f-https', text: '負載平衡器的安全群組允許 `0.0.0.0/0` 連 TCP 443，後面是書店網站。' },
    { id: 'f-redirect', text: '負載平衡器也允許 `0.0.0.0/0` 連 TCP 80，這個埠只回應一個轉址，把瀏覽器帶到 HTTPS 的網址。' },
    { id: 'f-samples', text: '試閱 PDF 的儲存桶 `lighthouse-samples` 允許所有人上傳與覆蓋檔案。讓顧客下載試閱只需要讀取。' },
    { id: 'f-db', text: '訂單與會員資料庫 `lighthouse-orders` 沒有開啟靜態加密。它在私有子網路，只有應用主機連得到。' },
    { id: 'f-ops', text: '「維運」群組附著 Action `*`、Resource `*` 的政策，值班工程師的工作只是查看設定與紀錄。' },
    { id: 'f-rank', text: '報表主機的磁碟 `report-disk` 沒有開啟靜態加密，上面只有每週公布在網站上的銷售排行榜。' },
    { id: 'f-test', text: '測試帳號的一份資料庫快照沒有加密，內容是程式產生的假會員。要登入測試帳號才看得到。' },
  ],
};

/** Section 4: what encryption in transit and at rest stop, and what neither does. */
const encrypt: CaseScenario = {
  id: 'cld12-encrypt', title: '八種狀況，加密擋得住嗎',
  description: '燈塔書房的書店網站只用 HTTPS，資料庫與儲存桶都開啟了靜態加密，金鑰由白鷺雲的金鑰管理服務保管，加解密在白鷺雲的伺服器上進行。白鷺雲收到一個有權限的讀取請求，就會自動解密再交出內容，呼叫的人不會察覺資料在磁碟上是加密的；公開的物件也一樣，任何人都算有權限（本課的教學模型）。下面是安全小組討論的八種狀況，每一種都假設其他的設定沒有問題。',
  cards: [
    { id: 'e-wifi', text: '咖啡店的 Wi-Fi 上有人側錄封包，想看到顧客送給書店網站的密碼。' },
    { id: 'e-disk', text: '機房汰換下來的一顆硬碟被人撿走，對方想讀出上面的訂單資料。' },
    { id: 'e-key', text: '一把外流的存取金鑰有讀取 `lighthouse-exports` 的權限，有人用它呼叫 API 下載會員名單。' },
    { id: 'e-fake', text: '有人竄改了公共網路的 DNS 回應，把書店的網域指到自己架設的假網站；對方沒有這個網域的有效憑證。' },
    { id: 'e-public', text: '匯出檔被設成公開讀取，搜尋引擎找到網址，路過的人用瀏覽器打開了它。' },
    { id: 'e-backup', text: '一份資料庫備份的原始檔案從儲存設備上被整份複製走，對方沒有白鷺雲的任何權限，也拿不到金鑰。' },
    { id: 'e-sqli', text: '書店網站的搜尋欄有 SQL 注入漏洞，攻擊者經由網站查出會員的地址。' },
    { id: 'e-vpn', text: '辦公室與白鷺雲之間的網路線路上有一台被入侵的設備，正在側錄報表程式與資料庫之間的查詢結果。' },
  ],
};

/** Section 5: the inventory, the approved register and the six baseline rules. */
const baseline: CaseScenario = {
  id: 'cld12-baseline', title: '正式帳號的資源清單與安全基準',
  description: '安全小組在 2026-12-01 匯出正式帳號 `lighthouse-prod` 裡對外提供服務或存放資料的十二個資源。「誰連得到」是目前實際的設定；「核准清單」寫的是每個資源應該開放給誰，新增資源時要先登記。紀錄保留天數是這個資源的稽核與存取紀錄會留多久。「不適用」表示這個資源不存放資料，或沒有網路連線可以加密。規則庫是燈塔書房的安全基準，天數是本課的教學數字。',
  tables: [
    {
      id: 'resources', title: '資源清單（2026-12-01）', key: '資源', numeric: ['紀錄保留（天）'],
      head: ['資源', '類型', '誰連得到', '靜態加密', '只收加密連線', '紀錄保留（天）', '負責人'],
      rows: [
        ['lighthouse-covers', '儲存桶', '任何人', '開啟', '是', '365', '商品組'],
        ['lighthouse-samples', '儲存桶', '任何人', '開啟', '是', '365', '商品組'],
        ['lighthouse-exports', '儲存桶', '任何人', '開啟', '是', '365', '資料組'],
        ['lighthouse-backups', '儲存桶', '指定的角色', '開啟', '是', '400', '維運組'],
        ['lighthouse-orders', '資料庫', '應用主機', '關閉', '是', '365', '維運組'],
        ['lighthouse-import', '資料庫', '應用主機', '開啟', '是', '90', ''],
        ['search-1', '虛擬機', '應用主機', '開啟', '否', '365', '維運組'],
        ['bastion-1', '虛擬機', '任何人', '開啟', '是', '365', '維運組'],
        ['lb-shop', '負載平衡器', '任何人', '不適用', '是', '365', '維運組'],
        ['tmp-vendor-1130', '儲存桶', '指定的角色', '開啟', '是', '30', '資料組'],
        ['report-disk', '磁碟', '指定的角色', '關閉', '不適用', '365', '資料組'],
        ['lighthouse-audit', '儲存桶', '指定的角色', '開啟', '是', '730', '安全小組'],
      ],
    },
    {
      id: 'register', title: '核准清單：每個資源應該開放給誰', head: ['資源', '核准開放給', '理由'],
      rows: [
        ['lighthouse-covers', '任何人', '已上架的書封要給顧客看'],
        ['lighthouse-samples', '任何人', '試閱 PDF 讓顧客下載（只能讀取）'],
        ['lighthouse-exports', '指定的角色', '匯出檔只給報表流程與會計人員'],
        ['lighthouse-backups', '指定的角色', '只有備份與還原流程使用'],
        ['lighthouse-orders', '應用主機', '只有書店網站查詢'],
        ['lighthouse-import', '應用主機', '舊的匯入流程使用'],
        ['search-1', '應用主機', '只有書店網站查詢'],
        ['bastion-1', '辦公室', '工程師只從辦公室連線'],
        ['lb-shop', '任何人', '書店網站的入口'],
        ['report-disk', '指定的角色', '只有報表主機掛載'],
        ['lighthouse-audit', '指定的角色', '只有安全小組讀取'],
      ],
    },
  ],
  rules: [
    { id: 'b-register', label: '登記在核准清單上', dimension: '暴露', table: 'resources', column: '資源', check: 'in', ref: { table: 'register', column: '資源' } },
    { id: 'b-reach', label: '開放的範圍和核准的相同', dimension: '暴露', table: 'resources', column: '誰連得到', check: 'same-as', ref: { table: 'register', key: '資源', column: '核准開放給' } },
    { id: 'b-transit', label: '只收加密連線', dimension: '加密', table: 'resources', column: '只收加密連線', check: 'one-of', values: ['是', '不適用'] },
    { id: 'b-rest', label: '開啟靜態加密', dimension: '加密', table: 'resources', column: '靜態加密', check: 'one-of', values: ['開啟', '不適用'] },
    { id: 'b-log', label: '紀錄至少保留 365 天', dimension: '紀錄', table: 'resources', column: '紀錄保留（天）', check: 'range', min: '365' },
    { id: 'b-owner', label: '有負責人', dimension: '管理', table: 'resources', column: '負責人', check: 'required' },
  ],
};

/** Section 6: one day of the audit log. */
const audit: CaseScenario = {
  id: 'cld12-audit', title: '12 月 1 日的稽核日誌（節錄）',
  description: '客服在 2026-12-01 下午收到通知：有人在網路上貼出燈塔書房訂單匯出檔的網址，不必登入就能打開。下面是稽核日誌中和儲存桶 `lighthouse-exports` 有關、以及同一段時間的事件，依發生的順序編號。時間是世界協調時間（UTC），臺灣時間要再加 8 小時。「工作階段」是扮演角色時產生的代號：有人扮演角色時會留下一筆 `iam:AssumeRole`，身分欄是這個人；之後用那組暫時憑證做的每一件事，身分欄只寫角色的名稱，要靠同一個工作階段對回原來的人。「匿名」是沒有帶任何身分的請求。這個儲存桶已經開啟資料事件的紀錄，所以讀取物件也會留下事件。一個物件要兩個條件都成立才會公開：儲存桶的封鎖公開存取關閉，而且物件的 ACL 是公開讀取（帳號層級的封鎖原本就是關閉的）。',
  tables: [{
    id: 'log', title: '稽核日誌（2026-12-01，UTC）', numeric: ['編號'],
    head: ['編號', '時間', '身分', '工作階段', '動作', '對象', '來源', '結果'],
    rows: [
      ['1', '01:10', '林書妍', '—', '關閉封鎖公開存取', 'lighthouse-exports', '203.0.113.50（辦公室）', '成功'],
      ['2', '02:05', '陳柏翰', '—', 'ACL 設為公開讀取', 'orders-2026-11.csv', '203.0.113.50（辦公室）', '拒絕'],
      ['3', '02:20', '黃冠宇', 's-7f21', 'iam:AssumeRole', 'role-export', '203.0.113.50（辦公室）', '成功'],
      ['4', '02:21', '陳柏翰', 's-90b3', 'iam:AssumeRole', 'role-report', '203.0.113.50（辦公室）', '成功'],
      ['5', '02:24', 'role-export', 's-7f21', '上傳物件', 'orders-2026-11.csv', '203.0.113.50（辦公室）', '成功'],
      ['6', '02:26', 'role-export', 's-7f21', 'ACL 設為公開讀取', 'orders-2026-11.csv', '203.0.113.50（辦公室）', '成功'],
      ['7', '02:31', 'role-report', 's-90b3', '讀取物件', 'orders-2026-11.csv', '203.0.113.50（辦公室）', '成功'],
      ['8', '03:40', '匿名', '—', '讀取物件', 'orders-2026-11.csv', '198.51.100.77', '成功'],
      ['9', '03:41', '匿名', '—', '讀取物件', 'members-2026-11.csv', '198.51.100.77', '拒絕'],
      ['10', '05:12', '匿名', '—', '讀取物件', 'orders-2026-11.csv', '198.51.100.77', '成功'],
      ['11', '06:30', '匿名', '—', '讀取物件', 'orders-2026-11.csv', '192.0.2.14', '成功'],
      ['12', '07:05', '張雅筑', '—', '讀取物件', 'orders-2026-11.csv', '203.0.113.50（辦公室）', '成功'],
      ['13', '07:20', '林書妍', '—', '開啟封鎖公開存取', 'lighthouse-exports', '203.0.113.50（辦公室）', '成功'],
      ['14', '07:25', '匿名', '—', '讀取物件', 'orders-2026-11.csv', '192.0.2.14', '拒絕'],
    ],
  }],
};

/** Section 7: the steps after a leak is found. */
const respond: CaseScenario = {
  id: 'cld12-respond', title: '發現匯出檔公開之後的八件事',
  description: '安全小組事後整理這次處理匯出檔公開的八件事，準備寫成下一次的處理程序。卡片的文字說明了每一步需要什麼。',
  cards: [
    { id: 'r-trace', text: '從保存下來的日誌查出公開的時間、操作的人，以及外部成功讀取了幾次。' },
    { id: 'r-review', text: '開一次檢討會，用完整的時間線和已經完成的改善，更新安全基準與這份處理程序。' },
    { id: 'r-cause', text: '依查到的原因修正權限：匯出角色不再能修改物件的 ACL。' },
    { id: 'r-verify', text: '不帶任何身分再讀一次檔案，確認封鎖已經生效。' },
    { id: 'r-notify', text: '把查到的範圍交給資料保護負責人與法務，判斷要不要通知會員與主管機關。' },
    { id: 'r-guard', text: '加上防護與自動檢查，包含剛修正的權限：匯出用的儲存桶不允許關閉封鎖，每天比對一次核准清單。' },
    { id: 'r-close', text: '開啟 `lighthouse-exports` 的封鎖公開存取，讓檔案立刻不再公開。' },
    { id: 'r-keep', text: '把這段期間的稽核日誌複製一份到唯讀的儲存桶，避免調查時被改動或過期刪除。' },
  ],
};

const violations = (rules: string[]) => ({ query: 'violations' as const, table: 'resources', rules, metric: 'rows' as const });
const ALL_RULES = ['b-register', 'b-reach', 'b-transit', 'b-rest', 'b-log', 'b-owner'];
const pick = (...ids: string[]): Record<string, string> => Object.fromEntries(ids.map(id => [id, 'yes']));

const SEVERITY: Record<string, string> = {
  'f-export': 'critical', 'f-bastion': 'critical', 'f-samples': 'high', 'f-db': 'high', 'f-ops': 'high',
  'f-rank': 'medium', 'f-test': 'medium', 'f-covers': 'none', 'f-https': 'none', 'f-redirect': 'none',
};
const STOPS: Record<string, string> = {
  'e-wifi': 'transit', 'e-fake': 'transit', 'e-vpn': 'transit', 'e-disk': 'rest', 'e-backup': 'rest',
  'e-key': 'neither', 'e-public': 'neither', 'e-sqli': 'neither',
};
/** The value exercises' answers, as a learner types them (the reference is computed by the engine). */
const BASELINE = { rest: 'lighthouse-orders、report-disk', reach: 'lighthouse-exports、bastion-1', passing: '5', rate: '41.7' };
const TRACE = { opened: '6', who: '黃冠宇', reads: '3', closed: '13' };

export const CLD12: LessonContent = {
  lessonId: 'CLD12',
  motivation: '雲端的資料外洩，很多不是有人破解了加密，而是某個設定開得太大：儲存桶公開了、管理用的埠對全世界開放、一個角色什麼都能做。這些設定只要改一行就會出現，也只要改一行就能修好，難的是從幾百個資源裡找出來，並且知道先修哪一個。本課用燈塔書房的正式帳號走一次完整的檢查：分清楚哪些是真的錯誤設定、依嚴重度排出先後，弄懂傳輸中與靜態加密各擋住什麼、擋不住什麼，用安全基準逐項檢查資源清單，最後從稽核日誌查出是誰公開了一份訂單匯出檔，並排好處理的順序。',
  sections: [
    {
      id: 'cld12-scope', title: '供應商顧機房，設定由你負責',
      blocks: [
        { type: 'p', text: '把系統搬上雲端之後，機房的門禁、硬碟的銷毀、虛擬化平台的修補都由白鷺雲負責；帳號裡的設定、權限與資料仍由燈塔書房負責。這個分工常稱為共同責任模型（shared responsibility model）。白鷺雲會照設定執行，不會替你判斷一個儲存桶該不該公開：設定寫著公開，它就公開。' },
        { type: 'p', text: '錯誤設定（misconfiguration）指的是資源的設定比工作需要的更寬、更弱，或少了該有的紀錄。它不是程式的漏洞，軟體全部更新到最新版也不會消失。常見的有五類：' },
        { type: 'table', head: ['類別', '常見的樣子', '可能的後果', '修正的方向'], rows: [
          ['公開的資料', '儲存桶或快照設成任何人可讀、可寫', '個人資料外洩；檔案被換成惡意內容', '預設封鎖公開存取，只有核准的例外才開放'],
          ['過寬的網路', '安全群組讓 `0.0.0.0/0` 連到 22、5432 這類埠', '全世界都能嘗試登入或利用漏洞', '來源只寫需要的網段或另一個安全群組'],
          ['過寬的權限', 'Action `*`、Resource `*`；角色能做工作以外的事', '一組外流的憑證就能控制整個帳號', '最小權限（CLD05）'],
          ['沒有加密', '連線用明文；磁碟、資料庫、備份沒有靜態加密', '被側錄、被撿走的硬碟讀得出內容', '只收加密連線；建立資源時就開啟靜態加密'],
          ['沒有紀錄', '稽核日誌沒有開、保留太短，或誰都能刪', '出事之後查不出是誰、影響多大', '集中保存、限制刪除、保留夠久'],
        ] },
        { type: 'p', text: '本課的白鷺雲、規則與天數都是教學模型，用來練習判斷的方法。真實的供應商有各自的名詞與預設值，許多組織也會採用公開的安全基準，實際使用時要查它們的文件。本課只處理設定的檢查，不教攻擊手法；檢查的對象也只限自己有權管理的帳號。' },
      ],
    },
    {
      id: 'cld12-intended', title: '公開不一定是錯的：先問這個設定是不是需要的',
      blocks: [
        { type: 'p', text: '掃描工具只看得到設定，看不到用途。它看到 `0.0.0.0/0` 就會提醒，但書店網站的入口本來就要讓所有人連到 443；它看到公開的儲存桶也會提醒，但已上架的書封本來就要給顧客看。所以處理每一個發現的第一步，是問這個設定是不是服務需要的，而且有人核准過。' },
        { type: 'p', text: '是需要的，就把理由記在核准清單上，下次檢查直接比對，不必每次重新討論。不是需要的，才是錯誤設定。記錄時要寫到範圍：試閱 PDF 的儲存桶核准的是「任何人可以讀取」，不代表任何人可以上傳。' },
        { type: 'callout', tone: 'warning', title: '「掃描結果要清到零才安全」', text: '把每一個提醒都關掉，可能會把網站的入口一起關掉；為了讓報表好看而把提醒全部設成忽略，則會蓋掉真的問題。目標不是零個提醒，而是每一個提醒都有結論：修好了，或有人核准，並且寫下理由。' },
      ],
    },
    {
      id: 'cld12-severity', title: '先修哪一個：暴露程度與影響',
      blocks: [
        { type: 'p', text: '一次檢查常常有幾十個發現，人力只夠先修幾個。順序不看數量，也不看哪一個最好修，而是看兩件事：誰碰得到（暴露程度），以及最壞的情況會失去什麼（影響）。同樣是沒有加密，放會員資料的和放公開排行榜的不一樣急；同樣是公開，能讀到個人資料的和只能多上傳幾個檔案的也不一樣急。' },
        { type: 'p', text: '燈塔書房把這個判斷寫成決策表，讓不同的人看同一個發現會得到相同的結論。下面的情境有這張表，以及掃描工具列出的十個發現。' },
        { type: 'example', id: 'cld12-findings' },
        { type: 'p', text: '先看兩個不在清單裡的例子。第一個：資料庫的安全群組允許 `0.0.0.0/0` 連 TCP 5432。網站只需要讓應用主機連到它，所以這個設定不是需要的；從網際網路連得到，裡面是會員資料，落在 S1：嚴重。雖然還有密碼擋著，但任何人都能不停地試密碼，資料庫軟體有漏洞時也會直接暴露，所以看的是連不連得到，不是登不登得進去。第二個：商品編輯可以刪除 `drafts/` 底下的草稿封面。編輯的工作需要整理草稿，也經過核准，落在 S0：不用處理，記下理由。' },
        { type: 'callout', tone: 'note', title: '嚴重度會改變', text: '「中」不代表可以不管。測試帳號今天放的是假資料，哪天有人為了除錯把正式的會員資料複製進去，同一個設定就變成「高」。所以檢查要定期重做，而且假資料要一直是假的。' },
      ],
    },
    {
      id: 'cld12-encryption', title: '加密：傳輸中與靜態各擋住什麼',
      blocks: [
        { type: 'p', text: '加密分成兩個位置。傳輸中加密（encryption in transit）保護正在網路上移動的資料，常見的是 TLS，也就是 HTTPS 用的協定；它讓中間的人看不懂、改不了內容，並且用憑證確認連到的是真的那台伺服器。靜態加密（encryption at rest）保護存放在磁碟、備份與快照裡的資料；拿到儲存設備或原始檔案，沒有金鑰就讀不出內容。' },
        { type: 'table', head: ['比較', '傳輸中加密', '靜態加密'], rows: [
          ['保護的時候', '資料在兩台機器之間移動', '資料存放在磁碟、備份、快照裡'],
          ['擋住的人', '側錄或竄改網路流量的人、冒充伺服器的人', '拿到硬碟或原始檔案，但沒有金鑰的人'],
          ['在白鷺雲怎麼開', '負載平衡器只提供 HTTPS（80 只做轉址）；資料庫與儲存桶設成只收加密連線', '建立磁碟、資料庫、儲存桶時選擇加密，快照與備份跟著加密'],
          ['容易漏掉的地方', '負載平衡器後面、應用主機與資料庫之間的連線', '很早以前建立的資源、手動複製出來的快照'],
        ] },
        { type: 'p', text: '靜態加密最好在建立資源時就開啟。有些服務不能替已經存在、沒有加密的資料庫直接開啟加密，要先做快照、把快照複製成加密的，再還原成新的資料庫並切換過去。白鷺資料庫也是這樣，所以 `lighthouse-orders` 要排一段維護時間才能修好。' },
        { type: 'p', text: '金鑰放在哪裡，決定了靜態加密有多少用處。把金鑰和資料放在同一個儲存桶裡，等於把鑰匙插在門上。白鷺雲的金鑰管理服務（key management service，KMS）把金鑰保管在另一個地方，程式不會直接拿到金鑰，只能請它加密或解密。使用自己管理的金鑰時，還能另外規定誰可以用這把金鑰解密，每一次使用也會留下紀錄；代價是停用或刪除金鑰之後，用它加密的資料就讀不出來了，刪錯了救不回來。' },
        { type: 'example', id: 'cld12-encrypt' },
        { type: 'p', text: '先看一個例子：離職的員工還留著一份兩年前下載到自己筆電的會員名單。這份檔案早就離開了白鷺雲，下載時也已經解密，兩種加密都管不到它。能做的是在事前減少能下載的人，並且讓每一次匯出都留下紀錄。' },
        { type: 'callout', tone: 'warning', title: '「資料庫有加密，所以外洩了也沒關係」', text: '靜態加密防的是拿到儲存設備的人，不是拿到權限的人。有權限的請求進來，白鷺雲就會自動解密；請求來自外流的金鑰、公開的設定，還是被入侵的網站，它分不出來。大多數的外洩正是這樣發生的，所以加密要和最小權限、封鎖公開存取一起使用，不能互相取代。' },
      ],
    },
    {
      id: 'cld12-baseline-section', title: '安全基準：把檢查寫成規則',
      blocks: [
        { type: 'p', text: '靠人逐一打開設定頁面檢查，每個人看的東西不一樣，做完三個月又過期了。安全基準（security baseline）把「至少要做到什麼」寫成一條條可以判斷對錯的規則，例如「只收加密連線」「紀錄至少保留 365 天」，就能讓程式每天檢查，也能在報表上看出有沒有進步。' },
        { type: 'p', text: '好的規則有三個特徵：看設定就能判斷，不靠感覺；違反時知道找誰處理；例外寫在核准清單裡，而不是寫在某個人的記憶裡。燈塔書房的六條規則分成四個面向：暴露、加密、紀錄與管理。' },
        { type: 'example', id: 'cld12-baseline' },
        { type: 'p', text: '先看兩個資源。`lighthouse-backups` 登記在核准清單上、只開放給指定的角色、有靜態加密、只收加密連線、紀錄保留 400 天、由維運組負責，六條規則全部通過。`lighthouse-import` 違反兩條：紀錄只保留 90 天，負責人空白。沒有負責人的資源特別麻煩：發現問題時沒有人知道能不能關，於是一直留著。' },
        { type: 'p', text: '「開放的範圍和核准的相同」這條規則有一個盲點：它拿資源去對核准清單，沒有登記的資源對不到，就不會被檢查，看起來像是通過。所以要有另一條規則檢查「登記在核准清單上」。設計基準時都要問：這條規則在資料缺漏的時候，會報錯還是安靜地跳過？' },
        { type: 'p', text: '檢查是事後發現，更好的是一開始就做不出錯誤設定。可以分三層做：' },
        { type: 'list', items: [
          '範本：把加密、紀錄、封鎖公開存取寫進共用的 Terraform 模組，新的資源一建立就符合基準（CLD11）。',
          '審查：合併設定檔之前看計畫，安全群組出現 `0.0.0.0/0`、政策出現 `*` 時，要有另一個人同意（CLD09）。',
          '組織政策：在管理帳號規定任何人都不能做的事，例如不能關閉稽核日誌；就算有人拿到帳號的管理權限也做不到。',
        ] },
      ],
    },
    {
      id: 'cld12-audit-section', title: '稽核日誌：是誰、什麼時候、改了什麼',
      blocks: [
        { type: 'p', text: '稽核日誌（audit log）記錄送到白鷺雲的每一個請求：時間、身分、動作、對象、來源位址，以及成功或被拒絕。它和網站的存取日誌不同：存取日誌記錄顧客看了哪些頁面，稽核日誌記錄誰動了雲端上的資源。' },
        { type: 'table', head: ['種類', '記錄什麼', '在白鷺雲的預設'], rows: [
          ['管理事件', '建立、修改、刪除資源與權限；扮演角色；登入主控台', '一定會記錄'],
          ['資料事件', '讀取、寫入、刪除儲存桶裡的每一個物件；查詢資料', '數量很大、另外收費，預設不記錄；放敏感資料的儲存桶要自己開啟'],
        ] },
        { type: 'p', text: '資料事件預設不記錄，影響很大：沒有開的話，檔案公開之後有沒有人下載過，事後完全查不到，只能當成已經全部外洩來處理。日誌本身也要保護：集中送到另一個帳號、只有安全小組讀得到、保存期間內誰都不能刪。攻擊者拿到權限之後，常會先關掉或刪掉日誌。' },
        { type: 'p', text: '查日誌時，從結果往回找比較快：' },
        { type: 'list', ordered: true, items: [
          '先確定是什麼讓結果成立。一個物件公開需要兩個條件，最後一個條件成立的那一刻，才是它真正公開的時間。',
          '找到那一筆事件，看它的結果是成功還是拒絕。被拒絕的嘗試沒有改變任何東西，但值得另外了解原因。',
          '身分是角色時，用工作階段找到對應的 `iam:AssumeRole`，才知道是哪一個人。',
          '再往後看到關閉為止，數出這段期間外部成功讀取了幾次、來自哪裡。',
        ] },
        { type: 'example', id: 'cld12-audit' },
        { type: 'p', text: '先追一筆不是問題的事件當作練習。編號 7 由 `role-report` 讀取了匯出檔。角色不是人，所以看它的工作階段 `s-90b3`，往前找到編號 4：陳柏翰在 02:21 扮演了 `role-report`。所以 02:31 讀取檔案的是陳柏翰，換成臺灣時間是早上 10:31。報表流程本來就要讀匯出檔，這是正常的工作。' },
        { type: 'callout', tone: 'note', title: '日誌說明發生了什麼，不說明為什麼', text: '查到是誰，不等於知道原因。這個人可能是照著過時的文件操作，也可能是帳號被盜用。先把事實列清楚，再去問當事人，而且把重點放在「為什麼這個角色做得到這件事」。只怪罪某個人，下一個人還是會遇到同樣的設定。' },
      ],
    },
    {
      id: 'cld12-respond-section', title: '發現外洩之後：先止住，再調查',
      blocks: [
        { type: 'p', text: '發現資料正在外洩時，有幾件事的先後不能顛倒。先讓它停止，因為每多公開一分鐘就可能多一次下載；然後保存證據，因為日誌會過期，調查中的操作也可能改動它；接著才是查清楚範圍與原因、依法規判斷要不要通知、修正原因，最後讓同樣的事不容易再發生。' },
        { type: 'p', text: '止血時選影響最小、又能復原的做法。開啟封鎖公開存取，檔案還在、設定也還在，證據沒有消失；直接刪除檔案或整個儲存桶，雖然也不再公開，卻可能連調查需要的資料一起刪掉，也可能中斷其他流程。' },
        { type: 'example', id: 'cld12-respond' },
        { type: 'p', text: '要不要通知會員與主管機關、多久之內通知，由資料保護負責人與法務依適用的法規決定，工程師的責任是提供準確的事實：哪些資料、多少人、從幾點到幾點、有沒有被讀取（MIS15）。' },
        { type: 'callout', tone: 'warning', title: '「檔案已經關起來了，事情就結束了」', text: '關起來只停止了之後的下載，之前下載走的已經收不回來；造成公開的權限也還在，下個月匯出時會再發生一次。要等到範圍查清楚、該通知的通知了、原因修正了，而且有自動檢查會在下次發出警告，這件事才算處理完。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'cld12-q-shared', prompt: '燈塔書房的儲存桶被設成公開，會員名單因此外洩。白鷺雲的機房與平台都正常運作。依共同責任模型，哪一個說法正確？',
      options: [
        '由白鷺雲負責，因為資料存放在它的硬碟上，它應該判斷內容能不能公開',
        '由燈塔書房負責，因為儲存桶的設定、權限與資料都由使用者自己管理',
        '雙方都不必負責，因為沒有任何軟體漏洞，也沒有人破解加密',
        '由瀏覽器的廠商負責，因為它讓沒有登入的人打開了那個網址',
      ],
      answer: 1, explanation: '供應商負責機房、硬體與平台，帳號裡的設定、權限與資料由使用者負責；儲存桶公開與否是使用者的設定。第一個選項不對，平台照設定執行，不會替你判斷內容；第三個選項不對，錯誤設定本來就不是軟體漏洞，仍然有人要負責；第四個選項不對，瀏覽器只是送出一個請求，決定要不要給內容的是儲存桶的設定。',
    },
    {
      id: 'cld12-q-false', prompt: '掃描工具提醒：負載平衡器允許 `0.0.0.0/0` 連 TCP 443。它後面是對所有顧客開放的書店網站。最恰當的處理是什麼？',
      options: [
        '立刻改成只允許辦公室的網段，等到沒有提醒之後再慢慢開放',
        '改成另一個沒有人知道的埠，這樣掃描工具就不會再提醒',
        '把掃描工具裡所有關於 `0.0.0.0/0` 的提醒都關掉，避免干擾',
        '確認這是服務需要的設定，把理由與範圍記在核准清單上',
      ],
      answer: 3, explanation: '公開網站的入口需要讓所有人連到 443，這是符合設計的設定，記下理由，下次直接比對。第一個選項會讓顧客連不上網站；第二個選項同樣讓顧客連不上，而且藏起來的埠不是保護；第三個選項會連真正的問題一起蓋掉，例如管理用的 22 埠對全世界開放。',
    },
    {
      id: 'cld12-q-priority', prompt: '這週只能先修一個。依「誰連得到」與「牽涉的東西」，哪一個最優先？',
      options: [
        '測試帳號的磁碟沒有加密，裡面是程式產生的假資料，登入才看得到',
        '三十個資源沒有寫上負責人的標籤，是這次掃描數量最多的一項',
        '從網際網路連得到的管理主機，它的角色可以修改整個正式帳號',
        '內部報表主機的磁碟沒有加密，上面只有已經公開的銷售排行榜',
      ],
      answer: 2, explanation: '任何人都連得到，而且牽涉整個帳號的管理權限，兩項都是最壞的情況。第一與第四個選項要先進到內部才碰得到，資料也不敏感；第二個選項只是數量多，沒有負責人會拖慢處理，但不會直接讓外人拿到資料。優先順序看暴露程度與影響，不看數量。',
    },
    {
      id: 'cld12-q-rest', prompt: '會員資料庫開啟了靜態加密。下列哪一種狀況，靜態加密確實擋得住？',
      options: [
        '有人拿到一份備份的原始檔案，但沒有金鑰，也沒有帳號的權限',
        '攻擊者利用網站的 SQL 注入漏洞，經由網站查出會員的地址',
        '有人用外流的存取金鑰呼叫 API，而這把金鑰有讀取的權限',
        '應用主機和資料庫之間的連線沒有加密，被內部的設備側錄',
      ],
      answer: 0, explanation: '靜態加密保護存放的資料，拿到原始檔案卻沒有金鑰，就讀不出內容。第二與第三個選項都是經由有權限的身分讀取，伺服器會自動解密再交出內容，要靠修補漏洞、停用金鑰與最小權限；第四個選項是資料正在移動，要靠傳輸中加密。',
    },
    {
      id: 'cld12-q-kms', prompt: '燈塔書房改用自己管理的金鑰加密備份。下列哪一個理解正確？',
      options: [
        '金鑰要和備份放在同一個儲存桶，還原的時候才找得到',
        '可以另外規定誰能用金鑰解密，但刪掉金鑰，備份就讀不出來',
        '有了自己的金鑰之後，儲存桶設成公開也不會有任何影響',
        '金鑰只影響傳輸中的資料，存放的備份還是要另外處理',
      ],
      answer: 1, explanation: '自己管理的金鑰多了一層權限與使用紀錄，代價是金鑰沒了，用它加密的資料也就沒了，所以刪除金鑰要非常小心。第一個選項等於把鑰匙插在門上；第三個選項不對，加密不能取代封鎖公開存取，兩者要一起用；第四個選項說反了，這裡加密的正是存放的備份。',
    },
    {
      id: 'cld12-q-blind', prompt: '基準只有一條規則：「資源開放的範圍和核准清單上寫的相同」，對不到的資源會跳過。工程師昨天臨時建立了一個沒有登記的公開儲存桶。檢查的結果會是什麼？',
      options: [
        '會報錯，因為公開的儲存桶一定會被這條規則抓到',
        '會報錯，因為沒有登記的資源會自動當成不能公開',
        '會自動把這個儲存桶登記到核准清單，並改成私有',
        '不會報錯，要再加一條「登記在核准清單上」的規則',
      ],
      answer: 3, explanation: '這條規則拿資源去對核准清單，沒有登記就對不到，於是跳過，看起來像通過。所以要有另一條規則檢查是否登記。第一與第二個選項都把規則想得比它寫的更聰明；第三個選項不對，檢查只會回報，不會替你登記或修改。設計規則時要問：資料缺漏時，它會報錯還是跳過？',
    },
    {
      id: 'cld12-q-role', prompt: '稽核日誌顯示，`role-export` 在工作階段 `s-1c40` 把一個檔案設成公開。要知道是哪一個人做的，下一步最好怎麼查？',
      options: [
        '用 `s-1c40` 找到 `iam:AssumeRole` 事件，看它的身分',
        '找最後一個修改過 `role-export` 政策的人，這個人就是操作者',
        '看檔案的上傳者是誰，因為只有上傳的人才能修改檔案的 ACL',
        '角色不是人，所以查不出來，只能把這個角色刪掉重新建立',
      ],
      answer: 0, explanation: '扮演角色會留下一筆事件，身分欄是原來的人，工作階段和之後的操作相同，用它就能對回去。第二個選項找到的是設定權限的人，不是操作的人；第三個選項不對，能不能修改 ACL 由權限決定，不是由誰上傳決定；第四個選項不對，查得出來，而且急著刪除角色會讓使用它的流程中斷。',
    },
    {
      id: 'cld12-q-utc', prompt: '客服說檔案是「臺灣時間 12 月 2 日早上 7 點左右」被公開的。稽核日誌使用 UTC。應該看日誌裡哪一段時間？',
      options: [
        '12 月 2 日 07:00 前後，日誌的時間和使用者看到的一定相同',
        '12 月 2 日 15:00 前後，把臺灣時間再加上 8 個小時',
        '12 月 1 日 23:00 前後，把臺灣時間減去 8 個小時',
        '12 月 1 日 07:00 前後，日誌固定會晚一天才寫入',
      ],
      answer: 2, explanation: '臺灣時間比 UTC 快 8 小時，換回 UTC 要減 8：12 月 2 日 07:00 減 8 小時是 12 月 1 日 23:00，連日期都不同。第二個選項方向相反；第一個選項沒有換算；第四個選項把時區當成寫入的延遲。查日誌前先確認時區，不然會在錯的時段裡找不到任何東西，誤以為沒有發生。',
    },
    {
      id: 'cld12-q-first', prompt: '工程師發現一個儲存桶正在公開，裡面有會員的地址。下列哪一個是最好的第一步？',
      options: [
        '先花一天把所有日誌查完，確定是誰做的，再決定要不要關閉',
        '把整個儲存桶刪掉，檔案不存在了，就不會再有人下載',
        '開啟封鎖公開存取，並確認沒有登入的請求已經被拒絕',
        '先發公告告訴所有會員，再開始了解是哪些資料被公開',
      ],
      answer: 2, explanation: '先用影響最小、可以復原的做法讓它停止，並確認真的生效。第一個選項讓檔案再公開一天；第二個選項也停止了公開，但可能刪掉調查需要的資料，也會中斷使用這個儲存桶的流程；第四個選項太早，還不知道範圍就公告，內容可能是錯的，而且檔案這時仍然公開。',
    },
  ],
  cases: {
    scenarios: [findings, encrypt, baseline, audit, respond],
    exercises: [
      {
        id: 'cld12-x-severity', kind: 'classify', scenario: 'cld12-findings', title: '十個發現，各要多快處理',
        statement: '依「嚴重度與處理期限」的決策表，把十個發現各放進一個類別。先問這個設定是不是服務需要的，再看誰連得到，最後看牽涉的東西。',
        items: ['f-export', 'f-bastion', 'f-covers', 'f-https', 'f-redirect', 'f-samples', 'f-db', 'f-ops', 'f-rank', 'f-test'],
        categories: [
          { id: 'critical', label: '嚴重：24 小時內處理' }, { id: 'high', label: '高：7 天內處理' },
          { id: 'medium', label: '中：30 天內處理' }, { id: 'none', label: '不用處理，記下理由' },
        ],
        answer: SEVERITY,
        hints: [
          '先挑出服務需要的設定：顧客要看書封、要連到網站。試閱 PDF 要給顧客「讀」，卡片上說的是哪一種權限？',
          '「誰連得到」看的是入口，不是登不登得進去。沒有開放到網際網路的，就是已經有帳號或已經在內部的人。',
          '「牽涉的東西」除了個人資料，還包括能管理帳號或主機的權限。',
        ],
        explanation: '嚴重的有兩個：`orders-2026-11.csv` 任何人都能下載而且有個人資料；跳板機從網際網路連得到，它的角色可以修改整個正式帳號，雖然登入還要金鑰，入口已經對全世界開放。高的有三個：試閱的儲存桶任何人都能上傳與覆蓋，牽涉的不是個人資料，但檔案可能被換成惡意內容；會員資料庫沒有靜態加密，只有內部碰得到，但裡面是個人資料；維運群組的政策什麼都能做，要先有帳號才用得到，但牽涉的是管理權限。中的有兩個：排行榜的磁碟與假會員的快照，都要先進到內部，資料也不敏感。不用處理的有三個：書封、443 的入口，以及 80 的轉址。80 看起來不安全，但它只把瀏覽器帶到 HTTPS，沒有提供任何內容。',
        mistakes: [
          { answer: { ...SEVERITY, 'f-covers': 'high' }, rule: 'classify.category', why: '看到公開就當成問題；已上架的書封本來就要給顧客看，是服務需要的設定。' },
          { answer: { ...SEVERITY, 'f-samples': 'none' }, rule: 'classify.category', why: '以為試閱本來就公開，所以不用處理；需要公開的是讀取，這裡開放的是上傳與覆蓋。' },
          { answer: { ...SEVERITY, 'f-bastion': 'high' }, rule: 'classify.category', why: '以為登入還要金鑰，所以沒有那麼急；判斷看的是連不連得到，而且牽涉整個帳號的管理權限。' },
          { answer: { ...SEVERITY, 'f-test': 'high' }, rule: 'classify.category', why: '看到「會員」就當成個人資料；快照的內容是程式產生的假會員。' },
          { answer: { ...SEVERITY, 'f-redirect': 'medium' }, rule: 'classify.category', why: '看到 80 埠就認為沒有加密；它只回應轉址，把瀏覽器帶到 HTTPS，是服務需要的設定。' },
        ],
      },
      {
        id: 'cld12-x-encrypt', kind: 'classify', scenario: 'cld12-encrypt', title: '哪一種加密擋得住',
        statement: '把八種狀況各放進一個類別：傳輸中加密擋得住、靜態加密擋得住，或兩種加密都擋不住，要靠別的設定。判斷時想一想，資料在這時候是正在移動、存放在設備上，還是由伺服器解密後交出來。',
        items: ['e-wifi', 'e-disk', 'e-key', 'e-fake', 'e-public', 'e-backup', 'e-sqli', 'e-vpn'],
        categories: [
          { id: 'transit', label: '傳輸中加密擋得住' }, { id: 'rest', label: '靜態加密擋得住' }, { id: 'neither', label: '兩種加密都擋不住' },
        ],
        answer: STOPS,
        hints: [
          '對方是在網路上側錄或冒充，還是拿到了存放資料的東西？',
          '如果請求經過正常的 API 或網站，而且有權限，白鷺雲會怎麼處理加密的資料？',
        ],
        explanation: '傳輸中加密擋得住三種：咖啡店的側錄、線路上被入侵的設備，以及假網站。假網站沒有這個網域的有效憑證，瀏覽器會拒絕連線或顯示警告，所以 TLS 不只讓人看不懂內容，也確認了對方是誰。靜態加密擋得住兩種：撿走的硬碟與複製走的備份，對方只有原始資料、沒有金鑰。兩種都擋不住的有三種：外流的金鑰、公開的檔案與 SQL 注入，它們都經由正常的路徑提出有權限的請求，白鷺雲會自動解密再交出內容。這三種要分別靠停用金鑰與最小權限、封鎖公開存取，以及修補網站程式。',
        mistakes: [
          { answer: { ...STOPS, 'e-public': 'rest' }, rule: 'classify.category', why: '以為檔案在磁碟上是加密的，下載的人就看不懂；公開之後任何人的讀取都算有權限，伺服器會先解密再送出。' },
          { answer: { ...STOPS, 'e-key': 'rest' }, rule: 'classify.category', why: '以為加密擋得住外流的存取金鑰；存取金鑰證明的是身分，不是解密用的金鑰，有權限的請求會拿到解密後的內容。' },
          { answer: { ...STOPS, 'e-fake': 'neither' }, rule: 'classify.category', why: '以為 TLS 只負責讓人看不懂內容；它也用憑證確認伺服器的身分，假網站拿不出有效的憑證。' },
          { answer: { ...STOPS, 'e-backup': 'transit' }, rule: 'classify.category', why: '看到「複製走」就當成傳輸；對方拿到的是存放在設備上的原始檔案，擋住它的是靜態加密。' },
        ],
      },
      {
        id: 'cld12-x-baseline', kind: 'table', scenario: 'cld12-baseline', title: '用安全基準檢查十二個資源',
        statement: '依「資源清單」「核准清單」與規則庫，列出違反「開啟靜態加密」的資源、違反「開放的範圍和核准的相同」的資源（填資源名稱，以頓號或逗號分隔，順序不拘），再算出六條規則全部通過的資源有幾個，以及通過的比例。比例以十二個資源為分母，四捨五入到小數第一位。',
        blanks: [
          { id: 'rest', label: '沒有開啟靜態加密的資源', query: violations(['b-rest']) },
          { id: 'reach', label: '開放的範圍和核准的不同的資源', query: violations(['b-reach']) },
          { id: 'passing', label: '六條規則全部通過的資源（個）', query: { query: 'violations', table: 'resources', rules: ALL_RULES, metric: 'passing', unit: '個' } },
          { id: 'rate', label: '通過的比例（%）', query: { query: 'ratio', of: { query: 'violations', table: 'resources', rules: ALL_RULES, metric: 'passing' }, to: { query: 'count', table: 'resources' }, percent: true, decimals: 1, unit: '%' } },
        ],
        hints: [
          '「不適用」不算違反：負載平衡器不存放資料。',
          '開放的範圍要逐列和核准清單比對：核准的就是「任何人」時，開放給任何人沒有違反。',
          '沒有登記的資源，在「開放的範圍」這條規則裡會跳過，但它違反了另一條規則，所以不算全部通過。',
        ],
        explanation: '沒有靜態加密的是 `lighthouse-orders` 與 `report-disk`；`lb-shop` 是不適用，不算違反。開放的範圍和核准的不同的是 `lighthouse-exports`（核准給指定的角色，實際是任何人）與 `bastion-1`（核准給辦公室，實際是任何人）；`lighthouse-covers`、`lighthouse-samples`、`lb-shop` 也開放給任何人，但那是核准的。`tmp-vendor-1130` 沒有登記，這條規則不會檢查它。全部通過的有 5 個：`lighthouse-covers`、`lighthouse-samples`、`lighthouse-backups`、`lb-shop`、`lighthouse-audit`，比例是 5 ÷ 12 ＝ 41.7%。這個數字適合拿來看每個月有沒有進步，不適合拿來決定先修哪一個：只剩一個違反時，它也可能是最嚴重的那一個。',
        mistakes: [
          { answer: { ...BASELINE, reach: 'lighthouse-covers、lighthouse-samples、lighthouse-exports、bastion-1、lb-shop' }, rule: 'value.wrong', why: '把開放給任何人的資源全部列出來；要和核准清單比對，書封、試閱與網站入口本來就核准給任何人。' },
          { answer: { ...BASELINE, reach: 'lighthouse-exports、bastion-1、tmp-vendor-1130' }, rule: 'value.wrong', why: '把沒有登記的資源也算進來；對不到核准清單的資源不在這條規則檢查，它違反的是「登記在核准清單上」。' },
          { answer: { ...BASELINE, rest: 'lighthouse-orders、report-disk、lb-shop' }, rule: 'value.wrong', why: '把「不適用」當成沒有開啟；負載平衡器不存放資料，沒有東西需要靜態加密。' },
          { answer: { ...BASELINE, passing: '6', rate: '50' }, rule: 'value.wrong', why: '把 `lighthouse-import` 也算成通過；它的加密與開放範圍都對，但紀錄只保留 90 天，也沒有負責人。' },
        ],
      },
      {
        id: 'cld12-x-rules', kind: 'rules', scenario: 'cld12-baseline', table: 'resources', title: '這週先處理「外人可能碰到資料」的資源',
        statement: '安全小組這週先處理三種資源：開放的範圍比核准的寬、根本沒有登記過所以沒有人知道該開放給誰，以及還接受沒有加密的連線。靜態加密、紀錄保留與負責人排在下一週。從規則庫選出最多三條規則，讓它們抓到的資源恰好是這三種：一個都不漏，也不多抓。',
        bank: ALL_RULES,
        reference: ['b-register', 'b-reach', 'b-transit'], max: 3,
        hints: [
          '把三種資源各找一條規則對應。',
          '「開放的範圍和核准的相同」遇到沒有登記的資源會跳過，那種資源要靠哪一條規則？',
        ],
        explanation: '參考的規則是登記在核准清單上、開放的範圍和核准的相同、只收加密連線，抓到四個資源：`lighthouse-exports` 與 `bastion-1` 開放得比核准的寬；`tmp-vendor-1130` 沒有登記，是 11 月 30 日臨時替廠商建立的儲存桶；`search-1` 還接受明文連線。少選「登記在核准清單上」會漏掉 `tmp-vendor-1130`，因為範圍那條規則對不到它就跳過了。用「有負責人」代替也不行：`tmp-vendor-1130` 有負責人，抓不到；反而會多抓 `lighthouse-import`。「開啟靜態加密」會多抓 `lighthouse-orders` 與 `report-disk`，它們要修，但排在下一週。',
        mistakes: [
          { answer: pick('b-reach', 'b-transit'), rule: 'rules.missed', why: '以為範圍那條規則也會抓到沒有登記的資源；對不到核准清單時它會跳過，`tmp-vendor-1130` 就漏掉了。' },
          { answer: pick('b-owner', 'b-reach', 'b-transit'), rule: 'rules.missed', why: '以為沒有登記的資源就沒有負責人；`tmp-vendor-1130` 有負責人，只是沒有登記。' },
          { answer: pick('b-register', 'b-reach', 'b-rest'), rule: 'rules.missed', why: '把靜態加密當成連線加密；`search-1` 的磁碟有加密，問題是它接受明文連線。' },
          { answer: pick('b-register', 'b-reach', 'b-transit', 'b-rest'), rule: 'rules.too-many', why: '把兩種加密都選進來；靜態加密排在下一週，而且超過三條的上限。' },
        ],
      },
      {
        id: 'cld12-x-trace', kind: 'table', scenario: 'cld12-audit', title: '是誰公開了匯出檔',
        statement: '依「12 月 1 日的稽核日誌」，查出 `orders-2026-11.csv` 從哪一筆事件開始公開、實際操作的是哪一個人、公開期間有幾次不帶身分的成功讀取，以及哪一筆事件讓它不再公開。事件填編號，人填姓名；次數只填數字（可以加「次」）。',
        blanks: [
          { id: 'opened', label: '檔案從哪一筆事件開始公開（編號）', query: { query: 'cell', table: 'log', column: '編號', where: [{ column: '動作', op: '==', value: 'ACL 設為公開讀取' }, { column: '結果', op: '==', value: '成功' }] } },
          { id: 'who', label: '實際操作的人', query: { query: 'cell', table: 'log', column: '身分', where: [{ column: '動作', op: '==', value: 'iam:AssumeRole' }, { column: '工作階段', op: '==', value: 's-7f21' }] } },
          { id: 'reads', label: '公開期間，匿名成功讀取這個檔案的次數（次）', query: { query: 'count', table: 'log', unit: '次', where: [{ column: '身分', op: '==', value: '匿名' }, { column: '對象', op: '==', value: 'orders-2026-11.csv' }, { column: '結果', op: '==', value: '成功' }] } },
          { id: 'closed', label: '哪一筆事件讓檔案不再公開（編號）', query: { query: 'cell', table: 'log', column: '編號', where: [{ column: '動作', op: '==', value: '開啟封鎖公開存取' }] } },
        ],
        hints: [
          '公開需要兩個條件：封鎖關閉，而且 ACL 是公開讀取。第一個條件在編號 1 就成立了，第二個呢？記得看結果欄。',
          '那一筆事件的身分是角色。看它的工作階段，再往前找同一個工作階段的 `iam:AssumeRole`。',
          '數讀取次數時看三欄：身分是匿名、對象是這個檔案、結果是成功。',
        ],
        explanation: '編號 1 關閉了儲存桶的封鎖，但這時檔案的 ACL 還是私有的，所以沒有公開；編號 2 想把 ACL 設成公開，結果是拒絕，什麼都沒改變；編號 6 才真的把 ACL 設成公開讀取，兩個條件都成立，檔案從 02:26（臺灣時間早上 10:26）開始公開。編號 6 的身分是 `role-export`，工作階段是 `s-7f21`，對回編號 3，扮演這個角色的是黃冠宇。公開期間匿名成功讀取了 3 次：編號 8、10、11，來自兩個位址；編號 9 讀的是另一個檔案而且被拒絕，編號 14 發生在封鎖開啟之後，編號 7、12 是有身分的同事。編號 13 開啟封鎖，檔案不再公開。要修的不只是這個檔案：匯出角色的工作是上傳檔案，不需要修改 ACL 的權限；林書妍為什麼在編號 1 關閉封鎖，也要一起了解。',
        mistakes: [
          { answer: { ...TRACE, opened: '1' }, rule: 'value.wrong', why: '把關閉封鎖當成公開的時間；那時檔案的 ACL 還是私有的，兩個條件要都成立才會公開。' },
          { answer: { ...TRACE, opened: '2', who: '陳柏翰' }, rule: 'value.wrong', why: '找到第一筆「ACL 設為公開讀取」就停下來；它的結果是拒絕，沒有改變任何設定。' },
          { answer: { ...TRACE, who: 'role-export' }, rule: 'value.wrong', why: '填了角色的名稱；角色不是人，要用工作階段 `s-7f21` 對回扮演它的人。' },
          { answer: { ...TRACE, reads: '5' }, rule: 'value.wrong', why: '把每一筆匿名的請求都算進去；編號 9 與 14 的結果是拒絕，對方沒有拿到內容。' },
        ],
      },
      {
        id: 'cld12-x-respond', kind: 'order', scenario: 'cld12-respond', title: '排出處理外洩的順序',
        statement: '把八件事排成合理的順序：先止住外洩，再保存證據、查清楚範圍與原因，然後通知、修正，最後預防與檢討。有些步驟的先後可以互換，只要不違反必要的先後關係都算對。',
        items: ['r-trace', 'r-review', 'r-cause', 'r-verify', 'r-notify', 'r-guard', 'r-close', 'r-keep'],
        before: [
          ['r-close', 'r-verify'], ['r-close', 'r-keep'], ['r-keep', 'r-trace'], ['r-trace', 'r-notify'],
          ['r-trace', 'r-cause'], ['r-cause', 'r-guard'], ['r-guard', 'r-review'], ['r-notify', 'r-review'], ['r-verify', 'r-trace'],
        ],
        hints: [
          '檔案現在還公開著。哪一件事能讓它停止，又不會破壞證據？',
          '卡片上寫著「保存下來的日誌」「查到的範圍」「查到的原因」，表示它們要等另一件事先完成。',
          '檢討會要看完整的時間線和已經完成的改善，所以放在最後。',
        ],
        explanation: '一種順序是：開啟封鎖、確認生效、保存日誌、查出時間與範圍、通知資料保護負責人、修正匯出角色的權限、加上防護與自動檢查、檢討。止血一定在最前面，關閉之後要確認真的生效，不要只看設定畫面；查日誌之前先保存一份，因為日誌會過期，調查時也可能動到。通知與修正權限都要等查出範圍與原因，但兩者誰先都可以，也能由不同的人同時進行。「確認生效」和「保存日誌」也可以互換。檢討放在最後，才看得到完整的時間線，也才能確認改善真的做完了。',
        mistakes: [
          { answer: { order: ['r-keep', 'r-trace', 'r-close', 'r-verify', 'r-notify', 'r-cause', 'r-guard', 'r-review'].join(',') }, rule: 'order.before', why: '先查完是誰做的才關閉；調查的這段時間檔案一直公開，可能又被下載好幾次。' },
          { answer: { order: ['r-close', 'r-verify', 'r-trace', 'r-keep', 'r-notify', 'r-cause', 'r-guard', 'r-review'].join(',') }, rule: 'order.before', why: '查完才保存日誌；日誌可能過期或在調查時被改動，先保存一份，再從那一份查。' },
          { answer: { order: ['r-close', 'r-verify', 'r-keep', 'r-cause', 'r-trace', 'r-notify', 'r-guard', 'r-review'].join(',') }, rule: 'order.before', why: '還沒查出原因就修正權限；要先從日誌知道是哪個角色、用了哪個動作，才知道該收回什麼。' },
          { answer: { order: ['r-close', 'r-verify', 'r-keep', 'r-trace', 'r-notify', 'r-review', 'r-cause', 'r-guard'].join(',') }, rule: 'order.before', why: '通知完就開檢討會，權限與防護都還沒有改；檢討要看完整的時間線與已經完成的改善，才能決定還缺什麼。' },
        ],
      },
    ],
  },
};
