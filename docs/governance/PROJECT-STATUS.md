# 專案狀態總入口（PROJECT-STATUS）

> 更新日期：2026-12-21（Asia/Taipei）｜驗證基準：`origin/main` `49430aa4`（**520／520，課綱全部發布**，2026-12-21；**90%** 在 `40ce9904` 達到，見[90% 里程碑驗收](MILESTONE-90.md)；[80% 里程碑驗收](MILESTONE-80.md)在 `97e6c246`；[75% 里程碑驗收](MILESTONE-75.md)在 `16c8c42f`，392 堂；[CS 區結案](CS-REGION-CLOSURE.md)）｜維護者：Project Coordinator（使用者 2026-12-10 指定的唯一 Coordinator Session；跨工作線合併與 `docs/governance/` 只由它進行）
>
> 資訊來源：`git fetch --prune` 後的 `git for-each-ref`／`git cherry`／`git merge-base`、`git worktree list --porcelain`、`gh pr list --state all`、GitHub commit status、`scripts/curriculum-queue.ts --check` 與 `scripts/course-progress.ts --check`（PR 的測試都會檢查）、`src/content/curriculum` 與 `src/content/trials` 的登錄表、Production 路由探測、各開發 Session 的 Production 驗收回報。即時數字用 `scripts/status-report.ts`（在 main 上執行）。本檔是**索引**：數字以登錄表與 Git 為準，過期時重跑上述指令。

新 Session 開工順序：本檔 → [DEVELOPMENT-QUEUE](DEVELOPMENT-QUEUE.md)（取任務，不在佇列上的工作先找 Coordinator）→ [WORKSTREAM_CHECKPOINTS](../handoff/WORKSTREAM_CHECKPOINTS.md)（進行中的工作流與整合協定）→ [DECISION-REGISTER](DECISION-REGISTER.md) → [BRANCH-INVENTORY](BRANCH-INVENTORY.md) → [TEST-COVERAGE](TEST-COVERAGE.md) → [WORKTREE_LIFECYCLE](../handoff/WORKTREE_LIFECYCLE.md)。

## 1. 責任制度（2026-12-10 起）

- **Coordinator**（唯一）：跨工作線整合、PR 合併（`gh pr merge --merge --match-head-commit`）、分支與 worktree 清理、開發排程、`docs/governance/` 維護。停止運作時由代理人接手，規則見 [WORKSTREAM_CHECKPOINTS](../handoff/WORKSTREAM_CHECKPOINTS.md)〈避免整合停擺〉。
- **開發 Session**：實作、測試、commit、push、開 PR；把 main 併入自己的分支並重跑 gates；通過後把 PR 編號、head SHA、課數變化、共用檔案傳給 Coordinator；合併後做 Production 驗收並回報。**不自行合併到 main，不改 `docs/governance/`。**
- 收斂已完成並於 2026-12-11 由使用者驗收。開發依 [DEVELOPMENT-QUEUE](DEVELOPMENT-QUEUE.md)：三條主線 ML、SA、UX（DSY 於 2026-12-12 結案，名額交給 UX）；同時最多三條活躍功能分支（長期規則在該檔 §4）。

## 2. 五大區域的真實課程完成度

計算依據：`src/content/curriculum/index.ts` 的 `lessons` 中 `lessonStatus === 'complete'` 的課。驗證器要求每堂已發布的課都有程式碼或互動活動，所以「已實作」＝「可完整操作的互動課」＝「已合併」。main 的必要 CI 通過後自動部署到 Cloudflare 正式站，部署成功後「已部署」＝「已合併」（§4）。分母是目錄（catalog）規劃的 520 堂。標題、Coming Soon、規劃中的課、只有頁面骨架的課都不計入。

| 區域 | 規劃 | 已實作＝可互動＝已合併＝已部署 | 尚未完成 | 完成% | 缺的引擎與依賴 |
|---|---|---|---|---|---|
| 程式與資訊群島（CS） | 160 | 160 | 0 | 100% | —（2026-12-12 結案；限制見 [CS-REGION-CLOSURE](CS-REGION-CLOSURE.md) §4） |
| AI 人工智慧群島（AI） | 160 | 160 | 0 | 100% | —（2026-12-21 全部發布；GEN19、OPS17 待專業人士審閱） |
| 數位設計群島（Design） | 56 | 56 | 0 | 100% | —（2026-12-14 結案；限制見 §2.1） |
| 網頁與應用開發群島（Web） | 55 | 55 | 0 | 100% | — |
| 系統與雲端工程群島（SYS） | 89 | 89 | 0 | 100% | —（2026-12-16 結案；限制見 §2.1） |
| **合計** | **520** | **520** | **0** | **100%** | 100% 在 `49430aa4`（#352）達到；80%（416 堂）在 `06d35c77`（#234）達到；90%（468 堂）在 `40ce9904`（#332）達到 |

### 島嶼數的計法

固定用這三個數，不混用：**規劃 29 座**（目錄上的課程島），批次 157 之後**全部開放**（至少一堂已發布）：**29 座全島完成**（最後兩座 GEN、AG 在 #352 完成）。`互動實驗島` 不是課程島，不計入。

### 各島明細

| 區域 | 島嶼 | 已發布／規劃 | 尚未完成 | 狀態 |
|---|---|---|---|---|
| CS | 基礎程式（F）、資料結構（DS）、演算法（AL）、程式語言（PL）、資料庫應用（DB）、計算機網路（CN） | 各 20／20 | 0 | 全島完成 |
| CS | 系統分析與設計（SA） | 20／20 | 0 | 全島完成（2026-12-12） |
| CS | 管理資訊系統（MIS） | 20／20 | 0 | 全島完成（2026-12-12）；MIS16 標示「待專業人士審閱」（D-19） |
| AI | AI 基礎（AIF） | 20／20 | 0 | 全島完成 |
| AI | 機器學習（ML） | 25／25 | 0 | 全島完成，2026-12-14 結案（§2.1） |
| AI | 深度學習（DL） | 25／25 | 0 | 全島完成（DL25 為 #289）；DL25 正式站驗收通過，5 種瀏覽器設定（Chromium、WebKit、Firefox，真機未測） |
| AI | 大型語言模型（LLM） | 25／25 | — | LLM04、LLM05（#304）正式站驗收通過；LLM06、LLM07（#309）正式站驗收通過。LLM08、LLM09（#314）正式站驗收通過。LLM10、LLM11（#335）正式站驗收通過；LLM12–LLM17（#338）、LLM18–LLM20（#345）正式站驗收通過（Chromium 與 Playwright WebKit）；LLM21–LLM25（#349）已發布，全島完成 |
| AI | 生成式 AI（GEN） | 20／20 | — | GEN13、GEN14（#248）、GEN15（#256）、GEN16（#343）、GEN17–GEN20（#352）已發布，全島完成；GEN19 照 MIS16 標示「待專業人士審閱」；GEN17–GEN20 正式站互動驗收通過 |
| AI | AI 代理（AG） | 25／25 | — | AG01、AG02（#343）、AG03–AG09（#347）、AG10–AG18（#351）、AG19–AG25（#352）已發布，全島完成；AG03–AG25 正式站互動驗收通過（桌機與手機 Chromium、手機 Playwright WebKit） |
| AI | AI 工程與 MLOps（OPS） | 20／20 | — | OPS06（#286）、OPS07（#292）、OPS08（#297）、OPS09（#305）、OPS10（#313）、OPS11（#318）、OPS12（#325）、OPS13（#328）、OPS14（#332）、OPS15–OPS20（#348）已發布，全島完成；OPS17 照 MIS16 標示「待專業人士審閱」 |
| Design | UI 設計（UI） | 15／15 | 0 | 全島完成 |
| Design | UX 研究（UX） | 15／15 | 0 | 全島完成，2026-12-14 結案（§2.1） |
| Design | 互動設計（IXD） | 14／14 | 0 | 全島完成 |
| Design | 設計系統（DSY） | 12／12 | 0 | 全島完成 |
| Web | 網頁基礎（WEB）15、前端開發（FE）15、響應式設計（RWD）12、行動應用（MOB）13 | 全部完成 | 0 | 全島完成 |
| SYS | Linux（LNX）15、Docker（DKR）15、網路與伺服器（SRV）14、CI/CD（CICD）15、Kubernetes（KUB）15 | 全部完成 | 0 | 全島完成 |
| SYS | 雲端基礎設施（CLD） | 15／15 | 0 | 全島完成；E44（#295）、CLD15（#302，經 #303 合併）。路線 M（雲端與 DevOps 基礎，48 堂）已全部開放 |

