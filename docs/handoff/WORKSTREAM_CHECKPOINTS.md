# 進行中工作的檢查點（WORKSTREAM_CHECKPOINTS）

> 用途：多個 Agent 同時工作時，任何一個行程結束（例如 2026-12-06 下午主行程退出，兩個引擎 Agent 停了約四小時）都能從這裡接手，不重做已完成的部分。每完成一批或每個工作流有實質進度就更新本檔；以 Git 的實際狀態為準，本檔只是索引。
>
> 最後更新：2026-12-09（Asia/Taipei），由課程主 Session（e6aa096c）更新：加入〈並行工作流的整合協定〉與〈進行中的工作流〉。main `ee3d935`，318／520。2026-12-08 以前的紀錄在〈已完成的工作流〉。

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

## 並行工作流的整合協定（2026-12-09 起）

多個 Session 同時做不同的課程批次與引擎時，用這一節的規則整合。每個工作流仍自己負責實作、測試、提交與 PR；這一節只規定**整合**怎麼做。協調的管道是既有的 Session 之間的訊息（Claude 的 SendMessage），紀錄的地方是本檔的〈進行中的工作流〉；不另外建立排程或協調平台。

### 每個工作流記錄的欄位

在〈進行中的工作流〉裡，每個工作流一個區塊，**只改自己的區塊**（區塊之間隔著標題，各自修改不會在 Git 上衝突）。欄位：

| 欄位 | 寫什麼 |
|---|---|
| 負責 Session | Session 的名稱（不寫個人資料） |
| 分支與 worktree | 分支名稱；worktree 的資料夾名稱（`git wt list` 看得到的） |
| 基準與 HEAD | 分支與 main 的 merge-base、最新推送的 commit |
| PR | 編號 |
| 共用檔案 | 會和其他工作流一起改的檔案（見下面的熱點） |
| 新發布的課 | 這個 PR 讓 `lessonStatus` 變成 `complete` 的課號 |
| 加強的既有課 | 改版號、加練習或改內容、但原本就已發布的課號 |
| 預期的課數變化 | 只算新發布的課；加強、metadata、只有引擎的改動都是 +0 |
| 能力相依 | 需要的引擎或資料集，以及它們的 PR 與狀態 |
| CI 與部署 | `gates` 的結果與對應的 commit；合併後 main 的 CI 與 Vercel commit status |
| 下一步整合動作 | 例如「等 #145 合併後併入 main」 |

### 合併：一次一個，第二個同步

1. **公告可以合併**：`gates` 通過後，用訊息告訴 Coordinator（2026-12-10 起；之前是課程主 Session）：分支、head commit、課數變化、共用檔案。
2. **同一時間只合併一個 PR。** 合併前再 `git fetch origin`，確認 `origin/main` 沒有在公告之後改變；改變了就照第 3 點做。
3. **比別人晚合併的 PR 要先同步**（需要同步的情況：main 在這個 PR 的基準之後改了它也改的檔案，或這個 PR 改了課數、登錄表、共用的測試或產生的文件。以 `git diff --name-only <基準> origin/main` 與這個 PR 的檔案取交集確認；沒有重疊、也不屬於上述情況的文件或測試 PR，可以直接合併，合併後 main 的 CI 仍會在合併 commit 上跑）：
   - 把最新的 `origin/main` 以一般的 merge 併入分支，不 rebase 已推送的分支、不強制推送。
   - 衝突要看**意思**，不只看文字：兩邊對同一份測試的改動都要保留各自的目的。
   - 在合併後的樹上重跑受影響的 spec 與 `gates`，然後以 `gh pr merge --merge --match-head-commit <剛測過的 head>` 合併。
4. **公告合併完成**：新的 main commit、課數變化、改了哪些共用檔案、其他工作流要做的同步。
5. **合併後驗證**：main 的 CI（`gates`）與 Vercel 對新 main commit 的 commit status；有發布新課的批次，再對 Production 驗證那幾堂課（TESTING_STATUS 的做法）。

### 避免整合停擺（2026-12-21 起）

2026-12-17 到 12-21，協調 Session 停在等檢查的那一步，#339 早已全部通過，卻四天沒有人合併；重開機又清掉了暫存資料夾。使用者因此要求：

1. **寫好就保存**：完成的課程原始檔要提交，掃描題庫與敏感資料後推到開發分支，不必等登錄或開 PR。不能公開的內容放在 `~/dev-hub/backups/logic-island/<時間>-<名稱>/`，附清單與 SHA-256，並試著還原一次。
2. **暫存資料夾只放做得回來的東西**。草稿、紀錄與唯一的腳本不放在裡面。
3. **交接時寫三件事**：PR 由誰負責、整合的代理人是誰、下一步的確切動作（分支、完整 SHA、要跑的指令）。
4. **整合負責人只有一位**：平時是 Coordinator，代理人是課程主 Session（`local_69365bc6`）。
5. **發現停擺**：PR 的必要檢查都通過，但超過 12 小時沒有合併，也沒有寫明原因，任何工作線都要傳訊息給 Coordinator。
6. **代理**：Coordinator 沒有執行、或叫不回來時，代理人先確認它沒有正在合併，再在本節下面寫明「代理開始」的時間與 main 的 SHA，然後才合併。Coordinator 回來後用訊息收回，並寫「代理結束」。兩邊不同時合併。
7. **代理不放寬任何規則**：分支保護、`gates`、完整 E2E、審查、`--match-head-commit` 與題庫掃描都照舊。

代理紀錄：（目前沒有。2026-12-21 10:22 Coordinator 自己恢復，合併 #339。）

### 課數與批次編號（每一批最後整合之前）

不要假設原本的基準課數還成立：別的工作流可能已經先合併。以下每一步都在**併入最新 `origin/main` 之後的樹**上做（上一節第 3 點）。

**列出已發布的課**（在有 `node_modules` 的副本執行；只讀檔，不寫 cache）：

```bash
node --experimental-transform-types --no-warnings --import ./scripts/trials/register.mjs --input-type=module -e "import { lessons } from './src/content/curriculum/index.ts'; for (const l of lessons) if (l.lessonStatus === 'complete') console.log(l.lessonId)" | sort > published-branch.txt
```

在 `origin/main` 的副本跑同一行得到 `published-main.txt`，`comm -13 published-main.txt published-branch.txt` 就是新發布的課。

| 規則 | 內容 |
|---|---|
| 新發布的課 | 在合併後的樹上 `lessonStatus` 是 `complete`、在 `origin/main` 上不是（或還沒有這一課）的課號，以上面的指令比較得出，不用記憶或 PR 草稿裡的清單。PR 說明、`course-production.json` 新批次的 `lessons`、COURSE_CONTENT_SPECIFICATION 的批次列，三處的課號必須與它相同。 |
| 加強既有的課 | 原本就已發布的課改內容、加練習或改版號（例如 MIS04、MIS08 加上 BPMN 圖，1.0.0 → 1.1.0）：課數 **＋0**。課號**不放進**新批次的 `lessons`（`course-progress.ts` 以 `lessons` 決定每一課屬於哪一批，放進去會改掉它原本的批次）；記在 PR 說明與本檔該工作流的「加強的既有課」。 |
| 只有引擎或資料 | 引擎、資料集、metadata、測試或文件的改動：課數 **＋0**，**不取**批次編號，不在 `course-production.json` 新增批次（到 batch 78 為止的 77 個批次都有課）。 |
| 課數變化 | ＝ 新發布的課的數目。合併後的樹的已發布數必須等於 `origin/main` 的已發布數加上它；不相等就停下來找原因（多發布或漏發布），不改測試去配合。 |
| 批次編號 | 在最後整合時取 `origin/main` 的 `course-production.json` 裡最大的 `id` 加 1。草稿用的編號被別人先用了，就改成下一個，並同步改 PR 說明、`course-production.json`、COURSE_CONTENT_SPECIFICATION 與 COURSE_INVENTORY 裡的編號。一個批次只放一個 PR 的課。 |
| 產生的文件 | `COURSE_PRODUCTION_PROGRESS.md` 與 `AUTONOMOUS_CURRICULUM_PROGRESS.md` 是產生的：衝突時**不手動合併**，取任一邊之後重新執行 `scripts/course-progress.ts` 與 `scripts/curriculum-queue.ts`，再以 `--check` 確認（兩者都還沒有接進 CI，見〈寫死課數的稽核〉）。 |
| 共用登錄的調和 | `lessons.ts`、`units.ts`、`index.ts`、`schema.ts`（`ISLAND_IDS`）、`island-capabilities.json`：兩邊的項目都保留，順序依既有規則（島嶼順序、編號順序）。之後的路由快照（`tests/__snapshots__/route-contract.test.ts.snap`）只能多出新發布的課的頁面（預設建置與旗標開各一次），其他差異都要先找原因。 |
| 最後合併 | 2026-12-10 起由 **Coordinator**（[PROJECT-STATUS](../governance/PROJECT-STATUS.md) §1）依 [DEVELOPMENT-QUEUE](../governance/DEVELOPMENT-QUEUE.md) 的順序合併；開發工作流不自行合併到 main。後合併的工作流負責同步與重跑，完成後把 PR 編號、head SHA、課數變化、共用檔案傳給 Coordinator；Coordinator 以 `--match-head-commit` 合併、確認 main 的 CI 與部署，並公告新的 main 與課數變化。 |

接著跑登錄表與課程契約的測試：`tests/curriculum.test.ts`、`tests/world*.test.ts`、`tests/island-registry.test.ts`、`tests/region-overview.test.ts`、`tests/regional-world.test.ts`、`tests/route-contract.test.ts` 與各能力的測試，以及課程相關的 E2E。

### 共用的測試檔

- 多個 Session 改同一份 E2E 時，保留每一邊的目的；合併後重跑受影響的 spec，並在最後的合併基準上重跑 `gates`。
- 「AI 群島入口」（`e2e/navigation.spec.ts`）有已知的導覽延遲（[KNOWN_ISSUES](KNOWN_ISSUES.md) P2：首頁到 `/regions/ai` 偶爾要 3.7–4.5 秒）。
  - **不**為了它加長等待時間。
  - 它失敗時，保留原始證據：trace 與截圖，每次執行用自己的 `--output`（[CROSS_BROWSER_ACCEPTANCE](../planning/CROSS_BROWSER_ACCEPTANCE.md) §3）。
  - 在同一個 main 基準上以同樣的設定重跑同一份 spec 來比較。
  - 只有證據相符才歸到這個已知問題：網址停在 `/`、`/regions/ai` 的請求很快完成、首頁的 chunk 還在載入。其他的慢導覽是新的失敗，另外分析。

### 寫死課數的稽核（2026-12-09）

詳細的表在 [CURRICULUM_COUNT_AUDIT](../planning/CURRICULUM_COUNT_AUDIT.md)。

- 驗證器與兩支產生文件的指令稿都從登錄表計算，沒有寫死課數。
- 已發布的課是哪些，由路由快照與各島的課號清單固定（獨立的契約，保留）。
- 重複的手動數字有四類：島嶼登錄的總數、區域概覽、`/curriculum` 部分開放的島、AI 與系統群島的導覽數字。它們每批都要改，也是合併衝突的來源。
- 處理：在 #145 合併之後，由課程主 Session 開一個只改測試的小 PR，改成以獨立篩選從登錄表算出的值。合併之後，批次不必再改這些數字。
- `--check` 還沒有接進 CI：在那之前，第 7 步由每個批次自己執行。

### 共用檔案的熱點（2026-12-09 開啟中的 PR）

| 檔案 | 一起改的 PR |
|---|---|
| `src/content/curriculum/lessons.ts` | #143、#144、#145 |
| `docs/curriculum/data/island-capabilities.json` | #143、#144、#145 |
| `src/content/curriculum/schema.ts` | #144、#145 |
| `docs/handoff/TESTING_STATUS.md` | #143、#144（新的段落都加在最上面，晚合併的保留兩段） |
| `docs/curriculum/data/course-production.json`、`COURSE_PRODUCTION_PROGRESS.md`、`COURSE_INVENTORY.md`、`COURSE_CONTENT_SPECIFICATION.md` | #145；之後的 MIS-4b 到 MIS-4f、SA07 |
| `e2e/curriculum.spec.ts`、`e2e/navigation.spec.ts` | #145（課數）；#146 已合併（轉接） |
| `e2e/case-analysis.spec.ts` | #143；#146 已合併（轉接） |

## 進行中的工作流（2026-12-09）

課數的預估（從 318 起算，實際以合併當時的 main 為準）：OPS-1 ＋4（已合併，322）、MIS10–MIS14 ＋5、SA07 ＋1、轉接 ＋0、MIS04 與 MIS08 的 BPMN 加強 ＋0，合計 **328／520**。之後的 DSY（設計系統島，12 堂）由課程主 Session 負責，2026-12-09 與 MD2 的 Session 確認（UX 由 MD2 的 Session 負責，CLD 由 AI 工作流負責）。

### PAGE-ZOOM-SIZES：縮放頁面時，網頁練習的判分和 100% 一樣（2026-12-23，+0）

