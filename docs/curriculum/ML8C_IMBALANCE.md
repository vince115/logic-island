# ML8C：不平衡資料引擎與探索器（ENG-ML8c，ME6 的第三部分）

> 日期 2026-12-12。給 ML21「不平衡資料處理」。分支 `ml/15-imbalance`，疊在 ML20 的 `ml/14-cross-validation` 上。
>
> 狀態：引擎、查詢、探索器與 ML21 已完成。

## 1. 範圍

- 有：類別權重、過採樣、欠採樣、SMOTE；同樣的折比較多種做法；每一列由沒看過它的模型回答一次的混淆矩陣；決策門檻；折內與折外重抽樣的對照。
- 沒有：多類別、指定比例（一律補成一樣多）、Borderline-SMOTE 等變形、機率校準、異常偵測。
- 模型都由頁面當場訓練（D-09）。

## 2. 引擎（`src/lib/ml/balance.ts`、`cv.ts`）

- 分類器的設定多一個選填的 `balance`，只作用在「這一次的訓練列」，而且在標準化之後。所以交叉驗證的折內重抽樣是預設行為，課程不用另外處理；沒有 `balance` 的課，數值與以前完全相同。
- **權重**：`n ÷ (2 × 該類列數)`，同 scikit-learn 的 `class_weight="balanced"`；只給邏輯迴歸。
- **過採樣**（有放回）、**欠採樣**（不放回）、**SMOTE**（同類的 k 個最近鄰居、連線上的一點）：定義是教科書的，亂數是我們自己的種子。
- **每一列回答一次**（`outOfFold`）：類似 `cross_val_predict`。混淆矩陣合併各折，因為每一折的少數類別太少；AUC 則是各折的平均，不把不同模型的分數混在一起排名。
- **錯誤示範**（`resampledFirst`）：先用全部學習列標準化並重抽樣，再切折。`seen` 數出評分的列裡，有幾列（SMOTE 則看它的兩個來源）也出現在訓練資料。
- **拿不準時**：SMOTE 的第 k 個與下一個鄰居距離幾乎相同、或機率幾乎等於門檻時，查詢拒絕。

## 3. 探索器（`balance-explorer.tsx`）

`{ type: 'balance', …, views, models, ways, k, neighbors, seed, threshold }`，檢視：`points`（平衡後的訓練資料與界線）、`compare`（各種做法在同一個門檻的結果，加上不平衡模型移動門檻時走過的線）、`leak`（折內、折外與測試集）、`table`。模型、種子與門檻由檢視共用。

## 4. 查詢

`balanced-rows`、`mistake-weight`、`oof-count`、`oof-rate`、`oof-auc`、`leaked-rows`、`held-rate`。

## 5. 測試

`tests/ml-balance.test.ts`、`tests/balance-explorer-dom.test.tsx`、`tests/ml21-facts.test.ts`；`tests/python-science.test.ts` 把我們的折與重抽樣後的列交給 scikit-learn，比對每一列的機率、各折的 AUC，並確認 SMOTE 的點在 `NearestNeighbors` 找到的鄰居連線上。
