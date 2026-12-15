# 80% 里程碑驗收與 Cloudflare 部署契約（2026-12-15）

> 驗證基準：`origin/main` `97e6c2460d5591fb84ee4bd8c808e16249551738`；正式站 https://logic-island.vince115.workers.dev 的 `/version.json` 是同一個 commit（`environment: production`）。由 Project Coordinator 依使用者 2026-12-15 的指示驗收。
>
> 80%（416 堂）在 `06d35c77`（#234）達到；這份文件驗收的是寫作當下的 426 堂。上一次里程碑見 [MILESTONE-75](MILESTONE-75.md)。
>
> **三個版本分開記**（使用者 2026-12-15：驗收快照固定，不追最新 main）：
> - **里程碑驗收版本**：`97e6c246`（426 堂）。本文件的數字與檢查都以它為準。
> - **最新 main**：寫作時也是 `97e6c246`；之後的合併記在 PROJECT-STATUS 的合併表，不回頭改這份文件。
> - **最新正式部署版本**：寫作時也是 `97e6c246`（`/version.json`）；之後以 `/version.json` 為準。

## 1. 課程數

| 項目 | 結果 | 依據 |
|---|---|---|
| 全站 | **426／520（81.9%）**，尚未完成 94 | `docs/curriculum/COURSE_PRODUCTION_PROGRESS.md`（產生的，`--check` 在 #246 的 CI 通過） |
| 正式站 | sitemap 有 426 個課程網址；`/curriculum` 列出的課程連結與 sitemap 完全相同；426 個網址全部回應 200 | 2026-12-15 從正式站讀取 |
| canonical | 抽查 `/curriculum/terraform-basics`：canonical 指向正式站自己的網址 | 同上 |
| 功能旗標 | `/trials` 404（試煉未啟用，D-05）；P9 世界與在線人口維持關閉（D-03、D-06） | 同上；DECISION-REGISTER |

五大區域（加總 426）：

| 區域 | 已發布／規劃 | 狀態 |
|---|---|---|
| 程式與資訊（CS） | 160／160 | 2026-12-12 結案（[CS-REGION-CLOSURE](CS-REGION-CLOSURE.md)） |
| 數位設計（Design） | 56／56 | 2026-12-14 結案（UX 15／15） |
| 網頁與應用開發（Web） | 55／55 | 全部完成 |
| 系統與雲端（SYS） | 84／89 | 剩 CLD11–CLD15 |
| AI 人工智慧（AI） | 71／160 | AIF 20／20、ML 25／25、DL 7／25、LLM 3／25、GEN 12／20、AG 0／25、OPS 4／20 |

剩下的 94 堂與阻礙（依區域）：
- **AI**：
  - **DL08–DL25（18 堂）**：等 `dl-python`（D-16 已批准，DL-0b 實作中）。
  - **GEN13–GEN20（8 堂）**：GEN13、GEN14 已在本機完成（批次 120）；GEN15 需要 sequence-model 活動（GEN-6）。
  - LLM04–LLM25（22）、AG01–AG25（25）、OPS05–OPS20（16）：依賴與批次見 [PLAN-90](PLAN-90.md)。
- **SYS**：
  - **CLD11–CLD15（5 堂）**：需要 E43 tf-state 與 RTO 欄位，UX 線在品質修正後接手；完成後 SYS 89／89，做區域結案驗收。

## 2. 測試與檢查

| 項目 | 結果 |
|---|---|
| 必要檢查（`gates`） | #246 的 head `5d387c41` 通過（run 49438628367）；main push 的 trials-ci 通過，所以才部署 |
| 正式站部署後檢查（smoke） | 通過（deploy run 49442116465：切換時造訪 54 次、117 個請求，缺檔 0） |
| 完整 E2E | `97e6c246`：**1,829 通過、0 失敗、321 略過**（run 49440253333，8 個 shard 全部 success）。略過的數量與前幾版相同，原因沒有逐項核對 |
| Leak Scan | 下載 deploy run 49442116465 實際上線的網站（2,858 個檔案），對照私有題庫 380 題、19,806 段：**clean** |
| 課程路由與側欄 | 正式站的課程索引與 sitemap 一致（上表）；側欄與路由由 CI 的 navigation、curriculum E2E 與路由快照測試檢查 |

**沒有涵蓋**：真機（iPhone、Android）、正式版 Safari 與 Firefox 的全站巡檢、螢幕閱讀器、專業審閱（MIS16 仍標示待審，D-19）。Playwright WebKit 通過不等於 iPhone Safari 驗收通過。

### #241–#247 的實際合併紀錄

| PR | 內容 | 課數 | 合併後 main | 正式站 | 完整 E2E（main） |
|---|---|---|---|---|---|
| #242 | E42：終端機加入 terraform | 420 | `ad09639f` | 部署通過，缺檔 0 | 1,731 通過、0 失敗 |
| #243 | CLD09、CLD10（批次 122） | 422 | `c45f06f6` | main 的 trials-ci 第一次因 DL06 範例超過 20 秒失敗、部署跳過；查明原因後重跑失敗的工作一次（DL06 19.9 秒）才部署。UX 線正式站抽驗 36／36 | 1,733 通過、0 失敗 |
| #244 | PART-FAILURE：元件載入失敗只影響那一塊 | 422 | `58ae3498` | 部署通過，缺檔 0 | 1,753 通過、0 失敗 |
| #245 | DL06 一次訓練 20 個種子（根本修正） | 422 | `320df6b5` | 部署通過，缺檔 0；CI 中 DL06 從 12–27 秒降到 1.8 秒 | 1,753 通過、0 失敗 |
| #247 | SA06、SA20 的符號說明在 320 px、文字 200% 時換行 | 422 | `d6439bfd` | 部署通過，缺檔 0 | 1,797 通過、0 失敗 |
| #246 | GEN09–GEN12（批次 119） | 426 | `97e6c246` | 部署通過，缺檔 0 | 1,829 通過、0 失敗 |

