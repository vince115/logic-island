# 進行中工作的檢查點（WORKSTREAM_CHECKPOINTS）

> 用途：多個 Agent 同時工作時，任何一個行程結束（例如 2026-12-06 下午主行程退出，兩個引擎 Agent 停了約四小時）都能從這裡接手，不重做已完成的部分。每完成一批或每個工作流有實質進度就更新本檔；以 Git 的實際狀態為準，本檔只是索引。
>
> 最後更新：2026-12-08（Asia/Taipei），由課程主 Session（e6aa096c）更新。負責人 2026-12-08 核准 D1、D2；IXD-1a 到 IXD-4（#129–#135）都已合併並在 Production 驗證，main `486d3a7`，314／520，互動設計島 14／14 全部發布；本島的 Production 最終驗收在本檔所在的 `docs/ixd-acceptance`。

## 重新啟動時的步驟

1. `git fetch origin`；看 `origin/main` 的 HEAD、`gh pr list --state open`、`git worktree list`（`git wt list`）。
2. 看下表每個工作流的 WIP 分支：`git log origin/wip/<名稱> -1` 的提交訊息寫著狀態與下一步。
3. 看 scratchpad 的副本是否還在（暫存資料夾可能被系統清掉）：不在時，從 WIP 分支還原（`git worktree` 以外的方式：`git archive origin/wip/<名稱> | tar -x -C <新副本>`，再 `pnpm install --frozen-lockfile`）。
4. 背景 Agent 不會在主行程結束後繼續：先檢查副本裡的檔案時間與是否有程序還在跑（`ps`、`lsof -iTCP -sTCP:LISTEN`），再用 SendMessage 讓原 Agent 從檢查點接續；它的對話紀錄還在時優先接續，不重新開一個。
5. 已完成的部分先驗證再接續（tsc、相關的 Vitest、必要時 E2E），不假設檢查點之後的狀態。

## 檢查點的做法

- 副本裡的改動以 `scripts/agent-checkpoint.sh <副本> <起點檔> <分支> <訊息檔>`（從任何一個本 repository 的 checkout 執行） 推到 `wip/<名稱>` 分支：用暫時的 index 在 `origin/main`（或同一分支的上一個檢查點）之上建立提交，只收副本裡比起點檔新的檔案（`src`、`tests`、`docs`、`e2e`、`scripts`；略過 `tests/zz-*`），**不動任何工作目錄、不強制推送**（每次都是快轉）。推送前先跑洩漏掃描。
- WIP 分支不開 PR、不合併；整合時從副本或 WIP 分支取檔案，在由 `origin/main` 建立的分支上提交。
- 工作流完成合併後，WIP 分支保留到下一次清理（不刪除別人的分支）。

## 工作流

