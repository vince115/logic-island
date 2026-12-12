import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { TuneSetting } from '@/lib/ml/lesson';
import type { Space } from '@/lib/ml/tune';

const code = String.raw;

/**
 * ML22 超參數調整 (python-code + metric-explorer, science environment). Two made-up tables of 港邊市: 60 pieces of dough
 * (hours of proofing, height), and 100 guests of a raffle whose draw follows nothing at all, so whatever a search finds
 * there is luck. Every mean on the page is src/lib/ml/tune.ts's (tests/ml22-facts.test.ts recomputes the prose's numbers).
 * The Python examples make data of their own, so their numbers differ from the page's.
 */
const dough: MlDataset = {
  id: 'ml22-dough', title: '60 塊麵糰的發酵紀錄', note: '每一列是一塊麵糰；',
  columns: [
    { id: 'hours', label: '發酵時間', type: 'number', unit: '小時', decimals: 1 },
    { id: 'height', label: '高度', type: 'number', unit: '公釐', decimals: 1 },
  ],
  recipe: { seed: 10, count: 60, columns: { hours: { kind: 'uniform', min: 0, max: 6 }, height: { kind: 'polynomial', of: 'hours', coefficients: [25, -6, 9.5, -1.35], noise: 6 } } },
};
const raffle: MlDataset = {
  id: 'ml22-raffle', title: '歲末晚會的 100 張抽獎券', note: '每一列是一位來賓；中不中獎由種子決定，和到場時間、年齡都沒有關係。',
  columns: [
    { id: 'arrived', label: '到場時間', type: 'number', unit: '分' },
    { id: 'age', label: '年齡', type: 'number', unit: '歲' },
    { id: 'won', label: '抽獎', type: 'category', values: ['沒中', '中獎'] },
  ],
  recipe: { seed: 110, count: 100, columns: { arrived: { kind: 'uniform', min: 0, max: 90 }, age: { kind: 'uniform', min: 18, max: 75 }, won: { kind: 'pick', weights: { 沒中: 1, 中獎: 1 } } } },
};

const proofing = (degrees: number[], alphas: number[]): Space => ({
  model: { type: 'regression', spec: { features: ['hours'], target: 'height', split: { test: 0.2, seed: 1 }, degree: 3, scale: 'standard', model: { kind: 'ridge', alpha: 1 } } },
  axes: [{ setting: 'degree', values: degrees, range: { lo: 1, hi: 10, scale: 'linear' } }, { setting: 'alpha', values: alphas, range: { lo: 0.001, hi: 1000, scale: 'log' } }],
});
const fine = proofing([1, 2, 3, 5, 8], [0.001, 0.01, 0.1, 1, 10, 100]), coarse = proofing([2, 5, 8], [0.001, 1, 1000]);
const guesses: Space = {
  model: { type: 'classification', spec: { features: ['arrived', 'age'], target: 'won', split: { test: 0.3, seed: 1 }, scale: 'standard', model: { kind: 'knn', k: 1, metric: 'euclidean' } } },
  axes: [{ setting: 'k', values: [1, 3, 5, 7, 9, 11, 15, 21], range: { lo: 1, hi: 25, scale: 'linear' } }, { setting: 'distance', values: ['euclidean', 'manhattan'] }],
};
const bake = (k: number, seed = 1): TuneSetting => ({ space: fine, k, seed, metric: 'rmse' }), luck = (k: number): TuneSetting => ({ space: guesses, k, seed: 1, metric: 'accuracy' });

