# 待決策登記（DECISION-REGISTER）

> 更新日期：2026-12-15（Asia/Taipei）｜驗證基準：`origin/main` `60d27a5b`（433／520）｜資訊來源：BRANCH-INVENTORY、PR 狀態、WORKTREE_LIFECYCLE、使用者 2026-12-10 至 2026-12-15 的指示。
>
> **唯一的決策來源**：各工作線開始新階段前先核對本表。已批准的事項不再重複向使用者確認；未批准的事項維持原狀，不擴大授權範圍。
>
> 只列需要使用者（產品負責人）決定的事。Agent 不代為決定；決定後記錄日期與內容，後續動作移到 DEVELOPMENT-QUEUE。

## 已決定

| ID | 事項 | 決定（使用者） | 執行紀錄 |
|---|---|---|---|
| D-02 | 清理已合併的分支與 worktree | 批准有條件清理：有效變更已整合（ancestry、patch 等價或其他可靠證據）、沒有未提交／未追蹤／未推送的有效工作、沒有獨有未整合 commit、沒有活躍 Session 或 worktree 使用、不涉及未完成工作線的依賴、符合備份規範。符合即清理，不再個別請示；不符合者保留並記錄原因 | 先打 bundle（`~/dev-hub/backups/logic-island/20261210-221638-d02-cleanup/`，301 refs，fsck 0 錯誤、還原測試通過），再以 compare-and-delete 刪除本機 153、遠端 150；worktree `web` 七項全過後移除。收斂期間合併後再清理 4 批（合計本機 162、遠端 159）。WORKTREE_LIFECYCLE 已改寫。明細見 BRANCH-INVENTORY §3 |
| D-08 | 12 個含未發布試題的舊歷史分支 | 維持隔離：禁止推送、禁止合併、禁止以 PR、公開文件或上傳 bundle 洩漏；保留本機離線備份並驗證完整性與可還原性；建立不含內容的隔離清冊；檢查公開 remote 是否已有洩漏，有則立即回報、不自行改寫公開歷史。**不批准永久刪除**分支與備份 | 清冊見 BRANCH-INVENTORY §5；備份 checksum、bundle verify、還原與 SHA 比對全部通過；公開 repository 全部 331 個 ref（含 PR ref）的歷史洩漏掃描 clean |
| D-01 | 主工作目錄 | 2026-12-11 批准安全處理 | 已恢復到乾淨的 main；BRANCH-INVENTORY §4.1 |
| D-09 | ML 島教學方式 | 2026-12-11 批准三層：互動視覺化 → 演算法與實驗 → Python 實務。先核對 ML01–ML25 課綱；瀏覽器端輕量運算、可重現資料集優先；不引入付費 AI API、需登入的第三方運算、GPU 後端、大型模型下載或不必要的伺服器成本；Pyodide／Web Worker 先提效能與架構評估；盤點對 DL／LLM／GEN／AG 的可重用能力 | ENG-ML0 |
| D-10 | Session 封存 | 2026-12-11 批准封存已完成的 Session，由使用者在側欄操作 | 清單見 PROJECT-STATUS §5 |
| D-11 | D-08 分支的處置 | 2026-12-11：繼續離線隔離，不得公開推送、直接合併或永久刪除 | BRANCH-INVENTORY §5 |
| D-12 | 下一階段排程 | 2026-12-11 批准：第一批 DSY-3、ENG-MD3、ENG-ML0 三條主線；第二批見 DEVELOPMENT-QUEUE §3 | 已啟動 |
| D-14 | CI 安裝科學套件 | 2026-12-11 批准：只在 CI 教材驗證環境安裝鎖定版本的 NumPy、pandas、scikit-learn 與必要相依（含 lock file、隔離環境、快取）；實際執行並核對輸出；維持 45 分鐘上限；**不**批准 Production 或瀏覽器的 Python Runtime，也不批准 PyTorch、TensorFlow、OpenCV、Transformers、CUDA。課程要標示瀏覽器互動、Python 範例、CI 驗證過的程式碼、本機練習四類。超出時間預算、產生費用或要改 Production 架構才回報 | PY1 |
| D-15 | 啟用 `main` 的 Ruleset（GOV-01） | 2026-12-11 正式批准：必須經 PR、`gates` 必須通過且跟上 main、禁止 force push 與刪除、討論串要解決；不要求核准、簽章、linear history、Merge Queue；不得 bypass；維持 merge commit | 已啟用（id `29255722`）並驗收；#170 是第一次正常整合。[BRANCH_PROTECTION_PROPOSAL](../exam-system/governance/BRANCH_PROTECTION_PROPOSAL.md) §3.2 |
| D-17 | 下一階段排程（2026-12-12） | 主線改為 ML、SA、UX，DSY 結案；每條線一個主要待整合 PR 加最多一個後續批次；CI 長測試並行（#190）；main 更新後執行完整 E2E 但不列為必要檢查（#191）；MD7 由 UX 線做精簡規格；UX 島完成後優先評估 CLD-3b | 已執行；見 DEVELOPMENT-QUEUE §2、TEST-COVERAGE |
| D-18 | 75% 里程碑與共用引擎品質收斂（2026-12-12） | GOV-CI-01 結案；搶焦點的問題獨立成小 PR，排在 MD7 之前；issue #36 在 CS 區結案後交給 SA 線；達到 390 堂做里程碑驗收；維持 ML、SA、UX 三條線，不新增 Session；CS、Design、SYS 完成後把較多資源移到 AI | 執行中；見 DEVELOPMENT-QUEUE §2、§3 與 [MILESTONE-75](MILESTONE-75.md) |
| D-20 | 正式站移到 Cloudflare（INFRA-CF-01，2026-12-12） | 批准 Workers Static Assets 為主要平台；Token 只有 Workers Scripts 編輯、只限本帳號、只存 GitHub Secrets；main 通過必要 CI 才部署；正式站穩定後停止 Vercel 自動部署並保留專案；不升級付費方案。自訂網域與 DNS 另外確認 | 2026-12-14 上線；[INFRA_CF_01](../planning/INFRA_CF_01.md) |
| D-21 | 3D 兩層檢查（issue #36，2026-12-12） | 第一層在 GitHub CI 驗證功能，並保留不依賴 GPU 的旋轉時間與角度測試；第二層在 Mac 的 GPU 上驗證 FPS ≥ 50、旋轉誤差 ≤ 5%，且能抓到 −30% 與 +40% 的速度錯誤，沒有 GPU 就失敗。**涉及 3D 渲染、模型、相機、動畫或效能的 PR，沒有對應 commit SHA 的 Mac GPU 紀錄不得合併** | 規則見 TEST-COVERAGE §5；由 #217 實作 |
| D-23 | CLD08「AWS 與 GCP 服務對照」的命名（2026-12-14） | **由 Coordinator 決定**（使用者 2026-12-12 授權：除帳號授權、正式 DNS、付費服務、重大架構變更與資料安全外不需再等批准），已告知使用者，可以改。保留標題、課號與 slug；只寫服務類別與對應的服務名稱，逐一查官方文件並附查證日期；不寫價格、版本與規格。其他 CLD 課仍用虛構的「白鷺雲」 | 待 CLD-3b |
| D-16 | CI 安裝 CPU 版 PyTorch | 2026-12-14 批准（使用者在 UX Session），2026-12-15 在 Coordinator Session 確認。明細見下方〈已批准決策明細〉 | 完成（#249） |
| D-24 | GPU-BASELINE-V2 | 2026-12-14 批准（使用者在 UX Session），2026-12-15 在 Coordinator Session 確認。明細見下方 | 完成（#250，[GPU_BASELINE_V2](../planning/GPU_BASELINE_V2.md)） |
| D-25 | 80% 里程碑後的配置（2026-12-15） | 維持三條功能線加 Coordinator，不新增第四條長期線，不增加 520 堂以外的課綱。品質修正與 SYS 區結案後，評估改為 AI 課程線 A（DL 與互動引擎）、AI 課程線 B（GEN、LLM、AG，依先修關係）、平台品質與共用引擎線。下一個里程碑 468／520（90%） | [MILESTONE-80](MILESTONE-80.md)；DEVELOPMENT-QUEUE §2 |
| D-27 | MILESTONE-90 的最後六堂：方案 A（2026-12-15） | **LLM04–LLM09 取代 OPS15–OPS20**。保留 OPS15 對 LLM20 的必要先修，不改課程總數、順序與課綱；OPS15–OPS20 移到 90% 之後。LLM04–LLM09 的規格、教材與測試可以提前平行準備，正式發布仍要等 DL18 與各課的先修。LLM09 不呼叫真實付費 API。不新增第四條長期工作線，由 Coordinator 安排。沒有採用的方案 B 是把 LLM20 改成「建議先修」 | [PLAN-90](PLAN-90.md) §2；由 SA 線在 OPS14 之後接手 |
| D-28 | 特殊版本的瀏覽器測試是發布前條件（2026-12-15） | 完整 E2E 略過的 265 項特殊版本測試，列為對應功能的發布前驗收條件：開啟相關 Feature Flag 之前，必須先以那個版本執行適用的瀏覽器測試。現在不需要全面開啟未發布的功能。56 項裝置適用性的略過維持原狀 | 清單見 [TEST-COVERAGE](TEST-COVERAGE.md) §3.1 |
| D-26 | 兩步部署納入正式部署契約（2026-12-15） | Cloudflare 是唯一的主要正式平台；#232、#233、#236、#237 的兩步部署是正式契約；維持免費方案 | [MILESTONE-80](MILESTONE-80.md) §3 |
| D-29 | 網頁預覽的 WebRTC（2026-12-16，使用者在 UX Session） | 不接受把 WebRTC 對外連線當成永久限制，另開獨立的安全工作處理；確認相關通道之前，不宣稱完全網路隔離；不放寬沙盒，重大架構改動先報告選項 | 完成（#323，隨 #327 合併）；正式站 `87e266e0` 以三種瀏覽器驗收，預覽送出 0 個封包，對照組都送得出去。`preconnect` 在 WebKit 與 Firefox 仍會連到指定的主機：使用者 2026-12-21（UX Session）**有條件接受為暫時限制，不是永久例外**，由 [#340](https://github.com/vince115/logic-island/issues/340) 追蹤；證實能送出敏感資料、繞過隔離或違反安全契約時立即回報 |
| D-30 | iOS 模擬器驗收（2026-12-16，使用者在 UX Session） | 批准；大型執行環境或第三方工具要先報告；不擋課程開發；模擬器結果不寫成實機相容，Android 與 Windows 實機維持未驗證 | iPhone 17、iOS 27.3 完成（21／22 通過，修正進行中）；iPad mini 使用者 2026-12-21 批准，尚未測；步驟見 [IOS_SIMULATOR_RUNBOOK](../handoff/IOS_SIMULATOR_RUNBOOK.md) |

