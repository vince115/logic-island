# ME5 分群（一）：k-means 與 cluster 探索器（ENG-ML7a）

> 日期 2026-12-12。機器學習島的引擎階段 ME5（[ML0](ML0_MACHINE_LEARNING_CAPABILITY.md) §2）的第一部分，給 ML16 k-means 用；ML17 的階層式分群與 DBSCAN 是 [ENG-ML7b](ML7B_HIERARCHY_DENSITY_EXPLORER.md)，ML18 的 PCA 是 [ENG-ML7c](ML7C_PCA_EXPLORER.md)。分支 `ml/10-clustering`，疊在 `ml/9-features`（ML15）上。這個階段建好新的活動 `clustering-explorer`（藍圖給 ML16、ML17 的活動），ML16 隨同一個分支發布（批次 ML-5a）。

## 1. 範圍

- **k-means**：Lloyd 演算法，一步一步「指派、更新」，到指派不再改變為止。起點有兩種：課程指定的幾列（`init: { rows }`），或以種子決定的 k-means++（`init: { plus: seed }`），可以重複幾次取慣性最小的一次（`restarts`）。
- **評估**：慣性（每一點到自己中心的距離平方和）、輪廓係數（每一點與平均）、手肘圖（k ＝ 1…8 各自最好的慣性）。
- **縮放**：不縮放，或標準化（母體標準差，和 `StandardScaler` 相同）。距離都在縮放後的空間算，中心以原來的單位顯示。
- **新的探索器** `type: 'cluster'`，屬於新的活動 `clustering-explorer`（`ml-explorer` 能力）。沒有新的課程能力、Python 環境。
- 全部在瀏覽器計算，沒有預先寫死的結果；只用加減乘除與開根號（ME0 的規定）。

**不做**：scikit-learn 的 k-means++ 每一步試 2 ＋ ln k 個候選（greedy），引擎每一步只抽一個，所以種子起點的結果和 scikit-learn 的 `random_state` 不會一樣，課文與 Python 範例要分開說；mini-batch k-means、Elkan 演算法、k-medoids 不做。

## 2. 演算法

- **資料**：選定 2–6 個數值欄，所有列（不切分：分群沒有答案可以對）。這些欄不能有缺值，列數 ≤ 200。
- **距離**：歐氏距離；比較時用距離平方，輪廓係數用距離本身。
- **指派**：每一點歸給最近的中心；一樣近時歸給編號較小的（和 scikit-learn 的 `argmin` 相同）。
- **更新**：每個中心移到它的點的平均。某一群沒有點時，中心留在原地，那一步標「空的群」；查詢遇到空的群會拒絕（scikit-learn 會把它搬到最遠的點，兩邊結果不同）。
- **停止**：指派和上一輪完全相同就停（scikit-learn 的 `tol=0`），最多 100 輪。
- **k-means++**：第一個中心從所有列等機率抽一列；之後每個中心以「到最近中心的距離平方」為權重抽一列。亂數是 `mulberry32(seed × 100 ＋ 第幾次重來)`，所以同一個種子在伺服器、瀏覽器與測試都一樣。
- **重來**：`restarts`（1–10）次中慣性最小的；一樣小時取先跑的。
- **群的編號**：照起點的順序，群 1、群 2、…（指定列時就是列出的順序）。
- **輪廓係數**：a ＝ 和同群其他點的平均距離，b ＝ 到其他每一群平均距離中最小的；s ＝ (b − a) ÷ max(a, b)。只有一個點的群 s ＝ 0（scikit-learn 的約定）。平均是所有點的 s 的平均，k ≥ 2 才有。
- **手肘**：k ＝ 1…8，每個 k 用同一個種子做 k-means++、重來 `restarts` 次，記最好的慣性與它的輪廓係數；設定的起點是指定的列時，手肘用種子 1、重來 10 次。

和 scikit-learn 的對照：`KMeans(n_clusters=k, init=中心的陣列, n_init=1, algorithm='lloyd', tol=0)` 的標籤、中心、慣性與疊代次數相同；`silhouette_score`、`silhouette_samples` 相同。

## 3. cluster 探索器

```ts
{ type: 'cluster', id, title, description, dataset, views: [...],
  clustering: { features: string[], scale: 'none' | 'standard', k, init: { rows: number[] } | { plus: number }, restarts?: number },
  plot?: [string, string],            // 畫在哪兩欄（預設前兩個特徵）
  scaleToggle?: boolean }             // 讓學習者切換縮放
```

