import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { BoostSpec } from '@/lib/ml/tree';

const code = String.raw;

/**
 * ML13 梯度提升 (python-code + decision-tree-explorer, science environment). Two made-up tables of 港邊書店: eight days of
 * ice-lolly sales (split seed 19 leaves rows 2 and 6 out, so six days are boosted by hand, every number an integer or a
 * half); 160 head counts by the hour (a two-humped curve plus noise of sd 5, split seed 7) for learning rates, depths
 * and the round to stop at. The explorers' numbers come from src/lib/ml/tree.ts (averages over the split seeds 1–20), the
 * programs' from tests/python-science.test.ts; the programs make their own data, so their numbers differ from the
 * explorers'. The page's forests only classify, so bagging and boosting are compared in Python.
 */
const ice: MlDataset = {
  id: 'ml13-ice', title: '八天的冰棒', note: '每一列是一天下午的氣溫，與書店門口賣出幾支冰棒；第 2、6 列留作測試集；',
  columns: [
    { id: 'temp', label: '氣溫', type: 'number', unit: '°C' },
    { id: 'sold', label: '冰棒銷量', type: 'number', unit: '支' },
  ],
  rows: [[10, 10], [13, 14], [14, 12], [18, 20], [22, 36], [24, 30], [26, 34], [30, 32]],
};
const crowd: MlDataset = {
  id: 'ml13-crowd', title: '160 次清點人數', note: '每一列是某一天清點一次店裡的人數，與當時已經開店幾小時（早上 10 點開店）；',
  columns: [
    { id: 'hour', label: '開店後的時間', type: 'number', unit: '小時', decimals: 1 },
    { id: 'people', label: '店裡的人數', type: 'number', unit: '人' },
  ],
  // 50 − 0.1 × ((x − 6)² − 16)²: two humps, at 2 and 10 hours.
  recipe: {
    seed: 5, count: 160,
    columns: {
      hour: { kind: 'uniform', min: 0, max: 12 },
      people: { kind: 'polynomial', of: 'hour', coefficients: [10, 48, -18.4, 2.4, -0.1], noise: 5 },
    },
  },
};
const hand = (rate: number): BoostSpec => ({ kind: 'boosting', features: ['temp'], target: 'sold', split: { test: 0.25, seed: 19 }, maxDepth: 1, minLeaf: 1, rounds: 8, rate });
const counted = (rate: number, maxDepth: number, rounds: number, seed = 7): BoostSpec => ({ kind: 'boosting', features: ['hour'], target: 'people', split: { test: 0.2, validation: 0.2, seed }, maxDepth, minLeaf: 1, rounds, rate });

