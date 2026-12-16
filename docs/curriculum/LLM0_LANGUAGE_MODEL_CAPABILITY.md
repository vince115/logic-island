# LLM-0：大型語言模型島與生成式 AI 島的 `llm-explorer` 課程能力

> 2026-11-22。目標：讓大型語言模型島（`large-language-models`，前綴 LLM）與生成式 AI 島（`generative-ai`，前綴 GEN）的課可以撰寫、驗證、發布。本階段**不寫任何課程內容**，只建立能力、資料格式、驗證、元件與測試，並把兩座島登錄為預備島嶼。之後的進度與下一批由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算。

## 1. 為什麼需要新能力

藍圖替 LLM 島的前幾堂課指定了三種互動活動：`token-explorer`（LLM02、LLM05、LLM11）、`sampling-explorer`（LLM01、LLM07、GEN01、GEN02）與 `embedding-space`（LLM03、LLM15、GEN08）。既有能力都無法表達它們：

- `python-code` 只有 Python 程式與共用追蹤。分詞、取樣與向量相似度的重點是「學習者改設定、立刻看到數字變化」，用固定的程式輸出做不到；而且 LLM01（analysis）、LLM02（simulation）、LLM03／LLM05（calculation）與 GEN01（quiz-only）的藍圖練習型態本來就不是寫程式。
- 共用視覺化（`TRACE_KINDS`）是固定步驟的追蹤，沒有「改 temperature 看分布」或「輸入文字看 token」的互動。
- [INTERACTIVE_ACTIVITY_ARCHITECTURE](../planning/INTERACTIVE_ACTIVITY_ARCHITECTURE.md) 的 LLM 列：分詞以預先產生的 BPE 表在前端執行（T1），embedding 用預算好的小詞表與 2D 投影（T3），真實模型呼叫屬 T4、不在範圍。

所以另立能力 `llm-explorer`：課程自帶小份的**示意資料**（合併表、錄好的 logits、手寫的向量），所有數字由瀏覽器中的純 TypeScript 算出，練習以數值比對。

## 2. 範圍

| 部分 | 位置 | 內容 |
|---|---|---|
| 分詞 | `src/lib/llm/bpe.ts` | 位元組層級 BPE：UTF-8、合併表與詞彙表、逐步合併的軌跡、特殊 token、解碼、從小語料訓練合併、token 計數與費用、log-loss、交叉熵、困惑度 |
| 取樣 | `src/lib/llm/sampling.ts` | 錄好的玩具模型；softmax、temperature、top-k、top-p、greedy；以種子逐步生成 |
| 亂數 | `src/lib/llm/prng.ts` | Mulberry32，唯一的亂數來源 |
| 向量 | `src/lib/llm/embedding.ts` | token embedding 與文件 embedding；內積、長度、餘弦相似度、最近鄰、決定論的 PCA |
| 課程資料與驗證 | `src/lib/llm/lesson.ts` | `LlmLessonContent`、練習與查詢、`checkLlmAnswer`、`llmContentProblems` |
| 結構描述 | `src/content/curriculum/schema.ts` | 能力 `llm-explorer`、三個活動、`LessonContent.llm`、`validateContent` 的接線、python-code 的配對規則、兩座預備島嶼 |
| 課程大綱 | `src/content/curriculum/lessons.ts` | `llmFromBlueprint` |
| 元件 | `src/components/curriculum/llm-explorer.tsx`、`llm-explorer.module.css`、`llm-lazy.tsx`、`llm-entry.tsx`、`llm-lesson.tsx` | 三個探索器與練習框，由 `llm-lazy.tsx` 在用到的課才載入（LLM-ENTRY 之後經過 `llm-entry.tsx`）；接進 `database-lesson.tsx`（只有 llm-explorer 的課）與 `lesson-page.tsx`（python-code ＋ llm-explorer 的課） |
| 測試 | `tests/llm-capability.test.ts`、`tests/llm-explorer-dom.test.tsx`、`tests/support/llm-fixture.ts` | 見 §13 |

沒有新增任何執行期套件；沒有 Feature Flag、`mapState`、GLB 或 3D 的改動；既有能力的語意不變。

## 3. 探索器規格

### 3.1 `token-explorer`：位元組層級 BPE（`bpe.ts`）

| 規則 | 內容 |
|---|---|
| 位元組 | 文字先轉成 UTF-8 位元組。英文字母一個位元組，常用中文字三個位元組（「學」是 `E5 AD B8`），所以沒有合併規則時一個中文字是三個 token |
| 詞彙表 | 由合併表決定，課程不另外寫：ID 0–255 是 256 種位元組；第 r 條合併規則（r 從 0 起）做出的 token 是 ID 256 + r；最後依列出的順序是特殊 token |
| token 的寫法 | 完整的 UTF-8 字元照原樣寫，其他位元組寫成 `<0xHH>`（`<0xE5><0xAD>` 是「學」的前兩個位元組）。合併表也用這種寫法；`<0xHH>` 一律代表那個位元組 |
| 特殊 token | 例如 `<\|endoftext\|>`：在其他處理之前先從文字中找出（最左邊的、同位置取最長的），整個對應到一個 ID，不拆開也不合併 |
| 預先切分 | `words`（預設）：GPT-2 的切分規則去掉英文縮寫部分，即「可選的一個前導空白＋一串字母」、「＋一串數字」、「＋一串其他符號」或空白（中文字屬於字母，所以「 學生」是一段）；`none`：整段不切。合併不跨越切分的邊界 |
| 編碼 | 在所有片段中找出合併表名次最低的相鄰組合，把它在每個片段中由左到右、不重疊地全部合併，記為一步；重複到沒有可用的規則。這和逐片段套用 GPT-2 的 `bpe()` 結果相同，但軌跡以「一條規則」為一步，方便逐步呈現 |
| 軌跡 | `Encoding = { ids, start, steps, bytes }`；`start` 是合併前的 ID（位元組與特殊 token），每一步 `{ rank, left, right, merged, count, ids }` |
| 解碼 | ID 對應的位元組接起來讀成 UTF-8；不完整的字元以 `<0xHH>` 顯示，不會拋出錯誤 |
| 訓練 | `trainBpe(語料, 合併數, { minCount = 2 })`：把語料預先切分、每段從位元組開始；每一輪數出所有相鄰組合（重疊的也算，依片段出現次數加權），合併次數最多的一組。**同分時選語料中最先出現的一組**（片段依第一次出現的順序、片段內由左到右）。沒有任何組合達到 `minCount` 次就提前停止 |
| 計數與費用 | `countTokens`；`tokenCost(token 數, 每千 token 的價格) = token 數 × 價格 ÷ 1000`（不捨入，畫面顯示時才格式化）。價格是課程給的示意價格，不是任何供應商的報價 |
| LLM05 用的評分 | `logLoss(p) = −log p`（預設以 2 為底、單位位元；也可用 e、單位 nat）；`crossEntropy(機率) = 平均 log-loss`；`perplexity = e^(以 nat 計的交叉熵) = 2^(以位元計的交叉熵)`。機率是課程錄好的「每個 token 的條件機率」（示意資料） |

