# ML-0：機器學習島的教學規格、依賴盤點與引擎可行性

> 2026-12-11，Task `ENG-ML0`，基準 main `2e30f8b`（已發布 341／520）。**本文件不寫課程、不加能力、不加依賴、不改課綱**；課數 +0。
> 依據：決策 D-09（2026-12-11，由協調 Session 轉達使用者原文）：Level 1 互動視覺化、Level 2 演算法與實驗、Level 3 Python 實務；第一階段以瀏覽器端輕量運算、可重現資料集與互動視覺化為主；不引入付費 AI API、需登入的第三方運算、GPU 後端、大型模型下載或不必要的伺服器成本；Pyodide、Web Worker 等先評估再決定。
> **後續（2026-12-11）**：使用者批准 PY1，限 CI 與課程程式的開發，見 [ML1B](ML1B_SCIENTIFIC_PYTHON.md)；同意暫不採用 Pyodide；維持課綱與發布順序，「編號即位置」不放寬。ENG-ML1a 的作者指引在 [ML1A](ML1A_DATA_EXPLORER.md)；島嶼不在 ENG-ML1a 登錄為預備，改隨 ML-1 登錄。
> 標示：**實測**＝本次探針量到的數字；**公開資料**＝套件登錄或官方文件的數字；**推論**＝由前兩者推得、沒有直接驗證。

## 0. 結論

1. **瀏覽器端可行，不需要任何新的執行期套件。** 探針的 18 個案例（涵蓋 ML05–ML24 的主要算法與一個小型神經網路），桌機上都在 0.15 秒內；Chromium 降速 20 倍（模擬很慢的手機）時，改善 k-NN 之後，只有神經網路訓練與 k-NN 交叉驗證超過 0.25 秒，兩者分段執行即可（§4.3，實測）。
2. **決定性有一個真的陷阱，已找到解法。** JavaScript 的 `Math.exp`、`Math.log`、`Math.cos` 等在 Node、Chromium、Firefox、WebKit 的結果**不完全相同**；SVM 的例子連畫面上四位小數都不同，伺服器輸出與瀏覽器水合可能不一致。改用只含 `+ − × ÷ √` 的自製 `exp`／`log` 之後，四個引擎**逐位元相同**（§4.2，實測）。引擎一律採用這個規則。
3. **Python 建議分兩步。** 先讓 CI 安裝鎖版的 NumPy、pandas、scikit-learn 實際執行課程程式（頁面零成本）；**Pyodide 暫不採用**，理由與數字在 §5。
4. **第一個卡點是 ML02。** 它在第 2 堂就要 NumPy 與 pandas，而現行 `python-code` 只准標準函式庫。編號即位置，所以 ML02 不解決，ML03 之後全部不能發布（§3 建議 R1）。
5. **ML 單獨能解鎖的下游課程只有 DL01**（在 ML09 之後）。LLM04、GEN03、OPS05 還要等深度學習島，AG01 要等 LLM10；「引擎可重用」不等於「課程已解鎖」（§6）。
6. 第一批建議 **ML-1：ML01–ML04**，前面有兩個不加課的 PR（§7）。

## 1. 逐堂盤點

欄位：**Level** 是 D-09 的層級（一堂可跨多層）；**階段** 是 §2 的引擎階段；**Python** 是程式碼需要的範圍：`—` 不附程式、`標準` 標準函式庫即可、**`科學`** 學習目標明文要求 NumPy／pandas／scikit-learn。可行性：**可**＝核心運算已在探針跑過，或只是簡單的統計與欄位運算（ML01–ML04、ML15、ML23 沒有跑探針）；**可＊**＝可行，但備註的部分要縮減或改用概念說明。

