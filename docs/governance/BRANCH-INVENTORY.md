# 分支、PR 與 Worktree 盤點（BRANCH-INVENTORY）

> 更新日期：2026-12-17（Asia/Taipei）｜驗證基準：`origin/main` `97e6c246`（§3.1 為 2026-12-15 的兩輪例行清理，第二輪的基準是 `f872a836`；第三輪 2026-12-17，基準 `40ce9904`；其他節的數字是 2026-12-12 的）｜維護者：Project Coordinator｜資訊來源：`git fetch --prune`、`git cherry origin/main <branch>`（patch 等價）、`git merge-base --is-ancestor`、已合併 PR 的 head、檔案內容比對、`gh pr view`、`git wt list`、`leak-scan.ts --history --all`。
>
> 判定規則：落後 main **不等於**無效。分支只有在下列任一成立時才算已整合：(1) 是 `origin/main` 的祖先；(2) `git cherry` 沒有 `+`；(3) 對應 PR 已合併且分支 HEAD 是 PR head 的祖先；(4) 由已合併 PR 的標題與檔案內容逐一確認被取代。

## 1. 數量

| 項目 | 2026-12-09 盤點 | 2026-12-10 清理前 | 2026-12-11 收斂後 | 2026-12-12 里程碑 |
|---|---|---|---|---|
| 本機分支（不含 main） | 175 | 182 | 21 | 27 |
| 遠端分支（不含 main） | 159 | 165 | 11 | 12 |
| Worktree（含主目錄） | 10 | 9 | 4 | 7 |
| Open PR | 9 | 8＋新開 | 3（#7、#35、#44） | 3（同左；治理 PR 另計） |

2026-12-12 比收斂後多出的本機 6 個都在使用中：`fix/focus`（worktree `dsy`）、`mis/5-capstone`（`mis4`）、`ml/13-metrics`（#208，已合併待清理）、`ml/14-cross-validation`、`ml/15-imbalance`（`ml0`）、`sa/md7-sitemap`（遠端也有；MD7 的 3 個 commit，等 UX 線取用）。遠端多的就是 `sa/md7-sitemap`。

### 1.1 對帳（2026-12-11，逐一比對清理前的 ref 清單、刪除紀錄與目前的 ref）

| | 清理前（2026-12-10） | ＋期間新建 | −刪除 | ＝收斂後 |
|---|---|---|---|---|
| 本機 | 182 | 1（`fix/phone-16px-controls`） | 162 | 21 |
| 遠端 | 165 | 7（`cld/3a-batch`、`dsy/2-batch`、`fix/dsy06-style-link`、`fix/phone-16px-controls`、`governance/convergence-2026-12-10`、`mis/bpmn-upgrade`、`wip/ux-1`） | 161 | 11 |

- 沒有重複計算，也沒有未記錄的刪除。數字落差來自兩處：刪除數包含期間新建又合併的分支；#165、#166 合併後又刪了 2 個遠端分支（原記 159）。
- 本機 21 個的分類是 **12**（D-08）＋**1**（`trials/practice-structural`）＋**8**（待決策：`p6/release-record`、`p9/phone-layout-fix`、`presence/visitor-population`、`p9/1-visual-prototype`、`p9/1c-camera-flight`、`p9/7-shared-canvas-proto`、`p8/a1p-preview-acceptance`、`preview/a1p-world`）。先前回報寫成 12＋1＋9，是把只在遠端的 `wip/ux-1` 也算進本機。
- 2026-12-11 之後新增：遠端 `wip/site-time-tint`（§4 的保留分支）與三條主線的分支（DEVELOPMENT-QUEUE §2）。

## 2. 保留的分支與原因

本機 21、遠端 11（不含 main）。每一個都至少有一項不符合 D-02 的條件。

