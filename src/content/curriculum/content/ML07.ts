import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { RegressionModel, RegressionSpec } from '@/lib/ml/regression';

const code = String.raw;

/**
 * ML07 正則化：Ridge 與 Lasso (python-code + regression-explorer, science environment). Three made-up tables of 港邊書店:
 * a day's visitors on a curve (a polynomial of degree 9 whose coefficients run wild), 48 weeks with ten features of which
 * three make the sales and one is nearly another's copy (ridge and lasso paths, choosing α), and 40 shelves whose length
 * stands in metres and in centimetres (why to scale first). The numbers in the prose are the explorers' at the settings
 * named; averages and counts are over the split seeds 1–20. The programs have their own data, so their numbers differ.
 */
const visitors: MlDataset = {
  id: 'ml07-visitors', title: '港邊書店的店內人數', note: '每一列是某一天的某個時刻；',
  columns: [
    { id: 'hour', label: '開店後時數', type: 'number', unit: '小時', decimals: 2 },
    { id: 'people', label: '店內人數', type: 'number', unit: '人' },
  ],
  recipe: { seed: 2, count: 32, columns: { hour: { kind: 'uniform', min: 0, max: 10 }, people: { kind: 'polynomial', of: 'hour', coefficients: [8, 14, -3.2, 0.2], noise: 3 } } },
};
const weeks: MlDataset = {
  id: 'ml07-weeks', title: '港邊書店的 48 週', note: '每一列是一週；',
  columns: [
    { id: 'talks', label: '座談', type: 'number', unit: '場' },
    { id: 'ships', label: '客輪', type: 'number', unit: '班' },
    { id: 'riders', label: '下船旅客', type: 'number', unit: '人' },
    { id: 'fresh', label: '新書', type: 'number', unit: '種' },
    { id: 'posts', label: '貼文', type: 'number', unit: '則' },
    { id: 'posters', label: '海報', type: 'number', unit: '張' },
    { id: 'lamps', label: '亮燈', type: 'number', unit: '盞' },
    { id: 'cat', label: '店貓露面', type: 'number', unit: '次' },
    { id: 'umbrellas', label: '借傘', type: 'number', unit: '把' },
    { id: 'cups', label: '紙杯', type: 'number', unit: '個' },
    { id: 'sales', label: '營業額', type: 'number', unit: '千元', decimals: 1 },
  ],
  recipe: {
    seed: 174, count: 48,
    columns: {
      talks: { kind: 'uniform', min: 0, max: 6 },
      ships: { kind: 'uniform', min: 8, max: 24 },
      riders: { kind: 'linear', intercept: 0, terms: { ships: 40 }, noise: 45, min: 0 },
      fresh: { kind: 'uniform', min: 5, max: 40 },
      posts: { kind: 'uniform', min: 0, max: 14 },
      posters: { kind: 'uniform', min: 2, max: 20 },
      lamps: { kind: 'uniform', min: 10, max: 30 },
      cat: { kind: 'uniform', min: 0, max: 20 },
      umbrellas: { kind: 'uniform', min: 0, max: 30 },
      cups: { kind: 'uniform', min: 20, max: 120 },
      sales: { kind: 'linear', intercept: 20, terms: { talks: 4, ships: 1.5, fresh: 0.5 }, noise: 10, min: 0 },
    },
  },
};
const shelves: MlDataset = {
  id: 'ml07-shelves', title: '港邊書店的 40 個書架', note: '每一列是一個書架，兩欄架長是同一個長度的兩種單位；',
  columns: [
    { id: 'metres', label: '架長（公尺）', type: 'number', decimals: 2 },
    { id: 'cm', label: '架長（公分）', type: 'number' },
    { id: 'door', label: '離門口', type: 'number', unit: '公尺', decimals: 1 },
    { id: 'sold', label: '每週賣出', type: 'number', unit: '本', decimals: 1 },
  ],
  recipe: {
    seed: 5, count: 40,
    columns: {
      metres: { kind: 'uniform', min: 0.3, max: 1.5 },
      cm: { kind: 'linear', intercept: 0, terms: { metres: 100 } },
      door: { kind: 'uniform', min: 1, max: 12 },
      sold: { kind: 'linear', intercept: 20, terms: { metres: 20, door: -1.2 }, noise: 4 },
    },
  },
};
const TEN = ['talks', 'ships', 'riders', 'fresh', 'posts', 'posters', 'lamps', 'cat', 'umbrellas', 'cups'];
const curve = (degree: number, model: RegressionModel): RegressionSpec => ({ features: ['hour'], target: 'people', split: { test: 0.25, validation: 0.25, seed: 1 }, degree, scale: 'standard', model });
const weekly = (model: RegressionModel, seed = 5): RegressionSpec => ({ features: TEN, target: 'sales', split: { test: 0.25, validation: 0.25, seed }, scale: 'standard', model });
const shelf = (features: string[], scale: RegressionSpec['scale']): RegressionSpec => ({ features, target: 'sold', split: { test: 0.25, seed: 1 }, scale, model: { kind: 'ridge', alpha: 3 } });

