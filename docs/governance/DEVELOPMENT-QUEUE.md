# 統一開發佇列（DEVELOPMENT-QUEUE）

> 更新日期：2026-12-21（Asia/Taipei）｜驗證基準：`origin/main` `9bc3137b` 加上 #347、#348、#349（500／520）｜維護者：Project Coordinator｜資訊來源：BRANCH-INVENTORY、`gh pr list`、AUTONOMOUS_CURRICULUM_PROGRESS（`--check` 通過）、各開發 Session 的回報訊息。
>
> 規則：所有工作從這裡取；沒有 Task ID 的工作先向 Coordinator 登記。開發 Session 負責實作、測試、push、開 PR；**合併由 Coordinator 依本表順序進行**（[WORKSTREAM_CHECKPOINTS](../handoff/WORKSTREAM_CHECKPOINTS.md)〈並行工作流的整合協定〉第 3 點：晚合併的先同步 main、重跑 gates）。收斂已於 2026-12-11 驗收（使用者），開發依 §2、§3 進行。

狀態：`進行中`、`待同步`、`待合併`、`已合併`、`暫停`（等決策）、`待開始`。優先級：P0 收斂中必須完成、P1 下一階段、P2 之後。

## 1. 收斂批次（2026-12-10～11，已完成）

合併順序由 Coordinator 依相依與衝突面排定；每一個後合併的 PR 都先把前一個 main 併入、重跑受影響的測試與 gates，才以 `--match-head-commit` 合併。

| Task ID | 區域／模組 | 優先 | 內容 | 依賴 | 負責 Session | Branch／PR | 完成條件 | 驗證要求 | 狀態 |
|---|---|---|---|---|---|---|---|---|---|
| CONV-157 | 測試 | P0 | case-analysis 375 px settle 等待 | — | v2 | #157 → `acc9b3f` | gates 通過 | gates | 已合併 |
| CONV-158 | CS／MIS | P0 | MIS-4b：MIS10–MIS14（+5） | CONV-157 | ca10-mis4 | #158 → `232be98` | 已發布 329 | gates、Production | 已合併 |
| CONV-159 | SYS／CLD | P0 | CLD-2：E41 `cloud`、CLD03–CLD05（+3） | CONV-158 | v2 fork | #159 → `0b29645` | 已發布 332 | gates、Production | 已合併 |
| CONV-154 | CS／SA | P0 | SA07（+1） | CONV-159 | md2-engine | #154 → `1045150` | 已發布 333 | gates、Production | 已合併 |
| CONV-160 | Design／DSY | P0 | DSY-1：DSY01–DSY03，第 25 座島（+3） | CONV-154 | v2 | #160 → `2bdebe5` | 已發布 336 | gates、Production | 已合併 |
| CONV-161 | SYS／CLD | P0 | CLD-3a：CLD06、CLD07（+2） | CONV-160 | v2 fork | #161 → `14948f3` | 已發布 338 | gates、Production | 已合併 |
| CONV-162 | CS／MIS | P0 | MIS-BPMN：MIS04、MIS08 1.1.0（+0） | CONV-154 | md2-engine | #162 → `a0bca32` | 338 不變 | gates、Production | 已合併 |
| CONV-163 | Platform／行動 | P0 | 課程頁控制項 16 px 下限 | CONV-162 | v2 | #163 → `3793a66` | 全課 375 px 量測 16 px | gates、紅燈測試、Production | 已合併 |
| CONV-164 | Design／DSY | P0 | DSY-2：DSY04–DSY06（+3） | CONV-163 | v2 | #164 → `d4e0a12` | 已發布 341 | gates、Production | 已合併（Production 驗收由 v2 回報） |
| FIX-DSY06 | Design／DSY | P0 | DSY06 固定範例頁不連結不存在的 `style.css`（CSP console 錯誤）；契約測試：HTML 連結 style.css 就要有 CSS 檔；全課 console 掃描 | CONV-164 | v2 | `fix/dsy06-style-link`（#166 → `2e30f8b` | Production DSY06 無 console error | gates、契約測試、Production | 已合併（Production 16/16；全課 console 掃描與預期清單一致） |
| GOV-1 | 治理 | P0 | 收斂紀錄、D-02 清理、治理文件更新 | CONV-164 | Coordinator | `governance/convergence-2026-12-10` | 本表、BRANCH-INVENTORY、DECISION-REGISTER、PROJECT-STATUS 更新 | gates、leak scan | 已合併（#165 → `44a8b5b`） |

## 2. 進行中（使用者 2026-12-12：ML、SA、UX 三條；每條一個主要待整合 PR，最多一個有依賴的後續批次）

