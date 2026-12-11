import type { LessonContent } from '../schema';
import type { ClassificationSpec } from '@/lib/ml/classification';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML09 邏輯迴歸 (python-code + classification-explorer, science environment). Three made-up tables of 港邊書店: 24 mornings
 * of wind and ferry (the best curve is about z = 0.7 × wind − 7, so one metre per second doubles the odds), 200 mornings of
 * wind and waves by a seeded recipe, and 120 books of three kinds. The explorers' numbers come from
 * src/lib/ml/classification.ts (ferry: split seed 12, half for training; what the text says in general was checked over
 * the seeds 1–20), the programs' from tests/python-science.test.ts; the programs with two features make their own rows.
 */
const mornings: MlDataset = {
  id: 'ml09-mornings', title: '24 個早上', note: '每一列是一個早上：前一晚預報的風速，以及渡輪最後有沒有開；',
  columns: [
    { id: 'wind', label: '風速', type: 'number', unit: '公尺／秒', decimals: 1 },
    { id: 'ferry', label: '船班', type: 'category', values: ['開航', '停航'] },
  ],
  rows: [
    [5.2, '開航'], [11.8, '停航'], [7.6, '開航'], [9.2, '停航'], [3.4, '開航'], [14.8, '停航'],
    [10.7, '開航'], [8.9, '開航'], [13.3, '停航'], [6.5, '開航'], [9.9, '停航'], [16.9, '停航'],
    [4.6, '開航'], [8.3, '開航'], [11.1, '停航'], [12.2, '開航'], [7.1, '開航'], [15.7, '停航'],
    [7.9, '停航'], [5.9, '開航'], [12.6, '停航'], [9.6, '開航'], [10.4, '停航'], [14.1, '停航'],
  ],
};
const ferries: MlDataset = {
  id: 'ml09-ferries', title: '200 個冬天的早上', note: '每一列是一個早上：前一晚預報的風速與浪高，以及渡輪最後有沒有開；',
  columns: [
    { id: 'ferry', label: '船班', type: 'category', values: ['開航', '停航'] },
    { id: 'wind', label: '風速', type: 'number', unit: '公尺／秒', decimals: 1 },
    { id: 'wave', label: '浪高', type: 'number', unit: '公尺', decimals: 1 },
  ],
  recipe: {
    seed: 33, count: 200,
    columns: {
      ferry: { kind: 'pick', weights: { 開航: 3, 停航: 2 } },
      wind: { kind: 'linear', intercept: 8, terms: { ferry: { 開航: 0, 停航: 3.6 } }, noise: 2.4, min: 0.5 },
      wave: { kind: 'linear', intercept: 0.2, terms: { wind: 0.08, ferry: { 開航: 0, 停航: 0.6 } }, noise: 0.45, min: 0.1 },
    },
  },
};
const books: MlDataset = {
  id: 'ml09-books', title: '120 本二手書', note: '每一列是一本二手書的寬度與厚度，以及它該上哪一座書架；',
  columns: [
    { id: 'kind', label: '種類', type: 'category', values: ['繪本', '小說', '食譜'] },
    { id: 'width', label: '寬度', type: 'number', unit: '公分', decimals: 1 },
    { id: 'thick', label: '厚度', type: 'number', unit: '公厘', decimals: 1 },
  ],
  recipe: {
    seed: 6, count: 120,
    columns: {
      kind: { kind: 'pick', weights: { 繪本: 1, 小說: 1, 食譜: 1 } },
      width: { kind: 'linear', intercept: 0, terms: { kind: { 繪本: 21.5, 小說: 15, 食譜: 19 } }, noise: 1.6, min: 11 },
      thick: { kind: 'linear', intercept: 0, terms: { kind: { 繪本: 10, 小說: 18, 食譜: 20 } }, noise: 4, min: 4 },
    },
  },
};
const ferry = (seed = 12): ClassificationSpec => ({ features: ['wind', 'wave'], target: 'ferry', split: { test: 0.25, validation: 0.25, seed }, scale: 'standard', model: { kind: 'logistic', c: 1 } });
const shelf = (c = 1): ClassificationSpec => ({ features: ['width', 'thick'], target: 'kind', split: { test: 0.25, seed: 1 }, scale: 'standard', model: { kind: 'logistic', c } });
const askedBook = { width: 19, thick: 14 };