| 檢視 | 顯示 | 可以調整 |
|---|---|---|
| `steps` | 兩欄的散佈圖：點的顏色與形狀表示群，中心是大的 ×，畫出中心走過的路；目前是第幾輪、這一步是指派或更新、慣性；每一群的點數與中心（原來的單位）；不縮放而且某一欄的範圍至少是另一欄的 3 倍時，提醒距離幾乎由那一欄決定 | k（2–3）、起點（課程指定的列，或種子 1–5 的 k-means++）、上一步／下一步／跑到停／從頭開始、縮放（`scaleToggle`） |
| `elbow` | k ＝ 1…8 的慣性折線圖與表格（含每個 k 的輪廓係數），標出目前的 k | k |
| `silhouette` | 每一點的輪廓係數，依群排列、由大到小的直條；每一群與全部的平均；列出 s < 0 的點 | k（2–6）、起點 |
| `table` | 每一列的群與它到中心的距離；每一群的點數與中心 | — |

- 數字都有表格；群以顏色加形狀區分（沿用 ME2 的類別記號），不只靠顏色。散佈圖上所有的群兩兩相鄰，參考配色只有前三色在兩種佈景、色盲與一般視覺下都分得開，所以 `steps` 的 k 是 2–3；`silhouette` 的直條依群分組並排，相鄰的六色分得開，k 是 2–6。更大的 k 看手肘圖的表格與查詢。
- 一次操作（含手肘的 8 × 10 次）在 6 倍降速下要在 100 ms 內；ML0 §4.3 的探針量到 27 ms。

## 4. 新的查詢

`clustering` 是第 3 節的設定（`k` 可以由查詢覆寫）。

| `of` | 參數 | 值 |
|---|---|---|
| `cluster-of` | `clustering`、`row` | 這一列最後的群（「群 2」） |
| `cluster-size` | `clustering`、`cluster` | 這一群的點數 |
| `cluster-center` | `clustering`、`cluster`、`column` | 這一群中心在某一欄的值（原來的單位） |
| `inertia` | `clustering`、`rounds?` | 跑 `rounds` 輪（省略是跑到停）後的慣性 |
| `rounds` | `clustering` | 跑到停用了幾輪更新 |
| `silhouette` | `clustering`、`row?` | 平均輪廓係數，或一列的 |
| `elbow-inertia` | `clustering`、`k` | 手肘圖中 k 的慣性 |
| `best-silhouette-k` | `clustering` | 手肘的 k ＝ 2…8 中平均輪廓係數最高的 k；前兩名差在 10⁻⁹ 以內時拒絕 |

- 驗證器重新計算每一個答案。留下的那一次有一點在某一輪和兩個中心一樣近（差在 10⁻⁹ 以內）、或有空的群時，查詢拒絕：答案會取決於捨入。重來時另一次的慣性差在 10⁻⁹ 以內、分法卻不同，也拒絕；分法相同只是編號不同時，兩次的慣性一個位元都不差，留下先跑的，答案不受捨入影響。

## 5. 測試

- `tests/ml-cluster.test.ts`：指派與更新的每一步、同樣近時的編號、空的群、停止條件、k-means++ 的抽法與種子、重來、標準化、慣性、輪廓係數（含一個點的群）、手肘；每一種查詢與它的拒絕；設定的驗證（欄型別、缺值、k 的範圍、起點列重複、超過列數）。
- `tests/cluster-explorer-dom.test.tsx`：四種檢視的表格與文字、上一步／下一步、跑到停、換 k 與起點、縮放切換。
- `tests/python-science.test.ts`：和 scikit-learn 比對 `KMeans`（指定起點、`n_init=1`、`tol=0`）的標籤、中心、慣性、`n_iter_`；`silhouette_score` 與 `silhouette_samples`；`StandardScaler`。
- E2E：`e2e/ml-lessons` 對 cluster 探索器每種檢視操作一次；`e2e/phone-controls` 加 ML16。

## 6. 風險

- k-means 的結果取決於起點：同一份資料換種子，群的編號與分法都可能不同。課程的答案用指定的起點列，或固定的種子，題目寫清楚是哪一個。
- 不縮放時，數值大的欄主導距離；這正是 ML16 要示範的，探索器用文字標明哪一欄的範圍最大。
- 輪廓係數是 O(n²)：200 列是 4 萬個距離，在手肘的 7 個 k 上各算一次仍在預算內。
