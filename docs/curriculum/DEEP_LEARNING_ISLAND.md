# 深度學習島（Deep Learning Island）

> 2026-12-14 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `dlFromBlueprint` 讀入；逐課的活動與是否附 Python 列在 `DL_SHAPES`，沒有列出的課一律拒絕。25 堂的階段規劃在 [DL0_DEEP_LEARNING_CAPABILITY](DL0_DEEP_LEARNING_CAPABILITY.md)。

互動部分沿用 `ml-explorer` 能力，加上三種探索器（[DL1A_NETWORK_SURFACE_ENGINE](DL1A_NETWORK_SURFACE_ENGINE.md)）：網路、激活函數與損失、損失曲面。權重由課程給定，或由學習者親手調；每個數字都由瀏覽器當場算出，沒有預先存好的訓練結果。

## 頁面上的四種內容

| 種類 | 目前在哪裡 |
|---|---|
| 瀏覽器即時互動 | 三種探索器與全部練習（DL01–DL03） |
| 經 CI 驗證的 Python／PyTorch | 還沒有。DL01–DL03 的藍圖都不含程式；引擎本身在 CI 與 NumPy、SciPy 對照 |
| 學習者在自己電腦執行的實作 | 還沒有 |
| 未來需要 GPU 的進階內容 | 還沒有 |

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 互動實驗 | 內容 | 狀態 |
|---|---|---|---|---|---|---|---|
| DL01 | 神經網路基礎<br>`neural-network-basics` | 入門 | 60 分 | ML09 | 3 個探索器（親手調一個神經元、一個神經元和三個神經元、山頂咖啡店的來客數） | 4 段、6 個互動練習（今天提早打烊嗎、樓梯燈調得出來嗎、兩個開關都往上、咖啡店的兩天、數參數、這個數字是誰決定的）、7 題；沒有 Python。權重怎麼學出來留給 DL03、DL05 | **完整 v1.0.0** |
| DL02 | 激活函數與損失函數<br>`activation-and-loss-functions` | 入門 | 60 分 | DL01 | 4 個探索器（四條曲線和它們的斜率、穿過很多層之後、三種動物的分數、哪一種損失拉得動） | 5 段、6 個互動練習（合併兩層、誰飽和了、八層之後、一張水母的照片、手算兩種損失、配哪一種輸出層）、7 題；沒有 Python | **完整 v1.0.0** |
| DL03 | 梯度下降<br>`gradient-descent` | 入門 | 60 分 | DL02 | 5 個探索器（腳下的斜率、六種學習率、長谷、兩個谷和一個馬鞍、一批 64 列／8 列／1 列） | 4 段、6 個互動練習（手算兩步、長谷裡的 0.2、落在哪一個谷、從馬鞍滑下來、更新幾次、看損失曲線開處方）、7 題；沒有 Python。Momentum、Adam 與學習率排程留給 DL11 | **完整 v1.0.0** |

## 單元

| 單元 | 課程 |
|---|---|
| 一個網路怎麼計算、怎麼變好 | DL01–DL03 |

其餘 22 堂在頁面上標示「規劃中」。DL04 起依 DL0 的階段撰寫；DL08（PyTorch）要等 CPU 版 PyTorch 的 CI 通過（[DL0B_PYTORCH_CI](DL0B_PYTORCH_CI.md)）。