- 負責 Session：1.0 結案；分支 `fix/zoomed-sizes`，從 main `86c42082` 開始；由 coordinator 合併。使用者 2026-12-23 要求發布前先修好 P1-57。
- 共用檔案：`src/lib/webcode/frame.ts`、新的 `frame-scale.ts`、`tests/support/webcode-isolation.ts`（隔離測試多一種放法 `scaled`）、`.github/workflows/e2e.yml` 與 `tests/e2e-workflow.test.ts`（下限改成 WebKit 73、Firefox 85、完整的 Chromium 51）。
- 下一步：合併並在正式站用縮放後的頁面驗收，再開 v1.0 的版號 PR。
- 下一階段建議：Sonnet＋Medium（步驟固定）。

### RELEASE-1.0：1.0 的最後驗收與結案文件（2026-12-23，+0）

- 負責 Session：1.0 結案；分支 `release/1.0-acceptance`，從 main `2341e56c` 開始；由 coordinator 合併。worktree 在主目錄的 `.claude/worktrees/` 底下（App 建立的位置，不是標準位置；Session 還在用，所以沒有搬）。
- 改動：`pnpm-lock.yaml`（`parse5` 8.1.1）、README、發布與安全文件、實機與螢幕報讀器的步驟、1.0 之後的路線圖。`e2e/scene-layers.spec.ts` 的拖曳在 WebKit 等畫面更新。沒有改網站的程式。
- 使用者 2026-12-23 附條件核准發布（決定見 RELEASE_READINESS §1）。版號與定稿在分支 `release/v1.0`；合併、部署並通過檢查腳本後，由 coordinator 加 tag `v1.0.0` 與 GitHub Release。
- 1.0 結案後不再追加功能；之後的規劃看 [POST_1_0_ROADMAP](../planning/POST_1_0_ROADMAP.md)，要使用者另外批准。
- 下一階段建議：Sonnet＋Medium（步驟固定）。

### WHOLE-CHROMIUM：網頁課在完整的 Chromium 也由 CI 檢查（2026-12-22，+0）

- 負責 Session：SA 線；分支 `ci/whole-chromium`，worktree `part-failure`，從 main `83d6371b` 開始；由 coordinator 合併。只改 CI、測試與文件。
- 共用檔案：`.github/workflows/e2e.yml`（10 組 rest、`exercises` 工作、`whole-chromium` 不裝 headless shell）、`playwright.isolation.config.ts`、`tests/support/webcode-browser.ts`、`tests/e2e-workflow.test.ts`。
- 新增網頁課或測試時：一起調高 `e2e.yml` 裡 `exercises` 的 191 與 `isolation` 的下限。
- 下一步：在最後的 main SHA 跑桌機 WebKit 與 Firefox 的完整 E2E，連同 KUB14 的逾時。
- 下一階段建議：跑測試用 Sonnet＋Medium（步驟固定）；分類失敗原因用 Opus＋High。

### PREVIEW-START：網頁預覽一開始就有正確的大小（2026-12-22，+0）

- 負責 Session：SA 線；分支 `fix/preview-zero-size`，worktree `part-failure`，從 `c469bab1` 開始；由 coordinator 合併。內含 Safari 按鍵的 6 項測試（P1-43）、由伺服器計數的對照測試、P1-58 的修正，分開 commit。
- 共用檔案：`src/lib/webcode/frame.ts`、`webcode-lesson.tsx`（`LivePage`；STEADY-HOME 改同一檔的 `Requests`）、`playwright.isolation.config.ts`、`.github/workflows/e2e.yml`、`tests/e2e-workflow.test.ts`、`preview-heights.json`（標記；同步之後要用 `preview-heights --all` 重量）。
- 下一步：合併之後另開 PR，在 CI 用完整的 Chromium 跑網頁練習的答案與預覽高度（約 13–14 分鐘，平行）；最後的 main SHA 跑桌機 WebKit 與 Firefox 的完整 E2E，連同 KUB14 的逾時。
- 下一階段建議：這兩件都用 Sonnet＋Medium（步驟固定）；分類失敗原因時用 Opus＋High。

### ONE-PIXEL：換寬度的練習，答對就會通過（2026-12-22，+0）

- 負責 Session：SA 線；分支 `fix/resize-exact-width`，worktree `press-kept`，同步 main `ec0489a2`；由 coordinator 合併。課數不變。先前交接過 `ddf6ec88`，coordinator 要求加強後以新的 head 取代。
- 共用檔案：`src/lib/webcode/harness.ts` 與 `frame.ts`（檢查引擎換寬度的判斷、檢查用的框架）、`playwright.config.ts`、`playwright.isolation.config.ts`、`tests/e2e-workflow.test.ts`、`.github/workflows/e2e.yml`（下限改成 WebKit 60、Firefox 66、完整的 Chromium 11；改了這個檔案，PR 會自動跑整套瀏覽器測試）、`preview-heights.json`（標記）。
- 下一步：合併之後，在同一個 main SHA 跑桌機 WebKit 與 Firefox 的完整測試，一起查 KUB14 的逾時。
- 待決定（coordinator）：P1-57（頁面縮放時的小數大小）與 P1-58（完整的 Chromium 載入預覽時推開下面的內容）什麼時候修；平常的 E2E 要不要也用完整的 Chromium 跑一部分；P1-43 的 6 個測試要不要在 WebKit 改用 Safari 的按鍵。
- 下一階段建議：完整的跨瀏覽器測試用 Sonnet＋Medium（步驟固定）；查 KUB14、P1-57 與 P1-58 用 Opus＋High（跨瀏覽器疑難）。

### RWD10-SAFARI：在 Safari 答對 RWD10 會通過（2026-12-21，+0）

- 負責 Session：SA 線；分支 `fix/rwd10-safari-sizes`，worktree `press-kept`，同步 main `bc141826`；由 coordinator 合併。課數不變。
- 共用檔案：`src/lib/webcode/harness.ts`（檢查與預覽的引擎，只在 WebKit 多做一步）、`playwright.isolation.config.ts` 與 `tests/e2e-workflow.test.ts`（WebKit 與 Firefox 的工作多跑一份測試）。
- 沒有改 `.github/workflows/e2e.yml`：改了它，PR 會自動跑整套瀏覽器測試。那裡的下限「每種瀏覽器至少 26 項」現在實際是 44 項，下次改那個檔案時可以一起提高。
- 下一步：合併之後，在同一個 main SHA 跑桌機 WebKit 與 Firefox 的完整測試，一起查 KUB14 的逾時。Firefox 的 RWD11 已由 ONE-PIXEL 修正（P1-56）。
- 下一階段建議：完整的跨瀏覽器測試用 Sonnet＋Medium（步驟固定）；查 KUB14 與 RWD11 的原因用 Opus＋High（跨瀏覽器疑難）。

### AG-5、AG-6、GEN-8、GEN-9：AG19–AG25、GEN17–GEN20（批次 167、168，509 → 520）

- 負責 Session：課程主 Session；分支 `ag/batch-19-25`，接在 #351 之後；由 coordinator 合併。課數 **＋11**：AI 代理島 25／25、生成式 AI 島 20／20，計畫的 520 堂全部撰寫。
- 共用檔案：`schema.ts`（`devops-explorer` 的專題可以寫 `challenge-stages`）、`lessons.ts`、`units.ts`、`index.ts`、`course-production.json`、`llm-explorer.module.css`（表格的數字不拆行）。
- 計畫裡沒有大綱課之後，相關規則改由 `tests/world-outlines.test.ts` 用測試資料驗證。
- 待辦：上線後在正式站驗收 11 堂；GEN19 等專業人士審閱；iPad mini 模擬器檢查。
- 下一階段建議：正式站驗收與模擬器檢查用 Sonnet＋Medium（步驟固定，結果明確）。

### AG-4：AG15–AG18（批次 166，494 → 498）

- 負責 Session：課程主 Session；分支 `ag/batch-15-18`，疊在批次 165 上，批次 165 合併後才送 PR。課數 **＋4**：AI 代理島 18／25。
- 共用檔案：`schema.ts`（新活動 `multi-agent-board`；`guardrail-sim` 由 LLM 與 Agent 兩種能力共用）、`lessons.ts`、`units.ts`、`index.ts`、`course-production.json`、兩份進度文件、`route-contract` 快照。
- 下一步：AG19–AG25 與 GEN17、GEN18、GEN20。AG22、GEN17、GEN19 已寫好還沒登記；AG20、AG21、AG23 撰寫中。

### AG-3：AG10–AG14（批次 165，489 → 494）

- 負責 Session：課程主 Session；分支 `ag/batch-10-14`，疊在批次 164 上，批次 164 合併後才送 PR。課數 **＋5**：AI 代理島 14／25。
- 共用檔案：`schema.ts`（`rag-explorer` 由 LLM 與 Agent 兩種能力共用；AG12 用 `network-protocol`）、`lessons.ts`、`units.ts`、`index.ts`、`course-production.json`、兩份進度文件、`route-contract` 快照。沒有改 LLM 線的引擎。
- 下一步：AG15 與 AG16 已寫好，在 `ag/batch-15-18`，還沒登記；AG17–AG19、AG22 撰寫中。GEN19 在 `gen/19-copyright`，等 GEN17 與 GEN18。

### AG-2：AG03–AG09（批次 164，482 → 489）

- 負責 Session：課程主 Session；分支 `ag/batch-next`，接在整合 PR #346 之後。課數 **＋7**：AI 代理島 9／25。
- 共用檔案：`schema.ts`（活動 `memory-inspector`；`tool-call-trace` 由 LLM 與 Agent 兩種能力共用）、`lessons.ts`、`units.ts`、`index.ts`、`course-production.json`、兩份進度文件、`route-contract` 快照、`world-paths`、`python-capability`。
- 下一步：AG10–AG14（批次 165）已寫好並登記在 `ag/batch-10-14`，沒有動到 LLM 線的檔案；這一批合併後送 PR。

### OPS-12 到 OPS-17：OPS15–OPS20（批次 158、159，482 → 488）

- 負責 Session：SA 線；分支 `ops/15-20-release`，worktree `part-failure`，從整合分支 `integration/2026-12-21` 開始；由 coordinator 合併。課數 **＋6**：AI 工程與 MLOps 島 20／20，全島完成。
- 共用檔案：`schema.ts`（`OPS_CAPSTONE`）、`lesson-page.tsx`、`database-lesson.tsx`、`lessons.ts`、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照、島嶼名單的單元測試、`navigation.spec.ts`、`terminal-files.spec.ts`。
- `ops/15-20-drafts` 的內容都在這個分支裡；其中的 `docs/curriculum/ops-15-20/`（登錄指令稿）沒有帶進來。
- 待辦：OPS17 等專業人士審閱（由誰審閱是使用者的決定）；上線後在正式站驗收六堂；完整的 WebKit 與 Firefox 檢查；RWD10 `rwd10-ex-sizes` 在 Safari 答對也不會通過（KNOWN_ISSUES P1-51），coordinator 決定交接後立刻修，用獨立的分支與 PR。
- 下一階段建議：正式站驗收與跨瀏覽器檢查用 Sonnet＋Medium（步驟固定，結果明確）；RWD10 的修正用 Sonnet＋High（共用的檢查引擎，只在一種瀏覽器出現）。

### LLM-4b、LLM-4c、LLM-4d：LLM22–LLM25（批次 161、162、163，＋4）

- 負責 Session：ML 線；分支 `llm/11-batch-4b`（LLM22、LLM23）、`llm/12-batch-4c`（LLM24、LLM25），依序接在 `llm/10-batch-4a` 之後。大型語言模型島 25／25。
- 共用檔案：`schema.ts` 的 `llmCapstone`（GEN20 若也是語言模型探索器的專題，可以沿用）、`lib/llm/golden.ts` 與 `golden-explorer.tsx`（LLM24、LLM25）。
- 內容已由 coordinator 審閱。LLM21–LLM25 同步 main `9bc3137b` 後放在同一個 PR（482 → 487），由 `llm/12-batch-4c` 推送。
- 下一步：這條線的課程已全部寫完，等合併後做正式站驗收。

### LLM-4a：LLM21（批次 160，＋1）

- 負責 Session：ML 線；分支 `llm/10-batch-4a`（接在 `llm/9-batch-3e` 之後），併入 `llm/12-batch-4c` 一起推送。課數 **＋1**：大型語言模型島 21／25。
- 新活動 `adapter-lab`，登錄在 `LLM_RENAMED`（藍圖是 `training-curves`）。`src/lib/llm/memory.ts` 的 4 bit 算法由 LLM23 沿用。
- 下一步：LLM22（`inference-lab`）。

### GEN-7、AG-1：GEN16、AG01、AG02（批次 157，476 → 479）