學習路線：可完整學完 6／12 條（APCS／資訊科學基礎、軟體工程、網路與系統、企業資訊系統、前端工程、全端部署）。尚未完成的課號與阻礙以 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)〈島嶼狀態〉與〈能力缺口〉為準（產生的，`--check` 通過）。

### 2.1 機器學習島、UX 研究島、Design 區與 SYS 區的結案

| 範圍 | 驗收版本 | 證據 | 沒有測 |
|---|---|---|---|
| 機器學習島 25 堂 | `69d909b5`；反引號修正在 `97794a28` | 正式站 25／25 通過（桌機與手機尺寸 Chromium；5 堂另跑 WebKit 與 Firefox）；反引號修正抽查 35 堂 72 項通過；main 完整 E2E 1,345 通過、0 失敗 | 真機、螢幕閱讀器、專業審閱 |
| UX 研究島 15 堂、數位設計群島 56 堂 | `57e098fd` | 正式站 224 次頁面檢查通過（桌機與手機尺寸、淺色與深色）；練習、鍵盤與完成狀態 252 通過、0 失敗；抽 16 堂跑桌機 Firefox 與手機尺寸 WebKit：68 通過、4 失敗；main 完整 E2E 1,383 通過、0 失敗（有 1 份因安裝問題補跑，TEST-COVERAGE §4） | 真機、正式版 Safari 與 Firefox、螢幕閱讀器、專業審閱 |
| 系統與雲端工程群島 89 堂（2026-12-16） | `251fdfb8`（Firefox 重跑時是 `faa8168c`） | 正式站每堂以淺色與深色各開一次，並核對課綱、`/regions/sys`、側欄與進度的數字：Chromium 與 WebKit（桌機、手機模擬）各 14 項通過；Firefox 桌機第一輪 1 項失敗，之後三輪各 14 項通過 | 真機、正式版 Safari、Windows、Android、螢幕閱讀器、專業審閱；沒有在正式站逐題作答（由 Vitest 檢查） |

- **SYS 區**：由網站檢查的練習 422 題、觀念測驗 702 題（Coordinator 從登錄表重算，和 UX 線的素材相同）。各島：LNX 59／119、SRV 76／112、DKR 62／114、CICD 76／115、KUB 75／118、CLD 74／124。
- SYS 的引擎依賴（改動共用引擎時要重測的課數）：終端機 74、網路協定 17、DevOps 探索器 11、個案分析 7、視覺化 6、架構圖與維運模擬 3。
- Firefox 那一次是 CLD03 的主控台訊息（側欄封面「Image corrupt or truncated」）。圖檔下載 40 次都和原始檔相同；可能是檢查換頁太快，**原因未證實**。
- SYS 的限制：終端機、雲端與費用都是模擬，Terraform 沒有和真實執行檔逐字比對；CLD01、06、08、12、13 在手機 WebKit 由 390 縮到 320 px 時寬出 9 px（LEGEND-NARROW 處理）。
- UX 區那 4 項失敗都是 WebKit 的鍵盤操作：IXD14、DSY12、UX15（Shift＋Tab 移到「重來」）與 UI12（方向鍵切換狀態）。前三項中的兩項與 UI12 早有紀錄（CROSS_BROWSER_ACCEPTANCE），UX15 同一類。
- 結案時仍未解決的手機表格窄欄，已由 #230 修正（TEXT-TABLES）。

## 3. 共用平台

狀態用語：規劃＝只有文件；骨架＝有資料或頁面；互動＝已實作；驗證＝測試或驗收通過；合併＝在 main；部署＝Production 可見。

| 項目 | 狀態 | 證據與備註 |
|---|---|---|
| 3D 世界與區域地圖 | 部署：首頁世界、`/regions/*`。多區域世界（P8）與 P9.3–P9.8c 視覺升級：合併、旗標關閉 | P9.8c #38；啟用依 `docs/planning/P9_8C_RELEASE_GATE.md`（D-03）。A1-P Preview 被 Vercel SSO 擋住（D-04）。P9 文件 #17、#19 已於 2026-12-10 合併 |
| 課程導覽與 Sidebar | 部署 | `a8f5917`（2026-11-12）；R6 區域概覽 |
| 互動實驗引擎 | 部署：program-code、python-code、sql 系列、network-protocol、terminal E1–E42（E41 `cloud`，#159；E42 `terraform`，#242）、web-code W1–W18d、devops-explorer D1–D6、llm-explorer、case-analysis CA1–CA4、CA6–CA11、ml-explorer（ML 島全部，加上 DL 的網路、激活函數與損失曲面）、model-diagram MD1–MD7（MIS04、MIS08 也已用 BPMN，#162）。練習、觀念測驗（#204）與 ML 探索器（#205）在頁面載入完成前停用，新的互動元件一律用共用的 `hydration-gate.tsx` | 缺：E43、pipeline-diagram、cost-calculator、prompt-lab、AG agent trace、CA5（選用）。載入前保護已完成（FIX-LOAD-GATES，#214） |
| 學習進度與解鎖 | 部署 | 先修＝編號順序（`curriculum-queue.ts` 的規則）；完成狀態存在瀏覽器 |
| 試煉與 Exam Engine | 骨架＋互動，**Production 未啟用**（`LOGIC_ISLAND_TRIALS=1` 才建置；Production `/trials` 404） | main 上 53 題可作答；5 個考試（APCS、MOEX、銀行 IT、iPAS AIAP、CCAR-F）皆 `planned` |
| 題庫發布與模擬考 | 部分在分支上 | 結構檢查、免費練習、自動發布工具在 `origin/trials/mvp`（`8c36677`，未合併，D-05）。私有題庫只在 `../logic-island-private/question-bank` |
| 島民與在線人口 | Draft PR #44（旗標關） | D-06 |
| 行動裝置相容性 | 驗證：Chromium 手機寬度 E2E；課程頁的控制項在 760 px 以下或觸控時至少 16 px（#163：341 堂、4,328 個控制項量測）；真機部分 | `docs/handoff/TESTING_STATUS.md`、`DEVICE_ACCEPTANCE.md`；#35 未合併（D-07） |
| 無障礙、效能與安全 | 部分：web-code 無障礙檢查、P8.5 效能熱修、試題洩漏掃描 | 無全站無障礙稽核；公開 Git 歷史洩漏掃描 2026-12-10 clean（BRANCH-INVENTORY §5） |
| CI/CD 與正式部署 | 部署：GitHub Actions `trials-ci`（`gates`，GOV-01 起失敗封閉；`main` 受 Ruleset `main-protection` 保護，未通過 CI 或落後都不能合併；GOV-CI-01 起長測試並行）、`e2e`（每次 main 更新的完整瀏覽器測試，不擋合併）、`deploy`（main 的必要 CI 通過後部署到 Cloudflare Workers） | §4、§6、[TEST-COVERAGE](TEST-COVERAGE.md)。2026-12-10 有一次 runner 的 apt 來源問題讓 Chromium 安裝失敗（#160 第一次執行），重跑通過；若再出現要改 workflow，不靠重跑 |

## 4. Production 與 main