### 3.2 `sampling-explorer`：玩具模型與解碼設定（`sampling.ts`）

玩具模型 `ToyModel = { contexts: { context: string[]; candidates: { token, logit? , probability? }[] }[]; end? }`。上文是「最後幾個 token」，`[]` 代表任何上文；查詢時用**最長的、符合結尾的上文**（同長度取先列出的），所以同一份資料可以表達二元模型，也可以表達整段前綴。

解碼的順序與常見實作（Hugging Face 的 logits warper）相同：

1. **temperature** T > 0：p = softmax(logit ÷ T)，先減去最大值以免溢位；T = 0 是 **greedy**：機率最高的一個（同分取先列出的）機率為 1。課程錄的若是機率，視為 logit = ln p（T = 1 時原樣還原）。
2. 依調溫後的機率由大到小排序（同分維持列出的順序）。
3. **top-k**（k ≥ 1；0 表示關閉）：只留前 k 個，重新正規化。
4. **top-p**（0 < p ≤ 1；1 表示關閉）：在 top-k 之後重新正規化的分布上由大到小累加，留下累計**第一次達到** p 的最短前綴（跨過 p 的那一個也留下，至少留一個），再正規化。比較時容許 1e-12 的浮點誤差。

**取樣**：從種子產生器抽一個 u ∈ [0, 1)，沿排好序、留下的候選累加機率，第一個累計值**大於** u 的就是選中的 token。**每一步取樣抽一個 u**（即使只剩一個候選），greedy 不抽，所以同一個種子對應固定的一串選擇。

**逐步生成** `generate(模型, 提示, 設定, 種子, 最多步數)`：每一步找上文、算分布、選 token，記錄 `{ context, rows, u?, token }`；生成結束 token、找不到上文或達到步數上限時停止（`stop` 分別是 `end`、`no-context`、`max-steps`）。

### 3.3 亂數（`prng.ts`）

只有 Mulberry32，種子是 0–4294967295 的整數；狀態 a 從種子開始，每次：

```text
a = (a + 0x6D2B79F5) mod 2^32
t = imul(a ^ (a >>> 15), a | 1)
t = t ^ (t + imul(t ^ (t >>> 7), t | 61))
u = ((t ^ (t >>> 14)) >>> 0) / 2^32
```

全部是 32 位元整數運算與一次精確的除法，任何 JavaScript 引擎都得到同一串數字；測試以獨立的 Python 實作核對（種子 42 的前三個數 0.6011037519…、0.4482905589…、0.8524657934…）。頁面上沒有任何 `Math.random`，伺服器輸出與瀏覽器水合一致。

### 3.4 `embedding-space`：向量與 2D 投影（`embedding.ts`）

| 規則 | 內容 |
|---|---|
| 兩種空間 | `kind: 'token'`：模型內 embedding 表的列，項目是 `{ id, token, tokenId?, vector, group? }`；`kind: 'document'`：embedding 模型為整句或整份文件算出的向量，項目是 `{ id, text, vector, group? }`，只有文件空間可以有 `queries`（查詢向量） |
| 維度 | 2–16 維；`dimensions` 可以替每一維命名（例如「動物」「交通」），只是教學標籤 |
| 相似度 | `dot`、`norm`、`cosine = 內積 ÷（長度相乘）`；零向量沒有方向，驗證時拒絕 |
| 最近鄰 | `nearest(空間, 項目或查詢 id, k, 'cosine' \| 'dot')`：分數由高到低，同分維持項目順序，不含自己 |
| 投影 | PCA：以項目的平均為原點、共變異矩陣 C = XᵀX ÷ n；以**冪迭代＋消去**求前三個特徵向量，起始向量固定為 (1, 1/2, 1/3, …) 正規化，移動量小於 1e-13 時停止（最多 10,000 次）；每一軸的**正負號**固定為「絕對值最大的分量為正」（同大取第一個）。座標是置中後的向量與前兩軸的內積；查詢用項目的平均與軸。另外回傳特徵值與兩軸解釋的變異比例 |
| 投影要定義良好 | 點都在一條線上（第二特徵值≈0）或兩個特徵值幾乎相等（差小於最大特徵值的 1/1000，軸不唯一）時，驗證失敗並要求修改向量；冪迭代沒有收斂（殘差大於 1e-9 × 特徵值）也失敗 |

## 4. 資料格式

```ts
LessonContent.llm = {
  tokenizers?: { id, title, description,
    table: { merges: [string, string][]; special?: string[]; pretokenize?: 'words' | 'none' },
    text: string, presets?: string[], pricePer1k?: number,
    training?: { corpus: string; minCount?: number },
    scoring?: { id, label, text, probabilities: number[] }[] }[];
  samplers?: { id, title, description, model: ToyModel, prompt: string[],
    settings: { temperature, topK?, topP?, seed }, maxSteps: number }[];
  embeddings?: { id, title, description, space: EmbeddingSpace }[];
  exercises: LlmExercise[];
}
```

- 探索器以 `{ type: 'example', id }` 放在段落中，計入範例數（只有 llm-explorer 的課）；python-code ＋ llm-explorer 的課，段落可以同時放程式範例與探索器。
- `training` 存在時，在語料上訓練出的合併必須**正好等於**合併表（數量相同、逐條相同），所以頁面上「合併規則從哪裡來」與實際使用的表一致。
- `scoring` 的機率個數必須等於該文字斷詞後的 token 數，每個機率在 (0, 1]。
- `maxSteps` 為 1–40；預設設定 temperature 在 0–3、top-k 為 ≥ 0 的整數、top-p 在 (0, 1]、種子為 32 位元無號整數；提示必須找得到上文。

完整的例子見 `tests/support/llm-fixture.ts`（三種探索器、兩種向量空間、十道練習）。

## 5. 練習（以數值比對）

每道練習寫出答案，並以 `query` 說明答案從哪裡來；驗證器重新計算，確認答案確實由資料推出。

| `kind` | 學習者填的 | 答案 |
|---|---|---|
| `field` | 一格文字（`value`） | 文字或清單 |
| `number` | 一格數字（`value`） | 數字與 `tolerance` |
| `choice` | 選一個選項（`choice` = 選項序號） | `options[answer]` 必須是唯一符合查詢結果的選項 |
| `table` | 多格（每個 `blank.id` 一格） | 各格自己的文字、清單或數字 |