| 分支 | 本機／遠端 | 保留原因 | 後續 |
|---|---|---|---|
| §5 的 12 個舊歷史分支（`nav/unified-sidebar`、`trials/mvp`、`t3j/private-split`、`backup/trials-mvp-0b01365`、`m3/*` 7 個、`phase-d/basics-glb`） | 本機（`phase-d/basics-glb`、`trials/mvp` 另有同名遠端，內容不同，見 §5） | D-08 隔離；不批准刪除 | D-11 |
| `trials/practice-structural` | 本機 `8c36677`＝`origin/trials/mvp` | 以 main 為基準的試煉工作（結構檢查、免費練習），未合併，main 以外 2 個 commit | D-05、EXAM-1 |
| `p6/release-record` | 兩邊 | Open PR #7（P6/P7 發布紀錄） | D-07 |
| `p9/phone-layout-fix` | 兩邊（app worktree `frosty-driscoll-74c96c`） | Open PR #35 | D-07 |
| `presence/visitor-population` | 兩邊（`logic-island-presence`） | Draft PR #44 | D-06 |
| `p9/1-visual-prototype`、`p9/1c-camera-flight`、`p9/7-shared-canvas-proto` | 兩邊 | 原型與 P9.7 可行性報告（`P9_7_SINGLE_CANVAS_FEASIBILITY.md` 不在 main），main 以外 1～2 個 commit | D-07 |
| `p8/a1p-preview-acceptance`、`preview/a1p-world` | 兩邊 | A1-P Preview 驗收用，main 以外 2 個 commit | D-04 |
| `origin/wip/site-time-tint` | 遠端 `d4f0751` | 主目錄找回的「時段配色」（5 個樣式與設定檔，未測試、未開 PR） | D-13 |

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
  - #164 合併後：`origin/dsy/2-batch`；`dsy` worktree 移除後本機 `dsy/2-batch`（`d02-batch6.bundle`）。
  - #165～#168 合併後：見 `deleted-*.txt`；其中 `ml/0-capability`（兩邊）、`origin/governance/2026-12-11-next-phase` 在 `d02-batch7.bundle`。
  - GOV-01 的拋棄式分支 `origin/drill/ruleset-target`、`origin/drill/rs-{pass,fail,slow,behind}`（`d02-batch8.bundle`；#173 合併到拋棄式分支，#174～#176 關閉，都沒有進 main）。
  - #169、#170 合併後在 `d02-batch9.bundle`；#171、#172、#177、#179～#181 合併後在 `d02-batch10.bundle`（`dsy/3-batch`、`dsy/4-batch`、`sa/md3-engine`、`sa/md4-engine`、`ml/1b-python-env`、`ml/2-batch-1`、`drill/py1-ml-python`）。
  - #178～#187 合併後在 `d02-batch11.bundle`～`d02-batch13.bundle`；#189、#190 合併後在 `d02-batch14.bundle`；#191～#196、#198 的在 `d02-batch15.bundle`；#197、#199～#207 的在 `d02-batch16.bundle`（本機 8、遠端 10）；`fix/select-height`（#195，patch 等價）在 `d02-batch17.bundle`；#208～#211 的在 `d02-batch18.bundle`（本機 3：`ml/13-metrics`、`ml/14-cross-validation`、`fix/focus`；遠端 4：同三個與 `governance/2026-12-12-milestone-75`）。
  - `origin/wip/ux-1`（`eefd740`）：課程內容已由 #183、#189 取代，唯一沒進 main 的 `tests/ux-writer-check.test.ts` 是註明不要合併的暫時檢查，同樣的驗證已在 `tests/curriculum.test.ts`；備份 `wip-ux-1.bundle` 後刪除（2026-12-12）。
  - 拋棄式分支 `origin/drill/gates-five`（GOV-CI-01 演練）：沒有 PR，演練後刪除。
  - 合計到 #164 為止：本機刪除 162、遠端刪除 159；之後以 `deleted-*.txt` 為準。
- Worktree：`md2`、`mis4`、`logic-island-cn0`、`dsy` 在各自的 PR 合併後由負責 Session 以 `git wt remove` 移除（七項條件）。`logic-island-cn0` 移除前唯一的未追蹤檔 `playwright.iso.config.ts`：**已確認是可重建的暫時測試設定**（檔頭註明 scratch、用後刪除；與該 Session 的隔離測試副本位元組相同），而且移除前已由該 Session 另存；Coordinator 再備份到 `20261211-main-checkout-restore/cn0/`。不是治理例外。
- 本機 `main` 已快轉到 `d4e0a12`（沒有檢出，`git fetch origin main:main`）。

### 3.1 例行清理（2026-12-15，D-02）