- 負責 Session：課程主 Session；分支 `ag/batch-157-trial`，同步 main `ee646183`；由 coordinator 合併。課數 **＋3**：AI 代理島 2／25（新開放），生成式 AI 島 16／20。
- 共用檔案：`schema.ts`（能力 `agent-explorer`、島嶼 `ai-agents`）、`lessons.ts`、`units.ts`、`index.ts`、`lesson-page.tsx`、`database-lesson.tsx`、`ml-entry.tsx`、`assemble.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照、`ml-lessons.spec.ts`，以及六份 E2E 的島嶼名單或註解。
- 已寫好、還沒發布的來源都在開發分支：AG03–AG09、AG11–AG13 與 AG14 的引擎在 `ag/8-graph`；LLM18–LLM25 在 `llm/12-batch-4c`；OPS15–OPS20 在 `ops/15-20-drafts`。
- 下一步：批次 155、156（LLM18–LLM20，ML 線）；之後 AG03–AG09、AG11–AG13。後面幾批的探索器有同樣寫法的清單（`<ul>` 沒有放記號的空間），同步時一起改成 `styles.ranking`。

### LLM-3e、LLM-3f：LLM18–LLM20（批次 155、156，476 → 479）

- 負責 Session：ML 線；分支 `llm/9-batch-3e`（接在 `llm/8-batch-3d` 之後）；由 coordinator 合併。課數 **＋3**：大型語言模型島 20／25。
- 共用檔案：和批次 152–154 相同。新活動 `guardrail-sim`、`preference-lab`、`eval-dashboard`（OPS15、LLM24 之後也用）。LLM20 的用語（離線／線上評估、人工標註、翻轉率、一致率）寫在 [LARGE_LANGUAGE_MODELS_ISLAND](../curriculum/LARGE_LANGUAGE_MODELS_ISLAND.md)，OPS15 沿用。
- 下一步：LLM21（分支 `llm/10-batch-4a`），規格見 [LLM21–LLM25](../curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md)。

### LLM-3b、LLM-3c、LLM-3d：LLM12–LLM17（批次 152、153、154，470 → 476）

- 負責 Session：ML 線；分支 `llm/8-batch-3d`（包含 `llm/6-batch-3b` 與 `llm/7-batch-3c`）；由 coordinator 合併。課數 **＋6**：大型語言模型島 17／25。
- 共用檔案：和批次 151 相同，另加 `llm-explorer.module.css`。新活動 `tool-call-trace`（AG03 之後也用）與 `rag-explorer`。`src/lib/llm/schema-check.ts` 和 AG03 的本機副本相同，改名或改錯誤訊息之前先告訴 AG 線。
- 下一步：批次 155（LLM18、LLM19，分支 `llm/9-batch-3e`）與 156（LLM20），同一個 PR。

### LLM-3a：LLM10 提示工程、LLM11 上下文與對話管理（批次 151，468 → 470）

- 負責 Session：ML 線；分支 `llm/5-batch-3a`，同步 main `40ce9904`；由 coordinator 合併。課數 **＋2**：大型語言模型島 11／25。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`schema.ts`（`token-explorer` 的新資料）、`src/lib/llm/lesson.ts`、`llm-entry.tsx`、`llm-lesson.tsx`、`llm-explorer.tsx`、`llm-explorer.module.css`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照，以及四份 E2E 的課程清單或註解。另有 `ML13.ts`、`ML22.ts` 與它們的 Python 檢查。
- 下一步：批次 152（LLM12、LLM13），分支 `llm/6-batch-3b` 已在本機完成。

### LLM-2c：LLM08 指令微調與聊天模型、LLM09 使用 LLM API（批次 143，461 → 463）

- 負責 Session：ML 線；分支 `llm/3-batch-143`，從 main `24568b6b` 開始；由 coordinator 合併。課數 **＋2**：大型語言模型島 9／25。
- 共用檔案：`schema.ts`（活動 `prompt-lab`）、`lessons.ts`、`units.ts`、`index.ts`、`llm-lazy.tsx`、`llm-lesson.tsx`、`llm-explorer.module.css`、`decoder-explorer.tsx`（按鈕列搬到 `llm-choice.tsx`）、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照，以及四份 E2E 的課程清單或註解。
- 下一步：LLM10 以後需要新的規格；加新探索器之前，先評估延後載入的入口表。

### LLM-2b：LLM06 規模法則與運算預算、LLM07 解碼策略與取樣（批次 142，459 → 461）

- 負責 Session：ML 線；分支 `llm/2-batch-142`，從 main `faa8168c` 開始；由 coordinator 合併。課數 **＋2**：大型語言模型島 7／25。
- 共用檔案：`schema.ts`（活動 `scaling-budget`）、`lessons.ts`（`LLM_ON_ML`）、`units.ts`、`index.ts`、`ml-entry.tsx`、`ml-lesson.tsx`、`llm-lazy.tsx`、`llm-explorer.tsx`（四個小函式搬到 `llm-words.ts`）、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照，以及六份 E2E 的課程清單或註解。
- 下一步：批次 143（見上）。

### LLM-2a：LLM04 用 Transformer 做語言模型、LLM05 預訓練目標與資料（批次 141，456 → 458）

- 負責 Session：ML 線；分支 `llm/2-batch-141`，從 LLM-LAZY（#298）的 head `da321409` 開始；由 coordinator 合併。課數 **＋2**：大型語言模型島 5／25。
- 共用檔案：`lessons.ts`（`LLM_ON_ML`）、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照、`e2e/curriculum.spec.ts` 與 `e2e/navigation.spec.ts` 的註解。
- LLM04 先以 NumPy 發布（coordinator 同意）；PyTorch 的訓練示範要使用者本人同意，同意才另開 +0 的 PR。
- 下一步：批次 142（見上）。

### 整合（課程主 Session）

- 負責 Session：課程主 Session（e6aa096c）。
- 分支與 worktree：`docs/integration-protocol`（本節）；worktree `web`。
- 基準與 HEAD：main `ee3d935`。
- 工作：本協定；寫死課數的稽核（〈寫死課數的稽核〉）與之後只改測試的 PR；每次合併後確認 main 的 CI 與部署；E2E 的可靠性（`case-board-hydration` 的路由處理在 teardown 時的競爭，2026-12-09 發現，另開 PR 修正）。
- 下一步整合動作：等 #145 合併後，請 #143、#144 依序同步。

### 跨瀏覽器的輸入轉接（已合併）

- 分支：`test/browser-neutral-input`；PR #146 → main `ee3d935`（合併前 main 是 `1da26be`；合併時在公告之後確認 main 沒有改變）。
- 新發布的課：無；加強的既有課：無；課數 ＋0。
- 共用檔案：`e2e/curriculum.spec.ts`、`e2e/navigation.spec.ts`、`e2e/case-analysis.spec.ts`、`e2e/webcode-lessons.spec.ts`、`e2e/case-board-hydration.spec.ts`，新增 `e2e/browser-input.ts`；TESTING_STATUS、KNOWN_ISSUES、CROSS_BROWSER_ACCEPTANCE。
- 後續（另開任務，等負責人開始）：P1-40 的焦點修正、水合之前的操作遺失、首頁到 `/regions/ai` 的延遲。

### OPS-1：AI 工程與 MLOps 島 OPS01–OPS04（批次 79）

- 負責 Session：AI 工作流（「Logic Island 多群島學習架構 v2 規劃」的 fork）。它之後接著做雲端基礎設施島（CLD-0，再分批發布 CLD01–CLD15）；2026-12-09 與課程主 Session 確認由它負責，避免兩個 Session 改同一組終端機與 devops-explorer 引擎。
- 分支與 worktree：`ops/1-batch-1`；舊位置的 `logic-island-cn0`（WORKTREE_LIFECYCLE 的 Pending Migration）。
- 基準與 HEAD：main `0765e42`；推送的 `5bc5e20`（正在併入 `ee3d935`）。
- PR：#145。
- 共用檔案：`schema.ts`（`ISLAND_IDS` 加入 `ai-engineering`、前綴 OPS）、`lessons.ts`、`units.ts`、`index.ts`、`course-production.json`、`island-capabilities.json`、進度文件、COURSE_INVENTORY／SPEC、課數與順序的測試（curriculum、world*、island-registry、region-overview、regional-world、各能力測試）、`e2e/curriculum.spec.ts`、`e2e/navigation.spec.ts`、`e2e/island-interactions.spec.ts`。
- 新發布的課：OPS01、OPS02、OPS03、OPS04；加強：無；課數 **＋4**（318 → 322；AI 群島 29／160）。
- 能力相依：只用既有的能力，沒有改引擎；OPS05 之後等 DL08。
- CI 與部署：併入 `ee3d935` 之後的 `a03ccdb`，`gates` 與 Vercel 通過。
- **已合併**：#145 → main `8278a5b`（2026-12-09）；322／520，AI 群島 29／160，規劃中的島 7 → 6。Production 驗證由 AI 工作流進行。
- 下一步整合動作：#143、#144 併入 `8278a5b` 後依序合併。

### MIS-4a：CA10 供應鏈模擬與倉儲 SQL 資料集

- 負責 Session：ca10-mis4。
- 分支與 worktree：`mis/4a-ca10`；worktree `mis4`。
- 基準與 HEAD：main `0765e42`；`7d41f2e`。
- PR：#143。
- 共用檔案：`lessons.ts`、`island-capabilities.json`、TESTING_STATUS、`e2e/case-analysis.spec.ts`。
- 新發布的課：無（引擎與資料集）；加強：無；課數 **＋0**（`lessonStatus` 與版號都沒有改，2026-12-09 以 diff 確認）。
- 能力相依：CA10 本身；MIS10–MIS14 要用它。課程頁的初始 JavaScript 多 261 bytes（gzip 290），只有延遲載入的 loader；整合負責人依 MIS0 §7 接受，不是負責人的決定。
- CI 與部署：`7d41f2e` 的 `gates` 通過。
- 下一步整合動作：等 #145 合併 → 併入 main、重跑 → 合併 → 公告。之後是 MIS10–MIS14 的批次（預計 ＋5；批次編號以當時 main 的最大編號加 1，草稿暫用 80）。

### MD2：流程圖引擎（BPMN 的 pool 與 lane、DFD 的層級與平衡）

- 負責 Session：md2-engine。
- 分支與 worktree：`md2/flow-engine`；worktree `md2`。
- 基準與 HEAD：main `0765e42`；`79f37ec`。
- PR：#144。
- 共用檔案：`lessons.ts`、`schema.ts`、`src/content/world/activities.ts`、`island-capabilities.json`、TESTING_STATUS、KNOWN_ISSUES。
- 新發布的課：無；加強：無；課數 **＋0**（2026-12-09 以 diff 確認）。
- 能力相依：MD2 本身；SA07（＋1）、MIS04 與 MIS08 的 BPMN 加強（＋0，升為 1.1.0）要用它。
- CI 與部署：`79f37ec` 的 `gates` 通過。
- 下一步整合動作：等 #145 合併（#143 若先準備好就排在 #143 之後）→ 併入 main、重跑 → 合併 → 公告。之後 SA07 與 MIS04、MIS08 的加強。

### DSY-1：設計系統島 DSY01–DSY03（批次 80）

- 負責 Session：課程主 Session（e6aa096c）。分工（2026-12-09 確認）：DSY 課程與 `web-code` 的實作由本 Session 負責；MD2 與 `process-model` 由 md2-engine 負責；CLD 由 AI 工作流負責。
- 分支與 worktree：`dsy/1-batch`；worktree `dsy`。疊在 `dsy/w18d-token-controls`（#152，W18d 的 token 控制項）與 `test/derived-counts`（#150，由課目錄算出的課數）之上；兩者合併之後，這兩段 commit 會從本 PR 的差異消失。
- 共用檔案：`schema.ts`（`ISLAND_IDS` 加入 `design-systems`、前綴 DSY）、`lessons.ts`、`units.ts`、`index.ts`、`course-production.json`、`island-capabilities.json`、兩個進度文件、COURSE_INVENTORY／SPEC、島嶼順序與清單的測試（curriculum、world、world-catalog、world-paths、island-registry、island-interactions、region-overview、sa／mis／ui／ixd／webcode-capability）、route-contract 的快照、`e2e/curriculum.spec.ts`、`e2e/case-analysis.spec.ts`、`e2e/island-interactions.spec.ts`、`e2e/webcode-lessons.spec.ts`。
- 新發布的課：DSY01、DSY02、DSY03；加強：無；課數 **＋3**（333 → 336，CLD-1、MIS-4b、CLD-2、SA07 先合併；數位設計群島 29 → 32／56）。
- 能力相依：W18d（#152）。DSY11 要等 MD2 的 `process-model` 整合並驗證，DSY12 在 DSY11 之後；其他課不等 DSY11。
- 與 CLD 的交會：CLD 也會在 `ISLAND_IDS` 加一座島；後合併的一方更新島嶼順序與島數的清單（2026-12-09 與 AI 工作流確認）。
- 下一步：DSY-2，見下一節。

### DSY-2：設計系統島 DSY04–DSY06（批次 85）

- 負責 Session：課程主 Session（e6aa096c），與 DSY-1 相同。
- 分支與 worktree：`dsy/2-batch`，worktree `dsy`。原本疊在 `dsy/1-batch` 之上；DSY-1 已合併（#160，`2bdebe5`），2026-12-11 併入 main `a0bca32`（DSY-1、CLD-3a、MIS-BPMN）之後才開 PR，由 coordinator 合併。
- 共用檔案：`lessons.ts`（DSY04–DSY06 的大綱；`DSY_SHAPES` 的 DSY05 由 CA3 改為 CA7，DSY06 加上 W15）、`units.ts`（新單元「元件：結構、狀態與 API」）、`index.ts`、`course-production.json`、`island-capabilities.json`、兩個進度文件、COURSE_INVENTORY／SPEC。
  - 測試清單：curriculum、dsy、mis、sa、ui、ixd、webcode-capability、webcode-states（DSY05 強制狀態）、route-contract 的快照。
  - E2E：case-analysis、curriculum（320／375／390 px）、webcode-lessons。
- 新發布的課：DSY04、DSY05、DSY06；課數 **＋3**（設計系統島 3 → 6／12；已發布 338 → 341；數位設計群島 32 → 35／56）。
- 加強：IXD12 的延伸閱讀有一處把島名寫成「使用者經驗島」，改為「UX 研究島」，與 IXD01、IXD03、IXD05 及 planning-data.json 一致（只改文字；MD2 Session 發現）。
- 批次編號 85：80–84 已由 DSY-1、MIS-4b、CLD-1、SA07、MIS-BPMN 保留（2026-12-09 與各 Session 確認）。
- 下一步：DSY-3（DSY07–DSY10，DSY10 先做 token 管線頁面的探針）。整理期間 coordinator 暫停新的批次，DSY-3 等它解除。DSY11 需要的 SA07（#154，`1045150`）已發布、`process-model` 已實作，技術上不再受阻。

### DSY-3：設計系統島 DSY07–DSY10（批次 89）

- 負責 Session：課程主 Session（e6aa096c），與 DSY-1、DSY-2 相同。
- 分支與 worktree：`dsy/3-batch`，worktree `dsy`，從 main `2e30f8b` 開始；由 coordinator 依 D-12 啟動與合併。
- 共用檔案：`lessons.ts`（DSY07–DSY10 的大綱；`DSY_SHAPES` 的四列不變）、`units.ts`（元件單元改名為「元件：結構、API 與無障礙」並加入 DSY07；新單元「文件、版本與輸出管線」）、`index.ts`、`course-production.json`、`island-capabilities.json`、兩個進度文件、COURSE_INVENTORY／SPEC。
  - 測試清單：curriculum、dsy、mis、sa、ui、ixd、webcode-capability、webcode-states（DSY07 強制鍵盤焦點）、route-contract 的快照。
  - E2E：case-analysis、curriculum（320／375／390 px）、webcode-lessons（HTML 片段的測試改成 IXD 與 DSY 共用的函式，IXD 的清單與斷言不變）。
- 新發布的課：DSY07、DSY08、DSY09、DSY10；課數 **＋4**（設計系統島 6 → 10／12；已發布 341 → 345；數位設計群島 35 → 39／56）。
- 加強：DSY06 的規格表有一格把按鈕的 `variant` 寫成 `secondary`，改為 `quiet`，和 DSY05 教的變體一致（只改文字；沒有練習或測驗用到）。
- 批次編號 89：86–88 是其他工作流保留或已用的編號，依 coordinator 的分配。
- 合併：#171，main `94cbe9a`（2026-12-11）；Production 驗證通過，紀錄在 TESTING_STATUS。
- 下一步：DSY-4（批次 90），見下一節。

### DSY-4：設計系統島 DSY11–DSY12（批次 90）

- 負責 Session：課程主 Session（e6aa096c），與 DSY-1 到 DSY-3 相同；由 coordinator 合併。
- 分支與 worktree：`dsy/4-batch`（#180），worktree `dsy`，從 main `94cbe9a` 開始，#172、#179 合併後併入 main `f93ed2f`。
- 共用檔案：`lessons.ts`（`DSY_SHAPES` 加 DSY11、DSY12；`dsyFromBlueprint` 認得 MD1、MD2）、`units.ts`（新單元「治理與綜合專題」）、`index.ts`、`course-production.json`、`island-capabilities.json`（本島改為 `ready`）、兩個進度文件、COURSE_INVENTORY／SPEC。
  - 測試清單：curriculum、dsy、model、mis、sa、ui、ixd、webcode-capability、webcode-states（DSY12 的挑戰強制鍵盤焦點）、world、world-catalog、region-overview、route-contract 的快照。
  - E2E：case-analysis、curriculum（320／375／390 px）、model-diagram（加 DSY11）、webcode-lessons（綜合專題與挑戰的測試改成 IXD14 與 DSY12 共用的函式，IXD14 的斷言不變）。
- 新發布的課：DSY11、DSY12；課數 **＋2**（設計系統島 10 → 12／12，完成；#179 先合併，所以已發布 349 → 351；數位設計群島 39 → 41／56）。
- 其他課的文字：DSY01、DSY09 提到 DSY11 的地方拿掉「（規劃中）」。

### UX-1：UX 研究島 UX01–UX04（批次 92）

- 負責 Session：課程主 Session（e6aa096c），與 DSY-1 到 DSY-4 同一條工作線；coordinator 於 2026-12-11 指派，由 coordinator 合併。草稿由 MD2 Session 寫在 `wip/ux-1`（`eefd740`），逐課重新核對後採用。
- 分支與 worktree：`ux/1-batch`（#183），worktree `dsy`，從 main `45e0ef9` 開始。合併順序在 #181、#178、#182 之後。
- 共用檔案：`schema.ts`（`ISLAND_IDS` 加入 `ux-research`、前綴 UX）、`lessons.ts`（`UX_SHAPES`、`uxFromBlueprint`）、`units.ts`、`index.ts`、`course-production.json`、`island-capabilities.json`、兩個進度文件、COURSE_INVENTORY／SPEC、島嶼順序與清單的測試、route-contract 的快照。
  - E2E：case-analysis、model-diagram（加 UX02）、curriculum、island-interactions、regional-world。
- 新發布的課：UX01、UX02、UX03、UX04；課數 **＋4**（UX 研究島 0 → 4／15；已發布 351 → 355；數位設計群島 41 → 45／56；開放的島 26 → 27）。
- 其他課的文字：IXD01、IXD05 提到「規劃中的 UX 研究島」的兩句改寫。
- 下一步：UX-2（見下）。

### UX-2：UX 研究島 UX05–UX09（批次 97）

- 負責 Session：課程主 Session（e6aa096c），與 UX-1 同一條工作線；coordinator 於 2026-12-11 指派，由 coordinator 合併。
- 分支與 worktree：`ux/2-batch`（備份），worktree `dsy`。coordinator 決定和 FIX-ORDER 一起合併，所以在 `fix/order-lists`（#189），commit 分開。**已合併**：main `349cc5f`（2026-12-12），Production 驗收完成。
- 共用檔案：`lessons.ts`（`UX_SHAPES` 加五列、`uxResearch` 加五堂）、`units.ts`（「質性與量化研究」到 UX06、新單元「研究整理與呈現」）、`index.ts`、`src/lib/case/chart.ts`（圖的寬度）、`course-production.json`、`island-capabilities.json`、兩個進度文件、COURSE_INVENTORY／SPEC。
  - 測試清單：curriculum、ux、ui、mis、world、world-catalog、region-overview、case-chart、route-contract 的快照。E2E：case-analysis、curriculum（320／375／390 px）。
- 新發布的課：UX05、UX06、UX07、UX08、UX09；課數 **＋5**（UX 研究島 4 → 9／15；數位設計群島 45 → 50／56）。
- 其他課的畫面：IXD12 週報草稿的圖變寬，說明不再被切掉。課文沒有改。
- 下一步（coordinator 2026-12-12 排定，都由這條工作線做）：FIX-SELECT（`fix/select-height`，選單在 WebKit 的高度，+0）→ MD6 合併 → FIX-HYDRATION（練習與觀念測驗在水合前先停用，+0）→ ENG-MD7（資訊架構樹，+0）→ UX10–UX15。

### ENG-MD7：網站地圖（`model-diagram` 的引擎階段）

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。前兩個 commit 由 SA 線的 Session 寫在 `7f19dc2f`、`eea755de`，搬到目前的 main 後再改審閱列出的六項。
- 分支與 worktree：`ux/md7-sitemap`，從 main `1ecb2b2d`（396 堂），worktree `dsy`。課數 **＋0**，沒有改任何課程。
- 共用檔案：`src/lib/model/`（新的 `sitemap-edit.ts`、`validate-sitemap.ts`）、`src/components/curriculum/model-editor.tsx`（網站地圖的控制項在新的 `model-editor-sitemap.tsx`）、`model-lesson.tsx`（編輯器上方的操作說明，只有網站地圖的不同）、`activities.ts`（`process-model` 的文字替代說明）。沒有改 `ml-parts.tsx` 與 `case-lesson.tsx` 的分類順序。
- 能力相依：UX10、UX15 需要它。練習要限制三層時，以 `rules` 打開 `ia.depth`。
- 下一步：UX-3（見下）。

### UX-3：UX 研究島 UX10–UX12（批次 113）

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。
- 分支與 worktree：`ux/3-batch`，接在 `ux/md7-sitemap` 之後，worktree `dsy`。
- 共用檔案：`lessons.ts`（`UX_SHAPES` 加三列、`uxResearch` 加三堂）、`units.ts`（新單元「資訊架構與流程」）、`index.ts`、`course-production.json`、`island-capabilities.json`（`ux-research` 改為 `ready`）、兩個進度文件、COURSE_INVENTORY／SPEC。
  - 測試清單：curriculum、ux、ui、mis、model、world、world-catalog、region-overview、route-contract 的快照。E2E：case-analysis、model-diagram（網站地圖的鍵盤步驟）、curriculum（320／375／390 px）。
- 新發布的課：UX10、UX11、UX12；課數 **＋3**（UX 研究島 9 → 12／15；數位設計群島 50 → 53／56）。
- 下一步：UX-4（見下）。

### UX-4：UX 研究島 UX13–UX15（批次 114）

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。
- 分支與 worktree：`ux/4-batch`，接在 `ux/3-batch` 之後，worktree `dsy`。
- 共用檔案：`lessons.ts`（`UX_SHAPES` 加三列、`uxResearch` 加三堂）、`units.ts`（兩個新單元）、`index.ts`、`course-production.json`、`island-capabilities.json`、兩個進度文件、COURSE_INVENTORY／SPEC。
  - 測試清單：curriculum、ux、ui、mis、sa、model、webcode、world、world-catalog、region-overview、route-contract 的快照。E2E：case-analysis、model-diagram、webcode-lessons（UX13 的面板、UX15 的五關）、curriculum（320／375／390 px）。
- 新發布的課：UX13、UX14、UX15；課數 **＋3**（UX 研究島 12 → 15／15；數位設計群島 53 → 56／56，兩者的課全部寫完）。
- **已合併**：#228，main `57e098fd`（2026-12-14）。UX 研究島 15 課與數位設計群島 56 課的正式站結案驗收完成（TESTING_STATUS〈正式站結案驗收〉），main 的完整 E2E 通過後，coordinator 宣布兩者結案。這條線接著做 FIX-TEXT-TABLES 與 CLD-3b。

### FIX-TEXT-TABLES：課文的表格在手機上不再擠成一行一兩個字

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。和 ML 的批次 116 排同一段時間：先完成檢查的先合併，後面的再同步。
- 分支與 worktree：`fix/text-tables`，從 main `57e098fd`（409 堂）開始，worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 內容：估計會被擠的表，在外框比估計寬度窄時，每一欄至少放得下三個字，放不下就在自己的框裡捲動；會捲動的框可以用鍵盤移到。做法與數字見 TESTING_STATUS〈課文的表格〉。
- 共用檔案：`lesson-page.tsx`（表格改用新的 `text-table.tsx`）、`column-width.ts`、`curriculum.module.css`（新的 `.squeezable`）。新增 `tests/text-table-width.test.tsx`、`e2e/text-tables.spec.ts`。
  - 其他工作線要注意：會捲動的課文表格現在是有名稱的 `region`（「表格：…（可左右捲動）」）。用 `getByRole('region')` 找個案表格的測試要寫明名稱。`e2e/case-analysis.spec.ts` 的表格檢查原本把所有 `region` 裡的表都當成個案表格，已改成只選個案表格，標準不變。
  - 測試要在課程頁加樣式時，用 `e2e/browser-input.ts` 的 `addStyle`，不要用 `page.addStyleTag`：範例刻意印出 CSP 訊息的課（MOB13）會讓它隨機中止（`fix/mob13-tables`，2026-12-15）。

### NARROW-200：七堂在 320 px、文字 200% 時不再水平捲動

- 負責 Session：SA 線（side session）；由 coordinator 合併。coordinator 於 2026-12-15 指派（LEGEND-WRAP 量到的 13 堂中，網頁預覽 6 堂歸 UX 線，其餘 7 堂歸這裡）。
- 分支與 worktree：`fix/narrow-200`，從 main `d6439bfd`（#247 之後）開始，2026-12-15 同步 main `49000061`（#252 之後，429 堂，含 #251 的分支），worktree `part-failure`（沿用）。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`network-protocol.module.css`（`.panels` 的欄寬）、`curriculum.module.css`（`.callout strong` 的斷行、`.pgArg` 有數字欄位時可換行）、`case-board.tsx`（排序卡片的文字包成一個 `span`）。新增 `e2e/large-text.spec.ts`（每一堂已發布的課），LEGEND-WRAP 在 `e2e/model-diagram.spec.ts` 的測試併入這裡。
- 其他工作線要注意：
  - 新的課會自動進入 `e2e/large-text.spec.ts`：在 320 px、文字 200% 時頁面不能水平捲動。寬的表格、終端機紀錄放在自己會捲動的框裡就可以。
  - FE09–FE13、FE15 原本在這個測試裡是預期失敗，已由 FE-NARROW 修正並拿掉（2026-12-15）。
  - 排序卡片的文字現在是一個 `span`：測試要找卡片文字時，對 `[class*=_orderText]` 的 `textContent` 不變。

### LEGEND-WRAP：符號說明在窄螢幕、大字時換行

- 負責 Session：SA 線（side session）；由 coordinator 合併。PART-FAILURE 測試時發現，coordinator 於 2026-12-15 指派。
- 分支與 worktree：`fix/legend-wrap`，2026-12-15 同步 main `58ae3498`（#244 之後，422 堂），worktree `part-failure`（沿用，沒有另開）。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`db-activities.module.css`（`ul.erLegend li`，ER 圖與建模圖的符號說明共用）、`e2e/model-diagram.spec.ts`（新增一項，逐課執行）。
- **已合併**：#247，main `d6439bfd`（2026-12-15，課數不變，422 堂）。
- 其他工作線要注意：課程頁的 `.lesson li` 有自己的 `overflow-wrap`，和元件的 `.x li` 同一個權重時，誰贏要看樣式檔的先後；要確定生效就提高權重，並在正式建置上確認，不要只用測試時插入的樣式判斷。

### TERMINAL-PREFETCH：側欄的課等終端機好了才先取

- 負責 Session：SA 線（side session）；由 coordinator 合併。
- 分支與 worktree：`perf/terminal-prefetch`，2026-12-16 同步 main `24568b6b`（461 堂），worktree `part-failure`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`site-sidebar.tsx`（課程連結的 `prefetch`）、`terminal-lazy.tsx`。新增 `src/components/nav/links-wait.ts`。
- 其他工作線要注意：其他很大的部分也要側欄等它時，在那個部分的位置呼叫 `useLinksWait()`，好了或失敗時呼叫 `linksMayGo()`。目前只分「等」與「不等」一種狀態；有第二個這樣的部分之前，要先把兩個檔案的狀態分開。
- 慢速網路的時間已量（2026-12-16）：可以使用的時間沒有一項變慢，終端機課直接開啟快約 1.5 秒；側欄的課全部先取完晚約 2–3 秒。

### TERMINAL-LAZY：終端機引擎只在有終端機的頁面下載

- 負責 Session：SA 線（side session）；由 coordinator 合併。
- 分支與 worktree：`fix/terminal-lazy`，2026-12-15 同步 main `718b2aec`（435 堂），worktree `part-failure`。課數 **＋0**，沒有改任何課程內容。
- **已合併並上線**：#265，main `09428dec`（2026-12-15）。正式站的結果在 TESTING_STATUS〈TERMINAL-LAZY〉。
- 共用檔案：`database-lesson.tsx`、`code.tsx`、`visualizations.tsx`、`part-boundary.tsx`、`hydration-gate.tsx`、`terminal-lesson.tsx`、`schema.ts`（常數移到 `page-values.ts` 並照樣轉出）、`tool-lab-page.tsx`、`terminal-lab.tsx`。新增 `part-alone.tsx`、`terminal-lazy.tsx`、`terminal-view.tsx`、`terminal-lab-lazy.tsx`、`page-values.ts`、`src/lib/terminal/tree.ts`。
- 其他工作線要注意：
  - 課程頁的瀏覽器元件需要 `schema.ts` 的常數時，放進 `page-values.ts` 再從那裡拿；直接從 `schema.ts` 拿值會把所有引擎帶回每一堂課，單元測試會失敗。
  - 很大的部分可以用 `alone(dynamic(…), { words, height })` 加上載入提示；`height` 不要超過那個部分本身的高度。
  - 實驗頁用 `part-alone.tsx` 的 `aloneWith()` 和自己的樣式，不要引入 `part-boundary.tsx` 或 `hydration-gate.tsx`。
- 下一步：見下面的 P0。

### P0：DevOps 探索器只在用到的課下載

- 負責 Session：SA 線（side session）；由 coordinator 合併。
- 分支與 worktree：`perf/devops-lazy`，2026-12-15 同步 main `c018246f`（441 堂），worktree `part-failure`。課數 **＋0**，沒有改任何課程內容。規格在 [OPS5_ENGINES](../curriculum/OPS5_ENGINES.md) 的 P0。
- 共用檔案：`devops-lesson.tsx`（改從 `devops-lazy.tsx` 拿元件）、`e2e/terminal-files.spec.ts`（也檢查 DevOps 的檔案，並改了讀頁面與等待的方法）、`tests/terminal-lazy.test.ts`（共用的函式搬到 `tests/support/client-parts.ts`）。`devops-explorer.tsx` 拆成 `deployment-history.tsx`、`rollout-simulator.tsx` 與 `devops-exercise.tsx`，新增 `devops-lazy.tsx`。部署模擬的三個函式從 `src/lib/devops/check.ts` 搬到 `rollout-check.ts`（`check.ts` 照樣轉出）。
- 其他工作線要注意：
  - 新的 DevOps 探索器（D2a、D7–D9）在 `devops-lazy.tsx` 加一行，不要從 `devops-lesson.tsx` 直接引入；`tests/devops-lazy.test.ts` 會擋下。探索器也不要引入 `check.ts`，它檢查每一個階段，會和練習框的那一份重複。
  - 元件改成按需載入時，它的樣式檔會排到最後，和課程頁同權重的規則會改成它贏。在 `*-lazy.tsx` 裡先引入那個樣式檔，再引入 `part-boundary`，先後就和原來一樣。
  - 寫 E2E 時不要用 `networkidle` 代表「頁面要完了」：慢的機器上它可能在頁面的程式開始前就發生，之後立刻回傳。`terminal-files.spec.ts` 的 `settled` 是自己數請求。
  - 先取的網址在兩種建置不同：靜態輸出是 `/x/__next.….__PAGE__.txt`，`next start` 是 `/x`。要認出先取，看請求的 `next-router-segment-prefetch` 標頭。看請求的 E2E 兩種建置都要跑，main 的完整 E2E 用的是 `next start`，PR 的 gates 不跑瀏覽器測試。
- 下一步（coordinator 2026-12-15 決定）：首頁地圖的停頓（「AI 群島入口」按下後沒有反應的原因：地圖畫第一張時頁面停下來等顯示卡）→ OPS06，等 CI 的空檔做 TERMINAL-PREFETCH → OPS07–OPS14 → LLM04–LLM09（方案 A）。

### PRESS-KEPT：按著按鈕時上面的部分載入完成，按下去照樣有作用

- 負責 Session：SA 線（side session）；由 coordinator 合併。
- 分支與 worktree：`fix/press-kept`，2026-12-16 同步 main `7f70e31c`，worktree `press-kept`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`part-boundary.tsx`、`case-lazy.tsx`、`terminal-lab-lazy.tsx`（載入說明各加一個 `usePressKept()`，文字與樣式不變；`part-alone.tsx` 沒有改）、`e2e/terminal-files.spec.ts`（記錄請求的函式搬到 `e2e/requests.ts`，原文不變）。新增 `press-kept.ts`。
- 其他工作線要注意：
  - 新的「正在載入」說明用 `alone(dynamic(…), { words, height })` 就有這個行為；自己寫載入說明的元件要呼叫 `usePressKept()`。
  - 一頁有好幾個同類的部分時，E2E 不要用 `.first()` 又按又檢查：它們會分批出現，前後兩次的「第一個」可能不是同一個。用標題或 id 指名。
- **已合併**：#284 → main `91129344`（2026-12-16），正式站抽查通過。
- 下一步：OPS06（批次 137，已合併）。首頁地圖的停頓已結案（2026-12-16）：維持 main 的做法，原因與試過的修正在 [KNOWN_ISSUES](KNOWN_ISSUES.md) 的「首頁按『AI 人工智慧群島』」那一項；程式只留在本機分支 `fix/home-map-first-picture`（`a66186e6`），不要刪除。

### CLICK-LOST-B：網頁課程的預覽先留好高度

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。
- 分支與 worktree：`fix/preview-heights`，2026-12-15 同步 main `b5735f50`（431 堂），worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`webcode-lesson.tsx`、`webcode-lesson.module.css`、`database-lesson.tsx`（只加預留的高度）、`package.json`（新指令 `preview-heights`）。新增 `src/lib/webcode/preview-heights.ts`、`src/content/curriculum/preview-heights.json`、`scripts/preview-heights/`、`tests/preview-heights.test.ts`、`e2e/preview-heights.spec.ts`。改了 SA 線的 `e2e/large-text.spec.ts`（等文字真的放大才量），共用的等待放在 `e2e/large-text.ts` 與 `e2e/web-previews.ts`。
- 寫 E2E 時：換樣式或剛載入之後要量畫面，先呼叫 `browser-input.ts` 的 `drawn()`。測試都開著「減少動態效果」，`globals.css` 的 0.01 ms 轉場讓新樣式到下一個畫格才生效。
- 其他工作線要注意：
  - 新增或修改網頁預覽（範例或練習的檔案、起始內容、`widths`、`height`、`setup`）之後，在 Mac 上執行 `pnpm preview-heights <課號>` 並提交 `preview-heights.json`，否則單元測試失敗。main 的 E2E 另外在 Linux 上擋：一頁累計移動超過 22 px 就失敗（2026-12-16 起）。
  - 改到畫預覽的共用程式（`scripts/preview-heights/marks.ts` 的 `DRAWING_FILES`）時，執行 `pnpm preview-heights --all`。
  - `[data-web-preview]` 裡最後一個元素（`[data-kept]`）是預留的空白。不要把 `container-type` 放在預覽 iframe 的任何一層外面。
  - TERMINAL-LAZY 也會改 `database-lesson.tsx`，等這一項合併後再同步。
- 下一步：WEBKIT-PREVIEW（見下一節）→ `text-tables.spec.ts` 的 MOB13 → FE09–FE13、FE15 的編輯框過寬 → CLD11–CLD15（SYS 區結案）。

### WEBKIT-PREVIEW：在 WebKit 看得到網頁預覽的錯誤，FE12 的測試跑得完

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。
- 分支與 worktree：`fix/webkit-preview`，從 `fix/preview-heights`（#259，已合併）開出，已同步 main `09428dec`；worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`src/lib/webcode/frame.ts`、`harness.ts`、`modules-frame.ts`、`tests-frame.ts`、`webcode-lesson.tsx`、`preview-heights.json`、`scripts/preview-heights/`、`e2e/browser-input.ts`、`tests/support/webcode-browser.ts`、`tests/webcode-runner.test.ts`。新增 `src/lib/webcode/frame-page.ts`、`tests/support/webcode-isolation.ts`、`e2e/preview-isolation.spec.ts`。
- 使用者指定的兩項合併條件（沙盒隔離實測、FE11 晚到回應的瀏覽器測試）都已補上，結果在 [TESTING_STATUS](TESTING_STATUS.md)。
- 其他工作線要注意：
  - 預覽頁的網址在 WebKit 是 `data:text/html`，其他瀏覽器是 `about:srcdoc`。測試要分辨預覽頁自己的訊息時，用 `browser-input.ts` 的 `isSiteConsoleError`，不要自己比對 `about:srcdoc`。
  - 預覽頁裡不要靠相對網址解析出完整網址：`data:` 網址的頁面沒有可用的基底網址。目前沒有課程這樣做。
  - 在框架裡執行的程式，不要用一連串 0 ms 的 `setTimeout` 接續很多步；框架不在畫面裡時，WebKit 每步會等 1 秒。
  - 在框架裡算時間上限，用 harness 的 `realNow()`，不要用 `Date.now()`：學習者的測試可以把它換掉。
  - 改到沙盒屬性、頁面的 CSP 或訊息的檢查時，跑 `webcode-runner.test.ts`（CI 的 Chromium）與 `e2e/preview-isolation.spec.ts`（五種瀏覽器設定）。
  - 既有的限制（框架自己換網址、`<head>` 之前的指令稿、WebRTC）記在 KNOWN_ISSUES P1-44，這個 PR 沒有處理。

### P1-44：網頁預覽的對外連線

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。
- 分支與 worktree：`fix/preview-network`，2026-12-16，worktree `dsy`。課數 **＋0**，沒有改任何課程內容。結果在 [TESTING_STATUS](TESTING_STATUS.md)，擋不住的部分在 KNOWN_ISSUES P1-44。
- 共用檔案：`src/lib/webcode/lesson.ts`（`webDocument`、新的 `pageFront` 與 `WEB_FRAMES`）、`lesson-page.tsx`（一個 `<meta>`）、`preview-heights.json`（只有記號）、`tests/support/webcode-isolation.ts`、`e2e/preview-isolation.spec.ts`。新增 `tests/lesson-page-frames.test.tsx`。
- 其他工作線要注意：
  - 有網頁預覽的課程頁有 `frame-src data:`。**瀏覽器不會在站內換頁時收回 `<meta>` 的規則**：開過網頁課之後，同一個分頁的其他頁面也不能用 `<iframe src>` 載入 `data:` 以外的網址，直到重新載入。現有的框架都用 `srcdoc`，不受影響；要新增有網址的框架時先提出。
  - 不要把預覽寫成「不能連線」或「完全隔離」。可以寫「讀不到本站的資料」。
  - 網站開始儲存、分享或顯示別人寫的程式之前，先重新評估對外連線（KNOWN_ISSUES 的〈P1-44 的 WebRTC 評估〉與〈P1-44 的預先連線〉）。

### WEBRTC-ISOLATION：預覽頁不能再用 WebRTC

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。使用者 2026-12-16 指示另開安全分支。
- 分支與 worktree：`security/webrtc-isolation`，接在 `ci/isolation-browsers`（#317）之後，worktree `dsy`。課數 **＋0**。課程只改一處：WEB08 加一則說明（程式加進頁面的 `<script>` 不會執行），版本 1.0.1。
- 共用檔案：`src/lib/webcode/lesson.ts`（CSP 改成雜湊清單）、`harness.ts`（主控台說明哪些程式沒有執行）、新檔 `script-policy.ts`。測試：`tests/support/webcode-isolation.ts`、`webcode-frame-page.ts`、新檔 `webcode-plain.ts` 與 `tests/webcode-script-policy.test.ts`。
- 其他工作線要注意：
  - **預覽文件組好之後不能再加 `<script>` 或改裡面的程式**：雜湊對不上就不會執行。要加的東西放進 `webDocument`，由它最後計算清單。
  - 測試要在預覽頁裡多放一段程式時，放在 CSP 的 `<meta>` 之前。
  - 比對整份文件的文字時，用 `tests/support/webcode-plain.ts` 的 `plainDocument`。
  - 新課不要用程式建立 `<script>`，也不要分段拼出 `onclick` 這類屬性。
  - 仍然不能寫成「不能連線」或「完全隔離」：預先連線沒有擋住（KNOWN_ISSUES〈P1-44 的預先連線〉）。

### FE-NARROW：窄螢幕、大字時不再比畫面寬的 14 堂課

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併。
- 分支與 worktree：`fix/fe-narrow`，2026-12-15 同步 main `b7514e2a`（#267 之後，439 堂），worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`globals.css`（每一頁的滑桿可以變窄）、`webcode-lesson.module.css`、`webcode-next.module.css`、`preview-heights.json`、`scripts/preview-heights/`、`e2e/large-text.spec.ts`。
- 其他工作線要注意：`large-text.spec.ts` 不再有預期失敗的課，新課在 320 px、文字 200% 比畫面寬就會失敗。CI 只用 Chromium，改到輸入欄的共用樣式時要在本機用 Firefox 再跑一次。
- 下一步：E43a → E43b → CLD11 → CLD12、CLD13 → CLD-6（RTO 欄位，CLD14、CLD15）→ SYS 區結案驗收。

### PART-FAILURE：課程的某個部分沒有載入時，只有那個部分說明

- 負責 Session：SA 線（side session）。修正由 UX 線（課程主 Session，e6aa096c）完成，coordinator 於 2026-12-15 改交 SA 線補足與推送；由 coordinator 合併，排在 CLICK-LOST-A（#240）之後。
- 分支與 worktree：`fix/part-failure`，2026-12-15 同步 main `d34d6ec8`（420 堂），worktree `part-failure`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`db-lazy.tsx`、`sql-lazy.tsx`、`model-lazy.tsx`、`ml-lazy.tsx`、`webcode-lesson.tsx`（兩個分開載入的部分）、`case-lazy.tsx`（改用共用的說明）。新增 `part-boundary.tsx`、`e2e/part-failure.spec.ts`、`tests/part-boundary.test.tsx`。
- **已合併**：#244，main `58ae3498`（2026-12-15，課數不變，422 堂）。
- 其他工作線要注意：課程元件新增 `dynamic()` 時要包在 `alone()` 裡（`part-boundary.tsx`），或在 `import()` 的第二個參數自己處理失敗，否則單元測試會失敗。新的機器學習與生成式 AI 探索器照舊放在 `ml-entry.tsx`，不用另外處理。要自己寫失敗的文字時，用 `<PartFailed>文字</PartFailed>`，不要另寫一份說明與按鈕。

### CLICK-LOST-A：載入說明不再佔用版面

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併，排在 LIST-MARKERS（#239）之後。coordinator 於 2026-12-15 看過截圖，外觀不再更動。
- 分支與 worktree：`fix/steady-notes`，接在 `fix/list-markers` 之後，2026-12-15 同步 main `3c47b08d`（#239 合併後，420 堂），worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`hydration-gate.tsx`（`LoadingNote`、新的 `LOADING_BAR`）、`curriculum.module.css`（載入說明與底部提示）。新增 `e2e/steady-notes.spec.ts`；更新練習、個案與探索器載入的 E2E 與單元測試。
- 其他工作線要注意：
  - 「正在載入」的說明現在只給朗讀軟體讀，看得見的是畫面底部的一條提示。測試要檢查看得見的提示時，用 `LOADING_BAR` 與 `[data-loading-bar]`，不要對說明用 `toBeVisible()`。
  - 新的停用區塊照舊用 `LoadingGate` 或 `HydrationGate`，提示會自動出現，不用另外加。
- 下一步：CLD-4 → CLICK-LOST-B（[方案](../planning/CLICK_LOST_B_PLAN.md)）。PART-FAILURE（探索器載入失敗，`fix/part-failure`）由 coordinator 於 2026-12-15 改交 SA 線，等這一項合併後同步。
- **已合併**：#240，main `d34d6ec8`（2026-12-15，課數不變，420 堂）。正式站抽驗通過：手機 WebKit 31 passed、1 skipped（「手機底部的安全區」在 WebKit 本來就略過），手機與桌機 Chromium 64 passed。

### CLD-4（二）：雲端基礎設施島 CLD09、CLD10（批次 122）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。
- 分支與 worktree：`cld/4-lessons`，接在 `cld/4-terraform` 之後，2026-12-15 同步 main `ad09639f`（#242 合併後，420 堂），worktree `dsy`。課數 **＋2**（420 → 422）。批次 117–120 由 coordinator 分給 GEN 線，121 是 CLD08，所以這一批用 122。
- 共用檔案：課程登錄（`index.ts`、`lessons.ts`、`units.ts`）、`course-production.json`、`island-capabilities.json`、兩份進度文件、COURSE_INVENTORY、`route-contract` 快照、`curriculum`、`world-paths` 與 `cloud-capability` 的測試、`navigation` 與 `curriculum` 的 E2E，以及 `terraform-checks.ts`（`tf-plan` 多了 `planned`）。
- 其他工作線要注意：
  - 路線 M（雲端與 DevOps 基礎）48 堂全部開放，`e2e/navigation.spec.ts` 不再能用它檢查「規劃中」的課。
  - `terraform` 練習要檢查「套用之後的值」時，用 `tf-plan` 的 `planned`；只比較新增、修改、刪除的數量，變數寫錯也會通過。
- 下一步：CLICK-LOST-B（[方案](../planning/CLICK_LOST_B_PLAN.md)）。CLD11 起（state 與模組、監控與成本）還沒有排程。

### STEADY-REQUESTS：輪詢範例的「網路請求」固定高度（+0）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。
- 分支與 worktree：`fix/steady-requests`，worktree `dsy`，接在 REDUCED-MOTION 之後。課數不變。
- 共用檔案：`webcode-lesson.tsx`（「網路請求」的清單抽成一個元件）、`webcode-lesson.module.css`、`preview-heights.json`（MOB01、MOB10、MOB13）。沒有動載入、沙盒與 `frame.ts`。
- 下一步：WebKit／Firefox 隔離測試的獨立工作。

### ISOLATION-BROWSERS：WebKit 與 Firefox 的預覽隔離測試（+0）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。
- 分支與 worktree：`ci/isolation-browsers`，worktree `dsy`。課數不變，沒有改網站的程式。
- 共用檔案：`.github/workflows/e2e.yml`（多一個獨立的工作，原有的不變）、`tests/support/webcode-isolation.ts`（Chromium 的 `webcode-runner` 也用）、`e2e/browser-input.ts`、`e2e/engine-noise.ts`、`e2e/curriculum.spec.ts`。
- 不是 `gates` 的必要項目；在 main 跑一段時間、確認穩定之後，由 coordinator 決定要不要升級。

### REDUCED-MOTION：減少動態效果的轉場（+0）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。
- 分支與 worktree：`fix/reduced-motion`，worktree `dsy`，接在 LEGEND-NARROW 之後。課數不變。
- 共用檔案：`globals.css` 一條規則；`lesson-page.tsx`、課綱、區域頁、`/learn` 兩個元件與工具實驗室的 `<main>` 各多一個類別。首頁、地圖與考試頁的內容沒有動，只有 `<html>` 在所有頁面都不轉場。
- 以後新增的閱讀頁要在 `<main>` 加 `reading-page`；有 3D 地圖名牌的頁面不要加。不要改用 `:has()` 選取整頁（見 TESTING_STATUS〈REDUCED-MOTION〉）。

### LEGEND-NARROW：WebKit 變窄之後的題目標題（+0）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。
- 分支與 worktree：`fix/legend-narrow`，worktree `dsy`，接在 CLD15 之後。課數不變。
- 共用檔案：`globals.css`（一條 `legend{width:fit-content}`）、`case-board`、`db-activities`、`ml-explorer`、`webcode-controls`、`playground` 的 CSS module，`checkpoint-explorer.tsx`、`grid-lab.tsx`（各多一層容器）。沒有動 `case-lazy.tsx`、`part-boundary.tsx`、`press-kept.ts`。
- 以後有標題的 `fieldset` 不用 `grid`，`tests/fieldset-layout.test.ts` 會擋。

### CLD-6（三）：CLD15 綜合專題（批次 144，455 → 456），SYS 區 89／89

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。
- 分支與 worktree：`cld/6c-capstone`，worktree `dsy`，接在 E44（#295）之後。課數 **＋1**：雲端基礎設施島 15／15，系統與雲端工程群島 89／89。
- 批次編號 144：141–143 預定給 LLM04–LLM09。
- 共用檔案：`database-lesson.tsx`（只改練習的順序：同一頁有終端機練習時，選復原方案的題目排在後面；目前只有 CLD15 兩種都有，其他課的順序不變）、`lessons.ts`、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`，以及 `recovery-plans.spec.ts`（改成以模擬器的答案為準，CLD14 與 CLD15 共用）、`navigation.spec.ts`、`world.test.ts`、`region-overview.test.ts`（這座島與這一區改成全部開放）。引擎沒有改。
- 下一步：SYS 區結案驗收（正式站上線之後）→ REDUCED-MOTION。

