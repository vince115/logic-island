# 科學 Python 的驗證環境（PY1，ENG-ML1b）

> 日期 2026-12-11。使用者於 2026-12-11 批准：在 CI 安裝鎖定版本的 NumPy、pandas、scikit-learn（與必要的相依套件），只用於課程程式的開發與 CI 驗證。**沒有**批准在 Production 或學習者的瀏覽器加入 Python，也沒有批准 PyTorch、TensorFlow、OpenCV、Transformers、CUDA 或其他大型套件。
>
> 這個階段不發布課程（+0）。ML02 是第一堂會用到的課。

## 1. 環境

每個環境是 `python/environments/` 下的一個資料夾。目前只有 `science`：

| 檔案 | 內容 |
|---|---|
| `.python-version` | Python 的完整版本（3.15.3） |
| `requirements.in` | 課程可以使用的三個套件 |
| `requirements.txt` | 鎖定檔：10 個套件的版本與每個檔案的 SHA-256；不可手改，重新產生的指令寫在檔案開頭 |

- 安裝方式：獨立的虛擬環境，`pip install --require-hashes --only-binary :all: --no-deps`，再 `pip check`。
- 鎖定檔只收發布滿兩週的版本，避免剛上架就被撤回的套件。
- `src/content/curriculum/python-environments.ts` 是頁面顯示的版本；`tests/python-environment.test.tsx` 確認它和鎖定檔相同、鎖定檔只含核准的套件，而且 `package.json` 與 build 都不碰 Python。

## 2. 課程怎麼宣告

`LessonMeta.pythonEnvironment: 'science'`，只有 `python-code` 的課可以寫。沒有寫的課維持原本的規則：只用標準函式庫，由 `tests/curriculum-code.test.ts` 與 `tests/python-capability.test.ts` 檢查。有寫的課改由 `tests/python-science.test.ts` 執行，前面兩個測試會跳過它。

## 3. 檢查什麼

每一個程式都在新的行程裡實際執行：

1. **輸出**：範例、練習的每一個範例與測資，輸出要和課文完全相同。
2. **檢查**：每個範例在 `tests/support/python-checks.ts` 要有至少一個 `assert`，檢查形狀、數值（含容許誤差）或模型的行為。檢查在範例執行後，用範例自己的變數跑；檔案不會進到網站。
3. **可重現**：第一組輸入以兩個 hash seed 各跑一次；單一執行緒。
4. **警告就是錯誤**：已淘汰的用法、沒有收斂的模型、除以零都會失敗。
5. **印出來的數字不隨電腦改變**：不同的 CPU 會用不同的順序加同一批小數，最後幾個位元因此不同。印到固定位數可以蓋住這個差別，只有兩種情形不行，遇到就失敗：
   - **真正的值是 0**：一台算出 1e-17，另一台算出 −1e-17，印成 `0.000` 或 `-0.000`。
   - **剛好在四捨五入的中間**（例如 2982.5 印成整數）：可能進位，也可能不進位。

   `tests/support/python-probe.py` 執行程式時讀取每一個要印的數字（f-string、`print`、`round`），因為只看印出來的 `0.000` 分不出是哪一種。第二次執行另外讓 OpenBLAS 用沒有 AVX 的計算方式（`OTHER_PROCESSOR`，只在 Linux 有作用），等於換一顆 CPU 再跑一次。
6. **靜態檢查**：只能匯入環境裡的套件；不准用沒有種子的亂數、`np.random` 的全域狀態、網路資料集、時間。

作者要注意：

- 數字印到固定的位數（建議不超過 4 位）；不要印出執行時間。
- 亂數一律 `np.random.default_rng(種子)`；scikit-learn 一律給 `random_state`。
- 容許誤差寫在檢查裡，不要靠印出很多位數。
- 可能是 0 的計算結果（相關係數、殘差和、標準化後的值）用 `f"{x:z.3f}"` 印：`z` 會把 `-0.000` 印成 `0.000`，並在說明裡告訴學習者。練習的輸出格式也要寫「結果是 0 時印 `0.000`，不印 `-0.000`」，因為學習者自己的寫法可能算出負零。
- 在哪裡執行都剛好是 0 的值（例如 0 ÷ 2 題、一開始設成 0 的變數），把算式與理由列在 `tests/support/python-zeros.ts`，不必加 `z`。算式是小數加減出來的，不可以列。
- 剛好在中間的值，多印一位小數，或換一筆資料。
- **樹的同分**（2026-12-12，PR #194 的 ML12）：決策樹在每個節點挑「分完最純」的切法。很多切法一樣好時（同一批列可以用兩個特徵切開，或左右兩邊的列數剛好對調），scikit-learn 取分數最高的第一個，而分數的最後一位由捨入決定。它的 Gini 分數是 `−右邊列數 × 右邊不純度 − 左邊列數 × 左邊不純度`：ARM 的建置（例如這台 Mac）把其中一個乘法併進減法、只捨入一次（FMA），x86 的建置分兩次捨入，於是同分時選到不同的切法，森林就差一兩列。檢查方法：把 Gini 的分數換成兩次捨入（x86）與另外兩種一次捨入的寫法，重跑程式；三種寫法就是這個算式在任何處理器上的全部可能，輸出都相同才算穩。迴歸樹與梯度提升則讓目標值差 10⁻¹³ 重跑多次。避免的方法：
  - 不讓樹長到只剩一兩列：`min_samples_leaf`、`max_depth`（迴歸與提升特別需要，殘差的最後一位在每台電腦都不一樣）。
  - 要比較的數字印少一點位數，或用多一點的資料；選資料、種子時，要在上面的檢查下都不變，不能只在一台電腦上試。
  - k-NN 也會同分（兩個鄰居一樣遠）；要確認同分的鄰居不會改變投票。