export const ML09: LessonContent = {
  lessonId: 'ML09',
  motivation: '港邊書店請的講者都搭早上的渡輪來。冬天風大，渡輪有時停航，講者到不了，店長就得臨時退票。她看得到前一晚的氣象預報，想問的不只是「會不會停航」，而是「停航的機率有多高」：只有 5% 就放心，有 90% 就改成線上講座，有 30% 呢？本課的邏輯迴歸（logistic regression）正好回答這種問題：先算一個分數，再把分數變成 0 到 1 之間的機率，最後由你決定機率多高才要行動。',
  sections: [
    {
      id: 'ml09-sigmoid', title: '把分數變成機率：sigmoid',
      blocks: [
        { type: 'p', text: '店長記下 24 個早上：前一晚預報的風速，以及渡輪有沒有開。這是兩個類別的分類。為了讓電腦計算，把「開航」記成 0、「停航」記成 1。記成 1 的那一類叫正類（positive class），是我們想抓出來的那一類，不是「好」的意思。' },
        { type: 'p', text: '既然答案是 0 和 1，能不能直接用 ML05 的直線？最小平方的直線大約是 0.098 × 風速 − 0.467，把它的預測當成停航的機率，會遇到兩個麻煩。' },
        { type: 'table', head: ['風速（公尺／秒）', '0', '5', '10', '20'], rows: [['直線的預測', '−0.47', '0.02', '0.51', '1.49']] },
        { type: 'list', ordered: true, items: [
          '預測會跑出 0 到 1 的範圍。風速 0 的停航機率是 −47%，風速 20 的是 149%，都不是機率。',
          '被明顯的資料拉走。加進一個颱風天：風速 45，當然停航。這一天沒有帶來新的消息，直線卻從「風速 9.90 以上猜停航」變成「10.66 以上才猜」，原來的 24 天從猜錯 5 天變成 6 天。因為直線原本在 45 的地方預測 3.92，離答案 1 太遠，平方誤差把這個「猜對得太過頭」當成大錯，硬把整條線壓低。',
        ] },
        { type: 'p', text: '邏輯迴歸的做法是分成兩步。第一步和線性迴歸一樣，算一個分數 z ＝ 權重 × 風速 ＋ 偏差，z 可以是任何數字。權重（weight）就是 ML05 說的係數，偏差（bias）就是截距，只是換了名字。第二步用一個叫 sigmoid 的函數，把 z 壓進 0 到 1 之間：機率 ＝ 1 ÷（1 ＋ e 的 −z 次方）。' },
        { type: 'p', text: '這裡的 e 是一個固定的數，大約 2.718，數學上用它當次方的底數最方便。e 的 1 次方是 2.718，2 次方是 2.718 × 2.718 ＝ 7.389，0 次方是 1；負的次方是倒數，所以 e 的 −2 次方是 1 ÷ 7.389 ＝ 0.135。z ＝ 2 時，機率 ＝ 1 ÷（1 ＋ 0.135）＝ 0.881。' },
        { type: 'table', head: ['分數 z', '−4', '−2', '−1', '0', '1', '2', '4'], rows: [['機率', '0.018', '0.119', '0.269', '0.5', '0.731', '0.881', '0.982']] },
        { type: 'p', text: 'z 是 0，機率剛好一半；z 越大越接近 1，越小越接近 0，但永遠不會真的碰到。兩邊對稱：z ＝ 2 與 z ＝ −2 的機率加起來是 1。把這些點連起來，是一條躺平的 S 形曲線。' },
        { type: 'p', text: '在下面的瀏覽器互動裡親手調一條。每個早上是一個點，開航畫在最下面的 0，停航畫在最上面的 1。請照順序做四步，每一步都看看曲線與下面的說明：' },
        { type: 'list', ordered: true, items: [
          '一開始權重 0、偏差 0：z 永遠是 0，每一天的機率都是 50%，是一條水平線。',
          '把權重拉到 0.7：機率隨風速上升了，但整條擠在上面，連風速 3.4 的早上都說有 92% 會停航。',
          '再把偏差拉到 −7：曲線往右移到點的中間，說明寫著「機率剛好 50% 的地方：風速 ＝ 10」。',
          '最後改成權重 2、偏差 −20：50% 的地方還是 10，但曲線變陡，風速 9 就敢說只有 12%，11 就敢說 88%。',
        ] },
        { type: 'example', id: 'ml09-x-curve' },
        { type: 'list', items: [
          '權重決定陡不陡：越大越陡。正的往右上升，負的就反過來，風越大機率越低。',
          '偏差決定曲線往左或往右移。',
          '機率剛好 50% 的地方，就是 z ＝ 0 的地方，也就是「−偏差 ÷ 權重」：7 ÷ 0.7 ＝ 10，20 ÷ 2 ＝ 10。',
        ] },
        { type: 'callout', tone: 'warning', title: '名字叫迴歸，做的是分類', text: '看到「邏輯迴歸」就以為它預測數值，是最常見的誤會。它預測的是類別的機率，用在分類；叫迴歸，是因為裡面那個分數 z 的算法和線性迴歸相同。要預測售價、人數，請用 ML05 的線性迴歸。' },
        { type: 'callout', tone: 'warning', title: '只改權重，50% 的位置會跟著跑', text: '權重 0.7、偏差 −7 時 50% 在風速 10。想讓曲線陡一點，只把權重改成 1.4，50% 的位置會變成 7 ÷ 1.4 ＝ 5，整條曲線往左移。想變陡又不移動，權重和偏差要一起乘上同一個數。' },
      ],
    },
    {
      id: 'ml09-odds', title: '勝算與對數勝算：權重是什麼意思？',
      blocks: [
        { type: 'p', text: '線性迴歸的係數很好讀：多 1 元原價，預測多 0.34 元。邏輯迴歸的權重 0.7 呢？不能說「風速多 1，機率多 0.7」，因為曲線是彎的，每一段上升的量都不同。要先換一個單位：勝算（odds），也就是「會發生的機率 ÷ 不會發生的機率」。' },
        { type: 'p', text: '停航的機率是 80%，勝算就是 0.8 ÷ 0.2 ＝ 4，意思是平均每停航 4 次才開航 1 次，也常寫成 4 比 1。機率 50% 的勝算是 1，機率 20% 的勝算是 0.25。看看 z ＝ 0.7 × 風速 − 7 這條曲線：' },
        { type: 'table', head: ['風速', '10', '11', '12', '13'], rows: [
          ['停航的機率', '0.500', '0.668', '0.802', '0.891'],
          ['比前一格多', '', '0.168', '0.134', '0.089'],
          ['停航的勝算', '1.00', '2.01', '4.06', '8.17'],
          ['是前一格的', '', '2.01 倍', '2.01 倍', '2.01 倍'],
        ] },
        { type: 'p', text: '機率每次增加的量都不一樣，勝算卻每次都乘上同一個數 2.01，而 2.01 正是 e 的 0.7 次方。這就是讀權重的方法：特徵多 1，勝算變成原來的「e 的權重次方」倍。權重是 0，乘以 1，等於沒有影響；權重是負的，乘上比 1 小的數，例如 −0.7 是乘以 0.50，勝算減半。' },
        { type: 'p', text: '最後認識一個符號：ln（自然對數）。它把 e 的次方反過來問：「e 要幾次方，才會等於這個數？」e 的 2 次方是 7.389，所以 ln 7.389 ＝ 2；e 的 0 次方是 1，所以 ln 1 ＝ 0；ln 2.01 大約是 0.7。比 1 小的數，答案是負的：ln 0.5 ＝ −0.693。' },
        { type: 'p', text: '把勝算取 ln，叫對數勝算（log-odds，也叫 logit）。風速 10、11、12、13 的對數勝算是 0、0.7、1.4、2.1，每次加 0.7，剛好就是分數 z。也就是說，sigmoid 把分數變成機率，對數勝算把機率變回分數，兩者互為反向。邏輯迴歸其實是在說：機率不是直線，但「對數勝算」是一條直線。名字裡的「迴歸」就是從這裡來的。' },
        { type: 'p', text: '下面的 Python 範例用同樣的 24 個早上：`np.polyfit` 算出最小平方的直線（line），和 S 曲線的機率（curve）、勝算（odds）放在一起，最後重做一次颱風天的實驗。' },
        { type: 'example', id: 'ml09-e-curve' },
        { type: 'callout', tone: 'warning', title: '勝算變兩倍，不是機率變兩倍', text: '風速多 1，勝算變兩倍，所以 50% 會變成 100% 嗎？不會，是從 1 比 1 變成大約 2 比 1，也就是 67%。原本就有 97%（勝算約 32）的，勝算變兩倍也只到 98.5%。機率越靠近 0 或 1，越難再推動；這也是它永遠不會超過 100% 的原因。' },
      ],
    },
    {
      id: 'ml09-loss', title: '交叉熵：很有把握卻猜錯，要罰得重',
      blocks: [
        { type: 'p', text: '曲線有無限多條，哪一條最好？先試試準確率（accuracy，答對的比例）。拿 0.3 × 風速 − 3、0.7 × 風速 − 7、2 × 風速 − 20 三條曲線，以 50% 為界：它們的分界都在風速 10，猜錯的都是同樣的 5 天，準確率一模一樣，分不出高下。而且把權重動一點點，準確率通常完全不變，ML05 的梯度下降就量不到坡度，不知道該往哪邊走。' },
        { type: 'p', text: '所以訓練時要用更細的尺：交叉熵（cross-entropy）。看模型給「真正發生的那一類」多少機率，記成 p，這一列的損失就是 −ln p。p 比 1 小，ln p 是負的，前面加負號就變成正的。' },
        { type: 'table', head: ['模型給真正那一類的機率 p', '99%', '90%', '50%', '10%', '1%'], rows: [
          ['交叉熵 −ln p', '0.01', '0.11', '0.69', '2.30', '4.61'],
          ['誤差平方 (1 − p)²', '0.00', '0.01', '0.25', '0.81', '0.98'],
        ] },
        { type: 'p', text: '假設那天真的停航。模型說停航 99%，損失幾乎是 0；說 50%，損失 0.69；說 1%，也就是非常有把握不會停，損失高達 4.61。機率每再縮小成十分之一，交叉熵就多 2.30，沒有上限。到第 1 節的瀏覽器互動「風速與停航的 S 曲線」，切到「交叉熵」，拉動滑桿，比較兩條曲線：' },
        { type: 'list', items: [
          '誤差平方最多只有 1。從「90% 的把握猜錯」到「99% 的把握猜錯」，它只從 0.81 變成 0.98，幾乎一樣；交叉熵則從 2.30 變成 4.61，罰了兩倍。天氣預報說「99% 不會停航」結果停了，確實比說 90% 更不可原諒。',
          '誤差平方在錯得最離譜的地方推不動。下面的 Python 範例把分數 z 往正確的方向推 0.001，看損失減少多少：p ＝ 0.01 時，交叉熵的坡度是 −0.990，推得很用力；誤差平方的坡度只有 −0.020，因為 S 曲線在兩端幾乎是平的。越錯的列，用誤差平方學得越慢，這正好和我們想要的相反。',
        ] },
        { type: 'example', id: 'ml09-e-loss' },
        { type: 'p', text: '整條曲線的分數，是所有列的交叉熵取平均。寫成一個式子時，常寫成 −平均 [ y × ln p ＋（1 − y）× ln（1 − p）]，這裡的 p 一律是「停航」的機率，y 是答案。看起來複雜，其實每一列只會留下一半：y ＝ 1（停航）時後半是 0，剩下 ln p；y ＝ 0（開航）時前半是 0，剩下 ln（1 − p），正是「開航」的機率。' },
        { type: 'p', text: '在同一個瀏覽器互動裡切到「手動調 S 曲線」，調出下面幾條，讀平均交叉熵，再勾選「顯示交叉熵最小的曲線」。（準確率以 50% 為界，頁面沒有列出，是另外算的。）' },
        { type: 'table', head: ['曲線', '準確率', '平均交叉熵'], rows: [
          ['權重 0、偏差 0（每天都說 50%）', '12／24', '0.6931'],
          ['權重 0.3、偏差 −3', '19／24', '0.4592'],
          ['權重 0.7、偏差 −7', '19／24', '0.3909'],
          ['權重 2、偏差 −20', '19／24', '0.5776'],
          ['最好的曲線：權重 0.712、偏差 −6.989', '20／24', '0.3898'],
        ] },
        { type: 'p', text: '0.6931 就是 −ln 0.5，是「什麼都不知道」的分數；模型的分數如果比它還高，就不如每天都說 50%。為什麼權重 2 比 0.7 差？展開「每一點的機率與交叉熵（24 列）」，看第 16 列：風速 12.2，渡輪卻開了。權重 0.7 的曲線說停航 82%，損失 1.734；權重 2 的曲線說 99%，損失 4.412。它猜對的日子省下的一點點，全賠在「很有把握卻猜錯」的這幾天。0.3 的問題相反：太沒有把握，猜對時也拿不到好分數。' },
        { type: 'p', text: '怎麼找到最好的曲線？線性迴歸有公式，邏輯迴歸沒有，但交叉熵和 ML05 的 MSE 一樣，是一個只有一個底的碗，用梯度下降就能走到。而且坡度的算式和 ML05 幾乎相同：權重的坡度是「平均（誤差 × x）」，偏差的坡度是「平均（誤差）」，只是誤差變成「機率 − 答案」。下面的 Python 範例先把風速標準化（減平均、除以標準差），學習率用 1，最後和 scikit-learn 比對；`C=np.inf` 的意思下一節說明。' },
        { type: 'example', id: 'ml09-e-descent' },
        { type: 'p', text: '從第 5 步到第 100 步，損失一路下降，曲線還在變好，猜錯的天數卻一直是 4：準確率看不出這些進步，這就是不用它來訓練的原因。走到底的 z ＝ 0.712 × 風速 − 6.989，和瀏覽器互動裡的虛線、scikit-learn 的答案都相同。' },
        { type: 'callout', tone: 'warning', title: '機率算成 0，損失就是無限大', text: '照理說 sigmoid 不會剛好是 0 或 1，但電腦的小數位數有限：z ＝ 1000 時，`1 - p` 會直接變成 0.0，ln 0 沒有答案，NumPy 只會給你警告，以及 `inf` 或 `nan`。自己寫的時候，先把 z 限制在一個範圍（例如 −30 到 30）再算，scikit-learn 內部也有類似的保護。' },
      ],
    },
    {
      id: 'ml09-boundary', title: '兩個特徵：決策邊界與 C',
      blocks: [
        { type: 'p', text: '渡輪怕的不只是風，還有浪。換成 200 個冬天的早上，特徵是風速與浪高，都是前一晚就看得到的預報；如果用當天早上才量到的數字，真正要預測時根本拿不到，就是 ML04 說的資料洩漏。切成三份（ML04）：訓練集 100 列用來學，驗證集 50 列用來選設定，測試集 50 列最後才看。兩個特徵各有一個權重，先標準化再相加：z ＝ 權重₁ × 風速 ＋ 權重₂ × 浪高 ＋ 偏差。' },
        { type: 'example', id: 'ml09-x-ferry' },
        { type: 'p', text: '圖的底色是模型在每個位置會說的類別，兩種底色的交界叫決策邊界（decision boundary）。交界的地方機率剛好 50%，也就是 z ＝ 0。因為 z 只是「各個特徵乘以權重再相加」，z ＝ 0 在圖上一定是一條直線，所以邏輯迴歸是一種線性分類器（linear classifier）。ML04 用過的 k-NN 邊界可以彎來彎去，邏輯迴歸不行；如果兩類是一個包著另一個，一條直線怎麼放都分不好。' },
        { type: 'p', text: '圖下寫著「停航」的分數：z ＝ 0.868 × 風速（標準化） ＋ 1.37 × 浪高（標準化） − 0.625。切到「分類一個點」，那個點一開始在風速 12、浪高 1.2，手算一次它的分數。訓練集風速的平均是 9.846、標準差 2.895，浪高是 1.249 與 0.594：' },
        { type: 'list', items: [
          '風速標準化：（12 − 9.846）÷ 2.895 ＝ 0.744；浪高標準化：（1.2 − 1.249）÷ 0.594 ＝ −0.082。',
          'z ＝ 0.868 × 0.744 ＋ 1.37 ×（−0.082）− 0.625，大約是 −0.09。',
          'z 比 0 小一點點，所以停航的機率比 50% 低一點點：「分數經過 sigmoid 變成機率」的表寫 47.69%，分為「開航」。風不小，但浪不高，模型拿不定主意。',
        ] },
        { type: 'p', text: '權重怎麼讀？特徵標準化過，「多 1」就是多一個標準差。風速多一個標準差（大約 2.9 公尺／秒），停航的勝算變成 e 的 0.868 次方，大約 2.38 倍；浪高多一個標準差（大約 0.6 公尺），大約 3.94 倍。兩個都換成標準差以後才能比，在這份資料裡，浪高的影響比較大。和 ML05 一樣，要加上「另一個特徵不變」，也不能當成因果。' },
        { type: 'p', text: '「分類器的分數」這張表：訓練集答對 80／100，驗證集 44／50，測試集 44／50，也就是 88%。測試集比訓練集還高，是這個種子的運氣：測試集只有 50 列，一列就是 2 個百分點。種子 1 到 20 各切一次，測試準確率平均是 82.3%。也別忘了基準：這個測試集裡 50 天有 30 天開航，一律猜「開航」就有 60%。' },
        { type: 'p', text: '頁面上的 C 是什麼？訓練時除了讓交叉熵小，還會對太大的權重加上一筆懲罰，避免模型記住訓練資料的偶然（過擬合），這叫正則化（regularization）。C 是懲罰的相反：C 越大，懲罰越輕，權重越自由；C 越小，懲罰越重，權重被壓向 0。scikit-learn 預設 C ＝ 1，上一節的 `C=np.inf`（無限大）就是完全不罰。把 C 依序調過去：' },
        { type: 'table', head: ['C', '風速、浪高的權重', '訓練集準確率', '驗證集準確率', '驗證集交叉熵'], rows: [
          ['0.001', '0.024、0.029', '59%', '50%', '0.6895'],
          ['0.1', '0.575、0.802', '81%', '86%', '0.3779'],
          ['1', '0.868、1.37', '80%', '88%', '0.2995'],
          ['1000', '0.954、1.555', '80%', '88%', '0.2848'],
        ] },
        { type: 'p', text: 'C ＝ 0.001 時權重幾乎是 0，不管風浪多大，機率都差不多，模型每天都說開航，準確率就是基準。C 從 1 加到 1000，準確率一天都沒有變，交叉熵的差距也很小（換 20 個種子，測試集的平均反而是 C ＝ 1 好一點點：0.385 對 0.395）。只有兩個特徵、100 列訓練資料，本來就不太會過擬合，所以這裡維持預設的 1。特徵很多、資料很少時，C 才會很要緊，選法和其他設定一樣：看驗證集，不看測試集。' },
        { type: 'p', text: '下面的 Python 範例用 scikit-learn 做同樣的事，資料由程式自己產生，所以數字和瀏覽器互動不同。`predict_proba` 給機率，每一列兩個數字，加起來是 1；`predict` 給類別；`np.exp(...)` 把權重換成勝算的倍數。' },
        { type: 'example', id: 'ml09-e-sklearn' },
        { type: 'p', text: '三個要預測的早上，停航的機率（第二欄）是 45.9%、9.7%、97.3%。`predict` 把它們變成 `False`、`False`、`True`，於是 45.9% 和 9.7% 看起來一模一樣。只拿類別，就丟掉了「有多確定」這個最有價值的資訊。' },
        { type: 'callout', tone: 'warning', title: 'C 和 Ridge 的 α 方向相反', text: 'ML07 用 α 表示懲罰有多重，α 越大罰越重（沒讀過也沒關係）；這裡的 C 剛好相反，越大罰越輕。模型過擬合時把 C 調小；反過來，模型太簡單、連訓練資料都學不好（欠擬合）時，把 C 調大。另外，懲罰看的是權重的大小，而權重的大小受單位影響，所以 `LogisticRegression` 前面要放 `StandardScaler`。' },
        { type: 'callout', tone: 'warning', title: 'predict_proba 的第二欄不一定是你要的那一類', text: '欄的順序是 `model.classes_`：數字由小到大，文字照字母順序。類別寫成 `"cancel"` 和 `"sail"` 時，第一欄才是停航，`[:, 1]` 拿到的是開航的機率，程式不會報錯，門檻卻整個反過來。寫程式前先印出 `model.classes_`。' },
        { type: 'callout', tone: 'note', title: '兩類完全分得開的時候', text: '如果有一條線能把兩類完全分開，曲線越陡，交叉熵就越小，權重會一直長到無限大，永遠停不下來。有了懲罰（C 不是無限大），權重太大不划算，訓練才會停。這也是 scikit-learn 預設就有正則化的好處之一。' },
      ],
    },
    {
      id: 'ml09-threshold', title: '決策門檻：誤報與漏掉，怕哪一個？',
      blocks: [
        { type: 'p', text: '模型說停航的機率是 30%，店長要不要把講座改成線上？機率變成行動，需要一條線：機率到了多少就當作「停航」。這條線叫決策門檻（decision threshold）。`predict` 預設用 50%，但那只是預設，不是規定。該放在哪裡，要看兩種錯誤各要付多少代價：' },
        { type: 'list', items: [
          '誤報（false alarm）：說停航，結果有開。店長白白改成線上，賠掉點心與場地費，一次 2 千元。',
          '漏掉（miss）：說開航，結果停了。講者到不了，全部退票再加補償，一次 8 千元。',
        ] },
        { type: 'p', text: '下面的瀏覽器互動和上一節是同一個模型。每個點是一個早上，越靠右，模型說停航的機率越高；上半是真的停航的早上，下半是開航的。先把「看哪一份資料」改成「驗證集」，再拉「決策門檻」，展開「每一個門檻的計數」對照：' },
        { type: 'example', id: 'ml09-x-threshold' },
        { type: 'table', head: ['門檻（驗證集）', '誤報', '漏掉', '準確率', '成本 ＝ 2 × 誤報 ＋ 8 × 漏掉'], rows: [
          ['10%', '15', '0', '70%', '30 千元'],
          ['20%', '8', '0', '84%', '16 千元（最低）'],
          ['30%', '6', '1', '86%', '20 千元'],
          ['40%', '2', '2', '92%（最高）', '20 千元'],
          ['50%', '2', '4', '88%', '36 千元'],
          ['70%', '0', '11', '78%', '88 千元'],
        ] },
        { type: 'p', text: '門檻往右，誤報變少、漏掉變多；往左剛好相反。準確率最高的是 40%，成本最低的卻是 20%，因為準確率把兩種錯算得一樣重，店長的帳本不是。漏掉一次的代價是誤報的四倍，就值得把門檻放低，寧可多幾次虛驚。' },
        { type: 'p', text: '20% 其實可以直接算。某天停航的機率是 p：說「開航」，平均要賠 p × 8；說「停航」，平均要賠（1 − p）× 2。p ＝ 20% 時，兩邊都是 1.6 千元，剛好打平；超過 20%，說「停航」就比較便宜。一般的算法是：門檻 ＝ 誤報的代價 ÷（誤報的代價 ＋ 漏掉的代價）＝ 2 ÷ 10。前提是模型的機率可信，說 20% 的日子真的大約五天停一天，所以還是要用驗證集對一次。' },
        { type: 'p', text: '選定 20%，把「看哪一份資料」改成「測試集」，只看一次：誤報 8、漏掉 1，成本 24 千元；如果照預設的 50%，是誤報 1、漏掉 5，成本 42 千元。準確率反而從 88% 降到 82%，但店長省下 18 千元。報告的時候兩件事都要說。' },
        { type: 'p', text: '會不會只是這個種子的運氣？種子 1 到 20 各做一遍，每次都用驗證集從 10%、20%、…、90% 選一個成本最低的門檻。選到的都在 10% 到 40% 之間，測試集的平均成本是 30.9 千元，用 50% 是 44.4 千元，20 次裡有 16 次比較省。方向很穩定，但單一次的數字會晃。' },
        { type: 'p', text: '下面的 Python 範例自己產生 600 個早上（訓練、驗證、測試各 200），把「選門檻」寫成程式。' },
        { type: 'example', id: 'ml09-e-threshold' },
        { type: 'p', text: '驗證集選了 0.2。到了測試集，誤報從 12 次增加到 36 次，漏掉從 24 次減到 7 次，成本從 216 降到 128 千元；200 天裡答對的從 164 天變成 157 天。' },
        { type: 'callout', tone: 'warning', title: '拿測試集選門檻', text: '瀏覽器互動裡，測試集成本最低的門檻其實是 30%（18 千元）。看到以後改選 30%，就是 ML04 說的洩漏：測試集被拿去做決定，18 千元會比以後真正遇到的樂觀。門檻和 C 一樣，都是用驗證集選的設定。' },
        { type: 'callout', tone: 'warning', title: '調門檻不會讓模型變聰明', text: '拉門檻只是用誤報換漏掉，每一天的機率一個都沒有變，也不用重新訓練。想讓兩種錯誤一起減少，要更好的特徵、更多的資料，或更合適的模型。之後的課會教怎麼用更完整的指標比較不同的門檻。' },
      ],
    },
    {
      id: 'ml09-softmax', title: 'softmax：超過兩個類別',
      blocks: [
        { type: 'p', text: '書店收進一批二手書，要分上三座書架：繪本、小說、食譜。特徵是寬度與厚度。兩個類別只要一個分數，三個類別就讓每一類各有自己的權重與偏差，各算一個分數，再用 softmax 把三個分數變成三個機率。softmax 分兩步：' },
        { type: 'list', ordered: true, items: [
          '每個分數都變成「e 的分數次方」，這樣一定是正數。',
          '各自除以總和，加起來就是 1。',
        ] },
        { type: 'p', text: '例如分數是 2、1、0：e 的次方是 7.389、2.718、1，總和 11.107，相除得到 66.5%、24.5%、9.0%。分數高的機率高：第一類比第二類多 1 分，機率就是第二類的 2.718 倍。把三個分數都加上 100，機率完全不變，因為每一項都乘上同樣的倍數，除以總和又約掉了，所以只有分數之間的差距有意義。' },
        { type: 'p', text: 'sigmoid 就是兩個類別的 softmax：把第一類的分數固定成 0，第二類的分數是 z，機率 ＝ e 的 z 次方 ÷（1 ＋ e 的 z 次方），上下都除以 e 的 z 次方，就是第 1 節的式子。損失也一樣，看模型給真正那一類的機率 p，取 −ln p。' },
        { type: 'example', id: 'ml09-x-softmax' },
        { type: 'p', text: '一開始的點是一本寬 18 公分、厚 16 公厘的書。看「分數經過 softmax 變成機率」這張表：繪本 −0.719 分、小說 0.266 分、食譜 0.453 分，機率是 14.48%、38.75%、46.77%，所以分為「食譜」。注意兩件事：' },
        { type: 'list', items: [
          '選的是機率最高的那一類，不必超過一半。46.77% 就贏了，但表示模型很沒有把握；這種書適合請店員看一眼。',
          '邊界還是直線。每一段邊界都是其中兩類的分數相等、並列最高的地方，三段在中間交會。',
        ] },
        { type: 'p', text: '切到「決策邊界」，種子 1 的測試集答對 27／30。C 從 1 改成 100，還是 27／30，但測試集的平均交叉熵從 0.3788 升到 0.4507。答對的本數一樣，為什麼變差？權重變大，機率更極端，錯的那幾本變成「更有把握地錯」。店長如果打算「低於 60% 的才請店員看」，交叉熵低的模型比較能用。' },
        { type: 'p', text: '最後一個 Python 範例先手寫 softmax，再訓練一個三類的模型，自己從權重算出機率，和 `predict_proba` 比對。`z - z.max()` 先把最大的分數扣掉，結果不變，但 e 的 1000 次方就不會大到電腦存不下。' },
        { type: 'example', id: 'ml09-e-softmax' },
        { type: 'p', text: '權重的形狀是（3, 2）：三個類別，各有兩個特徵的權重。類別照字母排成 cook、novel、picture，分數與機率也是這個順序。scikit-learn 看到三類就會自動用 softmax，不需要另外設定。' },
        { type: 'callout', tone: 'warning', title: '機率加起來是 100%，不代表它認得', text: '拿一本雜誌給這個模型，三個機率加起來還是 100%，它一定會選一類，甚至可能很有把握。softmax 只在「已知的幾類」之間分配，沒有「都不是」這個選項。另外，一本書如果可以同時屬於兩類（例如圖畫食譜），類別不互斥，就不該用 softmax，要替每一類各做一個「是或不是」的邏輯迴歸。' },
        { type: 'p', text: '把整課串起來，做一次邏輯迴歸的順序是：' },
        { type: 'list', ordered: true, items: [
          '確認哪一類是正類，切成訓練、驗證、測試三份，算出「一律猜最多的那一類」的基準。',
          '把 `StandardScaler` 與 `LogisticRegression` 放進同一個 Pipeline，只用訓練集訓練。',
          '看權重的正負與大小，用「勝算變幾倍」解讀，檢查和常識合不合。',
          '問清楚誤報與漏掉各要付多少代價，用驗證集選 C 與門檻。',
          '用測試集報告一次：誤報幾次、漏掉幾次、準確率與基準。',
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ml09-e-curve', title: '直線、S 曲線與勝算', description: '24 個早上：比較直線的預測與 S 曲線的機率，看勝算怎麼變，再加進一個颱風天。', code: { Python: code`import numpy as np

sail = [3.4, 4.6, 5.2, 5.9, 6.5, 7.1,
        7.6, 8.3, 8.9, 9.6, 10.7, 12.2]
stop = [7.9, 9.2, 9.9, 10.4, 11.1, 11.8,
        12.6, 13.3, 14.1, 14.8, 15.7, 16.9]
wind = np.array(sail + stop)
y = np.array([0] * 12 + [1] * 12)  # 1 = cancelled

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

slope, intercept = np.polyfit(wind, y, 1)  # least squares
print("wind   line  curve     odds")
for w in [0, 5, 10, 11, 12, 13, 20]:
    line = slope * w + intercept
    p = sigmoid(0.7 * w - 7)
    print(f"{w:4} {line:6.2f} {p:6.3f} {p / (1 - p):8.3f}")

print(f"line is 0.5 at {(0.5 - intercept) / slope:.2f}")
a, b = np.polyfit(np.append(wind, 45), np.append(y, 1), 1)
print(f"with one typhoon day: {(0.5 - b) / a:.2f}")` }, output: 'wind   line  curve     odds\n   0  -0.47  0.001    0.001\n   5   0.02  0.029    0.030\n  10   0.51  0.500    1.000\n  11   0.61  0.668    2.014\n  12   0.70  0.802    4.055\n  13   0.80  0.891    8.166\n  20   1.49  0.999 1096.633\nline is 0.5 at 9.90\nwith one typhoon day: 10.66' },
    { id: 'ml09-e-loss', title: '交叉熵與誤差平方的坡度', description: '真正那一類的機率從 99% 到 1%，兩種損失各是多少；把分數推一點點，損失減少多少。格式裡的 `z` 讓四捨五入後的 `-0.000` 印成 `0.000`。', code: { Python: code`import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

# p = the probability given to the true class
p = np.array([0.99, 0.9, 0.5, 0.1, 0.01])
z = np.log(p / (1 - p))     # back to the score

def cross(z):
    return -np.log(sigmoid(z))

def square(z):
    return (1 - sigmoid(z)) ** 2

h = 0.001                   # nudge the score, as in ML05
print("   p  cross  square | slope: cross  square")
for pi, zi in zip(p, z):
    by_cross = (cross(zi + h) - cross(zi)) / h
    by_square = (square(zi + h) - square(zi)) / h
    print(f"{pi:4.2f} {cross(zi):6.3f} {square(zi):7.3f}"
          f" | {by_cross:12.3f} {by_square:z7.3f}")` }, output: '   p  cross  square | slope: cross  square\n0.99  0.010   0.000 |       -0.010   0.000\n0.90  0.105   0.010 |       -0.100  -0.018\n0.50  0.693   0.250 |       -0.500  -0.250\n0.10  2.303   0.810 |       -0.900  -0.162\n0.01  4.605   0.980 |       -0.990  -0.020' },
    { id: 'ml09-e-descent', title: '用梯度下降訓練邏輯迴歸', description: '同樣的 24 個早上，從每天都說 50% 開始走 1000 步，再和 scikit-learn 對答案。', code: { Python: code`import numpy as np
from sklearn.linear_model import LogisticRegression

wind = np.array([3.4, 4.6, 5.2, 5.9, 6.5, 7.1, 7.6, 8.3,
                 8.9, 9.6, 10.7, 12.2, 7.9, 9.2, 9.9, 10.4,
                 11.1, 11.8, 12.6, 13.3, 14.1, 14.8, 15.7, 16.9])
y = np.array([0] * 12 + [1] * 12)
x = (wind - wind.mean()) / wind.std()

def probability(w, b):
    return 1 / (1 + np.exp(-(w * x + b)))

def loss(w, b):
    p = probability(w, b)
    return -(y * np.log(p) + (1 - y) * np.log(1 - p)).mean()

w = b = 0.0
for step in range(1001):
    p = probability(w, b)
    if step in [0, 1, 5, 20, 100, 1000]:
        wrong = ((p >= 0.5) != y).sum()
        print(f"step {step:4}: loss {loss(w, b):.4f}, wrong {wrong}")
    error = p - y                  # learning rate 1
    w -= 1.0 * (error * x).mean()
    b -= 1.0 * error.mean()

slope = w / wind.std()      # back to metres per second
print(f"by hand: z = {slope:.3f} * wind"
      f" {b - slope * wind.mean():+.3f}")
model = LogisticRegression(C=np.inf)  # no penalty
model.fit(wind.reshape(-1, 1), y)
print(f"sklearn: z = {model.coef_[0, 0]:.3f} * wind"
      f" {model.intercept_[0]:+.3f}")` }, output: 'step    0: loss 0.6931, wrong 12\nstep    1: loss 0.5903, wrong 5\nstep    5: loss 0.4536, wrong 4\nstep   20: loss 0.3965, wrong 4\nstep  100: loss 0.3898, wrong 4\nstep 1000: loss 0.3898, wrong 4\nby hand: z = 0.712 * wind -6.989\nsklearn: z = 0.712 * wind -6.989' },
    { id: 'ml09-e-sklearn', title: 'LogisticRegression：權重、C 與機率', description: '兩個特徵、200 個早上；比較三個 C，把權重換成勝算的倍數，再預測三個新的早上。', code: { Python: code`import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(3)
stop = rng.random(200) < 0.4                  # True = cancelled
wind = 8 + 3.6 * stop + rng.normal(0, 2.4, 200)
wave = 0.2 + 0.08 * wind + 0.6 * stop + rng.normal(0, 0.45, 200)
X = np.column_stack([wind, wave])
X_train, X_test, y_train, y_test = train_test_split(
    X, stop, test_size=0.25, random_state=1)

for c in [0.001, 1, 1000]:
    model = make_pipeline(StandardScaler(),
                          LogisticRegression(C=c))
    model.fit(X_train, y_train)
    weights = model[-1].coef_[0]
    print(f"C={c}: weights {weights[0]:.2f} {weights[1]:.2f},"
          f" test {model.score(X_test, y_test):.2f}")

model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_train, y_train)          # C=1 is the default
odds = np.exp(model[-1].coef_[0])
print(f"odds times {odds[0]:.2f} (wind), {odds[1]:.2f} (wave)")

tomorrow = [[10.0, 1.4], [8.0, 0.8], [14.0, 2.4]]
print("columns:", model.classes_.tolist())
print(model.predict_proba(tomorrow).round(3))
print(model.predict(tomorrow).tolist())` }, output: 'C=0.001: weights 0.04 0.04, test 0.70\nC=1: weights 1.30 1.11, test 0.86\nC=1000: weights 1.44 1.18, test 0.86\nodds times 3.68 (wind), 3.05 (wave)\ncolumns: [False, True]\n[[0.541 0.459]\n [0.903 0.097]\n [0.027 0.973]]\n[False, False, True]' },
    { id: 'ml09-e-threshold', title: '用驗證集選門檻，測試集報告一次', description: '誤報一次 2 千元、漏掉一次 8 千元，試七個門檻，選驗證集成本最低的。', code: { Python: code`import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(3)
stop = rng.random(600) < 0.4                  # True = cancelled
wind = 8 + 3.6 * stop + rng.normal(0, 2.4, 600)
wave = 0.2 + 0.08 * wind + 0.6 * stop + rng.normal(0, 0.45, 600)
X = np.column_stack([wind, wave])
train, val, test = slice(0, 200), slice(200, 400), slice(400, 600)

model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X[train], stop[train])

def count(part, threshold):
    p = model.predict_proba(X[part])[:, 1]    # cancelled
    said, truth = p >= threshold, stop[part]
    alarm = int((said & ~truth).sum())        # false alarm
    miss = int((~said & truth).sum())
    return alarm, miss, 2 * alarm + 8 * miss  # thousands

best = None
print("threshold alarm miss  cost")
for t in [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]:
    alarm, miss, cost = count(val, t)
    print(f"{t:9} {alarm:5} {miss:4} {cost:5}")
    if best is None or cost < best[1]:
        best = (t, cost)

print("chosen on validation:", best[0])
for t in [0.5, best[0]]:
    alarm, miss, cost = count(test, t)
    print(f"test at {t}: alarm {alarm}, miss {miss}, cost {cost}")` }, output: 'threshold alarm miss  cost\n      0.1    49    4   130\n      0.2    32    6   112\n      0.3    25    9   122\n      0.4    19   13   142\n      0.5    15   18   174\n      0.6    10   24   212\n      0.7     7   29   246\nchosen on validation: 0.2\ntest at 0.5: alarm 12, miss 24, cost 216\ntest at 0.2: alarm 36, miss 7, cost 128' },
    { id: 'ml09-e-softmax', title: '手寫 softmax，和 predict_proba 比對', description: '先試三組分數，再訓練一個三類的模型，從權重算出一本書的三個機率。', code: { Python: code`import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

def softmax(z):
    e = np.exp(z - z.max())  # the largest becomes e^0 = 1
    return e / e.sum()

print(softmax(np.array([2.0, 1.0, 0.0])).round(3).tolist())
print(softmax(np.array([1002.0, 1001.0, 1000.0])).round(3).tolist())
print(softmax(np.array([0.0, 1.5])).round(3).tolist(),
      "sigmoid(1.5) =", (1 / (1 + np.exp(-1.5))).round(3))

rng = np.random.default_rng(5)
width = np.concatenate([rng.normal(21.5, 1.6, 40),   # picture
                        rng.normal(15.0, 1.6, 40),   # novel
                        rng.normal(19.0, 1.6, 40)])  # cook
thick = np.concatenate([rng.normal(10, 4, 40),
                        rng.normal(18, 4, 40),
                        rng.normal(20, 4, 40)])
X = np.column_stack([width, thick])
kind = np.repeat(["picture", "novel", "cook"], 40)

model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X, kind)
book = np.array([[18.0, 16.0]])
scaled = model[0].transform(book)[0]
z = model[-1].coef_ @ scaled + model[-1].intercept_
print("weights:", model[-1].coef_.shape)
print("classes:", model.classes_.tolist())
print("scores: ", z.round(2).tolist())
print("by hand:", softmax(z).round(3).tolist())
print("sklearn:", model.predict_proba(book)[0].round(3).tolist())` }, output: "[0.665, 0.245, 0.09]\n[0.665, 0.245, 0.09]\n[0.182, 0.818] sigmoid(1.5) = 0.818\nweights: (3, 2)\nclasses: ['cook', 'novel', 'picture']\nscores:  [0.63, -0.13, -0.5]\nby hand: [0.558, 0.262, 0.18]\nsklearn: [0.558, 0.262, 0.18]" },
  ],
  ml: {
    datasets: [mornings, ferries, books],
    explorers: [
      {
        type: 'classification', id: 'ml09-x-curve', title: '風速與停航的 S 曲線', dataset: 'ml09-mornings', views: ['sigmoid', 'loss', 'table'],
        description: '拉動「權重」與「偏差」，調出一條 S 曲線；第 3 節會回來比較平均交叉熵。',
        classification: { features: ['wind'], target: 'ferry', split: { test: 0.25, seed: 1 }, scale: 'none', model: { kind: 'logistic', c: 1 } },
        sigmoid: { weight: { min: -1, max: 3, step: 0.1, start: 0 }, bias: { min: -30, max: 10, step: 0.5, start: 0 } },
      },
      {
        type: 'classification', id: 'ml09-x-ferry', title: '明天的渡輪：風速與浪高', dataset: 'ml09-ferries', views: ['boundary', 'point', 'table'],
        description: '看決策邊界與分數表，調整 C；再切到「分類一個點」，問問看某個早上停航的機率。',
        classification: ferry(), point: { wind: 12, wave: 1.2 },
      },
      {
        type: 'classification', id: 'ml09-x-threshold', title: '門檻放在哪裡？', dataset: 'ml09-ferries', views: ['threshold', 'table'],
        description: '先把「看哪一份資料」改成「驗證集」，再拉動「決策門檻」，看誤報與漏掉怎麼消長。',
        classification: ferry(),
      },
      {
        type: 'classification', id: 'ml09-x-softmax', title: '繪本、小說，還是食譜？', dataset: 'ml09-books', views: ['point', 'boundary', 'table'],
        description: '移動那本書的寬度與厚度，看三個分數與三個機率怎麼變。',
        classification: shelf(), point: { width: 18, thick: 16 },
      },
    ],
    exercises: [
      {
        id: 'ml09-m-curve', kind: 'table', title: '三條曲線的平均交叉熵',
        statement: '用「風速與停航的 S 曲線」的「手動調 S 曲線」，依序調出下面三條曲線，讀出平均交叉熵。容許誤差 0.005。第三條的權重是負的，先猜猜看會發生什麼事。',
        blanks: [
          { id: 'gentle', label: '權重 0.5、偏差 −5', query: { of: 'curve-loss', dataset: 'ml09-mornings', x: 'wind', target: 'ferry', weight: 0.5, bias: -5 }, answer: 0.4047, tolerance: 0.005 },
          { id: 'steep', label: '權重 1.5、偏差 −15', query: { of: 'curve-loss', dataset: 'ml09-mornings', x: 'wind', target: 'ferry', weight: 1.5, bias: -15 }, answer: 0.4816, tolerance: 0.005 },
          { id: 'reversed', label: '權重 −0.7、偏差 7', query: { of: 'curve-loss', dataset: 'ml09-mornings', x: 'wind', target: 'ferry', weight: -0.7, bias: 7 }, answer: 2.0738, tolerance: 0.005 },
        ],
        hints: ['平均交叉熵寫在圖的下面：「你的曲線（實線）：……；平均交叉熵 = ……」。', '滑桿不好對準時，點一下滑桿，再用鍵盤的左右鍵一格一格移動。'],
        explanation: '三條的 50% 都在風速 10。0.5 比最好的 0.712 平緩一點，損失只多一點點（0.4047 對 0.3898）；1.5 太陡，太有把握，損失到 0.4816。權重 −0.7 把方向弄反了，風越大反而說越不會停航，損失 2.0738，比每天都說 50% 的 0.6931 還差得多。',
        mistakes: [
          { answer: { gentle: '0.3898', steep: '0.3898', reversed: '0.3898' }, why: '讀到「最好的曲線（虛線）」那一行，不是自己調的曲線。' },
          { answer: { gentle: '0.4047', steep: '0.4816', reversed: '0.3909' }, why: '第三條忘了加負號，調成權重 0.7、偏差 −7。' },
        ],
      },
      {
        id: 'ml09-m-threshold', kind: 'table', title: '換一種切分，重新選門檻',
        statement: '用「門檻放在哪裡？」的「決策門檻」，先按「恢復預設設定」，把「切分的亂數種子」改成 7。前四格看「驗證集」；如果誤報一次賠 2 千元、漏掉一次賠 8 千元，30% 和 60% 哪一個成本低？用比較低的那個門檻，到「測試集」填後兩格。',
        blanks: [
          { id: 'lowalarm', label: '驗證集，門檻 30%：誤報幾列', query: { of: 'confusion', dataset: 'ml09-ferries', classification: ferry(7), part: 'validation', threshold: 0.3, count: 'fp' }, answer: 6 },
          { id: 'lowmiss', label: '驗證集，門檻 30%：漏掉幾列', query: { of: 'confusion', dataset: 'ml09-ferries', classification: ferry(7), part: 'validation', threshold: 0.3, count: 'fn' }, answer: 1 },
          { id: 'highalarm', label: '驗證集，門檻 60%：誤報幾列', query: { of: 'confusion', dataset: 'ml09-ferries', classification: ferry(7), part: 'validation', threshold: 0.6, count: 'fp' }, answer: 0 },
          { id: 'highmiss', label: '驗證集，門檻 60%：漏掉幾列', query: { of: 'confusion', dataset: 'ml09-ferries', classification: ferry(7), part: 'validation', threshold: 0.6, count: 'fn' }, answer: 4 },
          { id: 'testalarm', label: '測試集，選定的門檻：誤報幾列', query: { of: 'confusion', dataset: 'ml09-ferries', classification: ferry(7), part: 'test', threshold: 0.3, count: 'fp' }, answer: 9 },
          { id: 'testmiss', label: '測試集，選定的門檻：漏掉幾列', query: { of: 'confusion', dataset: 'ml09-ferries', classification: ferry(7), part: 'test', threshold: 0.3, count: 'fn' }, answer: 0 },
        ],
        hints: ['「看哪一份資料」一開始是測試集，要先改成驗證集。', '成本 ＝ 2 × 誤報 ＋ 8 × 漏掉，兩個門檻各算一次。'],
        explanation: '驗證集上，30% 的成本是 2 × 6 ＋ 8 × 1 ＝ 20 千元，60% 是 8 × 4 ＝ 32 千元，所以選 30%，雖然 60% 只錯 4 列、準確率比較高。到測試集是誤報 9、漏掉 0，成本 18 千元。如果代價反過來，誤報 8 千元、漏掉 2 千元，30% 要 50 千元，60% 只要 8 千元，就該選 60%：門檻跟著代價走。',
        mistakes: [
          { answer: { lowalarm: '6', lowmiss: '1', highalarm: '0', highmiss: '4', testalarm: '1', testmiss: '9' }, why: '選了準確率高的 60%，沒有算成本。' },
          { answer: { lowalarm: '1', lowmiss: '6', highalarm: '4', highmiss: '0', testalarm: '0', testmiss: '9' }, why: '把誤報和漏掉弄反了。' },
          { answer: { lowalarm: '9', lowmiss: '0', highalarm: '1', highmiss: '9', testalarm: '9', testmiss: '0' }, why: '沒有換成驗證集，前四格讀的都是測試集。' },
        ],
      },
      {
        id: 'ml09-m-softmax', kind: 'table', title: '同一本書，換一個 C',
        statement: '用「繪本、小說，還是食譜？」的「分類一個點」，先按「恢復預設設定」，把寬度調到 19.0 公分、厚度調到 14.0 公厘。分別在 C ＝ 1 與 C ＝ 100 時，讀出這本書被分到哪一類，以及那一類的機率（容許誤差 0.5 個百分點）。',
        blanks: [
          { id: 'kind1', label: 'C ＝ 1：分到哪一類', query: { of: 'class', dataset: 'ml09-books', classification: shelf(), at: askedBook }, answer: '繪本' },
          { id: 'p1', label: 'C ＝ 1：那一類的機率', query: { of: 'class-probability', dataset: 'ml09-books', classification: shelf(), at: askedBook, value: '繪本' }, answer: 0.446, tolerance: 0.005 },
          { id: 'kind100', label: 'C ＝ 100：分到哪一類', query: { of: 'class', dataset: 'ml09-books', classification: shelf(100), at: askedBook }, answer: '食譜' },
          { id: 'p100', label: 'C ＝ 100：那一類的機率', query: { of: 'class-probability', dataset: 'ml09-books', classification: shelf(100), at: askedBook, value: '食譜' }, answer: 0.657, tolerance: 0.005 },
        ],
        hints: ['寬度與厚度的滑桿一格是 0.1，可以用鍵盤的左右鍵微調。', '答案在 ★ 那一行，也在「分數經過 softmax 變成機率」的表裡。'],
        explanation: 'C ＝ 1 時說繪本 44.6%，C ＝ 100 時說食譜 65.67%，連類別都換了。這本書剛好在兩類的邊界旁邊，邊界稍微移動，答案就變；而 C 越大，權重越大，口氣也越肯定。離邊界很近的列，不要太相信它的類別。',
        mistakes: [
          { answer: { kind1: '繪本', p1: '0.446', kind100: '繪本', p100: '0.3242' }, why: '以為 C 只會改變機率，沒有看到類別也換了。' },
          { answer: { kind1: '食譜', p1: '0.4677', kind100: '食譜', p100: '0.7885' }, why: '沒有移動那本書，讀到的是一開始的 18 公分、16 公厘。' },
        ],
      },
      {
        id: 'ml09-m-costs', kind: 'classify', title: '門檻該往哪邊調？',
        statement: '下面每一種情況，模型都算出「是正類」的機率。和預設的 50% 比，門檻應該調低還是調高？先想兩種錯誤哪一種比較貴。',
        categories: ['調低', '調高'],
        items: [
          { id: 'ml09-c-smoke', text: '倉庫的煙霧偵測，正類是「失火」；誤報只是店員跑去看一眼', answer: 0, why: '漏掉一場火的代價遠大於跑一趟，寧可多誤報。' },
          { id: 'ml09-c-spam', text: '書店信箱自動刪除垃圾信，正類是「垃圾信」，刪掉就救不回來', answer: 1, why: '誤報會刪掉客人的訂單信，漏掉只是多看一封垃圾信，所以要很有把握才刪。' },
          { id: 'ml09-c-parcel', text: '找出可能貼錯地址的包裹，正類是「貼錯」；抓出來的由店員花十秒核對', answer: 0, why: '誤報只花十秒，漏掉會把書寄到別人家，門檻要低。' },
          { id: 'ml09-c-order', text: '自動向出版社訂 300 本、不能退貨，正類是「會暢銷」；漏掉的可以晚幾天再補訂', answer: 1, why: '誤報會留下賣不掉的 300 本，漏掉只是晚幾天，所以要更有把握才訂。' },
          { id: 'ml09-c-lamp', text: '燈塔的備用燈該不該先打開，正類是「會起霧」；多開一晚只花一點電費', answer: 0, why: '漏掉的話船看不到燈，誤報只多花一點電費。' },
          { id: 'ml09-c-remove', text: '網站自動下架疑似重複刊登的二手書，正類是「重複」；被誤下架的賣家要花一週申訴', answer: 1, why: '誤報讓無辜的賣家等一週，漏掉只是頁面上多一筆重複，所以門檻要高。' },
        ],
        hints: ['門檻調低：比較容易說「是」，誤報變多、漏掉變少。', '先問：比較怕「說是卻不是」，還是「說不是卻是」？'],
        explanation: '怕漏掉就調低，怕誤報就調高。如果說得出兩種代價的數字，門檻大約是 誤報的代價 ÷（誤報的代價 ＋ 漏掉的代價），再用驗證集確認。',
        mistakes: [
          { answer: { 'ml09-c-smoke': '1', 'ml09-c-spam': '0', 'ml09-c-parcel': '1', 'ml09-c-order': '0', 'ml09-c-lamp': '1', 'ml09-c-remove': '0' }, why: '方向全部弄反：以為門檻調高會抓到比較多的正類。' },
          { answer: { 'ml09-c-smoke': '0', 'ml09-c-spam': '0', 'ml09-c-parcel': '0', 'ml09-c-order': '0', 'ml09-c-lamp': '0', 'ml09-c-remove': '0' }, why: '以為漏掉永遠比誤報嚴重，沒有看每一種情況的代價。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml09-x-score', title: '自己算機率與平均交叉熵',
      statement: '給一條 S 曲線的權重與偏差，以及一份只有 `x` 與 `y` 兩欄的 CSV（`y` 是 0 或 1），不使用 scikit-learn，算出每一列「y 是 1」的機率與判斷，再算平均交叉熵與準確率。分數是 z ＝ 權重 × x ＋ 偏差；z 小於 −30 當作 −30，大於 30 當作 30，再代入 sigmoid。機率 0.5 以上（含 0.5）判斷為 1。',
      inputFormat: '第一行是權重與偏差，以空白分隔。接下來是 CSV：第一行欄名 `x,y`，之後每行一列。',
      outputFormat: '先照輸入的順序，每一列印一行：機率（小數第三位）與判斷（0 或 1），以空白分隔。最後兩行印 `loss` 與 `accuracy`，後面各接一個空白與數值，印到小數第三位。',
      constraints: ['1 到 1000 列，沒有空格', '數字的絕對值不超過 10000'],
      samples: [
        { kind: 'normal', input: '0.7 -7\nx,y\n5,0\n10,1\n12.2,0\n14.8,1\n', output: '0.029 0\n0.500 1\n0.823 1\n0.966 1\nloss 0.623\naccuracy 0.750', note: '四列的損失是 0.030、0.693、1.734、0.034，平均 0.623；第三列猜錯' },
      ],
      tests: [
        { kind: 'normal', input: '-1.5 3\nx,y\n0,1\n4,0\n2.4,1\n-1,1\n1,0\n', output: '0.953 1\n0.047 0\n0.354 0\n0.989 1\n0.818 1\nloss 0.569\naccuracy 0.600', note: '權重是負的：x 越大，機率越低' },
        { kind: 'edge', input: '0 0\nx,y\n3,1\n8,0\n9,0\n', output: '0.500 1\n0.500 1\n0.500 1\nloss 0.693\naccuracy 0.333', note: '權重與偏差都是 0：機率剛好 0.5，判斷為 1，損失是 ln 2' },
        { kind: 'edge', input: '100 -1000\nx,y\n40,0\n40,1\n-40,0\n', output: '1.000 1\n1.000 1\n0.000 0\nloss 10.000\naccuracy 0.667', note: 'z 是 3000 與 −5000：沒有先限制範圍，就會溢位或算出 ln 0' },
      ],
      errorPolicy: '題目保證 y 只有 0 與 1，而且沒有缺值，所以沒有錯誤輸入的測資；會讓計算出錯的是很大的 z，放在邊界測資裡。',
      hints: [
        '`np.clip(z, -30, 30)` 可以把 z 限制在範圍裡。',
        '每一列的損失看「真正那一類」的機率：`np.where(y == 1, p, 1 - p)`，再取 `-np.log(...)` 的平均。',
        '常見錯誤（測資會抓到）：只算 y 是 1 的列、損失用加總而不是平均、剛好 0.5 判斷成 0。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd

w, b = (float(v) for v in sys.stdin.readline().split())
data = pd.read_csv(sys.stdin)
x, y = data["x"].to_numpy(dtype=float), data["y"].to_numpy()

z = np.clip(w * x + b, -30, 30)     # 避免 e 的次方太大
p = 1 / (1 + np.exp(-z))
said = (p >= 0.5).astype(int)
for chance, guess in zip(p, said):
    print(f"{chance:.3f} {guess}")
# 真正是 1 的列用 p，真正是 0 的列用 1 - p
own = np.where(y == 1, p, 1 - p)
print(f"loss {-np.log(own).mean():.3f}")
print(f"accuracy {(said == y).mean():.3f}")` },
      judge: 'none',
    },
    {
      id: 'ml09-x-ferry-cost', title: '訓練模型，用代價選門檻',
      statement: '讀入一份切好的 CSV，用訓練集訓練「標準化 ＋ 邏輯迴歸（預設的 C）」，以 `wind` 與 `wave` 預測 `cancel`（1 是停航）。門檻從 0.1、0.2、…、0.9 裡，選驗證集成本最低的；成本一樣時選最小的門檻。機率大於或等於門檻就說是停航。',
      inputFormat: '第一行是兩個整數：誤報一次的代價、漏掉一次的代價，以空白分隔。接下來是 CSV：欄名 `part,wind,wave,cancel`，`part` 是 `train`、`val` 或 `test`。',
      outputFormat: '依序印四行：`threshold` 與選到的門檻、`val` 與驗證集的成本、`test` 與測試集在這個門檻的成本、`test at 0.5` 與測試集在門檻 0.5 的成本。訓練集只有一種 `cancel` 時無法訓練，只印 `need two classes`。',
      constraints: ['三份資料各至少 1 列', '代價是 1 到 100 的整數', '沒有空格'],
      samples: [
        { kind: 'normal', input: '2 8\npart,wind,wave,cancel\ntrain,8.5,0.9,0\ntrain,12.6,0.9,1\ntrain,13.1,2.2,1\ntrain,8.7,0.7,0\ntrain,15.2,1.8,1\ntrain,9.9,1.4,1\ntrain,13.6,1.2,0\ntrain,7.3,0.6,0\ntrain,8.2,0.3,0\ntrain,14.7,1.6,1\ntrain,14.8,0.9,0\ntrain,10.6,2.5,1\ntrain,5.1,0.9,0\ntrain,10.2,0.7,1\ntrain,5.9,0.8,0\ntrain,16.1,2.6,1\nval,11.0,2.1,1\nval,10.7,1.8,1\nval,5.0,0.1,0\nval,10.3,2.0,1\nval,9.4,0.9,0\nval,11.4,1.3,1\nval,10.4,2.0,0\nval,10.2,1.0,1\nval,8.5,1.2,0\nval,9.2,0.5,0\ntest,9.5,0.7,0\ntest,7.0,0.7,0\ntest,7.4,1.3,1\ntest,10.7,0.6,0\ntest,1.7,0.6,0\ntest,9.9,2.0,1\ntest,4.4,0.4,0\ntest,9.3,1.2,1\ntest,6.9,0.9,0\ntest,12.0,1.4,1\n', output: 'threshold 0.2\nval 6\ntest 6\ntest at 0.5 16', note: '漏掉的代價是誤報的四倍，選到的門檻比 0.5 低很多；測試集的成本從 16 降到 6' },
      ],
      tests: [
        { kind: 'normal', input: '9 1\npart,wind,wave,cancel\ntrain,13.5,2.4,1\ntrain,11.5,1.1,0\ntrain,7.9,1.0,0\ntrain,6.6,0.1,0\ntrain,11.6,1.9,1\ntrain,9.6,1.9,1\ntrain,9.3,1.3,1\ntrain,9.0,1.1,1\ntrain,7.4,2.4,1\ntrain,10.7,2.5,1\ntrain,11.7,2.0,1\ntrain,9.4,2.2,1\ntrain,12.6,1.7,0\ntrain,10.9,2.4,1\ntrain,11.1,0.5,0\ntrain,8.8,1.2,0\nval,7.7,1.7,1\nval,8.6,0.4,0\nval,9.5,1.0,1\nval,12.4,1.0,1\nval,5.9,0.8,0\nval,9.6,1.4,0\nval,10.5,2.3,1\nval,12.3,1.4,1\nval,8.5,1.3,1\nval,11.0,1.9,1\ntest,13.7,1.9,1\ntest,7.6,0.6,0\ntest,15.4,1.5,1\ntest,6.7,0.1,0\ntest,10.4,1.1,1\ntest,10.6,1.7,1\ntest,5.4,0.1,0\ntest,8.8,0.5,0\ntest,4.4,0.8,0\ntest,14.5,2.1,1\n', output: 'threshold 0.6\nval 4\ntest 2\ntest at 0.5 2', note: '誤報比較貴，門檻往上移；這次測試集的成本和 0.5 一樣' },
        { kind: 'edge', input: '2 8\npart,wind,wave,cancel\ntrain,8.6,0.9,0\ntrain,12.4,2.1,1\ntrain,12.0,1.3,1\ntrain,7.2,1.2,0\ntrain,7.7,2.0,1\ntrain,9.1,1.4,1\ntrain,10.4,2.3,0\ntrain,7.1,0.9,0\ntrain,3.9,0.4,0\ntrain,12.5,1.6,1\ntrain,8.5,1.2,0\ntrain,1.9,0.7,0\ntrain,13.3,1.9,1\ntrain,11.0,2.1,1\ntrain,7.4,0.8,0\ntrain,13.3,1.0,0\nval,12.0,1.8,1\nval,13.8,2.7,1\nval,7.8,0.7,0\nval,5.7,0.9,0\nval,8.8,0.7,0\nval,14.0,2.1,1\nval,11.3,2.1,1\nval,10.3,1.6,1\nval,8.5,0.8,0\nval,11.7,1.5,1\ntest,9.0,1.5,1\ntest,5.6,1.0,0\ntest,8.7,0.5,0\ntest,5.5,0.6,0\ntest,15.8,2.9,1\ntest,6.0,0.7,0\ntest,10.3,1.5,1\ntest,11.0,1.7,1\ntest,10.3,1.9,1\ntest,8.5,1.6,1\n', output: 'threshold 0.2\nval 0\ntest 0\ntest at 0.5 16', note: '好幾個門檻的驗證成本都是 0：選最小的 0.2' },
        { kind: 'error', input: '2 8\npart,wind,wave,cancel\ntrain,8.1,0.9,0\ntrain,6.4,0.7,0\nval,9.0,1.1,0\nval,13.2,1.9,1\ntest,12.5,2.0,1\n', output: 'need two classes', note: '訓練集裡沒有停航的日子，學不到兩類的差別' },
      ],
      hints: [
        '第一行用 `sys.stdin.readline()` 讀，剩下的交給 `pd.read_csv(sys.stdin)`。',
        '`model.predict_proba(...)[:, 1]` 是 `cancel` 為 1 的機率，因為 `classes_` 是 `[0, 1]`。',
        '常見錯誤（測資會抓到）：用全部的列訓練、忘了標準化、看測試集選門檻、把兩種代價弄反。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

alarm_cost, miss_cost = (int(v) for v in sys.stdin.readline().split())
days = pd.read_csv(sys.stdin)
train = days[days["part"] == "train"]
val = days[days["part"] == "val"]
test = days[days["part"] == "test"]
features = ["wind", "wave"]

def cost(part, threshold):
    p = model.predict_proba(part[features])[:, 1]
    said, truth = p >= threshold, part["cancel"] == 1
    alarm, miss = (said & ~truth).sum(), (~said & truth).sum()
    return alarm_cost * alarm + miss_cost * miss

if train["cancel"].nunique() < 2:
    print("need two classes")
else:
    model = make_pipeline(StandardScaler(), LogisticRegression())
    model.fit(train[features], train["cancel"])
    thresholds = [t / 10 for t in range(1, 10)]
    # 成本一樣時，min 會留下最前面（最小）的門檻
    best = min(thresholds, key=lambda t: cost(val, t))
    print(f"threshold {best}")
    print(f"val {cost(val, best)}")
    print(f"test {cost(test, best)}")
    print(f"test at 0.5 {cost(test, 0.5)}")` },
      judge: 'none',
    },
    {
      id: 'ml09-x-softmax-scores', title: '從分數到 softmax 機率',
      statement: '讀入每一列的真正類別與各類的分數，用 softmax 算出機率，預測機率最高的類別（一樣高時取欄位順序在前的），最後印出平均交叉熵。',
      inputFormat: '第一行是類別的名稱，以空白分隔，順序就是分數的順序。之後每行一列：真正的類別，接著是每一類的分數，都以空白分隔。',
      outputFormat: '每一列印一行：預測的類別，接著是每一類的機率，印到小數第三位，以空白分隔。最後一行印 `loss` 與所有列的平均交叉熵，印到小數第三位。',
      constraints: ['2 到 5 個類別，1 到 1000 列', '分數的絕對值不超過 10000，同一列裡任兩個分數相差不超過 30'],
      samples: [
        { kind: 'normal', input: 'picture novel cook\ncook -0.719 0.266 0.453\npicture 2.29 -2.215 -0.075\n', output: 'cook 0.145 0.388 0.467\npicture 0.905 0.010 0.085\nloss 0.430', note: '第一列真正的 cook 有 0.467，損失 0.76；第二列真正的 picture 有 0.905，損失 0.10' },
      ],
      tests: [
        { kind: 'normal', input: 'sail cancel\nsail 0 1.5\ncancel 0 -2\ncancel 0 4\n', output: 'cancel 0.182 0.818\nsail 0.881 0.119\ncancel 0.018 0.982\nloss 1.282', note: '兩個類別、第一類固定 0 分，就是 sigmoid；前兩列都猜錯' },
        { kind: 'edge', input: 'a b c\nb 1002 1001 1000\nc -1000 -1001 -998\n', output: 'a 0.665 0.245 0.090\nc 0.114 0.042 0.844\nloss 0.789', note: '分數很大或很小：直接算 e 的 1002 次方會溢位，要先扣掉最大的分數' },
        { kind: 'edge', input: 'a b c\nb 0.5 0.5 -1\na 0.5 0.5 -1\n', output: 'a 0.450 0.450 0.100\na 0.450 0.450 0.100\nloss 0.799', note: '兩類一樣高，取順序在前的 a；損失看的是真正那一類的機率，兩列相同' },
      ],
      errorPolicy: '題目保證每一列的類別都在第一行裡、分數的個數正確，所以沒有錯誤輸入的測資；容易出錯的大分數放在邊界測資裡。',
      hints: [
        '`z - z.max()` 不會改變 softmax 的結果，卻能避免溢位。',
        '`names.index(truth)` 找出真正的類別排第幾，`p.argmax()` 找出機率最高的排第幾（一樣高時給最前面的）。',
        '常見錯誤（測資會抓到）：直接算 `np.exp(1002)`、損失用了預測的類別而不是真正的類別。',
      ],
      solution: { Python: code`import sys
import numpy as np

names = sys.stdin.readline().split()
losses = []
for line in sys.stdin:
    truth, *numbers = line.split()
    z = np.array([float(v) for v in numbers])
    e = np.exp(z - z.max())         # 先扣掉最大的分數，才不會溢位
    p = e / e.sum()
    print(names[p.argmax()], *[f"{v:.3f}" for v in p])
    losses.append(-np.log(p[names.index(truth)]))
print(f"loss {np.mean(losses):.3f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml09-q-scale', prompt: '停航的機率 ＝ sigmoid(0.7 × 風速 − 7)。把權重和偏差都乘以 2，變成 sigmoid(1.4 × 風速 − 14)。曲線會怎麼變？',
      options: ['機率剛好 50% 的地方從風速 10 移到 20', '50% 的地方不變，曲線變得更陡', '每一個風速的機率都變成兩倍', '完全不變，因為權重和偏差的比例沒有變'],
      answer: 1, explanation: '50% 在 z ＝ 0 的地方，14 ÷ 1.4 還是 10，沒有移動。但 z 變成兩倍，離 10 越遠，機率越極端：風速 11 的機率從 67% 變成 80%，所以曲線變陡。機率不會跟著變兩倍，否則 67% 會超過 100%；比例不變只代表 50% 的位置不變，不代表整條曲線不變。',
    },
    {
      id: 'ml09-q-odds', prompt: '某天停航的機率是 80%。模型的權重是每 1 公尺／秒 0.7（e 的 0.7 次方大約是 2）。風速再多 1，停航的機率大約是多少？',
      options: ['160%，因為變成兩倍', '87%，因為多 0.7 就是多 7 個百分點', '100%，因為超過上限就算 100%', '89%，因為勝算從 4 變成 8'],
      answer: 3, explanation: '變成兩倍的是勝算，不是機率。80% 的勝算是 0.8 ÷ 0.2 ＝ 4，乘以 2 變成 8，換回機率是 8 ÷ 9，大約 89%。160% 不可能是機率；0.7 是對數勝算增加的量，不是百分點；sigmoid 的機率也永遠不會到 100%。',
    },
    {
      id: 'ml09-q-entropy', prompt: '有兩天，渡輪真的都停航。甲模型說停航的機率是 60%、60%；乙模型說 99%、10%。誰的平均交叉熵比較低（比較好）？',
      options: ['甲：乙有一天很有把握地猜錯，被罰得很重', '乙：有一天說 99%，比甲的任何一天都準', '一樣：兩個模型都沒有一天說 100%', '乙：兩天裡至少有一天幾乎完全正確，平均起來占便宜'],
      answer: 0, explanation: '甲是 −ln 0.6，兩天都是 0.51，平均 0.51。乙是 0.01 與 2.30，平均 1.16。99% 比 60% 只省下 0.5，10% 卻多賠 1.8：交叉熵對「很有把握卻猜錯」罰得特別重，猜得再準也省不了多少。有沒有說到 100% 和高低無關。',
    },
    {
      id: 'ml09-q-cost', prompt: '模型找出「可能貼錯地址的包裹」。誤報一次，店員多花 1 分鐘；漏掉一次，要花 9 分鐘處理退件。假設機率可信，門檻大約該放在哪裡？',
      options: ['90%，因為漏掉比較嚴重，要很有把握才行', '50%，這是邏輯迴歸規定的門檻', '10%，因為漏掉的代價是誤報的九倍，寧可多核對幾個', '看不出來，要換一組代價就必須重新訓練模型'],
      answer: 2, explanation: '門檻 ＝ 誤報的代價 ÷（誤報 ＋ 漏掉）＝ 1 ÷ 10 ＝ 10%：機率 10% 時，核對平均浪費 0.9 分鐘，不核對平均賠 0.9 分鐘，剛好打平。怕漏掉要把門檻調低，90% 的方向反了；50% 只是預設；換代價只要換門檻，模型與機率都不用動。',
    },
    {
      id: 'ml09-q-c', prompt: '把 `LogisticRegression` 的 C 從 1 改成 0.001 之後，模型每一天都說「開航」，準確率和一律猜開航一樣。最可能的原因是什麼？',
      options: ['C 變小，懲罰變輕，權重太大而過擬合', '學習率太小，訓練還沒有走到底', '沒有設定決策門檻，所以全部算成同一類', 'C 變小，懲罰變重，權重被壓到接近 0，每天的機率都差不多'],
      answer: 3, explanation: 'C 是懲罰的相反，0.001 表示懲罰很重。權重接近 0，分數幾乎只剩偏差，每天的停航機率都差不多，而且低於 50%，於是每天都說開航：模型太簡單，什麼都沒學到。C 變小是懲罰變重，不是變輕；`LogisticRegression` 不用設定學習率；門檻預設是 50%，不會沒有門檻。',
    },
    {
      id: 'ml09-q-columns', prompt: '訓練資料的答案是文字 `"cancel"`（停航）與 `"sail"`（開航）。下面的 `p` 是什麼？',
      code: { language: 'Python', text: 'model = LogisticRegression().fit(X, y)  # y: "cancel" / "sail"\nprint(model.classes_)\np = model.predict_proba(X_new)[:, 1]' },
      options: ['停航的機率，因為第二欄一定是我們關心的那一類', '開航的機率，因為類別照字母順序排，`sail` 在第二欄', '預測的類別，0 或 1', '分數 z，還要再用 sigmoid 換成機率'],
      answer: 1, explanation: '欄的順序就是 `model.classes_`，文字照字母排，`cancel` 在前、`sail` 在後，所以 `[:, 1]` 是開航的機率。scikit-learn 不知道你關心哪一類。要類別用 `predict`，要分數用 `decision_function`；`predict_proba` 給的已經是機率。',
    },
    {
      id: 'ml09-q-softmax', prompt: '三類的分數是 2、1、0，softmax 之後是 66.5%、24.5%、9.0%。如果三個分數都加 5，變成 7、6、5，機率會怎樣？',
      options: ['完全不變，因為分數之間的差距沒有變', '三個機率都變大，加起來超過 100%', '第一類的機率變得更高，因為它的分數最高', '三類變得比較接近，因為 7、6、5 的比例比 2、1、0 接近'],
      answer: 0, explanation: '每個分數加 5，e 的分數次方就都乘上同一個數（e 的 5 次方），除以總和時約掉了，所以機率不變。softmax 只看差距，不看分數的比例。除以總和之後，加起來永遠是 100%。要讓第一類更突出，得把差距拉大，例如全部乘以 2。',
    },
    {
      id: 'ml09-q-leak', prompt: '同事訓練好模型，在測試集上試了 19 個門檻，發現 35% 的成本最低，於是報告：「用 35%，成本只要 18 千元。」問題出在哪裡？',
      options: ['門檻一定要用 50%，不能自己改', '應該選測試集準確率最高的門檻，不是成本最低的', '測試集被拿來選門檻，18 千元會太樂觀；應該用驗證集選，測試集只看一次', '沒有問題，測試集本來就是用來選設定的'],
      answer: 2, explanation: '從 19 個裡挑最好的，多少挑到了運氣，這份測試集就不再是「沒看過的資料」。正確的做法是用驗證集選門檻，再用測試集報告一次。門檻可以依代價調整，用成本選也沒錯，錯的是用哪一份資料來選。',
    },
  ],
};
