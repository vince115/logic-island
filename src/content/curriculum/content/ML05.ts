import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { RegressionSpec } from '@/lib/ml/regression';

const code = String.raw;

/**
 * ML05 線性迴歸 (python-code + regression-explorer, science environment). Two made-up tables of 港邊書店: five talks whose
 * least-squares line is exactly 3x + 4 with MSE 2 (a flat line has 20, so R² is 0.9), and 80 second-hand books by a seeded
 * recipe in which the shelf number plays no part. The explorer's numbers come from src/lib/ml/regression.ts (split seed 1
 * unless the text says otherwise; averages over the seeds 1–20), the programs' from tests/python-science.test.ts; the
 * programs make their own books, so their numbers differ from the explorer's.
 */
const talks: MlDataset = {
  id: 'ml05-talks', title: '五場講座', note: '每一列是書店辦的一場講座；',
  columns: [
    { id: 'days', label: '提早天數', type: 'number', unit: '天' },
    { id: 'people', label: '到場人數', type: 'number', unit: '人' },
  ],
  rows: [[1, 6], [2, 12], [3, 13], [4, 14], [5, 20]],
};
const used: MlDataset = {
  id: 'ml05-books', title: '80 本二手書', note: '每一列是書店賣出的一本二手書，「櫃號」是它放在第幾號書櫃；',
  columns: [
    { id: 'list', label: '原價', type: 'number', unit: '元' },
    { id: 'age', label: '書齡', type: 'number', unit: '年' },
    { id: 'state', label: '書況', type: 'category', values: ['近新', '普通', '破舊'] },
    { id: 'shelf', label: '櫃號', type: 'number' },
    { id: 'price', label: '售價', type: 'number', unit: '元' },
  ],
  recipe: {
    seed: 16, count: 80,
    columns: {
      list: { kind: 'uniform', min: 200, max: 800 },
      age: { kind: 'uniform', min: 0, max: 10 },
      state: { kind: 'pick', weights: { 近新: 2, 普通: 3, 破舊: 1 } },
      shelf: { kind: 'uniform', min: 1, max: 20 },
      price: { kind: 'linear', intercept: 110, terms: { list: 0.35, age: -8, state: { 近新: 0, 普通: -30, 破舊: -80 } }, noise: 22, min: 10 },
    },
  },
};
const priced = (patch: Partial<RegressionSpec> = {}): RegressionSpec => ({ features: ['list', 'age', 'state', 'shelf'], target: 'price', split: { test: 0.25, seed: 1 }, scale: 'none', model: { kind: 'ols' }, ...patch });
/** The exercise's own setting: seed 5, without the shelf number. */
const five = (patch: Partial<RegressionSpec> = {}) => priced({ features: ['list', 'age', 'state'], split: { test: 0.25, seed: 5 }, ...patch });