本機執行：

```bash
LOGIC_ISLAND_SCIENCE_PYTHON=<虛擬環境>/bin/python pnpm exec vitest run tests/python-science.test.ts
```

沒有設這個變數時，本機略過；CI 一律失敗，不會略過。

## 4. 四種標示

使用者要求（2026-12-11）：不得讓學習者誤以為網站已支援完整的 Python 科學運算。課程裡的內容分成四種，用同一組名稱：

| 標示 | 意思 | 寫在哪裡 |
|---|---|---|
| **瀏覽器互動** | 在頁面上直接操作，由網站的 JavaScript 計算 | `content.ml` 的探索器 |
| **Python 範例** | 供閱讀的 Python 程式；網站不能執行 | `content.examples`、測驗裡的片段 |
| **CI 驗證** | 這段 Python 由自動測試實際執行過，輸出和頁面相同 | `content.examples`（測驗裡的片段**沒有**執行，不能這樣標） |
| **本機練習** | 要在自己的電腦安裝套件後執行 | `content.exercises` |

宣告了 `pythonEnvironment` 的課，頁面會自動顯示：課程開頭的說明、每個範例上方的標籤、練習前的安裝指令。作者不要在課文裡寫「按下執行」「在這裡試跑」之類的話。

## 5. 以後的環境

深度學習、資料科學、電腦視覺、LLM、生成式 AI、Agentic AI 的課可以重用這個做法：加一個資料夾、在 `PYTHON_ENVIRONMENT_IDS` 加一個名稱、加一個 CI Job 與測試檔。**任何新套件都要使用者另外批准。**

## 6. CI 的 `ml-python` Job 與實測

原本沒有專用的 Python Job（標準函式庫的程式只是 `verify` 裡的一個步驟），而那個 Job 已經要約 35 分鐘（上限 45 分鐘）。所以採用獨立、與 `verify` 同時執行的 Job `ml-python`，列入 `gates` 的必要 Job；上限 15 分鐘，`verify` 的 45 分鐘不變。

在 GitHub Actions 實測（2026-12-11，drill 分支 `drill/py1-ml-python`，**不合併**；`verify` 換成空的替身，其餘照真的 Job）：

| 項目 | 沒有快取 | 有快取 |
|---|---|---|
| 安裝套件（含建立虛擬環境與 `pip check`） | 25 秒 | 20 秒 |
| `setup-python`（含還原快取） | 10 秒 | 11 秒 |
| 科學 Python 測試 | 19 秒 | 16 秒 |
| 整個 Job | 88 秒 | 75 秒 |

- **合併前要等的時間不變**：它和 `verify` 同時跑，而且短得多。
- **Runner 用量**：每次多約 1.5 分鐘；repository 是公開的，標準 runner 不收費。快取多約 72 MB。
- 快取只省下載。安裝的時間大多在解開檔案，所以只快了 5 秒。
- 以後每堂課約多 5–10 個程式；一個載入 scikit-learn 的程式約 0.5–1 秒（估計，依上面的測試推算）。25 堂約多 2–4 分鐘，仍在上限內。

失敗封閉（同一個分支，每一種情境各跑一次）：

| 情境 | `ml-python` | `gates` | Run |
|---|---|---|---|
| 正常（沒有快取） | success | **success** | 48707479011 |
| 正常（有快取） | success | **success** | 48707735954 |
| 教材輸出錯誤（預期的輸出改錯） | failure | failure | 48707739312 |
| 測試執行失敗（檢查不成立） | failure | failure | 48707742776 |
| 套件安裝失敗（hash 不符） | failure | failure | 48707746395 |
| 必要 Job 被跳過 | skipped | failure | 48707750073 |
| Job 被取消 | cancelled | failure | 48707753642 |
