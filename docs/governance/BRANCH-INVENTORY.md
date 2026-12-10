# 分支、PR 與 Worktree 盤點（BRANCH-INVENTORY）

> 更新日期：2026-12-11（Asia/Taipei）｜驗證基準：`origin/main` `d4e0a12`｜維護者：Project Coordinator｜資訊來源：`git fetch --prune`、`git cherry origin/main <branch>`（patch 等價）、`git merge-base --is-ancestor`、已合併 PR 的 head、檔案內容比對、`gh pr view`、`git wt list`、`leak-scan.ts --history --all`。
>
> 判定規則：落後 main **不等於**無效。分支只有在下列任一成立時才算已整合：(1) 是 `origin/main` 的祖先；(2) `git cherry` 沒有 `+`；(3) 對應 PR 已合併且分支 HEAD 是 PR head 的祖先；(4) 由已合併 PR 的標題與檔案內容逐一確認被取代。

## 1. 數量

| 項目 | 2026-12-09 盤點 | 2026-12-10 清理前 | 2026-12-11 收斂後 |
|---|---|---|---|
| 本機分支（不含 main） | 175 | 182 | 22 |
| 遠端分支（不含 main） | 159 | 165 | 11 |
| Worktree（含主目錄） | 10 | 9 | 5 |
| Open PR | 9 | 8＋新開 | 3（#7、#35、#44） |

## 2. 保留的分支與原因

本機 22、遠端 11（不含 main）。每一個都至少有一項不符合 D-02 的條件。

| 分支 | 本機／遠端 | 保留原因 | 後續 |
|---|---|---|---|
| §5 的 12 個舊歷史分支（含主目錄檢出的 `nav/unified-sidebar`、`trials/mvp`、`t3j/private-split`、`backup/trials-mvp-0b01365`、`m3/*` 7 個、`phase-d/basics-glb`） | 本機（`phase-d/basics-glb`、`trials/mvp` 另有同名遠端，內容不同，見 §5） | D-08 隔離；不批准刪除 | D-11 |
| `trials/practice-structural` | 本機 `8c36677`＝`origin/trials/mvp` | 以 main 為基準的試煉工作（結構檢查、免費練習），未合併，main 以外 2 個 commit | D-05、EXAM-1 |
| `dsy/2-batch` | 本機（worktree `dsy`） | 已合併（#164），worktree 仍在使用 | worktree 移除後依 D-02 刪除 |
| `p6/release-record` | 兩邊 | Open PR #7（P6/P7 發布紀錄） | D-07 |
| `p9/phone-layout-fix` | 兩邊（app worktree `frosty-driscoll-74c96c`） | Open PR #35 | D-07 |
| `presence/visitor-population` | 兩邊（`logic-island-presence`） | Draft PR #44 | D-06 |
| `p9/1-visual-prototype`、`p9/1c-camera-flight`、`p9/7-shared-canvas-proto` | 兩邊 | 原型與 P9.7 可行性報告（`P9_7_SINGLE_CANVAS_FEASIBILITY.md` 不在 main），main 以外 1～2 個 commit | D-07 |
| `p8/a1p-preview-acceptance`、`preview/a1p-world` | 兩邊 | A1-P Preview 驗收用，main 以外 2 個 commit | D-04 |
| `origin/wip/ux-1` | 遠端 `eefd740` | UX-1 的 checkpoint（未開 PR），收斂期間暫停 | DEVELOPMENT-QUEUE UX-1 |

## 3. D-02 清理紀錄（2026-12-10）

- 備份：`~/dev-hub/backups/logic-island/20261210-221638-d02-cleanup/`：`d02-deleted-refs.bundle`（301 個 ref）、`refs-to-delete.txt`、`all-refs-before.txt`、`deleted-local.txt`、`deleted-remote.txt`、`SHA256SUMS`。`git bundle verify` 通過，還原到空的 repository 後 301 個 ref、`git fsck` 0 錯誤。
- 條件：本機分支是 `origin/main` 的祖先或 patch 等價、沒有被任何 worktree 檢出；遠端分支同時是祖先且 patch 等價、不是任何 Open PR 的 head。另 8 個已被取代的 WIP（`web/1-wip`～`web/5-wip`→#72–#77、`devops/d5-d6`→#102、`origin/wip/w18b-keyword-control`→#116、`origin/wip/ca7-derived-quality-charts`→#119）也在 bundle 內後刪除。
- 方式：本機 `git update-ref -d refs/heads/<b> <預期 SHA>`；遠端 `git push --atomic --force-with-lease=refs/heads/<b>:<預期 SHA> origin :refs/heads/<b>`（分批 40 個）。沒有一個被跳過或與預期 SHA 不符。
- 結果：本機刪除 153（含 worktree 移除後的 `test/derived-counts`）、遠端刪除 150。
- Worktree：`.worktrees/logic-island/web`（`test/derived-counts`，#150 已合併）七項條件全過，以 `git wt remove web` 移除。
- 收斂期間的追加清理（同樣先 bundle 再 compare-and-delete，bundle 都在同一個目錄：`d02-batch2.bundle`～`d02-batch5.bundle`，`SHA256SUMS` 已重算並 `shasum -c` 全部 OK）：
  - #157、#158 合併後：`mis/4b-batch`、`test/case-375-settle`（本機與遠端）。
  - #154、#159、#160 合併後：`origin/cld/2-batch`、`origin/sa/2b-sa07`、`origin/dsy/1-batch`。
  - #161～#163 合併後：本機 `cld/2-batch`、`cld/3a-batch`、`dsy/1-batch`、`fix/phone-16px-controls`、`mis/bpmn-upgrade`、`sa/2b-sa07`；遠端 `cld/3a-batch`、`fix/phone-16px-controls`、`mis/bpmn-upgrade`。
  - #164 合併後：`origin/dsy/2-batch`。
  - 合計（12-10～12-11）：本機刪除 161、遠端刪除 159。
