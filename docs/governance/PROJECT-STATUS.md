# 專案狀態總入口（PROJECT-STATUS）

> 更新日期：2026-12-11（Asia/Taipei）｜驗證基準：`origin/main` `d4e0a12`｜維護者：Project Coordinator（使用者 2026-12-10 指定的唯一 Coordinator Session；跨工作線合併與 `docs/governance/` 只由它進行）
>
> 資訊來源：`git fetch --prune` 後的 `git for-each-ref`／`git cherry`／`git merge-base`、`git worktree list --porcelain`、`gh pr list --state all`、GitHub commit status、`scripts/curriculum-queue.ts --check` 與 `scripts/course-progress.ts --check`（在 `d4e0a12` 上都是 up to date）、`src/content/curriculum` 與 `src/content/trials` 的登錄表、Production 路由探測、各開發 Session 的 Production 驗收回報。本檔是**索引**：數字以登錄表與 Git 為準，過期時重跑上述指令。

新 Session 開工順序：本檔 → [DEVELOPMENT-QUEUE](DEVELOPMENT-QUEUE.md)（取任務，不在佇列上的工作先找 Coordinator）→ [WORKSTREAM_CHECKPOINTS](../handoff/WORKSTREAM_CHECKPOINTS.md)（進行中的工作流與整合協定）→ [DECISION-REGISTER](DECISION-REGISTER.md) → [BRANCH-INVENTORY](BRANCH-INVENTORY.md) → [WORKTREE_LIFECYCLE](../handoff/WORKTREE_LIFECYCLE.md)。

## 1. 責任制度（2026-12-10 起）

- **Coordinator**（唯一）：跨工作線整合、PR 合併（`gh pr merge --merge --match-head-commit`）、分支與 worktree 清理、開發排程、`docs/governance/` 維護。
- **開發 Session**：實作、測試、commit、push、開 PR；把 main 併入自己的分支並重跑 gates；通過後把 PR 編號、head SHA、課數變化、共用檔案傳給 Coordinator；合併後做 Production 驗收並回報。**不自行合併到 main，不改 `docs/governance/`。**
- 收斂期間（使用者 2026-12-10 指示）：不新增大型功能分支、不新增課程島工作線、不建立不必要的 Fork Session、不啟動新的架構重構；只完成現有工作、修整合衝突、補測試與治理。2026-12-11 收斂合併已完成（DEVELOPMENT-QUEUE §1），下一階段的工作要等使用者決定 §2 的排程後才開始。
- 同時活躍的功能分支 3～5 個；完成一批、整合一批、清理一批，再啟動下一批。

## 2. 五大區域的真實課程完成度

計算依據：`src/content/curriculum/index.ts` 的 `lessons` 中 `lessonStatus === 'complete'` 的課。驗證器要求每堂已發布的課都有程式碼或互動活動，所以「已實作」＝「可完整操作的互動課」＝「已合併」。main 每次推送都由 Vercel 部署到 Production，合併後的 main 部署成功，所以「已部署」＝「已合併」（§4 的部署狀態）。分母是目錄（catalog）規劃的 520 堂。標題、Coming Soon、規劃中的課、只有頁面骨架的課都不計入。

| 區域 | 規劃 | 已實作＝可互動＝已合併＝已部署 | 尚未完成 | 完成% | 缺的引擎與依賴 |
|---|---|---|---|---|---|
| 程式與資訊群島（CS） | 160 | 141 | 19 | 88.1% | SA08–SA20：model-diagram MD3–MD6、case-analysis CA4–CA6；MIS15–MIS20：CA11 |
| AI 人工智慧群島（AI） | 160 | 29 | 131 | 18.1% | ML：data-explorer（D-09）；DL：訓練曲線（需 ML09）；AG：agent trace（需 LLM10）；LLM04 需 DL18；GEN03 需 DL01；OPS05 需 DL08 |
| 數位設計群島（Design） | 56 | 35 | 21 | 62.5% | UX：case-analysis＋model-diagram 的 UX 能力（UX-1 草稿在 `wip/ux-1`）；DSY07–DSY12：可撰寫（DSY11 用 MD2） |
| 網頁與應用開發群島（Web） | 55 | 55 | 0 | 100% | — |
| 系統與雲端工程群島（SYS） | 89 | 81 | 8 | 91.0% | CLD08–CLD15：E42 terraform、E43 tf-state、RTO 欄位 |
| **合計** | **520** | **341** | **179** | **65.6%** | |