export const ML05: LessonContent = {
  lessonId: 'ML05',
  motivation: '客人抱著一箱舊書走進港邊書店，店長翻了翻，說「這本 180、那本 220」。他心裡其實有一套算法：原價高的貴一點、放越久越便宜、破舊的再扣一些。本課把這套算法交給資料：用一條直線預測一個數字。你會親手調直線的斜率與截距，看誤差變大變小；再讓電腦自己找出最好的那一條；接著一次用上原價、書齡與書況，讀懂模型給每個特徵的係數；最後在測試集上回答店長最想知道的事：平均大約差幾元，比隨便猜好多少。',
  sections: [
    {
      id: 'ml05-line', title: '一條直線，怎樣才算「最好」？',
      blocks: [
        { type: 'p', text: 'ML01 說過，答案是數值的監督式學習叫迴歸。線性迴歸（linear regression）是其中最簡單、也最常當作起點的一種：假設答案可以用一條直線估計。書店辦了五場講座，店長記下海報提早幾天貼出，以及當天到場幾人。直線的寫法是：到場人數 ＝ 斜率 × 提早天數 ＋ 截距。' },
        { type: 'list', items: [
          '斜率（slope）：提早天數多 1 天，預測的人數多幾人。在機器學習裡也叫係數（coefficient）。',
          '截距（intercept）：提早天數是 0 時的預測，也就是直線在縱軸上的高度。',
          '誤差（error）：本頁的算法是「預測 − 實際」。正的是猜太多，負的是猜太少。有些書寫成「實際 − 預測」，叫殘差（residual），只差一個正負號。',
        ] },
        { type: 'p', text: '在下面的瀏覽器互動裡，一開始的直線是水平的：斜率 0、截距 13，等於不看提早天數，每一場都猜平均的 13 人。從每個點連到直線的短線，就是那一點的誤差。把誤差各自平方再取平均，叫均方誤差（mean squared error，MSE）。展開「每一點的誤差（5 列）」，平方依序是 49、1、0、1、49，平均是 20。' },
        { type: 'example', id: 'ml05-x-line' },
        { type: 'p', text: '現在把截距改成 4、不再動它，只拉斜率。MSE 會先變小、再變大，像走過一個碗的底部：' },
        { type: 'table', head: ['斜率（截距固定 4）', '1', '2', '2.5', '3', '3.5', '4'], rows: [
          ['MSE（人²）', '46', '13', '4.75', '2', '4.75', '13'],
        ] },
        { type: 'p', text: '碗底在斜率 3。勾選「顯示最小平方解」，虛線正好是 到場人數 ＝ 3 × 提早天數 ＋ 4，MSE 是 2；不管斜率與截距怎麼調，都不會更小。這個方法叫最小平方法（least squares）：在所有直線裡，選誤差平方的總和最小的那一條。點數固定時，總和最小就是平均（MSE）最小。' },
        { type: 'p', text: '為什麼要平方，不直接把誤差加起來？因為正負會互相抵消。水平線的誤差是 7、1、0、−1、−7，總和是 0；而「斜率 −3、截距 22」這條方向完全相反的線，總和也是 0，MSE 卻高達 74。取絕對值也能避免抵消，但平方多了兩個好處：猜錯 10 人比猜錯 1 人嚴重 100 倍，大錯會被優先修正；而且碗的形狀平滑，只有一個底，最好的斜率可以直接用公式算出來。' },
        { type: 'table', head: ['場次', '天數 − 平均 3', '人數 − 平均 13', '相乘', '天數差的平方'], rows: [
          ['1', '−2', '−7', '14', '4'],
          ['2', '−1', '−1', '1', '1'],
          ['3', '0', '0', '0', '0'],
          ['4', '1', '1', '1', '1'],
          ['5', '2', '7', '14', '4'],
          ['總和', '', '', '30', '10'],
        ] },
        { type: 'p', text: '斜率 ＝ 30 ÷ 10 ＝ 3。最小平方的直線一定會通過「平均天數、平均人數」這一點，也就是（3，13），所以截距 ＝ 13 − 3 × 3 ＝ 4。下面的 Python 範例照這個算式寫，再和 scikit-learn 的 `LinearRegression` 比對；它把斜率放在 `coef_`，截距放在 `intercept_`。注意 `days.reshape(-1, 1)`：scikit-learn 規定特徵一定是二維的表（每列一筆、每欄一個特徵），即使只有一個特徵也要寫成一欄，直接給一維陣列會得到 `ValueError`。' },
        { type: 'example', id: 'ml05-e-formula' },
        { type: 'callout', tone: 'warning', title: '一個打錯的數字，可以把整條線拉走', text: '範例最後把第 5 場的 20 人誤打成 40 人，最好的直線就從 3 × 天數 ＋ 4 變成 7 × 天數 − 4：第 1 場實際來了 6 人，這條線卻只猜 3 人。平方讓大的誤差特別重要，所以最小平方法很怕離群值。訓練之前，先用 ML03 的方法檢查資料。' },
      ],
    },
    {
      id: 'ml05-descent', title: '梯度下降：一步一步走到碗底',
      blocks: [
        { type: 'p', text: '直線有公式可以直接算，但之後的課會遇到的許多模型（例如神經網路）沒有。它們用的是另一種方法，梯度下降（gradient descent）：先隨便選一條線，看看往哪邊調整誤差會變小，就往那邊走一小步，重複很多次。像在濃霧裡下山，看不到谷底，但腳下感覺得出哪邊比較低。' },
        { type: 'p', text: '「感覺哪邊比較低」可以算出來，做法就是動一點點，看誤差怎麼變。用上一節的五場講座，從斜率 0、截距 0 出發，MSE 是 189。只把斜率加 0.001，MSE 大約少 0.09，換算起來每加 1 會少 90；只把截距加 0.001，換算起來每加 1 會少 26。這兩個數字（−90 與 −26）就是這個位置的坡度，合稱梯度（gradient）：負的表示往增加的方向走是下坡，數字越大坡越陡。接著，兩個旋鈕各走一步：' },
        { type: 'list', items: [
          '新的斜率 ＝ 0 − 0.01 ×（−90）＝ 0.9',
          '新的截距 ＝ 0 − 0.01 ×（−26）＝ 0.26',
          '0.01 叫學習率（learning rate），決定一步走多大。走完這一步，MSE 從 189 降到 111.62。',
        ] },
        { type: 'p', text: '在新的位置重新量一次坡度，再走下一步。越接近碗底坡越平，同樣的學習率，步伐也會自動變小。下面的 Python 範例先用「動一點點」量坡度，確認和公式 `2 * (error * days).mean()` 的答案相同，再走很多步：學習率 0.01 走 5000 步，回到上一節的答案 3；學習率 0.1 則越走越遠。' },
        { type: 'example', id: 'ml05-e-descent' },
        { type: 'p', text: '換成真正的工作：80 本二手書，用原價（大約 200 到 800 元）預測售價。下面的瀏覽器互動一開始就勾選了「先把原價標準化」（ML04 教過：減平均、除以標準差）。選一個學習率，按「走 1 步」「走 10 步」「走 100 步」，看直線怎麼移動；換學習率會自動從頭開始。這份資料上最小的 MSE 是 1322.75。' },
        { type: 'example', id: 'ml05-x-descent' },
        { type: 'table', head: ['設定', '走 1 步後的 MSE', '後來', '結論'], rows: [
          ['標準化，學習率 0.01', '47485.92', '50 步：7697.33；300 步：1323.02', '太小：方向對，但很慢'],
          ['標準化，學習率 0.1', '32085.38', '50 步：1322.75', '剛好'],
          ['標準化，學習率 1.1', '70538.67', '10 步：1844081', '太大：發散（diverge）'],
          ['不標準化，學習率 0.1', '大約 10¹⁴', '2 步：大約 10²³', '發散'],
          ['不標準化，學習率 0.000001', '12984.39', '1000 步：1662.59', '卡在半路'],
        ] },
        { type: 'p', text: '學習率太大，一步就跨過碗底，落在對面更高的地方；那裡更陡，下一步又跨得更遠，MSE 一路變大，這就是發散。' },
        { type: 'p', text: '為什麼不標準化會這麼糟？原價平均四百多元，斜率動 1，每本書的預測就動幾百元；截距動 1，預測只動 1 元。誤差還要再平方，斜率方向的碗就比截距方向陡了二十幾萬倍，兩個旋鈕卻共用同一個學習率。為了不讓斜率發散，學習率得小到 0.000001，結果截距幾乎不動：走了 1000 步才 0.014，而最小平方解的截距是 52.77。從圖上看，直線只能繞著原點轉，抬不起來。標準化讓每個旋鈕的陡峭程度相近，一個學習率就能同時照顧它們。' },
        { type: 'callout', tone: 'warning', title: '「0.1 是好的學習率」只對這份資料成立', text: '0.1 在標準化的二手書上剛剛好，在前面沒有標準化的五場講座上卻發散了。學習率要看資料試：先用 0.1、0.01、0.001 這樣每次差十倍，看前幾步的 MSE。一路變大就是太大；幾乎不動就是太小。另外，發散時多走幾步不會變好，只會更糟。' },
        { type: 'callout', tone: 'note', title: 'scikit-learn 的 LinearRegression 不走這條路', text: '`LinearRegression` 直接解出最小平方解，沒有學習率，也不會發散。本節的目的是讓你看懂「訓練」在做什麼：調整參數，讓誤差變小。' },
      ],
    },
    {
      id: 'ml05-multiple', title: '多元迴歸：讀懂每一個係數',
      blocks: [
        { type: 'p', text: '只看原價不夠：同樣原價 500 元，昨天剛出版的和放了十年的，價錢不會一樣。同時用好幾個特徵的線性迴歸，叫多元迴歸（multiple regression）。做法沒有變，只是每個特徵各有一個係數，預測是「截距，加上每個特徵乘以自己的係數」，一樣找 MSE 最小的那一組。' },
        { type: 'p', text: '打開下面瀏覽器互動的「訓練與評分」（測試集 25%、種子 1，所以訓練集 60 本、測試集 20 本），先取消勾選「櫃號」。特徵有好幾個，畫不出一條線，所以圖改成「實際的售價」對「預測的售價」：越靠近斜線，猜得越準。看圖下面「模型的係數」這張表：' },
        { type: 'example', id: 'ml05-x-model' },
        { type: 'table', head: ['項目', '係數', '怎麼讀'], rows: [
          ['原價', '0.34（元／元）', '書齡與書況都不變時，原價多 1 元，預測的售價多 0.34 元；多 100 元就多大約 34 元'],
          ['書齡', '−6.65（元／年）', '原價與書況都不變時，每多放 1 年，預測的售價少 6.65 元'],
          ['書況＝普通', '−33.85（元）', '原價與書齡都不變時，普通的書比「近新」的書少 33.85 元'],
          ['書況＝破舊', '−90.53（元）', '原價與書齡都不變時，破舊的書比「近新」的書少 90.53 元'],
          ['截距', '116.71（元）', '原價 0 元、書齡 0 年、近新的書的預測；沒有這種書，只是計算的起點'],
        ] },
        { type: 'p', text: '算一本看看：原價 500 元、書齡 4 年、書況普通。116.71 ＋ 0.34 × 500 − 6.65 × 4 − 33.85，大約是 226 元。讀係數一定要帶兩樣東西：單位，以及「其他特徵不變」這句話。' },
        { type: 'p', text: '為什麼書況只有兩個係數，沒有「近新」？三類做 one-hot 會有三欄，但三欄加起來永遠是 1：不是普通、也不是破舊，就一定是近新。留下三欄，就有無數組係數能給出一模一樣的預測，個別的數字便失去意義。所以拿掉一類當基準（reference category），其他類的係數都是「和基準的差」。換一類當基準，係數會變，預測不會變。（ML04 的 k-NN 是算距離，三欄都要留，兩種情況不同。）' },
        { type: 'p', text: '再來看一個常見的誤會：書齡的係數 −6.65 比原價的 0.34 大得多，所以書齡比較重要？不能這樣比，因為「1 年」和「1 元」不是同樣大的一步。勾選「先把特徵標準化」，係數變成「特徵增加一個標準差時，預測值的變化」：原價 61.96、書齡 −19.98，原價的影響反而大得多。原價的標準差大約 182 元，0.34 × 182 就是大約 62。比一比勾選前後的分數表：完全一樣。對線性迴歸來說，標準化只換了單位，預測一點都沒變。' },
        { type: 'example', id: 'ml05-e-multiple' },
        { type: 'p', text: '這個 Python 範例自己產生 100 本書，列和切分都與瀏覽器互動不同，所以數字也不同。它把 ML04 的 Pipeline 拿來用：`OneHotEncoder(drop="first")` 拿掉排序後的第一類（這裡是 new）當基準，`"passthrough"` 表示數值欄原樣通過。程式裡寫明了價格怎麼產生（原價 0.35、書齡 −8、used 少 30、worn 少 80，再加上雜訊），而模型從資料找回 0.36、−7.90、−31.53、−83.69，很接近，但不會一模一樣。兩種寫法的測試 R² 也相同，都是 0.910（R² 是什麼，下一節說明）。' },
        { type: 'callout', tone: 'warning', title: '係數不是因果', text: '原價的係數是 0.34，不代表把封底的原價塗改成多 100 元，書就能多賣 34 元。係數只說「在這份資料裡，原價高的書賣得比較貴」，原因可能是它們本來就是比較厚、比較好的書。和 ML03 的相關係數一樣：看得到關係，看不出原因。' },
        { type: 'callout', tone: 'tip', title: '沒有用的特徵，係數也不會剛好是 0', text: '把「櫃號」勾回來，它的係數是 0.83；只勾櫃號一個，又變成 −1.49，連正負號都換了。這份資料是課程產生的，產生售價的規則裡根本沒有櫃號，這些數字只是雜訊湊巧造成的。同一個特徵的係數，會隨著旁邊有哪些特徵而改變。' },
      ],
    },
    {
      id: 'ml05-score', title: 'MSE、RMSE 與 R²：這個模型算好嗎？',
      blocks: [
        { type: 'p', text: '模型學好了，店長要的是一句話：準不準？和 ML04 一樣，要看測試集。同一個瀏覽器互動（取消勾選櫃號、種子 1），「模型的分數」寫著：' },
        { type: 'table', head: ['', '列數', 'MSE（元²）', 'RMSE（元）', 'R²'], rows: [
          ['訓練集', '60', '301.56', '17.37', '0.939'],
          ['測試集', '20', '526.02', '22.94', '0.88'],
        ] },
        { type: 'list', items: [
          'MSE：誤差平方的平均，單位是「元的平方」，適合拿來訓練和比較，不適合講給店長聽。',
          'RMSE（root mean squared error，均方根誤差）：把 MSE 開根號，單位變回「元」。測試集 22.94，可以說「誤差的典型大小約 23 元」。它不是最大誤差，有些書會差得更多。',
          'R²（決定係數，coefficient of determination）：和「一律猜平均」比，消掉了多少平方誤差。',
        ] },
        { type: 'p', text: 'R² 的算法是 1 − 模型的 MSE ÷ 一律猜平均的 MSE。回頭看五場講座：最好的直線 MSE 是 2，一律猜 13 人的水平線是 20，所以 R² ＝ 1 − 2 ÷ 20 ＝ 0.9。在二手書的測試集，一律猜這 20 本的平均，MSE 大約是 4384，所以 R² ＝ 1 − 526.02 ÷ 4384，大約 0.88：猜平均時的平方誤差，模型消掉了 88%。' },
        { type: 'table', head: ['R²', '意思'], rows: [
          ['1', '每一筆都猜中'],
          ['0', '和一律猜平均一樣，特徵沒有幫上忙'],
          ['負的', '比一律猜平均還差'],
        ] },
        { type: 'p', text: 'R² 可以是負的，名字裡的平方容易讓人誤會。把特徵改成只勾「櫃號」：訓練集的 R² 是 0.012，測試集是 −0.102。模型在訓練集抓到一點湊巧的關係，搬到沒看過的書就變成誤導，還不如什麼都不看。把種子 1 到 20 都切一次，測試集的 R² 全部是負的。' },
        { type: 'p', text: '也要留意訓練與測試的差距。沒有櫃號時，種子 1 的訓練 RMSE 是 17.37，測試是 22.94；換 20 個種子，測試 RMSE 從 15.6 到 25.0 都有，平均 20.9（訓練平均 17.9）。測試集只有 20 本，差幾元只是運氣。勾回櫃號，訓練 MSE 一定不會變大（20 次平均從 321 降到 301），因為多一個旋鈕，最差也可以讓它等於 0；但測試 MSE 的平均是 442 與 439，幾乎沒有差別。所以要不要留一個特徵，不能看訓練分數。' },
        { type: 'example', id: 'ml05-e-metrics' },
        { type: 'p', text: '範例用 `DummyRegressor` 當基準，它不管特徵是什麼，一律猜訓練集的平均。它的 R² 是 −0.096，不是剛好 0，因為 R² 比較的對象是「測試集自己的平均」，和訓練集的平均差了一點。只用櫃號的模型 −0.122，這次比基準還差；加入真正有關的原價與書齡，R² 才升到 0.701 與 0.904。' },
        { type: 'callout', tone: 'warning', title: '只報 R²，或只報 MSE', text: '「R² 0.9」聽起來很好，但如果店長只能接受差 5 元，RMSE 20 元還是不能用。「MSE 526」聽起來很糟，其實是每本差二十幾元。報告時要一起寫：測試集有幾列、RMSE（有單位）、R²（或基準的 RMSE）。也不要拿兩份不同資料的 R² 比高下：資料本身差異越大，猜平均就越不準，R² 就越容易高。' },
      ],
    },
    {
      id: 'ml05-pitfalls', title: '三個陷阱：外插、彎曲的關係、重複的特徵',
      blocks: [
        { type: 'p', text: '線性迴歸給什麼都算得出答案，不會提醒你這個答案不能信。下面三種情況最常出事。' },
        { type: 'list', ordered: true, items: [
          '外插（extrapolation）：預測訓練資料範圍以外的東西。講座的資料只有提早 1 到 5 天，代入 30 天會得到 3 × 30 ＋ 4 ＝ 94 人，但書店只放得下 40 張椅子，海報也不會貼越久、人就無限增加。二手書也一樣：資料裡的書齡最多 10 年，拿一本原價 250 元、放了 20 年的破舊書問第 3 節的模型，它會說大約 −22 元，也就是賣書還要倒貼。',
          '彎曲的關係：直線只會一路往上或一路往下。ML03 的氣溫與露台桌數是一座拱橋，r 是 −0.011，畫出來的直線幾乎是水平的。只有一個特徵時，訓練資料上的 R² 就是 r 的平方，所以只有大約 0.0001。關係明明很強，直線卻完全看不到。',
          '兩個特徵說同一件事：例如書的頁數與厚度。這時預測還是準的，個別的係數卻不能信，下面的範例會看到。',
        ] },
        { type: 'p', text: '第二種陷阱有一個好用的檢查：看誤差有沒有規律。一個好的模型，誤差應該忽正忽負、看不出規律；如果中間的點全部猜太少、兩端全部猜太多，就表示真正的關係是彎的。之後的課會教怎麼讓模型彎起來，以及彎過頭會怎樣。' },
        { type: 'p', text: '第三種陷阱叫共線性（collinearity）。下面的 Python 範例產生 20 批書，價格的規則永遠是「50 ＋ 0.8 × 頁數 ＋ 雜訊」，另外量了厚度，大約是每頁 0.08 毫米，所以厚度幾乎就是頁數換個單位。' },
        { type: 'example', id: 'ml05-e-twins' },
        { type: 'p', text: '只用頁數，20 批算出的係數都在 0.74 到 0.86 之間，很穩定。加上厚度以後，頁數的係數從 −0.41 到 1.29 都有：有一批資料甚至說「頁數越多越便宜」。原因是模型分不清功勞該歸誰，頁數多算一點、厚度少算一點，預測幾乎一樣，於是一點雜訊就讓它們大搬家。但同一本 300 頁的新書，20 批的預測都在 283 到 296 元之間。結論：只要預測，共線性影響不大；要解讀係數，就拿掉其中一個。' },
        { type: 'callout', tone: 'warning', title: '係數的正負號和常識相反', text: '看到「頁數越多越便宜」這種係數，先別急著寫進報告。檢查三件事：有沒有另一個特徵說同一件事（兩兩算相關係數）；「其他特徵不變」的前提合不合理（厚度不變、頁數卻增加的書幾乎不存在）；資料是不是太少。' },
        { type: 'p', text: '把整課串起來，做一次線性迴歸的順序是：' },
        { type: 'list', ordered: true, items: [
          '畫散佈圖，看關係像不像直線，有沒有打錯的離群值。',
          '切分資料，把編碼與模型放進 Pipeline，只用訓練集訓練。',
          '在測試集算 RMSE 與 R²，和一律猜平均的基準並列。',
          '逐一讀係數：單位、其他特徵不變、類別的基準是誰；要比大小先標準化。',
          '寫下適用範圍：訓練資料的每個特徵從多少到多少，超出範圍的預測不要用。',
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ml05-e-formula', title: '用公式算出最小平方的直線', description: '照表格的算式算斜率與截距，比較三條線的誤差總和與 MSE，和 scikit-learn 對答案，再看打錯一個數字的後果。總和是 0 時，小數的誤差可能讓它印成 `-0`；格式裡的 `z` 讓它一律印成 `0`。', code: { Python: code`import numpy as np
from sklearn.linear_model import LinearRegression

days = np.array([1, 2, 3, 4, 5])
people = np.array([6, 12, 13, 14, 20])

def fit(x, y):
    dx, dy = x - x.mean(), y - y.mean()
    slope = (dx * dy).sum() / (dx ** 2).sum()
    return slope, y.mean() - slope * x.mean()

def show(name, slope, intercept):
    error = slope * days + intercept - people
    print(f"{name}: sum {error.sum():z.0f}, mse {(error ** 2).mean():.0f}")

slope, intercept = fit(days, people)
print(f"people = {slope:.0f} * days + {intercept:.0f}")
show("best line", slope, intercept)
show("flat 13  ", 0, 13)
show("backwards", -3, 22)

model = LinearRegression().fit(days.reshape(-1, 1), people)
print(f"sklearn: {model.coef_[0]:.0f}, {model.intercept_:.0f}")

typo = np.array([6, 12, 13, 14, 40])  # 20 mistyped as 40
slope, intercept = fit(days, typo)
print(f"with a typo: {slope:.0f} * days {intercept:+.0f}")` }, output: 'people = 3 * days + 4\nbest line: sum 0, mse 2\nflat 13  : sum 0, mse 20\nbackwards: sum 0, mse 74\nsklearn: 3, 4\nwith a typo: 7 * days -4' },
    { id: 'ml05-e-descent', title: '梯度下降：量坡度，走一步', description: '先動一點點量出坡度，再用兩種學習率走許多步，看斜率會不會走到 3。', code: { Python: code`import numpy as np

days = np.array([1, 2, 3, 4, 5])
people = np.array([6, 12, 13, 14, 20])

def mse(slope, intercept):
    return ((slope * days + intercept - people) ** 2).mean()

def gradient(slope, intercept):
    error = slope * days + intercept - people
    return 2 * (error * days).mean(), 2 * error.mean()

h = 0.001  # move one knob a little, the other stays
nudge = [(mse(h, 0) - mse(0, 0)) / h, (mse(0, h) - mse(0, 0)) / h]
print("nudge:   ", [round(float(v), 1) for v in nudge])
print("gradient:", [round(float(v), 1) for v in gradient(0, 0)])

def descend(rate, steps):
    slope = intercept = 0.0
    for _ in range(steps):
        by_slope, by_intercept = gradient(slope, intercept)
        slope -= rate * by_slope
        intercept -= rate * by_intercept
    return slope, intercept

for rate, steps in [(0.01, 1), (0.01, 100), (0.01, 5000),
                    (0.1, 5), (0.1, 10)]:
    slope, intercept = descend(rate, steps)
    print(f"rate {rate}, {steps:4} steps: slope {slope:.2f},"
          f" mse {mse(slope, intercept):.2f}")` }, output: 'nudge:    [-90.0, -26.0]\ngradient: [-90.0, -26.0]\nrate 0.01,    1 steps: slope 0.90, mse 111.62\nrate 0.01,  100 steps: slope 3.58, mse 2.80\nrate 0.01, 5000 steps: slope 3.00, mse 2.00\nrate 0.1,    5 steps: slope 21.84, mse 4203.38\nrate 0.1,   10 steps: slope -82.85, mse 95148.37' },
    { id: 'ml05-e-multiple', title: '用 Pipeline 訓練多元迴歸', description: '兩個數值特徵加一個類別特徵；比較標準化前後的係數與測試 R²。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

rng = np.random.default_rng(16)
books = pd.DataFrame({"list": rng.integers(200, 801, 100),
                      "age": rng.integers(0, 11, 100),
                      "state": rng.choice(["new", "used", "worn"], 100)})
drop = books["state"].map({"new": 0, "used": -30, "worn": -80})
price = (110 + 0.35 * books["list"] - 8 * books["age"] + drop
         + rng.normal(0, 22, 100))
X_train, X_test, y_train, y_test = train_test_split(
    books, price, test_size=0.25, random_state=1)

for numbers in ["passthrough", StandardScaler()]:
    prepare = make_column_transformer(
        (numbers, ["list", "age"]),
        (OneHotEncoder(drop="first"), ["state"]),
        verbose_feature_names_out=False)
    model = make_pipeline(prepare, LinearRegression())
    model.fit(X_train, y_train)
    print(f"{numbers}: test R2 {model.score(X_test, y_test):.3f}")
    names = prepare.get_feature_names_out()
    for name, weight in zip(names, model[-1].coef_):
        print(f"  {name:10} {weight:7.2f}")
    print(f"  intercept  {model[-1].intercept_:7.2f}")` }, output: 'passthrough: test R2 0.910\n  list          0.36\n  age          -7.90\n  state_used  -31.53\n  state_worn  -83.69\n  intercept   108.50\nStandardScaler(): test R2 0.910\n  list         65.78\n  age         -23.66\n  state_used  -31.53\n  state_worn  -83.69\n  intercept   250.15' },
    { id: 'ml05-e-metrics', title: '和一律猜平均的基準比', description: '同一個測試集，四種模型：只猜平均、只看櫃號、只看原價、看原價與書齡。', code: { Python: code`import numpy as np
from sklearn.dummy import DummyRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(16)
X = np.column_stack([rng.integers(200, 801, 100),   # list price
                     rng.integers(0, 11, 100),      # age
                     rng.integers(1, 21, 100)])     # shelf number
y = 110 + 0.35 * X[:, 0] - 8 * X[:, 1] + rng.normal(0, 22, 100)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=3)

def report(name, model, columns):
    model.fit(X_train[:, columns], y_train)
    said = model.predict(X_test[:, columns])
    mse = mean_squared_error(y_test, said)
    r2 = r2_score(y_test, said)
    print(f"{name} mse {mse:7.1f}  rmse {mse ** 0.5:5.1f}  r2 {r2:6.3f}")

report("mean      ", DummyRegressor(), [0])
report("shelf     ", LinearRegression(), [2])
report("list      ", LinearRegression(), [0])
report("list, age ", LinearRegression(), [0, 1])` }, output: 'mean       mse  4557.5  rmse  67.5  r2 -0.096\nshelf      mse  4663.1  rmse  68.3  r2 -0.122\nlist       mse  1243.1  rmse  35.3  r2  0.701\nlist, age  mse   399.3  rmse  20.0  r2  0.904' },
    { id: 'ml05-e-twins', title: '頁數與厚度：誰的功勞？', description: '20 批資料，看係數的範圍與預測的範圍，哪一個穩定。', code: { Python: code`import numpy as np
from sklearn.linear_model import LinearRegression

new = np.array([[300, 24.0]])  # 300 pages, 24 mm
pages_only, pages, thick, said = [], [], [], []
for seed in range(20):
    rng = np.random.default_rng(seed)
    p = rng.integers(100, 501, 40)
    mm = 0.08 * p + rng.normal(0, 0.5, 40)      # almost the same thing
    price = 50 + 0.8 * p + rng.normal(0, 25, 40)
    both = np.column_stack([p, mm])
    model = LinearRegression().fit(both, price)
    pages.append(model.coef_[0])
    thick.append(model.coef_[1])
    said.append(model.predict(new)[0])
    one = LinearRegression().fit(both[:, :1], price)
    pages_only.append(one.coef_[0])

def show(name, values):
    print(f"{name}: {min(values):7.2f} to {max(values):7.2f}")

show("pages alone     ", pages_only)
show("pages, with mm  ", pages)
show("mm, with pages  ", thick)
show("price of the new", said)
print(f"correlation {np.corrcoef(p, mm)[0, 1]:.3f}")` }, output: 'pages alone     :    0.74 to    0.86\npages, with mm  :   -0.41 to    1.29\nmm, with pages  :   -5.96 to   14.92\nprice of the new:  283.58 to  295.66\ncorrelation 0.998' },
  ],
  ml: {
    datasets: [talks, used],
    explorers: [
      {
        type: 'regression', id: 'ml05-x-line', title: '親手調一條直線', dataset: 'ml05-talks', views: ['line', 'table'],
        description: '拉動「斜率」與「截距」，讓 MSE 越小越好；調到滿意之後，再勾選「顯示最小平方解」對答案。',
        regression: { features: ['days'], target: 'people', split: { test: 0.4, seed: 1 }, scale: 'none', model: { kind: 'ols' } },
        line: { slope: { min: -3, max: 7, step: 0.5, start: 0 }, intercept: { min: -4, max: 22, step: 0.5, start: 13 } },
      },
      {
        type: 'regression', id: 'ml05-x-descent', title: '梯度下降：換學習率走走看', dataset: 'ml05-books', views: ['descent', 'table'],
        description: '只用原價預測售價。選學習率，按「走 10 步」看直線與 MSE；再取消勾選「先把原價標準化」，用同樣的學習率走一次。',
        regression: priced({ features: ['list'] }), descent: { rates: [0.1, 0.01, 1.1, 0.000001], standardized: true },
      },
      {
        type: 'regression', id: 'ml05-x-model', title: '二手書的售價模型', dataset: 'ml05-books', views: ['model', 'table'],
        description: '勾選「用來預測的特徵」，看分數表與係數表怎麼變；課文先取消勾選「櫃號」。',
        regression: priced(),
      },
    ],
    exercises: [
      {
        id: 'ml05-m-line', kind: 'table', title: '三條直線的 MSE',
        statement: '用「親手調一條直線」的「手動調直線」，先按「恢復預設設定」。依序調出下面三條直線，讀出 MSE。前兩條都通過平均的那一點（3 天、13 人），第三條和最好的直線一樣斜。',
        blanks: [
          { id: 'flat', label: '斜率 2、截距 7 的 MSE', query: { of: 'line-error', dataset: 'ml05-talks', x: 'days', y: 'people', slope: 2, intercept: 7 }, answer: 4 },
          { id: 'steep', label: '斜率 4、截距 1 的 MSE', query: { of: 'line-error', dataset: 'ml05-talks', x: 'days', y: 'people', slope: 4, intercept: 1 }, answer: 4 },
          { id: 'high', label: '斜率 3、截距 6 的 MSE', query: { of: 'line-error', dataset: 'ml05-talks', x: 'days', y: 'people', slope: 3, intercept: 6 }, answer: 6 },
        ],
        hints: ['MSE 寫在圖的下面：「你的直線（實線）：……；MSE = ……」。', '也可以展開「每一點的誤差（5 列）」，把最後一欄加起來除以 5。'],
        explanation: '斜率 2、截距 7 的誤差是 3、−1、0、1、−3，平方和 20，除以 5 是 4；斜率 4、截距 1 剛好對稱，也是 4。斜率 3、截距 6 是把最好的線整條抬高 2 人，誤差 3、0、2、4、1，平方和 30，MSE 是 6。三條都比最好的 2 大：斜率或截距，偏離哪一個都不行。',
        mistakes: [
          { answer: { flat: '20', steep: '20', high: '30' }, why: '只把平方加起來，沒有除以 5 取平均。' },
          { answer: { flat: '0', steep: '0', high: '2' }, why: '直接把誤差取平均，沒有先平方，正負抵消了。' },
        ],
      },
      {
        id: 'ml05-m-descent', kind: 'table', title: '學習率與標準化',
        statement: '用「梯度下降：換學習率走走看」的「梯度下降」。前三格要勾選「先把原價標準化」，最後一格要取消勾選。每一格都從頭開始走，填走完之後的 MSE，容許誤差 1。',
        blanks: [
          { id: 'good', label: '標準化，學習率 0.1，走 10 步', query: { of: 'descent', dataset: 'ml05-books', x: 'list', y: 'price', rate: 0.1, steps: 10, standardized: true, value: 'loss' }, answer: 1876.93, tolerance: 1 },
          { id: 'slow', label: '標準化，學習率 0.01，走 10 步', query: { of: 'descent', dataset: 'ml05-books', x: 'list', y: 'price', rate: 0.01, steps: 10, standardized: true, value: 'loss' }, answer: 33412.41, tolerance: 1 },
          { id: 'slow100', label: '標準化，學習率 0.01，走 100 步', query: { of: 'descent', dataset: 'ml05-books', x: 'list', y: 'price', rate: 0.01, steps: 100, standardized: true, value: 'loss' }, answer: 2168.15, tolerance: 1 },
          { id: 'raw', label: '不標準化，學習率 0.000001，走 100 步', query: { of: 'descent', dataset: 'ml05-books', x: 'list', y: 'price', rate: 0.000001, steps: 100, standardized: false, value: 'loss' }, answer: 1662.74, tolerance: 1 },
        ],
        hints: ['換學習率或切換標準化，都會自動回到第 0 步；其他時候要按「從頭開始」。', '圖下面的「走了 … 步」可以確認你走了幾步。'],
        explanation: '學習率 0.1 走 10 步（1876.93），比 0.01 走 100 步（2168.15）還接近最小的 1322.75：步伐小十倍，大約要多走十倍的步。不標準化那一格看起來也不差，但再按 900 步，也只降到 1662.59，因為截距幾乎走不動。',
        mistakes: [
          { answer: { good: '1322.75', slow: '33412.41', slow100: '2168.15', raw: '1662.74' }, why: '填成「這份資料上最小的 MSE」，那是走到底才有的值。' },
          { answer: { good: '1876.93', slow: '33412.41', slow100: '1887.15', raw: '1662.74' }, why: '走完 10 步之後沒有按「從頭開始」，再按一次「走 100 步」，其實走了 110 步。' },
        ],
      },
      {
        id: 'ml05-m-model', kind: 'table', title: '換一種切分，重新讀一次模型',
        statement: '用「二手書的售價模型」的「訓練與評分」。先按「恢復預設設定」，把「切分的亂數種子」改成 5（測試集維持 25%）。取消勾選「櫃號」，填前三格；再改成只勾選「原價」與只勾選「櫃號」，填後兩格。係數與 RMSE 容許誤差 0.05，R² 容許誤差 0.005；負數要寫負號。',
        blanks: [
          { id: 'worn', label: '原價、書齡、書況：「書況＝破舊」的係數（元）', query: { of: 'weight', dataset: 'ml05-books', regression: five(), term: 'state=破舊' }, answer: -82.52, tolerance: 0.05 },
          { id: 'rmse', label: '原價、書齡、書況：測試集 RMSE（元）', query: { of: 'regression-score', dataset: 'ml05-books', regression: five(), part: 'test', metric: 'rmse' }, answer: 22.11, tolerance: 0.05 },
          { id: 'r2', label: '原價、書齡、書況：測試集 R²', query: { of: 'regression-score', dataset: 'ml05-books', regression: five(), part: 'test', metric: 'r2' }, answer: 0.913, tolerance: 0.005 },
          { id: 'list', label: '只用原價：測試集 R²', query: { of: 'regression-score', dataset: 'ml05-books', regression: five({ features: ['list'] }), part: 'test', metric: 'r2' }, answer: 0.736, tolerance: 0.005 },
          { id: 'shelf', label: '只用櫃號：測試集 R²', query: { of: 'regression-score', dataset: 'ml05-books', regression: five({ features: ['shelf'] }), part: 'test', metric: 'r2' }, answer: -0.014, tolerance: 0.005 },
        ],
        hints: ['分數表有兩行，要看「測試集」那一行；RMSE 是第三個數字，不是 MSE。', '至少要勾選一個特徵，所以先勾櫃號，再取消原價。'],
        explanation: '換了切分，係數與分數都會晃動：破舊的係數從 −90.53 變成 −82.52，測試 RMSE 從 22.94 變成 22.11，但讀法與結論不變。只用原價，R² 掉到 0.736；只用櫃號則是 −0.014，比一律猜平均還差一點。',
        mistakes: [
          { answer: { worn: '-82.52', rmse: '17.31', r2: '0.934', list: '0.719', shelf: '0' }, why: '讀成訓練集的分數。' },
          { answer: { worn: '-82.52', rmse: '489.03', r2: '0.913', list: '0.736', shelf: '-0.014' }, why: '把 MSE 當成 RMSE，忘了開根號；489 元比這裡每一本書的售價都高。' },
          { answer: { worn: '-90.53', rmse: '22.94', r2: '0.88', list: '0.707', shelf: '-0.102' }, why: '種子還是 1，沒有改成 5。' },
        ],
      },
      {
        id: 'ml05-m-claims', kind: 'classify', title: '模型支持這句話嗎？',
        statement: '第 3 節的模型（原價、書齡、書況，種子 1）：售價 ＝ 116.71 ＋ 0.34 × 原價 − 6.65 × 書齡，普通再減 33.85，破舊再減 90.53；測試集 20 本，RMSE 22.94 元，R² 0.88。下面哪些話說得對？',
        categories: ['說得對', '說錯了'],
        items: [
          { id: 'ml05-c-worn', text: '兩本書的原價與書齡相同，模型預測破舊的比近新的便宜約 90 元', answer: 0, why: '係數 −90.53 就是和基準「近新」的差，而且說明了其他特徵不變。' },
          { id: 'ml05-c-cause', text: '把原價的標價貼紙改高 100 元，這本書就能多賣約 34 元', answer: 1, why: '係數是資料裡的關係，不是因果；改貼紙不會讓書變好。' },
          { id: 'ml05-c-size', text: '6.65 比 0.34 大，所以書齡對售價的影響比原價大', answer: 1, why: '兩個係數的單位不同（每年、每元），要標準化之後才能比；標準化後是原價的影響較大。' },
          { id: 'ml05-c-rmse', text: '在這 20 本沒訓練過的書上，誤差的典型大小約 23 元', answer: 0, why: '這就是測試集 RMSE 的意思，單位和售價一樣是元。' },
          { id: 'ml05-c-percent', text: 'R² 是 0.88，表示 88% 的書猜中了售價', answer: 1, why: 'R² 說的是平方誤差比一律猜平均少了 88%，和「猜中幾本」無關。' },
          { id: 'ml05-c-old', text: '放了 20 年的書，用這個模型估價一樣可靠', answer: 1, why: '資料裡的書齡最多 10 年，20 年是外插；算出來甚至可能是負的。' },
          { id: 'ml05-c-between', text: '原價與書齡相同時，破舊的書比普通的書便宜約 57 元', answer: 0, why: '兩個係數都是和近新比，所以破舊與普通的差是 90.53 − 33.85，約 57 元。' },
        ],
        hints: ['先看這句話有沒有說「其他特徵相同」。', '說到影響大小，先想單位；說到「改了就會」，先想因果。'],
        explanation: '說得對的三句，都把係數讀成「其他特徵不變時的差」，或照單位讀 RMSE。說錯的四句，分別是把係數當因果、忽略單位、誤會 R²，以及外插。',
        mistakes: [
          { answer: { 'ml05-c-worn': '0', 'ml05-c-cause': '0', 'ml05-c-size': '0', 'ml05-c-rmse': '0', 'ml05-c-percent': '1', 'ml05-c-old': '1', 'ml05-c-between': '0' }, why: '把係數當成因果，又直接比較單位不同的係數。' },
          { answer: { 'ml05-c-worn': '0', 'ml05-c-cause': '1', 'ml05-c-size': '1', 'ml05-c-rmse': '0', 'ml05-c-percent': '0', 'ml05-c-old': '1', 'ml05-c-between': '1' }, why: '把 R² 當成猜中的比例，也忘了兩個類別的係數都是和基準比。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml05-x-least', title: '自己寫最小平方法',
      statement: '讀入一份只有 `x` 與 `y` 兩欄的 CSV，不使用 scikit-learn，用第 1 節的公式算出最小平方的直線，並用所有的列算出 MSE 與 R²。',
      inputFormat: '第一行是欄名 `x,y`，之後每行兩個數字。',
      outputFormat: '依序印四行：`slope`、`intercept`、`mse`、`r2`，後面各接一個空白與數值，印到小數第二位，結果是 0 時印 `0.00`，不印 `-0.00`。所有的 x 都相同（包括只有一列）時沒有唯一的直線，只印 `no line`。所有的 y 都相同時，R² 的分母是 0，第四行印 `r2 none`。',
      constraints: ['1 到 1000 列，沒有空格', '數字的絕對值不超過 10000'],
      samples: [
        { kind: 'normal', input: 'x,y\n1,6\n2,12\n3,13\n4,14\n5,20\n', output: 'slope 3.00\nintercept 4.00\nmse 2.00\nr2 0.90', note: '五場講座：MSE 是 10 ÷ 5 = 2，一律猜平均是 20，所以 R² 是 0.9' },
      ],
      tests: [
        { kind: 'normal', input: 'x,y\n10,52\n0,90\n4,71.5\n8,60\n3,78\n', output: 'slope -3.71\nintercept 88.85\nmse 1.69\nr2 0.99', note: '往下的直線，x 沒有照順序，y 有小數' },
        { kind: 'edge', input: 'x,y\n2,7\n5,1\n', output: 'slope -2.00\nintercept 11.00\nmse 0.00\nr2 1.00', note: '只有兩點：直線剛好通過，MSE 是 0' },
        { kind: 'edge', input: 'x,y\n1,30\n2,30\n6,30\n', output: 'slope 0.00\nintercept 30.00\nmse 0.00\nr2 none', note: 'y 全部相同：水平線，R² 的分母是 0' },
        { kind: 'error', input: 'x,y\n4,10\n4,12\n4,20\n', output: 'no line', note: 'x 全部相同：斜率的分母是 0，沒有唯一的直線' },
        { kind: 'error', input: 'x,y\n4,10\n', output: 'no line', note: '只有一列，通過一個點的直線有無限多條' },
      ],
      hints: [
        '`dx = x - x.mean()`、`dy = y - y.mean()`：斜率是 `(dx * dy).sum() / (dx ** 2).sum()`。',
        'R² 的分母是一律猜平均的 MSE，也就是 `(dy ** 2).mean()`；除之前先檢查是不是 0。',
        '印數值用 `f"{value:z.2f}"`：`z` 讓 `-0.00` 印成 `0.00`。',
        '常見錯誤（測資會抓到）：先除再檢查、把平方和當成 MSE、把 x 與 y 弄反。',
      ],
      solution: { Python: code`import sys
import pandas as pd

data = pd.read_csv(sys.stdin)
x, y = data["x"].to_numpy(dtype=float), data["y"].to_numpy(dtype=float)
dx, dy = x - x.mean(), y - y.mean()

if (x == x[0]).all():
    print("no line")              # 全部在同一條鉛直線上
else:
    slope = (dx * dy).sum() / (dx ** 2).sum()
    intercept = y.mean() - slope * x.mean()
    mse = ((slope * x + intercept - y) ** 2).mean()
    baseline = (dy ** 2).mean()   # 一律猜平均的 MSE
    print(f"slope {slope:z.2f}")
    print(f"intercept {intercept:z.2f}")
    print(f"mse {mse:.2f}")
    print("r2 none" if baseline == 0 else f"r2 {1 - mse / baseline:z.2f}")` },
      judge: 'none',
    },
    {
      id: 'ml05-x-descend', title: '自己寫梯度下降，並偵測發散',
      statement: '從斜率 0、截距 0 開始，對 MSE 做梯度下降。每一步先用目前的直線算出每一列的誤差（預測 − 實際），斜率的坡度是 2 × 平均（誤差 × x），截距的坡度是 2 × 平均（誤差），再讓兩者各減去學習率 × 坡度。',
      inputFormat: '第一行是學習率與步數，以空白分隔。接下來是 CSV：第一行欄名 `x,y`，之後每行兩個數字。',
      outputFormat: '從第 0 步開始，每一步印一行：步數、斜率、截距、MSE，以空白分隔，後三個印到小數第二位，結果是 0 時印 `0.00`，不印 `-0.00`。如果某一步之後的 MSE 比第 0 步大，那一步改印 `diverged at step 步數`，然後停止。',
      constraints: ['學習率大於 0，步數是 0 到 200 的整數', '1 到 200 列，沒有空格'],
      samples: [
        { kind: 'normal', input: '0.01 3\nx,y\n1,6\n2,12\n3,13\n4,14\n5,20\n', output: '0 0.00 0.00 189.00\n1 0.90 0.26 111.62\n2 1.59 0.46 66.52\n3 2.11 0.62 40.24', note: '第 1 步：斜率 0 − 0.01 × (−90) = 0.9，截距 0 − 0.01 × (−26) = 0.26' },
      ],
      tests: [
        { kind: 'normal', input: '0.12 4\nx,y\n-1,2\n0,5\n1,11\n2,12\n', output: '0 0.00 0.00 73.50\n1 1.98 1.80 26.51\n2 3.03 2.93 10.78\n3 3.57 3.66 5.26\n4 3.82 4.16 3.16', note: 'x 有負數與 0；學習率 0.12 在這裡是安全的' },
        { kind: 'edge', input: '0.05 0\nx,y\n3,10\n', output: '0 0.00 0.00 100.00', note: '走 0 步，只印出發點；資料只有一列' },
        { kind: 'edge', input: '0.07 5\nx,y\n1,6\n2,12\n3,13\n4,14\n5,20\n', output: '0 0.00 0.00 189.00\n1 6.30 1.82 83.38\n2 2.13 0.74 37.84\n3 4.84 1.56 18.19\n4 3.03 1.13 9.69\n5 4.19 1.52 5.99', note: '學習率偏大：斜率在答案兩邊跳，但 MSE 仍然越來越小，不算發散' },
        { kind: 'error', input: '0.1 20\nx,y\n1,6\n2,12\n3,13\n4,14\n5,20\n', output: '0 0.00 0.00 189.00\ndiverged at step 1', note: '學習率太大，第一步就跨過頭' },
      ],
      hints: [
        '第一行用 `sys.stdin.readline()` 讀，剩下的交給 `pd.read_csv(sys.stdin)`。',
        '斜率與截距要用同一組誤差。先改了斜率、再用新的斜率重算誤差來改截距，答案就不同了。',
        '印數值用 `f"{value:z.2f}"`：`z` 讓 `-0.00` 印成 `0.00`。',
        '常見錯誤（測資會抓到）：忘了坡度的 2 倍、用總和代替平均、把「跳來跳去但變小」也當成發散。',
      ],
      solution: { Python: code`import sys
import pandas as pd

rate, steps = sys.stdin.readline().split()
rate, steps = float(rate), int(steps)
data = pd.read_csv(sys.stdin)
x, y = data["x"].to_numpy(dtype=float), data["y"].to_numpy(dtype=float)

slope = intercept = 0.0
first = None
for step in range(steps + 1):
    error = slope * x + intercept - y
    mse = (error ** 2).mean()
    if first is None:
        first = mse
    if mse > first:
        print(f"diverged at step {step}")
        break
    print(f"{step} {slope:z.2f} {intercept:z.2f} {mse:.2f}")
    # 兩個方向都用同一組 error 算好，再一起移動
    slope -= rate * 2 * (error * x).mean()
    intercept -= rate * 2 * error.mean()` },
      judge: 'none',
    },
    {
      id: 'ml05-x-price', title: '訓練二手書模型，並和基準比較',
      statement: '讀入一份切好的 CSV，只用訓練集訓練多元線性迴歸，用 `list`（原價）、`age`（書齡）與 `state`（書況，類別）預測 `price`。書況做 one-hot，以訓練集裡字母順序最前面的類別當基準。再用測試集算出分數。',
      inputFormat: '第一行是欄名 `part,list,age,state,price`，之後每行一本書；`part` 是 `train` 或 `test`，兩者可能交錯。',
      outputFormat: '先印每個係數一行：`list`、`age`，再依字母順序印書況（例如 `state_used`），每行是名稱與係數。接著印三行：`rmse`（模型的測試 RMSE）、`mean`（一律猜訓練集平均的測試 RMSE）、`r2`（scikit-learn 的 `r2_score`）。數值都印到小數第二位。',
      constraints: ['訓練集的列數足夠決定一組唯一的係數', '測試集至少 2 列，售價不會全部相同', '測試集的書況，訓練集裡一定有'],
      samples: [
        { kind: 'normal', input: 'part,list,age,state,price\ntrain,300,1,worn,140\ntrain,500,4,used,223\ntrain,450,2,new,240\ntest,400,3,used,170\ntrain,700,8,worn,188\ntrain,350,6,used,170\ntest,600,2,new,290\ntrain,620,3,new,301\ntrain,280,9,worn,72\ntest,320,5,worn,125\n', output: 'list 0.27\nage -7.75\nstate_used -24.74\nstate_worn -80.61\nrmse 21.68\nmean 69.78\nr2 0.90', note: '基準是 new，所以沒有 state_new；第一列是 worn，基準看字母順序，不是看誰先出現' },
      ],
      tests: [
        { kind: 'normal', input: 'part,list,age,state,price\ntrain,300,1,new,205\ntrain,310,2,used,165\ntrain,290,3,new,192\ntrain,305,5,used,141\ntrain,295,4,new,185\ntrain,308,2,new,196\ntest,350,3,new,230\ntest,340,6,used,160\ntest,320,9,new,170\n', output: 'list -0.21\nage -7.69\nstate_used -31.84\nrmse 38.89\nmean 31.49\nr2 -0.58', note: '訓練集的原價擠在 290 到 310 之間，測試集都在範圍外：R² 是負的，比猜平均還差' },
        { kind: 'edge', input: 'part,list,age,state,price\ntest,610,7,used,260\ntrain,300,1,used,150\ntrain,500,4,used,231\ntrain,450,2,used,212\ntrain,350,6,used,158\ntrain,700,9,used,270\ntest,400,3,used,200\n', output: 'list 0.38\nage -4.42\nrmse 11.32\nmean 39.57\nr2 0.86', note: '只有一種書況：它就是基準，沒有任何書況的係數' },
      ],
      errorPolicy: '題目保證輸入是切好、沒有缺值的 CSV，而且測試集沒有沒看過的書況，所以沒有錯誤輸入的測資。',
      hints: [
        '`make_column_transformer(("passthrough", ["list", "age"]), (OneHotEncoder(drop="first"), ["state"]), verbose_feature_names_out=False)`。',
        '訓練之後，用 `get_feature_names_out()` 取得名稱，用 Pipeline 最後一步的 `coef_` 取得係數。',
        '常見錯誤（測資會抓到）：用全部的列訓練、基準用了測試集的平均、印出 MSE 卻沒有開根號。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.dummy import DummyRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder

books = pd.read_csv(sys.stdin)
train = books[books["part"] == "train"]
test = books[books["part"] == "test"]
features = ["list", "age", "state"]

prepare = make_column_transformer(
    ("passthrough", ["list", "age"]),
    (OneHotEncoder(drop="first"), ["state"]),
    verbose_feature_names_out=False)
model = make_pipeline(prepare, LinearRegression())
model.fit(train[features], train["price"])
baseline = DummyRegressor().fit(train[features], train["price"])

for name, weight in zip(prepare.get_feature_names_out(), model[-1].coef_):
    print(f"{name} {weight:.2f}")
said = model.predict(test[features])
mse = mean_squared_error(test["price"], said)
guess = mean_squared_error(test["price"], baseline.predict(test[features]))
print(f"rmse {mse ** 0.5:.2f}")
print(f"mean {guess ** 0.5:.2f}")
print(f"r2 {r2_score(test['price'], said):.2f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml05-q-best', prompt: '四個資料點。甲線的誤差是 0、0、0、8，乙線的誤差是 3、−3、3、−3。只有這兩條可以選，最小平方法會選哪一條？',
      options: ['甲線，因為它通過了三個點', '乙線，因為平方和是 36，比甲線的 64 小', '乙線，因為誤差加起來剛好是 0', '甲線，因為誤差的絕對值加起來比較小'],
      answer: 1, explanation: '最小平方法比的是誤差平方的總和：甲是 64，乙是 9 × 4 = 36，選乙。通過幾個點不是標準。誤差加起來是 0 也不是標準，正負抵消之後，很差的線也可能是 0。絕對值的總和確實是甲 8、乙 12，但那是另一種標準，平方會特別重罰 8 這種大誤差。',
    },
    {
      id: 'ml05-q-state', prompt: '模型：售價 ＝ 116.71 ＋ 0.34 × 原價 − 6.65 × 書齡 − 33.85（書況普通）− 90.53（書況破舊），基準是近新。「−33.85」的意思是什麼？',
      options: ['普通的書，平均售價是 −33.85 元', '普通的書比破舊的書低 33.85 元', '書況每降一級，售價就低 33.85 元', '原價與書齡相同時，普通的書的預測比近新的低 33.85 元'],
      answer: 3, explanation: '類別的係數是和基準（近新）的差，而且是在其他特徵不變的時候。它不是售價本身，售價還要加上截距與其他項。普通比破舊高，高了 90.53 − 33.85 ＝ 56.68 元。每一類各有自己的係數，所以不是「每降一級都差一樣多」：從普通到破舊就差了 56.68 元。',
    },
    {
      id: 'ml05-q-diverge', prompt: '用原價（200 到 800 元，沒有標準化）預測售價，學習率 0.01。一開始的 MSE 是 49389，走 1 步之後大約 10¹²，走 2 步之後大約 10¹⁹。最應該先做什麼？',
      options: ['多走幾百步，梯度下降最後一定會走到碗底', '把學習率調大，讓它快一點走完', '先把原價標準化，或把學習率調小', '蒐集更多的書，資料太少才會不穩定'],
      answer: 2, explanation: 'MSE 每一步都暴增，是發散：步伐太大，跨過碗底之後越跳越遠。沒有標準化的原價讓斜率那個方向特別陡，標準化之後，0.01 甚至 0.1 都能正常下降；縮小學習率也能避免發散。多走或調大學習率只會更糟；增加資料不會改變「原價的數字很大」這件事。',
    },
    {
      id: 'ml05-q-shape', prompt: '這段程式會發生什麼事？',
      code: { language: 'Python', text: 'x = np.array([1, 2, 3, 4, 5])\ny = np.array([6, 12, 13, 14, 20])\nmodel = LinearRegression().fit(x, y)\nprint(model.coef_)' },
      options: ['出現 `ValueError`：特徵要是二維的，應該寫成 `x.reshape(-1, 1)`', '正常執行，印出 `[3.]`', '出現 `ValueError`：`y` 也要寫成 `y.reshape(-1, 1)` 才行，`x` 沒有問題', '正常執行，但 5 個數字會被當成 5 個特徵，印出 5 個係數'],
      answer: 0, explanation: 'scikit-learn 的特徵一定是「列 × 欄」的二維表，`x` 的形狀是 `(5,)`，分不出是 5 筆資料還是 5 個特徵，所以直接報錯，不會自己猜。改成 `x.reshape(-1, 1)`（5 列 1 欄）之後才會印出 `[3.]`。`y` 是答案，一維就可以。',
    },
    {
      id: 'ml05-q-metric', prompt: '測試集上，模型的 MSE 是 400 元²，一律猜平均的 MSE 是 2000 元²。下列哪一組是對的？',
      options: ['RMSE 200 元，R² 0.8', 'RMSE 20 元，R² 0.2', 'RMSE 20 元，R² 0.8', 'RMSE 20 元，R² 5'],
      answer: 2, explanation: 'RMSE 是 MSE 開根號：√400 ＝ 20 元，不是除以 2。R² ＝ 1 − 400 ÷ 2000 ＝ 0.8。0.2 忘了用 1 去減，那是「還剩下多少平方誤差」；5 是把兩者倒過來除，R² 不可能超過 1。',
    },
    {
      id: 'ml05-q-negative', prompt: '只用「櫃號」預測二手書的售價，測試集的 R² 是 −0.102。哪一個說法正確？',
      options: ['程式寫錯了，R² 是平方，不可能是負的', '在這個測試集上，模型比一律猜平均還差', '櫃號越大，售價越低，所以是負的', '模型有 10.2% 的機率猜錯'],
      answer: 1, explanation: 'R² 是 1 減去「模型的 MSE ÷ 猜平均的 MSE」，模型的 MSE 比較大時就會是負的，名字裡雖然有平方，卻不是拿某個數去平方。關係往上還是往下要看係數，不看 R² 的正負。R² 也不是機率。',
    },
    {
      id: 'ml05-q-units', prompt: '模型的係數：原價 0.34（每元）、書齡 −6.65（每年）。想知道哪個特徵的影響比較大，該怎麼做？',
      options: ['先把特徵標準化再訓練，比較係數的絕對值', '直接比較，6.65 大於 0.34，所以書齡影響大', '比較正負號，正的影響比負的大', '分別只用一個特徵訓練，截距比較大的影響大'],
      answer: 0, explanation: '1 元與 1 年不是同樣大的一步，標準化之後，係數都變成「增加一個標準差」的變化，才能比：本課的例子是原價 61.96、書齡 −19.98，原價的影響較大。直接比會被單位騙，把原價改用「百元」記，係數就變成 34。正負號只說方向；截距和影響大小無關。',
    },
    {
      id: 'ml05-q-twins', prompt: '同時用「頁數」與「厚度」（兩者的相關係數 0.998）預測售價，模型說頁數的係數是 −0.41，但測試集的 R² 很好。最合理的解讀是什麼？',
      options: ['頁數越多的書真的越便宜，應該多進薄的書', '模型壞了，它的預測也不能用', '相關係數這麼高，一定是資料洩漏', '兩個特徵說同一件事，個別的係數不可靠，但預測仍然可以用'],
      answer: 3, explanation: '共線性讓模型分不清功勞該歸誰，頁數少算的，厚度就多算回來，所以個別的係數會亂跳，合起來的預測卻很穩定。拿 −0.41 當結論是誤讀：「厚度不變、頁數增加」的書幾乎不存在。預測既然在測試集表現好，就沒有壞掉。兩個特徵彼此相關不是洩漏，洩漏是用到了預測當下不會知道的資訊。',
    },
  ],
};