| 課 | Level | 階段 | 課程活動（藍圖活動） | Python | 先修 | 可行性與備註 |
|---|---|---|---|---|---|---|
| ML01 機器學習工作流程 | 1 | ME0 | `data-explorer`（pipeline-diagram） | — | AIF01 ✓ | 可＊。`pipeline-diagram` 未建；改成「資料 → 切分 → 猜平均的基準 → 評估」四步操作，外加任務類型分類題 |
| ML02 NumPy 與 pandas | 3 | ME0＋PY1 | `data-explorer` | **科學** | ML01、F12 ✓ | 可＊。卡點，見 R1。「與 list 的效能差異」不能印出時間（輸出不固定），改比較運算次數 |
| ML03 探索式資料分析 | 1、3 | ME0 | `data-explorer` | 標準 | ML02 | 可。直方圖、箱型圖、散佈圖、相關係數 |
| ML04 前處理與切分 | 1、2、3 | ME0 | `data-explorer` | 標準 | ML03 | 可。插補、縮放、編碼、種子切分；洩漏以「先縮放再切分」的前後分數對照 |
| ML05 線性迴歸 | 1、2、3 | ME1 | `regression-explorer` | **科學** | ML04 | 可。最小平方與梯度下降；見 R2 |
| ML06 過擬合與欠擬合 | 2 | ME1 | `regression-explorer` | — | ML05 | 可。多項式 1–12 次，訓練與測試誤差分開的效果很明顯（§4.4） |
| ML07 Ridge 與 Lasso | 2、3 | ME1 | `regression-explorer` | 標準 | ML06 | 可。係數路徑圖 |
| ML08 k-NN | 1、2、3 | ME2 | `classification-explorer` | 標準 | ML04 | 可。決策邊界要用「只保留最近 k 個」的寫法（§4.3） |
| ML09 邏輯迴歸 | 2、3 | ME2 | `classification-explorer` | 標準 | ML05 | 可。**DL01 的先修** |
| ML10 單純貝氏 | 2、3 | ME2 | `classification-explorer`（probability-explorer） | 標準 | ML04、AIF13 ✓ | 可。`probability-explorer` 未建；改成逐詞的對數機率表 |
| ML11 決策樹 | 1、2 | ME3 | `decision-tree-explorer` | — | ML04 | 可。Gini、資訊增益、逐步分裂 |
| ML12 隨機森林 | 2、3 | ME3 | `decision-tree-explorer` | 標準 | ML11 | 可 |
| ML13 梯度提升 | 2、3 | ME3 | `decision-tree-explorer` | **科學** | ML12 | 可＊。XGBoost／LightGBM 只介紹，程式用 scikit-learn 的 HistGradientBoosting |
| ML14 SVM | 2、3 | ME3 | `classification-explorer` | 標準 | ML09 | 可。簡化 SMO 的邊界與 scikit-learn 幾乎相同（§4.4）；正式版改用收斂條件嚴謹的內點法，和 scikit-learn 的 SVC 比對 15 組（[ML5A](ML5A_SVM_EXPLORER.md) §10） |
| ML15 特徵工程 | 2、3 | ME4 | `data-explorer` | **科學** | ML04 | 可。已發布（批次 102，ENG-ML6a 的 feature 探索器，[ML6A](ML6A_FEATURE_EXPLORER.md)）：日期與文字的特徵、分箱、交互作用、平滑的目標編碼與它的洩漏、過濾法、前向選擇與 Lasso；引擎和 `KBinsDiscretizer`、`TargetEncoder`、pandas、`f_regression`、`Lasso` 比對。範例要用 pandas 與 scikit-learn，所以是科學環境 |
| ML16 k-means | 1、2、3 | ME5 | `clustering-explorer` | **科學** | ML04 | 可。已發布（批次 105，ENG-ML7a 的 cluster 探索器，[ML7A](ML7A_CLUSTERING_EXPLORER.md)）：逐步指派與更新、縮放、手肘法與輪廓係數、k-means++ 與多次起點、k-means 切不開的形狀 |
| ML17 階層式與 DBSCAN | 1、2、3 | ME5 | `clustering-explorer` | **科學** | ML16 | 可。已發布（批次 106，ENG-ML7b 的 hierarchy 與 density 探索器，[ML7B](ML7B_HIERARCHY_DENSITY_EXPLORER.md)）：一次合併一對、樹狀圖與切點、四種 linkage、DBSCAN 的核心點／邊界點／雜訊、k-距離圖、三種方法的取捨 |
| ML18 PCA | 1、2、3 | ME5 | `data-explorer` | **科學** | ML04 | 可。已發布（批次 107，ENG-ML7c 的 pca 探索器，[ML7C](ML7C_PCA_EXPLORER.md)）：親手轉線找 PC1、標準化的影響、解釋變異比例、2D 投影與負荷量、重建誤差；t-SNE／UMAP 只作概念比較 |
| ML19 評估指標 | 1、2 | ME6 | `metric-explorer` | — | ML09 | 可。已發布（批次 109，ENG-ML8a 的 metric 與 errors 探索器，[ML8A](ML8A_METRIC_EXPLORER.md)）：混淆矩陣與六種比率、F2、ROC／PR 與 AUC／AP、用成本在驗證集選門檻、MAE／RMSE／R²、依情境選指標 |
| ML20 交叉驗證 | 2、3 | ME6 | `metric-explorer` | 標準 | ML19 | 可。已發布（批次 110，ENG-ML8b 的 cv 探索器，[ML8B](ML8B_CROSS_VALIDATION.md)）：K 折、分層、留一法與時間序列切分，平均 ± 標準差，用同樣的折比較模型，測試集最後評一次。**OPS09 的先修** |
| ML21 不平衡資料 | 2、3 | ME6 | `metric-explorer` | 標準 | ML20 | 可＊。已完成（ENG-ML8c 的 balance 探索器，[ML8C](ML8C_IMBALANCE.md)）：類別權重、過採樣、欠採樣、SMOTE 與移動門檻的比較，折內與折外重抽樣。SMOTE 由引擎實作（它不在 scikit-learn 裡） |
| ML22 超參數調整 | 2、3 | ME6 | `metric-explorer` | **科學** | ML20 | 可＊。已完成（ENG-ML8d 的 tune 探索器，[ML8D](ML8D_TUNING.md)）：網格與隨機搜尋、對數尺度、最好分數的偏樂觀、巢狀交叉驗證。貝氏最佳化與逐次減半只作成本比較 |
| ML23 scikit-learn Pipeline | 3 | ME7＋PY1 | `data-explorer`（pipeline-diagram） | **科學** | ML15、ML22 | 可。已完成（ENG-ML9a 的 pipeline 探索器，[ML9A](ML9A_PIPELINE.md)）：每一步從哪些列學、折內與折外、多數決、平均機率與堆疊。存檔與載入只在 Python 範例實際做 |
| ML24 可解釋性 | 2 | ME7 | `classification-explorer` | — | ML12、ML19 | 可。已完成（ENG-ML9b 的解釋探索器，[ML9B](ML9B_EXPLAIN.md)）：排列重要性、精確的 Shapley 值（最多 8 個特徵）、部分依賴與分組比較，不需要 SHAP 套件 |
| ML25 綜合專題 | 1–3 | ME7＋PY1 | `challenge-stages` | **科學** | ML21、ML23、ML24 | 可。已完成：沿用既有的挑戰關卡形式與前面課程的探索器，沒有新的引擎；見 §1.1 |

