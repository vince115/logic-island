# 決策樹引擎與 decision-tree-explorer（ENG-ML4a，階段 ME3 的樹）

> 日期 2026-12-11。機器學習島（ML）的第四個引擎階段。只建能力，不發布課程（+0）。前一階段在 [ML3A](ML3A_CLASSIFICATION_EXPLORER.md)，整體規劃在 [ML0](ML0_MACHINE_LEARNING_CAPABILITY.md)。

## 1. 範圍

ML11（決策樹）、ML12（隨機森林）、ML13（梯度提升）要用的東西：

- 新的課程活動 `decision-tree-explorer`，屬於既有的 `ml-explorer` 能力，沒有新的能力。
- 兩種新的探索器：`TreeExplorer`（`type: 'tree'`，一棵分類樹）、`EnsembleExplorer`（`type: 'ensemble'`，隨機森林或梯度提升）。
- 新的查詢，讓練習的標準答案由樹算出。

ME3 的另一半（SVM，ML14）不在這裡，等 ML14 再做。和前幾個階段一樣，全部在瀏覽器裡計算：沒有 API、沒有下載、沒有 Pyodide，也沒有預先寫死的訓練結果。

## 2. 檔案

| 檔案 | 內容 |
|---|---|
| `src/lib/ml/tree.ts` | 不純度、長一棵樹、隨機森林、梯度提升、檢查 |
| `src/lib/ml/lesson.ts` | 兩種探索器的型別、新的查詢、課程內容的檢查 |
| `src/components/curriculum/tree-explorer.tsx`、`ensemble-explorer.tsx` | 兩個探索器，各自延後載入 |
| `src/components/curriculum/ml-lazy.tsx`、`ml-entry.tsx` | 全站課程頁只帶一個延後載入入口；哪一種探索器由入口決定（見 §7） |
| `src/components/curriculum/ml-plane.tsx` | 兩個特徵的平面圖、學習者自己的點（從 `classification-explorer.tsx` 搬出；圖下的說明改成「模型」） |

## 3. 定義

和 scikit-learn 相同；`tests/python-science.test.ts` 在 CI 以鎖定版本實際比對（每個節點問的問題、葉子數、預測、準確率；森林的票數與袋外準確率；提升每一輪的預測）。

| 模型 | 做法 | scikit-learn |
|---|---|---|
| 決策樹 | 每次問「某個特徵 ≤ 門檻嗎」，選分裂後加權不純度最小的；門檻是相鄰兩個值的中點 | `DecisionTreeClassifier(criterion=…, max_depth=…, min_samples_leaf=…)` |
| 隨機森林 | 每棵樹從訓練集抽同樣多列（抽後放回），每個節點抽 `maxFeatures` 個特徵來挑；一棵樹一票 | `RandomForestClassifier(…)`，但見下 |
| 梯度提升 | 從訓練集的平均開始，每一輪照殘差長一棵迴歸樹，乘上學習率加進預測 | `GradientBoostingRegressor(…)` |

- **Gini** 是 `1 − 各類比例的平方和`；**熵** 以 2 為底。純的節點是 0。
- **平手**時取排在前面的特徵、較小的門檻。scikit-learn 在特徵之間用亂數決定，所以很深的樹不一定和它一樣；課文的 Python 若要和探索器對數字，用淺的樹。
- **即使第一刀沒有減少不純度也會切**（XOR 需要），和 scikit-learn 一樣。
- **森林一棵樹一票**，同票取 `values` 裡排前面的類別。scikit-learn 的 `RandomForestClassifier` 是把每棵樹的機率平均，亂數也不同，不會逐項相同；比對的是用同一批抽樣列長出來的樹。
- **每棵樹有自己的亂數種子**：把樹加多，原來的樹不變。
- **袋外準確率**：訓練集的每一列，只請沒抽到它的樹投票；每棵樹都抽到的列不算。
- 缺值的列不使用，類別欄不能當特徵；**切分**是 ME0 的 `splitRows`，不是 `train_test_split`。

## 4. 檢視

`TreeExplorer`：