### ANSWER-BOXES：手機上練習表格的答案格（+0）

- 負責 Session：SA 線；由 coordinator 合併。課數不變。
- 共用檔案：`devops-explorer.module.css`（加一條規則）。新檔 `e2e/answer-boxes.spec.ts`。
- 新的 DevOps 課若有表格練習，這個測試會自動檢查；標題仍以短為好。

### OPS-5：OPS08 自動擴展與負載管理（批次 140，454 → 455）

- 負責 Session：SA 線；由 coordinator 合併。課數 **＋1**：AI 工程與 MLOps 島 8／20。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`schema.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照；`e2e/browser-input.ts`（WebKit 的訊息規則搬到 `engine-noise.ts`）、`e2e/large-text.spec.ts`（`/islands` 兩項）、`islands.module.css`（一行）。
- 擴展的檢查程式不在 `check.ts` 裡：它由 `ScalingExerciseBox` 傳進去，其他 DevOps 課不下載（`tests/devops-lazy.test.ts`）。OPS09 的管線檢查照同樣的做法。
- `e2e/terminal-files.spec.ts`：ML 線的 LLM-LAZY 也會改這個檔，由後合併的一方同步。
- 下一步：OPS09（規格已同意，含 D7 引擎的一項修正）、TERMINAL-PREFETCH。

### OPS-6：OPS09 模型註冊與版本管理（批次 145）

- 負責 Session：SA 線；由 coordinator 合併。課數 **＋1**：AI 工程與 MLOps 島 9／20。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`schema.ts`（活動 `pipeline-diagram`）、`world/activities.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照。
- D7 引擎的修正：兩個模型只用同一份題目比較（`OPS5_ENGINES.md` §5）。題目沒有換過的管線，結果不變。
- `check.ts` 的 `StageChecks` 改成每個階段一個名字（`scaling`、`pipeline`）；以後的階段加一個名字就好，既有的呼叫不用改。
- 兩課共用：`promotion-form.tsx` 與 `pipeline-check.ts` 的晉升規則，OPS12 直接用。
- D7 的第二項修正（獨立的 commit）：核准不再沿用；以前核准過的模型要再上線，得重新比較、重新核准。已上線的課沒有用到核准階段，OPS09 也沒有；OPS12 會用到。
- 下一步：OPS10（只用 `python-code`）、TERMINAL-PREFETCH。

