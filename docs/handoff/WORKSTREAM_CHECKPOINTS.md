# 進行中工作的檢查點（WORKSTREAM_CHECKPOINTS）

> 用途：多個 Agent 同時工作時，任何一個行程結束（例如 2026-12-06 下午主行程退出，兩個引擎 Agent 停了約四小時）都能從這裡接手，不重做已完成的部分。每完成一批或每個工作流有實質進度就更新本檔；以 Git 的實際狀態為準，本檔只是索引。
>
> 最後更新：2026-12-07 12:30（Asia/Taipei），由課程主 Session（e6aa096c）更新。2026-12-06 約 19:20 主行程再次退出，四個 Agent（UI-2a 整合、UI07、W17、CA4）與兩個驗證程序中斷；12-07 依下列步驟檢查後以 SendMessage 接續，驗證重跑。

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
| W18b：關鍵字控制項 | `ui/w18b-keyword`（`4cf29f2`） | 驗證副本 scratchpad `w18int`（Agent 原副本 `w18k`） | `e9fe5eb` | 引擎完成；只取引擎、測試與文件的改動（副本早於 SA-2a 的合併，過時的測試檔不收）；tsc、ESLint 通過；Vitest、build、E2E 重跑中 | 閘門通過 → PR → 合併 → main CI 與 Production |
| MIS-3a：CA7、CA9、CA8 | `mis/3a-engine`（`0044f50`） | 驗證副本 scratchpad `ca7int`（Agent 原副本 `ca7`） | `e9fe5eb` | 引擎完成；三方合併保留 main 的 `model-capability`、`ui-capability` 修正；含個案練習板的水合修正第一版；tsc、ESLint 通過；水合強化（fieldset、載入說明、載入失敗的提示）與回歸測試由 Agent 在 `ca7int` 進行 | 取回水合的改動 → 完整閘門 → PR → 合併 |
| UI-2a：UI05、UI06 | `ui/2-batch-2`（本檔所在） | worktree `~/dev-hub/.worktrees/logic-island/web`（目前切在 `mis/3a-engine`）；整合副本 scratchpad `ui2a/int` | `e9fe5eb` | 整合 Agent：完整 Vitest 通過（188 檔、5876 passed／9 skipped），完整 E2E 中斷後重跑中 | 取回副本的改動 → 提交、PR、CI 後合併、Production 驗證 |
| CA4：對比查詢 | （尚無：堆疊在 `mis/3a-engine` 上） | scratchpad `ca4` | `0044f50` | 引擎 Agent 進行中（12-07 接續） | MIS-3a 合併後，從新的 `origin/main` 開分支、只放 CA4 的改動 → 驗證 → PR；之後 UI10 |
| W17：強制狀態 | （尚無：堆疊在 `ui/w18b-keyword` 上） | scratchpad `w17` | `4cf29f2` | 引擎 Agent 進行中（基準建置已量；12-07 接續） | W18b 合併後，從新的 `origin/main` 開分支、只放 W17 的改動 → PR；之後 UI12 |
| UI07 撰寫 | （尚無） | scratchpad `ui2w-UI07` | `4cf29f2` | 撰寫 Agent 進行中（12-07 接續） | 校對 → 與 UI08、UI09 一起發布（UI-2b：UI07–UI09，依編號） |
| UI08、UI09 撰寫 | （尚無） | scratchpad `ui3w-UI08`、`ui3w-UI09` | `e9fe5eb`＋副本內的 `UI_SHAPES` 兩列 | 已完成並校對（測驗的數字獨立重算、WCAG 準則與等級、A／B／C） | 隨 UI-2b 發布 |

## 相依（依技術相依，不是同時修改造成的暫時限制）

| 課 | 需要 | 種類 |
|---|---|---|
| UI07 | W18b（`font-family` 與換行屬性的關鍵字控制項；`lang` 以範例與測驗教；W18b 已完成、待合併） | 技術相依 |
| UI10 | CA4（對比的 `contrast` 查詢） | 技術相依 |
| UI11 | W18b（以關鍵字 token 切換可見的文字標籤）；發布順序在 UI10 之後 | 技術相依＋編號順序 |
| UI12 | W17（強制狀態 `state`） | 技術相依 |
| UI13 | 先修 UI09、UI10；發布順序在 UI12 之後 | 先修與編號順序 |
| UI14 | 先修 UI05、UI12 | 先修 |
| UI15 | 先修 UI05、UI07、UI12（綜合專題） | 先修 |

同一目錄同時只由一個寫入者修改（MIS0 §4.5、UI0 §3.6）：CA7 與 W18b 的程式已完成，所以 CA4（`src/lib/case/`）與 W17（`src/lib/webcode/`）已在各自的副本開始，以 CA7、W18b 的樹為基準（堆疊）；它們的 PR 等 CA7、W18b 合併後，從新的 `origin/main` 只放自己的改動。

## 已知、待處理

- 個案練習板以 `next/dynamic` 載入並在伺服器先畫出，「檢查」在水合（hydration）完成前按下沒有反應：UI-1 合併後的 Production E2E 有一次 SA06 在桌機失敗（狀態為空），單獨重跑三次都通過。修正在 `mis/3a-engine`：水合前停用作答與按鈕並說明正在載入，載入失敗時顯示提示與重新整理的按鈕；回歸測試涵蓋慢速 CPU 與網路、載入中的快速操作、載入失敗與恢復、重新整理、站內導覽與上一頁。
