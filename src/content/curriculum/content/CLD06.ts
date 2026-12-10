import type { LessonContent } from '../schema';
import type { CaseOption, CaseScenario } from '@/lib/case/types';

/**
 * CLD06 物件儲存. A case-analysis lesson (CA1 a classification, CA7 derived columns, bins and totals, CA8 a bar chart,
 * CA2 a decision table and a rule column) on 「燈塔書房」 and the made-up provider 「白鷺雲」's object storage 「鷺倉」
 * (CLD01–CLD05's; production account lighthouse-prod in egret-central-1, CLD05's buckets lighthouse-covers and
 * lighthouse-backups). Storage classes and every price are this course's teaching numbers: 標準 0.8, 低頻存取 0.4,
 * 封存 0.1 元 per GB a month (30 days); retrieval 0, 0.2 and 1 元 per GB; minimum storage 30 and 90 days.
 * Scenarios: ten workloads (鷺倉 or 鷺碟, five each); three data sets × three classes (a worked example, derived columns
 * shown: monthly 400, 600, 2,050 for the samples, 1,600, 1,000, 1,200 for the old logs, 4,800, 2,404, 620 for the
 * backups); the backups' lifecycle (滿 30 天 低頻存取, 滿 90 天 封存, 滿 365 天 刪除) on nine sampled backups and six
 * months of the bucket's bill with a bar chart of each class's cost; the public-access decision table (P1 account block
 * → 不公開, P2 bucket block → 不公開, P3–P5 by policy and ACL; 16 combinations, complete, no contradiction; the exercise
 * blanks P2 and P4) with ten objects whose result is a hidden rule column; seven pre-signed links on 12 月 3 日.
 * Values the explanations quote are the engine's (src/lib/case/derive.ts, query.ts): the sampled backups' classes 標準 ×2,
 * 低頻存取 ×3 (30, 60, 89 days), 封存 ×4 (90, 183, 275, 364 days); storage 67.4 元 (144.0 if all were 標準); retrieving
 * orders-2026-09-02.dump (90 days, 封存) 20 元, orders-2026-09-03.dump (89 days) 4 元; the bill 6,240, 6,720, 7,200 before
 * the rule and 1,516, 1,542, 1,568 after (4,626). Public objects O1, O3, O5; ACL 公開讀取 but not public O7, O9, O10;
 * public with personal data O5. Links: L3 set to expire at 21 點; ending early L3, L4, L6, L7; opened at or after the set
 * expiry L2; opened at or after the credential's expiry L4, L6. The text's worked lookups are objects not in the inventory.
 */

/** Section 1: ten workloads, five for 鷺倉 and five for a 鷺碟 disk with a file system. */
const store: CaseScenario = {
  id: 'cld06-store', title: '燈塔書房要存放的十種資料',
  description: '燈塔書房的工程師列出十種要放到白鷺雲的資料，準備決定每一種放在物件儲存「鷺倉」，還是掛在鷺機虛擬機上的磁碟「鷺碟」（上面是一般的檔案系統）。鷺倉以 HTTP 請求整個上傳、整個讀取一個物件，屬於一個區域、自動分散在幾個可用區；鷺碟掛在一台虛擬機上，屬於一個可用區，可以改寫檔案中的任何一小段。',
  cards: [
    { id: 'c-covers', text: '書封圖片：上傳一次之後很少修改，每天被顧客的瀏覽器與 CDN 讀取上萬次。' },
    { id: 'c-index', text: '在鷺機上自己架設的搜尋引擎的索引檔：程式每秒在檔案中間改寫幾百個小區塊。' },
    { id: 'c-backup', text: '每天凌晨匯出的訂單資料庫備份：要保存一年，而且整個可用區故障時也必須還在。' },
    { id: 'c-applog', text: 'nginx 正在寫入的存取日誌：每個請求在檔案的結尾追加一行。' },
    { id: 'c-oldlog', text: '已經輪替並壓縮好的舊日誌：寫完就不再修改，要留給稽核查詢兩年。' },
    { id: 'c-os', text: '虛擬機的作業系統與安裝好的套件。' },
    { id: 'c-samples', text: '試閱 PDF：每本書一個檔案，讓顧客下載，總量每個月都在增加。' },
    { id: 'c-legacy', text: '舊的進銷存系統：要求一個可以掛載的目錄，匯入時先鎖定檔案，完成後把整個資料夾改名。' },
    { id: 'c-shared', text: '網站的商品圖片：三台網站主機都要讀到同一批檔案，主機的台數會隨流量自動增減。' },
    { id: 'c-scratch', text: '產生月報時的暫存檔：程式反覆開啟、改寫同一個檔案，月報做完就刪除。' },
  ],
};

/** Section 2, worked (derived columns shown): three data sets in each of the three classes. */
const classes: CaseScenario = {
  id: 'cld06-classes', title: '三批資料放在哪個儲存類別最省',
  description: '鷺倉有三個儲存類別（本課的教學模型，價格是虛構的數字）：標準每 GB 每月 0.8 元，讀取不另外收費；低頻存取每 GB 每月 0.4 元，每讀取 1 GB 收取回費 0.2 元；封存每 GB 每月 0.1 元，每讀取 1 GB 收取回費 1 元，而且要先申請取回、約 5 小時後才能讀。下表把燈塔書房的三批資料分別放進三個類別試算一個月的費用：試閱 PDF 常被顧客下載，舊日誌偶爾被查，訂單備份每月只做一次還原演練。',
  tables: [{
    id: 'choice', title: '三批資料在三個類別的每月費用（試算）',
    head: ['資料', '類別', '存放量（GB）', '每月讀取量（GB）', '每 GB 月費（元）', '每 GB 取回費（元）'],
    numeric: ['存放量（GB）', '每月讀取量（GB）', '每 GB 月費（元）', '每 GB 取回費（元）'],
    rows: [
      ['試閱 PDF', '標準', '500', '2000', '0.8', '0'], ['試閱 PDF', '低頻存取', '500', '2000', '0.4', '0.2'], ['試閱 PDF', '封存', '500', '2000', '0.1', '1'],
      ['舊日誌', '標準', '2000', '1000', '0.8', '0'], ['舊日誌', '低頻存取', '2000', '1000', '0.4', '0.2'], ['舊日誌', '封存', '2000', '1000', '0.1', '1'],
      ['訂單備份', '標準', '6000', '20', '0.8', '0'], ['訂單備份', '低頻存取', '6000', '20', '0.4', '0.2'], ['訂單備份', '封存', '6000', '20', '0.1', '1'],
    ],
    derive: [
      { name: '儲存費（元）', op: 'mul', a: { column: '存放量（GB）' }, b: { column: '每 GB 月費（元）' }, decimals: 0, show: true },
      { name: '取回費（元）', op: 'mul', a: { column: '每月讀取量（GB）' }, b: { column: '每 GB 取回費（元）' }, decimals: 0, show: true },
      { name: '每月合計（元）', op: 'add', a: { column: '儲存費（元）' }, b: { column: '取回費（元）' }, decimals: 0, show: true },
    ],
  }],
};

/**
 * Section 3 and the exercise: nine sampled backups as of 2026-12-01 (classes, prices and fees hidden, derived by the
 * lifecycle rule as bins) and the bucket's bill for six months (each class's cost shown and charted; the total hidden).
 */
