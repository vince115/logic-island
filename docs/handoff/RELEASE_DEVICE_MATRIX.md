# 真機驗收矩陣（1.0）

> 2026-12-21。用來分清楚三種證據，並安排實機測試。3D 地圖的效能量測另見 [DEVICE_ACCEPTANCE](DEVICE_ACCEPTANCE.md)。

## 1. 三種證據

| 代號 | 證據 | 能證明 | 不能證明 |
|---|---|---|---|
| E | 瀏覽器模擬：Playwright 的 Chromium、WebKit、Firefox，設成手機或桌機尺寸 | 功能、版面、鍵盤操作 | 真的 Safari、觸控手感、裝置效能 |
| S | iOS 模擬器裡的 Safari | Safari 的介面、螢幕鍵盤、旋轉 | GPU、記憶體上限、觸控精準度、耗電 |
| H | 真實硬體 | 那一台裝置的結果 | 其他機型 |

**只有 H 可以寫成「某裝置可用」。** S 一律寫「iOS 模擬器」。

## 2. 目前的狀態

| 裝置 | E | S | H |
|---|---|---|---|
| iPhone（Safari） | 有：手機尺寸的 WebKit，部分測試 | 有：iPhone 17、iOS 27.3，22 項通過 21 項，其餘 1 項已修正 | **沒有測** |
| iPad（Safari） | 只抽查：744–1133 px 的首頁名牌 | 有：iPad mini、iOS 27.3，22 項中 9 項通過、8 項只做一部分、5 項沒有測 | **沒有測** |
| Android（Chrome） | 有：手機尺寸的 Chromium，每次 main 更新都跑 | 不適用 | **沒有測** |
| Windows（Edge、Chrome、Firefox） | 只有 Linux 與 macOS 上的 Chromium、Firefox | 不適用 | **沒有測** |
| Mac（正式版 Safari、Chrome、Firefox） | 有：Playwright 的三種引擎 | 不適用 | Chrome 只抽查，Safari 與 Firefox **沒有測** |

模擬器的逐項結果在 [IOS_SIMULATOR_RUNBOOK](IOS_SIMULATOR_RUNBOOK.md) §5。

## 3. 建議的實機

每一類至少一台，每台約 30 分鐘：

| 優先 | 裝置 | 為什麼 |
|---|---|---|
| 1 | iPhone，任一台近三年的機型 | 使用者最多；確認 3D 地圖偏暗（P1-48）只在模擬器發生 |
| 2 | 中階 Android 手機 | 記憶體與 GPU 差異最大 |
| 3 | Windows 筆電，Edge | 字型、捲軸與高對比 |
| 4 | iPad | 平板寬度的地圖名牌（P1-53） |

## 4. 實機驗收表

測試者填「通過」「失敗」或「沒有測」，失敗時附截圖與步驟。測試前打開 `/version.json`，記下 `commit`。

| # | 項目 | 頁面 | 通過的條件 | iPhone | iPad | Android | Windows |
|---|---|---|---|---|---|---|---|
| 1 | 3D 地圖 | `/` | 看得到島嶼，顏色正常；可以旋轉、縮放、點島 | | | | |
| 2 | 頁面捲動 | `/` | 從地圖下方可以捲動頁面，不會卡住 | | | | |
| 3 | 反覆進出 3D 頁五次 | `/` 與 `/curriculum` | 沒有當掉或空白 | | | | |
| 4 | 側欄選單 | 任一課 | 可以展開、收起、打開另一堂課 | | | | |
| 5 | 課綱清單 | `/curriculum` | 展開後打開一堂課，返回時位置還在 | | | | |
| 6 | 終端機與鍵盤 | `/curriculum/linux-file-permissions` | 輸入列沒有被鍵盤遮住，輸出看得到 | | | | |
| 7 | 網頁預覽 | `/curriculum/javascript-and-the-dom` | 可以輸入、執行、檢查 | | | | |
| 8 | SQL | `/curriculum/database-concepts` | 查詢有結果 | | | | |
| 9 | 個案看板 | `/curriculum/cloud-security-basics` | 選單與檢查可用 | | | | |
| 10 | 流程圖 | `/curriculum/process-modeling-dfd-bpmn` | 可以新增並連接元素 | | | | |
| 11 | 觀念測驗 | 任一課 | 作答、提交、看得到解說 | | | | |
| 12 | 完成狀態 | 任一課 | 關掉瀏覽器再打開，進度還在 | | | | |
| 13 | 旋轉 | 任一課 | 內容還在，沒有左右捲動 | | | | 不適用 |
| 14 | 深色模式 | 首頁、任一課 | 重新載入後看得清楚 | | | | |
| 15 | 文字放大 150% | 任一課 | 文字換行，頁首沒有被切掉 | | | | |
| 16 | 螢幕報讀器 | 任一課與測驗 | 讀得出標題、選項與結果（VoiceOver、TalkBack、NVDA） | | | | |

## 5. 結果

| 日期 | 裝置與系統 | 瀏覽器 | commit | 通過／失敗／沒有測 | 測試者 |
|---|---|---|---|---|---|
| — | — | — | — | 還沒有任何實機結果 | — |