### TERMINAL-KEYBOARD：手機打字時，終端機的輸出留在鍵盤上方（2026-12-17，468 堂，+0）

- 負責 Session：SA 線；由 coordinator 合併。排在 OPS14 之後、OPS19 的本機準備之前。
- 分支與 worktree：`fix/terminal-keyboard`，worktree `press-kept`，從 main `26de88bb` 開始，#332 合併後同步 `40ce9904`。
- 改到的檔案：`terminal-lesson.tsx` 與 `terminal-lab.tsx`（捲到最新一行的那個 effect 多呼叫一個函式）、它們的樣式檔（只在觸控裝置）；新的 `src/lib/keyboard-view.ts`。終端機引擎、檢查與紀錄都沒有動。
- 以後別的元件也需要避開螢幕鍵盤時，用 `aboveKeyboard()` 取得看得見的範圍。不要用 `offsetTop`：鍵盤開著時，iOS 與 Chrome 對它的算法不同，原因寫在檔案的註解裡。
- 下一步：OPS19、OPS17、OPS15 的本機準備（等 LLM20 才能發布）。

### ALERT-ALWAYS-ON：告警規則練習不再接受一直在觸發的規則（2026-12-16，+0）

- 負責 Session：SA 線；由 coordinator 合併。排在 OPS12 之後、OPS13 之前；OPS13 以它為底。
- 分支與 worktree：`fix/alert-always-on`，worktree `part-failure`，從 main `597c1074` 開始。
- 共用檔案：`alerts.ts`（新增 `calmFiring`、`ringsWhenCalm`，原本的函式不變）、`dashboard-check.ts`（`checkAlertPlan`）、`devops-exercise.tsx`（一句說明）、CICD11 的一段說明。
- 之後新增「寫一條告警規則」的題目，不論用哪一種資料，檢查都要包含 `ringsWhenCalm`；`tests/alert-always-on.test.ts` 會把它列進去。
- 下一步：OPS13。