| Task ID | 區域／模組 | 優先 | 內容 | 依賴 | 負責 Session | 狀態 |
|---|---|---|---|---|---|---|
| ML-6 | AI／ML | P1 | ML22–ML25 | ML20、ML21 | v2 fork（`local_b8da6c79`） | **完成**（#215、#220）；ML 島 2026-12-14 結案 |
| DL-1 | AI／DL | P1 | DL01–DL03（批次 115）與反引號顯示修正 | ML 島 | v2 fork | **完成**（#227） |
| DL-2 | AI／DL | P1 | DL04–DL07（批次 116，+4 → 413）；不需要 PyTorch | DL-1 | v2 fork | **完成**（#231，413 堂） |
| GEN-2、GEN-3 | AI／GEN | P1 | GEN03–GEN05（批次 117）、GEN06–GEN08（批次 118） | DL-1、DL-2 | v2 fork | **完成**（#234、#238，420 堂） |
| GEN-4 | AI／GEN | P1 | GEN09–GEN12（批次 119，+4 → 426）；不需要 PyTorch | GEN-3 | v2 fork | **完成**（#246，426 堂） |
| TEXT-TABLES | Platform／手機 | P1 | 課文表格在手機寬度擠成窄欄。規則：只調整估計會被擠的表，每欄至少 3 個字。條件：375 px 剩下的不超過 10 張，否則改成全部的表都套用 | #228 | v2（`local_69365bc6`） | **完成**（#230） |
| CLD-3b | SYS／CLD | P1 | CLD08（+1），命名依 D-23；同時交 E42 的精簡規格，審過才實作 | TEXT-TABLES | v2 | **完成**（#235，417 堂）；E42 規格通過 |
| LIST-MARKERS | Platform／UX | P1 | 課文清單的編號與項目符號；新清單的規則在 `e2e/lesson-lists.spec.ts`，PR 的檢查不會跑它，改到清單時推送前要在本機跑 | CLD-3b | v2 | **完成**（#239） |
| CLICK-LOST-A | Platform／UX | P1 | 載入說明消失時下面的內容往上移，按下的按鈕沒有反應 | LIST-MARKERS | v2 | **完成**（#240） |
| CLD-4 | SYS／CLD | P1 | E42（terraform，+0）先開一個 PR；CLD09、CLD10（批次 122，+2）接著另開一個 | CLD-3b | v2 | **完成**（#242、#243，422 堂） |
| PART-FAILURE | Platform／UX | P1 | 探索器自己的程式檔載入失敗時，整頁變成英文錯誤、課文看不到。改成只有那個元件顯示中文說明。3D 場景只列清單、不修改 | CLICK-LOST-A | md2-engine（`local_9e4c6903`） | **完成**（#244）；SA06 的 76 px 溢出另由 #247 修正 |
| TERMINAL-LAZY | Platform／效能 | P1 | 沒有終端機的課也下載整個終端機引擎；改成需要時才載入，含「載入完成前按 Enter」的修正。驗收：真實瀏覽器的 Network 紀錄證明沒有終端機的課完全不下載它（含預先載入與間接相依）；未壓縮大小、實際傳輸量、初始 JS、請求數、第一次操作的等待時間分開記錄 | PART-FAILURE、CLICK-LOST-B | md2-engine | **完成**（#265）。每一堂初始 JS 938 → 307 KB；首次操作的代價見 TESTING_STATUS。跨版本延遲載入已在 #269 的部署驗證（INFRA_CF_02 §9） |
| CLICK-LOST-B | Platform／UX | P2 | 網頁預覽先留好高度，按鈕不再移走。方案見 [CLICK_LOST_B_PLAN](../planning/CLICK_LOST_B_PLAN.md) | CLD-4、PART-FAILURE | v2 | **完成**（#259）。剩下：FE11 的一個預覽因延遲的模擬回應移動 243 px（718 個預覽中 1 個），由 WEBKIT-PREVIEW 修正並加防回歸測試；位移上限由 3 次 main 完整 E2E 決定，不得拿這個缺陷的數值當門檻，期限 2026-12-22 |
| WEBKIT-PREVIEW | Web／UX | P1 | WebKit 看不到一般 .js 檔的錯誤訊息（WEB08、FE02）、FE12 的測試跑不完；併入 FE11 的位移。**必要合併條件**：實測學生程式讀不到上層頁面的 DOM、Cookie 與儲存空間，也不能用網路請求、postMessage、頂層導航、彈出視窗或表單突破隔離；不得為相容性放寬沙盒。真實 iPhone Safari 沒有驗證，照實標示 | CLICK-LOST-B | v2 | **完成**（#262）。隔離實測通過，沒有放寬沙盒；途中確認三條既有的向外要求路徑（KNOWN_ISSUES P1-44），另排 FRAME-EGRESS |
| NARROW-200 | Platform／無障礙 | P1 | 320 px、文字 200% 時比畫面寬的 7 堂；E2E 擴大到全部課程 | #247 | md2-engine | **完成**（#250） |
| GPU-BASELINE-V2 | 3D／驗收 | P1 | 依 D-24 建立 M6／32 GB Mac 的基準文件 | D-24 | md2-engine | **完成**（#250，[GPU_BASELINE_V2](../planning/GPU_BASELINE_V2.md)） |
| GEN-5 | AI／GEN | P1 | GEN13 影片、GEN14 語音（批次 120） | GEN-4 | v2 fork | **完成**（#248，428 堂） |
| DL-0b | AI／CI | P1 | `dl-python`：CPU 版 PyTorch，納入 gates（D-16） | — | v2 fork | **完成**（#249） |
| GEN-6 | AI／GEN | P1 | sequence-model 活動＋ GEN15 | GEN-5 | v2 fork | **完成**（#256，431 堂） |
| DL-3、DL-4 | AI／DL | P1 | DL08（#252）、DL09 與 DL10（#258）、DL11 與 DL12（#260）已發布；#260 同時讓 `dl-python` 的各程式共用一次載入：相同的 28 支程式 141.3 → 48.9 秒，整個工作 251 → 222 秒（多了 9 支課文程式與 10 項隔離測試；前後各一次，處理器可能不同）。隔離契約（使用者 2026-12-15）：設相同 seed 可重現；沒設 seed 不繼承上一支的亂數；Python、NumPy、PyTorch 的全域狀態隔離；改變執行順序不影響結果；模型、梯度模式、預設型別不互相污染；直接驗證契約，不只比兩次輸出不同 | DL-0b | v2 fork | **完成**（#252、#258、#260，435 堂） |
| FE-NARROW | Web／無障礙 | P1 | FE09–FE13、FE15 的編輯框在 320 px、文字 200% 時過寬（E2E 原本的 12 項預期失敗）；併入桌機 Firefox 過寬的 F05、F06、F19、A01、SA16、AIF01、DB19、CLD07。修好就移除 `UX_EDITORS` 標記 | WEBKIT-PREVIEW | v2 | **完成**（#268）。12 項預期失敗都實際通過，標記已移除 |
| DL-5 | AI／DL | P1 | DL13、DL14（批次 128）、DL15、DL16（批次 129）、DL17、DL18（批次 130，分支 `dl/7-transformer`） | DL-4 | v2 fork | #266、#267 已發布；DL17、DL18（#273）已發布（441 堂） |
| DL-6a | AI／DL | P1 | DL19、DL20（批次 133）：`遷移` 與 `滑動視窗` 兩個探索器；不下載外部的預訓練權重，課文註明。驗證答案的洩漏與輸入用到舊數字要分開計算。同一個 PR 把 `dl-python` 分組（#273 的 PR 上 274 秒，接近 5 分鐘），每組都進 `gates`，測試項目、容差與時間上限不變 | DL-5 | v2 fork | **完成**（#277）。草稿 #278 以 GitHub 的結果確認：一組失敗、取消、略過或不存在，`gates` 都失敗；87 支程式各分配一次 |
| DL-6b | AI／DL | P1 | DL21、DL22（批次 134）：檢查點與診斷兩個探索器 | DL-6a | v2 fork | **完成**（#281）。第一輪真正的 PyTorch 抓到一題參考解答的錯（兩個最佳化器共用動量），已修正 |
| DL-6c | AI／DL | P1 | DL23、DL24（批次 135）：熱圖與批次服務兩個探索器，活動 `inference-queue` 對應藍圖的 `deployment-simulator`。量時間的程式要有足夠差距才印是非，否則不計時 | DL-6b | v2 fork | **完成**（#287）；DL25（#289）完成，深度學習島 25／25 |
| CLD-5 | SYS／CLD | P1 | E43a（#269）、E43b（#271）各 +0，之後 CLD11（+1）。CLD11 的合併條件：一題鎖可以解、一題不該解；解鎖與搬移之後按「重設」的測試；長輸出在 320–390 px、200% 文字與鍵盤操作 | CLD-4 | v2 | 引擎**已上線**；CLD11（#274）**已合併**（442 堂） |
| CLD-6 | SYS／CLD | P1 | CLD12、CLD13（+2，批次 132；成本計算用 case-analysis，不和 LLM06 共用）→ CLD14 連同 RTO 欄位與「選方案」（+1）→ E44 `tf-network`（+0）→ CLD15（+1）→ SYS 區結案。E44 是課綱「以 Terraform 描述一個三層式架構」所需，只做 CLD15 用到的資源，規格先審再動工 | CLD11 | v2 | **完成**（CLD12、CLD13 #280，CLD14 #283，E44 #295，CLD15 #302 經 #303 合併，456 堂）。SYS 區 89／89，2026-12-16 結案（PROJECT-STATUS §2.1） |
| PREVIEW-MOVE | Platform／UX | P1 | 修好載入時累計位移超過 22 px 的 7 組，再讓測試開始擋（TEST-COVERAGE §3.3）。原因是 Linux 的字型較寬。先改排版的根因，剩下的才預留高度；不用固定高度、大量留白、縮小文字或隱藏內容；記錄 Linux 與 macOS 的位移與多出的空白，Windows、Android 標未驗證。期限 2026-12-22 | CLICK-LOST-B | v2 | **完成**（#282）。GitHub 的 Linux：190 頁裡 188 頁 0 px，兩頁各 1 px（修正前最多 54）。窄手機上 4 個預覽多留 24–45 px 空白，已知的取捨 |
| LOADING-LINE | Platform／UX | P1 | 7 堂 FE 課載入完成時往上縮 24–123 px；狀態列在載入中與完成後佔一樣的高度，測試改量最後一個按鈕真正移動多少（22 px）。併入 WEB10 的 20 px | PREVIEW-MOVE | v2 | **完成**（#288） |
| LEGEND-NARROW | 課程頁／UI | P2 | WebKit 視窗變窄後，題目標題不跟著變窄：影響 88 堂，其中 65 堂會左右捲動（最多 286 px）。動到 `globals.css`，需要分支完整 E2E，+0 | WIDE-CHOICES | v2 | **完成**（#306）：修正後兩者都是 0；實機未驗證 |
| WIDE-CHOICES | 課程頁／UI | P2 | 49 堂舊課的單選鈕與勾選框被全站樣式拉寬（手機 225～738 px），可以操作，但離文字很遠。只修寬度，+0 | LOADING-LINE | v2 | **完成**（#290）；正式站驗收隨 SYS 區通過 |
| REDUCED-MOTION | Platform／無障礙 | P2 | 開啟「減少動態效果」時，全站每個屬性仍有 0.01 ms 轉場；WebKit 直接開課程頁，測驗選項會縮 23～185 px。只改課程與列表頁，地圖與首頁不動（名牌依賴現在的規則），+0 | E44 | v2 | **完成**（#310）：修正後抽查 115 堂，選項都不再縮；正式站驗收通過。實機未驗證 |
| FRAME-EGRESS | Web／安全 | **P1** | P1-44，使用者 2026-12-16 提前到 CLD12 之前。CSP 放在第一個其他內容之前；有預覽的課程頁加 `frame-src data:`。必要驗收：開頭的指令稿、框架自行導航、自製頁面與衍生文件都不能向外要求；既有隔離契約不變；Chromium、Firefox、WebKit 實測；1,035 份既有預覽的內容與功能相容。WebRTC 沒有瀏覽器支援的擋法，另外評估風險並留在已知限制，不寫成「已禁止所有對外連線」。確認學生程式拿得到本站資料就立即回報並提出暫停方案 | WEBKIT-PREVIEW | v2 | **完成**（#279）。合併前在 Chromium、Firefox、WebKit 各自實測；開頭的指令稿、自行導航與衍生文件都送不出去。**WebRTC 仍送得出學生程式自己的文字**（三種瀏覽器都是），讀不到本站資料；是否加提醒由使用者決定 |
| DEVOPS-LAZY | Platform／效能 | P1 | DevOps 探索器只在用到的課下載，每一堂初始 JS 308 → 259 KB；同時修正 FE15 的請求測試 | TERMINAL-LAZY | md2-engine | #270 修正後**已合併**（`037c47c`）：`next start` 重跑 338 項全部通過。上線後補量一般課與 DevOps 課、終端機課首次操作的時間，寫進 TESTING_STATUS |
| HOME-FIRST-FRAME | 3D 地圖 | P1 | 首頁地圖畫第一張時頁面停住，按下的連結要等（M6 Mac 第一次造訪 0.9–1.4 秒；Windows 與手機沒有量）。只改畫布外殼：先在背景編譯著色器。必須附該 SHA 的 Mac GPU 紀錄、畫面逐像素相同、消除 WebGL 錯誤而不是過濾；測試上限維持 5 秒 | DEVOPS-LAZY | md2-engine | **未達合併條件**（2026-12-16，軟體繪圖）：按下到開啟從 0.65–0.75 降到 0.05–0.08 秒，但最長停頓從 1.24–1.38 變成 1.65–2.02 秒，地圖晚 0.6–0.8 秒；四個瀏覽器同時跑時 40 次有 2 次超過 5 秒。OPS06 先走；之後補 main 的對照、查第一次畫圖的時間，只再做一輪 。**不合併**（2026-12-16）：最長停頓沒有改善，依 D-24 的條件停止，現況留在效能紀錄 |
| OPS-ENGINES | AI／共用引擎 | P1 | 90% 路線的段落 E：OPS06–OPS14（OPS05 已發布，#254、#255），引擎 pipeline-diagram；之前先完成 DEVOPS-LAZY 與 HOME-FIRST-FRAME。只做用得到的能力。見 [PLAN-90](PLAN-90.md) | TERMINAL-LAZY | md2-engine | OPS06（#286）、OPS07（#292）、OPS08（#297）完成；OPS09（#305）完成，同時修正引擎兩處：晉升用同一份題目比較，核准不沿用舊結果。OPS10（#313，只用 python-code）完成；OPS11（#318）、OPS12（#325）、OPS13（#328）完成；OPS14（#332，第 468 堂）、OPS15–OPS20（#348，批次 158、159）完成，全島 20／20 |
| LLM-2 | AI／LLM | P1 | 90% 路線的段落 F（D-27）：LLM04、LLM05（批次 141）、LLM06、LLM07（142）、LLM08、LLM09（143）。2026-12-16 由 SA 線移到 ML 線，不增加工作線。LLM04 用已核准的 NumPy 環境，不用 PyTorch；LLM09 用錄好的回應，不呼叫付費 API | DL18（完成） | v2 fork | **完成**（#304、#309、#314） |
| LLM-3 | AI／LLM | P1 | LLM10–LLM25（16 堂） | 468 | v2 fork | LLM10–LLM25 規格全部核准；LLM10、LLM11（批次 151，#335）、LLM12–LLM17（152–154，#338）、LLM18–LLM20（155、156，#345）、LLM21–LLM25（160–163，#349）**完成**，全島 25／25 |
| LLM-ENTRY | Platform／效能 | P2 | 語言模型課第一次開啟時少等一次下載，+0 | LLM-2 | v2 fork | **完成**（#330）：第一版未達條件、沒有推送，第二版量測通過 |
| AG-0、GEN-7 | AI／AG、GEN | P1 | GEN16–GEN20、AG01–AG25（30 堂）；規格 [AG0](../curriculum/AG0_AGENT_CAPABILITY.md) | LLM10 | v2 | 規格已核准；GEN16、AG01、AG02（批次 157，#343）、AG03–AG09（批次 164，#347）完成；AG10–AG14（批次 165）內容已審閱、修改中；之後 AG15–AG25、GEN17–GEN20 |
| WEBRTC-GUARD | Web／安全 | P1 | 預覽不能用 WebRTC 送出文字（D-29） | FRAME-EGRESS | v2 | #323，隨 #327 合併；33 種做法在三種瀏覽器都送不出去 |
| ALERT-ALWAYS-ON | SYS／CICD、KUB | P1 | CICD11、CICD15、KUB12 的告警規則練習接受「一直在觸發」的規則 | — | md2-engine | #326，隨 #327 合併 |
| IOS-SIM | Platform／手機 | P1 | 在 iOS 模擬器的 Safari 驗收正式站（D-30） | WEBRTC-GUARD 上線 | v2 | iPhone 17 完成：22 項中 21 項通過，1 項失敗（文字放大時頁首被切掉）；iPad mini 已批准（2026-12-21），尚未測 |
| ANCHORS-HEADER | Platform／手機 | P1 | iOS 模擬器的發現：「本課內容」連結與鍵盤焦點被黏在上方的選單列蓋住；文字放大時頁首被切掉；測驗補答後提示沒有消失。+0 | IOS-SIM | v2 | **完成**（#333，隨 #336 合併），正式站驗收通過 |
| LARGE-TEXT-ALL | Platform／無障礙 | P2 | 全部文字尺寸放大到 200% 時，`/learn` 與 WEB08 會左右捲動（P1-49）。現有的測試只放大 9 種尺寸中的 4 種：先量全部課程，再修共用樣式，最後把測試改成放大全部尺寸。+0 | ANCHORS-HEADER | v2 | **完成**（#337）：470 堂與其他公開頁面在 320、390 px 都通過；舊版地圖的名牌重疊另列 P1-50 |
| TERMINAL-KEYBOARD | SYS／手機 | P1 | 終端機課打開螢幕鍵盤後，指令的輸出跑到畫面外。+0 | IOS-SIM | md2-engine | #334，併入 90% 里程碑的整合 PR |
| FOCUS-UNDER-PANELS | Platform／無障礙 | P2 | 鍵盤焦點會停在固定面板底下 | 課綱完成之後 | — | 待排 |
| CURRICULUM-ACCORDION | 課綱頁／UI | P2 | 使用者 2026-12-16 指定的短期修正：`/curriculum` 的課程清單預設收合，可展開單座或全部；卡片、側欄與網址錨點會打開對應的清單。不改課程、先修、進度與路由，+0 | — | 一次性（`local_143e9d7c`） | #299。第一次完整 E2E 發現錨點網址載入時位移 0.50（上限 0.1），已修正並加會重現的測試；第二次 0 失敗，已上線（`251fdfb8`）。正式站驗收發現：點卡片後立刻點課程，再按「上一頁」，網址回到課綱但畫面停在課程；main 的完整 E2E 也有 1 項失敗（展開後沒有預先下載）。兩項由 #308 修正。**完成**：正式站驗收全部通過，worktree 已移除；真機與瀏覽器的頁內搜尋未驗證 |
| LOAD-COST | Platform／效能 | P1 | 整份課綱每次驗證都重算，`unit` 接近上限；語言模型探索器每一課都下載 | — | v2 fork | **完成**（#296、#298，經 #303）：`unit` 955 → 430 秒；453 個課程頁的初始 JS 各少約 33 KB（未壓縮） |
| ISLAND-COVERS | 課綱頁／UI | P2 | `/curriculum` 有 24 座學科島沒有封面圖，卡片版面不一致（使用者 2026-12-16 提出）。先唯讀盤點並分成四類，再由 Coordinator 分派給既有工作線；只有映射、截圖與卡片版面可以直接修。沒有公開場景的島不放 3D 入口，不開旗標；需要大量建模時先提方案。+0，不中斷 MILESTONE-90 | — | 一次性，另一個 Session | 盤點完成：29 座都有場景，4 座正常、25 座只缺截圖，不需要新建模型。**完成**（#276），正式站驗收通過 |
| INFRA-CF-03 | Platform／部署 | P2 | 兩步部署的補充驗證，結果記在 [INFRA_CF_02](../planning/INFRA_CF_02.md) §9。拿不到真實裝置或其他地區時，寫明限制，不用模擬冒充 | — | Coordinator | 進行中；舊檔在切換後仍在、舊頁面在切換後才載入終端機，都已在正式站確認。真的 Safari 與 Edge、其他地區、測試站的回滾演練待做；不阻塞課程發布。**連線延遲**（2026-12-16）：從一條台灣網路量，正式站走 BOS、慢在網路路由，不是網站本身；影響範圍未知，換時段與網路再量（§9.1）。不換平台、不改 DNS、不付費 |
| E2E-36 | Platform／3D | P1 | issue #36：Main Full E2E 的 3D 地圖失敗，含 `hex-camera.spec.ts:313` 的自動旋轉速度。先找根本原因；可以改正不合理的時間契約，但要證明效能要求沒有變弱；不得只靠加長逾時、重試、略過或刪除測試。若是 CI 環境的限制，提出有證據的測試分層。目標：可信的綠色 Main Full E2E | CS 區結案（完成） | md2-engine（`local_9e4c6903`） | **完成**（2026-12-14，#217；main E2E 連續 3 次通過，issue 已關閉）。後續：#222 讓首頁 hover 測試離上限遠一點；HOME-DEADZONE 見下 |
| HOME-DEADZONE | 3D 地圖 | P2 | 名牌旁邊的陸地滑鼠移上去不亮、點了沒反應：名牌外層的透明方框擋住地圖；手機另有點擊位置的判斷問題 | #222 | md2-engine | **完成**（#225），正式站 32／32 |
| FIX-LOAD-GATES | Platform／UX | P1 | 載入完成前就能操作的控制項：全站 14,339 個，A 必修 2,803（輸入 1,662、同區按鈕 746、「我已讀完」395）、B 無害 3,994、C 導覽與外觀 7,542、D ML 探索器 0。只改共用元件，規則測試涵蓋全部課程，停用說明不得造成位移。一併查 FE15 檢查在慢速裝置超過 6 秒、正確答案被列為「未通過」的原因（不得只加長上限） | #210（已合併） | v2（`local_69365bc6`） | **完成**（#214；FE15 在 #221） |