| 檢視 | 顯示 | 可以調整 |
|---|---|---|
| `table` | 資料表 | 顯示全部 |
| `split` | 用一個問題把**全部的列**分成兩邊：兩邊的數量、不純度、減少多少；每個門檻的曲線 | 特徵、門檻、算法 |
| `tree` | 用訓練集長出來的樹（巢狀清單）、一個點走過的路、分數、寫成規則 | 深度、葉子最少幾列、算法、切分、點的位置 |
| `boundary` | 平面被切成的矩形（兩個特徵） | 同上 |
| `depths` | 每一種深度的訓練與測試準確率、葉子數 | 同上 |

`EnsembleExplorer`，隨機森林：`table`、`bootstrap`（一棵樹抽到的列與袋外的列）、`votes`（一個點，每棵樹投給誰）、`trees`（準確率隨樹的數量、袋外準確率）、`stability`（切八次，一棵樹和森林的測試準確率）。梯度提升：`table`、`residuals`（每一輪之後的預測與殘差，一個特徵）、`rounds`（誤差隨輪數）。

- `split` 用全部的列，`tree` 只用訓練集，所以兩邊「最好的第一個問題」可能不同，課文要說明。
- `deepest` 是深度滑桿的上限，預設 8、最多 12。森林最多 40 棵、提升最多 200 輪：在 200 列、Chromium 降速 6 倍時，最慢的互動是 62 ms（預算 100 ms）。
- `trees` 有驗證集時顯示驗證集，不顯示袋外準確率（圖只有三種線）。

## 5. 查詢

| `of` | 答案 |
|---|---|
| `impurity` | 一群列的不純度 |
| `split` | 一個問題的左邊、右邊、分裂後（加權）的不純度，或減少多少（`gain`） |
| `best-feature`、`best-threshold` | 最好的第一個問題的特徵（欄的名稱）、門檻；平手時驗證器拒絕 |
| `tree-size`、`tree-class`、`tree-score` | 樹的深度或葉子數；一個點的類別；某一部分的準確率 |
| `best-depth` | 準確率最高的深度，平手取最淺的 |
| `forest-score`、`votes`、`out-of-bag` | 森林的準確率（某一部分或袋外）；一個點得幾票；某棵樹沒抽到的列數 |
| `boosting-error`、`boosting-prediction`、`best-round` | 幾輪之後的 MSE、預測；MSE 最小的輪數 |

## 6. 作者要注意

- 活動是 `decision-tree-explorer` 的課至少要有一個樹或森林／提升的探索器；有這種探索器的課活動也要是它。驗證器檢查。
- 測試集小，準確率一格就好幾個百分點；`depths` 與 `trees` 的曲線會上下跳。課文引用的數字用查詢算，不要寫「愈深愈差」「樹愈多愈準」。
- scikit-learn 的 `GradientBoostingRegressor` 在鎖定版本裡已不建議寫 `criterion`，寫了會有警告，測試會失敗。

## 7. 單一延後載入入口

每一堂課（不只機器學習課）的初始 JavaScript 都帶著 `ml-lazy.tsx`。原本每種探索器在這裡各寫一個 `dynamic()`，每個大約 260 B，所以每加一種探索器，全站課程頁就變大一次。現在只剩一個：`ml-lazy.tsx` 載入 `ml-entry.tsx`，只有機器學習課會用到，再由它依種類載入探索器。

- **新增探索器**：在 `ml-entry.tsx` 加一個 `dynamic()` 與一個 `case`。不要改 `ml-lazy.tsx`（`tests/ml-lazy.test.ts` 會擋）。
- **樣式必須由入口匯入**：Next 只替直接寫在課程頁上的 `dynamic()` 預載檔案，入口裡面的不會。探索器若有自己的樣式表，HTML 就不會連到它，伺服器畫好的探索器在程式載入前沒有樣式。所以入口直接匯入 `ml-explorer.module.css` 與每堂都有的練習框；`tests/ml-lazy.test.ts` 與 `e2e/ml-lessons` 的「程式載入之前，探索器已經有樣式」檢查。
- **代價**：機器學習課要先拿到入口，才知道要載哪一種探索器，探索器可以操作的時間晚一點（量測在 [TESTING_STATUS](../handoff/TESTING_STATUS.md)）；內容與樣式本來就在 HTML 裡，不受影響。