依使用者 2026-12-15 指示，安全的分支清理改為例行治理：每次里程碑結案，或已合併的遠端分支超過 10 個時，由 Coordinator 做一次，不再累積。

| 項目 | 清理前 | 清理後 |
|---|---|---|
| 本機分支 | 60 | 31 |
| 遠端分支（`origin`，不含 HEAD） | 49 | 15 |

- **刪除條件**（每一個都要成立）：commit 是 `origin/main` 的祖先（只用 ancestry，這一輪不處理 patch 等價）；不是任何 worktree 的 checkout；不是開著的 PR 的 head；不在 D-08 隔離清冊；不是 main。分支名稱相似不算理由。
- **備份**：`~/dev-hub/backups/logic-island/20261215-d02-routine/merged-branches.bundle`（63 個 ref，55 MB）。`git bundle verify` 通過；還原到空的 repository 後 fsck 0 錯誤，63 個 ref 的 SHA 與刪除前逐一相同；`SHA256SUMS` 通過。刪除清單與 SHA：同資料夾的 `remote-deleted.txt`、`local-deleted.txt`。這些分支都已在公開的 main 裡，備份不含未發布試題；只放在本機，不上傳。
- **刪除方式**：遠端以 `--force-with-lease=<分支>:<SHA>` 刪除，SHA 不符就不刪；本機用 `git branch -d`。刪除 34 個遠端、29 個本機分支。沒有 force push，也沒有改寫歷史。
- **保留的遠端分支（15）**：
  - 開著的 PR：`governance/2026-12-15-420`（#241）、`presence/visitor-population`（#44，D-06）、`p9/phone-layout-fix`（#35，D-07）、`p6/release-record`（#7，D-07）。
  - D-08 與 D-05：`trials/mvp`、`phase-d/basics-glb`。
  - 未併入 main：`p8/a1p-preview-acceptance`、`preview/a1p-world`（D-04）；`p9/1-visual-prototype`、`p9/1c-camera-flight`、`p9/7-shared-canvas-proto`（D-03、D-07）；`wip/site-time-tint`（D-13）；`dl/0-inventory`、`sa/md7-sitemap`（有未併入的 commit，下一輪逐一判定是否 patch 等價）。
  - `main`。
- **保留的本機分支（31）**：上面那些，加上 D-08 隔離清冊的 12 個本機分支（其中 `m3/mobile-marker-occlusion-fix` 是 worktree `m3-ring`）；7 個 worktree 的 checkout（`fix/narrow-200`、`fix/preview-heights`、`gen/5-video-speech-audio`、`governance/2026-12-15-420`、`infra/deploy-result`、`p9/phone-layout-fix`、`presence/visitor-population`）；以及 ML 線的本機分支 `dl/1-foundations`（不推送）、`gen/6-music-audio`，和 `trials/practice-structural`（D-05）。這些都沒有動。
- **Worktree**：沒有移除任何 worktree，也沒有動其他 Session 的工作目錄。`deploy-result` 的內容已在 #241，等它合併後由 Coordinator 移除。

#### 第二輪（2026-12-15，已合併的遠端分支達 21 個）

條件、備份與刪除方式和上一輪相同。

| 項目 | 清理前 | 清理後 |
|---|---|---|
| 本機分支（含 main） | 53 | 30 |
| 遠端分支（含 main） | 36 | 15 |

- **備份**：`~/dev-hub/backups/logic-island/20261215-d02-routine-2/`（`merged-branches.bundle`、`remote-deleted.txt`、`local-deleted.txt`、`SHA256SUMS`）。還原到空的 repository 後，44 個 ref 的 SHA 與刪除前逐一相同，fsck 0 錯誤。
- **刪除**：21 個遠端、23 個本機分支，都是 `origin/main` 的祖先。沒有移除 worktree，沒有動進行中的工作。
- **上一輪留下的判定**：`dl/0-inventory` 有 3 個、`sa/md7-sitemap` 有 2 個不等價於 main 的 commit，`trial/dl-4-pytorch` 有 1 個註明不合併的試驗 commit。三者都不符合刪除條件，保留；是否已被取代，下一輪逐一比對內容。

#### 第三輪（2026-12-17，90% 里程碑）

條件、備份與刪除方式和前兩輪相同。

