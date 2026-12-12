# ML8A：評估指標引擎與 metric-explorer（ENG-ML8a，ME6 的第一部分）

> 日期 2026-12-12。給 ML19「模型評估指標」；ML20 交叉驗證、ML21 不平衡資料、ML22 超參數調整會接著用同一個活動。分支 `ml/13-metrics`，疊在 `ml/12-pca`（ML18）上。
>
> 狀態：§2 的引擎與 scikit-learn 比對已完成；§3 的探索器、§4 的查詢與 ML19 課文還沒做。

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

## 3. 探索器（計畫）

- **分類**：門檻滑桿與混淆矩陣（各比率附算式）、ROC 曲線、PR 曲線（附正類比例的基準線）、成本對門檻、資料表；門檻由各檢視共用。
- **迴歸**：兩個模型在同一份測試集上的 MAE、RMSE、R²，看一筆離群值各影響多少。`regression-explorer` 只能給該活動的課用，所以 ML19 需要自己的檢視。
- 共用外框 `ExplorerFrame`，水合之前停用由 ML18 的 PR 統一處理（[ML7C](ML7C_PCA_EXPLORER.md) §3）。
- 登錄 `metric-explorer` 活動時，要一起更新 `tests/kube-capability.test.ts`：它現在斷言這個活動還是 planned，只留給 ML19–ML22。

## 4. 查詢（計畫）

某門檻的某個比率、Fβ、AUC、平均精確率、曲線上某一點、成本與成本最低的門檻、迴歸的三個指標；沒有值或 §2 的「拿不準」情況一律拒絕。