**整合順序（2026-12-14，正式站已部署，合併恢復）**：#215（ML22、ML23，已合併）→ #214（FIX-LOAD-GATES，已合併）→ #217（E2E-36，已合併）→ #219（治理與停用 Vercel，已合併）→ #221（FE15，已合併）→ ML24、ML25（#220，已合併）→ #222 → #223 → MD7（#224）→ UX10–UX12（#226）→ DL01–DL03（#227）→ HOME-DEADZONE（#225）→ UX13–UX15（#228），→ #229 → #230 → #232 → #233 → #231 → #234 → #236 → #235 → #237 → #238 → #239 → #240 → #242 → #243 → #244 → #245 → #247 → #246 → #241 → #248 → #249 → #252 → #250 → #254 → #255 → #256 → #257 → #259 → #258 → #261 → #260 → #263 → #264 → #265 → #266 → #262 → #267 → #268 → #269 → #271 → #273 → #270 → #274，以上都已合併（2026-12-16，442 堂）。**接下來**：FRAME-EGRESS、DL19 與 DL20、CLD12 與 CLD13，誰先備妥誰先合併；兩次部署之間要隔開，前一次部署結束才合併下一個。依賴、CI 或衝突不同時由 Coordinator 調整。FE15 的逾時問題已解決（2026-12-14）：main 完整 E2E 與正式站驗收在桌機、手機都通過。

