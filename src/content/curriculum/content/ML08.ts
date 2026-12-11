import type { LessonContent } from '../schema';
import type { ClassificationSpec } from '@/lib/ml/classification';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML08 k-NN 最近鄰分類 (python-code + classification-explorer, science environment). Three made-up tables of 港邊書店: eight
 * hand-written books (six vote, two are the test rows of split seed 9) whose distances can be worked out by hand; 160 books
 * with two scores on the same 0–10 scale, for choosing k on a validation part; 120 books by height (cm) and weight (g),
 * where not scaling leaves the weight to decide. The explorers' numbers come from src/lib/ml/classification.ts (split
 * seed 1 unless the text says otherwise; averages over the seeds 1–20), the programs' from tests/python-science.test.ts;
 * the programs make their own data, so their numbers differ from the explorers'.
 */
const shelf: MlDataset = {
  id: 'ml08-shelf', title: '書架上的八本書', note: '每一列是一本書，「劇情」與「知識」是試讀的人打的分數，滿分 10 分；',
  columns: [
    { id: 'kind', label: '書架', type: 'category', values: ['小說', '科普'] },
    { id: 'plot', label: '劇情', type: 'number', unit: '分' },
    { id: 'know', label: '知識', type: 'number', unit: '分' },
  ],
  rows: [['小說', 6, 4], ['科普', 5, 8], ['小說', 8, 3], ['科普', 1, 5], ['科普', 2, 9], ['小說', 9, 1], ['小說', 7, 2], ['科普', 3, 7]],
};
const books: MlDataset = {
  id: 'ml08-books', title: '160 本試讀過的書', note: '每一列是一本書，兩個分數是幾位試讀者的平均，大約七成的書放在小說架；',
  columns: [
    { id: 'kind', label: '書架', type: 'category', values: ['小說', '科普'] },
    { id: 'plot', label: '劇情', type: 'number', unit: '分', decimals: 1 },
    { id: 'know', label: '知識', type: 'number', unit: '分', decimals: 1 },
  ],
  recipe: {
    seed: 28, count: 160,
    columns: {
      kind: { kind: 'pick', weights: { 小說: 7, 科普: 3 } },
      plot: { kind: 'linear', intercept: 0, terms: { kind: { 小說: 6.2, 科普: 4.2 } }, noise: 1.4, min: 0, max: 10 },
      know: { kind: 'linear', intercept: 0, terms: { kind: { 小說: 4, 科普: 6.2 } }, noise: 1.4, min: 0, max: 10 },
    },
  },
};
const parcels: MlDataset = {
  id: 'ml08-parcels', title: '輸送帶上的 120 本書', note: '每一列是一本書，機器只量得到高度與重量；',
  columns: [
    { id: 'kind', label: '種類', type: 'category', values: ['漫畫', '小說', '繪本'] },
    { id: 'height', label: '高度', type: 'number', unit: '公分', decimals: 1 },
    { id: 'weight', label: '重量', type: 'number', unit: '公克' },
  ],
  recipe: {
    seed: 13, count: 120,
    columns: {
      kind: { kind: 'pick', weights: { 漫畫: 1, 小說: 1, 繪本: 1 } },
      height: { kind: 'linear', intercept: 0, terms: { kind: { 漫畫: 18, 小說: 21.5, 繪本: 25 } }, noise: 1.4, min: 14, max: 31 },
      weight: { kind: 'linear', intercept: 0, terms: { kind: { 漫畫: 250, 小說: 380, 繪本: 380 } }, noise: 90, min: 80 },
    },
  },
};
const knn = (k: number) => ({ kind: 'knn' as const, k, metric: 'euclidean' as const });
/** Split seed 9 puts rows 7 and 8 in the test part, so the six books of the text's table vote. */
const hand = (k: number): ClassificationSpec => ({ features: ['plot', 'know'], target: 'kind', split: { test: 0.25, seed: 9 }, scale: 'none', model: knn(k) });
const scored = (k: number, seed = 1): ClassificationSpec => ({ features: ['plot', 'know'], target: 'kind', split: { test: 0.25, validation: 0.25, seed }, scale: 'none', model: knn(k) });
const measured = (scale: ClassificationSpec['scale'], seed = 1): ClassificationSpec => ({ features: ['height', 'weight'], target: 'kind', split: { test: 0.25, seed }, scale, model: knn(5) });
/** The exercises' own points. */
const quiet = { plot: 3, know: 3 }, small = { height: 18, weight: 380 };

