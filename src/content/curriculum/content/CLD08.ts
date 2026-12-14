import type { LessonContent } from '../schema';
import type { CaseOption, CaseScenario } from '@/lib/case/types';

/**
 * CLD08 AWS 與 GCP 服務對照. A case-analysis lesson (CA1 classifications, CA2 decision tables) on 「燈塔書房」, which keeps
 * running on the made-up 「白鷺雲」 and now has to read the service lists of two partners: one on AWS, one on Google Cloud.
 * The one lesson of the island that names real vendors (the naming rule and its exception: CLD0_CLOUD_CAPABILITY.md §5):
 * only service categories, service names and the differences in scope the text states; no price, version, quota or size.
 * Every name was checked against the vendors' own documentation on 2026-12-15 (Google's page 「Compare AWS and Azure
 * services to Google Cloud」 and each service's overview page); the list of pages is in CLD0_CLOUD_CAPABILITY.md §7.
 * Names change: check them again when the lesson is edited.
 * Scenarios: ten AWS services of 聽海錄音室 to match with Google Cloud's; eight statements about scope and terms; the
 * compute decision table (K1 作業系統 → 虛擬機, K2 安裝在作業系統上的軟體 → 虛擬機, K3 容器 × 用 Kubernetes → 受管
 * Kubernetes, K4 容器 × 不用 → 免管伺服器的容器, K5 函式 → 函式; 12 combinations, complete, no contradiction; the
 * exercise blanks K4 and K5); nine kinds of data for seven service types; the lock-in decision table (M1 通用 × 不用搬 →
 * 低, M2 通用 × 要搬 → 中, M3 專有 × 不用搬 → 中, M4 專有 × 要搬 → 高) with eight components: 低 ×2, 中 ×3, 高 ×3.
 * Both decision tables are this course's teaching models, not a vendor's advice.
 */

/** Sections 1–4: the partner's list, matched with Google Cloud's names. */
const partner: CaseScenario = {
  id: 'cld08-partner', title: '聽海錄音室的 AWS 服務清單',
  description: '燈塔書房要和兩家夥伴合作：「聽海錄音室」製作有聲書，系統在 AWS；「數帆顧問」分析銷售資料，系統在 Google Cloud。三家公司都是虛構的，服務名稱是真實的。聽海錄音室寄來一份清單，列出它在 AWS 用了哪些服務、拿來做什麼；數帆顧問的工程師只熟悉 Google Cloud，想知道每一項在自己這邊叫什麼。對照以 2026 年 12 月 15 日查到的官方文件為準。',
  cards: [
    { id: 'a-ec2', text: 'Amazon EC2：開虛擬機，安裝錄音剪輯的批次程式。' },
    { id: 'a-lambda', text: 'AWS Lambda：新檔案上傳後執行一小段程式，檢查檔名與長度。' },
    { id: 'a-eks', text: 'Amazon EKS：執行網站的容器，團隊用 Kubernetes 的設定檔管理。' },
    { id: 'a-ecr', text: 'Amazon ECR：存放建置好的容器映像，部署時從這裡拉取。' },
    { id: 'a-s3', text: 'Amazon S3：存放有聲書的檔案，以 HTTP 請求上傳與下載。' },
    { id: 'a-efs', text: 'Amazon EFS：好幾台剪輯主機同時掛載的共用目錄。' },
    { id: 'a-rds', text: 'Amazon RDS：受管的 PostgreSQL，存放授權合約與版稅。' },
    { id: 'a-redshift', text: 'Amazon Redshift：匯入三年的收聽紀錄，用 SQL 做大量統計。' },
    { id: 'a-elb', text: 'Elastic Load Balancing：把網站的請求分給後面的多台主機或容器。' },
    { id: 'a-r53', text: 'Amazon Route 53：管理網域名稱的 DNS 紀錄。' },
  ],
};

/** Section 4: eight statements about terms and scope. */
const scope: CaseScenario = {
  id: 'cld08-scope', title: '八句關於範圍與用詞的敘述',
  description: '數帆顧問與聽海錄音室的工程師開會討論網路怎麼接，各自用自己平台的習慣說話。下面八句話是會議紀錄裡的敘述，每一句描述 AWS、Google Cloud，或兩家都適用。依本課「範圍不同」一節的說明判斷。',
  cards: [
    { id: 's-subaz', text: '一個子網路只在一個可用區裡；要跨兩個可用區，就要建兩個子網路。' },
    { id: 's-subregion', text: '一個子網路屬於一個區域，不綁在區域裡的某一個部署位置。' },
    { id: 's-global', text: '同一個虛擬網路裡，可以有位在不同區域的子網路。' },
    { id: 's-project', text: '資源建在專案裡，專案上面還可以有資料夾與組織。' },
    { id: 's-account', text: '資源建在帳號裡，好幾個帳號可以用 Organizations 一起管理。' },
    { id: 's-zones', text: '一個區域裡有好幾個部署位置，可以把主機分散在其中幾個。' },
    { id: 's-iam', text: '管理「誰可以對哪個資源做什麼」的服務叫 IAM。' },
    { id: 's-k8s', text: '受管 Kubernetes 服務接受的是 Kubernetes 的設定檔與 `kubectl` 指令。' },
  ],
};

/** Section 5: where a program runs (K4 and K5 are the exercise's blanks). */
const compute: CaseScenario = {
  id: 'cld08-compute', title: '燈塔書房的運算服務選擇原則',
  description: '燈塔書房把「程式要放在哪一種運算服務」寫成原則（本課的教學模型，不是任何供應商的建議）：需要自己控制作業系統的，例如要安裝特別的驅動程式或改核心設定，一律用虛擬機；要安裝在作業系統上的現成軟體，也用虛擬機。其餘的程式不需要控制作業系統：做成容器映像、而且團隊要用 Kubernetes 的設定與工具管理的，用受管 Kubernetes；做成容器映像、不用 Kubernetes 的，用免管伺服器的容器服務；只是一段處理事件的函式，用函式服務，這時有沒有使用 Kubernetes 都一樣。決策表中的「？」要在練習中補完。',
  decisionTables: [{
    id: 'run', title: '程式要放在哪一種運算服務（本課的教學模型）',
    conditions: [
      { id: 'os', label: '需要控制作業系統', values: ['需要', '不需要'] },
      { id: 'form', label: '程式的樣子', values: ['安裝在作業系統上的軟體', '容器映像', '處理事件的函式'] },
      { id: 'k8s', label: '用 Kubernetes 管理', values: ['要', '不要'] },
    ],
    actions: [{ id: 'vm', label: '虛擬機' }, { id: 'gke', label: '受管 Kubernetes' }, { id: 'run', label: '免管伺服器的容器' }, { id: 'fn', label: '函式' }],
    rules: [
      { id: 'K1', when: { os: '需要' }, then: ['vm'] },
      { id: 'K2', when: { form: '安裝在作業系統上的軟體' }, then: ['vm'] },
      { id: 'K3', when: { os: '不需要', form: '容器映像', k8s: '要' }, then: ['gke'] },
      { id: 'K4', when: { os: '不需要', form: '容器映像', k8s: '不要' }, then: ['run'] },
      { id: 'K5', when: { os: '不需要', form: '處理事件的函式' }, then: ['fn'] },
    ],
  }],
};

