# ENG-ML7b：階層式分群與 DBSCAN（ME5 的第二部分）

ME5 的第二個引擎階段，給 ML17「階層式分群與 DBSCAN」。第一部分是 [ML7A](ML7A_CLUSTERING_EXPLORER.md) 的 k-means；ML18 的 PCA 用 data-explorer，不在這裡。分支 `ml/11-density`，疊在 `ml/10-clustering`（ML16，PR #202）上。活動仍是 `clustering-explorer`，沒有新的能力、活動或 Python 環境。

## 1. 範圍

- **凝聚式分群**：每一點先自成一群，每一步合併最近的兩群，直到剩一群。群之間的距離（linkage）有四種：`single`（最近的兩點）、`complete`（最遠的兩點）、`average`（所有點對的平均）、`ward`（合併後組內平方和增加最少；scikit-learn 的預設）。切在 k 群，就是做到剩 k 群為止。
- **DBSCAN**：`eps` 內（含等於）至少有 `minSamples` 個點（含自己）的點是核心點；從核心點出發，能一路經過核心點走到的點都同一群；不是核心點、但在某個核心點 `eps` 內的是邊界點；其他是雜訊。
- **k-距離**：每一點到第 `minSamples` 近的點（含自己，和 `NearestNeighbors(n_neighbors=minSamples)` 相同）的距離，排序後畫出來，用來挑 `eps`。
- **縮放**：不縮放，或標準化（與 ML7A 相同的 `spaceOf`）。距離是歐氏距離。
- 全部在瀏覽器計算，只用加減乘除與開根號。

**不做**：分裂式分群、HDBSCAN、OPTICS、其他距離（曼哈頓、餘弦）、連通限制、scipy 的 `fcluster` 的其他切法（只切在 k 群）。

## 2. 演算法

- **凝聚式**：距離矩陣加 Lance–Williams 更新，n ≤ 200 時 O(n³) 足夠。每一步找距離最小的兩群；一樣近時取「兩群各自最小的列號」字典序較小的那一對。合併後的新群取兩群中較小的編號位置。`ward` 的高度和 scikit-learn 相同（`sqrt(2 × 組內平方和的增加)`）。
- **平手**：每一步若有另一對和最小的距離差在 10⁻⁹（相對）以內：
  - 兩對共用一群：合併的順序會改變整棵樹，查詢拒絕；
  - 兩對不相干：兩次合併都會做，只有切在兩次之間時結果才不同，所以只有切到那裡的查詢拒絕。
- **DBSCAN**：先求每一點的鄰居，再照列的順序，從第一個還沒有群的核心點開始往外走（和 scikit-learn 的 `dbscan_inner` 一樣）。邊界點歸給編號最小、而且有核心點鄰居的那一群，和走的順序無關。任一對點的距離和 `eps` 差在 10⁻⁹（相對）以內時查詢拒絕：在不在 `eps` 內取決於捨入。
- 和 scikit-learn 比對（`tests/python-science.test.ts`）：`AgglomerativeClustering(linkage=…, compute_distances=True)` 的 `distances_`（排序後）與每個 k 的分法；`DBSCAN(eps, min_samples)` 的 `labels_` 與 `core_sample_indices_`；`NearestNeighbors` 的 k-距離。

## 3. 探索器

```ts
{ type: 'hierarchy', id, title, description, dataset, views: [...],
  hierarchy: { features: string[], scale: 'none' | 'standard', linkage: 'single' | 'complete' | 'average' | 'ward', k },
  plot?: [string, string] }
{ type: 'density', id, title, description, dataset, views: [...],
  density: { features: string[], scale: 'none' | 'standard', eps: number, minSamples: number },
  eps: { min, max, step },            // 滑桿的範圍
  plot?: [string, string] }
```

| 探索器 | 檢視 | 顯示 | 可以調整 |
|---|---|---|---|
| hierarchy | `merges` | 散佈圖上每一次合併畫成一條線（single：兩群最近的兩點；complete：最遠的兩點；average 與 ward：兩群的中心），目前這一步的線加粗、兩群圈起來；表格列出每一步合併了哪兩群、高度 | linkage、上一步／下一步／跑到底／從頭開始 |
| hierarchy | `dendrogram` | 橫放的樹狀圖：左邊的葉子是列號，往右是合併的距離，切在 k 群的垂直虛線；切出的群是相鄰的一串葉子，和輪廓係數的直條一樣用六色，另有每一群的列的表格 | linkage、k（2–6） |
| hierarchy | `linkages` | 四種 linkage 在同一個 k 的散佈圖（小圖並排），每一群的點數與平均輪廓係數 | k（2–3） |
| hierarchy | `table` | 每一列的群（目前的 linkage 與 k） | — |
| density | `dbscan` | 散佈圖：核心點實心、邊界點空心、雜訊是灰色的 ×；群 ≤ 3 時用顏色與形狀，超過 3 群時一律中性色、在每群中間標上群號；可以選一列，畫出它的 `eps` 範圍；核心、邊界、雜訊與每一群的點數 | eps（滑桿）、minSamples（2–10） |
| density | `kdistance` | 排序後的 k-距離折線，`eps` 的水平線與線上方的點數；`eps` 與 `minSamples` 由 density 的每個檢視共用，在這裡挑好，切到 DBSCAN 就直接用 | eps、minSamples |
| density | `table` | 每一列的群（或雜訊）與種類（核心、邊界、雜訊） | — |

- 樹狀圖與 `merges` 只給 8–40 列的資料（葉子要讀得到列號）；DBSCAN 給 8–200 列。
- 顏色規則沿用 ML7A：散佈圖兩兩相鄰的群只有前三色在兩種佈景與色盲下分得開，所以著色的群最多 3 個；超過時用數字直接標示，並有表格。
- 數字都有表格；每個控制項有標籤；圖有名字。

## 4. 新的查詢

| 查詢 | 回答 |
|---|---|
| `merge-height`（`step`） | 第幾次合併的高度 |
| `merge-size`（`step`） | 第幾次合併後那一群的點數 |
| `hierarchy-of`（`row`、`k`） | 切在 k 群時，那一列在第幾群（群依最小列號編號） |
| `hierarchy-size`（`cluster`、`k`） | 切在 k 群時那一群的點數 |
| `hierarchy-silhouette`（`k`） | 切在 k 群時的平均輪廓係數 |
| `dbscan-count`（`what`：`clusters`、`core`、`border`、`noise`） | 個數 |
| `dbscan-of`（`row`） | 那一列的群號（雜訊是 0） |
| `k-distance`（`row`？） | 那一列的 k-距離；沒有 `row` 時是全部的中位數 |

群號：凝聚式依每群最小的列號排序；DBSCAN 依 scikit-learn 的順序（列的順序裡第一個核心點）。查詢在平手或 `eps` 邊界時拒絕（§2）。

## 5. 測試

- `tests/ml-density.test.ts`：Lance–Williams 的四種 linkage、平手的兩種情形、DBSCAN 的核心／邊界／雜訊、邊界點歸屬、`eps` 邊界、k-距離、查詢與探索器的規則。
- `tests/hierarchy-explorer-dom.test.tsx`、`tests/density-explorer-dom.test.tsx`：每個檢視、控制項標籤、表格、伺服器與瀏覽器輸出相同。
- `tests/python-science.test.ts`：§2 的 scikit-learn 比對。
