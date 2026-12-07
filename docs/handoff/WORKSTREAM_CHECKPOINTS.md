# 進行中工作的檢查點（WORKSTREAM_CHECKPOINTS）

> 用途：多個 Agent 同時工作時，任何一個行程結束（例如 2026-12-06 下午主行程退出，兩個引擎 Agent 停了約四小時）都能從這裡接手，不重做已完成的部分。每完成一批或每個工作流有實質進度就更新本檔；以 Git 的實際狀態為準，本檔只是索引。
>
> 最後更新：2026-12-07 14:00（Asia/Taipei），由課程主 Session（e6aa096c）更新。W18b（#116）與 UI-2a（#117）已合併，main `b3bcb1f`；開啟中的 PR：#118 W17、#119 MIS-3a＋水合、#120 UI-2b；UI10 與 UI15 的撰寫 Agent 進行中。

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
| W18b：關鍵字控制項 | `ui/w18b-keyword` | — | `e9fe5eb` | **已合併**（#116 → main `cfb2456`） | — |
| UI-2a：UI05、UI06 | `ui/2-batch-2` | — | `cfb2456` | **已合併**（#117 → main `b3bcb1f`；291 課） | — |
| W17：強制狀態 | `ui/w17-states`（`6f0d2cd`） | worktree `~/dev-hub/.worktrees/logic-island/web`；驗證副本 scratchpad `w18b-merge` | `b3bcb1f` | PR #118；併入 main（UI-2a）已解衝突，tsc 與受影響的 Vitest 11 檔 485 項通過；修正 fixture 文字的對比為無條件捨去（8.54、1.76） | CI → 合併 → main CI 與 Production |
| MIS-3a：CA7、CA9、CA8＋練習板水合 | `mis/3a-engine`（`6cc914a`） | 驗證副本 scratchpad `ca7int` | `cfb2456` | PR #119；與 main `b3bcb1f` 在 `TESTING_STATUS.md` 衝突 | #118 合併後併入 main → CI → 合併 → Production E2E（SA06 應通過） |
| UI-2b：UI07–UI09 | `ui/2b-batch-3`（本檔所在） | 整合副本 scratchpad `ui2b/int` | `b3bcb1f` | PR #120；整合副本的完整閘門通過（批次 69，294 課） | CI → 與 #118、#119 的文件衝突 → 合併 → Production |
| CA4：對比查詢 | （尚無：堆疊在 `mis/3a-engine` `0044f50` 上） | scratchpad `ca4`；差異檔 `ca4.patch`（23 檔） | `0044f50` | **完成並驗證** | #119 合併後從 main 開分支、`git apply --3way` → 驗證 → PR |
| UI10 撰寫 | （尚無） | scratchpad `ui6w-UI10`（CA4 的副本） | `0044f50`＋CA4 | 撰寫 Agent 進行中（case-analysis 為主，† 是 web-code 的頁面） | 校對 → UI-3（UI10、UI11）在 CA4 之後發布 |
| UI15 撰寫 | （尚無） | scratchpad `ui6w-UI15`（W17＋UI12 的副本） | `4cf29f2`＋W17 | 撰寫 Agent 進行中（五關的綜合專題，† 是 `matrix` 的設計說明） | 校對 → UI-5 在 UI14 之後發布 |
| UI11、UI12、UI13、UI14 撰寫 | （尚無） | scratchpad `ui3w-UI11`、`ui5w-UI12`、`ui4w-UI13`、`ui4w-UI14` | 各自的副本 | **已完成並校對**；UI12–UI14 用中階＋進階模式，`tests/ui-capability.test.ts` 的模式規則要在 UI-4 更新 | UI11 隨 UI-3；UI12–UI14 是 UI-4（W17 合併之後） |

## 相依（依技術相依，不是同時修改造成的暫時限制）

| 課 | 需要 | 種類 |
|---|---|---|
| UI10 | CA4（對比的 `contrast` 查詢；在 #119 之後） | 技術相依 |
| UI11 | W18b（已合併）；發布順序在 UI10 之後 | 編號順序 |
| UI12 | W17（強制狀態 `state`；#118） | 技術相依 |
| UI13 | 先修 UI09、UI10；發布順序在 UI12 之後 | 先修與編號順序 |
| UI14 | 先修 UI05、UI12 | 先修 |
| UI15 | 先修 UI05、UI07、UI12（綜合專題） | 先修 |

同一目錄同時只由一個寫入者修改（MIS0 §4.5、UI0 §3.6）：CA7 與 W18b 的程式已完成，所以 CA4（`src/lib/case/`）與 W17（`src/lib/webcode/`）已在各自的副本開始，以 CA7、W18b 的樹為基準（堆疊）；它們的 PR 等 CA7、W18b 合併後，從新的 `origin/main` 只放自己的改動。

## 已知、待處理

- 個案練習板以 `next/dynamic` 載入並在伺服器先畫出，「檢查」在水合（hydration）完成前按下沒有反應：UI-1 合併後的 Production E2E 有一次 SA06 在桌機失敗（狀態為空），單獨重跑三次都通過。修正在 `mis/3a-engine`：水合前停用作答與按鈕並說明正在載入，載入失敗時顯示提示與重新整理的按鈕；回歸測試涵蓋慢速 CPU 與網路、載入中的快速操作、載入失敗與恢復、重新整理、站內導覽與上一頁。
