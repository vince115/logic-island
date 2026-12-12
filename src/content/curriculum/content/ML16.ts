import type { LessonContent } from '../schema';
import type { ClusterSpec } from '@/lib/ml/cluster';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML16 k-means 分群 (python-code + clustering-explorer, science environment). Two made-up tables: 90 members of 港邊書店
 * (visits a month, spending a visit, minutes a visit; three kinds of customer, no label) and 80 stalls on 港邊廣場 (a
 * small group in the middle, a ring around it). The explorers' numbers come from src/lib/ml/cluster.ts; the programs make
 * their own rows and are run by tests/python-science.test.ts.
 */
const members: MlDataset = {
  id: 'ml16-members', title: '港邊書店的 90 位會員', note: '每一列是一位會員最近半年的平均：每月來店幾次、每次花多少錢、每次待幾分鐘。沒有「這是哪一種客人」的欄；',
  columns: [
    { id: 'visits', label: '每月來店', type: 'number', unit: '次', decimals: 1 },
    { id: 'spend', label: '每次花費', type: 'number', unit: '元' },
    { id: 'stay', label: '每次停留', type: 'number', unit: '分鐘' },
  ],
  rows: [
    [9.6, 310, 19], [0.5, 1050, 47], [7.5, 340, 17], [3.7, 430, 30], [9.5, 420, 16], [3.8, 360, 41], [1.0, 1240, 67], [8.0, 210, 16],
    [1.6, 1200, 48], [2.5, 350, 42], [10.3, 290, 20], [1.6, 950, 46], [10.7, 320, 20], [1.8, 260, 34], [1.6, 1010, 73], [3.6, 310, 40],
    [3.4, 330, 36], [11.1, 290, 22], [4.0, 310, 34], [3.9, 270, 37], [3.6, 210, 36], [2.4, 1250, 48], [2.3, 1290, 49], [2.2, 1140, 43],
    [1.4, 1240, 50], [2.3, 1160, 71], [9.3, 300, 20], [3.0, 270, 34], [10.4, 410, 15], [9.4, 370, 18], [4.7, 290, 39], [9.2, 270, 21],
    [3.0, 260, 32], [2.4, 1400, 64], [8.1, 240, 18], [4.2, 300, 36], [9.3, 360, 19], [9.4, 290, 15], [2.1, 860, 39], [1.7, 1320, 46],
    [4.4, 370, 24], [9.8, 240, 23], [4.2, 350, 49], [3.4, 360, 42], [1.1, 1550, 60], [8.0, 270, 14], [6.5, 320, 29], [2.0, 1220, 54],
    [2.7, 1090, 54], [9.2, 330, 23], [4.3, 360, 40], [9.5, 260, 18], [3.6, 270, 35], [1.4, 820, 46], [2.0, 1300, 63], [3.7, 410, 33],
    [1.4, 1350, 32], [9.8, 320, 19], [2.3, 1130, 56], [9.3, 290, 16], [9.7, 340, 19], [2.6, 900, 60], [8.6, 270, 15], [2.7, 1180, 55],
    [2.5, 1200, 58], [9.8, 300, 23], [4.8, 320, 36], [3.6, 410, 40], [6.8, 300, 20], [10.3, 270, 23], [4.5, 410, 24], [7.5, 220, 18],
    [8.9, 270, 8], [8.4, 370, 13], [5.1, 340, 39], [9.8, 250, 22], [2.5, 1120, 54], [8.6, 320, 19], [4.1, 280, 24], [4.6, 280, 44],
    [3.9, 360, 23], [3.5, 320, 32], [2.5, 350, 27], [10.8, 350, 18], [9.0, 360, 13], [9.1, 400, 22], [3.5, 370, 44], [1.4, 1050, 51],
    [2.7, 1030, 48], [3.7, 320, 41],
  ],
};
const ring: MlDataset = {
  id: 'ml16-ring', title: '港邊廣場的 80 個攤位', note: '每一列是一個攤位在廣場平面圖上的位置（公尺）：舞台旁邊擠著一小群，外面再繞一大圈；',
  columns: [
    { id: 'x', label: '東西向', type: 'number', unit: '公尺', decimals: 1 },
    { id: 'y', label: '南北向', type: 'number', unit: '公尺', decimals: 1 },
  ],
  rows: [
    [51.1, 28.3], [40.6, 45.7], [49.3, 41.5], [46.1, 28.1], [41.5, 47.7], [54.6, 50.2], [51.0, 52.9], [47.1, 40.6],
    [58.2, 31.4], [49.4, 38.4], [52.8, 29.0], [61.7, 39.0], [50.0, 40.5], [51.8, 39.4], [42.9, 50.0], [47.9, 28.0],
    [37.4, 39.2], [42.5, 29.8], [52.9, 40.1], [40.9, 32.3], [60.2, 45.6], [49.5, 41.9], [48.0, 40.8], [61.1, 36.2],
    [50.3, 52.2], [52.9, 40.7], [49.4, 42.3], [42.7, 49.2], [50.4, 42.1], [51.3, 39.6], [55.3, 29.1], [57.1, 50.2],
    [51.0, 40.6], [51.2, 27.6], [38.8, 42.8], [47.7, 39.9], [55.0, 51.8], [62.3, 41.1], [50.6, 41.1], [52.1, 38.7],
    [44.8, 29.0], [52.4, 39.5], [45.3, 50.7], [37.5, 43.3], [42.0, 48.9], [52.7, 27.9], [61.2, 42.4], [52.5, 39.0],
    [42.0, 32.0], [52.2, 38.0], [57.7, 49.5], [48.8, 41.2], [51.8, 39.8], [56.2, 49.9], [45.7, 28.2], [49.8, 39.8],
    [46.0, 52.4], [42.6, 48.8], [51.9, 39.7], [39.1, 45.4], [50.9, 40.2], [50.3, 52.0], [38.9, 46.3], [44.8, 50.5],
    [60.4, 47.5], [39.2, 35.8], [50.1, 41.5], [58.7, 47.4], [47.6, 52.2], [38.2, 45.1], [57.7, 31.1], [50.8, 38.7],
    [41.5, 30.3], [50.7, 40.1], [47.1, 39.8], [56.5, 49.6], [38.5, 37.2], [58.8, 31.6], [40.1, 32.2], [51.8, 27.7],
  ],
};

const both = ['visits', 'spend'];
/** The steps explorer's k-means: standardized, from rows 4, 6 and 10 (three browsing members). */
const steps: ClusterSpec = { features: both, scale: 'standard', k: 3, init: { rows: [4, 6, 10] } };
const raw: ClusterSpec = { ...steps, scale: 'none' };
/** The elbow and silhouette explorer's: k-means++ from seed 1, the best of ten starts. */
const choose: ClusterSpec = { features: both, scale: 'standard', k: 3, init: { plus: 1 }, restarts: 10 };
const stalls: ClusterSpec = { features: ['x', 'y'], scale: 'none', k: 2, init: { rows: [1, 2] } };

