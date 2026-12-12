import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { PipeSetting, TeamSetting } from '@/lib/ml/lesson';
import type { PipeSpec } from '@/lib/ml/pipe';

const code = String.raw;

/**
 * ML23 scikit-learn Pipeline 與模型組合 (python-code + metric-explorer, science environment). Two made-up tables of 港邊市:
 * 120 sign-ups for a talk, with gaps in two columns and a way of signing up that one fold never sees; and 40 members whose
 * draw follows nothing at all, so whatever choosing columns finds there is luck. Every number on the page is
 * src/lib/ml/pipe.ts's (tests/ml23-facts.test.ts recomputes the prose's). The Python examples make data of their own.
 */
const talk: MlDataset = {
  id: 'ml23-talk', title: '作家講座的 120 筆報名', note: '每一列是一筆報名；有人沒填距離，有人沒填年齡。',
  columns: [
    { id: 'ahead', label: '提前報名', type: 'number', unit: '天' },
    { id: 'km', label: '住處距離', type: 'number', unit: '公里', decimals: 1 },
    { id: 'age', label: '年齡', type: 'number', unit: '歲' },
    { id: 'way', label: '報名管道', type: 'category', values: ['網站', '電話', '團體'] },
    { id: 'sky', label: '當天天氣', type: 'category', values: ['晴', '陰', '雨'] },
    { id: 'came', label: '到場', type: 'category', values: ['沒來', '有來'] },
  ],
  recipe: {
    seed: 231, count: 120,
    columns: {
      ahead: { kind: 'uniform', min: 0, max: 30 }, km: { kind: 'uniform', min: 0.2, max: 15 }, age: { kind: 'normal', mean: 42, sd: 14, min: 16, max: 80 },
      way: { kind: 'pick', weights: { 網站: 60, 電話: 37, 團體: 3 } }, sky: { kind: 'pick', weights: { 晴: 5, 陰: 3, 雨: 2 } },
      came: { kind: 'threshold', at: 0, above: '有來', below: '沒來', intercept: 3.2, terms: { ahead: -0.07, km: -0.22, way: { 網站: -0.5, 電話: 0.6, 團體: 1 }, sky: { 晴: 0.5, 陰: 0, 雨: -1.3 } }, noise: 1 },
    },
    edits: [...[4, 11, 19, 27, 38, 46, 59, 63, 77, 88, 101, 115].map(row => ({ row, column: 'km', value: null })), ...[7, 23, 41, 52, 70, 84, 96, 109].map(row => ({ row, column: 'age', value: null }))],
  },
};
const member = (id: string, label: string, unit: string, decimals = 0) => ({ id, label, type: 'number' as const, unit, decimals });
const draw: MlDataset = {
  id: 'ml23-draw', title: '書店會員的 40 張抽籤券', note: '每一列是一位會員；中不中籤由種子決定，和其他 11 欄都沒有關係。',
  columns: [
    member('age', '年齡', '歲'), member('visits', '每月到店', '次'), member('spend', '每月花費', '元'), member('km', '住處距離', '公里', 1), member('months', '入會', '月'), member('books', '每月借書', '本'),
    member('height', '身高', '公分'), member('steps', '每天走路', '千步', 1), member('sleep', '睡眠', '小時', 1), member('coffee', '每週咖啡', '杯'), member('commute', '通勤', '分'),
    { id: 'won', label: '抽籤', type: 'category', values: ['沒中', '中籤'] },
  ],
  recipe: {
    seed: 85, count: 40,
    columns: {
      age: { kind: 'normal', mean: 41, sd: 13, min: 18, max: 80 }, visits: { kind: 'uniform', min: 1, max: 15 }, spend: { kind: 'normal', mean: 620, sd: 210, min: 60 }, km: { kind: 'uniform', min: 0.2, max: 12 }, months: { kind: 'uniform', min: 1, max: 60 }, books: { kind: 'uniform', min: 0, max: 12 },
      height: { kind: 'normal', mean: 165, sd: 8, min: 145, max: 190 }, steps: { kind: 'normal', mean: 7, sd: 2.5, min: 1 }, sleep: { kind: 'normal', mean: 7, sd: 0.9, min: 4, max: 10 }, coffee: { kind: 'uniform', min: 0, max: 14 }, commute: { kind: 'uniform', min: 5, max: 70 },
      won: { kind: 'pick', weights: { 沒中: 1, 中籤: 1 } },
    },
  },
};

const coming: PipeSpec = { target: 'came', split: { test: 0.25, seed: 1 }, numbers: ['ahead', 'km', 'age'], fill: 'median', scale: 'standard', categories: ['way', 'sky'], model: { kind: 'logistic', c: 1 } };
const near: PipeSpec = { ...coming, model: { kind: 'knn', k: 7, metric: 'euclidean' } }, branch: PipeSpec = { ...coming, model: { kind: 'tree', depth: 2, leaf: 8 } };
const lucky = (keep: number): PipeSpec => ({ target: 'won', split: { test: 0.25, seed: 1 }, numbers: draw.columns.slice(0, 11).map(c => c.id), fill: 'mean', scale: 'standard', categories: [], keep, model: { kind: 'logistic', c: 1 } });
const door: PipeSetting = { pipe: coming, k: 5, seed: 1 }, chance = (keep: number): PipeSetting => ({ pipe: lucky(keep), k: 5, seed: 1 }), team: TeamSetting = { members: [coming, near, branch], k: 5, seed: 1, inner: 5 };