統計：25 堂中，藍圖標 `code-python` 的有 20 堂；**學習目標明文要求科學套件的只有 5 堂**（ML02、ML05、ML13、ML22、ML23），ML25 的專題也應該用。其餘 14 堂可以用標準函式庫寫，但建議 PY1 就緒後改示範業界寫法。

### 1.1 ML25 綜合專題（2026-12-12）

- **沒有新的引擎。** 六個關卡用資料、交叉驗證、調參、不平衡、評估指標與解釋六種既有的探索器，加上 `challenge-stages` 分段圖。
- **驗證規則的例外只給專題。** `python-code` ＋ `ml-explorer` 原本不能再加別的能力；活動是 `challenge-stages` 時，才可以多一個 `visualization`，也才可以同時使用不同活動的探索器。其他組合照舊拒絕（`tests/ml-capability.test.ts` 有正反兩面的測試）。
- **看資料的表只有學習的 150 列。** 資料集 `ml25-past` 由切分算出，測試集的 50 列在關卡五之前不會出現在探索資料的畫面上。
- **資料的種子是挑過的（136）。** 資料是模擬的，測試集只有 50 列，換一個種子結論就可能不同：例如種子 7 的測試集上，「超過 40 天就檢查」比模型便宜。專題要示範一條完整的路，所以選了一個模型贏過簡單規矩、而測試集又比交叉驗證差的種子。課文沒有宣稱模型一定贏，關卡一先寫明「贏不了就不要用模型」。
- **Python 專案是另外 1,200 列**，由程式以固定種子產生，兩份資料的數字不互相引用。隨機森林沒有放進搜尋：分裂同分時的選擇在不同處理器上可能不同。