- Worktree：`md2`、`mis4`、`logic-island-cn0` 在各自的 PR 合併後由負責 Session 以 `git wt remove` 移除（七項條件）。`logic-island-cn0` 原有一個未追蹤的 `playwright.iso.config.ts`（測試設定），Coordinator 未另外備份；移除由該 Session 依七項條件判斷。
- 本機 `main` 已快轉到 `d4e0a12`（沒有檢出，`git fetch origin main:main`）。

## 4. Worktree

| Worktree | Branch | 狀態 | 建議 |
|---|---|---|---|
| 主目錄 `~/dev-hub/github/vince115/logic-island` | `nav/unified-sidebar`（D-08） | 12 個未提交檔（已備份 patch） | D-01 |
| `~/dev-hub/.worktrees/logic-island/dsy` | `dsy/2-batch`（已合併） | v2 Session 使用中 | 驗收後由 v2 以 `git wt remove dsy` 移除 |
| `~/dev-hub/.worktrees/logic-island/m3-ring` | `m3/mobile-marker-occlusion-fix`（D-08） | 隔離 | 保留（D-11） |
| `~/dev-hub/github/vince115/logic-island-presence`（舊位置） | `presence/visitor-population` | #44 Draft | Pending Migration；D-06 |
| `.claude/worktrees/frosty-driscoll-74c96c`（app worktree） | `p9/phone-layout-fix` | #35 | D-07 |

## 5. D-08 隔離清冊（不含題目、答案或任何題目文字）

T.3J 公開快照之前的舊歷史分支。它們與 main 只共用 2026-10-29 的前三個 commit。「試題批次檔」是 `src/content/trials/batches/` 下的檔案**數目**（main 上為 2）；多出來的推定含未發布試題。全部**只在本機**；repository 是 PUBLIC，任何推送都是洩漏。不批准刪除（D-11）。

| 分支 | 本機 HEAD | 最後 commit | 獨有 commit | 試題批次檔 | 同名遠端 ref | 離線備份 SHA 一致 |
|---|---|---|---|---|---|---|
| `nav/unified-sidebar`（主工作目錄目前檢出） | `0849c3f` | 2026-11-12 | 159 | 17 | 無 | 一致 |
| `trials/mvp` | `f241639` | 2026-11-12 | 158 | 17 | `origin/trials/mvp` 指向**不同**的 `8c36677`（以 main 為基準，D-05），不含舊歷史 | 一致 |
| `t3j/private-split` | `6668a64` | 2026-11-10 | 158 | 2 | 無 | 一致 |
| `backup/trials-mvp-0b01365` | `0b01365` | 2026-11-10 | 157 | 17 | 無 | 一致 |
| `m3/regional-layout-ring` | `c3f1ae1` | 2026-11-03 | 100 | 0 | 無 | 一致 |
| `m3/glb-preproduction` | `25f4f27` | 2026-11-04 | 104 | 0 | 無 | 一致 |
| `m3/llm-glb-prototype` | `1fc5fd1` | 2026-11-04 | 106 | 0 | 無 | 一致 |
| `m3/mobile-contextual-labels` | `db3a0aa` | 2026-11-04 | 105 | 0 | 無 | 一致 |
| `m3/runtime-integration-preflight` | `c1070ef` | 2026-11-05 | 107 | 0 | 無 | 一致 |
| `m3/db-llm-runtime-integration` | `ba314f4` | 2026-11-05 | 108 | 0 | 無 | 一致 |
| `m3/mobile-marker-occlusion-fix`（worktree `m3-ring`） | `47dc2c1` | 2026-11-05 | 109 | 0 | 無 | 一致 |
| `phase-d/basics-glb` | `caa8d92` | 2026-11-03 | 98 | 0 | `origin/phase-d/basics-glb` 是較舊的 `c316fe0`（41 個 commit，樹中沒有試題檔） | 一致 |

`m3/*` 的樹中沒有試題批次檔，但它們的歷史從同一段舊歷史分出，所以一起隔離。

### 備份與還原驗證（2026-12-10）

| 備份 | 內容 | 驗證 |
|---|---|---|
| `~/dev-hub/backups/logic-island/20261209-223150-main-checkout-dirty/` | 21 個未推送分支的 bundle（含上表 12 個）、主工作目錄未提交變更的 patch、未追蹤檔、`HEAD.txt`、`status.txt` | `shasum -c` 全部 OK；`git bundle verify` OK；還原到空的 repository 後 21 個 ref、`git fsck` 0 錯誤；上表 12 個分支的還原 SHA 與本機一致；patch 與目前的 `git diff HEAD` 位元組相同 |
| `~/dev-hub/backups/logic-island/20261210-coordinator-unpushed/` | 2026-12-10 新增的 12 個未推送分支 | `shasum -c` OK；verify OK；還原 12 個 ref、fsck 0 錯誤。之後 `dsy/1-batch`、`mis/bpmn-upgrade`、`sa/2b-sa07` 又有新 commit（已推送或由各 Session 持續工作） |

兩處都在同一顆磁碟（不是異地備份），含未發布試題：不搬進任何 worktree、不上傳。

### 公開 remote 洩漏檢查（2026-12-10）

把 `https://github.com/vince115/logic-island.git` 的全部 ref（`refs/heads/*` 166、`refs/pull/*` 165、tags；共 331）抓進隔離的 scratch repository，執行 `leak-scan.ts --history --all`（對私有題庫 380 題、19,806 個片段）：掃描 7,216 份文字（blob 與 commit 訊息），**0 hit**。結論：未發現既有洩漏。