export const ML08: LessonContent = {
  lessonId: 'ML08',
  motivation: '港邊書店來了一位新店員，店長沒有給他任何規則，只說：「不知道一本新書該放哪一架，就去找店裡和它最像的幾本，看它們放在哪裡。」這句話就是 k-NN：沒有公式，也幾乎不用訓練，卻真的能分類。本課把它做完整：怎樣才算「像」（距離）、要問幾本（k）、為什麼重量用公克記錄就會讓答案走樣（縮放），以及這個看起來免費的方法，帳單其實寄到哪裡去了（預測成本與維度詛咒）。',
  sections: [
    {
      id: 'ml08-distance', title: '問最近的鄰居：距離怎麼算',
      blocks: [
        { type: 'p', text: '書店有兩個書架：小說架與科普架。每本書都請人試讀，打兩個分數：劇情與知識，各 0 到 10 分。現在來了一本新書，劇情 5 分、知識 5 分，該放哪一架？這是 ML01 說的分類問題，兩個分數是特徵，書架是要預測的類別。k-NN（k-nearest neighbors，k 個最近的鄰居）的做法只有三步：' },
        { type: 'list', ordered: true, items: [
          '算距離：把新書和訓練集的每一本書比一次，距離越小越像。',
          '找鄰居：留下距離最小的 k 本。k 是你決定的數字，例如 3。',
          '投票：這 k 本裡哪一類最多，就猜新書是那一類。',
        ] },
        { type: 'p', text: '「距離」要先講好怎麼算，這叫距離度量（distance metric）。最常用的有兩種。把書想成一張地圖上的點，劇情是東西向，知識是南北向：' },
        { type: 'list', items: [
          '歐氏距離（Euclidean distance）：像小鳥直線飛過去。每個特徵的差先平方，加起來，再開根號。',
          '曼哈頓距離（Manhattan distance）：像在棋盤狀的街道上走，只能走東西向和南北向。每個特徵的差取絕對值，直接加起來。',
        ] },
        { type: 'p', text: '下面是店裡六本書到新書（劇情 5、知識 5）的距離。第 3 本的劇情差 3、知識差 2，歐氏距離是 √(3² ＋ 2²) ＝ √13，大約 3.606；曼哈頓距離是 3 ＋ 2 ＝ 5。自己先算一次第 5 本再對答案。' },
        { type: 'table', head: ['書', '書架', '（劇情，知識）', '劇情差', '知識差', '歐氏距離', '曼哈頓距離'], rows: [
          ['1', '小說', '（6，4）', '1', '1', '1.414', '2'],
          ['2', '科普', '（5，8）', '0', '3', '3', '3'],
          ['3', '小說', '（8，3）', '3', '2', '3.606', '5'],
          ['4', '科普', '（1，5）', '4', '0', '4', '4'],
          ['5', '科普', '（2，9）', '3', '4', '5', '7'],
          ['6', '小說', '（9，1）', '4', '4', '5.657', '8'],
        ] },
        { type: 'p', text: '取 k = 3。用歐氏距離，最近的是第 1、2、3 本，小說 2 票、科普 1 票，猜小說。用曼哈頓距離，最近的是第 1、2、4 本，科普 2 票，猜科普。同一本新書，換一把尺，答案就不同。差別在第 3 本和第 4 本：第 3 本在斜的方向，小鳥可以抄近路，走街道的人不行；第 4 本的差距全在同一個方向，兩種走法一樣長。' },
        { type: 'p', text: '沒有哪一種永遠比較好。歐氏距離會把差先平方，所以特別在意「某一個特徵差很多」；曼哈頓距離對大差距沒有額外加重。不確定時先用歐氏，另一種當成可以試的設定。特徵超過兩個也一樣，只是多加幾項：三個特徵的歐氏距離，就是三個差的平方加起來再開根號。下面的 Python 範例用 NumPy 一次算完六本書：`books - new` 靠廣播（ML02）讓每一列都減掉新書，`argsort` 則回答「由小到大排，各是原本的第幾個」，從 0 開始數。' },
        { type: 'example', id: 'ml08-e-distance' },
        { type: 'callout', tone: 'tip', title: '只想排名，可以不開根號', text: '13 比 16 小，√13 也一定比 √16 小，開不開根號，誰近誰遠的順序都一樣。所以只要找鄰居時，很多程式省下這一步，直接比平方和。但要報告距離、或和別人的數字對照時，還是要開根號。' },
      ],
    },
    {
      id: 'ml08-vote', title: '投票：k 本書說了算',
      blocks: [
        { type: 'p', text: '下面的瀏覽器互動就是這六本書。星號 ★ 是新書，一開始放在（5，5）、k = 3，線連到它的三個鄰居。空心的兩個點是第 7、8 列，它們被留作測試集，不能投票。表格列出每個鄰居的列號、書架與距離，和上一節手算的相同。' },
        { type: 'example', id: 'ml08-x-vote' },
        { type: 'p', text: '先做第一件事：★ 不動，把「鄰居的數量 k」依序拉到 1、3、5。' },
        { type: 'table', head: ['k', '投票的書', '小說', '科普', '猜'], rows: [
          ['1', '第 1 本', '1 票', '0 票', '小說'],
          ['3', '第 1、2、3 本', '2 票', '1 票', '小說'],
          ['5', '第 1 到 5 本', '2 票', '3 票', '科普'],
        ] },
        { type: 'p', text: '資料沒變、新書沒變，只是多問了兩本，答案就翻了。k 值怎麼選，是下一節的主題。第二件事：k 拉回 3，把★移到（9，2），再移到（2，6）。這兩次都是 3 比 0，因為★走進了某一類書的地盤深處；在（5，5）則是 2 比 1，那裡是兩類的交界。得票的比例可以當成「有多少把握」：3 比 0 是 100%，2 比 1 是大約 67%。不過只問 3 本，100% 也只代表「附近這 3 本都是」，不要當成保證。' },
        { type: 'p', text: '第三件事：★放回（5，5），把 k 拉到 6。小說 3 票、科普 3 票，同票了。本頁的規則是「同票時，看同票的類別裡誰的書最近」，所以猜小說。下面的 Python 範例自己寫一個 k-NN，用同樣的規則，再和 scikit-learn 的 `KNeighborsClassifier` 對照；`Counter` 用來數票。' },
        { type: 'example', id: 'ml08-e-vote' },
        { type: 'p', text: '看（3，3）、k = 2 那一行：一比一同票，自己寫的猜 science（最近的那本），scikit-learn 猜 novel。它沒有錯，只是規則不同：同票時取排序在前的類別，n 排在 s 前面。兩邊 k 是奇數的答案都相同。' },
        { type: 'callout', tone: 'warning', title: '兩類還用偶數的 k', text: '偶數的 k 會同票，答案變成由「規則的細節」決定，換一個套件就可能不同，而且不會有任何錯誤訊息。只有兩類時，k 用奇數就一定分得出勝負。三類以上，奇數也可能同票，例如 k = 3 剛好一類一票，所以要知道你用的工具怎麼處理。' },
      ],
    },
    {
      id: 'ml08-k', title: 'k 值選擇：從鋸齒到一片同色',
      blocks: [
        { type: 'p', text: '如果對地圖上的每一個位置都問一次「放在這裡的新書會是哪一類」，再塗上顏色，兩種顏色的交界就是決策邊界（decision boundary）。下面換成 160 本書，切成訓練集 80 本、驗證集 40 本、測試集 40 本（ML04：驗證集用來選設定，測試集最後才看）。一開始是「決策邊界」、k = 1。' },
        { type: 'example', id: 'ml08-x-k' },
        { type: 'p', text: '把 k 從 1 慢慢拉到 49，看底色。k = 1 時，邊界像鋸齒，小說的地盤裡還有好幾塊科普的小島：只要有一本科普書剛好落在小說堆裡，它周圍的新書就全部跟著它。k = 15 時小島幾乎都消失，剩下一條從左下走到右上的平滑邊界。k = 49 時整張圖變成同一色，什麼書來都猜小說。再按「k 與準確率」，或展開「每一個 k 的準確率」看數字：' },
        { type: 'table', head: ['k', '決策邊界', '訓練集（80 本）', '驗證集（40 本）'], rows: [
          ['1', '鋸齒，有小島', '100%', '72.5%'],
          ['5', '還有一點小島', '86.25%', '90%'],
          ['15', '平滑', '86.25%', '92.5%'],
          ['31', '平滑，小說的地盤變大', '81.25%', '87.5%'],
          ['41', '科普只剩一個角落', '75%', '77.5%'],
          ['49', '全部是小說', '71.25%', '72.5%'],
        ] },
        { type: 'p', text: 'k 太小，模型把每一本書的巧合都當真，這叫過擬合（overfitting）：訓練集滿分，換一批書就不行。k 太大，問的書遠到和新書沒什麼關係，真正的差別被平均掉了，這叫欠擬合（underfitting）：連訓練集都答不好。兩個極端的驗證準確率都是 72.5%，剛好等於「一律猜小說」。' },
        { type: 'p', text: '為什麼 k = 49 一定猜小說？數一數就知道：訓練集的 80 本書裡，科普只有 23 本。問 49 本，科普就算全部到齊也只有 23 票，小說至少有 26 票。所以 k 只要超過少數類別的兩倍，不管新書在哪裡，答案永遠是多數的那一類。' },
        { type: 'p', text: '那該選幾？看驗證集，k = 6 到 22 全部並列最高的 92.5%（再往後也有幾個 k 一樣高）。這很常見：一份 40 本的驗證集，差一本就是 2.5 個百分點，分不出細微的好壞。並列時選中間的，例如 15，因為它左右兩邊也都好，不太可能只是運氣。決定之後，才看一次測試集：92.5%（37／40）。' },
        { type: 'p', text: '這一次的切分運氣算好。把種子 1 到 20 各切一次，測試準確率的平均是：k = 1 為 79.1%、k = 5 為 86.5%、k = 15 為 87.3%、k = 25 為 86.0%、k = 35 為 82.4%、k = 49 為 73.5%。兩端明顯差，中間一大段差不多。驗證集選出來的 k 也會跟著晃動：種子 15 選出 5，種子 4 選出 31。所以結論要寫「k 在 5 到 25 之間都不錯」，不要寫「最佳的 k 是 15」。' },
        { type: 'p', text: 'k 這種訓練之前就要由人決定的設定，叫超參數（hyperparameter）；用歐氏還是曼哈頓距離，也是一個。找 k 有一個常見的起點：訓練集列數的平方根，80 本大約是 9，再往兩邊試。下面的 Python 範例自己產生 400 本書（和瀏覽器互動是不同的資料），用 Pipeline 做同一件事：逐一試 k，用驗證集選，最後只算一次測試分數。' },
        { type: 'example', id: 'ml08-e-choose' },
        { type: 'p', text: '形狀和瀏覽器互動一樣：k = 1 的訓練分數是 1.0，驗證卻只有 0.7375；中間最高；k = 201 的 0.7125 就是「一律猜小說」。k = 25 與 51 並列，`max` 取先出現的 25。測試分數 0.8750，比「一律猜小說」的 0.7125 好很多。' },
        { type: 'callout', tone: 'warning', title: '「k = 1 的準確率 100%，就用它」', text: '這個 100% 是訓練集的分數。每本訓練用的書，最近的鄰居就是它自己，距離 0，當然答對；它測的是「背得起來嗎」，不是「會不會分類」。k-NN 的訓練分數不能拿來選 k，永遠會選到 1。' },
        { type: 'callout', tone: 'warning', title: '看著測試集選 k', text: '試了 50 個 k，挑測試分數最高的報告，等於拿考題練習。在「k 與準確率」裡，測試集那條線也畫了出來，是為了讓你看形狀；選 k 的時候，只能看驗證集那條線。' },
      ],
    },
    {
      id: 'ml08-scaling', title: '特徵縮放：單位大的說了算',
      blocks: [
        { type: 'p', text: '換一個場景：書從輸送帶過來，機器只量得到高度（公分）與重量（公克），要分成漫畫、小說、繪本。漫畫矮又輕，小說中等，繪本最高；小說和繪本的重量差不多，要靠高度分。★是一本 24.5 公分、300 公克的新書，這麼高，人一看就猜繪本。下面的瀏覽器互動一開始沒有標準化、k = 5：' },
        { type: 'example', id: 'ml08-x-scale' },
        { type: 'p', text: '它猜漫畫。看「最近的鄰居」：第 5 近的是第 78 列，高度只有 16.0 公分，比★矮了 8.5 公分，根本是小一號的書，只因為重量 299 公克，幾乎一樣，就被當成鄰居。真正像的第 46 列（24.0 公分、283 公克）反而沒有上榜。手算一下：' },
        { type: 'table', head: ['書', '高度差', '重量差', '歐氏距離（不縮放）', '標準化之後'], rows: [
          ['第 78 列，漫畫', '8.5 公分', '1 公克', '√(72.25 ＋ 1) ≈ 8.56', '高度 2.53、重量 0.01，距離大約 2.53'],
          ['第 46 列，繪本', '0.5 公分', '17 公克', '√(0.25 ＋ 289) ≈ 17.01', '高度 0.15、重量 0.17，距離大約 0.22'],
        ] },
        { type: 'p', text: '17 公克不過是三、四張影印紙，8.5 公分卻是半本書的高度。但距離只看數字：17 比 8.5 大，所以它認為第 46 列比較遠。特徵的單位決定了數字的大小，數字大的特徵就主導了距離。這份資料的高度在 14.5 到 27.3 之間，重量在 80 到 620 之間，所以重量說了算。' },
        { type: 'p', text: '解法是 ML04 的標準化：減平均、除以標準差。訓練集的高度標準差大約 3.36 公分，重量大約 101.26 公克，8.5 公分變成 2.53 個標準差，17 公克只有 0.17 個。勾選「先把特徵標準化」：五個鄰居換了四個，答案變成繪本。再按「決策邊界」，切換勾選比較：' },
        { type: 'table', head: ['', '不縮放', '標準化'], rows: [
          ['決策邊界', '大多是橫紋：左右移動（高度變了）常常不換顏色', '三塊地盤，高度與重量都有作用'],
          ['測試集準確率（種子 1）', '63.33%（19／30）', '90%（27／30）'],
          ['測試集準確率（種子 1 到 20 的平均）', '57.3%', '85.0%'],
        ] },
        { type: 'p', text: '20 次切分裡，每一次都是標準化比較好。橫紋是忘了縮放的典型樣子：看到邊界幾乎和某一軸平行，就該檢查單位。另外，單位本來就是人隨便選的，書不會因為你改用公釐而變高。下面的 Python 範例用三組單位記錄同樣的六本書，看最近的是誰：' },
        { type: 'example', id: 'ml08-e-units' },
        { type: 'p', text: '不縮放時，三組單位給出三個不同的答案；標準化之後，三組都是 picture E，連距離 0.81 都一樣。因為公分換公釐，平均與標準差也跟著乘 10，相除就抵消了。上一節的劇情與知識沒有縮放也沒事，是因為兩個都是 0 到 10 分，分散的程度也接近。' },
        { type: 'callout', tone: 'warning', title: '新書用自己的平均來標準化', text: '縮放的平均與標準差只能從訓練集學，新書、驗證集、測試集都用同一組。最不會出錯的寫法是 `make_pipeline(StandardScaler(), KNeighborsClassifier(15))`：呼叫 `fit` 時一起學，呼叫 `predict` 時自動套用。' },
        { type: 'callout', tone: 'note', title: '縮放讓每個特徵一樣大聲', text: '標準化之後，每個特徵的影響力都一樣，包括沒有用的特徵。k-NN 不會自己判斷哪個特徵重要，這個弱點最後一節會看到後果。' },
      ],
    },
    {
      id: 'ml08-lazy', title: '惰性學習：訓練免費，預測付錢',
      blocks: [
        { type: 'p', text: '訓練 k-NN 時，電腦做了什麼？幾乎什麼都沒做，只是把訓練資料存起來，等有人問了才開始算。這叫惰性學習（lazy learning）。線性迴歸剛好相反：訓練時辛苦找出幾個係數，預測時只要把特徵乘上係數，訓練資料可以丟掉。k-NN 沒有係數，訓練資料就是它的模型，一列都不能丟。' },
        { type: 'p', text: '預測一本新書的成本很好算：n 列訓練資料、d 個特徵，每一列的每個特徵都要減一次，所以是 n × d 次減法。這和 A03 的循序搜尋（linear search）一樣，每一列都要看過一遍。' },
        { type: 'table', head: ['訓練資料 n', '特徵 d', '預測 1 本', '預測 1000 本', '存訓練資料要多少記憶體'], rows: [
          ['80 列', '2', '160 次', '16 萬次', '1.28 KB'],
          ['1 萬列', '10', '10 萬次', '1 億次', '0.8 MB'],
          ['100 萬列', '100', '1 億次', '1000 億次', '800 MB'],
        ] },
        { type: 'p', text: '（記憶體以每個數字 8 bytes 計算。）你已經親眼看過這筆帳：決策邊界圖的底色，是瀏覽器把畫面分成 60 × 60 ＝ 3600 個位置，每個位置都當成一本新書問一次。160 本書那張圖有 80 本訓練資料，所以你每拉一下 k，它就算了 3600 × 80 ＝ 288000 個距離。' },
        { type: 'list', items: [
          '資料變 10 倍，預測就慢大約 10 倍。k 的大小幾乎沒有影響，因為不管留下幾本，都要先和全部的書比過。',
          '找最小的 k 個不必全部排序：用 D15 的堆積（heap），手上隨時只留目前最近的 k 本就夠了。但算距離這一步省不掉。',
          'scikit-learn 在特徵不多時，會先把訓練資料整理成樹，跳過明顯太遠的區域。特徵一多，這個技巧就不太管用，又回到每一列都要算。',
          '好處是更新很容易：多了一本書，加一列就好，不必重新訓練出一組係數。',
        ] },
        { type: 'callout', tone: 'warning', title: '「訓練只要一瞬間，所以 k-NN 很快」', text: '要看成本花在哪裡。訓練一個月做一次、預測每天做一百萬次的服務，k-NN 正好把成本放在最貴的地方。把 k-NN 放上手機，還得把整份訓練資料一起帶過去，裡面如果有不該外流的紀錄，也就一起帶出去了。' },
      ],
    },
    {
      id: 'ml08-curse', title: '維度詛咒：特徵越多，鄰居越不像鄰居',
      blocks: [
        { type: 'p', text: '一個特徵就是一個維度（dimension）。店長心想：高度和重量就有九成的準確率，那再加上書櫃編號、條碼末三碼、進貨那天的氣溫，不是更準嗎？下面的瀏覽器互動拿同樣的 120 本書（標準化、k = 5），一欄一欄加進和書的種類無關的亂數。' },
        { type: 'example', id: 'ml08-x-noise' },
        { type: 'table', head: ['加進幾欄亂數', '0', '1', '5', '10', '20', '50'], rows: [
          ['測試集準確率', '90%', '82.22%', '78.89%', '72.22%', '61.11%', '52.22%'],
          ['最近的距離 ÷ 最遠的距離', '4.93%', '11.24%', '27.19%', '37.81%', '50.1%', '64.66%'],
        ] },
        { type: 'p', text: '有用的兩欄一直都在，準確率卻從 90% 掉到 52.22%。把切分的種子換成 1 到 20，平均也是從 85.0% 掉到 50.4%。原因有兩個：' },
        { type: 'list', ordered: true, items: [
          '有用的特徵被淹沒。標準化之後每一欄一樣重要，加了 50 欄亂數，距離裡平均只有大約 52 分之 2 來自高度與重量，其餘都是雜訊。',
          '所有的書都變得差不多遠。看第二行：原本最近的書，距離只有最遠那本的 5%，遠近分明；加了 50 欄之後是 65%，最近的和最遠的差不到一倍。每本書總有幾欄湊巧接近、幾欄湊巧差很多，欄數一多，加起來就都差不多。既然誰都不近，問「最近的 5 本」也就沒有意義了。',
        ] },
        { type: 'p', text: '這種「特徵一多，距離就失去意義，需要的資料量暴增」的現象，叫維度詛咒（curse of dimensionality）。還有一個角度可以看出它有多嚴重。把書均勻撒在一個每邊長 1 的空間裡，要圈出離你最近的一成的書，得圈多大一塊？一個特徵時，圈一段長 0.1 的線就好；兩個特徵時，要圈每邊 0.316 的正方形，因為 0.316 × 0.316 大約是 0.1；特徵越多，每一邊就得越長：' },
        { type: 'example', id: 'ml08-e-far' },
        { type: 'p', text: '看最右邊那一欄：10 個特徵時，要圈到每個特徵範圍的 79.4%，才裝得下一成的書；100 個特徵時是 97.7%，等於每個特徵都從幾乎最小圈到幾乎最大。這樣的「鄰居」，其實是從整間店隨便抓的。真實資料的特徵彼此有關係，情況通常比純亂數好一些，但方向相同。' },
        { type: 'callout', tone: 'warning', title: '「多給一些特徵，模型自己會挑」', text: 'k-NN 不會挑。它沒有係數可以調成 0，每一欄都照單全收。加特徵之前先問「這一欄相近的書，真的比較可能是同一類嗎？」，再用驗證集比較加與不加的分數。' },
        { type: 'p', text: '能做的事有：拿掉無關的特徵；增加訓練資料（但要增加得非常多：兩個特徵各切 10 格是 100 格，六個特徵就有一百萬格要填）；改用會自己衡量特徵的模型；或先把很多特徵濃縮成幾個，之後的課會教。把整課串起來，用 k-NN 的順序是：' },
        { type: 'list', ordered: true, items: [
          '挑特徵：只留下「相近就比較可能同一類」的欄位，類別欄做 one-hot。',
          '切成訓練、驗證、測試三份。',
          '把標準化與 k-NN 放進同一個 Pipeline，只用訓練集 `fit`。',
          '用驗證集選 k（兩類就試奇數）與距離；並列時選中間的。',
          '測試集只算一次，和「一律猜最多的那一類」並列，並寫出有幾列。',
          '算一下 n × d，確定預測的速度與記憶體付得起。',
        ] },
        { type: 'p', text: '特徵少、資料不多、邊界彎彎曲曲時，k-NN 是很好的第一個模型，也很好解釋：「因為它和這五本書最像」。特徵很多，或每天要預測很多次時，就該換一個。' },
      ],
    },
  ],
  examples: [
    { id: 'ml08-e-distance', title: '用 NumPy 算兩種距離', description: '六本書到新書（5，5）的歐氏距離與曼哈頓距離，以及各自最近的三本。', code: { Python: code`import numpy as np

# six books: plot score, knowledge score
books = np.array([[6, 4], [5, 8], [8, 3], [1, 5], [2, 9], [9, 1]])
new = np.array([5, 5])

diff = books - new                 # every row minus the new book
euclidean = np.sqrt((diff ** 2).sum(axis=1))
manhattan = np.abs(diff).sum(axis=1)
print("euclidean", euclidean.round(3).tolist())
print("manhattan", manhattan.tolist())

# argsort: the positions, from the smallest value to the largest
print("argsort  ", np.argsort(manhattan).tolist())
for name, distance in [("euclidean", euclidean),
                       ("manhattan", manhattan)]:
    rows = np.argsort(distance)[:3] + 1    # rows count from 1
    print(f"nearest 3, {name}: {rows.tolist()}")` }, output: 'euclidean [1.414, 3.0, 3.606, 4.0, 5.0, 5.657]\nmanhattan [2, 3, 5, 4, 7, 8]\nargsort   [0, 1, 3, 2, 4, 5]\nnearest 3, euclidean: [1, 2, 3]\nnearest 3, manhattan: [1, 2, 4]' },
    { id: 'ml08-e-vote', title: '自己寫 k-NN，和 scikit-learn 對照', description: '算距離、取最近的 k 本、數票；同票時取最近的那一類。', code: { Python: code`from collections import Counter
import numpy as np
from sklearn.neighbors import KNeighborsClassifier

books = np.array([[6, 4], [5, 8], [8, 3], [1, 5], [2, 9], [9, 1]])
kinds = np.array(["novel", "science", "novel",
                  "science", "science", "novel"])

def knn(new, k):
    distance = np.sqrt(((books - new) ** 2).sum(axis=1))
    nearest = kinds[np.argsort(distance, kind="stable")[:k]]
    votes = Counter(nearest.tolist())
    top = max(votes.values())
    # on a tie, the class of the nearest book among the tied
    said = next(c for c in nearest.tolist() if votes[c] == top)
    return said, dict(votes)

for new in [(5, 5), (3, 3)]:
    print(new)
    for k in [1, 2, 3, 5]:
        said, votes = knn(np.array(new), k)
        model = KNeighborsClassifier(n_neighbors=k)
        library = model.fit(books, kinds).predict([new])[0]
        print(f"  k={k}: {said:7}  sklearn: {library:7}  {votes}")` }, output: '(5, 5)\n  k=1: novel    sklearn: novel    {\'novel\': 1}\n  k=2: novel    sklearn: novel    {\'novel\': 1, \'science\': 1}\n  k=3: novel    sklearn: novel    {\'novel\': 2, \'science\': 1}\n  k=5: science  sklearn: science  {\'novel\': 2, \'science\': 3}\n(3, 3)\n  k=1: science  sklearn: science  {\'science\': 1}\n  k=2: science  sklearn: novel    {\'science\': 1, \'novel\': 1}\n  k=3: novel    sklearn: novel    {\'science\': 1, \'novel\': 2}\n  k=5: science  sklearn: science  {\'science\': 3, \'novel\': 2}' },
    { id: 'ml08-e-choose', title: '用驗證集選 k', description: '400 本書切成 240、80、80；試七個 k，用驗證集選一個，最後才看測試集。', code: { Python: code`import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(3)
science = rng.random(400) < 0.3        # about 30% of the books
plot = np.where(science, 4.2, 6.2) + rng.normal(0, 1.4, 400)
pages = np.where(science, 340, 260) + rng.normal(0, 60, 400)
X = np.column_stack([plot, pages])
y = np.where(science, "science", "novel")

X_rest, X_test, y_rest, y_test = train_test_split(
    X, y, test_size=0.2, random_state=0, stratify=y)
X_train, X_val, y_train, y_val = train_test_split(
    X_rest, y_rest, test_size=0.25, random_state=0, stratify=y_rest)

def build(k):
    model = make_pipeline(StandardScaler(), KNeighborsClassifier(k))
    return model.fit(X_train, y_train)

scores = {}
for k in [1, 5, 15, 25, 51, 101, 201]:
    model = build(k)
    train = model.score(X_train, y_train)
    scores[k] = model.score(X_val, y_val)
    print(f"k={k:3}: train {train:.4f}, validation {scores[k]:.4f}")

best = max(scores, key=scores.get)
print(f"best k={best}: test {build(best).score(X_test, y_test):.4f}")
print(f"always novel: test {(y_test == 'novel').mean():.4f}")` }, output: 'k=  1: train 1.0000, validation 0.7375\nk=  5: train 0.8833, validation 0.8125\nk= 15: train 0.8750, validation 0.8750\nk= 25: train 0.8625, validation 0.8875\nk= 51: train 0.8250, validation 0.8875\nk=101: train 0.8083, validation 0.8625\nk=201: train 0.7125, validation 0.7125\nbest k=25: test 0.8750\nalways novel: test 0.7125' },
    { id: 'ml08-e-units', title: '換個單位，鄰居就換人', description: '同樣的六本書，高度用公分或公釐、重量用公克或公斤，看最近的是哪一本；再標準化一次。', code: { Python: code`import numpy as np
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler

names = ["comic A", "comic B", "novel C",
         "novel D", "picture E", "picture F"]
shelf = np.array([[17.5, 310], [18.2, 240], [21.0, 340],
                  [21.5, 420], [25.5, 360], [26.0, 450]])
new = np.array([[25.0, 305]])      # height (cm), weight (g)

def nearest(rows, point):
    model = NearestNeighbors(n_neighbors=1).fit(rows)
    distance, index = model.kneighbors(point)
    return f"{names[index[0][0]]:9} (distance {distance[0][0]:.2f})"

units = {"cm, g ": [1, 1], "mm, g ": [10, 1], "cm, kg": [1, 0.001]}
for name, change in units.items():
    rows, point = shelf * change, new * change
    scaler = StandardScaler().fit(rows)
    print(name, "raw:   ", nearest(rows, point))
    print(name, "scaled:", nearest(scaler.transform(rows),
                                   scaler.transform(point)))` }, output: 'cm, g  raw:    comic A   (distance 9.01)\ncm, g  scaled: picture E (distance 0.81)\nmm, g  raw:    novel C   (distance 53.15)\nmm, g  scaled: picture E (distance 0.81)\ncm, kg raw:    picture E (distance 0.50)\ncm, kg scaled: picture E (distance 0.81)' },
    { id: 'ml08-e-far', title: '特徵越多，最近的也越遠', description: '隨機撒 1000 本書，看最近與最遠的距離比，以及圈出一成的書要多長的邊。', code: { Python: code`import numpy as np

rng = np.random.default_rng(8)

def ratio(columns):
    rows = rng.random((1000, columns))       # 1000 books
    total = 0
    for new in rng.random((50, columns)):    # 50 new books
        distance = np.sqrt(((rows - new) ** 2).sum(axis=1))
        total += distance.min() / distance.max()
    return total / 50

print("columns  nearest/farthest  side for 10%")
for columns in [1, 2, 10, 100, 1000]:
    side = 0.1 ** (1 / columns)   # side ** columns is 0.1
    print(f"{columns:7} {ratio(columns):17.3f} {side:13.3f}")` }, output: 'columns  nearest/farthest  side for 10%\n      1             0.001         0.100\n      2             0.013         0.316\n     10             0.260         0.794\n    100             0.696         0.977\n   1000             0.894         0.998' },
  ],
  ml: {
    datasets: [shelf, books, parcels],
    explorers: [
      {
        type: 'classification', id: 'ml08-x-vote', title: '移動新書，看誰來投票', dataset: 'ml08-shelf', views: ['point', 'table'],
        description: '拉動「要分類的劇情」與「要分類的知識」移動★，再改「鄰居的數量 k」與「距離」，看鄰居、票數與答案怎麼變。',
        classification: hand(3), point: { plot: 5, know: 5 }, maxK: 6,
      },
      {
        type: 'classification', id: 'ml08-x-k', title: '調整 k，看決策邊界', dataset: 'ml08-books', views: ['boundary', 'neighbors', 'table'],
        description: '把「鄰居的數量 k」從 1 拉到 49，看底色的變化；再到「k 與準確率」看每一個 k 的分數。',
        classification: scored(1), maxK: 50,
      },
      {
        type: 'classification', id: 'ml08-x-scale', title: '縮放前後的鄰居', dataset: 'ml08-parcels', views: ['point', 'boundary', 'table'],
        description: '先記下五個鄰居，再勾選「先把特徵標準化」，看鄰居與答案換成誰；接著到「決策邊界」比較底色與準確率。',
        classification: measured('none'), point: { height: 24.5, weight: 300 },
      },
      {
        type: 'classification', id: 'ml08-x-noise', title: '加進無關的特徵', dataset: 'ml08-parcels', views: ['dimensions'],
        description: '同樣的 120 本書，加進 0 到 50 欄和答案無關的亂數。看準確率與「最近 ÷ 最遠」怎麼變。',
        classification: measured('standard'),
      },
    ],
    exercises: [
      {
        id: 'ml08-m-vote', kind: 'table', title: '一本（3，3）的書',
        statement: '用「移動新書，看誰來投票」的「分類一個點」，先按「恢復預設設定」。把★移到劇情 3、知識 3，距離用歐氏，不要標準化。照下面的 k 填答；建議先用紙筆算一次，再看表格對答案。距離容許誤差 0.01。',
        blanks: [
          { id: 'near', label: 'k = 3 時，三個鄰居的列號', query: { of: 'neighbors', dataset: 'ml08-shelf', classification: hand(3), at: quiet }, answer: '1、3、4' },
          { id: 'distance', label: '最近的那一本，距離是多少', query: { of: 'neighbor-distance', dataset: 'ml08-shelf', classification: hand(3), at: quiet, nth: 1 }, answer: 2.83, tolerance: 0.01 },
          { id: 'one', label: 'k = 1 猜哪一架（填「小說」或「科普」）', query: { of: 'class', dataset: 'ml08-shelf', classification: hand(1), at: quiet }, answer: '科普' },
          { id: 'three', label: 'k = 3 猜哪一架', query: { of: 'class', dataset: 'ml08-shelf', classification: hand(3), at: quiet }, answer: '小說' },
          { id: 'five', label: 'k = 5 猜哪一架', query: { of: 'class', dataset: 'ml08-shelf', classification: hand(5), at: quiet }, answer: '科普' },
        ],
        hints: ['第 4 本在（1，5）：劇情差 2、知識差 2，歐氏距離是 √(2² ＋ 2²)。', '列號看「最近的鄰居」表格的「列」那一欄，不是「第幾近」那一欄。'],
        explanation: '距離由近到遠是第 4 本（2.83，科普）、第 1 本（3.16，小說）、第 3 本（5，小說）、第 2 本（5.39，科普）、第 5 本（6.08，科普）。k = 1 只有科普；k = 3 是小說 2 比 1；k = 5 是科普 3 比 2。答案翻了兩次，因為（3，3）在兩個書架的交界附近。',
        mistakes: [
          { answer: { near: '1、3、4', distance: '4', one: '小說', three: '小說', five: '科普' }, why: '用成曼哈頓距離：第 1 本和第 4 本都是 4，k = 1 時頁面取列號小的第 1 本，就猜成小說。' },
          { answer: { near: '1、3、4', distance: '8', one: '科普', three: '小說', five: '科普' }, why: '平方加起來之後忘了開根號。' },
          { answer: { near: '1、2、3', distance: '2.83', one: '科普', three: '小說', five: '科普' }, why: '把「第幾近」當成列號。' },
        ],
      },
      {
        id: 'ml08-m-k', kind: 'table', title: '換一種切分，重新選 k',
        statement: '用「調整 k，看決策邊界」的「k 與準確率」。先按「恢復預設設定」，把「切分的亂數種子」改成 4。候選的 k 只有 1、9、31、49：讀出它們在驗證集的準確率，選出最高的那個，再讀它的測試集準確率。容許誤差 0.5 個百分點。',
        blanks: [
          { id: 'one', label: 'k = 1：驗證集', query: { of: 'class-score', dataset: 'ml08-books', classification: scored(1, 4), part: 'validation', metric: 'accuracy' }, answer: 0.725, tolerance: 0.005 },
          { id: 'nine', label: 'k = 9：驗證集', query: { of: 'class-score', dataset: 'ml08-books', classification: scored(9, 4), part: 'validation', metric: 'accuracy' }, answer: 0.85, tolerance: 0.005 },
          { id: 'thirty', label: 'k = 31：驗證集', query: { of: 'class-score', dataset: 'ml08-books', classification: scored(31, 4), part: 'validation', metric: 'accuracy' }, answer: 0.9, tolerance: 0.005 },
          { id: 'many', label: 'k = 49：驗證集', query: { of: 'class-score', dataset: 'ml08-books', classification: scored(49, 4), part: 'validation', metric: 'accuracy' }, answer: 0.7, tolerance: 0.005 },
          { id: 'test', label: '選出的 k：測試集', query: { of: 'class-score', dataset: 'ml08-books', classification: scored(31, 4), part: 'test', metric: 'accuracy' }, answer: 0.825, tolerance: 0.005 },
        ],
        hints: ['展開「每一個 k 的準確率」，一次就能看到全部的數字。', '表格的順序是訓練集、驗證集、測試集，選 k 只看中間那一欄。'],
        explanation: '驗證集最高的是 k = 31（90%），所以報告它的測試準確率 82.5%。測試集上 k = 9 有 85%，比較高，但那是事後才看到的，不能回頭改選。驗證的 90% 比測試的 82.5% 高，也很常見：k = 31 就是「因為驗證分數高」才被選中的，運氣的成分也一起選了進來。',
        mistakes: [
          { answer: { one: '72.5%', nine: '85%', thirty: '90%', many: '70%', test: '85%' }, why: '看到 k = 9 的測試分數比較高，改報那一個，等於用測試集選 k。' },
          { answer: { one: '100%', nine: '91.25%', thirty: '88.75%', many: '71.25%', test: '80%' }, why: '看成訓練集那一欄，於是選了 k = 1。' },
          { answer: { one: '72.5%', nine: '92.5%', thirty: '87.5%', many: '72.5%', test: '85%' }, why: '種子還是 1，沒有改成 4。' },
        ],
      },
      {
        id: 'ml08-m-scale', kind: 'table', title: '一本又矮又重的書',
        statement: '用「縮放前後的鄰居」，先按「恢復預設設定」。在「分類一個點」把★移到高度 18.0 公分、重量 380 公克（k = 5、歐氏距離），填前四格；再按「決策邊界」，把「切分的亂數種子」改成 4，填後兩格，容許誤差 0.5 個百分點。',
        blanks: [
          { id: 'raw', label: '不標準化：五個鄰居的列號', query: { of: 'neighbors', dataset: 'ml08-parcels', classification: measured('none'), at: small }, answer: '14、29、33、72、93' },
          { id: 'rawsaid', label: '不標準化：猜哪一種書', query: { of: 'class', dataset: 'ml08-parcels', classification: measured('none'), at: small }, answer: '繪本' },
          { id: 'scaled', label: '標準化：五個鄰居的列號', query: { of: 'neighbors', dataset: 'ml08-parcels', classification: measured('standard'), at: small }, answer: '13、14、29、50、86' },
          { id: 'scaledsaid', label: '標準化：猜哪一種書', query: { of: 'class', dataset: 'ml08-parcels', classification: measured('standard'), at: small }, answer: '小說' },
          { id: 'rawtest', label: '種子 4，不標準化：測試集準確率', query: { of: 'class-score', dataset: 'ml08-parcels', classification: measured('none', 4), part: 'test', metric: 'accuracy' }, answer: 0.7, tolerance: 0.005 },
          { id: 'scaledtest', label: '種子 4，標準化：測試集準確率', query: { of: 'class-score', dataset: 'ml08-parcels', classification: measured('standard', 4), part: 'test', metric: 'accuracy' }, answer: 0.8333, tolerance: 0.005 },
        ],
        hints: ['前四格不要動種子；改了種子，訓練集就換了一批書。', '勾選或取消「先把特徵標準化」，兩個檢視會一起改變。'],
        explanation: '不標準化時，三本繪本因為重量是 377 到 379 公克而入選，但它們高 25 公分以上，比這本書高出 7 公分。標準化之後，鄰居的高度都在 18.0 到 19.5 公分，猜成小說。種子 4 的測試準確率從 70%（21／30）升到 83.33%（25／30）。',
        mistakes: [
          { answer: { raw: '14、29、33、72、93', rawsaid: '繪本', scaled: '14、29、33、72、93', scaledsaid: '繪本', rawtest: '70%', scaledtest: '70%' }, why: '沒有勾選「先把特徵標準化」。' },
          { answer: { raw: '14、29、33、72、93', rawsaid: '繪本', scaled: '13、14、29、50、86', scaledsaid: '小說', rawtest: '63.33%', scaledtest: '90%' }, why: '最後兩格的種子還是 1。' },
        ],
      },
      {
        id: 'ml08-m-doctor', kind: 'classify', title: '哪裡出了問題？',
        statement: '同事的 k-NN 出了狀況。看下面的描述，判斷最可能的原因。',
        categories: ['k 太小', 'k 太大', '忘了縮放', '無關的特徵太多'],
        items: [
          { id: 'ml08-d-full', text: '訓練集準確率 100%，驗證集只有 72%，決策邊界上到處是小島', answer: 0, why: '訓練滿分、驗證差、邊界破碎，是 k 太小（過擬合）的樣子。' },
          { id: 'ml08-d-same', text: '不管輸入什麼書，都說是小說；訓練集裡小說佔七成', answer: 1, why: 'k 超過少數類別的兩倍時，多數的那一類一定贏。' },
          { id: 'ml08-d-unit', text: '把高度從公分改記成公釐，同一本新書的鄰居就換了一批', answer: 2, why: '標準化之後，換單位不會改變鄰居；會變就表示單位正在主導距離。' },
          { id: 'ml08-d-codes', text: '已經標準化，也用驗證集選過 k，但 60 個特徵裡有 55 個是書櫃編號、條碼末碼之類的欄位', answer: 3, why: '無關的特徵和有用的一樣大聲，把真正的差別淹沒了，這是維度詛咒。' },
          { id: 'ml08-d-stripes', text: '決策邊界是一條條橫紋：只要重量相同，不管多高都猜同一類', answer: 2, why: '只有縱軸（重量）在起作用，是數字大的特徵主導了距離。' },
          { id: 'ml08-d-wrong', text: '有一本科普書放錯了架，從此和它分數相近的新書全部被分錯', answer: 0, why: '一本書就能決定附近的答案，表示只問了一本（k = 1）；多問幾本，放錯的那一本就會被其他票蓋過。' },
          { id: 'ml08-d-base', text: '訓練集與驗證集的準確率，都和「一律猜最多的那一類」一樣', answer: 1, why: '問得太遠，差別全被平均掉，只剩下「哪一類比較多」，這是欠擬合。' },
        ],
        hints: ['先看訓練集的分數：滿分，或連訓練集都答不好，方向相反。', '說到單位或某一軸，想縮放；說到欄位很多，想維度。'],
        explanation: 'k 太小時，一本書就能左右答案；k 太大時，只剩下哪一類比較多。縮放的問題會跟著單位變，邊界偏向某一軸。特徵太多的問題，縮放與調 k 都救不了，要拿掉欄位。',
        mistakes: [
          { answer: { 'ml08-d-full': '1', 'ml08-d-same': '0', 'ml08-d-unit': '2', 'ml08-d-codes': '3', 'ml08-d-stripes': '2', 'ml08-d-wrong': '1', 'ml08-d-base': '0' }, why: '把 k 太大與太小的症狀記反了。' },
          { answer: { 'ml08-d-full': '0', 'ml08-d-same': '1', 'ml08-d-unit': '2', 'ml08-d-codes': '2', 'ml08-d-stripes': '3', 'ml08-d-wrong': '0', 'ml08-d-base': '1' }, why: '把「單位太大」和「欄位太多」混在一起：已經標準化了，就不是單位的問題。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml08-x-neighbors', title: '自己寫 k-NN',
      statement: '讀入 k、距離的種類、一本新書與一份訓練資料，不使用 scikit-learn，列出最近的 k 本與投票的結果。距離相同時，資料裡排在前面的算比較近；同票時，取同票的類別裡最近的那一類。',
      inputFormat: '第一行是 k 與 `euclidean` 或 `manhattan`，以空白分隔。第二行是新書的特徵，以空白分隔。接下來是 CSV：第一行欄名，最後一欄是類別，前面每一欄都是數值特徵，順序和第二行相同。',
      outputFormat: '由近到遠印 k 行，每行是列號（從 1 開始）、距離（小數第二位）、類別，以空白分隔；最後一行印 `answer` 與猜的類別。k 小於 1 或大於訓練資料的列數 n 時，只印 `k must be 1 to n`（n 換成實際的數字）。',
      constraints: ['1 到 1000 列，1 到 20 個特徵，沒有空格', '類別是不含空白的文字，可能有兩類以上'],
      samples: [
        { kind: 'normal', input: '3 manhattan\n5 5\nplot,know,kind\n6,4,novel\n5,8,science\n8,3,novel\n1,5,science\n2,9,science\n9,1,novel\n', output: '1 2.00 novel\n2 3.00 science\n4 4.00 science\nanswer science', note: '第 1 節的六本書：用曼哈頓距離，第 4 本比第 3 本近' },
      ],
      tests: [
        { kind: 'normal', input: '3 euclidean\n5 5\nplot,know,kind\n6,4,novel\n5,8,science\n8,3,novel\n1,5,science\n2,9,science\n9,1,novel\n', output: '1 1.41 novel\n2 3.00 science\n3 3.61 novel\nanswer novel', note: '同樣的書換成歐氏距離，答案變成 novel' },
        { kind: 'normal', input: '5 euclidean\n21.5 2.4 310\nheight,thick,weight,kind\n18.2,1.6,240,comic\n21.0,2.9,333,novel\n25.6,1.1,306,picture\n20.7,2.2,325.5,novel\n17.4,1.8,318,comic\n26.1,0.9,352,picture\n19.0,1.5,301,comic\n', output: '3 5.87 picture\n5 9.01 comic\n7 9.38 comic\n4 15.52 novel\n2 23.01 novel\nanswer comic', note: '三個特徵、三個類別；2 比 2 比 1，comic 與 novel 同票，comic 比較近' },
        { kind: 'edge', input: '2 euclidean\n3 3\nplot,know,kind\n6,4,novel\n5,8,science\n8,3,novel\n1,5,science\n', output: '4 2.83 science\n1 3.16 novel\nanswer science', note: '一比一同票：取最近的 science，不是字母順序在前的 novel' },
        { kind: 'edge', input: '2 manhattan\n0 0\nplot,know,kind\n3,0,novel\n0,-2,science\n-2,0,comic\n1,1,novel\n', output: '2 2.00 science\n3 2.00 comic\nanswer science', note: '三本的距離都是 2：排在前面的算比較近' },
        { kind: 'edge', input: '1 euclidean\n4.5\npages,kind\n10,novel\n', output: '1 5.50 novel\nanswer novel', note: '只有一列、一個特徵' },
        { kind: 'error', input: '7 euclidean\n5 5\nplot,know,kind\n6,4,novel\n5,8,science\n', output: 'k must be 1 to 2', note: 'k 比訓練資料還多' },
        { kind: 'error', input: '0 manhattan\n5 5\nplot,know,kind\n6,4,novel\n5,8,science\n', output: 'k must be 1 to 2', note: 'k 是 0，沒有鄰居可以投票' },
      ],
      hints: [
        '前兩行用 `sys.stdin.readline()` 讀，剩下的交給 `pd.read_csv(sys.stdin)`；`iloc[:, :-1]` 是除了最後一欄以外的欄位。',
        '`np.argsort(distance, kind="stable")` 在距離相同時保持原本的順序；列號要加 1。',
        '`max(votes, key=votes.count)` 找出現最多次的項目，同票時回傳最先出現的，所以 `votes` 要由近到遠排。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd

k, metric = sys.stdin.readline().split()
k = int(k)
new = np.array(sys.stdin.readline().split(), dtype=float)
books = pd.read_csv(sys.stdin)
X = books.iloc[:, :-1].to_numpy(dtype=float)
kinds = books.iloc[:, -1].tolist()

if not 1 <= k <= len(X):
    print(f"k must be 1 to {len(X)}")
else:
    diff = X - new
    if metric == "euclidean":
        distance = np.sqrt((diff ** 2).sum(axis=1))
    else:
        distance = np.abs(diff).sum(axis=1)
    nearest = np.argsort(distance, kind="stable")[:k]
    for i in nearest:
        print(f"{i + 1} {distance[i]:.2f} {kinds[i]}")
    votes = [kinds[i] for i in nearest]    # 由近到遠
    # max 遇到同票時取第一個，也就是最近的那一類
    print("answer", max(votes, key=votes.count))` },
      judge: 'none',
    },
    {
      id: 'ml08-x-choose', title: '用驗證集選 k，測試集只看一次',
      statement: '讀入幾個候選的 k，以及一份切好的 CSV，用高度與重量分辨 novel 與 picture 兩種書。用 Pipeline 把標準化與 k-NN（歐氏距離）串起來，只用訓練集訓練，用驗證集選 k，最後報告測試集的準確率。',
      inputFormat: '第一行是候選的 k，全部是不重複的奇數，以空白分隔，不一定照大小。接下來是 CSV：欄名是 `part,height,weight,kind`，`part` 是 `train`、`validation` 或 `test`，三者可能交錯。',
      outputFormat: '把候選的 k 由小到大各印一行：k 與驗證集準確率，印到小數第三位；如果 k 比訓練集的列數大，改印 `skipped`。接著印 `best` 與選出的 k（準確率並列時選最大的，邊界比較平滑），再印 `test` 與它的測試集準確率。如果每個 k 都被跳過，最後只印 `no usable k`。',
      constraints: ['三份資料都至少有 1 列，訓練集兩種書都有', '沒有缺值，鄰居的距離不會剛好相同'],
      samples: [
        { kind: 'normal', input: '1 3 5 7\npart,height,weight,kind\ntest,23.5,356,picture\ntest,19.9,425,picture\ntrain,23.7,331,novel\ntrain,21.7,324,novel\ntrain,24.2,421,picture\ntrain,21.0,503,picture\nvalidation,23.0,348,novel\ntrain,19.6,378,novel\ntrain,18.4,341,novel\ntest,23.1,515,picture\nvalidation,18.8,430,novel\ntrain,22.2,294,picture\ntest,24.3,416,picture\nvalidation,23.9,195,picture\nvalidation,19.6,228,novel\ntest,23.3,385,novel\nvalidation,20.8,331,novel\ntrain,23.5,326,picture\ntrain,23.3,342,picture\ntrain,23.0,389,picture\n', output: '1 0.600\n3 0.800\n5 0.800\n7 0.400\nbest 5\ntest 0.600', note: 'k = 3 與 5 並列 0.8，選比較大的 5；驗證集只有 5 本，差一本就是 0.2' },
      ],
      tests: [
        { kind: 'normal', input: '7 1 5 3\npart,height,weight,kind\ntrain,22.9,392,novel\ntest,21.6,270,novel\nvalidation,23.8,357,picture\ntrain,22.8,354,picture\nvalidation,22.3,451,novel\nvalidation,21.7,303,novel\ntrain,18.7,177,novel\ntrain,25.1,381,picture\ntrain,22.9,234,novel\ntest,21.8,319,novel\nvalidation,19.2,367,novel\ntest,24.2,429,picture\ntrain,22.9,421,picture\ntrain,22.7,369,picture\ntrain,22.2,376,novel\ntrain,19.6,443,novel\ntest,19.5,307,novel\ntrain,23.9,440,picture\ntest,17.9,357,novel\nvalidation,25.9,237,picture\n', output: '1 0.400\n3 0.600\n5 0.800\n7 0.800\nbest 7\ntest 0.800', note: '候選的 k 沒有照大小；沒有縮放、縮放看了全部的列、用測試集選 k，印出來都會不一樣' },
        { kind: 'edge', input: '1 3 9\npart,height,weight,kind\ntest,24.5,300,picture\ntrain,18,310,novel\ntrain,24,420,picture\nvalidation,23,250,picture\ntrain,19,260,novel\ntest,20,500,novel\ntrain,25.5,380,picture\ntrain,21,450,novel\nvalidation,20,330,novel\n', output: '1 0.500\n3 0.500\n9 skipped\nbest 3\ntest 0.500', note: '訓練集只有 5 本，k = 9 問不到那麼多' },
        { kind: 'error', input: '5 7\npart,height,weight,kind\ntrain,18,310,novel\ntrain,24,420,picture\nvalidation,23,250,picture\ntest,24.5,300,picture\n', output: '5 skipped\n7 skipped\nno usable k', note: '每一個 k 都太大' },
      ],
      hints: [
        '`books[books["part"] == "train"]` 取出訓練集；`make_pipeline(StandardScaler(), KNeighborsClassifier(k))` 只對它呼叫 `fit`。',
        '由小到大試，準確率「大於等於」目前最好的就換，自然會留下並列裡最大的 k。',
        '常見錯誤（測資會抓到）：忘了縮放、用全部的列學平均與標準差、看測試集的分數選 k。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

candidates = [int(k) for k in sys.stdin.readline().split()]
books = pd.read_csv(sys.stdin)
features = ["height", "weight"]
train = books[books["part"] == "train"]

def build(k):
    model = make_pipeline(StandardScaler(), KNeighborsClassifier(k))
    return model.fit(train[features], train["kind"])

def accuracy(k, part):
    rows = books[books["part"] == part]
    return build(k).score(rows[features], rows["kind"])

best, best_score = None, -1
for k in sorted(candidates):
    if k > len(train):
        print(f"{k} skipped")
        continue
    score = accuracy(k, "validation")
    print(f"{k} {score:.3f}")
    if score >= best_score:        # 並列時換成比較大的 k
        best, best_score = k, score

if best is None:
    print("no usable k")
else:
    print(f"best {best}")
    print(f"test {accuracy(best, 'test'):.3f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml08-q-metric', prompt: '新書在（2，3）。甲書在（5，7），乙書在（2，9）。用 k = 1，兩種距離各選出哪一本？',
      options: ['兩種距離都選甲', '歐氏距離選甲，曼哈頓距離選乙', '歐氏距離選乙，曼哈頓距離選甲', '兩種距離都選乙'],
      answer: 1, explanation: '甲的差是 3 與 4：歐氏距離 √(9 ＋ 16) ＝ 5，曼哈頓距離 3 ＋ 4 ＝ 7。乙的差是 0 與 6：兩種距離都是 6。所以歐氏選甲（5 小於 6），曼哈頓選乙（6 小於 7）。斜的方向，歐氏可以抄近路；選「都一樣」的，多半只算了其中一種。',
    },
    {
      id: 'ml08-q-votes', prompt: '一本新書的鄰居，由近到遠是：科普、小說、小說、科普、科普。k = 1、k = 3、k = 5 各猜什麼？',
      options: ['都猜科普，因為最近的是科普', '科普、小說、小說', '小說、小說、科普', '科普、小說、科普'],
      answer: 3, explanation: 'k = 1 只看第一本：科普。k = 3 看前三本：小說 2 比 1。k = 5 看全部：科普 3 比 2。一般的 k-NN 每一票都一樣重，最近的那本沒有比較大聲，所以不會永遠是科普；k = 5 要把前三本也算進去，科普才是 3 票。',
    },
    {
      id: 'ml08-q-tie', prompt: '`votes` 是四個鄰居的類別，由近到遠排。這段程式印出什麼？',
      code: { language: 'Python', text: 'votes = ["picture", "novel", "novel", "picture"]\nprint(max(votes, key=votes.count))' },
      options: ['`picture`：二比二同票，`max` 回傳最先出現的，也就是最近的那一類', '`novel`：二比二同票，取字母順序在前的', '`2`：回傳最高的票數', '出現錯誤：同票時 `max` 無法決定'],
      answer: 0, explanation: '`key=votes.count` 表示用「出現幾次」來比大小，兩類都是 2 次，`max` 在並列時回傳第一個遇到的 `picture`。取排序在前的是 scikit-learn 的 `KNeighborsClassifier` 的規則，不是 `max` 的。`max` 回傳的是項目本身，不是票數；並列也不會出錯。',
    },
    {
      id: 'ml08-q-choose', prompt: '試了四個 k，準確率（訓練／驗證／測試）是：k = 1：100／78／84；k = 9：91／88／85；k = 25：88／87／90；k = 61：72／71／70。應該選哪一個，對外報告多少？',
      options: ['k = 1，報告 100%', 'k = 25，報告 90%', 'k = 9，報告 85%', 'k = 9，報告 88%'],
      answer: 2, explanation: '選 k 看驗證集：k = 9 的 88% 最高；選定之後報告它的測試準確率 85%。k = 1 的 100% 是訓練集的分數，每本書最近的就是自己。因為測試分數高而選 k = 25，等於用測試集選，90% 就不可信了。88% 是拿來選 k 的分數，帶著運氣，會偏樂觀。',
    },
    {
      id: 'ml08-q-large', prompt: '訓練集有 100 本書：70 本小說、30 本科普。用 k = 99，會發生什麼事？',
      options: ['邊界非常平滑，靠近科普書堆的新書仍然會猜科普', '幾乎問了每一本書，所以訓練集準確率接近 100%', '和 k = 1 的結果很像，因為最近的書影響最大', '不管新書在哪裡，都猜小說'],
      answer: 3, explanation: '99 票裡，科普最多 30 票，小說至少 69 票，答案永遠是小說，訓練集準確率就是小說的比例 70%。新書在哪裡已經沒有差別，所以連科普書堆旁邊也猜小說。每一票一樣重，最近的書沒有特權，所以不會像 k = 1。問得多不等於答得準。',
    },
    {
      id: 'ml08-q-scale', prompt: '新書和甲書：高度差 8 公分、重量差 5 公克。新書和乙書：高度差 0.5 公分、重量差 20 公克。訓練集的標準差是高度 4 公分、重量 100 公克。用歐氏距離，最近的是哪一本？',
      options: ['縮放前後都是甲', '縮放前是甲，標準化之後是乙', '縮放前是乙，標準化之後是甲', '縮放前後都是乙'],
      answer: 1, explanation: '縮放前：甲 √(64 ＋ 25) 大約 9.4，乙 √(0.25 ＋ 400) 大約 20，甲近，因為公克的數字大，20 壓過了一切。標準化之後：甲的高度差是 8 ÷ 4 ＝ 2 個標準差，距離大約 2；乙是 0.125 與 0.2，距離大約 0.24，乙近。8 公分是很大的差別，20 公克卻不是，標準化才看得出來。',
    },
    {
      id: 'ml08-q-cost', prompt: '一個 k-NN 服務，訓練資料從 1 萬列增加到 10 萬列，特徵與 k 都不變。哪一個說法正確？',
      options: ['訓練慢大約 10 倍，預測的速度不變', '訓練與預測都不變，因為 k 沒有變', '訓練仍然很快，預測每一筆要算的距離變成 10 倍', '預測變快，因為資料多，更容易找到鄰居'],
      answer: 2, explanation: 'k-NN 是惰性學習：訓練只是把資料存起來，預測時才和每一列算距離，列數變 10 倍，距離就要多算 10 倍。「訓練慢、預測不變」說的是線性迴歸那種先學好係數的模型。k 只決定最後留下幾個鄰居，在那之前每一列都得比過。資料多，鄰居可能更像，但不會找得更快。',
    },
    {
      id: 'ml08-q-dimensions', prompt: '用 2 個有用的特徵，k-NN 的測試準確率是 88%。同事又加了 40 欄和答案無關的資料，全部都標準化了。最可能發生什麼事？',
      options: ['準確率明顯下降：每一欄在距離裡一樣重要，有用的 2 欄被淹沒', '準確率不變：無關的欄位有正有負，會互相抵消', '準確率上升：特徵越多，模型知道得越多', '準確率不變：只要把 k 調成 1，就會忽略無關的欄位'],
      answer: 0, explanation: '這就是維度詛咒：42 欄裡有 40 欄是雜訊，距離幾乎由雜訊決定，最近的書只是湊巧。距離用的是差的平方或絕對值，不會正負抵消，只會越加越多。k-NN 沒有辦法自己忽略沒用的欄位；k = 1 照樣用全部的欄位算距離，而且更容易被雜訊影響。',
    },
  ],
};
