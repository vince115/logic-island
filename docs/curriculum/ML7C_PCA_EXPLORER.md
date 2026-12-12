# ENG-ML7c：主成分分析 PCA（ME5 的第三部分）

> 日期 2026-12-12。給 ML18「主成分分析 PCA」。前兩部分是 [ML7A](ML7A_CLUSTERING_EXPLORER.md)（k-means）與 [ML7B](ML7B_HIERARCHY_DENSITY_EXPLORER.md)（階層式分群與 DBSCAN）。分支 `ml/12-pca`，疊在 `ml/11-density`（ML17，PR #203）上。活動是既有的 `data-explorer`（`ml-explorer` 能力），沒有新的課程能力、活動或 Python 環境。
>
> 狀態：引擎、查詢、探索器、測試與 ML18 課文（批次 107）已完成；ML 探索器的控制項在水合之前停用（§3），也已完成。

## 1. 範圍

- 2–8 個數字欄的 PCA：先置中，或標準化（和 `StandardScaler` 相同），再求全部的主成分、每個主成分的變異數與比例、每一列的分數。
- 保留前 k 個主成分：保留的變異比例、達到某個比例最少要幾個、用前 k 個重建每一列與重建誤差。
- 兩個特徵時，用手轉一條線：資料投影到那條線上的變異數。課程用它說明「第一主成分是變異最大的方向」。
- 全部在瀏覽器計算，只用加減乘除與開根號（ME0）。

**不做**：t-SNE、UMAP（只作概念比較，見 [ML0](ML0_MACHINE_LEARNING_CAPABILITY.md) R4）、核 PCA、稀疏 PCA、白化、隨機化求解器、缺值。

## 2. 引擎（`src/lib/ml/pca.ts`）

- **求解**：共變異矩陣（除以 n − 1，和 scikit-learn 的 `explained_variance_` 相同）用循環 Jacobi 旋轉對角化，一次得到所有主成分。
- **為什麼不重用 `src/lib/llm/embedding.ts`**：ML0 原本計畫重用它，但它用冪次法只求前兩個軸，共變異除以 n，給嵌入向量的 2D 圖用。PCA 課需要全部的主成分、分數與重建。兩者各自保留，LLM03 的結果不變。
- **正負號**：每個主成分取「絕對值最大的負荷量為正」，和 scikit-learn 的 `svd_flip` 相同。
- **方向**：5° 一格共 36 個方向，用固定的 cos 5°、sin 5° 一格一格轉出來，不呼叫三角函數。問到時才算，不在模組載入時做成表：`schema.ts` 在每一堂課的初始 JavaScript 裡，它引用的引擎模組只要載入時有計算就不能省略（第一版因此讓 388 堂課各多 47 kB；`tests/ml-lazy.test.ts` 防止再發生）。
- **拿不準時**（`pcaDoubt`、`shareDoubt`），課程不能拿來當答案：
  - 兩個主成分的變異數相差不到總變異的 10⁻⁶：軸可以在它們的平面裡任意轉。
  - 最大的兩個負荷量大小相同、正負相反：整個軸的正負號取決於捨入。**兩個標準化欄位一定會這樣**（負荷量是 ±√½），所以兩欄的例子不標準化，或不問第二主成分的正負號。
  - 某個 k 保留的比例剛好等於要求的比例。
- **測試**：`tests/ml-pca.test.ts`；`tests/python-science.test.ts` 和 `PCA(svd_solver="full")` 比對五欄標準化、五欄不標準化、三欄標準化：`components_`（含正負號）、`explained_variance_`、`explained_variance_ratio_`、`transform`、各個 k 的 `inverse_transform`、`PCA(n_components=比例)` 選出的個數。

## 3. 探索器

`{ type: 'pca', id, title, description, dataset, views, pca: { features, scale }, color?: 類別欄, pair?: [string, string] }`

| 檢視 | 顯示 | 可以調整 |
|---|---|---|
| `direction` | 兩個特徵（`pair`）的散佈圖、一條通過中心的線、每一點在線上的投影；這個方向的變異數與占比，和 PC1 比較 | 角度（0–175°，5° 一格） |
| `scree` | 每個主成分的變異比例（直條）與累積比例（折線），表格同樣的數字 | 要保留的比例，得到最少的 k |
| `projection` | PC1 對 PC2 的散佈圖，可用類別欄著色（最多 3 類）；寫出這張圖留下多少變異 | x 與 y 軸用哪個主成分 |
| `loadings` | 每個主成分的負荷量表與直條 | 主成分 |
| `rebuild` | 一列的原值與用前 k 個主成分重建的值、全部的重建誤差 | 列、k |
| `table` | 原始資料加上 PC1、PC2 的分數 | — |

「縮放」由 scree、projection、loadings、rebuild、table 共用；direction 用課程設定的縮放，兩軸同一個比例尺，直角看起來才是直角。每張圖都有名字與等效的數值表；每個控制項有標籤；互動在 Chromium 降速 6 倍時不超過 100 ms。

**水合之前停用**（2026-12-12 協調者決定由 ML18 的 PR 處理）：`ml-parts.tsx` 的 `ExplorerGate` 用共用的 `HydrationGate`（PR #204）包住檢視按鈕與目前的檢視，涵蓋 ML01–ML18 的所有探索器；個別的探索器不再各包一層，`hydration-gate.tsx` 沒有改。

- 兩處使用：共用外框 `ExplorerFrame`（11 種探索器），和資料探索器（ML01–ML04 等）自己的外框。
- 只停用載入前操作會遺失的控制項（檢視按鈕、滑桿、選單、恢復預設）；標題、說明、圖與表格在載入前就能讀。
- 初始化狀態：控制項改成虛線框與較淡的字，下方有一行說明「圖與表格現在就能看；按鈕、滑桿與選單還在載入，載入完成才能操作。」，載入後消失。說明也是 fieldset 的描述。
- 沒有任何控制項的探索器（ML01 的 `ml01-needs`，一張短表）不停用也不顯示說明。
- 探索器不主動移動鍵盤焦點。
- 測試：`tests/explorer-hydration-dom.test.tsx`（ML01–ML18 的每一個探索器，共 61 個）、`e2e/explorer-hydration.spec.ts`（扣住程式的 ML01 與 ML18；18 堂課載入後都能操作）。新的探索器種類要加進前一個檔案。

## 4. 查詢

`pca-ratio`（`component`）、`pca-kept`（`k`）、`pca-components-for`（`share`）、`pca-loading`（`component`、`column`）、`pca-top-feature`（`component`，負荷量絕對值最大的欄）、`pca-score`（`row`、`component`）、`pca-rebuild-error`（`k`）、`direction-variance`（`degrees`）。負荷量、分數與最大的欄在那個主成分「拿不準」時拒絕，個數在比例剛好相等時拒絕；比例與重建誤差不受軸怎麼轉影響。