### PIPE-EXIT：推送映像失敗時，課程的 workflow 會停下來（2026-12-16，465 堂，+0）

- 負責 Session：SA 線；由 coordinator 合併。排在 OPS12 之前。
- 分支與 worktree：`fix/pipe-exit`，worktree `part-failure`，從 main `b84be2cd` 開始。
- 只動 CICD09、CICD13、CICD15 的課文（workflow 的一行與重新產生的指令紀錄）和新的 `tests/workflow-pipes.test.ts`。引擎、練習的檢查條件、元件都沒有動。
- 之後的課程在 workflow 裡寫管線時，這個測試會失敗：先改成寫進檔案再顯示；確定無害的，才加進測試的清單並寫出理由。
- 下一步：OPS12。

### OPS-9：OPS12 持續訓練與再訓練（批次 148，＋1）

- 負責 Session：SA 線；由 coordinator 合併。課數 **＋1**：AI 工程與 MLOps 島 12／20；全站課數以同步時的 main 為準。
- 分支與 worktree：`ops/12-retraining`，worktree `press-kept`，從 main `b84be2cd` 開始。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照；`schema.ts`（`python-code` 可以配 `devops-explorer`）與 `lesson-page.tsx`（程式課顯示 DevOps 探索器與「探索練習」）；`src/lib/devops/types.ts`、`check.ts`、`pipeline-check.ts`，以及 `devops-exercise.tsx`、`devops-lazy.tsx`、`devops-lesson.tsx`。
- 新檔案：`retrain-check.ts`、`retraining-timeline.tsx`、`retrain-form.tsx`、`retrain-exercise.tsx`；瀏覽器測試 `e2e/retraining.spec.ts`。`pipeline.ts` 改了兩件事：兩句給學生看的訊息（「執行」改成「訓練」、「列」改成「筆」），以及第 0 天就在線上的模型一律算已核准。
- 之後要在程式課放 DevOps 探索器的課，直接用同一個做法，不用再改 `lesson-page.tsx`。
- 下一步：OPS13（D3＋D4＋D5 與兩個小擴充，規格在 OPS5_ENGINES §7a）。