各線之後的順序（使用者 2026-12-21：先保住未發布的工作，再依序發布）：批次 157（→ 479）→ LLM18–LLM20（→ 482）→ OPS15–OPS20、LLM21–LLM25、AG03–AG09（合在一個整合 PR，→ 500）→ AG10–AG14（批次 165，→ 505）→ 其餘 15 堂（AG15–AG25、GEN17–GEN20）。寫好不等於驗證過，每一批照樣審查。

- **SA**：RWD10 `rwd10-ex-sizes` 在 WebKit 把正確答案判錯（KNOWN_ISSUES P1-51，+0）；之後桌機 WebKit 與 Firefox 各跑一次完整 E2E，連同 KUB14 的一次逾時一起查（「範例」方框已在桌機加寬，#316）。TERMINAL-PREFETCH 與慢速網路首次操作的紀錄已完成（#312，數字在 TESTING_STATUS）。CS 區已結案（[CS-REGION-CLOSURE](CS-REGION-CLOSURE.md)）。
- **UX**：AG10–AG14（批次 165）；iPad mini 驗收；GEN17–GEN20 與 AG15–AG25，依 LLM 的先修推進。不新增 UI/UX 課程。Playwright WebKit、iOS 模擬器與實體 iPhone 分開寫。
- **ML**：LLM21–LLM25 的正式站驗收。
- **完整檢查在 GitHub 上跑**：分支的完整 E2E 由 Coordinator 啟動，一次一輪；每個 PR 備妥後推送一次。2026-12-16 曾因同時啟動太多檢查，GitHub 排隊約 55 個工作，部署跟著延後。