| 查詢 `of` | 對象 | 值 |
|---|---|---|
| `tokens`、`token-ids` | 斷詞器、文字 | 依序的清單（token 以 `\|` 分隔；ID 可用空白、逗號分隔） |
| `token-count`、`byte-count`、`merge-steps`、`cost` | 斷詞器、文字 | 數字 |
| `decode` | 斷詞器、ID 清單 | 文字 |
| `trained-merge` | 斷詞器、名次 | 該輪合併出的 token |
| `cross-entropy`（底數 2 或 e）、`perplexity` | 斷詞器、評分 | 數字 |
| `probability` | 取樣器、上文、token、設定 | 數字（最終機率） |
| `kept` | 取樣器、上文、設定 | 集合（順序不拘） |
| `greedy` | 取樣器、上文 | 文字 |
| `generate` | 取樣器、設定、種子、步數 | 依序的清單 |
| `cosine`、`dot`、`norm`、`projection` | 向量空間 | 數字 |
| `nearest` | 向量空間、項目或查詢、k | k = 1 時是文字，否則是依序的清單 |

比對規則（`checkLlmAnswer`）：

- 數字：接受全形數字、前後空白、科學記號與百分比（`86.7%` = 0.867）；與答案相差不超過 `tolerance` 即通過。
- 文字：去掉前後空白、連續空白視為一個；`␣`（頁面顯示空白的符號）視為空白。大小寫有差別（`The` 與 `the` 是不同的 token）。
- 清單：每一項依上面的文字規則比較；token 開頭的空白因此不計，只有空白的 token 兩邊都略過。集合（`kept`）不看順序。
- 每道練習都有提示、常見錯誤與解說；常見錯誤以學習者答案的形式寫出，驗證器確認它們**不會通過**。

## 6. 驗證規則（`llmContentProblems`，由 `validateContent` 呼叫）

- 至少一個探索器；探索器與練習的 id 不重複；標題、說明不空白。
- 斷詞器：合併表的每一邊在那一條規則之前已是 token、合併結果不重複、特殊 token 不重複且不含空白；每個 token 的寫法能還原成同樣的位元組；文字不空白；價格為正數；訓練結果等於合併表；評分的機率個數與範圍正確。
- 取樣器：每個上文至少兩個候選、候選不重複、全部給 logit 或全部給機率、logit 有限、機率在 (0, 1] 且總和為 1（容許 1e-6）、上文不重複；預設設定、種子、步數合法；提示找得到上文。
- 向量空間：至少三個項目、維度 2–16 且一致、數值有限、非零向量、id 與文字不重複、token ID 為不重複的非負整數、只有文件空間有查詢、投影定義良好（§3.4）。
- 練習：題目、提示、解說、至少一個常見錯誤；查詢指到存在的探索器與資料；數字答案的查詢必須給數字、文字答案的查詢必須給文字或清單（`number` 題只能是數字、`field` 題不能是數字）；非整數答案需要 `tolerance > 0`，而且**寫下的答案與算出的值相差不超過 tolerance 的一半**（所以學習者算出的精確值一定通過）；`choice` 恰好只有正確選項符合；參考答案通過自己的檢查；每個常見錯誤只回答練習有的欄位，而且不通過。
- 在 `validateContent`：`llm-explorer` 能力與 `content.llm` 必須同時存在；課程的活動必須有對應的探索器（`token-explorer` → `tokenizers`、`sampling-explorer` → `samplers`、`embedding-space` → `embeddings`）；每個探索器都在某個段落中顯示。只有 llm-explorer 的課沿用非程式課的檢查（探索器算範例、至少 3 個；探索練習算練習、至少 1 道）；python-code ＋ llm-explorer 的課沿用程式課的全部檢查（至少 3 個 Python 範例、至少 1 道有測資的 Python 練習），再加上探索器與探索練習的檢查。
- 在 `validateCurriculum`：llm-explorer 的課必須以三個活動之一為 `activity`；活動 `token-explorer`、`sampling-explorer`、`embedding-space` 需要 `llm-explorer` 能力。

## 7. 與 `python-code` 的關係

AIF 的課是只有 Python 的程式課，規則是「python-code 單獨使用」。進度文件的 LLM 列寫的是「python-code + explorers」，藍圖中 LLM11、LLM15、GEN02、GEN08 的練習型態是 `code-python`，同時又指定探索器。所以：

- **放寬的只有一條**：`python-code` 可以和 `llm-explorer`（而且只有它）一起宣告。`python-code` 和任何其他能力（`visualization`、`terminal`…）一起仍被拒絕，訊息仍以「python-code stands alone」開頭（現在是「python-code stands alone (llm-explorer is its only companion)」）。
- 其他規則全部不變：`supportedLanguages` 必須正好是 `['Python']`；`program-code` 仍單獨使用、仍要求 C++、Java、Python；Python 程式只用標準函式庫、輸出不隨雜湊種子改變（`tests/python-capability.test.ts` 的檢查也會涵蓋未來的 LLM 課，因為它找的是所有 `python-code` 課）。
- `llmFromBlueprint` 預設：藍圖練習型態是 `code-python` 的課得到 `['python-code', 'llm-explorer']`，其他得到 `['llm-explorer']`；撰寫者可用第四個參數覆寫（例如讓 LLM02 也附 Python 的 BPE 合併練習）。
- 頁面：只有 llm-explorer 的課走非程式課的版面（段落、探索器、測驗、練習）；兩者都有的課走程式課的版面，探索器放在段落中，探索練習在「程式練習」之後的「探索練習」區塊。

## 8. 課程大綱與島嶼登錄

| 藍圖活動 | 課程活動 | 能力 |
|---|---|---|
| `token-explorer` | `token-explorer` | `llm-explorer`（`code-python` 的課加上 `python-code`） |
| `sampling-explorer` | `sampling-explorer` | 同上 |
| `embedding-space` | `embedding-space` | 同上 |
| 其他（`attention-explorer`、`prompt-lab`、`rag-explorer`、`cost-calculator`、`diffusion-steps`、`latent-space`…） | — | `llmFromBlueprint` 拋出錯誤：這些活動尚未建置，留在 [INTERACTIVE_LAB_ROADMAP](INTERACTIVE_LAB_ROADMAP.md) 的範疇 |

標題、目標、概念、難度、先修取自藍圖；`visualization` 為 `none`。

島嶼登錄（SRV-0 的做法）：`PREPARED_ISLAND_IDS = ['large-language-models', 'generative-ai']`、`LessonPrefixWritten` 加上 `'LLM' | 'GEN'`、`ISLAND_PREFIX` 對應 `LLM`、`GEN`、`UNITS` 兩島為 `[]`。在第一堂課寫好、島嶼移入 `ISLAND_IDS` 之前，`validateCurriculum` 拒絕這兩島的任何課（「large-language-models is prepared for authoring, not a curriculum island yet」）；兩島的課仍是規劃中、沒有頁面，已發布的課不變。`docs/curriculum/data/island-capabilities.json` 中兩島改為 `prepared`，`AUTONOMOUS_CURRICULUM_PROGRESS.md` 依它重新產生。