/** Section 5: nine kinds of data, each for one of seven service types. */
const needs: CaseScenario = {
  id: 'cld08-needs', title: '燈塔書房的九種資料需求',
  description: '燈塔書房規劃下一年的系統，列出九種要存放的資料。先不決定放在哪一家雲端，只決定需要哪一種服務。',
  cards: [
    { id: 'n-audio', text: '有聲書的音檔：上傳後不再修改，顧客的手機與 CDN 從各地下載。' },
    { id: 'n-order', text: '訂單、付款與庫存：結帳時要同時更新三張表，全部成功，不然就全部取消。' },
    { id: 'n-hot', text: '首頁的熱門書單：每秒被讀取上千次，遺失了可以從資料庫重新算出來。' },
    { id: 'n-sales', text: '三年的銷售明細：每晚匯入一次，行銷人員用 SQL 統計，一次掃過大部分的資料。' },
    { id: 'n-shared', text: '美編的專案檔：三台主機要同時掛載同一個目錄，用舊的編輯軟體直接開檔、存檔。' },
    { id: 'n-index', text: '自己架設的搜尋引擎的索引：只給這一台虛擬機用，程式不斷改寫檔案中的小區塊。' },
    { id: 'n-progress', text: '收聽進度：以「會員編號＋書號」讀寫一筆，筆數非常多，不需要和其他表合併查詢，各版 App 記錄的欄位不同。' },
    { id: 'n-export', text: '每天凌晨匯出的資料庫備份檔：寫一次，保存一年，很少讀取。' },
    { id: 'n-member', text: '會員資料與收件地址：以外鍵連到訂單，客服會用各種條件查詢。' },
  ],
};

/** Section 6: how much work leaving would be (the table is shown; the components are the exercise). */
const lockin: CaseScenario = {
  id: 'cld08-lockin', title: '八個元件搬走時要花多少工夫',
  description: '燈塔書房想在選擇服務之前，先估計「以後要搬到另一家時，這個元件要改多少」。它用兩個問題判斷（本課的教學模型）：第一，程式依賴的是通用的標準（例如容器映像、Kubernetes 的設定檔、標準 SQL、一般的 Linux），還是供應商專有的介面（例如專有的 SDK、事件格式、設定規則）；第二，這個元件裡有沒有必須一起搬走的資料。下面是八個元件的做法。',
  cards: [
    { id: 'k-web', text: '書店網站：做成容器映像，用一般的 Deployment 與 Service 設定檔跑在受管 Kubernetes；容器裡不留資料。' },
    { id: 'k-orders', text: '訂單資料庫：受管的 PostgreSQL，程式只用標準 SQL；裡面有全部的訂單。' },
    { id: 'k-thumb', text: '縮圖函式：照供應商函式服務的事件格式與觸發設定寫成；做完就結束，不留資料。' },
    { id: 'k-progress', text: '收聽進度：供應商專有的 NoSQL 資料庫，程式到處呼叫它的 SDK；累積了兩年的紀錄。' },
    { id: 'k-recon', text: '對帳程式：一般的 Linux 指令稿，跑在虛擬機上；結果寫回訂單資料庫，虛擬機裡不留資料。' },
    { id: 'k-stats', text: '銷售統計：資料倉儲，報表用了供應商專有的 SQL 語法與排程功能；存著三年的明細。' },
    { id: 'k-audio', text: '有聲書的音檔：物件儲存，上傳程式直接呼叫供應商的 SDK；有好幾萬個檔案。' },
    { id: 'k-cdn', text: '網站的 CDN：轉址與快取的規則寫在供應商專有的設定裡；只保存可以重新產生的快取。' },
  ],
  decisionTables: [{
    id: 'leave', title: '搬到另一家的工夫（本課的教學模型）',
    conditions: [
      { id: 'api', label: '程式依賴的介面', values: ['通用的標準', '供應商專有'] },
      { id: 'data', label: '必須一起搬的資料', values: ['沒有', '有'] },
    ],
    actions: [{ id: 'low', label: '低' }, { id: 'mid', label: '中' }, { id: 'high', label: '高' }],
    rules: [
      { id: 'M1', when: { api: '通用的標準', data: '沒有' }, then: ['low'] },
      { id: 'M2', when: { api: '通用的標準', data: '有' }, then: ['mid'] },
      { id: 'M3', when: { api: '供應商專有', data: '沒有' }, then: ['mid'] },
      { id: 'M4', when: { api: '供應商專有', data: '有' }, then: ['high'] },
    ],
  }],
};

const GOOGLE: CaseOption[] = [
  { id: 'g-ar', label: 'Artifact Registry' }, { id: 'g-bq', label: 'BigQuery' }, { id: 'g-dns', label: 'Cloud DNS' }, { id: 'g-lb', label: 'Cloud Load Balancing' },
  { id: 'g-fn', label: 'Cloud Run functions' }, { id: 'g-sql', label: 'Cloud SQL' }, { id: 'g-gcs', label: 'Cloud Storage' }, { id: 'g-gce', label: 'Compute Engine' },
  { id: 'g-fs', label: 'Filestore' }, { id: 'g-gke', label: 'Google Kubernetes Engine（GKE）' },
];
const MATCH = { 'a-ec2': 'g-gce', 'a-lambda': 'g-fn', 'a-eks': 'g-gke', 'a-ecr': 'g-ar', 'a-s3': 'g-gcs', 'a-efs': 'g-fs', 'a-rds': 'g-sql', 'a-redshift': 'g-bq',
  'a-elb': 'g-lb', 'a-r53': 'g-dns' };

const WHO: CaseOption[] = [{ id: 'aws', label: '只有 AWS 是這樣' }, { id: 'gcp', label: '只有 Google Cloud 是這樣' }, { id: 'both', label: '兩家都是這樣' }];
const SCOPE = { 's-subaz': 'aws', 's-subregion': 'gcp', 's-global': 'gcp', 's-project': 'gcp', 's-account': 'aws', 's-zones': 'both', 's-iam': 'both', 's-k8s': 'both' };