- **Production：正式站**（網址不公開，值在 repository 變數 `PRODUCTION_ORIGIN`；Cloudflare Workers Static Assets，2026-12-14 起；線上版本看 `/version.json`）。流程、開關、成本與回滾見 [INFRA_CF_01](../planning/INFRA_CF_01.md)。測試站（repository 變數 `STAGING_ORIGIN`）手動部署，不給搜尋引擎索引。
- **中斷紀錄**：舊網址 https://logic-island-psi.vercel.app 自 2026-12-12 約 16:49 起回應 402 `DEPLOYMENT_DISABLED`，Cloudflare 正式站上線前沒有公開網站可用。**根本原因未確認**：沒有取得 Vercel 的通知，請求量與 Deployment Storage 都只是假設。舊專案與部署保留，不升級付費方案；`vercel.json` 停止自動部署。
- 下表的「Vercel」與「Production 驗收」是當時在 Vercel 上的結果。
- 收斂期間的合併（2026-12-10～11，Coordinator 以 `--match-head-commit` 合併，每個 PR 都先同步前一個 main 並在新 head 上 gates 通過）：

| PR | 內容 | 課數 | 合併後 main | main 的 gates | Vercel | Production 驗收（由負責 Session） |
|---|---|---|---|---|---|---|
| #157 | case-analysis 375 px 的 settle 等待（測試） | 324 | `acc9b3f` | success | success | — |
| #158 | MIS-4b：MIS10–MIS14 | 329 | `232be98` | success | success | 通過（1280／375 px） |
| #159 | CLD-2：E41 `cloud`、CLD03–CLD05 | 332 | `0b29645` | cancelled（被下一次推送的 concurrency 取消；PR head 的 gates 通過） | success | 通過 |
| #154 | SA07（MD2 流程模型） | 333 | `1045150` | success | success | 通過（40/40） |
| #160 | DSY-1：DSY01–DSY03，第 25 座島 | 336 | `2bdebe5` | success | success | 通過（10/10） |
| #161 | CLD-3a：CLD06、CLD07 | 338 | `14948f3` | success | success | 通過 |
| #162 | MIS-BPMN：MIS04、MIS08 升為 1.1.0 | 338 | `a0bca32` | success | success | 通過 |
| #163 | 課程頁手機控制項 16 px 下限 | 338 | `3793a66` | success | success | 通過（8/8） |
| #164 | DSY-2：DSY04–DSY06 | 341 | `d4e0a12` | success | success | 14/16：DSY06 兩個固定範例頁連結了不存在的 `style.css`，被 frame 的 CSP 擋下而在 console 留下 2 個錯誤（畫面與檢查正確）；由 #166 修正 |
| #165 | 收斂治理紀錄 | 341 | `44a8b5b` | 被下一次推送取代 | success | — |
| #166 | DSY06 固定範例頁不再連結不存在的 `style.css`；契約測試 | 341 | `2e30f8b` | success | success | 通過（16/16；全課 console 掃描與預期清單一致） |
| #167 | 下一階段排程、主目錄恢復、P9 盤點（文件） | 341 | `b999f2f` | 被下一次推送取代 | success | — |
| #168 | ML-0 規格（文件） | 341 | `dc7641b` | success | success | — |
| #169 | GOV-01：`gates` 失敗封閉 | 341 | `c7eadf2` | success | success | — |
| #170 | ENG-ML1a：data-explorer（+0）；保護規則啟用後第一次整合 | 341 | `bcaa226` | success | success | 通過（341 堂 × 桌機與手機尺寸，Chromium） |
| #177 | PY1：CI 實際執行科學 Python（`ml-python` 為必要 Job） | 341 | `0103ba1` | success | success | 通過（343 頁） |
| #171 | DSY-3：DSY07–DSY10 | 345 | `94cbe9a` | success | success | 通過（345 堂 console 掃描） |
| #172 | ENG-MD3：類別圖引擎、依賴矩陣 | 345 | `989c11d` | success | success | 通過（抽查） |
| #179 | ML-1：ML01–ML04，第 26 座島 | 349 | `f93ed2f` | success | success | 通過（353 頁） |
| #180 | DSY-4：DSY11、DSY12，設計系統島完成 | 351 | `45e0ef9` | success | success | 通過（351 堂 console 掃描） |
| #181 | ENG-MD4：循序圖引擎 | 351 | `6e9da32` | success | success | 通過 |
| #178 | GOV-01 紀錄（文件） | 351 | `1d54748` | **failure**（`ml-python`：ML03 的輸出隨處理器不同；由 #185 修正） | success | — |
| #182 | ENG-ML2a：迴歸探索器 | 351 | `b361ca1` | success | success | 通過 |
| #185 | 科學 Python 輸出不受處理器影響 | 351 | `dab3350` | success | success | — |
| #183 | UX-1：UX01–UX04，第 27 座島 | 355 | `3f23f8c` | success | success | 通過 |
| #184 | SA-2：SA08、SA09 | 357 | `43aa305` | success | success | 通過 |
| #186 | FIX-MATRIX：矩陣練習不再透露答案 | 357 | `536ba53` | success | success | 通過 |
| #188 | ML-2：ML05–ML07 | 360 | `77e3b14` | success | success | 通過 |
| #187 | ENG-MD5 狀態與活動圖；SA10、SA11 | 362 | `ab60ab0` | success | success | 通過 |
| #190 | GOV-CI-01：CI 長測試並行 | 362 | `5e6b920` | success | success | — |
| #189 | FIX-ORDER；UX-2：UX05–UX09 | 367 | `349cc5f` | success | success | 通過；DSY01–DSY12 全數驗收。SA06 手機有一次按「檢查」沒反應，重跑 8 次正常，原因未證實 |
| #191 | GOV-CI-02：main 更新後執行完整瀏覽器測試 | 367 | `52b0e39` | 見 GitHub | 見 GitHub | — |
| #192 | ENG-ML3a 分類探索器；ML-3：ML08–ML10；跨瀏覽器評估 | 370 | `6872868` | success | success | 通過 |
| #193、#200 | 治理紀錄（文件） | — | `8f74dad`、`c2b2bb6` | success | success | — |
| #195 | FIX-SELECT：下拉選單高度 | 370 | `7697ca5` | success | success | 通過 |
| #194 | ML-4：ML11–ML13 | 373 | `2161415` | success | success | 通過 |
| #196 | MD6；SA12–SA16；SA09 修正 | 378 | `2be3b4a` | success | success | 通過 |
| #198 | CA6；SA17–SA20，SA 島完成 | 382 | `cf876a7` | success | success | 通過 |
| #197、#199 | ML14、ML15 | 384 | `e8b0c8c`、`2d9e299` | success | success | 通過 |
| #201 | MIS15、MIS16 | 386 | `4b7f49a` | success | success | 通過 |
| #202、#203 | ML16、ML17 | 388 | `d221053`、`07a2958` | success | success | 通過 |
| #204 | FIX-HYDRATION：練習與測驗在載入前停用 | 388 | `3f2c437` | success | success | 通過；例外：FE15 的預覽當時仍會搶走焦點（#210 修正） |
| #205 | ML18；ML 探索器在載入前停用 | 389 | `2e28158` | success | success | 通過。PR 第一次 CI 的 `unit` 有 1 項超過 5 秒，同一個 head 重跑通過；原因由 #207 修正 |
| #207 | 課綱驗證不重算已檢查的內容 | 389 | `512a44d` | success | success | — |
| #206 | CA11；MIS17–MIS19 | 392 | `16c8c42` | success | success | 通過 |
| #208 | ML19 | 393 | `22aac59` | success | success | 通過 |
| #209 | 75% 里程碑驗收與治理文件 | 393 | `0f1d021` | success | success | —（只有文件） |
| #211 | ML20、ML21 | 395 | `af13498` | success | success | 通過；`fitLogistic` 改寫前後，ML09、ML19 共 181 個狀態相同 |
| #210 | FIX-FOCUS：預覽不再搶走鍵盤焦點 | 395 | `fb9ee48` | success | success | 通過；全站 395 堂開啟後都停在頁首。保留一項：FE15 降速測試在 `2ac1bc6` 失敗一次，當時的焦點位置待確認（TEST-COVERAGE §4） |
| #212 | MIS20；分類題的顯示順序 | 396 | `2ac1bc6` | success | success | 通過；CS 全區 160 堂 0 失敗 |
| #216 | INFRA-CF-01：靜態輸出與 Cloudflare 部署流程 | 396 | `1ab7df2` | success | 停用 | 測試站通過 |
| #218 | INFRA-CF-01：部署前檢查、SEO、不部署舊版 | 396 | `98f9041` | success | 停用 | Cloudflare 正式站首次部署；396 堂全站掃描通過 |
| #215 | ML22、ML23 | 398 | `a979384` | success | 停用 | 通過；第一次由合併自動部署 |
| #214 | FIX-LOAD-GATES：載入完成前停用控制項 | 398 | `2b4940c` | success | 停用 | 通過（52／52，桌機與手機 Chromium） |
| #217 | issue #36：3D 地圖的 E2E 與兩層檢查 | 398 | `e558bb1` | success | 停用 | Mac GPU 紀錄在 PR 內文；main E2E 連續 3 次通過地圖測試，issue #36 已關閉 |
| #219 | 停用 Vercel 自動部署、治理紀錄 | 398 | `05c3c61` | success | 停用 | 通過；INFRA-CF-01 結案核對用這個版本 |
| #221 | FE15：檢查時暫停還在載入的預覽，逾時改為「沒有檢查完」 | 398 | `afc47a7` | success | 停用 | 通過（桌機與手機各 10／10，共用流程的 6 堂課各 8／8）；FE15 已解決 |
| #220 | ML24、ML25 | 400 | `69d909b` | success | 停用 | 通過（ML01–ML25，25／25） |
| #222 | 首頁 hover 測試；過期的島嶼狀態斷言 | 400 | `fae2da1` | success | 停用 | —（只有測試） |
| #223 | `ml-python` 的測試檔拆開，同一個工作裡 4 個 worker 並行 | 400 | `10d86d1` | success | 停用 | —（CI）；該工作 725 秒 → 228–343 秒，整體時間不變，最慢的是 `programs` |
| #224 | ENG-MD7 網站地圖引擎；網站圖示 | 400 | `d99b26d` | success | 停用 | 通過（18／18） |
| #226 | UX10–UX12；個案表格的手機欄寬 | 403 | `0d3e65e` | success | 停用 | 通過（20／20） |
| #227 | DL01–DL03，第 28 座島；課文的反引號顯示 | 406 | `97794a2` | success | 停用 | 通過（72／72） |
| #225 | 地圖名牌旁邊點不到的陸地 | 406 | `a097f78` | success | 停用 | 通過（32／32）；Mac GPU 紀錄在 PR 內文 |
| #228 | UX13–UX15；步驟按鈕的焦點 | 409 | `57e098f` | success | 停用 | 通過（§2.1） |
| #229 | CI：安裝 Chromium 前移除用不到的 apt 來源；409 堂的治理紀錄 | 409 | `b84ab9f` | success | 停用 | —（CI 與文件） |
| #230 | TEXT-TABLES：課文表格的手機欄寬 | 409 | `284a5c5` | success | 停用 | 抽驗通過；同時發現部署期間的新舊混用（INFRA-CF-02） |
| #232、#233 | INFRA-CF-02：雜湊檔案的 404 不再長期快取；全部換一次檔名 | 409 | `f20583d`、`4e04664` | success | 停用 | 見 [INFRA_CF_02](../planning/INFRA_CF_02.md) |
| #231 | DL04–DL07 | 413 | `ea8b0d2` | success | 停用 | 通過（12／12） |
| #234 | GEN03–GEN05；課綱測試先逐課檢查。**80% 里程碑** | 416 | `06d35c7` | success | 停用 | 通過（9／9）。PR 第一次 CI 的 `unit` 有 1 項超過 5 秒，找到原因並修正後才合併，沒有重跑或放寬 |
| #236 | INFRA-CF-02：部署分兩步 | 416 | `dbff3b7` | success | 停用 | 測試站演練 4 次通過；它自己的部署只走了一步 |
| #235 | CLD08（命名依 D-23）；E42 規格 | 417 | `959b347` | success | 停用 | 通過（Chromium） |
| #237 | INFRA-CF-02：部署紀錄與摘要 | 417 | `8dc3a0d` | success | 停用 | 部署後檢查通過 |
| #238 | GEN06–GEN08 | 420 | `6383a4a` | success | 停用 | 通過（9／9）；第一次有檔案改名的兩步部署，0 缺檔 |
| #239 | LIST-MARKERS：清單的編號與項目符號 | 420 | `3c47b08` | success | 停用 | 通過（66／66） |
| #240 | CLICK-LOST-A：載入說明不再佔用版面 | 420 | `d34d6ec` | success | 停用 | 通過（95 項通過、1 項略過；手機 WebKit、手機與桌機 Chromium） |
| #242 | E42：終端機加入 terraform | 420 | `ad09639` | success | 停用 | 通過（UX 線 CLD03–05、KUB04 39 項）；main 完整 E2E 1,731 通過、0 失敗 |
| #243 | CLD09、CLD10（批次 122） | 422 | `c45f06f` | 第一次 failure（DL06 範例超過 20 秒）；重跑失敗的工作一次後 success | 停用 | 通過（36／36）；部署晚約 30 分鐘；main 完整 E2E 1,733 通過、0 失敗 |
| #244 | PART-FAILURE | 422 | `58ae349` | success | 停用 | 部署後檢查通過；main 完整 E2E 1,753 通過、0 失敗 |
| #245 | DL06 一次訓練 20 個種子（#243 失敗的根本修正） | 422 | `320df6b` | success | 停用 | 部署後檢查通過；CI 中 DL06 1.8 秒；main 完整 E2E 1,753 通過、0 失敗 |
| #247 | LEGEND-WRAP：SA06、SA20 在 320 px、文字 200% 時不溢出 | 422 | `d6439bf` | success | 停用 | 部署後檢查通過；main 完整 E2E 1,797 通過、0 失敗 |
| #246 | GEN09–GEN12（批次 119） | 426 | `97e6c24` | success | 停用 | 部署後檢查通過；main 完整 E2E 1,829 通過、0 失敗；里程碑驗收見 MILESTONE-80 |
| #241 | MILESTONE-80 結案、到 468 堂的規劃 | 426 | `2699c58` | success | 停用 | —（只有文件）；E2E 1,829 |
| #248 | GEN13、GEN14（批次 120） | 428 | `15ba8cc` | success | 停用 | 部署後檢查通過；E2E 1,841 |
| #249 | DL-0b：`dl-python`（D-16） | 428 | `5f5463e` | success | 停用 | —（CI）；E2E 1,841 |
| #252 | DL08 | 429 | `4900006` | success | 停用 | 部署後檢查通過；E2E 1,849 |
| #250 | NARROW-200；每堂課的大字測試；GPU-BASELINE-V2 | 429 | `aea8194` | success | 停用 | 部署後檢查通過；E2E 2,651，另有 12 項預期失敗 |
| #254 | OPS-ENGINES：devops-explorer 的新能力（+0） | 429 | `37c0cd7` | success | 停用 | 部署後檢查通過；E2E 2,651 |
| #255 | OPS05 | 430 | `f331207` | success | 停用 | 部署後檢查通過；E2E 2,653 |
| #256 | GEN15（sequence-model） | 431 | `b5735f5` | success | 停用 | 通過（Chromium，桌機與手機尺寸；聲音沒有由人聽過）；E2E 被較新的 main 取代，由下一列涵蓋 |
| #257 | 完整 E2E 分成 11 組 | 431 | `2dfb62f` | success | 停用 | —（測試）；E2E 2,661 |
| #259 | CLICK-LOST-B：網頁預覽先留好高度 | 431 | `c68b019` | success | 停用 | 部署後檢查通過；E2E 2,711。FE11 的一個預覽仍會移動 243 px，由 WEBKIT-PREVIEW 修正 |
| #258 | DL09、DL10（批次 126） | 433 | `60d27a5` | success | 停用 | 部署後檢查通過（56 次造訪，0 缺檔）；E2E 2,723 |
| #261 | 方案 A（D-27）、D-28、E2E 結果分類 | 433 | `7873c11` | 沒有結果（GitHub 內部錯誤） | 停用 | —（只有文件，沒有部署） |
| #260 | DL11、DL12（批次 127）；`dl-python` 共用一次載入與隔離檢查 | 435 | `e403728` | success | 停用 | 通過（Chromium，桌機與手機尺寸，8 個探索器）；55 次造訪，0 缺檔；E2E 2,742 通過、1 項失敗（測試問題，TEST-COVERAGE §4） |
| #263 | MOB13 表格測試的工具問題 | 435 | `4c87611` | success | 停用 | —（只有測試，沒有部署）；E2E 2,743 |
| #264 | 底部說明的測試改成同一步完成；435 堂的紀錄 | 435 | `718b2ae` | success | 停用 | —（只有測試與文件，沒有部署）；E2E 2,743 |
| #265 | TERMINAL-LAZY：終端機引擎只在有終端機的頁面下載 | 435 | `09428de` | success | 停用 | 部署後檢查通過；E2E 2,914，1 項失敗（測試太慢，TEST-COVERAGE §4） |
| #266 | DL13、DL14（批次 128） | 437 | `e769969` | success | 停用 | 通過（Chromium，桌機與手機尺寸；沒有測練習題作答、真機、Safari）；55 次造訪，0 缺檔；E2E 2,937 |
| #262 | WEBKIT-PREVIEW：WebKit 看得到程式的錯誤訊息；沙盒隔離實測；FE11 的位移 | 437 | `bf7f6bb` | success | 停用 | 部署後檢查通過；50 次造訪，0 缺檔；E2E 2,983。真實 iPhone Safari 沒有驗證 |
| #267 | DL15、DL16（批次 129） | 439 | `b7514e2` | success | 停用 | 通過（同 #266 的範圍）；53 次造訪，0 缺檔；E2E 3,007 |
| #268 | FE-NARROW：FE 六堂在 320 px、文字 200% 不再過寬 | 439 | `f872a83` | success | 停用 | 部署後檢查通過；E2E 3,019，原本 12 項預期失敗都實際通過 |
| #269 | E43a：終端機的本機模組、`state` 子指令、`import`、`sensitive` | 439 | `4d934a1` | success | 停用 | 54 次造訪，0 缺檔；舊頁面在部署後才載入終端機，可以使用（INFRA_CF_02 §9）；E2E 3,019 |
| #271 | E43b：遠端 state、搬移、鎖定、`force-unlock`；終端機指令出錯時只影響那一個終端機 | 439 | `b32e08f` | success | 停用 | 53 次造訪，0 缺檔；部署後檢查通過；E2E 3,019 |
| #272 | 治理：439 堂的進度、測試涵蓋與第二輪分支清理 | 439 | `932b01c` | success | 停用 | —（只有文件） |
| #273 | DL17、DL18（批次 130） | 441 | `c018246` | success | 停用 | 51 次造訪，0 缺檔；部署後檢查通過；線上操作檢查（Chromium，1280 與 375 px）通過，沒有測練習作答；E2E 3,043 |
| #270 | DevOps 探索器只在用到的課下載 | 441 | `037c47c` | success | 停用 | 43 次造訪，0 缺檔；部署後檢查通過；E2E 3,047 |
| #274 | CLD11（批次 131） | 442 | `50c155d` | success | 停用 | 45 次造訪，0 缺檔；部署後檢查通過（從這台 Mac 第一次連線逾時，重跑通過）；E2E 3,049 |
| #275 | 治理：442 堂 | 442 | `ab71114` | success | 停用 | —（只有文件） |
| #276 | ISLAND-COVERS：29 張島嶼封面、卡片版面 | 442 | `8c8c48a` | success | 停用 | 46 次造訪，0 缺檔；正式站驗收通過（29／29，Chromium）；E2E 3,052，1 失敗（TEST-COVERAGE §4） |
| #277 | DL19、DL20（批次 133）；`dl-python` 分組 | 444 | `31618eb` | success | 停用 | Cloudflare API 故障（10013），第四次才部署成功；49 次造訪，0 缺檔；正式站驗收通過（Chromium）；E2E 3,072，同一項失敗 |
| #279 | FRAME-EGRESS：預覽的沙盒（P1-44） | 444 | `2f88fc3` | success | 停用 | 53 次造訪，0 缺檔；95 堂網頁課的頁面都有新規則；正式站隔離實測 35 項通過（Chromium、WebKit 桌機與手機，Firefox 桌機）；E2E 3,099 |
| #280 | CLD12、CLD13（批次 132） | 446 | `7254715` | success | 停用 | 部署後檢查通過；E2E 3,107 |
| #281 | DL21、DL22（批次 134） | 448 | `14a1442` | success | 停用 | 46 次造訪，0 缺檔；部署後檢查通過；E2E 3,127；正式站驗收通過（Chromium） |
| #282 | PREVIEW-MOVE：預覽位移有門檻（22 px） | 448 | `7f70e31` | success | 停用 | 46 次造訪，0 缺檔；部署後檢查通過；E2E 3,137，2 失敗（同一項測試的桌機與手機，TEST-COVERAGE §4） |
| #283 | CLD14（批次 136） | 449 | `19c469a` | success | 停用 | 31 次造訪，0 缺檔；部署後檢查通過；E2E 3,150，1 失敗（同一項） |
| #284 | PRESS-KEPT：按住時內容剛好載入，點擊不再遺失；CICD10 的測試指名模擬器 | 449 | `9112934` | success | 停用 | 部署後檢查通過；E2E 3,172，0 失敗；正式站 72 次按壓都有作用 |
| #285 | 治理：449 堂（只有文件） | 449 | `bee2c40b` | success | 停用 | —（沒有部署） |
| #286 | OPS06（批次 137） | 450 | `bd618b83` | success | 停用 | 通過；E2E 3,174，2 失敗（測試問題，TEST-COVERAGE §4） |
| #287 | DL23、DL24（批次 135） | 452 | `a0382fa3` | success | 停用 | 通過；E2E 3,194，同樣 2 項失敗 |
| #288 | LOADING-LINE：預覽載入中不再比完成後高 | 452 | `76cd7b93` | success | 停用 | 通過；E2E 3,194，同樣 2 項失敗 |
| #291 | 修正上面 2 項失敗的測試（等頁面載入完成再按鍵） | 452 | `14c2cc94` | success | 停用 | —（只有測試）；E2E 被較新的 main 取代 |
| #290 | WIDE-CHOICES：單選鈕與勾選框不再被拉寬 | 452 | `3bc0b376` | success | 停用 | 部署後檢查通過；E2E 3,252，0 失敗 |
| #289 | DL25；`dl-python` 分成三組。深度學習島 25／25 | 453 | `2908a92c` | success | 停用 | 通過；E2E 3,264，0 失敗 |
| #295 | E44：終端機的網路、安全群組與資料庫 | 453 | `325b2ba0` | success | 停用 | 部署後檢查通過；E2E 沒有完整結果：`rest-1` 超過 45 分鐘被取消，原因不明，紀錄沒有留下 |
| #292（含 #293） | OPS07（批次 139）；首頁地圖的等待文字 | 454 | `a4785842` | success | 停用 | 通過（8 輪，桌機與模擬手機，Chromium 與 WebKit）；E2E 被較新的 main 取代 |
| #297 | OPS08（批次 140） | 455 | `c2d01d56` | success | 停用 | 部署後檢查通過；合併前在分支 `12bd36bf`（檔案內容相同）跑完整 E2E：3,280，0 失敗；正式站驗收通過 |
| #303（含 #294、#296、#298、#300、#302） | CLD15（批次 144）；整份課綱只驗證一次；語言模型探索器按需下載；手機的答案格 | 456 | `9018916a` | success | 停用 | 部署後檢查通過；E2E 3,324，0 失敗；語言模型按需下載與答案格的正式站驗收通過 |
| #299 | CURRICULUM-ACCORDION：課綱頁的課程清單預設收合 | 456 | `251fdfb8` | success | 停用 | 部署後檢查通過；正式站驗收 18 項中 1 項失敗（上一頁）；E2E 3,341，**1 失敗**（TEST-COVERAGE §4） |
| #304 | LLM04、LLM05（批次 141） | 458 | `faa8168c` | success | 停用 | 部署後檢查通過；E2E 3,354，0 失敗；LLM04、LLM05 正式站驗收通過（FE05 有一次載入逾時，重開 24 次沒有重現，原因不明） |
| #307（含 #305、#306） | OPS09（批次 145）；LEGEND-NARROW：WebKit 視窗變窄後題目標題跟著變窄 | 459 | `e59d6d77` | success | 停用 | 部署後檢查通過；E2E 3,382，0 失敗；OPS09 與標題寬度正式站驗收通過 |
| #308 | 課綱頁：按卡片後立刻進課程，「上一頁」回得到課綱；展開後一定會先取看得到的課 | 459 | `508133f6` | success | 停用 | 部署後檢查通過；E2E 3,390，0 失敗；正式站驗收通過（Chromium 26 項，桌機尺寸的 WebKit、Firefox 各 13 項） |
| #309 | LLM06、LLM07（批次 142）；引擎：規模與預算、解碼 | 461 | `c0bcfb03` | success | 停用 | 部署後檢查通過；E2E 3,410，0 失敗；正式站驗收通過，找到一個舊問題（取樣探索器的「恢復預設設定」沒有還原「上文」），在批次 143 修正 |
| #310 | REDUCED-MOTION：開啟「減少動態效果」時，課程與清單頁的內容不轉場 | 461 | `24568b6b` | success | 停用 | 部署後檢查通過；E2E 3,426，0 失敗；正式站驗收通過；實機未驗證 |
| #311 | 會重複發出請求的預覽（MOB01、MOB10、MOB13），「網路請求」清單固定高度 | 461 | `760761f1` | success | 停用 | 合併前在分支跑完整 E2E；正式站檢查通過 |
| #315（含 #312–#314、#316） | TERMINAL-PREFETCH：終端機準備好之前，側欄先不預先下載其他課；OPS10（批次 146）；LLM08、LLM09（批次 143），引擎 prompt-lab；學習路徑「AI 基礎設施」60／60；程式練習的「範例」方框在桌機用滿寬度 | 464 | `0bea53ae` | success | 停用 | 部署後檢查通過；E2E 3,464，0 失敗；OPS10、LLM08、LLM09 正式站驗收通過 |
| #318 | OPS11（批次 147） | 465 | `b84be2cd` | success | 停用 | 部署後檢查通過；E2E 3,474，0 失敗；正式站驗收通過（終端機檔案的測試沒有在正式站跑） |
| #321 | 首頁地圖：操作提示不再蓋住選單 | 465 | `61e6388d` | success | 停用 | 部署後檢查通過；E2E 3,492，0 失敗；GPU 紀錄通過；測試站與正式站驗收通過 |
| #317 | 預覽隔離測試加上 WebKit 與 Firefox | 465 | `19c0b19a` | success | 停用 | 合併前在分支跑完整 E2E：3,526，0 失敗（含隔離 52 項）；main 的 E2E 由 Coordinator 取消，以 `597c1074` 那次為準 |
| #322（含 #319、#320） | CICD09、CICD13、CICD15：`docker push` 失敗時工作流程會停下來；6 張島嶼封面重拍 | 465 | `597c1074` | success | 停用 | 部署後檢查通過；E2E 3,544，0 失敗 |
| #327（含 #323–#326） | WebRTC 防護；OPS12（批次 148）；告警規則練習不再接受一直在觸發的規則；發布準備度與網站文字 | 466 | `87e266e0` | success | 停用 | 部署後檢查通過；E2E 3,614，0 失敗；OPS12 與三堂告警練習正式站驗收 40 項通過；WebRTC 在正式站三種瀏覽器都是 0 個封包 |
| #328、#329、#330 | OPS13（批次 149）；測試：WebKit 離開頁面時放過三個網址的訊息；LLM-ENTRY：語言模型探索器共用一個入口檔；驗證終端機課時相同的指令只重播一次（KUB12 在 CI 超過 5 秒上限，上限不變） | 467 | `26de88bb` | success | 停用 | 合在整合 PR #331；第一次 CI 因 KUB12 驗證超過 5 秒失敗，改成同樣的指令只算一次後通過（上限不變）；部署後檢查通過；E2E 3,638，0 失敗 |
| #332 | OPS14 資料漂移與品質監控（批次 150），**90% 里程碑** | 468 | `40ce9904` | success | 停用 | 第一次 CI 因 ML22 的舊範例在慢的機器上超過單次 20 秒而失敗，重跑失敗的工作一次後通過（上限不變）；部署後檢查通過；E2E 3,650，0 失敗 |
| #333、#334、#335 | LLM10、LLM11（批次 151），同時把 ML22、ML13 的兩個範例縮短；手機：標題與鍵盤焦點不再被選單列蓋住，頁首跟著文字長高；終端機的輸出留在螢幕鍵盤上方；90% 里程碑紀錄 | 470 | `9d22b7be` | success | 停用 | 合在整合 PR #336；部署後檢查通過；E2E 3,730，0 失敗；LLM10、LLM11 與三項手機修正正式站驗收通過。#333 改到地圖標籤的一個字元，附 Mac 顯示卡紀錄（`5b2081f0`，桌機與手機設定都是每秒 60 格、6.00°、掉幀 0） |
| #337、#338 | LLM12–LLM17（批次 152–154）；引擎：結構化輸出、函式呼叫、檢索、鄰近圖、切塊、混合檢索；文字放大到 200%（全部 9 種尺寸）時頁面不再左右捲動，按鈕不被裁掉；測試：桌機 Firefox 等捲動停住再量位移（上限仍是 1 px） | 476 | `ee646183` | success | 停用 | 合在整合 PR #339（12-17 檢查全過，12-21 才合併，原因見 WORKSTREAM_CHECKPOINTS〈避免整合停擺〉）；部署後檢查通過；476 個課程網址都是 200；main 的 E2E 0 失敗 |
| #342 | 安全：每一頁帶 `Connection-Allowlist`，Chromium 的預覽不能再用 `<link>` 送出請求（P1-44，#340）。WebKit 與 Firefox 的 `preconnect` 仍擋不住 | 476 | `0a2333aa` | success | 停用 | 合併前以同一份網站檔案在本機的 Wrangler 重現缺口並確認擋住，站內換頁也一樣；測試站只准特定分支部署，所以沒有在那裡先驗。上線後對正式站跑 `link-hints.spec.ts`（完整的 Chromium）5 項通過，課程線再用實際的 Chrome 159 量測，預覽沒有連線（#340） |
| #343 | GEN16、AG01、AG02（批次 157），第 29 座島開放 | 479 | `9bc3137b` | success | 停用 | 合在整合 PR #346；正式站 482 個課程網址全部 200 |
| #345 | LLM18–LLM20（批次 155、156） | 482 | `9bc3137b` | success | 停用 | 合在整合 PR #346；正式站驗收 15 頁次、665 項，沒有頁面錯誤；OPS15–OPS20 的先修條件隨之滿足 |
| #344 | CLAUDE.md 新增〈模型、Effort 與 Token 用量〉（使用者 2026-12-21 指示）：預設 Sonnet＋Medium，資安與重大疑難才升級；安全檢查與品質關卡不變 | 482 | `9bc3137b` | success | 停用 | 另加 `.claude/settings.json`（新 Session 的預設模型，使用者同日批准）；Effort 與桌面 App 是否套用未驗證；合在整合 PR |
| #347 | AG03–AG09（批次 164） | 489 | `834094fa` | success | 停用 | 合在整合 PR #350；正式站互動驗收通過：桌機與手機 Chromium、手機 WebKit 各 14 項 |
| #348 | OPS15–OPS20（批次 158、159），AI 工程與 MLOps 島完成 | 495 | `834094fa` | success | 停用 | 合在整合 PR #350；審閱後改 15 處，OPS17 待專業人士審閱 |
| #349 | LLM21–LLM25（批次 160–163），大型語言模型島完成 | 500 | `834094fa` | success | 停用 | 合在整合 PR #350。第一次 E2E 在桌機與手機各失敗 7 項：AI 代理的課為了一個函式下載了語言模型的程式，把共用函式移到 `src/lib/vectors.ts` 後通過；500 個課程網址都是 200；main 的 E2E 3,884 通過、0 失敗、354 略過 |
| #351 | AG10–AG18（批次 165、166） | 509 | `f9e95631` | success | 停用 | 合併前雲端 unit 抓到 AG13 的分類名稱帶反引號，改一行後通過；509 個課程網址都是 200；main 的 E2E 3,944 通過、0 失敗、354 略過；正式站互動驗收通過（三種瀏覽器設定各 17 項，AG12 另用臨時腳本） |
| #352 | AG19–AG25、GEN17–GEN20（批次 167、168），**520 堂全部發布** | 520 | `49430aa4` | success | 停用 | 審閱後改 37 點；第一次 E2E 抓到 AG20、AG25 的內層清單沒有左邊的空間（24 處），修正後通過；520 個課程網址都是 200，`/trials` 404；main 的 E2E 4,024 通過、0 失敗、354 略過；最後 11 堂正式站互動驗收通過（三種瀏覽器設定各 26 項），全站 541 頁都是 200 |
| #353 | 測試：AG12 的時序圖與練習有固定的瀏覽器測試；520 堂的治理紀錄 | 520 | `bc141826` | success | 停用 | 合在整合 PR #354，沒有產品變更；520 個課程網址都是 200。main 的 E2E 第一次有 1 項失敗（`reduced-motion.spec.ts`，ML05 一個選項的高度 44→45，桌機 Chromium），重跑該組後通過；原因是 HTML 剛好下載到選項中間，頁面沒有錯，測試在 #359 修正 |
| #355、#356 | #355：4 項試煉測試改和私有題庫自己的登錄比對；issue #340 的已知缺口有測試量測（WebKit、Firefox，**不是修正**）。#356：RWD10 的 `sizes` 練習在 Safari 引擎接受正確答案（P1-51） | 520 | `759c5785` | success | 停用 | 合在整合 PR #357，合併前完整 E2E 通過；隔離工作的測試數下限從 26 提高到實際的 46 |
| #358、#359 | 1.0 發布前驗收：預覽的限制照實寫（說明與 7 堂課 14 處）、過時的「尚無教材」、三個無障礙小問題；iPad mini 模擬器第一輪、真機驗收表、GEN19／MIS16／OPS17／AIF19 的法律審閱清單、1.0 Release Notes 草稿；`reduced-motion` 只量完整送達的選項 | 520 | `ec0489a2` | 見 GitHub | 停用 | 合在整合 PR #360，合併前完整 E2E 通過 |
| #361、#362、#363、#364 | 依賴的 8 項漏洞修好 6 項（只改 lockfile；留下 `minimatch` 2 項中度，只在 ESLint 使用）；AIF19、AIF20 補上法規待審閱的標示；平板寬度的島名不再被地圖邊緣切掉（附 Mac GPU 紀錄）；RWD11 的正確答案在 Firefox 會通過；輪詢範例的請求清單按 Home 會回到最上面（P1-59） | 520 | `ff4cd8bf` | success | 停用 | 合在整合 PR #365。第一次完整 E2E 有 1 項失敗（`steady-requests.spec.ts`，按 Home 後停在 25 px）：SA 比對修正前後各 20 次、放慢 6 倍各 120 次，main 本來就有，是產品錯誤，修正後放慢 6 倍 240 次 0 錯。隔離工作 137 項在一個工作裡用了 20 分鐘的 19 分 52 秒，下一輪跑到 133 項時超時（沒有失敗），改成每個引擎一個平行工作，上限不變。正式站 520 個網址 200；UX 驗收：RWD07／10／11 共 18 項三種引擎通過（Firefox 第一次 17／18，「沒有檢查完」，當時電腦負載約 14，原因未證實），島名 5 種寬度三種引擎通過（1133 px 沒有轉動檢查），7 堂課的新說明與 5 堂的審閱標示都在；Chrome 159 在正式站的 12 題 RWD 練習各 5 次全過 |
| #366 | 一般的 Chrome 裡網頁課的預覽一開始是 0×0（P1-58）：框架先空著、沙盒已設好地放進頁面，排好大小後才給頁面；沙盒、CSP 與訊息檢查都不變。WebKit 的 6 項測試改用 Safari 的按鍵；2 項對照測試改由本機伺服器計數 | 520 | `83d6371b` | success | 停用 | 完整 E2E 的 `browser (rest-4)` 在 45 分鐘超時（519 項跑到 431，沒有失敗）：和預覽無關的測試也慢 1.45 倍，是機器慢；只重跑該組 27 分鐘通過，網頁課的時間和 main 相同。UX 驗收：MOB04 滑桿與練習在五種瀏覽器設定（含安裝的 Chrome 159，headless）各 3／3、各開 5 次都拖得動；718 個預覽沒有 0；Firefox 的 WEB14 一題要在框裡捲動（P1-60，#366 之前就有） |
| #367 | 網頁課的正確答案與常見錯誤在完整 Chromium 再跑一次（新工作，191 項）；whole-chromium 指定 channel、不安裝 headless shell（#366 時 CI 其實用 headless shell，那 3 項抓不到 P1-58）；browser 的 rest 從 9 組改 10 組 | 520 | `3d49385a` | success | 停用 | 只有 CI、測試與文件；部署工作仍判定要部署（deploy 51016197223 success），正式站是 `3d49385a`，520 個網址 200。合併前完整 E2E 通過，最慢一組 26.9 分（上限 45），exercises 8.1 分 |
| #369、#370 | #370：18 項測試不再假設 Chromium（WebKit 用 Option＋Tab、地圖拖曳每步等畫面、引擎自己的訊息、軟體算圖、Firefox 的 43.99998 px），新增只供手動執行的 `playwright.engines.config.ts`（trace 不拍快照，KUB14 原本因此逾時）；#369：Safari 按「下一步」之後方向鍵沒有作用（P1-61），共用的 `Stepper` 按下時自己取得焦點 | 520 | `97981789` | success | 停用 | 起因是 `3d49385a` 的桌機 WebKit／Firefox 完整 E2E（WebKit 1,994 通過／209 略過／17 失敗，Firefox 2,008／209／3；20 項失敗單獨重跑都再失敗，1 個產品問題、18 項測試問題，沒有略過、重試或放寬）。兩個 PR 合在一起先跑完整 E2E（`ab68fef7`，16 個工作全部 success）；#369 以 update-branch 跟上 main，內容與測過的相同。deploy 51260469567 success，正式站 `97981789`，520 個網址 200，main E2E success。正式站驗收 P1-61：D05、A11／A12 的 3 項在桌機 WebKit、桌機 Firefox、手機尺寸 WebKit 都通過，不重試。**修正後的版本沒有再跑桌機 WebKit／Firefox 全量**，只跑了 20 項原失敗與改到的測試 |
| #372 | 圖形編輯器在觸控螢幕新增或刪除後，焦點給那一列而不是選單，iOS 的選單不再自己打開（P1-62，18 堂共用）；鍵盤、沒有觸控螢幕的滑鼠與播報不變 | 520 | `3f54d627` | success | 停用 | 合併前在 PR 分支跑完整 E2E（run 51272196299）success；SA 線：DOM 8 項、E2E 1 項新增，相關 E2E 三種引擎桌機與手機尺寸 204 通過，完整 Vitest 通過；iOS 模擬器（不是實機）SA07、SA08、UX10 選單不再打開。deploy 51280804724 success，正式站 `3f54d627`，520 個網址 200，main E2E success |
| #374 | 1.0 最後驗收（發布驗收 Session）：`parse5` 8.1.1（高風險漏洞，只在測試用的 jsdom）、`scene-layers` 拖曳每步等畫面、README 改成現況、安全檢查、路線圖（只有規劃）、裝置與報讀器步驟、iPad mini 模擬器 22 項 | 520 | `86c42082` | success | 停用 | 沒有改 src；桌機 WebKit 全量 2,011／209／1、Firefox 2,011／209／1（產品 `3f54d627`，失敗已歸類）；deploy 51309182281 success，520 個網址 200 |
| #375 | 縮放頁面時網頁練習判分錯誤（P1-57）：檢查的框架裡再放一層同樣沙盒的框架，抵消縮放；評分要求、誤差、時間上限不變；隔離測試加上這一種（下限 73／85／51） | 520 | `f90a8531` | success | 停用 | 合併前 PR 的完整 E2E 16 個工作 success（Firefox 隔離 16.6 分，上限 20）；正式站縮放 24 項通過（Chromium、Firefox）；WebKit 不走新路徑，Safari 縮放沒有驗證 |
| #376 | **Logic Island v1.0**：頁首 v1.0、package.json 1.0.0、Release Notes 定稿 | 520 | `af0e4ecc` | success | 停用 | 使用者 2026-12-23 附條件核准（法規課照「尚待審閱」標示、實機與報讀器未測照實揭露、接受已記錄限制含 #340、#7／#35／#44 不動）。deploy 51338983825 success，smoke 36 個要求 ok，520 個網址 200。**tag [`v1.0.0`](https://github.com/vince115/logic-island/tree/v1.0.0) 在 `af0e4ecc`** |
| #378 | **Logic Island v1.0.1**：情境式側欄（課程頁與島嶼入口只列目前的島，群島頁只列自己的島；完整課綱與實驗島不變）；頁首 v1.0.1、package.json 1.0.1 | 520 | `00c1c701` | success | 停用 | 合併前 PR 的完整 E2E 51509210901 16 個工作 success；deploy 51516180565 success，520 個網址 200，/trials 404，smoke 36 個要求 ok。tag [`v1.0.1`](https://github.com/vince115/logic-island/tree/v1.0.1) 在 `00c1c701`（GitHub Release 2026-12-24 改為草稿，以後版本只建 tag），`v1.0.0` 不動。發布驗收 Session 在正式站跑側欄測試 69 通過、1 略過 |

