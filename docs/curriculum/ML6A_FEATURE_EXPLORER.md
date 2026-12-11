# ME4 特徵工程：衍生資料集與 feature 探索器（ENG-ML6a）

> 日期 2026-12-12。機器學習島的引擎階段 ME4（[ML0](ML0_MACHINE_LEARNING_CAPABILITY.md) §2），給 ML15 特徵工程用；之後 OPS10 也會用到。分支 `ml/9-features`，疊在 `ml/8-svm`（ML14）上。這個階段只建能力（+0），ML15 隨同一個分支發布（批次 ML-4c，編號 102）。

## 1. 範圍

- **衍生資料集**：課程在 `content.ml.derived` 宣告「從哪一份資料、加上哪些特徵」，得到一份新的表。之後的查詢與探索器把它當一般資料集使用（以 id 指名），所以既有的統計、迴歸分數、權重等查詢都能用在新特徵上。
- **新的探索器** `type: 'feature'`：表格、比較特徵組合、分箱、目標編碼、特徵選擇五種檢視。屬於 `data-explorer` 活動（ML15 藍圖的活動），沒有新的課程能力、活動或 Python 環境。
- **新的查詢**：一列的值、分箱的邊界、只用訓練列的相關係數、過濾法的名次、前向選擇的每一步。
- 全部在瀏覽器計算，沒有預先寫死的結果；只用加減乘除與開根號（ME0 的規定），日期用整數運算，不用 `Date`（時區與地區設定會讓結果不同）。

**不做**：交叉驗證式的目標編碼（scikit-learn `TargetEncoder.fit_transform` 的做法）只在課文與 Python 範例說明，探索器不計算；互資訊（mutual information）不做，過濾法只用相關係數；類別特徵的過濾法分數不做（頁面寫明）。

## 2. 特徵步驟

每一步有自己的 `id` 與 `label`（成為新欄的欄名），依序加在原來的欄後面。

| `kind` | 從哪裡來 | 產生 | 從資料學到的 |
|---|---|---|---|
| `date` | 文字欄，`YYYY-MM-DD` | `part: 'month'` 數值 1–12；`'weekday'` 類別 一…日；`'weekend'` 類別 平日／週末 | — |
| `words` | 文字欄 | 數值：以空白分開的詞數 | — |
| `contains` | 文字欄與一個詞 `word` | 類別 有／沒有 | — |
| `bins` | 數值欄；`method: 'width' \| 'quantile'`、`bins`（2–10） | 類別 第 1 組…第 k 組 | 邊界 |
| `product` | 兩個因子，各是數值欄或 `欄=值`（等於那個值時是 1，否則 0） | 數值：兩個因子相乘（交互作用項） | — |
| `target` | 類別欄；平滑 `smoothing`（m ≥ 0） | 數值：這個類別的目標平均，往整體平均拉 | 每個類別的平均 |

- **學到的東西只從訓練列來**（`fitOn: 'train'`）。`fitOn: 'all'` 是洩漏的示範：邊界與類別平均看過測試列，頁面會警告。
- **分箱**：`width` 把訓練列的最小到最大切成等寬的 k 段；`quantile` 用訓練列的分位數（線性內插，NumPy 的預設，也是 scikit-learn `KBinsDiscretizer(strategy='quantile', quantile_method='linear')`）。第 i 組是 `[eᵢ, eᵢ₊₁)`，最後一組包含右端；比最小邊界小的歸第 1 組、比最大的大歸第 k 組（和 `KBinsDiscretizer` 相同）。分位數重複、切不出 k 組時，驗證器拒絕。
- **目標編碼**：`(這個類別訓練列的目標總和 + m × 訓練列的目標平均) ÷ (這個類別的訓練列數 + m)`；訓練列沒有出現的類別給訓練列的平均。和 `TargetEncoder(smooth=m, target_type='continuous').fit(訓練列).transform(…)` 相同；`fit_transform` 對訓練列另做交叉擬合，數字不同（課文說明）。
- **星期幾**：從西元日期算出距 1970-01-01 的天數（整數的「civil from days」算法），再取 7 的餘數。

## 3. 衍生資料集

```ts
derived: [{ id: 'ml15-shop-plus', title: '…', note: '…', from: 'ml15-shop',
  features: { target: 'sold', split: { test: 0.25, validation: 0.25, seed: 3 }, fitOn: 'train', steps: [...] } }]
```

- 來源資料集不能有缺值（切分才會和模型的切分一致，見下一點），目標是數值欄。原來的欄加新欄最多 16 欄。
- 有「學到東西」的步驟（`bins`、`target`）時，用這份衍生資料集的迴歸設定（探索器與查詢）必須使用同一個 `split`，否則模型的測試列可能是步驟的訓練列，驗證器拒絕。
- 衍生資料集的列和來源一一對應、順序相同，頁面的列號照舊。
- 衍生資料集也要有探索器顯示（可以是 data 探索器的表格）；來源資料集被 feature 探索器顯示就算。
- 後面的步驟可以用前面步驟做出的欄，型別和 `derive` 給的一樣：星期、週末、關鍵詞與分箱是類別欄（乘積寫成 `weekend=週末`、`band=第2組`），月份、詞數、乘積與目標編碼是數值欄。

