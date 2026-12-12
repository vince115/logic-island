import type { LessonContent } from '../schema';
import type { ClassificationSpec, ClassifierModel } from '@/lib/ml/classification';
import type { CvModel } from '@/lib/ml/cv';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML20 交叉驗證 (python-code + metric-explorer, science environment). One made-up campsite of 港邊市: 120 bookings in the
 * order of how far ahead they were made (24 cancelled), and the tents rented in each of its first 60 weeks. The folds and
 * scores on the page are src/lib/ml/cv.ts's (tests/ml20-facts.test.ts recomputes the prose's numbers). ml20-e-time works on
 * the same 60 weeks, so its cut by time gives the page's numbers; a shuffle is the page's own, so shuffled folds differ.
 */
const no = '入住', yes = '取消';
const bookings: MlDataset = {
  id: 'ml20-bookings', title: '露營場的 120 筆訂位', note: '每一列是一筆訂位，依提前天數由少到多排；',
  columns: [
    { id: 'lead', label: '提前天數', type: 'number', unit: '天' },
    { id: 'people', label: '人數', type: 'number', unit: '人' },
    { id: 'state', label: '結果', type: 'category', values: [no, yes] },
  ],
  rows: [
    [1, 1, no], [1, 2, no], [1, 4, no], [1, 5, no], [1, 5, no], [1, 6, no], [1, 6, no], [1, 8, no],
    [2, 6, no], [3, 2, no], [3, 2, no], [4, 4, no], [5, 2, no], [6, 4, no], [6, 6, no], [6, 7, no],
    [9, 3, no], [9, 6, no], [10, 4, no], [10, 6, no], [10, 8, no], [11, 1, no], [11, 2, no], [11, 2, no],
    [11, 6, no], [12, 1, no], [12, 3, no], [12, 4, no], [12, 4, no], [12, 6, no], [13, 4, no], [13, 7, no],
    [14, 4, no], [15, 1, no], [15, 3, no], [15, 6, no], [15, 7, no], [16, 3, no], [16, 6, yes], [17, 1, no],
    [17, 4, no], [17, 5, no], [18, 1, no], [18, 2, no], [18, 3, no], [18, 6, no], [18, 6, no], [18, 6, no],
    [19, 3, no], [19, 4, no], [20, 2, no], [20, 2, no], [20, 5, no], [21, 2, no], [21, 2, no], [21, 4, no],
    [21, 4, no], [21, 6, yes], [22, 2, no], [22, 6, yes], [22, 7, yes], [23, 4, no], [23, 4, no], [23, 6, no],
    [23, 6, no], [24, 2, yes], [24, 2, no], [24, 2, no], [24, 3, no], [24, 4, no], [24, 5, no], [24, 8, no],
    [25, 4, no], [26, 2, no], [26, 4, no], [26, 4, no], [26, 5, no], [27, 4, no], [27, 6, yes], [27, 6, no],
    [27, 7, no], [28, 1, no], [28, 2, no], [28, 2, no], [28, 5, no], [28, 7, yes], [29, 2, no], [29, 2, no],
    [29, 4, no], [30, 2, no], [31, 2, no], [31, 2, yes], [31, 3, yes], [31, 4, no], [31, 4, no], [31, 4, no],
    [32, 2, yes], [32, 2, no], [32, 3, no], [32, 4, no], [32, 6, yes], [33, 1, no], [33, 2, no], [33, 3, no],
    [33, 8, yes], [34, 3, no], [34, 5, no], [35, 3, yes], [36, 2, no], [36, 2, yes], [36, 4, yes], [38, 6, yes],
    [40, 4, yes], [40, 4, yes], [41, 4, yes], [44, 4, yes], [45, 4, yes], [45, 8, yes], [46, 4, yes], [51, 2, yes],
  ],
};
const tents = [
    27, 32, 29, 34, 30, 36, 34, 38, 37, 35, 35, 37, 35, 33, 36, 28, 34, 39, 35, 30,
    36, 34, 32, 32, 34, 36, 35, 40, 35, 40, 35, 35, 41, 43, 49, 45, 48, 45, 50, 53,
    52, 57, 59, 58, 58, 58, 61, 57, 63, 59, 61, 58, 58, 58, 62, 60, 60, 62, 57, 61,
];
const weeks: MlDataset = {
  id: 'ml20-weeks', title: '開張 60 週的出租紀錄', note: '每一列是一週，依時間先後排；',
  columns: [
    { id: 'week', label: '週次', type: 'number' },
    { id: 'tents', label: '租出的帳篷', type: 'number', unit: '頂' },
  ],
  rows: tents.map((n, i) => [i + 1, n]),
};

const booking = (model: ClassifierModel): CvModel => ({ type: 'classification', spec: { features: ['lead', 'people'], target: 'state', split: { test: 0.2, seed: 1 }, scale: 'standard', model } satisfies ClassificationSpec });
const logistic = booking({ kind: 'logistic', c: 1 }), nearest = (k: number) => booking({ kind: 'knn', k, metric: 'euclidean' });
const classifiers = [{ label: '邏輯迴歸', model: logistic }, { label: 'k-NN，k = 1', model: nearest(1) }, { label: 'k-NN，k = 5', model: nearest(5) }, { label: 'k-NN，k = 15', model: nearest(15) }];
const curve = (degree: number): CvModel => ({ type: 'regression', spec: { features: ['week'], target: 'tents', split: { test: 0.2, seed: 1 }, scale: 'none', model: { kind: 'ols' }, degree } });
const stratified = (k: number, seed = 1) => ({ kind: 'stratified' as const, k, seed });
const ahead = (k: number) => ({ kind: 'time' as const, k });

