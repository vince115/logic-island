# 機器學習島（Machine Learning Island）

> 2026-12-11 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `mlFromBlueprint` 讀入；逐課的活動與是否附 Python 列在 `ML_SHAPES`，沒有列出的課一律拒絕。25 堂的階段規劃在 [ML0_MACHINE_LEARNING_CAPABILITY](ML0_MACHINE_LEARNING_CAPABILITY.md)。

教學分三個層級（D-09）：Level 1 互動視覺化、Level 2 演算法與實驗、Level 3 Python 實務。互動部分是 `ml-explorer` 能力（[ML1A_DATA_EXPLORER](ML1A_DATA_EXPLORER.md)、[ML2A_REGRESSION_EXPLORER](ML2A_REGRESSION_EXPLORER.md)、[ML3A_CLASSIFICATION_EXPLORER](ML3A_CLASSIFICATION_EXPLORER.md)、[ML4A_TREE_EXPLORER](ML4A_TREE_EXPLORER.md)、[ML5A_SVM_EXPLORER](ML5A_SVM_EXPLORER.md)）：資料都是標示為「示意資料」的小型資料，統計量、切分、補值、縮放與分數都在瀏覽器裡當場算出，沒有預先寫死的訓練結果；練習的答案由同一份資料算出並逐一驗證，常見的錯誤答案也必須被拒絕。

附 Python 的課同時用 `python-code`，執行環境是 `science`（[ML1B_SCIENTIFIC_PYTHON](ML1B_SCIENTIFIC_PYTHON.md)）：CI 以鎖定版本的 NumPy、pandas、scikit-learn 實際執行每一段程式，核對輸出、數值、形狀與模型行為。**網站本身不執行 Python**，頁面會說明程式要在學習者自己的電腦上執行。

## 頁面上的四種內容

