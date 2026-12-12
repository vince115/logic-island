# ML9A：Pipeline 引擎與探索器（ENG-ML9a，ME7 的第一部分）

> 日期 2026-12-12。給 ML23「scikit-learn Pipeline 與模型組合」（`scikit-learn-pipelines`）。
>
> 狀態：已實作（2026-12-12），由 ML23 使用。測試：`tests/ml-pipe.test.ts`、`tests/pipeline-explorer-dom.test.tsx`、`tests/ml23-facts.test.ts`，與 scikit-learn 的對照在 `tests/python-science.test.ts`。

## 1. 範圍

- 有：數字欄補值與標準化、類別欄轉成 0／1 欄、依相關選欄、分類模型，串成一條流程；每一步從哪些列學到什麼；同一條流程放在折內與折外的分數；三個模型的多數決、平均機率與堆疊。
- 沒有：存檔與載入的模擬。頁面不執行 Python，存檔只在 Python 範例實際做（標準函式庫的 `pickle`，寫到暫存資料夾再讀回；`joblib` 不在學員要裝的套件清單裡），並在課文說明不要載入來路不明的檔案、版本要一致。
- 不加套件。分數都由頁面當場訓練（D-09）。

## 2. 引擎（`src/lib/ml/pipe.ts`）

- `PipeSpec`：目標、切分、數字欄、補平均或中位數、標準化與否、類別欄、`keep`（留下幾欄，可不設）、模型（`knn`、`logistic` 或 `tree`；樹可設 `depth` 1–6 與葉子最少幾列 `leaf`）。
- `learn(d, spec, rows)`：模型之前的每一步，只看 `rows`。補值先於標準化；沒看過的類別轉成全 0（同 `OneHotEncoder(handle_unknown='ignore')`）；選欄依 |r|。
- `fitPipe`：學完再訓練模型，回答一列（類別與機率）。`pipeScores(…, 'inside' | 'outside')`：`inside` 每一折重新學；`outside` 先用全部學習列學，每一折只訓練模型。`pipeFinal`：測試集。
- `fitTeam`／`teamAnswers`：三個成員的 `hard`（多數決，成員必須是奇數）、`soft`（機率平均）；給了內層的折才算 `stack`（折外機率當特徵，再訓練一個邏輯迴歸）。
- 拿不準時查詢拒絕：選欄的最後一名與第一個落選的 |r| 相差不到 1e-9、機率剛好一半、k-NN 第 k 名同距離、樹有兩個問題一樣純（`tree.ts` 的 `evenQuestion`，堆疊的內層也查）。
- 沿用 `fitColumn`（`prep.ts`）、`settle`、`growTree`、`foldsOf`、`summary`；不複製模型。

## 3. 探索器（`pipeline-explorer.tsx`，類型 `pipeline`）

| 檢視 | 顯示 |
|---|---|
| `steps` | 選一折，看每一步學到的數字；再挑一列考題，看它變成什麼數字進模型 |
| `leak` | 同樣的折，選欄與前處理放折內、放折外的每折分數與平均，以及測試集 |
| `combine` | 各自與一起的分數、意見不同的列；堆疊要按「再算堆疊的分數」，一折一折算（整個約 30 ms，降速 6 倍約 190 ms，所以不在每次操作時算） |
| `table` | 資料表 |

規則照舊：`ExplorerGate`、標籤、320 px 不溢出、降速 6 倍時一次操作不超過 100 ms。每個樣式變數都要在瀏覽器確認有值（ML22 的底色曾經因此沒有出來）。

## 4. 資料

- **折外選欄**：40 位來賓、11 個和結果無關的數字欄、一個隨機的結果（每表最多 12 欄）。200 份的平均：留 2 欄、邏輯迴歸，折外選欄 0.641、折內 0.511、測試集 0.504（`tests/ml23-facts.test.ts` 重算）。頁面上的那一份（種子 85）是 0.700、0.533、0.500；課文同時列出 200 份的平均，說明不是只挑一份。
- **完整流程**：120 列（種子 231），有缺值的數字欄與兩個類別欄。「團體」在學習列只有兩筆，都在第 4 折，所以那一折的訓練資料沒看過它。折內與折外的每一折分數相同，課文照實說。
- 要誠實說明：標準化與補值放在折外，分數通常只差一點點；會差很多的是看過答案的步驟（選欄、目標編碼、重抽樣）。放進 Pipeline 是為了不必每次判斷。

## 5. 查詢與測試

- 查詢：`pipe-learned`、`pipe-columns`、`pipe-kept`、`pipe-fold`、`pipe-mean`、`pipe-test`、`team-votes`、`team-soft`、`team-says`、`team-mean`。
- 對照 scikit-learn：`Pipeline`＋`ColumnTransformer`（`SimpleImputer`、`StandardScaler`、`OneHotEncoder`、`SelectKBest(f_classif)`）的每一步與每一折分數；`VotingClassifier` 兩種；`StackingClassifier` 用同樣的折。兩類時 `f_classif` 與 |r| 的排名相同。
- 反向測試：`learn` 看到評分列、補值用全部列、沒看過的類別多出一欄、軟投票平均的是類別而不是機率，都要被抓到。

## 6. ML23 課程大綱（進階，約 75 分，需要科學環境）

1. 四個步驟、四個地方會出錯：為什麼要包成一條。
2. `Pipeline`：`fit` 與 `predict` 時每一步做什麼。
3. `ColumnTransformer`：不同的欄走不同的路；沒看過的類別。
4. 放進交叉驗證與搜尋：折外選欄怎麼讓純粹的運氣看起來有六、七成。
5. 投票與堆疊：什麼時候有用（各自不同的錯）、什麼時候沒用、代價。
6. 存檔與載入：存整條流程、版本、安全、推論時的欄位檢查。