### OPS-10：OPS13 AI 系統可觀測性（批次 149，＋1）

- 負責 Session：SA 線；由 coordinator 合併。課數 **＋1**：AI 工程與 MLOps 島 13／20；全站課數以同步時的 main 為準。
- 分支與 worktree：`ops/13-observability`，worktree `part-failure`，接在 OPS12（#325）、告警修正（#326）與整合分支 `integration/2026-12-16-c`（#327）之後。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照；`src/lib/devops/types.ts`、`log-query.ts`、`logs-check.ts`；`log-tables.tsx`、`log-viewer.tsx`、`trace-waterfall.tsx`、`devops-explorer.module.css`。
- 新檔案：`OPS13.ts`；`tests/ops13-numbers.test.ts`、`tests/ops13-screens.test.tsx`；`e2e/ai-observability.spec.ts`。
- 影響既有課程：KUB13、KUB15 的追蹤畫面多出 span 的屬性（圖的下方）。
- 下一步：OPS14（D9 的畫面，規格在 OPS5_ENGINES §7）。

### OPS-11：OPS14 資料漂移與品質監控（批次 150，＋1）

- 負責 Session：SA 線；由 coordinator 合併。課數 **＋1**：AI 工程與 MLOps 島 14／20；全站 467 → 468，跨過 90%。
- 分支與 worktree：`ops/14-drift`，`part-failure`（沿用 OPS13 的目錄），從 OPS13 的提交開始。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`schema.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照；`src/lib/devops/` 的 `alerts.ts`、`drift.ts`、`types.ts`、`check.ts`；`devops-exercise.tsx`、`devops-lesson.tsx`、`devops-lazy.tsx`。
- 新檔案：`OPS14.ts`；`drift-check.ts`；`drift-view.tsx`、`drift-form.tsx`、`drift-exercise.tsx`、`drift-case.tsx`；`tests/ops14-numbers.test.ts`、`tests/drift-dom.test.tsx`、`tests/devops-drift-check.test.ts`、`tests/support/drift-fixture.ts`；`e2e/drift-quality.spec.ts`。
- 單元「觀測」改名為「觀測與品質」，OPS13 與 OPS14 都在裡面。
- 下一步：OPS15 要等 LLM20；OPS16 起依島內順序。

### OPS-8：OPS11 AI 系統的 CI／CD（批次 147，464 → 465）

- 負責 Session：SA 線；由 coordinator 合併。課數 **＋1**：AI 工程與 MLOps 島 11／20。
- 分支與 worktree：`ops/11-ai-cicd`，worktree `press-kept`，從 OPS10 的 head 開始，OPS10 合併（#315）之後同步 main `0bea53ae`。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照；`src/lib/devops/types.ts`、`pipeline-check.ts`、`devops-lesson.tsx` 與 `pipeline-runs.tsx`（`stopped-at`、`product`）；新的瀏覽器測試 `e2e/delivery-gate.spec.ts`。終端機引擎沒有動。
- OPS09 的畫面由 `tests/ops09-screen.test.tsx` 的快照固定，快照在改元件之前先提交。以後有意改 OPS09 的畫面時，先看差異再更新快照。
- 引用的官方文件（GitHub、Trivy）都記下查閱日期 2026-12-16；GitHub 改了規則時，課文的「資料來源」要一起更新。
- 下一步：OPS12（D7 的時間軸、觸發條件與 `retrain-plan`，規格先送 coordinator）。

### OPS-7：OPS10 資料與特徵管線（批次 146，461 → 462）

- 負責 Session：SA 線；由 coordinator 合併。課數 **＋1**：AI 工程與 MLOps 島 10／20。
- 分支與 worktree：`ops/10-feature-pipelines`，worktree `press-kept`。PR 排在 TERMINAL-PREFETCH 之後。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照。沒有動元件、引擎與樣式。
- OPS12 會接著用這一課的說法：水位線、冪等的寫入、回填、新鮮度。
- 下一步：OPS11（D7 加上觸發條件，規格先送 coordinator）。

### OPS-4：OPS07 GPU 推論與批次處理（批次 139，453 → 454）

- 負責 Session：SA 線；由 coordinator 合併。
- 分支與 worktree：`ops/7-gpu-inference`，worktree `press-kept`。課數 **＋1**：AI 工程與 MLOps 島 7／20。批次 138 是 DL25（ML 線）。
- 共用檔案：`lessons.ts`、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`、兩份進度文件、`route-contract` 快照；`src/lib/devops/shadow.ts` 只改一句訊息。沒有動元件與樣式。
- 寫 Python 範例時：輸出在手機上超過約 42 個字就會折行，表格會對不起欄位。寬的欄名寫成兩行標題，或在課文解釋縮寫。
- 同一條線的測試修正：#291（`fix/e2e-wait-until-ready`，只改 E2E，+0），已合併為 main `14c2cc94`。
- 下一步：OPS08（批次 140，自動擴展；課文、引擎與畫面在暫存副本完成，還沒有建置，等這一批合併後開 PR；慢速網路的紀錄也放在那個 PR）、TERMINAL-PREFETCH（等 CI 的空檔）。

### OPS-3：OPS06 部署模式（批次 137，449 → 450）

- 負責 Session：SA 線（OPS06–OPS14、LLM04–LLM09 也由它負責）；由 coordinator 合併。
- 分支與 worktree：`ops/6-deployment-patterns`，worktree `press-kept`。課數 **＋1**：AI 工程與 MLOps 島 6／20，AI 群島 91／160。
- 共用檔案：`src/lib/devops/`（`types.ts`、`check.ts`、`rollout.ts`、`rollout-check.ts`，新增 `shadow.ts`、`shadow-form.ts`）、`rollout-simulator.tsx`、`devops-exercise.tsx`、`devops-lesson.tsx`（參考解答）、新增 `shadow-view.tsx`；`lessons.ts`、`units.ts`、`index.ts`、`island-capabilities.json`、`course-production.json`。沒有動樣式檔。
- 改 `src/lib/devops/rollout.ts` 時：`tests/rollout-as-before.test.tsx` 會比對 CICD10、CICD13、CICD15。基準只能由沒改過的 main 產生。
- `rollout.ts` 也由終端機引擎載入：從它多匯出並在畫面用到的東西，會讓 68 堂終端機課與終端機實驗頁一起變大。影子專用的檢查放在 `shadow.ts`。
- **已合併**：#286 → main `bd618b83`（2026-12-16），正式站驗收通過。
- 下一步：OPS07（批次 139）。

### CLD-6（一）：CLD14 備份與災難復原（批次 136，448 → 449）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。
- 分支與 worktree：`cld/6a-recovery`，worktree `dsy`。課數 **＋1**：雲端基礎設施島 14／15，系統與雲端工程群島 88／89。
- 共用檔案：`src/lib/ops/`（還原前後的步驟、選方案）、`schema.ts`（`OpsLessonContent.plans`）、`ops-explorer.tsx`、`db-activities.module.css`、`db-lazy.tsx`、`database-lesson.tsx`（只加一列對照），以及 `e2e/browser-input.ts` 的 `drawn()`（等轉場，許多 E2E 共用）。DB19 與 CLD07 的勾選框和「重設」按鈕外觀有變。
- 寫 E2E 時：`drawn()` 與 `enlargeText()` 的用法不變。
- 下一步：E44 `tf-network`（規格已送 coordinator 審查，審完前不寫引擎）→ CLD15 → SYS 區結案驗收。

### CLD-5（四）：CLD12 雲端安全基礎、CLD13 雲端成本管理（批次 132，444 → 446）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併，接在 CLD11 之後。
- 分支與 worktree：`cld/5d-lessons`，worktree `dsy`。課數 **＋2**：雲端基礎設施島 13／15，系統與雲端工程群島 87／89。
- 共用檔案：`index.ts`、`lessons.ts`、`units.ts`（新單元「安全與成本」）、列出個案分析課程的四個測試、網址清單、生產文件。沒有改引擎。`kpi-dashboard` 第一次用在資訊管理島以外。
- 下一步：CLD-6（RTO 欄位，CLD14、CLD15）→ SYS 區結案驗收。

### CLD-5（三）：CLD11 Terraform State 與模組（批次 131，441 → 442）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併，接在 E43b 之後。
- 分支與 worktree：`cld/5c-lesson`，worktree `dsy`。課數 **＋1**：雲端基礎設施島 11／15，系統與雲端工程群島 85／89。
- 共用檔案：`index.ts`、`lessons.ts`、`units.ts`（單元「基礎設施即程式碼」現在是 CLD09–CLD11）、網址清單與課程數的測試、生產文件。沒有改引擎。
- 下一步：CLD12、CLD13 → CLD-6（RTO 欄位，CLD14、CLD15）→ SYS 區結案驗收。

### CLD-5（二）：終端機引擎階段 E43b（遠端 state、搬移、鎖定、`force-unlock`）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併，接在 E43a 之後。
- 分支與 worktree：`cld/5b-remote-state`，worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`terminal-lesson.tsx`（每一堂終端機課：指令出錯時只影響那一個終端機）、`lessons.ts`（`CLOUD_STAGES_BUILT` 加入 `E43`）、`src/lib/terminal/` 的 `egret-model.ts`、`egret-lesson.ts`（帳號可以存放遠端 state）、`lesson.ts`、`server-lesson.ts`、`manual.ts`。
- 其他工作線要注意：檢查遠端 state 用 `tf-backend` 與 `tf-lock`，不要比對指令的輸出。
- 下一步：CLD11（＋1）→ CLD12、CLD13 → CLD-6（RTO 欄位，CLD14、CLD15）。