## 9. UI（`src/components/curriculum/llm-explorer.tsx`）

| 元件 | 內容 |
|---|---|
| `TokenExplorerView` | 可編輯的文字框（有標籤）與範例文字按鈕（`aria-pressed`）；字元、位元組、token 數；token 以六種底色輪替的方塊呈現（特殊 token 用虛線框），每塊顯示寫法（空白顯示為 `␣`）與 ID，可勾選顯示十六進位位元組；共用的 `Stepper`（按鈕、方向鍵、Home／End）逐步合併，第 0 步是位元組，說明以 `aria-live` 宣告，這一步做出的 token 加上外框；token ID、解碼結果、費用估算；可展開的「每個字元的 UTF-8 位元組」、「合併規則與特殊 token」、「在語料上訓練」、「每個 token 的機率、交叉熵與困惑度」表格 |
| `SamplingExplorerView` | temperature、top-p 的滑桿與 top-k、種子的輸入框（都有標籤；種子不合法時 `aria-invalid` 並沿用上一個合法種子）、恢復預設；選擇上文後，候選以長條列出（最終機率、被 top-k／top-p 刪去或 greedy 不選的原因、原始與調溫後的機率；細線標出原始機率）；逐步生成用同一個 `Stepper`，說明本步的上文、抽到的 u、以及每個候選對應的累計區間（u 落在哪一段就選哪一個），結束時說明停止的原因 |
| `EmbeddingSpaceView` | 選擇比較對象（查詢與項目分組）、餘弦相似度或內積；SVG 散布圖（`role="img"`，`<title>` 說明選取與最相近的項目；圓點是項目、方塊是查詢，選取的與最近的三個以顏色與連線標出）；**文字替代**：依分數排序的相似度表格，以及每個向量各維數值與 2D 座標的表格；並說明兩軸解釋的變異比例與投影會失去資訊 |
| `LlmExerciseBox` | 依題型顯示文字框、數字框（`inputMode="decimal"`）、單選按鈕或表格；「檢查答案」「清除」；結果以 `aria-live` 宣告。外層的 `LlmExerciseView`（`llm-lesson.tsx`）顯示題目、提示、常見錯誤與參考解答 |

- 每個探索器都標示「示意資料」（§10）。
- 手機寬度 390 px：token 方塊與 ID 清單可換行（`overflow-wrap: anywhere`），控制項在 560 px 以下改為單欄，機率長條的數字移到長條下方，表格放在可水平捲動的容器裡，散布圖以 `viewBox` 縮放，頁面本身不會水平溢出。
- 只有在使用者沒有要求減少動態時，長條才有寬度轉場。
- 所有數值以 `toFixed` 格式化，亂數只來自種子產生器：伺服器輸出與瀏覽器水合一致。

## 10. 示意資料

LLM 島課程中的合併表、logits、機率、向量與價格都是**課程撰寫的示意資料**：用來說明原理的小例子，數值經過驗證器檢查彼此一致，但**不是任何真實、具名模型的輸出**，也不能拿來推論真實模型的行為。規則：

- 不寫「某某模型會把這句話切成…」「某某模型的 embedding 是…」；可以說「真實的斷詞器詞彙表有數萬到數十萬個 token」這類一般性的事實。
- 價格寫成「示意價格」，不引用任何供應商的報價。
- 元件在每個探索器上顯示「示意資料：數值由課程撰寫，用來說明原理，不是任何真實模型的輸出。」

## 11. 不在範圍

- **T4：真實模型呼叫**。沒有任何 API 呼叫、API 金鑰、Token 或後端；`prompt-lab`、`rag-explorer`、`tool-call-trace` 之後若要做，依架構文件先做預錄的模擬。
- 在瀏覽器載入真實的分詞器詞彙表或 embedding 模型。
- `attention-explorer`（LLM04、LLM22）、`cost-calculator`（LLM06、LLM23）、`prompt-lab`、`rag-explorer`、`eval-dashboard`、`guardrail-sim`、`pipeline-diagram`、`training-curves`，以及 GEN 島的 `diffusion-steps`、`latent-space`、`multimodal-pipeline`。資料模型已為它們留下空間：`LlmLessonContent` 以探索器種類分欄，新增種類不影響既有欄位；`token-explorer` 已有 LLM11 需要的 token 計數與費用，`embedding-space` 已有 LLM15、GEN08 需要的查詢與最近鄰。
- beam search、重複懲罰與停止序列（LLM07 會需要；取樣器的設定物件可以再加欄位）。

## 12. 批次計畫

課程編號即位置，依序連續發布；先修都要已發布。

| 批次 | 課程 | 能力 | 說明 |
|---|---|---|---|
| LLM-1 | LLM01 大型語言模型概觀 | `llm-explorer`（`sampling-explorer`） | 先修 AIF01（已發布）。以玩具模型示範「預測下一個 token」與逐步生成；藍圖練習型態是 analysis，用 `probability`、`greedy`、`generate` 與 `choice` 題 |
| LLM-1 | LLM02 Tokenization 斷詞 | `llm-explorer`（`token-explorer`） | 以有訓練語料的合併表示範 BPE、中文三個位元組、特殊 token、token ID 與費用估算（`tests/support/llm-fixture.ts` 是這一堂的形狀） |
| LLM-1 | LLM03 嵌入向量 | `llm-explorer`（`embedding-space`） | token embedding 與文件 embedding 兩個空間、餘弦相似度、最近的句子、2D 投影 |
| GEN-1 | GEN01 生成模型概觀 | `llm-explorer`（`sampling-explorer`） | 先修 AIF01。藍圖是 quiz-only：不附 Python；仍需至少一道探索練習（非程式課的規則不放寬），例如從錄好的分布取樣、比較 temperature |

只有 llm-explorer 的課沿用非程式課的最低數量：至少 3 個探索器（可以同種，例如三個不同的玩具模型或斷詞表）與至少 1 道探索練習。

LLM04–LLM09 的規格見 §15。LLM-0 當時到此為止：**LLM04 需要 DL18** 與 `attention-explorer`（兩者當時都還沒有；DL18 與這個探索器已由 DL-5 發布，深度學習島 25 堂在 DL-6d 全部完成），LLM05 需要 LLM04（它的交叉熵與困惑度函式已在本階段完成）。GEN02 需要 LLM01，可在 LLM-1 之後再評估。

發布 LLM-1（或 GEN-1）時：

- 把該島從 `PREPARED_ISLAND_IDS` 移到 `ISLAND_IDS`，加入單元；
- 用 `llmFromBlueprint` 登錄課程；
- 更新路由快照與已發布數；
- `tests/llm-capability.test.ts` 中「兩島只是預備島嶼」與「沒有任何已發布的課使用 llm-explorer」的斷言改為檢查已寫的課，`tests/python-capability.test.ts` 中「只有 AI 基礎島是 python-code」的斷言在第一堂 code-python 的 LLM 課發布時一起更新；
- 更新 `island-capabilities.json` 的狀態並重新產生進度文件。