## 2. 引擎設計

### 2.1 一個能力、多個活動

新增能力 `ml-explorer`，做法與 `llm-explorer` 相同：課程自帶小資料集與設定，數字由 `src/lib/ml/` 的純 TypeScript 函式算出，練習以數值比對，驗證器重新計算每一個答案，所以不會有寫死的訓練結果。活動沿用藍圖的名字：`data-explorer`、`regression-explorer`、`classification-explorer`、`decision-tree-explorer`、`clustering-explorer`、`metric-explorer`。`python-code` 的配對規則加上 `ml-explorer`（目前只准 `llm-explorer`），其他規則不變。

### 2.2 分階段

| 階段 | 內容 | 解鎖（依編號連續發布） | 給下游的可重用部分 |
|---|---|---|---|
| **ME0** 資料核心 | 種子亂數（共用 Mulberry32）、嚴格數學、資料集登錄、切分、統計、插補／縮放／編碼；直方圖、箱型圖、散佈圖；練習與驗證框架；`data-explorer` | ML01、（ML02 另需 PY1）、ML03、ML04 | 全部：亂數、嚴格數學、資料集、圖表、練習框架 |
| **ME1** 迴歸 | 最小平方（QR）、梯度下降逐步、損失曲線、多項式、Ridge、Lasso | ML05–ML07 | 損失曲線、梯度下降逐步（DL03、DL11） |
| **ME2** 分類 | k-NN、邏輯迴歸、softmax、單純貝氏、決策邊界圖 | ML08–ML10；**ML09 之後 DL01 可以寫** | 決策邊界圖（DL01、DL06）、交叉熵 |
| **ME3** 樹與間隔 | 決策樹、隨機森林、提升、SVM | ML11–ML14 | 無 |
| **ME4** 特徵 | 衍生欄、分箱、目標編碼、特徵選擇比較 | ML15 | OPS10 |
| **ME5** 分群與降維 | k-means、階層式、DBSCAN、PCA | ML16–ML18 | GEN03 的潛在空間圖 |
| **ME6** 評估 | 混淆矩陣、門檻、ROC／PR、交叉驗證、重抽樣、搜尋 | ML19–ML22 | LLM20、LLM24、AG20、AG21、GEN17、OPS15 的指標 |
| **ME7** 整合 | 折內／折外對照、排列重要性、Shapley、部分依賴圖、專題 | ML23–ML25 | DL23 |
| **PY1** CI 科學 Python | CI 安裝鎖版套件並實際執行課程程式（§5） | ML02（必要）、ML05、ML13、ML22、ML23、ML25 | DL06、OPS10 |

PY1 是 CI 步驟，不是頁面功能；ME0 與 PY1 可以同時做。

### 2.3 規則

- **決定性**：亂數只用 Mulberry32；常態亂數用 12 個均勻亂數相加（不用 Box–Muller）；`src/lib/ml/` 不准出現 `Math.exp`、`Math.log`、`Math.pow`、`**`、三角與雙曲函數，改用 `strict.ts`，並以 ESLint 規則或測試掃描擋下。同分時一律取索引最小的。
- **效能預算**：每次互動在 Chromium 6 倍降速下 ≤ 100 ms；超過就分段（每個畫面更新算一段，可取消）。**ML 島不需要 Web Worker**；若日後需要，`src/lib/sql/client.ts` 已有「逾時就終止 Worker」的現成做法。
- **大小**：資料集最多 200 點、決策邊界 60×60；引擎依課程 lazy load，不進首頁。
- **圖表**：SVG 或 canvas 都要有等效的數值表；決策邊界不要畫 3,600 個 SVG 方塊，用 canvas。
- **手機**：控制項 16 px 起（專案既有要求），375 px 無水平捲動。
- **資料**：合成資料為主，名稱虛構；若用公開資料集，先確認授權。不用真實個資，也不用容易被誤讀成真實族群結論的欄位。

## 3. 課綱建議（只建議，未更動）