## 已批准決策明細

### D-16：GitHub CI 安裝 CPU 版 PyTorch

| 欄位 | 內容 |
|---|---|
| 決策內容 | GitHub CI 可以安裝鎖定版本的 CPU 版 PyTorch，只用來驗證深度學習教材的程式 |
| 批准日期 | 2026-12-14（使用者在 UX Session 批准）；2026-12-15 使用者在 Coordinator Session 確認「先前在其他 Session 的批准同樣有效」 |
| 適用工作線 | ML 線（v2 fork，`local_b8da6c79`） |
| 執行限制 | 優先用獨立的 `dl-python` 工作，`ml-python` 的四份平行不變。鎖定 Python、PyTorch 與必要的相依版本，torch 只從官方 CPU 索引安裝。不安裝 CUDA 或 NVIDIA 的套件，不用付費 GPU Runner。不打包進網站，網站 JavaScript 不增加。不預先安裝還沒用到的 AI 套件（torchvision、torchaudio、Transformers 等），不下載大型模型或資料集。D-14 的其他限制照舊 |
| 驗收條件 | 實際跑過 Tensor、Autograd、一小段模型訓練與預期輸出的檢查，使用固定種子、合理的容差與數學不變量。量測並記錄安裝容量、冷快取與暖快取的時間、整個工作的時間、Runner 分鐘數與記憶體。`dl-python` 列入 `gates` 的必要工作，失敗、取消、略過或沒有結果都不通過 |
| 執行狀態 | **完成**（2026-12-15）：`dl-python` 已是 `gates` 的必要工作。方案與量測在 `docs/curriculum/DL0B_PYTORCH_CI.md` |
| 相關 PR | #249（CI）；#252、#258 的課程使用它；#260 讓各程式共用一次載入，尚未合併 |