const lifecycle: CaseScenario = {
  id: 'cld06-lifecycle', title: 'lighthouse-backups 的生命週期規則',
  description: '正式帳號 `lighthouse-prod` 的儲存桶 `lighthouse-backups` 存放訂單資料庫每天凌晨的備份，依規定保存一年。原本所有備份都放在標準類別、從不刪除；9 月 1 日起啟用生命週期規則 `backups-retention`：物件建立滿 30 天移到低頻存取，滿 90 天移到封存，滿 365 天刪除（「滿 30 天」包含剛好 30 天）。第一張表是 12 月 1 日從儲存桶抽查的九份備份與它們建立後的天數；第二張表是這個儲存桶最近六個月、各類別的平均存放量與儲存費。價格同上一節（標準 0.8、低頻存取 0.4、封存 0.1 元／GB·月；取回費低頻存取 0.2、封存 1 元／GB），都是教學用的虛構數字。',
  tables: [
    {
      id: 'sample', title: '12 月 1 日抽查的九份備份', head: ['備份物件', '大小（GB）', '建立後的天數'], numeric: ['大小（GB）', '建立後的天數'],
      rows: [
        ['orders-2026-11-30.dump', '22', '1'], ['orders-2026-11-02.dump', '22', '29'], ['orders-2026-11-01.dump', '21', '30'],
        ['orders-2026-10-02.dump', '21', '60'], ['orders-2026-09-03.dump', '20', '89'], ['orders-2026-09-02.dump', '20', '90'],
        ['orders-2026-06-01.dump', '19', '183'], ['orders-2026-03-01.dump', '18', '275'], ['orders-2025-12-02.dump', '17', '364'],
      ],
      derive: [
        { name: '類別', op: 'bin', a: '建立後的天數', bins: [{ min: '365', label: '已刪除' }, { min: '90', label: '封存' }, { min: '30', label: '低頻存取' }, { min: '0', label: '標準' }] },
        { name: '每 GB 月費（元）', op: 'bin', a: '建立後的天數', bins: [{ min: '365', label: '0' }, { min: '90', label: '0.1' }, { min: '30', label: '0.4' }, { min: '0', label: '0.8' }] },
        { name: '12 月的儲存費（元）', op: 'mul', a: { column: '大小（GB）' }, b: { column: '每 GB 月費（元）' }, decimals: 1 },
        { name: '每 GB 取回費（元）', op: 'bin', a: '建立後的天數', bins: [{ min: '90', label: '1' }, { min: '30', label: '0.2' }, { min: '0', label: '0' }] },
        { name: '取回費（元）', op: 'mul', a: { column: '大小（GB）' }, b: { column: '每 GB 取回費（元）' }, decimals: 1 },
      ],
    },
    {
      id: 'bill', title: 'lighthouse-backups 最近六個月的存放量與儲存費', head: ['月份', '生命週期規則', '標準（GB）', '低頻存取（GB）', '封存（GB）'],
      numeric: ['標準（GB）', '低頻存取（GB）', '封存（GB）'],
      rows: [
        ['2026-06', '未啟用', '7800', '0', '0'], ['2026-07', '未啟用', '8400', '0', '0'], ['2026-08', '未啟用', '9000', '0', '0'],
        ['2026-09', '已啟用', '620', '1200', '5400'], ['2026-10', '已啟用', '640', '1220', '5420'], ['2026-11', '已啟用', '660', '1240', '5440'],
      ],
      derive: [
        { name: '標準費（元）', op: 'mul', a: { column: '標準（GB）' }, b: { value: '0.8' }, decimals: 0, show: true },
        { name: '低頻存取費（元）', op: 'mul', a: { column: '低頻存取（GB）' }, b: { value: '0.4' }, decimals: 0, show: true },
        { name: '封存費（元）', op: 'mul', a: { column: '封存（GB）' }, b: { value: '0.1' }, decimals: 0, show: true },
        { name: '標準＋低頻存取（元）', op: 'add', a: { column: '標準費（元）' }, b: { column: '低頻存取費（元）' }, decimals: 0 },
        { name: '儲存費合計（元）', op: 'add', a: { column: '標準＋低頻存取（元）' }, b: { column: '封存費（元）' }, decimals: 0 },
      ],
    },
  ],
  charts: [{ id: 'bill-bars', title: '每月的儲存費（依類別）', table: 'bill', kind: 'bar', x: '月份', series: ['標準費（元）', '低頻存取費（元）', '封存費（元）'] }],
};

/** Section 5: the public-access decision table (P2 and P4 are the exercise's blanks) and ten objects of two accounts. */
const access: CaseScenario = {
  id: 'cld06-public', title: '誰讀得到：燈塔書房的十個物件',
  description: '鷺倉判斷一個沒有帶任何身分的請求（匿名請求）能不能讀到物件，要看四個設定（本課的教學模型）：帳號的封鎖公開存取、儲存桶的封鎖公開存取、儲存桶政策裡有沒有對這個物件「允許所有人讀取」的陳述，以及物件自己的 ACL。封鎖公開存取開啟時，不論政策與 ACL 怎麼寫都不公開；兩層封鎖都關閉時，政策或 ACL 任何一個公開，物件就公開。正式帳號 `lighthouse-prod` 為了讓 `published/` 底下的封面公開，關閉了帳號層級的封鎖，所以每個儲存桶自己的封鎖變得很重要；`lighthouse-covers` 的政策只對 `published/*` 允許所有人讀取。`lighthouse-exports` 的封鎖在 11 月被一位工程師關掉，原本是為了把報表分享給會計師。開發帳號 `lighthouse-dev` 開啟了帳號層級的封鎖。決策表中的「？」要在練習中補完。',
  tables: [{
    id: 'objects', title: '十個物件的公開設定', head: ['代號', '物件', '帳號', '帳號的封鎖', '儲存桶的封鎖', '儲存桶政策', '物件的 ACL', '含個人資料'],
    rows: [
      ['O1', 'lighthouse-covers/published/9789860000123.jpg', 'lighthouse-prod', '關閉', '關閉', '允許所有人讀取', '私有', '否'],
      ['O2', 'lighthouse-covers/drafts/9789860000130.jpg', 'lighthouse-prod', '關閉', '關閉', '沒有公開的陳述', '私有', '否'],
      ['O3', 'lighthouse-samples/9789860000123-preview.pdf', 'lighthouse-prod', '關閉', '關閉', '沒有公開的陳述', '公開讀取', '否'],
      ['O4', 'lighthouse-samples/9789860000147-full.pdf', 'lighthouse-prod', '關閉', '關閉', '沒有公開的陳述', '私有', '否'],
      ['O5', 'lighthouse-exports/orders-2026-11.csv', 'lighthouse-prod', '關閉', '關閉', '沒有公開的陳述', '公開讀取', '是'],
      ['O6', 'lighthouse-exports/members-2026-11.csv', 'lighthouse-prod', '關閉', '關閉', '沒有公開的陳述', '私有', '是'],
      ['O7', 'lighthouse-backups/orders-2026-11-30.dump', 'lighthouse-prod', '關閉', '開啟', '沒有公開的陳述', '公開讀取', '是'],
      ['O8', 'lighthouse-logs/cdn-2026-11-30.log.gz', 'lighthouse-prod', '關閉', '開啟', '允許所有人讀取', '私有', '是'],
      ['O9', 'lighthouse-dev-scratch/test-covers.zip', 'lighthouse-dev', '開啟', '關閉', '允許所有人讀取', '公開讀取', '否'],
      ['O10', 'lighthouse-dev-scratch/fake-members.csv', 'lighthouse-dev', '開啟', '關閉', '沒有公開的陳述', '公開讀取', '否'],
    ],
    derive: [{ name: '匿名讀取的結果', op: 'rule', table: 'access', inputs: { account: '帳號的封鎖', bucket: '儲存桶的封鎖', policy: '儲存桶政策', acl: '物件的 ACL' } }],
  }],
  decisionTables: [{
    id: 'access', title: '物件是否公開（本課的教學模型）',
    conditions: [
      { id: 'account', label: '帳號的封鎖公開存取', values: ['開啟', '關閉'] },
      { id: 'bucket', label: '儲存桶的封鎖公開存取', values: ['開啟', '關閉'] },
      { id: 'policy', label: '儲存桶政策對這個物件', values: ['允許所有人讀取', '沒有公開的陳述'] },
      { id: 'acl', label: '物件的 ACL', values: ['公開讀取', '私有'] },
    ],
    actions: [{ id: 'public', label: '公開' }, { id: 'private', label: '不公開' }],
    rules: [
      { id: 'P1', when: { account: '開啟' }, then: ['private'] },
      { id: 'P2', when: { bucket: '開啟' }, then: ['private'] },
      { id: 'P3', when: { account: '關閉', bucket: '關閉', policy: '允許所有人讀取' }, then: ['public'] },
      { id: 'P4', when: { account: '關閉', bucket: '關閉', policy: '沒有公開的陳述', acl: '公開讀取' }, then: ['public'] },
      { id: 'P5', when: { account: '關閉', bucket: '關閉', policy: '沒有公開的陳述', acl: '私有' }, then: ['private'] },
    ],
  }],
};