export const ML16: LessonContent = {
  lessonId: 'ML16',
  motivation: '港邊書店想替會員設計三種優惠，可是沒有人知道會員可以分成哪幾種：帳上只有每月來幾次、每次花多少錢、每次待多久，沒有「常客」「收藏家」這樣的標籤。前面的課都有答案可以對（房價、是不是垃圾信）；這一課沒有，要讓資料自己長出群。k-means 是最常用的分群方法：只有兩個步驟，卻有三個要自己決定的地方——要分幾群、從哪裡開始、距離怎麼量。學完能對沒有標籤的資料做分群，說得出為什麼選這個 k，也知道什麼時候不該用 k-means。',
  sections: [
    {
      id: 'ml16-unlabeled', title: '沒有答案的資料',
      blocks: [
        { type: 'p', text: 'ML01 把機器學習分成兩類：有答案可以學的「監督式學習」，和沒有答案、要自己找結構的「非監督式學習」。分群（clustering）是後者最常見的工作：把很像的列放在同一群，不像的放在不同群。沒有對錯可以算準確率，所以這一課所有的判斷，都要回到「這樣分有沒有道理、好不好用」。' },
        { type: 'p', text: '書店的 90 位會員有三個數字：每月來店次數、每次花費、每次停留分鐘。先只看前兩個。把會員畫在「來店次數 × 花費」的平面上，肉眼大概看得出三團：常常來、每次花一點的；偶爾來逛、花得也不多的；很少來，但一來就買一疊書的。k-means 要做的，就是不靠肉眼，把這三團找出來。' },
        { type: 'p', text: 'k-means 用「中心」代表一群：每一群有一個中心點，點屬於離它最近的中心。開始時隨便放 k 個中心，然後重複兩步：' },
        { type: 'list', ordered: true, items: [
          '指派：每一點歸給最近的中心。',
          '更新：每個中心搬到它那一群所有點的平均位置。',
        ] },
        { type: 'p', text: '直到某一輪的指派和上一輪完全一樣，中心不會再動，就停下來。打開瀏覽器互動「一步一步分群」，按「下一步」：一開始三個 × 都放在第 4、6、10 列（三位偶爾來逛的會員），點還沒有顏色；第 1 輪指派後點分成三色，更新後 × 往自己那一群的中間移；虛線是 × 走過的路。' },
        { type: 'example', id: 'ml16-x-steps' },
      ],
    },
    {
      id: 'ml16-lloyd', title: '指派、更新，與慣性',
      blocks: [
        { type: 'p', text: '每一步做得好不好，用慣性（inertia）來量：每一點到自己中心的距離平方，全部加起來。慣性越小，點越靠近自己的中心，群越緊。' },
        { type: 'p', text: '兩個步驟各自都只會讓慣性變小（或不變）：指派時，每一點換到更近的中心，它的距離平方只會變小；更新時，一群點的平均正好是讓「到這個位置的距離平方和」最小的位置。所以慣性一路往下，又不能小於 0，一定會停。在「一步一步分群」裡從頭按到停，看狀態列的慣性：202.233、54.837、……，第 4 輪的指派和第 3 輪一樣，停在 11.845。' },
        { type: 'p', text: '頁面在「指派」時印的是點分好之後、到舊中心的慣性；「更新」時印的是到新中心的。scikit-learn 的 `KMeans` 印出的 `inertia_` 是最後的值，`n_iter_` 是跑了幾輪（含最後那一輪「沒有變化」的指派）。下面的程式自己寫一次 k-means，再和 `KMeans` 比對：同樣的起點，標籤與輪數都相同。' },
        { type: 'example', id: 'ml16-e-lloyd' },
        { type: 'p', text: '程式從三位常客開始：第 1 輪幾乎所有人（63 位）都歸給同一個中心，前 5 輪三群的人數都很不平均，到第 6、7 輪才分成 20、30、30；慣性從 254.696 降到 11.062。`init=` 給一個陣列時，scikit-learn 就從這些點開始；`n_init=1` 只跑一次，`tol=0` 要求跑到指派完全不變，和自己寫的版本一致。' },
        { type: 'callout', tone: 'note', title: '停在哪裡，不一定是最好的', text: 'k-means 保證會停，但只保證停在「再怎麼指派、更新都不會更好」的地方，不保證是所有分法裡慣性最小的。換一個起點，可能停在另一個地方。後面「起點」一節會看到停錯的例子。' },
      ],
    },
    {
      id: 'ml16-scale', title: '先縮放，再量距離',
      blocks: [
        { type: 'p', text: '距離把每一欄的差加在一起。來店次數的差頂多十幾次，花費的差動輒幾百元；不縮放的話，「差 300 元」比「差 8 次」重要得多，花費幾乎單獨決定了距離。' },
        { type: 'p', text: '在「一步一步分群」把縮放改成「不縮放」，按「跑到停」。頁面提醒你：每次花費最多和最少差了 1340 元，每月來店只差 10.6 次。結果三群幾乎是沿著花費切的：收藏家一群，常客和偶爾來的人被混在一起，再按花費高低切成兩半。改回「標準化」（每欄減平均、除以標準差，ML04 學過），兩欄的差才一樣重要，三種客人分得乾乾淨淨。' },
        { type: 'example', id: 'ml16-e-scale' },
        { type: 'p', text: '`pd.crosstab` 把「真正的種類」和「分到的群」做成表。程式知道真正的種類，是因為資料是自己做的；實際的會員沒有這一欄，所以分群前要自己想清楚：哪些欄該比、每一欄的一個單位值多少。標準化是最常見的預設，但不是唯一的答案：如果你認為花費真的比來店次數重要，也可以在標準化之後給它加權。' },
        { type: 'callout', tone: 'warning', title: '分群前一定要縮放', text: 'k-means、k-NN、SVM 這類用距離的方法，對單位都很敏感。把花費從「元」改成「千元」，不縮放的 k-means 會得到完全不同的群。標準化之後，換單位不影響結果。' },
      ],
    },
    {
      id: 'ml16-k', title: '分幾群？手肘法與輪廓係數',
      blocks: [
        { type: 'p', text: 'k 是自己決定的。k 越大，每一點離中心越近，慣性一定越小；k 等於列數時，每一點自成一群，慣性是 0，卻沒有任何用處。所以不能挑慣性最小的 k。' },
        { type: 'p', text: '手肘法：畫出 k ＝ 1、2、3……的慣性，找「再加一群也少不了多少」的轉折，像手臂的手肘。打開「選 k」的「手肘圖」：k 從 1 到 2 少了一大段，2 到 3 又少一大段，3 以後幾乎是平的，手肘在 3。' },
        { type: 'p', text: '手肘有時候不明顯，所以常再看輪廓係數（silhouette）。對每一點，a 是它和同一群其他點的平均距離，b 是它到最近的「另一群」的平均距離；s ＝ (b − a) ÷ max(a, b)。s 接近 1 表示離自己群近、離別群遠；接近 0 表示在兩群的邊界；負的表示它其實離另一群比較近，可能分錯了。所有點的平均就是這個 k 的輪廓係數，越高越好。' },
        { type: 'example', id: 'ml16-x-choose' },
        { type: 'p', text: '「輪廓係數」檢視把每一點的 s 畫成一根直條，依群排列、每群由大到小。k ＝ 3 時三群的直條都又高又整齊；換成 4，其中一群被硬切成兩半，那兩群的直條變矮，平均也跟著下降。手肘表格的最後一欄是每個 k 的平均輪廓係數，k ＝ 3 最高。' },
        { type: 'example', id: 'ml16-e-elbow' },
        { type: 'p', text: '兩種方法都指向 3，而且三群正好對得上「常客、偶爾來逛、收藏家」三種好懂的客人。數字只是參考：最後要選的 k，還要問「分出來的群，書店能不能各自做一件事」。如果書店只有兩種優惠，k ＝ 2 也可以是好答案。' },
      ],
    },
    {
      id: 'ml16-init', title: '起點與 k-means++',
      blocks: [
        { type: 'p', text: 'k-means 停在哪裡，取決於起點。回到「一步一步分群」，起點改成「k-means++，種子 5」，按「跑到停」：收藏家被切成兩群，常客和偶爾來的人擠在同一群，慣性停在 53.75，比好的分法大了將近四倍，而且再跑幾輪也不會變——每一點都已經在離它最近的中心那裡。' },
        { type: 'p', text: '最簡單的起點是隨機挑 k 列。兩個中心剛好挑在同一團時，另一團就沒有中心，常常卡住。k-means++ 讓起點盡量分散：第一個中心隨機挑一列；之後每一個中心，按「到目前最近中心的距離平方」當機率抽一列，離已有中心越遠的列越容易被抽到。頁面的 k-means++ 每一步只抽一列；scikit-learn 的版本每一步試好幾個候選，留下最好的，所以更少卡住，但結果和頁面的種子對不上。' },
        { type: 'p', text: '再保險一點的做法是多跑幾次：換不同的起點跑好幾次，留下慣性最小的。scikit-learn 的 `n_init` 就是這個次數。「選 k」用的就是「種子 1、跑 10 次取最小」。' },
        { type: 'example', id: 'ml16-e-init' },
        { type: 'p', text: '隨機起點只跑一次，20 個種子裡有 3 個卡住，最差停在 51.97；k-means++ 只跑一次，20 個種子也都到 11.06。隨機起點多跑 10 次，也能找到 11.06。實務上用 scikit-learn 的預設（k-means++，再多跑幾次）就好；重要的是知道：k-means 的結果和起點有關，同一份資料兩次跑出不同的群並不奇怪，群的編號也可能互換。' },
      ],
    },
    {
      id: 'ml16-shapes', title: 'k-means 不擅長的形狀',
      blocks: [
        { type: 'p', text: '點屬於最近的中心，所以兩個中心之間的分界永遠是一條直線（垂直平分線）。k-means 擅長的是「一團一團、大小差不多、大致是圓的」群；遇到彎的、圍成圈的、細長的群，它會用直線硬切。' },
        { type: 'p', text: '港邊廣場的攤位，舞台旁邊擠著一小群，外面再繞一大圈。人一眼就看出是「裡面」和「外面」兩群。打開「廣場上的攤位」，k ＝ 2 跑到停：分界是一條幾乎水平的直線，把外圈和內圈一起切成上下兩半；輪廓係數只有 0.388。' },
        { type: 'example', id: 'ml16-x-ring' },
        { type: 'example', id: 'ml16-e-shapes' },
        { type: 'p', text: '調整蘭德指數（adjusted Rand index, ARI）比較兩種分法有多一致：1 是完全相同，0 是和亂分差不多。三團分得開的資料 ARI 是 1；同心圓是 −0.003，和亂分一樣；兩個彎月 0.24。這不是起點的問題，多跑幾次也一樣，是 k-means 的假設和資料的形狀不合。ML17 的階層式分群與 DBSCAN 會處理這些形狀。' },
        { type: 'table', head: ['資料的樣子', 'k-means', '原因'], rows: [
          ['幾團大小差不多、大致是圓的', '適合', '正好符合「點屬於最近的中心」'],
          ['同心圓、彎月、長條', '不適合', '分界只能是直線，會把一個彎的群切開'],
          ['一團很大、一團很小', '常出錯', '大的那團會被切開，分一部分給小的'],
          ['各欄單位差很多', '先縮放', '否則距離只看單位大的那一欄'],
          ['有離群值', '小心', '平均會被拉走；中心可能被一個離群值佔掉'],
        ] },
      ],
    },
    {
      id: 'ml16-practice', title: '做一次分群的步驟',
      blocks: [
        { type: 'list', ordered: true, items: [
          '想清楚要比哪些欄，每一欄的差代表什麼；去掉 ID、日期這類不該比的欄。',
          '縮放（通常是標準化）。',
          '試幾個 k：看手肘圖與輪廓係數，也想想業務上需要幾群。',
          '用 k-means++，多跑幾次（`n_init`），留下慣性最小的。',
          '看每一群的中心與人數，替每一群取一個說得出來的名字；說不出來的群，往往表示 k 或欄位選錯了。',
          '如果資料的形狀不是一團一團的，換方法（ML17）。',
        ] },
        { type: 'p', text: '書店的例子：三群的中心換回原來的單位，是「每月 9.2 次、每次 308 元」「每月 3.8 次、每次 328 元」「每月 1.9 次、每次 1,156 元」。三種優惠的方向幾乎自己就出來了：常客給集點，偶爾來的人給回店的理由，收藏家給新書的預購。' },
        { type: 'callout', tone: 'tip', title: '分群是描述，不是預測', text: '分群沒有答案可以對，分數高也只表示「群分得開」，不表示「群有意義」。把它當成看資料的一種方式：分出來以後，要回到原始資料，看每一群的人到底是誰。' },
      ],
    },
  ],
  examples: [
    { id: 'ml16-e-lloyd', title: '自己寫 k-means', description: '指派、更新，到指派不再改變為止；和 scikit-learn 的 KMeans 比對。', code: { Python: code`import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
rng = np.random.default_rng(16)
regulars = np.column_stack([rng.normal(9, 1, 30), rng.normal(320, 50, 30)])
browsers = np.column_stack([rng.normal(3.5, 0.8, 30), rng.normal(340, 60, 30)])
collectors = np.column_stack([rng.normal(2, 0.6, 20), rng.normal(1150, 160, 20)])
X = np.vstack([regulars, browsers, collectors]).round(1)   # visits a month, spending a visit
kind = np.repeat(["regular", "browser", "collector"], [30, 30, 20])
Z = StandardScaler().fit_transform(X)

def lloyd(Z, centers):
    before = None
    for round_no in range(1, 101):
        d = ((Z[:, None, :] - centers[None, :, :]) ** 2).sum(axis=2)   # squared distance to every center
        labels = d.argmin(axis=1)                                     # assign: the nearest center
        print(f"round {round_no}: inertia {d.min(axis=1).sum():7.3f}  sizes {np.bincount(labels, minlength=len(centers))}")
        centers = np.array([Z[labels == k].mean(axis=0) for k in range(len(centers))])   # update: the mean
        if before is not None and (labels == before).all():
            return labels, centers, round_no
        before = labels

start = Z[[0, 1, 2]]                      # three regulars as the first centers
labels, centers, rounds = lloyd(Z, start.copy())
km = KMeans(n_clusters=3, init=start, n_init=1, algorithm="lloyd", tol=0).fit(Z)
print("same labels as KMeans:", (km.labels_ == labels).all(), " rounds:", rounds, km.n_iter_)
print(f"inertia {km.inertia_:.3f}")` }, output: 'round 1: inertia 254.696  sizes [63  9  8]\nround 2: inertia  82.154  sizes [50 22  8]\nround 3: inertia  73.010  sizes [49 19 12]\nround 4: inertia  72.406  sizes [47 17 16]\nround 5: inertia  69.671  sizes [41 19 20]\nround 6: inertia  56.502  sizes [26 29 25]\nround 7: inertia  18.398  sizes [20 30 30]\nround 8: inertia  11.062  sizes [20 30 30]\nsame labels as KMeans: True  rounds: 8 8\ninertia 11.062' },
    { id: 'ml16-e-scale', title: '不縮放與標準化', description: '同一份會員資料，比較分到的群和真正的種類。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
rng = np.random.default_rng(16)
regulars = np.column_stack([rng.normal(9, 1, 30), rng.normal(320, 50, 30)])
browsers = np.column_stack([rng.normal(3.5, 0.8, 30), rng.normal(340, 60, 30)])
collectors = np.column_stack([rng.normal(2, 0.6, 20), rng.normal(1150, 160, 20)])
X = np.vstack([regulars, browsers, collectors]).round(1)   # visits a month, spending a visit
kind = np.repeat(["regular", "browser", "collector"], [30, 30, 20])
for name, data in [("raw", X), ("standardized", StandardScaler().fit_transform(X))]:
    labels = KMeans(n_clusters=3, n_init=10, random_state=0).fit_predict(data)
    print(name)
    print(pd.crosstab(kind, labels, rownames=["kind"], colnames=["cluster"]).to_string())` }, output: 'raw\ncluster     0   1  2\nkind                \nbrowser    30   0  0\ncollector   0  16  4\nregular    30   0  0\nstandardized\ncluster     0   1   2\nkind                 \nbrowser    30   0   0\ncollector   0  20   0\nregular     0   0  30' },
    { id: 'ml16-e-elbow', title: '手肘與輪廓係數', description: 'k 從 1 到 8 的慣性與平均輪廓係數。', code: { Python: code`import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler
rng = np.random.default_rng(16)
regulars = np.column_stack([rng.normal(9, 1, 30), rng.normal(320, 50, 30)])
browsers = np.column_stack([rng.normal(3.5, 0.8, 30), rng.normal(340, 60, 30)])
collectors = np.column_stack([rng.normal(2, 0.6, 20), rng.normal(1150, 160, 20)])
X = np.vstack([regulars, browsers, collectors]).round(1)   # visits a month, spending a visit
kind = np.repeat(["regular", "browser", "collector"], [30, 30, 20])
Z = StandardScaler().fit_transform(X)
print(" k   inertia  silhouette")
for k in range(1, 9):
    km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z)
    s = f"{silhouette_score(Z, km.labels_):.3f}" if k > 1 else "  -"
    print(f"{k:2d}  {km.inertia_:8.2f}  {s:>10}")` }, output: ' k   inertia  silhouette\n 1    160.00           -\n 2     53.79       0.647\n 3     11.06       0.744\n 4      8.71       0.676\n 5      6.94       0.547\n 6      5.29       0.446\n 7      4.29       0.436\n 8      3.74       0.437' },
    { id: 'ml16-e-init', title: '隨機起點與 k-means++', description: '20 個種子各跑一次，看停在哪裡。', code: { Python: code`import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
rng = np.random.default_rng(16)
regulars = np.column_stack([rng.normal(9, 1, 30), rng.normal(320, 50, 30)])
browsers = np.column_stack([rng.normal(3.5, 0.8, 30), rng.normal(340, 60, 30)])
collectors = np.column_stack([rng.normal(2, 0.6, 20), rng.normal(1150, 160, 20)])
X = np.vstack([regulars, browsers, collectors]).round(1)   # visits a month, spending a visit
kind = np.repeat(["regular", "browser", "collector"], [30, 30, 20])
Z = StandardScaler().fit_transform(X)
for init in ["random", "k-means++"]:
    ends = [KMeans(n_clusters=3, init=init, n_init=1, random_state=seed).fit(Z).inertia_ for seed in range(20)]
    stuck = sum(e > min(ends) + 1 for e in ends)
    print(f"{init:9s}  one start, 20 seeds: best {min(ends):6.2f}  worst {max(ends):6.2f}  stuck {stuck}/20")
best_of_10 = KMeans(n_clusters=3, init="random", n_init=10, random_state=0).fit(Z)
print(f"random, best of 10 starts: {best_of_10.inertia_:6.2f}")` }, output: 'random     one start, 20 seeds: best  11.06  worst  51.97  stuck 3/20\nk-means++  one start, 20 seeds: best  11.06  worst  11.06  stuck 0/20\nrandom, best of 10 starts:  11.06' },
    { id: 'ml16-e-shapes', title: '三種形狀', description: '一團一團、同心圓、彎月：k-means 和真正的分組一不一致。', code: { Python: code`from sklearn.cluster import KMeans
from sklearn.datasets import make_blobs, make_circles, make_moons
from sklearn.metrics import adjusted_rand_score

shapes = {
    "blobs": make_blobs(n_samples=300, centers=2, cluster_std=1.0, random_state=1),
    "circles": make_circles(n_samples=300, factor=0.4, noise=0.05, random_state=1),
    "moons": make_moons(n_samples=300, noise=0.05, random_state=1),
}
for name, (X, truth) in shapes.items():
    labels = KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(X)
    print(f"{name:8s} agreement with the true groups (ARI) {adjusted_rand_score(truth, labels):6.3f}")` }, output: 'blobs    agreement with the true groups (ARI)  1.000\ncircles  agreement with the true groups (ARI) -0.003\nmoons    agreement with the true groups (ARI)  0.241' },
  ],
  ml: {
    datasets: [members, ring],
    explorers: [
      {
        type: 'cluster', id: 'ml16-x-steps', title: '一步一步分群', dataset: 'ml16-members', views: ['steps', 'table'], scaleToggle: true,
        description: '按「下一步」看 k-means 一輪一輪指派與更新。換 k、換起點，或把縮放關掉再跑一次。',
        clustering: steps,
      },
      {
        type: 'cluster', id: 'ml16-x-choose', title: '選 k', dataset: 'ml16-members', views: ['elbow', 'silhouette'],
        description: '手肘圖比較每個 k 的慣性；輪廓係數看每一點分得好不好。',
        clustering: choose,
      },
      {
        type: 'cluster', id: 'ml16-x-ring', title: '廣場上的攤位', dataset: 'ml16-ring', views: ['steps', 'silhouette'],
        description: '人一眼看得出「裡面」和「外面」兩群。k-means 怎麼分？',
        clustering: stalls,
      },
    ],
    exercises: [
      {
        id: 'ml16-m-steps', kind: 'table', title: '一輪一輪的慣性',
        statement: '用「一步一步分群」的課程設定（k ＝ 3、從第 4、6、10 列開始、標準化）。讀出起點的指派、第 1 輪更新後、最後的慣性，以及一共跑了幾輪。',
        blanks: [
          { id: 'start', label: '第 1 輪指派後（到起點中心）的慣性', query: { of: 'inertia', dataset: 'ml16-members', clustering: steps, rounds: 0 }, answer: 202.233, tolerance: 0.01 },
          { id: 'one', label: '第 1 輪更新後的慣性', query: { of: 'inertia', dataset: 'ml16-members', clustering: steps, rounds: 1 }, answer: 54.837, tolerance: 0.01 },
          { id: 'end', label: '停下來時的慣性', query: { of: 'inertia', dataset: 'ml16-members', clustering: steps }, answer: 11.845, tolerance: 0.01 },
          { id: 'rounds', label: '一共幾輪（含最後沒有變化的那一輪）', query: { of: 'rounds', dataset: 'ml16-members', clustering: steps }, answer: 4 },
        ],
        hints: ['狀態列寫著「第幾輪・指派」或「第幾輪・更新」，以及那一步的慣性。', '按「跑到停」直接跳到最後；按「上一步」可以往回看。'],
        explanation: '第 1 輪指派時，三個中心還在三位偶爾來逛的會員身上，常客與收藏家離它們都很遠，慣性 202.233。更新後中心搬到各群的平均，慣性降到 54.837。之後每一輪都更小，第 4 輪的指派和第 3 輪完全一樣，停在 11.845。',
        mistakes: [
          { answer: { start: '202.233', one: '54.837', end: '11.845', rounds: '3' }, why: '沒有算最後那一輪：k-means 要再指派一次，看到沒有變化才知道可以停。' },
          { answer: { start: '781680.773', one: '54.837', end: '11.845', rounds: '4' }, why: '起點的慣性讀成不縮放時的最後慣性；要用課程設定的標準化。' },
        ],
      },
      {
        id: 'ml16-m-centers', kind: 'table', title: '三群是誰',
        statement: '同樣用課程設定跑到停。讀出群 1 的人數與每次花費的中心、群 2 每月來店的中心，以及第 3 列分到第幾群。',
        blanks: [
          { id: 'size', label: '群 1 有幾位會員', query: { of: 'cluster-size', dataset: 'ml16-members', clustering: steps, cluster: 1 }, answer: 26 },
          { id: 'spend', label: '群 1 中心的每次花費（元）', query: { of: 'cluster-center', dataset: 'ml16-members', clustering: steps, cluster: 1, column: 'spend' }, answer: 1155.77, tolerance: 0.5 },
          { id: 'visits', label: '群 2 中心的每月來店（次）', query: { of: 'cluster-center', dataset: 'ml16-members', clustering: steps, cluster: 2, column: 'visits' }, answer: 9.153, tolerance: 0.05 },
          { id: 'row', label: '第 3 列分到第幾群（填數字）', query: { of: 'cluster-of', dataset: 'ml16-members', clustering: steps, row: 3 }, answer: 2 },
        ],
        hints: ['點數與中心在散佈圖下面的表格；中心已經換回原來的單位。', '第 3 列是哪一群，可以在「資料表」看最右邊的「群」。'],
        explanation: '群 1 是收藏家：26 位，每次花 1,156 元左右。群 2 是常客，每月 9.2 次。第 3 列每月來 7.5 次、每次 340 元，是常客，分在群 2。群的編號只是起點的順序（群 1 從第 4 列開始），換一個起點，同樣的三群可能編成別的號碼。',
        mistakes: [
          { answer: { size: '30', spend: '327.67', visits: '3.753', row: '3' }, why: '把群 3 當成群 1：群的編號照起點的順序，群 1 的起點是第 4 列，最後搬到了收藏家那一團。' },
          { answer: { size: '26', spend: '1155.77', visits: '9.153', row: '1' }, why: '第 3 列不是收藏家：它每月來 7.5 次、每次 340 元。' },
        ],
      },
      {
        id: 'ml16-m-scale', kind: 'table', title: '不縮放會怎樣',
        statement: '同樣從第 4、6、10 列開始，分別在「不縮放」與「標準化」下跑到停，讀出三群各有幾位會員。',
        blanks: [
          { id: 'raw1', label: '不縮放：群 1', query: { of: 'cluster-size', dataset: 'ml16-members', clustering: raw, cluster: 1 }, answer: 26 },
          { id: 'raw2', label: '不縮放：群 2', query: { of: 'cluster-size', dataset: 'ml16-members', clustering: raw, cluster: 2 }, answer: 26 },
          { id: 'raw3', label: '不縮放：群 3', query: { of: 'cluster-size', dataset: 'ml16-members', clustering: raw, cluster: 3 }, answer: 38 },
          { id: 'std2', label: '標準化：群 2', query: { of: 'cluster-size', dataset: 'ml16-members', clustering: steps, cluster: 2 }, answer: 34 },
          { id: 'std3', label: '標準化：群 3', query: { of: 'cluster-size', dataset: 'ml16-members', clustering: steps, cluster: 3 }, answer: 30 },
        ],
        hints: ['縮放的選單在群數與起點旁邊；換了以後要重新按「跑到停」。'],
        explanation: '不縮放時群 1 仍是 26 位收藏家（花費差太多，怎麼分都分得出來），但常客和偶爾來的人被混在一起，再依花費高低切成 26 與 38 位。標準化後才分成 34 位常客與 30 位偶爾來逛的人。',
        mistakes: [
          { answer: { raw1: '26', raw2: '34', raw3: '30', std2: '34', std3: '30' }, why: '兩次都讀了標準化的結果：縮放要改成「不縮放」再跑。' },
          { answer: { raw1: '26', raw2: '26', raw3: '38', std2: '26', std3: '38' }, why: '兩次都讀了不縮放的結果。' },
        ],
      },
      {
        id: 'ml16-m-k', kind: 'table', title: '手肘在哪裡',
        statement: '用「選 k」的「手肘圖」。讀出 k ＝ 2、3、4 的慣性，以及平均輪廓係數最高的 k。',
        blanks: [
          { id: 'k2', label: 'k ＝ 2 的慣性', query: { of: 'elbow-inertia', dataset: 'ml16-members', clustering: choose, k: 2 }, answer: 56.712, tolerance: 0.01 },
          { id: 'k3', label: 'k ＝ 3 的慣性', query: { of: 'elbow-inertia', dataset: 'ml16-members', clustering: choose, k: 3 }, answer: 11.845, tolerance: 0.01 },
          { id: 'k4', label: 'k ＝ 4 的慣性', query: { of: 'elbow-inertia', dataset: 'ml16-members', clustering: choose, k: 4 }, answer: 8.871, tolerance: 0.01 },
          { id: 'best', label: '平均輪廓係數最高的 k', query: { of: 'best-silhouette-k', dataset: 'ml16-members', clustering: choose }, answer: 3 },
        ],
        hints: ['表格的「比 k − 1 少」一欄就是每多一群換到的慣性。'],
        explanation: 'k 從 2 到 3，慣性少了 44.9；從 3 到 4 只少 3.0。手肘在 3。平均輪廓係數 k ＝ 3 是 0.749，也是最高的。兩種方法都指向 3。',
        mistakes: [
          { answer: { k2: '56.712', k3: '11.845', k4: '8.871', best: '8' }, why: '把慣性最小的 k 當成答案：k 越大慣性一定越小，要找的是輪廓係數最高的。' },
          { answer: { k2: '56.712', k3: '11.845', k4: '8.871', best: '2' }, why: 'k ＝ 2 的輪廓係數是 0.652，比 k ＝ 3 的 0.749 低。' },
        ],
      },
      {
        id: 'ml16-m-silhouette', kind: 'table', title: '輪廓係數',
        statement: '用「選 k」的「輪廓係數」讀出 k ＝ 3 與 k ＝ 4 的平均輪廓係數；再用「廣場上的攤位」的「輪廓係數」，讀出 k ＝ 2 的平均。',
        blanks: [
          { id: 'k3', label: '會員，k ＝ 3', query: { of: 'silhouette', dataset: 'ml16-members', clustering: choose }, answer: 0.749, tolerance: 0.002 },
          { id: 'k4', label: '會員，k ＝ 4', query: { of: 'silhouette', dataset: 'ml16-members', clustering: { ...choose, k: 4 } }, answer: 0.662, tolerance: 0.002 },
          { id: 'ring', label: '攤位，k ＝ 2', query: { of: 'silhouette', dataset: 'ml16-ring', clustering: stalls }, answer: 0.388, tolerance: 0.002 },
        ],
        hints: ['表格最後一列「全部」的平均就是這個 k 的輪廓係數。', '換 k 時起點會變成 k-means++；「選 k」本來就是種子 1。'],
        explanation: 'k ＝ 3 時會員分得很開，0.749；硬切成 4 群，被切開的那兩群彼此很近，平均降到 0.662。攤位的 0.388 不算低到不能用，但看散佈圖就知道分法不對：k-means 把內圈和外圈一起切成上下兩半。輪廓係數本身也偏好圓形的群，遇到圈狀的資料一樣會被騙。',
        mistakes: [
          { answer: { k3: '0.662', k4: '0.749', ring: '0.388' }, why: 'k ＝ 3 和 k ＝ 4 讀反了。' },
          { answer: { k3: '0.749', k4: '0.662', ring: '0.921' }, why: '攤位不是兩團分得開的資料，平均只有 0.388。' },
        ],
      },
      {
        id: 'ml16-m-init', kind: 'table', title: '停錯地方',
        statement: '在「一步一步分群」把起點換成「k-means++，種子 5」（k ＝ 3、標準化），跑到停。讀出停下來的慣性與輪數。',
        blanks: [
          { id: 'end', label: '停下來時的慣性', query: { of: 'inertia', dataset: 'ml16-members', clustering: { ...steps, init: { plus: 5 } } }, answer: 53.75, tolerance: 0.01 },
          { id: 'rounds', label: '一共幾輪', query: { of: 'rounds', dataset: 'ml16-members', clustering: { ...steps, init: { plus: 5 } } }, answer: 5 },
          { id: 'big', label: '最大的那一群有幾位會員', query: { of: 'cluster-size', dataset: 'ml16-members', clustering: { ...steps, init: { plus: 5 } }, cluster: 3 }, answer: 64 },
        ],
        hints: ['點數在散佈圖下面的表格。'],
        explanation: '種子 5 的兩個中心都抽在收藏家那一團，收藏家被切成兩群，常客和偶爾來的 64 人擠在群 3。慣性停在 53.75，是好分法（11.845）的四倍多，但每一點都已經在最近的中心那裡，再跑也不會變。多換幾個起點、留下慣性最小的，就能避開。',
        mistakes: [
          { answer: { end: '11.845', rounds: '4', big: '34' }, why: '讀的是課程設定的起點，不是種子 5。' },
        ],
      },
      {
        id: 'ml16-m-classify', kind: 'classify', title: 'k-means 適合嗎？',
        statement: '下面五份資料，哪些可以直接用 k-means 分群？哪些要先處理？哪些換別的方法比較好？',
        categories: ['適合直接用 k-means', '先處理再用', '不適合 k-means'],
        items: [
          { id: 'blobs', text: '三個商圈的顧客住址，三團大小差不多，都大致是圓的', answer: 0, why: '一團一團、大小相近，正是 k-means 的假設。' },
          { id: 'units', text: '每月消費（元，幾百到幾萬）與每月來店次數（1 到 20 次）', answer: 1, why: '先標準化，否則距離幾乎只看消費。' },
          { id: 'ring', text: '跑道上的跑者位置，一群在內圈、一群在外圈', answer: 2, why: '兩個同心圈，k-means 只能用直線切，會把兩圈一起切開。' },
          { id: 'moons', text: '兩條彎彎的河岸上的房子', answer: 2, why: '彎月形的群，最近中心的直線分界切不出來。' },
          { id: 'id', text: '會員資料，含「會員編號」與「每次花費」', answer: 1, why: '先拿掉會員編號：它的大小沒有意義，卻會影響距離。' },
        ],
        hints: ['k-means 的分界是兩個中心之間的直線。', '單位不同、或有不該比較的欄時，先處理就能用。'],
        explanation: 'k-means 適合一團一團的群；單位差很多或有不該比的欄時，先標準化、去掉那些欄就能用；圈狀、彎月狀的群，換成 ML17 的方法。',
        mistakes: [
          { answer: { blobs: '0', units: '0', ring: '2', moons: '2', id: '1' }, why: '消費與來店次數的單位差太多，要先標準化。' },
          { answer: { blobs: '0', units: '1', ring: '1', moons: '2', id: '1' }, why: '同心圈不是縮放能解決的：形狀本身不合 k-means 的假設。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml16-x-lloyd', title: '自己跑 k-means',
      statement: '讀入起點的列號與一些點，用這幾列當作起點的中心，跑 k-means：每一輪先指派（每一點歸給最近的中心，一樣近時歸給編號小的），再更新（中心移到它那一群的平均），直到某一輪的指派和上一輪完全相同。距離就用輸入的數字算，不縮放。',
      inputFormat: '第一行是起點的列號（從 1 開始），以空白分隔，有幾個就是 k。接下來是 CSV：第一行是欄名，之後每一行是一個點，每一欄都是數字。',
      outputFormat: '每一輪印一行：`round 輪數: inertia 慣性 sizes 各群點數`，慣性是指派後每一點到（還沒更新的）中心的距離平方和，印到小數第二位，點數以空白分隔。停下來後印 `stopped after 輪數 rounds`，再每一群印一行 `cluster 編號: 中心`，中心的每一欄印到小數第二位，以空白分隔。起點的列號有重複時只印 `start rows repeat`；某一輪指派後有一群沒有點，就印完那一輪的那一行之後，印 `cluster 編號 is empty in round 輪數` 並結束。',
      constraints: ['2 到 200 個點，1 到 6 欄', '起點的列號都在 1 到點數之間', '最多 100 輪'],
      samples: [{ kind: 'normal', input: '1 2 3\nvisits,spend\n9.6,310\n9.5,420\n7.5,340\n3.7,430\n1.0,1240\n3.8,360\n1.6,1200\n2.5,350\n10.3,290\n0.5,1050\n', output: 'round 1: inertia 1678988.48 sizes 2 5 3\nround 2: inertia 293486.01 sizes 2 3 5\nround 3: inertia 27302.60 sizes 2 3 5\nstopped after 3 rounds\ncluster 1: 9.95 300.00\ncluster 2: 1.03 1163.33\ncluster 3: 5.40 380.00', note: '沒有縮放，花費幾乎決定了距離：每月來 3.7 次的第 4 列和常客分在同一群' }],
      tests: [
        { kind: 'normal', input: '2 5 6\nvisits,spend,stay\n9.1,300,18\n8.7,330,15\n3.5,350,38\n2.0,1100,50\n1.4,1260,58\n4.2,310,30\n9.9,280,21\n', output: 'round 1: inertia 27901.90 sizes 2 2 3\nround 2: inertia 13873.91 sizes 2 2 3\nstopped after 2 rounds\ncluster 1: 6.10 340.00 26.50\ncluster 2: 1.70 1180.00 54.00\ncluster 3: 7.73 296.67 23.00', note: '三欄；同樣沒有縮放，第 3 列（每月 3.5 次）被分給了常客' },
        { kind: 'normal', input: '1 4\nx\n1\n2\n3\n10\n11\n12\n', output: 'round 1: inertia 10.00 sizes 3 3\nround 2: inertia 4.00 sizes 3 3\nstopped after 2 rounds\ncluster 1: 2.00\ncluster 2: 11.00', note: '只有一欄也可以分群' },
        { kind: 'edge', input: '1 2\nx,y\n0,0\n4,0\n2,0\n10,0\n', output: 'round 1: inertia 40.00 sizes 2 2\nround 2: inertia 20.00 sizes 3 1\nround 3: inertia 8.00 sizes 3 1\nstopped after 3 rounds\ncluster 1: 2.00 0.00\ncluster 2: 10.00 0.00', note: '第 3 列的 2 到兩個起點（0 與 4）一樣近，歸給群 1' },
        { kind: 'error', input: '1 1\nx,y\n0,0\n1,1\n', output: 'start rows repeat', note: '同一列不能當兩個起點' },
        { kind: 'error', input: '1 2\nx,y\n0,0\n0,0\n5,5\n', output: 'round 1: inertia 50.00 sizes 3 0\ncluster 2 is empty in round 1', note: '第 1、2 列是同一個點，每一點都一樣近，全部歸給群 1' },
      ],
      errorPolicy: '題目保證列號與數字的格式正確；只需要處理重複的起點與空的群。',
      hints: [
        '`d.index(min(d))` 找到最小的距離第一次出現的位置，一樣近時就是編號小的那一群。',
        '記下上一輪的標籤，和這一輪比對；第一輪沒有上一輪可以比。',
        '`zip(*rows)` 把一群的點轉成一欄一欄，方便算平均。',
      ],
      solution: { Python: code`import csv
import sys

starts = [int(x) for x in sys.stdin.readline().split()]
reader = csv.reader(sys.stdin)
next(reader)                                   # the header
points = [[float(v) for v in row] for row in reader if row]

def squared(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))

if len(set(starts)) < len(starts):
    print("start rows repeat")
    sys.exit()
centers = [points[r - 1][:] for r in starts]
k, before = len(centers), None
for round_no in range(1, 101):
    labels, inertia = [], 0.0
    for p in points:
        d = [squared(p, c) for c in centers]
        best = d.index(min(d))                 # a tie goes to the lower cluster number
        labels.append(best)
        inertia += d[best]
    sizes = [labels.count(c) for c in range(k)]
    print(f"round {round_no}: inertia {inertia:.2f} sizes {' '.join(map(str, sizes))}")
    if 0 in sizes:
        print(f"cluster {sizes.index(0) + 1} is empty in round {round_no}")
        sys.exit()
    centers = [[sum(col) / sizes[c] for col in zip(*(p for p, l in zip(points, labels) if l == c))] for c in range(k)]
    if labels == before:
        break
    before = labels
print(f"stopped after {round_no} rounds")
for c, center in enumerate(centers, start=1):
    print(f"cluster {c}: " + " ".join(f"{v:z.2f}" for v in center))` },
      judge: 'none',
    },
    {
      id: 'ml16-x-silhouette', title: '算輪廓係數',
      statement: '讀入每一點的群與座標，算出每一點的輪廓係數：a 是它和同一群其他點的平均距離，b 是它到其他每一群的平均距離中最小的，s ＝ (b − a) ÷ max(a, b)；群裡只有它一點時 s ＝ 0。距離是一般的直線距離。',
      inputFormat: 'CSV，第一欄是群的名字（`cluster`），其他欄是座標，都是數字。',
      outputFormat: '依群的名字排序，每一群印 `cluster 名字: n=點數 mean=平均`；接著印 `overall 全部點的平均`；平均都印到小數第三位。最後印 `negative rows:` 與 s 是負的點的列號（從 1 開始，以空白分隔），沒有就印 `none`。只有一個群時只印 `need at least 2 clusters`。',
      constraints: ['2 到 200 個點', '1 到 6 個座標'],
      samples: [{ kind: 'normal', input: 'cluster,x,y\nA,0,0\nA,1,0\nA,0,1\nB,5,5\nB,6,5\nB,1.2,0.4\nC,20,20\n', output: 'cluster A: n=3 mean=0.771\ncluster B: n=3 mean=0.039\ncluster C: n=1 mean=0.000\noverall 0.347\nnegative rows: 6', note: '第 6 列標成 B，其實離 A 比較近，s 是負的；C 只有一點，s ＝ 0' }],
      tests: [
        { kind: 'normal', input: 'cluster,x,y\nA,0,0\nA,0,1\nB,9,9\nB,9,10\n', output: 'cluster A: n=2 mean=0.921\ncluster B: n=2 mean=0.921\noverall 0.921\nnegative rows: none', note: '兩群分得很開' },
        { kind: 'normal', input: 'cluster,spend,visits\nlow,1,1\nlow,2,1\nlow,6,1\nhigh,7,1\nhigh,8,1\nhigh,12,1\n', output: 'cluster high: n=3 mean=0.417\ncluster low: n=3 mean=0.312\noverall 0.364\nnegative rows: 3', note: '第 3 列的 6 離 high 的 7 比較近' },
        { kind: 'edge', input: 'cluster,x\nA,1\nB,5\n', output: 'cluster A: n=1 mean=0.000\ncluster B: n=1 mean=0.000\noverall 0.000\nnegative rows: none', note: '每一群都只有一點：全部是 0' },
        { kind: 'error', input: 'cluster,x,y\nA,0,0\nA,1,1\n', output: 'need at least 2 clusters', note: '只有一群，沒有「另一群」可以比' },
      ],
      errorPolicy: '題目保證格式正確；只需要處理只有一群的情況。',
      hints: ['`math.dist(p, q)` 是兩點的直線距離。', '算 a 時不要把自己算進去，所以是除以「同群點數 − 1」。'],
      solution: { Python: code`import csv
import math
import sys

reader = csv.reader(sys.stdin)
next(reader)                                   # cluster,x,y,...
rows = [(row[0], [float(v) for v in row[1:]]) for row in reader if row]
names = sorted({c for c, _ in rows})

if len(names) < 2:
    print("need at least 2 clusters")
    sys.exit()

def mean_distance(p, members, skip):
    others = [q for i, q in members if i != skip]
    return sum(math.dist(p, q) for q in others) / len(others)

groups = {c: [(i, p) for i, (d, p) in enumerate(rows) if d == c] for c in names}
scores = []
for i, (c, p) in enumerate(rows):
    if len(groups[c]) == 1:
        scores.append(0.0)                     # alone in its cluster: 0, as scikit-learn has it
        continue
    a = mean_distance(p, groups[c], i)
    b = min(mean_distance(p, groups[o], -1) for o in names if o != c)
    scores.append((b - a) / max(a, b))
for c in names:
    mine = [s for (d, _), s in zip(rows, scores) if d == c]
    print(f"cluster {c}: n={len(mine)} mean={sum(mine) / len(mine):z.3f}")
print(f"overall {sum(scores) / len(scores):z.3f}")
negative = [str(i + 1) for i, s in enumerate(scores) if s < 0]
print("negative rows:", " ".join(negative) if negative else "none")` },
      judge: 'none',
    },
    {
      id: 'ml16-x-best-k', title: '用輪廓係數選 k',
      statement: '讀入最大的 k 與一張只有數字的表。先把每一欄標準化，再對 k ＝ 2 到最大的 k，各跑一次 scikit-learn 的 `KMeans(n_clusters=k, n_init=10, random_state=0)`，印出慣性與平均輪廓係數，最後選出輪廓係數最高的 k（一樣高時取小的）。',
      inputFormat: '第一行是最大的 k。接下來是 CSV，第一行是欄名，每一欄都是數字。',
      outputFormat: '每個 k 印一行 `k=k inertia 慣性 silhouette 輪廓係數`，慣性印到小數第二位，輪廓係數印到第三位。最後印 `best k=k`。最大的 k 小於 2 時只印 `k must be at least 2`；最大的 k 不小於列數時只印 `too few rows`。',
      constraints: ['3 到 200 列', '1 到 6 欄', '最大的 k 不超過 10'],
      samples: [{ kind: 'normal', input: '4\nvisits,spend\n9.6,310\n9.5,420\n7.5,340\n3.7,430\n1.0,1240\n3.8,360\n1.6,1200\n2.5,350\n10.3,290\n0.5,1050\n8.8,280\n4.1,300\n2.2,980\n', output: 'k=2 inertia 6.99 silhouette 0.648\nk=3 inertia 1.13 silhouette 0.746\nk=4 inertia 0.82 silhouette 0.638\nbest k=3', note: '標準化之後，三種會員分成三群' }],
      tests: [
        { kind: 'normal', input: '3\nx,y\n1,1\n1.5,2\n2,1.2\n1.2,1.8\n8,8\n8.5,9\n9,8.2\n8.2,8.8\n', output: 'k=2 inertia 0.20 silhouette 0.911\nk=3 inertia 0.15 silhouette 0.599\nbest k=2', note: '兩團分得很開：k ＝ 3 只能把其中一團硬切開' },
        { kind: 'normal', input: '4\nwidth,height\n1.0,5.1\n1.2,4.8\n0.9,5.3\n4.8,1.1\n5.1,0.9\n5.3,1.2\n5.0,5.0\n5.2,4.9\n4.9,5.2\n1.1,1.0\n0.8,1.2\n1.0,0.9\n', output: 'k=2 inertia 12.07 silhouette 0.474\nk=3 inertia 5.95 silhouette 0.643\nk=4 inertia 0.13 silhouette 0.912\nbest k=4', note: '四個角各一團' },
        { kind: 'edge', input: '3\nx,y\n0,0\n0,1\n6,6\n6,7\n', output: 'k=2 inertia 0.11 silhouette 0.883\nk=3 inertia 0.05 silhouette 0.439\nbest k=2', note: '最大的 k 是列數減 1：k ＝ 3 時有一群只有一點' },
        { kind: 'error', input: '5\nx,y\n1,2\n2,3\n3,1\n4,5\n5,4\n', output: 'too few rows', note: '5 列分不出 5 群以上的平均輪廓係數' },
        { kind: 'error', input: '1\nx,y\n1,2\n2,3\n3,1\n', output: 'k must be at least 2', note: '一群不能算輪廓係數' },
      ],
      errorPolicy: '題目保證格式正確、沒有缺值；只需要處理 k 的範圍。',
      hints: ['`StandardScaler().fit_transform(X)` 標準化。', '`silhouette_score(Z, km.labels_)` 算平均輪廓係數。', '用「比目前最好的大」才換，一樣高時就會留下小的 k。'],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

k_max = int(sys.stdin.readline())
X = pd.read_csv(sys.stdin)

if k_max < 2:
    print("k must be at least 2")
elif k_max >= len(X):
    print("too few rows")
else:
    Z = StandardScaler().fit_transform(X)
    best = None
    for k in range(2, k_max + 1):
        km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z)
        s = silhouette_score(Z, km.labels_)
        print(f"k={k} inertia {km.inertia_:.2f} silhouette {s:.3f}")
        if best is None or s > best[1]:
            best = (k, s)
    print(f"best k={best[0]}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml16-q-steps', prompt: 'k-means 每一輪做的兩個步驟是？',
      options: ['每一點歸給最近的中心；每個中心移到它那一群的平均', '每一點歸給最遠的中心；中心移到中位數', '先算輪廓係數，再刪掉分錯的點', '隨機換一個中心，慣性變小就保留'],
      answer: 0, explanation: '指派讓每一點離中心更近，更新讓中心到它那群點的距離平方和最小，兩步都只會讓慣性變小或不變，所以一定會停。',
    },
    {
      id: 'ml16-q-inertia', prompt: '有人說：「k ＝ 8 的慣性最小，所以 k ＝ 8 最好。」哪裡不對？',
      options: ['慣性越大越好', 'k 越大慣性一定越小，k 等於點數時是 0；要找的是手肘或輪廓係數最高的 k', '慣性只能比較同一個 k', '沒有不對'],
      answer: 1, explanation: '每多一群，點只會離中心更近。慣性只能看「再加一群還能少多少」，不能直接挑最小的。',
    },
    {
      id: 'ml16-q-scale', prompt: '會員資料有「每次花費（元）」和「每月來店（次）」。不縮放直接跑 k-means，最可能發生什麼？',
      options: ['結果和標準化一樣', '群幾乎只依花費切開，來店次數幾乎沒有作用', '群幾乎只依來店次數切開', 'k-means 會出錯，跑不出來'],
      answer: 1, explanation: '距離把每一欄的差加起來；花費差幾百、來店次數差幾次，花費的差蓋過了一切。先標準化，兩欄才一樣重要。',
    },
    {
      id: 'ml16-q-silhouette', prompt: '一點的 a ＝ 2（和同群其他點的平均距離）、b ＝ 5（到最近的另一群的平均距離）。它的輪廓係數是？',
      options: ['0.4', '0.6', '−0.6', '3'],
      answer: 1, explanation: 's ＝ (b − a) ÷ max(a, b) ＝ (5 − 2) ÷ 5 ＝ 0.6。離自己群比較近，分得不錯；如果 a 比 b 大，s 就是負的。',
    },
    {
      id: 'ml16-q-negative', prompt: '一點的輪廓係數是 −0.3，表示什麼？',
      options: ['它是離群值，要刪掉', '它離另一群的平均距離比離自己群的還近，可能分錯群', '它所在的群只有它一點', 'k 選得太小'],
      answer: 1, explanation: 's 是負的，代表 b < a：它其實比較靠近另一群。常出現在兩群的交界，或群的形狀不適合 k-means 時。',
    },
    {
      id: 'ml16-q-plusplus', prompt: 'k-means++ 改進了什麼？',
      options: ['讓每一輪跑得更快', '起點的中心盡量分散，比較不會卡在不好的分法', '自動決定 k', '讓 k-means 能分出彎月形的群'],
      answer: 1, explanation: 'k-means++ 抽下一個中心時，離已有中心越遠的列機率越大，起點因此分散；搭配多跑幾次（n_init），幾乎不會卡住。k 仍要自己決定。',
    },
    {
      id: 'ml16-q-rerun', prompt: '同事用同一份資料跑兩次 k-means，第一次「群 1」是收藏家，第二次「群 1」變成常客，三群的人數一樣。怎麼回事？',
      options: ['資料被改過', '群的編號只是起點的順序，換了起點，同樣的三群可能編成不同號碼', 'k-means 算錯了', '第二次的 k 不一樣'],
      answer: 1, explanation: '分群沒有「第 1 群就是收藏家」這種固定的意義，編號跟著起點走。比較兩次結果要看分法，不看編號；ARI 就是不看編號的比較方式。',
    },
    {
      id: 'ml16-q-shape', prompt: '資料是兩個同心圓（內圈一群、外圈一群）。用 k-means（k ＝ 2）分群，結果最可能是？',
      options: ['剛好分成內圈與外圈', '用一條直線把兩圈一起切成兩半', '只要多跑幾次起點就能分對', '只要先標準化就能分對'],
      answer: 1, explanation: '點屬於最近的中心，兩個中心之間的分界是一條直線，切不出「圈」。這是方法的假設和資料不合，多跑幾次或縮放都沒用；ML17 的 DBSCAN 能處理這種形狀。',
    },
  ],
};
