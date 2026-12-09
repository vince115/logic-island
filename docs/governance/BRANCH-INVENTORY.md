# 分支、PR 與 Worktree 盤點（BRANCH-INVENTORY）

> 更新日期：2026-12-09（Asia/Taipei）｜驗證基準：`origin/main` `aea99f0`｜資訊來源：`git fetch --prune`、`git cherry origin/main <branch>`（patch 等價）、`git merge-base --is-ancestor`、已合併 PR 的 `headRefOid`、檔案內容比對、`gh pr view`（mergeable、checks）、`git wt list`。
>
> 判定規則：落後 main **不等於**無效。分支只有在下列任一成立時才算已整合：(1) 是 `origin/main` 的祖先；(2) `git cherry` 沒有 `+`（每個 commit 都有等價 patch 在 main）；(3) 對應的 PR 已合併且分支 HEAD 是 PR head 的祖先；(4) 由已合併 PR 的標題與檔案內容逐一確認被取代。其餘一律保留。

## 1. 總數

| 類別 | 本機 | 遠端 |
|---|---|---|
| 全部（不含 main） | 175 | 159 |
| A 已合併（規則 1–2） | 140 | 139 |
| 其他（下表逐一列出） | 35 | 18 |

重現：`git for-each-ref refs/heads` 逐一跑 `git merge-base --is-ancestor <b> origin/main` 與 `git cherry origin/main <b> | grep -c '^+'`。

## 2. 分類（A–G）

### A. 已合併，可安全清理（但依規範暫不刪除）

本機 140、遠端 139 個分支是 `origin/main` 的祖先或 patch 等價。[WORKTREE_LIFECYCLE](../handoff/WORKTREE_LIFECYCLE.md) §4 規定「不刪除已合併的 branch 或 tag；歷史保留」，所以本次**不刪除**；是否批次刪除列為 [DECISION-REGISTER](DECISION-REGISTER.md) D-02。

### B. 已完成、CI 通過、可直接整合

| 分支 | PR | 狀態 | 負責 | 備註 |
|---|---|---|---|---|
| `test/derived-counts` | #150 | MERGEABLE／CLEAN，gates ✓，Vercel ✓ | 課程主 Session（worktree `web`） | 只改測試；依整合協定由負責的工作流合併 |
| `p9/world-visual-upgrade-proposal` | #17 | CLEAN，gates ✓ | 「多區域 3D 世界架構」Session（11-22 起閒置） | 純文件（提案），停滯 20 天，D-07 |
| `p9/s0-island-visual-standard` | #19 | CLEAN，gates ✓ | 「P9 架構與製作規格盤點」Session（11-19 起閒置） | 純文件；worktree `p9-s0`；主目錄有一份未追蹤的同名檔，D-07 |

### C. 已完成或接近完成，需要同步 main 或解衝突

| 分支 | PR | 狀態 | 負責 |
|---|---|---|---|
| `mis/4a-ca10` | #143 | MERGEABLE／UNSTABLE（gates 執行中） | `ca10-mis4` Session |
| `md2/flow-engine` | #144 | MERGEABLE／UNSTABLE（gates 執行中），worktree `md2` IN USE | `md2-engine` Session |
| `dsy/w18d-token-controls` | #152 | MERGEABLE／UNSTABLE（gates 執行中） | 「多群島學習架構 v2」Session（執行中） |
| `p6/release-record` | #7 | CONFLICTING（文件 3 檔） | 「五區域架構擴展」Session |
| `p9/phone-layout-fix` | #35 | CONFLICTING（17 檔，含程式） | 「Fix P9 phone layout」Session（app worktree，IN USE） |

### D. 尚未完成但有價值（保留）

| 分支 | 位置 | 內容 | 推送 |
|---|---|---|---|
| `mis/4b-batch` | worktree `mis4` | MIS10–MIS14（batch 81），基於 #143 | **僅本機** |
| `dsy/1-batch` | worktree `dsy`（3 個未提交檔） | DSY01–DSY03（batch 80），基於 #150 | **僅本機** |
| `cld/0-registration` | `logic-island-cn0`（legacy 位置，1 個未追蹤檔） | CLD 註冊、CLD02、batch 82 報告 | **僅本機**；負責 Session UNKNOWN（記憶中 CLD 屬 AI 工作流） |
| `presence/visitor-population` | `logic-island-presence`（legacy） | 訪客在線人口，Draft #44，衝突 | 已推送；D-06 |
| `trials/practice-structural` ＝ `origin/trials/mvp` | — | 結構檢查、免費練習、自動發布工具（21 檔），**main 上沒有** | 已推送；D-05 |
| `p8/a1p-preview-acceptance`、`preview/a1p-world` | — | A1-P Preview 驗收紀錄（BLOCKED by Vercel SSO）、觸發部署用的空 commit | 已推送；D-04 |

### E. 已被取代（SUPERSEDED，可封存）

