# ML9B：解釋引擎與探索器（ENG-ML9b，ME7 的第二部分）

> 日期 2026-12-12。給 ML24「模型可解釋性」（`model-interpretability`）。
>
> 狀態：已實作（2026-12-12），由 ML24 使用。測試：`tests/ml-explain.test.ts`、`tests/explain-explorer-dom.test.tsx`、`tests/ml24-facts.test.ts`，與 scikit-learn 的對照在 `tests/python-science.test.ts`。

## 1. 範圍

- 有：邏輯迴歸的係數、樹自己的重要性、排列重要性、單筆的精確 Shapley 值、部分依賴（含每一列自己的線）、依某一欄分組比較兩種錯。
- 沒有：LIME、反事實解釋、抽樣估計的 SHAP、交互作用的 SHAP 值。`shap` 套件只在課文提到，不安裝（PY1 的套件清單不變）。
- 解釋的對象是 ML9A 的流程（`Pipe`）。一個類別欄轉成的好幾個 0／1 欄合起來算一個特徵，所以每種方法說的都是資料表的欄。
- 不加套件，數字都由頁面當場算（D-09）。

## 2. 引擎（`src/lib/ml/explain.ts`）

- `Pipe.ask(cells)`：回答讀者自己給的一列（不必在資料表裡）。`linear`、`tree` 給出訓練好的內容。
- `weightsOf`、`treeImportances`：後者是各問題讓節點變純的量，依特徵加總成 1（同 `feature_importances_`）。
- `permutationImportances(d, pipe, rows, {repeats, seed, metric})`：在給定的列之間打散一個特徵，準確率或 AUC 掉多少；回傳每次、平均與標準差。亂數用自己的種子。
- `shapleyOf(d, pipe, cells, background)`：兩兩組合全部算完（2ⁿ 組，最多 `MAX_SHAPLEY` ＝ 8 個特徵）。「不知道」的特徵換成背景列的值再平均（`shap` 的 interventional 定義）。加上平均剛好等於答案。
- `dependenceOf`、`valuesFor`：整數欄只問整數。
- `groupsOf`：每一組的列數、實際正類、被說正類的比例、正類被找出來的比例、負類被冤枉的比例；該欄不必是特徵。
- `pipeDoubt` 的調整：兩個值的類別欄會做出兩個互補的欄，問哪一個都一樣，不再當成「兩個問題一樣純」而拒絕。

## 3. 探索器（`explain-explorer.tsx`，類型 `explain`）

| 檢視 | 顯示 |
|---|---|
| `global` | 兩份資料的準確率、打散測試集的長條、樹自己的重要性／打散訓練資料／打散測試集的表；邏輯迴歸另列係數 |
| `one` | 挑一列測試資料，從平均加到答案的每個貢獻（背景是全部訓練列） |
| `depend` | 一個特徵換成每個值時的平均機率與每一列自己的線 |
| `groups` | 依 `groups` 欄分組的列數與兩種錯 |
| `table` | 資料表 |

一到三個模型，共用目標與切分。屬於 `classification-explorer` 活動。規則照舊：`ExplorerGate`、標籤、320 px 不溢出、降速 6 倍時一次操作不超過 100 ms。

## 4. 資料

- 虛構的工具圖書館，200 次借用（種子 71），訓練 120、測試 80。`借用單號` 是亂數；`催還電話` 由結果產生（洩漏）；`年齡層` 由 `住處` 產生，`歸還` 和年齡層沒有直接關係，所以兩組的差距全部來自住處。
- 種子是從 250 個裡挑的：要同時看得到「樹看重單號、測試集不需要」「兩組被冤枉的比例不同」，而且樹沒有一樣純的問題。課文把測試集的人數（17 人）和「不足以下定論」一起寫出來。

## 5. 查詢與測試

- 查詢：`explain-weight`、`explain-tree`、`explain-loss`、`explain-part`、`explain-mean`、`explain-group`。樹有兩個一樣純的問題、機率剛好一半時拒絕（同 `pipeDoubt`）。
- 對照 scikit-learn：係數、`feature_importances_`、`partial_dependence`（`kind="both"`，平均與每一列）逐一相同；`permutation_importance` 的亂數不同，比較 100 次的平均，容許值是兩邊抽樣誤差的 4 倍。
- Shapley 值另外用 5! ＝ 120 種順序的平均重算一次。
