# 生成式 AI 島（Generative AI Island）

> 2026-11-23 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `llmFromBlueprint`（GEN01–GEN02）與 `genFromBlueprint`（GEN03 起用生成引擎的課）讀入。

GEN01–GEN02 的教學方式是 LLM-0 的 `llm-explorer` 能力（[LLM0_LANGUAGE_MODEL_CAPABILITY](LLM0_LANGUAGE_MODEL_CAPABILITY.md)），藍圖練習為 code-python 的課再加上 `python-code`（Python 標準庫、固定 seed 的範例與有測資的練習，[AIF0_PYTHON_CAPABILITY](AIF0_PYTHON_CAPABILITY.md)）。探索器的資料一律是示意資料，不呼叫任何真實模型。

GEN03–GEN05 用 `ml-explorer` 能力的三種生成探索器（[GEN2_GENERATIVE_ENGINES](GEN2_GENERATIVE_ENGINES.md)）：潛在空間、兩個網路的對抗、擴散。自編碼器、VAE 與 GAN 用固定的種子在瀏覽器裡當場訓練；擴散不訓練網路，範例只有幾個，最好的猜測直接算出來。每個探索器上方都寫明這是示意模型，不是真正的圖像、聲音或影片模型的輸出。

GEN06 用新的引擎階段 ENG-GEN3（`flow.ts`）：可逆的一維轉換與精確密度、flow matching 與 rectified flow；GEN07 沿用 GEN05 的擴散探索器，多了「同一個種子」的檢視。兩課都不訓練網路。GEN08 用 `llm-explorer` 的嵌入空間，圖片以文字描述代替，向量是課程手寫的示意資料；Python 用 NumPy 與 pandas（`science` 環境），由 CI 實際執行。

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 探索器與程式 | 內容 | 狀態 |
|---|---|---|---|---|---|---|---|
| GEN01 | 生成模型概觀<br>`generative-models-overview` | 入門 | 45 分 | AIF01 | 3 個取樣探索器（玩具旋律、地形圖塊、圖說的最後一個字） | 6 段、3 個練習（一段樣本與其中兩步的機率、temperature 與 top-k、不同 seed 與 greedy）、8 題 | **完整 v1.0.0** |
| GEN02 | 自回歸生成模型<br>`autoregressive-generative-models` | 入門 | 55 分 | GEN01、LLM01 | 3 個取樣探索器＋ 6 個 Python 範例 | 6 段、4 個 Python 練習（字元取樣器、序列的 log 機率、temperature／top-k／top-p、偵測重複的 greedy）與 2 個探索練習、8 題 | **完整 v1.0.0** |
| GEN03 | 自編碼器與 VAE<br>`autoencoders-and-vaes` | 中級 | 50 分 | GEN01、DL01 | 4 個潛在空間探索器（25 盞燈，只傳 2 個數字、範例住在潛在空間的哪裡、重建與 KL 的拉鋸、在兩張圖案之間走七步） | 6 段、4 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN04 | GAN 生成對抗網路<br>`generative-adversarial-networks` | 中級 | 50 分 | GEN01、DL03 | 3 個對抗探索器（兩個網路比賽做橘子、三種學習率，三種結果、指定要小顆還是大顆） | 7 段、4 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN05 | 擴散模型<br>`diffusion-models` | 中級 | 50 分 | GEN01 | 4 個擴散探索器（加到第幾級就認不出來、看著雪花，猜原圖、從雪花走回一張圖、三座島，要走幾步才上岸） | 6 段、4 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN06 | 流模型與 Flow Matching<br>`flow-models-and-flow-matching` | 高級 | 55 分 | GEN05 | 1 個可逆轉換探索器（三層可逆的轉換）、2 個流探索器（12 條直線會不會打架、四種走法誰的路最直） | 7 段、4 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN07 | 擴散取樣器與排程<br>`diffusion-samplers-and-schedulers` | 中級 | 45 分 | GEN05 | 3 個擴散探索器（同一個起點兩種走法、換了步數還是同一座島嗎、步數排程與距離） | 7 段、3 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN08 | CLIP 與圖文對齊<br>`clip-image-text-alignment` | 中級 | 60 分 | GEN01、LLM03 | 2 個嵌入空間探索器（六張圖片四個標籤、用一句話找圖片）＋ 3 個 NumPy 範例 | 7 段、2 個 Python 練習（會說「不確定」的零樣本分類、分組看正確率）與 3 個探索練習、6 題 | **完整 v1.0.0** |

藍圖建議但尚未發布的 DL08（GEN03–GEN05）與 DL18（GEN08），各課都不需要；課文沒有假設學過，也沒有連過去。

## 單元

| 單元 | 課程 |
|---|---|
| 生成模型與自回歸生成 | GEN01–GEN02 |
| 潛在空間、對抗與擴散 | GEN03–GEN05 |
| 流模型、取樣與圖文對齊 | GEN06–GEN08 |

## 後續批次

已排定兩批：GEN09–GEN12（批次 119）、GEN13–GEN15（批次 120）。擴散的共用介面已經替 GEN10、GEN12、GEN13 留好（起點、引導、保留區域、取樣步數），見引擎規格。

課程狀態與 3D 地景分離：生成式 AI 島的 `mapState` 仍是 `'planned'`。