#250 起的 E2E 欄只算真正通過的項目；每次另有 321 項略過，到 #267 為止每次還有 12 項預期失敗（#268 修正）；非預期失敗除了表中寫明的都是 0（[TEST-COVERAGE](TEST-COVERAGE.md) §3.1、§4）。

- 2026-12-11 探測：`/`、`/curriculum`、`/regions/cs`、`/regions/ai`、`/regions/design`、`/regions/web`、`/regions/sys` 皆 200；`/trials` 404（旗標關，符合預期）。`45e0ef9` 的 gates 與 Vercel 都是 success。

## 5. Claude Session（2026-12-11）

**唯一的 Coordinator 是 `local_b5d7bb82`**；同名的 `local_e5098c97` 是重複的，已停止工作且沒有獨有內容（其未推送分支已備份並整合）。

| 處置 | Session |
|---|---|
| 保留：Coordinator | Logic Island 全域開發盤點與分支治理 `local_b5d7bb82` |
| 保留：主線 | v2 規劃 `local_69365bc6`（UX）、MD2 flow engine… `local_9e4c6903`（SA）、v2 規劃 (fork) `local_b8da6c79`（ML） |
| 保留：等產品決定 | 多區域 3D 世界架構 `local_1a4ec68a`（D-03）、Fix P9 phone layout `local_19d0bcaf`（D-07）、訪客在線人口系統 `local_d2e793ca`（D-06）、共用試煉系統架構評估 `local_3282c47f`（D-05） |
| **可封存（使用者在側欄操作）** | 全域開發盤點與分支治理（重複）`local_e5098c97`；CA10 and warehouse dataset… `local_90a14a84`；自主課程補完 `local_8b782ae7`；五區域架構擴展 `local_50a6afa2` 與其 fork `local_5b459d1b`；P9 架構與製作規格盤點 `local_4aab3705`；logic-island-p8 工作目錄清理 `local_bc44a495`；Git Worktree 審計與整合 `local_fcbc72be`；導覽系統與 Sidebar 改版 `local_a97681fd`；考題系統 localhost 檢查 `local_a67801e5`；專案更名 `local_6ee9d464` |

