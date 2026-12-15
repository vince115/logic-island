# 深度學習島（Deep Learning Island）

> 2026-12-14 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `dlFromBlueprint` 讀入；逐課的活動與是否附 Python 列在 `DL_SHAPES`，沒有列出的課一律拒絕。25 堂的階段規劃在 [DL0_DEEP_LEARNING_CAPABILITY](DL0_DEEP_LEARNING_CAPABILITY.md)。

互動部分沿用 `ml-explorer` 能力，加上六種探索器：網路、激活函數與損失、損失曲面（[DL1A_NETWORK_SURFACE_ENGINE](DL1A_NETWORK_SURFACE_ENGINE.md)），計算圖、反向傳播、訓練（[DL2A_GRAPH_TRAINING_ENGINE](DL2A_GRAPH_TRAINING_ENGINE.md)）。DL01–DL05 的權重由課程給定，或由學習者親手調；DL06、DL07 的網路在瀏覽器裡用固定的種子真的訓練；每個數字都由瀏覽器當場算出，沒有預先存好的訓練結果。

## 頁面上的四種內容

| 種類 | 目前在哪裡 |
|---|---|
| 瀏覽器即時互動 | 七種探索器與全部互動練習（DL01–DL09、DL11、DL12） |
| 經 CI 驗證的 Python／PyTorch | DL06：4 個範例與 3 題練習，只用 NumPy 等現有套件，在 `ml-python` 工作執行。DL08：6 個 PyTorch 範例與 3 題練習，在 `dl-python` 工作用 CPU 版 PyTorch 執行（[DL0B_PYTORCH_CI](DL0B_PYTORCH_CI.md)）。DL09：6 個範例與 3 題練習，DL10：6 個範例與 4 題練習，DL12：6 個範例與 3 題練習，同樣在 `dl-python` 執行；頁面自己的訓練（含驗證損失、權重衰減、dropout 的前向與反向）和標準化也在那裡和 PyTorch 比對，DL11 的五種最佳化器與排程和 `torch.optim` 逐步比對。其他課的藍圖不含程式；引擎本身在 CI 與 NumPy、SciPy 對照 |
| 學習者在自己電腦執行的實作 | DL06 的 matplotlib 損失曲線（只有說明）；DL08–DL10、DL12 的程式練習 |
| 需要 GPU 的內容 | DL08 最後一節說明怎麼搬到 GPU：只有說明，頁面寫明沒有執行過 |

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 互動實驗 | 內容 | 狀態 |
|---|---|---|---|---|---|---|---|
| DL01 | 神經網路基礎<br>`neural-network-basics` | 入門 | 60 分 | ML09 | 3 個探索器（親手調一個神經元、一個神經元和三個神經元、山頂咖啡店的來客數） | 4 段、6 個互動練習（今天提早打烊嗎、樓梯燈調得出來嗎、兩個開關都往上、咖啡店的兩天、數參數、這個數字是誰決定的）、7 題；沒有 Python。權重怎麼學出來留給 DL03、DL05 | **完整 v1.0.0** |
| DL02 | 激活函數與損失函數<br>`activation-and-loss-functions` | 入門 | 60 分 | DL01 | 4 個探索器（四條曲線和它們的斜率、穿過很多層之後、三種動物的分數、哪一種損失拉得動） | 5 段、6 個互動練習（合併兩層、誰飽和了、八層之後、一張水母的照片、手算兩種損失、配哪一種輸出層）、7 題；沒有 Python | **完整 v1.0.0** |
| DL03 | 梯度下降<br>`gradient-descent` | 入門 | 60 分 | DL02 | 5 個探索器（腳下的斜率、六種學習率、長谷、兩個谷和一個馬鞍、一批 64 列／8 列／1 列） | 4 段、6 個互動練習（手算兩步、長谷裡的 0.2、落在哪一個谷、從馬鞍滑下來、更新幾次、看損失曲線開處方）、7 題；沒有 Python。Momentum、Adam 與學習率排程留給 DL11 | **完整 v1.0.0** |
| DL04 | 計算圖與連鎖律<br>`computational-graphs` | 中級 | 60 分 | DL03 | 4 個探索器（咖啡店的利潤，一步一步算、從最後一個節點往回走、同一張圖，兩個方向、用差分檢查每一個梯度） | 5 段、5 個互動練習、7 題；沒有 Python | **完整 v1.0.0** |
| DL05 | 反向傳播<br>`backpropagation` | 中級 | 60 分 | DL04 | 4 個探索器（取書機器人，四步走一遍、數一數乘法、會不會遲到：檢查每一個梯度、一步一步更新 9 個數字） | 6 段、5 個互動練習、7 題；沒有 Python | **完整 v1.0.0** |
| DL06 | 從零實作多層感知器<br>`mlp-from-scratch` | 中級 | 90 分 | DL05、ML02 | 2 個探索器（在頁面上訓練樓梯燈、這個人在哪一條步道上） | 5 段、4 個 NumPy 範例、3 題程式練習（從分數直接算交叉熵、走一步、用文字畫損失曲線）、2 個互動練習、7 題。matplotlib 只在提示框提到，不執行 | **完整 v1.0.0** |
| DL07 | 權重初始化與梯度消失<br>`weight-initialization` | 中級 | 60 分 | DL06 | 4 個探索器（四個神經元，會不會變得不一樣、每一層收到多少梯度、三種起點，同樣的資料、把太長的梯度縮短） | 5 段、5 個互動練習、7 題；沒有 Python。Batch Normalization 與殘差連接留給 DL12、DL14 | **完整 v1.0.0** |
| DL08 | PyTorch 入門<br>`pytorch-basics` | 中級 | 90 分 | DL05、ML02 | 4 個探索器（一筆讀數：前向一趟，往回一趟、兩條路，兩份梯度加起來、取書機器人的 9 個平均梯度、多了一趟：三趟的平均） | 7 段、6 個 PyTorch 範例、3 題程式練習（每支浮標加自己的校正值、讓 autograd 算梯度、校正一支溫度計）、3 個互動練習、7 題。範例重現 DL05 的 9 個梯度與 DL06 的損失。`nn.Module`、最佳化器與 DataLoader 留給 DL09、DL10 | **完整 v1.0.0** |
| DL09 | PyTorch 模型與訓練迴圈<br>`pytorch-training-loop` | 中級 | 90 分 | DL08 | 3 個探索器（120 件全部拿來訓練、80 件訓練 40 件驗證、只有 30 件可以訓練），後兩個有驗證損失 | 7 段、6 個 PyTorch 範例、3 題程式練習（照大小建立模型、分批驗證、留下驗證最好的權重）、3 個互動練習、7 題。DataLoader 留給 DL10，最佳化器的比較留給 DL11 | **完整 v1.0.0** |
| DL10 | PyTorch 資料集與 DataLoader<br>`pytorch-datasets-and-dataloaders` | 中級 | 80 分 | DL09 | 沒有探索器（這座島唯一的例外，`DL_PROGRAMS_ONLY`） | 6 段、6 個 PyTorch 範例、4 題程式練習（一批一批拿、只用訓練資料正規化、檢查別人的切分、補齊長短不一的資料）、7 題。不裝 torchvision；多個工作程序只有說明，寫明沒有執行過 | **完整 v1.0.0** |
| DL11 | 最佳化器：SGD、Momentum 與 Adam<br>`deep-learning-optimizers` | 中級 | 65 分 | DL09 | 4 個探索器（四種走法，同一條谷、Adam 的兩個平均、固定、暖身與餘弦下降、鬆脫的旋鈕） | 7 段、3 個互動練習（第一步走多遠、這一步的學習率是多少、L2 還是解耦）、7 題；沒有 Python。公式在 `dl-python` 和 `torch.optim` 逐步比對 | **完整 v1.0.0** |
| DL12 | 深度學習正則化：Dropout 與 Batch Norm<br>`deep-learning-regularization` | 中級 | 75 分 | DL11 | 4 個探索器（權重衰減：換 λ、Dropout：換關掉的比例、提早停止：換耐心、同一張表，兩個方向） | 7 段、6 個 PyTorch 範例、3 題程式練習（自己寫 dropout、沿著欄還是沿著列、提早停止的小幫手）、2 個互動練習（手算兩種標準化、耐心的代價）、7 題。dropout 每次關掉誰是隨機的，範例只印不隨亂數改變的性質 | **完整 v1.0.0** |

## 單元

| 單元 | 課程 |
|---|---|
| 一個網路怎麼計算、怎麼變好 | DL01–DL03 |
| 梯度從哪裡來，網路怎麼練 | DL04–DL07 |
| 用 PyTorch 做一樣的事 | DL08–DL10 |
| 讓訓練又快又穩 | DL11、DL12 |

其餘的課在頁面上標示「規劃中」。