| 標示 | 在哪裡 |
|---|---|
| 瀏覽器內可直接操作的互動實驗 | 資料探索器（ML01–ML04）、迴歸探索器（ML05–ML07）、分類與單純貝氏探索器（ML08–ML10）、決策樹與集成探索器（ML11–ML13）、間隔探索器（ML14）與它們的練習 |
| Python 教材範例 | 課文裡的程式與輸出（ML02–ML05、ML07–ML10、ML12–ML14） |
| 經 CI 實際執行驗證的 Python 程式碼 | 同一批範例與練習的參考解答（ML02–ML05、ML07–ML10、ML12–ML14） |
| 學習者需在本機 Python 環境執行的實務練習 | 程式練習（ML02–ML05、ML07–ML10、ML12–ML14），頁面不評分 |

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 互動實驗 | 內容 | 狀態 |
|---|---|---|---|---|---|---|---|
| ML01 | 機器學習工作流程<br>`ml-workflow` | 入門 | 45 分 | AIF01 | 4 個探索器（七個需求的盤點表、書店的 150 天、24 位會員、切分與評分） | 6 段、4 個互動練習（該不該用機器學習、三種學習、切分後的列數、模型比基準好多少）、8 題；沒有 Python | **完整 v1.0.0** |
| ML02 | NumPy 與 pandas 資料處理<br>`numpy-and-pandas` | 入門 | 60 分 | ML01、F12 | 2 個探索器（四天的銷售紀錄、依種類或星期分組） | 6 段、6 個 Python 範例、3 個程式練習、4 個互動練習（預測 pandas 的答案、對照摘要統計、讀 groupby、能不能廣播）、8 題。效能比較的是呼叫次數與記憶體，不印執行時間 | **完整 v1.0.0** |
| ML03 | 探索式資料分析 EDA<br>`exploratory-data-analysis` | 入門 | 55 分 | ML02 | 3 個探索器（整張表與摘要、直方圖與箱型圖、散佈圖與分組比較） | 6 段、6 個 Python 範例、3 個程式練習、4 個互動練習（找出三個問題、描述一欄、相關與分組、發現或假設）、8 題 | **完整 v1.0.0** |
| ML04 | 資料前處理與資料切分<br>`data-preprocessing` | 入門 | 60 分 | ML03 | 3 個探索器（有空格的書單、縮放編碼與切分、洩漏前後的分數） | 6 段、6 個 Python 範例、3 個程式練習、4 個互動練習（手算補值與縮放、縮放的效果與選 k、洩漏前後的分數、有沒有洩漏）、8 題 | **完整 v1.0.0** |
| ML05 | 線性迴歸<br>`linear-regression` | 入門 | 60 分 | ML04 | 3 個探索器（親手調一條直線、梯度下降、二手書的售價模型） | 5 段、5 個 Python 範例、3 個程式練習、4 個互動練習（三條直線的 MSE、學習率與標準化、換一種切分讀模型、模型支持這句話嗎）、8 題 | **完整 v1.0.0** |
| ML06 | 過擬合與欠擬合<br>`overfitting-and-underfitting` | 中級 | 50 分 | ML05 | 4 個探索器（1 次到 12 次的曲線、換 20 批資料、學習曲線、用驗證集選次數） | 6 段、5 個互動練習（換種子讀誤差、用驗證集選、看學習曲線給建議、看兩個數字下診斷、哪些方法能改善）、8 題；沒有 Python | **完整 v1.0.0** |
| ML07 | 正則化：Ridge 與 Lasso<br>`ridge-and-lasso-regularization` | 中級 | 60 分 | ML06 | 3 個探索器（多項式的次數與係數、十個特徵的書店、同一個長度兩種單位） | 6 段、5 個 Python 範例、3 個程式練習、4 個互動練習（讀 Ridge 與 Lasso 的係數、用驗證集選 α、換單位懲罰就變、選哪一種懲罰）、8 題 | **完整 v1.0.0** |
| ML08 | k-NN 最近鄰分類<br>`k-nearest-neighbors` | 中級 | 60 分 | ML04 | 4 個探索器（移動新書看誰來投票、調整 k、縮放前後的鄰居、加進無關的特徵） | 6 段、5 個 Python 範例、2 個程式練習、4 個互動練習（讀鄰居與票數、換一種切分選 k、縮放前後、哪裡出了問題）、8 題 | **完整 v1.0.0** |
| ML09 | 邏輯迴歸<br>`logistic-regression` | 中級 | 60 分 | ML05 | 4 個探索器（風速與停航的 S 曲線、兩個特徵的決策邊界、決策門檻、三類的 softmax） | 6 段、6 個 Python 範例、3 個程式練習、4 個互動練習（平均交叉熵、依代價選門檻、換一個 C、門檻往哪邊調）、8 題 | **完整 v1.0.0** |
| ML10 | 單純貝氏分類器<br>`naive-bayes-classifier` | 中級 | 60 分 | ML04、AIF13 | 4 個探索器（收件匣裡的每個詞、親手算一則訊息、分類書店的收件匣、詞的順序不見了） | 6 段、6 個 Python 範例、3 個程式練習、4 個互動練習（手算平滑、重新數詞、同一句話說三遍、看到的是同一則嗎）、8 題 | **完整 v1.0.0** |
| ML11 | 決策樹<br>`decision-trees` | 中級 | 55 分 | ML04 | 4 個探索器（讀一棵兩層的樹、十箱書的第一個問題、把平面切成矩形、這棵樹該長多深） | 6 段、5 個互動練習（手算另一個問題、第一題該問誰、用驗證集選深度、適用哪一條規則、不准為一兩箱書開一片葉子）、8 題；沒有 Python | **完整 v1.0.0** |
| ML12 | Bagging 與隨機森林<br>`bagging-and-random-forest` | 中級 | 60 分 | ML11 | 4 個探索器（換一批資料樹就變了、抽籤與投票、一棵樹的邊界與一座森林的邊界、森林的分數） | 6 段、6 個 Python 範例、3 個程式練習、4 個互動練習（五棵樹同一個早上、換一組抽籤、用袋外分數選特徵數、該怎麼救這座森林）、8 題 | **完整 v1.0.0** |
| ML13 | 梯度提升<br>`gradient-boosting` | 中級 | 60 分 | ML12 | 3 個探索器（六天的冰棒一輪一輪補、樹樁接力、該停在第幾輪） | 6 段、6 個 Python 範例、3 個程式練習、4 個互動練習（換一個學習率再手算、換一種切分重新選、bagging 還是 boosting、看紀錄下診斷）、8 題 | **完整 v1.0.0** |
| ML14 | 支援向量機 SVM<br>`support-vector-machines` | 進階 | 60 分 | ML09 | 4 個探索器（自己擺一條線、SVM 找到的街、分不乾淨的客人、走路還是騎車） | 5 段、6 個 Python 範例、3 個程式練習、4 個互動練習（三條線的街寬、支援向量與決策值、C 越大支援向量越少、四種設定的測試集）、9 題 | **完整 v1.0.0** |

ML01 的藍圖活動 `pipeline-diagram` 與 ML10 的 `probability-explorer` 沒有建，改用資料探索器的切分、補值、模型與評分，以及單純貝氏探索器（ML0 §3 的 R3）。

## 單元

| 單元 | 課程 |
|---|---|
| 從問題到可以訓練的資料 | ML01–ML04 |
| 迴歸：用一條線預測數字 | ML05–ML07 |
| 分類：把資料分到對的類別 | ML08–ML10 |
| 樹與集成：一棵樹到一整片森林 | ML11–ML13 |
| 支援向量機：最寬的街 | ML14 |

## 後續批次

| 批次 | 課程 | 需要先建的引擎階段 |
|---|---|---|
| ML-4b | ML15 特徵工程（ML14 已發布） | ME4 |
| ML-5 | ML16–ML18 分群與 PCA | ME5 `clustering-explorer` |
| ML-6 | ML19–ML22 評估、交叉驗證、不平衡、調參 | ME6 `metric-explorer` |
| ML-7 | ML23–ML25 Pipeline、可解釋性、專題 | ME7 |

ML09 發布之後，深度學習島的 DL01 滿足先修。

課程狀態與 3D 地景分離：機器學習島的 `mapState` 仍是 `'planned'`，這一批沒有改 3D 模型、座標或 Production 旗標。