### CLD-5（一）：終端機引擎階段 E43a（模組、`state`、`import`、`sensitive`）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。規格由使用者於 2026-12-15 核准（coordinator 轉達），分成 E43a、E43b 兩個 ＋0 的 PR。
- 分支與 worktree：`cld/5a-state`，從 main `b7514e2a`（#267 合併後，439 堂）開始，worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`src/lib/terminal/` 的 `shell.ts`（新的 profile）、`lesson.ts` 與 `server-lesson.ts`（新的檢查種類）、`manual.ts`。其餘是 E42 的檔案（`hcl-*`、`tf-*`、`terraform*`）與四個新檔案（`tf-module`、`tf-scope`、`terraform-init`、`terraform-state`）。
- 其他工作線要注意：
  - 之後的終端機階段要接在 `tf-state`（RANK 43）之上。
  - `lessons.ts` 的 `CLOUD_STAGES_BUILT` 還沒有 `E43`，等 E43b 完成才加入，所以 CLD11 現在登錄不了。
- 下一步：E43b（遠端 state、搬移、鎖定、`force-unlock`）→ CLD11 → CLD12、CLD13。

### CLD-4（一）：終端機引擎階段 E42 `terraform`

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。規格由 coordinator 於 2026-12-15 審查通過。
- 分支與 worktree：`cld/4-terraform`，從 main `d34d6ec8`（#240 合併後，420 堂）開始，worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`src/lib/terminal/` 的 `shell.ts`（新的 profile）、`lesson.ts` 與 `server-lesson.ts`（新的檢查種類）、`manual.ts`、`egret-account.ts`（`setTags`）、`git-checks.ts`（`never`），以及 `lessons.ts`（E42 列入已完成的階段）。其餘都是新檔案（`hcl-*`、`tf-*`、`terraform*`）。
- 其他工作線要注意：
  - 之後的終端機階段要接在 `terraform`（RANK 42）之上。
  - Git 練習若要求「某個檔案從來沒有提交過」，用 `branch` 檢查的 `never`，不要只看最新的 commit。
- 下一步：CLD09、CLD10（`cld/4-lessons`，＋2，接在這個分支之後）→ CLICK-LOST-B。
- **已合併**：#242，main `ad09639f`（2026-12-15，課數不變，420 堂）。正式站抽驗通過（CLD03–CLD05 與 KUB04，33 passed）。

### LIST-MARKERS：課程頁的清單顯示編號與項目符號

- 負責 Session：課程主 Session（e6aa096c），UX 線；由 coordinator 合併，排在 CLD-3b 之後。範圍由 coordinator 於 2026-12-15 決定（加上完成標準、圖表文字版、提示、常見錯誤、參考解答、限制、事實）。
- 分支與 worktree：`fix/list-markers`，從 main `284a5c5d`（409 堂）開始，2026-12-15 同步 main `959b3477`（#235 合併後，417 堂）與 `6383a4a0`（#238 合併後，420 堂），worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 共用檔案：`curriculum.module.css`、`db-activities.module.css`、`devops-explorer.module.css`、`sql.module.css`（只有清單的樣式）。新增 `e2e/lesson-lists.spec.ts`。
- 其他工作線要注意：
  - 課程頁的清單現在預設有記號。課文用 `ordered: true` 的清單會顯示 1、2、3，項目的文字不要再自己寫編號；沒有先後的清單不要設 `ordered`。
  - 新元件的清單若不該有記號（方框、圖例、自帶編號），請在樣式寫 `list-style: none`，並在 `e2e/lesson-lists.spec.ts` 的 `UNMARKED` 加一行理由。
  - 漏掉時，**PR 的檢查不會失敗**：完整 E2E 只在合併後的 main 上執行，到那時才會失敗。所以新增或修改清單的 PR，推送前請在本機跑 `e2e/lesson-lists.spec.ts`。
- **已合併**：#239，main `3c47b08d`（2026-12-15，課數不變，420 堂）。

### CLD-3b：雲端基礎設施島 CLD08（批次 121）

- 負責 Session：課程主 Session（e6aa096c）；由 coordinator 合併。coordinator 在 2026-12-14 把 CLD-3b 交給這條線，並決定 CLD08 的命名（CLD0_CLOUD_CAPABILITY §5）。
- 分支與 worktree：`cld/3b-batch`，接在 `fix/text-tables`（#230）之後，worktree `dsy`。2026-12-15 同步 main `ea8b0d24`（#231 合併後）開 PR #235，審查後再同步 main `06d35c77`（#234 合併後，416 堂）與 `dbff3b79`（#236 兩步部署，沒有改網站內容）。批次 116 是深度學習的 DL04–DL07；117–120 由 coordinator 分給 GEN 線，所以這一批跳號。
- 共用檔案：`lessons.ts`（CLD07 之後加一堂）、`units.ts`（新單元「供應商的服務對照」）、`index.ts`、`course-production.json`、`island-capabilities.json`、兩個進度文件、COURSE_INVENTORY。
  - 測試清單：cloud、curriculum、sa、mis、ui、island-registry、route-contract 的快照。E2E：case-analysis、curriculum、navigation（後兩個只改註解），以及共用的 `e2e/browser-input.ts`（WebKit 的空白鍵；Chromium 與 Firefox 的行為不變）。
- 新發布的課：CLD08；課數 **＋1**。
- 附上 E42 `terraform` 的規格（CLD0_E42_TERRAFORM.md）：coordinator 於 2026-12-15 審查通過，三個建議都同意，另加四點要求（§8）；這個 PR 沒有實作。CLD09 起等 E42 與 E43。
- **已合併**：#235，main `959b3477`（2026-12-15，417 堂）。

### FIX-HYDRATION：練習與觀念測驗在水合之前停用（第一個 PR）

- 負責 Session：課程主 Session（e6aa096c），UX 線；coordinator 於 2026-12-12 排定（MD6 合併之後、MD7 之前），由 coordinator 合併。FIX-SELECT（#195）與 MD6（#196）都已合併。
- 分支與 worktree：`fix/hydration`，從 main `2be3b4a`（378 堂）開始、同步到 main `07a2958`（388 堂），worktree `dsy`。課數 **＋0**。
- 內容：每一種練習與觀念測驗在水合之前停用並說明原因（新的 `hydration-gate.tsx`）；web-code 逾時訊息寫出兩種可能、隱藏版本逾時說明原因；`globals.css` 減少動態時圖（SVG）不轉場（HTML 元素維持原規則，原因見 KNOWN_ISSUES）；coordinator 指定的三項 E2E（FE15、FE12、個案練習板的站內導覽）；`/learn` 選單字級記進 KNOWN_ISSUES。證據在 TESTING_STATUS〈FIX-HYDRATION〉。
- 共用檔案：`globals.css`、`curriculum.module.css`、`quiz.tsx` 與 14 個練習元件（只包一層 fieldset，或停用控制項）、`src/lib/webcode/lesson.ts`（訊息）、`e2e/webcode-lessons.spec.ts`、`e2e/case-board-hydration.spec.ts`。新增 `e2e/exercise-hydration.spec.ts`、`e2e/reduced-motion.spec.ts`、`tests/exercise-hydration-dom.test.tsx`。
  - 其他工作線要注意：練習方塊裡現在多一個 fieldset（`data-hydration-gate`）。用「方塊裡的 fieldset」找自己元件的測試要排除它（`fieldset:not([data-hydration-gate])`）；觀念測驗的結構沒有變。
- **已合併**：#204，main `3f2c4372`（2026-12-12），Production 驗收完成（TESTING_STATUS〈FIX-HYDRATION 的合併與 Production 驗證〉），例外是 FE15 的觀念測驗被預覽搶焦點，由 FIX-FOCUS 修正。
- 第二個 PR（範例的編輯器、課程頁本身的按鈕、視覺化與探索器）：排在 FIX-FOCUS 之後、MD7 之前，範圍見 KNOWN_ISSUES 與下一節。

### FIX-FOCUS：預覽與檢查不再拿走學習者的焦點

- 負責 Session：課程主 Session（e6aa096c），UX 線；coordinator 2026-12-12 指派為獨立的小 PR，排在 FIX-HYDRATION 第二個 PR 與 MD7 之前，由 coordinator 合併。
- 分支與 worktree：`fix/focus`，從 main `3f2c4372`（388 堂），worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 內容：學習者不在框架裡的時候，web-code 的頁面移動的焦點只留在框架裡；修好預覽搶焦點、課程頁自己捲動、P1-40（WebKit 的焦點檢查）。另外修 `e2e/reduced-motion.spec.ts`：等水合完成才加入圖形（main `3f2c4372` 的完整 E2E 失敗一次，是測試問題）。
- 共用檔案：`src/lib/webcode/` 的 `focus-frame.ts`（新）、`widen-frame.ts`（新，從 W17 的 `states-frame.ts` 移出）、`states-frame.ts`、`harness.ts`、`frame.ts`、`lesson.ts`（一則驗證訊息）。新增 `tests/webcode-focus.test.ts`、`e2e/preview-focus.spec.ts`。
  - 其他工作線要注意：頁面有 `:focus*` 規則而且焦點移動過時，那些選擇器會放寬成 `:is(:focus, [data-li-focus])`；比對樣式表選擇器文字的測試會看到。
- **已合併**：#210，main `fb9ee48a`（2026-12-12），Production 驗收通過（TESTING_STATUS〈FIX-FOCUS 的合併與 Production 驗證〉）。

### FIX-LOAD-GATES：範例、探索器與「我已讀完本課內容」在水合之前停用（FIX-HYDRATION 的第二個 PR）

- 負責 Session：課程主 Session（e6aa096c），UX 線；分類由 coordinator 2026-12-12 同意，由 coordinator 合併。
- 分支與 worktree：`fix/load-gates`，從 main `fb9ee48a`（395 堂），worktree `dsy`。課數 **＋0**，沒有改任何課程內容。
- 內容：水合之前操作會遺失或算錯的控制項（A）停用；無害的（B）與純導覽（C）不停用；ML 探索器（D）屬於 ML 線，沒有改 `ml-parts.tsx`。既有的版面位移不在這個 PR。
- 共用檔案：`src/components/curriculum/hydration-gate.tsx`（新的 `LoadingGate`、`PageLoadingNote`；`HydrationGate` 的用法不變）、`curriculum.module.css`、`lesson-page.tsx`、`progress.tsx`，以及 18 個範例與探索器元件檔。新增 `tests/load-gates.test.tsx`、`tests/loading-gate-dom.test.tsx`、`e2e/load-gates.spec.ts`。
  - 其他工作線要注意：課程頁新增的輸入欄位、選單、滑桿或核取方塊，在伺服器的 HTML 裡必須停用，否則 `tests/load-gates.test.tsx` 會失敗。做法是在元件的最外層包 `LoadingGate`（練習用 `HydrationGate`）。不停用的按鈕要在該測試的清單寫出種類與理由。
- **已合併**：#214，main `2b4940c0`（2026-12-14），正式站驗收通過（TESTING_STATUS〈FIX-LOAD-GATES〉）。

### FIX-CHECK-TURNS：檢查獨佔課程頁，逾時寫「沒有檢查完」

- 負責 Session：課程主 Session（e6aa096c），UX 線；做法與五項條件由 coordinator 2026-12-12 同意，由 coordinator 合併。
- 分支與 worktree：`fix/check-turns`，從 `fix/load-gates` `3306e088` 開始，已併入 main `2b4940c0`（#214 之後），worktree `dsy`。整合排在 #217 之後。課數 **＋0**，沒有改任何課程內容。
- 內容：一頁上的框架誰等誰，集中在 `src/lib/webcode/turns.ts`（取代 `webcode-lesson.tsx` 的 `takeTestTurn`）。檢查按下就開始，還在載入的預覽停下來並說明，檢查之後重新載入；改答案、重設或離開時檢查立刻結束，舊結果不會顯示。課程自己的測試用完真實時間時是「沒有檢查完」，不算失敗也不算抓到；程式用 `MessageChannel` 接力的工作算動靜，不會被當成等不到。所有上限都沒有調高。
- FE15 的 E2E 失敗的根因是測試自己的等待方式（`expect` 每看一次就替整頁做無障礙快照），改用 `waitFor`；證據與量測見 TESTING_STATUS〈FIX-CHECK-TURNS〉。
- 和最初同意時不同的地方：原本是檢查等正在載入的預覽，最多一輪（10 秒）；慢的裝置上預覽的載入比一輪久，等完仍會同時進行，所以改成檢查不等、預覽讓出（coordinator 2026-12-12 原則同意，附四項條件）。
- 共用檔案：`src/lib/webcode/lesson.ts`（結果多了 `unfinished`、`late`，`WebRunner` 多了 `signal`）、`frame.ts`、`tests-frame.ts`、`src/components/curriculum/webcode-lesson.tsx`、`webcode-controls.tsx`、`webcode-tests.tsx`、`e2e/preview-focus.spec.ts`、`e2e/webcode-lessons.spec.ts`。新增 `src/lib/webcode/turns.ts`、`tests/webcode-turns.test.ts`、`e2e/check-turns.spec.ts`。
  - 其他工作線要注意：課程頁上新的沙箱框架（預覽或檢查）要用 `askTurn`／`checkInTurn` 取得輪次，在框架開始之前的大量工作放進 `outsideChecks`。
- **已合併**：#221，main `afc47a72`（2026-12-14）。main 的完整 E2E 與正式站驗收都通過，FE15 由 coordinator 標為已解決（TESTING_STATUS〈FIX-CHECK-TURNS〉）。
- 下一步：ENG-MD7（`ux/md7-sitemap`，PR 在 #220 之後）。

## 已完成的工作流（2026-12-08 以前）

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