/** Section 6: seven pre-signed links on 2026-12-03 (whole hours); the set expiry is a hidden derived column. */
const presign: CaseScenario = {
  id: 'cld06-presign', title: '12 月 3 日簽出的七個預簽章網址',
  description: '下表是 12 月 3 日燈塔書房簽出的七個預簽章網址，時間都取整點、都在同一天。網址設定的到期時間 ＝ 簽發時間 ＋ 有效時間；到了到期時間就失效。燈塔書房的人與程式都用暫時憑證：編輯與會計以 SSO 登入取得，書店網站用鷺機的執行角色取得（CLD05）。白鷺雲的規則（本課的教學模型）：用暫時憑證簽的網址，到了簽章憑證的到期時間也會失效，即使網址設定的到期時間還沒到。編輯張雅筑與會計吳佩芸都是虛構的人物。',
  tables: [{
    id: 'links', title: '七個預簽章網址', head: ['連結', '用途', '簽章的身分', '簽發（點）', '有效時間（小時）', '簽章憑證到期（點）', '對方開啟（點）'],
    numeric: ['簽發（點）', '有效時間（小時）', '簽章憑證到期（點）', '對方開啟（點）'],
    rows: [
      ['L1', '請出版社確認新書封面的草稿', '編輯張雅筑（SSO）', '9', '4', '17', '11'],
      ['L2', '請出版社確認另一張封面草稿', '編輯張雅筑（SSO）', '10', '3', '17', '14'],
      ['L3', '給會計師的 11 月發票匯出', '會計吳佩芸（SSO）', '13', '8', '18', '17'],
      ['L4', '給會計師的 11 月退款明細', '會計吳佩芸（SSO）', '13', '8', '18', '20'],
      ['L5', '顧客下載已購買的電子書', '書店網站（執行角色）', '15', '1', '16', '15'],
      ['L6', '另一位顧客下載已購買的電子書', '書店網站（執行角色）', '20', '3', '21', '22'],
      ['L7', '請出版社確認第三張封面草稿', '編輯張雅筑（SSO）', '16', '2', '17', '16'],
    ],
    derive: [{ name: '設定的到期（點）', op: 'add', a: { column: '簽發（點）' }, b: { column: '有效時間（小時）' }, decimals: 0 }],
  }],
};

const PLACES: CaseOption[] = [{ id: 'object', label: '鷺倉（物件儲存）' }, { id: 'disk', label: '鷺碟（虛擬機上的檔案系統）' }];
const PLACE_ANSWER = { 'c-covers': 'object', 'c-index': 'disk', 'c-backup': 'object', 'c-applog': 'disk', 'c-oldlog': 'object', 'c-os': 'disk',
  'c-samples': 'object', 'c-legacy': 'disk', 'c-shared': 'object', 'c-scratch': 'disk' };

/** The lifecycle exercise's values, as a learner types them (the reference is computed by the engine). */
const LIFE = { cls: '低頻存取', archived: '4', fee: '67.4', restore: '20', after: '4626' };

