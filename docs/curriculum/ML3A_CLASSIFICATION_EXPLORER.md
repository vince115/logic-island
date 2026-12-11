# 分類引擎與 classification-explorer（ENG-ML3a，階段 ME2）

> 日期 2026-12-11。機器學習島（ML）的第三個引擎階段。只建能力，不發布課程（+0）。前一階段在 [ML2A](ML2A_REGRESSION_EXPLORER.md)，整體規劃在 [ML0](ML0_MACHINE_LEARNING_CAPABILITY.md)。

## 1. 範圍

ML08（k-NN）、ML09（邏輯迴歸）、ML10（單純貝氏）要用的東西：

- 新的課程活動 `classification-explorer`，屬於既有的 `ml-explorer` 能力，沒有新的能力。
- 兩種新的探索器：`ClassificationExplorer`（`type: 'classification'`，數值特徵的 k-NN 與邏輯迴歸）、`BayesExplorer`（`type: 'bayes'`，用詞分類文字）。
- 資料集多一種欄 `text`（詞和詞之間用空格隔開，只能寫在 `rows`，配方不會產生）。
- 新的查詢，讓練習的標準答案由分類器算出。

ML10 的課綱活動是 `probability-explorer`，沒有另外建：逐詞的機率表在 `BayesExplorer` 裡（ML0 §3）。和前兩個階段一樣，全部在瀏覽器裡計算：沒有 API、沒有下載、沒有 Pyodide，也沒有預先寫死的訓練結果。

## 2. 檔案

| 檔案 | 內容 |
|---|---|
| `src/lib/ml/classification.ts` | k-NN、邏輯迴歸（sigmoid、softmax）、決策邊界、各個 k 的準確率、加入亂數欄、門檻計數、檢查 |
| `src/lib/ml/bayes.ts` | 單純貝氏：數詞、平滑、一則訊息逐詞計算、評分、檢查 |
| `src/lib/ml/lesson.ts` | 兩種探索器的型別、新的查詢、課程內容的檢查 |
| `src/lib/ml/data.ts`、`chart.ts` | `text` 欄、小機率的寫法 |
| `src/components/curriculum/classification-explorer.tsx`、`bayes-explorer.tsx` | 兩個探索器，各自延後載入 |
| `src/components/curriculum/ml-parts.tsx` | 共用的座標圖、滑桿、種子欄、探索器外框（從 `regression-explorer.tsx` 搬出，行為沒有變） |

## 3. 定義

和 scikit-learn 相同；`tests/python-science.test.ts` 在 CI 以鎖定版本實際比對（機率、係數、截距、準確率、交叉熵、每個詞的機率）。

| 模型 | 做法 | scikit-learn |
|---|---|---|
| k-NN | 最近的 k 列投票；距離是歐氏或曼哈頓 | `KNeighborsClassifier(k, metric=…)` |
| 邏輯迴歸，兩類 | 使「交叉熵總和 ＋ 係數平方和 ÷ 2C」最小；牛頓法 | `LogisticRegression(C=…)` |
| 邏輯迴歸，三類 | 同上，每一類一組係數，機率用 softmax | `LogisticRegression(C=…)` |
| 單純貝氏 | 先驗 × 每個詞的機率；（次數 ＋ 平滑）÷（總詞數 ＋ 平滑 × 詞的種類） | `CountVectorizer` ＋ `MultinomialNB(alpha=…)` |

- **兩類時，第二類是「正類」**（`values` 的順序）。三類最多；類別的顏色、形狀、底紋固定照順序。
- **同票**：k-NN 同票時，取同票類別裡最近的那一列的類別。scikit-learn 取排序在前的類別；課文的 Python 用奇數的 k（兩類）就不會遇到。
- **C 愈大，正則化愈弱**，和 Ridge 的 α 相反。截距不受懲罰。
- **標準化**用訓練集的平均與標準差（除以 `n`）。**缺值**的列不使用。**切分**和 ME0 同一個 `splitRows`，不是 scikit-learn 的 `train_test_split`。
- **單純貝氏**：訓練時沒看過的詞不計算。平滑是 0 時，某一類沒出現過的詞會使整個乘積變成 0；每一類都是 0 就分不出來（評分時算錯）。scikit-learn 的 `alpha=0` 行為不同，課文不要拿來對數字。
- 大小寫視為相同（會轉成小寫），全形視為半形。