### D-24：GPU-BASELINE-V2

| 欄位 | 內容 |
|---|---|
| 決策內容 | 用目前實際量測的 M6／32 GB Mac 作為新的主要 3D GPU 效能基準機 |
| 批准日期 | 2026-12-14（使用者在 UX Session 批准）；2026-12-15 使用者在 Coordinator Session 確認 |
| 適用工作線 | SA 線（md2-engine，`local_9e4c6903`）寫基準文件；所有 3D 相關 PR |
| 執行限制 | 機型、GPU、記憶體、macOS 與瀏覽器版本要實際核對後才寫。批准時寫的「舊的 M1 基線保留」實際上沒有對應的量測：M1 從來沒有量過，第一份紀錄就是這台 M6；不能拿兩台不同硬體的 FPS 當作版本改善的證據。D-21 的兩層檢查與 GitHub 上的功能測試、旋轉數學測試都不變 |
| 驗收條件 | 指定的桌面參考環境至少 50 FPS；旋轉速度誤差不超過 5%；正常版本通過；負向測試抓得到太快與太慢；沒有 GPU 就不能宣稱 GPU 驗收通過。3D 的 PR 仍然要附上該 commit SHA 的 GPU 紀錄 |
| 執行狀態 | **完成**（2026-12-15）：[GPU_BASELINE_V2](../planning/GPU_BASELINE_V2.md)，門檻與合併規則沒有改變 |
| 相關 PR | #250 |