## 13. 測試

| 檔案 | 內容 |
|---|---|
| `tests/llm-capability.test.ts` | BPE：UTF-8 與 CJK、詞彙表、編碼軌跡與解碼、名次最低者優先、一步合併所有出現、合併表錯誤、訓練的決定論與同分規則、費用、log-loss／交叉熵／困惑度；取樣：softmax 與 temperature、top-k、top-p、先 top-k 再 top-p、greedy、選取區間、Mulberry32 與獨立實作一致、以種子重現生成、最長上文；向量：內積、長度、餘弦、最近鄰、PCA 的手算例子與決定論、投影不良的拒絕；驗證：每一種不一致的資料、推不出的答案、會通過的常見錯誤、重複 id 都被抓到；學習者答案的比對；結構描述：能力與活動、`llmFromBlueprint`、完整範例課通過 `validateContent` 與 `publishProblems`、能力與內容的綁定、python-code 的配對規則；兩島仍是預備島嶼 |
| `tests/llm-explorer-dom.test.tsx` | jsdom：token 方塊與 ID、`Stepper` 與方向鍵逐步合併、輸入與範例文字、位元組顯示；機率長條隨 temperature、top-k、top-p 變化、greedy、逐步生成與種子、不合法的種子；散布圖的標題、相似度與座標表格、切換比較對象與內積；四種練習的檢查 |
| `tests/support/llm-fixture.ts` | 完整的 LLM02 形狀範例課 |

## 14. 改動的既有規則與測試

- `validateCurriculum` 的「python-code stands alone」改為只允許 `llm-explorer` 作為伴隨能力（§7）。`tests/python-capability.test.ts` 對這條規則的斷言以正規表示式比對開頭，不需修改，仍然成立；新增的配對斷言在 `tests/llm-capability.test.ts`。
- 沒有放寬或刪除任何既有測試。

## 15. LLM-2：LLM04–LLM09 的規格（2026-12-16，**coordinator 已核准**；PyTorch 一項等使用者）

> 這一節只有規格，沒有寫引擎或課文。課程總數、順序、先修與藍圖都不變。六堂課是 [PLAN-90](../governance/PLAN-90.md) 的段落 F。

### 15.1 結論

- 三個批次、每批兩堂：141（LLM04、LLM05）、142（LLM06、LLM07）、143（LLM08、LLM09）。
- **批次 141 不需要新引擎**。先寫 LLM05 與 LLM04 不依賴 PyTorch 的部分，見 §15.10。
- 後面四堂需要三個新探索器：規模與預算（LLM06）、進階解碼（LLM07）、提示與呼叫（LLM08、LLM09 共用）。
- 先修都有了：LLM01–LLM03、DL18、CN14 都已發布，其餘的先修是同一段的前一堂。
- 沒有任何一堂呼叫真實模型或付費 API。哪些數字是模擬的見 §15.7。

### 15.2 每堂課用什麼

| 課 | 藍圖的活動／練習 | 能力 | 現有的 | 還缺的 |
|---|---|---|---|---|
| LLM04 用 Transformer 做語言模型 | `attention-explorer`／code-python | `python-code`（`deep`）＋`ml-explorer` | 自注意力探索器（因果遮罩）、Transformer 區塊探索器（含輸出層與 softmax）、DL18 的計算 | 沒有。要把 LLM04 加進 `deep` 環境的課程清單 |
| LLM05 預訓練目標與資料 | `token-explorer`／calculation | `python-code`（標準函式庫）＋`llm-explorer` | 斷詞探索器的「每個 token 的機率、交叉熵與困惑度」 | 沒有 |
| LLM06 規模法則與運算預算 | `cost-calculator`／calculation | `ml-explorer` | 對數座標軸、嚴格數學、練習框 | **規模與預算**探索器 |
| LLM07 解碼策略與取樣 | `sampling-explorer`／simulation | `llm-explorer` | 取樣探索器（greedy、temperature、top-k、top-p） | **進階解碼**探索器：beam search、重複懲罰、停止序列 |
| LLM08 指令微調與聊天模型 | `prompt-lab`／analysis | `llm-explorer` | 斷詞探索器的特殊 token | **提示**探索器的 `template`、`compare`、`dataset` |
| LLM09 使用 LLM API | `prompt-lab`／code-python | `python-code`（標準函式庫）＋`llm-explorer` | 斷詞與費用的計算 | 同一個探索器的 `call`、`retry` |

`python-code` 一次只能搭配一種探索器能力，所以 LLM04 不放取樣探索器。「怎麼從機率挑一個 token」在 LLM01 已經教過，LLM07 再深入。

### 15.3 藍圖目標怎麼教

| 目標 | 怎麼教 |
|---|---|
| LLM04-1 從 token 到 logits | 區塊探索器一步一步走；PyTorch 程式印出每一站的形狀 |
| LLM04-2 因果遮罩 | 自注意力探索器切換遮罩；程式改掉後面的字，確認前面位置的 logits 不變，沒有遮罩時就會變 |
| LLM04-3 logits 變成機率 | 區塊探索器的最後兩步；一個手算練習 |
| LLM04-4 GPT 類與 BERT 類 | 表格比較結構與用途；程式用同一份小語料，一個猜下一個字，一個猜被蓋住的字 |
| LLM05-1 兩種訓練目標 | 程式從同一句話做出兩種題目：輸入、答案、哪些位置計分 |
| LLM05-2 交叉熵與困惑度 | 斷詞探索器的計分表；程式核對；手算練習 |
| LLM05-3 清理、去重、過濾 | 程式：整理文字、完全相同的去重、用字串片段的重疊找幾乎相同的，印出每一步剩幾份 |
| LLM05-4 資料污染 | 程式：找出考題有多少片段出現在訓練資料裡，比較去掉之前與之後 |
| LLM06-1 參數量、token 數、運算量 | `budget`：固定預算，選模型大小，能讀的 token 數跟著變 |
| LLM06-2 讀對數座標圖 | `curve`：同一條線用一般座標與對數座標看；扣掉下限之後才是直線 |
| LLM06-3 估算 FLOPs | 手算練習：訓練約 6 × 參數 × token，回答一個 token 約 2 × 參數 |
| LLM06-4 最划算的大小與推論成本 | `budget`：把要回答的 token 數算進同一份預算，看最佳大小往小的移 |
| LLM07-1 greedy、beam、取樣 | 進階解碼的 `beam`，再和取樣探索器的多個種子比較 |
| LLM07-2 temperature、top-k、top-p | 既有的取樣探索器 |
| LLM07-3 重複懲罰與停止條件 | 進階解碼的 `repeat` |
| LLM07-4 依任務選設定 | 分析題：抽取資料、客服、寫故事各用什麼 |
| LLM08-1 SFT | `template`：同一段對話，只有 assistant 的 token 計分；災難性遺忘用課文說明 |
| LLM08-2 聊天模板 | `template`：訊息 → 加上角色標記的文字 → token |
| LLM08-3 評估指令資料集 | `dataset`：重複、空白回答、任務種類是否偏在一類 |
| LLM08-4 基礎與指令模型的回應 | `compare`：同一個提示，兩份錄好的回應並排 |
| LLM09-1 送出與解析 | `call` 看請求與回應的 JSON；Python 組出請求並解析 |
| LLM09-2 參數 | `call`：改最大輸出數，看回應被切斷、結束原因改變、用量與費用改變 |
| LLM09-3 串流、速率限制、重試 | `retry` 的時間軸；Python 解析串流事件、實作等待與重試 |
| LLM09-4 保護金鑰 | Python 從環境變數讀取，缺少時停止，記錄裡遮住；分析題 |