### 各島明細

| 區域 | 島嶼 | 已發布／規劃 | 尚未完成 | 狀態 |
|---|---|---|---|---|
| CS | 基礎程式（F）、資料結構（DS）、演算法（AL）、程式語言（PL）、資料庫應用（DB）、計算機網路（CN） | 各 20／20 | 0 | 全島完成 |
| CS | 系統分析與設計（SA） | 7／20 | SA08–SA20（13） | 缺 MD3–MD6、CA4–CA6 |
| CS | 管理資訊系統（MIS） | 14／20 | MIS15–MIS20（6） | 缺 CA11 |
| AI | AI 基礎（AIF） | 20／20 | 0 | 全島完成 |
| AI | 機器學習（ML） | 0／25 | 25 | 缺 data-explorer；教學方式待 D-09 |
| AI | 深度學習（DL） | 0／25 | 25 | 缺訓練曲線；DL01 需 ML09 |
| AI | 大型語言模型（LLM） | 3／25 | 22 | llm-explorer 已備妥；LLM04 需 DL18 |
| AI | 生成式 AI（GEN） | 2／20 | 18 | 已備妥；GEN03 需 DL01 |
| AI | AI 代理（AG） | 0／25 | 25 | 缺 agent trace；AG01 需 LLM10 |
| AI | AI 工程與 MLOps（OPS） | 4／20 | 16 | OPS05 需 DL08 |
| Design | UI 設計（UI） | 15／15 | 0 | 全島完成 |
| Design | UX 研究（UX） | 0／15 | 15 | 缺能力；UX01–UX04 草稿在 `wip/ux-1`（暫停） |
| Design | 互動設計（IXD） | 14／14 | 0 | 全島完成 |
| Design | 設計系統（DSY） | 6／12 | DSY07–DSY12（6） | 已備妥（DSY-3 暫停中） |
| Web | 網頁基礎（WEB）15、前端開發（FE）15、響應式設計（RWD）12、行動應用（MOB）13 | 全部完成 | 0 | 全島完成 |
| SYS | Linux（LNX）15、Docker（DKR）15、網路與伺服器（SRV）14、CI/CD（CICD）15、Kubernetes（KUB）15 | 全部完成 | 0 | 全島完成 |
| SYS | 雲端基礎設施（CLD） | 7／15 | CLD08–CLD15（8） | 缺 E42、E43、RTO 欄位；CLD08 的命名待確認 |

學習路線：可完整學完 4／12 條（APCS／資訊科學基礎、網路與系統、前端工程、全端部署）。尚未完成的課號與阻礙以 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)〈島嶼狀態〉與〈能力缺口〉為準（產生的，`--check` 通過）。

## 3. 共用平台

狀態用語：規劃＝只有文件；骨架＝有資料或頁面；互動＝已實作；驗證＝測試或驗收通過；合併＝在 main；部署＝Production 可見。