const TYPES: CaseOption[] = [
  { id: 'object', label: '物件儲存' }, { id: 'block', label: '區塊儲存' }, { id: 'file', label: '共用檔案儲存' }, { id: 'sql', label: '受管關聯式資料庫' },
  { id: 'nosql', label: 'NoSQL 資料庫' }, { id: 'cache', label: '記憶體快取' }, { id: 'warehouse', label: '資料倉儲' },
];
const NEEDS = { 'n-audio': 'object', 'n-order': 'sql', 'n-hot': 'cache', 'n-sales': 'warehouse', 'n-shared': 'file', 'n-index': 'block', 'n-progress': 'nosql',
  'n-export': 'object', 'n-member': 'sql' };

const EFFORT: CaseOption[] = [{ id: 'low', label: '低' }, { id: 'mid', label: '中' }, { id: 'high', label: '高' }];
const LEAVE = { 'k-web': 'low', 'k-orders': 'mid', 'k-thumb': 'mid', 'k-progress': 'high', 'k-recon': 'low', 'k-stats': 'high', 'k-audio': 'high', 'k-cdn': 'mid' };

const RUN_IDS = ['vm', 'gke', 'run', 'fn'];
/** One rule of the decision-table exercise as a learner fills it: its three conditions and the one action it gives. */
const fill = (rule: string, os: string, form: string, k8s: string, action: string): Record<string, string> => ({
  [`${rule}.os`]: os, [`${rule}.form`]: form, [`${rule}.k8s`]: k8s,
  ...Object.fromEntries(RUN_IDS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});
const K4 = fill('K4', '不需要', '容器映像', '不要', 'run');
const K5 = fill('K5', '不需要', '處理事件的函式', '-', 'fn');

export const CLD08: LessonContent = {
  lessonId: 'CLD08',
  motivation: '前面幾課都在虛構的「白鷺雲」上練習。到了真實的工作場合，你會看到另一批名字：合作夥伴說「檔案在 S3」，顧問說「資料進了 BigQuery」，職缺寫著「熟悉 EKS 或 GKE」。這些名字大多對應到你已經學過的類別：虛擬機、物件儲存、受管資料庫、虛擬網路。本課以燈塔書房和兩家夥伴的合作為例，把 AWS 與 Google Cloud 的核心服務放回這些類別，指出名字相近、範圍卻不同的地方，再依需求選出服務的類型，最後估計一個系統綁在某一家雲端上有多深。本課只講類別與名稱，不比較價格、規格或哪一家比較好。',
  sections: [
    {
      id: 'cld08-categories', title: '先看類別，再看名字',
      blocks: [
        { type: 'p', text: '雲端供應商的服務清單動輒上百項，一項一項背既記不住，也沒有必要。比較有效的順序是：先問「這個服務解決哪一類問題」，再問「哪些事由供應商負責、哪些事由我負責」（CLD01 的共同責任），最後才記它在這家叫什麼名字。白鷺雲的服務你已經會分類了，真實的服務也放得進同一張表：' },
        { type: 'table', head: ['類別', '白鷺雲（虛構）', 'AWS', 'Google Cloud'], rows: [
          ['虛擬機', '鷺機', 'Amazon EC2', 'Compute Engine'],
          ['物件儲存', '鷺倉', 'Amazon S3', 'Cloud Storage'],
          ['虛擬機的磁碟', '鷺碟', 'Amazon EBS', 'Hyperdisk、Persistent Disk'],
          ['受管關聯式資料庫', '白鷺資料庫（鷺庫）', 'Amazon RDS', 'Cloud SQL'],
          ['虛擬網路', '鷺網', 'Amazon VPC', 'Virtual Private Cloud（VPC）'],
        ] },
        { type: 'p', text: '表裡的「受管」就是 CLD07 說的「託管」：由供應商代為安裝、備份與更新。GCP 是 Google Cloud Platform 的簡稱，現在的文件多半寫 Google Cloud，指的是同一個平台。名字本身也有規律可循：AWS 的服務常以 Amazon 或 AWS 開頭，再加上全名的縮寫（EC2 是 Elastic Compute Cloud、S3 是 Simple Storage Service）；Google Cloud 的服務名稱比較常直接寫出用途（Compute Engine、Cloud Storage、Cloud DNS），也有 BigQuery 這樣的專有名稱。縮寫和用途對不上時，回到服務的說明文件讀第一段，通常就會寫明它屬於哪一類。' },
        { type: 'callout', tone: 'note', title: '名稱會改，以官方文件為準', text: '本課的服務名稱在 2026 年 12 月 15 日對照過 AWS 與 Google Cloud 的官方文件，包括 Google Cloud 文件中比較 AWS、Azure 與 Google Cloud 服務的對照頁。雲端服務會改名、合併、停止提供，也可能不再接受新客戶：舊的文章裡常見的 Cloud Functions，現在的文件寫作 Cloud Run functions；下一節提到的 AWS App Runner，則已經不開放給新客戶。實際使用前，請到該供應商的文件再查一次。本課不寫價格、版本與規格，因為它們變得更快。' },
        { type: 'callout', tone: 'warning', title: '「對照表上的兩個服務就是同一個東西」', text: 'Google Cloud 的對照頁用的說法是「相似或可以比較」的服務，不是「相同」。同一類的兩個服務，功能的範圍、設定的方式、限制與 API 都可能不同：把程式裡的服務名稱換掉，並不會讓它在另一家跑起來。對照表的用途是幫你找到該讀哪一份文件，不是直接替換的清單。' },
      ],
    },
    {
      id: 'cld08-compute-section', title: '運算與容器',
      blocks: [
        { type: 'p', text: '執行程式的服務，差別在「你管到哪一層」。虛擬機要自己管作業系統；受管 Kubernetes 由供應商管理控制平面，你用 Kubernetes 的設定檔描述要跑什麼；免管伺服器的容器服務只要交出容器映像；函式服務只要交出一段程式，由事件觸發執行。越往下，要自己管的越少，能控制的也越少：' },
        { type: 'table', head: ['類別', 'AWS', 'Google Cloud', '你交出什麼'], rows: [
          ['虛擬機', 'Amazon EC2', 'Compute Engine', '作業系統的映像與安裝步驟'],
          ['受管 Kubernetes', 'Amazon EKS', 'Google Kubernetes Engine（GKE）', '容器映像與 Kubernetes 設定檔'],
          ['免管伺服器的容器', 'AWS Fargate（搭配 Amazon ECS 或 EKS）', 'Cloud Run', '容器映像'],
          ['函式', 'AWS Lambda', 'Cloud Run functions', '一段處理事件的程式'],
          ['容器映像的登錄庫', 'Amazon ECR', 'Artifact Registry', '建置好的容器映像'],
        ] },
        { type: 'p', text: '注意「免管伺服器的容器」這一列。AWS Fargate 不是單獨使用的服務，而是替 Amazon ECS（AWS 自己的容器管理服務）或 Amazon EKS 提供執行容器的運算能力，讓你不必管理虛擬機；Cloud Run 則是一個可以直接部署容器的平台。Google Cloud 的對照頁把 Cloud Run 同時對應到 AWS 的三個服務：AWS App Runner、AWS Fargate 與 AWS Lambda。一個服務對到好幾個，是因為兩家切分產品的方式不同，不是對照表寫錯。不過，列在對照表上的服務不一定還能選：AWS 的文件寫明 AWS App Runner 已經不再接受新客戶，原有的客戶可以繼續使用，新客戶則建議改用 Amazon ECS Express Mode。找到名字之後，還要到供應商自己的文件確認它的現況。' },
        { type: 'p', text: '兩家的受管 Kubernetes 執行的都是 Kubernetes，所以在 EKS 寫好的 Deployment 與 Service 設定檔，大部分可以用在 GKE。不同的是周邊：建立叢集的指令、節點的權限、負載平衡器與磁碟怎麼接上來，仍然是各家自己的設定。' },
        { type: 'callout', tone: 'warning', title: '「函式服務最省事，所以什麼都寫成函式」', text: '函式適合短時間、由事件觸發的工作，例如檔案上傳後檢查格式。需要一直保持連線、要很久才做完，或要裝特別的系統套件的程式，放進函式反而要繞過許多限制。先看程式的樣子，再選服務；下面第五節會把這個判斷寫成決策表。' },
      ],
    },
    {
      id: 'cld08-data-section', title: '儲存與資料庫',
      blocks: [
        { type: 'p', text: '存放資料的服務最多，也最容易選錯。先用「資料怎麼被讀寫」分類：整個檔案上傳下載的是物件儲存；掛在一台虛擬機上、可以改寫任何一小段的是區塊儲存；好幾台主機同時掛載同一個目錄的是共用檔案儲存（CLD06）；有欄位、要查詢的資料才進資料庫：' },
        { type: 'table', head: ['類別', 'AWS', 'Google Cloud', '適合的資料'], rows: [
          ['物件儲存', 'Amazon S3', 'Cloud Storage', '圖片、音檔、備份、匯出檔'],
          ['區塊儲存', 'Amazon EBS', 'Hyperdisk、Persistent Disk', '虛擬機的系統磁碟、自架資料庫的磁碟'],
          ['共用檔案儲存', 'Amazon EFS', 'Filestore', '多台主機要掛載的共用目錄'],
          ['受管關聯式資料庫', 'Amazon RDS', 'Cloud SQL', '訂單、會員：要交易、外鍵與各種條件的查詢'],
          ['NoSQL 資料庫', 'Amazon DynamoDB', 'Firestore、Bigtable', '以鍵讀寫、筆數很多、欄位不固定的資料'],
          ['記憶體快取', 'Amazon ElastiCache', 'Memorystore', '常被讀取、遺失了可以重新算出來的資料'],
          ['資料倉儲', 'Amazon Redshift', 'BigQuery', '大量歷史資料的統計與報表'],
        ] },
        { type: 'p', text: '受管關聯式資料庫是最容易對照的一類，因為裡面跑的是同樣的資料庫引擎：Amazon RDS 與 Cloud SQL 都提供 MySQL、PostgreSQL 與 SQL Server。Amazon RDS 另外提供 MariaDB、Oracle Database 與 IBM Db2，Cloud SQL 沒有。所以一個使用 PostgreSQL 的系統兩家都有對應；使用 Oracle Database 的系統，在 Cloud SQL 就找不到同樣的引擎。' },
        { type: 'p', text: 'NoSQL 則相反。Google Cloud 的對照頁把 Amazon DynamoDB 對應到好幾個服務，例如 Firestore 與 Bigtable。DynamoDB 支援鍵值與文件兩種資料模型；Firestore 是文件資料庫，Bigtable 是為大量鍵值資料設計的資料庫。該對到哪一個，要看你用 DynamoDB 存什麼、怎麼查，不能只看表格上的第一個名字。磁碟也有兩個名字：Google Cloud 的文件建議使用 Hyperdisk，Persistent Disk 仍然提供，但最新的機型不支援它。' },
        { type: 'callout', tone: 'warning', title: '「資料倉儲也能用 SQL，所以拿來當網站的資料庫」', text: '資料倉儲與關聯式資料庫都能用 SQL，但設計的目的不同。倉儲適合一次掃過幾百萬筆做統計，不適合每秒幾百次、每次只改一筆的結帳；關聯式資料庫正好相反，拿它跑三年明細的統計，會拖慢正在結帳的顧客。常見的做法是兩個都用：訂單寫進關聯式資料庫，每晚再匯入倉儲做報表。' },
      ],
    },
    {
      id: 'cld08-scope-section', title: '網路、身分與帳號：名字相近，範圍不同',
      blocks: [
        { type: 'p', text: '網路與身分的服務，兩家的名字最像，也因此最容易看錯。先把名字放進類別：' },
        { type: 'table', head: ['類別', 'AWS', 'Google Cloud'], rows: [
          ['虛擬網路', 'Amazon VPC', 'Virtual Private Cloud（VPC）'],
          ['負載平衡', 'Elastic Load Balancing', 'Cloud Load Balancing'],
          ['DNS', 'Amazon Route 53', 'Cloud DNS'],
          ['內容傳遞網路（CDN）', 'Amazon CloudFront', 'Cloud CDN、Media CDN'],
          ['身分與權限', 'AWS Identity and Access Management（IAM）', 'Identity and Access Management（IAM）'],
        ] },
        { type: 'p', text: '兩家的虛擬網路都叫 VPC，範圍卻不一樣。Google Cloud 的 VPC 網路是全域的資源，不屬於任何一個區域；它的子網路屬於一個區域，區域裡的每個部署位置都能使用。AWS 的 VPC 建立在一個區域裡，涵蓋這個區域的所有可用區；它的子網路必須完整地落在一個可用區裡，不能跨可用區，和 CLD04 的鷺網相同。把 CLD04 學到的「每個可用區一個子網路」直接搬到 Google Cloud，會多建出不需要的子網路；反過來，以為一個子網路能涵蓋整個區域，在 AWS 上就會把主機全部放進同一個可用區。' },
        { type: 'table', head: ['比較', 'AWS', 'Google Cloud'], rows: [
          ['地理範圍的說法', 'Region 與 Availability Zone（AZ）', 'region 與 zone'],
          ['虛擬網路的範圍', '一個區域', '全域'],
          ['子網路的範圍', '一個可用區', '一個區域'],
          ['放資源的容器', '帳號（account）', '專案（project）'],
          ['把容器組織起來', 'AWS Organizations', '資料夾與組織（organization）'],
        ] },
        { type: 'p', text: 'CLD02 用一個環境一個帳號來隔開開發、測試與正式環境。在 Google Cloud，同樣的做法是一個環境一個專案，專案可以放進資料夾，最上層是組織。兩家都有叫做 IAM 的服務，回答的都是「誰可以對哪個資源做什麼」，但角色怎麼命名、政策附在哪裡並不相同，政策檔案不能互相複製。' },
        { type: 'callout', tone: 'warning', title: '「名字一樣，設定就一樣」', text: '本節的三個例子正好相反：VPC、子網路與 IAM 的名字幾乎相同，範圍或寫法卻不同。讀另一家的架構圖時，每看到一個熟悉的名字，先問兩件事：它的範圍是一個可用區、一個區域，還是全域？它歸誰管，是帳號還是專案？' },
        { type: 'example', id: 'cld08-partner' },
        { type: 'example', id: 'cld08-scope' },
      ],
    },
    {
      id: 'cld08-choose-section', title: '依需求選服務類型',
      blocks: [
        { type: 'p', text: '選服務的時候，順序和讀清單相反：先寫下需求，選出類別，最後才看供應商的名字。下面是燈塔書房替運算服務寫的原則，是本課的教學模型：條件只有三個，實務上還會考慮團隊的經驗、費用與法規。' },
        { type: 'list', ordered: true, items: [
          '需不需要自己控制作業系統？需要的話，只有虛擬機做得到。',
          '程式是什麼樣子？要安裝在作業系統上的現成軟體用虛擬機；容器映像與函式各有對應的服務。',
          '容器要不要用 Kubernetes 管理？要的話用受管 Kubernetes，不要的話用免管伺服器的容器服務。',
        ] },
        { type: 'p', text: '先走一次不在練習裡的例子。公司買了一套只能安裝在 Windows Server 上的會計軟體：不必改核心設定，但它是「安裝在作業系統上的軟體」，落在 K2，用虛擬機，也就是 Amazon EC2 或 Compute Engine。另一個例子是影像處理程式，已經做成容器映像，卻需要安裝特別的顯示卡驅動程式：需要控制作業系統，落在 K1，仍然用虛擬機。做成容器不代表一定要用容器服務，先看有沒有第一個條件。' },
        { type: 'example', id: 'cld08-compute' },
        { type: 'p', text: '資料的服務可以用同樣的方式選：先問資料怎麼被讀寫，再問遺失了能不能重新產生、需不需要交易。第三節的表格最後一欄就是判斷的依據。同一個系統通常會同時用到好幾種，例如燈塔書房的有聲書：音檔放物件儲存，訂單放關聯式資料庫，收聽進度放 NoSQL，三者各自適合不同的讀寫方式。' },
        { type: 'example', id: 'cld08-needs' },
        { type: 'callout', tone: 'tip', title: '把需求和類別寫進文件，名字寫在括號裡', text: '架構文件寫「訂單資料庫：受管的 PostgreSQL（目前用 Amazon RDS）」，比只寫「RDS」多了兩個資訊：為什麼選它，以及換一家時要找什麼。新同事不熟悉這家雲端，也看得懂。' },
      ],
    },
    {
      id: 'cld08-lockin-section', title: '鎖定風險：以後要搬走時要改多少',
      blocks: [
        { type: 'p', text: '供應商鎖定（vendor lock-in）是指系統依賴某一家的程度高到很難換。鎖定不是有或沒有，而是「搬走要花多少工夫」。工夫主要來自幾個地方：' },
        { type: 'table', head: ['來源', '例子', '搬走時要做的事'], rows: [
          ['專有的介面', '供應商自己的 SDK、事件格式、SQL 語法', '改寫程式，重新測試'],
          ['資料', '物件、資料庫、歷史紀錄', '匯出、傳輸、匯入、核對；資料傳出雲端可能另外收費，各家規定不同'],
          ['權限與網路的設定', 'IAM 的角色與政策、防火牆規則', '依新平台的模型重新設計，不能直接複製'],
          ['人的經驗', '團隊熟悉的工具與除錯方法', '重新學習，初期比較慢'],
        ] },
        { type: 'p', text: '前兩項可以在選擇服務時就先估計。燈塔書房用兩個問題評分：程式依賴的是通用的標準，還是供應商專有的介面？有沒有必須一起搬走的資料？舉兩個不在練習裡的元件：夜間寄信程式做成容器映像、不留資料，是「通用、沒有資料」，工夫低；會員資料庫用受管的 MySQL，只用標準 SQL，但有全部的會員資料，是「通用、有資料」，工夫中等，因為兩家都有 MySQL，程式幾乎不用改，資料卻要安排停機搬移與核對。' },
        { type: 'example', id: 'cld08-lockin' },
        { type: 'p', text: '評分的用途不是把「高」的元件全部換掉。專有的服務往往正是因為省事才被選中：自己架設一套能承受同樣流量的 NoSQL，每天都要花人力維護，代價可能比以後搬一次更高。合理的做法是：知道哪些元件鎖得深；替它們留一條退路，例如把呼叫 SDK 的程式集中在一個模組、定期把資料匯出成通用的格式；並且把這個決定和理由寫下來。' },
        { type: 'callout', tone: 'warning', title: '「全部用容器就不會被鎖定」與「同時用兩家雲端最安全」', text: '容器讓程式容易搬，卻搬不動它依賴的資料庫、權限與網路設定；網站的容器一天就能換地方，後面的資料可能要準備幾個月。同時使用兩家雲端也不會自動比較安全：團隊要維護兩套權限、網路與監控，出錯的機會變多。只有在需求明確時，例如法規要求，或夥伴的系統就在另一家，才值得付出這個代價。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'cld08-q-category', prompt: '新同事在架構圖上看到一個沒聽過的雲端服務名稱。依本課建議的順序，第一步應該做什麼？',
      options: [
        '查它的價格，和目前使用的服務比較哪個便宜',
        '查說明文件，確認它解決哪一類問題、屬於哪個類別',
        '在對照表找到另一家的服務，直接把程式裡的名稱換過去',
        '把這家供應商的服務清單從頭到尾背一次',
      ],
      answer: 1, explanation: '先知道服務屬於哪一類（虛擬機、物件儲存、資料庫……），才能用已經學過的概念理解它，再看名字與細節（第二個選項）。第一個選項太早：不知道它做什麼，價格沒有比較的對象。第三個選項把「可以比較」當成「相同」，兩家的 API 與設定不同，換了名稱程式也不會動。第四個選項既記不住，名稱也會改。',
    },
    {
      id: 'cld08-q-dynamo', prompt: 'Google Cloud 的對照頁把 Amazon DynamoDB 對應到好幾個服務，例如 Firestore 與 Bigtable。這代表什麼？',
      options: [
        '對照頁寫錯了，一個服務只能對應到一個服務',
        '搬到 Google Cloud 時，這些服務一定都要使用，才能取代 DynamoDB',
        'Firestore 與 Bigtable 是同一個服務的新舊名稱，選哪個都一樣',
        '兩家切分產品的方式不同，要看資料的樣子與查詢方式決定對到哪一個',
      ],
      answer: 3, explanation: '同一類的產品，兩家切分的方式可以不同：文件型的資料比較接近 Firestore，大量的鍵值資料比較接近 Bigtable，要看實際的用法（第四個選項）。第一個選項不對，一對多在對照表裡很常見，例如 Amazon CloudFront 對應到 Cloud CDN 與 Media CDN。第二個選項不對，通常依需求選一個。第三個選項把兩個不同的服務當成改名；改名的例子是 Cloud Functions 與 Cloud Run functions。',
    },
    {
      id: 'cld08-q-subnet', prompt: '一位熟悉 AWS 的工程師要在 Google Cloud 的一個區域裡，把主機分散到三個部署位置（zone）。關於子網路，下列哪一個正確？',
      options: [
        '一個子網路就能用在這個區域的三個 zone，因為子網路屬於區域',
        '和 AWS 一樣，每個 zone 都必須各建一個子網路',
        '不需要子網路，因為 VPC 網路是全域的',
        '子網路是全域的，建立時不必選擇區域',
      ],
      answer: 0, explanation: 'Google Cloud 的子網路屬於一個區域，區域裡的 zone 都能使用，所以一個就夠（第一個選項）。第二個選項是 AWS 的規則：AWS 的子網路必須完整落在一個可用區裡。第三個選項把網路和子網路混在一起：全域的是 VPC 網路，主機仍然要接在某個子網路上。第四個選項也不對，子網路的範圍是區域，不是全域。',
    },
    {
      id: 'cld08-q-project', prompt: '依 CLD02 的做法，燈塔書房在白鷺雲替開發、測試與正式環境各開一個帳號。數帆顧問想在 Google Cloud 做到同樣的隔離，最直接的對應是什麼？',
      options: [
        '三個環境放在同一個專案，用資源的名稱區分',
        '替每個環境各建一個 VPC，全部放在同一個專案裡',
        '替每個環境各建一個專案，需要時用資料夾與組織管理',
        '替每個環境各選一個不同的區域',
      ],
      answer: 2, explanation: 'Google Cloud 放資源、設定權限的容器是專案，對應到 AWS 與白鷺雲的帳號；一個環境一個專案，上面可以再用資料夾與組織整理（第三個選項）。第一個選項只靠名稱，權限與影響範圍都沒有隔開。第二個選項隔開了網路，但在專案層級有權限的人仍然碰得到三個環境。第四個選項把「放在哪裡」當成「歸誰管」，區域不是權限的邊界。',
    },
    {
      id: 'cld08-q-engine', prompt: '一家公司的系統使用 Oracle Database，目前跑在 Amazon RDS。主管看到對照表上 Amazon RDS 對應 Cloud SQL，就說「搬到 Cloud SQL，資料庫引擎不用換」。依本課的說明，問題在哪裡？',
      options: [
        '沒有問題，對照表上的兩個服務提供的引擎完全相同',
        'Cloud SQL 提供 MySQL、PostgreSQL 與 SQL Server，沒有 Oracle Database',
        'Cloud SQL 是資料倉儲，不能存放交易資料',
        'Amazon RDS 不提供 Oracle Database，所以前提就錯了',
      ],
      answer: 1, explanation: '兩個服務屬於同一類，提供的引擎卻不完全相同：共同的是 MySQL、PostgreSQL 與 SQL Server，Oracle Database 只有 Amazon RDS 提供（第二個選項），所以搬過去就得換引擎或改用別的方式執行。第一個選項正是「對照等於相同」的誤解。第三個選項說的是 BigQuery，Cloud SQL 是受管關聯式資料庫。第四個選項不對，Amazon RDS 的引擎包含 Oracle Database。',
    },
    {
      id: 'cld08-q-warehouse', prompt: '行銷部門每天用 SQL 統計三年的銷售明細，每次都讓結帳變慢，因為統計和結帳用的是同一個受管關聯式資料庫。依本課的分類，最合適的調整是什麼？',
      options: [
        '把結帳也搬到資料倉儲，讓兩種工作用同一套系統',
        '把銷售明細改存到記憶體快取，統計就會變快',
        '把銷售明細匯出到物件儲存，請行銷人員下載後自己用試算表計算',
        '定期把明細匯入資料倉儲，統計改在倉儲執行，結帳留在原本的資料庫',
      ],
      answer: 3, explanation: '一次掃過大量歷史資料的統計，適合資料倉儲（Amazon Redshift、BigQuery）；每次只改幾筆、要交易的結帳，適合關聯式資料庫。把兩種工作分開，互不影響（第四個選項）。第一個選項把結帳放到不適合小筆頻繁修改的倉儲。第二個選項誤用快取：快取放的是常被讀取、可以重新算出的少量資料。第三個選項雖然不再拖慢結帳，三年的明細卻不是試算表處理得了的，也失去了用 SQL 查詢的能力。',
    },
    {
      id: 'cld08-q-lock', prompt: '下列哪一個元件，以後搬到另一家雲端時要花的工夫最多？（依本課的兩個問題判斷）',
      options: [
        '使用供應商專有 SDK 的 NoSQL 資料庫，存著兩年的收聽紀錄',
        '做成容器映像的寄信程式，不留任何資料',
        '只用標準 SQL 的受管 MySQL，存著全部的會員資料',
        '照供應商事件格式寫的通知函式，做完就結束、不留資料',
      ],
      answer: 0, explanation: '第一個選項兩個問題都不利：介面專有，程式要改寫；又有兩年的資料要搬，屬於「高」。第二個選項是通用的標準、沒有資料，屬於「低」。第三個選項的程式幾乎不用改，只有資料要搬，屬於「中」。第四個選項要改寫程式，但沒有資料要搬，也是「中」。',
    },
    {
      id: 'cld08-q-multi', prompt: '主管說：「為了避免被鎖定，我們把每個系統都同時放在 AWS 與 Google Cloud 上。」依本課的說明，最好的回應是什麼？',
      options: [
        '贊成，用兩家雲端一定比用一家安全',
        '反對，只要全部改用容器，就完全沒有鎖定的問題',
        '先評估哪些元件鎖得深、值不值得；兩邊都維護也有代價，通常先替鎖得深的元件留退路',
        '反對，專有的服務都不應該使用，應該全部自己架設',
      ],
      answer: 2, explanation: '鎖定是程度的問題，要和代價一起衡量：先找出鎖得深的元件，例如把呼叫 SDK 的程式集中、定期匯出資料，再決定要不要付出維護兩邊的成本（第三個選項）。第一個選項忽略了兩套權限、網路與監控帶來的工作與出錯機會。第二個選項只看到程式，資料、權限與網路設定並不會跟著容器搬走。第四個選項走到另一個極端：自己架設同樣要付出每天維護的人力。',
    },
  ],
  cases: {
    scenarios: [partner, scope, compute, needs, lockin],
    exercises: [
      {
        id: 'cld08-x-match', title: '替夥伴的 AWS 服務找到 Google Cloud 的對應', scenario: 'cld08-partner', kind: 'classify', distinct: true,
        statement: '替「聽海錄音室的 AWS 服務清單」的每一項，選出 Google Cloud 同一類的服務。每個 Google Cloud 服務只對應到一項。先看說明寫的用途，判斷它屬於哪一類，再找那一類的名字。',
        items: Object.keys(MATCH), categories: GOOGLE, answer: MATCH,
        hints: [
          '先把十項分成四組：執行程式、容器、存放資料、網路。每一組在課文裡都有一張表。',
          '三種存放資料的服務容易混淆：以 HTTP 上傳下載的是物件儲存，多台主機掛載的是共用檔案儲存，用 SQL 做大量統計的是資料倉儲。',
        ],
        explanation: '執行程式：Amazon EC2 對 Compute Engine（虛擬機），AWS Lambda 對 Cloud Run functions（函式）。容器：Amazon EKS 對 Google Kubernetes Engine（受管 Kubernetes），Amazon ECR 對 Artifact Registry（映像的登錄庫）。存放資料：Amazon S3 對 Cloud Storage（物件儲存），Amazon EFS 對 Filestore（共用檔案儲存），Amazon RDS 對 Cloud SQL（受管關聯式資料庫，兩家都有 PostgreSQL），Amazon Redshift 對 BigQuery（資料倉儲）。網路：Elastic Load Balancing 對 Cloud Load Balancing，Amazon Route 53 對 Cloud DNS。這份對照告訴數帆顧問該讀哪一份文件，不代表聽海錄音室的設定可以直接搬過去用。',
        mistakes: [
          { answer: { ...MATCH, 'a-efs': 'g-gcs', 'a-s3': 'g-fs' }, rule: 'classify.category', why: '看到名字裡的 Storage 就配成共用檔案；Cloud Storage 是以 HTTP 存取的物件儲存，對應 Amazon S3，多台主機掛載的目錄是 Filestore。' },
          { answer: { ...MATCH, 'a-rds': 'g-bq', 'a-redshift': 'g-sql' }, rule: 'classify.category', why: '兩個都能用 SQL，就把用途弄反了；存放合約與版稅的 PostgreSQL 對應 Cloud SQL，大量統計的資料倉儲才是 BigQuery。' },
          { answer: { ...MATCH, 'a-lambda': 'g-gke', 'a-eks': 'g-fn' }, rule: 'classify.category', why: '把函式和受管 Kubernetes 對調；EKS 與 GKE 名字裡的 K 都是 Kubernetes。' },
          { answer: { ...MATCH, 'a-r53': 'g-lb' }, rule: 'classify.distinct', why: '以為 Route 53 負責分配流量；它管理 DNS 紀錄，對應 Cloud DNS，Cloud Load Balancing 已經對應到 Elastic Load Balancing。' },
        ],
      },
      {
        id: 'cld08-x-scope', title: '這句話說的是哪一家', scenario: 'cld08-scope', kind: 'classify',
        statement: '依「網路、身分與帳號」一節的說明，判斷「八句關於範圍與用詞的敘述」各自只適用 AWS、只適用 Google Cloud，還是兩家都適用。',
        items: Object.keys(SCOPE), categories: WHO, answer: SCOPE,
        hints: [
          '先找敘述裡的範圍：可用區、區域還是全域。兩家的子網路，範圍不一樣。',
          '「帳號」與「專案」是兩家放資源的容器；IAM、Kubernetes 與「區域裡有好幾個部署位置」則是共同的概念。',
        ],
        explanation: '只有 AWS：子網路必須落在一個可用區裡，以及資源建在帳號、用 Organizations 管理多個帳號。只有 Google Cloud：子網路屬於一個區域；VPC 網路是全域的，所以同一個網路可以有不同區域的子網路；資源建在專案，上面有資料夾與組織。兩家都是：區域裡有好幾個彼此隔開的部署位置（AWS 稱為 Availability Zone，Google Cloud 稱為 zone）；管理權限的服務都叫 IAM，雖然角色與政策的寫法不同；受管 Kubernetes 都使用 Kubernetes 的設定檔與 `kubectl`。',
        mistakes: [
          { answer: { ...SCOPE, 's-subaz': 'both' }, rule: 'classify.category', why: '把 CLD04 在白鷺雲學到的規則當成每一家都一樣；Google Cloud 的子網路屬於區域，不必每個 zone 各建一個。' },
          { answer: { ...SCOPE, 's-global': 'both' }, rule: 'classify.category', why: '兩家的虛擬網路都叫 VPC，範圍卻不同；AWS 的 VPC 建立在一個區域裡，只有 Google Cloud 的 VPC 網路是全域的。' },
          { answer: { ...SCOPE, 's-iam': 'aws' }, rule: 'classify.category', why: '以為 IAM 是 AWS 專有的名字；Google Cloud 的服務也叫 Identity and Access Management（IAM）。' },
          { answer: { ...SCOPE, 's-project': 'aws', 's-account': 'gcp' }, rule: 'classify.category', why: '把兩家的容器弄反了；AWS 是帳號，Google Cloud 是專案。' },
        ],
      },
      {
        id: 'cld08-x-compute', kind: 'decision-table', scenario: 'cld08-compute', table: 'run', title: '補完運算服務的決策表',
        statement: '「程式要放在哪一種運算服務」決策表寫好了 K1、K2、K3。依情境說明的原則，補完 K4 與 K5 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種條件組合、沒有矛盾，而且每種組合的結果都符合原則。',
        blanks: [{ rule: 'K4' }, { rule: 'K5' }],
        hints: [
          'K3 處理了「容器映像、要用 Kubernetes」。同樣是容器映像，還剩哪一種情況？',
          '函式需不需要看「用 Kubernetes 管理」這個條件？再想想：需要控制作業系統的函式，已經由哪一條規則處理？',
          '填完後自己展開：2 × 3 × 2 ＝ 12 種組合，每一種都要有規則，而且符合的規則動作要一致。',
        ],
        explanation: 'K4 是「不需要控制作業系統、容器映像、不用 Kubernetes」→ 免管伺服器的容器，例如 Cloud Run，或搭配 Amazon ECS 的 AWS Fargate。K5 是「不需要控制作業系統、處理事件的函式」→ 函式，例如 AWS Lambda 或 Cloud Run functions；有沒有使用 Kubernetes 都一樣，所以填「－」。展開 12 種組合：K1 涵蓋需要控制作業系統的 6 種；不需要的 6 種裡，軟體 2 種由 K2 處理，容器映像由 K3、K4 各處理 1 種，函式 2 種由 K5 處理。K5 的作業系統條件不能填「－」：需要控制作業系統時 K1 說用虛擬機，兩條規則就會矛盾。',
        mistakes: [
          { answer: { ...K4, ...fill('K5', '-', '處理事件的函式', '-', 'fn') }, rule: 'decision.contradiction', why: 'K5 的作業系統條件寫成「－」；需要控制作業系統的函式，K1 說用虛擬機、K5 說用函式，互相矛盾。' },
          { answer: { ...K4, ...fill('K5', '不需要', '處理事件的函式', '不要', 'fn') }, rule: 'decision.incomplete', why: '以為用了 Kubernetes 的團隊就不能用函式服務；「函式、要用 Kubernetes」的組合沒有規則涵蓋。' },
          { answer: { ...fill('K4', '不需要', '容器映像', '-', 'run'), ...K5 }, rule: 'decision.contradiction', why: 'K4 的 Kubernetes 條件寫成「－」；要用 Kubernetes 的容器同時符合 K3 與 K4，兩條的動作不同。' },
          { answer: { ...fill('K4', '不需要', '容器映像', '不要', 'vm'), ...K5 }, rule: 'decision.differs', why: '以為不用 Kubernetes 就只能自己開虛擬機跑容器；原則是交給免管伺服器的容器服務。' },
        ],
      },
      {
        id: 'cld08-x-needs', title: '九種資料各用哪一種服務', scenario: 'cld08-needs', kind: 'classify',
        statement: '替「燈塔書房的九種資料需求」各選一種服務類型。判斷時看三件事：資料怎麼被讀寫、需不需要交易或各種條件的查詢、遺失了能不能重新產生。有的類型會用到兩次。',
        items: Object.keys(NEEDS), categories: TYPES, answer: NEEDS,
        hints: [
          '先分開「檔案」與「有欄位、要查詢的資料」。檔案再看是整個上傳下載、多台主機掛載，還是只給一台虛擬機改寫。',
          '有欄位的資料看用法：要交易與外鍵的、以一個鍵讀寫一筆的、掃過大量歷史做統計的、可以重新算出來的，各是不同的類型。',
        ],
        explanation: '物件儲存：有聲書的音檔與每天的備份檔，都是寫一次、整個讀取。區塊儲存：自架搜尋引擎的索引只給一台虛擬機用，而且不斷改寫小區塊。共用檔案儲存：美編的專案檔要讓三台主機同時掛載，物件儲存不能直接開檔改寫，區塊儲存一般只掛在一台。受管關聯式資料庫：訂單、付款與庫存需要交易，會員資料要外鍵與各種條件的查詢。NoSQL 資料庫：收聽進度以鍵讀寫一筆、筆數很多、欄位不固定、不需要合併查詢。記憶體快取：熱門書單讀得非常頻繁，遺失了可以重算。資料倉儲：三年的銷售明細要掃過大部分資料做統計。選好類型之後，再到供應商的清單找名字，例如資料倉儲是 Amazon Redshift 或 BigQuery。',
        mistakes: [
          { answer: { ...NEEDS, 'n-hot': 'sql' }, rule: 'classify.category', why: '以為有資料就該進關聯式資料庫；每秒上千次的重複讀取會壓垮它，而熱門書單遺失了可以重算，適合放快取。' },
          { answer: { ...NEEDS, 'n-sales': 'sql' }, rule: 'classify.category', why: '因為行銷人員用 SQL 就選關聯式資料庫；一次掃過三年明細的統計是資料倉儲的工作，放在同一個資料庫會拖慢結帳。' },
          { answer: { ...NEEDS, 'n-shared': 'object' }, rule: 'classify.category', why: '以為檔案都放物件儲存；舊的編輯軟體要掛載目錄、直接開檔存檔，三台主機共用要用共用檔案儲存。' },
          { answer: { ...NEEDS, 'n-order': 'nosql' }, rule: 'classify.category', why: '只想到訂單筆數很多；結帳要同時更新三張表、全部成功或全部取消，需要關聯式資料庫的交易。' },
        ],
      },
      {
        id: 'cld08-x-lockin', title: '估計搬走的工夫', scenario: 'cld08-lockin', kind: 'classify',
        statement: '依「搬到另一家的工夫」決策表，判斷八個元件的工夫是低、中還是高。先從每個元件的做法找出兩件事：程式依賴的是通用的標準還是供應商專有的介面，以及有沒有必須一起搬走的資料。可以重新產生的快取不算必須搬的資料。',
        items: Object.keys(LEAVE), categories: EFFORT, answer: LEAVE,
        hints: [
          '容器映像、Kubernetes 的設定檔、標準 SQL 與一般的 Linux 指令稿是通用的標準；SDK、事件格式、專有的語法與設定規則是供應商專有。',
          '資料只算留在這個元件裡、搬走時非帶不可的。結果寫到別的資料庫、做完就結束，或可以重新產生的，都不算。',
        ],
        explanation: '低（通用、沒有資料）：書店網站與對帳程式，換一家後重新部署即可。中：訂單資料庫是通用的 PostgreSQL，但有全部的訂單要搬；縮圖函式與 CDN 沒有必須搬的資料，但事件格式與轉址規則是專有的，要重寫。高（專有、有資料）：收聽進度要改寫呼叫 SDK 的程式、又有兩年的紀錄；銷售統計用了專有的 SQL 語法，加上三年的明細；音檔的上傳程式直接呼叫 SDK，又有好幾萬個檔案。高的元件不一定要換掉，但可以先留退路：例如把呼叫 SDK 的程式集中在一個模組，音檔的上傳程式就從「到處要改」變成「改一個地方」。',
        mistakes: [
          { answer: { ...LEAVE, 'k-orders': 'low' }, rule: 'classify.category', why: '只看到 PostgreSQL 兩家都有；程式幾乎不用改，但全部的訂單仍然要匯出、搬移與核對。' },
          { answer: { ...LEAVE, 'k-audio': 'mid' }, rule: 'classify.category', why: '以為檔案到哪裡都一樣；上傳程式直接呼叫供應商的 SDK 要改寫，好幾萬個檔案也要搬，兩個問題都不利。' },
          { answer: { ...LEAVE, 'k-cdn': 'high' }, rule: 'classify.category', why: '把 CDN 的快取當成必須搬走的資料；快取可以重新產生，要重做的只有專有的規則。' },
          { answer: { ...LEAVE, 'k-thumb': 'low' }, rule: 'classify.category', why: '以為函式很短就沒有鎖定；它照供應商的事件格式與觸發設定寫成，換一家要改寫。' },
        ],
      },
    ],
  },
};