誰先備妥誰先合併，後到的再同步一次。批次編號由 Coordinator 分配，可以跳號。**新的互動元件必須用共用的 `hydration-gate.tsx`**；被 `schema.ts` 引用的模組不得在載入時計算或帶大型表格（會進每一堂課的初始 JS，`tests/ml-lazy.test.ts` 目前只擋 `src/lib/ml/`）。

**MIS-5（#212）與 FIX-FOCUS（#210）已合併**（2026-12-12）。

**DSY 已結案**（2026-12-12）：12／12 在正式站驗收通過，分支與 worktree 已清理。

**引擎完成不等於課程解鎖或完成**：課程只有在自己的先修、引擎、內容、測試與 Production 驗收都完成後才計入已發布。

治理任務（Coordinator，不佔功能線）：

| Task ID | 內容 | 狀態 |
|---|---|---|
| GOV-01 | Main Branch Protection & CI Enforcement（[BRANCH_PROTECTION_PROPOSAL](../exam-system/governance/BRANCH_PROTECTION_PROPOSAL.md)） | **完成**（2026-12-11）：#169 合併、`main-protection` 啟用並驗收、#170 正常整合 |
| INFRA-CF-01 | 正式站移到 Cloudflare Workers（[INFRA_CF_01](../planning/INFRA_CF_01.md)） | **正式站已上線**（#216、#218；2026-12-14）；自訂網域見 D-22 |
| INFRA-CF-02 | 部署期間新舊檔案混用（[INFRA_CF_02](../planning/INFRA_CF_02.md)）：404 不長期快取、換檔名、部署分兩步 | **結案**（#232、#233、#236、#237；#238、#239、#240 三次有檔案改名的部署都是 0 缺檔，其中 #239、#240 的等待步驟先擋下 4 次與 1 次缺檔）。沒有證實的是新舊長時間來回的情況。雜湊檔案的長快取維持不恢復 |
| GOV-CI-01 | CI 效能（PROJECT-STATUS §6） | **結案**（使用者 2026-12-12）；只繼續統計 |
| GOV-MS75 | 75% 里程碑驗收與歷史批次紀錄補齊 | **完成**：[MILESTONE-75](MILESTONE-75.md) |
| FIX-VALMEMO | 課綱驗證不重算已檢查的內容（測試隨課程數變慢而逾時） | **完成**（#207） |
| GOV-CI-02 | main 更新後執行完整瀏覽器測試；測試覆蓋矩陣 | **完成**（#191）；處置規則見 TEST-COVERAGE §3 |
| FIX-MATRIX | 矩陣練習在作答前或第一次檢查就透露答案：盤點 12 堂，9 堂要修。改 `checkMatrix` 的訊息（不寫出空白格的位置）、改寫 7 堂的規則文字、加防回歸測試；通過與否的判定不變。分支 `fix/matrix-feedback`（v2） | **完成**（#186）；排序練習的同類問題 FIX-ORDER 也已完成（#189） |