#241 是這份治理文件本身。它先前的 head `92fcd360` 也因同一個 DL06 逾時失敗，那時沒有合併。

## 3. Cloudflare 部署契約（D-26）

| 項目 | 結果與依據 |
|---|---|
| Vercel 自動部署已停止 | #219 在 `vercel.json` 設 `git.deploymentEnabled: false`。2026-12-15 以 Vercel 連接器讀取專案部署清單：最後一次是 #212 的 main（`2ac1bc60`，2026-12-12），之後沒有任何部署；舊網址自 2026-12-12 起回應 402。專案與部署紀錄保留。根本原因仍「未確認」（沒有 Vercel 的官方通知） |
| 唯一的主要正式平台 | Cloudflare Workers Static Assets。repository 變數 `CLOUDFLARE_PRODUCTION=on`，`PRODUCTION_ORIGIN` 指向 workers.dev 網址；DNS 與自訂網域沒有變動（D-22 待決） |
| 新舊切換不缺檔 | 兩步部署（`deploy.yml`、`scripts/deploy/`；[INFRA_CF_02](../planning/INFRA_CF_02.md) §4）。#242 到 #246 的 6 次正式部署，每次切換時連續造訪 49–55 次，缺檔都是 0。#243 那次在第一步後的等待中測到 3 次還沒到的新檔案，等到最後一次缺檔已過 122 秒才切換，正是這個機制在作用 |
| 舊 HTML 需要的資源 | 第二步同時上傳新版網站與線上版本的整份 `_next/static`（JS、CSS 與延遲載入的檔案），所以已開著的舊頁面要的檔案都在。每次部署前比對線上頁面提到的雜湊檔案，缺一個就不部署（「the pages online name no hashed file that the rebuilt site does not have」） |
| 部署失敗或中斷 | 停在第一步時，線上仍是完整的舊版；5 分鐘內等不到新檔案就停止；下一次部署照常。回滾：`wrangler rollback` 回到同一次部署的第一步版本，舊頁面與兩版檔案都在。測試站演練過「第一步後中止」與「兩步後退回」（INFRA_CF_02 §7） |
| 舊 workflow 不覆蓋新版 | `decide.mjs` 先讀線上的 `version.json`：要部署的 commit 不是線上 commit 的後代就失敗；`concurrency` 不中斷進行中的部署，等待中的只留最新的；只在 main 的 trials-ci 成功後由 `workflow_run` 觸發 |
| 歷史資源保留與清理 | 只多留一版（線上版本）的 `_next/static`，不帶舊的 HTML、`.txt` 與 JSON；再下一次部署時自動消失。要立即下架內容時用 `scripts/deploy/TAKEN_DOWN.md`，那次部署只走一步 |
| 檔案數與容量 | 每次部署約 2,760–2,890 個檔案（上限 20,000），不會累積。Cloudflare 保留最近 100 個版本（約 50 次部署），由平台管理，不另外收費 |
| commit 可追溯 | `/version.json` 寫出 commit；部署時 `--message` 寫 commit；`generateBuildId` 固定為 commit |
| 部署前的安全檢查 | 建置的 checkout 不得有私有題庫（`test ! -e private`）；`site:finish` 拒絕含金鑰、私有檔案或未公開頁面的網站；Token 只在 Wrangler 的步驟（GitHub Secrets）。另外由 Coordinator 定期下載上線產物跑 Leak Scan（本次 clean） |
| 部署後檢查 | `smoke.mjs` 核對 commit 與頁面資源；之後 Coordinator 另跑完整 E2E |
| 成本 | 免費方案；沒有新增付費服務 |

**還沒驗證**：真的 Safari 與 Edge 在切換時的行為、其他地區的節點、已有多少訪客受影響（INFRA_CF_02 §8）。

## 4. Git、PR 與 Session

- **PR**：開著的有 #241（本文件）、#44（在線人口，Draft，D-06）、#35 與 #7（D-07 待決）。
- **Worktree**：主目錄加 7 個（上限 3 個是開工時的提醒，不是硬性規定）。`cf`（治理）、`dsy`（UX：CLICK-LOST-B）、`ml0`（ML：批次 120）、`part-failure`（SA：NARROW-200，IN USE）在使用中；`deploy-result` 的內容已在 #241，待清理；`m3-ring`、`logic-island-presence`、app 建立的 `p9/phone-layout-fix` 屬於待決事項（D-03、D-06、D-07）。
- **分支**：遠端 49 個，其中 34 個已併入 main，下一輪依 D-02 先打 bundle 再清理；D-08 的隔離分支不動。
- **Session**：Coordinator（`local_b5d7bb82`）加三條功能線：ML（`local_b8da6c79`）、UX（`local_69365bc6`）、SA（`local_9e4c6903`）。沒有新增 Session。

## 5. 下一步

- 下一個全站里程碑：**468／520（90%）**，還差 42 堂。
- 工作線的順序見 DEVELOPMENT-QUEUE §2；配置原則見 D-25。