| 工作流 | 分支（最新推送） | 位置 | 基準 | 狀態 | 下一步 |
|---|---|---|---|---|---|
| W18b、UI-2a、W17、MIS-3a、UI-2b、CA4 | `ui/w18b-keyword`、`ui/2-batch-2`、`ui/w17-states`、`mis/3a-engine`、`ui/2b-batch-3`、`case/ca4-contrast` | — | — | **已合併**：#116 `cfb2456`、#117 `b3bcb1f`、#118 `4d5b314`、#119 `8f6f9d4`、#120 `0d5427e`、#121 `911914c`；每次合併後的樹與 PR head 相同；main CI `911914c` success；Production E2E（webcode-lessons、case-analysis、curriculum、練習板水合）在 `0d5427e` 303 passed／0 failed | — |
| IXD 稽核 | `docs/ixd-readiness` | — | `8f6f9d4` | **已合併**（#122 → main `2509c63`；只有文件） | — |
| UI-3、UI-4、測驗修正 | `ui/3-batch-4`、`ui/4-batch-5`、`curriculum/quiz-answer-rich` | — | — | **已合併**：#123 `0cb10ad`、#124 `9d93b5d`、#125 `991a073`；每次合併後的樹與 PR head 相同；Production 在 `9d93b5d` 的 UI01–UI14 渲染（56 次）與完成流程通過 | — |
| UI-5：UI15 | `ui/5-batch-6` | — | — | **已合併**：#126 → main `4907974`（合併後的樹與 PR head `fda50c6` 相同）；Production 部署 `githubCommitSha` 等於 `4907974`；UI01–UI15 最終驗收通過（[ui-acceptance](../planning/evidence/ui-acceptance/README.md)） | — |
| IXD-0：互動設計島的登錄 | `ixd/0-registration` | 副本 scratchpad `ixd0b/int`（UI-5＋#125 的樹） | main `4907974`（`a7ed49d` 以 merge 併入，樹與 `f8b8f67` 相同） | **已合併**：#127 → main `dd38cc2`（合併後的樹與 PR head `a7ed49d` 相同；CI 在 main `4907974` 上重跑通過）；Production 部署 `githubCommitSha` 等於 `dd38cc2`（commit status success），`/curriculum`、`/regions/design` 與 UI15 的頁面和合併前逐字相同：IXD 仍是規劃中、300 堂、IXD01 的網址 404 | — |
| UI 最終驗收與 IXD-1 規劃 | `docs/ui-acceptance-ixd1-plan` | 驗收的工具與原始輸出在 scratchpad `prod/`、`accept/final/` | `a7ed49d`（樹與 main `dd38cc2` 相同） | **已合併**：#128 → main `e57de1d`（只有文件，58 個檔案；合併後的樹與 PR head `6276d3b` 相同；CI 通過）：證據包、UI 完成報告、TESTING_STATUS、IXD1_LESSON_MATRIX（D1、D2 說明與 IXD01–IXD05 矩陣） | — |
| IXD-1a：IXD01–IXD03 | `ixd/1a-batch-1` | — | — | **已合併**：#129 → main `b14d434`；Production 驗證：部署 `b14d434`、303／520、設計區 18／56、IXD01–IXD03 的頁面與 E2E 通過；320 px 的溢出由 #131 修正 | — |
| IXD-1b 準備：D1、D2、W18c、IXD04–IXD14 的列 | `ixd/1b-setup` | — | main `b14d434` | **已合併**：#130 → main `141dd05`（樹與 PR head `638415b` 相同）；Production 部署 `141dd05` 完成，課數不變 | — |
| 窄畫面修正（320 px） | `fix/narrow-overflow` | — | main `141dd05`（以 merge 併入） | **已合併**：#131 → main `918586f`；Production 在 320 px 確認五頁不溢出 | — |
| IXD-1b：IXD04、IXD05 | `ixd/1b-batch-1` | — | main `141dd05`，以 merge 併入 `918586f` | **已合併**：#132 → main `c224d1e`（樹與 PR head `cf8128b` 相同；併入 main 之後重新驗證 E2E 399 passed／0 failed）；Production 305／520、設計區 20／56、IXD04、IXD05 在 320、375、390 px 不溢出 | — （對 Production 跑的 E2E：互動設計島 16 passed；個案、目錄、導覽等 189 passed／0 failed） |
| IXD-2：IXD06–IXD10 | `ixd/2-batch-2` | — | main `c224d1e` | **已合併**：#133 → main `583512c`；Production 310／520、設計區 25／56、IXD06–IXD10 在 320、375、390 px 不溢出 | — |
| IXD-3：IXD11–IXD13 | `ixd/3-batch-3` | — | main `583512c` | **已合併**：#134 → main `aac0777`；Production 313／520、設計區 28／56、IXD11–IXD13 在 320、375、390 px 不溢出，D2 的模擬在 Production 通過 | — |
| IXD-4：IXD14 | `ixd/4-batch-4` | — | main `aac0777` | **已合併**：#135 → main `486d3a7`（樹與 PR head `5628060` 相同）；Production 部署 `githubCommitSha` 等於 `486d3a7`，314／520、設計區 29／56、互動設計島 14 堂（入門 3 · 中級 9 · 進階 2），IXD14 在 320、375、390 px 不溢出 | — |
| 互動設計島的 Production 最終驗收 | `docs/ixd-acceptance`（本檔所在） | 驗收的工具與原始輸出在 scratchpad `ixdaccept/`、`prodixd/out-4` | main `486d3a7` | 最終驗收完成；證據與完成報告、已知問題（只開放一部分的島的「全部完成」訊息） | PR、CI、合併 |
## 相依（依技術相依，不是同時修改造成的暫時限制）

| 課 | 需要 | 種類 |
|---|---|---|
| UI10 | CA4（對比的 `contrast` 查詢；#121 已合併） | 技術相依（已滿足） |
| UI11 | W18b（已合併）；發布順序在 UI10 之後 | 編號順序 |
| UI12 | W17（強制狀態 `state`；#118 已合併） | 技術相依（已滿足） |
| UI13 | 先修 UI09、UI10；發布順序在 UI12 之後 | 先修與編號順序 |
| UI14 | 先修 UI05、UI12 | 先修 |
| UI15 | 先修 UI05、UI07、UI12（綜合專題）；發布在 UI-4 之後 | 先修與編號順序 |

同一目錄同時只由一個寫入者修改（MIS0 §4.5、UI0 §3.6）：CA7 與 W18b 的程式已完成，所以 CA4（`src/lib/case/`）與 W17（`src/lib/webcode/`）已在各自的副本開始，以 CA7、W18b 的樹為基準（堆疊）；它們的 PR 等 CA7、W18b 合併後，從新的 `origin/main` 只放自己的改動。

## 已知、待處理

- 個案練習板以 `next/dynamic` 載入並在伺服器先畫出，「檢查」在水合（hydration）完成前按下沒有反應：UI-1 合併後的 Production E2E 有一次 SA06 在桌機失敗（狀態為空），單獨重跑三次都通過。修正在 `mis/3a-engine`：水合前停用作答與按鈕並說明正在載入，載入失敗時顯示提示與重新整理的按鈕；回歸測試涵蓋慢速 CPU 與網路、載入中的快速操作、載入失敗與恢復、重新整理、站內導覽與上一頁。**已隨 #119 合併**；Production（main `8f6f9d4` 與 `0d5427e`）的 E2E 桌機與手機，UI01、SA06 與 `case-board-hydration.spec.ts` 都通過。
- `8f6f9d4` 的 Production E2E 有一項手機的 FE12 `fe12-x-cart-total` 參考解答 5 秒內沒有顯示「全部通過」，下一輪（`0d5427e`）通過；同一輪另外四項失敗是部署在執行途中換成 `0d5427e`（294 課）造成的版本落差。之後的 Production E2E 等 Vercel 狀態 success 再開始。
- 已知 E2E 失敗：#36 的 D.3-5c、D.3-6d（候選頁的逐像素比較），與 main 相同。
- IXD：D1（漸進的 HTML 修改）與 D2（IXD11 頁面層級的模擬加上真正的 `prefers-reduced-motion`）**負責人已於 2026-12-08 核准**，不再是阻礙；紀錄在 `docs/curriculum/IXD2_CURRICULUM_AUDIT.md` §1、§2。