ML 這條線的順序（使用者 2026-12-11）：規格 #168 → PY1（CI 的科學 Python 驗證，D-14）→ `data-explorer`（ME0）→ ML-1（ML01–ML04）→ 依引擎能力分批到 ML25；維持「編號即位置」。

### 2.1 能力與課程依賴（ENG-MD3 的矩陣：`docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md` §20）

| 能力合併後 | 變成可以撰寫 | 累計（SA08–SA20） |
|---|---|---|
| MD3（#172，已合併） | SA08 | 1／13 |
| MD4（#181，已合併） | SA09 | 2／13 |
| MD5（#187，已合併） | SA10、SA11 | 4／13 |
| MD6（#196，已合併） | SA12–SA16 | 9／13 |
| CA6（#198，已合併） | SA17–SA20 | 13／13 |

- 編號即位置：SA11、SA13、SA16 本身不缺能力，仍要等前一課。CA5 是選用（SA16 的 †），不擋發布。
- MD3–MD6 全部完成**只打開 9 堂**；SA17 起還要 CA6，所以新增 ENG-CA6（§3）。
- UX-1（UX01–UX04）需要的 CA1、CA2、MD1、MD2 都已在 main，**不等 ENG-MD3**，只等名額。UX10、UX15 需要 MD7（§2）。