### 15.4 引擎規格（MILESTONE-90 的 10 項）

#### A. 規模與預算（`scaling`，LLM06）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | LLM06。LLM23 之後可以評估重用 |
| 2 | 教學目標 | 損失隨規模下降，但越來越慢。預算固定時，模型太大會讀不夠資料，太小會學不進去。要回答很多問題時，划算的模型更小 |
| 3 | 資料契約 | 損失 = 下限 ＋ a ÷ 參數量^p ＋ b ÷ token 數^q。五個係數、可選的大小、token 數與預算都由課程指定。**每一張圖旁邊**都寫明係數是課程自訂的，不是任何真實模型的結果（不能只在開頭說一次） |
| 4 | 互動 | `curve`：沿參數量或 token 數看損失，切換一般／對數座標、要不要扣掉下限。`budget`：選預算與模型大小，看能讀多少 token、損失多少，以及所有大小的曲線與最低點；可加上「之後要回答多少 token」 |
| 5 | 評分與重設 | 查詢：某個大小與 token 數的損失、需要的運算量、預算買得到的 token 數、這份預算下最好的大小（只在列出的大小裡找，同分取小的）。「恢復預設設定」回到起點 |
| 6 | 驗證 | 係數為正、範圍合理；最好的大小不能落在清單的兩端，也不能和第二名幾乎同分；數字練習接受科學記號 |
| 7 | 手機與無障礙 | 每張圖都有表格；最低點用文字標出，不只靠顏色；320 px 與文字 200% 不水平溢出 |
| 8 | 載入 | 自己一個檔案，由既有的 `ml-entry` 動態載入 |
| 9 | 隔離 | `alone()`：出錯只影響這一塊 |
| 10 | 測試與驗收 | 引擎、DOM、`llm06-facts`、E2E；手算的小例子逐一比對 |

**不沿用 `case-analysis`**（PLAN-90 要求先評估）：它算的是金額與天數的固定小數，沒有 10 的 23 次方這種大小、次方與對數座標，也不能和其他探索器同時使用。為一堂課加這些，比新探索器更大。

#### B. 進階解碼（`decoder`，LLM07）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | LLM07 |
| 2 | 教學目標 | greedy 只看眼前一步；beam search 同時留幾句，能找到整句機率更高的，但不保證最高，也不代表更好看。重複懲罰與停止序列各解決一個問題，也各有副作用 |
| 3 | 資料契約 | 沿用取樣探索器的玩具模型（`ToyModel`），加上 beam 寬度清單、懲罰清單與停止序列 |
| 4 | 互動 | `beam`：一步一步看每一句的分數、留下誰、刪掉誰；寬度 1–4，寬度 1 就是 greedy；最後可以改用每個 token 的平均分數排名。`repeat`：逐步生成，看懲罰前後的分數、停在哪裡、為什麼停 |
| 5 | 評分與重設 | 查詢：某個寬度的第一名句子、它的機率、留下的句子、評估了幾次、加上懲罰後的機率、停止的原因。「恢復預設設定」回到起點 |
| 6 | 驗證 | 兩句分數差不到 10⁻⁹ 而又決定誰留下時，拒絕這份資料；每個設定都能在步數上限內結束 |
| 7 | 手機與無障礙 | beam 以清單與縮排呈現，不畫只能用看的樹狀圖；其餘同 A |
| 8 | 載入 | 見 §15.5 |
| 9 | 隔離 | 同 A |
| 10 | 測試與驗收 | 同 A；另用窮舉所有句子的獨立做法核對寬度夠大時的第一名，確認寬度 1 和既有的 greedy 逐步相同 |

規則：分數是 log 機率相加。重複懲罰採常見的除法做法：出現過的 token，分數大於 0 就除以懲罰值，小於 0 就乘，在 temperature 之前做。課文會說明另一種做法是直接減分，兩者的數值不能互換。停止序列比對的是接起來的文字，所以能跨 token；輸出不含停止序列。**`sampling.ts` 不改**，已發布的課結果不變。

#### C. 提示與呼叫（`prompt-lab`，LLM08、LLM09）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | LLM08、LLM09。LLM10、LLM12、AG02 在 90% 之後再評估，這次不先做它們的需要 |
| 2 | 教學目標 | 聊天只是把訊息排成一段有記號的文字。API 回來的不只有文字，還有結束原因與用量；失敗有些該重試，有些不該 |
| 3 | 資料契約 | `template`：訊息、模板、斷詞表。`compare`：同一個提示與兩份寫好的回應。`dataset`：最多 16 筆指令資料。`call`：示意的模型、示意價格、錄好的回應。`retry`：伺服器每一次的回答（成功、429 與要等幾秒、500、逾時、400、401）、重試設定與種子 |
| 4 | 互動 | `template`：換模板、增減訊息，看 token 與哪些計分。`compare`：並排看兩份回應。`dataset`：依種類、重複、空白篩選，看各項統計。`call`：改模型、最大輸出數、要不要串流，看請求與回應。`retry`：改最多次數與等待方式，看時間軸 |
| 5 | 評分與重設 | 查詢：計分的 token 數、重複幾筆、某一類占多少、輸入與輸出的用量、費用、結束原因、第幾次成功、一共等多久。「恢復預設設定」回到起點 |
| 6 | 驗證 | 模板用到的角色標記都是斷詞表的特殊 token；錄好的回應斷詞後再解碼要還原；錄好的設定組合沒有缺漏，畫面不會出現「沒有這份回應」；時間一律用整數毫秒 |
| 7 | 手機與無障礙 | JSON 可捲動且能用鍵盤聚焦；串流有「一次顯示全部」，不逐字朗讀；時間軸有表格 |
| 8 | 載入 | 五個檢視分成兩個檔案，在 `llm-lazy.tsx` 各加一行，各課只載入自己用的 |
| 9 | 隔離 | 同 A |
| 10 | 測試與驗收 | 同 A；另檢查頁面沒有送出任何對外請求，整個流程沒有填寫金鑰的欄位 |