## 4. 檢視

`ClassificationExplorer`：

| 檢視 | 顯示 | 可以調整 | 條件 | 適合 |
|---|---|---|---|---|
| `table` | 資料表 | 顯示全部 | | 全部 |
| `point` | 一個新的點、最近的鄰居與距離，或分數與機率 | 點的位置、k、距離、C、標準化 | 兩個特徵 | ML08、ML09 |
| `boundary` | 決策邊界與準確率 | k、距離、C、標準化、切分 | 兩個特徵 | ML08、ML09 |
| `neighbors` | 每個 k 的訓練與測試準確率 | k、距離、標準化、種子 | k-NN | ML08 |
| `dimensions` | 加進 0 到 50 欄亂數後的準確率、最近 ÷ 最遠的距離 | k、距離、種子 | k-NN | ML08 |
| `sigmoid` | 手動的 S 曲線與交叉熵 | 權重、偏差、是否顯示最好的曲線 | 一個特徵、兩類、類別有重疊 | ML09 |
| `threshold` | 每一列的機率、門檻、說對／誤報／漏掉 | 門檻、資料、C、切分 | 邏輯迴歸、兩類 | ML09 |
| `loss` | 交叉熵與誤差平方隨機率的變化 | 機率 | 邏輯迴歸 | ML09 |

`BayesExplorer`：`table`、`words`（每個詞在每一類的次數與機率）、`message`（選一則或自己輸入，逐項相乘到後驗機率；要有 `messages`）、`score`（測試集每一則的結果）。

- `point` 可以指定起點（`point: { 特徵: 值 }`），預設是每個特徵的中位數；滑桿的一格是該欄顯示的最小單位，所以題目問的點都調得到。
- `maxK` 是 k 的上限，預設 15，最多 50。
- `sigmoid` 用全部的列、不切分，最好的曲線不加懲罰；類別能被一個門檻完全分開時沒有最好的曲線，驗證器會拒絕。
- 決策邊界用 60×60 格，畫成每一類一條 SVG 路徑（不是 3,600 個矩形，也不用 canvas）：深淺色主題直接生效，伺服器就能畫出來。每一類另有底紋，不只靠顏色。

## 5. 查詢

| `of` | 答案 |
|---|---|
| `class-score` | 某一部分的準確率（`accuracy`）或平均交叉熵（`loss`） |
| `neighbors`、`neighbor-distance` | 最近 k 列的列號（集合）；第 n 近的距離（標準化時是標準化後的距離） |
| `class`、`class-probability` | 一個點的類別；某一類的機率（k-NN 是得票比例） |
| `class-weight` | 邏輯迴歸的一個係數或 `intercept`；三類時要指定類別 |
| `confusion` | 在某個門檻的 `tp`、`fp`、`fn`、`tn` 或準確率 |
| `curve-loss` | 一條 S 曲線的平均交叉熵 |
| `prior`、`word-count`、`word-probability`、`vocabulary` | 先驗機率；詞的次數、機率；詞的種類數 |
| `posterior`、`text-class`、`bayes-score` | 一則訊息的後驗機率、類別；某一部分的準確率 |

## 6. 作者要注意

- 活動是 `classification-explorer` 的課至少要有一個分類或貝氏探索器；有這種探索器的課活動也要是它。驗證器檢查。
- 有重疊的群，可以用配方做：一欄 `pick` 類別，數值欄用 `linear` 給每個類別不同的量，再加雜訊。
- `neighbors` 的曲線會上下跳：測試集小，一列就差好幾個百分點。課文引用的數字用查詢算，不要寫「k 愈大愈好」。
- 中文沒有空格，斷詞由課程決定，要向學習者說明。