| # | 發現 | 建議 | 誰決定 |
|---|---|---|---|
| **R1** | ML02 是 Level 3 的內容卻排在第 2 堂，擋住後面 23 堂 | 保留順序：互動部分用 ME0 教陣列、廣播、遮罩與 groupby，Python 部分由 PY1 在 CI 實際執行。若不要 PY1，就要把 ML02 移到後面（會動到 ML03、DL06、DL08、OPS10 的先修） | **使用者**（PY1，§8） |
| **R2** | D-09 的 Level 2 列了梯度下降，但藍圖到 DL03 才教；ML09 又需要它 | ML05 加一段「一步一步走下坡」，不加新課；DL03 再談學習率與地形 | AI 工作線 |
| R3 | ML01、ML10、ML23 的活動（pipeline-diagram、probability-explorer）沒有建 | 改用 §1 的對應，不建新活動 | AI 工作線 |
| R4 | ML13、ML18、ML21、ML24 點名 scikit-learn 以外的套件 | 概念說明或引擎自己實作，不加套件 | AI 工作線 |
| **R5** | 131 堂未發布的課在 ML 之後，其中 **67 堂只是因為「編號即位置」**，先修鏈裡並沒有 ML | 不屬於 ML 島，但值得另外討論：例如 LLM07、LLM09、LLM10、GEN05、GEN08、AG01 的先修都不含 ML／DL。放寬發布順序就能先做，代價是島上會出現跳號 | **使用者**（另案） |

## 4. 探針：決定性與效能

### 4.1 方法

探針在 [`docs/planning/evidence/ml0/`](../planning/evidence/ml0/)，**不在 `src/`，不進 Production 套件**。同一份程式在 Node 24.22、Chromium 156（不降速、CPU 降速 6 倍與 20 倍）、Firefox 158、WebKit 27.2 各跑一次，桌機是 Apple M6。Playwright 附的 Firefox 在這台機器啟動失敗，所以 Firefox 用的是機器上安裝的版本（獨立的暫存設定檔）。每個案例有兩種數學：`naive`（`Math.exp`、`Math.log`、Box–Muller）與 `strict`（只用 `+ − × ÷ √`）；輸出以 Float64 逐位元雜湊比對，另外比對四捨五入到四位小數後的值。

### 4.2 決定性（實測）

| 比對 | naive | strict |
|---|---|---|
| 18 個案例中，各引擎**逐位元相同**的 | 7 | **18** |
| 18 個案例中，**顯示四位小數**後相同的 | 17（SVM 不同） | **18** |
| 自製 `exp` 的最大相對誤差 | — | 6.7 × 10⁻¹⁶ |
| 自製 `log` 的最大絕對誤差 | — | 8.9 × 10⁻¹⁶ |

- 20,000 個輸入上，`exp`、`log`、`sin`、`cos`、`log1p`、`expm1` 在四個引擎有四種結果；`tanh`、`log2`、`cbrt`、`hypot` 有三種；連 `x ** 3` 都有兩種。`sqrt` 一致。**Node 與 Chromium 彼此也不同**，所以這不只是跨瀏覽器的問題，也會影響伺服器輸出與水合。
- 既有的 `src/lib/llm/`（`sampling.ts`、`bpe.ts`）用了 `Math.exp` 與 `Math.log`。它顯示固定位數，實務上很難看到差異，本次不改；日後若出現水合警告，先查這裡。

### 4.3 效能（實測，單位 ms，strict，第一次執行）

| 案例 | Chromium | 降速 6 倍 | 降速 20 倍 | Firefox | WebKit |
|---|---|---|---|---|---|
| ML05 梯度下降 300 步 | 0.1 | 0 | 0 | 0 | 1 |
| ML07 Ridge＋Lasso 各 20 個 α | 2.5 | 10 | 35 | 3 | 5 |
| ML08 k-NN 邊界 60×60（探針寫法） | 46 | 273 | 929 | 46 | 35 |
| ML08 同上，只保留最近 k 個 | **4** | **19** | **63** | 未測 | 未測 |
| ML09 邏輯迴歸 500 步＋邊界 | 5 | 26 | 91 | 7 | 7 |
| ML12 隨機森林 50 棵＋邊界 | 5 | 32 | 93 | 8 | 5 |
| ML13 提升 100 輪＋邊界 | 12 | 67 | 246 | 14 | 10 |
| ML14 SVM＋邊界 | 11 | 64 | 219 | 16 | 13 |
| ML16 手肘法 k=1–8 各 10 次＋輪廓 | 5 | 27 | 96 | 10 | 6 |
| ML20／22 五折 × 20 組 k-NN（探針寫法） | 46 | 269 | 968 | 45 | 37 |
| ML24 精確 Shapley，8 個特徵 | 8 | 51 | 189 | 10 | 6 |
| DL：MLP 2-8-8-1，500 輪＋邊界 | 130 | 789 | 2,799 | 148 | 144 |
| DL：同上，一次 25 輪 | 18 | 56 | 207 | 未測 | 未測 |