export const ML23: LessonContent = {
  lessonId: 'ML23',
  motivation: '港邊書店要預測報名講座的人會不會到場。工讀生寫了一個能跑的筆記本：補空白、標準化、把報名管道轉成數字、訓練模型，一共十幾格。兩週後講座要開始，新的報名表進來了，問題也來了：補空白要用新資料的中位數，還是當初的？有人用「團體」報名，訓練時沒見過，程式就停了。更麻煩的是，當初那個漂亮的分數，是先用全部資料挑好欄位才做交叉驗證的。本課把每一步包成一條流程：一起學、一起評分、一起調整、一起存檔。最後再看三個模型一起回答，什麼時候真的比一個好。',
  sections: [
    {
      id: 'ml23-why', title: '為什麼要包成一條流程？',
      blocks: [
        { type: 'p', text: '模型前面通常有好幾步，而且每一步都**從資料學到了一些數字**：補空白學到中位數，標準化學到平均與標準差（ML03），選欄學到該留哪幾欄（ML15）。這些數字和模型的權重一樣，是訓練的結果。只要有一步學錯了地方，後面就全錯：' },
        { type: 'table', head: ['常見的錯', '後果'], rows: [
          ['用全部資料算中位數、挑欄位，再切訓練與測試', '考題的資訊漏進訓練，分數偏高（資料洩漏）'],
          ['新資料進來，用**新資料自己的**平均重新標準化', '同一位客人，跟不同的人一起送進來，答案就不一樣'],
          ['訓練時做了四步，上線的程式只抄了三步', '不會報錯，只是預測全都不對'],
          ['調參時只調模型，前處理的選擇寫死', '補平均還是補中位數、留幾欄，從來沒有比較過'],
        ] },
        { type: 'p', text: '解法是把所有步驟串成一個物件，叫做 **Pipeline**（流程）。對它呼叫一次 `fit`，每一步依序學習；呼叫一次 `predict`，每一步只**套用**學到的數字，不再學習。對外面來說，它就是一個普通的模型，所以可以直接交給交叉驗證、網格搜尋，也可以整個存成一個檔案。' },
        { type: 'callout', tone: 'note', title: '記住這兩個動詞', text: '`fit` 是「學」，只能碰訓練資料；`transform` 與 `predict` 是「用」，碰什麼資料都可以。Pipeline 的價值就是替你守住這條界線。' },
      ],
    },
    {
      id: 'ml23-steps', title: '每一步學到什麼',
      blocks: [
        { type: 'p', text: '書店的報名表有三個數字欄、兩個類別欄，不同的欄要走不同的路：數字欄先補空白、再標準化；類別欄變成 0 與 1 的欄（one-hot）。在 scikit-learn 裡，「哪些欄走哪條路」由 **ColumnTransformer** 負責，它把各條路做好的欄並排在一起，再交給模型。' },
        { type: 'p', text: '打開探索器，流程是邏輯迴歸，90 列可用的報名切成 5 折，另外 30 列是測試集。先看第 1 折當考題時，每一步從其他 72 列學到什麼，再把「第幾折當考題」換成第 4 折：' },
        { type: 'example', id: 'ml23-x-steps' },
        { type: 'list', items: [
          '**數字會變**：住處距離的空白，第 1 折補 7.1 公里，第 4 折補 6.8 公里。每一折只能用自己的訓練資料，所以學到的數字不同，這是對的。',
          '**欄數也會變**：第 1 折做好 9 欄，第 4 折只有 8 欄。90 列裡用「團體」報名的只有兩列，剛好都被分到第 4 折當考題，訓練資料就沒有「團體」。',
          '**沒看過的類別填 0**：第 4 折送第 3 列進去，管道的兩欄都是 0。模型照樣能答：到場的機率 0.184，所以答「沒來」，也答對了。',
        ] },
        { type: 'p', text: '同樣的事用 scikit-learn 寫，`OneHotEncoder` 要加上 `handle_unknown="ignore"`，遇到沒看過的值才會填 0；預設是直接報錯。' },
        { type: 'example', id: 'ml23-e-pipe' },
        { type: 'p', text: '看最後一位客人：距離空白，報名管道是從沒出現過的 `group`。流程用**訓練時**學到的中位數 8.4 公里補上，標準化之後是 0.13，管道兩欄都是 0。`flow["prepare"]` 可以取出某一步來檢查，這是除錯時最好用的一招。' },
      ],
    },
    {
      id: 'ml23-leak', title: '放在折內，還是切折之前？',
      blocks: [
        { type: 'p', text: '整條流程交給交叉驗證，每一折都會從頭學一次，這就是「折內」。很多人圖方便，先把全部資料處理好，再切折評分，這是「切折之前」。差別有多大？換一份資料看：書店有 40 位會員參加抽籤，記錄了年齡、身高、睡眠等 11 欄，而中不中籤**完全是運氣**。流程是標準化、留下和答案關聯最強的 2 欄、再訓練邏輯迴歸。' },
        { type: 'example', id: 'ml23-x-leak' },
        { type: 'p', text: '切折之前先選欄，平均準確率 **0.700**，看起來真的學到了什麼；在每一折裡面才選，只有 0.533；從頭到尾沒用過的測試集是 0.500。哪裡出錯了？11 欄裡總有一兩欄**碰巧**和這 30 個答案比較像。先用全部答案挑出它們，考題的答案就已經用過了。看表格最右邊：在折內選，每一折留下的欄一直在換，這也是沒有東西可學的徵兆。' },
        { type: 'p', text: '只看一份資料可能是巧合，所以換種子重做 200 份抽籤資料，取平均：' },
        { type: 'table', head: ['200 份抽籤資料的平均', '準確率'], rows: [
          ['切折之前先選欄', '0.641'],
          ['每一折裡面才選欄', '0.511'],
          ['測試集', '0.504'],
        ] },
        { type: 'p', text: '欄數越多、列數越少，碰巧像的欄就越多，錯得越離譜。下面的程式有 300 欄雜訊、60 列資料：' },
        { type: 'example', id: 'ml23-e-leak' },
        { type: 'p', text: '那麼補空白和標準化呢？回到上面的講座報名，按「折內與折外」：兩種做法都是 0.822，連每一折的分數都相同。補空白與標準化沒有看答案，放錯地方通常只差一點點，甚至沒有差。**會差很多的，是看過答案的步驟**：依關聯選欄、目標編碼（ML15）、SMOTE（ML21）。' },
        { type: 'callout', tone: 'tip', title: '不必每次判斷', text: '「這一步放外面會不會有事？」每次都要想，遲早會想錯。全部放進 Pipeline，就不用想了。留在外面的只有**不從資料學東西**的步驟，例如公尺換成公里、從日期算出星期幾。' },
      ],
    },
    {
      id: 'ml23-team', title: '三個模型一起回答',
      blocks: [
        { type: 'p', text: '一條流程就是一個模型，所以也能把好幾條流程組合起來。最簡單的兩種方法不需要再訓練：' },
        { type: 'list', items: [
          '**多數決**（hard voting）：每個模型投一票，票多的贏。',
          '**平均機率**（soft voting）：把每個模型說的機率平均，超過 0.5 就答「有來」。它聽得出誰比較有把握。',
        ] },
        { type: 'p', text: '讓邏輯迴歸、k-NN 與一棵小決策樹一起猜誰會到場：' },
        { type: 'example', id: 'ml23-x-team' },
        { type: 'p', text: '90 列裡有 65 列三個模型答得一樣，怎麼合都不會變；意見不同的只有 25 列。看第 44 列：只有決策樹認為會來，多數決聽兩票的，答「沒來」；可是決策樹非常有把握（0.91），平均機率是 0.52，答「有來」，而這位客人真的來了。第 92 列剛好相反：兩票對一票，多數決答對，平均機率卻被一個很低的機率拉到 0.46，答錯了。' },
        { type: 'p', text: '結果呢？邏輯迴歸自己就有 0.822，k-NN 是 0.722，決策樹是 0.811。多數決 0.811，平均機率 0.822：**合起來沒有比最好的那一個更準**。這很常見。組合要有用，需要兩個條件：每個模型都不差，而且**錯在不同的地方**。這裡有 8 列是三個模型全錯，投幾次票都救不回來；k-NN 又明顯比較弱，它的一票反而會拖累別人。' },
        { type: 'callout', tone: 'note', title: '你已經用過投票了', text: '隨機森林（ML12）就是幾百棵樹的投票。它用抽樣讓每棵樹看到不同的資料，正是為了讓它們錯在不同的地方。VotingClassifier 則是靠不同種類的模型。' },
      ],
    },
    {
      id: 'ml23-stack', title: '堆疊：讓另一個模型決定該信誰',
      blocks: [
        { type: 'p', text: '投票把每個模型看得一樣重。**堆疊**（stacking）換一個想法：把三個模型說的機率當成三個新的特徵，再訓練一個小模型，由它學出該信誰多一點。' },
        { type: 'p', text: '這裡有一個陷阱。k-NN 對自己記過的列當然比較有把握，如果拿訓練資料上的機率去教第二層，第二層就會誤以為它很可靠。所以要用 ML20 的方法：訓練資料再切幾折，每一列的機率都由**沒有看過它**的模型來給。' },
        { type: 'list', ordered: true, items: [
          '把訓練資料切成 5 折。每次用 4 折訓練三個模型，對剩下的 1 折說出機率。',
          '輪完一圈，每一列都有三個「折外」的機率。用它們訓練第二層的邏輯迴歸。',
          '三個模型再用全部的訓練資料重新訓練一次，上線時就用這三個，加上第二層。',
        ] },
        { type: 'p', text: '代價是訓練次數：三個模型各 5 次，加上最後各 1 次，是 18 次，再加第二層 1 次，共 19 次；投票只要 3 次。在上面的探索器按「再算堆疊的分數」：也是 0.822，同樣沒有贏過邏輯迴歸。資料只有 90 列，第二層能學的本來就不多。' },
        { type: 'p', text: '換成比較多、比較彎曲的資料，重複 15 次，才看得出一般的情況：' },
        { type: 'example', id: 'ml23-e-team' },
        { type: 'p', text: '`near`（k-NN）是最好的單一模型，平均 0.839。多數決與平均機率都被另外兩個拖累，只有 0.824 與 0.832；堆疊大多學會多聽 k-NN 的，平均 0.846，15 次裡有 8 次贏過當次最好的單一模型。贏得不多，也不是每次都贏。' },
        { type: 'table', head: ['做法', '訓練次數（3 個模型）', '適合'], rows: [
          ['用最好的一個', '1', '預設的選擇：快、好解釋、好維護'],
          ['多數決、平均機率', '3', '幾個模型差不多好，而且常常錯在不同的地方'],
          ['堆疊（內層 5 折）', '19', '資料多，模型各有擅長，值得為一點點進步多花時間'],
        ] },
      ],
    },
    {
      id: 'ml23-save', title: '一起調整、存檔、上線',
      blocks: [
        { type: 'p', text: '整條流程是一個模型，所以 ML22 的搜尋可以**連前處理一起調**。參數的名稱是一路走進去的路徑，中間用兩條底線連接：`prepare__num__fill__strategy` 就是 `prepare` 這一步裡的 `num` 那條路、`fill` 那一步的 `strategy`。' },
        { type: 'example', id: 'ml23-e-save' },
        { type: 'p', text: '存檔要存**整條流程**，不是只存最後的模型。只存模型的話，中位數、平均、標準差與欄的順序都不見了，載入的人得自己再做一次前處理，而且很難做得一模一樣。載入之後，欄的順序不同沒有關係，ColumnTransformer 用名稱找欄；少了一欄則會直接報錯，這比默默給出錯的答案好得多。' },
        { type: 'p', text: '上線之前，對照這張清單：' },
        { type: 'list', ordered: true, items: [
          '用選定的設定，以全部可用的資料重新 `fit` 整條流程，再存檔。',
          '一起記下套件的版本、訓練資料的日期與評分結果。換了 scikit-learn 的版本，舊檔案不保證能用。',
          '載入之後，拿幾列已知答案的資料核對，預測要和存檔之前相同。',
          '新資料只呼叫 `predict`，絕對不要再 `fit`。',
          '定期檢查新資料：空白是不是變多了？是不是常常出現沒看過的類別？流程不會報錯，但預測會越來越不準。',
        ] },
        { type: 'callout', tone: 'warning', title: '不要載入來路不明的模型檔', text: '`joblib` 與 `pickle` 的檔案在載入時可以執行任意程式。別人寄來的、網路上抓的模型檔，和陌生的執行檔一樣危險。只載入自己或可信任的同事產生的檔案，並且確認傳送途中沒有被換掉。' },
      ],
    },
  ],
  examples: [
    { id: 'ml23-e-pipe', title: '不同的欄，走不同的路', description: '200 筆模擬的報名，前 150 筆訓練；最後送一位距離空白、管道沒看過的客人進去。`days` 是提前幾天報名，`km` 是距離，`via` 是報名管道。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

rng = np.random.default_rng(23)
n = 200
X = pd.DataFrame({"days": rng.integers(0, 31, n),
                  "km": rng.uniform(0.2, 15, n).round(1),
                  "via": rng.choice(["web", "phone"], n, p=[0.65, 0.35])})
score = (2.4 - 0.07 * X["days"] - 0.22 * X["km"]
         + 0.9 * (X["via"] == "phone") + rng.normal(0, 1, n))
y = np.where(score > 0, "came", "absent")
X.loc[rng.choice(n, 20, replace=False), "km"] = np.nan

numbers = Pipeline([("fill", SimpleImputer(strategy="median")),
                    ("scale", StandardScaler())])
prepare = ColumnTransformer([
    ("num", numbers, ["days", "km"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["via"])])
flow = Pipeline([("prepare", prepare), ("model", LogisticRegression())])
flow.fit(X[:150], y[:150])

learned = flow["prepare"].named_transformers_["num"]
print("fills ", learned["fill"].statistics_.round(2))
print("means ", learned["scale"].mean_.round(2))
print("inputs", *flow["prepare"].get_feature_names_out())
print(f"accuracy on 50 new rows: {flow.score(X[150:], y[150:]):.2f}")

# One guest: no distance, and a way of signing up never seen before.
guest = pd.DataFrame({"days": [3], "km": [np.nan], "via": ["group"]})
print("into the model",
      *(f"{v:z.2f}" for v in flow["prepare"].transform(guest)[0]))
print("answer", flow.predict(guest)[0])` }, output: 'fills  [14.   8.4]\nmeans  [13.79  7.87]\ninputs num__days num__km cat__via_phone cat__via_web\naccuracy on 50 new rows: 0.70\ninto the model -1.23 0.13 0.00 0.00\nanswer came' },
    { id: 'ml23-e-leak', title: '300 欄雜訊，先選欄再切折', description: '10 份標籤與特徵無關的資料，每份 60 列：比較切折之前選欄、在流程裡選欄，以及 500 列新資料上的準確率。', code: { Python: code`import numpy as np
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

folds = StratifiedKFold(5, shuffle=True, random_state=1)
rows = []
for seed in range(10):
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(560, 300))            # 300 columns of noise
    y = rng.permutation(np.arange(560) % 2)    # a coin, not a pattern
    small, new = slice(0, 60), slice(60, None)

    # Wrong: the columns are chosen with every answer in sight.
    chosen = SelectKBest(f_classif, k=10).fit(X[small], y[small])
    plain = make_pipeline(StandardScaler(), LogisticRegression())
    wrong = cross_val_score(plain, chosen.transform(X[small]), y[small],
                            cv=folds)
    # Right: the choice is a step of the pipeline, made again in each fold.
    flow = make_pipeline(StandardScaler(), SelectKBest(f_classif, k=10),
                         LogisticRegression())
    right = cross_val_score(flow, X[small], y[small], cv=folds)
    truth = flow.fit(X[small], y[small]).score(X[new], y[new])
    rows.append([wrong.mean(), right.mean(), truth])
    print(seed, " ".join(f"{v:.3f}" for v in rows[-1]))

print("mean", " ".join(f"{v:.3f}" for v in np.mean(rows, axis=0)))
print("     before  inside  500 new rows")` }, output: '0 0.800 0.550 0.552\n1 0.717 0.433 0.498\n2 0.700 0.467 0.528\n3 0.750 0.467 0.500\n4 0.750 0.417 0.486\n5 0.650 0.450 0.540\n6 0.767 0.583 0.518\n7 0.767 0.483 0.470\n8 0.833 0.483 0.486\n9 0.800 0.517 0.470\nmean 0.753 0.485 0.505\n     before  inside  500 new rows' },
    { id: 'ml23-e-team', title: '投票與堆疊，重複 15 次', description: '每次 200 列訓練、1,000 列評分。三個模型是邏輯迴歸（`line`）、k-NN（`near`）與高斯單純貝氏（`bell`：假設每一類的每一欄都是常態分布）。', code: { Python: code`import numpy as np
from sklearn.datasets import make_classification
from sklearn.ensemble import StackingClassifier, VotingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

team = [("line", make_pipeline(StandardScaler(), LogisticRegression())),
        ("near", make_pipeline(StandardScaler(), KNeighborsClassifier(7))),
        ("bell", GaussianNB())]         # a normal curve for each column
models = dict(team)
models["hard"] = VotingClassifier(team, voting="hard")
models["soft"] = VotingClassifier(team, voting="soft")
models["stack"] = StackingClassifier(team, LogisticRegression(), cv=5)

scores = {name: [] for name in models}
for seed in range(15):
    X, y = make_classification(1200, n_features=6, n_informative=4,
                               n_redundant=0, n_clusters_per_class=2,
                               flip_y=0.05, class_sep=0.9, random_state=seed)
    for name, model in models.items():
        model.fit(X[:200], y[:200])
        scores[name].append(model.score(X[200:], y[200:]))

table = np.array(list(scores.values()))
best = table[:3].max(axis=0)               # the best single model each time
for name, row in zip(scores, table):
    print(f"{name:5} mean {row.mean():.3f}",
          f" beats the best single model {int((row > best).sum()):2}/15")` }, output: 'line  mean 0.796  beats the best single model  0/15\nnear  mean 0.839  beats the best single model  0/15\nbell  mean 0.799  beats the best single model  0/15\nhard  mean 0.824  beats the best single model  5/15\nsoft  mean 0.832  beats the best single model  7/15\nstack mean 0.846  beats the best single model  8/15' },
    { id: 'ml23-e-save', title: '連前處理一起搜尋，再存成一個檔案', description: '補平均或補中位數，配上三個 C。選出來的整條流程存檔、載入，再核對答案。檔案寫在暫時的資料夾裡，程式結束就刪除。', code: { Python: code`import pickle
import tempfile
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

rng = np.random.default_rng(5)
n = 160
X = pd.DataFrame({"km": rng.uniform(0.2, 15, n).round(1),
                  "via": rng.choice(["web", "phone"], n)})
y = (1.5 - 0.25 * X["km"] + (X["via"] == "phone")
     + rng.normal(0, 1, n) > 0).astype(int)
X.loc[:15, "km"] = np.nan

prepare = ColumnTransformer([
    ("num", Pipeline([("fill", SimpleImputer()),
                      ("scale", StandardScaler())]), ["km"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["via"])])
flow = Pipeline([("prepare", prepare), ("model", LogisticRegression())])
grid = {"prepare__num__fill__strategy": ["mean", "median"],
        "model__C": [0.01, 1, 100]}
search = GridSearchCV(flow, grid, cv=5).fit(X, y)
print("settings tried:", len(search.cv_results_["params"]))

with tempfile.TemporaryDirectory() as folder:
    path = Path(folder) / "flow.pkl"
    path.write_bytes(pickle.dumps(search.best_estimator_))  # every step, as one file
    loaded = pickle.loads(path.read_bytes())                # only files you trust

new = pd.DataFrame({"via": ["phone", "web"], "km": [np.nan, 12.0]})
print("loaded says", loaded.predict(new), "steps", list(loaded.named_steps))
print("same answers:", (loaded.predict(X) == search.predict(X)).all())
try:
    loaded.predict(new[["km"]])
except ValueError as error:
    print("refused:", error)` }, output: 'settings tried: 6\nloaded says [1 0] steps [\'prepare\', \'model\']\nsame answers: True\nrefused: columns are missing: {\'via\'}' },
  ],
  ml: {
    datasets: [talk, draw],
    explorers: [
      { type: 'pipeline', id: 'ml23-x-steps', title: '一筆報名走過流程', description: '換一折，看每一步學到的數字怎麼變；再挑一列送進去，看它變成什麼數字才進模型。', dataset: 'ml23-talk', views: ['steps', 'leak', 'table'], pipe: coming, k: 5, seed: 1 },
      { type: 'pipeline', id: 'ml23-x-leak', title: '猜抽籤：先選欄，還是先切折？', description: '中籤和 11 欄都無關。比較兩種做法每一折的準確率，再改「留下幾欄」。', dataset: 'ml23-draw', views: ['leak', 'steps', 'table'], pipe: lucky(2), k: 5, seed: 1 },
      { type: 'pipeline', id: 'ml23-x-team', title: '三個模型，聽誰的？', description: '同樣的折、同樣的前處理，只換模型。先看三個模型意見不同的列，比較兩種合起來的答案；再算堆疊的分數。', dataset: 'ml23-talk', views: ['combine', 'table'], pipe: coming, k: 5, seed: 1, team: { members: [{ label: '邏輯迴歸', pipe: coming }, { label: 'k-NN', pipe: near }, { label: '決策樹', pipe: branch }], inner: 5 } },
    ],
    exercises: [
      {
        id: 'ml23-m-learned', kind: 'table', title: '第 4 折學到了什麼？',
        statement: '用「一筆報名走過流程」，先按「恢復預設設定」，在「一步一步看」把「第幾折當考題」換成第 4 折。小數容許誤差 0.006。',
        blanks: [
          { id: 'fill', label: '住處距離：空白補成幾公里', query: { of: 'pipe-learned', dataset: 'ml23-talk', pipeline: door, fold: 4, column: 'km', what: 'fill' }, answer: 6.8, tolerance: 0.006 },
          { id: 'mean', label: '住處距離：補完的平均', query: { of: 'pipe-learned', dataset: 'ml23-talk', pipeline: door, fold: 4, column: 'km', what: 'mean' }, answer: 7.21, tolerance: 0.006 },
          { id: 'sd', label: '提前報名：補完的標準差', query: { of: 'pipe-learned', dataset: 'ml23-talk', pipeline: door, fold: 4, column: 'ahead', what: 'sd' }, answer: 8.56, tolerance: 0.006 },
          { id: 'columns', label: '送進模型的欄一共幾欄', query: { of: 'pipe-columns', dataset: 'ml23-talk', pipeline: door, fold: 4 }, answer: 8 },
        ],
        hints: ['前三個答案在第一張表。', '欄數：三個數字欄，加上每個類別欄變成的欄；虛線框的「沒看過」不算。'],
        explanation: '第 4 折的訓練資料沒有「團體」，所以管道只變成 2 欄，加上天氣 3 欄與數字 3 欄，共 8 欄。考題裡的空白也是補 6.8 公里：用的是訓練資料的中位數，不是考題自己的。',
        mistakes: [
          { answer: { fill: '7.10', mean: '7.45', sd: '8.31', columns: '9' }, why: '這是第 1 折當考題時學到的，還沒有換成第 4 折。' },
          { answer: { fill: '6.80', mean: '7.21', sd: '8.56', columns: '9' }, why: '「團體」沒有在這一折的訓練資料出現，不會多出一欄。' },
        ],
      },
      {
        id: 'ml23-m-leak', kind: 'table', title: '只留 1 欄，還會虛高嗎？',
        statement: '用「猜抽籤：先選欄，還是先切折？」，先按「恢復預設設定」，再把「留下幾欄」改成 1。準確率容許誤差 0.003。',
        blanks: [
          { id: 'outside', label: '切折之前先學：平均準確率', query: { of: 'pipe-mean', dataset: 'ml23-draw', pipeline: chance(1), where: 'outside' }, answer: 0.733, tolerance: 0.003 },
          { id: 'inside', label: '每一折裡面才學：平均準確率', query: { of: 'pipe-mean', dataset: 'ml23-draw', pipeline: chance(1), where: 'inside' }, answer: 0.467, tolerance: 0.003 },
          { id: 'kept', label: '折內：第 5 折留下的那一欄', query: { of: 'pipe-kept', dataset: 'ml23-draw', pipeline: chance(1), fold: 5 }, answer: '每月到店' },
          { id: 'test', label: '測試集的準確率', query: { of: 'pipe-test', dataset: 'ml23-draw', pipeline: chance(1) }, answer: 0.7, tolerance: 0.003 },
        ],
        hints: ['兩個平均與測試集的分數，都在圖上面那一句話裡。', '留下的欄在表格的最右邊。'],
        explanation: '切折之前先選欄，還是虛高到 0.733；折內是 0.467。這次測試集剛好 0.700，難道真的學到了？測試集只有 10 列，丟 10 次硬幣猜對 7 次以上，也有六分之一左右的機會，一點也不稀奇。這就是為什麼課文要重做 200 份再平均：單一個小測試集，同樣會被運氣騙。',
        mistakes: [
          { answer: { outside: '0.700', inside: '0.533', kept: '每月到店、通勤', test: '0.500' }, why: '還是留 2 欄的結果，「留下幾欄」沒有改成 1。' },
          { answer: { outside: '0.467', inside: '0.733', kept: '每月到店', test: '0.700' }, why: '兩種做法對調了。先看過全部答案的那一種才會虛高。' },
        ],
      },
      {
        id: 'ml23-m-votes', kind: 'table', title: '多數決和平均機率，各答什麼？',
        statement: '用「三個模型，聽誰的？」，先按「恢復預設設定」，在最下面的表找到第 12 列與第 92 列。先用三個機率自己算，再和表格核對。平均機率取到小數第二位。',
        blanks: [
          { id: 'votes12', label: '第 12 列：幾個模型投「有來」', query: { of: 'team-votes', dataset: 'ml23-talk', team, row: 12 }, answer: 1 },
          { id: 'mean12', label: '第 12 列：三個機率的平均', query: { of: 'team-soft', dataset: 'ml23-talk', team, row: 12 }, answer: 0.51, tolerance: 0.006 },
          { id: 'soft12', label: '第 12 列：平均機率答什麼', query: { of: 'team-says', dataset: 'ml23-talk', team, row: 12, way: 'soft' }, answer: '有來' },
          { id: 'hard92', label: '第 92 列：多數決答什麼', query: { of: 'team-says', dataset: 'ml23-talk', team, row: 92, way: 'hard' }, answer: '有來' },
          { id: 'soft92', label: '第 92 列：平均機率答什麼', query: { of: 'team-says', dataset: 'ml23-talk', team, row: 92, way: 'soft' }, answer: '沒來' },
        ],
        hints: ['機率超過 0.5 就投「有來」一票。', '第 12 列：（0.38 ＋ 0.71 ＋ 0.43）÷ 3。'],
        explanation: '第 12 列只有 k-NN 投「有來」，多數決答「沒來」；平均機率約 0.51，答「有來」，實際上沒來，平均機率答錯了。第 92 列兩票「有來」，但兩票都只有五成多的把握，第三個只有 0.29，平均 0.46，答「沒來」，又錯了。平均機率不是一定比較好，它比較相信「有把握」的模型，而有把握不代表正確。',
        mistakes: [
          { answer: { votes12: '1', mean12: '0.51', soft12: '沒來', hard92: '有來', soft92: '有來' }, why: '把多數決的答案當成平均機率的答案了。平均機率看的是平均有沒有超過 0.5，不是票數。' },
          { answer: { votes12: '2', mean12: '0.51', soft12: '有來', hard92: '沒來', soft92: '沒來' }, why: '投票時把 0.43 也算成一票；超過 0.5 才算。' },
        ],
      },
      {
        id: 'ml23-m-where', kind: 'classify', title: '這一步該放在哪裡？',
        statement: '判斷每一步要放進流程、在每一折裡面學，還是切折之前先做就好。',
        categories: ['放進流程：它從資料學東西', '切折之前先做：它不從資料學東西'],
        items: [
          { id: 'ml23-w-median', text: '用中位數補上沒填的距離', answer: 0, why: '中位數是從資料算出來的，只能用訓練資料。' },
          { id: 'ml23-w-unit', text: '把公尺換成公里', answer: 1, why: '固定除以 1000，跟其他列無關。' },
          { id: 'ml23-w-pick', text: '從 300 欄裡留下和答案關聯最強的 10 欄', answer: 0, why: '它看了答案，放在外面會嚴重虛高。' },
          { id: 'ml23-w-week', text: '從報名日期算出星期幾', answer: 1, why: '每一列自己就能算，不必看別的列。' },
          { id: 'ml23-w-scale', text: '減掉平均、除以標準差', answer: 0, why: '平均與標準差是學到的數字，新資料要沿用訓練時的。' },
          { id: 'ml23-w-twice', text: '刪掉重複登記的同一筆報名', answer: 1, why: '一定要在切折之前做，否則同一筆會同時出現在訓練與考題裡。' },
        ],
        hints: ['問自己：只給我一列新資料，這一步做得出來嗎？', '做得出來就不必學；需要別的列才算得出來，就要放進流程。'],
        explanation: '判斷的方法是「換一批訓練資料，這一步會不會改變」。中位數、平均、留下哪幾欄都會變，要放進流程；換單位、算星期幾不會變。刪重複列是例外：它雖然要看別的列，卻必須在切折之前做，因為重複的列分到兩邊就是洩漏。',
        mistakes: [
          { answer: { 'ml23-w-median': '1', 'ml23-w-unit': '1', 'ml23-w-pick': '0', 'ml23-w-week': '1', 'ml23-w-scale': '1', 'ml23-w-twice': '1' }, why: '補空白與標準化也學了數字。放外面的差別常常很小，但新資料進來時，一定要沿用訓練時學到的數字。' },
          { answer: { 'ml23-w-median': '0', 'ml23-w-unit': '1', 'ml23-w-pick': '0', 'ml23-w-week': '1', 'ml23-w-scale': '0', 'ml23-w-twice': '0' }, why: '重複的列如果切折之後才刪，同一筆報名可能已經分到訓練與考題兩邊了。' },
        ],
      },
      {
        id: 'ml23-m-team', kind: 'classify', title: '要不要組隊？',
        statement: '為每個情境選出最合適的做法。',
        categories: ['用最好的那一個就好', '多數決或平均機率', '堆疊'],
        items: [
          { id: 'ml23-t-even', text: '三個模型的準確率是 0.81、0.80、0.82，答錯的列大多不同', answer: 1, why: '差不多好、又錯在不同的地方，投票最有效，也最便宜。' },
          { id: 'ml23-t-weak', text: '一個模型 0.90，另外兩個只有 0.70；資料只有 80 列', answer: 0, why: '兩個弱的會用票數壓過強的；資料這麼少，第二層也學不準該信誰。' },
          { id: 'ml23-t-same', text: '三個模型都是邏輯迴歸，只有 C 稍微不同，答案幾乎一樣', answer: 0, why: '錯在同樣的地方，合起來還是錯。' },
          { id: 'ml23-t-big', text: '有 5 萬列資料；三個模型各擅長不同的客人，時間很充裕，多準一點點都很有價值', answer: 2, why: '資料夠多，第二層學得出什麼時候該信誰，也負擔得起多好幾倍的訓練。' },
          { id: 'ml23-t-explain', text: '每一次拒絕，都要能向客人說明是哪個因素造成的', answer: 0, why: '組合起來的模型很難解釋。一個好解釋的模型，通常比多一點點準確率重要。' },
          { id: 'ml23-t-label', text: '三個差不多好的模型都已經訓練好了，其中一個只給類別、不給機率；希望不再多花訓練時間', answer: 1, why: '多數決只需要類別，也不必再訓練。' },
        ],
        hints: ['先看模型是不是都不差，再看它們錯的地方一不一樣。', '堆疊要多訓練很多次，也要夠多的資料給第二層學。'],
        explanation: '預設用最好的一個。幾個模型差不多好、又錯在不同的地方，才值得投票；資料多、時間夠、模型各有擅長，才考慮堆疊。不管用哪一種，都要在同樣的折上和「最好的單一模型」比較過，有贏才用。',
        mistakes: [
          { answer: { 'ml23-t-even': '1', 'ml23-t-weak': '1', 'ml23-t-same': '1', 'ml23-t-big': '2', 'ml23-t-explain': '0', 'ml23-t-label': '1' }, why: '投票不會自動變準：弱的會拖累強的，一模一樣的合起來也沒有新的資訊。' },
          { answer: { 'ml23-t-even': '2', 'ml23-t-weak': '2', 'ml23-t-same': '0', 'ml23-t-big': '2', 'ml23-t-explain': '0', 'ml23-t-label': '2' }, why: '堆疊不是永遠最好：它要多訓練很多次，資料少的時候第二層學不到東西，也不是每個情境都負擔得起。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml23-p-parts', title: '照訓練資料的規矩，準備新資料',
      statement: '讀入一張表，有些列是訓練資料，有些是新資料。從**訓練資料**學會補空白、標準化與類別的欄，再印出每一筆新資料會變成哪些數字。標準差除以列數；訓練資料某一欄全部一樣時，標準化只減平均。',
      inputFormat: '第一行是 `mean` 或 `median`，表示空白補什麼。接下來是 CSV，欄名是 `set,x1,x2,kind`：`set` 是 `train` 或 `new`，兩種列可能交錯；`x1`、`x2` 是數字，可能空白；`kind` 是類別，不會空白。',
      outputFormat: '第一行印 `columns`、`x1`、`x2`，再接訓練資料出現過的類別（依字母順序，寫成 `kind=類別`），以空白分隔。之後每一筆新資料印一行：各欄的數字，都到小數第三位。新資料的類別沒在訓練資料出現過時，類別的欄全部是 0。訓練資料的某個數字欄全部空白時，整個輸出只有 `no value in x1`（或 `x2`；兩欄都是時印 `x1`）。',
      constraints: ['至少一列 `train`、一列 `new`，最多 1,000 列', '`kind` 只有英文小寫字母'],
      samples: [
        { kind: 'normal', input: 'median\nset,x1,x2,kind\ntrain,2,10,web\ntrain,4,,phone\ntrain,6,30,web\ntrain,,50,phone\nnew,4,30,web\nnew,,10,shop\n', output: 'columns x1 x2 kind=phone kind=web\n0.000 0.000 0.000 1.000\n0.000 -1.414 0.000 0.000', note: 'x1 的中位數是 4，平均也是 4；`shop` 沒有在訓練資料出現過，兩個類別欄都是 0' },
      ],
      tests: [
        { kind: 'normal', input: 'mean\nset,x1,x2,kind\ntrain,1.5,200,b\nnew,3,,c\ntrain,2.5,,a\ntrain,8,260,c\ntrain,,320,a\nnew,10,400,a\ntrain,4,310,b\nnew,0,150,b\n', output: 'columns x1 x2 kind=a kind=b kind=c\n-0.452 0.000 0.000 0.000 1.000\n2.711 2.993 1.000 0.000 0.000\n-1.807 -2.875 0.000 1.000 0.000', note: '新資料夾在訓練資料中間；只有 train 的列可以學' },
        { kind: 'edge', input: 'median\nset,x1,x2,kind\ntrain,5,1,a\ntrain,5,2,a\ntrain,5,6,a\nnew,5,2,a\nnew,9,,b\n', output: 'columns x1 x2 kind=a\n0.000 -0.463 1.000\n4.000 -0.463 0.000', note: 'x1 在訓練資料裡全部是 5，標準差是 0，只減平均' },
        { kind: 'edge', input: 'mean\nset,x1,x2,kind\ntrain,1,10,x\ntrain,3,20,y\nnew,100,-500,z\nnew,,,y\nnew,1.9999,15,y\n', output: 'columns x1 x2 kind=x kind=y\n98.000 -103.000 0.000 0.000\n0.000 0.000 0.000 1.000\n0.000 0.000 0.000 1.000', note: '新資料再怎麼離譜，也不能改變學到的平均；最後一筆的 x1 只比平均小一點點，要印 0.000' },
        { kind: 'error', input: 'mean\nset,x1,x2,kind\ntrain,1,,a\ntrain,2,,b\nnew,1,7,a\n', output: 'no value in x2', note: '新資料有 x2，但不能拿新資料來學' },
        { kind: 'error', input: 'median\nset,x1,x2,kind\ntrain,,,a\ntrain,,3,b\nnew,1,7,a\n', output: 'no value in x1', note: 'x1 一個值都沒有' },
      ],
      hints: [
        '數字欄用一條小的 Pipeline（`SimpleImputer`、`StandardScaler`），類別欄用 `OneHotEncoder(handle_unknown="ignore")`，再用 `ColumnTransformer` 放在一起。',
        '只對 `train` 的列呼叫 `fit`，對 `new` 的列只呼叫 `transform`。',
        '常見錯誤（測資會抓到）：把新資料一起拿去算平均、新資料自己再 `fit` 一次、印出 `-0.000`（格式寫成 `f"{v:z.3f}"`，`z` 會去掉 0 前面的負號）。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

strategy = sys.stdin.readline().strip()
table = pd.read_csv(sys.stdin, dtype={"set": str, "kind": str})
train = table[table["set"] == "train"]
new = table[table["set"] == "new"]
numbers = ["x1", "x2"]
empty = [c for c in numbers if train[c].isna().all()]

if empty:
    print("no value in", empty[0])
else:
    steps = Pipeline([("fill", SimpleImputer(strategy=strategy)),
                      ("scale", StandardScaler())])
    prepare = ColumnTransformer([
        ("num", steps, numbers),
        ("cat", OneHotEncoder(handle_unknown="ignore"), ["kind"])],
        sparse_threshold=0)
    prepare.fit(train)                     # 只從 train 的列學
    kinds = prepare.named_transformers_["cat"].categories_[0]
    print("columns", *numbers, *(f"kind={k}" for k in kinds))
    for row in prepare.transform(new):
        print(*(f"{v:z.3f}" for v in row))     # z：不印 -0.000` },
      judge: 'none',
    },
    {
      id: 'ml23-p-team', title: '自己寫投票',
      statement: '好幾個模型已經對每一列說出「是 1」的機率。算出每一列的票數、多數決、平均機率與它的答案，最後比較每個模型與兩種合起來的做法各答對幾列。',
      inputFormat: '第一行是模型的名稱，以空白分隔。之後每行是一列：編號、正確答案（0 或 1），再接每個模型說的機率。',
      outputFormat: '每一列印：編號、投給 1 的票數、多數決的答案、平均機率（小數第三位）、平均機率的答案。機率要**超過** 0.5 才算投給 1，平均機率也一樣；同票時多數決答 0。全部的列印完，依序印每個模型、`hard`、`soft` 各答對幾列，寫成 `名稱 答對/總數`。資料有錯時，整個輸出只有第一個出錯的列：機率的個數和模型不同時印 `row 編號 has n probabilities`；個數對、但有數字不在 0 到 1 之間時印 `row 編號 is not a probability`。',
      constraints: ['1 到 20 個模型，1 到 1,000 列', '名稱與編號不含空白，模型不會叫 `hard` 或 `soft`'],
      samples: [
        { kind: 'normal', input: 'line near tree\n12 0 0.38 0.71 0.43\n44 1 0.38 0.29 0.91\n92 1 0.51 0.57 0.29\n99 1 0.80 0.71 0.66\n', output: '12 1 0 0.507 1\n44 1 0 0.527 1\n92 2 1 0.457 0\n99 3 1 0.723 1\nline 3/4\nnear 2/4\ntree 3/4\nhard 3/4\nsoft 2/4', note: '前三列是探索器裡的第 12、44、92 列：兩種做法答得不一樣' },
      ],
      tests: [
        { kind: 'normal', input: 'a b c d e\nr1 1 0.9 0.4 0.4 0.95 0.45\nr2 0 0.2 0.6 0.55 0.52 0.1\nr3 0 0.1 0.2 0.3 0.4 0.45\nr4 1 0.7 0.8 0.9 0.6 0.2\n', output: 'r1 2 0 0.620 1\nr2 3 1 0.394 0\nr3 0 0 0.290 0\nr4 4 1 0.640 1\na 4/4\nb 2/4\nc 2/4\nd 3/4\ne 2/4\nhard 2/4\nsoft 4/4', note: '五個模型；r1 有兩個很有把握的，平均機率聽它們的' },
        { kind: 'edge', input: 'a b\np 1 0.9 0.3\nq 0 0.6 0.4\nr 0 0.2 0.7\n', output: 'p 1 0 0.600 1\nq 1 0 0.500 0\nr 1 0 0.450 0\na 2/3\nb 1/3\nhard 2/3\nsoft 3/3', note: '兩個模型會同票；q 的平均剛好是 0.5，不算超過' },
        { kind: 'edge', input: 'only\nu 1 0.5\nv 1 0.51\n', output: 'u 0 0 0.500 0\nv 1 1 0.510 1\nonly 1/2\nhard 1/2\nsoft 1/2', note: '只有一個模型；0.5 不算超過' },
        { kind: 'edge', input: 'a b c\ns 0 0.4 0.8 0.3\nt 1 0.9 0.55 0.05\nu 1 0.7 0.7 0.2\n', output: 's 1 0 0.500 0\nt 2 1 0.500 0\nu 2 1 0.533 1\na 3/3\nb 2/3\nc 1/3\nhard 3/3\nsoft 2/3', note: '前兩列的平均都剛好是 0.5，答 0' },
        { kind: 'error', input: 'a b c\nm 1 0.6 0.7 0.8\nn 0 0.6 0.7\n', output: 'row n has 2 probabilities', note: 'n 少了一個機率；前面的列也不印' },
        { kind: 'error', input: 'a b c\nm 1 0.6 0.7 0.8\nn 0 0.6 1.2 0.4\no 1 0.5\n', output: 'row n is not a probability', note: '兩列都有錯，只報第一個' },
      ],
      hints: [
        '先把全部的列檢查一遍，沒有錯再開始算，錯誤時才不會印出一半。',
        '`sum(p > 0.5 for p in ps)` 就是票數；超過一半是 `votes > len(ps) / 2`。',
        '0.4、0.8、0.3 用 `+=` 一個一個加，電腦算出來的平均比 0.5 多一點點；比較時留一點空間，例如 `mean > 0.5 + 1e-9`。',
      ],
      solution: { Python: code`import sys

lines = [line.split() for line in sys.stdin.read().splitlines() if line.strip()]
names, rows = lines[0], lines[1:]


def problem():
    for row_id, truth, *given in rows:
        if len(given) != len(names):
            return f"row {row_id} has {len(given)} probabilities"
        if any(not 0 <= float(p) <= 1 for p in given):
            return f"row {row_id} is not a probability"
    return None


wrong = problem()
if wrong:
    print(wrong)
else:
    right = {name: 0 for name in [*names, "hard", "soft"]}
    for row_id, truth, *given in rows:
        ps = [float(p) for p in given]
        votes = sum(p > 0.5 for p in ps)
        mean = sum(ps) / len(ps)
        hard = int(votes > len(ps) / 2)    # 同票時答 0
        soft = int(mean > 0.5 + 1e-9)      # 剛好一半時答 0
        print(row_id, votes, hard, f"{mean:.3f}", soft)
        answers = [int(p > 0.5) for p in ps] + [hard, soft]
        for name, answer in zip(right, answers):
            right[name] += answer == int(truth)
    for name, n in right.items():
        print(name, f"{n}/{len(rows)}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml23-q-predict', prompt: '流程是「補中位數、標準化、邏輯迴歸」，已經用訓練資料 `fit` 過。現在對 5 筆新資料呼叫 `predict`，新資料裡的空白會補成什麼？',
      options: ['這 5 筆新資料的中位數', '0', '訓練資料的中位數', '新資料和訓練資料合起來的中位數'],
      answer: 2, explanation: '`predict` 只套用 `fit` 時學到的數字，不會再學。用新資料自己的中位數，同一位客人的答案就會隨著一起送來的人改變。合起來重算等於每次都換一個模型。補 0 則是把「不知道」當成「零公里」。',
    },
    {
      id: 'ml23-q-leak', prompt: '同事有 80 位病人、5,000 個基因欄。他先用全部資料挑出和疾病關聯最強的 20 欄，再對這 20 欄做 5 折交叉驗證，準確率 0.93。最大的問題是什麼？',
      options: ['挑欄的時候已經看過每一折的考題答案，0.93 很可能虛高', '20 欄太少，應該全部都用', '5 折太少，改成 10 折就沒有問題', '沒有標準化，分數不準'],
      answer: 0, explanation: '5,000 欄裡，光靠運氣就會有很多欄和 80 個答案很像。用全部答案挑出來之後，每一折的考題其實都洩漏了。改成 10 折、加上標準化或多留幾欄，都沒有解決「挑的時候看過答案」。要把選欄放進流程，每一折重新挑。',
    },
    {
      id: 'ml23-q-name', prompt: '要在 `GridSearchCV` 裡調整下面這條流程的「留下幾欄」，參數名稱該寫什麼？',
      code: { language: 'Python', text: 'flow = Pipeline([("scale", StandardScaler()),\n                 ("pick", SelectKBest(f_classif)),\n                 ("model", LogisticRegression())])' },
      options: ['`k`', '`SelectKBest__k`', '`pick.k`', '`pick__k`'],
      answer: 3, explanation: '名稱是「步驟的名稱、兩條底線、參數」。步驟的名稱是你自己取的 `pick`，不是類別的名稱 `SelectKBest`。只寫 `k`，流程不知道是哪一步的；點是 Python 取屬性的寫法，不是搜尋用的名稱。',
    },
    {
      id: 'ml23-q-unknown', prompt: '流程裡用了 `OneHotEncoder(handle_unknown="ignore")`。訓練時的管道只有「網站」與「電話」，新資料出現「團體」。會發生什麼事？',
      options: ['程式報錯並停止', '「網站」與「電話」兩欄都是 0，流程照常給出預測', '自動多出一欄「團體」，其他不變', '這一列被刪掉，沒有預測'],
      answer: 1, explanation: '沒看過的類別在每一欄都填 0，模型只靠其他欄來猜。報錯是沒有加這個設定時的預設行為。欄數在 `fit` 時就固定了，不會增加；每一列新資料也都會有預測。這種列變多時，就該用新的資料重新訓練。',
    },
    {
      id: 'ml23-q-soft', prompt: '三個模型說「會退貨」的機率是 0.55、0.60、0.05。多數決與平均機率（門檻 0.5）各答什麼？',
      options: ['都答會退貨', '多數決答會退貨，平均機率答不會', '多數決答不會，平均機率答會退貨', '都答不會'],
      answer: 1, explanation: '有兩個超過 0.5，多數決答「會退貨」。平均是 1.20 ÷ 3 ＝ 0.40，沒有超過 0.5，平均機率答「不會」。第三個模型很有把握，把平均拉了下來。',
    },
    {
      id: 'ml23-q-vote', prompt: '哪一種情況，把三個模型拿來投票最可能比單獨用最好的那一個更準？',
      options: ['三個模型都差不多好，而且常常錯在不同的列', '三個模型的答案幾乎完全一樣', '一個很準，另外兩個只比亂猜好一點', '三個都是同一個設定的邏輯迴歸，用同樣的資料訓練'],
      answer: 0, explanation: '錯在不同的列時，其他兩票可以把錯的蓋過去。答案幾乎一樣，或根本是同一個模型，投票的結果也不會變。兩個弱的加起來有兩票，反而會壓過準的那一個。',
    },
    {
      id: 'ml23-q-stack', prompt: '堆疊的第二層，為什麼要用「折外」的機率來訓練？',
      options: ['折外的機率加起來會等於 1', '這樣第一層只要訓練一次就好', '第二層只能接受沒有標準化的資料', '模型對自己看過的列太有把握，會讓第二層誤判該信誰'],
      answer: 3, explanation: '第二層要學的是「面對沒看過的資料，誰說的比較可靠」，所以教材也要是沒看過時說的機率。代價是第一層要多訓練好幾次，不是比較少。機率加起來等於 1 與標準化都跟這件事無關。',
    },
    {
      id: 'ml23-q-save', prompt: '訓練好的流程要交給另一個部門，每天預測新的報名。哪一種做法最好？',
      options: ['只存邏輯迴歸，把前處理的步驟寫在文件裡請對方照做', '請對方每天用新的報名重新 `fit` 一次流程', '存整條流程，附上套件版本，並用幾列已知的資料核對載入後的答案', '把訓練資料寄給對方，請對方自己訓練'],
      answer: 2, explanation: '整條流程帶著學到的中位數、平均與欄的順序，對方只要呼叫 `predict`。照文件重做很難一模一樣，少一步也不會報錯。新的報名還沒有「有沒有到場」的答案，根本不能 `fit`。寄出訓練資料則多了個人資料外流的風險，訓練出來的也不保證相同。',
    },
  ],
};