## 6. CI 效能（GOV-CI-01，正式統計 2026-12-12）

**已結案**（使用者 2026-12-12）：總時間中位數 28.4 → 12.1 分（−57.4%），Runner 用量 +27%。只繼續統計，不再重構 CI；main 保護、必要檢查與失敗封閉維持不變。

改善前：2026-12-11 的 39 次完整成功執行。改善後：#190（2026-12-11 16:20Z）起到 #199 為止**全部 22 次成功執行**（PR 12 次、main 10 次；`scripts/status-report.ts` 可重算）。使用者 2026-12-12：達到 10 次以上才更新正式統計；目前不做第二輪架構重構，也不再拆分 `programs`。

| | 改善前（39 次） | 改善後（22 次） |
|---|---|---|
| 總時間（中位數；平均；範圍） | 28.4 分；29.3；23.2–36.0 | **12.1 分；11.8；8.9–14.7** |
| 關鍵路徑 | `verify`（中位數 28.1 分） | `programs` 20 次、`unit` 2 次（各約 9–13 分） |
| Runner 用量（中位數；範圍） | 29.4 分鐘 | 37.3 分鐘；32.4–43.9（+27%；公開 repository 不計費） |
| 排隊、安裝 | 各約 3 秒 | 相同；抽查 2 次，每個 job 的 pnpm 與 pip 快取都命中（12／12） |
| 測試檔／案例 | 228／7,102（`ab60ab0`） | #190 稽核：228 = 228，7,102 → 7,104（多的 2 個是防漏測試）；之後隨課程增加，#199 為 244 檔／7,551 項 |

各 job 的範圍（分）：`programs` 8.7–14.0、`unit` 5.8–10.2、`verify` 4.7–7.8、`webcode` 5.7–8.4、`ml-python` 2.1–6.8（ML 課增加後變長，仍不在關鍵路徑上）。

- 慢的原因是測試依序執行，不是排隊或快取；同樣的工作會因 runner 不同差約 1.5 倍。
- 失敗封閉的演練（run 48828764265，拋棄式分支）：工作取消、略過、缺 `javac`、缺 Python 套件，`gates` 都判定失敗。漏掉測試檔由 `tests/ci-gates.test.ts` 擋下（本機破壞測試 4 種）。
- 必要檢查的名稱（`gates`）與 Ruleset 都沒有改。
