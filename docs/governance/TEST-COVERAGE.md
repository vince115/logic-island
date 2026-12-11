# 測試覆蓋矩陣（TEST-COVERAGE）

> 更新日期：2026-12-12（Asia/Taipei）｜維護者：Project Coordinator｜依據：`.github/workflows/`、GitHub Actions 的實際執行、[CROSS_BROWSER_ACCEPTANCE](../planning/CROSS_BROWSER_ACCEPTANCE.md)、[TESTING_STATUS](../handoff/TESTING_STATUS.md)。
>
> **`gates` 通過只代表第 1 層通過。** 各層的結果分開講，不互相代替；`cancelled`、`skipped`、沒有執行都不是通過。

## 1. 各層

| 層 | 何時執行 | 擋合併 | 內容 | 沒有涵蓋 |
|---|---|---|---|---|
| 1. PR gates（`trials-ci` → `gates`） | 每個 PR、每次 main 更新 | **是**（唯一的必要檢查） | `verify`：型別、ESLint、題庫防護與洩漏檢查、正式建置、路由探測；`unit`：全部單元與 DOM 測試；`programs`：課程四語言程式；`webcode`：網頁課程在 Chromium 的判定；`ml-python`：科學 Python 程式 | 課程頁在瀏覽器裡的操作、版面、3D、其他瀏覽器 |
| 2. Main Full E2E（`e2e`） | 每次 main 更新 | 否 | `e2e/` 全部，桌機與手機尺寸，Chromium，旗標與正式站相同（全關） | 旗標開啟的功能（測試自行略過）、其他瀏覽器 |
| 3. 開發者本機 E2E | 開 PR 前，由負責的工作線 | 否（交接訊息要附結果） | 與自己改動相關的 spec，或全套 | 同第 2 層 |
| 4. 跨瀏覽器 | 手動，依 CROSS_BROWSER_ACCEPTANCE；新增互動引擎時必做 | 否 | Playwright 的 Firefox 與 WebKit：代表性課程、建圖、3D 首頁、導覽 | **不是 Safari，也不是 iPhone 真機** |
| 5. Production 驗收 | 每次有課程或畫面變更的合併之後 | 否（失敗會暫停該工作線的下一次整合） | 新課的互動、相鄰課程、桌機與手機尺寸、console | 真機、螢幕閱讀器 |
| 6. 真機 | 尚未定期執行 | 否 | 見 DEVICE_ACCEPTANCE | — |

## 2. 依風險看

| 風險 | 第 1 層 | 第 2 層 | 其他 |
|---|---|---|---|
| 課程內容、答案、程式輸出錯誤 | 有 | 有 | 5 |
| 互動引擎的判定邏輯 | 有（單元、DOM） | 有 | 4、5 |
| 建圖的文字溢出等幾何問題（例：SA09） | 沒有 | 有 | 3 |
| 全部課程的水平溢出 | 沒有 | 有 | 5 |
| 頁面載入完成前的操作（FIX-HYDRATION） | 部分 | 有 | — |
| 3D 地圖 | 沒有 | 有，但 GitHub 的機器用軟體畫 3D，少數測試會逾時 | 3、4 |
| 鍵盤與無障礙 | 部分 | 有 | 沒有螢幕閱讀器驗收 |
| WebKit 的控制項高度 | 沒有 | 沒有 | 4（FIX-SELECT 的防回歸測試見該 PR） |
| 旗標關閉中的功能（試煉、P9、在線人口） | 部分 | 略過 | 3（負責的工作線在本機開旗標執行） |

第 1 層沒有放入完整 E2E 的原因：單次約 20 分鐘、8 台機器，放進每個 PR 會抵消 GOV-CI-01 的改善。

## 3. Main Full E2E 的規則

- **不會一直被取消**：執行中的一次不取消；GitHub 只保留一個排隊中的，較舊的會標成 `cancelled`，所以最新的 main 最後一定有完整結果。
- **證據**：每次的報告，以及失敗的截圖與 trace，存成 `e2e-<commit SHA>-<份>`，保留 14 天。沒有 retry。
- **誰看**：Coordinator 在下一次整合前查看最新一次（`scripts/status-report.ts` 會列出），與 §4 比對。

| 判定 | 處置 |
|---|---|
| 學習者看得到的重大退步 | 暫停受影響工作線的後續整合，優先修正；其他工作線照常。不自動回滾 |
| 測試的時機或寫法問題 | 修測試的等待與量測契約；不增加 retry、不放寬誤差、不略過 |
| 環境問題（機器太慢、下載失敗） | 記在 §4，附證據；同一項連續出現就要處理 |
| `cancelled`／沒有執行 | 視為沒有結果，等最新的 main 跑完 |

## 4. Main Full E2E 的已知失敗（不在這張表上的都是新的）

第三次試跑（`7299769`，內容等於 main `52b0e39`，2026-12-12）：964 通過、7 失敗。

| 測試 | 判定 | 處理 |
|---|---|---|
| `webcode-lessons.spec.ts` FE15「用鍵盤檢查參考解答」，桌機與手機 | 疑似產品問題：載入完成前輸入，編輯器的內容會接在一起（待驗證） | FIX-HYDRATION（UX 線） |
| `webcode-lessons.spec.ts` FE12（偶發） | 測試只等 5 秒，短於產品自己的檢查時間 | FIX-HYDRATION |
| `case-board-hydration.spec.ts`「站內連結進入課程」（偶發） | 測試依賴載入快慢 | FIX-HYDRATION |
| `candidate-integration.spec.ts`、`hex-camera.spec.ts` 的旋轉與自動環繞（2～5 項，每次不同） | 環境：軟體繪圖太慢；前者另有 issue #36 | 待處理；3D 有改動時由負責的工作線在本機全跑 |
| `model-diagram.spec.ts` SA09（本機偶發，GitHub 上尚未出現） | 調查中 | SA 線 |