export const ML07: LessonContent = {
  lessonId: 'ML07',
  motivation: '港邊書店的店長記錄了 48 週的資料，想預測每週的營業額。手邊有什麼就記什麼：座談、客輪班次、下船旅客、新書、貼文、海報，連店貓露面幾次都有，一共十個特徵。十個全部交給線性迴歸，訓練時平均只差六千多元，換到沒看過的週卻差到一萬七千元，比「每週都猜平均」還糟。要從十個特徵裡猜哪幾個該丟掉，幾乎不可能猜對。本課教另一條路：特徵全部留著，但替太大的係數加上代價，讓模型自己決定哪些係數值得留、哪些該縮小，甚至歸零。這個做法叫正則化，Ridge 與 Lasso 是最常用的兩種。',
  sections: [
    {
      id: 'ml07-wild', title: '過擬合的樣子：係數失控',
      blocks: [
        { type: 'p', text: 'ML06 用誤差看出過擬合：訓練誤差很低，沒看過的資料上誤差很高。這一節換個角度，看係數。打開下面的瀏覽器互動，資料是店內人數和開店後時數的關係，人數在 9 到 30 人之間。把「多項式的次數」依序調成 1、3、9，每次看「模型的係數」表裡最大的數字（不管正負），和「模型的分數」表裡的 MSE。（頁面也列出測試集，但選設定時不看它，這是 ML04 的規矩。）' },
        { type: 'example', id: 'ml07-visitors-explorer' },
        { type: 'table', head: ['次數', '最大的係數（不管正負）', '訓練集 MSE', '驗證集 MSE'], rows: [
          ['1', '1.4', '21.34', '30.74'],
          ['3', '87', '4.77', '5.6'],
          ['9', '531111', '2.17', '35.37'],
        ] },
        { type: 'p', text: '特徵已經標準化，所以係數的意思是「這一項增加一個標準差，人數變多少」。9 次多項式竟然說：六次方那一項每增加一個標準差，店裡就多 53 萬人。一間最多 30 人的書店當然不可能，其他項會把它抵消：五次方的係數是負 33 萬，七次方是負 51 萬。幾個巨大的數字互相加減，剛好在訓練的 16 個點上湊出合理的人數；一離開這些點，抵消就不再剛好，曲線於是甩上甩下。' },
        { type: 'p', text: '這不是這份資料特有的。過擬合的線性模型幾乎都長這樣：係數又大、正負又互相對抗，訓練資料稍微換幾列，係數就完全不同。ML06 把這種「換一批資料就變很多」叫變異。既然係數失控是過擬合的症狀，就有一個直接的想法：訓練的時候，不准係數長得太大。' },
        { type: 'p', text: '試試看：次數維持 9，把「模型」改成「Ridge（L2 懲罰）」，「正則化強度 α」選最小的 0.001。只加這麼一點點限制，最大的係數就從 53 萬降到 43.78，驗證集的 MSE 從 35.37 降到 7.18，曲線也平順了。換 20 個切分的種子，20 次都是加了限制的測試誤差比較小。不過它沒有贏過直接選 3 次（驗證集 5.6）：正則化能救一個太複雜的模型，但不保證勝過一個剛好的模型。它的好處是，即使你不知道該選幾次，也不會錯得離譜。' },
      ],
    },
    {
      id: 'ml07-penalty', title: '替係數加上代價：L2 與 L1 懲罰',
      blocks: [
        { type: 'p', text: '線性迴歸只在乎一件事：誤差越小越好。正則化（regularization）多加一筆費用，叫懲罰項（penalty term）：係數越大，費用越高。訓練變成找「總成本最小」的係數：' },
        { type: 'list', items: [
          '總成本 ＝ 誤差 ＋ α × 係數的大小。',
          'L2 正則化：「係數的大小」是每個係數平方之後相加。用在線性迴歸上就叫 Ridge（嶺迴歸）。',
          'L1 正則化：「係數的大小」是每個係數取絕對值之後相加。用在線性迴歸上就叫 Lasso。',
          '正則化強度 α（alpha）：懲罰要算多重。α 是 0，就是原本的線性迴歸；α 很大，係數全部被壓到 0 附近，模型只剩截距，等於每次都猜平均。',
          '截距不受懲罰。它只是把預測整體抬高或降低，壓它沒有意義。',
        ] },
        { type: 'p', text: '用一個係數手算一次。書店只看兩週：一週比平均少辦 1 場座談，營業額比平均少 4 千元；另一週多辦 1 場，多 4 千元。模型是「比平均多賣的 ＝ w × 比平均多辦的場數」，兩週的誤差都是 4 − w 的大小，所以誤差平方和是 2 ×（4 − w）²。不加懲罰時，w = 4 的誤差是 0，線性迴歸會選它。現在加上 L2 懲罰，α = 2：' },
        { type: 'table', head: ['w', '誤差平方和 2 ×（4 − w）²', 'L2 懲罰 2 × w²', '總成本'], rows: [
          ['0', '32', '0', '32'],
          ['1', '18', '2', '20'],
          ['2', '8', '8', '16（最小）'],
          ['3', '2', '18', '20'],
          ['4', '0', '32', '32'],
        ] },
        { type: 'p', text: 'w 從 4 縮到 2：模型寧可多錯一點，換一個小一點的係數。這叫係數收縮（shrinkage）。L1 懲罰也會讓係數收縮，但 α 夠大時會發生不一樣的事。Lasso 的「誤差」習慣上是誤差平方的平均再除以 2，這個例子就是（4 − w）² ÷ 2。α = 4 時：' },
        { type: 'table', head: ['w', '誤差（4 − w）² ÷ 2', 'L1 懲罰 4 × |w|', '總成本'], rows: [
          ['0', '8', '0', '8（最小）'],
          ['1', '4.5', '4', '8.5'],
          ['2', '2', '8', '10'],
          ['3', '0.5', '12', '12.5'],
          ['4', '0', '16', '16'],
        ] },
        { type: 'p', text: '最便宜的是 w 剛好等於 0：這個特徵整個被拿掉了。為什麼 L1 會，L2 不會？看看從 0 往前走一小步划不划算。走到 w = 0.1，Lasso 的誤差從 8 降到 7.605，省下 0.395，但 L1 懲罰要付 4 × 0.1 = 0.4，不划算，所以停在 0。Ridge 呢？誤差平方和從 32 降到 30.42，省下 1.58，L2 懲罰只要付 α × 0.01；0.1 的平方小得可憐，就算 α 是 100，也只付 1。步子越小，平方越不值錢，所以離 0 很近時，L2 的懲罰幾乎免費，係數會很小，但不會剛好是 0。' },
        { type: 'p', text: '下面的 Python 範例用同樣的兩週，把 w 從 −1 到 6 每隔 0.01 試一遍，找出總成本最小的 w，再和 scikit-learn 的答案比對。' },
        { type: 'example', id: 'ml07-e-one' },
        { type: 'p', text: '這個例子藏著一條規律：當特徵標準化過、而且只有一個時，Ridge 的係數是「線性迴歸的係數 × n ÷（n ＋ α）」，按比例縮小；Lasso 是「往 0 走 α 這麼遠，會走過頭就停在 0」，等量扣掉。這裡 n = 2（兩列），線性迴歸的係數是 4，代進去就是上面印出的每一個數字。特徵多了以後會互相影響，算式不再這麼簡單，但「Ridge 按比例縮、Lasso 等量扣」的感覺不變。' },
        { type: 'callout', tone: 'warning', title: '拿 Ridge 的 α 和 Lasso 的 α 比大小', text: 'Ridge 的 α 配的是誤差平方的「總和」，Lasso 的 α 配的是「平均的一半」，兩者的單位不同。上面 α = 4 的 Lasso 已經歸零，α = 30 的 Ridge 還有 0.25，不代表 Ridge 的懲罰比較輕。要比的是它們在驗證集上的誤差，不是 α 的數字。' },
      ],
    },
    {
      id: 'ml07-ridge', title: 'Ridge：α 變大，係數一起縮小',
      blocks: [
        { type: 'p', text: '回到店長的 48 週、十個特徵。切成三份之後，訓練集只有 24 週，要決定十個係數，正是容易過擬合的情形。因為資料是我們造的，我們知道答案：營業額其實只由座談、客輪、新書決定，再加上很大的運氣；貼文、海報、亮燈、店貓露面、借傘、紙杯都沒有作用。下船旅客比較特別，它幾乎是客輪的翻版（每班船大約載 40 人，兩欄的相關係數 0.96），本身沒有直接作用。實際工作時你不會知道這些，這裡知道，是為了檢查模型做得對不對。' },
        { type: 'p', text: '下面的瀏覽器互動從 α = 0.001 的 Ridge 開始，幾乎沒有懲罰。請把「正則化強度 α」慢慢往右拉，看長條圖裡的係數，同時看下方說明裡的訓練集與驗證集 MSE。' },
        { type: 'example', id: 'ml07-weeks-explorer' },
        { type: 'table', head: ['Ridge 的 α', '座談', '客輪', '下船旅客', '訓練集 MSE', '驗證集 MSE'], rows: [
          ['0.001', '5.805', '7.887', '−2.044', '40.676', '292.126'],
          ['1', '5.477', '4.583', '0.971', '41.751', '238.769'],
          ['30', '2.145', '1.542', '1.407', '85.557', '129.206'],
          ['1000', '0.114', '0.106', '0.101', '149.567', '202.513'],
        ] },
        { type: 'list', items: [
          '係數：α 越大越靠近 0，但沒有一個剛好是 0。頁面會寫「沒有任何係數剛好是 0」。',
          '訓練集 MSE：α 越大越高，只會往上。這是代價，懲罰本來就是不讓模型盡情貼合訓練資料。',
          '驗證集 MSE：先降後升。α 太小是過擬合；α = 1000 時係數快被壓光，接近每次都猜平均（驗證集 MSE 209.597），是欠擬合。中間某處最好，這裡是 30。',
        ] },
        { type: 'p', text: '用 ML06 的話說：α 拿一點點偏差（係數被壓得比真實的小），去換少很多的變異（不會跟著訓練資料的運氣亂跳）。換得划不划算，要看驗證集。' },
        { type: 'p', text: '最值得看的是客輪和下船旅客。幾乎不懲罰時，模型說客輪越多賣得越好（7.887），下船的旅客越多卻賣得越差（−2.044）。這沒有道理：兩欄說的幾乎是同一件事，模型只要把一邊加大、另一邊減小，預測就差不多，於是係數隨訓練資料的運氣亂跑。種子 1 到 20 各切一次，線性迴歸有 13 次讓這兩個係數一正一負。Ridge 呢？一個 10 和一個 −8，平方和是 164；兩個都是 1，平方和只有 2，加起來的效果卻一樣是 2。L2 懲罰特別討厭大數字，所以會把功勞平分給相似的特徵：α = 30 時是 1.542 與 1.407，20 次切分全部都是兩個正數。' },
        { type: 'p', text: '同樣的事用 Python 做一次。下面的資料是另外造的（50 列、9 欄，第 1 欄幾乎重複第 0 欄），所以數字和瀏覽器互動不同。`size` 是所有係數的平方和，也就是 L2 懲罰看到的「大小」。' },
        { type: 'example', id: 'ml07-e-ridge' },
        { type: 'p', text: '第 0 欄與第 1 欄從 12.09 與 −5.22，變成 2.60 與 2.46；係數的平方和從 206.7 一路降到接近 0；訓練誤差從 8.0 升到 59.8；驗證誤差先從 52.4 降到 30.2，再升回 57.5。和瀏覽器互動裡的形狀一模一樣。' },
        { type: 'callout', tone: 'note', title: '係數變小，不是變「對」', text: 'Ridge 的係數是故意偏小的。座談每多一個標準差，模型說營業額只多 2.145 千元，這個數字被懲罰壓過，不能拿來當作「辦座談的效果」報告出去。正則化是為了預測得準；想解讀係數的大小，要記得它被縮過。' },
      ],
    },
    {
      id: 'ml07-lasso', title: 'Lasso：讓沒用的係數剛好是 0',
      blocks: [
        { type: 'p', text: '在同一個瀏覽器互動裡，把「模型」改成「Lasso（L1 懲罰）」，再拉一次 α。這次長條會一根一根消失：' },
        { type: 'table', head: ['Lasso 的 α', '留下的特徵', '驗證集 MSE'], rows: [
          ['0.1', '九個，只有下船旅客歸零', '260.623'],
          ['1', '座談、客輪、新書、海報、亮燈', '148.597'],
          ['3', '座談、客輪、新書', '130.088'],
          ['10', '一個都不剩，每次都猜平均', '209.597'],
        ] },
        { type: 'p', text: '驗證集選出 α = 3，留下的三個特徵正好就是造資料時用的三個。這種「訓練的同時順便挑出特徵」的本事，叫特徵選擇（feature selection）。好處很實際：店長以後每週只要記三個數字，模型也能一句話講完。要把係數歸零，Ridge 做不到，這是選 Lasso 最主要的理由。' },
        { type: 'p', text: '但是別太快下結論。把種子從 5 改成 7，其他不動（Lasso、α = 3）：留下的變成座談、下船旅客、新書，客輪的係數變成 0！難道客輪突然沒用了？不是。兩欄幾乎是翻版，Lasso 覺得留一個就夠，至於留哪一個，看這 24 週的運氣。20 個種子裡，7 次只留客輪，9 次只留下船旅客，1 次兩個都留，3 次兩個都丟掉。回想上一節的算式就知道為什麼：L1 看的是絕對值，係數分成 2 與 2，和集中成 4 與 0，懲罰都是 4，沒有理由平分。' },
        { type: 'callout', tone: 'warning', title: '「係數是 0，所以這個特徵和營業額無關」', text: '錯。0 的意思是「在這個 α、這份訓練資料之下，有了其他特徵，再多留它不划算」。下船旅客和營業額的相關係數是 0.42，比客輪的 0.40 還高一點，照樣可能被歸零。反過來，留下來也不代表有用：α = 1 時，沒有作用的海報與亮燈也留著；每個種子都用驗證集選 α 的話，20 次裡有 17 次至少留下一個沒有作用的特徵。Lasso 給的是一份候選名單，不是因果關係。' },
        { type: 'p', text: '想把沒用的特徵歸零，又不想在相似的特徵裡隨機留一個，可以把兩種懲罰混著用，這就是 Elastic Net（彈性網）。它多一個設定「L1 佔的比例」：1 就是純 Lasso，越靠近 0 越像 Ridge。把「模型」改成「Elastic Net（L1 ＋ L2）」，種子改回 5，α = 1、比例 0.5：貼文、店貓露面、借傘歸零了，客輪（1.961）與下船旅客（1.536）則都留著。20 個種子裡，這個設定每一次都把兩欄同時留下。' },
        { type: 'p', text: '下面的 Python 範例把同一張表切成前 25 列與後 25 列，各訓練一次，每一行印出第 0、1 欄（翻版的那一對）的係數，和所有不是 0 的欄位編號。真正有作用的是第 0 欄和第 2 欄。' },
        { type: 'example', id: 'ml07-e-lasso' },
        { type: 'p', text: '看 `lasso 1` 的兩行：前半留下第 1 欄、丟掉第 0 欄，後半剛好相反。`lasso 2` 更嚴格，連真正有作用的第 2 欄都丟了，這是 α 太大的代價。`ridge` 一欄都沒有丟，`elastic` 兩半都同時留下第 0、1 欄。' },
        { type: 'table', head: ['情況', '選哪一種', '為什麼'], rows: [
          ['相信大部分特徵都有一點用，只想讓模型穩定', 'Ridge', '全部留著，一起縮小；相似的特徵平分功勞'],
          ['特徵很多，猜想只有少數有用；或想要一個好解釋的短名單', 'Lasso', '會把係數歸零，順便挑特徵'],
          ['想挑特徵，但特徵之間有好幾組很相似', 'Elastic Net', '有 L1 會歸零，有 L2 讓相似的一起留下'],
          ['資料很多、特徵很少，驗證集上沒有過擬合的跡象', '線性迴歸就好', '沒有變異要壓，懲罰只會增加偏差'],
        ] },
      ],
    },
    {
      id: 'ml07-scale', title: '為什麼要先標準化',
      blocks: [
        { type: 'p', text: '不加懲罰的線性迴歸不在乎單位：架長用公尺量，係數是 18；改用公分，數字大 100 倍，係數就自動小 100 倍，預測完全一樣。加了懲罰就不同了，因為懲罰看的是係數的數字，而數字的大小跟單位有關。' },
        { type: 'p', text: '下面的瀏覽器互動有兩欄架長，一欄公尺、一欄公分，是同一個長度。模型是 Ridge，α = 3，還沒有標準化。請在「訓練與評分」做三件事：先取消勾選「架長（公分）」，讀出公尺的係數；再勾回公分、取消公尺，讀出公分的係數；最後勾選「先把特徵標準化」，把前兩步重做一次。' },
        { type: 'example', id: 'ml07-shelves-explorer' },
        { type: 'table', head: ['只用哪一欄', '沒有標準化：架長的係數', '測試集 MSE', '標準化：架長的係數', '測試集 MSE'], rows: [
          ['架長（公尺）', '8.55', '33.93', '4.949', '13.948'],
          ['架長（公分）', '0.184', '13.407', '4.949', '13.948'],
          ['對照：不加懲罰', '公尺 18.39，公分 0.184', '13.612', '5.425', '13.612'],
        ] },
        { type: 'p', text: '用公尺時，係數本來要 18.39，懲罰把它砍到 8.55，一半以上的效果不見了，測試誤差變成兩倍多。用公分時，係數本來就只有 0.184，平方之後更小，懲罰幾乎沒碰它。同樣的書架、同樣的 α，只因為換了單位，一個被重罰、一個被放過，這沒有道理。標準化之後，每個特徵的標準差都是 1，公尺與公分變成同一串數字，係數都是 4.949，誰也不吃虧。' },
        { type: 'p', text: '注意公分不標準化時，測試誤差 13.407 比標準化的 13.948 還低一點，但那只是因為它的架長等於沒被懲罰。標準化的目的不是每次都降低誤差，而是讓結果不受單位擺布，讓 α 對每個特徵一樣重。兩欄都勾、不標準化時更明顯：Ridge 把功勞幾乎全給公分（0.184），公尺只分到 0.002，因為數字大的那一欄，只要很小的係數就夠了，比較「便宜」。' },
        { type: 'example', id: 'ml07-e-scale' },
        { type: 'p', text: 'Python 範例預測同一個 1.2 公尺的書架。不標準化時，公尺版說賣 42.01 本，公分版說 45.12 本；放進 `StandardScaler` 之後，兩邊都是 44.47 本。把縮放和模型放進同一個 `make_pipeline`，平均與標準差就只會從訓練集學，這是 ML04 教的防洩漏做法。' },
        { type: 'callout', tone: 'warning', title: '忘了標準化，程式不會提醒你', text: '`Ridge()`、`Lasso()` 和 `ElasticNet()` 都不會自動標準化，忘了寫也照樣印出一個分數。看到 `Ridge(alpha=...)` 前面沒有 `StandardScaler()`，就要先檢查各欄的單位。Lasso 更危險：單位大小會決定哪些特徵被歸零，公尺換成公分，挑出來的名單就可能不同。' },
        { type: 'callout', tone: 'tip', title: '完全一樣的兩欄', text: '在這個瀏覽器互動裡，兩欄架長都勾著、把模型改成「線性迴歸（不加懲罰）」，頁面會說算不出結果：功勞怎麼分都一樣好，答案不只一個。改回 Ridge 就算得出來，因為「平分」的平方和最小，懲罰替它選了一個。' },
      ],
    },
    {
      id: 'ml07-alpha', title: '用驗證集選 α，測試集只看一次',
      blocks: [
        { type: 'p', text: 'α 不能讓模型自己從訓練集學。訓練集的誤差永遠是 α 越小越低，問它等於每次都回答「不要懲罰」。α 這種「訓練之前就要由人決定的設定」叫超參數（hyperparameter），和 k-NN 的 k、多項式的次數一樣，用驗證集選。步驟是：' },
        { type: 'list', ordered: true, items: [
          '切成訓練、驗證、測試三份。',
          '列出一串 α，每次差大約三倍或十倍：0.001、0.01、0.1、1、10、100……。α 的影響是成倍的，從 1 試到 2 通常看不出差別。',
          '每個 α 都用訓練集訓練一次（含標準化），算驗證集的誤差。',
          '選驗證誤差最小的 α。如果最好的剛好是整串的頭或尾，把範圍往外加再試。',
          '最後用測試集算一次誤差，和「不加懲罰」、「每次都猜平均」一起報告。',
        ] },
        { type: 'p', text: '用「十個特徵的書店」走一次（種子 5）。Ridge 的驗證誤差最小在 α = 30，看它的測試集 MSE 是 92.854，開根號大約差 9.6 千元；不加懲罰是 126.746，大約 11.3 千元；每次都猜平均是 213.759，大約 14.6 千元。可以報告了。' },
        { type: 'callout', tone: 'warning', title: '「可是 α = 10 的測試誤差更低啊」', text: '沒錯，頁面上看得到：α = 10 的測試集 MSE 只有 67.845。這時改選 10，就是拿測試集來選設定，67.845 也就不再是「沒看過的資料」的誤差，會比實際樂觀。驗證集和測試集都只有 12 週，兩邊最好的 α 不同很正常。報告 α = 30 與 92.854，才是誠實的答案。' },
        { type: 'p', text: '那麼正則化到底有沒有用？只看一次切分不準，所以把種子 1 到 20 各做一遍，每次都用驗證集選 α，再看測試集：' },
        { type: 'table', head: ['模型', '測試集 MSE，20 次的平均', '測試誤差比不加懲罰小'], rows: [
          ['線性迴歸（不加懲罰）', '145.9', '—'],
          ['Ridge', '109.1', '20 次裡 19 次'],
          ['Lasso', '104.2', '20 次裡 19 次'],
          ['Elastic Net（比例 0.5）', '103.5', '20 次裡 19 次'],
        ] },
        { type: 'p', text: '加不加懲罰，差距大而且穩定。三種懲罰之間只差幾個單位，Ridge 有 8 次贏過 Lasso，這點差距分不出高下，所以要依「想不想歸零」來選，不是依誰多贏一點。另外，20 次裡 Ridge 選出的 α 從 0.001 到 30 都有：12 週的驗證集太小，選到的 α 會跟著運氣晃。之後的課會教交叉驗證（cross-validation），輪流拿不同的列當驗證集，讓這個選擇穩定一點。' },
        { type: 'p', text: '最後的 Python 範例把整個流程寫成程式：18 個候選（Ridge 與 Lasso 各 9 個 α），用驗證集的 RMSE 選一個，再用測試集報告一次。' },
        { type: 'example', id: 'ml07-e-alpha' },
        { type: 'p', text: '驗證集選中 α = 1 的 Lasso，RMSE 是 6.30；測試集是 7.20，比不加懲罰的 8.26 好，也比猜平均的 10.23 好。測試的 7.20 比驗證的 6.30 差，這也正常：它是 18 個候選裡驗證分數最好的，多少帶了運氣。這份資料的雜訊標準差是 6，再厲害的模型，誤差也很難低於 6。' },
        { type: 'table', head: ['看到的現象', '可能的原因', '怎麼辦'], rows: [
          ['訓練誤差低、驗證誤差高，係數很大', 'α 太小，過擬合', '把 α 加大'],
          ['訓練與驗證誤差都高，係數都接近 0', 'α 太大，欠擬合', '把 α 減小'],
          ['驗證誤差最小的 α 在清單最邊邊', '試的範圍不夠', '往那個方向再加幾個 α'],
          ['Lasso 每換一個種子，留下的特徵就不同', '有相似的特徵，或資料太少', '改用 Elastic Net，或蒐集更多資料；不要把名單當結論'],
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ml07-e-one', title: '一個係數，兩種懲罰', description: '兩週的資料，把 w 從 -1 到 6 一個一個試，找出總成本最小的；旁邊是 scikit-learn 的答案。格式裡的 `z` 讓四捨五入後的 `-0.00` 也印成 `0.00`。', code: { Python: code`import numpy as np
from sklearn.linear_model import Lasso, Ridge

x = np.array([-1.0, 1.0])   # talks, compared with the mean
y = np.array([-4.0, 4.0])   # sales, compared with the mean
X = x.reshape(-1, 1)        # scikit-learn wants a table
w = np.arange(-100, 601) / 100   # -1.00, -0.99, ... 6.00
miss = (y - w[:, None] * x) ** 2  # one row per w
total, half_mean = miss.sum(axis=1), miss.mean(axis=1) / 2

print("alpha  ridge  (sklearn)  lasso  (sklearn)")
for alpha in [1, 2, 3, 4, 30]:
    r = w[np.argmin(total + alpha * w ** 2)]
    l = w[np.argmin(half_mean + alpha * np.abs(w))]
    ridge = Ridge(alpha=alpha, fit_intercept=False).fit(X, y)
    lasso = Lasso(alpha=alpha, fit_intercept=False).fit(X, y)
    print(f"{alpha:5} {r:6.2f} {ridge.coef_[0]:9.4f}"
          f" {l:z7.2f} {lasso.coef_[0]:z9.4f}")` }, output: 'alpha  ridge  (sklearn)  lasso  (sklearn)\n    1   2.67    2.6667    3.00    3.0000\n    2   2.00    2.0000    2.00    2.0000\n    3   1.60    1.6000    1.00    1.0000\n    4   1.33    1.3333    0.00    0.0000\n   30   0.25    0.2500    0.00    0.0000' },
    { id: 'ml07-e-ridge', title: 'Ridge：α 從 0 到 1000', description: '20 列訓練、30 列驗證，第 1 欄幾乎重複第 0 欄；每個 α 印出前三個係數、平方和與兩份 MSE。', code: { Python: code`import numpy as np
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(4)
X = rng.uniform(0, 10, size=(50, 9))        # 9 columns, 50 weeks
X[:, 1] = X[:, 0] + rng.normal(0, 0.5, 50)  # 1 nearly repeats 0
y = 2 * X[:, 0] + X[:, 2] + rng.normal(0, 6, 50)
X_train, y_train = X[:20], y[:20]
X_val, y_val = X[20:], y[20:]

print(" alpha  col 0  col 1  col 2   size  train    val")
for alpha in [0, 0.1, 1, 10, 100, 1000]:
    last = Ridge(alpha=alpha) if alpha else LinearRegression()
    model = make_pipeline(StandardScaler(), last)
    model.fit(X_train, y_train)
    w = model[-1].coef_
    train, val = [mean_squared_error(b, model.predict(A))
                  for A, b in [(X_train, y_train), (X_val, y_val)]]
    print(f"{alpha:6} {w[0]:6.2f} {w[1]:6.2f} {w[2]:6.2f}"
          f" {(w ** 2).sum():6.1f} {train:6.1f} {val:6.1f}")` }, output: ' alpha  col 0  col 1  col 2   size  train    val\n     0  12.09  -5.22   3.94  206.7    8.0   52.4\n   0.1   7.42  -0.43   3.88   86.3    8.2   48.8\n     1   4.08   2.71   3.54   48.4    8.8   43.2\n    10   2.60   2.46   2.01   19.6   14.7   30.2\n   100   0.86   0.86   0.40    1.9   40.9   43.4\n  1000   0.12   0.12   0.04    0.0   59.8   57.5' },
    { id: 'ml07-e-lasso', title: 'Lasso 留下誰？', description: '同一張表的前半與後半各訓練一次；印出第 0、1 欄的係數，與不是 0 的欄位編號。`z` 讓 `-0.00` 也印成 `0.00`。', code: { Python: code`import numpy as np
from sklearn.linear_model import ElasticNet, Lasso, Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(5)
X = rng.uniform(0, 10, size=(50, 9))
X[:, 1] = X[:, 0] + rng.normal(0, 0.5, 50)  # 1 nearly repeats 0
y = 2 * X[:, 0] + X[:, 2] + rng.normal(0, 6, 50)

def weights(last, rows):
    model = make_pipeline(StandardScaler(), last)
    return model.fit(X[rows], y[rows])[-1].coef_

first, second = np.arange(50) < 25, np.arange(50) >= 25
for name, last in [("ridge 10", Ridge(alpha=10)),
                   ("lasso 1", Lasso(alpha=1)),
                   ("lasso 2", Lasso(alpha=2)),
                   ("elastic 1", ElasticNet(alpha=1, l1_ratio=0.5))]:
    for part, rows in [("first", first), ("second", second)]:
        w = weights(last, rows)
        kept = np.flatnonzero(w).tolist()
        print(f"{name:9} {part:6} {w[0]:z5.2f} {w[1]:z5.2f}  {kept}")` }, output: 'ridge 10  first   1.99  2.30  [0, 1, 2, 3, 4, 5, 6, 7, 8]\nridge 10  second  2.93  2.84  [0, 1, 2, 3, 4, 5, 6, 7, 8]\nlasso 1   first   0.00  4.11  [1, 3, 4, 7, 8]\nlasso 1   second  5.77  0.00  [0, 2, 4, 5, 8]\nlasso 2   first   0.00  3.15  [1]\nlasso 2   second  4.89  0.00  [0, 8]\nelastic 1 first   1.70  1.94  [0, 1, 3, 4, 5, 7, 8]\nelastic 1 second  2.60  2.45  [0, 1, 2, 3, 4, 5, 7, 8]' },
    { id: 'ml07-e-scale', title: '公尺與公分', description: '同一個長度的兩種單位，同樣的 Ridge，標準化前後的係數，與 1.2 公尺的書架的預測。', code: { Python: code`import numpy as np
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(6)
metre = rng.uniform(0.3, 1.5, 30).round(2)  # shelf length
sold = 20 + 20 * metre + rng.normal(0, 4, 30)
tables = {"m": metre.reshape(-1, 1),
          "cm": (metre * 100).reshape(-1, 1)}
new = {"m": [[1.2]], "cm": [[120]]}         # the same shelf

for scale in [False, True]:
    print("scaled:" if scale else "not scaled:")
    for unit, X in tables.items():
        steps = [StandardScaler()] if scale else []
        model = make_pipeline(*steps, Ridge(alpha=3)).fit(X, sold)
        w, said = model[-1].coef_[0], model.predict(new[unit])[0]
        print(f"  {unit:2} coefficient {w:7.4f}, 1.2 m: {said:.2f}")` }, output: 'not scaled:\n  m  coefficient 12.2619, 1.2 m: 42.01\n  cm coefficient  0.2183, 1.2 m: 45.12\nscaled:\n  m  coefficient  7.1042, 1.2 m: 44.47\n  cm coefficient  7.1042, 1.2 m: 44.47' },
    { id: 'ml07-e-alpha', title: '從選 α 到報告測試誤差', description: 'Ridge 與 Lasso 各試 9 個 α，用驗證集選一個，測試集只用一次，並和兩個對照比較。', code: { Python: code`import numpy as np
from sklearn.dummy import DummyRegressor
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.metrics import mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(6)
X = rng.uniform(0, 10, size=(60, 9))
y = 2 * X[:, 0] + X[:, 2] + rng.normal(0, 6, 60)
parts = [(X[a:b], y[a:b]) for a, b in [(0, 20), (20, 40), (40, 60)]]
train, val, test = parts

def rmse(last, part):
    model = make_pipeline(StandardScaler(), last).fit(*train)
    return mean_squared_error(part[1], model.predict(part[0])) ** 0.5

alphas = [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100]
best = min((rmse(kind(alpha=a), val), kind.__name__, a)
           for kind in [Ridge, Lasso] for a in alphas)
print(f"chosen on validation: {best[1]}, alpha {best[2]},"
      f" RMSE {best[0]:.2f}")
kinds = {"Ridge": Ridge, "Lasso": Lasso}
chosen = kinds[best[1]](alpha=best[2])
print("test RMSE, once:")
for name, last in [("chosen", chosen), ("no penalty", LinearRegression()),
                   ("always the mean", DummyRegressor())]:
    print(f"  {name:15} {rmse(last, test):.2f}")` }, output: 'chosen on validation: Lasso, alpha 1, RMSE 6.30\ntest RMSE, once:\n  chosen          7.20\n  no penalty      8.26\n  always the mean 10.23' },
  ],
  ml: {
    datasets: [visitors, weeks, shelves],
    explorers: [
      { type: 'regression', id: 'ml07-visitors-explorer', title: '多項式的次數與係數', description: '把次數從 1 調到 9，看「模型的係數」怎麼變大；再把模型改成 Ridge，看懲罰怎麼把它們壓回來。', dataset: 'ml07-visitors', views: ['model', 'table'], regression: curve(1, { kind: 'ols' }) },
      { type: 'regression', id: 'ml07-weeks-explorer', title: '十個特徵的書店', description: '在「正則化強度」拉動 α，比較 Ridge、Lasso 與 Elastic Net 的係數；在「訓練與評分」看分數。', dataset: 'ml07-weeks', views: ['penalty', 'model', 'table'], regression: weekly({ kind: 'ridge', alpha: 0.001 }) },
      { type: 'regression', id: 'ml07-shelves-explorer', title: '同一個長度，兩種單位', description: '架長有公尺與公分兩欄。一次只用其中一欄，看 Ridge 的係數怎麼受單位影響，再勾選「先把特徵標準化」。', dataset: 'ml07-shelves', views: ['model', 'table'], regression: shelf(['metres', 'cm', 'door'], 'none') },
    ],
    exercises: [
      {
        id: 'ml07-m-path', kind: 'table', title: '讀懂 Ridge 與 Lasso 的係數',
        statement: '用「十個特徵的書店」的「正則化強度」，先按「恢復預設設定」（種子 5、已標準化）。（一）模型是 Ridge，把 α 拉到 30，讀出客輪與下船旅客的係數。（二）模型改成 Lasso、α = 1，有哪些特徵的係數剛好是 0？（三）維持 Lasso，α 改成 3、種子改成 7，再讀一次客輪與下船旅客的係數。係數的容許誤差是 0.02。',
        blanks: [
          { id: 'ridge-ships', label: 'Ridge、α = 30：客輪的係數', query: { of: 'weight', dataset: 'ml07-weeks', regression: weekly({ kind: 'ridge', alpha: 30 }), term: 'ships' }, answer: 1.542, tolerance: 0.02 },
          { id: 'ridge-riders', label: 'Ridge、α = 30：下船旅客的係數', query: { of: 'weight', dataset: 'ml07-weeks', regression: weekly({ kind: 'ridge', alpha: 30 }), term: 'riders' }, answer: 1.407, tolerance: 0.02 },
          { id: 'zeros', label: 'Lasso、α = 1：係數剛好是 0 的特徵', query: { of: 'zero-weights', dataset: 'ml07-weeks', regression: weekly({ kind: 'lasso', alpha: 1 }) }, answer: '下船旅客、貼文、店貓露面、借傘、紙杯' },
          { id: 'lasso-ships', label: 'Lasso、α = 3、種子 7：客輪的係數', query: { of: 'weight', dataset: 'ml07-weeks', regression: weekly({ kind: 'lasso', alpha: 3 }, 7), term: 'ships' }, answer: 0, tolerance: 0.02 },
          { id: 'lasso-riders', label: 'Lasso、α = 3、種子 7：下船旅客的係數', query: { of: 'weight', dataset: 'ml07-weeks', regression: weekly({ kind: 'lasso', alpha: 3 }, 7), term: 'riders' }, answer: 2.223, tolerance: 0.02 },
        ],
        hints: ['係數寫在長條的旁邊；展開「每一個 α 的係數」也找得到。', '長條圖下方的說明會列出「係數剛好是 0 的特徵」，可以照抄。', '第三部分記得改兩個地方：α 與「切分的亂數種子」。'],
        explanation: 'Ridge 讓客輪與下船旅客平分功勞：1.542 與 1.407，兩個都不是 0。Lasso 在 α = 1 時歸零五個特徵。換成種子 7，Lasso 留下的是下船旅客（2.223），客輪變成 0：這是兩個相似的特徵在競爭，不是客輪突然沒用了。',
        mistakes: [
          { answer: { 'ridge-ships': '7.887', 'ridge-riders': '-2.044', zeros: '下船旅客、貼文、店貓露面、借傘、紙杯', 'lasso-ships': '0', 'lasso-riders': '2.223' }, why: '沒有把 α 拉到 30，讀到一開始 α = 0.001 的係數。' },
          { answer: { 'ridge-ships': '1.542', 'ridge-riders': '1.407', zeros: '下船旅客、貼文、海報、亮燈、店貓露面、借傘、紙杯', 'lasso-ships': '1.078', 'lasso-riders': '0' }, why: '第二部分看成 α = 3，第三部分忘了把種子改成 7。' },
        ],
      },
      {
        id: 'ml07-m-alpha', kind: 'table', title: '用驗證集選 α',
        statement: '用「十個特徵的書店」，先按「恢復預設設定」（種子 5、已標準化）。在「正則化強度」展開「每一個 α 的誤差」，替 Ridge 選出驗證集 MSE 最小的 α，並寫下那個 α 的測試集 MSE；再把模型改成 Lasso，做一樣的事。最後切到「訓練與評分」，把模型改成「線性迴歸（不加懲罰）」，讀出測試集 MSE 當對照。MSE 的容許誤差是 0.5。',
        blanks: [
          { id: 'ridge-alpha', label: 'Ridge：選出的 α', query: { of: 'best-alpha', dataset: 'ml07-weeks', regression: weekly({ kind: 'ridge', alpha: 1 }), part: 'validation' }, answer: 30 },
          { id: 'ridge-test', label: 'Ridge：測試集 MSE', query: { of: 'regression-score', dataset: 'ml07-weeks', regression: weekly({ kind: 'ridge', alpha: 30 }), part: 'test', metric: 'mse' }, answer: 92.854, tolerance: 0.5 },
          { id: 'lasso-alpha', label: 'Lasso：選出的 α', query: { of: 'best-alpha', dataset: 'ml07-weeks', regression: weekly({ kind: 'lasso', alpha: 1 }), part: 'validation' }, answer: 3 },
          { id: 'lasso-test', label: 'Lasso：測試集 MSE', query: { of: 'regression-score', dataset: 'ml07-weeks', regression: weekly({ kind: 'lasso', alpha: 3 }), part: 'test', metric: 'mse' }, answer: 106.003, tolerance: 0.5 },
          { id: 'plain-test', label: '不加懲罰：測試集 MSE', query: { of: 'regression-score', dataset: 'ml07-weeks', regression: weekly({ kind: 'ols' }), part: 'test', metric: 'mse' }, answer: 126.746, tolerance: 0.5 },
        ],
        hints: ['表格有三欄誤差：選 α 只看「驗證集 MSE」，選定之後才看同一列的「測試集 MSE」。', '測試集 MSE 最小的 α 可能是另一個，那不是答案。', '「訓練與評分」的分數表也有三列，對照組要讀「測試集」那一列。'],
        explanation: 'Ridge 在 α = 30 時驗證集 MSE 最小（129.206），測試集是 92.854。Lasso 在 α = 3 時驗證集 MSE 最小（130.088），測試集是 106.003。兩者都比不加懲罰的 126.746 好。若偷看測試集，會選成 10 與 1，報告出來的誤差會太樂觀。',
        mistakes: [
          { answer: { 'ridge-alpha': '10', 'ridge-test': '67.845', 'lasso-alpha': '1', 'lasso-test': '49.299', 'plain-test': '126.746' }, why: '用測試集 MSE 選 α：測試集變成了驗證集，分數會偏樂觀。' },
          { answer: { 'ridge-alpha': '0.001', 'ridge-test': '126.717', 'lasso-alpha': '0.001', 'lasso-test': '126.594', 'plain-test': '126.746' }, why: '用訓練集 MSE 選 α：它永遠選最小的 α，等於沒有懲罰。' },
          { answer: { 'ridge-alpha': '30', 'ridge-test': '129.206', 'lasso-alpha': '3', 'lasso-test': '130.088', 'plain-test': '292.222' }, why: 'α 選對了，但 MSE 抄成驗證集那一欄。' },
        ],
      },
      {
        id: 'ml07-m-scale', kind: 'table', title: '換個單位，懲罰就變了',
        statement: '用「同一個長度，兩種單位」的「訓練與評分」，先按「恢復預設設定」（Ridge、α = 3、沒有標準化）。（一）取消勾選「架長（公分）」，讀出「架長（公尺）」的係數。（二）勾回「架長（公分）」、取消「架長（公尺）」，讀出「架長（公分）」的係數，並讀出「離門口」的係數。（三）勾選「先把特徵標準化」，再讀一次「架長（公分）」的係數。寫到小數第三位，容許誤差 0.005。',
        blanks: [
          { id: 'metres', label: '沒有標準化、只用公尺：架長的係數', query: { of: 'weight', dataset: 'ml07-shelves', regression: shelf(['metres', 'door'], 'none'), term: 'metres' }, answer: 8.55, tolerance: 0.005 },
          { id: 'cm', label: '沒有標準化、只用公分：架長的係數', query: { of: 'weight', dataset: 'ml07-shelves', regression: shelf(['cm', 'door'], 'none'), term: 'cm' }, answer: 0.184, tolerance: 0.005 },
          { id: 'door', label: '沒有標準化、只用公分：離門口的係數', query: { of: 'weight', dataset: 'ml07-shelves', regression: shelf(['cm', 'door'], 'none'), term: 'door' }, answer: -1.411, tolerance: 0.005 },
          { id: 'scaled', label: '標準化、只用公分：架長的係數', query: { of: 'weight', dataset: 'ml07-shelves', regression: shelf(['cm', 'door'], 'standard'), term: 'cm' }, answer: 4.949, tolerance: 0.005 },
        ],
        hints: ['係數在「模型的係數」表裡，不是「模型的分數」表。', '兩欄架長一次只留一欄；「離門口」一直勾著。', '負數要寫負號，用鍵盤的減號 `-` 就可以。'],
        explanation: '公尺的係數是 8.55，換算成公分應該是 0.0855，但公分自己訓練出來是 0.184，兩倍多：同樣的 α，公尺被罰得重，公分幾乎沒被罰。離門口的係數是 −1.411。標準化以後，公尺與公分都是 4.949，跟單位無關了。',
        mistakes: [
          { answer: { metres: '8.55', cm: '0.086', door: '-1.411', scaled: '4.949' }, why: '直接把公尺的係數除以 100，以為換單位只是換算；加了懲罰以後不是這樣。' },
          { answer: { metres: '0.002', cm: '0.184', door: '-1.411', scaled: '2.593' }, why: '兩欄架長都勾著就讀數字，功勞被兩欄分掉了。' },
          { answer: { metres: '8.55', cm: '0.184', door: '1.411', scaled: '4.949' }, why: '漏了負號：離門口越遠，賣得越少。' },
        ],
      },
      {
        id: 'ml07-m-choose', kind: 'classify', title: '該選哪一種懲罰？',
        statement: '書店遇到下面的情況，Ridge、Lasso、Elastic Net 各適合哪一個？選最符合需求的那一種。',
        categories: ['Ridge', 'Lasso', 'Elastic Net'],
        items: [
          { id: 'ml07-c-sensors', text: '八個特徵，店長確定每一個多少都有影響，希望全部留著，只要預測不要亂跳', answer: 0, why: '要全部留著、只求穩定，用會縮小但不歸零的 Ridge。' },
          { id: 'ml07-c-short', text: '六十個互不相干的特徵，猜想有用的不到五個，想知道以後只要記錄哪幾個', answer: 1, why: '要一份短名單，而且特徵彼此不相似，用會歸零的 Lasso。' },
          { id: 'ml07-c-groups', text: '六十個特徵裡有許多成組的相似欄位（客輪、渡輪、下船人數……），想丟掉沒用的，但相似的欄位要一起留下', answer: 2, why: '既要歸零又要讓相似的特徵一起留，用混合兩種懲罰的 Elastic Net。' },
          { id: 'ml07-c-twins', text: '只有兩個特徵，相關係數 0.97，線性迴歸給出一正一負的大係數；兩個都想留，讓它們平分', answer: 0, why: 'L2 討厭大數字，會讓相似的特徵平分係數；不需要歸零，Ridge 就夠。' },
          { id: 'ml07-c-cost', text: '每多記錄一欄都要花店員時間，各欄之間沒什麼關係；寧可誤差大一點，也要欄位越少越好', answer: 1, why: '目的是減少欄位，要用會把係數變成 0 的 Lasso，α 可以再調大一點。' },
          { id: 'ml07-c-unstable', text: '已經用 Lasso 挑特徵，但每換一個種子，就在兩個相似的欄位裡隨機留一個；想讓名單穩定，又仍要丟掉沒用的', answer: 2, why: '加入一部分 L2，相似的欄位會一起留下，L1 仍會丟掉沒用的：Elastic Net。' },
        ],
        hints: ['先問：需不需要讓一些係數剛好是 0？不需要就是 Ridge。', '需要歸零的話，再問：有沒有成組的相似特徵要一起留？'],
        explanation: '不用歸零、只求穩定：Ridge。要歸零、特徵不相似：Lasso。要歸零、又有成組相似的特徵：Elastic Net。實際上三種都便宜，常常全部試過，再用驗證集比較。',
        mistakes: [
          { answer: { 'ml07-c-sensors': '1', 'ml07-c-short': '1', 'ml07-c-groups': '1', 'ml07-c-twins': '1', 'ml07-c-cost': '1', 'ml07-c-unstable': '1' }, why: '以為 Lasso 會自動挑特徵，所以永遠比較好。' },
          { answer: { 'ml07-c-sensors': '0', 'ml07-c-short': '0', 'ml07-c-groups': '2', 'ml07-c-twins': '0', 'ml07-c-cost': '0', 'ml07-c-unstable': '2' }, why: '以為 Ridge 的 α 夠大也能把係數變成 0，用它來挑特徵。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml07-x-one', title: '一個特徵的 Ridge 與 Lasso',
      statement: '讀入 α 與一個特徵 x、目標 y。先把 x 標準化（減平均，除以標準差，標準差除以 n），再算出三個係數：不加懲罰的線性迴歸、Ridge 與 Lasso。懲罰的定義和課文相同（Ridge 配誤差平方和，Lasso 配誤差平方平均的一半），截距不受懲罰。',
      inputFormat: '三行：第一行是 α；第二行是 x，第三行是 y，數字之間以空白分隔，x 與 y 一樣多個。',
      outputFormat: '三行：`ols 係數`、`ridge 係數`、`lasso 係數`，係數印到小數第二位，結果是 0 時印 `0.00`，不印 `-0.00`。x 全部相同時，只印一行 `no spread`。',
      constraints: ['0 ≤ α ≤ 1000', 'x 與 y 各有 2 到 100 個數字', 'α 是 0 時，三個係數相同'],
      samples: [
        { kind: 'normal', input: '1\n1 2 3 4 5\n10 14 12 18 21\n', output: 'ols 3.68\nridge 3.06\nlasso 2.68', note: '標準化後的線性迴歸係數是 3.68；5 列、α = 1，Ridge 是 3.68 × 5 ÷ 6，Lasso 是 3.68 − 1' },
      ],
      tests: [
        { kind: 'normal', input: '3\n10 20 30 40\n30 28 25 24\n', output: 'ols -2.35\nridge -1.34\nlasso 0.00', note: '係數是負的：Lasso 往 0 走 3，會走過頭，停在 0' },
        { kind: 'normal', input: '2\n10 20 30 40\n30 28 25 24\n', output: 'ols -2.35\nridge -1.57\nlasso -0.35', note: '同一份資料、α = 2：Lasso 還剩 -0.35，正負號要保留' },
        { kind: 'edge', input: '4\n-1 1\n-4 4\n', output: 'ols 4.00\nridge 1.33\nlasso 0.00', note: '課文的兩週：Lasso 剛好歸零' },
        { kind: 'edge', input: '0\n100 300\n7 3\n', output: 'ols -2.00\nridge -2.00\nlasso -2.00', note: 'α = 0 等於沒有懲罰，三個一樣' },
        { kind: 'error', input: '1\n5 5 5\n1 2 3\n', output: 'no spread', note: 'x 全部相同，沒有辦法標準化' },
      ],
      hints: [
        '課文第二節的規律：標準化的單一特徵，Ridge 是「線性迴歸的係數 × n ÷（n ＋ α）」，Lasso 是「往 0 走 α，走過頭就停在 0」。',
        '不加懲罰的係數，是「標準化的 x」乘上「y 減平均」，再取平均。',
        '常見錯誤（測資會抓到）：Lasso 直接減 α，沒有處理負的係數，或減過頭變成另一個正負號；標準差除以 n − 1。',
      ],
      solution: { Python: code`import sys
import numpy as np

alpha = float(sys.stdin.readline())
x = np.array(sys.stdin.readline().split(), dtype=float)
y = np.array(sys.stdin.readline().split(), dtype=float)

if x.std() == 0:
    print("no spread")
else:
    n = len(x)
    z = (x - x.mean()) / x.std()         # 標準化，除以 n
    ols = (z * (y - y.mean())).mean()
    ridge = ols * n / (n + alpha)        # 縮小，不會變成 0
    size = max(abs(ols) - alpha, 0)      # 往 0 走 alpha，走過頭就停在 0
    lasso = size if ols > 0 else -size
    print(f"ols {ols:z.2f}")
    print(f"ridge {ridge:z.2f}")
    print(f"lasso {lasso:z.2f}")     # z：-0.00 印成 0.00` },
      judge: 'none',
    },
    {
      id: 'ml07-x-select', title: '用 Lasso 挑出特徵',
      statement: '讀入 α 與一份 CSV，最後一欄 `sales` 是要預測的目標，其他欄都是數值特徵。把特徵標準化後，用 scikit-learn 的 `Lasso` 在全部的列上訓練，印出係數不是 0 的特徵。（這一題只練習挑特徵，所以不切分。）',
      inputFormat: '第一行是 α，第二行是欄名，之後每行一列資料。',
      outputFormat: '每行印一個留下的特徵與它的係數（標準化後的，小數第二位），依係數的絕對值從大到小。一個都沒有留下時印 `none`。資料少於 3 列時印 `not enough rows`。',
      constraints: ['0.1 ≤ α ≤ 100', '1 到 8 個特徵，最多 100 列，沒有缺值', '留下的特徵，係數的絕對值都不相同'],
      samples: [
        { kind: 'normal', input: '2\ntalks,ships,riders,metres,posts,sales\n5,10,355,2.4,3,62\n6,10,351,0.9,3,61\n1,14,539,1.6,0,59\n1,19,757,2.6,5,73\n5,14,502,2.0,10,76\n5,22,812,1.1,9,74\n3,8,338,0.6,11,37\n1,15,489,2.9,12,66\n5,16,629,0.9,0,66\n3,24,986,1.6,11,74\n', output: 'ships 5.99\nmetres 2.78\ntalks 1.58', note: 'riders 幾乎是 ships 的翻版，只留下一個；posts 歸零。沒有標準化的話，五欄都會留下' },
      ],
      tests: [
        { kind: 'normal', input: '2\ntalks,ships,riders,metres,posts,sales\n6,12,509,1.5,10,69\n4,22,901,0.8,5,56\n4,23,926,2.5,7,81\n6,8,264,0.7,0,59\n4,16,638,2.6,9,77\n5,21,882,1.9,12,73\n5,10,319,0.6,9,54\n1,21,813,0.4,2,48\n0,10,286,1.5,8,40\n2,15,523,0.3,4,54\n', output: 'metres 5.90\ntalks 4.83\nriders 2.22', note: '這次留下的是 riders；沒有標準化會多留 posts' },
        { kind: 'normal', input: '2\ntalks,idle,metres,posts,sales\n5,22,0.3,1,51\n2,16,2.7,5,66\n1,13,1.7,14,59\n6,15,0.7,6,59\n1,16,2.5,10,69\n2,16,1.3,10,51\n4,22,2.6,9,55\n5,21,1.0,13,58\n4,13,2.7,4,85\n6,14,0.3,0,63\n', output: 'metres 3.08\nidle -2.96\nposts -0.69', note: '有負的係數：要依絕對值排序，印出時保留負號' },
        { kind: 'edge', input: '1\ntalks,ships,sales\n2,10,40\n2,14,52\n2,18,61\n2,22,77\n', output: 'ships 12.42', note: 'talks 全部一樣，標準化後都是 0，係數也是 0' },
        { kind: 'edge', input: '50\ntalks,ships,sales\n1,10,40\n3,14,52\n2,18,61\n6,22,77\n', output: 'none', note: 'α 太大，全部歸零' },
        { kind: 'error', input: '1\ntalks,ships,sales\n2,10,40\n', output: 'not enough rows', note: '只有一列，印 not enough rows' },
      ],
      hints: [
        '先用 `sys.stdin.readline()` 讀 α，剩下的交給 `pd.read_csv(sys.stdin)`。',
        '`make_pipeline(StandardScaler(), Lasso(alpha=alpha, max_iter=100000))`；訓練後用 `model[-1].coef_` 取出係數。',
        '常見錯誤（測資會抓到）：忘了標準化，單位大的欄位就被放過；排序時忘了取絕對值。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.linear_model import Lasso
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

alpha = float(sys.stdin.readline())
table = pd.read_csv(sys.stdin)
X, y = table.drop(columns="sales"), table["sales"]

if len(table) < 3:
    print("not enough rows")
else:
    model = make_pipeline(StandardScaler(),
                          Lasso(alpha=alpha, max_iter=100000))
    model.fit(X, y)
    kept = [(name, w) for name, w in zip(X.columns, model[-1].coef_)
            if w != 0]
    for name, w in sorted(kept, key=lambda pair: -abs(pair[1])):
        print(f"{name} {w:.2f}")
    if not kept:
        print("none")` },
      judge: 'none',
    },
    {
      id: 'ml07-x-alpha', title: '選 α，再誠實地報告',
      statement: '讀入一份已經切好的 CSV，`part` 欄是 `train`、`val` 或 `test`，`sales` 欄是目標，其他欄都是數值特徵。對 α = 0.1、1、10、100，各用訓練集訓練一個「標準化 ＋ Ridge」的模型，選出驗證集 MSE 最小的 α；平手時選比較大的（比較單純的模型）。印出選中的 α、它的驗證集 MSE 與測試集 MSE。',
      inputFormat: '第一行是欄名，之後每行一列。三份的列可能交錯。',
      outputFormat: '三行：`alpha α`、`val MSE`、`test MSE`，MSE 印到小數第二位。沒有任何驗證集的列時，只印 `no validation rows`。',
      constraints: ['訓練集至少 3 列，測試集至少 1 列', '沒有缺值', '兩個 MSE 相差不到 0.000000001 算平手'],
      samples: [
        { kind: 'normal', input: 'part,talks,ships,riders,cups,sales\ntrain,6,19,361,35,68\ntrain,4,15,411,44,36\ntrain,4,12,445,49,61\ntrain,5,24,285,32,69\ntrain,1,11,279,31,40\ntrain,2,21,527,50,64\ntrain,1,9,630,69,41\nval,0,22,855,86,40\nval,3,10,847,84,62\nval,4,17,364,33,69\nval,6,16,283,22,73\ntest,1,24,826,86,53\ntest,6,23,177,12,62\ntest,5,8,473,44,36\ntest,3,23,570,52,64\ntest,2,23,873,89,64\n', output: 'alpha 10\nval 174.83\ntest 69.13', note: '驗證集選 10；若用測試集選會選到 1，用訓練集選會選到 0.1' },
      ],
      tests: [
        { kind: 'normal', input: 'part,talks,ships,riders,cups,sales\ntrain,6,17,795,84,74\ntrain,5,12,717,65,57\ntrain,4,12,766,82,61\ntrain,0,24,514,51,49\ntrain,2,22,442,44,58\ntrain,1,23,729,72,43\ntrain,0,12,598,55,39\nval,0,13,235,29,45\nval,3,9,325,29,52\nval,5,19,871,86,73\nval,4,9,813,84,56\ntest,2,15,192,15,60\ntest,2,14,406,35,34\ntest,4,16,710,70,56\ntest,5,10,257,24,47\ntest,0,17,545,52,42\n', output: 'alpha 1\nval 25.55\ntest 134.57', note: '驗證集選 1；測試誤差比驗證誤差大很多，照樣誠實印出來' },
        { kind: 'normal', input: 'part,talks,sales\ntest,4,50\nval,1,30\ntrain,0,20\nval,6,80\ntrain,2,40\ntrain,5,70\ntest,3,55\ntrain,3,50\n', output: 'alpha 0.1\nval 0.43\ntest 59.53', note: '三份交錯；訓練資料剛好在一條直線上，不需要懲罰' },
        { kind: 'edge', input: 'part,talks,sales\ntrain,3,40\ntrain,3,50\ntrain,3,60\nval,1,45\nval,5,52\ntest,2,70\ntest,4,50\n', output: 'alpha 100\nval 14.50\ntest 200.00', note: '特徵在訓練集裡全部一樣，四個 α 平手，選最大的 100' },
        { kind: 'error', input: 'part,talks,ships,sales\ntrain,1,10,40\ntrain,3,14,55\ntrain,5,9,50\ntest,2,12,48\n', output: 'no validation rows', note: '沒有驗證集，不能選 α' },
      ],
      hints: [
        '標準化的平均與標準差只能從訓練集學：把 `StandardScaler()` 和 `Ridge` 放進 `make_pipeline`，只對訓練集 `fit`。',
        '從最大的 α 開始試，只有明顯比較小時才換掉，平手自然會留下大的。',
        '常見錯誤（測資會抓到）：用測試集或訓練集選 α、用全部的列做標準化、最後印錯哪一份的 MSE。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

table = pd.read_csv(sys.stdin)
names = [c for c in table.columns if c not in ("part", "sales")]
parts = {p: table[table["part"] == p] for p in ("train", "val", "test")}

if parts["val"].empty:
    print("no validation rows")
else:
    best = None
    for alpha in [100, 10, 1, 0.1]:       # 大的先試，平手時保留大的
        model = make_pipeline(StandardScaler(), Ridge(alpha=alpha))
        model.fit(parts["train"][names], parts["train"]["sales"])
        mse = {p: mean_squared_error(t["sales"], model.predict(t[names]))
               for p, t in parts.items()}
        if best is None or mse["val"] < best["val"] - 1e-9:
            best, chosen = mse, alpha
    print(f"alpha {chosen}")
    print(f"val {best['val']:.2f}")
    print(f"test {best['test']:.2f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml07-q-strong', prompt: '一個 Ridge 模型（特徵已標準化），把 α 從 1 一路加大到 1000。下列何者一定會發生？',
      options: ['驗證集的誤差越來越低，因為過擬合被壓住了', '沒有用的特徵係數剛好變成 0，有用的維持原樣', '訓練集的誤差變高，係數整體縮小，預測越來越接近每次都猜平均', '截距也被壓到 0，所以預測越來越接近 0'],
      answer: 2, explanation: 'α 越大，係數越小，模型越不能貼合訓練資料，所以訓練誤差上升；係數接近 0 時只剩截距，也就是訓練集的平均。驗證誤差通常先降後升，α 太大就欠擬合。Ridge 的係數會很小但不會剛好是 0，那是 Lasso。截距不受懲罰，所以預測趨近平均，不是趨近 0。',
    },
    {
      id: 'ml07-q-byhand', prompt: '只有一個係數 w。Ridge 的總成本是 2 ×（4 − w）² ＋ 6 × w²，Lasso 的總成本是（4 − w）² ÷ 2 ＋ 6 × |w|。只考慮 w = 0、1、2、3、4，兩者各會選哪一個 w？',
      options: ['Ridge 選 1，Lasso 選 0', '兩者都選 4，因為 w = 4 時誤差是 0', '兩者都選 0，因為 α = 6 很大', 'Ridge 選 0，Lasso 選 1'],
      answer: 0, explanation: 'Ridge 在 w = 0 到 4 的總成本是 32、24、32、56、96，最小在 w = 1。Lasso 是 8、10.5、14、18.5、24，最小在 w = 0。選 4 是只看誤差，忘了懲罰。L2 在 0 附近幾乎免費，所以 Ridge 停在 0 以外；L1 每走一步都要付一樣的錢，才會停在剛好 0，最後一個選項把兩者弄反了。',
    },
    {
      id: 'ml07-q-code', prompt: '這段程式想選出 Ridge 的 α，問題在哪裡？',
      code: { language: 'Python', text: 'def mse(alpha):\n    model = make_pipeline(StandardScaler(), Ridge(alpha=alpha))\n    model.fit(X_train, y_train)\n    said = model.predict(X_train)\n    return mean_squared_error(y_train, said)\n\nbest = min([0.01, 0.1, 1, 10, 100], key=mse)' },
      options: ['`StandardScaler()` 要放在 `Ridge` 後面，不然係數會被縮放兩次', '應該用 `max` 而不是 `min`，因為 MSE 越大代表懲罰越有效', '沒有問題：Pipeline 只從訓練集學，所以沒有洩漏', '用訓練集的誤差選 α，永遠會選到最小的 0.01；應該改用驗證集'],
      answer: 3, explanation: '懲罰只會讓模型更不貼合訓練資料，所以訓練誤差永遠是 α 越小越低，這樣選等於不要懲罰。`predict` 與 `mean_squared_error` 都要換成驗證集。縮放必須在模型之前，順序沒錯；MSE 越小越好，`min` 也沒錯。程式確實沒有把驗證集或測試集洩漏進去，但「沒有洩漏」不等於「選法正確」。',
    },
    {
      id: 'ml07-q-zero', prompt: '客輪與下船旅客的相關係數是 0.96。Lasso 訓練完，客輪的係數是 1.08，下船旅客剛好是 0。哪個說法正確？',
      options: ['下船旅客和營業額沒有關係，以後可以確定它沒有用', '有了客輪之後，再留下船旅客帶來的好處抵不過懲罰；換一份訓練資料，留下的可能就換成下船旅客', '下船旅客的資料一定有錯，相關係數這麼高，係數不可能是 0', '應該把 α 加大，下船旅客的係數才會回來'],
      answer: 1, explanation: '兩個特徵說幾乎一樣的事，Lasso 留一個就夠，留哪個看這份訓練資料的運氣。係數是 0 不代表和營業額無關，它單獨看仍然有關係。資料沒有錯，正因為太相似才會只留一個。α 加大通常只會歸零更多特徵；想兩個都留，用 Ridge 或 Elastic Net。',
    },
    {
      id: 'ml07-q-table', prompt: '某個 Ridge 模型的結果：α = 0.1 時，訓練 MSE 40、驗證 MSE 210、測試 MSE 150；α = 10 時是 60、118、125；α = 100 時是 90、140、110；α = 1000 時是 150、205、200。應該選哪個 α，對外報告的 MSE 是多少？',
      options: ['α = 0.1，報告 40，因為訓練誤差最低', 'α = 100，報告 110，因為測試誤差最低', 'α = 10，報告 125：用驗證集選，再報告它的測試誤差', 'α = 10，報告 118：用驗證集選，所以報告驗證誤差'],
      answer: 2, explanation: '選 α 看驗證誤差，118 最小，所以選 10；報告的是選定之後的測試誤差 125。訓練誤差永遠偏好最小的 α，不能拿來選。用測試誤差選到 100，測試集就不再是沒看過的資料，110 會偏樂觀。118 也偏樂觀，因為 α = 10 就是靠它被選中的。',
    },
    {
      id: 'ml07-q-compare', prompt: '同一份資料，驗證集替 Ridge 選出 α = 30，替 Lasso 選出 α = 3。小美說：「Ridge 的懲罰是 Lasso 的十倍重。」對嗎？',
      options: ['對，α 就是懲罰的強度，30 是 3 的十倍', '不對，兩個 α 乘上的東西不同，也配不同算法的誤差，數字不能直接比', '不對，Lasso 會歸零，所以 Lasso 的懲罰永遠比 Ridge 重', '對，但只有在特徵標準化之後才對'],
      answer: 1, explanation: 'Ridge 的 α 乘在係數的平方和上，配的是誤差平方的總和；Lasso 的 α 乘在絕對值的和上，配的是誤差平方的平均的一半。單位不同，比大小沒有意義，標準化也不會改變這件事。Lasso 的 α 很小時幾乎沒有懲罰，所以「永遠比較重」也不對。要比的是兩個模型的驗證誤差。',
    },
    {
      id: 'ml07-q-unit', prompt: '一個沒有標準化的 Ridge 模型，有一欄「架長」用公尺記錄，係數被壓到原本的一半以下。把這一欄改成公分（數字變成 100 倍），α 不變，重新訓練，會怎樣？',
      options: ['係數剛好是原本的 1/100，預測完全不變', '係數變成原本的 100 倍，所以懲罰更重', '什麼都不變，因為 Ridge 會自動標準化', '這一欄幾乎不再受懲罰，預測會跟著改變'],
      answer: 3, explanation: '換成公分之後，只要很小的係數就能表達同樣的效果，平方之後更小，懲罰幾乎碰不到它，所以模型和預測都變了。沒有懲罰的線性迴歸才會剛好是 1/100、預測不變。數字變大，需要的係數是變小，不是變大。scikit-learn 的 `Ridge` 不會自動標準化，所以要自己加 `StandardScaler`。',
    },
    {
      id: 'ml07-q-elastic', prompt: '書店有 80 個特徵，其中好幾組是幾乎一樣的欄位，另外有很多欄大概沒有用。店長想把沒用的欄位丟掉，但同一組相似的欄位希望一起留、一起丟。先試哪一種最合適？',
      options: ['Elastic Net', 'Ridge，把 α 調到很大', 'Lasso，多換幾個種子直到滿意的名單出現', '線性迴歸，再把係數小於 0.01 的特徵刪掉'],
      answer: 0, explanation: 'Elastic Net 的 L1 會把沒用的歸零，L2 讓相似的特徵分到差不多的係數，一起留下。Ridge 的 α 再大也不會歸零。Lasso 會在一組裡隨機留一個，一直換種子到滿意，只是在挑自己想看的結果。線性迴歸遇到幾乎一樣的欄位，係數會一正一負地亂跑，大小不能當作有沒有用的依據。',
    },
  ],
};