export const ML20: LessonContent = {
  lessonId: 'ML20',
  motivation: '港邊市的露營場常常遇到臨時取消：帳篷空在那裡，想來的人卻訂不到。店長請人做了一個模型，用「提前幾天訂」和「幾個人」猜一筆訂位會不會取消。第一次評分 100%，大家都很高興；換一個亂數種子重新切資料，同一個模型只剩 80%。到底該信哪一個？問題不在模型，在於只用十幾二十筆資料評一次分，成績有一大半是運氣。本課學交叉驗證：讓每一筆資料輪流當考題，用好幾次的平均與標準差報告成績，並且學會類別很少、資料有先後順序時該怎麼切。',
  sections: [
    {
      id: 'ml20-folds', title: '讓每一筆資料輪流當考題',
      blocks: [
        { type: 'p', text: 'ML04 把資料切成訓練、驗證、測試三份。資料只有 120 筆時，這樣切很傷：驗證集小，分數就晃得厲害；驗證集大，訓練的資料又不夠。k 折交叉驗證（k-fold cross-validation）的想法是輪流：把資料切成 k 份，每一份叫一折；第一次拿第 1 折評分、其他 k − 1 折訓練，第二次拿第 2 折評分，做 k 次。' },
        { type: 'p', text: '露營場的 120 筆訂位裡，先隨機留下 24 筆當測試集，鎖起來不看；剩下的 96 筆拿來切 5 折。96 除以 5 餘 1，所以第 1 折有 20 筆，其他折各 19 筆。打開「96 筆訂位切成 5 折」：每一橫排是一折，橘色高塊是這一次的考題，藍色細帶是訓練用的資料。' },
        { type: 'example', id: 'ml20-x-cuts' },
        { type: 'list', items: [
          '**每一筆剛好當一次考題**：5 折的評分筆數加起來是 96。',
          '**考題從來不在訓練資料裡**：所以每一個分數都是在沒看過的資料上得到的。',
          '**模型要訓練 k 次**：每次都從頭訓練一個新的模型，評完分就丟掉。交叉驗證評的是「這種做法」，不是某一個訓練好的模型。',
        ] },
        { type: 'p', text: '切之前通常要先打散。這份資料依提前天數排列，照順序切的話，每一折只有某一種提前天數的訂位，考題和訓練資料就不像了。打散要固定種子，別人才能重做出一樣的折。' },
      ],
    },
    {
      id: 'ml20-scores', title: '報告平均，也報告標準差',
      blocks: [
        { type: 'p', text: '五折會有五個分數。打開「每一折的分數」，邏輯迴歸的準確率是 0.900、0.947、0.947、0.789、0.842。對外報告時寫成兩個數字：' },
        { type: 'table', head: ['要算的', '算法', '結果'], rows: [
          ['平均', '(0.900 ＋ 0.947 ＋ 0.947 ＋ 0.789 ＋ 0.842) ÷ 5', '0.885'],
          ['標準差', '每個分數減平均、平方、取平均、再開根號', '0.062'],
        ] },
        { type: 'p', text: '寫成 0.885 ± 0.062。平均回答「大約有多好」，標準差回答「換一批考題會差多少」。只報最高的 0.947 是在挑好看的講；只報平均，別人不知道它有多不穩。' },
        { type: 'example', id: 'ml20-x-scores' },
        { type: 'p', text: '那「第一次 100%、第二次 80%」是怎麼回事？按「換種子看看」：同樣的邏輯迴歸，換 20 個種子。如果只切一次、拿第 1 折當驗證集，準確率從 0.800 到 1.000 都有；改用 5 折的平均，20 次都落在 0.875 到 0.906 之間。模型沒有變，晃動的是評分的方法。' },
        { type: 'example', id: 'ml20-e-score' },
        { type: 'p', text: '`cross_val_score` 回傳每一折的分數。把標準化和模型放進同一個 Pipeline 再交給它，每一折就只會用自己的訓練資料學平均與標準差；如果先把全部資料標準化再切折，考題的資訊就漏進訓練裡了。這個程式最後在測試集得到 0.8667，比交叉驗證的 0.9333 低：測試集只有 60 筆，一個分數本來就會這樣晃。' },
        { type: 'callout', tone: 'note', title: '標準差不是保證', text: '五個模型的訓練資料彼此重疊，所以五個分數並不獨立。± 0.062 可以用來感覺晃動有多大，不能直接當成「真正的準確率有 95% 的機會落在這裡」。' },
      ],
    },
    {
      id: 'ml20-stratified', title: '取消的很少：分層 k 折',
      blocks: [
        { type: 'p', text: '96 筆裡只有 17 筆取消。隨便切，有的折可能分不到幾筆。回到「96 筆訂位切成 5 折」，看每一折評分的列裡有幾筆「取消」：' },
        { type: 'table', head: ['切法', '第 1 折', '第 2 折', '第 3 折', '第 4 折', '第 5 折'], rows: [
          ['照資料順序', '0', '0', '4', '2', '11'],
          ['先打散，種子 3', '6', '0', '5', '4', '2'],
          ['分層，種子 1', '4', '3', '3', '3', '4'],
        ] },
        { type: 'p', text: '照順序切最糟：提前天數少的訂位幾乎不會取消，前兩折一筆取消都沒有。打散之後好一點，可是運氣不好的種子（例如 3）還是有一折是 0。沒有取消的折算不出召回率，因為分母是 0；也就沒有平均可以報告。' },
        { type: 'p', text: '分層 k 折（stratified k-fold）分開處理每一類：17 筆取消平均發到 5 折，79 筆入住也平均發到 5 折，每一折的比例就和整份資料差不多。分類問題幾乎沒有理由不用它；`cross_val_score` 遇到分類模型、`cv` 又只給數字時，預設就是分層，但不會打散。' },
        { type: 'example', id: 'ml20-e-folds' },
        { type: 'callout', tone: 'warning', title: '分層不會變出更多資料', text: '分層之後每一折也只有 3、4 筆取消，召回率只可能是 0、1/4、1/3 這些值，所以晃得很厲害：邏輯迴歸是 0.483 ± 0.343。少數類別真的太少時，要想辦法收集更多，或用 ML21 的方法處理。' },
      ],
    },
    {
      id: 'ml20-k', title: 'k 要多大？一路大到留一法',
      blocks: [
        { type: 'p', text: 'k 越大，每次訓練的資料越接近全部，評出來的分數越像「用全部資料訓練」的模型；代價是要訓練更多次。' },
        { type: 'table', head: ['切法（96 筆）', '每次訓練用', '每次評分用', '訓練幾次'], rows: [
          ['2 折', '48 筆', '48 筆', '2'],
          ['5 折', '76 或 77 筆', '20 或 19 筆', '5'],
          ['10 折', '86 或 87 筆', '10 或 9 筆', '10'],
          ['留一法', '95 筆', '1 筆', '96'],
        ] },
        { type: 'p', text: '每一折只放一筆，就是留一法（leave-one-out）。它不需要打散，也沒有種子的運氣，資料只有幾十筆時很有用。把「每一折的分數」的切法改成「留一法」：邏輯迴歸的平均準確率是 0.896，和 5 折差不多，卻訓練了 96 次。' },
        { type: 'list', items: [
          '留一法每一折只有一筆考題，分數不是 0 就是 1，標準差（0.305）反映的是答對與答錯，不是模型穩不穩。',
          '召回率、F1、R² 這類指標，一筆資料算不出來。',
          '資料有一百萬筆時，留一法要訓練一百萬次，沒有人會這樣做。',
        ] },
        { type: 'p', text: '實務上的起點是 5 折或 10 折：訓練用掉八到九成資料，次數也負擔得起。模型訓練一次要好幾個小時的話，用 3 折，甚至回到切一次，都是合理的取捨。' },
      ],
    },
    {
      id: 'ml20-time', title: '資料有先後：不能用未來猜過去',
      blocks: [
        { type: 'p', text: '店長還有一個問題：開張 60 週，每週租出的帳篷慢慢變多，接下來 12 週要準備幾頂？候選的模型是 1 到 4 次的多項式（ML06）。這時打散會出事：第 20 週當考題時，第 19 週和第 21 週都在訓練資料裡，模型只要把兩邊連起來就好。可是真正要用的時候，「下一週」的後面什麼都沒有。' },
        { type: 'p', text: '時間序列切分（time series split）照真實的情況考：永遠用前面的訓練，考後面緊接著的一段。60 週裡，測試集是最後 12 週，不是隨機抽的；前 48 週切 3 折，每折考 12 週：先用第 1–12 週考第 13–24 週，再用第 1–24 週考第 25–36 週，最後用第 1–36 週考第 37–48 週。' },
        { type: 'example', id: 'ml20-x-time' },
        { type: 'p', text: '按「比較模型」，同樣四個模型，切法不同，答案就相反（3 折，平均 RMSE，單位是頂）：' },
        { type: 'table', head: ['模型', '先打散', '照時間切', '最後 12 週（測試集）'], rows: [
          ['1 次', '5.13', '**9.81**', '3.65'],
          ['2 次', '3.62', '10.59', '15.24'],
          ['3 次', '3.61', '12.40', '25.82'],
          ['4 次', '**2.78**', '28.94', '18.39'],
        ] },
        { type: 'p', text: '打散的交叉驗證說 4 次最好，誤差只有 2.78 頂；真的拿去預測最後 12 週，平均錯 18.39 頂。照時間切的分數難看得多，選出來的直線卻只錯 3.65 頂。難看的分數是誠實的：預測未來本來就比填中間的空格難。' },
        { type: 'example', id: 'ml20-e-time' },
        { type: 'callout', tone: 'warning', title: '考的長度要和用途一樣長', text: '要預測 12 週，每一折就考 12 週。把折數改成 8，每折只考 5 週，「照時間切」會改選 2 次：它預測近的還行，預測 12 週就彎過頭了。直線和 2 次在 3 折的差距也不大（9.81 與 10.59，標準差 3.15 與 4.63），分不出高下時，選簡單的那個比較保險。' },
      ],
    },
    {
      id: 'ml20-final', title: '選好了，才打開測試集',
      blocks: [
        { type: 'p', text: '有了可靠的分數，就能公平地比較模型：每個模型用**同樣的折**，考題一樣，差別才來自模型。打開「四個模型，同樣的 5 折」。準確率最高的是邏輯迴歸 0.885 ± 0.062，k-NN 的三個是 0.844、0.854、0.834。' },
        { type: 'example', id: 'ml20-x-final' },
        { type: 'p', text: '先別急著下結論，再看兩件事。第一，一律猜「入住」就有 79 ÷ 96 ＝ 82.3%，k = 15 的 0.834 幾乎沒有比較好。第二，邏輯迴歸只領先 0.03，比標準差 0.062 小，這批資料還不足以說它「一定」比較好。' },
        { type: 'list', ordered: true, items: [
          '先把測試集留起來，之後的每一步都不碰它。',
          '剩下的資料做交叉驗證，比較模型、特徵與設定，想試幾次都可以。',
          '選定一個，用測試集以外的全部資料重新訓練一次。',
          '在測試集上評一次分，把這個分數報告出去。',
        ] },
        { type: 'p', text: '照這個順序，邏輯迴歸用 96 筆重新訓練，在 24 筆測試資料上的準確率是 0.875。為什麼只能評一次？假設你看了測試分數不滿意，換一個設定再看、再換，直到分數好看為止：這個分數就是「挑出來的最好運氣」，測試集已經變成另一個驗證集，再也沒有資料能告訴你真正的表現。' },
        { type: 'callout', tone: 'tip', title: '本課沒有涵蓋的', text: '同一個客人有好幾筆訂位時，要把同一個人放在同一折（`GroupKFold`）；想再穩一點，可以換種子重做好幾輪（`RepeatedStratifiedKFold`）。用交叉驗證挑設定、又想要不偏頗的分數，要用 ML22 的巢狀交叉驗證。' },
      ],
    },
  ],
  examples: [
    { id: 'ml20-e-score', title: '用 cross_val_score 比較三個模型', description: '300 筆模擬的訂位，留 60 筆當測試集，其他做分層 5 折；選出平均最好的，最後才看測試集。', code: { Python: code`import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import (
    StratifiedKFold, cross_val_score, train_test_split)
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(20)
lead = rng.gamma(3, 8, 300)                # days ahead
people = rng.integers(1, 9, 300)
late = 0.1 * lead + 0.25 * people + rng.logistic(0, 0.6, 300)
X, y = np.column_stack([lead, people]), (late > 5).astype(int)

X_rest, X_test, y_rest, y_test = train_test_split(
    X, y, test_size=0.2, random_state=0, stratify=y)
folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=1)

models = {"logistic": LogisticRegression(),
          "1-NN": KNeighborsClassifier(1),
          "15-NN": KNeighborsClassifier(15)}
means = {}
for name, model in models.items():
    pipe = make_pipeline(StandardScaler(), model)
    s = cross_val_score(pipe, X_rest, y_rest, cv=folds)
    means[name] = s.mean()
    print(f"{name:8} {s.round(4).tolist()}")
    print(f"{'':8} {s.mean():.4f} +/- {s.std():.4f}")

best = max(means, key=means.get)
final = make_pipeline(StandardScaler(), models[best])
final.fit(X_rest, y_rest)         # all rows but the test set
print(f"{best}, test set: {final.score(X_test, y_test):.4f}")` }, output: 'logistic [0.8958, 0.9375, 0.875, 0.9792, 0.9792]\n         0.9333 +/- 0.0425\n1-NN     [0.8958, 0.9167, 0.875, 0.9792, 0.8958]\n         0.9125 +/- 0.0358\n15-NN    [0.8958, 0.8958, 0.875, 0.9375, 0.9583]\n         0.9125 +/- 0.0306\nlogistic, test set: 0.8667' },
    { id: 'ml20-e-folds', title: '三種切法，各切出什麼', description: '12 筆依提前天數排好的訂位，其中 3 筆取消；看每一折考哪幾列、有幾筆取消。', code: { Python: code`import numpy as np
from sklearn.model_selection import KFold, StratifiedKFold

# twelve bookings, shortest lead time first: 1 = cancelled
y = np.array([0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0])
X = np.arange(12).reshape(-1, 1)

cuts = {"KFold": KFold(n_splits=3),
        "KFold, shuffled": KFold(n_splits=3, shuffle=True,
                                 random_state=0),
        "StratifiedKFold": StratifiedKFold(n_splits=3)}
for name, cut in cuts.items():
    print(name)
    for train, test in cut.split(X, y):
        rows = (test + 1).tolist()         # rows count from 1
        print(f"  score on {rows}, cancelled {y[test].sum()}")` }, output: 'KFold\n  score on [1, 2, 3, 4], cancelled 0\n  score on [5, 6, 7, 8], cancelled 1\n  score on [9, 10, 11, 12], cancelled 2\nKFold, shuffled\n  score on [5, 7, 11, 12], cancelled 1\n  score on [2, 3, 8, 9], cancelled 1\n  score on [1, 4, 6, 10], cancelled 1\nStratifiedKFold\n  score on [1, 2, 3, 8], cancelled 1\n  score on [4, 5, 6, 10], cancelled 1\n  score on [7, 9, 11, 12], cancelled 1' },
    { id: 'ml20-e-time', title: '打散與照時間切，選出不同的次數', description: '頁面上同樣的 60 週。照時間切的數字和頁面完全相同；打散的種子做法不同，所以數字略有差別，選出的次數一樣。', code: { Python: code`import numpy as np
from numpy.polynomial import Polynomial
from sklearn.model_selection import KFold, TimeSeriesSplit

tents = np.array([
    27, 32, 29, 34, 30, 36, 34, 38, 37, 35, 35, 37, 35, 33, 36,
    28, 34, 39, 35, 30, 36, 34, 32, 32, 34, 36, 35, 40, 35, 40,
    35, 35, 41, 43, 49, 45, 48, 45, 50, 53, 52, 57, 59, 58, 58,
    58, 61, 57, 63, 59, 61, 58, 58, 58, 62, 60, 60, 62, 57, 61,
])
week = np.arange(1, 61)
past, last = slice(0, 48), slice(48, 60)    # 12 weeks wait

def rmse(degree, train, test):
    line = Polynomial.fit(week[train], tents[train], degree)
    return np.sqrt(np.mean((line(week[test]) - tents[test]) ** 2))

cuts = {"shuffled": KFold(3, shuffle=True, random_state=0),
        "in time": TimeSeriesSplit(3)}
for name, cut in cuts.items():
    means = {d: np.mean([rmse(d, a, b)
                         for a, b in cut.split(week[past])])
             for d in [1, 2, 3, 4]}
    best = min(means, key=means.get)
    print(name, [f"{m:.2f}" for m in means.values()])
    print(f"  picks degree {best}: last weeks "
          f"{rmse(best, past, last):.2f}")` }, output: 'shuffled [\'5.32\', \'3.68\', \'3.36\', \'2.75\']\n  picks degree 4: last weeks 18.39\nin time [\'9.81\', \'10.59\', \'12.40\', \'28.94\']\n  picks degree 1: last weeks 3.65' },
  ],
  ml: {
    datasets: [bookings, weeks],
    explorers: [
      { type: 'cv', id: 'ml20-x-cuts', title: '96 筆訂位切成 5 折', description: '換切法、折數與種子，看每一折考哪些列、有幾筆取消。', dataset: 'ml20-bookings', views: ['folds', 'table'], models: [classifiers[0]], cuts: ['shuffled', 'stratified', 'in-order', 'loo'], k: 5, seed: 1, metric: 'accuracy' },
      { type: 'cv', id: 'ml20-x-scores', title: '每一折的分數', description: '看一個模型在每一折的分數；再換 20 個種子，比較「只切一次」與「k 折平均」各晃動多少。', dataset: 'ml20-bookings', views: ['scores', 'seeds'], models: classifiers, cuts: ['stratified', 'shuffled', 'loo'], k: 5, seed: 1, metric: 'accuracy' },
      { type: 'cv', id: 'ml20-x-time', title: '用前面的週，猜後面的週', description: '橫向是週次，由早到晚。比較照時間切與先打散，再看四個模型的分數怎麼變。', dataset: 'ml20-weeks', views: ['folds', 'compare', 'scores', 'table'], models: [1, 2, 3, 4].map(n => ({ label: `${n} 次多項式`, model: curve(n) })), cuts: ['time', 'shuffled'], k: 3, seed: 1, metric: 'rmse', time: 'week' },
      { type: 'cv', id: 'ml20-x-final', title: '四個模型，同樣的 5 折', description: '比較四個模型的平均與標準差；選定之後，才按「用測試集評一次分」。', dataset: 'ml20-bookings', views: ['compare'], models: classifiers, cuts: ['stratified', 'shuffled'], k: 5, seed: 1, metric: 'accuracy' },
    ],
    exercises: [
      {
        id: 'ml20-m-count', kind: 'table', title: '先用紙筆，算每一折幾筆',
        statement: '測試集以外有 96 筆訂位。先用紙筆算出下面的筆數，再用「96 筆訂位切成 5 折」的表格對答案。',
        blanks: [
          { id: 'eight', label: 'K 折，k = 8：每次用幾筆訓練', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: { kind: 'kfold', k: 8, seed: 1 } }, fold: 1, part: 'train' }, answer: 84 },
          { id: 'first', label: 'K 折，k = 10：第 1 折考幾筆', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: { kind: 'kfold', k: 10, seed: 1 } }, fold: 1, part: 'test' }, answer: 10 },
          { id: 'last', label: 'K 折，k = 10：第 10 折考幾筆', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: { kind: 'kfold', k: 10, seed: 1 } }, fold: 10, part: 'test' }, answer: 9 },
          { id: 'loo', label: '留一法：每次用幾筆訓練', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: { kind: 'loo' } }, fold: 1, part: 'train' }, answer: 95 },
        ],
        hints: ['96 ÷ 8 ＝ 12，考 12 筆，其他的拿來訓練。', '96 ÷ 10 ＝ 9 餘 6：多出來的 6 筆，前 6 折各多拿一筆。'],
        explanation: 'k = 8 剛好整除，每折考 12 筆、訓練 84 筆。k = 10 時餘 6，前 6 折各考 10 筆，後 4 折各考 9 筆：6 × 10 ＋ 4 × 9 ＝ 96。留一法每次考 1 筆，用其他 95 筆訓練，一共要訓練 96 次。',
        mistakes: [
          { answer: { eight: '12', first: '10', last: '9', loo: '1' }, why: '把「考幾筆」和「訓練幾筆」弄反了。' },
          { answer: { eight: '84', first: '9', last: '15', loo: '95' }, why: '把餘下的 6 筆全部丟給最後一折；實際上是前 6 折各多一筆。' },
          { answer: { eight: '105', first: '12', last: '12', loo: '119' }, why: '用全部 120 筆去切，忘了測試集的 24 筆不參與。' },
        ],
      },
      {
        id: 'ml20-m-rare', kind: 'table', title: '哪一折沒有取消？',
        statement: '用「96 筆訂位切成 5 折」，先按「恢復預設設定」，再把折數改成 10。切法依序換成「照資料順序」、「先打散」（種子 1）與「分層」（種子 1），讀出評分的列裡有幾筆「取消」。',
        blanks: [
          { id: 'order', label: '照資料順序：第 10 折', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: { kind: 'kfold', k: 10 } }, fold: 10, part: 'test', value: yes }, answer: 8 },
          { id: 'sixth', label: '先打散：第 6 折', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: { kind: 'kfold', k: 10, seed: 1 } }, fold: 6, part: 'test', value: yes }, answer: 0 },
          { id: 'seventh', label: '先打散：第 7 折', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: { kind: 'kfold', k: 10, seed: 1 } }, fold: 7, part: 'test', value: yes }, answer: 4 },
          { id: 'even', label: '分層：第 6 折', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: stratified(10) }, fold: 6, part: 'test', value: yes }, answer: 2 },
          { id: 'less', label: '分層：第 7 折', query: { of: 'fold-rows', dataset: 'ml20-bookings', cv: { model: logistic, folds: stratified(10) }, fold: 7, part: 'test', value: yes }, answer: 1 },
        ],
        hints: ['看圖下面的表格，最後一欄就是「取消」的筆數。', '17 筆取消分給 10 折，分層時每一折只會是 1 筆或 2 筆。'],
        explanation: '照順序切，17 筆取消有 8 筆擠在最後一折，因為提前越多天訂的越常取消。打散之後第 6 折還是 0 筆，這一折算不出召回率。分層讓 17 筆平均散開：7 折各 2 筆、3 折各 1 筆。',
        mistakes: [
          { answer: { order: '8', sixth: '2', seventh: '1', even: '0', less: '4' }, why: '把「先打散」和「分層」看反了。' },
          { answer: { order: '11', sixth: '0', seventh: '4', even: '2', less: '1' }, why: '第一格看的是 5 折時的最後一折，折數沒有改成 10。' },
          { answer: { order: '9', sixth: '10', seventh: '9', even: '10', less: '9' }, why: '看成「評分」那一欄的總筆數。' },
        ],
      },
      {
        id: 'ml20-m-mean', kind: 'table', title: '自己算平均與標準差',
        statement: '用「每一折的分數」，先按「恢復預設設定」，把折數改成 4（邏輯迴歸、分層、種子 1、準確率）。展開「每一折的數字」讀出第 2 折，再用紙筆或計算機從四個分數算平均與標準差，最後和頁面對照。容許誤差 0.003。',
        blanks: [
          { id: 'second', label: '第 2 折的準確率', query: { of: 'cv-fold', dataset: 'ml20-bookings', cv: { model: logistic, folds: stratified(4) }, metric: 'accuracy', fold: 2 }, answer: 0.958, tolerance: 0.003 },
          { id: 'mean', label: '四折的平均', query: { of: 'cv-mean', dataset: 'ml20-bookings', cv: { model: logistic, folds: stratified(4) }, metric: 'accuracy' }, answer: 0.896, tolerance: 0.003 },
          { id: 'sd', label: '四折的標準差', query: { of: 'cv-sd', dataset: 'ml20-bookings', cv: { model: logistic, folds: stratified(4) }, metric: 'accuracy' }, answer: 0.047, tolerance: 0.003 },
        ],
        hints: ['四個分數是 22、23、21、20 除以 24。', '標準差：四個「分數減平均」各自平方，加起來除以 4，再開根號。'],
        explanation: '四個分數是 0.917、0.958、0.875、0.833，平均 0.896。離平均的差是 0.021、0.063、−0.021、−0.063，平方的平均大約 0.00217，開根號是 0.047。對外報告 0.896 ± 0.047。',
        mistakes: [
          { answer: { second: '0.958', mean: '0.896', sd: '0.054' }, why: '除以「折數減 1」算的是樣本標準差；本課和 NumPy 的 `std()` 都除以折數。' },
          { answer: { second: '0.958', mean: '0.958', sd: '0.047' }, why: '把最高的那一折當成平均。' },
          { answer: { second: '0.947', mean: '0.885', sd: '0.062' }, why: '折數還是 5，沒有改成 4。' },
        ],
      },
      {
        id: 'ml20-m-ahead', kind: 'table', title: '只考五週，會選錯嗎？',
        statement: '用「用前面的週，猜後面的週」，先按「恢復預設設定」，把折數改成 8，切法維持「時間序列切分」。先看「怎麼切」，再看「比較模型」，分數用 RMSE；最後一格按「用測試集評一次分」。RMSE 容許誤差 0.02。',
        blanks: [
          { id: 'train', label: '第 1 折用幾週訓練', query: { of: 'fold-rows', dataset: 'ml20-weeks', cv: { model: curve(1), folds: ahead(8), time: 'week' }, fold: 1, part: 'train' }, answer: 8 },
          { id: 'block', label: '每一折考幾週', query: { of: 'fold-rows', dataset: 'ml20-weeks', cv: { model: curve(1), folds: ahead(8), time: 'week' }, fold: 8, part: 'test' }, answer: 5 },
          { id: 'one', label: '1 次多項式的平均 RMSE', query: { of: 'cv-mean', dataset: 'ml20-weeks', cv: { model: curve(1), folds: ahead(8), time: 'week' }, metric: 'rmse' }, answer: 6.39, tolerance: 0.02 },
          { id: 'two', label: '2 次多項式的平均 RMSE', query: { of: 'cv-mean', dataset: 'ml20-weeks', cv: { model: curve(2), folds: ahead(8), time: 'week' }, metric: 'rmse' }, answer: 5.74, tolerance: 0.02 },
          { id: 'test', label: '平均最好的那一個，測試集的 RMSE', query: { of: 'cv-test', dataset: 'ml20-weeks', cv: { model: curve(2), folds: ahead(8), time: 'week' }, metric: 'rmse' }, answer: 15.24, tolerance: 0.02 },
        ],
        hints: ['48 週分成 8 折加上最前面的一段：48 ÷ 9 ＝ 5 餘 3，餘下的 3 週併進第 1 折的訓練資料。', 'RMSE 是誤差，越小越好。'],
        explanation: '每折只考 5 週時，2 次（5.74）贏過 1 次（6.39）。可是測試集要一次預測 12 週，2 次曲線越彎越遠，平均錯 15.24 頂，直線只錯 3.65 頂。切法照了時間，考的長度卻和用途不同，還是會選錯。',
        mistakes: [
          { answer: { train: '8', block: '5', one: '6.39', two: '5.74', test: '3.65' }, why: '3.65 是 1 次的測試分數。平均最好的是 2 次；先看測試分數再決定選誰，就是用測試集挑模型。' },
          { answer: { train: '12', block: '12', one: '9.81', two: '10.59', test: '3.65' }, why: '折數還是 3，沒有改成 8。' },
          { answer: { train: '5', block: '5', one: '6.39', two: '5.74', test: '15.24' }, why: '忘了除不盡的 3 週會併進第 1 折的訓練資料：5 ＋ 3 ＝ 8。' },
        ],
      },
      {
        id: 'ml20-m-recall', kind: 'table', title: '換一個指標，名次就換',
        statement: '漏掉一筆取消，帳篷就白白空一天，所以店長更在意召回率。用「四個模型，同樣的 5 折」，先按「恢復預設設定」，把「分數」改成召回率，填前三格。最後一格回到「每一折的分數」（恢復預設設定），用準確率逐折比較。召回率容許誤差 0.005。',
        blanks: [
          { id: 'logistic', label: '邏輯迴歸的平均召回率', query: { of: 'cv-mean', dataset: 'ml20-bookings', cv: { model: logistic, folds: stratified(5) }, metric: 'recall' }, answer: 0.483, tolerance: 0.005 },
          { id: 'nearest', label: 'k-NN（k = 1）的平均召回率', query: { of: 'cv-mean', dataset: 'ml20-bookings', cv: { model: nearest(1), folds: stratified(5) }, metric: 'recall' }, answer: 0.6, tolerance: 0.005 },
          { id: 'fifteen', label: 'k-NN（k = 15）的平均召回率', query: { of: 'cv-mean', dataset: 'ml20-bookings', cv: { model: nearest(15), folds: stratified(5) }, metric: 'recall' }, answer: 0.067, tolerance: 0.005 },
          { id: 'wins', label: '準確率：邏輯迴歸有幾折高於 k-NN（k = 1），平手不算', query: { of: 'cv-wins', dataset: 'ml20-bookings', cv: { model: logistic, folds: stratified(5) }, other: nearest(1), metric: 'accuracy' }, answer: 3 },
        ],
        hints: ['四個模型用的是同樣的折，所以可以一折對一折地比。', '第 3 折兩個模型都是 0.947，這一折是平手。'],
        explanation: '看準確率，邏輯迴歸第一；看召回率，k = 1 的 0.600 最高，邏輯迴歸只有 0.483。k = 15 的準確率 0.834 看起來不差，召回率卻只有 0.067，幾乎每一筆都猜入住。逐折比較時，邏輯迴歸贏 3 折、輸 1 折、平手 1 折，領先並不穩。',
        mistakes: [
          { answer: { logistic: '0.885', nearest: '0.844', fifteen: '0.834', wins: '3' }, why: '前三格看的還是準確率。' },
          { answer: { logistic: '0.483', nearest: '0.600', fifteen: '0.067', wins: '4' }, why: '把平手的第 3 折也算成贏。' },
        ],
      },
      {
        id: 'ml20-m-which', kind: 'classify', title: '這個情境要怎麼切？',
        statement: '測試集都已經先留起來。為每個情境選最合適的切法。',
        categories: ['K 折，先打散', '分層 K 折', '時間序列切分', '留一法'],
        items: [
          { id: 'ml20-w-fraud', text: '一萬筆刷卡紀錄判斷是不是盜刷，其中 1% 是盜刷，各筆互不相關', answer: 1, why: '類別比例懸殊，分層才能讓每一折都有差不多的盜刷筆數。' },
          { id: 'ml20-w-power', text: '用過去兩年每天的用電量，預測下個月的用電量', answer: 2, why: '要預測未來，考題就必須在訓練資料之後。' },
          { id: 'ml20-w-rent', text: '同一個月調查的 5,000 間房子，用坪數與屋齡預測租金', answer: 0, why: '預測的是數字，沒有類別可以分層；同一個月的資料也沒有先後問題，打散就好。' },
          { id: 'ml20-w-rare', text: '只有 30 件出土陶器的年代與成分，用最簡單的模型預測年代，評分用平均絕對誤差', answer: 3, why: '資料極少、訓練很快，每次多留一筆來訓練都很珍貴；絕對誤差用一筆也算得出來。' },
          { id: 'ml20-w-churn', text: '同一天匯出的 2,000 位會員，8% 在問卷裡回答不續約，要比較模型的召回率', answer: 1, why: '不續約只占 8%，分層可以避免某一折幾乎沒有，召回率才算得穩。' },
          { id: 'ml20-w-stock', text: '用前幾週的銷量預測下一週要進多少貨', answer: 2, why: '打散會讓模型看到考題之後的週次，分數會好得不真實。' },
        ],
        hints: ['先問：模型用的時候，是不是要預測「以後」？是的話，其他都先放一邊。', '再問：要預測的是類別還是數字？資料有多少筆？'],
        explanation: '判斷的順序是：有時間先後，就照時間切；預測類別，用分層；預測數字，打散的 K 折就夠；資料只有幾十筆、模型又訓練得快，才考慮留一法。',
        mistakes: [
          { answer: { 'ml20-w-fraud': '0', 'ml20-w-power': '0', 'ml20-w-rent': '0', 'ml20-w-rare': '0', 'ml20-w-churn': '0', 'ml20-w-stock': '0' }, why: '每一種都用打散的 K 折，忽略了時間與類別比例。' },
          { answer: { 'ml20-w-fraud': '1', 'ml20-w-power': '2', 'ml20-w-rent': '1', 'ml20-w-rare': '3', 'ml20-w-churn': '1', 'ml20-w-stock': '2' }, why: '租金是數字，沒有類別可以分層。' },
        ],
      },
      {
        id: 'ml20-m-trust', kind: 'classify', title: '這個分數能信嗎？',
        statement: '下面是幾份報告的做法。判斷分數可以報告，還是哪裡出了問題。',
        categories: ['可以報告', '考題漏進了訓練', '測試集被用來挑選'],
        items: [
          { id: 'ml20-t-scale', text: '先用全部資料算平均與標準差做標準化，再切 5 折', answer: 1, why: '每一折的考題都參與了平均與標準差的計算；標準化要在折內只用訓練資料學。' },
          { id: 'ml20-t-pipe', text: '標準化與模型放在同一個 Pipeline，用 `cross_val_score` 得到 0.88 ± 0.03', answer: 0, why: '每一折都只用自己的訓練資料學標準化，平均與標準差也都寫了。' },
          { id: 'ml20-t-ten', text: '十個模型都在測試集上評分，報告最高的那一個', answer: 2, why: '最高分裡有挑選的運氣；測試集這時的角色是驗證集。' },
          { id: 'ml20-t-days', text: '預測明天的來客數，把三年的每日資料打散切 10 折', answer: 1, why: '考題前後幾天的資料都在訓練裡，等於用未來猜過去。' },
          { id: 'ml20-t-once', text: '交叉驗證選定模型，用測試集以外的資料重新訓練，在測試集評了一次', answer: 0, why: '測試集只在最後用一次，而且沒有影響任何選擇。' },
          { id: 'ml20-t-back', text: '測試分數不理想，回頭加了兩個特徵，再評一次，分數變高就報告', answer: 2, why: '第二次的改動是看著測試分數做的，這個分數已經偏樂觀。' },
        ],
        hints: ['問自己：評分用的那幾筆，有沒有用任何方式影響過訓練？', '再問：有沒有人看過測試分數之後，才做某個決定？'],
        explanation: '兩種問題要分開看。考題漏進訓練，是一折之內就不公平；測試集被用來挑選，是每次評分都公平，但挑了最好的那一次。前者靠 Pipeline 與正確的切法解決，後者靠「只看一次」的紀律。',
        mistakes: [
          { answer: { 'ml20-t-scale': '0', 'ml20-t-pipe': '0', 'ml20-t-ten': '2', 'ml20-t-days': '1', 'ml20-t-once': '0', 'ml20-t-back': '2' }, why: '切折之前先標準化，考題的資訊已經混進平均與標準差。' },
          { answer: { 'ml20-t-scale': '1', 'ml20-t-pipe': '0', 'ml20-t-ten': '2', 'ml20-t-days': '1', 'ml20-t-once': '2', 'ml20-t-back': '0' }, why: '只評一次的沒有問題；看過分數再改、再評的才有問題。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml20-p-folds', title: '自己切分層 k 折',
      statement: '讀入 k 與每一列的類別，不使用 scikit-learn，把每一列分到 k 折裡。規則：每一類各自輪流發，該類別的第 1 列到第 1 折、第 2 列到第 2 折，發到第 k 折之後回到第 1 折；每一類都從第 1 折開始發。不打散。',
      inputFormat: '第一行是整數 k。第二行是每一列的類別，以空白分隔，第一個是第 1 列。',
      outputFormat: '每一折印一行：`fold i: ` 後面接這一折的列號（由小到大），再接 `|`，再接每一類的名稱與筆數（依名稱的字母順序），全部以空白分隔。k 小於 2 時只印 `k must be at least 2`。有類別的列數比 k 少時，只印 `class c has only n rows`（c 是類別、n 是它的列數；有好幾類時印字母順序最前面的）。',
      constraints: ['1 到 10000 列，類別是不含空白的文字', 'k 是整數，可能小於 2'],
      samples: [
        { kind: 'normal', input: '3\nno no no no no no no yes no yes yes no\n', output: 'fold 1: 1 4 7 8 | no 3 yes 1\nfold 2: 2 5 9 10 | no 3 yes 1\nfold 3: 3 6 11 12 | no 3 yes 1', note: '範例裡的 12 筆訂位：每折都有 1 筆 yes' },
      ],
      tests: [
        { kind: 'normal', input: '2\nred red blue red blue green red green blue red\n', output: 'fold 1: 1 3 4 6 9 10 | blue 2 green 1 red 3\nfold 2: 2 5 7 8 | blue 1 green 1 red 2', note: '三類；每一類都從第 1 折開始發，所以第 1 折比較多' },
        { kind: 'edge', input: '2\na b a b\n', output: 'fold 1: 1 2 | a 1 b 1\nfold 2: 3 4 | a 1 b 1', note: '兩類交錯：不分類別直接輪流發，每一折會只有一類' },
        { kind: 'edge', input: '5\nyes yes yes yes yes\n', output: 'fold 1: 1 | yes 1\nfold 2: 2 | yes 1\nfold 3: 3 | yes 1\nfold 4: 4 | yes 1\nfold 5: 5 | yes 1', note: '只有一類，k 剛好等於列數' },
        { kind: 'error', input: '4\nno yes no no yes no no yes no no\n', output: 'class yes has only 3 rows', note: '3 筆 yes 分不到 4 折' },
        { kind: 'error', input: '1\nno yes no yes\n', output: 'k must be at least 2', note: '只有一折，就沒有資料可以訓練' },
      ],
      hints: [
        '用一個字典記住「每一類已經發了幾列」，下一列就放到 `已發的列數 % k` 那一折。',
        '先檢查 k，再檢查每一類的列數；`sorted(set(labels))` 是依字母順序的類別。',
        '`print("fold 1:", *rows, "|", counts)` 會在每一項之間自動加上一個空白。',
      ],
      solution: { Python: code`import sys

k = int(sys.stdin.readline())
labels = sys.stdin.readline().split()
kinds = sorted(set(labels))
few = next((c for c in kinds if labels.count(c) < k), None)

if k < 2:
    print("k must be at least 2")
elif few is not None:
    print(f"class {few} has only {labels.count(few)} rows")
else:
    folds = [[] for _ in range(k)]
    seen = {c: 0 for c in kinds}
    for row, label in enumerate(labels, start=1):
        folds[seen[label] % k].append(row)    # 每一類各自輪流發
        seen[label] += 1
    for i, rows in enumerate(folds, start=1):
        here = [labels[r - 1] for r in rows]
        counts = " ".join(f"{c} {here.count(c)}" for c in kinds)
        print(f"fold {i}:", *rows, "|", counts)` },
      judge: 'none',
    },
    {
      id: 'ml20-p-weeks', title: '照時間切，選次數，再預測下一週',
      statement: '讀入每週的數字與幾個候選的多項式次數，用 `TimeSeriesSplit` 做 k 折，算每個次數的 RMSE 平均與標準差，選平均最小的，最後用全部的資料重新訓練，預測下一週。曲線用 NumPy 的 `Polynomial.fit`。',
      inputFormat: '第一行是折數 k。第二行是候選的次數，以空白分隔、不重複，不一定照大小。接下來是 CSV，欄名是 `week,value`，已經照週次排好，週次連續但不一定從 1 開始。',
      outputFormat: '次數由小到大各印一行：次數、RMSE 的平均、標準差（除以折數），都印到小數第二位；第一折的訓練資料少於「次數 ＋ 1」列時，改印次數與 `skipped`。接著印 `best` 與選出的次數（平均相同時選小的），再印 `next` 與下一週的預測（小數第二位）。每個次數都被跳過時，最後只印 `no usable degree`。資料少於 2 × (k ＋ 1) 列時，只印 `not enough weeks`。',
      constraints: ['2 ≤ k ≤ 10，次數是 1 到 5', '最多 500 列，沒有缺值'],
      samples: [
        { kind: 'normal', input: '3\n1 2\nweek,value\n1,20\n2,23\n3,22\n4,27\n5,26\n6,30\n7,33\n8,31\n9,36\n10,37\n11,41\n12,40\n', output: '1 2.10 0.83\n2 8.98 10.24\nbest 1\nnext 43.00', note: '12 週切 3 折：先用 3 週考接下來 3 週，2 次曲線在第一折彎得太遠' },
      ],
      tests: [
        { kind: 'normal', input: '2\n2 1\nweek,value\n1,10\n2,13\n3,18\n4,25\n5,33\n6,45\n7,58\n8,74\n9,90\n10,110\n11,131\n', output: '1 22.54 5.02\n2 2.68 1.07\nbest 2\nnext 154.56', note: '越長越快的資料，2 次才跟得上；候選的次數沒有照大小' },
        { kind: 'edge', input: '4\n3 1\nweek,value\n5,12\n6,15\n7,13\n8,17\n9,16\n10,20\n11,19\n12,22\n13,24\n14,23\n', output: '1 1.99 1.47\n3 skipped\nbest 1\nnext 25.33', note: '第一折只有 2 列，3 次曲線訓練不出來；週次從 5 開始' },
        { kind: 'error', input: '3\n5 4\nweek,value\n1,4\n2,7\n3,5\n4,9\n5,8\n6,12\n7,11\n8,10\n', output: '4 skipped\n5 skipped\nno usable degree', note: '第一折只有 2 列，兩個次數都不能用' },
        { kind: 'error', input: '5\n1\nweek,value\n1,4\n2,7\n3,5\n4,9\n5,8\n6,12\n7,11\n8,10\n', output: 'not enough weeks', note: '5 折至少要 12 列' },
      ],
      hints: [
        '`TimeSeriesSplit(n_splits=k).split(week)` 每次給兩組位置：前面的訓練、緊接著的評分。',
        '`Polynomial.fit(x, y, degree)` 回傳一個可以直接呼叫的曲線；`np.std` 預設就是除以個數。',
        '常見錯誤（測資會抓到）：用打散的 `KFold`、把所有折的誤差混在一起算一個 RMSE、預測時沒有用全部的資料重新訓練。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd
from numpy.polynomial import Polynomial
from sklearn.model_selection import TimeSeriesSplit

k = int(sys.stdin.readline())
degrees = sorted(int(d) for d in sys.stdin.readline().split())
data = pd.read_csv(sys.stdin)
week = data["week"].to_numpy(dtype=float)
value = data["value"].to_numpy(dtype=float)

def rmse(degree, train, test):
    curve = Polynomial.fit(week[train], value[train], degree)
    miss = value[test] - curve(week[test])
    return np.sqrt(np.mean(miss ** 2))

if len(data) < 2 * (k + 1):
    print("not enough weeks")
else:
    folds = list(TimeSeriesSplit(n_splits=k).split(week))
    shortest = len(folds[0][0])            # 第一折的訓練資料最少
    best, best_mean = None, np.inf
    for degree in degrees:
        if shortest < degree + 1:
            print(degree, "skipped")
            continue
        scores = [rmse(degree, a, b) for a, b in folds]
        mean = np.mean(scores)
        print(f"{degree} {mean:.2f} {np.std(scores):.2f}")
        if mean < best_mean:               # 並列時留下次數小的
            best, best_mean = degree, mean
    if best is None:
        print("no usable degree")
    else:
        curve = Polynomial.fit(week, value, best)
        print(f"best {best}")
        print(f"next {curve(week[-1] + 1):.2f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml20-q-count', prompt: '200 筆資料先留 40 筆當測試集，其他做 8 折交叉驗證。模型要訓練幾次，每次用幾筆？',
      options: ['8 次，每次 175 筆', '8 次，每次 140 筆', '7 次，每次 160 筆', '8 次，每次 20 筆'],
      answer: 1, explanation: '參與切折的是 160 筆，每折 20 筆當考題，其他 140 筆訓練，輪流 8 次。175 是拿全部 200 筆去切，忘了測試集不參與；20 筆是考題的數量，不是訓練的數量；每一折都要輪到一次，所以是 8 次，不是 7 次。',
    },
    {
      id: 'ml20-q-sd', prompt: '模型甲的 5 折準確率是 0.86 ± 0.01，模型乙是 0.87 ± 0.09，兩者用同樣的折。最合理的說法是哪一個？',
      options: ['乙比較好，因為平均比較高', '甲一定比較好，因為標準差小的模型準確率一定高', '平均差不多，乙的表現隨考題晃動很大；只憑這些分不出誰比較準', '標準差不同，所以兩個平均不能拿來比較'],
      answer: 2, explanation: '差距 0.01 比乙的標準差 0.09 小得多，不能說乙比較準。甲比較穩，許多情境會因此選甲，但標準差小不代表準確率一定高。用同樣的折評分，平均正是用來比較的，只是要連同晃動一起看。',
    },
    {
      id: 'ml20-q-strata', prompt: '100 筆資料依類別排好：前 90 筆是「正常」，後 10 筆是「故障」。用不打散的 `KFold(n_splits=5)`，會發生什麼事？',
      options: ['每一折都有 2 筆故障', '前四折沒有故障，算不出召回率；第 5 折考故障時，訓練資料裡一筆故障都沒有', '程式會自動打散，所以沒有影響', '只有第 1 折的分數會偏低'],
      answer: 1, explanation: '每折 20 筆，後 10 筆故障全部落在第 5 折。前四折沒有故障可以考；輪到第 5 折時，訓練資料全是正常，模型不可能學會故障。每折 2 筆是 `StratifiedKFold` 的結果；`KFold` 要寫 `shuffle=True` 才會打散。',
    },
    {
      id: 'ml20-q-loo', prompt: '60 筆資料用留一法評分，指標是準確率。每一折的分數可能是哪些值？',
      options: ['0 到 1 之間的任何數', '1/60 的倍數', '只有 1，因為其他 59 筆都訓練過了', '只有 0 或 1'],
      answer: 3, explanation: '每一折只考一筆，不是答對（1）就是答錯（0）。把 60 個 0 與 1 平均起來，才會得到 1/60 的倍數。那一筆考題並不在訓練的 59 筆裡，所以完全可能答錯。',
    },
    {
      id: 'ml20-q-future', prompt: '預測下個月的電費，用打散的 10 折得到平均誤差 40 元；改用時間序列切分，平均誤差變成 130 元。該怎麼解讀？',
      options: ['模型在時間序列切分時壞掉了，應該用 40 元的結果', '取兩個數字的平均 85 元最公平', '130 元比較接近真正使用時的表現：打散時，考題前後的月份都在訓練資料裡', '時間序列切分的訓練資料比較少，所以它的結果沒有參考價值'],
      answer: 2, explanation: '實際使用時，下個月之後的資料還不存在，時間序列切分模擬的就是這件事。打散的分數低，是因為模型可以從前後月份猜中間。前幾折的訓練資料確實比較少，分數可能偏悲觀，但方向是對的；兩種數字回答的問題不同，不能拿來平均。',
    },
    {
      id: 'ml20-q-split', prompt: '這段程式印出什麼？',
      code: { language: 'Python', text: 'from sklearn.model_selection import TimeSeriesSplit\n\nfor train, test in TimeSeriesSplit(n_splits=2).split(range(6)):\n    print(train.tolist(), test.tolist())' },
      options: ['`[0, 1] [2, 3]` 與 `[0, 1, 2, 3] [4, 5]`', '`[2, 3, 4, 5] [0, 1]` 與 `[0, 1, 4, 5] [2, 3]`', '`[0, 1] [2, 3]` 與 `[2, 3] [4, 5]`', '`[0, 1, 2] [3, 4, 5]` 與 `[3, 4, 5] [0, 1, 2]`'],
      answer: 0, explanation: '6 筆切 2 折，會分成 3 段，每段 2 筆：先用第一段考第二段，再用前兩段考第三段，訓練資料越來越多。第二個選項拿後面的資料考前面的，是一般 K 折的樣子；第三個只留最近一段，要另外設定 `max_train_size`；最後一個的第二行是用未來猜過去。',
    },
    {
      id: 'ml20-q-final', prompt: '交叉驗證選出了模型丙。接下來最合適的是哪一個？',
      options: ['從 5 折的 5 個模型裡，挑分數最高的那一個直接上線', '用測試集以外的全部資料重新訓練丙，在測試集評一次分', '把丙和其他候選都在測試集評分，確認丙是第一名', '用測試集重新訓練丙，因為它還沒看過那些資料'],
      answer: 1, explanation: '折裡的模型都只看過一部分資料，任務已經完成；真正要用的是用全部可用資料重新訓練的那一個。把所有候選都拿去測試集比，等於又挑了一次；拿測試集來訓練，就沒有乾淨的資料可以評分了。',
    },
    {
      id: 'ml20-q-leak', prompt: '同事先用全部資料選出「和答案最相關的 10 個特徵」，再對這 10 個特徵做分層 10 折，得到 0.97。問題在哪裡？',
      options: ['10 折太多，應該改用 5 折', '分層 K 折不能和特徵選擇一起用', '沒有問題，交叉驗證本來就會防止過擬合', '選特徵時用到了每一折的考題；選特徵也要放進折內，只看訓練資料'],
      answer: 3, explanation: '選特徵是訓練的一部分。用全部資料選，考題的答案已經影響了特徵，分數會偏樂觀，特徵很多、資料很少時尤其嚴重。把選特徵與模型放進同一個 Pipeline，每一折就會各自重選。折數與分層都沒有錯；交叉驗證只防得了折內的訓練，防不了折外先做的事。',
    },
  ],
};
