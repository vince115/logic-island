import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { ForestSpec, TreeSpec } from '@/lib/ml/tree';

const code = String.raw;

/**
 * ML12 集成學習：Bagging 與隨機森林 (python-code + decision-tree-explorer, science environment). One made-up table of 港邊書店:
 * 160 mornings of the self-service copier, five readings that each say a little about whether it jams (about 0.8 to 1.2
 * standard deviations apart), so that single trees waver and a vote helps. The explorers' numbers come from
 * src/lib/ml/tree.ts (96 training rows, 64 test rows); what the text says in general was checked over the split seeds
 * 1–20. The programs make their own rows and are run by tests/python-science.test.ts.
 */
const copier: MlDataset = {
  id: 'ml12-copier', title: '影印機的 160 個早上', note: '每一列是一個早上：開門前的五個讀數，以及影印機那天有沒有卡紙；',
  columns: [
    { id: 'state', label: '今天', type: 'category', values: ['正常', '卡紙'] },
    { id: 'damp', label: '濕度', type: 'number', unit: '%' },
    { id: 'noise', label: '噪音', type: 'number', unit: '分貝', decimals: 1 },
    { id: 'heat', label: '溫度', type: 'number', unit: '度', decimals: 1 },
    { id: 'shake', label: '震動', type: 'number', unit: '毫米／秒', decimals: 2 },
    { id: 'pages', label: '昨天張數', type: 'number', unit: '張' },
  ],
  recipe: {
    seed: 6, count: 160,
    columns: {
      state: { kind: 'pick', weights: { 正常: 3, 卡紙: 2 } },
      damp: { kind: 'linear', intercept: 64, terms: { state: { 正常: 0, 卡紙: 9.6 } }, noise: 8, min: 30, max: 99 },
      noise: { kind: 'linear', intercept: 52, terms: { state: { 正常: 0, 卡紙: 4 } }, noise: 4, min: 35 },
      heat: { kind: 'linear', intercept: 41, terms: { state: { 正常: 0, 卡紙: 5 } }, noise: 5, min: 20 },
      shake: { kind: 'linear', intercept: 2, terms: { state: { 正常: 0, 卡紙: 0.54 } }, noise: 0.6, min: 0.2 },
      pages: { kind: 'linear', intercept: 260, terms: { state: { 正常: 0, 卡紙: 72 } }, noise: 90, min: 20 },
    },
  },
};
const readings = ['damp', 'noise', 'heat', 'shake', 'pages'];
const one = (seed = 1): TreeSpec => ({ features: readings, target: 'state', split: { test: 0.4, seed }, criterion: 'gini', maxDepth: 3, minLeaf: 1 });
const wood = (patch: Partial<ForestSpec> = {}, seed = 9): ForestSpec => ({ kind: 'forest', features: readings, target: 'state', split: { test: 0.4, seed }, maxDepth: 8, minLeaf: 1, trees: 25, maxFeatures: 2, seed: 1, ...patch });
/** Bagging: every split may choose from all five readings. */
const bag = (patch: Partial<ForestSpec> = {}) => wood({ trees: 15, maxFeatures: 5, ...patch });
const doubt = { damp: 68, noise: 57, heat: 46, shake: 2.6, pages: 300 };
const close = { damp: 72, noise: 55, heat: 44, shake: 2.4, pages: 300 };