const ACCESS_IDS = ['public', 'private'];
/** One rule of the decision-table exercise as a learner fills it: its four conditions and the one action it gives. */
const fill = (rule: string, account: string, bucket: string, policy: string, acl: string, action: string): Record<string, string> => ({
  [`${rule}.account`]: account, [`${rule}.bucket`]: bucket, [`${rule}.policy`]: policy, [`${rule}.acl`]: acl,
  ...Object.fromEntries(ACCESS_IDS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});
const P2 = fill('P2', '-', '開啟', '-', '-', 'private');
const P4 = fill('P4', '關閉', '關閉', '沒有公開的陳述', '公開讀取', 'public');

const OBJECTS = { open: 'O1、O3、O5', blocked: 'O7、O9、O10', leak: 'O5' };
const LINKS = { expire: '21', early: 'L3、L4、L6、L7', late: 'L2', cred: 'L4、L6' };

export const CLD06: LessonContent = {
  lessonId: 'CLD06',
  motivation: '燈塔書房在白鷺雲上存的檔案越來越多：書封圖片、試閱 PDF、每天的訂單資料庫備份、輪替下來的日誌，還有給會計師的報表。這些檔案放在物件儲存「鷺倉」，用多少付多少，看起來不必管；但月底的帳單顯示，一整年的備份全都放在最貴的類別，一次盤點又發現，一份含訂單資料的匯出檔任何人都下載得到。這一課先分清物件儲存和虛擬機上的檔案系統各適合什麼，再依存放量、讀取量與取回費選擇儲存類別，用生命週期規則讓舊備份自動移到便宜的類別、保存期滿就刪除；接著用版本控制防止誤刪與誤蓋，用決策表判斷封鎖公開存取、儲存桶政策與物件 ACL 合起來會不會讓物件公開，最後用有到期時間的預簽章網址，把私有檔案暫時分享給外部的人。',
  sections: [
    {
      id: 'cld06-objects', title: '物件儲存與檔案系統',
      blocks: [
        { type: 'p', text: 'CLD03 的虛擬機把資料存在磁碟「鷺碟」上：磁碟掛在一台虛擬機上，裡面是一般的檔案系統，有目錄、可以改寫檔案中的任何一小段。物件儲存（object storage）是另一種存法：白鷺雲的「鷺倉」不掛在任何主機上，程式與瀏覽器用 HTTP 請求存取它，一次上傳或讀取一個完整的物件。本課的鷺倉是依常見做法整理的教學模型，價格與細節都是虛構的；實際使用時要查供應商的文件。' },
        { type: 'table', head: ['名詞', '意思', '燈塔書房的例子'], rows: [
          ['儲存桶（bucket）', '放物件的容器，屬於一個帳號、一個區域；名稱在白鷺雲上必須唯一', '`lighthouse-covers`，在 `lighthouse-prod` 帳號、`egret-central-1` 區域'],
          ['物件（object）', '一份資料加上它的中繼資料（大小、類型、上傳時間），以鍵找到它', '一張封面圖片、一份資料庫備份'],
          ['鍵（key）', '物件在儲存桶裡的完整名稱，可以含有 `/`', '`published/9789860000123.jpg`'],
          ['前綴（prefix）', '鍵開頭的一段文字；主控台把它畫成「資料夾」，但它不是真的目錄', '`published/`、`drafts/`'],
        ] },
        { type: 'p', text: '兩者的差別決定了各自適合放什麼：' },
        { type: 'table', head: ['比較', '鷺倉（物件儲存）', '鷺碟上的檔案系統'], rows: [
          ['怎麼存取', 'HTTP 請求：上傳（PUT）、讀取（GET）、刪除、列出；任何有權限的程式、主機或瀏覽器都能連', '掛載在一台虛擬機上，用開檔、讀寫、關檔的系統呼叫'],
          ['怎麼修改', '整個物件一起換：改一個位元組也要重新上傳整個物件；不能在結尾追加', '可以改寫或追加檔案中的任何一小段'],
          ['目錄', '沒有真的目錄：鍵是一個平的名稱，「資料夾」只是共同的前綴；改名等於逐一複製再刪除', '真的目錄：改名、移動、鎖定檔案都在檔案系統裡完成'],
          ['容量與費用', '沒有事先設定的容量，用多少 GB 付多少', '建立時決定容量，不論用了多少都付整顆磁碟的錢'],
          ['範圍與耐久', '屬於一個區域，自動在幾個可用區保存副本（CLD02）', '屬於一個可用區，跟著這個可用區與這台虛擬機'],
          ['適合', '寫一次、讀很多次的檔案：圖片、下載檔、備份、封存的日誌、多台主機共用的檔案', '作業系統、資料庫或索引這類頻繁改寫的檔案、正在寫入的日誌、暫存檔'],
        ] },
        { type: 'p', text: '判斷時問兩個問題：第一，資料寫好之後還會不會在中間改來改去、或一直在結尾追加？會的話放檔案系統。第二，資料要不要讓很多主機、很多人從各地讀取，或要不要在一個可用區故障時仍然保得住？要的話放物件儲存。常見的做法是兩者合用：nginx 先把日誌寫在鷺碟上，每天輪替之後把壓縮好的舊日誌上傳到鷺倉。' },
        { type: 'example', id: 'cld06-store' },
        { type: 'callout', tone: 'warning', title: '「主控台裡有資料夾，所以鷺倉就是一個網路硬碟」', text: '主控台把 `drafts/` 畫成資料夾，只是為了方便瀏覽。把 `drafts/` 改名為 `review/`，鷺倉要把每一個鍵以 `drafts/` 開頭的物件複製到新名稱、再刪掉舊的，三千張草稿就是三千次複製與三千次刪除；寫在政策裡的 `drafts/*` 也不會跟著改。需要掛載目錄、鎖定檔案或在檔案中間改寫的程式，應該使用檔案系統。' },
      ],
    },
    {
      id: 'cld06-classes-section', title: '儲存類別與取回費',
      blocks: [
        { type: 'p', text: '同一個鷺倉裡的物件，可以放在不同的儲存類別（storage class）。越少被讀取的資料，越適合放在每 GB 月費便宜的類別，代價是讀取時要另外付取回費，有的類別還要等。本課的三個類別（教學模型，以 30 天為一個月計費）：' },
        { type: 'table', head: ['類別', '每 GB 每月', '每讀取 1 GB 的取回費', '最短存放期間', '讀取'], rows: [
          ['標準（standard）', '0.8 元', '不收', '沒有', '立即'],
          ['低頻存取（infrequent access）', '0.4 元', '0.2 元', '30 天', '立即'],
          ['封存（archive）', '0.1 元', '1 元', '90 天', '先申請取回，約 5 小時後才能讀'],
        ] },
        { type: 'p', text: '最短存放期間的意思是：物件在這個類別放不滿這段時間就被刪除或移走，仍要付滿這段時間的費用。例如 600 GB 的日誌直接放進封存、30 天後刪除，仍要付 90 天，也就是三個月的 600 × 0.1 ＝ 60 元，共 180 元，等於每 GB 付了 0.3 元。比較類別時，放不滿最短存放期間的資料，要以付滿的天數計算成本。' },
        { type: 'p', text: '比較類別時，每個月的費用 ＝ 存放量 × 每 GB 月費 ＋ 讀取量 × 每 GB 取回費。下面把燈塔書房的三批資料分別放進三個類別試算，衍生欄由網站依公式算出並顯示。試閱 PDF 每月被下載 2,000 GB，是存放量的四倍：放在封存，儲存費只要 50 元，取回費卻是 2,000 元，合計 2,050 元，反而是標準 400 元的五倍多。訂單備份正好相反：6,000 GB 每月只讀 20 GB，封存合計 620 元，標準要 4,800 元。舊日誌介於兩者之間，低頻存取的 1,000 元最便宜。' },
        { type: 'example', id: 'cld06-classes' },
        { type: 'callout', tone: 'warning', title: '只比每 GB 的月費', text: '「封存每 GB 只要 0.1 元，全部搬過去最省」是常見的錯誤結論。月費便宜的類別，讀取時要付取回費，封存還要等幾個小時：常被讀取的資料放進封存，帳單會更高，顧客也等不到檔案。比較時要把讀取量一起算，並確認讀取的速度符合用途；另外要記得最短存放期間，放不久的資料不要放進封存。' },
      ],
    },
    {
      id: 'cld06-lifecycle-section', title: '生命週期規則：讓舊資料自己搬家',
      blocks: [
        { type: 'p', text: '同一份資料的讀取頻率會隨時間改變：昨天的備份最可能被拿來還原，半年前的備份幾乎不會被讀。生命週期規則（lifecycle rule）讓鷺倉依物件建立後的天數，自動把物件移到另一個類別，或在期滿時刪除，不必寫程式、也不必有人記得。一條規則有三個部分：' },
        { type: 'table', head: ['部分', '意思', '`backups-retention` 的設定'], rows: [
          ['篩選（filter）', '規則套用在哪些物件：整個儲存桶，或某個前綴、某些標籤', '整個 `lighthouse-backups`'],
          ['轉換（transition）', '建立滿幾天，移到哪個類別；可以有好幾個', '滿 30 天 → 低頻存取；滿 90 天 → 封存'],
          ['到期（expiration）', '建立滿幾天就刪除', '滿 365 天刪除'],
        ] },
        { type: 'p', text: '設計規則時，先問這批資料要保存多久，那就是到期的天數；再看每個階段多常被讀，決定轉換的時機。轉換的天數要配合類別的最短存放期間：低頻存取至少 30 天，所以第 30 天移入、第 90 天移出剛好放滿 60 天；封存至少 90 天，所以從第 90 天到第 365 天刪除，放了 275 天，不會被收提早刪除的費用。這條規則也實現了 CLD05 的權限原則：備份依保存期限自動到期，任何身分都不必、也不能手動刪除。' },
        { type: 'p', text: '下面的情境有兩張表。抽查的九份備份要在練習中依規則判斷類別與費用；帳單那張表已經算好各類別的儲存費，圖上可以看到 9 月啟用規則之後，標準類別的費用從每月 7,200 元掉到 496 元，三個類別合起來每月約 1,500 多元。規則一啟用，建立滿 365 天的舊備份（約 2,400 GB）就被刪除，所以 9 月的總存放量比 8 月少。' },
        { type: 'example', id: 'cld06-lifecycle' },
        { type: 'callout', tone: 'warning', title: '「滿 30 天」與「超過 30 天」', text: '規則寫的是「建立滿 30 天」，剛好第 30 天的物件已經移到低頻存取；同樣地，剛好第 90 天的物件已經在封存，第 364 天的物件還在封存、要到第 365 天才刪除。逐一判斷時，把門檻上的值歸到較後面的階段。另外，生命週期規則是依天數一批批處理的，實際移動可能晚一兩天才完成；本課為了計算，假設物件在滿天數的那一天就移好。' },
      ],
    },
    {
      id: 'cld06-versioning', title: '版本控制：誤刪與誤蓋',
      blocks: [
        { type: 'p', text: '物件儲存沒有「資源回收筒」：預設情況下，以同一個鍵上傳新檔，舊的內容就被取代；刪除一個物件，它就不見了。儲存桶的版本控制（versioning）開啟之後，鷺倉替每一次寫入保留一個版本，每個版本有自己的版本 ID：' },
        { type: 'table', head: ['時間', '操作', '結果'], rows: [
          ['11 月 20 日', '上傳 `published/9789860000123.jpg`', '版本 v1，是目前版本'],
          ['11 月 25 日', '編輯以同一個鍵上傳了錯的封面', 'v2 成為目前版本；v1 成為非目前版本，仍然保存、仍然計費'],
          ['11 月 28 日', '刪除這個物件（不指定版本）', '加上一個刪除標記（delete marker）：讀取得到「找不到」，但 v1、v2 都還在'],
          ['11 月 28 日', '刪除那個刪除標記', 'v2 回到目前版本；再把 v1 複製成新的目前版本，就救回正確的封面'],
        ] },
        { type: 'p', text: '要注意三件事。第一，指定版本 ID 的刪除會永久刪除那個版本，所以能這樣刪的權限要像 CLD05 的 `KeepPublished` 一樣用 Deny 擋住，或要求 MFA。第二，非目前版本照樣計費，常被覆蓋的物件會累積很多版本，要用生命週期規則處理，例如「成為非目前版本滿 30 天就刪除」。第三，白鷺雲的版本控制一旦開啟，只能暫停、不能關閉，暫停之後已經存在的版本仍然保留。' },
        { type: 'callout', tone: 'warning', title: '「開了版本控制，就不用另外備份」', text: '版本控制救得了誤刪與誤蓋，救不了整個儲存桶或整個帳號出事：有人刪掉儲存桶、帳號的權限被盜用，或區域整個停擺時，所有版本會一起受影響。重要的資料仍要另外複製一份到別的帳號、別的區域（CLD02 選的備份區域），而且那份副本的刪除權限不交給平常操作的身分。' },
      ],
    },
    {
      id: 'cld06-public-section', title: '誰讀得到：封鎖公開存取、儲存桶政策與 ACL',
      blocks: [
        { type: 'p', text: 'CLD05 的 IAM 政策附在身分上，回答「這個身分可以做什麼」。物件儲存還有兩種附在資源上的設定，可以把物件開放給沒有登入的任何人：一是儲存桶政策（bucket policy），寫法和 CLD05 的政策相同，但多了一個 `Principal` 鍵說明給誰，寫成 `"Principal": "*"` 就是所有人；二是物件的 ACL（存取控制清單，access control list），一種較舊、逐一設在每個物件上的授權，可以設成「公開讀取」。只要其中一個開放，物件就可能被任何人下載。' },
        { type: 'p', text: '因為兩種設定分散在儲存桶與每個物件上，很難逐一檢查，白鷺雲另外提供封鎖公開存取（block public access）：帳號與儲存桶各有一個開關，任何一層開啟，鷺倉就拒絕新的公開設定，也忽略已經存在的公開政策與公開 ACL。所以判斷一個物件是不是公開，先看封鎖，再看政策與 ACL：' },
        { type: 'list', ordered: true, items: [
          '帳號或儲存桶的封鎖公開存取，任何一層開啟：不公開，政策與 ACL 都不必看。',
          '兩層都關閉時，儲存桶政策對這個物件允許所有人讀取：公開。',
          '政策沒有公開的陳述時，看物件的 ACL：公開讀取就公開，私有就不公開。',
        ] },
        { type: 'p', text: '先查兩個不在情境表格裡的物件。管理帳號 `lighthouse-mgmt` 開啟了帳號層級的封鎖，裡面一份稽核報表的 ACL 被設成公開讀取：帳號的封鎖開啟，落在 P1，不公開。正式帳號裡另一個儲存桶 `lighthouse-reports` 的兩層封鎖都關閉、政策沒有公開的陳述、物件的 ACL 是私有，落在 P5，也不公開。注意兩者的差別：前者有人設了公開、被封鎖擋下；後者本來就沒有任何公開的設定。' },
        { type: 'example', id: 'cld06-public' },
        { type: 'callout', tone: 'warning', title: '「ACL 是私有的，物件就安全」與「打開封鎖只是為了分享一個檔案」', text: '物件的 ACL 是私有，儲存桶政策仍可能對它允許所有人讀取，兩者要一起看。反過來，為了把一份報表給會計師而關掉儲存桶的封鎖，等於讓這個儲存桶裡任何一個被設成公開的物件都對全世界開放。比較安全的做法是：帳號層級的封鎖保持開啟；要公開的封面交給 CDN，以 CDN 專用的身分讀取鷺倉，不必讓儲存桶公開；要分享給特定的人，用下一節的預簽章網址。' },
      ],
    },
    {
      id: 'cld06-presign-section', title: '預簽章網址：暫時分享私有檔案',
      blocks: [
        { type: 'p', text: '會計師要下載一份 11 月的發票匯出，但他沒有白鷺雲的帳號，檔案也不該公開。預簽章網址（pre-signed URL）解決這件事：有權限的身分用自己的憑證，替「讀取這一個物件、到某個時間為止」這個請求先簽好章，得到一個網址；任何拿到網址的人，在到期之前都能用它做這一件事，不必登入。網址長得像這樣（虛構的主機與簽章）：`https://lighthouse-exports.egret-central-1.storage.example/invoice-2026-11.pdf?X-Egret-Expires=28800&X-Egret-Signature=3f9a0c…`。' },
        { type: 'list', items: [
          '網址只授權簽章時指定的那一個動作與那一個物件：簽的是讀取，就不能拿來上傳或刪除，也讀不到別的物件。',
          '簽章者自己要有這個權限：CLD05 裡讀不到 `lighthouse-exports` 的身分，簽出來的網址也讀不到。',
          '到期時間 ＝ 簽發時間 ＋ 有效時間；白鷺雲的有效時間最長 7 天（本課的教學模型）。',
          '用暫時憑證簽的網址，到了憑證的到期時間也會失效：SSO 登入的工作階段只剩 1 小時，簽 8 小時也只能用 1 小時。',
          '預簽章網址的請求帶著簽章者的身分，不是匿名請求，所以封鎖公開存取不會擋它；也因此不必為了分享而關掉封鎖。',
        ] },
        { type: 'p', text: '舉一個不在下面表格裡的例子：商品編輯在 9 點用 SSO 登入，工作階段 17 點到期；她在 14 點替一張草稿簽一個有效 2 小時的網址，設定的到期是 14 ＋ 2 ＝ 16 點，早於 17 點，所以網址在 16 點失效。如果她簽的是 5 小時，設定的到期是 19 點，但憑證 17 點就到期，網址在 17 點就不能用了。下表是 12 月 3 日實際簽出的七個網址，練習會請你找出哪些會提早失效、哪些對方開不了。' },
        { type: 'example', id: 'cld06-presign' },
        { type: 'callout', tone: 'warning', title: '網址外流之後，沒辦法只刪掉那一個網址', text: '預簽章網址不存在鷺倉的任何地方，它只是一段帶著簽章的文字，主控台裡找不到、也刪不掉它。網址貼錯地方時，能做的是撤銷簽章用的憑證（例如結束那個登入工作階段），或把物件移到別的鍵；之後再用正確的方式重新分享。所以有效時間只給對方需要的長度，網址只傳給需要的人，也不要把它寫進會被別人看到的日誌或聊天室。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'cld06-q-append', prompt: '燈塔書房的報表程式原本在鷺碟的檔案系統裡，每小時在一個 2 GB 檔案的結尾追加幾行紀錄。工程師想把這個檔案直接改放到鷺倉，程式照舊「在結尾追加」。依本課的物件儲存模型，會發生什麼事？',
      options: [
        '沒有差別：鷺倉的儲存桶也能掛載成目錄，追加的寫法完全相同',
        '鷺倉會把每次追加存成同一個物件的下一段，只收新增那幾行的費用',
        '每次追加都要把整個 2 GB 的物件重新上傳一次',
        '鷺倉會拒絕這個檔案，因為單一物件不能超過 1 GB',
      ],
      answer: 2, explanation: '物件儲存一次寫入整個物件，不能在結尾追加，也不能改寫中間的一小段：每追加幾行，就要把整個 2 GB 的物件重新上傳（第三個選項）。所以正在寫入的日誌應該留在檔案系統，輪替之後再把整份上傳到鷺倉。第一個選項錯在鷺倉是以 HTTP 請求存取，不是掛載的目錄；第二個選項描述的是檔案系統的追加，物件沒有「下一段」；第四個選項的大小限制是編造的，本課沒有這條規則。',
    },
    {
      id: 'cld06-q-prefix', prompt: '編輯想在主控台把 `lighthouse-covers` 裡的「資料夾」`drafts/` 改名為 `review/`，裡面有 3,000 張草稿。下列敘述哪一個正確？',
      options: [
        '鷺倉要把 3,000 個物件逐一複製到 `review/` 開頭的新鍵，再刪掉舊的',
        '和檔案系統一樣，只改一筆目錄紀錄，瞬間完成，物件不必搬動',
        '改名會失敗，因為鷺倉的鍵不能含有 `/`',
        '改名之後，CLD05 政策裡寫 `drafts/*` 的權限會自動改成 `review/*`',
      ],
      answer: 0, explanation: '鷺倉沒有真的目錄，`drafts/` 只是鍵的共同前綴；「改名」其實是把每個物件複製到新鍵再刪除舊的（第一個選項），3,000 張就是 3,000 次複製與刪除。第二個選項是檔案系統的行為；第三個選項不對，`/` 正是前綴看起來像資料夾的原因；第四個選項不對，政策寫的是文字的比對，物件換了鍵，原本的 `drafts/*` 不會跟著改，新的 `review/` 可能就沒有人有權限，或被錯的陳述涵蓋。',
    },
    {
      id: 'cld06-q-class', prompt: '沿用本課的價目（每 GB 每月：標準 0.8、低頻存取 0.4、封存 0.1 元；每讀取 1 GB 的取回費：低頻存取 0.2、封存 1 元）。一批 1,000 GB 的活動照片每月被讀取 500 GB，只看一個月的儲存費與取回費，哪一個類別最便宜？',
      options: [
        '標準：讀取不收取回費，讀得越多越划算，每月 800 元',
        '封存：每 GB 月費只要 0.1 元，存放量最大時一定最便宜',
        '三個類別一樣：取回費剛好把省下的月費補回來',
        '低頻存取：每月 400 ＋ 100 ＝ 500 元',
      ],
      answer: 3, explanation: '三個類別各是：標準 1,000 × 0.8 ＝ 800 元；低頻存取 1,000 × 0.4 ＋ 500 × 0.2 ＝ 400 ＋ 100 ＝ 500 元；封存 1,000 × 0.1 ＋ 500 × 1 ＝ 100 ＋ 500 ＝ 600 元。最便宜的是低頻存取（第四個選項）。第一個選項只看到標準不收取回費，忘了它的月費最貴；第二個選項只比每 GB 月費，漏掉 500 元的取回費，而且封存還要等約 5 小時才能讀；第三個選項沒有實際算過，三個金額都不同。',
    },
    {
      id: 'cld06-q-minimum', prompt: '一批 600 GB 的舊日誌在 11 月 1 日直接放進封存，30 天後就被整批刪除。依本課的模型（以 30 天為一個月；封存的最短存放期間 90 天，提早刪除仍要付滿 90 天），這批日誌一共要付多少儲存費？',
      options: [
        '60 元：只放了 30 天，付一個月就好',
        '180 元：不滿 90 天也要付滿 90 天，等於三個月',
        '0 元：刪除之後就不再計費，提早刪除反而省錢',
        '480 元：提早刪除要改用標準類別的價格重算',
      ],
      answer: 1, explanation: '600 GB 在封存每月 600 × 0.1 ＝ 60 元；放不滿最短存放期間 90 天就刪除，仍要付滿 90 天，也就是三個月 180 元（第二個選項）。第一個選項忽略了最短存放期間，這正是放不久的資料不該放進封存的原因；第三個選項把「刪除後不計費」套到了提早刪除；第四個選項編造了改用標準價格的規則。比較類別時要把它算進去：這批日誌只放了 30 天，在封存卻付了三個月的錢。',
    },
    {
      id: 'cld06-q-block', prompt: '`lighthouse-dev` 帳號開啟了帳號層級的封鎖公開存取。一位工程師在帳號裡的一個儲存桶加上「允許所有人讀取」的政策，並把這個儲存桶自己的封鎖關掉。依本課的決策表，儲存桶裡的物件是否公開？',
      options: [
        '公開：儲存桶自己的封鎖已經關掉，以儲存桶的設定為準',
        '公開：明確寫出的政策優先於任何封鎖設定',
        '不公開：帳號層級的封鎖開啟，不論儲存桶、政策與 ACL 都不公開',
        '只有物件的 ACL 也設成公開讀取時才公開',
      ],
      answer: 2, explanation: '封鎖公開存取的兩層是「任何一層開啟就不公開」：帳號層級開啟，落在 P1，不公開（第三個選項）。第一個選項以為下層的設定蓋得過上層；第二個選項把封鎖和 CLD05 的明確拒絕弄反了，封鎖正是用來擋住寫錯的政策；第四個選項以為要政策與 ACL 同時公開，但帳號層級的封鎖開啟時兩者都被忽略，兩層都關閉時則任何一個公開就夠了。',
    },
    {
      id: 'cld06-q-leak', prompt: '會計把一個有效 8 小時的預簽章網址貼到和會計師的群組聊天，才發現群組裡有外部的人。下列哪一個做法能在到期前讓這個網址失效？',
      options: [
        '撤銷簽章用的憑證（例如結束會計的登入工作階段），或把物件移到別的鍵',
        '在鷺倉的主控台找到這個網址，把它刪除',
        '開啟儲存桶的封鎖公開存取，網址就會被當成公開存取擋下',
        '不必處理：預簽章網址只有簽章者本人能開啟',
      ],
      answer: 0, explanation: '預簽章網址只是一段帶著簽章的文字，鷺倉沒有存它；要讓它提早失效，只能讓簽章失效（撤銷簽章用的憑證），或讓網址指到的物件不在原本的鍵上（第一個選項）。第二個選項以為網址存在主控台裡；第三個選項不對，預簽章網址的請求帶著簽章者的身分，不是匿名請求，封鎖公開存取不會擋它；第四個選項正好相反，任何拿到網址的人在到期前都能使用，這就是它方便、也危險的地方。',
    },
    {
      id: 'cld06-q-version', prompt: '`lighthouse-covers` 開啟了版本控制。編輯不小心以同一個鍵上傳了錯的封面，接著又把這個物件刪除（沒有指定版本）。下列敘述哪一個正確？',
      options: [
        '兩個動作都無法復原：刪除會連同所有版本一起刪掉',
        '只救得回錯的那張封面：覆蓋時舊的版本已經被取代',
        '只能從資料庫備份還原：版本控制只管刪除，不管覆蓋',
        '刪除只加上刪除標記；移除標記後，再把前一個版本設回目前版本',
      ],
      answer: 3, explanation: '開啟版本控制後，覆蓋會留下舊的版本，沒有指定版本的刪除只加上刪除標記；移除刪除標記會回到錯的封面（v2），再把正確的 v1 複製成目前版本即可（第四個選項）。第一個選項描述的是沒有版本控制、或指定版本 ID 的刪除；第二個選項忽略了覆蓋時舊版本仍然保存；第三個選項弄錯了版本控制的範圍，而且封面圖片不在資料庫備份裡。',
    },
    {
      id: 'cld06-q-temp', prompt: '書店網站以執行角色的暫時憑證，替顧客簽一個下載電子書的網址，設定有效 6 小時；簽章當時，這組暫時憑證還有 1 小時到期。顧客在 3 小時後開啟連結，會發生什麼事？',
      options: [
        '可以下載：網址上寫的到期時間在 6 小時後，以網址為準',
        '無法下載：用暫時憑證簽的網址，憑證到期時就跟著失效',
        '可以下載：網站會自動換新憑證，舊的網址也跟著延長',
        '無法下載：預簽章網址的有效時間最長只有 1 小時',
      ],
      answer: 1, explanation: '用暫時憑證簽的網址，在憑證到期時就失效，即使網址設定的到期還沒到：1 小時後憑證到期，3 小時後開啟已經無效（第二個選項）。第一個選項只看網址設定的時間；第三個選項不對，網站拿到新憑證之後，舊網址的簽章仍是用舊憑證簽的，不會延長；第四個選項的上限錯了，本課白鷺雲的上限是 7 天。實務上，網站應該在憑證剩餘時間足夠時才簽章，或把有效時間設得比憑證剩下的時間短。',
    },
  ],
  cases: {
    scenarios: [store, classes, lifecycle, access, presign],
    exercises: [
      {
        id: 'cld06-x-store', title: '放在鷺倉還是鷺碟', scenario: 'cld06-store', kind: 'classify',
        statement: '把「燈塔書房要存放的十種資料」各歸到鷺倉（物件儲存）或鷺碟（虛擬機上的檔案系統）。判斷時問：寫好之後還會不會在中間改寫或在結尾追加？要不要讓很多主機或很多人讀取，或在一個可用區故障時仍然保得住？',
        items: Object.keys(PLACE_ANSWER), categories: PLACES, answer: PLACE_ANSWER,
        hints: [
          '物件只能整個上傳、整個讀取：要在檔案中間改寫、在結尾追加、鎖定檔案或把目錄改名的，放檔案系統。',
          '寫一次、讀很多次，或要給很多台主機共用、要在可用區故障時還在的，放物件儲存。',
        ],
        explanation: '鷺倉：書封圖片與試閱 PDF 寫一次、讀很多次，又要給 CDN 與顧客從各地讀取；訂單備份與舊日誌寫完就不改，要放很久，而且鷺倉自動在幾個可用區保存副本，一個可用區故障時備份還在；網站的商品圖片要給台數會變的多台主機共用，掛在一台虛擬機上的磁碟做不到。鷺碟：搜尋引擎的索引檔與月報的暫存檔都要在檔案中間反覆改寫；正在寫入的 nginx 日誌每個請求追加一行；作業系統本來就在虛擬機的磁碟上；舊的進銷存系統要掛載目錄、鎖定檔案、把資料夾改名，這些都是檔案系統才有的操作。nginx 的日誌兩邊都會用到：正在寫的放鷺碟，輪替之後上傳到鷺倉。',
        mistakes: [
          { answer: { ...PLACE_ANSWER, 'c-backup': 'disk' }, rule: 'classify.category', why: '以為備份放在主機的磁碟上最方便；鷺碟屬於一個可用區，這個可用區故障時備份會跟著讀不到，備份要放在自動跨可用區保存的鷺倉。' },
          { answer: { ...PLACE_ANSWER, 'c-applog': 'object' }, rule: 'classify.category', why: '以為日誌都該放鷺倉；正在寫入的日誌每個請求都要追加一行，物件不能追加，每次都得重新上傳整個檔案。輪替之後的舊日誌才放鷺倉。' },
          { answer: { ...PLACE_ANSWER, 'c-legacy': 'object' }, rule: 'classify.category', why: '把主控台裡的「資料夾」當成真的目錄；鷺倉不能掛載、不能鎖定檔案，資料夾改名要逐一複製再刪除每個物件。' },
          { answer: { ...PLACE_ANSWER, 'c-shared': 'disk' }, rule: 'classify.category', why: '以為圖片放在網站主機的磁碟上最快；鷺碟只掛在一台虛擬機上，台數會變的多台主機要共用同一批檔案，應該放在鷺倉。' },
        ],
      },
      {
        id: 'cld06-x-lifecycle', title: '依生命週期規則算出類別與費用', scenario: 'cld06-lifecycle', kind: 'table',
        statement: '依「lighthouse-backups 的生命週期規則」：建立滿 30 天移到低頻存取、滿 90 天移到封存、滿 365 天刪除，門檻上的值屬於後面的階段。本課的簡化：12 月 1 日在哪個類別，整個 12 月就按那個類別計費。回答：`orders-2026-11-01.dump` 在 12 月 1 日屬於哪個類別（填標準、低頻存取、封存或已刪除）；九份備份中有幾份在封存；九份備份 12 月的儲存費合計；12 月 1 日從儲存桶取回 `orders-2026-09-02.dump` 要付的取回費；以及帳單表中啟用規則之後三個月（9 到 11 月）的儲存費合計。數字欄位填數字即可（可以加千分位逗號），也可以在數字後面加「個」或「元」；不要加「GB」。',
        blanks: [
          { id: 'cls', label: '`orders-2026-11-01.dump` 在 12 月 1 日的類別', query: { query: 'cell', table: 'sample', column: '類別', where: [{ column: '備份物件', op: '==', value: 'orders-2026-11-01.dump' }] } },
          { id: 'archived', label: '九份備份中在封存的份數（個）', query: { query: 'count', table: 'sample', where: [{ column: '類別', op: '==', value: '封存' }], unit: '個' } },
          { id: 'fee', label: '九份備份 12 月的儲存費合計（元）', query: { query: 'sum', table: 'sample', column: '12 月的儲存費（元）', unit: '元' } },
          { id: 'restore', label: '取回 `orders-2026-09-02.dump` 的取回費（元）', query: { query: 'cell', table: 'sample', column: '取回費（元）', where: [{ column: '備份物件', op: '==', value: 'orders-2026-09-02.dump' }], unit: '元' } },
          { id: 'after', label: '啟用規則之後三個月的儲存費合計（元）', query: { query: 'sum', table: 'bill', column: '儲存費合計（元）', where: [{ column: '生命週期規則', op: '==', value: '已啟用' }], unit: '元' } },
        ],
        hints: [
          '先替每一份備份依天數決定類別：未滿 30 天是標準，30 到 89 天是低頻存取，90 到 364 天是封存，365 天以上已刪除。剛好 30 天、剛好 90 天都已經移到下一個類別。',
          '儲存費是大小 × 那個類別的每 GB 月費；取回費是大小 × 那個類別的每 GB 取回費，和儲存費的單價不同。帳單表只加「生命週期規則」是「已啟用」的三個月，每個月是三個類別的儲存費相加。',
        ],
        explanation: '九份備份的類別：建立 1 天與 29 天的是標準；30 天（`orders-2026-11-01.dump`，剛好滿 30 天）、60 天與 89 天的是低頻存取；90 天、183 天、275 天與 364 天的是封存，共 4 份。364 天的那份還在封存，要明天才刪除。12 月的儲存費：標準 22 × 0.8 × 2 ＝ 35.2 元，低頻存取（21 ＋ 21 ＋ 20）× 0.4 ＝ 24.8 元，封存（20 ＋ 19 ＋ 18 ＋ 17）× 0.1 ＝ 7.4 元，合計 67.4 元；如果九份都留在標準，要 180 × 0.8 ＝ 144.0 元。取回 `orders-2026-09-02.dump`（90 天，封存）要 20 × 1 ＝ 20 元，還要等約 5 小時；前一天的 `orders-2026-09-03.dump` 才 89 天，在低頻存取，取回只要 20 × 0.2 ＝ 4 元，而且立即可讀。帳單表啟用規則之後的三個月是 1,516 ＋ 1,542 ＋ 1,568 ＝ 4,626 元，啟用之前的三個月是 6,240 ＋ 6,720 ＋ 7,200 ＝ 20,160 元；而且沒有規則時存放量每月還會多 600 GB 左右。代價是還原舊備份變慢、要付取回費，所以規則要依「多久以前的備份還會被拿來還原」來訂。',
        mistakes: [
          { answer: { ...LIFE, cls: '標準', archived: '3' }, rule: 'value.wrong', why: '把「滿 30 天」讀成「超過 30 天」：剛好 30 天的備份已經在低頻存取，剛好 90 天的也已經在封存。' },
          { answer: { ...LIFE, fee: '144' }, rule: 'value.wrong', why: '九份都按標準的 0.8 元計算，等於沒有套用生命週期規則；每一份要依它在 12 月 1 日的類別計費。' },
          { answer: { ...LIFE, restore: '2' }, rule: 'value.wrong', why: '拿封存的儲存單價 0.1 元算取回費；取回是另一個價格，封存每讀取 1 GB 是 1 元。' },
          { answer: { ...LIFE, after: '24786' }, rule: 'value.wrong', why: '把六個月都加進來了；題目只問「已啟用」的 9 到 11 月。' },
        ],
      },
      {
        id: 'cld06-x-access', kind: 'decision-table', scenario: 'cld06-public', table: 'access', title: '補完「物件是否公開」的決策表',
        statement: '「物件是否公開」決策表只寫好了 P1、P3、P5。依情境說明的規則：封鎖公開存取任何一層開啟就不公開；兩層都關閉時，政策或 ACL 任何一個公開，物件就公開。補完 P2 與 P4 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種條件組合、沒有矛盾，而且每種組合的結果都符合規則。',
        blanks: [{ rule: 'P2' }, { rule: 'P4' }],
        hints: [
          'P1 處理了帳號的封鎖開啟。儲存桶的封鎖開啟時，政策與 ACL 還需要看嗎？',
          'P3 處理了政策公開，P5 處理了政策與 ACL 都不公開。兩層封鎖都關閉時，還剩哪一種組合？',
          '填完後自己展開：四個條件各兩種值，共 16 種組合，每一種都要恰好落在動作一致的規則裡。',
        ],
        explanation: 'P2 是「儲存桶的封鎖開啟」→ 不公開，其他三個條件都是「－」（帳號的封鎖寫成「關閉」也可以，帳號開啟的情況已經由 P1 處理，兩條規則的動作一致）。P4 是「兩層封鎖都關閉、政策沒有公開的陳述、ACL 公開讀取」→ 公開：物件的 ACL 單獨就能讓物件公開。展開後，P1 涵蓋帳號封鎖開啟的 8 種組合，P2 再涵蓋其中 4 種與另外 4 種，P3 涵蓋 2 種，P4、P5 各 1 種，16 種都有規則、沒有矛盾。P4 的兩層封鎖都要寫「關閉」：寫成「－」會和 P2 在「儲存桶封鎖開啟、ACL 公開讀取」的組合上一條說公開、一條說不公開，等於說公開的 ACL 能穿過封鎖。另一個常見的錯誤是把 P2 只寫成擋住公開的 ACL：封鎖同時忽略公開的政策，`lighthouse-logs` 的政策寫了允許所有人讀取，靠的正是儲存桶的封鎖才沒有公開。',
        mistakes: [
          { answer: { ...P2, ...fill('P4', '關閉', '-', '沒有公開的陳述', '公開讀取', 'public') }, rule: 'decision.contradiction', why: 'P4 的儲存桶封鎖寫成「－」，以為 ACL 設成公開讀取就一定公開；這和 P2 在儲存桶封鎖開啟的組合上矛盾，封鎖會忽略公開的 ACL。' },
          { answer: { ...P2, ...fill('P4', '關閉', '關閉', '沒有公開的陳述', '公開讀取', 'private') }, rule: 'decision.differs', why: '以為沒有公開的政策就不公開；兩層封鎖都關閉時，物件的 ACL 單獨就能讓它公開。' },
          { answer: { ...fill('P2', '-', '開啟', '-', '公開讀取', 'private'), ...P4 }, rule: 'decision.incomplete', why: '以為儲存桶的封鎖只管 ACL；封鎖也忽略公開的政策，儲存桶封鎖開啟、ACL 私有的組合（不論政策）都沒有規則涵蓋。' },
          { answer: { ...P2 }, rule: 'decision.missing', why: '只填了 P2，整條 P4 還沒有填。' },
        ],
      },
      {
        id: 'cld06-x-objects', title: '找出公開的物件', scenario: 'cld06-public', kind: 'table',
        statement: '用補完的「物件是否公開」決策表，逐一判斷「十個物件的公開設定」裡每個物件的匿名讀取結果。列出公開的物件、ACL 設成公開讀取卻因為封鎖而不公開的物件，以及公開而且含個人資料、要立刻處理的物件（填代號，以頓號或逗號分隔，順序不拘）。',
        blanks: [
          { id: 'open', label: '公開的物件', query: { query: 'select', table: 'objects', column: '代號', where: [{ column: '匿名讀取的結果', op: '==', value: '公開' }] } },
          { id: 'blocked', label: 'ACL 是公開讀取、卻不公開的物件', query: { query: 'select', table: 'objects', column: '代號', where: [{ column: '匿名讀取的結果', op: '==', value: '不公開' }, { column: '物件的 ACL', op: '==', value: '公開讀取' }] } },
          { id: 'leak', label: '公開而且含個人資料的物件', query: { query: 'select', table: 'objects', column: '代號', where: [{ column: '匿名讀取的結果', op: '==', value: '公開' }, { column: '含個人資料', op: '==', value: '是' }] } },
        ],
        hints: [
          '每個物件先看兩層封鎖：任何一層開啟就不公開，不必再看政策與 ACL。',
          '兩層都關閉的物件，再看政策：同一個儲存桶裡，政策可能只對某個前綴允許所有人讀取，表格已經依每個物件寫好。政策沒有公開時才看 ACL。',
        ],
        explanation: '公開的是 O1、O3、O5。O1 是 `published/` 底下的封面，兩層封鎖關閉、政策允許所有人讀取（P3），這是燈塔書房要的結果；同一個儲存桶的 O2 在 `drafts/` 底下，政策沒有涵蓋它、ACL 私有（P5），不公開。O3 的試閱檔靠 ACL 公開（P4）。O5 是 11 月的訂單匯出，`lighthouse-exports` 的封鎖被關掉之後，一個設成公開讀取的 ACL 就讓它對全世界開放，而且含個人資料：要立刻把 ACL 改回私有、重新開啟這個儲存桶的封鎖，並查存取紀錄確認是否已被下載。ACL 是公開讀取卻不公開的是 O7、O9、O10：O7 靠 `lighthouse-backups` 的儲存桶封鎖（P2），O9、O10 在開發帳號，靠帳號層級的封鎖（P1）。O8 的政策允許所有人讀取，也被儲存桶的封鎖擋下，但它的 ACL 是私有，所以不在第二格。這份盤點說明了為什麼帳號層級的封鎖最好保持開啟：封面改由 CDN 以專用身分讀取之後，正式帳號就能重新開啟帳號的封鎖，O3、O5 這類設錯的 ACL 也會一起失效。',
        mistakes: [
          { answer: { ...OBJECTS, open: 'O1、O2、O3、O5' }, rule: 'value.wrong', why: '以為同一個儲存桶裡的物件都跟著政策公開；`lighthouse-covers` 的政策只涵蓋 `published/*`，`drafts/` 底下的 O2 不公開。' },
          { answer: { ...OBJECTS, open: 'O1、O3、O5、O7、O9、O10', blocked: 'O8' }, rule: 'value.wrong', why: '只看物件的 ACL 就判斷公開；封鎖公開存取開啟時，公開的 ACL 會被忽略。' },
          { answer: { ...OBJECTS, blocked: 'O7' }, rule: 'value.wrong', why: '只看了儲存桶的封鎖；開發帳號的 O9、O10 是被帳號層級的封鎖擋下的。' },
          { answer: { ...OBJECTS, leak: 'O5、O7' }, rule: 'value.wrong', why: '以為含個人資料又設了公開 ACL 的 O7 也外洩了；`lighthouse-backups` 的封鎖開啟，O7 不公開，但仍應把 ACL 改回私有。' },
        ],
      },
      {
        id: 'cld06-x-presign', title: '預簽章網址的到期時間', scenario: 'cld06-presign', kind: 'table',
        statement: '依「12 月 3 日簽出的七個預簽章網址」：設定的到期 ＝ 簽發 ＋ 有效時間，到了到期時間就失效；用暫時憑證簽的網址，到了簽章憑證的到期時間也會失效。回答：L3 設定的到期時間是幾點（只填數字，可以加「點」）；哪些連結會比設定的時間提早失效（設定的到期晚於簽章憑證的到期）；哪些連結對方開啟時已經到了或超過設定的到期時間；哪些連結對方開啟時已經到了或超過簽章憑證的到期時間（填代號，以頓號或逗號分隔，順序不拘）。',
        blanks: [
          { id: 'expire', label: 'L3 設定的到期時間（點）', query: { query: 'cell', table: 'links', column: '設定的到期（點）', where: [{ column: '連結', op: '==', value: 'L3' }], unit: '點' } },
          { id: 'early', label: '會比設定的時間提早失效的連結', query: { query: 'select', table: 'links', column: '連結', where: [{ column: '設定的到期（點）', op: '>', other: '簽章憑證到期（點）' }] } },
          { id: 'late', label: '開啟時已到或超過設定的到期時間的連結', query: { query: 'select', table: 'links', column: '連結', where: [{ column: '對方開啟（點）', op: '>=', other: '設定的到期（點）' }] } },
          { id: 'cred', label: '開啟時已到或超過簽章憑證到期時間的連結', query: { query: 'select', table: 'links', column: '連結', where: [{ column: '對方開啟（點）', op: '>=', other: '簽章憑證到期（點）' }] } },
        ],
        hints: [
          '先替每個連結算出設定的到期：簽發的點數加上有效的小時數。再和「簽章憑證到期」比較，晚於憑證到期的，會在憑證到期時提早失效；剛好同時到期的不算提早。',
          '對方開不了有兩種原因，分開看：開啟時已到設定的到期，或開啟時簽章的憑證已經到期。',
        ],
        explanation: '七個連結設定的到期：L1 13 點、L2 13 點、L3 13 ＋ 8 ＝ 21 點、L4 21 點、L5 16 點、L6 23 點、L7 18 點。會提早失效的是 L3、L4（會計的 SSO 工作階段 18 點到期，網址卻設到 21 點）、L6（網站的暫時憑證 21 點到期，網址設到 23 點）與 L7（編輯的工作階段 17 點到期，網址設到 18 點）；L5 設定的到期和憑證同樣是 16 點，不算提早。對方開不了的有三個：L2 在 14 點開啟，已經超過設定的 13 點；L4 在 20 點開啟，還沒到設定的 21 點，但會計的憑證 18 點就到期了；L6 在 22 點開啟，還沒到設定的 23 點，但網站的憑證 21 點就到期了。L3 雖然也會提早失效，會計師在 17 點就開了，趕在 18 點之前。這說明了兩件事：簽章時要先看憑證還剩多久，L3、L4 這種給外部的人、可能晚一點才開的連結，不該用快到期的登入工作階段去簽；網站則應該在憑證剩餘時間足夠時才簽章。',
        mistakes: [
          { answer: { ...LINKS, expire: '18' }, rule: 'value.wrong', why: '把簽章憑證的到期當成設定的到期；18 點是 L3 實際失效的時間，網址設定的是 13 ＋ 8 ＝ 21 點，兩者不同正是它會提早失效的原因。' },
          { answer: { ...LINKS, early: 'L3、L4、L5、L6、L7' }, rule: 'value.wrong', why: '把設定的到期和憑證剛好同時的 L5 也算成提早失效；兩者都是 16 點，網址在原本設定的時間失效。' },
          { answer: { ...LINKS, late: 'L2、L4、L6' }, rule: 'value.wrong', why: '把憑證到期造成的失效也算進這一格；L4、L6 開啟時都還沒到設定的到期，它們開不了的原因是憑證先到期，屬於最後一格。' },
          { answer: { ...LINKS, cred: 'L4' }, rule: 'value.wrong', why: '以為書店網站的執行角色不會到期；網站的暫時憑證一樣有到期時間，L6 在 22 點開啟時，簽章的憑證 21 點就到期了。' },
        ],
      },
    ],
  },
};