export const ML22: LessonContent = {
  lessonId: 'ML22',
  motivation: '港邊麵包坊想用發酵時間預測麵糰會長多高。模型選了多項式加上 Ridge，可是次數要幾次、懲罰要多強，程式不會自己決定。學徒憑感覺試了三組就挑一組；另一位同事寫了一個迴圈，連試三百組，拿最高的那個分數去報告。兩種做法都有問題：前者可能錯過好的設定，後者報告的是運氣。本課學有系統地搜尋設定，算清楚要付出多少訓練次數，並且用一份「根本猜不到」的抽獎資料，看清楚最好的分數為什麼不能直接相信。',
  sections: [
    {
      id: 'ml22-settings', title: '哪些數字要由你決定？',
      blocks: [
        { type: 'p', text: '模型裡有兩種數字。**參數**是訓練算出來的，例如迴歸的權重與截距。**超參數**（hyperparameter）是訓練開始之前就要給的，例如多項式的次數、Ridge 的懲罰強度 α、k-NN 的 k。前面的課已經用過很多，這一課學怎麼挑。' },
        { type: 'table', head: ['模型', '訓練算出來的參數', '要先給的超參數'], rows: [
          ['多項式＋Ridge（ML06、ML07）', '每一項的權重、截距', '次數、懲罰強度 α'],
          ['k-NN（ML08）', '沒有：它只記住訓練資料', 'k、距離的算法'],
          ['決策樹（ML11）', '每個節點問哪一欄、切在哪裡', '最大深度、葉子最少幾列'],
          ['SVM（ML14）', '界線的方向與位置', 'C、核函數、γ'],
        ] },
        { type: 'p', text: '為什麼不能讓訓練順便把超參數也算出來？因為訓練只看訓練資料的誤差。讓它自己選次數，它一定選最高次；讓它自己選 α，它一定選 0：兩者都讓訓練誤差最小，也最容易過擬合（ML06）。超參數要用**沒有參加訓練的資料**來挑，也就是 ML20 的交叉驗證。' },
        { type: 'callout', tone: 'note', title: '種子不是超參數', text: '切折的種子、初始值的種子也要在訓練前給，但它不代表模型的任何性質。挑一個「分數最高的種子」只是挑運氣。種子要先固定，再去比較設定。' },
      ],
    },
    {
      id: 'ml22-grid', title: '網格搜尋：每一組都試',
      blocks: [
        { type: 'p', text: '最直接的方法是網格搜尋（grid search）：每個超參數列出幾個值，全部配對，每一組都做一次交叉驗證。麵包坊的次數試 5 個值、α 試 6 個值，就有 5 × 6 ＝ 30 組。' },
        { type: 'p', text: '先算代價。60 塊麵糰留 12 塊當測試集，剩下 48 塊切 5 折，每一組要訓練 5 次；全部試完，再用 48 塊以最好的設定訓練最後一次：30 × 5 ＋ 1 ＝ 151 次。打開下面的網格，每一格是那一組的平均 RMSE，藍色越濃越好：' },
        { type: 'example', id: 'ml22-x-grid' },
        { type: 'p', text: '最好的是 5 次、α ＝ 0.1，平均 RMSE 6.615 公釐。不過不要只看冠軍，整張表能告訴你更多：' },
        { type: 'list', items: [
          '**α ＝ 100 那一欄整排都差**（12.6 以上）：懲罰太強，不管幾次都被壓成幾乎水平的線。',
          '**1 次那一列怎麼調 α 都沒有用**（最好也有 10.592）：直線彎不起來。',
          '**左下方有一大片差不多的**：另外有 5 組和冠軍只差不到 0.1，3 次、α ＝ 0.01 也只差 0.105，而冠軍五折的標準差是 1.653。這時選比較簡單的 3 次也很合理。',
          '**冠軍不在網格的邊上**。如果最好的剛好是你試過的最大或最小值，更好的可能在外面，要把範圍往那一邊擴大再搜一次。',
        ] },
        { type: 'p', text: '每加一個超參數，組數就乘上去。3 個超參數各試 10 個值是 1,000 組，5 折要訓練 5,001 次。' },
        { type: 'example', id: 'ml22-e-grid' },
        { type: 'p', text: '`GridSearchCV` 包辦了配對、切折、評分與最後的重新訓練。名稱 `ridge__alpha` 的意思是 Pipeline 裡 `ridge` 那一步的 `alpha`，中間是兩條底線。scikit-learn 一律把分數當成越大越好，所以誤差前面要加負號（`neg_root_mean_squared_error`），印出來時再轉回來。這次選中的 α 是 0.01，剛好是試過的最小值：照上面的規則，下一步該加試 0.001。' },
      ],
    },
    {
      id: 'ml22-random', title: '隨機搜尋：同樣的次數，試更多不同的值',
      blocks: [
        { type: 'p', text: '預算只夠試 9 組時，3 × 3 的網格在每個超參數上只試了 3 個值。隨機搜尋（random search）換一個想法：9 組都各自隨機抽，每一組的 α 都不一樣，就試到了 9 個不同的 α。' },
        { type: 'example', id: 'ml22-x-random' },
        { type: 'p', text: '看表格：網格試了 3 個次數、3 個 α；隨機試了 6 個次數、9 個 α。這就是隨機搜尋的好處：通常只有一兩個超參數真的重要，而你事先不知道是哪一個。網格把大部分的預算花在「重要的那個不變、只改不重要的」，隨機則是每一次都換。' },
        { type: 'p', text: 'α 要怎麼抽也有學問。α 從 0.001 到 1000 跨了六個十倍；均勻地抽，抽到 1 以下的機會只有千分之一，等於沒試過小的值。要用**對數尺度**：0.001 到 0.01、0.01 到 0.1……每一段十倍的機會都一樣。α、C、γ、學習率這種「差十倍才有感覺」的設定都用對數尺度；次數、深度、k 這種數個數的，用一般的尺度就好。' },
        { type: 'example', id: 'ml22-e-random' },
        { type: 'callout', tone: 'warning', title: '隨機搜尋不保證分數比較高', text: '頁面上的 9 組，網格最好 6.673，隨機最好 6.668。把抽樣的種子換過 1 到 20，隨機贏了 18 次，可是最多只贏 0.06 公釐，和五折的標準差相比根本是平手。它的價值是「重要的設定試到更多值」，不是每次都贏。' },
      ],
    },
    {
      id: 'ml22-flatter', title: '最好的分數，為什麼太好聽？',
      blocks: [
        { type: 'p', text: '現在換一份奇怪的資料。歲末晚會有 100 位來賓，記錄了到場時間、年齡，以及抽獎有沒有中。中不中獎完全是運氣，和前兩欄無關，所以任何模型在新的來賓身上，長期都只會猜對一半。' },
        { type: 'p', text: '用 k-NN 搜尋 8 個 k 與 2 種距離，共 16 組。最好的一組是 k ＝ 5、曼哈頓距離，5 折的平均準確率 **0.600**。看起來模型學到了一點東西？用先留起來的 30 位來賓評分，只有 0.400。' },
        { type: 'p', text: '沒有人作弊：每一折的考題都沒有參加訓練。問題出在「挑最好的」這個動作。16 組的分數有的運氣好、有的運氣差，在 0.400 到 0.600 之間晃動；挑最高的，就等於專挑運氣好的那一組。只看一份資料也可能是巧合，所以換 40 個種子重做 40 份抽獎資料，取平均：' },
        { type: 'table', head: ['40 份抽獎資料的平均', '準確率'], rows: [
          ['搜尋時最好的一組', '0.601'],
          ['巢狀交叉驗證（下一節）', '0.533'],
          ['測試集', '0.502'],
        ] },
        { type: 'p', text: '打開下面的探索器，按「越試越多」：每多試一組，「到目前最好的」只會升高或不變，絕對不會下降，即使資料裡什麼都沒有。試得越多，這個分數就越好聽。' },
        { type: 'example', id: 'ml22-x-luck' },
        { type: 'callout', tone: 'tip', title: '這不代表搜尋沒有用', text: '搜尋的目的是**選出設定**，它做得很好。只是選完之後，那個最好的分數不能再拿來回答「這個模型有多準」。麵糰的例子也一樣：搜尋時 6.615，測試集是 7.322。' },
      ],
    },
    {
      id: 'ml22-nested', title: '巢狀交叉驗證：連搜尋一起評分',
      blocks: [
        { type: 'p', text: '要知道真正的表現，評分用的資料就不能參加挑選。最簡單的辦法是 ML20 的做法：一開始留下測試集，選完只評一次。可是資料很少時，一份小小的測試集本身就晃得厲害。這時可以用巢狀交叉驗證（nested cross-validation），一層包一層：' },
        { type: 'list', ordered: true, items: [
          '外層把資料切成 5 折。第 1 折先收起來，只拿其他 4 折。',
          '在這 4 折裡面，再切 3 折做**一整次搜尋**，選出最好的設定。',
          '用這 4 折以選中的設定重新訓練，在收起來的第 1 折評分。',
          '換第 2 折收起來，從頭搜尋一次……最後平均 5 個外層的分數。',
        ] },
        { type: 'p', text: '在「分數可信嗎」裡看抽獎資料：巢狀的平均是 0.457，老實地告訴你「和亂猜差不多」。再看下面的表，外層五折選中的 k 分別是 21、1、3、3、9。換一批資料，冠軍就換人，也是沒有東西可學的徵兆。' },
        { type: 'p', text: '代價是訓練次數。16 組、外層 5 折、內層 3 折：每個外折要 16 × 3 ＋ 1 ＝ 49 次，一共 245 次；單層只要 81 次。' },
        { type: 'example', id: 'ml22-e-nested' },
        { type: 'p', text: '程式裡的關鍵是把**整個 `GridSearchCV` 當成一個模型**交給 `cross_val_score`：外層每一折都會重新搜尋一次。10 份資料各只有 100 列，另外造了 500 列新的來核對：搜尋時最好的分數平均 0.548，巢狀 0.492，新資料 0.504。巢狀不會剛好等於新資料的分數，但不會一直偏高。' },
        { type: 'callout', tone: 'warning', title: '巢狀不會給你一組設定', text: '五個外折可能選出五組不同的設定，不要從裡面挑分數最高的。巢狀評的是「用這套方法去搜尋，做出來的模型大約多好」。真正要用的設定，還是拿全部可用的資料再搜尋一次得到的那一組。' },
      ],
    },
    {
      id: 'ml22-budget', title: '預算有限：更聰明的搜尋，以及什麼時候該停',
      blocks: [
        { type: 'p', text: '訓練一次只要一毫秒，試三百組也無妨；訓練一次要兩小時，就得精打細算。下面四種方法，頁面上實作了前兩種，後兩種只比較成本與效益：' },
        { type: 'table', head: ['方法', '怎麼決定下一組', '能不能同時跑', '適合'], rows: [
          ['網格搜尋', '事先全部列好', '可以，每一組互不相干', '一兩個超參數、訓練很快'],
          ['隨機搜尋', '事先全部抽好', '可以，隨時能再加幾組', '三個以上的超參數，或不知道哪個重要'],
          ['逐次減半（successive halving）', '先用少量資料試很多組，只留前幾名加碼', '同一輪可以', '少量資料的名次大致可信'],
          ['貝氏最佳化（Bayesian optimization）', '看前面的結果，猜哪裡可能更好', '比較難，後面要等前面', '訓練很貴、次數很少'],
        ] },
        { type: 'p', text: '實際做的時候，建議的順序是：' },
        { type: 'list', ordered: true, items: [
          '先留測試集，先固定種子，先決定看哪一個指標。',
          '用很寬的範圍、對數尺度，隨機試 20 到 50 組。',
          '最好的落在邊上，就往外擴；落在中間，就縮小範圍再搜一輪。',
          '進步比各折的標準差小很多時就停。和冠軍差不多的設定裡，選最簡單或最快的。',
          '用選定的設定重新訓練，在測試集評一次，報告這個分數，也寫出總共試過幾組。',
        ] },
        { type: 'p', text: '第 4 點可以在「網格與隨機」的「越試越多」看到：第 1 組的 RMSE 是 6.748，試到第 40 組是 6.618，只進步了 0.13 公釐，不到標準差的十分之一。再試四百組也不會有奇蹟；想進步，該去找更多資料或更好的特徵（ML15）。' },
        { type: 'callout', tone: 'note', title: '前處理也要一起放進去', text: '標準化、選特徵、SMOTE（ML21）都要放在折內做，它們的設定也可以一起搜尋，例如特徵要留幾個。把整條流程包成一個 Pipeline 再交給搜尋，就是 ML23 的主題。' },
      ],
    },
  ],
  examples: [
    { id: 'ml22-e-grid', title: '用 GridSearchCV 找次數與懲罰', description: '120 塊模擬的麵糰，留 30 塊當測試集；12 組設定、5 折。', code: { Python: code`import numpy as np
from sklearn.linear_model import Ridge
from sklearn.model_selection import GridSearchCV, KFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

rng = np.random.default_rng(22)
hours = rng.uniform(0, 6, 120)
height = (25 - 6 * hours + 9.5 * hours**2 - 1.35 * hours**3
          + rng.normal(0, 6, 120))
X_rest, X_test, y_rest, y_test = train_test_split(
    hours.reshape(-1, 1), height, test_size=0.25, random_state=0)

pipe = Pipeline([("poly", PolynomialFeatures(include_bias=False)),
                 ("scale", StandardScaler()),
                 ("ridge", Ridge())])
grid = {"poly__degree": [1, 3, 5],
        "ridge__alpha": [0.01, 0.1, 1, 10]}
search = GridSearchCV(pipe, grid, scoring="neg_root_mean_squared_error",
                      cv=KFold(5, shuffle=True, random_state=1))
search.fit(X_rest, y_rest)

rmse = -search.cv_results_["mean_test_score"]   # back to an error
for degree, row in zip(grid["poly__degree"], rmse.reshape(3, 4)):
    print("degree", degree, " ".join(f"{v:6.2f}" for v in row))
print("fits:", len(rmse) * search.n_splits_ + 1)
print("best:", search.best_params_, f"{-search.best_score_:.2f}")
print(f"test RMSE: {-search.score(X_test, y_test):.2f}")` }, output: 'degree 1  11.46  11.47  11.47  11.57\ndegree 3   4.85   5.36   6.22   9.57\ndegree 5   4.88   4.95   5.08   7.23\nfits: 61\nbest: {\'poly__degree\': 3, \'ridge__alpha\': 0.01} 4.85\ntest RMSE: 6.63' },
    { id: 'ml22-e-random', title: '同樣 9 組：網格與隨機', description: '兩種搜尋用同樣的資料與折，比較各試了幾個不同的 α。`np.logspace(-3, 3, 61)` 是對數尺度上等距的 61 個值。', code: { Python: code`import numpy as np
from sklearn.linear_model import Ridge
from sklearn.model_selection import (
    GridSearchCV, KFold, RandomizedSearchCV)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

rng = np.random.default_rng(22)
hours = rng.uniform(0, 6, 90)
X = hours.reshape(-1, 1)
y = (25 - 6 * hours + 9.5 * hours**2 - 1.35 * hours**3
     + rng.normal(0, 6, 90))

pipe = Pipeline([("poly", PolynomialFeatures(include_bias=False)),
                 ("scale", StandardScaler()), ("ridge", Ridge())])
same = dict(scoring="neg_root_mean_squared_error",
            cv=KFold(5, shuffle=True, random_state=1))
grid = GridSearchCV(
    pipe, {"poly__degree": [2, 5, 8],
           "ridge__alpha": [0.001, 1, 1000]}, **same)
draws = RandomizedSearchCV(
    pipe, {"poly__degree": range(1, 11),
           "ridge__alpha": np.logspace(-3, 3, 61)},   # even in powers of 10
    n_iter=9, random_state=3, **same)

for name, s in [("grid", grid), ("random", draws)]:
    s.fit(X, y)
    alphas = sorted({float(a) for a in s.cv_results_["param_ridge__alpha"]})
    spread = s.cv_results_["std_test_score"][s.best_index_]
    print(f"{name:6} {len(s.cv_results_['params'])} settings,",
          f"{len(alphas)} values of alpha,",
          f"best {-s.best_score_:.2f} +/- {spread:.2f}")
    print("      ", " ".join(f"{a:.4g}" for a in alphas))` }, output: 'grid   9 settings, 3 values of alpha, best 5.39 +/- 0.44\n       0.001 1 1000\nrandom 9 settings, 9 values of alpha, best 5.34 +/- 0.49\n       0.001 0.003162 0.007943 0.01 0.1 0.1995 3.981 5.012 199.5' },
    { id: 'ml22-e-nested', title: '在純粹的運氣上搜尋', description: '10 份標籤與特徵無關的資料，每份 100 列：比較搜尋時最好的分數、巢狀交叉驗證，以及 500 列新資料上的準確率。', code: { Python: code`import numpy as np
from sklearn.model_selection import (
    GridSearchCV, StratifiedKFold, cross_val_score)
from sklearn.neighbors import KNeighborsClassifier

grid = {"n_neighbors": [1, 3, 5, 7, 9, 11, 15, 21],
        "metric": ["euclidean", "manhattan"]}
inner = StratifiedKFold(3, shuffle=True, random_state=1)
outer = StratifiedKFold(5, shuffle=True, random_state=1)

rows = []
for seed in range(10):
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(600, 2))
    y = rng.permutation(np.arange(600) % 2)       # a coin, not a pattern
    small, big = slice(0, 100), slice(100, None)  # 100 rows; 500 new
    search = GridSearchCV(KNeighborsClassifier(), grid, cv=outer)
    search.fit(X[small], y[small])
    honest = cross_val_score(
        GridSearchCV(KNeighborsClassifier(), grid, cv=inner),
        X[small], y[small], cv=outer)
    rows.append([search.best_score_, honest.mean(),
                 search.score(X[big], y[big])])
    print(seed, " ".join(f"{v:.3f}" for v in rows[-1]))

print("mean", " ".join(f"{v:.3f}" for v in np.mean(rows, axis=0)))
print("     best  nested  500 new rows")` }, output: '0 0.480 0.450 0.526\n1 0.640 0.610 0.534\n2 0.500 0.450 0.528\n3 0.530 0.460 0.490\n4 0.510 0.520 0.516\n5 0.570 0.450 0.488\n6 0.610 0.510 0.470\n7 0.480 0.460 0.490\n8 0.610 0.550 0.516\n9 0.550 0.460 0.484\nmean 0.548 0.492 0.504\n     best  nested  500 new rows' },
  ],
  ml: {
    datasets: [dough, raffle],
    explorers: [
      { type: 'tune', id: 'ml22-x-grid', title: '30 組設定，同樣的折', description: '每一格是一組設定的平均 RMSE。換折數與種子，看冠軍會不會換；選定之後，才按「用測試集評一次分」。', dataset: 'ml22-dough', views: ['grid', 'table'], space: fine, k: 5, inner: 3, seed: 1, draw: 1, metric: 'rmse' },
      { type: 'tune', id: 'ml22-x-random', title: '只試 9 組，怎麼試比較好？', description: '比較 3 × 3 的網格與隨機抽的 9 組；再按「越試越多」，看多試幾組能進步多少。', dataset: 'ml22-dough', views: ['random', 'progress'], space: coarse, k: 5, inner: 3, seed: 1, draw: 1, metric: 'rmse' },
      { type: 'tune', id: 'ml22-x-luck', title: '猜抽獎：搜尋找到的是什麼？', description: '中獎和到場時間、年齡都無關。比較搜尋時最好的分數、巢狀交叉驗證與測試集。', dataset: 'ml22-raffle', views: ['nested', 'progress', 'grid', 'table'], space: guesses, k: 5, inner: 3, seed: 1, draw: 1, metric: 'accuracy' },
    ],
    exercises: [
      {
        id: 'ml22-m-fits', kind: 'table', title: '先算要訓練幾次',
        statement: '先用紙筆算，再到探索器核對。每一次搜尋最後都要用最好的設定重新訓練一次，也要算進去。巢狀的內層是 3 折，每個外折搜尋完也要重新訓練一次。',
        blanks: [
          { id: 'grid', label: '麵糰：30 組、6 折', query: { of: 'tune-fits', dataset: 'ml22-dough', tune: bake(6) }, answer: 181 },
          { id: 'luck', label: '抽獎：16 組、4 折', query: { of: 'tune-fits', dataset: 'ml22-raffle', tune: luck(4) }, answer: 65 },
          { id: 'nested', label: '抽獎：16 組、外層 4 折、內層 3 折的巢狀', query: { of: 'tune-fits', dataset: 'ml22-raffle', tune: luck(4), inner: 3 }, answer: 196 },
        ],
        hints: ['組數 × 折數，再加最後一次。', '巢狀：先算一個外折要幾次（16 × 3 ＋ 1），再乘以外層的折數。'],
        explanation: '30 × 6 ＋ 1 ＝ 181；16 × 4 ＋ 1 ＝ 65；巢狀的每個外折是 16 × 3 ＋ 1 ＝ 49 次，4 個外折共 196 次。訓練一次要 10 分鐘的話，單層是 11 小時，巢狀是將近 33 小時。',
        mistakes: [
          { answer: { grid: '180', luck: '64', nested: '192' }, why: '忘了搜尋完還要用最好的設定重新訓練。' },
          { answer: { grid: '181', luck: '65', nested: '193' }, why: '巢狀的重新訓練是每個外折都要一次，不是全部只有一次。' },
          { answer: { grid: '36', luck: '20', nested: '23' }, why: '把組數與折數相加了；每一組都要訓練「折數」次，所以是相乘。' },
        ],
      },
      {
        id: 'ml22-m-read', kind: 'table', title: '讀一張網格',
        statement: '用「30 組設定，同樣的折」，先按「恢復預設設定」，再把折數改成 3。RMSE 容許誤差 0.005。',
        blanks: [
          { id: 'cell', label: '3 次、α ＝ 0.01 的平均 RMSE', query: { of: 'tune-score', dataset: 'ml22-dough', tune: bake(3), values: [3, 0.01] }, answer: 6.97, tolerance: 0.005 },
          { id: 'degree', label: '最好的一組：次數', query: { of: 'tune-best', dataset: 'ml22-dough', tune: bake(3), what: 'degree' }, answer: 5 },
          { id: 'alpha', label: '最好的一組：α', query: { of: 'tune-best', dataset: 'ml22-dough', tune: bake(3), what: 'alpha' }, answer: 0.1, tolerance: 0.001 },
          { id: 'best', label: '最好的一組：平均 RMSE', query: { of: 'tune-best', dataset: 'ml22-dough', tune: bake(3), what: 'score' }, answer: 6.863, tolerance: 0.005 },
        ],
        hints: ['左邊是次數，上面是 α。', 'RMSE 越小越好；最好的那一格有粗框與 ★。'],
        explanation: '3 折時最好的還是 5 次、α ＝ 0.1，平均 6.863。和 5 折的 6.615 比起來每一格都差一點，主要因為 3 折每次只用 32 塊麵糰訓練，5 折用 38 或 39 塊。比較設定時，折數要固定，不能拿 3 折的某一格去比 5 折的另一格。',
        mistakes: [
          { answer: { cell: '6.720', degree: '5', alpha: '0.1', best: '6.615' }, why: '折數還是 5，沒有改成 3。' },
          { answer: { cell: '6.970', degree: '1', alpha: '100', best: '13.796' }, why: '挑了最大的 RMSE；誤差越小才越好。' },
        ],
      },
      {
        id: 'ml22-m-seed', kind: 'table', title: '換一種切法，冠軍還是它嗎？',
        statement: '用「30 組設定，同樣的折」，先按「恢復預設設定」（5 折），只改「切折的亂數種子」。RMSE 容許誤差 0.005。',
        blanks: [
          { id: 'two', label: '種子 2：最好的次數', query: { of: 'tune-best', dataset: 'ml22-dough', tune: bake(5, 2), what: 'degree' }, answer: 5 },
          { id: 'three', label: '種子 3：最好的次數', query: { of: 'tune-best', dataset: 'ml22-dough', tune: bake(5, 3), what: 'degree' }, answer: 3 },
          { id: 'alpha', label: '種子 3：最好的 α', query: { of: 'tune-best', dataset: 'ml22-dough', tune: bake(5, 3), what: 'alpha' }, answer: 0.001, tolerance: 0.0001 },
          { id: 'best', label: '種子 3：最好的平均 RMSE', query: { of: 'tune-best', dataset: 'ml22-dough', tune: bake(5, 3), what: 'score' }, answer: 6.535, tolerance: 0.005 },
        ],
        hints: ['改完種子，讀表格上面那一句話就有答案。', '種子 3 的冠軍在表格的最左邊一欄。'],
        explanation: '種子 1 與 2 的冠軍是 5 次、α ＝ 0.1，種子 3 換成 3 次、α ＝ 0.001。兩組的分數本來就差不多，換一批考題，名次就對調。這時不必爭誰是冠軍：3 次的模型比較簡單，選它很合理。種子 3 的冠軍也落在 α 的邊上，值得再往更小的值試試看。',
        mistakes: [
          { answer: { two: '5', three: '5', alpha: '0.1', best: '6.615' }, why: '這是種子 1 的結果，種子沒有改。' },
          { answer: { two: '3', three: '5', alpha: '0.1', best: '6.041' }, why: '把種子 2 和種子 3 的結果對調了。' },
        ],
      },
      {
        id: 'ml22-m-nested', kind: 'table', title: '抽獎的分數，哪一個能報告？',
        statement: '用「猜抽獎：搜尋找到的是什麼？」，先按「恢復預設設定」，在「分數可信嗎」把外層折數改成 4。準確率容許誤差 0.003。',
        blanks: [
          { id: 'best', label: '搜尋時最好的一組：平均準確率', query: { of: 'tune-best', dataset: 'ml22-raffle', tune: luck(4), what: 'score' }, answer: 0.629, tolerance: 0.003 },
          { id: 'nested', label: '巢狀交叉驗證：平均準確率', query: { of: 'nested-mean', dataset: 'ml22-raffle', tune: luck(4), inner: 3 }, answer: 0.513, tolerance: 0.003 },
          { id: 'first', label: '外層第 1 折選中的 k', query: { of: 'nested-pick', dataset: 'ml22-raffle', tune: luck(4), inner: 3, fold: 1, what: 'k' }, answer: 5 },
          { id: 'last', label: '外層第 4 折選中的 k', query: { of: 'nested-pick', dataset: 'ml22-raffle', tune: luck(4), inner: 3, fold: 4, what: 'k' }, answer: 9 },
        ],
        hints: ['第一張表有兩列：上面是搜尋時最好的，下面是巢狀的。', '第二張表的每一列是一個外折，第二欄是它選中的 k。'],
        explanation: '搜尋時最好的分數 0.629 看起來像是學到了東西，巢狀只有 0.513，和丟硬幣差不多。四個外折選了 5、1、3、9 四個不同的 k。該報告的是巢狀的分數，或是先留起來的測試集的分數。',
        mistakes: [
          { answer: { best: '0.600', nested: '0.457', first: '21', last: '3' }, why: '外層折數還是 5，沒有改成 4。' },
          { answer: { best: '0.513', nested: '0.629', first: '5', last: '9' }, why: '兩個分數對調了。挑出來的最高分，才是偏樂觀的那一個。' },
        ],
      },
      {
        id: 'ml22-m-kind', kind: 'classify', title: '參數還是超參數？',
        statement: '判斷每一個數字是訓練算出來的，還是訓練之前就要給的。',
        categories: ['參數：訓練算出來的', '超參數：訓練前要給', '兩者都不是'],
        items: [
          { id: 'ml22-k-weight', text: '線性迴歸裡，坪數那一欄的權重 820', answer: 0, why: '權重是最小平方法從訓練資料算出來的。' },
          { id: 'ml22-k-neighbors', text: 'k-NN 的 k ＝ 7', answer: 1, why: 'k-NN 不會自己決定要問幾個鄰居，要先給。' },
          { id: 'ml22-k-depth', text: '決策樹最多只能長 4 層', answer: 1, why: '最大深度是限制樹怎麼長的規則，開始訓練之前就要決定。' },
          { id: 'ml22-k-split', text: '決策樹的第一個問題「夜間流量 ≤ 10.5」裡的 10.5', answer: 0, why: '切在哪裡，是訓練時比較所有切法之後選出來的。' },
          { id: 'ml22-k-gamma', text: 'SVM 的 γ ＝ 0.5', answer: 1, why: 'γ 決定核函數的影響範圍，訓練前就要給。' },
          { id: 'ml22-k-score', text: '測試集上的準確率 0.88', answer: 2, why: '這是評分的結果，不是模型的一部分，也不能拿來設定。' },
        ],
        hints: ['問自己：呼叫 `fit` 之前，這個數字已經寫在程式裡了嗎？', '再問：換一批訓練資料重新 `fit`，這個數字會自己改變嗎？會的是參數。'],
        explanation: '換一批資料重新訓練，權重與切點會變，它們是參數；k、最大深度、γ 不會自己變，它們是超參數，要靠搜尋來挑。準確率是評分的結果，兩者都不是。',
        mistakes: [
          { answer: { 'ml22-k-weight': '0', 'ml22-k-neighbors': '1', 'ml22-k-depth': '1', 'ml22-k-split': '1', 'ml22-k-gamma': '1', 'ml22-k-score': '2' }, why: '樹的切點是訓練時找出來的；你給的只有深度、葉子最少幾列這些限制。' },
          { answer: { 'ml22-k-weight': '0', 'ml22-k-neighbors': '0', 'ml22-k-depth': '1', 'ml22-k-split': '0', 'ml22-k-gamma': '1', 'ml22-k-score': '2' }, why: 'k-NN 的訓練只是記住資料，不會算出 k。' },
        ],
      },
      {
        id: 'ml22-m-next', kind: 'classify', title: '下一步該做什麼？',
        statement: '為每個情境選出最合適的下一步。',
        categories: ['擴大範圍再搜', '可以停了', '改用隨機搜尋', '換一種方法估計真正的表現'],
        items: [
          { id: 'ml22-n-edge', text: '試了 C ＝ 0.1、1、10，最好的是 10，而且比 1 明顯好', answer: 0, why: '最好的在邊上，100 可能更好，要往外試。' },
          { id: 'ml22-n-flat', text: '已經試了 60 組，最近 40 組只進步 0.001，各折的標準差是 0.03', answer: 1, why: '進步比晃動小得多，再試只是在追運氣。' },
          { id: 'ml22-n-many', text: '有 6 個超參數要調，預算只夠訓練 200 次', answer: 2, why: '6 個超參數各試 3 個值就有 729 組，網格放不下；隨機可以在任何預算停下來。' },
          { id: 'ml22-n-report', text: '資料只有 90 列，沒有多的可以當測試集；主管問「這套做法上線後大約多準」', answer: 3, why: '搜尋時最好的分數偏樂觀；資料少時用巢狀交叉驗證，連搜尋一起評分。' },
          { id: 'ml22-n-small', text: '學習率試了 0.1 到 1，最好的是 0.1', answer: 0, why: '最好的是最小的那個值，該用對數尺度往 0.01、0.001 試。' },
          { id: 'ml22-n-unknown', text: '有 4 個超參數，不知道哪一個重要；3 × 3 × 3 × 3 的網格要跑一整週', answer: 2, why: '隨機搜尋在每個超參數上都能試到很多不同的值，不必先知道誰重要。' },
        ],
        hints: ['先看最好的一組在範圍的中間還是邊上。', '再拿「進步了多少」和「各折的標準差」比一比。'],
        explanation: '在邊上就擴大，進步小於晃動就停，超參數多或不知道誰重要就用隨機。要回答「有多準」，不能用搜尋時最好的分數，要用沒有參加挑選的資料：測試集或巢狀交叉驗證。',
        mistakes: [
          { answer: { 'ml22-n-edge': '1', 'ml22-n-flat': '1', 'ml22-n-many': '2', 'ml22-n-report': '3', 'ml22-n-small': '1', 'ml22-n-unknown': '2' }, why: '找到最好的就停，沒有發現它落在範圍的邊上。' },
          { answer: { 'ml22-n-edge': '0', 'ml22-n-flat': '0', 'ml22-n-many': '2', 'ml22-n-report': '1', 'ml22-n-small': '0', 'ml22-n-unknown': '2' }, why: '進步已經小於晃動，不必再搜；而搜尋時最好的分數不能直接拿去回答主管。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml22-p-pick', title: '從每一折的分數挑出設定',
      statement: '搜尋已經跑完，留下每一組設定在各折的分數。算出每一組的平均與標準差，找出最好的一組，並列出「和它差不多」的其他設定：平均和最好的相差不超過**最好那一組的標準差**。',
      inputFormat: '第一行是 `higher`（分數越大越好）或 `lower`（越小越好）。之後每行是一組設定：名稱、冒號，再接各折的分數，以空白分隔；`-` 表示那一折訓練不出模型。',
      outputFormat: '依輸入的順序，每一組印名稱、平均、標準差（除以折數），都到小數第三位；有任何一折是 `-` 時，只印名稱與 `no score`。接著印 `best` 與最好的名稱，平均相同時取先出現的；最後印 `close` 與其他差不多的名稱（依輸入順序），沒有就印 `close none`。每一組都沒有平均時，最後只印 `no usable setting`。各組的折數不一樣時，整個輸出只有 `fold counts differ`。',
      constraints: ['1 到 500 組，每組 2 到 20 折', '名稱不含空白與冒號'],
      samples: [
        { kind: 'normal', input: 'higher\nC=0.1: 0.80 0.84 0.76\nC=1: 0.90 0.82 0.86\nC=10: 0.88 0.90 0.74\nC=100: 0.70 0.72 0.74\n', output: 'C=0.1 0.800 0.033\nC=1 0.860 0.033\nC=10 0.840 0.071\nC=100 0.720 0.016\nbest C=1\nclose C=10', note: 'C=1 最好；C=10 只差 0.02，在標準差 0.033 以內' },
      ],
      tests: [
        { kind: 'normal', input: 'lower\ndegree=1: 10.6 11.0 10.2 10.6\ndegree=3: 6.9 6.1 7.3 6.5\ndegree=5: 6.2 6.0 8.0 5.8\ndegree=9: 9.0 9.4 8.2 8.6\n', output: 'degree=1 10.600 0.283\ndegree=3 6.700 0.447\ndegree=5 6.500 0.877\ndegree=9 8.800 0.447\nbest degree=5\nclose degree=3', note: '誤差越小越好；3 次和冠軍 5 次差不多，可以選比較簡單的' },
        { kind: 'edge', input: 'higher\nk=1: 0.75 0.50 1.00\nk=3: 0.75 0.50 1.00\nk=99: - 0.50 -\n', output: 'k=1 0.750 0.204\nk=3 0.750 0.204\nk=99 no score\nbest k=1\nclose k=3', note: '兩組同分，取先出現的；有缺的那一組不能參加' },
        { kind: 'edge', input: 'lower\na=0.1: 3.0 3.0\na=1: 2.0 2.0\n', output: 'a=0.1 3.000 0.000\na=1 2.000 0.000\nbest a=1\nclose none', note: '標準差是 0，沒有別的設定差不多' },
        { kind: 'error', input: 'higher\nk=50: - -\nk=60: 0.5 -\n', output: 'k=50 no score\nk=60 no score\nno usable setting', note: '每一組都有訓練不出來的折' },
        { kind: 'error', input: 'higher\nk=1: 0.5 0.6 0.7\nk=3: 0.8 0.9\n', output: 'fold counts differ', note: '考題不同，分數不能放在一起比' },
      ],
      hints: [
        '`line.split(":")` 先分開名稱與分數，再用 `split()` 分開各折。',
        '把「越大越好」記成 1、「越小越好」記成 −1，乘上去之後就只要找最大的。',
        '常見錯誤（測資會抓到）：把 `-` 當成 0 分、用每一組自己的標準差判斷「差不多」、同分時取了後面的。',
      ],
      solution: { Python: code`import sys
import numpy as np

lines = [line for line in sys.stdin.read().splitlines() if line.strip()]
sign = 1 if lines[0].strip() == "higher" else -1
trials = []
for line in lines[1:]:
    name, scores = line.split(":")
    trials.append((name.strip(), scores.split()))

if len({len(scores) for _, scores in trials}) > 1:
    print("fold counts differ")
else:
    best = None
    known = []
    for name, scores in trials:
        if "-" in scores:              # 有一折沒有分數，就沒有平均
            print(name, "no score")
            continue
        values = np.array(scores, dtype=float)
        known.append((name, values.mean(), values.std()))
        print(f"{name} {values.mean():.3f} {values.std():.3f}")
        if best is None or sign * (values.mean() - best[1]) > 1e-9:
            best = known[-1]           # 同分時留下先試的
    if best is None:
        print("no usable setting")
    else:
        print("best", best[0])
        close = [n for n, mean, _ in known
                 if n != best[0] and abs(mean - best[1]) <= best[2]]
        print("close", *(close or ["none"]))` },
      judge: 'none',
    },
    {
      id: 'ml22-p-knn', title: '用交叉驗證選 k，再預測',
      statement: '讀入兩個特徵與類別，用分層 k 折（不打散）替 k-NN 選鄰居數，標準化要放在折內；選定之後用全部已知的資料重新訓練，預測類別是 `?` 的列。距離用預設的歐氏距離。',
      inputFormat: '第一行是折數。第二行是候選的鄰居數，都是奇數、不重複，不一定照大小。接下來是 CSV，欄名是 `x1,x2,label`；`label` 是 `?` 的列要預測，其他列是已知的，共有兩類。',
      outputFormat: '鄰居數由小到大各印一行：鄰居數與平均準確率（小數第三位）；鄰居數比任何一折的訓練列數還多時，印鄰居數與 `skipped`。接著印 `best` 與選出的鄰居數（平均相同時選小的），再印 `labels` 與每一個 `?` 的預測。全部被跳過時，最後只印 `no usable k`。有類別的列數比折數少時，整個輸出只有 `class c has only n rows`（好幾類時印字母順序最前面的）。',
      constraints: ['2 ≤ 折數 ≤ 10，至少有一列 `?`', '最多 500 列，沒有缺值'],
      samples: [
        { kind: 'normal', input: '3\n1 3 5\nx1,x2,label\n3.0,-511,ok\n3.4,-114,leak\n0.5,-43,ok\n1.0,-46,leak\n0.1,665,ok\n3.2,-71,leak\n0.7,-134,ok\n1.9,-78,leak\n1.5,-48,ok\n4.0,-40,leak\n1.0,309,ok\n3.5,-101,leak\n0.8,108,ok\n4.9,-54,leak\n0.8,200,ok\n2.1,-58,leak\n1.9,116,ok\n3.1,134,leak\n0.8,-60,?\n3.1,40,?\n', output: '1 0.778\n3 0.778\n5 0.833\nbest 5\nlabels ok leak', note: 'x2 的數字大很多卻沒有用；不標準化的話，距離幾乎只看 x2' },
      ],
      tests: [
        { kind: 'normal', input: '4\n7 1 3\nx1,x2,label\n-0.6,-67,ok\n1.8,-18,leak\n-1.1,-9,ok\n2.1,45,leak\n1.9,70,ok\n3.7,-3,leak\n1.8,75,ok\n2.4,31,leak\n1.0,72,ok\n2.2,-15,leak\n1.3,13,ok\n1.5,18,leak\n0.9,-12,ok\n2.9,11,leak\n-0.6,78,ok\n2.2,-112,leak\n0.9,73,ok\n2.5,78,leak\n2.4,-43,ok\n0.8,-62,leak\n2.1,-41,ok\n1.6,-67,leak\n1.0,-1,ok\n3.8,49,leak\n1.1,10,?\n2.9,-30,?\n1.4,20,?\n', output: '1 0.750\n3 0.667\n7 0.667\nbest 1\nlabels ok ok leak', note: '候選的鄰居數沒有照大小' },
        { kind: 'edge', input: '2\n1 9\nx1,x2,label\n1.2,8,ok\n3.2,-13,leak\n1.5,4,ok\n2.7,6,leak\n1.2,3,ok\n3.0,5,leak\n0.6,-2,ok\n2.8,6,leak\n1.0,-3,ok\n2.6,-3,leak\n1.0,-3,ok\n3.6,10,leak\n1.0,0,?\n', output: '1 0.833\n9 skipped\nbest 1\nlabels ok', note: '2 折時每次只有 6 列訓練，9 個鄰居不夠問' },
        { kind: 'edge', input: '2\n3 1\nx1,x2,label\n1,1,a\n2,1,a\n8,9,b\n9,8,b\n1,2,a\n9,9,b\n8,8,b\n2,2,a\n5,9,?\n', output: '1 1.000\n3 1.000\nbest 1\nlabels b', note: '兩個鄰居數同分，選小的' },
        { kind: 'error', input: '3\n15 21\nx1,x2,label\n1.2,8,ok\n3.2,-13,leak\n1.5,4,ok\n2.7,6,leak\n1.2,3,ok\n3.0,5,leak\n0.6,-2,ok\n2.8,6,leak\n1.0,-3,ok\n2.6,-3,leak\n1.0,-3,ok\n3.6,10,leak\n1.0,0,?\n', output: '15 skipped\n21 skipped\nno usable k', note: '候選的鄰居數都太大' },
        { kind: 'error', input: '4\n1 3\nx1,x2,label\n1,5,ok\n2,4,ok\n1,4,ok\n2,5,ok\n8,1,leak\n9,2,leak\n8,2,leak\n3,3,?\n', output: 'class leak has only 3 rows', note: '3 列分不到 4 折' },
      ],
      hints: [
        '把 `StandardScaler` 和 `KNeighborsClassifier` 放進 Pipeline，再交給 `GridSearchCV`；參數名稱是「步驟名稱、兩條底線、參數」。',
        '先用 `StratifiedKFold(折數).split(X, y)` 看每一折有幾列訓練，把太大的鄰居數排除。',
        '`read_csv` 之後把 `label` 是 `?` 的列分開：它們不能參加標準化，也不能參加搜尋。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

folds = int(sys.stdin.readline())
ks = sorted(int(v) for v in sys.stdin.readline().split())
table = pd.read_csv(sys.stdin, dtype={"label": str})
known = table[table["label"] != "?"]
asked = table[table["label"] == "?"]
features = ["x1", "x2"]
counts = known["label"].value_counts().sort_index()
few = counts[counts < folds]

if len(few):
    print(f"class {few.index[0]} has only {few.iloc[0]} rows")
else:
    X, y = known[features], known["label"]
    cut = StratifiedKFold(folds)
    least = min(len(train) for train, _ in cut.split(X, y))
    usable = [k for k in ks if k <= least]
    means = {}
    if usable:
        pipe = Pipeline([("scale", StandardScaler()),
                         ("knn", KNeighborsClassifier())])
        search = GridSearchCV(pipe, {"knn__n_neighbors": usable}, cv=cut)
        search.fit(X, y)
        scores = search.cv_results_["mean_test_score"]
        means = dict(zip(usable, scores))
    for k in ks:
        print(k, f"{means[k]:.3f}" if k in means else "skipped")
    if not means:
        print("no usable k")
    else:
        best = usable[0]
        for k in usable:               # 同分時留下比較小的
            if means[k] > means[best] + 1e-9:
                best = k
        print("best", best)
        pipe.set_params(knn__n_neighbors=best).fit(X, y)
        print("labels", *pipe.predict(asked[features]))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml22-q-fits', prompt: 'SVM 的 C 試 4 個值、γ 試 5 個值，用 10 折做網格搜尋，最後用最好的設定重新訓練。一共訓練幾次？',
      options: ['91 次', '200 次', '201 次', '401 次'],
      answer: 2, explanation: '4 × 5 ＝ 20 組，每組 10 折，共 200 次，加上最後重新訓練是 201 次。91 是把 4 和 5 相加成 9 組；200 漏了最後一次；401 是把組數多算了一倍。',
    },
    {
      id: 'ml22-q-why', prompt: '為什麼不能用訓練誤差來選多項式的次數？',
      options: ['次數越高，訓練誤差通常越小，所以會一直選最高次', '訓練誤差算起來太慢', '次數是參數，訓練時會自動算出來', '訓練誤差只能用在分類問題'],
      answer: 0, explanation: '高次的多項式包含了低次的，訓練誤差只會持平或下降，選出來的一定是最容易過擬合的那個。次數是超參數，要用沒有參加訓練的資料來選。訓練誤差在迴歸與分類都算得出來，也不慢，問題在它回答的不是「新資料上好不好」。',
    },
    {
      id: 'ml22-q-log', prompt: '要在 0.0001 到 1 之間隨機抽學習率。直接在這個範圍均勻地抽，會怎樣？',
      options: ['每個十倍的區間機會相同', '大約一半會小於 0.001', '只會抽到 0.0001 和 1 兩端', '大約九成會大於 0.1，小的值幾乎沒試到'],
      answer: 3, explanation: '均勻抽樣時，0.1 到 1 占了整個範圍的九成，所以九成的機會落在那裡，小於 0.001 的不到千分之一。要讓每個十倍的區間機會相同，就要用對數尺度：先均勻地抽指數 −4 到 0，再取 10 的次方。',
    },
    {
      id: 'ml22-q-random', prompt: '三個超參數，預算是 27 組。和 3 × 3 × 3 的網格相比，隨機搜尋 27 組的主要好處是什麼？',
      options: ['保證找到比網格更好的分數', '每個超參數最多能試到 27 個不同的值，而不是 3 個', '訓練的次數比較少', '不需要交叉驗證'],
      answer: 1, explanation: '連續的超參數每次都抽到不同的值，重要的那一個就被試得很細。組數相同，訓練次數也就相同；每一組仍然要用交叉驗證評分；而且它是隨機的，不保證每次都贏。',
    },
    {
      id: 'ml22-q-edge', prompt: '搜尋 α ＝ 0.01、0.1、1、10，平均誤差依序是 8.1、7.4、6.6、5.2。最合理的下一步是什麼？',
      options: ['採用 α ＝ 10，搜尋結束', '在 0.01 與 0.1 之間多試幾個值', '再試 α ＝ 100、1000', '改用訓練誤差重新比較'],
      answer: 2, explanation: '誤差隨著 α 變大一路下降，最好的落在範圍的最右邊，更好的很可能在外面。停在 10 會錯過它；0.01 到 0.1 是最差的那一端；訓練誤差則一定會偏好最小的 α。',
    },
    {
      id: 'ml22-q-optimism', prompt: '同事試了 500 組設定，報告「5 折交叉驗證準確率 0.91」，那是 500 組裡最高的。哪一個說法最正確？',
      options: ['分數可信，因為每一折的考題都沒有參加訓練', '分數偏樂觀，因為挑最高的也挑到了運氣；要用沒有參加挑選的資料再評一次', '分數偏悲觀，因為每次只用八成的資料訓練，所以一定會更高', '500 組太多，交叉驗證會算錯'],
      answer: 1, explanation: '每一個分數單獨看都公平，但「取 500 個的最大值」會偏向運氣好的那一組，組數越多偏得越多。只用八成資料訓練確實會讓分數略低，但不保證蓋過挑選造成的偏高。交叉驗證的計算沒有錯，是這個最大值不能拿來當成真正的表現。',
    },
    {
      id: 'ml22-q-nested', prompt: '這段程式的 `scores` 回答的是哪一個問題？',
      code: { language: 'Python', text: 'search = GridSearchCV(model, grid, cv=3)\nscores = cross_val_score(search, X, y, cv=5)' },
      options: ['最好的那一組設定是什麼', '每一組設定在 5 折的平均分數', '用最好的設定，在訓練資料上的分數', '「用這個網格搜尋、再訓練」這整套做法，在沒看過的資料上大約多好'],
      answer: 3, explanation: '外層的每一折都把整個搜尋重做一次，再用搜尋時沒看過的那一折評分，評的是整套做法。`cross_val_score` 不會告訴你選中哪一組；要拿到設定，得對全部可用的資料呼叫 `search.fit(X, y)`，再看 `best_params_`。',
    },
    {
      id: 'ml22-q-tie', prompt: '5 折的結果：3 層的決策樹 0.842 ± 0.030，12 層的 0.846 ± 0.035。該怎麼選？',
      options: ['一定選 12 層，它的平均比較高', '選 3 層：差距遠小於標準差，而它比較簡單、比較好解釋', '兩者都不能用，標準差太大', '兩個都拿到測試集評分，選比較高的'],
      answer: 1, explanation: '差距 0.004，標準差 0.03 左右，分不出高下。這種時候選簡單、快、好解釋的那一個。只看平均會被運氣牽著走；標準差 0.03 很常見，不代表不能用；用測試集來挑，測試集就變成驗證集了。',
    },
  ],
};
