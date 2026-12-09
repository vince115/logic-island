# 專案狀態總入口（PROJECT-STATUS）

> 更新日期：2026-12-09（Asia/Taipei）｜驗證基準：`origin/main` `8d5e695`（Merge PR #144；盤點從 `aea99f0` 開始，期間 #144 由負責的 Session 合併）｜更新者：Project Coordinator Session（全域盤點）
>
> 資訊來源：`git fetch --prune` 後的 `git for-each-ref`／`git cherry`／`git merge-base`、`git worktree list --porcelain`、`gh pr list --state all`（149 個 PR）、GitHub commit status、`scripts/curriculum-queue.ts --check` 與 `scripts/course-progress.ts --check`（皆 up to date）、`src/content/curriculum` 與 `src/content/trials` 的登錄表。本檔是**索引**：數字以登錄表與 Git 為準，過期時重跑上述指令，不沿用本檔。

新 Session 開工順序：本檔 → [WORKSTREAM_CHECKPOINTS](../handoff/WORKSTREAM_CHECKPOINTS.md)（進行中的工作流，各自維護自己的區塊）→ [DEVELOPMENT-QUEUE](DEVELOPMENT-QUEUE.md)（取任務）→ [DECISION-REGISTER](DECISION-REGISTER.md)（不要替使用者做的決定）→ [BRANCH-INVENTORY](BRANCH-INVENTORY.md)（分支與 worktree）→ [WORKTREE_LIFECYCLE](../handoff/WORKTREE_LIFECYCLE.md)。

## 1. 治理文件的分工（沿用既有，不重複）

| 需求 | 文件 | 性質 |
|---|---|---|
| 統一入口、完成度、Production | 本檔 | 手動，每次全域盤點更新 |
| 進行中的工作流（ACTIVE-WORKSTREAMS） | [WORKSTREAM_CHECKPOINTS](../handoff/WORKSTREAM_CHECKPOINTS.md)〈進行中的工作流〉 | 既有；每個工作流只改自己的區塊。不另建 ACTIVE-WORKSTREAMS，避免兩份互相過期 |
| 分支、PR、worktree | [BRANCH-INVENTORY](BRANCH-INVENTORY.md) | 新增；全域盤點時更新 |
| 開發順序 | [DEVELOPMENT-QUEUE](DEVELOPMENT-QUEUE.md)；課程內的下一批由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)（產生的）決定 | 新增＋既有 |
| 待使用者決策 | [DECISION-REGISTER](DECISION-REGISTER.md) | 新增 |
| 課程批次紀錄 | [COURSE_PRODUCTION_PROGRESS](../curriculum/COURSE_PRODUCTION_PROGRESS.md) | 既有，產生的 |
| 整合規則 | WORKSTREAM_CHECKPOINTS〈並行工作流的整合協定〉 | 既有 |

[CLAUDE_HANDOFF](../handoff/CLAUDE_HANDOFF.md) 與 [IMPLEMENTATION_STATUS](../handoff/IMPLEMENTATION_STATUS.md) 的開頭寫於 2026-10-29（當時「沒有 .git」），已不反映現況：保留為歷史，現況以本檔為準。

## 2. 五大區域的真實課程完成度（main `8d5e695`，322 堂已於合併後重算）

計算依據：`src/content/curriculum/index.ts` 的 `lessons` 中 `lessonStatus === 'complete'` 的課（322 堂，全部 `complete`；驗證器要求每堂已發布的課都有程式碼或互動活動，所以「已發布」＝「可完整操作的互動課」）。分母是目錄（catalog）規劃的 520 堂。標題、Coming Soon 與規劃中的課不計入完成。

| 區域 | 島嶼數 | 規劃課數 | 已發布（可操作互動） | 規劃中 | 規劃中且缺互動引擎 | 已完成未發布（分支上） | 完成比例 |
|---|---|---|---|---|---|---|---|
| CS 程式與資訊 | 8 | 160 | 135 | 25 | 25（SA 14：MD2 已由 #144 合併，MD3–MD6 未做；MIS 11：CA10 在 #143） | MIS10–MIS14（`mis/4b-batch`，僅本機） | 84.4% |
| AI 人工智慧 | 7 | 160 | 29 | 131 | 91（ML 25、DL 25、AG 25、OPS 16）；另 40 堂（LLM 22、GEN 18）能力已備妥、被 ML／DL 的先修擋住 | — | 18.1% |
| Design 數位設計 | 4 | 56 | 29 | 27 | 27（UX 15、DSY 12） | DSY01–DSY03（`dsy/1-batch`，僅本機，進行中） | 51.8% |
| Web 網頁與應用 | 4 | 55 | 55 | 0 | 0 | — | 100% |
| SYS 系統與雲端 | 6 | 89 | 74 | 15 | 15（CLD） | CLD 註冊與 CLD02（`cld/0-registration`，僅本機） | 83.1% |
| **合計** | **29** | **520** | **322** | **198** | — | — | **61.9%** |

各島明細（已發布／規劃）：

- CS：F 20/20、DS 20/20、AL 20/20、PL 20/20、DB 20/20、CN 20/20、SA 6/20、MIS 9/20。
- AI：AIF 20/20、ML 0/25、DL 0/25、LLM 3/25、GEN 2/20、AG 0/25、OPS 4/20。
- Design：UI 15/15、UX 0/15、IXD 14/14、DSY 0/12。
- Web：WEB 15/15、FE 15/15、RWD 12/12、MOB 13/13。
- SYS：LNX 15/15、DKR 15/15、SRV 14/14、CLD 0/15、CICD 15/15、KUB 15/15。

