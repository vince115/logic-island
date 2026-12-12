# ML8A：評估指標引擎與 metric-explorer（ENG-ML8a，ME6 的第一部分）

> 日期 2026-12-12。給 ML19「模型評估指標」；ML20 交叉驗證、ML21 不平衡資料、ML22 超參數調整會接著用同一個活動。分支 `ml/13-metrics`，從 #205（ML18）合併後的 main 接續。
>
> 狀態：引擎、查詢、探索器、`metric-explorer` 活動與 ML19 已完成（批次 109）。

## 1. 範圍

- 有：混淆矩陣的各種比率、Fβ、門檻、ROC 曲線與 AUC、PR 曲線與平均精確率、誤判的成本、迴歸的 MAE／RMSE／R²（沿用 `regression.ts` 的 `errorsOf`）。
- 沒有：多類別的平均方式（macro／micro）、機率校準、信賴區間。課文會說明沒有涵蓋。
- 機率一律由頁面當場訓練的邏輯迴歸算出（`positives`），不放預先寫好的預測結果（D-09）。

## 2. 引擎（`src/lib/ml/metrics.ts`）

- **比率**（`rateOf`）：準確率、精確率、召回率、特異度、偽陽性率、F1；分母是 0 時沒有值（一筆都沒有判成正類時，精確率不存在），不補 0。`fBeta` 用整數計數算，不先算精確率與召回率。
- **曲線**（`curveOf`）：每一個不同的機率一個點，從「全部判成負類」到「全部判成正類」；機率相同的列一起移動。
- **面積**：`aucOf` 是整數的比，等於「正類的機率比負類高」的配對比例，平手算一半；`averagePrecision` 是各門檻的精確率以增加的召回率加權，不在點與點之間連線。
- **成本**（`costOf`、`cheapest`）：誤報與漏報各自的代價；成本最低的門檻有好幾個時全部列出。
- **拿不準時**，課程不能拿來當答案：`rankDoubt`（不同類別的兩筆機率相差不到 10⁻⁹ 但不相等，先後由捨入決定）、`thresholdDoubt`（有機率幾乎剛好在門檻上）。
- **測試**：`tests/ml-metrics.test.ts`（含手算的例子、逐對數出的 AUC、只看排序）；`tests/python-science.test.ts` 和 `sklearn.metrics` 比對三組資料（測試集、訓練集、有平手的機率）：混淆矩陣、六種比率、F2、`roc_curve(drop_intermediate=False)` 與 `precision_recall_curve` 的每一點、`roc_auc_score`、`average_precision_score`。

## 3. 探索器（`src/components/curriculum/metric-explorer.tsx`）

`{ type: 'metric', …, views, classification, threshold, cost?: { fp, fn } }`：邏輯迴歸、兩類，第二類是正類。門檻（5% 到 95%，5% 一格）與看哪一份資料由各檢視共用。

| 檢視 | 顯示 |
|---|---|
| `matrix` | 混淆矩陣，六種比率附算式；分母是 0 時寫「沒有」 |
| `roc` | ROC 曲線、亂猜的對角線、目前門檻的點、AUC、每一點的表格 |
| `pr` | PR 曲線（階梯狀，和平均精確率的算法一致）、正類比例的基準線、每一點的表格 |
| `cost` | 誤報與漏報的代價、每一個門檻的總成本、成本最低的門檻（一樣低的全部列出） |
| `table` | 資料表 |

`{ type: 'errors', …, views, regression, extra: { max, step } }`：迴歸在測試集上的預測與真正的值、MAE／RMSE／R²；滑桿把誤差最大的一列再加大，對照三個指標各變多少。`regression-explorer` 只能給該活動的課用，所以 ML19 用自己的檢視。

- 共用外框 `ExplorerFrame`；水合之前停用由 ML18 的 PR 統一處理（[ML7C](ML7C_PCA_EXPLORER.md) §3）。
- `metric-explorer` 活動只給機器學習島用：藍圖也替 KUB13、KUB14 與幾堂網頁、行動課寫了這個名稱，它們實際用的是 `monitoring-dashboard` 等活動。有 metric 或 errors 探索器的課，活動一定是 `metric-explorer`，反過來也是（`schema.ts`）。
- 門檻的清單 `THRESHOLDS` 寫成常數：在模組載入時算出來，會把整個引擎留在每一課的初始 JavaScript 裡（ML18 的教訓，`tests/ml-lazy.test.ts` 守著）。

## 4. 查詢

`rate`、`f-beta`、`mistake-cost`（某門檻）、`cheapest-threshold`（好幾個一樣低時拒絕）、`auc`、`average-precision`、`worst-row`、`outlier-error`。沒有值或 §2 的「拿不準」情況一律拒絕。
