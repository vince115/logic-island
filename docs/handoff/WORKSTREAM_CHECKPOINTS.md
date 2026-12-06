# 進行中工作的檢查點（WORKSTREAM_CHECKPOINTS）

> 用途：多個 Agent 同時工作時，任何一個行程結束（例如 2026-12-06 下午主行程退出，兩個引擎 Agent 停了約四小時）都能從這裡接手，不重做已完成的部分。每完成一批或每個工作流有實質進度就更新本檔；以 Git 的實際狀態為準，本檔只是索引。
>
> 最後更新：2026-12-06 19:00（Asia/Taipei），由課程主 Session（e6aa096c）更新。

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

| 工作流 | 分支 | 位置 | 基準 | 狀態 | 下一步 |
|---|---|---|---|---|---|
| UI-2a：UI05、UI06 整合 | `ui/2-batch-2` | worktree `~/dev-hub/.worktrees/logic-island/web`；整合副本 scratchpad `ui2a/int` | `e9fe5eb` | 整合 Agent 進行中（計數、文件、中階面板的 E2E、完整驗證） | 取回副本的改動 → 提交、PR、CI 後合併、Production 驗證 |
| W18b：關鍵字控制項 | `wip/w18b-keyword-control`（`487076d`） | scratchpad `w18k` | `e9fe5eb` | 引擎 Agent 進行中（2026-12-06 行程退出後以 SendMessage 接續） | 審閱與重新驗證 → UI07、UI11 的撰寫 → UI-2b PR；之後開始 W17 |
| CA7、CA9、CA8 | `wip/ca7-derived-quality-charts`（`574b46a`） | scratchpad `ca7` | `e9fe5eb` | 引擎 Agent 進行中（同上，已接續） | 審閱與重新驗證 → MIS-3a 引擎 PR；之後開始 CA4；MIS06–MIS09 的撰寫範圍在 scratchpad `mis-writer/TASKS-MIS3.md` |
| UI08、UI09 撰寫 | （尚無：課程檔在副本） | scratchpad `ui3w-UI08`、`ui3w-UI09` | `e9fe5eb`＋副本內的 `UI_SHAPES` 兩列 | 撰寫 Agent 進行中 | 校對（測驗、數字、分類）→ 依編號在 UI07 之後發布（UI-3a） |

## 相依（依技術相依，不是同時修改造成的暫時限制）

| 課 | 需要 | 種類 |
|---|---|---|
| UI07 | W18b（`font-family` 與換行屬性的關鍵字控制項；`lang` 以範例與測驗教） | 技術相依 |
| UI10 | CA4（對比的 `contrast` 查詢） | 技術相依 |
| UI11 | W18b（以關鍵字 token 切換可見的文字標籤）；發布順序在 UI10 之後 | 技術相依＋編號順序 |
| UI12 | W17（強制狀態 `state`） | 技術相依 |
| UI13 | 先修 UI09、UI10；發布順序在 UI12 之後 | 先修與編號順序 |
| UI14 | 先修 UI05、UI12 | 先修 |
| UI15 | 先修 UI05、UI07、UI12（綜合專題） | 先修 |

暫時的限制（同一目錄同時只由一個寫入者修改，MIS0 §4.5、UI0 §3.6）：CA4 等 CA7 合併後才動 `src/lib/case/`；W17 等 W18b 合併後才動 `src/lib/webcode/`。

## 已知、待處理

- 個案練習板以 `next/dynamic` 載入並在伺服器先畫出，「檢查」在水合（hydration）完成前按下沒有反應：UI-1 合併後的 Production E2E 有一次 SA06 在桌機失敗（狀態為空），單獨重跑三次都通過。修正（水合前停用按鈕或測試等待水合）放在 CA7 的整合，因為 `case-board.tsx` 與 `e2e/case-analysis.spec.ts` 正由 CA7 的 Agent 修改。
