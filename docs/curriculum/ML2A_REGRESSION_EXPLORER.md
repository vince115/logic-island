# 迴歸引擎與 regression-explorer（ENG-ML2a，階段 ME1）

> 日期 2026-12-11。機器學習島（ML）的第二個引擎階段。只建能力，不發布課程（+0）。前一階段在 [ML1A](ML1A_DATA_EXPLORER.md)，整體規劃在 [ML0](ML0_MACHINE_LEARNING_CAPABILITY.md)。

## 1. 範圍

ML05（線性迴歸）、ML06（過擬合與欠擬合）、ML07（Ridge 與 Lasso）要用的東西：

- 新的課程活動 `regression-explorer`，屬於既有的 `ml-explorer` 能力，沒有新的能力。
- 新的探索器 `RegressionExplorer`（`type: 'regression'`），和資料探索器並列在 `content.ml.explorers`。
- 新的查詢，讓練習的標準答案由迴歸算出。
- 資料配方多一種 `polynomial`：一個數值欄的多項式加常態雜訊。

和前一階段一樣，全部在瀏覽器裡計算：沒有 API、沒有下載、沒有 Pyodide，也沒有預先寫死的訓練結果。

## 2. 檔案

| 檔案 | 內容 |
|---|---|
| `src/lib/ml/linalg.ts` | 最小平方法（Householder QR） |
| `src/lib/ml/regression.ts` | 擬合、評分、梯度下降、次數與誤差、學習曲線、偏差與變異、正則化路徑、檢查 |
| `src/lib/ml/lesson.ts` | 探索器的型別、新的查詢、課程內容的檢查 |
| `src/lib/ml/data.ts`、`chart.ts`、`strict.ts` | `polynomial` 配方、對數座標軸、`log10` |
| `src/components/curriculum/regression-explorer.tsx` | 探索器（八種檢視），延後載入，和資料探索器不同的 chunk |
| `src/components/curriculum/ml-parts.tsx` | 兩個探索器共用的控制項、資料表與圖表尺寸（從 `data-explorer.tsx` 搬出，行為沒有變） |

## 3. 定義

和 scikit-learn 相同，所以課文的 Python 用同一批列會得到同樣的數字；`tests/python-science.test.ts` 在 CI 以鎖定版本實際比對（係數、截距、MSE、R²）。

| 模型 | 使什麼最小 | scikit-learn |
|---|---|---|
| `ols` | 誤差平方和 | `LinearRegression` |
| `ridge` | 誤差平方和 ＋ α × 係數平方和 | `Ridge(alpha)` |
| `lasso` | 誤差平方的平均的一半 ＋ α × 係數絕對值和 | `Lasso(alpha)` |
| `elastic-net` | 同上，α × L1 比例給絕對值，α ×（1 − L1 比例）÷ 2 給平方 | `ElasticNet(alpha, l1_ratio)` |

注意 `ridge` 的 α 乘在平方「和」上，`lasso` 的 α 對應「平均」，兩者的 α 不能直接比大小；課文要說明。

- **截距不受懲罰**。
- **標準化**（`scale: 'standard'`）：減去訓練集的平均、除以訓練集的標準差（除以 `n`）。多項式先展開各次方再標準化。類別欄的 0／1 不標準化。
- **類別特徵**：每個值一欄，訓練集中依 `values` 順序第一個出現的值當基準，沒有自己的欄；其他值的係數是和基準的差。
- **缺值**：特徵或目標缺值的列不使用。探索器不補值（那是 ME0 的 `prep`）。
- **切分**：和 ME0 同一個 `splitRows`，**不是** scikit-learn 的 `train_test_split`。課文的 Python 若要和探索器對數字，要直接給同一批列。
- 算不出唯一答案時（列數不夠、特徵重複、某個特徵在訓練集裡不變），探索器會說明，驗證器會拒絕這樣的起始設定。

## 4. 八種檢視

| 檢視 | 顯示 | 可以調整 | 適合 |
|---|---|---|---|
| `table` | 資料表 | 顯示全部 | 全部 |
| `line` | 散佈圖、手動的直線、每一點的誤差、MSE | 斜率、截距、是否顯示最小平方解 | ML05 |
| `descent` | 梯度下降走到哪裡、損失曲線；學習率太大會發散 | 學習率、走幾步、是否標準化 | ML05 |
| `model` | 分數表（MSE、RMSE、R²）、係數表、擬合的線或「實際對預測」 | 特徵、次數、模型、α、比例、種子、標準化 | ML05、ML07 |
| `degrees` | 各次數的訓練與測試 MSE（對數刻度） | 次數、種子 | ML06 |
| `learning` | 學習曲線：20 次切分的中位數 | 次數、種子 | ML06 |
| `variance` | 同一模型在 20 批新資料上的曲線、偏差²、變異 | 次數 | ML06 |
| `penalty` | 係數長條、每個 α 的係數與誤差 | 模型、α、標準化、種子 | ML07 |

- 一個探索器的檢視共用設定：在「次數與誤差」選了 9 次，切到「學習曲線」仍是 9 次。「恢復預設設定」回到課程給的起點。
- 需要的條件：`line`、`descent`、`degrees`、`learning`、`variance` 要單一數值特徵；`variance` 還要資料由配方產生（`uniform` 的特徵、`polynomial` 的目標）；`penalty` 的起始模型要有懲罰，α 是清單裡的值（0.001 到 1000，每次約三倍）。
- `line` 與 `descent` 用全部的列，不切分。`descent` 從斜率 0、截距 0 開始，對 MSE 做梯度下降，最多 1000 步。
- 圖表的數字都有表格；訓練集、測試集、驗證集以顏色、形狀、線型三種方式區分。

## 5. 查詢

| `of` | 答案 |
|---|---|
| `line-error` | 一條直線的 MSE |
| `descent` | 走幾步之後的斜率、截距或損失 |
| `weight` | 一個係數（`term` 如 `area`、`area^2`、`kind=套房`）或 `intercept`；標準化時是標準化後的係數 |
| `regression-score` | 某一部分的 `mse`、`rmse`、`mae`、`r2` |
| `prediction` | 一組特徵值的預測 |
| `best-degree`、`best-alpha` | 誤差最小的次數、α；太接近時驗證器拒絕 |
| `zero-weights` | 係數剛好是 0 的項目（集合） |

## 6. 作者要注意

- 活動是 `regression-explorer` 的課至少要有一個迴歸探索器；有迴歸探索器的課活動也要是它。驗證器檢查。
- `degrees` 用的資料要先試過：40 列的單次切分，高次的測試誤差不一定比較高（切分剛好沒有抽到兩端時）。課文引用的數字用查詢算，不要憑印象寫「一定變大」。
- 目標的單位大時 MSE 會很大（月租的 MSE 是幾百萬「元²」）；課文用 RMSE 說明大小。
