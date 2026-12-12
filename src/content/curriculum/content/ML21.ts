import type { LessonContent } from '../schema';
import type { ClassificationSpec, ClassifierModel } from '@/lib/ml/classification';
import type { Balance } from '@/lib/ml/balance';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML21 不平衡資料處理 (python-code + metric-explorer, science environment). 200 made-up water meters of 港邊市, 20 of them
 * leaking: 140 learning rows (14 leaks) in five folds, 60 test rows (6 leaks). Every number on the page is trained in the
 * browser by src/lib/ml/balance.ts and cv.ts (tests/ml21-facts.test.ts recomputes the prose's). scikit-learn has no SMOTE,
 * so ml21-e-smote writes it with NumPy and NearestNeighbors; the imbalanced-learn package is only named.
 */
const ok = '正常', leak = '漏水';
const meters: MlDataset = {
  id: 'ml21-meters', title: '200 個水表', note: '每一列是一戶人家的水表；',
  columns: [
    { id: 'night', label: '夜間流量', type: 'number', unit: '公升／時', decimals: 1 },
    { id: 'rise', label: '用水比上月多', type: 'number', unit: '%' },
    { id: 'state', label: '檢查結果', type: 'category', values: [ok, leak] },
  ],
  rows: [
    [11, 0, ok], [9.2, -4, ok], [16.1, 21, ok], [14.1, 15, leak], [4.9, 2, ok], [14.8, -2, ok], [10.6, -11, ok], [10.3, 34, leak],
    [11.2, 20, ok], [5.5, 12, ok], [12.5, 0, ok], [7.1, 9, ok], [3, 23, ok], [7.9, 0, ok], [9.9, 25, leak], [16.9, 32, leak],
    [11.2, 6, ok], [11, 16, ok], [8.2, 5, ok], [10.8, 1, ok], [11.1, 13, ok], [10.7, 12, ok], [6.1, 16, ok], [9, 12, ok],
    [6.5, 5, ok], [6.5, -5, ok], [0.5, 10, ok], [8.5, 7, ok], [7.1, 7, ok], [2.9, 3, ok], [10.3, -4, ok], [11.6, 13, leak],
    [8.7, 2, ok], [10.4, 9, leak], [16.1, 9, ok], [10.4, 17, ok], [9.3, 10, ok], [15, -2, ok], [3.3, 5, ok], [7.6, -3, ok],
    [6.6, -10, ok], [5.2, 7, ok], [7.8, 32, ok], [10.3, -5, ok], [11.3, -7, ok], [8.5, 3, ok], [4.1, 2, ok], [16.5, 36, leak],
    [6, -4, ok], [9.3, 32, ok], [6.2, 7, ok], [8.7, 7, ok], [3, 3, ok], [8.7, 4, ok], [7.6, -5, ok], [7.1, 5, ok],
    [9.8, 2, ok], [6.8, 9, ok], [2, -2, ok], [5.9, 11, ok], [6.8, 13, ok], [10.9, 14, leak], [7.6, 3, ok], [3.4, 6, ok],
    [11.4, 5, ok], [12, 3, ok], [0.5, 18, ok], [0.5, 3, ok], [9.9, 3, ok], [6.8, 3, ok], [8.8, 0, ok], [7.8, 10, ok],
    [10.3, 18, ok], [10, 8, ok], [3.4, 3, ok], [6.9, -7, ok], [6.1, -2, ok], [7.4, 3, ok], [7.7, 9, ok], [14.1, 5, ok],
    [4.2, -5, ok], [3.9, 9, ok], [10.7, -5, ok], [8.7, -17, ok], [18.5, 20, leak], [8.9, -13, ok], [7.6, 7, ok], [12.4, 20, leak],
    [9, 13, ok], [21.2, 30, leak], [2.6, -7, ok], [8.2, 7, ok], [4.7, 12, ok], [0.5, 11, ok], [7.8, 24, ok], [3.2, 3, ok],
    [12.4, 23, ok], [14.3, 10, ok], [8.4, 11, ok], [11.7, 2, ok], [7.5, 16, ok], [7.7, -20, ok], [4.9, 5, ok], [10.3, 11, ok],
    [7.1, 14, ok], [4.2, 15, ok], [0.7, 9, ok], [6.6, 12, ok], [8.1, -2, ok], [7.5, -20, ok], [7.2, 9, ok], [9.7, 8, ok],
    [10.5, 21, ok], [1.1, -17, ok], [15.9, 28, leak], [6.6, 17, ok], [6.2, -1, ok], [11.9, 1, leak], [3.7, 2, ok], [4.6, -3, ok],
    [6.9, 7, ok], [13.2, 18, leak], [11.6, 10, ok], [17.5, 3, ok], [11.9, 9, ok], [10.9, 5, ok], [10.4, 15, ok], [9.4, 26, ok],
    [16.7, 38, leak], [6.3, 15, ok], [10.1, 7, ok], [7.8, 4, ok], [12.4, 19, ok], [10.8, 30, leak], [9, -3, ok], [5, -1, ok],
    [6.8, 14, ok], [7.1, 11, ok], [15.7, 19, leak], [1, 13, ok], [5.9, 10, ok], [13.3, 15, ok], [10.8, 14, ok], [3.9, 15, ok],
    [12.1, 15, ok], [11.8, 22, ok], [4.1, 13, ok], [2, 4, ok], [5.9, 9, ok], [8.6, 14, ok], [4.2, 21, ok], [3.7, 6, ok],
    [7.8, 7, ok], [6.2, 3, ok], [5.1, 12, ok], [4.5, -8, ok], [5, -7, ok], [8.5, 2, ok], [9.4, 8, ok], [7.1, 7, ok],
    [8.6, 4, ok], [4.7, -1, ok], [7, 12, ok], [8.2, 7, ok], [10.2, 34, leak], [8.2, 19, ok], [7.9, 4, ok], [6, -11, ok],
    [7.5, 6, ok], [14, -8, ok], [11.8, -3, ok], [7.4, 4, ok], [6.3, 2, ok], [8.6, 5, ok], [6.4, 2, ok], [9.4, -2, ok],
    [6.1, 16, ok], [9.7, 0, ok], [11.5, -13, ok], [3.8, 0, ok], [0.5, 14, ok], [4.5, 2, ok], [12.7, -1, ok], [7.8, 6, ok],
    [9, 12, ok], [11.3, -1, ok], [5.9, 17, ok], [8.7, 9, ok], [8.3, 21, ok], [15.2, 18, leak], [5.6, 3, ok], [6.5, -1, ok],
    [7.3, 7, ok], [10.1, 4, ok], [3.5, 1, ok], [8.1, 1, ok], [9.2, -2, ok], [7.8, 10, ok], [9, 22, leak], [8.8, 1, ok],
  ],
};
const meter = (model: ClassifierModel, balance?: Balance): ClassificationSpec => ({ features: ['night', 'rise'], target: 'state', split: { test: 0.3, seed: 3 }, scale: 'standard', model, ...balance ? { balance } : {} });
const line: ClassifierModel = { kind: 'logistic', c: 1 }, nearest: ClassifierModel = { kind: 'knn', k: 1, metric: 'euclidean' };
const weight: Balance = { kind: 'weight' }, over: Balance = { kind: 'over', seed: 1 }, under: Balance = { kind: 'under', seed: 1 }, smote: Balance = { kind: 'smote', k: 3, seed: 1 };
/** Five stratified folds of the 140 rows. */
const asked = (classification: ClassificationSpec, seed = 1, first = false) => ({ classification, k: 5, seed, ...first ? { first } : {} });

export const ML21: LessonContent = {
  lessonId: 'ML21',
  motivation: '港邊市的自來水公司想找出漏水的人家。200 個水表裡只有 20 個真的在漏，工程師訓練了一個模型，準確率 91%，聽起來很棒；可是 14 戶漏水它只找到 5 戶。問題是漏水太少了：模型就算每一戶都說「正常」，也有 90% 的準確率。詐欺、罕見疾病、機器故障都是這種資料。本課學四種讓少數類別被重視的方法：類別權重、過採樣、欠採樣與 SMOTE，再和最簡單的「移動門檻」比一比；最後看一個很常見的錯誤，它會讓召回率從 50% 變成漂亮的 100%。',
  sections: [
    {
      id: 'ml21-lazy', title: '90% 的準確率，一戶漏水都沒找到',
      blocks: [
        { type: 'p', text: '照 ML20 的做法，先留下 60 戶當測試集，剩下 140 戶做分層 5 折。每一戶都剛好被一個沒看過它的模型回答一次，把 140 個答案放進同一張混淆矩陣（ML19）：' },
        { type: 'table', head: ['模型', '抓到的漏水', '誤報', '準確率', '召回率'], rows: [
          ['一律回答「正常」', '0／14', '0', '0.900', '0.000'],
          ['邏輯迴歸，門檻 50%', '5／14', '3', '0.914', '0.357'],
        ] },
        { type: 'p', text: '這就是**類別不平衡**：126 戶正常、14 戶漏水，比例 9 比 1。邏輯迴歸的訓練目標是讓全部的列總誤差最小，正常的列多，它就偏向把正常的猜對。只看準確率，兩個模型差不多好；看召回率才知道，漏水的一大半都被漏掉了。' },
        { type: 'list', items: [
          '**不平衡本身不是錯**：世界上漏水的本來就少，資料照實反映了這件事。',
          '**錯的是評分方式**：準確率把「漏掉一戶漏水」和「誤報一戶正常」當成一樣嚴重。',
          '**先換指標，再想辦法**：召回率、精確率、F1 與 PR 曲線，都比準確率更能看出少數類別的表現。',
        ] },
      ],
    },
    {
      id: 'ml21-weights', title: '類別權重：猜錯一戶漏水，算好幾次錯',
      blocks: [
        { type: 'p', text: '最直接的方法是改變訓練目標：猜錯一列漏水，算好幾次錯。常用的權重是「總列數 ÷（類別數 × 這一類的列數）」，讓兩類加起來的份量一樣重：' },
        { type: 'table', head: ['類別', '列數', '每一列的權重', '整類的份量'], rows: [
          ['正常', '126', '140 ÷ (2 × 126) ＝ 0.556', '126 × 0.556 ＝ 70'],
          ['漏水', '14', '140 ÷ (2 × 14) ＝ 5', '14 × 5 ＝ 70'],
        ] },
        { type: 'p', text: '猜錯一戶漏水的代價，變成猜錯一戶正常的 9 倍。打開「訓練資料變成什麼樣」，把做法從「什麼都不做」換成「類別權重」：點沒有增加也沒有減少，代表「漏水」的底色卻往左下方擴大了。' },
        { type: 'example', id: 'ml21-x-points' },
        { type: 'p', text: '在 scikit-learn 裡只要寫 `class_weight="balanced"`。不是每一種模型都有這個選項，例如 k-NN 沒有訓練目標可以加權，這時就改動資料。' },
      ],
    },
    {
      id: 'ml21-resample', title: '改動資料：過採樣、欠採樣與 SMOTE',
      blocks: [
        { type: 'p', text: '三種重抽樣都把兩類變成一樣多，只是方向不同。在同一個探索器裡逐一切換，看點怎麼變：' },
        { type: 'table', head: ['做法', '怎麼做', '訓練資料（正常／漏水）', '代價'], rows: [
          ['過採樣', '漏水的列重複抽，抽到和正常一樣多', '126／126', '同樣 14 列一直重複，容易記住它們'],
          ['欠採樣', '正常的列只留下和漏水一樣多', '14／14', '丟掉 112 列真實的資料'],
          ['SMOTE', '在兩列漏水之間編出新的點', '126／126', '112 列是編的，可能落在不合理的地方'],
        ] },
        { type: 'p', text: 'SMOTE（合成少數過採樣）的步驟是：挑一列漏水，找出離它最近的 k 列漏水，隨機選其中一列，再在兩點的連線上隨機取一個位置。所以新的點永遠在兩個舊的點之間，不會跑到它們的外面。距離要在標準化之後算，否則單位大的欄會決定誰是鄰居（ML08）。' },
        { type: 'example', id: 'ml21-e-smote' },
        { type: 'p', text: '範例的資料有兩群：左下角三列、右上角兩列。k 是 2，右上角的第 3 列只有一個近鄰，第二個鄰居只好跨到左下角的第 2 列 (2, 3)。第一個新的點就在這條線上，落在 (3.19, 3.99)：兩群之間的空地，附近沒有任何真的資料。少數類別如果分成好幾群，或者混在多數類別裡，SMOTE 就會編出這種可疑的點。' },
        { type: 'callout', tone: 'note', title: '套件名稱', text: 'scikit-learn 沒有內建 SMOTE，實務上多半使用 imbalanced-learn 套件；它的 Pipeline 會自動只在訓練時重抽樣。本課用 NumPy 自己寫，讓每一步都看得見。' },
      ],
    },
    {
      id: 'ml21-compare', title: '比一比：先試試移動門檻',
      blocks: [
        { type: 'p', text: '四種方法都只用在每一折的訓練資料，評分的列保持原來的 9 比 1。門檻 50% 時，邏輯迴歸的結果是：' },
        { type: 'table', head: ['做法', '抓到', '誤報', '精確率', '召回率', 'AUC（各折平均）'], rows: [
          ['什麼都不做', '5', '3', '0.625', '0.357', '0.950'],
          ['類別權重', '12', '18', '0.400', '0.857', '0.950'],
          ['過採樣', '12', '18', '0.400', '0.857', '0.950'],
          ['欠採樣', '11', '20', '0.355', '0.786', '0.955'],
          ['SMOTE', '11', '18', '0.379', '0.786', '0.950'],
        ] },
        { type: 'p', text: '召回率全部大幅上升，誤報也跟著變多。再看最後一欄：AUC 幾乎沒有動。AUC 只看「誰排在前面」，也就是說，這些方法沒有讓模型更會分辨漏水，只是讓它更願意說「漏水」。' },
        { type: 'example', id: 'ml21-x-compare' },
        { type: 'p', text: '要讓模型更願意說「漏水」，還有更簡單的方法：把門檻調低。把滑桿拉到 10%，看「什麼都不做」那一列：抓到 13 戶、誤報 19 戶，不輸給類別權重在 50% 的 12 戶與 18 戶。圖上的線是它只移動門檻時走過的地方，其他做法的點大多就落在線的附近。' },
        { type: 'callout', tone: 'warning', title: '改了資料，機率就不再是機率', text: '「什麼都不做」的模型，140 戶的平均漏水機率是 0.105，和真正的比例 0.100 很接近。用了類別權重，平均變成 0.257：排名還能用，但不能再說「這一戶有 26% 的機會漏水」。過採樣、欠採樣與 SMOTE 也一樣。需要真正的機率時，就不要平衡資料，只移動門檻。' },
        { type: 'example', id: 'ml21-e-weight' },
        { type: 'p', text: '那重抽樣什麼時候有用？沒有機率可以調，或機率很粗的模型。把「模型」換成「k-NN，k = 5」、門檻設回 50%：什麼都不做只抓到 3 戶，過採樣抓到 11 戶。而 k = 1 時，過採樣一點用也沒有：重複的點疊在同一個位置，最近的鄰居還是同一個。' },
      ],
    },
    {
      id: 'ml21-leak', title: '先重抽樣再切折：召回率 100% 的假象',
      blocks: [
        { type: 'p', text: '重抽樣要放在哪裡，比選哪一種更重要。常見的寫法是先把整份資料過採樣，變成 252 列，再拿去做交叉驗證。看看用 k = 1 的 k-NN 會發生什麼事：' },
        { type: 'table', head: ['評分的方式', '召回率', '精確率'], rows: [
          ['先重抽樣，再切折', '1.000', '0.926'],
          ['切折之後，只重抽訓練資料', '0.500', '0.467'],
          ['測試集', '0.500', '0.600'],
        ] },
        { type: 'example', id: 'ml21-x-leak' },
        { type: 'p', text: '同一戶漏水被複製成好幾列，有的在訓練資料，有的在考題裡。評分的 126 列漏水，每一列都有一模一樣的雙胞胎在訓練資料裡，1-NN 只要把答案背出來就好。真正沒看過的測試集只有一半抓得到。' },
        { type: 'list', items: [
          '**SMOTE 也會漏**：編出來的點在兩列真實資料的連線上，考題的答案就藏在隔壁。',
          '**欠採樣不會重複，但比例變了**：考題變成一半漏水，誤報的機會少了九成，精確率就虛高。',
          '**正確的順序**：先切折，再標準化、重抽樣、訓練，評分的列完全不動。測試集也一樣。',
        ] },
        { type: 'example', id: 'ml21-e-leak' },
      ],
    },
    {
      id: 'ml21-choose', title: '遇到不平衡資料時怎麼做',
      blocks: [
        { type: 'list', ordered: true, items: [
          '決定評分方式：漏報和誤報各要付出多少？用召回率、精確率、F1 或成本，不用準確率（ML19）。',
          '用分層 k 折，先訓練一個什麼都不做的模型當基準。',
          '移動門檻，看能不能達到需要的召回率。門檻要在交叉驗證的答案上選，不是在測試集上選。',
          '還不夠，再試類別權重或重抽樣，並且只用在折內的訓練資料。',
          '最後才在測試集評一次分。測試集保持原來的比例。',
        ] },
        { type: 'p', text: '照這個流程，類別權重的模型用 140 戶重新訓練，在 60 戶測試資料裡抓到 6 戶漏水中的 5 戶，誤報 3 戶。6 戶太少了，多抓一戶召回率就差 17%，所以報告時要連筆數一起寫。' },
        { type: 'callout', tone: 'tip', title: '更根本的辦法', text: '演算法變不出沒有的資訊。多收集幾戶漏水的紀錄，或找到更能分辨漏水的特徵，AUC 才會真的上升。少數類別只有個位數時，也可以改用異常偵測：只學「正常」長什麼樣子。這部分本課不展開。' },
      ],
    },
  ],
  examples: [
    { id: 'ml21-e-smote', title: '自己寫 SMOTE', description: '五列少數類別的資料，編出六個新的點；印出每一點在哪兩列之間（列號從 0 開始）。', code: { Python: code`import numpy as np
from sklearn.neighbors import NearestNeighbors

def smote(rare, n, k, rng):
    """n new points, each between a row and a near one."""
    search = NearestNeighbors(n_neighbors=k + 1).fit(rare)
    near = search.kneighbors(rare)[1][:, 1:]  # not the row itself
    a = rng.integers(len(rare), size=n)
    b = near[a, rng.integers(k, size=n)]
    t = rng.random((n, 1))
    return rare[a] + t * (rare[b] - rare[a]), a, b

rare = np.array([[1, 1], [2, 1], [2, 3], [8, 8], [9, 8]], float)
points, a, b = smote(rare, 6, 2, np.random.default_rng(4))
for p, i, j in zip(points, a, b):
    print(f"row {i} -> row {j}: ({p[0]:.2f}, {p[1]:.2f})")
print("inside the range of the rows:",
      bool((points >= rare.min(0)).all()
           and (points <= rare.max(0)).all()))` }, output: 'row 3 -> row 2: (3.19, 3.99)\nrow 4 -> row 3: (8.83, 8.00)\nrow 4 -> row 3: (8.13, 8.00)\nrow 2 -> row 0: (1.46, 1.91)\nrow 4 -> row 3: (8.10, 8.00)\nrow 4 -> row 3: (8.52, 8.00)\ninside the range of the rows: True' },
    { id: 'ml21-e-weight', title: '類別權重與移動門檻', description: '600 筆模擬的水表，48 筆漏水；`cross_val_predict` 讓每一筆都由沒看過它的模型回答。最後一行是不加權的模型，只把門檻降到 8%（漏水的比例）。', code: { Python: code`import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import (
    StratifiedKFold, cross_val_predict)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(21)
y = np.arange(600) < 48                       # 48 leaks in 600
X = rng.normal(0, 1, (600, 2)) + 1.6 * y[:, None]
folds = StratifiedKFold(5, shuffle=True, random_state=1)

def report(name, p, threshold=0.5):
    said = p >= threshold
    hit, false = (said & y).sum(), (said & ~y).sum()
    right = (said == y).sum()
    print(f"{name:14} caught {hit:2} of 48, "
          f"false alarms {false:3}, right {right}")

def out_of_fold(**more):
    model = LogisticRegression(**more)
    return cross_val_predict(
        make_pipeline(StandardScaler(), model), X, y,
        cv=folds, method="predict_proba")[:, 1]

plain = out_of_fold()
weighted = out_of_fold(class_weight="balanced")
report("always fine", np.zeros(600))
report("plain", plain)
report("weighted", weighted)
report("plain, at 8%", plain, 0.08)` }, output: 'always fine    caught  0 of 48, false alarms   0, right 552\nplain          caught 24 of 48, false alarms   6, right 570\nweighted       caught 43 of 48, false alarms  67, right 528\nplain, at 8%   caught 46 of 48, false alarms  74, right 524' },
    { id: 'ml21-e-leak', title: '同樣的過採樣，放在切折之前與之後', description: '400 筆模擬的水表，40 筆漏水，用 k = 1 的 k-NN；印出抓到幾筆漏水。', code: { Python: code`import numpy as np
from sklearn.model_selection import StratifiedKFold
from sklearn.neighbors import KNeighborsClassifier

rng = np.random.default_rng(5)
y = (np.arange(400) < 40).astype(int)         # 40 leaks in 400
X = rng.normal(0, 1, (400, 2)) + 1.2 * y[:, None]
folds = StratifiedKFold(5, shuffle=True, random_state=1)

def oversample(X, y):
    rare = np.flatnonzero(y == 1)
    more = rng.choice(rare, (y == 0).sum() - len(rare))
    keep = np.concatenate([np.arange(len(y)), more])
    return X[keep], y[keep]

def recall(X, y, inside):
    hit = 0
    for a, b in folds.split(X, y):
        train = X[a], y[a]
        if inside:
            train = oversample(*train)
        said = KNeighborsClassifier(1).fit(*train).predict(X[b])
        hit += ((said == 1) & (y[b] == 1)).sum()
    return f"{hit} of {y.sum()}"

early = oversample(X, y)
print("before the folds:", recall(*early, inside=False))
print("inside the folds:", recall(X, y, inside=True))` }, output: 'before the folds: 360 of 360\ninside the folds: 12 of 40' },
  ],
  ml: {
    datasets: [meters],
    explorers: [
      { type: 'balance', id: 'ml21-x-points', title: '訓練資料變成什麼樣', description: '切換做法，看 140 戶的訓練資料增加或減少了什麼，模型的界線往哪裡移。', dataset: 'ml21-meters', views: ['points', 'table'], models: [{ label: '邏輯迴歸', classification: meter(line) }], ways: ['none', 'weight', 'over', 'under', 'smote'], k: 5, neighbors: 3, seed: 1, threshold: 0.5 },
      { type: 'balance', id: 'ml21-x-compare', title: '五種做法，同樣的 5 折', description: '移動決策門檻，比較每一種做法抓到幾戶、誤報幾戶。', dataset: 'ml21-meters', views: ['compare'], models: [{ label: '邏輯迴歸', classification: meter(line) }, { label: 'k-NN，k = 5', classification: meter({ kind: 'knn', k: 5, metric: 'euclidean' }) }, { label: 'k-NN，k = 1', classification: meter(nearest) }], ways: ['none', 'weight', 'over', 'under', 'smote'], k: 5, neighbors: 3, seed: 1, threshold: 0.5 },
      { type: 'balance', id: 'ml21-x-leak', title: '折內重抽樣，或折外重抽樣', description: '同一個模型、同一種重抽樣，只差在切折之前做還是之後做；再和測試集比較。', dataset: 'ml21-meters', views: ['leak'], models: [{ label: 'k-NN，k = 1', classification: meter(nearest) }, { label: '邏輯迴歸', classification: meter(line) }], ways: ['over', 'smote', 'under'], k: 5, neighbors: 3, seed: 1, threshold: 0.5 },
    ],
    exercises: [
      {
        id: 'ml21-m-lazy', kind: 'table', title: '準確率贏了多少？',
        statement: '用「五種做法，同樣的 5 折」，先按「恢復預設設定」，把亂數種子改成 2，看「什麼都不做」那一列。第一格用紙筆算：140 戶裡 126 戶正常，一律回答「正常」的準確率。容許誤差 0.003。',
        blanks: [
          { id: 'always', label: '一律回答「正常」的準確率', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(line)), threshold: 1, rate: 'accuracy' }, answer: 0.9, tolerance: 0.003 },
          { id: 'accuracy', label: '什麼都不做的準確率', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(line), 2), threshold: 0.5, rate: 'accuracy' }, answer: 0.929, tolerance: 0.003 },
          { id: 'missed', label: '什麼都不做，漏掉幾戶漏水', query: { of: 'oof-count', dataset: 'ml21-meters', oof: asked(meter(line), 2), threshold: 0.5, cell: 'fn' }, answer: 8 },
          { id: 'recall', label: '什麼都不做的召回率', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(line), 2), threshold: 0.5, rate: 'recall' }, answer: 0.429, tolerance: 0.003 },
        ],
        hints: ['126 ÷ 140。', '召回率 ＝ 抓到 ÷（抓到 ＋ 漏掉）＝ 6 ÷ 14。'],
        explanation: '準確率 0.929 只比偷懶的 0.900 高 0.029，也就是 4 戶。14 戶漏水漏掉 8 戶，召回率 0.429。準確率的起點是多數類別的比例，不是 0.5。',
        mistakes: [
          { answer: { always: '0.5', accuracy: '0.929', missed: '8', recall: '0.429' }, why: '兩類不一樣多，一律回答多數類別就有 0.9，不是 0.5。' },
          { answer: { always: '0.9', accuracy: '0.914', missed: '9', recall: '0.357' }, why: '種子還是 1，沒有改成 2。' },
          { answer: { always: '0.9', accuracy: '0.929', missed: '2', recall: '0.750' }, why: '把誤報當成漏掉，把精確率當成召回率。' },
        ],
      },
      {
        id: 'ml21-m-weights', kind: 'table', title: '算權重與重抽樣後的列數',
        statement: '學習用的 140 戶有 126 戶正常、14 戶漏水。先用紙筆算，再用「訓練資料變成什麼樣」逐一切換做法對答案。權重容許誤差 0.003。',
        blanks: [
          { id: 'fine', label: '「正常」每一列的權重', query: { of: 'mistake-weight', dataset: 'ml21-meters', classification: meter(line, weight), value: ok }, answer: 0.556, tolerance: 0.003 },
          { id: 'leak', label: '「漏水」每一列的權重', query: { of: 'mistake-weight', dataset: 'ml21-meters', classification: meter(line, weight), value: leak }, answer: 5, tolerance: 0.003 },
          { id: 'over', label: '過採樣之後，「漏水」有幾列', query: { of: 'balanced-rows', dataset: 'ml21-meters', classification: meter(line, over), value: leak }, answer: 126 },
          { id: 'under', label: '欠採樣之後，「正常」有幾列', query: { of: 'balanced-rows', dataset: 'ml21-meters', classification: meter(line, under), value: ok }, answer: 14 },
        ],
        hints: ['權重 ＝ 總列數 ÷（2 × 這一類的列數）。', '過採樣補少的那一類，欠採樣減多的那一類。'],
        explanation: '140 ÷ 252 ＝ 0.556，140 ÷ 28 ＝ 5，兩個權重差 9 倍，剛好是列數的比例倒過來。過採樣把漏水補到 126 列，欠採樣把正常減到 14 列。',
        mistakes: [
          { answer: { fine: '5', leak: '0.556', over: '126', under: '14' }, why: '權重放反了：列數少的那一類，每一列的權重才大。' },
          { answer: { fine: '1.111', leak: '10', over: '126', under: '14' }, why: '忘了除以類別數 2。' },
          { answer: { fine: '0.556', leak: '5', over: '252', under: '28' }, why: '252 和 28 是兩類加起來的列數。' },
        ],
      },
      {
        id: 'ml21-m-threshold', kind: 'table', title: '只移動門檻，能走多遠？',
        statement: '用「五種做法，同樣的 5 折」，先按「恢復預設設定」。把門檻改成 25%，讀「什麼都不做」；再把門檻改成 80%，讀「類別權重」。F1 容許誤差 0.003。',
        blanks: [
          { id: 'hit', label: '25%，什麼都不做：抓到幾戶', query: { of: 'oof-count', dataset: 'ml21-meters', oof: asked(meter(line)), threshold: 0.25, cell: 'tp' }, answer: 10 },
          { id: 'f1', label: '25%，什麼都不做：F1', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(line)), threshold: 0.25, rate: 'f1' }, answer: 0.588, tolerance: 0.003 },
          { id: 'heavy', label: '80%，類別權重：抓到幾戶', query: { of: 'oof-count', dataset: 'ml21-meters', oof: asked(meter(line, weight)), threshold: 0.8, cell: 'tp' }, answer: 9 },
          { id: 'heavyf1', label: '80%，類別權重：F1', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(line, weight)), threshold: 0.8, rate: 'f1' }, answer: 0.581, tolerance: 0.003 },
        ],
        hints: ['門檻滑桿一格是 5%，也可以用鍵盤的左右鍵移動。', '表格的最左邊是做法，別讀到隔壁列。'],
        explanation: '不平衡資料的模型把門檻降到 25%，和加權的模型把門檻升到 80%，結果幾乎一樣（F1 0.588 與 0.581）。兩個模型的排名差不多，差別只在分數的刻度，所以移動門檻就能互相追上。',
        mistakes: [
          { answer: { hit: '5', f1: '0.455', heavy: '12', heavyf1: '0.545' }, why: '門檻還是 50%，沒有移動。' },
          { answer: { hit: '10', f1: '0.500', heavy: '9', heavyf1: '0.529' }, why: '讀成精確率那一欄。' },
        ],
      },
      {
        id: 'ml21-m-leak', kind: 'table', title: 'SMOTE 放錯地方',
        statement: '用「折內重抽樣，或折外重抽樣」，先按「恢復預設設定」（k-NN，k = 1），把做法改成 SMOTE。讀出下面的數字，召回率容許誤差 0.003。',
        blanks: [
          { id: 'rows', label: '先重抽樣再切折：評分的列有幾列', query: { of: 'leaked-rows', dataset: 'ml21-meters', oof: asked(meter(nearest, smote), 1, true), only: 'scored' }, answer: 252 },
          { id: 'early', label: '先重抽樣再切折的召回率', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(nearest, smote), 1, true), threshold: 0.5, rate: 'recall' }, answer: 0.976, tolerance: 0.003 },
          { id: 'inside', label: '只重抽訓練資料的召回率', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(nearest, smote)), threshold: 0.5, rate: 'recall' }, answer: 0.571, tolerance: 0.003 },
          { id: 'test', label: '測試集的召回率', query: { of: 'held-rate', dataset: 'ml21-meters', classification: meter(nearest, smote), threshold: 0.5, rate: 'recall' }, answer: 0.667, tolerance: 0.003 },
        ],
        hints: ['三個數字在同一張表的三列，召回率是倒數第二欄。', '126 戶正常，加上補到 126 列的漏水。'],
        explanation: 'SMOTE 沒有複製任何一列，召回率還是虛高到 0.976：考題裡編出來的點，它的「父母」就在訓練資料裡，離得很近。折內只有 0.571，測試集 0.667（6 戶抓到 4 戶）。',
        mistakes: [
          { answer: { rows: '252', early: '1.000', inside: '0.500', test: '0.500' }, why: '做法還是過採樣，沒有改成 SMOTE。' },
          { answer: { rows: '140', early: '0.976', inside: '0.571', test: '0.667' }, why: '先重抽樣的話，連考題都是重抽樣之後的 252 列。' },
          { answer: { rows: '252', early: '0.571', inside: '0.976', test: '0.667' }, why: '把折內和折外看反了。' },
        ],
      },
      {
        id: 'ml21-m-under', kind: 'table', title: '欠採樣沒有重複，為什麼也不準？',
        statement: '同一個探索器，按「恢復預設設定」，把做法改成欠採樣。精確率容許誤差 0.003。',
        blanks: [
          { id: 'seen', label: '先重抽樣再切折：評分的列有幾列也在訓練資料裡', query: { of: 'leaked-rows', dataset: 'ml21-meters', oof: asked(meter(nearest, under), 1, true), only: 'seen' }, answer: 0 },
          { id: 'early', label: '先重抽樣再切折的精確率', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(nearest, under), 1, true), threshold: 0.5, rate: 'precision' }, answer: 0.867, tolerance: 0.003 },
          { id: 'inside', label: '只重抽訓練資料的精確率', query: { of: 'oof-rate', dataset: 'ml21-meters', oof: asked(meter(nearest, under)), threshold: 0.5, rate: 'precision' }, answer: 0.313, tolerance: 0.003 },
          { id: 'test', label: '測試集的精確率', query: { of: 'held-rate', dataset: 'ml21-meters', classification: meter(nearest, under), threshold: 0.5, rate: 'precision' }, answer: 0.417, tolerance: 0.003 },
        ],
        hints: ['表格上方的文字寫著有幾列重複。', '精確率 ＝ 抓到 ÷（抓到 ＋ 誤報）。'],
        explanation: '欠採樣只是丟掉資料，沒有一列同時在兩邊。可是先欠採樣，考題只剩 14 戶正常，能誤報的機會變少，精確率就有 0.867。真實的資料裡，正常的是漏水的 9 倍，誤報自然多，精確率只有三、四成。',
        mistakes: [
          { answer: { seen: '28', early: '0.867', inside: '0.313', test: '0.417' }, why: '28 是評分的列數，不是重複的列數。' },
          { answer: { seen: '0', early: '0.929', inside: '0.714', test: '0.833' }, why: '讀成召回率那一欄。' },
        ],
      },
      {
        id: 'ml21-m-which', kind: 'classify', title: '先試哪一個？',
        statement: '資料都不平衡，也都用分層交叉驗證評分。依描述選出最合適的第一步。',
        categories: ['換評分指標', '移動決策門檻', '類別權重或重抽樣', '收集更多少數類別'],
        items: [
          { id: 'ml21-w-acc', text: '團隊只報告準確率 99%，沒有人知道抓到幾筆詐欺', answer: 0, why: '連問題有多大都還不知道，先看召回率與精確率。' },
          { id: 'ml21-w-prob', text: '邏輯迴歸的 AUC 是 0.95，但門檻 50% 時召回率只有 30%；後續流程還要用到機率', answer: 1, why: '排名已經很好，又要保留機率，調門檻就夠了。' },
          { id: 'ml21-w-knn', text: 'k = 5 的 k-NN，大部分投票都是 0 票或 1 票，沒有細緻的分數可以調', answer: 2, why: '只有 0 到 5 票，門檻能選的位置很少，改動訓練資料比較有效。' },
          { id: 'ml21-w-four', text: '三年的資料裡，只有 4 筆故障', answer: 3, why: '4 筆連分層切折都不夠，重複或編造都變不出新的資訊。' },
          { id: 'ml21-w-rank', text: '隨機森林給的排名不錯，主管只要求「召回率至少 80%」，可以接受多一些誤報', answer: 1, why: '沿著已有的排名把門檻降到召回率達標即可。' },
          { id: 'ml21-w-label', text: '模型只輸出類別、不輸出分數，少數類別幾乎都被猜成多數', answer: 2, why: '沒有分數就沒有門檻可以調，要在訓練時讓少數類別更重要。' },
        ],
        hints: ['先問：現在的分數看得出少數類別的表現嗎？', '再問：模型有沒有可以調門檻的分數？少數類別有幾筆？'],
        explanation: '順序是：指標對不對 → 資料夠不夠 → 門檻夠不夠 → 最後才是權重與重抽樣。前面的步驟比較簡單，也不會改變機率的意思。',
        mistakes: [
          { answer: { 'ml21-w-acc': '2', 'ml21-w-prob': '2', 'ml21-w-knn': '2', 'ml21-w-four': '2', 'ml21-w-rank': '2', 'ml21-w-label': '2' }, why: '一看到不平衡就重抽樣，跳過了更簡單的辦法。' },
          { answer: { 'ml21-w-acc': '0', 'ml21-w-prob': '1', 'ml21-w-knn': '2', 'ml21-w-four': '2', 'ml21-w-rank': '1', 'ml21-w-label': '2' }, why: '只有 4 筆故障時，SMOTE 編出來的都在這 4 筆的連線上。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml21-p-balance', title: '每一折的權重與過採樣',
      statement: '已經知道每一列屬於哪一折、是正常（0）還是漏水（1）。對每一折，用**其他折的列**當訓練資料，算出兩類的權重，並安排過採樣：漏水補到和正常一樣多，補的列依列號輪流分配。不使用亂數。',
      inputFormat: '第一行是折數 k。第二行是每一列的折號（1 到 k），第三行是每一列的類別（0 或 1），都以空白分隔，第一個是第 1 列。',
      outputFormat: '每一折印一行：`fold i: fine a leak b weight w0 w1 | ` 再接每一列漏水的 `列號x使用次數`，以空白分隔、依列號由小到大。權重是 總列數 ÷（2 × 該類列數），印到小數第三位；要補的列數除不盡時，前面的列多用一次；漏水不比正常少時，每列用 1 次。訓練資料只有一類時，印 `fold i: one class only`。兩行的長度不同時，只印 `lengths differ`。',
      constraints: ['2 ≤ k ≤ 20，1 到 10000 列', '每一折都至少有一列'],
      samples: [
        { kind: 'normal', input: '3\n1 2 3 1 2 3 1 2 3 1 2 3\n0 0 1 0 0 0 1 0 0 0 1 0\n', output: 'fold 1: fine 6 leak 2 weight 0.667 2.000 | 3x3 11x3\nfold 2: fine 6 leak 2 weight 0.667 2.000 | 3x3 7x3\nfold 3: fine 6 leak 2 weight 0.667 2.000 | 7x3 11x3', note: '第 7 列在第 1 折，所以第 1 折的訓練資料裡沒有它' },
      ],
      tests: [
        { kind: 'normal', input: '2\n1 1 2 2 1 2 1 2 2 1\n0 1 0 0 0 1 0 0 1 0\n', output: 'fold 1: fine 3 leak 2 weight 0.833 1.250 | 6x2 9x1\nfold 2: fine 4 leak 1 weight 0.625 2.500 | 2x4', note: '第 1 折要補 1 列，給列號小的' },
        { kind: 'edge', input: '2\n1 2 1 2 1 2\n1 1 1 0 0 1\n', output: 'fold 1: fine 1 leak 2 weight 1.500 0.750 | 2x1 6x1\nfold 2: fine 1 leak 2 weight 1.500 0.750 | 1x1 3x1', note: '漏水反而比較多：不用補' },
        { kind: 'edge', input: '2\n1 1 1 2 2 2\n0 1 0 0 0 0\n', output: 'fold 1: one class only\nfold 2: fine 2 leak 1 weight 0.750 1.500 | 2x2', note: '唯一的漏水在第 1 折，考第 1 折時沒有東西可以學' },
        { kind: 'error', input: '2\n1 2 1\n0 1\n', output: 'lengths differ', note: '少了一列的類別' },
      ],
      hints: [
        '第 i 折的訓練資料是折號「不等於」i 的列；評分的列完全不參與權重與過採樣。',
        '要補 `正常 − 漏水` 列，`divmod(要補的, 漏水的列數)` 得到每列平均補幾次、還剩幾列。',
        '先判斷訓練資料是不是只有一類，才不會除以 0。',
      ],
      solution: { Python: code`import sys

k = int(sys.stdin.readline())
folds = [int(v) for v in sys.stdin.readline().split()]
labels = [int(v) for v in sys.stdin.readline().split()]

def describe(train):
    leaks = [r for r in train if labels[r] == 1]
    fine, total = len(train) - len(leaks), len(train)
    if not leaks or not fine:
        return "one class only"
    light, heavy = total / (2 * fine), total / (2 * len(leaks))
    more = max(fine - len(leaks), 0)       # 還要補幾列
    each, rest = divmod(more, len(leaks))
    used = [f"{r + 1}x{1 + each + (i < rest)}"
            for i, r in enumerate(leaks)]
    return (f"fine {fine} leak {len(leaks)} "
            f"weight {light:.3f} {heavy:.3f} | " + " ".join(used))

if len(folds) != len(labels):
    print("lengths differ")
else:
    for fold in range(1, k + 1):
        train = [r for r, f in enumerate(folds) if f != fold]
        print(f"fold {fold}:", describe(train))` },
      judge: 'none',
    },
    {
      id: 'ml21-p-threshold', title: '找出召回率達標的最高門檻',
      statement: '讀入每一列的真正類別 y（1 是漏水）與交叉驗證得到的漏水機率 p，機率大於或等於門檻就說是漏水。門檻只考慮出現過的機率。找出召回率達到目標的**最高**門檻，並和門檻 0.5 比較。',
      inputFormat: '第一行是目標召回率（大於 0，最多 1）。接下來是 CSV，欄名是 `y,p`。',
      outputFormat: '第一行：`threshold t: caught a of b, false alarms c`，t 印到小數第二位，a 是抓到的漏水、b 是全部的漏水、c 是誤報。第二行：`at 0.50: caught a of b, false alarms c`。沒有任何漏水時，只印 `no leaks to find`。',
      constraints: ['1 到 10000 列，p 最多兩位小數', '沒有缺值'],
      samples: [
        { kind: 'normal', input: '0.75\ny,p\n0,0.05\n1,0.62\n0,0.31\n1,0.31\n0,0.12\n1,0.18\n0,0.55\n1,0.44\n0,0.08\n0,0.21\n', output: 'threshold 0.31: caught 3 of 4, false alarms 2\nat 0.50: caught 1 of 4, false alarms 1', note: '降到 0.31 就抓到 4 戶中的 3 戶' },
      ],
      tests: [
        { kind: 'normal', input: '1\ny,p\n1,0.9\n0,0.2\n1,0.07\n0,0.04\n0,0.6\n', output: 'threshold 0.07: caught 2 of 2, false alarms 2\nat 0.50: caught 1 of 2, false alarms 1', note: '一戶都不能漏，門檻要降到很低' },
        { kind: 'edge', input: '0.5\ny,p\n1,0.35\n0,0.35\n0,0.35\n1,0.1\n0,0.02\n', output: 'threshold 0.35: caught 1 of 2, false alarms 2\nat 0.50: caught 0 of 2, false alarms 0', note: '機率相同的列會一起被判成漏水，不能只挑對的' },
        { kind: 'edge', input: '0.6\ny,p\n1,0.3\n1,0.3\n1,0.2\n1,0.1\n1,0.4\n0,0.25\n', output: 'threshold 0.30: caught 3 of 5, false alarms 0\nat 0.50: caught 0 of 5, false alarms 0', note: '剛好等於目標：0.6 × 5 ＝ 3' },
        { kind: 'error', input: '0.8\ny,p\n0,0.3\n0,0.7\n', output: 'no leaks to find', note: '沒有漏水，召回率的分母是 0' },
      ],
      hints: [
        '`np.unique(p)` 會由小到大排好，`[::-1]` 倒過來就是由高到低。',
        '門檻越低，召回率只會不變或變高，所以由高到低第一個達標的就是答案。',
        '比較「抓到的戶數 ≥ 目標 × 全部戶數」時留一點點餘裕（例如 1e-9），避免 0.6 × 5 這種乘法的誤差。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd

target = float(sys.stdin.readline())
data = pd.read_csv(sys.stdin)
y = data["y"].to_numpy() == 1
p = data["p"].to_numpy(dtype=float)

def counts(threshold):
    said = p >= threshold
    return int((said & y).sum()), int((said & ~y).sum())

if not y.any():
    print("no leaks to find")
else:
    total = int(y.sum())
    # 由高到低試，第一個達標的就是最高的
    for threshold in np.unique(p)[::-1]:
        hit, false = counts(threshold)
        if hit >= target * total - 1e-9:
            break
    print(f"threshold {threshold:.2f}: caught {hit} of {total}, "
          f"false alarms {false}")
    hit, false = counts(0.5)
    print(f"at 0.50: caught {hit} of {total}, "
          f"false alarms {false}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml21-q-acc', prompt: '1,000 筆交易有 5 筆詐欺。某個模型的準確率是 99.5%。最合理的反應是哪一個？',
      options: ['很好，可以上線', '99.5% 太低，應該要有 99.9%', '一律回答「正常」也是 99.5%，要先看召回率與精確率', '資料不平衡，所以準確率算錯了'],
      answer: 2, explanation: '995 ÷ 1,000 ＝ 99.5%，一筆詐欺都不抓就有這個分數。準確率沒有算錯，只是在不平衡資料上回答不了我們關心的問題。把門檻訂成 99.9% 也沒有用，因為不知道錯在哪裡。',
    },
    {
      id: 'ml21-q-weight', prompt: '訓練資料有 900 列正常、100 列故障。`class_weight="balanced"` 給故障的每一列多少權重？',
      options: ['9', '5', '10', '0.1'],
      answer: 1, explanation: '1,000 ÷（2 × 100）＝ 5；正常的權重是 1,000 ÷ 1,800 ＝ 0.556。9 是兩個權重的比，不是故障的權重；10 是忘了除以類別數 2；0.1 是故障的比例。',
    },
    {
      id: 'ml21-q-smote', prompt: 'SMOTE 選中一列少數類別 A ＝ (2, 10)，鄰居是 B ＝ (6, 2)。下面哪一個可能是它產生的新點？',
      options: ['(7, 0)', '(2, 2)', '(4, 8)', '(3, 8)'],
      answer: 3, explanation: '新的點是 A ＋ t ×（B − A），t 在 0 與 1 之間。t ＝ 0.25 時是 (3, 8)。(4, 8) 的 x 走了一半，y 卻只走四分之一，不在連線上；(7, 0) 超過了 B；(2, 2) 是兩點各取一個座標，也不在連線上。',
    },
    {
      id: 'ml21-q-order', prompt: '要用 5 折交叉驗證評估「標準化 → SMOTE → 邏輯迴歸」。哪一個做法正確？',
      options: ['每一折：只用訓練的 4 折學標準化、做 SMOTE、訓練，再用原樣的第 5 折評分', '先對全部資料標準化並做 SMOTE，再切 5 折', '每一折：訓練的 4 折與評分的 1 折各自做 SMOTE', '先切 5 折，再對全部資料做一次 SMOTE'],
      answer: 0, explanation: '評分的列要保持原樣，才像真正使用時遇到的資料。先做 SMOTE 會讓考題的資訊混進訓練；對評分的折做 SMOTE，等於用編出來的題目考試，比例也變了；先切折再對全部資料做，合成的點還是會跨過折的界線。',
    },
    {
      id: 'ml21-q-auc', prompt: '加了類別權重之後，召回率從 0.36 升到 0.86，AUC 卻還是 0.95。這代表什麼？',
      options: ['程式有錯，召回率變了 AUC 一定會變', '模型排出來的先後差不多，只是更多列超過了 50% 的門檻', '類別權重讓模型更會分辨兩類', 'AUC 不能用在不平衡資料，所以沒有變'],
      answer: 1, explanation: 'AUC 只看排名，不看門檻。排名沒變，表示分辨能力沒變；加權把分數整體往上推，才有更多列超過 50%。不加權、把門檻調低，也能得到很接近的結果。AUC 在不平衡資料上可能偏樂觀，但它沒變的原因是排名沒變。',
    },
    {
      id: 'ml21-q-prob', prompt: '保險公司要用「理賠機率 × 金額」算保費，理賠只占 2%。訓練前先過採樣到一半一半，會有什麼問題？',
      options: ['沒有問題，機率會更準', '訓練會變慢，但結果一樣', '召回率會下降', '模型輸出的機率會比真正的理賠機會高很多，保費會算錯'],
      answer: 3, explanation: '模型以為一半的人會理賠，輸出的機率就整體偏高。需要機率本身時，不要平衡資料，或者事後要再校準。過採樣通常讓召回率上升，不是下降。',
    },
    {
      id: 'ml21-q-dup', prompt: '對 k = 1 的 k-NN 做過採樣（重複少數類別的列），在折內正確地評分。預測會怎麼改變？',
      options: ['不會改變：重複的點在同一個位置，最近的那一點還是同一類', '少數類別的召回率會大幅上升', '會全部猜成少數類別', '會全部猜成多數類別'],
      answer: 0, explanation: '1-NN 只問最近的那一點。複製並不會讓少數類別的點出現在新的位置，所以答案一樣。k 大一點時，複製的點會一起投票，召回率才會上升；SMOTE 會把點放到新的位置，k = 1 也會受影響。',
    },
    {
      id: 'ml21-q-test', prompt: '測試集有 2% 的故障。為了「公平」，有人把測試集欠採樣成一半一半再評分，得到精確率 0.90。上線後最可能看到什麼？',
      options: ['精確率還是 0.90 左右', '精確率更高，因為資料變多了', '精確率低很多，因為正常的列是故障的 49 倍，誤報會多得多', '召回率會低很多，精確率不變'],
      answer: 2, explanation: '精確率和兩類的比例有關：正常的列越多，同樣的誤報比例就會產生越多誤報。一半一半時誤報的機會被縮小了。召回率只看故障的列，不太受比例影響。測試集要保持真實的比例。',
    },
  ],
};
