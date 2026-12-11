# 統一開發佇列（DEVELOPMENT-QUEUE）

> 更新日期：2026-12-12（Asia/Taipei）｜驗證基準：`origin/main` `6872868`｜維護者：Project Coordinator｜資訊來源：BRANCH-INVENTORY、`gh pr list`、AUTONOMOUS_CURRICULUM_PROGRESS（`--check` 通過）、各開發 Session 的回報訊息。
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
| ML-4 | AI／ML | P1 | ENG-ML4a＋ML11–ML13（+3 → 373，批次 98），`ml/7-decision-trees` | ML-3（#192，已合併） | v2 fork（`local_b8da6c79`） | 同步中；ML14 起等它合併後自動恢復 |
| ENG-MD6 | CS／SA | P1 | 架構圖與 C4 引擎，解鎖 SA12–SA16；同一個 PR 修 `model-diagram.spec.ts` 的跨瀏覽器輸入 | MD5（#187，已合併） | md2-engine（`local_9e4c6903`） | 進行中。優先：SA09 文字溢出的調查 |
| FIX-SELECT | Platform | P1 | WebKit 上 `select` 的 `min-height` 不生效（2,753 個中 2,651 個太矮，97 堂，最低 20 px） | — | v2（`local_69365bc6`） | 測試中，`fix/select-height` |

UX 線之後的順序：MD6 合併 → **FIX-HYDRATION**（頁面載入完成前停用練習與測驗的控制項；逾時訊息；見 [TEST-COVERAGE](TEST-COVERAGE.md) §4）→ **ENG-MD7**（資訊架構樹；使用者 2026-12-12 批准精簡規格，不做同層排序、拖放畫布、通用樹狀元件）→ UX10–UX15。SA 線：MD6 → SA-4（SA12–SA16，批次 99）→ CA6 → SA17–SA20。

**DSY 已結案**（2026-12-12）：12／12 在正式站驗收通過，分支與 worktree 已清理。

**引擎完成不等於課程解鎖或完成**：課程只有在自己的先修、引擎、內容、測試與 Production 驗收都完成後才計入已發布。

治理任務（Coordinator，不佔功能線）：

| Task ID | 內容 | 狀態 |
|---|---|---|
| GOV-01 | Main Branch Protection & CI Enforcement（[BRANCH_PROTECTION_PROPOSAL](../exam-system/governance/BRANCH_PROTECTION_PROPOSAL.md)） | **完成**（2026-12-11）：#169 合併、`main-protection` 啟用並驗收、#170 正常整合 |
| GOV-CI-01 | CI 效能（PROJECT-STATUS §6） | **完成**（#190）；持續收集數據 |
| GOV-CI-02 | main 更新後執行完整瀏覽器測試；測試覆蓋矩陣 | **完成**（#191）；處置規則見 TEST-COVERAGE §3 |
| FIX-MATRIX | 矩陣練習在作答前或第一次檢查就透露答案：盤點 12 堂，9 堂要修。改 `checkMatrix` 的訊息（不寫出空白格的位置）、改寫 7 堂的規則文字、加防回歸測試；通過與否的判定不變。分支 `fix/matrix-feedback`（v2） | **完成**（#186）；排序練習的同類問題 FIX-ORDER 也已完成（#189） |

ML 這條線的順序（使用者 2026-12-11）：規格 #168 → PY1（CI 的科學 Python 驗證，D-14）→ `data-explorer`（ME0）→ ML-1（ML01–ML04）→ 依引擎能力分批到 ML25；維持「編號即位置」。

### 2.1 能力與課程依賴（ENG-MD3 的矩陣：`docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md` §20）

| 能力合併後 | 變成可以撰寫 | 累計（SA08–SA20） |
|---|---|---|
| MD3（#172，已合併） | SA08 | 1／13 |
| MD4（#181，已合併） | SA09 | 2／13 |
| MD5（#187，已合併） | SA10、SA11 | 4／13 |
| MD6 | SA12–SA16 | 9／13 |
| CA6 | SA17–SA20 | 13／13 |

- 編號即位置：SA11、SA13、SA16 本身不缺能力，仍要等前一課。CA5 是選用（SA16 的 †），不擋發布。
- MD3–MD6 全部完成**只打開 9 堂**；SA17 起還要 CA6，所以新增 ENG-CA6（§3）。
- UX-1（UX01–UX04）需要的 CA1、CA2、MD1、MD2 都已在 main，**不等 ENG-MD3**，只等名額。UX10、UX15 需要 MD7（§2）。

## 3. 第二批佇列（任一主線完成、釋出名額且依賴就緒時啟動，不需再問）

| Task ID | 內容 | 開始條件 | 負責 |
|---|---|---|---|
| CLD-3b（UX 島 15 堂結案後優先評估；現在不建分支） | 先確認 CLD08 命名，再做 E42 terraform、E43 tf-state、RTO 欄位與 CLD08–CLD15 | 名額 | v2 fork |
| SA-3 起 | SA10 之後的課程批次，依 §2.1 | 對應的 MD／CA 能力已合併 | md2-engine |
| ENG-CA6 | case-analysis CA6（要徑、浮時、Sprint 時程），解鎖 SA17–SA20 | 名額；最晚在 SA16 發布前 | 待指派 |
| ENG-CA11 | case-analysis CA11（portfolios），解鎖 MIS15–MIS20 的前置 | 名額 | 待指派 |
| ML-5 起 | ML14–ML25 依引擎能力分批 | ML-4 合併 | v2 fork |

等待使用者產品決定，不排入：PLAT-P9（D-03／D-04）、EXAM-1（D-05 的驗收條件）、PLAT-PRES（D-06 的驗收條件）、UI-TINT（D-13 時段配色，`wip/site-time-tint`）。

CI-APT（觀察中）：Chromium 安裝的 apt 錯誤若再出現，先修 workflow 的 apt 來源，不靠重跑。

## 4. 長期規則（使用者 2026-12-11）

- **main 受 Ruleset 保護**（GOV-01）：一律經 PR、跟上 main、`gates` 通過才能合併；任何人都不 bypass。PR 等 Coordinator 通知輪到時才同步 main，避免重跑 CI。改 `.github/` 或 `scripts/ci/` 的 PR 由 Coordinator 先看 diff。
- Coordinator 是唯一的全域治理與整合入口；同時最多**三條**活躍功能分支；每條對應一個 Task ID；不為每堂課建長期分支；不建立重複的 Fork Session。治理與修正既有缺陷的短分支不計入，但做完就合併。
- 開發 Session 完成後必須測試、commit、push、開 PR；Coordinator 依依賴順序確認 CI、合併、確認 Production，並在每次整合後更新治理文件與完成度、清理符合 D-02 的分支與 worktree。
- 不得為了提高完成率降低教學品質、互動驗證或安全要求。
- 每完成一個可獨立驗證的階段即 commit、push 並繼續；只有安全風險、資料遺失、權限或產品方向問題才停下。
- 回報順序：全站完成數與百分比 → 五大區域 → 使用者看得到的新增與改善 → 三條主線 → 各線下一步與依賴 → main／CI／Production → 需要使用者決定的事；Git 細節放附錄或治理文件。
