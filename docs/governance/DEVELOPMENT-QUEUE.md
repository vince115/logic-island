# 統一開發佇列（DEVELOPMENT-QUEUE）

> 更新日期：2026-12-11（Asia/Taipei）｜驗證基準：`origin/main` `d4e0a12`｜維護者：Project Coordinator｜資訊來源：BRANCH-INVENTORY、`gh pr list`、AUTONOMOUS_CURRICULUM_PROGRESS（`--check` 通過）、各開發 Session 的回報訊息。
>
> 規則：所有工作從這裡取；沒有 Task ID 的工作先向 Coordinator 登記。開發 Session 負責實作、測試、push、開 PR；**合併由 Coordinator 依本表順序進行**（[WORKSTREAM_CHECKPOINTS](../handoff/WORKSTREAM_CHECKPOINTS.md)〈並行工作流的整合協定〉第 3 點：晚合併的先同步 main、重跑 gates）。收斂期間不新增課程島工作線與大型功能分支。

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
| FIX-DSY06 | Design／DSY | P0 | DSY06 固定範例頁不連結不存在的 `style.css`（CSP console 錯誤）；契約測試：HTML 連結 style.css 就要有 CSS 檔；全課 console 掃描 | CONV-164 | v2 | `fix/dsy06-style-link`（scratch，不建 worktree） | Production DSY06 無 console error | gates、契約測試、Production | 進行中 |
| GOV-1 | 治理 | P0 | 收斂紀錄、D-02 清理、治理文件更新 | CONV-164 | Coordinator | `governance/convergence-2026-12-10` | 本表、BRANCH-INVENTORY、DECISION-REGISTER、PROJECT-STATUS 更新 | gates、leak scan | 進行中 |

## 2. 下一階段（使用者決定排程後才開始）

| Task ID | 區域／模組 | 優先 | 內容 | 依賴 | 負責 | Branch／PR | 完成條件 | 驗證要求 | 狀態 |
|---|---|---|---|---|---|---|---|---|---|
| DSY-3 | Design／DSY | P1 | DSY07–DSY10（DSY10 先做 token 管線頁面的探針） | 能力已備妥 | v2 | 未開 | 已發布 +4 | gates、Production | 暫停（收斂） |
| CLD-3b | SYS／CLD | P1 | CLD08 起；先確認 CLD08 的命名，再做 E42 terraform、E43 tf-state、RTO 欄位 | CLD08 命名 | v2 fork | 未開 | CLD 能力狀態「已備妥」 | gates、Production | 暫停（收斂） |
| UX-1 | Design／UX | P1 | 開啟 UX 研究島：UX01–UX04（+4，第 26 座島） | SA07（已合併）；收斂解除 | md2-engine | `origin/wip/ux-1`（`eefd740`，未開 PR） | 已發布 +4 | gates、Production；登錄表與課數測試更新 | 暫停（新的課程島） |
| ENG-MD3 | CS／Interactive Engines | P1 | MD3–MD6（類別、循序、活動與狀態、元件與 C4）以解鎖 SA08–SA20 | — | md2-engine | 未開 | SA 能力狀態從「缺少」到「已備妥」 | gates | 待開始 |
| ENG-ML0 | AI／Interactive Engines | P1 | ML 島的 data-explorer 能力（固定資料集、瀏覽器內算指標）＋ ML01–ML05 | D-09（ML 教學方式） | 待指派（一個 Session） | 未開 | 能力文件、E2E；ML01–ML05 發布 | gates、Production 驗收、`--check` | 待開始 |
| ENG-CA11 | CS／MIS | P2 | case-analysis CA11（portfolios）以解鎖 MIS15–MIS20 | — | ca10-mis4 或待指派 | 未開 | MIS15 可撰寫 | gates | 待開始 |
| PLAT-P9 | Platform | P2 | P9 世界啟用與首頁切換 | D-03、D-04 | 待指派 | — | release gate 全過 | P9_8C_RELEASE_GATE | 暫停 |
| EXAM-1 | Exam Engine | P2 | 以 main 為基準重開 `origin/trials/mvp`（結構檢查、免費練習） | D-05 | 待指派 | `origin/trials/mvp` | PR、leak scan clean | gates、leak scan、私有題庫測試 | 暫停 |
| PLAT-PRES | Platform | P2 | 在線人口 #44 | D-06 | presence Session | #44 Draft | — | — | 暫停 |
| CI-APT | CI | P2 | 若 Chromium 安裝的 apt 錯誤再出現：workflow 先確認 Ubuntu 的 apt 來源 | 再次出現 | Coordinator 指派 | — | 不靠重跑 | gates | 觀察中 |

## 3. 同時活躍的功能分支

上限 5。目前：**1**（`fix/dsy06-style-link`，修正既有的課）。保留中的非活躍分支見 [BRANCH-INVENTORY](BRANCH-INVENTORY.md) §2。下一批建議同時啟動不超過 3 條：DSY-3、ENG-MD3、UX-1 或 ENG-ML0（依使用者決定）。
