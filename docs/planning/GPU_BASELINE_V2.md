# GPU-BASELINE-V2：桌面 GPU 參考環境

決策 [D-24](../governance/DECISION-REGISTER.md)：使用者 2026-12-14 批准，2026-12-15 確認，以下面這台 Mac 作為主要的桌面 GPU 參考環境，用來量 3D 地圖的第二層檢查（D-21，[TESTING_STATUS](../handoff/TESTING_STATUS.md)「3D 地圖的兩層檢查」）。這份文件只記錄參考環境與它的第一份紀錄，**門檻、測試與合併規則都沒有改變**。

## 參考環境

2026-12-15 在這台 Mac 上讀出，和第一份紀錄（2026-12-14，`4dff2bb3`）寫的相同。

| 項目 | 內容 | 讀取方式 |
|---|---|---|
| 電腦 | Mac mini（Mac18,5） | `system_profiler SPHardwareDataType` |
| 晶片 | Apple M6，CPU 12 核（2 Super、4 Performance、6 Efficiency） | 同上 |
| GPU | Apple M6，12 核，Metal 4 | `system_profiler SPDisplaysDataType` |
| 記憶體 | 32 GB | `system_profiler SPHardwareDataType` |
| 作業系統 | macOS 27.2.1（26B131） | `sw_vers` |
| 瀏覽器 | Chromium 156.0.8078.4（Playwright 1.64.1，headless） | Playwright 的 `browser.version()` 與專案鎖定的版本 |
| WebGL | `ANGLE (Apple, ANGLE Metal Renderer: Apple M6, Unspecified Version)` | 以 `PERF_GPU=metal` 的啟動參數（`--use-angle=metal --enable-gpu --ignore-gpu-blocklist`）開啟後讀 `UNMASKED_RENDERER_WEBGL` |
| 手機設定 | iPhone 13 的模擬（390×664，DPR 3），在同一台 Mac 上，不是真機 | `playwright.config.ts` 的 mobile-chromium |

- 同一個 Chromium 沒有加上那些參數時，讀到的是 SwiftShader（處理器繪圖）。`perf/orbit.perf.ts` 會因此失敗，不會略過。
- 晶片、記憶體、macOS 或瀏覽器的主要版本改變時，先在同一個 commit 上重新量一次，當作新的比較起點，並在這裡記下來。

## 門檻（沒有改變）

| 項目 | 要求 |
|---|---|
| 每秒格數 | 桌機設定至少 50 格；手機設定只記錄，沒有門檻 |
| 旋轉速度 | 每秒 5.7–6.3°（6° 的誤差不超過 5%） |
| 重畫 | 旋轉時陰影重畫 0；停止後重畫 0 |
| 正常版本 | 必須通過 |
| 負向測試 | 轉慢 30% 與轉快 40% 都必須失敗 |
| 沒有 GPU | 測試失敗，不能宣稱通過 |

- 涉及 3D 渲染、模型、相機、動畫或效能的 PR，仍然要附上**該 commit SHA** 的紀錄（`PERF_OUT` 寫出的 Markdown），沒有就不合併。
- GitHub 的第一層不變：功能測試 `e2e/hex-camera.spec.ts`、`e2e/candidate-integration.spec.ts`，以及不需要顯示卡的旋轉數學測試 `tests/auto-orbit.test.ts`。
- 量測方式與指令見 TESTING_STATUS「3D 地圖的兩層檢查」：在那個 commit 的隔離副本建置並以 `next start` 啟動；量測時不同時跑其他測試或建置，並記錄開始時的系統負載。

## 第一份紀錄

`4dff2bb399f79f4827f3360aa24939d67a673a03`（PR #217；合併後 main `e558bb12` 的檔案內容與它相同），2026-12-14 16:37–16:39 量測，期間沒有其他測試或建置。

| 設定 | 輪數 | 每秒轉的角度 | 平均 FPS | 每格時間中位數／P95 | 掉幀 | 每格 draw call | 陰影重畫／停止後重畫 | 結果 |
|---|---|---|---|---|---|---|---|---|
| 桌機（1440×1000，DPR 1） | 3 | 6.00° | 60.0 | 16.7／16.7–16.8 毫秒 | 0／600 | 43 | 0／0 | 通過 |
| 手機（390×664，DPR 3） | 3 | 6.00° | 60.0 | 16.7／16.7–16.8 毫秒 | 0／600 | 43 | 0／0 | 通過 |

場景是 `/islands/hex/scale/37`（37 格地圖，全景），模型 `/models/islands/basics-island.v2.1.glb`（859 KB，SHA-256 前 12 碼 `37226e9ba7df`）；暖機 2 秒、量測 10 秒，每輪重新載入。完整的表格在 PR #217。

同一個 PR 在這台 Mac 上做的負向測試（把 `orbitStep` 乘上 0.7 與 1.4 後重新建置）：

| 植入的錯誤 | 第二層（這台 Mac） |
|---|---|
| 沒有（正常版本） | 通過，每秒 6.00°、60 格 |
| 轉慢 30% | 失敗，每秒 4.20° |
| 轉快 40% | 失敗，每秒 8.40–8.41° |
| 畫面降到每秒 44 格 | 桌機設定失敗；手機設定只記錄 |
| 沒有顯示卡 | 失敗 |

**讀這份紀錄要注意**：60 格是瀏覽器的更新上限，不是這台 Mac 的極限。變慢但仍在 60 格以上的退步，這項測試看不出來；每格 draw call 可以輔助判斷。

## 舊的參考機與舊紀錄（保留，不改寫）

- **Mac mini M1 16 GB**：[TEST-COVERAGE](../governance/TEST-COVERAGE.md) §5（D-21 的規則）原本指定的參考機，依 D-24 保留。repo 裡沒有在 M1 上量到的紀錄（2026-12-15 在 main 與所有分支的歷史裡找「Mac mini M1」，只出現在指定它的文件），所以：
  - 這份 M6 的紀錄不能證明 M1 也達到每秒 50 格。
  - 以後在 M1 上量的結果是 M1 自己的基準，和 M6 的數字分開記錄。
- **2026-10-30 以後的舊紀錄**：`logs/2026-10-30-d2c2-performance.md`、`logs/2026-10-30-d3-0-baseline.md`、`logs/2026-10-30-d3-2-shared-explorer.md` 與 KNOWN_ISSUES 的 P1-21、P1-25、P1-26 寫的是 Apple M6；P8.2–P8.5、P9.3、P9.8a–P9.8c 只寫 Metal 或 Apple GPU。它們沒有記錄記憶體，有些也沒有記錄系統版本，不能確定是同一台電腦。保留原樣，不補猜沒有寫明的型號。
- **不同硬體的 FPS 不能當作版本改善的證據**。要說一個版本比較快或比較慢，兩個 commit 必須在同一台電腦、同一個系統與瀏覽器版本、同一個量測方式上各量一次。