Firefox 與 WebKit 的計時精度是 1 ms。探針全部程式（18 個案例）壓縮前 23 KB、gzip 後 7.8 KB（**未**經過正式打包的最小化）。

### 4.4 正確性

探針的算法與**真的 scikit-learn 1.8.0**（在 Pyodide 內執行）用同一份資料比對（實測）：

| 項目 | 結果 |
|---|---|
| 線性迴歸、Ridge 的係數 | 相差小於 10⁻¹⁴ |
| 邏輯迴歸的係數（不正則化，20,000 步） | 相差小於 10⁻⁹ |
| AUC、k-means 的慣性、輪廓係數 | 前 12 位相同 |
| k-NN、決策樹（深度 3）的 3,600 個邊界點 | 3,600／3,600 相同 |
| RBF SVM 的 3,600 個邊界點 | 3,599／3,600 相同 |
| DBSCAN 的 200 個標籤 | 200／200 相同 |

決策樹的切分值在第 8 位不同（1.35880315 與 1.35880312）：scikit-learn 把資料轉成 float32。課文若同時出現引擎與 scikit-learn 的數字，顯示到 4 位就一致。其餘算法（提升、隨機森林、Lasso、階層式分群、單純貝氏、Shapley、神經網路）**沒有**和 scikit-learn 比對，只確認結果合理；正式引擎的每個算法都要補這一步。

ML06 的例子很適合教學：30 點的三次曲線資料，訓練／測試 MSE 在 1 次是 0.349／0.435、3 次是 0.039／0.083、9 次是 0.032／0.402、12 次是 0.021／161。

### 4.5 沒有測到的

沒有**真機**：20 倍降速只是近似，不含記憶體壓力與溫度降頻。沒有測 SVG／canvas 的繪圖時間，只測了運算。降速只作用在 Chromium。

## 5. Python 怎麼執行

### 5.1 選項比較

| 選項 | 能教什麼 | 學習者的成本 | 專案的成本 | 評估 |
|---|---|---|---|---|
| **A. 現行 `python-code`** | 標準函式庫從頭實作；CI 執行並比對輸出 | 0 | 0 | 沿用；14 堂可用，ML02 等 6 堂不足 |
| **B. PY1：CI 安裝科學套件** | 真實的 NumPy／pandas／scikit-learn，CI 執行並比對 | 0 | CI 下載約 73 MB 的 wheel（公開資料：NumPy 15.7、pandas 12.0、scikit-learn 9.6、SciPy 35.3），可快取；CI 時間增加**未量測** | **建議** |
| **C. Pyodide** | 學習者在頁面上改 Python 並執行 | 見 §5.2 | 新的執行期資源、Worker、逾時與錯誤處理 | 暫不採用 |
| D. MicroPython、Brython、Skulpt | 純 Python | 較小 | 新依賴 | 不採用：沒有 NumPy |
| E. 伺服器端執行 | 全部 | 0 | 伺服器運算與沙箱 | 不採用：D-09 排除不必要的伺服器成本 |

### 5.2 Pyodide 實測

Pyodide 314.0.8（Python 3.14.2、NumPy 2.4.6、pandas 3.0.2、scikit-learn 1.8.0、SciPy 1.18.0），由 jsDelivr 提供，每次都是沒有快取的第一次載入。時間是從開始載入起的累計秒數：