### 15.5 登錄與載入

- `llmFromBlueprint` 改成依課程對照表選能力與活動，做法和 `DL_SHAPES` 相同。已發布的課設定不變。
- `attention-explorer` 沿用，LLM04 加一列。LLM05、LLM07 的活動不變。
- `prompt-lab` 新增為 `llm-explorer` 的活動。
- LLM06 新增活動 `scaling-budget`，對照表註明藍圖是 `cost-calculator`，做法和 DL24 的 `inference-queue` 相同。**不登錄 `cost-calculator`**：OPS16、AG23、LLM23 也用這個名稱，要的是另一種計算；MIS 當時也是這樣決定。
- **LLM-LAZY**（批次 141 之前的 +0 PR）：`llm-explorer.tsx` 原本是**每一頁課程都會一起下載**的程式，用到它的只有 6 堂（LLM01–LLM03、GEN01、GEN02、GEN08）。現在由 `llm-lazy.tsx` 在用到的課才載入，`tests/llm-lazy.test.ts` 會擋下直接引入。頁面的 HTML 照樣包含完整的探索器，所以還沒載入時課文與數字都看得到，只是欄位與按鈕還不能操作。
- **LLM-ENTRY**（LLM10 之前的 +0 PR）：`llm-lazy.tsx` 在每一頁課程，原本每種探索器一行，每加一種就讓每一頁變大。現在只有一行，載入 `llm-entry.tsx`，它直接帶著全部的語言模型探索器（不要在裡面再用 `dynamic()`：頁面不會先要求第二層的檔案，要多等一次來回）。新的探索器加在 `llm-entry.tsx`，載入說明與預留高度加在 `llm-lesson.tsx` 的 `LLM_NOTES`；`tests/llm-lazy.test.ts` 會檢查。
- 之後的語言模型探索器（B、C）各用一個檔案；規模與預算（A）由 `ml-entry` 載入。每一批都逐頁比對初始 JavaScript。
- 新的計算都用 `strict.ts` 的指數與對數，並納入禁用 `Math.exp`、`Math.log`、`Math.pow` 的掃描。既有的 `bpe.ts`、`sampling.ts` 使用 `Math` 的函數，只在顯示時四捨五入，這次不改。

### 15.6 試驗

用一支暫時的程式試過，還不是正式引擎。

**規模與預算**（第一次試的係數：下限 1.8、a = b = 60、p = q = 0.25；大小從 10⁷ 到 10¹³，每 10 倍 20 格。正式使用的係數見 §15.12）：

| 訓練預算（FLOPs） | 最好的參數量 | 損失 | 大 10 倍 | 小 10 倍 |
|---|---|---|---|---|
| 10²¹ | 1.26 × 10¹⁰ | 2.156 | 2.215 | 2.218 |
| 10²² | 3.98 × 10¹⁰ | 2.067 | 2.111 | 2.113 |
| 10²³ | 1.26 × 10¹¹ | 2.000 | 2.034 | 2.035 |

| 預算 10²³，還要回答的 token | 最好的參數量 | 損失 |
|---|---|---|
| 0 | 1.26 × 10¹¹ | 2.000 |
| 10¹² | 2.51 × 10¹⁰ | 2.030 |
| 10¹³ | 3.98 × 10⁹ | 2.101 |

兩個重點都看得出來：最好的大小在中間；要回答得越多，最好的模型越小。這組係數的 token 數與參數量幾乎一樣多，寫課時要換成比較接近公開研究比例的係數，但課文與畫面都不能暗示那是某個真實模型。

**beam search**（24 個 token 的玩具模型）：

| 寬度 | 第一名 | 整句機率 | 評估次數 |
|---|---|---|---|
| 1（greedy） | 我想去海邊。 | 0.0360 | 5 |
| 2 | 今天天氣很好。 | 0.2462 | 9 |
| 3 | 今天天氣很好。 | 0.2462 | 12 |

**還沒試的**：LLM04 的小模型能不能在幾秒內練到結論穩定，要等 CI 的真正 PyTorch。課文只寫多個起點都成立的結論，印出的數字不依賴處理器。

### 15.7 哪些數字是模擬的

| 課 | 模擬的 | 真的算出來的 |
|---|---|---|
| LLM04 | 探索器的權重是手寫的小矩陣 | PyTorch 程式當場訓練並生成，由 CI 執行 |
| LLM05 | 「模型給每個 token 的機率」、語料、考題 | 交叉熵、困惑度、去重與重疊比例 |
| LLM06 | 損失公式的五個係數、預算、回答量 | 由公式算出的損失、運算量與最好的大小 |
| LLM07 | 玩具模型的分數 | beam search、懲罰、取樣與機率 |
| LLM08 | 兩份回應、指令資料集 | token、計分位置、各項統計 |
| LLM09 | 回應內容、串流的切法、錯誤順序、模型名稱、價格 | 用量、費用、等待時間；Python 的解析與重試 |

- 課文與畫面都寫「示意資料」。LLM08、LLM09 的回應寫明「**由課程撰寫，不是任何模型的輸出**」。
- LLM08 的資料集檢視與災難性遺忘只教**怎麼評估**，不寫成課程真的微調過模型。
- LLM09 使用虛構的服務網址（`example.com`）與中性的欄位名稱，課文提醒各家的名稱不同，要看自己用的文件。不寫任何供應商的價格，也不附沒有執行過的 SDK 程式。
- LLM09 的 Python 在同一個程式裡放一個假的伺服器，不連網、不真的等待，等待時間由程式記錄。金鑰一律是明顯的假值。除了環境變數，也要教兩件事：金鑰不能放進瀏覽器端的程式；外洩之後要撤銷並重發。

### 15.8 寫課時要先查證的說法

找不到第一手資料就不寫：規模法則論文的結論與適用範圍、「每個參數配多少 token」的說法後來怎麼被修正、運算量約 6 × 參數 × token 的前提、重複懲罰的原始定義、429 與 `Retry-After` 的規範、串流事件的格式。

### 15.9 批次、檢查與風險

| 批次 | 課 | 新引擎 | 主要風險 |
|---|---|---|---|
| 141（LLM-2a） | LLM04、LLM05 | 無 | 和 DL18 重複。DL18 教區塊，LLM04 教「怎麼拿它當語言模型」：錯開一格的答案、整段一起計分、逐字生成。困惑度在 GEN02 出現過，LLM05 仍從頭教，不假設讀過 |
| 142（LLM-2b） | LLM06、LLM07 | A、B | LLM06 被讀成真實模型的預測，所以畫面與課文都標示係數是自訂的 |
| 143（LLM-2c） | LLM08、LLM09 | C | 五個檢視，是最大的一批。太大就拆成兩個 PR，後一個用下一個批次號 |