| 項目 | 狀態 | 證據與備註 |
|---|---|---|
| 3D 世界與區域地圖 | 部署：首頁世界、`/regions/*`。多區域世界（P8）與 P9.3–P9.8c 視覺升級：合併、旗標關閉 | P9.8c #38；啟用依 `docs/planning/P9_8C_RELEASE_GATE.md`（D-03）。A1-P Preview 被 Vercel SSO 擋住（D-04）。P9 文件 #17、#19 已於 2026-12-10 合併 |
| 課程導覽與 Sidebar | 部署 | `a8f5917`（2026-11-12）；R6 區域概覽 |
| 互動實驗引擎 | 部署：program-code、python-code、sql 系列、network-protocol、terminal E1–E41（E41 `cloud`，#159）、web-code W1–W18d、devops-explorer D1–D6、llm-explorer、case-analysis CA1–CA10、model-diagram MD1–MD2（MIS04、MIS08 也已用 BPMN，#162） | 缺：ML data-explorer、DL 訓練曲線、AG agent trace、UX 能力、CA4–CA6、CA11、MD3–MD6、E42／E43 |
| 學習進度與解鎖 | 部署 | 先修＝編號順序（`curriculum-queue.ts` 的規則）；完成狀態存在瀏覽器 |
| 試煉與 Exam Engine | 骨架＋互動，**Production 未啟用**（`LOGIC_ISLAND_TRIALS=1` 才建置；Production `/trials` 404） | main 上 53 題可作答；5 個考試（APCS、MOEX、銀行 IT、iPAS AIAP、CCAR-F）皆 `planned` |
| 題庫發布與模擬考 | 部分在分支上 | 結構檢查、免費練習、自動發布工具在 `origin/trials/mvp`（`8c36677`，未合併，D-05）。私有題庫只在 `../logic-island-private/question-bank` |
| 島民與在線人口 | Draft PR #44（旗標關） | D-06 |
| 行動裝置相容性 | 驗證：Chromium 手機寬度 E2E；課程頁的控制項在 760 px 以下或觸控時至少 16 px（#163：341 堂、4,328 個控制項量測）；真機部分 | `docs/handoff/TESTING_STATUS.md`、`DEVICE_ACCEPTANCE.md`；#35 未合併（D-07） |
| 無障礙、效能與安全 | 部分：web-code 無障礙檢查、P8.5 效能熱修、試題洩漏掃描 | 無全站無障礙稽核；公開 Git 歷史洩漏掃描 2026-12-10 clean（BRANCH-INVENTORY §5） |
| CI/CD 與正式部署 | 部署：GitHub Actions `trials-ci`（`gates`）、Vercel main 自動部署 | §4。2026-12-10 有一次 runner 的 apt 來源問題讓 Chromium 安裝失敗（#160 第一次執行），重跑通過；若再出現要改 workflow，不靠重跑 |

## 4. Production 與 main

- Production：https://logic-island-psi.vercel.app（Vercel 專案 `vince115s-projects/logic-island`，main 自動部署）。
- 收斂期間的合併（2026-12-10～11，Coordinator 以 `--match-head-commit` 合併，每個 PR 都先同步前一個 main 並在新 head 上 gates 通過）：

| PR | 內容 | 課數 | 合併後 main | main 的 gates | Vercel | Production 驗收（由負責 Session） |
|---|---|---|---|---|---|---|
| #157 | case-analysis 375 px 的 settle 等待（測試） | 324 | `acc9b3f` | success | success | — |
| #158 | MIS-4b：MIS10–MIS14 | 329 | `232be98` | success | success | 通過（1280／375 px） |
| #159 | CLD-2：E41 `cloud`、CLD03–CLD05 | 332 | `0b29645` | cancelled（被下一次推送的 concurrency 取消；PR head 的 gates 通過） | success | 通過 |
| #154 | SA07（MD2 流程模型） | 333 | `1045150` | success | success | 通過（40/40） |
| #160 | DSY-1：DSY01–DSY03，第 25 座島 | 336 | `2bdebe5` | success | success | 通過（10/10） |
| #161 | CLD-3a：CLD06、CLD07 | 338 | `14948f3` | success | success | 通過 |
| #162 | MIS-BPMN：MIS04、MIS08 升為 1.1.0 | 338 | `a0bca32` | success | success | 通過 |
| #163 | 課程頁手機控制項 16 px 下限 | 338 | `3793a66` | success | success | 通過（8/8） |
| #164 | DSY-2：DSY04–DSY06 | 341 | `d4e0a12` | 見本次 PR 描述 | success | 14/16：DSY06 兩個固定範例頁連結了不存在的 `style.css`，被 frame 的 CSP 擋下而在 console 留下 2 個錯誤（畫面與檢查正確）；修正為 FIX-DSY06 |