## 待決定

| ID | 事項 | 為什麼需要決策 | 選項 | 建議 |
|---|---|---|---|---|
| D-03 | P9 世界與首頁切換是否啟用 | 改變 Production 首頁與全部 3D 地圖；程式在 Vercel Production 也會強制關閉，啟用需要一個程式 PR | 先在本機看過比較再決定是否做實機驗收／維持關閉 | 維持關閉；比較見 §A |
| D-04 | A1-P Preview 驗收 | Preview 被 Vercel 登入擋住 | 改用本機與區網實機驗收並收掉 A1-P／開放 Preview | 收掉 A1-P：P9 已取代它驗收的 P8 畫面 |
| D-22 | 正式站的自訂網域 | 目前是 workers.dev 網址；換網址後，存在瀏覽器裡的學習進度不會跟著移動，越晚換影響越多人 | 維持 workers.dev／指定一個網域（DNS 由使用者操作） | 有網域就盡早換 |
| D-07（使用者 2026-12-11：暫時維持待決） | #7、#35 與三個 P9 原型分支 | 見 §A | 逐項處理 | 整合 #35、#7 與 P9.7 報告；其餘四個分支以 bundle 備份後刪除 |
| D-05 | 試煉（Exam Engine）何時公開 | 發布題目是產品決定 | 完成 §B 的條件後再決定／維持關閉 | 維持關閉，保留程式 |
| D-06 | 在線人口 #44 何時啟用 | 需要第三方儲存與隱私說明 | 完成 §C 的條件後再決定／維持 Draft | 維持 Draft |
| D-13 | 清晨／黃昏的淺色主題配色（`wip/site-time-tint`） | 會改變全站外觀，而且沒有測過對比 | 做完對比檢查後開 PR／捨棄 | 低優先，不佔主線名額 |
| D-19 | MIS16（法規相關課程）由誰做專業審閱 | 課程已發布並標示「待專業人士審閱」，Agent 不能代替專業審閱。OPS17（法規遵循）與 GEN19（著作權）發布時照同樣做法 | 指定審閱人／維持標示 | 不擋後續課程；找到審閱人之前維持標示 |

## A. P9 與停滯分支的盤點（D-03、D-04、D-07；2026-12-11）

在 `2e30f8b` 上分別建置目前版與 P9 版（`LOGIC_ISLAND_P9_PROTOTYPE`、`LOGIC_ISLAND_P9_SHARED_CANVAS`），以 Chromium 在 1440×900 與 iPhone 13 尺寸擷取首頁、`/cs`、`/sys`；所有頁面 200、沒有水平捲動、console 沒有錯誤。不是真機。比較圖在本機 `~/dev-hub/backups/logic-island/20261211-p9-compare/`。

| | 目前正式站 | P9 預覽 |
|---|---|---|
| 首頁地圖 | 只有 5 座島（CS 的 4 座＋互動實驗島），其他群島是側欄連結 | 五大群島、29 座島與中央樞紐都在同一張地圖 |
| 區域頁 | `/regions/<區>` 的文字卡片，沒有 3D | `/<區>` 的 3D 地圖＋清單 |
| 手機 | 正常 | **兩個缺陷**：首頁「網頁與應用開發」標籤被縮放按鈕蓋住；區域頁的頁首被擠出畫面（品牌與導覽被裁切）。併入 #35 後兩個都消失（同一次實測） |

