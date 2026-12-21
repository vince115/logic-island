# 生成式 AI 島（Generative AI Island）

> 2026-11-23 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `llmFromBlueprint`（GEN01–GEN02）與 `genFromBlueprint`（GEN03 起用生成引擎的課）讀入。

GEN01–GEN02 的教學方式是 LLM-0 的 `llm-explorer` 能力（[LLM0_LANGUAGE_MODEL_CAPABILITY](LLM0_LANGUAGE_MODEL_CAPABILITY.md)），藍圖練習為 code-python 的課再加上 `python-code`（Python 標準庫、固定 seed 的範例與有測資的練習，[AIF0_PYTHON_CAPABILITY](AIF0_PYTHON_CAPABILITY.md)）。探索器的資料一律是示意資料，不呼叫任何真實模型。

GEN03–GEN05 用 `ml-explorer` 能力的三種生成探索器（[GEN2_GENERATIVE_ENGINES](GEN2_GENERATIVE_ENGINES.md)）：潛在空間、兩個網路的對抗、擴散。自編碼器、VAE 與 GAN 用固定的種子在瀏覽器裡當場訓練；擴散不訓練網路，範例只有幾個，最好的猜測直接算出來。每個探索器上方都寫明這是示意模型，不是真正的圖像、聲音或影片模型的輸出。

GEN06 用新的引擎階段 ENG-GEN3（`flow.ts`）：可逆的一維轉換與精確密度、flow matching 與 rectified flow；GEN07 沿用 GEN05 的擴散探索器，多了「同一個種子」的檢視。兩課都不訓練網路。GEN08 用 `llm-explorer` 的嵌入空間，圖片以文字描述代替，向量是課程手寫的示意資料；Python 用 NumPy 與 pandas（`science` 環境），由 CI 實際執行。

GEN13 用引擎階段 ENG-GEN5（`video.ts`）：每一格看前面幾格，用擴散的精確條件分布一格一格生成，或整段一起生成；成本用 GEN09 的管線探索器只做乘法。GEN14 的活動是 `multimodal-pipeline`，三個管線探索器（梅爾頻譜、音訊編解碼器的 token、串流的第一段）都只做乘法，不宣稱秒數；建議先修 LLM02 已發布，課文不需要它。GEN15 的活動是新的 `sequence-model`（ENG-GEN6，`sequence.ts` 的旋律探索器）：數出固定長度上下文之後各個音的次數，用溫度與種子抽樣，不訓練網路；頻譜那一半沿用 GEN05 的擴散探索器。聲音只在按下「播放這段」後由瀏覽器當場產生，音名一律寫出來。