export const ML13: LessonContent = {
  lessonId: 'ML13',
  motivation: '隨機森林請很多棵樹各自作答，再投票；這一課反過來，讓樹排隊接力：第一棵猜得不準沒關係，第二棵專門補它猜錯的部分，第三棵再補剩下的。一棵只會問一個問題的小樹很弱，一百棵接力起來，卻常常是表格資料上最準的模型之一。代價是它不會自己停：接力太多輪，它就開始背雜訊。港邊書店要猜每天賣幾支冰棒、每個時刻有幾位客人，本課先用紙筆做完兩輪，再學會兩件事：每一輪要補多少，以及什麼時候該停。',
  sections: [
    {
      id: 'ml13-putt', title: '一桿一桿推進洞：補上一輪的殘差',
      blocks: [
        { type: 'p', text: '看一個人在果嶺上推球。第一桿之後，球離洞還差 6 公尺，第二桿不會回到起點重推，而是從球停的地方，去補剩下的 6 公尺；推過頭了，下一桿就往回推一點。梯度提升（gradient boosting）就是這樣做預測：先隨便猜一個，看還差多少，訓練一棵樹去補差的部分，再看還差多少，再補。一棵接一棵，每一棵都在補前面全部加起來還沒猜到的部分，這種做法叫 boosting（提升）。' },
        { type: 'p', text: '用書店門口的冰棒算一次。下面是六天的氣溫與銷量，氣溫是特徵，銷量是要猜的數字：' },
        { type: 'table', head: ['氣溫（°C）', '10', '14', '18', '22', '26', '30'], rows: [['冰棒銷量（支）', '10', '12', '20', '36', '34', '32']] },
        { type: 'p', text: '第 0 輪，還沒有任何樹，最保險的猜法是全部猜平均：（10 ＋ 12 ＋ 20 ＋ 36 ＋ 34 ＋ 32）÷ 6 ＝ 24 支。接著算每一天還差多少，這叫殘差（residual）：殘差 ＝ 真正的值 − 目前的預測。10°C 那天是 10 − 24 ＝ −14，負的表示猜太多；22°C 那天是 36 − 24 ＝ 12，正的表示猜太少。（ML05 的「誤差」是預測 − 真正，正負號剛好相反。）' },
        { type: 'p', text: '第 1 輪，訓練一棵樹來猜這六個殘差。ML11 的樹在葉子裡回答類別；要猜數字時，用的是迴歸樹（regression tree），葉子裡回答的是「這一堆的平均」。挑問題的標準也換了：分開以後，每個值和自己那一邊的平均差多少，平方加起來，越小越好。這裡只准問一個問題，這種只有一刀的樹叫樹樁（stump）。六個氣溫有五個地方可以切，全部試一次：' },
        { type: 'table', head: ['問題', '左邊的殘差', '左邊平均', '右邊平均', '平方和'], rows: [
          ['氣溫 ≤ 12？', '−14', '−14', '2.8', '428.8'],
          ['氣溫 ≤ 16？', '−14、−12', '−13', '6.5', '157'],
          ['氣溫 ≤ 20？', '−14、−12、−4', '−10', '10', '64（最小）'],
          ['氣溫 ≤ 24？', '−14、−12、−4、12', '−4.5', '9', '421'],
          ['氣溫 ≤ 28？', '−14、−12、−4、12、10', '−1.6', '8', '587.2'],
        ] },
        { type: 'p', text: '例如「氣溫 ≤ 20？」那一列：左邊三個殘差和平均 −10 各差 −4、−2、6，平方是 16、4、36；右邊 12、10、8 和平均 10 各差 2、0、−2，平方是 4、0、4，全部加起來是 64。它最小，所以第一棵樹是：「氣溫 ≤ 20 嗎？是，就 −10；不是，就 ＋10。」' },
        { type: 'p', text: '但不要一次補足。先講好一個學習率（learning rate），這裡用 0.5，意思是樹說補 10，就只補 10 × 0.5 ＝ 5。為什麼要客氣，第 3 節會說。於是前三天從 24 變成 19，後三天從 24 變成 29。' },
        { type: 'p', text: '第 2 輪，重算殘差，做一樣的事。前三天的殘差變成 −9、−7、1，後三天是 7、5、3。這次切在 16 最好：左邊兩天的平均是 −8，右邊四天的平均是 4。乘上 0.5，左邊再補 −4，右邊再補 ＋2：' },
        { type: 'table', head: ['氣溫', '真正', '第 0 輪：預測（殘差）', '第 1 輪：預測（殘差）', '第 2 輪：預測（殘差）'], rows: [
          ['10', '10', '24（−14）', '19（−9）', '15（−5）'],
          ['14', '12', '24（−12）', '19（−7）', '15（−3）'],
          ['18', '20', '24（−4）', '19（1）', '21（−1）'],
          ['22', '36', '24（12）', '29（7）', '31（5）'],
          ['26', '34', '24（10）', '29（5）', '31（3）'],
          ['30', '32', '24（8）', '29（3）', '31（1）'],
          ['MSE', '', '110.67', '35.67', '11.67'],
        ] },
        { type: 'p', text: '最後一行是均方誤差（MSE）：把每一天的殘差平方，再取平均，越小越準。兩棵只會問一個問題的樹，就把 MSE 從 110.67 降到 11.67。要猜新的一天也很簡單，把每一棵樹都問一次，加起來就好。25°C 的那天：24（平均）＋ 0.5 × 10（第一棵：25 大於 20，答案是 ＋10）＋ 0.5 × 4（第二棵：25 大於 16，答案是 ＋4）＝ 31 支。' },
        { type: 'callout', tone: 'warning', title: '把每一棵樹都拿去學原本的銷量', text: '第二棵樹要學的是殘差，不是銷量。如果每一輪都拿原本的銷量去訓練，因為資料一樣，每一棵樹都會長得一模一樣，加起來只會越加越多：上面的六天，三輪之後會猜到 45 支與 75 支。' },
      ],
    },
    {
      id: 'ml13-look', title: '殘差擬合：看矮樹接力畫出一條曲線',
      blocks: [
        { type: 'p', text: '讓每一棵新的樹去擬合目前的殘差，這個動作叫殘差擬合。下面的瀏覽器互動就是上一節的資料：表格有八天，其中第 2、6 列留作測試集，剩下的六天就是剛才手算的六天。上圖的圓點是真正的銷量，線是目前的預測；下圖的方塊是殘差，虛線是下一棵樹的答案（還沒乘學習率）。把「做完幾輪」從 0 拉到 1、再拉到 2，展開「每一列的殘差」，和你手算的對答案。' },
        { type: 'example', id: 'ml13-x-ice' },
        { type: 'p', text: '每拉一輪，看兩件事：上圖的線，往虛線說的方向移動一半（學習率 0.5）；下圖的方塊，整體更靠近 0。第 3 輪又切回 20，這很正常：學習率只補一半，同一個地方沒補完，後面的樹會再來補。下面的 Python 範例用 scikit-learn 的 `DecisionTreeRegressor` 做一樣的三輪，數字完全相同。' },
        { type: 'example', id: 'ml13-e-hand' },
        { type: 'p', text: '六天太少，換大一點的資料：160 次清點店裡的人數，橫軸是開店後幾小時。中午前後與晚上八點左右各有一班大船靠岸，所以人數有兩座山。其中 96 次是訓練集。下面的樹一樣只准問一個問題，學習率 0.3：' },
        { type: 'example', id: 'ml13-x-curve' },
        { type: 'p', text: '第 0 輪是一條水平線，每個時刻都猜 36.65 人。一個樹樁只能畫出一階樓梯，怎麼看都不像兩座山。慢慢把「做完幾輪」拉到 40，兩座山就一階一階堆出來了，訓練集的 MSE 一路往下：' },
        { type: 'table', head: ['做完幾輪', '0', '1', '5', '10', '20', '40'], rows: [['訓練集的 MSE', '121.77', '112.38', '88.24', '70.12', '48.36', '29.12']] },
        { type: 'p', text: '樹樁這種自己只比「全部猜平均」好一點的模型，叫弱學習器（weak learner）。boosting 的重點正是用弱學習器：每一棵只補一點點，補錯了也錯不多，後面還有樹可以修回來。如果開頭就用一棵很強的樹，第一輪就把訓練集背完了，後面的樹沒有東西可補，也沒有機會修正。實務上每棵樹的深度多半只有幾層，比森林裡的樹矮得多。' },
        { type: 'p', text: '知道原理之後，自己寫只要二十幾行。下面的 Python 範例自己產生 150 筆人數（和瀏覽器互動不是同一份資料），`boost` 負責訓練、`predict` 負責預測，再和 scikit-learn 的 `GradientBoostingRegressor` 對照：' },
        { type: 'example', id: 'ml13-e-own' },
        { type: 'p', text: '前兩行一模一樣，表示 scikit-learn 做的就是這件事。後兩行是故意做錯的：忘了加平均，每一個預測都剛好少了 37.11；忘了乘學習率，答案衝到 151 人，還有負的人數。' },
        { type: 'callout', tone: 'warning', title: '預測時漏掉一塊', text: '預測 ＝ 起點的平均 ＋ 學習率 × 第一棵 ＋ 學習率 × 第二棵 ＋ …，三樣東西缺一不可。樹學的是「還差多少」，單獨拿一棵樹的答案出來沒有意義；學習率也不是訓練時用完就丟的東西，預測時要乘同一個。' },
      ],
    },
    {
      id: 'ml13-rate', title: '學習率：每一輪要補多少',
      blocks: [
        { type: 'p', text: '回到「160 次清點：樹樁接力」，按「恢復預設設定」，把「做完幾輪」拉到 40，再切換「學習率」。樹的深度都是 1：' },
        { type: 'table', head: ['學習率', '0.01', '0.03', '0.1', '0.3', '1'], rows: [['40 輪之後，訓練集的 MSE', '110.13', '94.74', '64.33', '29.12', '15.02']] },
        { type: 'p', text: '學習率 0.01 走了 40 輪，幾乎還停在原地；學習率 1 已經貼近資料。學習率小，就需要更多輪才走得到同一個地方，所以學習率與輪數（也就是樹的數量）要一起看：一個調小，另一個通常就要調大。' },
        { type: 'p', text: '那為什麼不乾脆用 1？因為每一棵樹看到的殘差，有一部分是規律，有一部分只是雜訊：那天剛好下雨、剛好有旅行團。一次補足，就是把雜訊也照單全收。一次只補一點點，規律會在很多棵樹裡重複出現，慢慢累積起來；雜訊東一點西一點，比較不會被整個抄進去。' },
        { type: 'p', text: '看一個極端的例子：「學習率」選 1，「每棵樹的最大深度」拉到 6。第一棵樹就有 40 片葉子，96 列訓練資料平均一片葉子只有兩三列。做完 1 輪，訓練集的 MSE 就是 9.37；做完 3 輪是 5.99，之後幾乎不動了。看上圖，線已經跟著圓點上上下下，這是把訓練集背起來，不是學會了規律。（MSE 沒有到 0，是因為有些時刻清點了不只一次，人數卻不一樣，同一個時刻只能有一個答案。）' },
        { type: 'callout', tone: 'note', title: '為什麼叫「梯度」提升', text: '學過 ML05 的人會覺得眼熟：梯度下降是看哪個方向下坡，往那邊走一步，學習率決定步伐。這裡也是。用 MSE 衡量時，要讓誤差下降，每一個預測該移動的方向剛好就是它的殘差：猜太少就往上，猜太多就往下。梯度下降移動的是模型的係數，梯度提升移動的是預測本身，每一步是一棵樹。沒學過 ML05 也不影響後面的內容。' },
        { type: 'callout', tone: 'warning', title: '把學習率調小，卻忘了加輪數', text: '「聽說學習率小一點比較準」，於是從 0.1 改成 0.01，輪數還是 100，結果訓練和驗證的誤差都變得很大。這不是小學習率不好，是還沒走到就停了，也就是欠擬合：連訓練集都沒學好。學習率除以 10，輪數大約要乘以 10。' },
      ],
    },
    {
      id: 'ml13-stop', title: '輪數：驗證誤差先降後升，該停就停',
      blocks: [
        { type: 'p', text: '訓練集的誤差幾乎每一輪都會降，所以不能拿它決定要幾輪，要看沒拿來訓練的資料。下面同樣是 160 次清點，這次把三份都畫出來：訓練集 96 列、驗證集 32 列、測試集 32 列。驗證集用來選設定，測試集最後只看一次（ML04）。一開始是學習率 0.1、深度 3：' },
        { type: 'example', id: 'ml13-x-rounds' },
        { type: 'p', text: '先把「總共幾輪」拉到 200，再移動「停在第幾輪」，看圖下面那行文字：' },
        { type: 'table', head: ['停在第幾輪', '訓練集的 MSE', '驗證集的 MSE', '發生什麼事'], rows: [
          ['0', '121.77', '149.58', '只猜平均'],
          ['10', '37.16', '49.45', '欠擬合：兩個都還高，都還在降'],
          ['41', '13.26', '22.33', '驗證集最低，停在這裡'],
          ['100', '7.5', '32.72', '過擬合：訓練集還在進步，驗證集變差了'],
          ['200', '6.16', '41.72', '背得更熟，猜得更差'],
        ] },
        { type: 'p', text: '前段的樹在補規律，所以兩條線一起降；規律補完之後，殘差裡只剩雜訊，後面的樹還是會認真地去補，於是訓練集繼續降，驗證集卻往上走，這就是過擬合：把訓練集的巧合也背起來，換一批資料就不準。把「切分的亂數種子」從 1 試到 20，每一次第 200 輪的驗證 MSE 都比最低點高（平均是 41.5 對 30.0），只是最低點的位置不同，從第 24 輪到第 76 輪都有。' },
        { type: 'p', text: '在驗證集最低的地方停下來，叫 early stopping（提早停止）。實際訓練時不知道後面還會不會更低，所以會設一個耐心（patience）：連續幾輪沒有破紀錄，就停。耐心太小會停太早：這份資料第 35 輪的驗證 MSE 是 22.82，第 36 輪變成 22.89，耐心 1 就在這裡停了，錯過第 41 輪的 22.33。耐心 10，會一直做到第 51 輪，確定連續 10 輪沒有破紀錄，再回頭用第 41 輪。' },
        { type: 'p', text: '再來比設定。每一種都讓驗證集挑它自己最好的那一輪：' },
        { type: 'table', head: ['設定', '驗證集最低在第幾輪', '最低的驗證 MSE', '第 200 輪的驗證 MSE'], rows: [
          ['學習率 0.03，深度 3', '122', '22.86', '26.7'],
          ['學習率 0.1，深度 3', '41', '22.33', '41.72'],
          ['學習率 0.3，深度 3', '10', '24.26', '45.82'],
          ['學習率 1，深度 3', '4', '26.95', '45.89'],
          ['學習率 0.1，深度 1', '200，還在降', '29.62', '29.62'],
          ['學習率 0.1，深度 2', '66', '21.63', '34.29'],
          ['學習率 0.1，深度 6', '25', '38.63', '45.86'],
        ] },
        { type: 'list', items: [
          '學習率 0.03、0.1、0.3 的最低點差不多（種子 1 到 20 平均都在 30 左右），差別在要幾輪：平均大約是 153、47、13 輪。學習率 1 平均只要 3 輪，但最低點平均是 33.3，比較差。',
          '學習率小，停錯幾輪也沒關係：0.03 做滿 200 輪，驗證 MSE 只從 22.86 升到 26.7；0.1 已經變成 41.72。',
          '樹太深不好：深度 6 的最低點平均是 36.5，深度 2、3 是 29.3 與 30.0。深度 1 走得慢，多半到第 200 輪前後還在降，最低點平均是 34.2。',
        ] },
        { type: 'p', text: '七種設定裡，驗證 MSE 最低的是「學習率 0.1、深度 2、停在第 66 輪」。決定之後，才看一次測試集：27.91；只猜平均的測試 MSE 是 120.94。測試的 27.91 比驗證的 21.63 高，不必意外：我們就是因為 21.63 低才選它的，運氣好的成分也一起選了進來，而且驗證集只有 32 列。（產生這份示意資料時加了標準差 5 人的雜訊，再好的模型，MSE 長期也在 25 上下，低於它就是運氣。）' },
        { type: 'p', text: '下面的 Python 範例把這個流程寫成程式。scikit-learn 的 `staged_predict` 會依序給出「只用前 1 棵、前 2 棵、前 3 棵……」的預測，所以只要訓練一次 400 棵，就能算出每一輪的驗證誤差。' },
        { type: 'example', id: 'ml13-e-stages' },
        { type: 'p', text: '（自己產生的 400 列資料，數字和瀏覽器互動不同，形狀一樣。）學習率 0.02、0.1、0.3 的最低點都在 49 上下，1.0 明顯比較差（59.2）；做滿 400 輪，0.02 幾乎沒變，其他的都壞了很多。注意 `argmin` 從 0 數起：位置 0 是「1 棵樹」，所以輪數要加 1。最後用選出的設定重新訓練，測試 MSE 是 36.4，只猜平均是 152.7。範例設了 `min_samples_leaf=5`，每片葉子至少 5 列，樹就不會為了一兩列特別切一刀。那種刀常常有好幾種切法一樣好，挑中哪一種，要看電腦怎麼捨入最後一位小數；換一台電腦，結果就可能不同。' },
        { type: 'callout', tone: 'warning', title: '看著測試集決定要幾輪', text: '互動的圖上也畫了測試集那條線，是讓你看形狀的。試了 200 個輪數，再挑測試集最低的那一個去報告，等於拿考題練習，分數一定偏好。選輪數、學習率、深度，都只能看驗證集。' },
      ],
    },
    {
      id: 'ml13-compare', title: 'bagging 與 boosting：各治一種病',
      blocks: [
        { type: 'p', text: '森林（bagging）和 boosting 都是把很多棵樹合起來，方向卻相反。先說清楚兩個詞：想像換很多批訓練資料，各訓練一次。偏差（bias）是這些預測平均起來，離真正的答案多遠；變異（variance）是換一批資料，預測會晃動多少。像射飛鏢，偏差是整群鏢偏離靶心，變異是鏢散得很開。' },
        { type: 'list', items: [
          '深的樹：偏差小，變異大。它彎得出任何形狀，但換一批資料就變樣。bagging 讓很多棵深的樹各自作答再平均，晃動互相抵消，降低的是變異。',
          '矮的樹：偏差大。樹樁只能畫一階樓梯，很多個樹樁各自作答再平均，還是畫不出兩座山。boosting 讓後面的樹專門補前面沒猜到的部分，降低的是偏差。',
        ] },
        { type: 'p', text: '這兩個數字算得出來，只要自己造資料，真正的曲線就是已知的。下面的 Python 範例產生 20 批訓練資料，每批 100 筆人數，五種模型各訓練 20 次。這裡的森林是 `RandomForestRegressor`，每棵樹猜一個數字，森林取平均；特徵只有一個，沒得抽，所以就是單純的 bagging。' },
        { type: 'example', id: 'ml13-e-bias' },
        { type: 'p', text: '第一欄是偏差的平方，第二欄是變異。先看樹樁：一個樹樁的偏差平方是 63.6，100 個樹樁接力之後只剩 0.4，偏差幾乎被補光了。再看深樹：一棵深樹的偏差本來就小（0.9），毛病是變異 25.4；100 棵平均之後降到 12.2。最後比 100 與 500 個樹樁：偏差沒有更低，變異卻從 7.2 漲到 10.5，這就是 boosting 輪數太多的過擬合。' },
        { type: 'table', head: ['', 'bagging／隨機森林', 'boosting'], rows: [
          ['樹和樹的關係', '各自獨立，可以同時訓練', '一棵接一棵，後面的要等前面的'],
          ['每一棵樹', '深，自己就不差', '矮，弱學習器'],
          ['每一棵看到的資料', '抽樣得到的列，原本的答案', '同樣的列，答案換成殘差'],
          ['怎麼合起來', '投票或平均', '乘上學習率，加起來'],
          ['主要降低', '變異', '偏差'],
          ['樹的數量太多', '只是變慢，不太會變差', '會過擬合，要用驗證集決定'],
        ] },
        { type: 'p', text: '表格的最後一列最容易出事，值得親眼看一次。下面用 100 筆資料訓練、另外 1000 筆測試，只改樹的數量：' },
        { type: 'example', id: 'ml13-e-more' },
        { type: 'p', text: '森林從 10 棵之後就停在 40 左右，加到 800 棵也沒有變差。boosting（學習率 0.1）1 棵時是 120.8，比森林差很多；50 棵時是 36.8，比森林好；800 棵時變成 59.3，又輸了。兩個教訓：boosting 調得好，常常比森林準一點；調不好，就比森林差。森林則是隨便設都還不錯。' },
        { type: 'callout', tone: 'warning', title: '「樹越多越穩」是森林的經驗，不能帶到 boosting', text: '森林的第 800 棵樹只是多一張票，影響是 800 分之 1。boosting 的第 800 棵樹是在補第 799 輪的殘差，那時候殘差幾乎都是雜訊，它會認真地把雜訊加進預測。所以森林的數量可以「開到電腦受得了為止」，boosting 的輪數一定要用驗證集決定。' },
      ],
    },
    {
      id: 'ml13-practice', title: '實際使用：HistGradientBoosting',
      blocks: [
        { type: 'p', text: '資料有幾萬列時，`GradientBoostingRegressor` 會很慢，因為每一棵樹都要把每個特徵的每個門檻試過一遍。scikit-learn 的 `HistGradientBoostingRegressor`（猜數字）與 `HistGradientBoostingClassifier`（猜類別）想法相同，多了三個方便的地方：' },
        { type: 'list', items: [
          '先分格再找門檻：把每個特徵的值分成最多 255 格，像直方圖（histogram）一樣只數每一格，要試的門檻就少了很多。名稱的 Hist 就是這個意思。',
          '缺值直接收：遇到空格，訓練時會自己學「這一題沒有答案的列該往左還是往右」，不必先補平均。',
          '內建提早停止：設 `early_stopping=True`，它會自己從訓練集切出一份（`validation_fraction`）當驗證集，連續 `n_iter_no_change` 輪沒有進步就停。預設是超過一萬列才開，資料少的時候要自己寫上去。',
        ] },
        { type: 'p', text: '下面的 Python 範例訓練 1500 本二手書的售價：原價、書齡、磨損程度，加一個沒有用的櫃號，其中大約一成的書齡故意留空。沒有標準化，也沒有補缺值：樹只問「有沒有超過門檻」，所以不需要縮放。' },
        { type: 'example', id: 'ml13-e-hist' },
        { type: 'p', text: '只猜平均的 MSE 是 17134，森林 1149，boosting 1114（開根號，大約差 33 元）。最多准它做 1000 輪，它在第 56 輪自己停了（耐心用完就停，不會退回最好的那一輪：多出來的 10 棵也會留著，影響通常很小）。兩個模型差不多：把這個程式的亂數種子換成 1 到 10，boosting 贏 8 次，森林贏 2 次。看到「boosting 比森林準」這種結論，記得問換一份資料還是不是。' },
        { type: 'table', head: ['設定', '先試這個', '什麼時候改'], rows: [
          ['`learning_rate` 學習率', '0.1', '想再準一點，改 0.05 或 0.03，輪數跟著加'],
          ['`max_iter` 最多幾輪', '500 到 1000，開提早停止', '停在上限，表示還沒走完，再加大'],
          ['`max_leaf_nodes` 葉子最多幾片', '31（預設）', '過擬合就減少，例如 15'],
          ['`min_samples_leaf` 葉子最少幾列', '20（預設）', '過擬合就加大；資料只有幾十列時會切不出幾刀，要減少'],
        ] },
        { type: 'p', text: '你還會常常聽到 XGBoost 與 LightGBM。它們是另外的套件，核心想法和本課一樣：一棵一棵的樹補前面的誤差，加上學習率與提早停止，再用各自的方法算得更快、多幾種防止過擬合的設定。本課沒有使用它們；學會本課的設定，看它們的說明文件會很眼熟。' },
        { type: 'p', text: '要猜的是類別時，做法幾乎相同：樹加起來的不是答案，而是一個分數，再用一條 S 形的函數把分數壓成 0 到 1 之間的機率。例如「這本書這週會不會賣掉」，真正的答案是 1（會）或 0（不會），目前的機率是 0.7，殘差就是 1 − 0.7 ＝ 0.3，下一棵樹就把分數往上推一點。' },
        { type: 'p', text: '它也有做不到的事：' },
        { type: 'list', items: [
          '不會往外猜。樹的答案只能是葉子裡的值，冰棒的例子裡，40°C 和 30°C 永遠落在同一片葉子，預測就一樣。沒看過的範圍，它不會知道銷量會再往上或往下。',
          '怕離譜的值。一筆打錯的資料殘差特別大，後面的樹會一直想去補它，所以資料要先檢查（ML04）。',
          '不好解釋。幾百棵樹加起來，沒辦法寫成幾條規則；需要向人說明每一個決定時，一棵矮的決策樹可能更合適。',
        ] },
        { type: 'p', text: '把整課串起來，用梯度提升的順序是：' },
        { type: 'list', ordered: true, items: [
          '切成訓練、驗證、測試三份，先記下「只猜平均」的分數當基準。',
          '再訓練一座隨機森林，幾乎不用調，當第二個基準。',
          '學習率 0.1、矮的樹、輪數給多一點，用驗證集或提早停止決定停在哪一輪。',
          '有時間再調：學習率小一點、輪數多一點；過擬合就讓樹更小。每一次都只看驗證集。',
          '測試集只算一次，和兩個基準並列報告。只贏森林一點點時，想想值不值得多花的功夫。',
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ml13-e-hand', title: '三輪樹樁，和手算對答案', description: '每一輪算殘差、訓練一個樹樁、把它的答案乘 0.5 加進預測。', code: { Python: code`import numpy as np
from sklearn.tree import DecisionTreeRegressor

temp = np.array([[10], [14], [18], [22], [26], [30]])
sold = np.array([10, 12, 20, 36, 34, 32])
rate = 0.5

said = np.full(6, sold.mean())        # round 0: the mean
print("round 0", said.tolist())
for turn in range(1, 4):
    left_over = sold - said           # the residuals
    stump = DecisionTreeRegressor(max_depth=1, random_state=0)
    stump.fit(temp, left_over)
    cut = stump.tree_.threshold[0]
    low, high = stump.predict([[10], [30]])
    said = said + rate * stump.predict(temp)
    mse = ((sold - said) ** 2).mean()
    print(f"round {turn} temp <= {cut:.0f}: {low:.1f} or {high:.1f}")
    print(f"  {said.tolist()} mse {mse:.2f}")` }, output: 'round 0 [24.0, 24.0, 24.0, 24.0, 24.0, 24.0]\nround 1 temp <= 20: -10.0 or 10.0\n  [19.0, 19.0, 19.0, 29.0, 29.0, 29.0] mse 35.67\nround 2 temp <= 16: -8.0 or 4.0\n  [15.0, 15.0, 21.0, 31.0, 31.0, 31.0] mse 11.67\nround 3 temp <= 20: -3.0 or 3.0\n  [13.5, 13.5, 19.5, 32.5, 32.5, 32.5] mse 4.92' },
    { id: 'ml13-e-own', title: '自己寫梯度提升，和 scikit-learn 對照', description: '50 輪、深度 2、學習率 0.1；最後兩行故意漏掉平均與學習率。', code: { Python: code`import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.tree import DecisionTreeRegressor

rng = np.random.default_rng(1)
X = rng.uniform(0, 12, (150, 1))            # hours after opening
curve = 50 - 0.1 * ((X[:, 0] - 6) ** 2 - 16) ** 2
y = np.round(curve + rng.normal(0, 5, 150))     # people

def boost(X, y, rounds, rate, depth):
    start, trees = y.mean(), []
    said = np.full(len(y), start)
    for turn in range(rounds):
        tree = DecisionTreeRegressor(max_depth=depth, random_state=0)
        trees.append(tree.fit(X, y - said))     # the residuals
        said = said + rate * tree.predict(X)
    return start, trees

def predict(start, trees, rate, X):
    return start + rate * sum(tree.predict(X) for tree in trees)

start, trees = boost(X, y, rounds=50, rate=0.1, depth=2)
library = GradientBoostingRegressor(n_estimators=50, max_depth=2,
                                    learning_rate=0.1, random_state=0)
library.fit(X, y)

new = np.array([[2], [6], [10]])
print("ours   ", predict(start, trees, 0.1, new).round(2).tolist())
print("library", library.predict(new).round(2).tolist())
print("no mean", predict(0, trees, 0.1, new).round(2).tolist())
print("no rate", predict(start, trees, 1, new).round(2).tolist())` }, output: 'ours    [48.56, 25.43, 45.4]\nlibrary [48.56, 25.43, 45.4]\nno mean [11.45, -11.68, 8.29]\nno rate [151.57, -79.68, 119.97]' },
    { id: 'ml13-e-stages', title: '用驗證集選學習率與輪數', description: '400 列切成 240、80、80；四種學習率各訓練 400 輪，看驗證 MSE 在第幾輪最低。', code: { Python: code`import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_squared_error as mse
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(22)
n = 400
hour = rng.uniform(0, 12, n)
rain = rng.integers(0, 2, n)                     # 1: it rains
curve = 50 - 0.1 * ((hour - 6) ** 2 - 16) ** 2
y = np.round(curve - 8 * rain + rng.normal(0, 6, n))
X = np.column_stack([hour, rain])
X_rest, X_test, y_rest, y_test = train_test_split(
    X, y, test_size=0.2, random_state=0)
X_train, X_val, y_train, y_val = train_test_split(
    X_rest, y_rest, test_size=0.25, random_state=0)

best = None
print("rate  best round  validation  at round 400")
for rate in [0.02, 0.1, 0.3, 1.0]:
    model = GradientBoostingRegressor(
        n_estimators=400, learning_rate=rate, max_depth=3,
        min_samples_leaf=5, random_state=0)
    model.fit(X_train, y_train)
    errors = [mse(y_val, said) for said in model.staged_predict(X_val)]
    turn = int(np.argmin(errors))          # 0 means one tree
    print(f"{rate:4} {turn + 1:11} {errors[turn]:11.1f}"
          f" {errors[-1]:13.1f}")
    if best is None or errors[turn] < best[0]:
        best = errors[turn], rate, turn + 1

_, rate, rounds = best
final = GradientBoostingRegressor(
    n_estimators=rounds, learning_rate=rate, max_depth=3,
        min_samples_leaf=5, random_state=0)
final.fit(X_train, y_train)
print(f"chosen: rate {rate}, {rounds} rounds")
print(f"test MSE {mse(y_test, final.predict(X_test)):.1f}")
print(f"mean only {mse(y_test, np.full(len(y_test), y_train.mean())):.1f}")` }, output: 'rate  best round  validation  at round 400\n0.02         390        49.2          49.2\n 0.1          75        48.8          57.6\n 0.3          32        50.6          70.6\n 1.0           9        59.2          93.0\nchosen: rate 0.1, 75 rounds\ntest MSE 36.4\nmean only 152.7' },
    { id: 'ml13-e-bias', title: '量出偏差與變異', description: '20 批訓練資料，五種模型；偏差是 20 次的平均離真正曲線多遠，變異是 20 次之間晃多少。', code: { Python: code`import numpy as np
from sklearn.ensemble import (GradientBoostingRegressor,
                              RandomForestRegressor)
from sklearn.tree import DecisionTreeRegressor

def curve(hour):
    return 50 - 0.1 * ((hour - 6) ** 2 - 16) ** 2

def stumps(n):
    return GradientBoostingRegressor(
        n_estimators=n, max_depth=1, learning_rate=0.5, random_state=0)

models = {
    "one stump": DecisionTreeRegressor(max_depth=1, random_state=0),
    "100 stumps, boosted": stumps(100),
    "500 stumps, boosted": stumps(500),
    "one deep tree": DecisionTreeRegressor(random_state=0),
    "100 deep trees, bagged": RandomForestRegressor(
        n_estimators=100, random_state=0)}

new = np.linspace(0.5, 11.5, 50).reshape(-1, 1)
rng = np.random.default_rng(2)
said = {name: [] for name in models}
for batch in range(20):                     # 20 fresh training sets
    hour = rng.uniform(0, 12, 100)
    people = np.round(curve(hour) + rng.normal(0, 5, 100))
    for name, model in models.items():
        model.fit(hour.reshape(-1, 1), people)
        said[name].append(model.predict(new))

print(f"{'model':24}bias^2  variance")
for name, rows in said.items():
    rows = np.array(rows)                   # 20 batches, 50 hours
    bias2 = ((rows.mean(axis=0) - curve(new[:, 0])) ** 2).mean()
    variance = rows.var(axis=0).mean()
    print(f"{name:24}{bias2:6.1f} {variance:9.1f}")` }, output: 'model                   bias^2  variance\none stump                 63.6      11.7\n100 stumps, boosted        0.4       7.2\n500 stumps, boosted        0.4      10.5\none deep tree              0.9      25.4\n100 deep trees, bagged     0.4      12.2' },
    { id: 'ml13-e-more', title: '樹加到 800 棵，會怎麼樣', description: '同一份訓練資料，森林與 boosting 各用 1 到 800 棵樹，看 1000 筆新資料的 MSE。', code: { Python: code`import numpy as np
from sklearn.ensemble import (GradientBoostingRegressor,
                              RandomForestRegressor)
from sklearn.metrics import mean_squared_error as mse

rng = np.random.default_rng(6)
def days(n):
    hour = rng.uniform(0, 12, n)
    curve = 50 - 0.1 * ((hour - 6) ** 2 - 16) ** 2
    people = np.round(curve + rng.normal(0, 5, n))
    return hour.reshape(-1, 1), people

X, y = days(100)
X_test, y_test = days(1000)
print("trees  forest  boosting")
for trees in [1, 10, 50, 200, 800]:
    forest = RandomForestRegressor(n_estimators=trees, random_state=0)
    boosting = GradientBoostingRegressor(
        n_estimators=trees, learning_rate=0.1, random_state=0)
    errors = [mse(y_test, m.fit(X, y).predict(X_test))
              for m in (forest, boosting)]
    print(f"{trees:5} {errors[0]:7.1f} {errors[1]:9.1f}")` }, output: 'trees  forest  boosting\n    1    47.8     120.8\n   10    39.7      58.2\n   50    40.1      36.8\n  200    40.3      51.0\n  800    40.6      59.3' },
    { id: 'ml13-e-hist', title: '用 HistGradientBoosting 猜二手書的售價', description: '1500 本書，一成的書齡留空；和只猜平均、隨機森林比較，並讓它自己決定停在第幾輪。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.ensemble import (HistGradientBoostingRegressor,
                              RandomForestRegressor)
from sklearn.metrics import mean_squared_error as mse
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(5)
n = 1500
books = pd.DataFrame({
    "price": rng.integers(150, 900, n),
    "age": rng.uniform(0, 20, n).round(1),
    "wear": rng.integers(0, 5, n),
    "shelf": rng.integers(1, 40, n)})
keep = 0.8 - 0.06 * books["wear"] - 0.02 * books["age"]
sold = (books["price"] * keep + rng.normal(0, 25, n)).round()
books.loc[rng.random(n) < 0.1, "age"] = np.nan      # unknown age

X_train, X_test, y_train, y_test = train_test_split(
    books, sold, test_size=0.25, random_state=0)
forest = RandomForestRegressor(n_estimators=200, random_state=0)
boosting = HistGradientBoostingRegressor(
    max_iter=1000, learning_rate=0.1, early_stopping=True,
    validation_fraction=0.1, n_iter_no_change=10, random_state=0)

guess = np.full(len(y_test), y_train.mean())
print(f"mean only {mse(y_test, guess):8.0f}")
for name, model in [("forest", forest), ("boosting", boosting)]:
    model.fit(X_train, y_train)
    print(f"{name:9} {mse(y_test, model.predict(X_test)):8.0f}")
print("rounds used:", boosting.n_iter_, "of", boosting.max_iter)` }, output: 'mean only    17134\nforest        1149\nboosting      1114\nrounds used: 56 of 1000' },
  ],
  ml: {
    datasets: [ice, crowd],
    explorers: [
      {
        type: 'ensemble', id: 'ml13-x-ice', title: '六天的冰棒，一輪一輪補', dataset: 'ml13-ice', views: ['residuals', 'table'],
        description: '拉動「做完幾輪」，看預測（上圖的線）怎麼靠近資料、殘差（下圖的方塊）怎麼靠近 0。',
        ensemble: hand(0.5),
      },
      {
        type: 'ensemble', id: 'ml13-x-curve', title: '160 次清點：樹樁接力', dataset: 'ml13-crowd', views: ['residuals', 'table'],
        description: '先把「做完幾輪」從 0 拉到 40；再改「學習率」與「每棵樹的最大深度」，看線是慢慢靠近，還是跟著每一個點跑。',
        ensemble: counted(0.3, 1, 40),
      },
      {
        type: 'ensemble', id: 'ml13-x-rounds', title: '該停在第幾輪', dataset: 'ml13-crowd', views: ['rounds', 'table'],
        description: '三條線是訓練集、驗證集、測試集的誤差。找出驗證集最低的那一輪，再改「學習率」與「每棵樹的最大深度」。',
        ensemble: counted(0.1, 3, 100),
      },
    ],
    exercises: [
      {
        id: 'ml13-m-hand', kind: 'table', title: '換一個學習率，再手算一次',
        statement: '用「六天的冰棒，一輪一輪補」，先按「恢復預設設定」。前三格：把「學習率」改成 1，先用紙筆算兩輪，再拉「做完幾輪」、展開「每一列的殘差」對答案。第四格：把「學習率」改回 0.5，做完 3 輪。容許誤差：預測 0.05，MSE 0.01。',
        blanks: [
          { id: 'one', label: '學習率 1，做完 1 輪：26°C 的預測', query: { of: 'boosting-prediction', dataset: 'ml13-ice', boosting: hand(1), rounds: 1, at: { temp: 26 } }, answer: 34, tolerance: 0.05 },
          { id: 'two', label: '學習率 1，做完 2 輪：18°C 的預測', query: { of: 'boosting-prediction', dataset: 'ml13-ice', boosting: hand(1), rounds: 2, at: { temp: 18 } }, answer: 15.5, tolerance: 0.05 },
          { id: 'mse', label: '學習率 1，做完 2 輪：訓練集的 MSE', query: { of: 'boosting-error', dataset: 'ml13-ice', boosting: hand(1), rounds: 2, part: 'train' }, answer: 6.17, tolerance: 0.01 },
          { id: 'half', label: '學習率 0.5，做完 3 輪：30°C 的預測', query: { of: 'boosting-prediction', dataset: 'ml13-ice', boosting: hand(0.5), rounds: 3, at: { temp: 30 } }, answer: 32.5, tolerance: 0.05 },
        ],
        hints: ['第一棵樹和課文的相同（≤ 20 就 −10，不然 ＋10），學習率 1 就是整個加進去。', '學習率 1 做完 1 輪，六天的殘差是 −4、−2、6、2、0、−2；第二棵樹切在 16，兩邊各取平均。', '課文的表格停在第 2 輪：30°C 是 31 支，殘差 1。第 3 輪切在 20，右邊三天的殘差是 5、3、1。'],
        explanation: '學習率 1：第 1 輪後是 14 與 34。殘差 −4、−2 的平均是 −3，6、2、0、−2 的平均是 1.5，所以 18°C 是 14 ＋ 1.5 ＝ 15.5。此時的殘差是 −1、1、4.5、0.5、−1.5、−3.5，平方和 37，除以 6 大約 6.17。學習率 0.5 的第 3 輪：右邊的平均是 3，補一半，31 ＋ 1.5 ＝ 32.5。學習率 1 兩輪就把訓練 MSE 降到 6.17，比 0.5 的 11.67 低，但訓練集低不代表比較準，下一題會看到。',
        mistakes: [
          { answer: { one: '29', two: '21', mse: '11.67', half: '32.5' }, why: '沒有把學習率改成 1，抄了課文 0.5 的數字。' },
          { answer: { one: '34', two: '15.5', mse: '6.17', half: '34' }, why: '第 3 輪忘了乘學習率，把 3 整個加進去。' },
          { answer: { one: '10', two: '1.5', mse: '6.17', half: '32.5' }, why: '只寫了那一棵樹的答案，忘了它要加在前面的預測上。' },
        ],
      },
      {
        id: 'ml13-m-rate', kind: 'table', title: '換一種切分，重新選學習率與輪數',
        statement: '用「該停在第幾輪」，先按「恢復預設設定」。把「切分的亂數種子」改成 9，「總共幾輪」拉到 200，深度維持 3。前四格：每一種學習率，驗證集的誤差在第幾輪最小（圖下方的文字會說）。接著挑出驗證 MSE 的最低點最低的那一種學習率，填後兩格。「停在第幾輪」可以用鍵盤的方向鍵一格一格調。MSE 容許誤差 0.02。',
        blanks: [
          { id: 'slow', label: '學習率 0.03：第幾輪', query: { of: 'best-round', dataset: 'ml13-crowd', boosting: counted(0.03, 3, 200, 9), part: 'validation' }, answer: 150 },
          { id: 'middle', label: '學習率 0.1：第幾輪', query: { of: 'best-round', dataset: 'ml13-crowd', boosting: counted(0.1, 3, 200, 9), part: 'validation' }, answer: 54 },
          { id: 'fast', label: '學習率 0.3：第幾輪', query: { of: 'best-round', dataset: 'ml13-crowd', boosting: counted(0.3, 3, 200, 9), part: 'validation' }, answer: 11 },
          { id: 'full', label: '學習率 1：第幾輪', query: { of: 'best-round', dataset: 'ml13-crowd', boosting: counted(1, 3, 200, 9), part: 'validation' }, answer: 2 },
          { id: 'test', label: '選出的學習率，停在它最好的那一輪：測試集的 MSE', query: { of: 'boosting-error', dataset: 'ml13-crowd', boosting: counted(0.3, 3, 200, 9), rounds: 11, part: 'test' }, answer: 26.87, tolerance: 0.02 },
          { id: 'late', label: '選出的學習率，做滿 200 輪：驗證集的 MSE', query: { of: 'boosting-error', dataset: 'ml13-crowd', boosting: counted(0.3, 3, 200, 9), rounds: 200, part: 'validation' }, answer: 35.87, tolerance: 0.02 },
        ],
        hints: ['文字會寫「驗證集的誤差在第 … 輪最小，是 …」。四種學習率最後的那個數字大約是 24.68、24.6、23.83、25.52。', '選學習率只看驗證集，就算另一種學習率的測試 MSE 比較低也不能換。'],
        explanation: '學習率越大，越早到最低點：150、54、11、2 輪。驗證 MSE 最低的是 0.3（第 11 輪，23.83），測試 MSE 是 26.87；做滿 200 輪，驗證 MSE 會升到 35.87。學習率 1 在第 2 輪的測試 MSE 是 24.53，比較低，但那是事後才看到的，不能拿來選。前三種的驗證 MSE 相差不到 1，換一個種子，贏家就可能換人。',
        mistakes: [
          { answer: { slow: '150', middle: '54', fast: '11', full: '2', test: '24.53', late: '35.95' }, why: '看到學習率 1 的測試 MSE 比較低就改選它，等於用測試集選設定。' },
          { answer: { slow: '100', middle: '54', fast: '11', full: '2', test: '26.87', late: '35.09' }, why: '「總共幾輪」還停在 100，沒有拉到 200。' },
          { answer: { slow: '122', middle: '41', fast: '10', full: '4', test: '28.07', late: '41.72' }, why: '種子還是 7，沒有改成 9。' },
        ],
      },
      {
        id: 'ml13-m-who', kind: 'classify', title: 'bagging 還是 boosting？',
        statement: '每一句話說的是隨機森林（bagging）、梯度提升（boosting），還是兩者都是？依本課的做法判斷。',
        categories: ['隨機森林（bagging）', '梯度提升（boosting）', '兩者都是'],
        items: [
          { id: 'ml13-w-parallel', text: '有十台電腦，就可以同時訓練十棵樹，順序無所謂', answer: 0, why: 'bagging 的樹各自獨立；boosting 的每一棵要等前面的殘差算出來。' },
          { id: 'ml13-w-after', text: '第 50 棵樹長什麼樣子，要看前 49 棵猜得怎麼樣', answer: 1, why: 'boosting 的第 50 棵學的是前 49 輪之後剩下的殘差。' },
          { id: 'ml13-w-scale', text: '氣溫用攝氏或華氏記錄，準確的程度都一樣，不必先標準化', answer: 2, why: '兩者都是由樹組成，樹只比大小，換單位不影響誰大誰小。' },
          { id: 'ml13-w-weak', text: '每一棵只准問一兩個問題，靠很多棵接力把偏差補掉', answer: 1, why: '用弱學習器降低偏差，是 boosting。' },
          { id: 'ml13-w-deep', text: '每一棵都長得很深，再靠平均或投票抵消晃動', answer: 0, why: '深樹的變異大，bagging 用平均來降低變異。' },
          { id: 'ml13-w-stop', text: '樹加到一千棵，驗證誤差可能比一百棵時高很多', answer: 1, why: 'boosting 的輪數太多會去補雜訊；森林只是多一些票。' },
          { id: 'ml13-w-many', text: '比一棵樹難寫成幾條看得懂的規則', answer: 2, why: '幾百棵樹合起來，不管是投票還是相加，都沒辦法寫成一張簡單的規則表。' },
        ],
        hints: ['先問：後面的樹需不需要等前面的樹？', '再問：每一棵是深的還是矮的？深的要治變異，矮的要治偏差。'],
        explanation: 'bagging 是一群人各自作答再投票：獨立、深樹、降變異、多了不怕。boosting 是一群人接力：有先後、矮樹、降偏差、太多會過擬合。兩者都由樹組成，所以樹的好處（不必縮放）與很多棵樹的代價（不好解釋）是共通的。',
        mistakes: [
          { answer: { 'ml13-w-parallel': '1', 'ml13-w-after': '0', 'ml13-w-scale': '2', 'ml13-w-weak': '0', 'ml13-w-deep': '1', 'ml13-w-stop': '0', 'ml13-w-many': '2' }, why: '把兩種方法整個記反了。' },
          { answer: { 'ml13-w-parallel': '0', 'ml13-w-after': '1', 'ml13-w-scale': '2', 'ml13-w-weak': '1', 'ml13-w-deep': '0', 'ml13-w-stop': '2', 'ml13-w-many': '1' }, why: '以為樹太多時森林也一樣會過擬合，又以為只有 boosting 不好解釋。' },
        ],
      },
      {
        id: 'ml13-m-fix', kind: 'classify', title: '看紀錄，下診斷',
        statement: '下面是店長訓練梯度提升的紀錄，數字都是 MSE，只猜平均是 120。每一項最該做的是什麼？',
        categories: ['欠擬合：加輪數，或加大學習率', '過擬合：減少輪數，或讓樹更矮、學習率更小', '分數不能信：換一個方式評估'],
        items: [
          { id: 'ml13-f-slow', text: '學習率 0.01、100 輪：訓練 72、驗證 75，兩條線都還在往下', answer: 0, why: '連訓練集都還差得遠，而且還在進步，只是還沒走到。' },
          { id: 'ml13-f-late', text: '學習率 0.1、400 輪：訓練 4、驗證 48；第 60 輪時驗證是 27', answer: 1, why: '第 60 輪之後，訓練集越來越好，驗證集越來越差。' },
          { id: 'ml13-f-peek', text: '試了 300 種輪數，挑測試集 MSE 最低的那一種，對外報告那個數字', answer: 2, why: '用測試集選輪數，測試集就變成練習題了；要用驗證集選，測試集只看一次。' },
          { id: 'ml13-f-deep', text: '學習率 1、深度 8，只做 1 輪：訓練 6、驗證 45', answer: 1, why: '一輪就背完訓練集，是樹太深、一次補太多；訓練和驗證差很多就是過擬合。' },
          { id: 'ml13-f-end', text: '最多 100 輪，驗證集最低的剛好就是第 100 輪', answer: 0, why: '停在上限，表示還沒遇到最低點，後面很可能更低。' },
          { id: 'ml13-f-train', text: '「訓練 MSE 只有 2，模型非常準」，紀錄裡沒有其他數字', answer: 2, why: '訓練集的 MSE 只要一直加輪數就會一直降，看不出對新資料準不準。' },
        ],
        hints: ['先看訓練的分數：還很高，是欠擬合；很低而驗證很高，是過擬合。', '如果根本沒有驗證集的分數，或分數是挑出來的，先別急著調設定。'],
        explanation: '兩個都高、還在降：欠擬合。訓練低、驗證高：過擬合。只有訓練的分數，或分數是從測試集挑出來的：先把評估的方式改對，不然調什麼都看不出好壞。',
        mistakes: [
          { answer: { 'ml13-f-slow': '1', 'ml13-f-late': '0', 'ml13-f-peek': '2', 'ml13-f-deep': '0', 'ml13-f-end': '1', 'ml13-f-train': '2' }, why: '把欠擬合和過擬合的處理方式記反了。' },
          { answer: { 'ml13-f-slow': '0', 'ml13-f-late': '1', 'ml13-f-peek': '1', 'ml13-f-deep': '0', 'ml13-f-end': '0', 'ml13-f-train': '1' }, why: '看到「只做 1 輪」就以為欠擬合，也沒有發現兩個評估的問題。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml13-x-boost', title: '自己寫梯度提升',
      statement: '讀入學習率、輪數、一個新的 x 與一份訓練資料，用樹樁做梯度提升，印出每一輪的門檻與訓練集的 MSE，最後印出新的 x 的預測。樹樁用 `DecisionTreeRegressor(max_depth=1, random_state=0)`，不使用 `GradientBoostingRegressor`。',
      inputFormat: '第一行是學習率與輪數，以空白分隔。第二行是新的 x。接下來是 CSV，欄名是 `x,y`，都是數值。',
      outputFormat: '先印 `start` 與訓練集 y 的平均。每一輪印一行：輪數、冒號、`x <=` 與門檻（小數第一位）、`mse` 與這一輪之後訓練集的 MSE。如果樹樁切不出兩邊（殘差都一樣），印 `輪數: no split` 並停止，不再做後面的輪數。最後印 `predict` 與新的 x 的預測。平均、MSE 與預測印到小數第二位，結果是 0 時印 `0.00`，不印 `-0.00`。學習率不大於 0 或大於 1 時，只印 `rate must be above 0 and at most 1`。',
      constraints: ['1 到 500 列，沒有空格；輪數是 0 到 100 的整數', '最好的門檻不會並列'],
      samples: [
        { kind: 'normal', input: '0.5 3\n24\nx,y\n10,10\n14,12\n18,20\n22,36\n26,34\n30,32\n', output: 'start 24.00\n1: x <= 20.0 mse 35.67\n2: x <= 16.0 mse 11.67\n3: x <= 20.0 mse 4.92\npredict 32.50', note: '第 1 節的六天' },
      ],
      tests: [
        { kind: 'normal', input: '1 2\n24\nx,y\n10,10\n14,12\n18,20\n22,36\n26,34\n30,32\n', output: 'start 24.00\n1: x <= 20.0 mse 10.67\n2: x <= 16.0 mse 6.17\npredict 35.50', note: '學習率 1' },
        { kind: 'normal', input: '0.1 4\n7\nx,y\n9,51\n2,18\n5,30\n7,47\n3,18\n12,40\n8,52\n', output: 'start 36.57\n1: x <= 6.0 mse 155.42\n2: x <= 6.0 mse 130.91\n3: x <= 6.0 mse 111.06\n4: x <= 4.0 mse 94.81\npredict 40.12', note: 'x 沒有照大小排；拿 y 去訓練每一棵樹，或忘了乘學習率，答案都不一樣' },
        { kind: 'edge', input: '0.3 5\n4\nx,y\n1,7\n2,7\n6,7\n', output: 'start 7.00\n1: no split\npredict 7.00', note: 'y 全部一樣，殘差都是 0' },
        { kind: 'edge', input: '1 3\n2\nx,y\n1,4\n3,10\n', output: 'start 7.00\n1: x <= 2.0 mse 0.00\n2: no split\npredict 4.00', note: '一輪就補完；新的 x 剛好等於門檻，算左邊' },
        { kind: 'edge', input: '0.5 2\n100\nx,y\n5,8\n5,12\n9,30\n9,34\n', output: 'start 21.00\n1: x <= 7.0 mse 34.25\n2: x <= 7.0 mse 11.56\npredict 29.25', note: 'x 有重複的值；新的 x 比全部都大' },
        { kind: 'edge', input: '0.2 0\n3\nx,y\n1,4\n3,11\n', output: 'start 7.50\npredict 7.50', note: '0 輪：只猜平均' },
        { kind: 'error', input: '1.5 3\n2\nx,y\n1,4\n3,10\n', output: 'rate must be above 0 and at most 1', note: '學習率太大' },
        { kind: 'error', input: '0 3\n2\nx,y\n1,4\n3,10\n', output: 'rate must be above 0 and at most 1', note: '學習率 0，一步也走不動' },
      ],
      hints: [
        '準備兩個變數：`said` 是訓練集每一列目前的預測（陣列），`answer` 是新的 x 目前的預測，起點都是 y 的平均。',
        '`stump.tree_.node_count` 是 1 時，表示只有一片葉子，沒有切；`stump.tree_.threshold[0]` 是第一個問題的門檻。',
        '格式用 `f"{mse:z.2f}"`，`z` 會把 `-0.00` 印成 `0.00`。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd
from sklearn.tree import DecisionTreeRegressor

rate, rounds = sys.stdin.readline().split()
rate, rounds = float(rate), int(rounds)
new = [[float(sys.stdin.readline())]]
rows = pd.read_csv(sys.stdin)
X, y = rows[["x"]].to_numpy(dtype=float), rows["y"].to_numpy()

if not 0 < rate <= 1:
    print("rate must be above 0 and at most 1")
else:
    said = np.full(len(y), y.mean())      # 訓練集每一列的預測
    answer = y.mean()                     # 新的 x 的預測
    print(f"start {answer:z.2f}")
    for turn in range(1, rounds + 1):
        stump = DecisionTreeRegressor(max_depth=1, random_state=0)
        stump.fit(X, y - said)            # 學的是殘差
        if stump.tree_.node_count == 1:
            print(f"{turn}: no split")
            break
        said = said + rate * stump.predict(X)
        answer = answer + rate * stump.predict(new)[0]
        mse = ((y - said) ** 2).mean()
        cut = stump.tree_.threshold[0]
        print(f"{turn}: x <= {cut:z.1f} mse {mse:z.2f}")
    print(f"predict {answer:z.2f}")` },
      judge: 'none',
    },
    {
      id: 'ml13-x-patience', title: '提早停止：耐心用完了嗎',
      statement: '訓練時每做完一輪，就會算出一個驗證誤差。讀入耐心與每一輪的驗證誤差，模擬提早停止：依序看每一輪，比之前的最低誤差更低（不含相等）才算破紀錄；連續「耐心」輪都沒有破紀錄，就停止訓練，後面的輪數不會發生。',
      inputFormat: '第一行是耐心，一個整數。第二行是第 1 輪、第 2 輪……的驗證誤差，以空白分隔。',
      outputFormat: '第一行印 `trained 輪數 rounds`，輪數是實際訓練了幾輪。第二行印 `best round`、誤差最低的是第幾輪、`error` 與那個誤差（小數第二位），以空白分隔。耐心小於 1 時，只印 `patience must be at least 1`。',
      constraints: ['1 到 1000 個誤差，都大於 0，小數最多兩位', '第 1 輪一定算破紀錄；誤差用完了還沒停，就是全部做完'],
      samples: [
        { kind: 'normal', input: '3\n90.5 61.2 44.8 45.1 44.2 46 47.3 49.9 43.1\n', output: 'trained 8 rounds\nbest round 5 error 44.20', note: '第 6、7、8 輪連續三輪沒有破紀錄，停止；第 9 輪的 43.1 不會發生' },
      ],
      tests: [
        { kind: 'normal', input: '1\n90.5 61.2 44.8 45.1 44.2 46 47.3 49.9 43.1\n', output: 'trained 4 rounds\nbest round 3 error 44.80', note: '耐心 1：一沒進步就停，錯過後面的 44.2' },
        { kind: 'normal', input: '4\n90.5 61.2 44.8 45.1 44.2 46 47.3 49.9 43.1\n', output: 'trained 9 rounds\nbest round 9 error 43.10', note: '耐心 4：第 9 輪又破紀錄，沒有停' },
        { kind: 'edge', input: '2\n50 40 40 40 30\n', output: 'trained 4 rounds\nbest round 2 error 40.00', note: '和紀錄相等不算破紀錄' },
        { kind: 'edge', input: '2\n20 21 22 5\n', output: 'trained 3 rounds\nbest round 1 error 20.00', note: '第 1 輪之後就沒有進步' },
        { kind: 'edge', input: '5\n80 70 60\n', output: 'trained 3 rounds\nbest round 3 error 60.00', note: '輪數比耐心還少，全部做完' },
        { kind: 'edge', input: '2\n33.3\n', output: 'trained 1 rounds\nbest round 1 error 33.30', note: '只有一輪' },
        { kind: 'error', input: '0\n20 19\n', output: 'patience must be at least 1', note: '耐心 0，連一輪都等不了' },
      ],
      hints: [
        '記住「最低的是第幾輪」就夠了：現在的輪數減掉它，就是連續幾輪沒有破紀錄。',
        '停止之後不能再看後面的誤差，不然就等於沒有停。',
        '答案是最低的那一輪，不是停下來的那一輪。',
      ],
      solution: { Python: code`import sys

patience = int(sys.stdin.readline())
errors = [float(e) for e in sys.stdin.readline().split()]

if patience < 1:
    print("patience must be at least 1")
else:
    best = 0                       # 誤差最低的一輪，從 0 數
    turn = 0
    for turn in range(1, len(errors)):
        if errors[turn] < errors[best]:
            best = turn
        elif turn - best == patience:
            break
    print(f"trained {turn + 1} rounds")
    print(f"best round {best + 1} error {errors[best]:.2f}")` },
      judge: 'none',
    },
    {
      id: 'ml13-x-choose', title: '用驗證集選輪數，測試集只看一次',
      statement: '讀入最多幾輪、學習率與一份切好的 CSV，用開店後的時間與有沒有下雨猜店裡的人數。只用訓練集訓練一個 `GradientBoostingRegressor`，設 `max_depth=2, random_state=0`，用驗證集的 MSE 選出最好的輪數，再報告那一輪的測試 MSE，以及「只猜訓練集平均」的測試 MSE。',
      inputFormat: '第一行是最多幾輪與學習率，以空白分隔。接下來是 CSV：欄名是 `part,hour,rain,people`，`part` 是 `train`、`validation` 或 `test`，三者交錯；`rain` 是 0 或 1。',
      outputFormat: '依序印：`best round`、輪數、`validation`、它的驗證 MSE；如果最好的就是最後一輪，加印一行 `still improving`；`test` 與那一輪的測試 MSE；`mean` 與只猜平均的測試 MSE。MSE 都印到小數第二位。三份資料有任何一份沒有列時，只印 `need train, validation and test rows`。',
      constraints: ['最多 500 列，沒有空格；最多 200 輪', '驗證 MSE 並列時，選輪數最少的', '訓練資料照 CSV 的順序，特徵照 `hour`、`rain` 的順序餵給模型；順序不同，遇到一樣好的問題時會選得不同'],
      samples: [
        { kind: 'normal', input: '30 0.2\npart,hour,rain,people\ntest,6,0,28\ntest,3,1,29\nvalidation,8.5,0,38\ntest,7.5,0,29\ntrain,11,0,46\ntrain,0.5,0,24\nvalidation,10,0,59\ntrain,6,1,13\ntrain,5.5,1,27\ntest,6,1,16\ntrain,1.5,1,41\nvalidation,1,1,42\ntrain,9,0,36\nvalidation,8,0,39\ntrain,5,0,36\nvalidation,6.5,0,21\ntrain,4.5,1,27\ntest,5,1,17\ntest,2.5,1,45\ntrain,10,0,48\ntrain,6.5,1,23\nvalidation,7.5,0,29\n', output: 'best round 23 validation 56.90\ntest 75.02\nmean 114.94', note: '訓練集只有 10 列，所以還很不準，但比只猜平均好' },
      ],
      tests: [
        { kind: 'normal', input: '40 0.3\npart,hour,rain,people\ntrain,9.5,1,41\ntrain,10,1,38\ntrain,6,1,6\ntest,3.5,0,39\ntrain,0.5,0,28\ntest,4.5,1,28\ntrain,5,0,22\ntrain,0.5,0,33\nvalidation,0.5,1,16\ntrain,12,0,8\nvalidation,8,1,23\ntrain,3,0,52\ntrain,5,0,30\ntest,11.5,1,34\ntrain,11,0,45\nvalidation,10,0,54\ntrain,4.5,0,35\nvalidation,6,0,21\ntrain,8,0,35\nvalidation,0.5,1,28\ntrain,6.5,1,15\ntest,3.5,0,41\ntrain,10.5,0,48\ntrain,1,1,37\ntrain,8,1,26\nvalidation,10.5,0,47\ntrain,2.5,0,50\ntest,10.5,0,49\ntest,10.5,0,44\ntrain,0,1,6\n', output: 'best round 18 validation 52.20\ntest 50.87\nmean 115.25', note: '看測試集選會選到第 6 輪，看訓練集選會選到第 40 輪' },
        { kind: 'normal', input: '40 0.3\npart,hour,rain,people\ntrain,4,1,21\ntest,5,1,18\ntrain,7,1,24\nvalidation,6,1,22\ntest,7,1,13\ntest,7,0,15\ntrain,10.5,0,51\nvalidation,1,1,42\ntrain,9,0,42\ntrain,10,0,51\ntrain,8.5,0,41\ntrain,5,1,9\ntrain,11.5,1,8\ntrain,0.5,0,29\nvalidation,9.5,0,51\ntrain,7,0,20\ntrain,0.5,0,28\nvalidation,4,0,32\ntrain,4.5,0,26\ntest,2,1,36\ntest,7.5,1,29\ntrain,5.5,0,25\nvalidation,8.5,1,31\ntrain,4.5,0,29\nvalidation,0.5,0,32\ntrain,8.5,0,38\ntrain,9,1,38\ntrain,1,1,30\ntrain,5.5,1,19\ntest,5.5,1,16\n', output: 'best round 25 validation 51.77\ntest 54.18\nmean 138.08', note: '輪數少算一輪（忘了從 0 數）就會不同' },
        { kind: 'edge', input: '5 0.1\npart,hour,rain,people\ntrain,5.5,1,20\ntrain,7,1,16\nvalidation,11,1,42\nvalidation,3,0,54\ntrain,7,0,23\ntest,4.5,1,22\nvalidation,9,1,38\ntest,6.5,0,22\ntest,2.5,0,50\ntest,6,0,19\ntrain,3,0,48\ntrain,0.5,0,28\ntrain,1.5,0,48\ntrain,4,0,38\ntrain,0,0,15\ntrain,9.5,1,36\ntest,9.5,0,53\nvalidation,0,1,6\ntest,6.5,1,17\nvalidation,5,1,27\nvalidation,5,1,16\ntrain,1,0,39\n', output: 'best round 5 validation 167.95\nstill improving\ntest 174.42\nmean 224.61', note: '只准 5 輪、學習率又小：還沒走到' },
        { kind: 'error', input: '10 0.1\npart,hour,rain,people\ntrain,3,0,48\ntrain,6,1,13\nvalidation,9,0,40\n', output: 'need train, validation and test rows', note: '沒有測試集' },
      ],
      hints: [
        '`model.staged_predict(X)` 依序給出用前 1 棵、前 2 棵……的預測，放進串列就能一輪一輪算 MSE。',
        '`int(np.argmin(errors))` 是最小值的位置，從 0 數，並列時給最前面的；輪數要加 1。',
        '測試集的預測，從 `list(model.staged_predict(test[features]))` 取同一個位置，不是直接用 `model.predict`，那會用上全部的輪數。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor

rounds, rate = sys.stdin.readline().split()
days = pd.read_csv(sys.stdin)
features = ["hour", "rain"]
train, validation, test = [days[days["part"] == part]
                           for part in ["train", "validation", "test"]]

def mse(truth, said):
    return ((truth.to_numpy() - said) ** 2).mean()

if min(len(train), len(validation), len(test)) == 0:
    print("need train, validation and test rows")
else:
    model = GradientBoostingRegressor(
        n_estimators=int(rounds), learning_rate=float(rate),
        max_depth=2, random_state=0)
    model.fit(train[features], train["people"])
    errors = [mse(validation["people"], said)
              for said in model.staged_predict(validation[features])]
    best = int(np.argmin(errors))         # 從 0 數：0 是 1 棵樹
    print(f"best round {best + 1} validation {errors[best]:.2f}")
    if best + 1 == len(errors):
        print("still improving")
    stages = list(model.staged_predict(test[features]))
    print(f"test {mse(test['people'], stages[best]):.2f}")
    print(f"mean {mse(test['people'], train['people'].mean()):.2f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml13-q-step', prompt: '某一天真正賣出 30 支冰棒，目前的預測是 22 支。下一棵樹對這一天的答案是 ＋6，學習率 0.5。做完這一輪，預測與殘差各是多少？',
      options: ['預測 28，殘差 2', '預測 25，殘差 5', '預測 25，殘差 −5', '預測 14，殘差 16'],
      answer: 1, explanation: '新的預測 ＝ 22 ＋ 0.5 × 6 ＝ 25，殘差 ＝ 真正 − 預測 ＝ 30 − 25 ＝ 5。28 是忘了乘學習率；殘差 −5 是減反了，猜太少時殘差是正的；14 是把學習率乘到整個預測上（0.5 × 28），學習率只乘這一棵樹的答案。',
    },
    {
      id: 'ml13-q-bug', prompt: '同事想用梯度提升猜冰棒的銷量 `y`，寫了下面這段。三輪之後，`said` 會怎麼樣？',
      code: { language: 'Python', text: 'said = np.full(len(y), y.mean())\nfor turn in range(3):\n    tree = DecisionTreeRegressor(max_depth=1, random_state=0)\n    tree.fit(X, y)\n    said = said + 0.5 * tree.predict(X)' },
      options: ['三棵樹一模一樣，預測越加越大，遠超過真正的銷量', '和正確的寫法結果一樣，只是收斂得比較慢', '三棵樹各學到不同的規律，因為每一輪都重新建立樹', '出現錯誤，因為同一個變數 `tree` 被重複指定'],
      answer: 0, explanation: '`tree.fit(X, y)` 每一輪都學原本的銷量，資料與 `random_state` 都一樣，樹也就一樣，每一輪再加上樹的答案的一半，越加越多。應該改成 `tree.fit(X, y - said)`，學目前的殘差。重新建立樹不會讓它學到別的東西；重複指定變數在 Python 裡沒有問題。',
    },
    {
      id: 'ml13-q-argmin', prompt: '`errors` 依序是用前 1、2、3、4 棵樹的驗證 MSE。要用最好的輪數重新訓練，`n_estimators` 應該填多少？',
      code: { language: 'Python', text: 'errors = [30.0, 24.0, 21.0, 22.0]\nturn = int(np.argmin(errors))\nprint(turn)' },
      options: ['1', '2', '3', '4'],
      answer: 2, explanation: '最小的 21.0 在位置 2（從 0 數），它是用前 3 棵樹算的，所以 `n_estimators` 填 `turn + 1`，也就是 3。直接填印出來的 2，會少一棵樹，驗證 MSE 是 24.0。4 是把全部的樹都用上，已經過了最低點；1 是誤差最大的。',
    },
    {
      id: 'ml13-q-slow', prompt: '把學習率從 0.1 改成 0.01，輪數維持 100。訓練 MSE 是 39、驗證 MSE 是 51，兩條線到最後都還在往下。原本 0.1 最好的驗證 MSE 是 22。最合理的下一步是什麼？',
      options: ['這是過擬合，把輪數減少到 50', '這是過擬合，把每一棵樹改得更矮', '小學習率不適合這份資料，以後都用 1', '這是欠擬合，把輪數大幅增加，再看驗證集'],
      answer: 3, explanation: '訓練 MSE 也很高，而且還在降，表示還沒走到，是欠擬合。學習率變成十分之一，輪數大約要變成十倍。過擬合的樣子是訓練很低、驗證變高，這裡不是，減少輪數或把樹改矮只會更差。0.01 並沒有比較差，只是需要更多輪；學習率 1 反而容易連雜訊一起學。',
    },
    {
      id: 'ml13-q-report', prompt: '同一個模型停在不同輪數的 MSE（訓練／驗證／測試）：20 輪 40／52／47；60 輪 25／38／41；150 輪 14／44／39；400 輪 3／61／58。應該停在第幾輪，對外報告多少？',
      options: ['400 輪，報告 3', '150 輪，報告 39', '60 輪，報告 38', '60 輪，報告 41'],
      answer: 3, explanation: '選輪數看驗證集：60 輪的 38 最低。選定之後，報告它的測試 MSE 41。400 輪的 3 是訓練集的分數，背得最熟而已。150 輪的測試分數比較低，但因為它低而選它，就是用測試集選設定。38 是拿來選輪數的分數，帶著運氣，偏樂觀。',
    },
    {
      id: 'ml13-q-which', prompt: '兩個模型各用 30 批資料訓練。甲：30 次的預測差很多，但平均起來很接近真正的值。乙：30 次的預測都差不多，但都離真正的值很遠。想用很多棵同類的樹來改善，該用什麼方法？',
      options: ['甲用 boosting，乙用 bagging', '甲、乙都用 bagging，因為平均之後都會更準', '甲用 bagging，乙用 boosting', '甲、乙都用 boosting，因為它每一輪都會降低誤差'],
      answer: 2, explanation: '甲是變異大、偏差小（像深樹），很多棵平均可以抵消晃動，用 bagging。乙是偏差大、變異小（像樹樁），30 個一樣偏的答案平均起來還是偏，要靠 boosting 一棵一棵補上差的部分。甲用 boosting 沒有對症：深樹第一輪就幾乎背完訓練集，後面沒有東西可以補，每一輪降低的也只是訓練集的誤差。',
    },
    {
      id: 'ml13-q-more', prompt: '店長把隨機森林與梯度提升（學習率 0.1）都從 100 棵樹加到 2000 棵，其他設定不變，資料只有幾百列。最可能發生什麼事？',
      options: ['森林大致不變；梯度提升的驗證誤差很可能變高', '兩個都更準，樹越多越好', '兩個都過擬合，樹太多一定會過擬合', '森林過擬合；梯度提升因為學習率小，不受影響'],
      answer: 0, explanation: '森林多的樹只是多一些票，平均更穩，不會變差多少，只是慢。梯度提升後面的樹會去補只剩雜訊的殘差，輪數太多就過擬合。「樹越多越好」和「樹太多一定過擬合」都只說對一半，要看是哪一種方法。學習率小只會讓過擬合來得比較晚，不會免疫。',
    },
    {
      id: 'ml13-q-hist', prompt: '`HistGradientBoostingRegressor` 設了 `max_iter=1000`、`early_stopping=True`、`n_iter_no_change=10`，訓練完 `n_iter_` 是 87。這代表什麼？',
      options: ['訓練中途失敗，只完成 87 輪，結果不能用', '從訓練集留出來的那一份資料，連續 10 輪沒有進步，所以在第 87 輪停了', '在測試集上，第 87 輪的誤差最小', '最後 10 輪的測試誤差都一樣，所以停了'],
      answer: 1, explanation: '提早停止會從訓練集再切出一份資料當驗證集，連續 `n_iter_no_change` 輪沒有進步就停，1000 只是上限。提早停是正常的結果，不是失敗。它從頭到尾沒有看過測試集：`fit` 只收到訓練集，測試集的分數要自己在最後算一次。',
    },
  ],
};
