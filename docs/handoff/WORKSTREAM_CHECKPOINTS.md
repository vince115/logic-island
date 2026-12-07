# 進行中工作的檢查點（WORKSTREAM_CHECKPOINTS）

> 用途：多個 Agent 同時工作時，任何一個行程結束（例如 2026-12-06 下午主行程退出，兩個引擎 Agent 停了約四小時）都能從這裡接手，不重做已完成的部分。每完成一批或每個工作流有實質進度就更新本檔；以 Git 的實際狀態為準，本檔只是索引。
>
> 最後更新：2026-12-07 13:00（Asia/Taipei），由課程主 Session（e6aa096c）更新。W18b 已合併（#116，main `cfb2456`）；2026-12-06 約 19:20 主行程退出時中斷的 Agent 已在 12-07 以 SendMessage 接續並完成。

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
| W18b：關鍵字控制項 | `ui/w18b-keyword`（`5fa0e3a`） | — | `e9fe5eb` | **已合併**（#116 → main `cfb2456`，CI gates 通過） | main CI 與 Production 驗證 |
| UI-2a：UI05、UI06 | `ui/2-batch-2`（本檔所在；併入 main `cfb2456`） | worktree `~/dev-hub/.worktrees/logic-island/web`；驗證副本 scratchpad `ui2a/int` | `cfb2456` | PR #117；與 W18b 的四個文件衝突已解（W18b 一節在前、UI-2a 紀錄在後；測試狀態 UI-2a 在 W18b 之上；`ui-design` 的說明合併；進度表重新產生） | 合併後的樹跑受影響的 E2E → CI → 合併 → Production |
| MIS-3a：CA7、CA9、CA8＋練習板水合 | `mis/3a-engine`（`0044f50`） | 副本 scratchpad `ca7int` | `e9fe5eb` | 水合強化完成並驗證（fieldset、載入說明、載入失敗的提示；DOM 19 項、E2E 10 項）；載入失敗時整頁在用戶端重畫，決定每個練習板各包一個 `<Suspense>`，Agent 在 `ca7int` 實作中 | 取回改動 → 併入 main → 完整閘門 → PR → 合併 |
| CA4：對比查詢 | （尚無：堆疊在 `mis/3a-engine` 上） | scratchpad `ca4` | `0044f50` | **完成並驗證**（Node 20、DOM 9 項；新增 `fix` 量測；`/`、`/curriculum` 逐位元組相同；練習板 +1.7 KB gzip） | MIS-3a 合併後從 main 開分支、只放 CA4 → PR；之後 UI10 |
| W17：強制狀態 | （尚無：堆疊在 W18b 上） | scratchpad `w17` | `4cf29f2` | 引擎 Agent 進行中（E2E 階段） | 從 main 開分支、只放 W17 → PR；之後 UI12 |
| UI-2b：UI07–UI09 | （尚無） | 整合副本 scratchpad `ui2b/int`（main＋W18b＋UI-2a＋三課） | `cfb2456`＋UI-2a | 整合 Agent 進行中 | UI-2a 合併後從 main 開分支 → PR |
| UI11、UI13、UI14 撰寫 | （尚無） | scratchpad `ui3w-UI11`、`ui4w-UI13`、`ui4w-UI14` | `e9fe5eb`＋各自的 `UI_SHAPES` 列 | **已完成並校對**（對比數字獨立重算、測驗、WCAG 準則與等級、A／B／C）；UI13、UI14 第一次用進階模式，`tests/ui-capability.test.ts` 要在整合時更新 | UI11 在 UI10 之後；UI13、UI14 在 UI12 之後 |

## 相依（依技術相依，不是同時修改造成的暫時限制）

| 課 | 需要 | 種類 |
|---|---|---|
| UI07 | W18b（已合併，#116） | 技術相依（已滿足） |
| UI10 | CA4（對比的 `contrast` 查詢） | 技術相依 |
| UI11 | W18b（已合併）；發布順序在 UI10 之後 | 編號順序 |
| UI12 | W17（強制狀態 `state`） | 技術相依 |
| UI13 | 先修 UI09、UI10；發布順序在 UI12 之後 | 先修與編號順序 |
| UI14 | 先修 UI05、UI12 | 先修 |
| UI15 | 先修 UI05、UI07、UI12（綜合專題） | 先修 |

同一目錄同時只由一個寫入者修改（MIS0 §4.5、UI0 §3.6）：CA7 與 W18b 的程式已完成，所以 CA4（`src/lib/case/`）與 W17（`src/lib/webcode/`）已在各自的副本開始，以 CA7、W18b 的樹為基準（堆疊）；它們的 PR 等 CA7、W18b 合併後，從新的 `origin/main` 只放自己的改動。

## 已知、待處理

- 個案練習板以 `next/dynamic` 載入並在伺服器先畫出，「檢查」在水合（hydration）完成前按下沒有反應：UI-1 合併後的 Production E2E 有一次 SA06 在桌機失敗（狀態為空），單獨重跑三次都通過。修正在 `mis/3a-engine`：水合前停用作答與按鈕並說明正在載入，載入失敗時顯示提示與重新整理的按鈕；回歸測試涵蓋慢速 CPU 與網路、載入中的快速操作、載入失敗與恢復、重新整理、站內導覽與上一頁。