GEN09–GEN12 用引擎階段 ENG-GEN4（`assemble.ts` 與 `generate.ts` 的 `guide`、`edit`）。GEN09、GEN11 的活動是 `multimodal-pipeline`：管線每一站的大小與執行次數（只做乘法，不宣稱時間）、交叉注意力、多個條件的權重；GEN10、GEN12 是 `diffusion-steps`。藍圖的 GEN09 要「比較預先生成的結果」：本站不連任何生圖服務，也不放生成的圖，課文改教怎麼用同一組種子公平比較，並用注意力探索器看改動提示詞的影響。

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
| GEN09 | 文字生成圖像：潛在擴散<br>`text-to-image-latent-diffusion` | 中級 | 50 分 | GEN07、GEN08 | 1 個管線探索器（一句提示詞走完整條管線）、2 個注意力探索器（畫面的每一塊在聽哪個詞、顏色會不會配錯） | 6 段、3 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN10 | 條件生成與 Classifier-Free Guidance<br>`classifier-free-guidance` | 中級 | 45 分 | GEN09 | 3 個引導探索器（從 A 出發，往 B 推多遠、引導強度的取捨、負面提示往反方向推） | 7 段、3 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN11 | ControlNet 與結構控制<br>`controlnet-and-adapters` | 高級 | 50 分 | GEN10 | 1 個管線探索器（多了一條控制分支）、2 個控制探索器（姿勢圖與風格各給多少力、兩個條件互相矛盾） | 7 段、3 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN12 | 圖像編輯與修補<br>`image-editing-and-inpainting` | 中級 | 45 分 | GEN10 | 3 個編輯探索器（加多少雜訊，就放掉多少原圖、保留一部分重畫其他部分、一次往外擴多少） | 7 段、3 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN13 | 影片生成<br>`video-generation` | 高級 | 50 分 | GEN09 | 2 個影片探索器（一個不動的鏡頭，也會閃、一盞燈往哪裡走）、1 個管線探索器（影片越長，注意力越貴） | 6 段、3 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN14 | 語音合成 TTS<br>`speech-synthesis-tts` | 中級 | 50 分 | GEN02 | 3 個管線探索器（一句話走過三站、聲音變成幾個 token、開口之前要算多少） | 6 段、3 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN15 | 音樂與音訊生成<br>`music-and-audio-generation` | 高級 | 55 分 | GEN05、GEN14 | 2 個旋律探索器（一次接一個音、給一個條件，或給開頭）、1 個擴散探索器（一次畫出整張頻譜） | 6 段、3 個互動練習、6 題；沒有 Python | **完整 v1.0.0** |
| GEN16 | 視覺語言模型<br>`vision-language-models` | 中級 | 55 分 | GEN08、LLM10 | 1 個管線探索器（圖像走過四站）、1 個圖像 token 探索器（一張圖用掉幾個 token） | 5 段、3 支 Python 範例（估算圖像 token、把圖放進請求、存進帳本之前的檢查；只用標準函式庫，不連線）、2 題程式練習、3 個互動練習、6 題 | **完整 v1.0.0** |
| GEN17 | 生成結果評估<br>`evaluating-generative-outputs` | 進階 | 55 分 | GEN09、LLM20（建議 GEN16） | 分布距離探索器（GE12）、評分探索器與模型評審探索器（`eval-dashboard`，沿用 LLM20 的引擎） | 4 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| GEN18 | 生成式創作工作流程<br>`creative-generative-workflows` | 中級 | 55 分 | GEN12、GEN16（建議 GEN11） | 管線探索器（`pipeline-diagram`，devops-explorer 的 D7） | 4 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| GEN19 | 著作權、倫理與浮水印<br>`generative-copyright-and-watermarking` | 中級 | 50 分 | GEN01、AIF19（建議 GEN14） | 沒有探索器；情境練習（`case-analysis`，藍圖寫 `case-study-board`） | 4 個情境練習（分類、排序、矩陣）、8 題；**法律內容待專業人士審閱** | **完整 v1.0.0** |
| GEN20 | 生成式 AI 島綜合專題<br>`generative-ai-capstone` | 進階 | 75 分 | GEN17、GEN18、GEN19（建議 GEN11、GEN14） | 七個階段（`challenge-stages`），3 個管線探索器（devops-explorer 的 D7，同 GEN18） | 5 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |

GEN16 的建議先修 LLM12 已發布（批次 152）；課文不需要它。

## 單元

| 單元 | 課程 |
|---|---|
| 生成模型與自回歸生成 | GEN01–GEN02 |
| 潛在空間、對抗與擴散 | GEN03–GEN05 |
| 流模型、取樣與圖文對齊 | GEN06–GEN08 |
| 文字生圖、控制與編輯 | GEN09–GEN12 |
| 影片、語音與音訊 | GEN13–GEN15 |
| 看圖回答的模型 | GEN16 |
| 評估、流程與責任 | GEN17–GEN19 |
| 綜合專題 | GEN20 |

## 後續批次

GEN01–GEN20 全部撰寫完成。GEN18 用 devops-explorer 的 D7 管線、GEN19 用 `case-analysis`（`lessons.ts` 的 `genElsewhere`）；GEN19 的法律內容是依官方說明整理的教學摘要，**待專業人士審閱**。GEN20（專題）也用 D7 管線，規格在 [AG0_AGENT_CAPABILITY](AG0_AGENT_CAPABILITY.md)。

課程狀態與 3D 地景分離：生成式 AI 島的 `mapState` 仍是 `'planned'`。
