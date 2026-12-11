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
5. **靜態檢查**：只能匯入環境裡的套件；不准用沒有種子的亂數、`np.random` 的全域狀態、網路資料集、時間。

作者要注意：

- 數字印到固定的位數（建議不超過 4 位）；不要印出執行時間。
- 亂數一律 `np.random.default_rng(種子)`；scikit-learn 一律給 `random_state`。
- 容許誤差寫在檢查裡，不要靠印出很多位數。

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