## 3. 第二批佇列（任一主線完成、釋出名額且依賴就緒時啟動，不需再問）

| Task ID | 內容 | 開始條件 | 負責 |
|---|---|---|---|
| CLD-5、CLD-6 | E43 tf-state、RTO 欄位、E44 tf-network 與 CLD11–CLD15 | CLD-4 | v2 |
| DL-5 起 | DL13–DL25；盤點見 `docs/curriculum/DL0_DEEP_LEARNING_CAPABILITY.md` | DL-4（#260） | v2 fork |

等待使用者產品決定，不排入：PLAT-P9（D-03／D-04）、EXAM-1（D-05 的驗收條件）、PLAT-PRES（D-06 的驗收條件）、UI-TINT（D-13 時段配色，`wip/site-time-tint`）。

CI-APT：2026-12-14 再次出現（`57e098fd` 的完整 E2E，8 份中有 1 份沒有執行），原因是 runner 內建的 Microsoft apt 來源回應 403，apt 因此停止。測試不需要那個來源，兩個 workflow 在安裝 Chromium 之前都把它移除。

## 4. 長期規則（使用者 2026-12-11）

- **main 受 Ruleset 保護**（GOV-01）：一律經 PR、跟上 main、`gates` 通過才能合併；任何人都不 bypass。PR 等 Coordinator 通知輪到時才同步 main，避免重跑 CI。改 `.github/` 或 `scripts/ci/` 的 PR 由 Coordinator 先看 diff。
- Coordinator 是唯一的全域治理與整合入口；同時最多**三條**活躍功能分支；每條對應一個 Task ID；不為每堂課建長期分支；不建立重複的 Fork Session。治理與修正既有缺陷的短分支不計入，但做完就合併。
- 開發 Session 完成後必須測試、commit、push、開 PR；Coordinator 依依賴順序確認 CI、合併、確認 Production，並在每次整合後更新治理文件與完成度、清理符合 D-02 的分支與 worktree。
- 不得為了提高完成率降低教學品質、互動驗證或安全要求。
- 每完成一個可獨立驗證的階段即 commit、push 並繼續；只有安全風險、資料遺失、權限或產品方向問題才停下。
- 回報順序：全站完成數與百分比 → 五大區域 → 使用者看得到的新增與改善 → 三條主線 → 各線下一步與依賴 → main／CI／Production → 需要使用者決定的事；Git 細節放附錄或治理文件。