| 分支／PR | 與 main 的實際差異 | 建議 |
|---|---|---|
| #35 `p9/phone-layout-fix` | 3 個程式檔＋測試＋圖；程式與 main 沒有衝突（只有 `TESTING_STATUS.md`）；旗標關閉時正式站不受影響 | **保留並整合**（更正先前「關閉」的建議）：P9 啟用的前提 |
| #7 `p6/release-record` | 只有 3 份文件（P6 發布紀錄、一則對比已知問題） | 解衝突後合併保存 |
| `p9/1-visual-prototype` | 區域地圖維持與世界相同方位（2 檔 11 行） | 唯一可能有用的設計差異：列入 D-03 的視角決定，之後刪除 |
| `p9/1c-camera-flight` | 未完成的單一 canvas 鏡頭實驗，已被 P9.8c（#38）取代 | 刪除（先 bundle） |
| `p9/7-shared-canvas-proto` | 單一 canvas 原型，已被 P9.8c 取代；可行性報告不在 main | 報告以文件 PR 保存後刪除 |
| `p8/a1p-preview-acceptance`、`preview/a1p-world` | 前者只有「Preview 被擋住」的 3 份紀錄；後者是 2 個空 commit，沒有檔案差異 | 收掉 A1-P 後刪除 |

需要人確認的只有：(1) 首頁要不要改成世界總覽，會多一層「世界 → 群島 → 島」；(2) 區域頁要以 3D 地圖還是文字卡片為主；(3) 區域地圖是否固定與世界同一方位；(4) 實機驗收（iPhone Safari、Android Chrome 各約 15 分鐘，`P9_8C_RELEASE_GATE` G1–G4、G7）；(5) 接受 G5（記憶體首 10 次往返 +2.8 MB）、G6（`/cs` 初始 JS +1%）兩個例外。

## B. 試煉公開前的驗收條件（D-05）

現況：`LOGIC_ISLAND_TRIALS=1` 才建置，Production `/trials` 為 404。`origin/trials/mvp`（結構檢查、自由練習、發布工具）以 `2e30f8b` 試合併沒有衝突。公開 repository 有 53 題；私有題庫有通過結構檢查但**未經人工驗證**的題目，不在公開 repository。

| 面向 | 必須通過的條件 |
|---|---|
| 安全 | 分支與 main 的全歷史、建置輸出、Production 頁面三處洩漏掃描都是 0；題目資料只經匯入流程進來，`LOGIC_ISLAND_REQUIRE_PRIVATE_BANK` 不在公開 CI 設定；未作答時頁面與網路回應不含答案與解析 |
| 題目發布 | 使用者決定公開哪些題目、是否接受「只通過結構檢查」；每題有授權狀態、考綱、修訂與帳本紀錄；能撤回單題且不破壞舊成績；官方題的授權經人工確認 |
| 模擬考 | 每個開放的考試題數足以組卷；計分、複選、計時、逾時、重新整理後恢復、歷史成績有自動測試；顯示「非官方、未經人工專業驗證」的說明 |
| 使用流程 | 從導覽進入 → 選考試 → 作答 → 交卷 → 看解析 → 重做，在桌面與 375 px 都完成；鍵盤操作與 16 px 控制項；console 無錯誤；旗標可一次關閉 |

目前 5 個考試都是 `planned`，只有 53 題，以上都還沒有對 `2e30f8b` 驗收。

## C. 在線人口啟用前的檢查（D-06）

分支 `035e0fa`（2026-11-22）落後 main 501 個 commit，與 main 的衝突只有 `docs/handoff/TESTING_STATUS.md`。下表是既有量測與測試的核對，**同步 main 後要重跑**。

| 項目 | 目前的證據 | 還缺什麼 |
|---|---|---|
| Redis 成本 | 本機 24 小時模擬：2 人全天 27–58 萬命令／月、10 人 132–217 萬、100 人 1,299–1,960 萬。Upstash Free（50 萬／月）約可撐平均 1.6–3.7 人；隨用隨付 10 人約 US$2.6–4.3／月（2026-11-22 的價格） | 沒有對真正的 Upstash 量過；免費方案是否可用未確認 |
| 心跳與逾時 | 60 秒心跳、150 秒逾時；沒有新內容的回報只用 1 個命令 | 使用者確認數值 |
| 離線與背景分頁 | 正常離開立即扣除；背景分頁不計；斷線最多多算 150 秒；有測試 | 手機實機（切背景、鎖屏） |
| 人數正確性 | 亂序、多分頁、多 instance 測試與本機三 instance 預演通過；數字最多落後約 30 秒 | 真正的 Preview；限流與灌水防護（Firewall）未設 |
| 正式環境設定 | 2026-11-22：Hobby、函式在 `iad1`、Production 沒有任何環境變數，Upstash 整合已安裝但未接專案 | 資料庫、環境變數、Firewall、隱私說明文字 |