| 分支 | 取代它的整合 | 證據 |
|---|---|---|
| `web/1-wip`…`web/5-wip`（本機） | PR #72、#74、#75、#76、#77（WEB-1～WEB-5） | WIP 檢查點；WEB 15/15 已發布 |
| `devops/d5-d6`（本機） | PR #102（KUB-4） | 31 檔中 25 檔與 main 相同，其餘是之後的演進 |
| `origin/wip/w18b-keyword-control` | PR #116 | commit 訊息「checkpoint, NOT for merge」 |
| `origin/wip/ca7-derived-quality-charts` | PR #119（MIS-3a） | 同上 |
| `p9/1-visual-prototype`（PR #18 已關閉）、`p9/1c-camera-flight`、`p9/7-shared-canvas-proto` | P9.8a–P9.8c（#29、#32、#38） | P9.7 僅評估；共用 canvas 以 P9.8c 實作。P9.7 可行性報告 `P9_7_SINGLE_CANVAS_FEASIBILITY.md` 不在 main（D-07 一併決定是否保存） |

### F. 含未提交、未推送或需要保護的工作

- 主工作目錄 `logic-island`：分支 `nav/unified-sidebar`（2026-11-12，舊歷史），12 個未提交／未追蹤檔。其中 `CLAUDE.md`、`WORKTREE_LIFECYCLE.md` 與 main 相同；`src/*` 的 6 個檔修改時間是 2026-11-02，與 main 不同。已存成 patch（不動工作目錄）。D-01。
- 21 個有未推送 commit 的本機分支：已打包成 Git bundle（同一備份目錄的 `unpushed-local-branches.bundle`，含 SHA-256）。
- `dsy`、`logic-island-cn0` 的未提交檔：屬執行中的 Session，未碰。

### G. 高風險，需要人工決策

- **T.3J 公開快照之前的舊歷史分支（僅本機，不得推送）**：`nav/unified-sidebar`、`trials/mvp`（本機版本，`f241639`，與 `origin/trials/mvp` 不同）、`t3j/private-split`、`backup/trials-mvp-0b01365`、`m3/regional-layout-ring`、`m3/glb-preproduction`、`m3/llm-glb-prototype`、`m3/mobile-contextual-labels`、`m3/runtime-integration-preflight`、`m3/db-llm-runtime-integration`、`m3/mobile-marker-occlusion-fix`、`phase-d/basics-glb`（本機領先遠端 57）。它們和 main 只共用 2026-10-29 的前三個 commit；`nav/unified-sidebar`、`trials/mvp`、`backup/*` 有 17 個試題批次檔（main 只有 2 個），推定含**未發布試題**。repository 是 PUBLIC：任何推送都是洩漏。M3 的 GLB 原型是否保留為參考屬 D-08。
- `origin/phase-d/basics-glb`（遠端，舊歷史，41 個 commit）：樹中沒有試題檔；M3.1 原型，D-08。

## 3. Open PR（9）

| PR | 分支 | 狀態 | 建議 |
|---|---|---|---|
| #152 | `dsy/w18d-token-controls` | gates 執行中 | 負責 Session 合併 |
| #150 | `test/derived-counts` | CLEAN ✓ | 負責 Session 先合併（`dsy/1-batch` 依賴它） |
| #144 | `md2/flow-engine` | gates 執行中 | 依整合協定，#150 之後同步再合併 |
| #143 | `mis/4a-ca10` | gates 執行中 | 同上；之後 `mis/4b-batch` 推送開 PR |
| #44（Draft） | `presence/visitor-population` | 衝突 | 等 D-06 |
| #35 | `p9/phone-layout-fix` | 衝突 | D-07：重做或關閉 |
| #19、#17 | P9 文件 | CLEAN ✓ | D-07：合併為歷史紀錄或關閉 |
| #7 | `p6/release-record` | 衝突 | D-07 |

## 4. Worktree（10）

| 目錄 | 分支 | 狀態 | 七項清理條件 |
|---|---|---|---|
| `logic-island`（主） | `nav/unified-sidebar` | 12 未提交 | 主目錄，不清理 |
| `.worktrees/logic-island/dsy` | `dsy/1-batch` | 3 未提交、未推送 | 不符（2、3、4） |
| `.worktrees/logic-island/m3-ring` | `m3/mobile-marker-occlusion-fix` | 乾淨、未推送、舊歷史 | 不符（2、4） |
| `.worktrees/logic-island/md2` | `md2/flow-engine` | IN USE | 不符（2、6） |
| `.worktrees/logic-island/mis4` | `mis/4b-batch` | 未推送 | 不符（2、4） |
| `.worktrees/logic-island/p9-s0` | `p9/s0-island-visual-standard` | 乾淨，PR #19 未合併 | 不符（2） |
| `.worktrees/logic-island/web` | `test/derived-counts` | 乾淨，PR #150 未合併 | 不符（2） |
| `logic-island-cn0`（legacy） | `cld/0-registration` | 1 未追蹤、未推送 | 不符（2、3、4）；待遷移 |
| `logic-island-presence`（legacy） | `presence/visitor-population` | 乾淨，PR #44 未合併 | 不符（2）；待遷移 |
| `.claude/worktrees/frosty-driscoll-74c96c`（app） | `p9/phone-layout-fix` | IN USE | 由 App 管理 |

活躍 worktree 8 個，超過規範的 3 個。#150、#143、#144、#152 合併後，`web`、`md2` 可依七項條件由各自的 Session 清理；#17、#19 決定後 `p9-s0` 可清理。
