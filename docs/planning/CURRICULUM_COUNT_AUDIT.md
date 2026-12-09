# 寫死課數的稽核（2026-12-09）

> 範圍：發布新課時會跟著改變的課數與進度數字，在測試、E2E、產生的文件、進度報告與登錄驗證裡的位置。依據 main `ee3d935`（318／520），以唯讀方式盤點；行號是當時的。整合規則在 [WORKSTREAM_CHECKPOINTS](../handoff/WORKSTREAM_CHECKPOINTS.md)〈並行工作流的整合協定〉。

## 1. 結論

- `src/**` 的驗證器（`validateCurriculum`、`validateWorld`、`validateCatalog`、`validateIslandRegistry`、發布閘門）與兩支產生進度文件的指令稿（`scripts/course-progress.ts`、`scripts/curriculum-queue.ts`）**沒有**寫死課數：都從登錄表計算。寫死的數字只在測試、E2E 與文件。
- **已發布的課是哪些，有兩道獨立的契約**，不靠課數：
  - 路由快照（`tests/__snapshots__/route-contract.test.ts.snap`）列出每一堂已發布的課的頁面，規劃中的課沒有頁面。
  - 各島能力測試裡的課號清單。
- 所以各處的總數與「第幾堂已開放」是**重複的手動數字**：每一批都要改，不多提供保護，而且是平行工作流合併衝突的主要來源：
  - `tests/island-registry.test.ts:46` 的總數。那一行的註解每一批都加長。
  - `tests/region-overview.test.ts` 的累計註解。
- 決定：把 D 類（下表）改成從登錄表以**獨立的簡單篩選**算出的值，放在一個只改測試的小 PR，排在 #145 合併之後。
  - 不呼叫被測的函式，所以不是同義反覆：測的是頁面或彙總函式算出的數字等不等於定義。
  - A、B、C 類不動，也不重構登錄表。

## 2. 分類

| 類 | 定義 | 位置 | 處理 |
|---|---|---|---|
| A 應由登錄表產生 | 從登錄表算出的報告 | `docs/curriculum/COURSE_PRODUCTION_PROGRESS.md`、`docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md`（由兩支指令稿整份重寫） | 已是產生的。缺口：`--check` 沒有接進 CI，只靠手動執行。2026-12-09 在 main 與三個開啟中的分支 head（`7d41f2e`、`79f37ec`、`a03ccdb`）執行，都是最新的。 |
| B 獨立的課程契約 | 刻意固定課程內容，抓漏發布或多發布 | 路由快照；各島能力測試的課號清單（mis-、sa-、ui-、ixd-、webcode-capability、webcode-states、`e2e/case-analysis.spec.ts`、`e2e/webcode-lessons.spec.ts`）；島嶼狀態清單與規劃中的島數（`world.test.ts`、`island-interactions.test.ts`、`regional-world.test.ts`，只在一座島開放或完成時改）；已完成的島的固定數字（`20／20`、`15／15`、`*_DONE` 等於全島） | 保留。共用的課號清單複製在 4–5 個檔案，一批常要改別的島的測試檔；這是契約，不換成算出的值。之後可以考慮集中到一個檔案，不在本次。 |
| C 歷史紀錄 | 當時的快照或批次紀錄 | `COURSE_INVENTORY.md` 的日期註記與第 0 階段表；`COURSE_CONTENT_SPECIFICATION.md` 的批次列；`docs/curriculum/data/course-production.json`；測試裡記錄過去批次的註解 | 不改。 |
| D 重複的手動數字 | 測試或頁面本身就從登錄表算出、卻又寫一次字面值，每批都要改、會衝突 | `tests/island-registry.test.ts:46`（總數）；`tests/region-overview.test.ts` 各區、各島與各路線的 `published`；`e2e/curriculum.spec.ts` 部分開放的島（LLM、GEN、SA、MIS；OPS 合併後也是）的連結數與「規劃中」數；`e2e/navigation.spec.ts` AI 與系統群島的已開放數、規劃中的大綱數與路線字串；`e2e/regional-world.spec.ts` SA、MIS 的課數與科目面板 | 改成以獨立篩選算出的值（下一節）。 |

## 3. 一批通常要改的檔案（證據）

- **MIS-3（#140）**：只因課數而改 4 個檔案；課號清單在別的島的測試檔 4 個。
- **IXD-4（#135）**：只因課數而改 4 個；島嶼完成 3 個；課號清單 7 個。
- **兩批都有**：重新產生 2 份文件，手動加 5 份文件的紀錄（COURSE_INVENTORY、COURSE_CONTENT_SPECIFICATION、`course-production.json`、`island-capabilities.json`、TESTING_STATUS）。

D 類改完之後，一批不再需要改那 4 個「只因課數」的檔案。

## 4. D 類的改法（只改測試的 PR）

- 期望值用 `catalogLessons`（或 `lessons`）的 `lessonStatus === 'complete'`，依島、區域或路線的課號篩選後計數。這是課程的定義，不呼叫 `regionOverview`、`islandRegistry` 或頁面的程式。
- 島的總課數（例如 20 堂）、狀態（部分開放、已開放、規劃中）與課號清單維持字面值（B 類）。
- 不放寬任何斷言，不改測試的門檻，不刪測試。
- 記錄過去批次的註解（C 類）保留；之後的批次不必再接著寫。