- 每批照既有的完整清單檢查：型別、ESLint、課文數字測試、全部 Vitest、建置、必跑的 E2E、初始 JavaScript 逐頁對照、私有題庫掃描、合併後的正式站。
- LLM04 約增加 8 支 PyTorch 程式，由現有的四個檔自動分配。現在三組的整個工作是 138～202 秒；每批都看時間，超過 5 分鐘就再拆。
- 一次最多一個 PR 等待整合。

### 15.10 決定（coordinator，2026-12-16）

| # | 問題 | 決定 |
|---|---|---|
| 1 | LLM04 能不能用 CI 的 PyTorch？使用者的批准寫的是「只用來驗證**深度學習教材**的程式」 | **先用 NumPy**（`science` 環境）寫並發布：前向計算、遮罩、損失與生成，不示範訓練。PyTorch 訓練仍等使用者本人同意，同意才另開 +0 的 PR；`deep` 的課程清單不變 |
| 2 | LLM06 用新活動名稱 `scaling-budget`，不登錄 `cost-calculator` | 同意 |
| 3 | `prompt-lab` 歸在 `llm-explorer` | 同意 |
| 4 | LLM05 加上 Python（藍圖是 calculation） | 同意 |
| 5 | 批次 141 先開工 | 同意：先寫 LLM05，以及 LLM04 不依賴 PyTorch 的部分（探索器、手算練習、因果遮罩、GPT 類與 BERT 類的比較、測驗） |
| 6 | 既有的語言模型探索器改成用到才載入 | 同意，另開 +0 的 PR，排在批次 141 之前（LLM-LAZY，見 §15.5） |

### 15.11 LLM-2a 實際做了什麼（批次 141，2026-12-16）

- LLM05 依 §15.2、§15.3 完成。兩堂都沒有新引擎，也沒有改共用元件。
- LLM04 的登錄是 `LLM_ON_ML`：`ml-explorer` 加 `python-code`，使用 `science` 環境（NumPy），不是 `deep`。
- **權重**：程式、自注意力探索器與區塊探索器用同一組手寫的示意權重，「喝」的注意力、分數與機率三處對得上（`tests/llm04-facts.test.ts`）。輸出層是先配合想要的機率算出來，再四捨五入到一位小數。課文寫明不是訓練出來的，生成的句子不代表模型的能力；訓練連回 DL18 與 DL20。
- **因果遮罩的反例**：同一支程式拿掉遮罩再換掉最後一個 token，四個位置的 logits 全部改變；有遮罩時只有最後一個改變。
- **LLM04-4 和 §15.3 不同**：不用程式訓練兩種模型，改比較同一句話的輸入、答案、遮罩與計分的位置，再用 20 張課程編的點單數張數，課文寫明是計數。
- **少了什麼**：藍圖的四個教學目標都有教。少的是 §15.3 原本想示範的「用同一份語料訓練兩種模型，看學出來的差別」。

### 15.12 LLM-2b 實際做了什麼（批次 142，2026-12-16）

- **核准的係數**：下限 2、a = 400、b = 1200、p = q = 0.35；大小 10⁸ 到 7 × 10¹²。預算 10²³、不回答時，最好的大小是 3 × 10¹⁰，讀 5.56 × 10¹¹ 個 token。
- **coordinator 的四個條件**：
  1. 前兩名的損失差不到 0.001 的組合，不拿來問「哪個最好」：`budgetQueryValue` 直接丟出錯誤，登錄檢查會擋下。畫面寫「最低點附近很平，幾乎一樣好」。
  2. 最好的點約是每個參數 18.5 個 token，課文寫明是自訂係數的結果，不能當成佐證。
  3. 預算那張圖旁邊寫明：同一筆運算量同時付訓練和回答；2 × 參數 × token 是粗估，沒有算注意力、記憶體與批次。
  4. 不夠的大小在表格寫「預算不夠」，圖上不畫點；全部不夠時有說明文字。
- **檔案**：`scaling.ts`（公式）、`budget.ts`（探索器的契約、查詢與檢查）、`scaling-explorer.tsx`；`decoder.ts`、`decoder-explorer.tsx`。解碼探索器自己一個檔案，只有顯示它的課會下載（`e2e/terminal-files.spec.ts`）。
- **和 §15.4 不同的地方**：只有一種選項的選單不顯示；`llm-explorer.tsx` 裡四個一行的小函式搬到 `llm-words.ts`，兩個探索器共用，行為沒有改。
- **查證過的論文**：Kaplan 等（2020，6 × 參數 × token）、Hoffmann 等（2022，參數與 token 一起增加）、Besiroglu 等（2024，Hoffmann 其中一種估計方法有問題）、Sardana 等（2023，把回答的成本算進去）、Keskar 等（2019，重複懲罰）、Holtzman 等（2019，一直選最可能的字會平淡、重複）、Wu 等（2016，長度修正）。

### 15.13 LLM-2c 實際做了什麼（批次 143，2026-12-16）

- **和 §15.4 C 不同的地方**（coordinator 已同意）：`call` 沒有 temperature 選單，因為只有一份錄好的回應；不另錄每種上限的回應，而是把同一份依 token 切斷，會把一個字切成兩半的上限直接拒絕；使用者在訊息裡打的標記一律當普通文字。
- **coordinator 的條件**：
  1. 畫面與課文都寫明模板是教學用的，真實模型各有自己的標記。把打字的標記當普通文字，只擋住「假冒標記」這一步；課文與畫面都寫明擋不住提示注入。
  2. 切斷時，文字、停止的原因、用量與費用由同一個函式算出。串流與一次收完，在每一種上限下，最後的文字、原因、用量與費用都相同，有測試比對。模型名稱與價格是示意的。
  3. 逾時不代表伺服器沒有處理，重送可能重複計費。次數用完時顯示最後一個錯誤。`Retry-After` 比自己算的久時用它。錯誤碼以官方文件為準，課文寫查閱日期 2026-12-16。
  4. 金鑰只放在伺服器端的環境變數，不放進前端、Git 或日誌。畫面沒有任何輸入欄位，測試確認操作所有按鈕都不送出請求。
  5. 每個既有課程頁多 673 bytes（未壓縮，實測）。延後載入的入口表評估過，這批不改；LLM10 加新探索器之前再評估。
- **檔案**：`prompt.ts`、`chat-explorer.tsx`（LLM08），`call.ts`、`call-explorer.tsx`（LLM09）；按鈕列 `Choice` 從解碼探索器搬到 `llm-choice.tsx`，三個探索器共用。
- **查證過的資料**：Ouyang 等（2022，SFT 約一萬三千筆提示；後面的階段混入預訓練資料減少退步）、Zhou 等（2023，1,000 筆資料；品質與種類比數量重要）、Kirkpatrick 等（2017，災難性遺忘）、Hugging Face 的 chat template 與 TRL 文件、RFC 6585 §4、RFC 9110 §9.2.2、MDN 的狀態碼與 `Retry-After`、WHATWG HTML §9.2。