| 項目 | 清理前 | 清理後 |
|---|---|---|
| 本機分支（含 main） | 114 | 49 |
| 遠端分支（含 main） | 80 | 18 |

- **備份**：`~/dev-hub/backups/logic-island/20261217-d02-milestone-90/`（`merged-branches.bundle`、`remote-to-delete.txt`、`local-to-delete.txt`、`SHA256SUMS`）。還原到空的 repository 後，127 個 ref 的 SHA 與刪除前逐一相同，fsck 沒有錯誤。
- **刪除**：62 個遠端、65 個本機分支，都是 `origin/main` 的祖先；遠端一次原子推送，SHA 不符就不刪。沒有移除 worktree，沒有動進行中的工作與 D-08 的分支。
- **保留**：`dl/0-inventory`、`sa/md7-sitemap`、`trial/dl-4-pytorch`（有不等價於 main 的 commit）；`fix/preview-move`、`integration/2026-12-16-four`（未併入，還沒判定是否已被取代）；其餘同前兩輪的原因。

#### 第四輪（2026-12-21，520 堂全部發布）

條件、備份與刪除方式和前幾輪相同。

| 項目 | 清理前 | 清理後 |
|---|---|---|
| 本機分支（含 main） | 86 | 42 |
| 遠端分支（含 main） | 43 | 22 |

- **備份**：`~/dev-hub/backups/logic-island/20261221-d02-milestone-520/`（`merged.bundle`、`remote.txt`、`local.txt`、`SHA256SUMS`）。還原到空的 repository 後，65 個 ref 的 SHA 與刪除前逐一相同。
- **刪除**：21 個遠端、44 個本機分支，都是 `origin/main` 的祖先。沒有移除 worktree。
- **保留**：worktree 正在使用的 4 個已合併分支；其餘同前幾輪的原因，加上未併入的 `ops/15-20-drafts`。

## 4. Worktree

| Worktree | Branch | 狀態 | 建議 |
|---|---|---|---|
| 主目錄 `~/dev-hub/github/vince115/logic-island` | `main`（追蹤 `origin/main`） | 乾淨，依賴與 lockfile 一致（2026-12-11 恢復，D-01） | 只做 `git switch`／快轉；開發一律用 worktree |
| `~/dev-hub/.worktrees/logic-island/m3-ring` | `m3/mobile-marker-occlusion-fix`（D-08） | 隔離 | 保留（D-11） |
| `~/dev-hub/github/vince115/logic-island-presence`（舊位置） | `presence/visitor-population` | #44 Draft | Pending Migration；D-06 |
| `.claude/worktrees/frosty-driscoll-74c96c`（app worktree） | `p9/phone-layout-fix` | #35 | D-07 |

### 4.1 主目錄恢復紀錄（D-01，2026-12-11）

- 備份：`~/dev-hub/backups/logic-island/20261211-main-checkout-restore/`（12 個檔案的原檔、patch、狀態、`SHA256SUMS`；逐檔比對一致），另有本機 ref `refs/archive/main-checkout-20261211`（D-08 的歷史，**不得推送**）。沒有使用 reset --hard、clean、stash 或強制操作。
- 12 個檔案的判定：4 份文件與 `CLAUDE.md` 的內容已在 main；`next-env.d.ts` 是產生檔；`.claude/launch.json` 是指向已移除 worktree 的舊預覽設定；其餘 5 個 `src/` 檔是**尚未整合的有效工作**（2026-11-02 的清晨／黃昏配色），已移植到以 main 為基準的 `origin/wip/site-time-tint`，去留見 D-13。

## 5. D-08 隔離清冊（不含題目、答案或任何題目文字）

T.3J 公開快照之前的舊歷史分支。它們與 main 只共用 2026-10-29 的前三個 commit。「試題批次檔」是 `src/content/trials/batches/` 下的檔案**數目**（main 上為 2）；多出來的推定含未發布試題。全部**只在本機**；repository 是 PUBLIC，任何推送都是洩漏。不批准刪除（D-11）。

| 分支 | 本機 HEAD | 最後 commit | 獨有 commit | 試題批次檔 | 同名遠端 ref | 離線備份 SHA 一致 |
|---|---|---|---|---|---|---|
| `nav/unified-sidebar` | `0849c3f` | 2026-11-12 | 159 | 17 | 無 | 一致 |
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