尚未實作的課（198 堂）：SA07–SA20、MIS10–MIS20、ML01–ML25、DL01–DL25、LLM04–LLM25、GEN03–GEN20（GEN08 能力已備妥）、AG01–AG25、OPS05–OPS20、UX01–UX15、DSY01–DSY12、CLD01–CLD15。實際課號與阻礙以 AUTONOMOUS_CURRICULUM_PROGRESS〈島嶼狀態〉為準。

## 3. 共用平台

狀態用語：規劃＝只有文件；骨架＝有資料或頁面；互動＝已實作；驗證＝測試或驗收通過；合併＝在 main；部署＝Production 可見。

| 項目 | 狀態 | 證據與備註 |
|---|---|---|
| 3D 世界與區域地圖 | 合併、部署（首頁世界、`/regions/*`）；多區域世界（P8）與 P9.3–P9.8c 視覺升級**合併但旗標關閉** | P9.8c #38；啟用依 `P9_8C_RELEASE_GATE.md`，屬使用者決策（D-03）。P8 A1-P Preview 驗收被 Vercel SSO 擋住（D-04） |
| 課程導覽與 Sidebar | 合併、部署 | `a8f5917` nav: unified sidebar（2026-11-12），R6 區域概覽 |
| 互動實驗引擎 | 合併、部署：program-code、python-code、sql 系列、network-protocol、terminal（E1–E40）、web-code（W1–W18b）、devops-explorer（D1–D6）、llm-explorer、case-analysis（CA1–CA9）、model-diagram MD1 | MD2（BPMN、DFD）於 #144 合併。進行中：CA10（#143）、W18d（#152）。缺：ML 的 data-explorer、DL 的訓練曲線、AG 的 agent trace、UX、DSY 的 design-token board、CLD 的架構模擬 |
| 學習進度與解鎖 | 互動、合併（先修＝編號順序，`curriculum-queue.ts` 的規則） | — |
| 試煉與 Exam Engine | 骨架＋互動，**Production 未啟用**（`LOGIC_ISLAND_TRIALS=1` 才建置） | main 上 53 題可作答；5 個考試（APCS、MOEX、銀行 IT、iPAS AIAP、CCAR-F）狀態皆 `planned` |
| 題庫發布與模擬考 | 部分在分支上 | 結構檢查、免費練習與自動發布工具在 `origin/trials/mvp`（`8c36677`，2 個 commit，**未合併**，D-05）。私有題庫只在 `../logic-island-private/question-bank` |
| 島民與在線人口 | Draft PR #44（衝突、旗標關） | Upstash、環境變數、隱私文字屬使用者決策（D-06） |
| 行動裝置相容性 | 驗證（Chromium 手機寬度 E2E）；真機僅部分 | `docs/handoff/TESTING_STATUS.md`、`DEVICE_ACCEPTANCE.md`；#35（手機版面修正）衝突未合併 |
| 無障礙、效能與安全性 | 部分：web-code 的無障礙檢查、P8.5 效能熱修、試題洩漏掃描（`trials:leak-scan`） | 無全站無障礙稽核報告 |
| CI/CD 與正式部署 | 合併、部署：GitHub Actions `trials-ci`（`gates`）、Vercel main 自動部署 | `aea99f0`：Vercel success；`gates` 執行中（本盤點時）。前四次 main 的 run 為 `cancelled`（新 push 取消舊 run 的併發設定） |

## 4. Production 與 main（2026-12-09 22:45）

- `origin/main` = `8d5e695`（#144 合併）；盤點開始時的 `aea99f0` combined status `success`（Vercel）。`8d5e695` 的 status 在本檔提交時為 `pending`，最終結果見 PR 說明。
- Production 只部署 main；旗標（`LOGIC_ISLAND_TRIALS`、`LOGIC_ISLAND_REGIONAL_WORLD`、P9 相關）在 Production 未設定。
- 本機主工作目錄停在 2026-11-12 的舊分支 `nav/unified-sidebar` 且有 12 個未提交檔案（見 BRANCH-INVENTORY §4、D-01）；新工作不要在主目錄進行。

## 5. 收斂前後（本次盤點）

| 指標 | 盤點時 | 本次處理後 | 說明 |
|---|---|---|---|
| 本機分支 | 176 | 176 | WORKTREE_LIFECYCLE 規定「不刪除已合併的 branch」；140 個可清理，待 D-02 |
| 遠端分支 | 159（不含 main） | 159 | 139 個已合併；刪除同屬 D-02 |
| Worktree | 10（主目錄＋9） | 10 | 沒有一個符合七項清理條件（全部都有未併入 main 的 commit） |
| Open PR | 9（1 Draft） | 8 | #144 於盤點期間由負責的 Session 合併；3 個由執行中的 Session 負責；5 個停滯（D-06、D-07） |
| 未推送的本機分支 | 21 | 21（已備份） | Git bundle 在 `~/dev-hub/backups/logic-island/20261209-223150-main-checkout-dirty/` |
| 有未提交變更的工作目錄 | 3（主目錄 12、`dsy` 3、`logic-island-cn0` 1） | 3 | 主目錄的變更另存 patch 於同一備份目錄 |
