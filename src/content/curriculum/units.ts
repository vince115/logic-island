import type { IslandId, LessonId, LessonPrefixWritten } from './schema';

/**
 * 2026-11-01: each island is a subject area; its 20 lessons fall into units (科目), shown when an island is chosen on
 * the map. Every lesson belongs to exactly one unit of its own island, in the recommended order
 * (tests/curriculum.test.ts checks this).
 */
export interface CurriculumUnit { title: string; summary: string; lessonIds: LessonId[] }

const range = (prefix: LessonPrefixWritten, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${String(from + i).padStart(2, '0')}` as LessonId);

export const UNITS: Record<IslandId, CurriculumUnit[]> = {
  foundations: [
    { title: '程式入門', summary: '程式、變數、輸入輸出與運算子', lessonIds: range('F', 1, 4) },
    { title: '條件與迴圈', summary: '判斷、邏輯運算與三種迴圈', lessonIds: range('F', 5, 9) },
    { title: '字串與陣列', summary: '字串、一維與二維陣列的操作', lessonIds: ['F10', 'F11', 'F12', 'F16'] },
    { title: '函式與遞迴', summary: '函式、參數、作用域與遞迴', lessonIds: ['F13', 'F14', 'F15', 'F18'] },
    { title: '除錯、複雜度與挑戰', summary: '除錯技巧、複雜度入門與綜合挑戰', lessonIds: ['F17', 'F19', 'F20'] },
  ],
  structures: [
    { title: '線性結構', summary: '結構概論、陣列、字串與鏈結串列', lessonIds: range('D', 1, 4) },
    { title: '堆疊與佇列', summary: '後進先出、先進先出與雙端佇列', lessonIds: range('D', 5, 7) },
    { title: '集合與雜湊', summary: 'Set、Map 與雜湊表', lessonIds: range('D', 8, 10) },
    { title: '樹與堆積', summary: '樹、二元樹、走訪、搜尋樹與堆積', lessonIds: range('D', 11, 15) },
    { title: '圖與綜合', summary: '圖、表示法、並查集、選型與綜合挑戰', lessonIds: range('D', 16, 20) },
  ],
  algorithms: [
    { title: '分析與搜尋', summary: '複雜度分析、模擬、線性與二分搜尋', lessonIds: range('A', 1, 4) },
    { title: '排序', summary: '基本排序、合併排序與快速排序', lessonIds: range('A', 5, 7) },
    { title: '陣列技巧', summary: '雙指標、滑動視窗與前綴和', lessonIds: range('A', 8, 10) },
    { title: '遞迴、回溯與貪心', summary: '分治、回溯搜尋與貪心選擇', lessonIds: range('A', 11, 13) },
    { title: '圖論', summary: 'BFS、DFS 與最短路徑', lessonIds: range('A', 14, 16) },
    { title: '動態規劃與 APCS', summary: '動態規劃、背包、解題策略與綜合試煉', lessonIds: range('A', 17, 20) },
  ],
  // Phase F.1a–F.1d: all 20 lessons are written; Phase F.2: the home map shows these units when the island is chosen.
  databases: [
    { title: '資料庫與 SQL 基礎', summary: 'DBMS 的角色、關聯式模型與鍵；SELECT 查詢、彙總與分組', lessonIds: range('DB', 1, 4) },
    { title: '進階 SQL 與資料定義', summary: '多表合併、子查詢、CTE 與視窗函式；建表、約束與資料修改', lessonIds: range('DB', 5, 7) },
    { title: '資料庫設計', summary: 'ER 模型、從 ER 圖到資料表、正規化', lessonIds: range('DB', 8, 10) },
    { title: '效能與資料庫程式', summary: 'B+ 樹索引、查詢計畫與調校；檢視表、預存程序與觸發器', lessonIds: range('DB', 11, 13) },
    { title: '交易、應用程式與安全', summary: 'ACID、隔離等級與並行控制；驅動程式、ORM 與 N+1；SQL injection 與最小權限', lessonIds: range('DB', 14, 17) },
    { title: '資料模型、架構與綜合挑戰', summary: 'NoSQL 與 CAP；備份、複寫與分片；從需求到安全串接的完整應用', lessonIds: range('DB', 18, 20) },
  ],
  // 2026-11-20 (course production, batch 1): the written lessons only; the island's other units come with their lessons.
  // AIF-1 to AIF-5: the whole island, AIF01–AIF20.
  'ai-foundations': [
    { title: 'AI 的定義與歷史', summary: 'AI 的四種定義、理性代理人與圖靈測試；從達特茅斯會議、專家系統與 AI 寒冬到深度學習與基礎模型', lessonIds: range('AIF', 1, 2) },
    { title: '代理人與搜尋', summary: 'PEAS、環境性質與代理人類型；問題形式化、無資訊搜尋、啟發式搜尋與 A*', lessonIds: range('AIF', 3, 5) },
    { title: '區域搜尋與賽局', summary: '爬山法、模擬退火與基因演算法；minimax、alpha-beta 剪枝、expectiminimax 與蒙地卡羅樹搜尋', lessonIds: range('AIF', 6, 8) },
    { title: '限制滿足與知識表示', summary: 'CSP、回溯、前向檢查、AC-3 與 MRV／LCV；語意網路、框架、本體論與知識圖譜', lessonIds: range('AIF', 9, 10) },
    { title: '邏輯與推論', summary: '命題邏輯的模型檢查、推論規則、CNF 與歸結、Horn 子句的前向與後向鏈結；一階邏輯的量詞、合一與前向鏈結', lessonIds: range('AIF', 11, 12) },
    { title: '機率與貝氏推論', summary: '聯合分布、邊際化、條件機率與條件獨立；貝氏定理、基本比率與單純貝氏；貝氏網路的因式分解、d-分離、枚舉、變數消去與抽樣', lessonIds: range('AIF', 13, 15) },
    { title: '時序機率與序列決策', summary: '馬可夫鏈、穩態分布與隱馬可夫模型的濾波與 Viterbi；期望效用、風險態度與資訊價值；MDP、貝爾曼方程、價值迭代與策略迭代', lessonIds: range('AIF', 16, 18) },
    { title: '負責任的 AI 與綜合專題', summary: '傷害來源、分組混淆矩陣與公平性指標的取捨、隱私保護、可解釋性、人類監督與治理；把搜尋、賽局、機率推論、期望效用與 MDP 接成一個迷宮代理人，並寫出含風險分級的設計報告', lessonIds: range('AIF', 19, 20) },
  ],
  // LNX-1 to LNX-5: the whole island, LNX01–LNX15.
  'linux-systems': [
    { title: 'Linux 與 Shell 入門', summary: '核心與使用者空間、GNU／Linux、發行版與 LTS；終端機、Shell、提示字元、選項與參數、man 與 --help', lessonIds: range('LNX', 1, 2) },
    { title: '檔案系統與檔案操作', summary: 'FHS、絕對與相對路徑、掛載與 df、du；mkdir、cp、mv、rm、萬用字元、隱藏檔與符號連結', lessonIds: range('LNX', 3, 4) },
    { title: '文字處理與管線', summary: 'cat、less、head、tail、grep、sort、uniq、wc、cut；管線與標準輸出、標準錯誤的重新導向', lessonIds: range('LNX', 5, 5) },
    { title: '使用者、群組與權限', summary: 'UID 與 GID、/etc/passwd 與 /etc/group、useradd、usermod -aG、sudo 與服務帳號；rwx、八進位與符號 chmod、chown、chgrp 與 umask', lessonIds: range('LNX', 6, 7) },
    { title: '行程與套件', summary: 'PID、ps、top、前景與背景工作、kill 與訊號、結束碼；apt 的套件庫、相依、安裝與移除、版本鎖定與安全更新', lessonIds: range('LNX', 8, 9) },
    { title: '服務與日誌', summary: 'systemd 與 unit 檔、systemctl、enable 與 start、Restart= 與服務相依；journalctl 的單位、等級與時間範圍過濾、/var/log 與日誌輪替', lessonIds: range('LNX', 10, 11) },
    { title: '遠端連線、指令稿與排程', summary: 'SSH 的協定步驟、ed25519 金鑰、known_hosts 與只允許金鑰登入；Bash 指令稿的變數、條件、迴圈、函式與 set -euo pipefail；crontab、systemd timer、時區與 flock', lessonIds: range('LNX', 12, 14) },
    { title: '綜合專題', summary: '接手一台伺服器並完成一天的維護：帳號與權限、SSH 金鑰、部署服務、從日誌追查故障、排程備份、套件更新與變更紀錄', lessonIds: range('LNX', 15, 15) },
  ],
  // SRV-0 (2026-11-22): the network and servers island is prepared for authoring; its units come with its first lessons.
  // DKR-1 (2026-11-23): DKR01–DKR04 on engine stage E20; the later lessons need E21–E24.
  'docker-containers': [
    { title: '容器與 Docker 入門', summary: '容器與虛擬機、namespace 與 cgroup、共用核心；Docker client、daemon、containerd 與 runc、socket 與 docker 群組、Registry 與 Image 名稱；Image 與 Container 的生命週期、可寫層與日誌、結束碼與清理；docker run、ps、logs、exec、連接埠對應與常見錯誤', lessonIds: range('DKR', 1, 4) },
    { title: 'Dockerfile 與建置快取', summary: 'FROM 與基底 Image、RUN、COPY、WORKDIR、ENV、ARG、EXPOSE、USER、CMD 與 ENTRYPOINT 的 exec 與 shell 形式、.dockerignore；層與 docker history、快取鍵與失效、指令順序、Image 大小與清理', lessonIds: range('DKR', 5, 6) },
    { title: '資料與網路', summary: '可寫層與具名 Volume、copy-up、bind mount 與唯讀、tmpfs、--mount、匿名 Volume 與清理、以 tar 備份與還原、以 UID 判斷的權限；預設 bridge 與自訂網路、內建 DNS、網路隔離、容器埠與公開埠、network connect、host 與 none 網路', lessonIds: range('DKR', 7, 8) },
    { title: 'Compose 與 Image 發布', summary: 'compose.yaml 的服務、變數、Volume 與健康檢查、depends_on 的等待條件、docker compose 的日常操作；多階段建置、COPY --from、distroless 與 scratch、--target 與建置參數；Registry、tag 與 digest、login 與權限、push 與 pull、latest 的風險與不可變標籤', lessonIds: range('DKR', 9, 11) },
    { title: '安全、除錯與上線準備', summary: '以資安審查找出 root、特權、socket 與留在層裡的機密，USER、能力、唯讀與 tmpfs、最小基底與弱點掃描；以狀態、日誌、inspect 與 events 除錯，結束碼、重啟迴圈與 OOMKilled；健康檢查、CPU 與記憶體上限、重新啟動策略、SIGTERM 與 PID 1 的優雅關閉', lessonIds: range('DKR', 12, 14) },
    { title: '綜合專題', summary: '分六關把三層式的應用從筆電帶到可以上線：多階段、非 root 的 Image，Compose 開發環境與健康檢查，找出並移除留在舊 Image 的金鑰，版本標籤與私有 Registry，以 digest 與正式環境的設定上線，依檢查清單驗收並修好手動部署造成的故障', lessonIds: ['DKR15'] },
  ],
  // CICD-1 (2026-11-23): CICD01 on the devops-explorer's deployment histories (D1); CICD-2: CICD02 on E25 git and E26 forge; CICD-3: CICD03–CICD05 on E27 workflows and E28 actions; CICD-4: CICD06–CICD08 on E29 artifacts; CICD-5: CICD09 on E30–E31, CICD10 on D2, CICD11 on D3; CICD-6: CICD12–CICD14 on D4, D2, D3 and the terminal.
  'devops-cicd': [
    { title: 'DevOps 與交付的基本觀念', summary: '開發與維運的隔閡、共同責任與自動化，小批量與快速回饋，DORA 的四個指標與怎麼讀它們', lessonIds: ['CICD01'] },
    { title: '團隊協作與 Git', summary: '分支與 Pull Request、同事審查與分支保護、Trunk-based 與 Git Flow、merge 與 rebase 的歷史、三種合併方式與解決衝突', lessonIds: ['CICD02'] },
    { title: '持續整合與 GitHub Actions', summary: '頻繁整合、自動建置、快速回饋與綠燈主分支；workflow、job、step 與 action、runner、觸發事件與篩選、needs、matrix 與輸出、最小權限；測試金字塔、測試的順序與報告、平行執行與不穩定的測試', lessonIds: ['CICD03', 'CICD04', 'CICD05'] },
    { title: '建置、設定與機密', summary: '可重現建置、產出物與快取、在管線裡建置並推送 Image、版本號；設定與程式碼分離、環境變數與各環境的值、預設值與設定驗證；機密與一般設定、secret 的存放與遮蔽、script injection、最小權限、輪替與外洩應變', lessonIds: ['CICD06', 'CICD07', 'CICD08'] },
    { title: '部署與監控', summary: '持續交付與持續部署、從 staging 晉升到 production、人工核准、部署後的冒煙測試與部署紀錄；滾動、藍綠與金絲雀部署、流量切換與資料庫相容性；指標、四大黃金訊號、儀表板、告警門檻與告警疲勞', lessonIds: ['CICD09', 'CICD10', 'CICD11'] },
    { title: '日誌、回滾與事故', summary: '結構化日誌、集中收集、關聯 ID、遮蔽敏感資料與保留期限；以 digest 回滾、功能旗標、向前修復、相容的資料庫遷移與發布檢查清單；嚴重等級、事故指揮與對外溝通、時間線與不究責的事後檢討', lessonIds: ['CICD12', 'CICD13', 'CICD14'] },
    { title: '綜合專題', summary: '分六關把咖啡店的點餐服務從 commit 帶到上線：PR 與必要檢查、只建置一次的 Image 與快取、各環境的設定與機密、以同一個 digest 晉升、金絲雀計畫與症狀告警、回滾演練與事故時間', lessonIds: ['CICD15'] },
  ],
  // KUB-1 (2026-11-24): KUB01–KUB04 on the terminal with a simulated cluster (E32 cluster, E33 probes, E34 workloads),
  // KUB02 beside a network-protocol scene; KUB-2: KUB05–KUB07 on E35 kube-net, E36 kube-config and E37 ingress, KUB07
  // beside a network-protocol scene too; KUB-3: KUB08–KUB10 on E38 kube-storage, E39 helm and E40 autoscaling; KUB-4:
  // KUB11 on the terminal (rollouts), KUB12–KUB14 on the devops-explorer's dashboards (KUB12 with the terminal), D5
  // traces (KUB13) and D6 SLOs (KUB14); KUB-5: the capstone KUB15 (challenge-stages).
  'kubernetes-reliability': [
    { title: '編排的觀念與叢集架構', summary: '單機 Compose 的極限、宣告式的期望狀態與調和迴圈、排程、自我修復、排空節點與節點失聯，何時不需要編排；控制平面與工作節點的元件、kubeconfig 與 static pod，一次 kubectl apply 從 API server、etcd、scheduler 到 kubelet 的路徑', lessonIds: ['KUB01', 'KUB02'] },
    { title: 'Pod 與工作負載', summary: '以 YAML manifest 描述 Pod、多容器 Pod、init container 與 sidecar，phase、重啟策略與 CrashLoopBackOff，存活、就緒與啟動探針與優雅終止；Deployment、ReplicaSet 與 Pod 三層物件、Label 與選擇器、調整副本數與自動補回的 Pod', lessonIds: ['KUB03', 'KUB04'] },
    { title: '服務、設定與入口', summary: 'Service 的穩定名稱與 ClusterIP、ClusterIP／NodePort／LoadBalancer／headless，port、targetPort 與 nodePort，只收就緒 Pod 的 Endpoints 與 EndpointSlice，叢集 DNS 與 port-forward；設定與機密離開 Image，ConfigMap 與 Secret 以環境變數或掛載檔案交給 Pod、改了設定之後什麼會跟著變，Secret 只是編碼、imagePullSecrets 與 immutable；Ingress 與 Ingress Controller、主機與路徑路由、在入口終止 TLS、一個 HTTPS 請求從 DNS 到 Pod 的路徑，Gateway API 與加權的金絲雀分流', lessonIds: ['KUB05', 'KUB06', 'KUB07'] },
    { title: '儲存、套件與擴展', summary: '資料為什麼要離開 Pod，PersistentVolume、PersistentVolumeClaim 與 StorageClass，靜態與動態佈建、綁定時機與卡在 Pending 的 PVC，存取模式、Delete 與 Retain，StatefulSet 的固定名稱與每個 Pod 一個 PVC，備份與還原、資料庫放在叢集內還是用託管服務；Helm chart 的 Chart.yaml、values 與樣板，helm template 與 lint、各環境的 values 檔，install、upgrade、history、rollback 與 --atomic；requests、limits 與 QoS class，metrics-server 與 kubectl top，HPA 的公式、容忍度與縮減的穩定視窗、指標來源，以及節點擴展與 VPA', lessonIds: ['KUB08', 'KUB09', 'KUB10'] },
    { title: '發布、監控與可靠性', summary: '以 maxSurge、maxUnavailable 與就緒探針不中斷地滾動更新，progressDeadlineSeconds 與卡住的更新，rollout history、undo、pause 與 restart，Recreate、回滾回不去的設定與資料庫，金絲雀與藍綠部署；叢集的 USE 與 RED、metrics-server 與 Prometheus，重啟次數、OOMKilled 與 logs --previous，Warning 事件，requests 與實際用量的容量規劃與告警規則；監控與可觀測性，指標、日誌與追蹤，瀑布圖、自身時間與關鍵路徑，trace_id 的關聯，OpenTelemetry，頭部與尾端取樣、高基數標籤；從使用者角度定義的 SLI、SLO 與錯誤預算、錯誤預算政策，消耗率與多視窗的依 SLO 告警，SLA 與每多一個 9 的代價', lessonIds: ['KUB11', 'KUB12', 'KUB13', 'KUB14'] },
    { title: '綜合專題', summary: '分六關把 shop 的 catalog 帶成可靠的服務：以 Helm chart 與 production 的 values 部署並從入口驗收、HPA 與不減少容量的滾動更新、以 --atomic 自動退回壞版本、錯誤預算與依 SLO 的消耗率告警、節點斷電的混沌演練與追蹤、不究責的事後檢討與消除 toil', lessonIds: ['KUB15'] },
  ],
  'network-servers': [
    { title: '位址、名稱與請求', summary: '公有與私有 IP、介面與路由、監聽埠與 socket、ss、lsof 與 nc；DNS 區域、A／CNAME／MX／TXT、TTL 與快取、dig；用 curl 讀懂 HTTP 請求、回應、狀態碼與重新導向', lessonIds: range('SRV', 1, 3) },
    { title: '憑證與網頁伺服器', summary: '憑證鏈、ACME 與 Let\'s Encrypt、certbot 自動更新、HSTS 與到期監控；網頁伺服器與應用伺服器、並行模型、逾時與 502／504；nginx 的 server 與 location、nginx -t 與 reload、存取與錯誤日誌', lessonIds: range('SRV', 4, 6) },
    { title: '代理、防火牆與通道', summary: '反向代理與 proxy_pass 的路徑規則、轉送標頭與 WebSocket、502 與 504；upstream 負載平衡、健康檢查與工作階段；ufw 與 nftables 的主機防火牆、規則順序與狀態追蹤；SSH 通道、ProxyJump 與跳板機', lessonIds: range('SRV', 7, 10) },
    { title: '快取、診斷與故障排除', summary: 'Cache-Control、驗證器與 304、CDN 邊緣節點的命中與過期、版本化檔名與快取清除、nginx 的 proxy_cache；由下而上排查連線：ip、dig、ping、traceroute 與 mtr、nc 與 ss、curl -w、tcpdump；依症狀建立假設、分辨 502 與 504、資源與日誌的時間線、修復後驗證', lessonIds: range('SRV', 11, 13) },
    { title: '綜合專題', summary: '架設並維運一個 HTTPS 網站：修好網域並取得憑證、反向代理與負載平衡、防火牆與跳板機、CDN 與快取，追蹤一個請求經過的每一段，再找出只壞了一台後端的故障', lessonIds: range('SRV', 14, 14) },
  ],
  // CLD-1 (2026-12-09): the cloud-infrastructure island opens with CLD01–CLD02 (case-analysis); CLD03 needs the E41 cloud stage.
  // CLD-3a: 儲存與資料庫 covers CLD06 (case-analysis) and CLD07 (architecture-diagram + network-protocol).
  // CLD-3b: 供應商的服務對照 holds CLD08 (case-analysis), the one lesson that names real vendors (CLD0_CLOUD_CAPABILITY.md §5).
  // CLD-4: 基礎設施即程式碼 covers CLD09 and CLD10 (terminal, E42 terraform); CLD-5 adds CLD11 (terminal, E43 tf-state).
  // CLD-5: 安全與成本 covers CLD12 (case-analysis) and CLD13 (kpi-dashboard, on case-analysis).
  // CLD-2: 運算、網路與身分 covers CLD03 (terminal, E41), CLD04 (network-protocol) and CLD05 (case-analysis).
  'cloud-infrastructure': [
    { title: '雲端的基本概念', summary: '隨需與彈性、IaaS、PaaS 與 SaaS、共同責任模型、公有、私有與混合雲、按用量計費與固定成本的比較；區域與可用區、依延遲、資料落地與可用服務選擇區域、帳號與專案、開發、測試與正式環境的隔離', lessonIds: range('CLD', 1, 2) },
    { title: '運算、網路與身分', summary: '依工作負載選擇機型與映像、金鑰對與 SSH 登入、以初始化腳本自動設定新主機、停止與終止對資料、IP 與費用的影響；VPC 與子網路、路由表、網際網路閘道與 NAT、安全群組；使用者、群組與角色、政策的評估順序、最小權限與存取金鑰的輪替', lessonIds: range('CLD', 3, 5) },
    { title: '儲存與資料庫', summary: '物件儲存與檔案系統、儲存類別與取回費、生命週期規則、版本控制、封鎖公開存取、儲存桶政策與 ACL、預簽章網址；託管與自建資料庫的責任、自動備份與還原點、讀取複本與複寫延遲、多可用區的切換與遺失的寫入、維護時段、私有的連線端點', lessonIds: range('CLD', 6, 7) },
    { title: '供應商的服務對照', summary: '以類別讀懂 AWS 與 Google Cloud 的服務名稱：運算與受管容器、儲存與資料庫、網路與身分；範圍不同的 VPC 與子網路、帳號與專案；依需求選服務類型；專有介面與資料造成的鎖定風險', lessonIds: ['CLD08'] },
    { title: '基礎設施即程式碼', summary: '手動設定的風險、命令式與宣告式、冪等、組態漂移的偵測、以 Git 與計畫審查修改、可重建的環境；Terraform 的 provider、resource、variable 與 output，計畫的新增、修改、重建與刪除，相依關係決定的順序，以變數區分環境；遠端 state 與鎖定、import、本機模組，以及不重建主機的整理', lessonIds: range('CLD', 9, 11) },
    { title: '安全與成本', summary: '共同責任與常見的錯誤設定、依暴露程度與影響排先後、傳輸中與靜態加密、金鑰管理、安全基準與核准清單、稽核日誌與外洩的處理順序；計量單位與架構的費用估算、隨需、預留與 Spot、標籤、預算與預測告警、閒置與過大的資源', lessonIds: range('CLD', 12, 13) },
    // CLD-6: 災難復原 covers CLD14 (architecture-diagram: the restore simulation with the recovery time and the choice of a plan); + 綜合專題 (CLD15, the capstone, on E44); the island's units are complete.
    { title: '災難復原', summary: 'RPO 與 RTO 由業務決定、每一種故障會帶走哪些副本、跨區域與獨立帳號的備份、從故障到恢復服務的每一步、四種復原方案的費用與速度、還原演練與一頁的復原計畫', lessonIds: ['CLD14'] },
    { title: '綜合專題', summary: '分六關把寄售平台的八條需求做成可以重建的架構：區域與不重複的位址、以群組為來源的連線規則、撐得過可用區故障的主機與資料庫、共用模組而分開 state 的兩個環境、套用之前的安全與成本檢查，以及帳號被刪光之後的重建、復原目標與費用', lessonIds: ['CLD15'] },
  ],
  // LLM-0 (2026-11-22): the large-language-models and generative-ai islands are prepared for authoring; their units come
  // with their first lessons.
  // LLM-1: LLM01–LLM03. LLM-2a (2026-12-16): LLM04, LLM05. LLM-2b (batch 142): LLM06 (scaling explorer), LLM07 (decoder explorer). LLM-2c (batch 143): LLM08 (chat explorer), LLM09 (call explorer). LLM-3a (batch 151): LLM10 (evals explorer), LLM11 (context explorer). LLM-3b (batch 152): LLM12 (structured explorer), LLM13 (tool explorer). LLM-3c: LLM14 (passage explorer), LLM15 (the graph walk). LLM-3d: LLM16 (chunk explorer), LLM17 (hybrid explorer). LLM-3e: LLM18 (guard explorer), LLM19 (preference explorers). LLM-3f: LLM20 (scores and judge explorers). LLM-4a: LLM21 (adapter explorer). LLM-4b: LLM22 (cache, slots, draft and speed explorers) and LLM23 (format and grid explorers, and scores). LLM-4c: LLM24 (golden questions and requests). LLM-4d: the capstone LLM25; the island is complete.
  // ML-1 (2026-12-11): 機器學習島 opens with ML01–ML04, ML-2 adds ML05–ML07, ML-3 ML08–ML10, ML-4 ML11–ML13, ML-4b ML14, ML-4c ML15, ML-5a ML16, ML-5b ML17, ML-5c ML18, ML-6a ML19, ML-6b ML20, ML-6c ML21, ML-6d ML22, ML-7a ML23, ML-7b ML24, ML-7c ML25, the capstone.
  'machine-learning': [
    { title: '從問題到可以訓練的資料', summary: '機器學習的流程與任務類型、規則或機器學習、訓練與測試分開、基準；NumPy 陣列與 pandas 資料表；描述統計、圖表、離群值與相關；缺值、縮放、編碼、切分與資料洩漏', lessonIds: range('ML', 1, 4) },
    { title: '迴歸：用一條線預測數字', summary: '最小平方法、MSE、梯度下降、多元線性迴歸與係數的解讀、R²；多項式的次數、過擬合與欠擬合、偏差與變異、學習曲線；L2 與 L1 懲罰、正則化強度、Ridge、Lasso 與 Elastic Net', lessonIds: range('ML', 5, 7) },
    { title: '分類：把資料分到對的類別', summary: '距離、k 值、決策邊界、特徵縮放與維度詛咒；sigmoid、對數勝算、交叉熵、決策門檻與 softmax；先驗與後驗、條件獨立、詞袋模型與拉普拉斯平滑', lessonIds: range('ML', 8, 10) },
    { title: '樹與集成：一棵樹到一整片森林', summary: 'Gini 不純度、熵與資訊增益、節點分裂、樹深度與剪枝、把樹寫成規則；bootstrap、bagging、特徵隨機抽樣、投票與袋外分數；殘差擬合、學習率、輪數與提早停止', lessonIds: range('ML', 11, 13) },
    { title: '支援向量機：最寬的街', summary: '內積、向量長度與點到線的距離、最大間隔與支援向量、決策值；軟間隔、鬆弛量與 C 的取捨；核技巧、多項式與 RBF 核、γ 與過擬合；縮放與資料規模', lessonIds: range('ML', 14, 14) },
    { title: '特徵工程：做出模型用得上的欄', summary: '從日期取出星期、週末與月份，從文字取出詞數與關鍵詞；等寬與等量分箱、交互作用特徵；目標編碼、平滑與沒見過的類別、目標編碼的洩漏；過濾法、前向選擇與 Lasso 的特徵選擇', lessonIds: range('ML', 15, 15) },
    { title: '分群：讓資料自己長出群', summary: 'k-means 的指派與更新、慣性、群中心；分群前的縮放；手肘法與輪廓係數；起點的影響、k-means++ 與多次起點；k-means 不適合的群形狀；凝聚式階層分群、樹狀圖與 linkage；DBSCAN 的核心點、邊界點與雜訊、eps 與 min_samples', lessonIds: range('ML', 16, 17) },
    { title: '降維：把很多欄變成幾個軸', summary: '主成分是變異最大的方向；標準化對 PCA 的影響；解釋變異比例與保留的個數；投影、分數與負荷量；重建誤差；PCA 與 t-SNE、UMAP 的用途差異', lessonIds: range('ML', 18, 18) },
    { title: '評估：分數要看哪一個', summary: '混淆矩陣；準確率、精確率、召回率、特異度與 F1、F2；ROC 曲線與 AUC；PR 曲線與平均精確率；用誤判成本在驗證集選門檻；MAE、RMSE 與 R²；依情境選指標；k 折交叉驗證的平均與標準差、分層 k 折、留一法、時間序列切分；用同樣的折比較模型，測試集只用一次；類別不平衡、類別權重、過採樣、欠採樣與 SMOTE、移動門檻、折內重抽樣；參數與超參數、網格搜尋、隨機搜尋與對數尺度、最好的分數為什麼偏樂觀、巢狀交叉驗證、搜尋的預算', lessonIds: range('ML', 19, 22) },
    { title: '流程：從筆記本到可以上線', summary: 'Pipeline 與 ColumnTransformer；fit 學、transform 與 predict 用；沒看過的類別；前處理與選欄放在折內；多數決、平均機率與堆疊，什麼時候合起來比較準；連前處理一起搜尋；存檔、載入與版本', lessonIds: ['ML23'] },
    { title: '解釋：模型為什麼這樣答', summary: '全域與局部解釋；係數、樹的重要性與排列重要性；SHAP 值把一筆答案拆成貢獻；部分依賴圖；用重要性抓出洩漏的欄；沒有用敏感特徵，也要分組比較犯的錯；解釋的是模型，不是因果', lessonIds: ['ML24'] },
    { title: '專題：從問題到報告', summary: '一個專案六個關卡：定義問題與代價、切開並探索、比較模型、調參與門檻、測試集只開一次、寫出可重現的模型報告。', lessonIds: ['ML25'] },
  ],
  // DL-1 (2026-12-14): 深度學習島 opens with DL01–DL03.
  'deep-learning': [
    { title: '一個網路怎麼計算、怎麼變好', summary: '感知器、權重、偏差與門檻，XOR 與隱藏層，前向傳播與矩陣乘法；sigmoid、tanh、ReLU 與 GELU，飽和與斜率，softmax、均方誤差與交叉熵；斜率與學習率，收斂、震盪與發散，局部最小與鞍點，批次、隨機與小批次', lessonIds: ['DL01', 'DL02', 'DL03'] },
    // DL-2 (2026-12-14): DL04–DL07.
    { title: '梯度從哪裡來，網路怎麼練', summary: '計算圖、局部梯度與連鎖律，路上相乘、路和路相加，前向模式與反向模式，差分檢查；誤差訊號與反向傳播，梯度檢查，死掉的 ReLU；用 NumPy 寫出訓練迴圈、小批次、損失曲線；對稱的起點、梯度消失與爆炸、Xavier 與 He、梯度裁剪', lessonIds: ['DL04', 'DL05', 'DL06', 'DL07'] },
    // DL-3 (2026-12-15): DL08; DL-4a: DL09, DL10.
    { title: '用 PyTorch 做一樣的事', summary: 'tensor 的形狀、dtype 與 device，廣播，和 NumPy 共用或複製；requires_grad 與計算圖，autograd 對照手算的梯度，梯度的累加，torch.no_grad，搬到 GPU；nn.Module、損失函數物件與最佳化器，五行的訓練迴圈，驗證集與過度擬合，train 與 eval，state_dict；Dataset 與 DataLoader，正規化與擴增，切分與資料洩漏，collate_fn', lessonIds: ['DL08', 'DL09', 'DL10'] },
    // DL-4b (2026-12-15): DL11, DL12.
    { title: '讓訓練又快又穩', summary: '同一條長谷上的 SGD、Momentum、RMSProp 與 Adam，Adam 的兩個平均與開頭的修正，學習率的暖身與餘弦下降，L2 與 AdamW 的權重衰減；資料不夠時的 dropout、提早停止、標準化與資料擴增', lessonIds: ['DL11', 'DL12'] },
    // DL-5a (2026-12-15): DL13, DL14.
    { title: '看懂圖片', summary: '卷積核怎麼滑過一張圖，stride、padding 與輸出大小，共用權重，最大與平均池化，感受野；從 LeNet、AlexNet、VGG 到 ResNet 的設計想法、參數量、1 × 1 卷積與殘差連接，以及怎麼選骨幹網路', lessonIds: ['DL13', 'DL14'] },
    // DL-5b (2026-12-15): DL15, DL16. DL-5c: DL17, DL18.
    { title: '讀懂序列', summary: '隱藏狀態怎麼一步一步往下傳，沿時間的反向傳播與梯度消失，LSTM 與 GRU 的門，編碼器與解碼器；query、key、value 與縮放點積注意力，怎麼讀注意力熱圖，以及自注意力為什麼看不到順序；多頭注意力、位置編碼與遮罩，Transformer 區塊的零件，以及編碼器與解碼器的三種架構', lessonIds: ['DL15', 'DL16', 'DL17', 'DL18'] },
    // DL-6a (2026-12-15): DL19, DL20.
    { title: '用在自己的資料', summary: '把學過別的任務的網路拿來用：凍結骨幹、全部微調、分層學習率與什麼時候幫不上忙；把序列切成視窗，照時間分訓練與驗證，padding、打包與遮罩，1D 卷積，以及公平地比較幾種序列模型', lessonIds: ['DL19', 'DL20'] },
    // DL-6b (2026-12-16): DL21, DL22.
    { title: '把訓練管好', summary: '種子與實驗紀錄，訓練、驗證、測試的程式結構，檢查點與接著訓練，梯度累積與混合精度；從曲線、單一批次、梯度長度與停住的神經元找出訓練哪裡出錯，以及 NaN 的來源', lessonIds: ['DL21', 'DL22'] },
    // DL-6c (2026-12-16): DL23, DL24.
    { title: '看懂與交付', summary: '顯著圖、Grad-CAM、積分梯度與蓋住一塊，各自問的是什麼；用改過的考卷檢查網路有沒有靠捷徑，以及注意力權重當作理由的限制；把練好的網路匯出、包成推論函式，並調整批次與延遲', lessonIds: ['DL23', 'DL24'] },
    // DL-6d (2026-12-16): DL25, the island's last.
    { title: '專題：從問題到模型卡', summary: '一個專案六個關卡：定義問題與代價、照時間切段、先學會幾段、比較做法並調參、測試集只開一次並分組看錯誤、匯出模型與寫模型卡。', lessonIds: ['DL25'] },
  ],
  'large-language-models': [
    { title: '語言模型如何讀寫文字', summary: '逐一預測下一個 token、greedy、temperature、top-k 與 top-p 取樣、基礎模型、指令模型與推理模型、上下文視窗、知識截止與幻覺；BPE 子詞斷詞、UTF-8 位元組、token ID、特殊 token 與費用；embedding 向量、內積、餘弦相似度、最近鄰與 2D 投影', lessonIds: range('LLM', 1, 3) },
    { title: '語言模型的結構與預訓練', summary: 'decoder-only 的資料流、語言模型頭、logits 與 softmax、因果遮罩、錯開一格的答案、自迴歸生成、GPT 類與 BERT 類；因果與遮罩語言模型的題目、交叉熵與困惑度、語料的清理、過濾與去重、資料污染', lessonIds: range('LLM', 4, 5) },
    { title: '規模、預算與解碼', summary: '參數量、訓練 token 數與 FLOPs 的粗估、冪律與對數座標、固定預算的分配、把回答的運算量算進去；greedy、beam search 與長度修正、temperature、top-k 與 top-p 的互相影響、重複懲罰、停止序列與長度上限、依工作選設定', lessonIds: range('LLM', 6, 7) },
    { title: '聊天模型與呼叫', summary: '基礎模型與指令模型、監督式微調、聊天模板與角色標記、哪些 token 計分、指令資料集的重複與偏斜、災難性遺忘；messages、停止的原因、用量與費用、串流事件、速率限制、指數退避與 Retry-After、金鑰的保管', lessonIds: ['LLM08', 'LLM09'] },
    { title: '提示與上下文', summary: '角色、任務、限制、格式與分隔符、few-shot 範例、固定的測試情境、變好與變差、提示鏈、版本紀錄；多輪對話的狀態、token 預算、截斷、摘要與檢索、prompt caching', lessonIds: ['LLM10', 'LLM11'] },
    { title: '結構化輸出與函式呼叫', summary: 'JSON Schema 的型別、必填、選項與範圍，JSON、規格與內容三個問題，附上問題的重試，JSON 模式與受限解碼；函式的說明、六個步驟、執行前的檢查、附編號的結果、找不到與剩 0 個、只能查詢的函式', lessonIds: ['LLM12', 'LLM13'] },
    { title: '檢索增強生成', summary: '檢索、增強、生成三個步驟，提示裡的編號與出處，檢索失敗與生成失敗，RAG、微調與長上下文的選擇；索引與 metadata，暴力搜尋的 top-k，鄰近圖與 HNSW，recall@k，過濾的順序；三種切塊方法、大小與重疊、增量索引；BM25、RRF、重排序與改寫問題', lessonIds: ['LLM14', 'LLM15', 'LLM16', 'LLM17'] },
    { title: '安全與對齊', summary: '三種幻覺，grounding、引用檢查與說「不知道」的代價，輸入與輸出的檢查，個資，越獄與提示注入；偏好資料，RLHF 的三個階段，DPO，獎勵駭客與過度拒答，標註品質', lessonIds: ['LLM18', 'LLM19'] },
    { title: '評估', summary: '基準測試、任務評估集與人工評估，標準答案與規則評分，通過率的 95% 範圍與成對比較，基準污染，跨模型比較要先問的事，LLM-as-judge 的位置與長度偏誤、翻轉率與一致率', lessonIds: ['LLM20'] },
    { title: '微調', summary: '全部微調、LoRA 與 QLoRA 的記憶體，低秩的 B × A，秩要多大，adapter 合併，切分資料時不讓同一題跨兩邊，用評估集決定何時停止', lessonIds: ['LLM21'] },
    { title: '推論與部署', summary: 'prefill 與 decode，KV cache 省下的計算與占用的記憶體，靜態批次與連續批次，延遲與吞吐量，推測解碼；數值格式與量化、縮放係數與分組、訓練後量化，分類比較量化前後', lessonIds: ['LLM22', 'LLM23'] },
    { title: '應用評估', summary: '取回率與忠實度分開量，黃金測試集與必過的題目，三種錯誤與修正的順序，改版前的回歸測試，上線後的成本、延遲、失敗率與拒答率', lessonIds: ['LLM24'] },
    { title: '綜合專題', summary: '圖書館的小幫手：規格、檢索與出處、要確認的動作、十題黃金題目跑三個版本、交付成績與限制', lessonIds: ['LLM25'] },
  ],
  // GEN-1: GEN01–GEN02; GEN-2 (batch 117): GEN03–GEN05, on the generative engines; GEN-3 (batch 118): GEN06–GEN08; GEN-4 (batch 119): GEN09–GEN12; GEN-5 (batch 120): GEN13–GEN14; GEN-5b (batch 120b): GEN15; GEN-7 (batch 157): GEN16; GEN-8 (batch 167): GEN17–GEN19; GEN-9 (batch 168): GEN20.
  'generative-ai': [
    { title: '生成模型與自回歸生成', summary: '判別式與生成式模型、學習資料分布再取樣、似然、自回歸、VAE、GAN、流模型與擴散模型的家族地圖；機率連鎖律、生成迴圈、greedy 與取樣、log 機率與下溢、teacher forcing 與 exposure bias、圖像與音訊的離散化', lessonIds: range('GEN', 1, 2) },
    { title: '潛在空間、對抗與擴散', summary: '自編碼器與 VAE、潛在向量、重參數化、KL 散度與後驗崩潰、潛在插值；生成器與判別器、極小極大目標、訓練不穩定、模式崩潰、條件 GAN；前向加噪、雜訊預測、反向去噪、雜訊排程與取樣步數', lessonIds: range('GEN', 3, 5) },
    { title: '流模型、取樣與圖文對齊', summary: '可逆轉換、變數變換與精確的密度、速度場、flow matching、rectified flow；DDPM 與 DDIM、步數與品質的取捨、雜訊排程、可重現的種子；對比學習、共享嵌入空間、零樣本分類、文字編碼器與圖文嵌入的偏誤', lessonIds: range('GEN', 6, 8) },
    { title: '文字生圖、控制與編輯', summary: '潛在擴散的管線、交叉注意力、圖像提示詞、解析度與長寬比；classifier-free guidance、引導強度與負面提示；ControlNet、LoRA 與參考圖適配器、控制權重；加噪強度、遮罩修補、外擴、接縫檢查與指令式編輯', lessonIds: range('GEN', 9, 12) },
    { title: '影片、語音與音訊', summary: '影格分開、只看前面幾格與整段一起生成，閃爍、跳格與時間一致性，時空潛在表示與 Diffusion Transformer，文字生成影片、圖像生成影片與影片編輯，長度與解析度的計算量；TTS 管線、文字正規化與多音字、梅爾頻譜與聲碼器、神經音訊編解碼器與位元率、串流合成的延遲與語調、語音複製的同意；一次接一個音的自回歸、上下文長短與長程結構、照抄範例、文字／旋律／節奏條件、頻譜擴散、音樂授權', lessonIds: range('GEN', 13, 15) },
    { title: '看圖回答的模型', summary: '影像編碼器、投影層與語言模型、圖像切成的 token、縮小圖片的代價與分段送出、用圖像佔多少上下文與費用；在請求裡放圖、要求結構化的輸出、計數與小字的常見錯誤、用算式與格式檢查擷取結果', lessonIds: ['GEN16'] },
    { title: '評估、流程與責任', summary: '整批的分布距離與 FID、CLIP score、檢查表、成對比較與模型評審；節點式管線、批次與挑選、種子與編修紀錄、快取與重跑；著作權、肖像與聲音、使用條款、可見標示、浮水印與來源資訊、揭露的寫法', lessonIds: range('GEN', 17, 19) },
    { title: '綜合專題', summary: '分七個階段完成一張活動主圖：驗收標準、批次生成、修補與放大、VLM 與人的檢查、評估表與選定稿、來源標示與使用說明，和說明模型選擇、成本與風險的報告', lessonIds: ['GEN20'] },
  ],
  // AG-1 (batch 157): AG01–AG02, which need no tool calling (LLM12). AG-2 (batch 164): AG03–AG09. AG-3 (batch 165): AG10–AG14. AG-4 (batch 166): AG15–AG18. AG-5 (batch 167): AG19–AG24. AG-6 (batch 168): AG25.
  'ai-agents': [
    { title: 'Agent 與推理', summary: '模型、工具、記憶與環境、固定流程與自己決定下一步的 Agent、停止的條件、自主的四個等級、先問人再做；逐步推理、推理模型、多問幾次取最多的答案、虛構的步驟與算錯的步驟、把計算交給工具', lessonIds: range('AG', 1, 2) },
    { title: '工具與迴圈', summary: '工具的名稱、說明與輸入格式、要不要用工具的設定、一輪要求好幾個、執行前的檢查與錯誤訊息；寫說明、分合工具與回傳欄位；思考、行動、觀察的軌跡、訊息成對、停止的原因、完成的檢查與上限', lessonIds: range('AG', 3, 6) },
    { title: '規劃、上下文與記憶', summary: '拆成子任務、依賴與同時做、先規劃或走一步看一步、失敗後重試或改計畫；請求為什麼越來越長、裁掉舊結果、摘要、筆記與需要時才讀；跨對話的記憶：寫入的規則、更新、期限、檢索與被汙染的記憶；讓 Agent 決定要不要查、查哪裡、夠不夠、換個問法再查、何時停，以及答案的出處怎麼查證', lessonIds: range('AG', 7, 10) },
    { title: '模式與協定', summary: '提示串接、路由、平行化、協調者與工作者、評估者與優化者，先試最簡單的一種；MCP 的主機、客戶端與伺服器，工具、資源與提示，訊息的來回與兩種錯誤；用標準函式庫寫一台 MCP 伺服器並測試；用圖編排流程、檢查點、恢復、冪等鍵與重播', lessonIds: range('AG', 11, 14) },
    { title: '協作與安全', summary: '協調者與子 Agent、交接、任務說明與結果格式、錯誤怎麼傳遞、什麼時候一個 Agent 就夠；動作的風險分級、核准、修改與拒絕、等人時的存檔與恢復、升級；輸入、工具呼叫前與輸出的檢查、規則與分數、漏放與誤擋；直接與間接注入、致命三要素、最小權限、分開處理外來文字與紅隊測試', lessonIds: range('AG', 15, 18) },
    { title: '權限、評估與營運', summary: '檔案、網路、金鑰與權限模式、影響範圍與複本；任務的成功條件、跑很多次、連續成功、軌跡；基準測試被看過、評分方式與環境；重試、期限、冪等鍵、備援、斷路器與降級；token 費用、快取、同時呼叫與預算；執行追蹤、最早的錯與回歸案例', lessonIds: range('AG', 19, 24) },
    { title: '綜合專題', summary: '分七關讓一個訂單助理走到上線前：成功指標、流程與冪等鍵、記憶、人的核准、三道檢查與權限、評估集與執行追蹤、成本與回復計畫，最後的上線檢查清單', lessonIds: ['AG25'] },
  ],
  // OPS-1 (2026-12-09): OPS01–OPS04, the lessons that need no ML or DL background. OPS-2 (2026-12-15): OPS05. OPS-3 (2026-12-16): OPS06. OPS-4 (2026-12-16): OPS07. OPS-5 (2026-12-16): OPS08. OPS-6 (2026-12-16): OPS09. OPS-7 (2026-12-16): OPS10. OPS-8 (2026-12-16): OPS11. OPS-9 (2026-12-16): OPS12. OPS-10 (2026-12-16): OPS13. OPS-11 (2026-12-16): OPS14.
  'ai-engineering': [
    { title: '從原型到上線', summary: 'AI 系統的生命週期與元件地圖、一次請求經過 API、閘道、模型與檢索的路徑，傳統維運、MLOps 與 LLMOps 的差異、角色分工與「原型能跑」到「可以上線」的差距', lessonIds: range('OPS', 1, 1) },
    { title: '服務、閘道與容器', summary: '以 HTTP 端點提供推論：請求驗證、串流回應、逾時、錯誤碼與健康檢查；模型閘道的統一介面、金鑰與配額、備援路由與託管或自架的取捨；以 Dockerfile、層快取、多階段建置與掛載把 AI 服務打包成可重現的映像', lessonIds: range('OPS', 2, 4) },
    { title: '模型的打包與交付', summary: '一份產出物裡有什麼、pickle 與 safetensors、標頭與資料的排法、SHA-256 校驗碼與它擋不住的事、輸入輸出規格、版本與模型卡、寫進映像或掛載，以及啟動時的檢查與範例題', lessonIds: ['OPS05'] },
    { title: '發布與回滾', summary: '換模型和換程式的差別、藍綠與金絲雀用在模型上、影子部署與它看不到的事、樣本夠不夠判定、提示的版本與回滾、即時、批次與邊緣推論，以及設計題', lessonIds: ['OPS06'] },
    { title: '推論的容量與速度', summary: 'GPU 記憶體花在權重與 KV cache、批次大小與併發上限、靜態與連續批次、第一個 token 的時間與 p95、張量平行與多副本，以及用服務目標與費用選擇量化和顯示卡', lessonIds: ['OPS07'] },
    { title: '流量與自動擴展', summary: '固定台數與自動擴展的費用、CPU 與 GPU 使用率和待處理的請求數、冷啟動與縮放到零、佇列上限與背壓、429 與重試、擴展抖動，以及同時通過三種日子的設計題', lessonIds: ['OPS08'] },
    { title: '模型的版本與晉升', summary: '實驗追蹤與模型註冊的分工、一次執行要記下的輸入、哪些階段要重跑、從模型找到資料與反過來找、階段與別名、用同一份題目比較、差多少才算進步，以及寫一條晉升規則', lessonIds: ['OPS09'] },
    { title: '資料與特徵', summary: '從紀錄到特徵的四步、ETL 與 ELT、逐筆與整批的驗證規則、依時間點合併與資料洩漏、特徵庫與訓練－服務偏差、批次與串流、事件時間與遲到的資料，以及冪等的重跑、回填與新鮮度檢查', lessonIds: ['OPS10'] },
    { title: '檢查與交付', summary: '提示、設定與模型版本也要觸發 CI、單元測試、提示回歸測試與評估的分工、用評估分數擋住部署、pull request 與 main 各做什麼、模型金鑰與外部的 pull request、閘門悄悄失效的寫法，以及掃描、摘要與固定版本', lessonIds: ['OPS11'] },
    { title: '持續訓練', summary: '排程、資料量與效能下降三種觸發條件各漏掉什麼、新資料沒有通過驗證時怎麼辦、冠軍與挑戰者考同一份最新的題目、自動上線與人工核准、標籤晚到、題目混進訓練資料，以及同時通過兩種學期的設計題', lessonIds: ['OPS12'] },
    { title: '觀測與品質', summary: '健康檢查看不到的事、指標、日誌與追蹤如何用同一個編號連起來、每次呼叫要記的欄位、沒有部署卻換了模型版本、失敗讓延遲看起來變好、不吵也不漏的告警，以及預設不記錄問題與回答；再用 PSI 量分布差多少、用抽樣評分看答對幾成，分清楚資料漂移、概念漂移與預測分布改變，決定不處理、更新文件、回滾或再訓練', lessonIds: ['OPS13', 'OPS14'] },
    { title: '上線後評估', summary: '離線評估與線上評估的分工、每種問題各抽一些再加權、評審的兩種錯與人工標註、要幾個人和什麼時候看結果、人數不對先別看、每天偷看的代價、「沒幫助」的按鈕能說明什麼，以及離線贏了線上卻輸了該先查什麼', lessonIds: ['OPS15'] },
    { title: '成本', summary: '一次回答的帳單逐項拆開、以解決一個問題的費用當單位成本、提示快取的期限與命中、語意快取答錯與外洩的風險、可以等的工作改用批次、依難度路由到不同大小的模型，以及花費的通知與自動停用', lessonIds: ['OPS16'] },
    { title: '安全與法規遵循', summary: '金鑰漏在程式、日誌與提示的哪裡、送給模型前把個資換成代號再換回來、保存期限與每一份副本、不載入就檢查模型檔、看得出被改過的稽核紀錄，以及法規常見的要求可以拿出什麼證據（待專業人士審閱，不是法律意見）', lessonIds: ['OPS17'] },
    { title: '事故應變', summary: '指標正常時的錯誤回答、先查哪一個變了、分主題的開關與降級、止血與排隊的取捨、止血、恢復與更正三個時刻、受影響客人的名單與保存期限，以及把事故變成發布前的題目', lessonIds: ['OPS18'] },
    { title: '目標與容量', summary: 'AI 服務的三個目標與哪些算失敗、百分位為什麼不能平均、品質目標要評幾題、用錯誤預算決定從多少流量開始發布、幾週後的尖峰與最晚的訂購時間，以及照延遲的目標算要幾台與多少錢', lessonIds: ['OPS19'] },
    { title: '綜合專題', summary: '把檢查包裹照片的系統送上線：訂目標、打包、漸進式發布、監控與抽樣、成本與應變，最後寫出上線審查報告', lessonIds: ['OPS20'] },
  ],
  // FE-1 (2026-11-23): the frontend island's first units; FE-2 (2026-12-04) adds modules and the React units; FE-5 the last unit.
  frontend: [
    { title: '為什麼需要框架與元件', summary: '命令式 DOM 更新與宣告式的 render(state)、狀態與畫面同步、整塊重畫的代價；以參數接收資料、以回呼回報事件的元件函式、textContent 防止注入，以及何時值得使用框架', lessonIds: range('FE', 1, 1) },
    { title: 'TypeScript', summary: '型別註記與型別推論、讀懂編譯器的型別錯誤、strict 模式下的 undefined 與 unknown、型別在執行時被拿掉；interface 與 type、聯集與窄化、判別聯集與窮舉檢查、泛型與約束', lessonIds: range('FE', 2, 3) },
    { title: '模組與建置工具', summary: 'ES 模組的匯出與匯入、模組只執行一次、套件管理與語意化版本、鎖定檔、打包的相依圖、搖樹、內容雜湊與正式建置的步驟', lessonIds: range('FE', 4, 4) },
    { title: 'React 元件、狀態與表單', summary: '函式元件與 JSX、清單與 key、條件渲染；有型別的 props、useState 與不可變更新、單向資料流與狀態提升；事件處理、受控元件、送出前的驗證與送出流程', lessonIds: range('FE', 5, 7) },
    { title: '資料取得與狀態管理', summary: '副作用與 useEffect、依賴陣列與清除函式、載入／成功／空狀態／錯誤、競態與 AbortController、計時器；區域、共用、伺服器與 URL 狀態的位置、reducer 與判別聯集的動作、Context 與自訂 Hook、共用伺服器狀態', lessonIds: range('FE', 8, 9) },
    { title: 'Next.js：路由與渲染', summary: '檔案式路由、巢狀版面與 Link、動態路由與 await params、generateStaticParams 與 dynamicParams、notFound；Server 與 Client Components、use client 的邊界與可序列化的 props、靜態／SSG／動態渲染、Suspense 串流與送到瀏覽器的程式（以本站的 App Router 模型教）', lessonIds: range('FE', 10, 11) },
    { title: '測試與無障礙', summary: '單元測試與邊界情況、依角色與名稱的元件測試、user-event、vi.fn 與模擬伺服器當測試替身、決定值得測試的情境；ARIA 模式、對話框與分頁的焦點與鍵盤、移除項目後的焦點、自動與手動的無障礙測試', lessonIds: range('FE', 12, 13) },
    { title: '串流介面與綜合專題', summary: '逐段讀取串流回應與 TextDecoder、逐步渲染與 aria-busy、停止與中斷後重試、AI 回答的標示、來源與回報；分五關把島嶼書店做成 Next.js 應用：路由與版面、Server／Client 的邊界與共用購物車、判別聯集的型別、可存取的表單與對話框、測試，再依建置報告選渲染策略並驗收', lessonIds: range('FE', 14, 15) },
  ],
  // MOB-1 (2026-11-23): the mobile apps island's first units; MOB-2 adds forms, screens, routes and installation; MOB-3 the last three.
  'mobile-apps': [
    { title: '行動情境與導覽模式', summary: '使用情境、單手操作與可及範圍、螢幕尺寸與優先順序、網路與電量；分頁列、抽屜與底部面板的用途、做法與選擇', lessonIds: range('MOB', 1, 2) },
    { title: '觸控與指標', summary: '觸控目標尺寸、擴大點擊區域、touch-action 與手勢衝突、替代操作；Pointer Events、指標捕捉、可取消的拖曳與被動監聽器', lessonIds: range('MOB', 3, 4) },
    { title: '表單與螢幕', summary: 'type、inputmode 與 autocomplete、減少輸入量、虛擬鍵盤遮擋與欄位捲動；viewport-fit、安全區域與 env()、橫放時的版面、dvh 與 svh', lessonIds: range('MOB', 5, 6) },
    { title: '路線選擇與安裝', summary: '原生 App、跨平台框架與 PWA 的取捨、從需求出發的選擇、功能偵測；Web App Manifest、圖示與 maskable、安裝條件與顯示模式', lessonIds: range('MOB', 7, 8) },
    { title: '離線與效能', summary: 'Service Worker 的生命週期、Cache API、依資源選擇快取策略、離線時的替代回應與新版本的更新流程；低階裝置、長任務與讓路、防彈跳、只動 transform 與 opacity、頁面隱藏時暫停輪詢', lessonIds: range('MOB', 9, 10) },
    { title: '行動無障礙與裝置測試', summary: '用手機的螢幕閱讀器照腳本測試、文字放大與 320px 的重排、不鎖方向、拖曳的替代操作；裝置模式、模擬器與真機各能驗證什麼、遠端除錯、測試矩陣與可重現的錯誤回報', lessonIds: range('MOB', 11, 12) },
    { title: '綜合專題', summary: '分五關把小島外送做成可安裝、可離線的 PWA：分頁列與操作列、觸控目標與結帳表單、Manifest、會離線且會更新的 Service Worker、無障礙名稱與狀態訊息和會停止的輪詢，最後在真機上驗收並記錄', lessonIds: range('MOB', 13, 13) },
  ],
  // RWD-1 (2026-11-23): the responsive design island's first units; RWD-2 adds the grid and query units, RWD-3 the last two.
  'responsive-design': [
    { title: '響應式原則與單位', summary: '同一份 HTML 依寬度調整版面、行動優先、內容優先與漸進增強；viewport 設定、百分比、rem 與 em、vw 與 dvh，以及橫向捲動的成因', lessonIds: range('RWD', 1, 2) },
    { title: 'Flexbox', summary: 'flex 容器、主軸與交錯軸、justify-content 與 align-items；flex-basis、flex-grow、flex-shrink、flex 簡寫、min-width: 0、換行與 gap', lessonIds: range('RWD', 3, 4) },
    { title: 'CSS Grid', summary: 'grid 容器、軌道、fr 單位、格線編號與 span 的項目放置；命名區域、minmax()、auto-fill 與 auto-fit、自動排列與 dense', lessonIds: range('RWD', 5, 6) },
    { title: '媒體查詢與容器查詢', summary: '媒體特徵與範圍語法、串接順序、內容導向斷點與偏好查詢；container-type、@container、容器名稱與容器單位，元件層級的響應', lessonIds: range('RWD', 7, 8) },
    { title: '字級、圖片與元件', summary: '以 clamp() 寫流體字級與留白、確認文字可縮放；流動圖片、長寬比、srcset 與 sizes、picture；導覽收合與選單按鈕、表格的水平捲動、隱藏欄位與重排', lessonIds: range('RWD', 9, 11) },
    { title: '綜合專題', summary: '分五關完成小島市集的首頁：行動優先的骨架、會收合的導覽、Grid 命名區域的版面、依容器換排法的商品卡、流體字級與圖片，並在多個寬度驗收', lessonIds: range('RWD', 12, 12) },
  ],
  // WEB-1 (2026-11-23): the web foundations island's first units; WEB-2 adds the CSS unit.
  'web-foundations': [
    { title: '網頁如何運作與 HTML 結構', summary: 'HTML、CSS 與 JavaScript 的分工、頁面載入流程、DOM 與開發者工具；文件骨架、語意元素、地標區域與標題層級', lessonIds: range('WEB', 1, 2) },
    { title: '內容與表單', summary: '文字的語意、連結與錨點、相對與絕對路徑、圖片的替代文字與尺寸、影音與字幕；表單控制項、label 關聯、輸入類型與原生驗證', lessonIds: range('WEB', 3, 4) },
    { title: 'CSS：樣式、盒子與定位', summary: '選擇器、串接、特異性與繼承；盒模型、box-sizing、區塊與行內、外距合併；position 的五種值、包含區塊、z-index 與堆疊環境', lessonIds: range('WEB', 5, 7) },
    { title: 'JavaScript：DOM、事件與非同步', summary: 'DOM 樹與指令稿的執行時機、選取與修改元素、建立並插入元素；事件監聽、事件物件、冒泡與事件委派；事件迴圈、Promise、async／await 與非同步的錯誤處理', lessonIds: range('WEB', 8, 10) },
    { title: '資料、儲存與無障礙', summary: 'fetch、JSON、HTTP 狀態碼與載入／錯誤狀態；localStorage、sessionStorage、Cookie 與資料版本；無障礙名稱、ARIA 角色與狀態、焦點管理', lessonIds: range('WEB', 11, 13) },
    { title: '效能與綜合專題', summary: '關鍵渲染路徑、Core Web Vitals、資源載入與版面位移；不用框架完成小島圖書館的網站：語意結構、樣式、互動、資料、無障礙與效能五個關卡', lessonIds: range('WEB', 14, 15) },
  ],
  // CN-1 to CN-5: the whole island, CN01–CN20.
  networks: [
    { title: '分層模型與實體層', summary: '網路為什麼分層、OSI 與 TCP/IP、封裝與 PDU；訊號與媒介、頻寬、延遲、吞吐量與頻寬延遲乘積', lessonIds: range('CN', 1, 2) },
    { title: '區域網路與 IP 定址', summary: 'Ethernet 訊框、MAC 位址與交換器學習、VLAN；Wi-Fi、CSMA/CA 與換手；IPv4、子網路切割、私有位址與 IPv6', lessonIds: range('CN', 3, 5) },
    { title: '位址轉換與路由', summary: 'DHCP、ARP 與 NAT；路由表、最長前綴匹配與 TTL；距離向量、鏈路狀態與 BGP', lessonIds: range('CN', 6, 8) },
    { title: '傳輸層', summary: '連接埠、TCP 與 UDP、三向交握與連線關閉；滑動視窗、逾時重送、流量控制與壅塞控制', lessonIds: range('CN', 9, 10) },
    { title: '網路程式與應用層', summary: 'socket、訊息框架與並行伺服器；DNS 解析、HTTP 請求與回應、Cookie', lessonIds: range('CN', 11, 12) },
    { title: 'Web 安全、API 與效能', summary: 'TLS 1.3、憑證與 HSTS；REST、JSON、冪等性與 CORS；HTTP 快取、CDN、HTTP/2 與 HTTP/3', lessonIds: range('CN', 13, 15) },
    { title: '即時通訊與除錯', summary: '輪詢、SSE 與 WebSocket；ping、traceroute、dig、curl 與封包擷取的分層除錯', lessonIds: range('CN', 16, 17) },
    { title: '網路安全與防護', summary: 'CIA、中間人、偽冒、DoS 與釣魚；封包過濾、狀態檢查、DMZ、VPN 與零信任', lessonIds: range('CN', 18, 19) },
    { title: '綜合挑戰', summary: '追蹤一個 HTTPS 請求的每一步，實作並保護一個 REST API 服務，診斷埋入的網路錯誤', lessonIds: ['CN20'] },
  ],
  // SA-0a (2026-12-04): the systems-analysis island is prepared for authoring; its units come with its first lessons (SA-1).
  // SA-1 (2026-12-04): the island's first units, SA01–SA05 on case-analysis; SA06 on wait for model-diagram.
  // SA-2a (2026-12-06): + 使用案例與建模 (SA06, the first lesson on model-diagram MD1); SA07 on wait for MD2–MD4.
  // SA-2b (2026-12-09): + SA07 (process modeling, model-diagram MD2) in 使用案例與建模; SA08 on wait for MD3–MD4.
  // SA-2c (2026-12-11): + SA08 (class diagrams, MD3) and SA09 (sequence diagrams, MD4) in 使用案例與建模; SA10 on wait for MD5–MD6.
  // SA-3 (2026-12-11): + SA10 (activity and state diagrams, MD5) in 使用案例與建模, and 設計原則 (SA11, object-oriented design principles; SA12 on wait for MD6).
  // SA-4 (2026-12-12): + 架構與設計模式 (SA12, architecture styles, model-diagram MD6; SA13, design patterns).
  'systems-analysis': [
    { title: '開發生命週期與方法', summary: '規劃、分析、設計、實作、測試、部署與維護七個階段的目的、交付物與檢查點，利害關係人與系統分析師，缺陷越晚發現修正越貴；瀑布、V 模型、螺旋、迭代增量與敏捷，敏捷宣言、Scrum 的角色、事件與產出物、Kanban 的 WIP 限制，以決策表依專案條件選擇方法', lessonIds: range('SA', 1, 2) },
    { title: '可行性與提案', summary: '技術、經濟、營運與時程可行性，以固定規則算出回收期、ROI 與 NPV 及各指標的限制，一頁提案的問題陳述、可量測目標與範圍，範圍蔓延的早期徵兆', lessonIds: range('SA', 3, 3) },
    { title: '需求', summary: '利害關係人分析、訪談、問卷、觀察、工作坊與原型的選擇、不帶誘導的問題，從訪談逐字稿整理需求候選、衝突與待確認的問題；功能與非功能需求、可驗證的敘述、INVEST 的使用者故事、Given–When–Then 驗收條件、MoSCoW 與容量、需求追溯矩陣', lessonIds: range('SA', 4, 5) },
    { title: '使用案例與建模', summary: '參與者是角色而不是職稱或某個人，其他系統也可以是參與者，系統邊界決定範圍，以「動詞＋受詞」命名粒度合適的使用案例；include、extend 與一般化，分辨 UML 的規定與本課的規則；主要、替代與例外流程及前後置條件的使用案例描述，與使用者故事比較粒度與用途；DFD 的環境圖、分層、編號與平衡，黑洞與奇蹟；BPMN 的事件、工作、互斥與平行閘道、池、泳道與訊息流，結構化的迴圈；現況與改善後的流程，何時用 DFD、何時用 BPMN；UML 類別圖的類別、屬性與操作、多重性、聚合與組合、繼承與介面，名詞與動詞分析，領域模型與設計類別圖，對應到類別骨架；UML 循序圖的生命線、同步與非同步訊息、控制權、alt、opt 與 loop 片段，從使用案例推導，並與類別圖對照；UML 活動圖的決策與合併、分叉與匯合、泳道，狀態圖的狀態、事件、守衛與動作，不可達的狀態與沒有交代的事件，轉寫成 switch 與狀態表', lessonIds: range('SA', 6, 10) },
    { title: '設計原則', summary: '內聚與耦合，以資訊專家與建立者決定方法放在哪個類別；SOLID 五項原則與違反的徵兆；以介面把相依轉向，重構而不改變行為，並分辨什麼時候不必抽象', lessonIds: ['SA11'] },
    { title: '架構與設計模式', summary: '架構是難以回頭的決定，由品質屬性推動；主從、分層、MVC、管線與過濾器、事件驅動與微服務，元件與連接器的架構圖，沿著依賴找出改動的影響；單體與微服務在團隊規模與部署上的取捨，加權決策矩陣；設計模式的三種分類，以類別圖與程式學 Strategy、Observer、Factory Method 與 Adapter，四種語言的慣用寫法與過度設計', lessonIds: range('SA', 12, 13) },
    { title: '介面與使用者體驗', summary: '易用性也是需求；十項可用性啟發法與嚴重度，每一種錯誤都回得去的使用者流程，線框圖與低保真原型，無障礙的四項檢查與可用性測試', lessonIds: ['SA14'] },
    { title: '設計文件與品質', summary: '設計文件寫給誰看，C4 的脈絡圖與容器圖，架構決策紀錄（ADR）與文件即程式碼，設計審查的檢查清單與追溯；測試的四個層級、金字塔與風險，等價類別與邊界值，決策表推出的測試，分支涵蓋率，TDD 與回歸測試', lessonIds: range('SA', 15, 16) },
    { title: '專案、上線與維護', summary: '工作分解結構與範圍，以要徑法算總工期、浮時與要徑，看懂甘特圖與計畫改變的影響，故事點、規劃撲克與速度，依機率與影響排序的風險登錄表與四種回應；版本控制與組態管理，直接、平行、分階段與試點的轉換策略，資料轉換的核對、上線檢查清單與回復方案；四種維護、變更請求與影響分析，程式碼異味與小步重構，技術債的本金與利息', lessonIds: range('SA', 17, 19) },
    { title: '綜合專題', summary: '同一個系統走完五個關卡：需求與編號、使用案例、類別與循序一致、狀態與架構、測試追溯與簡報', lessonIds: ['SA20'] },
  ],
  // MIS-0 (2026-12-04): the information-systems island is prepared for authoring; its units come with its first lessons (MIS-1).
  // MIS-1 (2026-12-04): the island's first units, MIS01–MIS03 on case-analysis; MIS04 on wait for the owner decision and CA7–CA11.
  // MIS-2 (2026-12-06): + 流程與 IT 基礎建設 (MIS04–MIS05; MIS04's processes are step tables, the owner's decision); MIS06 on waits for CA7–CA11.
  // MIS-3 (2026-12-08): + 資料治理與資料品質 (MIS06) and 企業系統 (MIS07–MIS09; MIS10 供應鏈管理 joins it after CA10), on CA7–CA9.
  // MIS-4b (2026-12-09): MIS10 供應鏈管理 joins 企業系統 (on CA10); + 資料倉儲與商業智慧 (MIS11 on sql and er-diagram, MIS12),
  // 決策支援 (MIS13) and 治理、風險與法規 (MIS14; MIS15–MIS16 join it after CA11).
  // MIS-4a (2026-12-12): MIS15 資訊安全管理與風險 and MIS16 資訊倫理、隱私與法規 join 治理、風險與法規 on built stages
  // (MIS0 §19: CA11 is needed by MIS17, not by them).
  // MIS-4b (2026-12-12): + 投資、轉型與成敗 (MIS17 on CA11, MIS18, MIS19); MIS-5 (same day): + 綜合專題 (MIS20, the capstone); the island's units are complete.
  'information-systems': [
    { title: '資訊系統與組織', summary: '資料、資訊與知識，資訊系統的五個組成，作業、管理與策略三個組織層級，社會技術觀點下組織結構與文化對導入的影響，以示意數字描述資訊系統的價值；交易處理、管理報告、決策支援與高階主管資訊系統，協作與知識管理系統，功能別系統與 ERP、CRM、SCM 等企業系統', lessonIds: range('MIS', 1, 2) },
    { title: '策略與競爭優勢', summary: '五力模型與產業的壓力，價值鏈的主要與支援活動，成本領導、差異化與聚焦的一般性競爭策略，以決策表把資訊系統方案歸到策略，優勢的持續性與網路效應的限度，策略對齊', lessonIds: range('MIS', 3, 3) },
    { title: '流程與 IT 基礎建設', summary: '核心與支援流程的輸入、輸出與負責人，有泳道欄的現況與改善後步驟表，以週期時間、每件成本與錯誤率找出瓶頸，持續改善、精實與流程再造（BPR），以決策表判斷 RPA 或工作流程系統；IT 基礎建設的五個組成，地端、IaaS、PaaS 與 SaaS 的共同責任分工，三年總擁有成本（TCO），把 SLA 的可用率換成可停機的時間，委外與供應商鎖定的風險，地端或雲端的建議', lessonIds: range('MIS', 4, 5) },
    { title: '資料治理與資料品質', summary: '資料是組織的資產，資料擁有者、管理員、保管者與使用者的分工，完整性、有效性、一致性、即時性與唯一性的品質規則與完整率，主資料管理（MDM）把分散在兩個系統的會員資料整合成一份主檔，資料的生命週期', lessonIds: range('MIS', 6, 6) },
    { title: '企業系統', summary: 'B2C、B2B、C2C 與 O2O，雙邊市場與同邊、跨邊網路效應，以轉換漏斗與 CTR、CPC、CPA、ROAS 找出流失最嚴重的階段；ERP 以單一資料庫整合各模組，訂單到收款與採購到付款留下的單據與分錄，客製化與配合套裝流程的取捨；作業型、分析型與協同型 CRM，RFM 分群、顧客終身價值（CLV）與流失率；供應鏈的物流、資訊流與金流，以逐週模擬重現長鞭效應並以資訊分享降低它，推式與拉式、JIT 與安全庫存，安全庫存與再訂購點', lessonIds: range('MIS', 7, 10) },
    { title: '資料倉儲與商業智慧', summary: 'OLTP 與 OLAP，ETL 與 ELT，資料倉儲、資料市集與資料湖，事實表與維度表的星狀綱要，以 SQL 切片、切塊、上捲與下鑽；BI 架構，從目標設計 KPI、領先與落後指標，依問題選圖並看穿誤導的圖，描述、診斷、預測與處方四個分析層次', lessonIds: range('MIS', 11, 12) },
    { title: '決策支援', summary: '結構化與半結構化決策，決策支援系統的資料、模型與使用者介面，假設分析、目標搜尋與敏感度分析，以期望值、決策樹與風險政策比較方案，決策偏誤與群體決策支援系統', lessonIds: range('MIS', 13, 13) },
    { title: '治理、風險與法規', summary: 'IT 治理與 IT 管理的分工，業務與 IT 對齊，COBIT 與 ITIL 的定位，以 RACI 矩陣界定 IT 決策的權責並找出治理缺口，可用率與 SLA 內解決率等績效與合規指標；ISMS 與 ISO/IEC 27001，以風險矩陣、SLE 與 ALE 評鑑風險並比較控制措施，RTO 與 RPO；資訊倫理的分析步驟，告知、同意、目的限制與最小化，在原則的層次比較個資法與 GDPR，智慧財產與監控，隱私設計', lessonIds: range('MIS', 14, 16) },
    { title: '投資、轉型與成敗', summary: '商業個案的成本、效益、風險與替代方案，以 NPV、ROI 與回收期比較 IT 專案，評分矩陣與預算內的投資組合，效益實現追蹤與停損條件；數位化、數位優化與數位轉型，商業模式創新，變革管理的溝通與抗拒處理，轉型路線圖與成效指標；DeLone 與 McLean 成功模型，失敗的技術、管理與組織原因，科技接受模型 TAM，結構化的個案分析報告與經驗學習', lessonIds: range('MIS', 17, 19) },
    { title: '綜合專題', summary: '同一家公司走完五個關卡，寫成一份三年的規劃書：策略與流程、系統藍圖、投資組合、風險與治理、轉型計畫與 KPI', lessonIds: ['MIS20'] },
  ],
  // UI-0c (2026-12-06): the ui-design island is prepared for authoring; its units come with its first lessons (UI-1).
  // UI-1 (2026-12-06): the island's first units, UI01–UI04 on web-code design panels (UI01–UI03 with † case exercises).
  // UI-2a (2026-12-06): + 格線與字體排印 (UI05–UI06); UI07 (中文與多語排版) joins it in UI-2b, after W18b's keyword control.
  // UI-2b (2026-12-07): UI07 joins 格線與字體排印 (UI05–UI07); + 色彩與對比 (UI08–UI09; UI10 joins it in UI-3, after CA4).
  // UI-3 (2026-12-07): UI10 joins 色彩與對比 (UI08–UI10); + 圖示、狀態與主題 (UI11; UI12 and UI13 join it in UI-4).
  // UI-4 (2026-12-07): UI12 and UI13 join 圖示、狀態與主題 (UI11–UI13); + 資料密集介面與綜合專題 (UI14; UI15 joins it in UI-5).
  // UI-5 (2026-12-07): UI15 (the capstone) joins 資料密集介面與綜合專題 (UI14–UI15); the island's units are complete.
  'ui-design': [
    { title: '介面的判準與視覺層級', summary: '介面的目的與清楚、一致、效率、回饋四個判準，同一個動作同一個樣子、主要動作先被找到，用同一套詞彙描述與比較介面問題；視覺權重與眯眼測試，以大小、粗細、對比與位置排出主次，文字達到 WCAG AA 的對比，閱讀動線與預測第一眼的教學模型', lessonIds: range('UI', 1, 2) },
    { title: '分組與間距', summary: '接近性、相似性、共同區域、連續性與對齊，讓看起來的分組與資訊的實際意義一致；4／8 pt 的間距尺度與命名，依關係遠近選擇間距（內小外大），行高與段距落在 4 的倍數的垂直節奏，尺度的界線與例外', lessonIds: range('UI', 3, 4) },
    { title: '格線與字體排印', summary: '欄、欄距與邊界，1280、768、360 三種寬度的 12、8、4 欄格線，內容跨幾欄、元素對齊格線也對齊彼此，換寬度時改欄數而不是擠扁內容，讀懂中階面板產生的 CSS；由基準字級與比例建立字級尺度並把字級分給每一種文字，標題與內文以字級的倍數設定行高，以 em 訂出內文的行長，用字級與字重而不只靠顏色建立層級；以通用字族收尾的中文字體堆疊，用 lang 標示頁面的語言，中英混排的間距與基線，讓價格留在同一行、長網址不撐破欄寬，標點保有避頭尾', lessonIds: range('UI', 5, 7) },
    { title: '色彩與對比', summary: 'HSL 的色相、彩度與明度，HSL 明度與眼睛感受到的亮度不同，以明度差而不是色相分出前景與背景，從一個品牌色相調出主要、次要與表面三個層次；主色與中性色的色階，以用途命名的語意色 token，每一組文字與底色達到 WCAG 對比，狀態除了顏色還有圖示、文字或形狀的線索；由相對亮度算出對比率，一般文字與大型文字的 AA、AAA，保留色相、明度改動最小的合格修正色，以及這些計算涵蓋不到的地方', lessonIds: range('UI', 8, 10) },
    { title: '圖示、狀態與主題', summary: '圖示是符號、圖像是內容，一組圖示共用一個尺寸與筆畫，只有圖示的按鈕要有無障礙名稱，不常見的圖示加上看得見的文字，依裝飾、資訊與功能三種作用決定圖片的替代文字；元件的預設、滑過、按下、鍵盤焦點、停用、唯讀與錯誤狀態，看得見的焦點外框，錯誤不只靠紅色並以文字說明怎麼改；深色主題不是把顏色反過來，以語意 token 切換兩組值，尊重系統偏好也記得讀者的選擇，越高的表面越亮、品牌色調亮並降低彩度，兩個主題都達到 AA 並維持同一個層級', lessonIds: range('UI', 11, 13) },
    { title: '資料密集介面與綜合專題', summary: '表格文字靠左、數字靠右並使用等寬數字，依情境選擇密集或舒適的列高，表頭和資料分得出來，灰色小字也達到 AA；儀表板讓主要指標最大最前、相關指標成組，判斷問題該用表格、圖還是單一數字回答，窄螢幕上的表格在自己的區域裡捲動或重排，頁面本身不左右捲動；綜合專題把一個畫面從評估到改版走完：先把問題分成標準、本課規範與設計指引，再分五關修正層級與分組、格線與間距、字體、語意 token 與深色主題、元件狀態，最後寫成可以檢查的設計說明', lessonIds: range('UI', 14, 15) },
  ],
  // UX-1 (2026-12-11): UX 研究島 opens with its first units: UX01–UX03 (what UX is, the process, the plan) and UX04
  // (interviews). UX-2 (2026-12-11): UX05 and UX06 (surveys, observation) join the second one, and 研究整理與呈現 opens
  // with UX07–UX09 (affinity diagrams, personas and JTBD, journey maps). UX-3 (2026-12-14): 資訊架構與流程 opens with
  // UX10–UX12 (site maps, card sorting and tree testing, user flows). UX-4 (2026-12-14): 線框與可用性測試 (UX13–UX14) and
  // the capstone's own unit (UX15): the island is complete.
  'ux-research': [
    { title: '體驗、流程與研究計畫', summary: '使用者體驗、可用性與介面設計的分別，可用性的五個要素，假設、研究發現與個人意見；以使用者為中心的設計原則與雙鑽石的四個階段，迭代與研究設計的時程，以 BPMN 畫出有迴圈的設計流程；把模糊的需求改寫成研究問題，依問題選擇研究方法，一頁研究計畫、知情同意與資料保護的原則', lessonIds: range('UX', 1, 3) },
    { title: '質性與量化研究', summary: '使用者訪談能回答與不能回答的問題，不帶引導的問題，漏斗式的訪談大綱與追問，把筆記分成行為、情境與意見；問卷的題目、選項、題型與量表，抽樣與回收率，以比例、平均與分布解讀結果並說出限制；情境訪查與師徒模式，什麼時候看、什麼時候問，說法與行為的落差，把觀察整理成紀錄', lessonIds: range('UX', 4, 6) },
    { title: '研究整理與呈現', summary: '把紀錄拆成一張一件事的便條，以親和圖由下而上歸成主題，寫成有證據的洞察；依做法分組的人物誌，檢查依據、避免刻板印象，用 JTBD 寫出使用者要完成的工作；旅程地圖的階段、接觸點、感受與痛點，讀懂情緒曲線，把痛點改寫成機會並決定先改哪裡', lessonIds: range('UX', 7, 9) },
    { title: '資訊架構與流程', summary: '依主題、任務或對象替內容分類，用讀者的話取標籤，分辨全域、區域與頁尾的連結，畫出不超過三層的網站地圖；以開放式與封閉式卡片分類整理內容，用樹狀測試的成功率、直接成功率與第一步檢查導覽，決定改標籤、搬位置還是加連結；以 BPMN 的子集畫出一個人完成任務的流程，標示決策點、錯誤與返回的路，補好死路，找出可刪、可合併、可延後的步驟', lessonIds: range('UX', 10, 12) },
    { title: '線框與可用性測試', summary: '先列內容再畫方框，以低擬真線框快速比較幾種版面，把流程的步驟對到畫面與狀態，調整中擬真線框的主次與分組，用標註寫清楚圖上看不出來的事；寫出不洩漏答案的測試任務，用中性的話主持放聲思考，算完成率與遇到問題的人數，依影響、恢復與人數評定嚴重度，排出修正的先後', lessonIds: range('UX', 13, 14) },
    { title: '綜合專題', summary: '以候補與退費為題，走完一個功能的研究：研究計畫、訪談與觀察的整理、旅程的最低點與網站地圖、候補的流程與測試問題的嚴重度、每一條都有證據的設計建議，最後寫成給決策者的研究報告', lessonIds: range('UX', 15, 15) },
  ],
  // IXD-0 (2026-12-07): the interaction-design island is prepared for authoring; its units come with its first lessons (IXD-1).
  // IXD-1a (2026-12-07): the island's first unit, its three Beginner lessons IXD01–IXD03 (IXD04 on, Intermediate, start the next units).
  // IXD-1b (2026-12-08): + 錯誤預防與表單 (IXD04–IXD05, the first Intermediate lessons); the units of IXD06 on come with their lessons.
  // IXD-2 (2026-12-08): + 載入、空狀態與導覽 (IXD06–IXD07: what a page says while it waits, is empty or fails, and where the
  // reader is) and 無障礙、鍵盤與觸控 (IXD08–IXD10: POUR and WCAG, then the keyboard and screen reader, then pointer and
  // touch targets and gestures); the units of IXD11 on come with their lessons.
  // IXD-3 (2026-12-08): + 動效、原型測試與介面文案 (IXD11–IXD13: how a change moves and what a reader who asks for less
  // motion sees, how a prototype is tested and iterated, and the words that say what happens next); the capstone IXD14's
  // unit comes with it.
  // IXD-4 (2026-12-08): + 綜合專題 (IXD14, the capstone, a unit of its own as LNX15, SRV14, DKR15, CICD15, KUB15, RWD12 and
  // MOB13 have: IXD-3's unit names three topics, so it is not renamed); the island's units are complete.
  'interaction-design': [
    { title: '可供性、心智模型與原型', summary: '可供性與訊號，假的與隱藏的可供性，替真的操作補上不只靠顏色的訊號，控制項的排列對上它的效果，按下的瞬間與之後的狀態，依回饋表（經驗法則）選擇回饋的種類；讀者心裡的心智模型與系統真正的運作，從別處帶來的慣例與外部一致性，同一個產品裡同一個動作同一個樣子，一致是手段不是目的，決定一個落差該改系統還是改訊號；原型是為了回答一個問題，視覺、內容、互動與資料四個維度的擬真度，能回答問題的最低擬真度，畫面、熱點與目標畫面的對應表，沒有死路、每個畫面都到得了，原型能驗證的與要等正式產品才知道的', lessonIds: range('IXD', 1, 3) },
    { title: '錯誤預防與表單', summary: '操作失誤與理解錯誤，以限制與預設值預防錯誤，好的預設值與不該替讀者先選好的選項；送出之後讓有錯的欄位不只靠顏色被看見、焦點回到欄位，錯誤訊息說出原因也說出解法並和欄位連起來，依做錯了能不能挽回與做錯的代價選擇預設值、限制、確認或復原（本課的決策表），讓復原看得見、按得到；表單排成由上而下的一欄、標籤在欄位上方，看得見的標籤而不是提示文字，必填與選填不只靠顏色，依流程決定每個欄位必要、選填或拿掉，依欄位的規則與晚發現的代價決定第一次檢查的時機，訊息緊貼欄位、修改時邊打邊重新檢查，以標籤、欄位群組與欄位種類寫出表單的標記', lessonIds: range('IXD', 4, 5) },
    { title: '載入、空狀態與導覽', summary: '等待、空與失敗也是互動的狀態，不確定與確定的進度，和內容一樣大的骨架畫面、轉圈與狀態文字，依等多久、等的是什麼、算不算得出進度選擇指示（本課的決策表），說出為什麼空並指出下一步的空狀態，說出發生什麼並讓人重試的載入失敗，長時間任務的進度條、只在重要時刻說話的狀態訊息與取消；導覽回答我在哪裡、還能去哪裡、怎麼回去，全域導覽、區域導覽、麵包屑與分頁各自的用途，以不只靠顏色的標記與 aria-current 標出目前的位置，麵包屑排的是層級不是歷程，小螢幕把導覽收進選單按鈕的代價與它的標記，依裝置、頂層項目數與內容規模選擇導覽模式（本課的決策表）', lessonIds: range('IXD', 6, 7) },
    { title: '無障礙、鍵盤與觸控', summary: '無障礙是互動的一部分，永久、暫時與情境中的限制，POUR 四個原則，WCAG 的原則、指引與成功準則，A、AA、AAA 是累加的等級，找出只靠顏色、只靠滑鼠、只靠聲音的地方，名稱、角色與原生元素，等級不是修正的順序，依對任務的影響排出先修哪一個；只用鍵盤與使用螢幕閱讀器兩種使用情境，跟著畫面與閱讀順序的焦點順序，看得見的焦點，「跳至主要內容」與區域標記，螢幕閱讀器讀出的名稱、角色與狀態，鍵盤走查的紀錄與必須修正的問題清單；Fitts 定律的距離與大小，觸控目標的尺寸（WCAG 2.5.8 與本課的 44px 規則）與相鄰目標的間距，手勢的可發現性，替只能用手勢完成的操作補上看得見、點一下就能完成的替代操作，不和系統的邊緣手勢搶同一個動作', lessonIds: range('IXD', 8, 10) },
    { title: '動效、原型測試與介面文案', summary: '動效說出方向、因果與連續，只是裝飾的動態與可能造成前庭不適的大範圍動態，轉場的時長與緩動（經驗法則），系統的減少動態偏好與預覽裡標示清楚的模擬，減少不等於全部拿掉：改成淡入淡出、立即變化或拿掉，依動效的目的與讀者的設定選擇（本課的決策表），必要的回饋不只靠動畫；把設計想法寫成可以被推翻的假設，先寫好任務與成立標準的測試計畫，把觀察分成支持、推翻、新發現與無法判斷，一輪只改一處的迭代與迭代紀錄，兩輪的成功率、任務時間與變化，從 0 開始與截斷的數值軸，小規模的測試找得到問題、證明不了沒有問題；微文案是互動的一部分，按鈕文字說出動作與對象，看得到的字就是按鈕的名稱，一件事一個詞、一個詞一件事的用語表，依情境與後果能不能復原調整語氣（本課的決策表），把整個流程攤開改寫，讓人不必猜下一步', lessonIds: range('IXD', 11, 13) },
    { title: '綜合專題', summary: '分五關把島嶼書店的「預約取書」做成可用鍵盤走完的互動原型：寫出每個部分有哪些狀態的互動規格，必填與錯誤不只靠顏色、焦點移到有錯的欄位，原生的單選按鈕與換步驟時的焦點，依決策表分出第一輪測試這一輪要修的發現，再依互動需求自己完成確認步驟，並寫下檢查量不到、還要實際測試的事', lessonIds: range('IXD', 14, 14) },
  ],
  // DSY-1 (2026-12-09): 設計系統島 opens with its first unit, DSY01–DSY03 (what a design system is, design tokens, token
  // tiers); the units of DSY04 on come with their lessons. DSY-2: + DSY04 (themes and brands) in the token unit, and the
  // component unit opens with DSY05 (anatomy, variants and states) and DSY06 (component API). DSY-3: + DSY07 (accessibility
  // in the component) there, so the unit's title names it; the documentation, version and pipeline unit opens (DSY08–DSY10).
  // DSY-4: + 治理與綜合專題 (DSY11, the contribution process in BPMN, and DSY12, the capstone); the island's units are complete.
  'design-systems': [
    { title: '設計系統與 token', summary: '風格指南、元件庫與設計系統的差別，同一個元件在各頁各做一次的代價，以決策表判斷團隊是否需要設計系統；把色彩、字體與間距的決策寫成具名的 token，找出寫死而應改用 token 的值；基礎、語意與元件三層 token，以別名讓語意 token 指向基礎 token，換一個基礎值時整個產品一起改變；以覆寫語意 token 支援淺色與深色主題及多個品牌，檢查每一種主題與品牌的組合', lessonIds: ['DSY01', 'DSY02', 'DSY03', 'DSY04'] },
    { title: '元件：結構、API 與無障礙', summary: '把元件拆成容器、標籤、圖示與焦點外框，以變體、尺寸與狀態描述它，讓狀態分得出來而且不只靠顏色，算出組合數並刪掉不必要的變體；以插槽與列舉屬性取代一長串布林屬性，以決策表選預設值，寫出設計與工程共用的元件規格；把鍵盤、朗讀、焦點與對比的要求寫進元件，分清楚元件與頁面各自負責什麼，以驗收清單檢查', lessonIds: ['DSY05', 'DSY06', 'DSY07'] },
    { title: '文件、版本與輸出管線', summary: '寫出讓新成員不必問人就能用對元件的文件：用途、可以與不可以、能複製的範例與容易查找的結構；以語意化版本與變更紀錄公布改變，規劃元件的廢棄與遷移；讓同一份 token 來源輸出成網頁與 App 各自的格式，設計與程式只有一個來源', lessonIds: ['DSY08', 'DSY09', 'DSY10'] },
    { title: '治理與綜合專題', summary: '比較集中式與聯邦式治理各適合什麼情況，以 BPMN 畫出新元件從提案、審查到發布的貢獻流程，以決策表決定提案收不收，從盤點算出採用率並分辨它說了什麼、沒說什麼；綜合專題分五關替一個剛獨立的小產品建立迷你設計系統：三層 token 與兩個主題、元件規格、照規格改好的標記、自己完成的元件，以及文件與版本計畫', lessonIds: ['DSY11', 'DSY12'] },
  ],
  'programming-languages': [
    { title: '程式設計典範與抽象', summary: '命令式、程序式、物件導向、函數式與宣告式的比較；封裝、繼承與介面；純函式與函式組合', lessonIds: range('PL', 1, 3) },
    { title: '型別與多型', summary: '靜態與動態、強與弱型別、型別推論；多載、覆寫與泛型', lessonIds: range('PL', 4, 5) },
    { title: '作用域、記憶體與錯誤處理', summary: '名稱綁定、作用域鏈與閉包；堆疊與堆積、值與參考；RAII、參考計數與垃圾回收；例外、Result 與錯誤邊界', lessonIds: range('PL', 6, 9) },
    { title: '語言處理', summary: '從字元到 token 再到 AST 與執行：詞法分析、遞迴下降解析、走訪 AST 的直譯器與環境', lessonIds: range('PL', 10, 12) },
    { title: '並行與非同步', summary: '並行與平行、競爭條件；互斥鎖、原子操作、死結與生產者—消費者；事件迴圈、Promise 與 async／await', lessonIds: range('PL', 13, 15) },
    { title: '編譯、執行、語言設計與綜合挑戰', summary: '編譯流程與中間表示、虛擬機與 JIT、反射與裝飾器等超程式設計、從安全、效能與表達力比較語言的設計取捨，以及整合 lexer、parser 與直譯器打造迷你語言', lessonIds: range('PL', 16, 20) },
  ],
};
