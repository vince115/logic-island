# ml-explorer 能力與 data-explorer（ENG-ML1a，階段 ME0）

> 日期 2026-12-11。機器學習島（ML）的第一個引擎階段。這個階段只建能力，不發布課程（+0），也不登錄島。整體規劃在 [ML0](ML0_MACHINE_LEARNING_CAPABILITY.md)（ENG-ML0）。

## 1. 範圍

- 新的課程能力 `ml-explorer`，課程內容放在 `content.ml`：資料集、資料探索器、練習。
- 新的課程活動 `data-explorer`。ML01 的藍圖活動 `pipeline-diagram` 也對應到它。
- `ml-explorer` 只能與 `python-code` 同時使用（ML02 以後的課會用到）；`python-code` 最多搭配一種探索器能力（`llm-explorer` 或 `ml-explorer`）。
- 全部在瀏覽器裡計算：沒有 API、沒有下載、沒有 Web Worker、沒有 Pyodide，也沒有預先寫死的訓練結果。

**和 ENG-ML0 的規劃不同的地方**：規劃寫「島嶼登錄為預備」，這一階段沒有做。`PREPARED_ISLAND_IDS` 一改，其他十座島的測試都要跟著改；近期的島（CLD、DSY）也是隨第一批課直接登錄。所以 ML 島在 ML-1 登錄，`island-capabilities.json` 的 machine-learning 一列也在那時更新；能力的測試在這之前以型別轉換使用 `ML04`。

## 2. 檔案

| 檔案 | 內容 |
|---|---|
| `src/lib/ml/strict.ts` | `exp`、`log`、常態亂數：只用標準規定了精確結果的運算 |
| `src/lib/ml/data.ts` | 資料集：手寫的列，或固定種子的配方；條件篩選；檢查 |
| `src/lib/ml/stats.ts` | 統計量、相關係數、直方圖、箱型圖、分組、重複列 |
| `src/lib/ml/prep.ts` | 切分、補值、縮放、編碼、基準模型與 k 近鄰、評分 |
| `src/lib/ml/lesson.ts` | 課程內容的型別、從資料算答案、檢查學生的答案、檢查課程內容 |
| `src/lib/ml/chart.ts` | 座標軸的刻度與數字格式 |
| `src/components/curriculum/data-explorer.tsx` | 探索器（六種檢視） |
| `src/components/curriculum/ml-exercise.tsx`、`ml-lesson.tsx`、`ml-lazy.tsx` | 練習、接到課程頁、延後載入 |
| `src/lib/number-answer.ts` | `parseNumber`，從 `src/lib/llm/lesson.ts` 搬出來共用（LLM 的行為沒有變） |

## 3. 資料集

一個資料集最多 200 列、12 欄；欄是數值或類別，空的格子是 `null`（頁面顯示「（缺）」）。`note` 寫一列代表什麼；頁面會自動接上列數、欄數與「示意資料」的聲明。

資料有兩種寫法，擇一：

- `rows`：手寫的列。適合可以手算的小表。
- `recipe`：固定種子的配方，逐欄產生：`normal`、`uniform`、`pick`（類別）、`linear`（由前面的欄算出，加雜訊）、`threshold`（由前面的欄算出類別）。之後以 `edits` 改格子（放入缺值、打錯的數字）、以 `copies` 放入重複的列。列號從 1 開始，和頁面一樣。

同一份配方在每一個瀏覽器得到相同的位元。`tests/ml-engine.test.ts` 掃描 `src/lib/ml/`，不准使用 `Math.exp`、`Math.log`、`Math.pow`、`**`、三角函數、地區格式與時間；並釘住幾個值的位元。

## 4. 六種檢視

| 檢視 | 顯示 | 可以調整 |
|---|---|---|
| `table` | 列（先 10 列） | 顯示全部 |
| `summary` | 各欄的筆數、缺值、平均、中位數、標準差、四分位數 | — |
| `distribution` | 直方圖與箱型圖；離群值列出列號 | 欄、組數 |
| `groups` | 依類別的箱型圖與統計表 | 分組欄、比較欄 |
| `relation` | 散佈圖與相關係數 | 兩軸、依類別區分（最多三類） |
| `prep` | 切分後的列數、從訓練集學到的值、處理後的列、分數 | 比例、種子、補值、縮放、編碼、模型、`k`、是否洩漏 |

- 圖表的數字都有表格；類別同時以顏色與形狀區分；顏色通過色覺差異檢查（兩種主題，任兩色）。
- 定義：分位數採線性內插（NumPy 的預設）；標準差除以 `n`（NumPy）；`sample-sd` 除以 `n − 1`（pandas 的預設），頁面會說明差別。離群值用 1.5 IQR。
- `fitOn: 'all'` 是資料洩漏的示範：補值與縮放看過測試集，頁面會警告。

## 5. 練習

| `kind` | 學生的答案 | 標準答案的來源 |
|---|---|---|
| `value` | 一個數字或文字 | 查詢（`MlQuery`） |
| `table` | 幾個空格 | 每格一個查詢；可以是集合（列號、欄名） |
| `choice` | 一個選項 | 查詢；答案的選項必須是唯一符合的 |
| `classify` | 每一項一個類別 | 作者寫的判斷，每一項附理由 |

`mlContentProblems` 重算每一個答案；非整數的答案要有容許誤差；每一個常見錯誤都要填滿所有格子，而且不能通過。它在 `validateContent` 裡執行，所以發布閘門與全課綱驗證都會檢查。

## 6. 之後的階段

- ML-1：登錄機器學習島，發布第一批課（ML01–ML04）。用到 NumPy、pandas、scikit-learn 的課照 [ML1B](ML1B_SCIENTIFIC_PYTHON.md)（PY1）。
- 迴歸的引擎（ME1）：[ML2A](ML2A_REGRESSION_EXPLORER.md)。
- 分類的引擎（ME2）：[ML3A](ML3A_CLASSIFICATION_EXPLORER.md)。
- 樹的引擎（ME3）：[ML4A](ML4A_TREE_EXPLORER.md)。
- 分群與評估的引擎：見能力規劃；各自排入佇列後才開工。