## 4. feature 探索器

```ts
{ type: 'feature', id, title, description, dataset: '<來源資料集>', views: [...],
  features: FeatureSet,            // 和衍生資料集的寫法相同
  candidates: string[],            // 可以勾選的欄：來源的欄與步驟的 id
  start: string[],                 // 一開始勾選的
  bins?: { column: string }, encode?: { column: string } }
```

模型一律是線性迴歸（最小平方法，數值欄標準化），分數用 RMSE 與 R²。

| 檢視 | 顯示 | 可以調整 |
|---|---|---|
| `table` | 衍生後的表，新欄標「新」 | 顯示全部 |
| `compare` | 勾選的特徵組合在訓練、驗證、測試集的 RMSE 與 R²，和上一次的組合並列，標出變好或變差 | 勾選特徵 |
| `bins` | 一個數值欄對目標的散佈圖（訓練列），疊上直線與分箱後每組的平均（階梯）；每組的範圍、列數與平均；直線與分箱在驗證集的 RMSE | 欄、等寬／等量、組數 2–10 |
| `encoding` | 一個類別欄每個類別的訓練列數、平均與編碼後的值；只用這個特徵時三個集合的 RMSE，「只用訓練列」與「用全部列」並列 | 欄、平滑 m（0、1、5、20）、是否洩漏 |
| `selection` | 過濾法：每個數值候選和目標的 \|r\|（訓練列），由大到小；包裝法：前向選擇每一步加入的特徵與驗證集 RMSE，標出最好的一步；嵌入法：Lasso 在選定的 α 下每個特徵的權重，標出變成 0 的 | Lasso 的 α |

- 數字都有表格；圖上的點依集合以顏色與形狀區分（沿用 ME1 的配色與記號）。
- 前向選擇：從沒有特徵（預測訓練列的平均）開始，每一步加入讓驗證集 RMSE 最小的一個候選；兩個候選相差在 10⁻⁹ 以內時，查詢拒絕（頁面照常顯示，取候選清單較前面的）。需要驗證集。
- 效能：前向選擇是 O(p²) 次最小平方法（p ≤ 12、列數 ≤ 200），在 6 倍降速下單次操作要在 100 ms 內。

## 5. 新的查詢

| `of` | 參數 | 值 |
|---|---|---|
| `value-at` | `row`、`column` | 數值格（衍生資料集也可以） |
| `label-at` | `row`、`column` | 類別格或文字格 |
| `bin-edge` | `features`、`step`、`edge`（0…k） | 分箱步驟學到的第 edge 個邊界 |
| `train-correlation` | `x`、`y`、`split` | 只用訓練列的相關係數 |
| `filter-rank` | `candidates`、`target`、`split`、`rank` | 過濾法第 rank 名的欄名（標籤）；同分拒絕 |
| `forward-feature` | `regression`（候選、切分）、`step` | 前向選擇第 step 步加入的欄名（標籤） |
| `forward-error` | `regression`、`step` | 加入 step 個特徵後的驗證集 RMSE（0 是只猜平均） |

## 6. 測試

- `tests/ml-features.test.ts`：每一種步驟、星期幾（跨月、閏年）、分位數與 NumPy 相同、邊界上的值、`fitOn` 的差別、衍生資料集的驗證規則（缺值、欄數、切分不同、重複的邊界）、每一種新查詢與它的拒絕。
- `tests/feature-explorer-dom.test.tsx`：五種檢視的表格與文字、勾選後的分數變化、洩漏切換。
- `tests/python-science.test.ts`：和 scikit-learn 比對 `KBinsDiscretizer`（等寬、等量）、`TargetEncoder.fit().transform()`、`f_regression` 的排名（F 和 r² 單調，名次相同）、以 `LinearRegression` 寫的前向選擇、`Lasso` 的零權重；pandas 的 `dt.dayofweek`。
- E2E：`e2e/ml-lessons` 對 feature 探索器每種檢視操作一次；`e2e/phone-controls` 加 ML15。

## 7. 風險

- 衍生資料集讓「一份資料集」不再只是課程寫下的表：`datasetOf` 要能找到它，驗證器要先驗證來源與步驟再驗證用到它的查詢。
- 目標編碼在列數少的類別幾乎等於那一列自己的目標；`fitOn: 'all'` 時測試分數會好得不合理，這正是課程要示範的，探索器以文字標明「這個分數不能相信」。
- 分位數邊界可能剛好落在資料上；邊界上的值歸上一組（`[eᵢ, eᵢ₊₁)`），Python 範例用 `KBinsDiscretizer` 而不是 `pd.cut`（後者預設歸下一組）。
