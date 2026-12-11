# 統一開發佇列（DEVELOPMENT-QUEUE）

> 更新日期：2026-12-11（Asia/Taipei）｜驗證基準：`origin/main` `2e30f8b`｜維護者：Project Coordinator｜資訊來源：BRANCH-INVENTORY、`gh pr list`、AUTONOMOUS_CURRICULUM_PROGRESS（`--check` 通過）、各開發 Session 的回報訊息。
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

## 2. 進行中（使用者 2026-12-11 批准 D-12、D-09；最多三條）

| Task ID | 區域／模組 | 優先 | 內容 | 依賴 | 負責 Session | Branch | 完成條件 | 狀態 |
|---|---|---|---|---|---|---|---|---|
| DSY-3 | Design／DSY | P1 | DSY07–DSY10（+4 → 345）。同一條線的下一批 DSY-4：DSY11、DSY12（+2，全島完成），等 v2 確認沒有新的引擎依賴 | DSY07、DSY08、DSY10 可撰寫；DSY09 需 DSY08（同批） | v2（`local_69365bc6`） | `dsy/3-batch` | 課程可完整互動、gates、frame console 掃描、Production 驗收 | 進行中 |
| ENG-MD3 | CS／Interactive Engines | P1 | 能力與課程依賴矩陣；MD3、MD4、MD5、MD6 分段交付（課數 +0） | MD2（已合併） | md2-engine（`local_9e4c6903`） | `sa/md3-engine`（一次一個 PR） | 每段 gates 通過；矩陣列出 SA08–SA20 與 UX-1 的實際依賴 | 進行中 |
| ENG-ML0 | AI／Interactive Engines | P1 | ML 島教學規格、ML01–ML25 依賴盤點、引擎可行性探針、Python 執行方式評估、下游可重用矩陣（課數 +0） | D-09（已批准） | v2 fork（`local_b8da6c79`） | `ml/0-capability` | `docs/curriculum/ML0_MACHINE_LEARNING_CAPABILITY.md`；探針不進 Production 套件、不加付費或後端依賴 | 進行中 |

**引擎完成不等於課程解鎖或完成**：課程只有在自己的先修、引擎、內容、測試與 Production 驗收都完成後才計入已發布。

治理任務（Coordinator，不佔功能線）：

| Task ID | 內容 | 狀態 |
|---|---|---|
| GOV-01 | Main Branch Protection & CI Enforcement：盤點、`gates` 失敗封閉與負向測試、Ruleset 方案（[BRANCH_PROTECTION_PROPOSAL](../exam-system/governance/BRANCH_PROTECTION_PROPOSAL.md) §2–§3.1） | CI 防護隨本 PR 完成；Ruleset 等使用者確認（D-15） |

ENG-ML0 這條線的順序（使用者 2026-12-11）：規格 #168 → PY1（CI 的科學 Python 驗證，D-14）→ `data-explorer`（ME0）→ ML-1（ML01–ML04）→ 依引擎能力分批到 ML25；維持「編號即位置」。

### 2.1 能力與課程依賴（Coordinator 依 SA0、UX0 文件與課程登錄整理；ENG-MD3 的矩陣合併後以它為準）

| 課程 | 先修 | 缺的能力 | 能力備妥後還差什麼 |
|---|---|---|---|
| SA08、SA09 | SA05、PL01；SA09 另需 SA08 | MD3（類別）、MD4（循序） | 內容批次 SA-2 |
| SA10 | SA06 | MD5 | 內容批次 SA-3 |
| SA11、SA13 | SA08；SA13 另需 SA11 | MD3 | 同上 |
| SA12、SA15 | SA08；SA15 另需 SA12 | MD6（元件與 C4） | 同上 |
| SA14 | SA06 | MD5；CA4 對比已由 UI-3 實作 | 同上 |
| SA16 | SA05、F17 | 不需要 MD；CA5 為選用（†） | 內容批次 SA-4 |
| SA17 | SA02 | CA6（要徑、甘特圖、速度） | 同上 |
| SA18、SA19 | SA16、SA17；SA18 | 待矩陣確認 | 同上 |
| SA20 | SA15、SA16、SA19 | 以上全部 | 綜合專題 |
| UX01–UX04（UX-1） | 依序 | 待矩陣確認；草稿在 `wip/ux-1`（`eefd740`） | 開啟第 26 座島 |

## 3. 第二批佇列（任一主線完成、釋出名額且依賴就緒時啟動，不需再問）

| Task ID | 內容 | 開始條件 | 負責 |
|---|---|---|---|
| CLD-3b | 先確認 CLD08 命名，再做 E42 terraform、E43 tf-state、RTO 欄位與 CLD08–CLD15 | 名額 | v2 fork |
| SA-2 起 | SA08 之後的課程批次，依 §2.1 | 對應的 MD／CA 能力已合併 | md2-engine |
| UX-1 | UX01–UX04（第 26 座島） | 矩陣確認的引擎已合併 | md2-engine |
| ENG-CA11 | case-analysis CA11（portfolios），解鎖 MIS15–MIS20 的前置 | 名額 | 待指派 |
| ML-1 | ML01–ML04 | PY1 與 ME0 合併 | v2 fork |

等待使用者產品決定，不排入：PLAT-P9（D-03／D-04）、EXAM-1（D-05 的驗收條件）、PLAT-PRES（D-06 的驗收條件）、UI-TINT（D-13 時段配色，`wip/site-time-tint`）。

CI-APT（觀察中）：Chromium 安裝的 apt 錯誤若再出現，先修 workflow 的 apt 來源，不靠重跑。

## 4. 長期規則（使用者 2026-12-11）

- Coordinator 是唯一的全域治理與整合入口；同時最多**三條**活躍功能分支；每條對應一個 Task ID；不為每堂課建長期分支；不建立重複的 Fork Session。治理與修正既有缺陷的短分支不計入，但做完就合併。
- 開發 Session 完成後必須測試、commit、push、開 PR；Coordinator 依依賴順序確認 CI、合併、確認 Production，並在每次整合後更新治理文件與完成度、清理符合 D-02 的分支與 worktree。
- 不得為了提高完成率降低教學品質、互動驗證或安全要求。
- 每完成一個可獨立驗證的階段即 commit、push 並繼續；只有安全風險、資料遺失、權限或產品方向問題才停下。
- 回報順序：全站完成數與百分比 → 五大區域 → 使用者看得到的新增與改善 → 三條主線 → 各線下一步與依賴 → main／CI／Production → 需要使用者決定的事；Git 細節放附錄或治理文件。