- 2026-12-11 探測：`/`、`/curriculum`、`/regions/cs`、`/regions/ai`、`/regions/design`、`/regions/web`、`/regions/sys` 皆 200；`/trials` 404（旗標關，符合預期）。`d4e0a12` 的 gates 與 Vercel 狀態見本次治理 PR 的描述。

## 5. Claude Session 整理清單（2026-12-11）

Coordinator 不能封存其他 Session；「封存」列由使用者在側欄操作（D-10）。

| Session | 原始任務 | Branch／worktree／PR | 未完成工作 | 建議 |
|---|---|---|---|---|
| Logic Island 全域開發盤點與分支治理（`local_b5d7bb82`） | 全域盤點、整合、治理 | `governance/*`；#153、本次 PR | 持續 | **保留：唯一 Coordinator** |
| Logic Island 全域開發盤點與分支治理（`local_e5098c97`，同名） | 同上（2026-12-10 開始；盤點期間合併了數個 PR） | 備份 `20261210-coordinator-unpushed` | 已交接給 `local_b5d7bb82` | **封存**（避免兩個同名 Coordinator） |
| 多群島學習架構 v2 規劃（`local_69365bc6`） | 課程主 Session：DSY、整合協定、16 px 修正 | #160、#163、#164 已合併；worktree `dsy` 已移除 | FIX-DSY06；DSY-3 暫停 | 保留 |
| 多群島學習架構 v2 規劃 (fork)（`local_b8da6c79`） | CLD | #159、#161 已合併；`logic-island-cn0` 已移除 | CLD-3b 以後暫停 | 暫停（保留到 CLD 排程） |
| MD2 flow engine, then SA07…（`local_9e4c6903`） | MD2、SA07、BPMN 加強、UX-1 | #154、#162 已合併；`origin/wip/ux-1`（`eefd740`） | UX-1 暫停 | 暫停（保留到 ENG-MD3／UX 排程） |
| CA10 and warehouse dataset…（`local_90a14a84`） | CA10、MIS-4b | #158 已合併；worktree `mis4` 已移除 | 無 | **封存** |
| 五區域架構擴展（`local_50a6afa2`） | SYS 區域、P6 | #7 | #7 待決（D-07） | 使用者看過後封存 |
| Fix P9 phone layout（`local_19d0bcaf`） | P9 手機版面 | app worktree `frosty-driscoll-74c96c`，#35 | D-07 | 暫停 |
| 多區域 3D 世界架構（`local_1a4ec68a`） | P8／P9 世界 | #17 已合併 | 旗標啟用待 D-03 | 暫停 |
| 訪客在線人口系統（`local_d2e793ca`） | 在線人口 | `logic-island-presence`，#44 Draft | D-06 | 暫停 |
| 共用試煉系統架構評估（`local_3282c47f`） | 試煉 | `origin/trials/mvp` | D-05 | 暫停 |
| P9 架構與製作規格盤點（`local_4aab3705`） | P9 S0 | #19 已合併 | 無 | **封存** |
| 五區域架構擴展 (fork)（`local_5b459d1b`） | P9.8c 基準 | #43 已合併 | 無 | **封存** |
| 自主課程補完（`local_8b782ae7`） | 早期課程批次 | #84 已合併 | 無 | **封存** |
| logic-island-p8 工作目錄清理（`local_bc44a495`） | worktree 清理 | #67 已合併 | 無 | **封存** |
| Git Worktree 審計與整合（`local_fcbc72be`） | worktree 規範 | #45 已合併 | 無 | **封存** |
| 導覽系統與 Sidebar 改版（`local_a97681fd`） | Sidebar | `a8f5917` 已在 main | 無 | **封存** |
| 考題系統 localhost 檢查（`local_a67801e5`） | 本機檢查 | — | 無 | **封存** |
| 專案更名（`local_6ee9d464`） | 更名 | — | 無 | **封存** |
