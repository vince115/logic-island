# 大型語言模型島（Large Language Models Island）

> 2026-11-22 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `llmFromBlueprint` 讀入。

教學方式是 LLM-0 的 `llm-explorer` 能力（[LLM0_LANGUAGE_MODEL_CAPABILITY](LLM0_LANGUAGE_MODEL_CAPABILITY.md)）：斷詞、取樣與 embedding 三種探索器，資料都是標示為「示意資料」的小型資料，不呼叫任何真實模型；練習的答案由探索器的資料算出並逐一驗證，常見的錯誤答案也必須被拒絕。

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 探索器 | 內容 | 狀態 |
|---|---|---|---|---|---|---|---|
| LLM01 | 大型語言模型概觀<br>`llm-overview` | 入門 | 45 分 | AIF01 | 3 個取樣探索器（早餐句子、逐 token 生成的故事、會產生幻覺的首都問題） | 6 段、6 個練習（temperature 下的機率、top-k 與 top-p 保留哪些 token、greedy 的接續、固定 seed 的取樣、幻覺與 top-p）、8 題 | **完整 v1.0.0** |
| LLM02 | Tokenization 斷詞<br>`tokenization` | 入門 | 50 分 | LLM01 | 4 個斷詞探索器（英文語料訓練的合併規則、同一張表斷中文、中文語料、程式碼） | 6 段、8 個練習（token 與開頭的空白、中文字的位元組、下一條訓練出的規則、token 數、token ID 與特殊 token、中英文與程式碼的 token 數、費用）、8 題 | **完整 v1.0.0** |
| LLM03 | 嵌入向量<br>`embeddings` | 中級 | 50 分 | LLM02 | 3 個 embedding 探索器（token embedding 表、句子搜尋、內積與餘弦的差異） | 6 段、6 個練習（餘弦相似度、最近的 token、前三名、句子搜尋、讀投影座標、長向量的內積與餘弦）、8 題 | **完整 v1.0.0** |
| LLM04 | 用 Transformer 做語言模型<br>`transformer-language-models` | 中級 | 60 分 | LLM03、DL18 | 1 個 Transformer 區塊探索器（猜下一個詞）、2 個自注意力探索器（因果遮罩、被蓋住的詞看得到誰） | 6 段、4 個 NumPy 範例、2 題程式練習（切成訓練的題目、從 logits 算損失）、3 個練習（手算機率與損失、讀小模型、GPT 類或 BERT 類）、8 題 | **完整 v1.0.0** |
| LLM05 | 預訓練目標與資料<br>`pretraining-objectives` | 中級 | 60 分 | LLM04 | 1 個斷詞探索器（三句話每個 token 的機率、交叉熵與困惑度） | 4 段、4 個 Python 範例（標準函式庫）、2 題程式練習（去重、找出看過的考題）、3 個練習（交叉熵、意外的 token、位元與 nat）、8 題 | **完整 v1.0.0** |
| LLM06 | 規模法則與運算預算<br>`scaling-laws` | 進階 | 50 分 | LLM05 | 4 個規模與預算探索器（損失隨規模下降、三個學校的預算、加上回答的運算量、另一份預算） | 5 段、4 個練習（算運算量、先留下回答的份、回答量改變大小跟著變、粗估夠不夠回答）、7 題 | **完整 v1.0.0** |
| LLM07 | 解碼策略與取樣<br>`decoding-strategies` | 中級 | 55 分 | LLM02 | 2 個 beam search 探索器、2 個取樣探索器、3 個重複懲罰與停止的探索器 | 6 段、5 個練習（兩種寬度差多少、換一種排名、同一個 top-p 兩種題目、懲罰之後誰比較高、為什麼停下來）、7 題 | **完整 v1.0.0** |

## 單元

| 單元 | 課程 |
|---|---|
| 語言模型如何讀寫文字 | LLM01–LLM03 |
| 語言模型的結構與預訓練 | LLM04–LLM05 |
| 規模、預算與解碼 | LLM06–LLM07 |

## 後續批次

LLM04–LLM09 分三批製作，規格見 [LLM0 §15](LLM0_LANGUAGE_MODEL_CAPABILITY.md)（已核准）。LLM-2a（批次 141）是 LLM04 與 LLM05，LLM-2b（批次 142）是 LLM06 與 LLM07；接著是 LLM08、LLM09。

LLM06 的損失公式與五個係數由課程自訂，每一張圖旁邊都寫明不是任何真實模型的結果；差距看不出來的兩個大小不拿來問「哪個最好」。LLM07 的機率與 logit 也是示意資料。

LLM04 的小模型用課程手寫的權重，課文與畫面都寫明沒有訓練過。程式只用 NumPy，示範前向計算、因果遮罩、損失與逐 token 生成；PyTorch 的訓練示範要使用者本人同意，同意才另開 +0 的 PR（§15.10 第 1 項）。GPT 類與 BERT 類比較遮罩、題目的排法與課程編的點單張數，不用看起來像訓練結果的機率。LLM05 的機率、文件與考題都是課程撰寫的示意資料。

課程狀態與 3D 地景分離：大型語言模型島的 `mapState` 仍是 `'planned'`。