export const ML12: LessonContent = {
  lessonId: 'ML12',
  motivation: '港邊書店門口有一台自助影印機。海風潮濕，紙常常卡住，店長想在開門前就猜到「今天會不會卡紙」，好決定要不要先請人來保養。她照 ML11 的方法長了一棵決策樹，卻發現只要換一批早上來訓練，樹問的第一個問題就變了，同一個早上的答案也跟著變。該相信哪一棵？答案是：種很多棵，讓它們投票。把很多個模型合起來用，叫集成學習（ensemble learning）；本課要做的隨機森林（random forest），是其中最常用的一種。',
  sections: [
    {
      id: 'ml12-waver', title: '一棵樹會搖擺',
      blocks: [
        { type: 'p', text: '店長記了 160 個早上：開門前量到的濕度、噪音、溫度、震動，昨天印了幾張，以及那天影印機是「正常」還是「卡紙」。五個讀數都和卡紙有一點關係，但沒有一個能單獨決定。頁面隨機挑 96 列當訓練集，剩下的 64 列當測試集。' },
        { type: 'p', text: '下面的瀏覽器互動用訓練集長一棵決策樹：每一步問一個「某個讀數 ≤ 多少嗎」，挑分完之後兩邊最純的那一題，這裡最多連問 3 題。請只動一個設定，把「切分的亂數種子」從 1 改成 2、3、4，每次都看最上面的第一個問題。種子決定哪些早上被分到訓練集；任兩個種子的訓練集，平均有六成的早上是相同的。' },
        { type: 'example', id: 'ml12-x-one' },
        { type: 'table', head: ['切分的亂數種子', '第一個問題', '測試集準確率'], rows: [
          ['1', '溫度 ≤ 47.35？', '60.94%'], ['2', '溫度 ≤ 44.55？', '78.13%'], ['3', '噪音 ≤ 56.05？', '71.88%'], ['4', '濕度 ≤ 76？', '70.31%'],
        ] },
        { type: 'p', text: '同一台影印機，四棵樹卻從三種不同的讀數問起。再看 ★：一開始放在濕度 68、噪音 57、溫度 46、震動 2.6、昨天 300 張。種子 1 的樹問了溫度、震動、濕度，說「正常」；種子 2 的樹問了溫度、昨天張數、震動，說「卡紙」。同一個早上，只因為訓練時看到的資料不同，就得到相反的答案。' },
        { type: 'p', text: '為什麼這麼容易變？五個讀數差不多有用，誰當第一題，往往只差在幾列資料。而決策樹是一題接一題挑的：第一題換了，兩邊的列就全換了，底下每一題都跟著不同。像這樣「換一批訓練資料，答案會跟著變多少」，叫變異（variance）。相對的，「不管換哪一批資料，都會犯的同一種錯」叫偏差（bias）。問得很深的樹偏差小，什麼形狀都分得出來，代價是變異大。這一課要做的，就是把變異降下來。' },
        { type: 'callout', tone: 'warning', title: '不要挑分數最高的種子', text: '繼續試到種子 8，測試集準確率有 84.38%。把這棵樹拿去用，就比種子 1 的好嗎？種子只決定哪些早上拿來訓練、哪些拿來考試，做法一點都沒有變。從八次裡挑最高的，挑到的是剛好比較簡單的考卷；測試集只有 64 列，一列就是 1.56 個百分點。' },
      ],
    },
    {
      id: 'ml12-vote', title: '為什麼投票比較準？',
      blocks: [
        { type: 'p', text: '先不管樹，算一個簡單的題目。有三個人，每個人答對的機會都是 70%，而且各想各的，誰對誰錯互不影響。讓他們投票，少數服從多數，這叫投票法（majority voting）。三個人的對錯一共有 2 × 2 × 2 ＝ 8 種情形：' },
        { type: 'table', head: ['答對的人', '有幾種情形', '每一種的機率', '合計', '投票的結果'], rows: [
          ['3 人', '1', '0.7 × 0.7 × 0.7 ＝ 0.343', '0.343', '對'],
          ['2 人', '3', '0.7 × 0.7 × 0.3 ＝ 0.147', '0.441', '對'],
          ['1 人', '3', '0.7 × 0.3 × 0.3 ＝ 0.063', '0.189', '錯'],
          ['0 人', '1', '0.3 × 0.3 × 0.3 ＝ 0.027', '0.027', '錯'],
        ] },
        { type: 'p', text: '投票答對的機率是 0.343 ＋ 0.441 ＝ 0.784。沒有人變聰明，三個人合起來卻從 70% 變成 78.4%，因為只有一個人出錯的時候，另外兩個人會把他蓋過去。同樣的算法，5 個人是 83.7%，11 個人是 92.2%。' },
        { type: 'p', text: '可是這裡有個很重要的前提：各想各的。如果有人照抄，抄的那一票只是把同一個答案再說一次。下面的 Python 範例先列出八種情形，再模擬兩萬次投票：每個人單獨看都是七成對，差別在有多少票是照抄第一個人的。' },
        { type: 'example', id: 'ml12-e-vote' },
        { type: 'p', text: '最後那張表，直的看。各想各的（own mind），人越多越準；51 個人時印成 1.00，其實是 99.9%。三成的票照抄（30% copy），從 11 人加到 51 人，只從 0.80 進步到 0.82，卡住了。全部照抄（all copy），不管幾個人都是 0.70，和只問一個人沒有兩樣。另外，3 個人各想各的那一格印 0.79，和算出來的 0.784 差一點點，因為它是模擬的。' },
        { type: 'p', text: '要預測的是數值時，不投票，改成平均，道理一樣。一箱書其實重 20 公斤，四個人估 23、18、21、18，單獨看各差了 3、2、1、2 公斤，平均卻剛好是 20：有人多估，有人少估，互相抵消。只要各估各的，4 個人的平均，搖擺的幅度（標準差）只有一個人的一半；25 個人只有五分之一。' },
        { type: 'p', text: '所以投票與平均能降低的，是「這次往左、下次往右」的變異。接下來的問題就是：怎麼種出很多棵「各想各的」的樹？' },
        { type: 'callout', tone: 'warning', title: '人多不一定好：每個人至少要比亂猜強', text: '三個人都只有 40% 答對，投票對的機率是 0.064 ＋ 0.288 ＝ 0.352，反而更差：大家都偏向錯的那邊，投票會把錯誤放大。只有「正常／卡紙」兩類時，一棵樹至少要超過 50%，投票才有幫助。' },
      ],
    },
    {
      id: 'ml12-bagging', title: 'bootstrap 與 bagging：一份資料，種出很多棵樹',
      blocks: [
        { type: 'p', text: '店長只有一份訓練集，照同樣的方法長一百次，會得到幾乎一樣的一百棵樹，等於一百個人照抄。要讓樹不一樣，得讓每一棵看到不同的資料。辦法叫 bootstrap（自助抽樣）：把 96 列寫成 96 張籤放進箱子，抽一張、抄下來、放回去，再抽下一張，一共抽 96 次。' },
        { type: 'p', text: '因為抽完會放回去，有些列會被抽到兩三次，有些一次都沒有。這樣得到一份和原來一樣大、內容卻不同的訓練資料；被抽到三次的列，就當成三列一樣的資料來訓練。下面的 Python 範例先從 10 列裡抽 10 次，再看看一般會有多少列沒抽到。' },
        { type: 'example', id: 'ml12-e-bootstrap' },
        { type: 'p', text: '第 9 列被抽到 4 次，第 1、2、3 列一次也沒有（程式的列從 0 數起）。沒抽到的列，叫這棵樹的袋外（out-of-bag）資料，第 5 節會用到。平均會漏掉多少？某一列在一次抽籤中沒被抽到的機會是 1 − 1/n，連續 n 次都沒抽到，就是把 n 個（1 − 1/n）乘起來。n 是 10 時大約 35%，n 再大，就停在 37% 左右。所以每棵樹大約只看到六成三的列，其他的位置被重複的列補滿。' },
        { type: 'p', text: '在瀏覽器互動裡看真的抽籤。照順序做：' },
        { type: 'list', ordered: true, items: [
          '看「抽出來的列」：每一格是一列，× 後面是抽到幾次，虛線框是沒抽到的。第 1 棵樹抽到 67 種不同的列，29 列（30.21%）沒抽到。',
          '拉「看哪一棵樹」到第 2 棵：抽到的列換了一批，第一個問題從「濕度 ≤ 70？」變成「噪音 ≤ 56.6？」。',
          '展開「每一棵樹（15 棵）」：15 棵樹裡有 12 棵先問噪音，3 棵先問濕度。記住這件事，下一節要處理它。',
          '切到「投票」：預設的早上，15 棵樹裡有 8 棵說卡紙、7 棵說正常。',
        ] },
        { type: 'example', id: 'ml12-x-bag' },
        { type: 'p', text: '「抽 bootstrap 樣本、各長一棵樹、最後投票」，這一整套叫 bagging，是 bootstrap aggregating（抽樣再合併）的縮寫。三步就能寫完：' },
        { type: 'list', ordered: true, items: [
          '從訓練集抽後放回，抽出一份同樣大的樣本。',
          '用這份樣本長一棵樹，通常讓它長得很深，不剪枝。',
          '重複很多次。預測時每棵樹一票，取最多票的類別。',
        ] },
        { type: 'p', text: '為什麼不剪枝？單獨一棵深的樹會過擬合，記住一堆只在自己那份樣本裡成立的細節。但每棵樹記住的細節不同，投票時會互相抵消，留下的是大家都看到的規律。下面的 Python 範例自己產生影印機的資料（0 是正常，1 是卡紙），用 scikit-learn 的決策樹 `DecisionTreeClassifier`（不設 `max_depth` 就是不限深度）手寫 bagging。' },
        { type: 'example', id: 'ml12-e-bagging' },
        { type: 'p', text: '程式裡 `votes += said` 把每棵樹說的 0 或 1 加起來，所以 `votes` 就是「卡紙」的票數，超過一半才算卡紙。bagging 的每棵樹單獨拿出來，測試準確率只有 70.4% 到 81.5%；用全部的列長的那一棵是 79.1%。可是 25 棵一起投票有 83.3%，49 棵 83.5%，比其中最好的一棵還高。' },
        { type: 'callout', tone: 'warning', title: '抽完忘了放回', text: '寫成 `rng.permutation(n)`，或在 `rng.choice` 裡加上 `replace=False`，就變成抽後不放回：n 列抽 n 次，每一列剛好一次，只是順序不同。決策樹不看順序，於是每棵樹幾乎都一樣，投票等於照抄。檢查方法：看 `len(np.unique(rows))`，應該明顯比 n 小。' },
        { type: 'callout', tone: 'note', title: 'bootstrap 沒有變出新資料', text: '抽出來的每一列都是原本就有的。它的用途是製造「不一樣的樹」，不是增加資料：原本沒有記錄過的情況，抽一萬次也抽不出來。' },
      ],
    },
    {
      id: 'ml12-forest', title: '隨機森林：連特徵也用抽的',
      blocks: [
        { type: 'p', text: '上一節的 15 棵樹裡，12 棵先問噪音。在這批訓練資料裡，噪音最會分，所以不管怎麼抽列，它幾乎都搶到第一題，底下的題目也就很像。樹太像，就回到「照抄」的問題：51 個人裡有三成照抄，準確率就卡住了。' },
        { type: 'p', text: '隨機森林的辦法很直接：每次要分裂時，先從全部的特徵裡隨機抽幾個，這一題只能從抽到的裡面挑。這叫特徵隨機抽樣（feature sampling）。噪音沒被抽到的那些題目，就輪到其他讀數上場。也就是說，隨機森林 ＝ bagging ＋ 特徵隨機抽樣。' },
        { type: 'p', text: '回到「抽籤與投票」的「抽出來的列」，把「每次分裂抽幾個特徵來挑」從 5／5 拉到 2／5，再看「每一棵樹」的第一個問題：噪音 4 棵、震動 4 棵、濕度 3 棵、溫度 3 棵、昨天張數 1 棵，五個讀數都有機會了。' },
        { type: 'p', text: '但每一題都不能用最好的特徵，單獨一棵樹不就變差了嗎？確實會。下表把資料切 20 次（種子 1 到 20，每次 25 棵樹），取平均：' },
        { type: 'table', head: ['每次分裂抽幾個特徵', '任兩棵樹答案相同', '單獨一棵樹', '森林投票'], rows: [
          ['1', '70.58%', '74.81%', '83.20%'], ['2', '74.59%', '76.84%', '83.59%'], ['5（全部，就是 bagging）', '78.27%', '77.48%', '81.48%'],
        ] },
        { type: 'p', text: '由下往上看：抽得越少，樹越不一樣（答案相同的比例下降），單獨一棵也越弱。從 5 個減到 2 個，一棵樹只差了 0.6 個百分點，森林卻多了 2.1。再減到 1 個，樹更不一樣，但也更弱，兩邊大致抵消。所以這是一個取捨：要樹準，也要樹不像。分類時常用的起點是「特徵數的平方根」，例如 25 個特徵抽 5 個，這也是 scikit-learn 的預設。' },
        { type: 'p', text: '投票之後，邊界長什麼樣子？下面的瀏覽器互動只用濕度與溫度兩個讀數，才畫得成平面。先把「樹的數量」拉到 1：底色是幾塊直角的色塊，中間夾著一條細長的「卡紙」，★（濕度 72、溫度 36）就站在上面。這棵樹規定，濕度在 71.5 到 73.5 之間一律卡紙，不管溫度多低，只因為它抽到的樣本裡，剛好有 4 列是這樣。' },
        { type: 'p', text: '再慢慢拉到 25：細條消失了，邊界變成一道往右下走的階梯，意思是越潮濕，溫度不必太高就會卡紙。★ 現在是正常 22 票、卡紙 3 票。一棵樹記住的巧合，被沒有抽到那幾列的樹投票蓋過去了；而且 22 比 3 的票數，還告訴我們森林很有把握。' },
        { type: 'example', id: 'ml12-x-votes' },
        { type: 'callout', tone: 'warning', title: '每一題重抽，不是每棵樹抽一次', text: '常有人以為第 1 棵樹只拿到「濕度、噪音」，從頭到尾只能問這兩個。不是的：是每一個節點要分裂時都重新抽一次，所以一棵樹裡還是可能用到全部的特徵，只是每一題可以選的不同。' },
        { type: 'callout', tone: 'note', title: '頁面的森林和 scikit-learn 有一點不同', text: '頁面上一棵樹一票。scikit-learn 的 `RandomForestClassifier` 是把每棵樹給的機率平均，再選最高的類別；樹長到葉子都純的時候，每棵樹的機率不是 0 就是 1，兩種做法就一樣。抽籤用的亂數也不同，所以同樣的資料不會得到逐項相同的數字。' },
      ],
    },
    {
      id: 'ml12-oob', title: '袋外分數：不花錢的驗證集，還有要種幾棵',
      blocks: [
        { type: 'p', text: '每棵樹都有大約 37% 的列沒看過。對這棵樹來說，那些列就是現成的考題。所以訓練集的每一列，都可以只請「沒抽到它」的樹來投票，再和真正的答案比對。這樣算出來的準確率叫袋外分數（OOB score），答錯的比例叫 OOB 誤差。用三棵樹、五列資料走一次：' },
        { type: 'table', head: ['', '第 1 列', '第 2 列', '第 3 列', '第 4 列', '第 5 列'], rows: [
          ['抽到這一列的樹', '第 1、2 棵', '第 1、3 棵', '第 2、3 棵', '三棵都抽到', '三棵都抽到'],
          ['可以投票的樹', '第 3 棵', '第 2 棵', '第 1 棵', '沒有，不算', '沒有，不算'],
        ] },
        { type: 'p', text: '第 1 列只能問第 3 棵樹，因為另外兩棵訓練時就看過它的答案了。第 4、5 列每棵樹都看過，這一次就不算在內；樹種到幾十棵以後，幾乎不會再有這種列。OOB 分數的好處是不必另外切一份驗證集，資料不多的時候特別划算：每一列既拿來訓練，又當了考題。' },
        { type: 'p', text: '下面的瀏覽器互動把五個讀數都用上，畫出 1 棵、2 棵……到 25 棵樹的準確率。先看三條線怎麼走，再把「樹的數量」拉到 40：' },
        { type: 'example', id: 'ml12-x-forest' },
        { type: 'p', text: '這一次切分，1 棵樹的測試集準確率是 75%，25 棵是 85.94%，40 棵是 84.38%；後面的 1.56 個百分點，其實就是 64 列裡差了一列。單看一次切分，線會上下跳。切 20 次取平均，就清楚了：' },
        { type: 'table', head: ['樹的數量（每題抽 2 個特徵）', '1', '5', '15', '25', '40'], rows: [
          ['測試集準確率', '77.11%', '81.95%', '83.28%', '83.59%', '83.67%'], ['袋外準確率', '74.83%', '77.33%', '81.93%', '83.44%', '84.69%'],
        ] },
        { type: 'list', items: [
          '樹變多，測試準確率先升，然後平掉。多種一棵只是多一票，前面的樹一棵都沒有改，所以不會像「樹長太深」那樣越來越過擬合。種到曲線變平就夠了，再多只是浪費時間。',
          '樹很少時，袋外分數偏低：5 棵樹時，每一列平均不到 2 棵樹可以投票。到 25 棵，袋外的 83.44% 和測試集的 83.59% 幾乎一樣，這時才可以相信。',
          '每題抽幾個特徵、樹要多深，也可以用袋外分數選，和用驗證集選一樣。選好以後，測試集只看一次。頁面為了教學，把測試集的線也畫了出來；自己做的時候先別看。',
        ] },
        { type: 'p', text: '但袋外分數也有運氣。先按「恢復預設設定」，回到 25 棵樹，再把「每次分裂抽幾個特徵來挑」改成 5／5，袋外是 86.46%，比抽 2 個的 85.42% 高；96 列裡，只差 1 列。測試集卻是 78.13% 對 85.94%，反過來差很多。差一兩列的時候，不要太當真。下面的 Python 範例用多一點的資料：25 個讀數裡只有前 5 個有用，另外 20 個和卡紙無關。' },
        { type: 'example', id: 'ml12-e-forest' },
        { type: 'p', text: '訓練準確率（train）全部是 100%，什麼都看不出來；袋外分數（out-of-bag）才分得出高下。每題只抽 1 個特徵，十次有八次抽到沒用的讀數，樹太弱，袋外 77.5%；25 個全給，樹太像，81.0%；抽 5 個最好，84.5%，剛好是 25 的平方根。樹從 50 棵加到 400 棵，袋外分數在 83.0% 與 84.5% 之間，200 列裡頂多差 3 列，可見 50 棵就差不多穩定了。最後才看測試集：85.5%，和袋外的估計只差兩列。' },
        { type: 'callout', tone: 'warning', title: '看到訓練準確率 100%，就以為森林過擬合', text: '每一列都有大約六成三的樹看過它的答案，這些樹幾乎一定投對，所以森林的訓練準確率接近 100% 是常態，既不代表模型完美，也不代表它壞了。要看的是袋外分數或驗證集。' },
        { type: 'callout', tone: 'note', title: '特徵重要性要小心看', text: '森林有一個 `feature_importances_`，說每個特徵幫忙把資料分純了多少，加起來是 1。在上面的範例裡，20 個無關的讀數合起來分到了 46%：很深的樹到了下面只剩幾列，連亂數也能湊巧把它們分開。分數高也只代表「這座森林常用它」，不代表它造成卡紙。' },
      ],
    },
    {
      id: 'ml12-limits', title: '穩定了多少？代價與極限',
      blocks: [
        { type: 'p', text: '回到一開始的問題：森林真的比較不會搖擺嗎？在「森林的分數」先按「恢復預設設定」（25 棵樹，每題抽 2 個特徵），再按「穩定嗎」，頁面用種子 1 到 8 把資料切八次，每次都比較一棵樹（同樣的最大深度 8）和一座森林：' },
        { type: 'table', head: ['', '八次平均', '最低', '最高', '標準差'], rows: [['一棵樹', '77.54%', '70.31%', '85.94%', '5.95 個百分點'], ['森林', '84.38%', '81.25%', '89.06%', '2.47 個百分點']] },
        { type: 'p', text: '森林平均高了 6.8 個百分點，最差的一次也有 81.25%，八次裡沒有一次輸給一棵樹。不過，種子 1 到 20 全部試過，有 2 次森林比較低；森林的 2.47 也有一點運氣，把「森林的亂數種子」（在「樹的數量」那一頁）換成 2 到 7，大約在 3.6 到 4.6 之間。剩下的搖擺不全是模型的錯：每次切分，考卷也換了 64 題。' },
        { type: 'p', text: '要單獨看模型的變異，考卷就要固定。下面的 Python 範例產生 12 份不同的訓練資料，各訓練一棵樹和一座森林，全部考同一份 1000 列的測試資料。' },
        { type: 'example', id: 'ml12-e-steady' },
        { type: 'p', text: '最差的森林（80.6%）比最好的單棵樹（79.3%）還準。更直接的是最後一欄：12 棵樹答案完全一致的列只有 30.3%，12 座森林是 60.0%。一個早上會不會被判成卡紙，比較不會因為「剛好收集到哪些資料」而改變，這就是變異變小的意思。' },
        { type: 'p', text: '森林不是免費的，也不是萬能的：' },
        { type: 'list', items: [
          '比較慢，也比較大。下面的範例裡，一棵樹有 117 個節點，100 棵樹的森林有 9382 個，大約 80 倍；每次預測都要走過 100 棵。',
          '讀不懂了。ML11 可以把一棵樹寫成幾條規則貼在牆上，100 棵樹的規則沒有人讀得完。需要向人解釋每個決定時，一棵淺的樹可能更合適。',
          '救不了大家都犯的錯。投票只會抵消「有人偏左、有人偏右」，如果每棵樹都偏同一邊，也就是偏差，投一萬票還是錯。',
          '救不了壞資料。濕度計壞了一個月、答案記錯，每棵樹都學到同樣的錯；訓練時沒出現過的情況，例如從沒遇過的大颱風，樹只會套用最接近的舊答案。',
        ] },
        { type: 'p', text: '下面的 Python 範例示範第三點。這次的規則是「又濕又冷」或「又乾又熱」才卡紙，要問兩題才分得出來，而且有一成的早上剛好相反，所以再好的模型也只有大約 90%。比較最多問 1 題、4 題，以及不限制：' },
        { type: 'example', id: 'ml12-e-limits' },
        { type: 'p', text: '最多只問 1 題時，一棵樹 52.4%，和丟銅板差不多；100 棵一起投票也只有 61.5%，因為沒有一棵有機會看到「濕度和溫度要一起看」。最多 4 題時，一棵樹就有 87.0%，森林 86.7%，沒有比較好：這個問題很單純，限制深度的樹本來就不太搖擺。不限深度時，一棵樹掉到 80.5%，把那一成的意外都背了起來；森林還有 86.4%。所以森林最有用的時候，是單棵樹分得出來、卻很會搖擺的時候。' },
        { type: 'callout', tone: 'warning', title: '沒有比較，就直接種森林', text: '森林常常比一棵樹好，但不是保證。先算「一律猜最多的那一類」的基準，再試一棵淺的樹；森林如果只多贏一兩列，就值得想想，要不要為了它放棄看得懂的規則。' },
        { type: 'p', text: '把整課串起來，訓練一座隨機森林的順序是：' },
        { type: 'list', ordered: true, items: [
          '切出測試集收好。樹只問大小，不看距離，特徵不需要縮放。',
          '算基準，再長一棵淺的決策樹，當作比較的對象。',
          '用 `RandomForestClassifier(oob_score=True)`，先從 100 棵樹、預設的特徵數開始。',
          '比較袋外分數，選 `max_features`；把樹加多，直到袋外分數平穩。',
          '最後用測試集報告一次，並說明它比基準和一棵樹好多少。',
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ml12-e-vote', title: '三個人投票，以及照抄的人', description: '列出八種情形，算投票答對的機率；再模擬兩萬次，看照抄的票有沒有用。', code: { Python: code`from itertools import product
import numpy as np

# three trees, each right with probability 0.7
total = 0
for case in product([1, 0], repeat=3):     # 1: right, 0: wrong
    chance = 1
    for right in case:
        chance *= 0.7 if right else 0.3
    won = sum(case) >= 2
    total += chance * won
    print(case, f"{chance:.3f}", "right" if won else "wrong")
print(f"the majority is right: {total:.3f}")

rng = np.random.default_rng(0)

def majority(n, copying):
    right = rng.random((20000, n)) < 0.7   # 20000 votes
    copies = rng.random((20000, n)) < copying
    # a copied vote is the same as the first voter's
    right = np.where(copies, right[:, [0]], right)
    return (right.sum(axis=1) > n / 2).mean()

print("voters  own mind  30% copy  all copy")
for n in [1, 3, 11, 51]:
    a, b, c = [majority(n, copying) for copying in [0, 0.3, 1]]
    print(f"{n:6} {a:9.2f} {b:9.2f} {c:9.2f}")` }, output: '(1, 1, 1) 0.343 right\n(1, 1, 0) 0.147 right\n(1, 0, 1) 0.147 right\n(1, 0, 0) 0.063 wrong\n(0, 1, 1) 0.147 right\n(0, 1, 0) 0.063 wrong\n(0, 0, 1) 0.063 wrong\n(0, 0, 0) 0.027 wrong\nthe majority is right: 0.784\nvoters  own mind  30% copy  all copy\n     1      0.70      0.70      0.70\n     3      0.79      0.74      0.70\n    11      0.92      0.80      0.70\n    51      1.00      0.82      0.70' },
    { id: 'ml12-e-bootstrap', title: '抽後放回，會漏掉多少列？', description: '從 10 列抽 10 次；再比較算出來的比例，和 300 份樣本實際的平均。', code: { Python: code`import numpy as np

rng = np.random.default_rng(4)
drawn = rng.integers(0, 10, size=10)   # 10 draws from rows 0 to 9
times = np.bincount(drawn, minlength=10)   # count each row
print("drawn:     ", sorted(drawn.tolist()))
print("times:     ", times.tolist())
print("out of bag:", np.flatnonzero(times == 0).tolist())

print("   n  (1 - 1/n)^n  300 samples")
for n in [2, 5, 10, 100, 1000]:
    left = []
    for _ in range(300):
        rows = rng.integers(0, n, size=n)
        left.append(1 - len(np.unique(rows)) / n)
    print(f"{n:4} {(1 - 1 / n) ** n:12.3f} {np.mean(left):12.3f}")` }, output: 'drawn:      [0, 4, 5, 6, 7, 8, 9, 9, 9, 9]\ntimes:      [1, 0, 0, 0, 1, 1, 1, 1, 1, 4]\nout of bag: [1, 2, 3]\n   n  (1 - 1/n)^n  300 samples\n   2        0.250        0.235\n   5        0.328        0.330\n  10        0.349        0.339\n 100        0.366        0.364\n1000        0.368        0.369' },
    { id: 'ml12-e-bagging', title: '手寫 bagging', description: '50 份 bootstrap 樣本、50 棵決策樹，一票一票加起來。', code: { Python: code`import numpy as np
from sklearn.tree import DecisionTreeClassifier

rng = np.random.default_rng(12)

def mornings(n):                  # 5 readings, higher when it jams
    jam = (rng.random(n) < 0.4).astype(int)
    shift = np.outer(jam, [1.2, 1.0, 1.0, 0.9, 0.8])
    return rng.normal(size=(n, 5)) + shift, jam

X, y = mornings(120)
X_test, y_test = mornings(1000)

one = DecisionTreeClassifier(random_state=0).fit(X, y)
print(f"one tree, every row: {one.score(X_test, y_test):.3f}")

votes = np.zeros(1000)            # how many trees say "jam"
alone = []
for b in range(1, 51):
    rows = rng.integers(0, 120, size=120)        # bootstrap
    tree = DecisionTreeClassifier(random_state=b)
    tree.fit(X[rows], y[rows])
    said = tree.predict(X_test)
    alone.append((said == y_test).mean())
    votes += said
    if b in (1, 3, 5, 11, 25, 49):
        jam = votes > b / 2                      # the majority
        print(f"{b:2} trees voting: {(jam == y_test).mean():.3f}")
print(f"the trees alone: {min(alone):.3f} to {max(alone):.3f}")` }, output: 'one tree, every row: 0.791\n 1 trees voting: 0.763\n 3 trees voting: 0.799\n 5 trees voting: 0.804\n11 trees voting: 0.817\n25 trees voting: 0.833\n49 trees voting: 0.835\nthe trees alone: 0.704 to 0.815' },
    { id: 'ml12-e-forest', title: '用袋外分數選特徵數', description: '`oob_score=True` 讓 scikit-learn 順便算袋外準確率；測試集最後才看一次。', code: { Python: code`import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(3)
jam = (rng.random(400) < 0.4).astype(int)
X = rng.normal(size=(400, 25))         # 25 readings, 5 useful
X[:, :5] += np.outer(jam, [1.2, 1.0, 1.0, 0.9, 0.8])
X_train, X_test, y_train, y_test = train_test_split(
    X, jam, test_size=0.5, random_state=0, stratify=jam)

def build(features, trees=200):
    model = RandomForestClassifier(
        n_estimators=trees, max_features=features,
        oob_score=True, random_state=0)
    return model.fit(X_train, y_train)

scores = {}
for features in [1, 2, 5, 12, 25]:
    model = build(features)
    scores[features] = model.oob_score_
    train = model.score(X_train, y_train)
    print(f"max_features={features:2}: train {train:.3f}, "
          f"out-of-bag {model.oob_score_:.3f}")
best = max(scores, key=scores.get)
for trees in [50, 100, 200, 400]:
    model = build(best, trees)
    print(f"{trees} trees: out-of-bag {model.oob_score_:.3f}")
model = build(best)
print(f"max_features={best}: test {model.score(X_test, y_test):.3f}")` }, output: 'max_features= 1: train 1.000, out-of-bag 0.775\nmax_features= 2: train 1.000, out-of-bag 0.795\nmax_features= 5: train 1.000, out-of-bag 0.845\nmax_features=12: train 1.000, out-of-bag 0.835\nmax_features=25: train 1.000, out-of-bag 0.810\n50 trees: out-of-bag 0.830\n100 trees: out-of-bag 0.835\n200 trees: out-of-bag 0.845\n400 trees: out-of-bag 0.830\nmax_features=5: test 0.855' },
    { id: 'ml12-e-steady', title: '換 12 份訓練資料，誰比較不會變？', description: '同一份考卷，看 12 棵樹與 12 座森林的準確率，以及答案一致的比例。', code: { Python: code`import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier

rng = np.random.default_rng(3)

def mornings(n):
    jam = (rng.random(n) < 0.4).astype(int)
    shift = np.outer(jam, [1.2, 1.0, 1.0, 0.9, 0.8])
    return rng.normal(size=(n, 5)) + shift, jam

X_test, y_test = mornings(1000)        # the same test for all
said = {"one tree": [], "forest": []}
for _ in range(12):
    X, y = mornings(120)               # a new training set
    tree = DecisionTreeClassifier(random_state=0)
    forest = RandomForestClassifier(100, random_state=0)
    said["one tree"].append(tree.fit(X, y).predict(X_test))
    said["forest"].append(forest.fit(X, y).predict(X_test))

print("          mean   low    high   all 12 agree")
for name, answers in said.items():
    answers = np.array(answers)        # 12 models, 1000 rows
    right = (answers == y_test).mean(axis=1)
    jams = answers.sum(axis=0)         # how many models say "jam"
    agree = ((jams == 0) | (jams == 12)).mean()
    print(f"{name:8} {right.mean():.3f}  {right.min():.3f}  "
          f"{right.max():.3f}  {agree:.1%}")` }, output: '          mean   low    high   all 12 agree\none tree 0.762  0.710  0.793  30.3%\nforest   0.826  0.806  0.847  60.0%' },
    { id: 'ml12-e-limits', title: '代價，以及投票救不了的錯', description: '限制每棵樹能問幾題，比較一棵樹與森林的準確率和節點數。', code: { Python: code`import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier

rng = np.random.default_rng(3)

def mornings(n):
    damp = rng.uniform(40, 90, n)
    heat = rng.uniform(15, 35, n)
    jam = (damp > 65) != (heat > 25)   # wet and cold, or dry and hot
    luck = rng.random(n) < 0.1         # 10%: the other way round
    return np.column_stack([damp, heat]), jam != luck

X, y = mornings(300)
X_test, y_test = mornings(1000)
for depth in [1, 4, None]:
    tree = DecisionTreeClassifier(max_depth=depth, random_state=0)
    forest = RandomForestClassifier(
        100, max_depth=depth, random_state=0)
    tree.fit(X, y)
    forest.fit(X, y)
    one = tree.tree_.node_count
    all_trees = sum(t.tree_.node_count for t in forest.estimators_)
    print(f"max_depth={depth}")
    print(f"  one tree: test {tree.score(X_test, y_test):.3f}, "
          f"{one} nodes")
    print(f"  forest:   test {forest.score(X_test, y_test):.3f}, "
          f"{all_trees} nodes")` }, output: 'max_depth=1\n  one tree: test 0.524, 3 nodes\n  forest:   test 0.615, 300 nodes\nmax_depth=4\n  one tree: test 0.870, 27 nodes\n  forest:   test 0.867, 2344 nodes\nmax_depth=None\n  one tree: test 0.805, 117 nodes\n  forest:   test 0.864, 9382 nodes' },
  ],
  ml: {
    datasets: [copier],
    explorers: [
      {
        type: 'tree', id: 'ml12-x-one', title: '換一批資料，樹就變了', dataset: 'ml12-copier', views: ['tree', 'table'],
        description: '把「切分的亂數種子」改成 1、2、3、4，看第一個問題、★ 的答案與測試集的準確率怎麼變。',
        tree: one(), point: doubt,
      },
      {
        type: 'ensemble', id: 'ml12-x-bag', title: '抽籤與投票', dataset: 'ml12-copier', views: ['bootstrap', 'votes', 'table'],
        description: '15 棵樹，每一棵從訓練集抽後放回。先看每棵樹抽到哪些列、問什麼問題，再看它們怎麼投票。',
        ensemble: bag(), point: close,
      },
      {
        type: 'ensemble', id: 'ml12-x-votes', title: '一棵樹的邊界，一座森林的邊界', dataset: 'ml12-copier', views: ['votes'],
        description: '只用濕度與溫度兩個讀數。先把「樹的數量」拉到 1，再拉到 25，看底色與 ★ 的票數怎麼變。',
        ensemble: wood({ features: ['damp', 'heat'], maxFeatures: 1, maxDepth: 5 }, 5), point: { damp: 72, heat: 36 },
      },
      {
        type: 'ensemble', id: 'ml12-x-forest', title: '森林的分數', dataset: 'ml12-copier', views: ['trees', 'stability'],
        description: '五個讀數的隨機森林。看準確率怎麼隨樹的數量變化；再到「穩定嗎」和一棵樹比較。',
        ensemble: wood(),
      },
    ],
    exercises: [
      {
        id: 'ml12-m-seeds', kind: 'table', title: '五棵樹，同一個早上',
        statement: '用「換一批資料，樹就變了」的「長出一棵樹」，先按「恢復預設設定」，★ 就在濕度 68、噪音 57、溫度 46、震動 2.6、昨天 300 張。只改「切分的亂數種子」，依序填 3、4、5、6、7，記下每棵樹把 ★ 分到「正常」還是「卡紙」。填完先自己數一數：五棵樹投票，會是哪一類？',
        blanks: [3, 4, 5, 6, 7].map(seed => ({ id: `s${seed}`, label: `種子 ${seed}（填「正常」或「卡紙」）`, query: { of: 'tree-class' as const, dataset: 'ml12-copier', tree: one(seed), at: doubt }, answer: seed === 3 || seed === 5 ? '卡紙' : '正常' })),
        hints: ['樹的下面有一行「★ 這個點……走到「……」的葉子」，引號裡就是答案。', '最大深度要維持 3，滑桿都不要動。'],
        explanation: '種子 3、5 說卡紙，4、6、7 說正常，投票是 3 比 2，正常。加上課文裡的種子 1（正常）和種子 2（卡紙），七棵樹是 4 比 3。這是一個很難判斷的早上，任何一棵樹都不該講得斬釘截鐵，票數接近正好把這件事說了出來。',
        mistakes: [
          { answer: { s3: '正常', s4: '正常', s5: '正常', s6: '正常', s7: '正常' }, why: '沒有改種子，五次都是種子 1 的樹。' },
          { answer: { s3: '正常', s4: '卡紙', s5: '卡紙', s6: '正常', s7: '卡紙' }, why: '種子從 1 開始填，答成了種子 1 到 5。' },
        ],
      },
      {
        id: 'ml12-m-bag', kind: 'table', title: '換一組抽籤',
        statement: '用「抽籤與投票」，先按「恢復預設設定」，再把「森林的亂數種子」改成 3（「切分的亂數種子」維持 9）。在「抽出來的列」看第 1 棵與第 2 棵樹各有幾列沒抽到；切到「投票」，不要動那五個「要分類的」滑桿，看有幾棵樹說卡紙；最後把「樹的數量」拉到 40，再看一次。',
        blanks: [
          { id: 'first', label: '第 1 棵樹：沒抽到的列數', query: { of: 'out-of-bag', dataset: 'ml12-copier', forest: bag({ seed: 3 }), tree: 1 }, answer: 31 },
          { id: 'second', label: '第 2 棵樹：沒抽到的列數', query: { of: 'out-of-bag', dataset: 'ml12-copier', forest: bag({ seed: 3 }), tree: 2 }, answer: 37 },
          { id: 'few', label: '15 棵樹：說卡紙的票數', query: { of: 'votes', dataset: 'ml12-copier', forest: bag({ seed: 3 }), at: close, value: '卡紙' }, answer: 9 },
          { id: 'many', label: '40 棵樹：說卡紙的票數', query: { of: 'votes', dataset: 'ml12-copier', forest: bag({ seed: 3, trees: 40 }), at: close, value: '卡紙' }, answer: 21 },
        ],
        hints: ['「抽出來的列」的說明裡，粗體的兩個數字依序是抽到幾種、沒抽到幾列。', '沒抽到的列，也可以在「每一棵樹」那張表的最後一欄查到。'],
        explanation: '96 列裡，第 1 棵漏掉 31 列（32.29%），第 2 棵漏掉 37 列（38.54%），都在 37% 附近。15 棵樹有 9 票（60%）說卡紙，40 棵樹是 21 票（52.5%），幾乎打平。樹少的時候，比例會隨抽籤晃動；種子 1 是 15 票裡的 8 票。把樹加多，比例才會穩下來。',
        mistakes: [
          { answer: { first: '65', second: '59', few: '9', many: '21' }, why: '填成「抽到幾種不同的列」，不是沒抽到的列數。' },
          { answer: { first: '29', second: '32', few: '8', many: '27' }, why: '森林的亂數種子還是 1。' },
          { answer: { first: '31', second: '37', few: '6', many: '19' }, why: '填成說「正常」的票數。' },
        ],
      },
      {
        id: 'ml12-m-oob', kind: 'table', title: '用袋外分數選特徵數',
        statement: '用「森林的分數」的「樹的數量」，先按「恢復預設設定」，再把「切分的亂數種子」改成 18（25 棵樹、最大深度 8 不變）。把「每次分裂抽幾個特徵來挑」依序設成 1、2、5，讀出 25 棵樹的袋外準確率；選出最高的那個，再讀它的測試集準確率。容許誤差 0.5 個百分點。',
        blanks: [
          { id: 'one', label: '抽 1 個：袋外', query: { of: 'forest-score', dataset: 'ml12-copier', forest: wood({ maxFeatures: 1 }, 18), part: 'oob' }, answer: 0.8229, tolerance: 0.005 },
          { id: 'two', label: '抽 2 個：袋外', query: { of: 'forest-score', dataset: 'ml12-copier', forest: wood({ maxFeatures: 2 }, 18), part: 'oob' }, answer: 0.8646, tolerance: 0.005 },
          { id: 'five', label: '抽 5 個：袋外', query: { of: 'forest-score', dataset: 'ml12-copier', forest: wood({ maxFeatures: 5 }, 18), part: 'oob' }, answer: 0.8125, tolerance: 0.005 },
          { id: 'test', label: '選出的設定：測試集', query: { of: 'forest-score', dataset: 'ml12-copier', forest: wood({ maxFeatures: 2 }, 18), part: 'test' }, answer: 0.8125, tolerance: 0.005 },
        ],
        hints: ['圖下面那一行依序是訓練集、測試集、袋外的準確率，選設定只看最後一個。', '選定以後，把滑桿拉回那個設定，再讀測試集。'],
        explanation: '袋外最高的是抽 2 個（83／96，86.46%），所以報告它的測試準確率 81.25%。抽 1 個的測試準確率是 82.81%，高了一列，但那是選完以後才看到的，不能回頭改。袋外的 86.46% 比測試的 81.25% 高，也不奇怪：它就是「因為袋外分數高」才被選上的，帶著一點運氣。',
        mistakes: [
          { answer: { one: '82.29%', two: '86.46%', five: '81.25%', test: '82.81%' }, why: '看到抽 1 個的測試分數比較高就改報它，等於用測試集選設定。' },
          { answer: { one: '100%', two: '98.96%', five: '100%', test: '82.81%' }, why: '讀成訓練集的準確率：1 個和 5 個都是 100%，就選了前面的。' },
          { answer: { one: '82.29%', two: '85.42%', five: '86.46%', test: '78.13%' }, why: '切分的亂數種子還是 9，沒有改成 18。' },
        ],
      },
      {
        id: 'ml12-m-doctor', kind: 'classify', title: '該怎麼救這座森林？',
        statement: '同事的森林各有問題。判斷最對症的處理方式：多種一些樹、讓樹彼此更不一樣，還是這個問題靠投票救不了，要回頭改資料或改樹。',
        categories: ['多種一些樹', '讓樹更不一樣', '投票救不了'],
        items: [
          { id: 'ml12-d-few', text: '森林只有 3 棵樹；換一個森林的亂數種子，同一個早上的答案就變來變去', answer: 0, why: '票太少，多一票少一票就翻盤；樹加多，票數的比例才會穩定。' },
          { id: 'ml12-d-first', text: '有 200 棵樹，每次分裂都能從全部 20 個特徵裡挑，結果每棵問的第一題都一樣', answer: 1, why: '樹已經很多了，但都被同一個最強的特徵帶著走；減少每題能挑的特徵，樹才會不同。' },
          { id: 'ml12-d-sensor', text: '濕度計壞了，整年的濕度都記成 50', answer: 2, why: '每棵樹拿到的都是同一份壞資料，抽再多次也抽不出正確的濕度。' },
          { id: 'ml12-d-stump', text: '500 棵樹，每棵只准問一題，連訓練集都只答對六成', answer: 2, why: '每棵樹都太簡單，犯同一種錯，這是偏差；要讓樹多問幾題，不是多種幾棵。' },
          { id: 'ml12-d-copy', text: '自己寫的 bagging 忘了抽樣，100 棵樹都用完整的訓練集和全部的特徵', answer: 1, why: '每棵看到的資料都相同，等於照抄；要抽後放回，也可以再抽特徵。' },
          { id: 'ml12-d-jump', text: '才 10 棵樹，每多種一棵，袋外分數就上下跳', answer: 0, why: '10 棵樹時，每一列平均只有三四棵樹能投袋外票，數字還不可靠，先多種一些。' },
          { id: 'ml12-d-season', text: '訓練資料全是夏天的，冬天的讀數從來沒有出現過，冬天卻要用', answer: 2, why: '沒看過的情況，每棵樹都只能套用夏天的答案；要補上冬天的資料。' },
        ],
        hints: ['先問：是票太少、票都一樣，還是每一票都錯在同一個地方？', '樹已經有幾百棵的，通常不是第一種。'],
        explanation: '投票能抵消的，只有「各自不同的錯」。票太少就多種；票都一樣就讓樹看不同的列、挑不同的特徵；每棵樹都錯在同一個地方，就要改資料，或讓樹有能力分出來。',
        mistakes: [
          { answer: { 'ml12-d-few': '0', 'ml12-d-first': '0', 'ml12-d-sensor': '0', 'ml12-d-stump': '0', 'ml12-d-copy': '0', 'ml12-d-jump': '0', 'ml12-d-season': '0' }, why: '以為樹越多，什麼問題都會變好。' },
          { answer: { 'ml12-d-few': '0', 'ml12-d-first': '1', 'ml12-d-sensor': '1', 'ml12-d-stump': '0', 'ml12-d-copy': '1', 'ml12-d-jump': '0', 'ml12-d-season': '1' }, why: '以為抽樣能補上原本就沒有的資訊，也沒看出只問一題的樹是偏差。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml12-x-oob', title: '自己算袋外準確率',
      statement: '森林已經訓練好了。給你每棵樹抽到的列，以及每棵樹對訓練集每一列的答案，算出袋外準確率：每一列只能請「沒有抽到它」的樹投票。同票時，取字母順序排在前面的類別；每棵樹都抽到的列不算。不需要 scikit-learn。',
      inputFormat: '第一行是樹的數量 B。接下來 B 行，每行是一棵樹抽到的列號（從 1 開始，以空白分隔，會重複）。最後是 CSV：欄名是 `truth,t1,t2,…`，共 B ＋ 1 欄，第 1 列資料就是列號 1；`truth` 是正確答案，`t1` 是第一棵樹的答案，依此類推。',
      outputFormat: '每一列印一行：列號、有幾棵樹投票、投票的結果，以空白分隔；沒有樹可以投票時，印列號與 `skipped`。最後一行印 `out-of-bag 答對數/有投票的列數`；如果一列都沒有，印 `no out-of-bag rows`。',
      constraints: ['1 到 50 棵樹，1 到 200 列', '每棵樹抽的次數等於列數', '類別是不含空白的英文單字，可能有兩類以上'],
      samples: [{ kind: 'normal', input: '3\n1 2 2 4 5\n1 3 3 4 5\n2 3 4 5 5\ntruth,t1,t2,t3\nok,ok,ok,ok\njam,jam,jam,jam\nok,jam,ok,ok\njam,jam,jam,jam\nok,ok,ok,ok\n', output: '1 1 ok\n2 1 jam\n3 1 jam\n4 skipped\n5 skipped\nout-of-bag 2/3', note: '就是第 5 節的表格。讓三棵樹都投票的話五列全對，但那些票大多來自看過答案的樹' }],
      tests: [
        { kind: 'normal', input: '5\n1 1 2 3 3 4 4 5\n1 1 4 4 5 6 6 8\n2 4 4 5 6 6 7 8\n3 3 3 6 6 6 7 7\n1 1 2 3 3 8 8 8\ntruth,t1,t2,t3,t4,t5\njam,jam,jam,jam,ok,jam\nok,ok,jam,ok,jam,ok\nok,ok,ok,ok,ok,ok\nok,ok,ok,ok,ok,jam\nok,ok,ok,ok,jam,ok\njam,ok,jam,jam,jam,jam\njam,ok,ok,jam,jam,ok\njam,jam,jam,jam,jam,jam\n', output: '1 2 jam\n2 2 jam\n3 2 ok\n4 2 jam\n5 2 jam\n6 2 jam\n7 3 ok\n8 2 jam\nout-of-bag 4/8', note: '第 1 列一票對一票，取字母在前的 jam；8 列對了 4 列' },
        { kind: 'normal', input: '7\n1 3 4 4 5 6\n1 1 3 3 3 4\n2 2 3 4 6 6\n1 2 2 3 5 6\n1 2 3 3 4 5\n1 3 3 4 4 6\n1 2 3 4 5 6\ntruth,t1,t2,t3,t4,t5,t6,t7\npicture,picture,picture,comic,picture,picture,picture,picture\ncomic,novel,picture,comic,comic,comic,comic,comic\ncomic,comic,comic,comic,comic,comic,comic,comic\npicture,picture,picture,picture,picture,picture,picture,picture\nnovel,novel,comic,novel,novel,novel,picture,novel\ncomic,comic,novel,comic,comic,comic,comic,comic\n', output: '1 1 comic\n2 3 comic\n3 skipped\n4 1 picture\n5 3 comic\n6 2 comic\nout-of-bag 3/5', note: '三個類別；第 3 列每棵樹都抽到。第 2、5 列各有三票，三種答案各一票' },
        { kind: 'edge', input: '1\n3 1 3\ntruth,t1\nok,ok\njam,ok\njam,jam\n', output: '1 skipped\n2 1 ok\n3 skipped\nout-of-bag 0/1', note: '只有一棵樹，只有第 2 列可以考它，而且答錯' },
        { kind: 'edge', input: '2\n2 1\n1 2\ntruth,t1,t2\nok,ok,ok\njam,jam,jam\n', output: '1 skipped\n2 skipped\nno out-of-bag rows', note: '每棵樹都抽到全部的列，沒有袋外資料' },
      ],
      errorPolicy: '題目保證列號都在範圍內、CSV 沒有缺值，不需要處理錯誤輸入。',
      hints: [
        '把每棵樹抽到的列號存成 `set`，`row not in drawn[t]` 就是「這棵樹可以投票」。',
        '用 `sys.stdin.readline()` 讀前面的幾行，剩下的交給 `pd.read_csv(sys.stdin)`；列號比 `iloc` 的位置多 1。',
        '`max(sorted(set(votes)), key=votes.count)`：先照字母排好，同票時 `max` 會取第一個。',
      ],
      solution: { Python: code`import sys
import pandas as pd

trees = int(sys.stdin.readline())
drawn = [set(map(int, sys.stdin.readline().split()))
         for _ in range(trees)]
table = pd.read_csv(sys.stdin)

asked = right = 0
for row in range(1, len(table) + 1):
    said = table.iloc[row - 1]
    votes = [said[f"t{t + 1}"] for t in range(trees)
             if row not in drawn[t]]       # 只請沒抽到這一列的樹
    if not votes:
        print(row, "skipped")
        continue
    # 先照字母排好，max 遇到同票時就會取字母在前的
    answer = max(sorted(set(votes)), key=votes.count)
    asked += 1
    right += answer == said["truth"]
    print(row, len(votes), answer)
if asked:
    print(f"out-of-bag {right}/{asked}")
else:
    print("no out-of-bag rows")` },
      judge: 'none',
    },
    {
      id: 'ml12-x-bagging', title: '用指定的抽籤結果做 bagging',
      statement: '抽籤的結果已經寫在輸入裡。用每一行的列號組成一份 bootstrap 樣本，各訓練一棵 `DecisionTreeClassifier(max_depth=深度, random_state=0)`，再對測試資料投票：說 `jam` 的樹超過一半才算 `jam`，否則是 `ok`。重複抽到的列要重複算。',
      inputFormat: '第一行是最大深度與樹的數量 B。接下來 B 行，每行是一份樣本的列號：訓練資料照出現的順序從 1 開始編號，以空白分隔。最後是 CSV：第一欄 `part` 是 `train` 或 `test`，最後一欄 `state` 是 `jam` 或 `ok`，中間的欄位都是數值特徵。',
      outputFormat: '測試資料每一列印一行：`jam 票數/B` 與投票的結果，例如 `jam 2/3 jam`。最後一行印 `right 答對數/測試列數`。如果有任何列號小於 1 或大於訓練資料的列數 n，只印 `rows must be 1 to n`（n 換成實際的數字）。',
      constraints: ['訓練資料 1 到 500 列，測試資料至少 1 列', '沒有缺值；測資都避開了「兩個問題一樣好」的情形，所以 `random_state` 不影響答案'],
      samples: [{ kind: 'normal', input: '1 3\n2 4 4 5 5 6 7 8\n1 1 1 2 4 6 6 8\n1 1 4 4 5 6 7 8\npart,damp,noise,state\ntrain,86,53,jam\ntrain,57,48,ok\ntrain,80,46,jam\ntrain,88,45,ok\ntrain,67,57,jam\ntrain,54,54,ok\ntrain,64,51,ok\ntrain,65,62,jam\ntest,60,54,ok\ntest,54,49,ok\ntest,60,59,jam\ntest,66,54,ok\n', output: 'jam 1/3 ok\njam 0/3 ok\njam 2/3 jam\njam 2/3 jam\nright 3/4', note: '8 列訓練資料、3 棵只問一題的樹。把重複的列去掉再訓練，票數會不一樣' }],
      tests: [
        { kind: 'normal', input: '2 5\n1 3 4 4 4 4 5 5 6 9\n1 3 4 4 5 5 5 6 10 10\n1 1 4 4 5 5 6 7 8 8\n1 2 2 5 7 7 7 8 9 10\n1 2 4 6 6 6 7 8 9 9\npart,damp,noise,state\ntrain,64,64,jam\ntrain,63,45,ok\ntrain,60,46,ok\ntrain,82,56,ok\ntrain,81,63,jam\ntrain,70,53,ok\ntrain,73,52,jam\ntrain,50,50,ok\ntrain,78,49,ok\ntrain,84,55,jam\ntest,63,45,ok\ntest,45,49,ok\ntest,76,56,ok\ntest,74,60,jam\ntest,69,52,jam\n', output: 'jam 0/5 ok\njam 0/5 ok\njam 1/5 ok\njam 4/5 jam\njam 1/5 ok\nright 4/5', note: '5 棵樹，最多問兩題；樣本裡漏掉的列、重複的列都會影響答案' },
        { kind: 'edge', input: '1 2\n1 1 2 2\n3 3 4 4\npart,damp,state\ntrain,55,ok\ntrain,80,jam\ntrain,60,ok\ntrain,85,ok\ntest,90,jam\ntest,50,ok\n', output: 'jam 1/2 ok\njam 0/2 ok\nright 1/2', note: '2 棵樹一票對一票：沒有超過一半，算 ok。第二棵樹只看過 ok，永遠說 ok' },
        { kind: 'error', input: '1 2\n1 2 2\n0 1 3\npart,damp,state\ntrain,55,ok\ntrain,80,jam\ntrain,60,ok\ntest,90,jam\n', output: 'rows must be 1 to 3', note: '第二份樣本有列號 0' },
      ],
      hints: [
        '列號從 1 開始，NumPy 的位置從 0 開始，所以 `rows = np.array(...) - 1`，再用 `X[rows]`、`y[rows]` 取出樣本，重複的列會自動重複。',
        '要先把訓練資料取出來再編號；CSV 裡的測試列不算在內。',
        '`tree.predict(X_test) == "jam"` 是一排 True／False，加到整數陣列上就是加 1 或 0。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd
from sklearn.tree import DecisionTreeClassifier

depth, trees = map(int, sys.stdin.readline().split())
samples = [np.array(sys.stdin.readline().split(), dtype=int) - 1
           for _ in range(trees)]          # 列號從 1 開始，位置從 0
table = pd.read_csv(sys.stdin)
train = table[table["part"] == "train"]
test = table[table["part"] == "test"]
X = train.iloc[:, 1:-1].to_numpy()
y = train["state"].to_numpy()

n = len(train)
if any(s.min() < 0 or s.max() >= n for s in samples):
    print(f"rows must be 1 to {n}")
else:
    jams = np.zeros(len(test), dtype=int)
    for s in samples:
        tree = DecisionTreeClassifier(max_depth=depth, random_state=0)
        tree.fit(X[s], y[s])               # 重複的列也重複算
        jams += tree.predict(test.iloc[:, 1:-1].to_numpy()) == "jam"
    said = np.where(jams > trees / 2, "jam", "ok")
    for votes, answer in zip(jams, said):
        print(f"jam {votes}/{trees} {answer}")
    print(f"right {(said == test['state']).sum()}/{len(test)}")` },
      judge: 'none',
    },
    {
      id: 'ml12-x-tune', title: '用袋外分數選 max_features',
      statement: '讀入幾個候選的 `max_features` 與一份資料，各訓練一座 `RandomForestClassifier(n_estimators=100, max_features=k, oob_score=True, random_state=0)`，用袋外準確率選一個，最後報告測試集答對幾列。',
      inputFormat: '第一行是候選的 k，不重複，以空白分隔，不一定照大小。接下來是 CSV：第一欄 `part` 是 `train` 或 `test`，最後一欄 `state` 是類別，中間的欄位都是數值特徵。',
      outputFormat: '把候選的 k 由小到大各印一行：k 與袋外準確率，印到小數第三位；k 比特徵數還大時，改印 k 與 `skipped`。接著印 `best` 與選出的 k（同分取最小的），再印 `test 答對數/測試列數`。如果每個 k 都被跳過，最後只印 `no usable max_features`。',
      constraints: ['訓練資料 3 到 500 列，測試資料至少 1 列，沒有缺值', '訓練資料照 CSV 的順序餵給模型，不要排序或打亂；特徵也照 CSV 的欄位順序，否則抽到的列與特徵會不同'],
      samples: [{ kind: 'normal', input: '1 2 4\npart,damp,noise,heat,shake,state\ntrain,61,58,44,24,ok\ntrain,79,54,40,39,ok\ntrain,88,56,46,42,jam\ntrain,58,46,36,17,ok\ntrain,61,51,41,27,ok\ntrain,69,59,52,42,jam\ntrain,73,50,54,31,jam\ntrain,77,48,54,29,jam\ntrain,59,56,42,22,ok\ntrain,69,57,38,31,ok\ntrain,74,52,45,38,jam\ntrain,74,49,39,28,jam\ntrain,71,57,47,27,jam\ntrain,67,50,43,40,ok\ntrain,85,51,38,33,jam\ntrain,70,58,47,31,jam\ntrain,59,53,43,20,ok\ntrain,71,61,41,38,jam\ntrain,77,54,51,28,jam\ntrain,68,45,47,38,jam\ntest,77,59,48,28,jam\ntest,59,50,36,36,ok\ntest,82,50,41,19,ok\ntest,69,53,42,36,jam\ntest,75,53,41,44,ok\ntest,69,55,52,24,jam\ntest,57,57,48,22,ok\ntest,60,47,43,35,ok\ntest,73,58,51,41,jam\ntest,89,49,51,26,jam\n', output: '1 0.700\n2 0.750\n4 0.650\nbest 2\ntest 7/10', note: '用測試集選會選到 1 或 4，袋外分數選的是 2；測試集只看一次' }],
      tests: [
        { kind: 'normal', input: '4 1 2\npart,damp,noise,heat,shake,state\ntrain,73,58,40,24,jam\ntrain,72,52,34,30,ok\ntrain,80,46,45,37,ok\ntrain,75,58,43,46,jam\ntrain,78,48,40,31,ok\ntrain,72,57,41,37,jam\ntrain,62,52,43,38,ok\ntrain,56,55,45,29,ok\ntrain,89,53,43,35,jam\ntrain,59,58,42,45,ok\ntrain,68,52,53,22,jam\ntrain,85,53,47,42,jam\ntrain,76,51,44,42,jam\ntrain,78,59,46,34,jam\ntrain,75,52,49,33,jam\ntrain,48,52,46,47,ok\ntrain,53,52,44,37,ok\ntrain,71,58,44,31,jam\ntrain,60,53,39,33,ok\ntrain,76,60,54,31,jam\ntest,73,55,43,28,jam\ntest,83,54,44,25,jam\ntest,75,51,40,22,ok\ntest,66,49,38,12,ok\ntest,64,57,50,17,jam\ntest,78,57,61,23,jam\ntest,58,48,45,39,ok\ntest,74,62,56,27,jam\ntest,68,51,38,26,ok\ntest,75,51,45,39,jam\n', output: '1 0.750\n2 0.800\n4 0.900\nbest 4\ntest 7/10', note: '候選沒有照大小；袋外選 4，雖然 1 和 2 在測試集都答對 9 列' },
        { kind: 'edge', input: '1 2 9\npart,damp,noise,heat,shake,state\ntrain,55,48,47,31,ok\ntrain,73,51,43,43,jam\ntrain,80,57,39,34,jam\ntrain,64,60,47,39,jam\ntrain,73,43,41,27,ok\ntrain,62,49,44,23,ok\ntrain,68,49,36,19,ok\ntrain,65,55,48,38,jam\ntrain,60,48,51,27,ok\ntrain,72,58,39,30,ok\ntrain,77,54,42,36,jam\ntrain,74,60,39,28,ok\ntrain,58,45,46,31,ok\ntrain,88,60,48,33,jam\ntrain,60,55,47,35,ok\ntrain,53,59,36,38,ok\ntrain,78,56,53,46,jam\ntrain,66,59,48,26,ok\ntrain,88,57,38,31,jam\ntrain,83,49,50,38,jam\ntest,73,54,40,33,ok\ntest,68,53,56,32,jam\ntest,76,55,50,32,jam\ntest,91,55,53,26,jam\ntest,62,49,42,38,ok\ntest,66,52,43,43,jam\ntest,78,52,45,45,jam\ntest,65,47,46,22,ok\ntest,85,57,53,27,jam\ntest,66,53,51,21,ok\n', output: '1 0.850\n2 0.850\n9 skipped\nbest 1\ntest 8/10', note: 'k = 1 與 2 同分，選 1；只有 4 個特徵，9 用不了' },
        { kind: 'error', input: '3 5\npart,damp,noise,state\ntrain,64,64,jam\ntrain,63,45,ok\ntrain,60,46,ok\ntest,82,56,jam\n', output: '3 skipped\n5 skipped\nno usable max_features', note: '只有 2 個特徵，每個候選都太大' },
      ],
      hints: [
        '`table[table["part"] == "train"]` 取出訓練資料；特徵欄是 `table.columns[1:-1]`。',
        '訓練後的袋外準確率在 `model.oob_score_`，最後有底線。',
        '由小到大試，分數「嚴格大於」目前最好的才換，同分就會留下比較小的 k。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

choices = sorted(map(int, sys.stdin.readline().split()))
table = pd.read_csv(sys.stdin)
train = table[table["part"] == "train"]
test = table[table["part"] == "test"]
columns = table.columns[1:-1]

best, best_score = None, -1
for k in choices:
    if k > len(columns):
        print(k, "skipped")
        continue
    model = RandomForestClassifier(
        n_estimators=100, max_features=k,
        oob_score=True, random_state=0)
    model.fit(train[columns], train["state"])
    print(f"{k} {model.oob_score_:.3f}")
    if model.oob_score_ > best_score:      # 同分不換，留下比較小的 k
        best, best_score = model, model.oob_score_

if best is None:
    print("no usable max_features")
else:
    right = (best.predict(test[columns]) == test["state"]).sum()
    print(f"best {best.max_features}")
    print(f"test {right}/{len(test)}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml12-q-vote', prompt: '三棵樹各有 80% 的機會答對，而且誰對誰錯互不影響。三棵投票，答對的機率是多少？',
      options: ['80%，每棵都一樣，投票不會改變', '89.6%，兩棵以上答對就算對', '51.2%，要三棵都對才算對', '99.2%，只要有一棵答對就好'],
      answer: 1, explanation: '三棵都對是 0.8 × 0.8 × 0.8 ＝ 0.512；剛好兩棵對有三種情形，每種 0.8 × 0.8 × 0.2 ＝ 0.128，合計 0.384。加起來是 0.896。只算三棵都對，漏掉了「一棵錯、被另外兩棵蓋過去」的情形；只有一棵對時，另外兩票是錯的，投票會輸。',
    },
    {
      id: 'ml12-q-bootstrap', prompt: '訓練集有 6 列。第 1 棵樹的 bootstrap 樣本抽到的列號是 2、2、5、1、6、5。哪些列是這棵樹的袋外資料？',
      options: ['第 2、5 列，因為它們被抽到兩次', '沒有，抽了 6 次，6 列剛好各用一次', '第 1、6 列，因為它們只被抽到一次', '第 3、4 列，因為它們一次也沒被抽到'],
      answer: 3, explanation: '袋外是「一次也沒抽到」的列，也就是 3 和 4。抽幾次不影響它算不算看過：第 2、5 列被抽到兩次，會當成各兩列資料；第 1、6 列抽到一次，也看過了。因為抽完要放回，抽 6 次通常不會剛好每列一次。',
    },
    {
      id: 'ml12-q-feature', prompt: '隨機森林為什麼每次分裂只讓樹從抽到的幾個特徵裡挑？',
      options: ['避免每棵樹都先問同一個最強的特徵，讓樹不要那麼像', '讓每一棵樹單獨看都更準', '把和答案無關的特徵找出來刪掉', '這樣就不必再做 bootstrap'],
      answer: 0, explanation: '樹越像，投票就越接近照抄，抵消不了彼此的錯。特徵隨機抽樣讓其他特徵也有機會當第一題。單獨一棵樹通常反而差一點，換來的是森林更好。抽特徵是隨機的，並沒有判斷誰有用；隨機森林通常也同時做 bootstrap。',
    },
    {
      id: 'ml12-q-same', prompt: '這座森林有 100 棵樹，但測試準確率和一棵決策樹幾乎一樣。最可能的原因是什麼？（`max_features=None` 表示每次分裂都能挑全部的特徵。）',
      code: { language: 'Python', text: 'model = RandomForestClassifier(\n    n_estimators=100, bootstrap=False,\n    max_features=None, random_state=0)\nmodel.fit(X_train, y_train)' },
      options: ['100 棵還不夠，要種到 1000 棵', '`random_state` 固定，所以 100 棵樹用的是同一組亂數', '沒有抽列也沒有抽特徵，100 棵樹幾乎一模一樣', '樹沒有剪枝，所以過擬合了'],
      answer: 2, explanation: '`bootstrap=False` 讓每棵樹都看完整的訓練集，`max_features=None` 讓每題都能挑全部的特徵，兩個製造差異的來源都關掉了，投票等於照抄，再多種也一樣。`random_state` 只是讓結果可以重現，每棵樹仍然有自己的亂數。樹不剪枝是隨機森林的常態，靠投票抵消。',
    },
    {
      id: 'ml12-q-who', prompt: '一座 100 棵樹的森林，訓練集的第 7 列被 64 棵樹抽到。算袋外分數時，第 7 列由幾棵樹投票？',
      options: ['64 棵，因為它們認識這一列', '36 棵，因為它們訓練時沒看過這一列', '100 棵，每棵樹都有一票', '0 棵，只要被任何一棵抽到，就不能當考題'],
      answer: 1, explanation: '袋外的意思是請沒看過答案的樹來考：100 − 64 ＝ 36 棵。那 64 棵訓練時就看過第 7 列，讓它們投票等於洩題，分數會太漂亮。只有 100 棵全部都抽到時，這一列才會沒有樹可以投票。',
    },
    {
      id: 'ml12-q-train', prompt: '一座隨機森林的訓練準確率是 100%，袋外準確率是 83%。該怎麼解讀？',
      options: ['嚴重過擬合，應該把樹減少到 5 棵', '取兩者的平均，大約 91.5%', '訓練 100% 很正常，對新資料的表現大約是 83%', '模型有 100% 的準確率，袋外算錯了'],
      answer: 2, explanation: '每一列都有六成多的樹看過答案，所以訓練準確率接近 100% 是常態，參考價值很低；袋外的票只來自沒看過的樹，才接近對新資料的表現。減少樹只會讓票數更晃，不會減少過擬合；兩個數字意義不同，平均沒有意義。',
    },
    {
      id: 'ml12-q-more', prompt: '一座森林從 100 棵樹加到 1000 棵樹，最可能發生什麼事？',
      options: ['準確率明顯下降，因為模型更複雜、更過擬合', '袋外準確率一路升到接近 100%，因為票越多越準', '每一棵樹都變得更準，因為它們互相學習', '準確率差不多，但訓練與預測都變慢、模型變大'],
      answer: 3, explanation: '前 100 棵樹不變，多出來的 900 票只讓比例更穩，所以曲線早就平了，代價是十倍的時間與空間。多種樹不像把樹長深，不會讓森林越來越過擬合；但樹與樹有一部分很像，不是各想各的，票再多也到不了 100%。bagging 的樹各長各的，不會互相學習。',
    },
    {
      id: 'ml12-q-limit', prompt: '影印機的濕度計壞了一年，每天都顯示 50%。店長想用隨機森林補救這個問題，最好的建議是什麼？',
      options: ['先修好濕度計、補收資料，投票抵消不了大家共同的錯', '把樹加到 1000 棵，壞掉的讀數就會被平均掉', '用 bootstrap 重抽，就有機會抽到正確的濕度', '把樹的深度調到 1，樹就不會被濕度影響'],
      answer: 0, explanation: '投票只能抵消各棵樹不同的錯，資料本身錯了，每一棵都跟著錯。bootstrap 抽出來的都是原有的列，不會多出正確的值。每天都是 50 的欄位其實分不開任何列，樹不會用它，問題是少了濕度這個線索，改深度也救不回來。',
    },
  ],
};