| 里程碑 | 累計下載 | 桌機 Chromium | 桌機 WebKit | CPU 降 4 倍、9 Mbps | CPU 降 6 倍、1.6 Mbps | WASM 記憶體 |
|---|---|---|---|---|---|---|
| Python 就緒 | 6.2 MB | 1.2 | 0.8 | 8.7 | 35.6 | 30 MB |
| ＋NumPy | 9.2 MB | 1.5 | 1.1 | 12.7 | 52.0 | 43 MB |
| ＋pandas | 13.9 MB | 2.5 | 2.0 | 20.6 | 81.6 | 75 MB |
| ＋scikit-learn（含 SciPy） | 32.3 MB | 5.0 | 4.2 | 45.3 | 186.8 | 155 MB |
| 訓練完 8 個小模型 | 32.3 MB | 5.1 | 4.4 | 45.9 | 187.6 | **187 MB** |

- **手機是問題**：中等網路要 46 秒、慢速網路要 3 分鐘才能第一次執行；WASM 記憶體 187 MB 還不含分頁本身。iOS 沒有公布固定上限，記憶體壓力大時會直接結束分頁；**真機未測**。
- **流量**：若自己放檔案，Vercel Hobby 每月含 100 GB（[官方文件](https://vercel.com/docs/plans/hobby)），約 3,000 次完整載入就用完，超過會暫停整個網站（推論）。若用 jsDelivr，則多一個第三方請求（可用性與隱私）。
- **授權**：Pyodide 是 MPL-2.0，NumPy、pandas、scikit-learn 是 BSD 系；可以使用，需保留授權聲明。
- **CSP**：Production 目前沒有 CSP 標頭（實測），SQLite 已用 WebAssembly，所以技術上可執行；日後若加 CSP，要允許 `wasm-unsafe-eval`（與 jsDelivr，若使用）。
- **沒有**：Pyodide 的套件清單裡沒有 PyTorch、SHAP、UMAP；有 XGBoost、LightGBM。

### 5.3 建議

1. **現在：PY1**（CI 安裝鎖版的科學套件）。使用者要求結果可重現、不寫死，PY1 正好做到：程式真的被執行、輸出真的被比對，而學習者的頁面沒有任何成本。要點：
   - 獨立的 CI 步驟，用虛擬環境、`--require-hashes` 與快取；`OPENBLAS_NUM_THREADS=1`、固定 `random_state`，輸出四捨五入到固定位數。
   - 只放寬 ML 島的課；其他 `python-code` 課仍只准標準函式庫。
   - CI 目前約 35 分鐘、上限 45 分鐘（其中 Python 程式兩種雜湊種子那一步 58 秒）；PY1 增加的時間**未量測**，實作時先量，不以調高上限解決。
2. **Pyodide：暫不採用**。若日後要做「學習者在頁面上改 Python」，先只在一堂課、由學習者按按鈕才下載、放在 Web Worker，並在真的 iPhone 與 Android 上量過才擴大。
3. **四種標示**（使用者要求，2026-12-11）：每堂課要分清楚**瀏覽器互動**、**Python 範例**、**CI 驗證**、**本機練習**，不得讓學習者以為網站能執行 Python。做法見 [ML1B](ML1B_SCIENTIFIC_PYTHON.md) §4。
4. **不考慮** Brython、Skulpt、MicroPython（沒有 NumPy）與 TensorFlow.js（ML 島用不到）。

## 6. 下游可重用矩陣

「引擎」＝ME0–ME7 有多少能直接拿去用；「課程」＝ML 完成後該島第一堂未發布的課還缺什麼（依編號連續發布的規則計算）。

| 島 | 已發布 | 引擎可重用 | 還要另外建的 | 課程解鎖狀態 |
|---|---|---|---|---|
| DL 深度學習 | 0／25 | **高**：ME0 全部、ME1 損失曲線與梯度下降、ME2 決策邊界與交叉熵（DL01–DL07、DL11、DL12） | 小型神經網路與反向傳播（探針已證明可行）、卷積與注意力的視覺化。DL08–DL10 等課點名 **PyTorch**：Pyodide 沒有它，CI 用的 Linux 套件約 539 MB（公開資料），要另外決策 | **ML09 之後 DL01 解鎖** |
| LLM | 3／25 | 低：ME6 指標（LLM20、LLM24）、損失曲線（LLM21） | attention、prompt、RAG 等活動 | **未解鎖**：LLM04 需要 DL18（ML 9 堂＋DL 18 堂之後） |
| GEN 生成式 AI | 2／20 | 中：PCA 與散佈圖（GEN03）、損失曲線（GEN04）、嚴格數學與亂數（GEN05–GEN07） | 潛在空間、擴散步驟 | **未解鎖**：GEN03 需要 DL01 |
| AG AI 代理 | 0／25 | 很低：ME6 指標（AG20、AG21） | agent trace | **未解鎖**：AG01 需要 LLM10；ML 本身不在它的先修裡 |
| OPS AI 工程 | 4／20 | 中：ME4（OPS10）、ME6（OPS09、OPS15）、ME0 的分布比較（OPS14 資料漂移） | 部署模擬、儀表板沿用 `devops-explorer` | **未解鎖**：OPS05 需要 DL08；OPS09 另需 ML20 |

最短的解鎖鏈：ML01–ML09（9 堂）→ DL01 → GEN03。**以這張表為準**（使用者確認，2026-12-11）：ML09 完成後只解鎖 DL01 一堂，先前「下游 39 堂」的概略估計不再使用。

## 7. 第一批提案

| 步驟 | PR | 內容 | 課數 |
|---|---|---|---|
| 1 | ENG-ML1a | ME0 資料核心與 `data-explorer`、`ml-explorer` 能力（島嶼登錄改到 ML-1） | +0 |
| 2 | ENG-ML1b | PY1：CI 的科學 Python 步驟（可與 1 同時做，檔案不重疊） | +0 |
| 3 | ML-1 | **ML01–ML04**，島嶼開放 | +4 |
| 4a | ENG-ML2a | ME1 迴歸引擎與 `regression-explorer`（見 [ML2A](ML2A_REGRESSION_EXPLORER.md)） | +0 |
| 4b | ML-2 | ML05–ML07 | +3 |
| 5a | ENG-ML3a | ME2 分類引擎與 `classification-explorer`（見 [ML3A](ML3A_CLASSIFICATION_EXPLORER.md)） | +0 |
| 5b | ML-3 | ML08–ML10，**解鎖 DL01** | +3 |
| 6a | ENG-ML4a | ME3 的樹：決策樹、隨機森林、梯度提升與 `decision-tree-explorer`（見 [ML4A](ML4A_TREE_EXPLORER.md)） | +0 |
| 6b | ML-4 | ML11–ML13 | +3 |
| 7a | ENG-ML5a | ME3 的另一半：支援向量機與 `margin` 探索器（見 [ML5A](ML5A_SVM_EXPLORER.md)） | +0 |

ML-1 的內容：ML01「一間小書店該不該用機器學習」（任務分類、切分、基準）；ML02「用陣列與資料表算同一份銷售紀錄」；ML03「找出這份資料的三個問題」；ML04「同一份資料，洩漏前後的分數差多少」。若 PY1 沒有核准，第 3 步只能發布 ML01（+1）。

驗收：驗證器重算全部答案；`src/lib/ml/` 的決定性測試；ML 頁面在 Chromium 6 倍降速下每次互動 ≤ 100 ms；375 px 無水平捲動、控制項 16 px；首頁初始 JS 不增加。

## 8. 需要決定的事

| # | 決定 | 建議 | 不決定的影響 |
|---|---|---|---|
| 1 | **PY1：CI 可以安裝鎖版的 NumPy、pandas、scikit-learn 嗎？**（只影響 CI，不影響網站與學習者） | **已批准**（2026-12-11） | — |
| 2 | Pyodide 上線與否 | **已決定**：暫不採用（2026-12-11） | 無；不阻擋任何一堂 |
| 3 | 放寬「編號即位置」（R5，另案） | **已決定**：不放寬（2026-12-11，維持課綱與發布順序） | 67 堂繼續等 ML／DL |

## 9. 重做方式

```bash
node docs/planning/evidence/ml0/run.mjs
```

```bash
node docs/planning/evidence/ml0/pyodide.mjs
```

兩者都要在已安裝相依套件的專案目錄執行；第二個會從 jsDelivr 下載 Pyodide 到瀏覽器的暫存，不寫入專案。結果在同目錄的 `results.json` 與 `pyodide.json`。§0、§6 的解鎖數字由藍圖的 `prerequisites` 加上「同島前一堂」算出。
