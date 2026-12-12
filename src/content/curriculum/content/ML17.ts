import type { LessonContent } from '../schema';
import type { DensitySpec, HierarchySpec } from '@/lib/ml/density';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML17 階層式分群與 DBSCAN (python-code + clustering-explorer, science environment). Two made-up tables: 24 coffee shops
 * of 港邊市 (old town, the station, the hill, and three along the river road between the first two) and 135 check-ins
 * along the river (an arch on the north bank, a bowl on the south bank, 15 scattered). The check-ins are the rows
 * ml17-e-dbscan and ml17-e-kdist make, so the page and the programs agree. The explorers' numbers come from
 * src/lib/ml/density.ts; the programs are run by tests/python-science.test.ts.
 */
const shops: MlDataset = {
  id: 'ml17-shops', title: '港邊市的 24 間咖啡店', note: '每一列是一間咖啡店在地圖上的位置（公里）：舊城區、車站一帶、山腳各有一些，還有三間沿著舊城區通往車站的河濱路；',
  columns: [
    { id: 'x', label: '東西向', type: 'number', unit: '公里', decimals: 2 },
    { id: 'y', label: '南北向', type: 'number', unit: '公里', decimals: 2 },
  ],
  rows: [
    [5.18, 2.34], [3.66, 5.28], [0.97, 2.11], [2.62, 2.48], [3.4, 2.5], [5.66, 2.52],
    [1.59, 1.93], [1.94, 2.26], [3.87, 6.06], [5.56, 2.44], [4.6, 2.39], [6.23, 3.07],
    [6.08, 2.88], [3.69, 5.93], [1.51, 2.06], [4.3, 2.44], [1.66, 1.66], [4.23, 3.43],
    [1.88, 2.13], [5.26, 2.11], [2.41, 6.06], [2.08, 1.51], [1.29, 2.2], [3.75, 6.33],
  ],
};
const checkins: MlDataset = {
  id: 'ml17-checkins', title: '河岸的 135 筆打卡', note: '每一列是一筆打卡的位置（公里）：北岸的步道彎成拱形，南岸的步道彎成碗形，兩條步道交錯；另外有一些零散在別處的打卡；',
  columns: [
    { id: 'x', label: '東西向', type: 'number', unit: '公里', decimals: 3 },
    { id: 'y', label: '南北向', type: 'number', unit: '公里', decimals: 3 },
  ],
  rows: [
    [6.72, 6.294], [5.052, 6.965], [7.955, 4.733], [4.961, 7.154], [5.79, 6.899], [7.858, 4.58],
    [7.484, 5.244], [1.868, 4.156], [3.237, 6.551], [5.595, 6.757], [3.794, 6.66], [6.804, 6.513],
    [6.985, 6.257], [7.86, 4.483], [7.732, 4.297], [2.643, 5.423], [2.209, 5.718], [7.856, 4.293],
    [6.335, 6.485], [7.728, 4.366], [5.371, 7.124], [4.107, 6.76], [4.655, 6.931], [7.719, 5.066],
    [3.186, 6.225], [4.077, 6.678], [5.097, 6.963], [6.773, 6.073], [1.884, 4.644], [7.974, 4.882],
    [7.852, 5.264], [5.95, 6.496], [7.079, 6.098], [4.012, 7.0], [3.675, 6.28], [3.318, 6.073],
    [2.932, 5.712], [7.529, 5.349], [3.214, 6.255], [7.326, 6.066], [4.738, 6.76], [7.208, 6.194],
    [2.136, 5.682], [8.071, 5.213], [5.78, 6.932], [4.047, 6.681], [3.248, 6.104], [7.928, 4.822],
    [2.004, 3.696], [6.602, 6.339], [5.26, 7.085], [7.147, 6.44], [8.061, 4.283], [7.06, 5.788],
    [6.65, 6.293], [4.183, 6.786], [7.668, 4.49], [2.025, 4.834], [7.408, 5.988], [4.765, 6.988],
    [6.76, 2.716], [6.871, 2.788], [10.879, 5.002], [10.625, 4.256], [8.978, 2.71], [5.996, 3.341],
    [5.389, 4.144], [7.395, 2.826], [5.41, 3.778], [8.22, 2.477], [4.911, 4.603], [4.985, 5.199],
    [8.085, 2.48], [6.943, 2.545], [11.168, 5.742], [7.116, 2.641], [8.189, 2.19], [6.913, 2.473],
    [10.293, 3.473], [6.984, 2.695], [6.001, 3.437], [7.103, 2.312], [10.48, 3.748], [8.231, 2.395],
    [9.724, 2.855], [8.881, 2.512], [5.904, 3.624], [7.803, 2.563], [6.552, 2.856], [10.002, 3.581],
    [5.513, 3.122], [10.353, 4.221], [6.457, 2.246], [6.491, 2.828], [11.116, 4.891], [10.392, 4.219],
    [8.297, 2.525], [10.476, 3.893], [10.777, 3.902], [10.036, 3.77], [9.033, 2.641], [10.146, 3.498],
    [5.331, 4.967], [6.321, 3.172], [8.147, 2.333], [5.342, 4.33], [5.6, 3.662], [5.624, 3.917],
    [5.837, 3.166], [6.538, 2.515], [6.03, 3.363], [10.806, 4.721], [5.418, 5.347], [8.542, 2.706],
    [9.244, 3.073], [9.847, 2.872], [6.638, 2.777], [11.43, 5.519], [8.575, 3.145], [9.691, 2.683],
    [3.499, 0.749], [4.244, 6.795], [6.622, 2.767], [3.753, 3.599], [9.703, 1.605], [11.894, 1.972],
    [9.086, 7.778], [7.826, 8.47], [11.243, 1.047], [10.776, 6.169], [2.34, 1.548], [4.422, 8.92],
    [3.45, 2.375], [8.668, 1.06], [11.913, 1.541],
  ],
};

const place = ['x', 'y'];
/** Both columns are kilometres, so nothing is scaled. */
const single: HierarchySpec = { features: place, scale: 'none', linkage: 'single', k: 3 };
const complete: HierarchySpec = { ...single, linkage: 'complete' };
const average: HierarchySpec = { ...single, linkage: 'average' };
const ward: HierarchySpec = { ...single, linkage: 'ward' };
/** The density explorer starts with an eps too small; the lesson moves it to 1. */
const small: DensitySpec = { features: place, scale: 'none', eps: 0.4, minSamples: 5 };
const good: DensitySpec = { ...small, eps: 1 };

export const ML17: LessonContent = {
  lessonId: 'ML17',
  motivation: '港邊市有 24 間咖啡店，烘豆廠想設幾個配送站，每個站負責附近的店；河岸管理處手上有 135 筆打卡，想知道遊客走的是哪幾條步道。ML16 的 k-means 要先說好分幾群，而且只會切出一團一團的圓形群：咖啡店沿著河濱路連成一串，步道彎成拱形和碗形，還有零散的打卡不屬於任何一條路。這一課學兩種不同想法的分群：階層式分群從每一點自成一群開始，一次合併最近的兩群，畫成一棵樹，看完再決定切成幾群；DBSCAN 不數群，只看「附近夠不夠擠」，擠在一起的連成一群，太孤單的點就標成雜訊。',
  sections: [
    {
      id: 'ml17-merge', title: '由下往上，一次合併一對',
      blocks: [
        { type: 'p', text: '凝聚式（agglomerative）階層分群的做法很直接：一開始每一點自成一群；每一步找出「距離最近的兩群」合併成一群；一直做到只剩一群。n 個點一共合併 n − 1 次。' },
        { type: 'p', text: '兩點的距離很清楚，可是「兩群」的距離要自己定義，這叫 linkage。先用最直覺的 single linkage：兩群裡最近的兩點的距離。打開「咖啡店一次合併一對」，按「下一步」：粗線連起這一次合併的兩群，細線是已經做過的合併。第 1 次合併的是車站旁的第 6 與第 10 間，只差 0.128 公里。' },
        { type: 'example', id: 'ml17-x-tree' },
        { type: 'p', text: '一直按下去，車站、舊城區各自先長成一團；接著河濱路上的三間店像一座橋，一間接一間把兩團連起來：第 21 次合併後，舊城區、河濱路、車站已經是同一群 19 間店。山腳的 5 間店直到第 22 次（距離 1.287）才合成一群，最後一次合併在 1.936，24 間店全部變成一群。' },
        { type: 'example', id: 'ml17-e-agglom' },
        { type: 'p', text: '`AgglomerativeClustering` 加上 `distance_threshold=0` 與 `compute_distances=True`，會把整棵樹做完：`children_` 是每一次合併的兩個節點（小於 n 的是原來的點，其他是第幾次合併產生的群），`distances_` 是合併時的距離。和頁面一樣，合併的距離一路變大。' },
      ],
    },
    {
      id: 'ml17-dendrogram', title: '樹狀圖：看完再決定切幾群',
      blocks: [
        { type: 'p', text: '把每一次合併畫出來就是樹狀圖（dendrogram）。頁面把樹橫放：左邊的葉子是列號，往右是合併時的距離；兩群在多遠的地方合併，就在那裡用一條豎線接起來。打開「咖啡店一次合併一對」的「樹狀圖」。' },
        { type: 'p', text: '樹做好以後，切成幾群只是「在哪個距離切一刀」：在虛線的位置切下去，切到幾條橫線就是幾群。k-means 改 k 要重跑一次；階層式分群的樹只要做一次，切成 2、3、4 群都從同一棵樹讀出來，而且群一定是一層包一層：切成 4 群時的每一群，都完整地包在切成 3 群的某一群裡。' },
        { type: 'p', text: '要切在哪裡？看合併距離突然變大的地方。single linkage 最後幾次合併的距離是 0.780、0.902、0.992、1.287、1.936：前面都是一點一點變大，1.287 到 1.936 跳得最多，表示最後兩群離得很遠，切成 2 群（19 間與山腳 5 間）最自然。切成 3 群，被切出來的是山腳最西邊的第 21 間，只有它自己一群。' },
        { type: 'callout', tone: 'note', title: '群的編號', text: '頁面把切出來的群依「群裡最小的列號」編號：含第 1 列的是群 1。scikit-learn 的 `labels_` 編號方式不同，比較兩種結果要看分法，不要看編號。' },
      ],
    },
    {
      id: 'ml17-linkage', title: '群與群的距離：linkage',
      blocks: [
        { type: 'p', text: 'single linkage 只看最近的兩點，所以只要有一串點一個接一個，就會把兩團連成一團，這叫「鏈鎖效應」（chaining）。河濱路上的三間店就是這樣把舊城區和車站接在一起。換一種 linkage，結果完全不同：' },
        { type: 'table', head: ['linkage', '兩群的距離', '傾向'], rows: [
          ['single', '兩群最近的兩點', '能沿著彎的、長條的形狀走；容易被一串點連起來'],
          ['complete', '兩群最遠的兩點', '群比較緊、比較圓；對離群的點敏感'],
          ['average', '所有點對距離的平均', '介於 single 與 complete 之間'],
          ['ward', '合併後組內平方和增加多少', '和 k-means 的目標一樣，群大小較平均；scikit-learn 的預設'],
        ] },
        { type: 'p', text: '打開「四種 linkage」，四張小圖都切成 3 群。single 是 19、4、1；ward 把河濱路的三間店分給車站，舊城區 8 間、車站加河濱路 11 間、山腳 5 間；average 把河濱路一分為二；complete 則把舊城區、河濱路和車站西邊的兩間放在一起。下面的表格列出每一種的平均輪廓係數：average 0.697 最高，ward 0.645，single 只有 0.420。' },
        { type: 'example', id: 'ml17-x-linkages' },
        { type: 'p', text: '在同一個探索器切到「樹狀圖」，把 linkage 換成 ward：最後幾次合併的距離是 2.156、4.283、9.429、10.604，4.283 到 9.429 的跳躍最大，切成 3 群最自然，正好是三個地區。ward 的距離不是公里，是「合併後組內平方和增加多少」換算出來的量，所以數字比較大；要比的是它跳多少，不是它是多少。' },
        { type: 'example', id: 'ml17-e-linkage' },
        { type: 'p', text: '程式用 `pd.crosstab` 對照「咖啡店真正在哪一區」和 ward 的群：舊城區、山腳各自一群，河濱路的三間和車站一群。真正在哪一區是資料自己做的時候才知道的；實際分群時沒有這一欄，要自己看群裡的店，想想它們有什麼共同點。' },
        { type: 'callout', tone: 'tip', title: '階層式分群的代價', text: '一般的做法要記住每兩群的距離，n 個點要 n² 個數字，合併 n − 1 次，時間大約和 n³ 成正比。幾百、幾千列沒問題；十萬列以上就太慢，通常先用 k-means 或抽樣。' },
      ],
    },
    {
      id: 'ml17-dbscan', title: 'DBSCAN：擠在一起的才是一群',
      blocks: [
        { type: 'p', text: '河岸的打卡沿著兩條彎彎的步道，ML16 已經看過 k-means 切不出這種形狀。DBSCAN（Density-Based Spatial Clustering of Applications with Noise）換一個角度：一群是「點擠在一起的地方」，中間隔著空曠的地方就是不同群。它有兩個參數：半徑 eps，和「夠擠」的門檻 min_samples。每一點分成三種：' },
        { type: 'list', items: [
          '核心點：半徑 eps 內（含剛好等於 eps）至少有 min_samples 個點，自己也算一個。',
          '邊界點：自己不是核心點，但在某個核心點的 eps 內。',
          '雜訊：兩者都不是，不屬於任何一群。',
        ] },
        { type: 'p', text: '從一個核心點出發，它 eps 內的點都同一群；其中的核心點再往外擴，一路擴到擴不動為止，就是一群。邊界點會被拉進群裡，但不會再往外擴。所以群的形狀沒有限制，彎的、長條的都可以；群數也不用先說，資料有幾塊擠在一起的地方，就有幾群。' },
        { type: 'p', text: '打開「河岸的打卡」：min_samples ＝ 5、eps ＝ 0.4 公里時，步道被切成 9 段，46 筆是雜訊：eps 太小，步道上稍微稀疏的地方就斷開了。把 eps 拉到 1，兩條步道各成一群：118 個核心點、4 個邊界點、13 筆雜訊。在「畫出這一列的 eps 範圍」選第 130 列，看它為什麼是邊界點：它的 eps 圈裡只有 3 筆（含自己），不到 5，但圈裡有南岸的核心點。' },
        { type: 'example', id: 'ml17-x-density' },
        { type: 'p', text: '再把 eps 拉到 1.5：兩條步道之間最近的地方被連起來，只剩 1 群。eps 太大，該分開的會連在一起；太小，該連在一起的會斷開，還會多出一堆雜訊。' },
        { type: 'example', id: 'ml17-e-dbscan' },
        { type: 'p', text: 'scikit-learn 的 `DBSCAN` 把雜訊標成 −1，`core_sample_indices_` 是核心點的列。eps ＝ 1 時，北岸 60 筆有 59 筆在群 0、1 筆是雜訊；南岸 60 筆全在群 1；15 筆零散的打卡有 12 筆是雜訊，另外 3 筆剛好落在步道旁，被當成步道的一部分。' },
      ],
    },
    {
      id: 'ml17-eps', title: '挑 eps 與 min_samples',
      blocks: [
        { type: 'p', text: '一個點是不是核心點，只看它到「第 min_samples 近的點」（自己算第 1 近）有多遠，這個距離叫 k-距離：k-距離不超過 eps，eps 內就有 min_samples 個點。把每一點的 k-距離由小排到大畫出來，步道上的點都很小，雜訊的點很大，中間會有一段突然往上翹。eps 挑在翹起來的地方附近，大部分的點是核心點，孤單的點留在外面。' },
        { type: 'p', text: '在「河岸的打卡」切到「k-距離圖」：min_samples ＝ 5 時，k-距離的中位數是 0.411，前一百多點都在 1 以下，最後十幾點才往上翹到 3 以上。eps ＝ 1 的虛線上方有 17 點，正好是 4 個邊界點加 13 筆雜訊。' },
        { type: 'example', id: 'ml17-e-kdist' },
        { type: 'p', text: 'min_samples 決定「多擠才算擠」。min_samples 越大，核心點越少、雜訊越多：eps ＝ 1 時，min_samples 從 5 改成 10，雜訊從 13 筆變成 22 筆；改成 3，連三筆零散的打卡都能自成一群，變成 3 群。常見的起點是 min_samples ＝ 特徵數 × 2，資料越吵就越大。' },
        { type: 'callout', tone: 'warning', title: 'DBSCAN 也要縮放', text: 'eps 是一個距離，對每一欄一視同仁。這一課的兩欄都是公里，不必縮放；如果一欄是公里、一欄是元，要先標準化，eps 也就變成標準化後的距離。另外，各群的密度差很多時（一群很密、一群很稀），一個 eps 很難同時照顧兩者，這是 DBSCAN 的弱點。' },
      ],
    },
    {
      id: 'ml17-choose', title: '三種方法怎麼選',
      blocks: [
        { type: 'p', text: '下面的程式把兩個彎月加上 15 個零散的點，用四種方法分成兩群，再用 ARI（ML16）和真正的彎月比較：' },
        { type: 'example', id: 'ml17-e-compare' },
        { type: 'p', text: 'k-means 和 ward 都用直線把彎月切開，ARI 只有 0.24 與 0.58；single linkage 照理最會沿著彎的形狀走，可是零散的點中有一個離得特別遠，single 最後一刀就把它單獨切出來，另一群是其他全部 314 點，ARI 是 0；DBSCAN 把兩個彎月分得一點不差，9 個零散的點標成雜訊。' },
        { type: 'table', head: ['', 'k-means', '階層式分群', 'DBSCAN'], rows: [
          ['要先決定群數', '要（k）', '不用，看樹再切', '不用（但要 eps、min_samples）'],
          ['群的形狀', '一團一團、大致是圓的', '看 linkage：single 能走彎的，ward 像 k-means', '任意形狀'],
          ['雜訊與離群值', '每一點都要分進一群', '每一點都要分進一群；single 會被離群值影響', '標成雜訊，不硬塞'],
          ['看得到的結構', '只有一層', '一層包一層的樹', '只有一層'],
          ['資料量', '很大也可以', '幾千列以內', '中等；有空間索引時可以更大'],
        ] },
        { type: 'p', text: '沒有一種方法永遠最好。先畫圖看資料的樣子：一團一團、要指定群數，用 k-means；想看大類裡的小類、資料不多，用階層式分群；形狀彎曲、有雜訊、不知道幾群，用 DBSCAN。分完以後，都要回到資料看每一群是誰。' },
        { type: 'callout', tone: 'note', title: 'ML16 與 ML17', text: '這兩課的分群都沒有答案可以對。輪廓係數、ARI 只是參考：輪廓係數偏好圓形、分得開的群，遇到彎月形狀時，分對的 DBSCAN 不一定分數最高。真正的問題永遠是「這樣分，能不能拿來做事」。' },
      ],
    },
  ],
  examples: [
    { id: 'ml17-e-agglom', title: '整棵樹', description: 'single linkage 合併到剩一群，列出前幾次與最後幾次合併，再切成 2、3、4 群。', code: { Python: code`import numpy as np
from sklearn.cluster import AgglomerativeClustering

# 24 coffee shops of 港邊市: east-west and north-south position (km)
X = np.array([
    [5.18, 2.34], [3.66, 5.28], [0.97, 2.11], [2.62, 2.48],
    [3.4, 2.5], [5.66, 2.52], [1.59, 1.93], [1.94, 2.26],
    [3.87, 6.06], [5.56, 2.44], [4.6, 2.39], [6.23, 3.07],
    [6.08, 2.88], [3.69, 5.93], [1.51, 2.06], [4.3, 2.44],
    [1.66, 1.66], [4.23, 3.43], [1.88, 2.13], [5.26, 2.11],
    [2.41, 6.06], [2.08, 1.51], [1.29, 2.2], [3.75, 6.33],
])
n = len(X)
model = AgglomerativeClustering(n_clusters=None, distance_threshold=0, linkage="single", compute_distances=True).fit(X)
members = {i: [i] for i in range(n)}               # node id -> rows; merge m makes node n + m - 1
for step, ((a, b), height) in enumerate(zip(model.children_, model.distances_), start=1):
    rows = sorted(members.pop(a) + members.pop(b))
    members[n + step - 1] = rows
    if step <= 4 or step > n - 5:
        shown = " ".join(str(r + 1) for r in rows) if len(rows) <= 5 else f"{len(rows)} shops"
        print(f"merge {step:2d} at {height:.3f}: {shown}")
    elif step == 5:
        print("...")
for k in (2, 3, 4):
    labels = AgglomerativeClustering(n_clusters=k, linkage="single").fit_predict(X)
    print(f"cut into {k}: sizes {sorted(np.bincount(labels).tolist(), reverse=True)}")` }, output: 'merge  1 at 0.128: 6 10\nmerge  2 at 0.143: 8 19\nmerge  3 at 0.153: 7 15\nmerge  4 at 0.222: 9 14\n...\nmerge 20 at 0.902: 18 shops\nmerge 21 at 0.992: 19 shops\nmerge 22 at 1.287: 2 9 14 21 24\nmerge 23 at 1.936: 24 shops\ncut into 2: sizes [19, 5]\ncut into 3: sizes [19, 4, 1]\ncut into 4: sizes [18, 4, 1, 1]' },
    { id: 'ml17-e-linkage', title: '四種 linkage', description: '同樣切成 3 群，比較每一群的大小與平均輪廓係數。', code: { Python: code`import numpy as np
from sklearn.cluster import AgglomerativeClustering

# 24 coffee shops of 港邊市: east-west and north-south position (km)
X = np.array([
    [5.18, 2.34], [3.66, 5.28], [0.97, 2.11], [2.62, 2.48],
    [3.4, 2.5], [5.66, 2.52], [1.59, 1.93], [1.94, 2.26],
    [3.87, 6.06], [5.56, 2.44], [4.6, 2.39], [6.23, 3.07],
    [6.08, 2.88], [3.69, 5.93], [1.51, 2.06], [4.3, 2.44],
    [1.66, 1.66], [4.23, 3.43], [1.88, 2.13], [5.26, 2.11],
    [2.41, 6.06], [2.08, 1.51], [1.29, 2.2], [3.75, 6.33],
])
import pandas as pd
from sklearn.metrics import silhouette_score

area = np.array(["station", "hill", "old", "river", "river", "station", "old", "old", "hill", "station", "station", "station", "station", "hill", "old", "river", "old", "station", "old", "station", "hill", "old", "old", "hill"])   # where each shop is; the clustering never sees it
for linkage in ["single", "complete", "average", "ward"]:
    labels = AgglomerativeClustering(n_clusters=3, linkage=linkage).fit_predict(X)
    sizes = sorted(np.bincount(labels).tolist(), reverse=True)
    print(f"{linkage:8s} sizes {str(sizes):12s} silhouette {silhouette_score(X, labels):.3f}")
ward = AgglomerativeClustering(n_clusters=3, linkage="ward").fit_predict(X)
print(pd.crosstab(area, ward, rownames=["area"], colnames=["ward cluster"]))` }, output: 'single   sizes [19, 4, 1]   silhouette 0.420\ncomplete sizes [13, 6, 5]   silhouette 0.570\naverage  sizes [10, 9, 5]   silhouette 0.697\nward     sizes [11, 8, 5]   silhouette 0.645\nward cluster  0  1  2\narea                 \nhill          0  0  5\nold           0  8  0\nriver         3  0  0\nstation       8  0  0' },
    { id: 'ml17-e-dbscan', title: '改變 eps', description: 'min_samples ＝ 5，eps 從 0.3 到 1.4 的群數、核心點與雜訊。', code: { Python: code`import numpy as np

rng = np.random.default_rng(20)
a, b = rng.uniform(0, np.pi, 60), rng.uniform(0, np.pi, 60)
north = np.column_stack([5 + 3 * np.cos(a), 4 + 3 * np.sin(a)]) + rng.normal(0, 0.2, (60, 2))     # an arch
south = np.column_stack([8 - 3 * np.cos(b), 5.5 - 3 * np.sin(b)]) + rng.normal(0, 0.2, (60, 2))   # a bowl under it
scattered = np.column_stack([rng.uniform(1, 12, 15), rng.uniform(0, 9, 15)])
X = np.vstack([north, south, scattered]).round(3)     # check-ins along the river (km)
bank = np.repeat(["north", "south", "scattered"], [60, 60, 15])
import pandas as pd
from sklearn.cluster import DBSCAN

for eps in [0.3, 0.5, 0.7, 1.0, 1.2, 1.4]:
    model = DBSCAN(eps=eps, min_samples=5).fit(X)
    labels = model.labels_                       # -1 is noise
    clusters = len(set(labels) - {-1})
    print(f"eps {eps:.1f}: {clusters:2d} clusters, {len(model.core_sample_indices_):3d} core, {(labels == -1).sum():3d} noise")
labels = DBSCAN(eps=1.0, min_samples=5).fit_predict(X)
print(pd.crosstab(bank, labels, rownames=["bank"], colnames=["eps 1.0"]))` }, output: 'eps 0.3:  8 clusters,  37 core,  70 noise\neps 0.5:  5 clusters,  90 core,  33 noise\neps 0.7:  2 clusters, 108 core,  21 noise\neps 1.0:  2 clusters, 118 core,  13 noise\neps 1.2:  2 clusters, 120 core,  11 noise\neps 1.4:  1 clusters, 122 core,  10 noise\neps 1.0    -1   0   1\nbank                 \nnorth       1  59   0\nscattered  12   1   2\nsouth       0   0  60' },
    { id: 'ml17-e-kdist', title: 'k-距離', description: '每一點到第 5 近的點的距離，看大部分的點落在哪裡。', code: { Python: code`import numpy as np

rng = np.random.default_rng(20)
a, b = rng.uniform(0, np.pi, 60), rng.uniform(0, np.pi, 60)
north = np.column_stack([5 + 3 * np.cos(a), 4 + 3 * np.sin(a)]) + rng.normal(0, 0.2, (60, 2))     # an arch
south = np.column_stack([8 - 3 * np.cos(b), 5.5 - 3 * np.sin(b)]) + rng.normal(0, 0.2, (60, 2))   # a bowl under it
scattered = np.column_stack([rng.uniform(1, 12, 15), rng.uniform(0, 9, 15)])
X = np.vstack([north, south, scattered]).round(3)     # check-ins along the river (km)
bank = np.repeat(["north", "south", "scattered"], [60, 60, 15])
from sklearn.neighbors import NearestNeighbors

min_samples = 5
distances, _ = NearestNeighbors(n_neighbors=min_samples).fit(X).kneighbors(X)   # the point itself comes first
k_distance = np.sort(distances[:, -1])
for q in [25, 50, 75, 90, 95, 100]:
    print(f"{q:3d}% of the points have a k-distance up to {np.percentile(k_distance, q):.2f}")
jumps = np.diff(k_distance)
print(f"the biggest jumps start at ranks {sorted((np.argsort(jumps)[-3:] + 1).tolist())} of {len(X)}")
for eps in [0.5, 1.0]:
    print(f"eps {eps}: {(k_distance > eps).sum()} points are not core points")` }, output: ' 25% of the points have a k-distance up to 0.29\n 50% of the points have a k-distance up to 0.41\n 75% of the points have a k-distance up to 0.59\n 90% of the points have a k-distance up to 1.29\n 95% of the points have a k-distance up to 2.07\n100% of the points have a k-distance up to 3.11\nthe biggest jumps start at ranks [124, 128, 134] of 135\neps 0.5: 45 points are not core points\neps 1.0: 17 points are not core points' },
    { id: 'ml17-e-compare', title: '彎月與雜訊', description: 'k-means、ward、single、DBSCAN 分同一份資料。', code: { Python: code`import numpy as np
from sklearn.cluster import DBSCAN, AgglomerativeClustering, KMeans
from sklearn.datasets import make_moons
from sklearn.metrics import adjusted_rand_score

moons, truth = make_moons(n_samples=300, noise=0.06, random_state=1)
rng = np.random.default_rng(17)
X = np.vstack([moons, rng.uniform([-1.5, -1], [2.5, 1.5], (15, 2))])   # two moons and 15 stray points
methods = {
    "k-means": KMeans(n_clusters=2, n_init=10, random_state=0),
    "ward": AgglomerativeClustering(n_clusters=2, linkage="ward"),
    "single": AgglomerativeClustering(n_clusters=2, linkage="single"),
    "DBSCAN": DBSCAN(eps=0.2, min_samples=5),
}
for name, model in methods.items():
    labels = model.fit_predict(X)
    sizes = sorted(np.bincount(labels[labels >= 0]).tolist(), reverse=True)
    ari = adjusted_rand_score(truth, labels[:300])    # agreement on the moons' own points
    print(f"{name:8s} ARI {ari:z6.3f}  sizes {str(sizes):11s} noise {(labels == -1).sum()}")` }, output: 'k-means  ARI  0.241  sizes [160, 155]  noise 0\nward     ARI  0.576  sizes [195, 120]  noise 0\nsingle   ARI  0.000  sizes [314, 1]    noise 0\nDBSCAN   ARI  1.000  sizes [155, 151]  noise 9' },
  ],
  ml: {
    datasets: [shops, checkins],
    explorers: [
      {
        type: 'hierarchy', id: 'ml17-x-tree', title: '咖啡店一次合併一對', dataset: 'ml17-shops', views: ['merges', 'dendrogram', 'table'],
        description: '按「下一步」，一次合併最近的兩群；切到「樹狀圖」看整棵樹，決定切成幾群。可以換 linkage。',
        hierarchy: single,
      },
      {
        type: 'hierarchy', id: 'ml17-x-linkages', title: '四種 linkage', dataset: 'ml17-shops', views: ['linkages', 'dendrogram'],
        description: '同樣的 24 間店、同樣切成 k 群，single、complete、average、ward 分出來的群並排比較。',
        hierarchy: ward,
      },
      {
        type: 'density', id: 'ml17-x-density', title: '河岸的打卡', dataset: 'ml17-checkins', views: ['dbscan', 'kdistance', 'table'],
        description: '移動 eps、改 min_samples，看 DBSCAN 找出幾群、哪些是雜訊；「k-距離圖」幫你挑 eps。',
        density: small, eps: { min: 0.1, max: 2, step: 0.1 },
      },
    ],
    exercises: [
      {
        id: 'ml17-m-merges', kind: 'table', title: '合併的距離',
        statement: '用「咖啡店一次合併一對」，linkage 是 single。讀出第 1 次與第 22 次合併的距離、第 22 次合併後那一群有幾間店，以及最後一次（第 23 次）合併的距離。',
        blanks: [
          { id: 'first', label: '第 1 次合併的距離（公里）', query: { of: 'merge-height', dataset: 'ml17-shops', hierarchy: single, step: 1 }, answer: 0.128, tolerance: 0.002 },
          { id: 'hill', label: '第 22 次合併的距離（公里）', query: { of: 'merge-height', dataset: 'ml17-shops', hierarchy: single, step: 22 }, answer: 1.287, tolerance: 0.002 },
          { id: 'size', label: '第 22 次合併後那一群有幾間店', query: { of: 'merge-size', dataset: 'ml17-shops', hierarchy: single, step: 22 }, answer: 5 },
          { id: 'last', label: '第 23 次合併的距離（公里）', query: { of: 'merge-height', dataset: 'ml17-shops', hierarchy: single, step: 23 }, answer: 1.936, tolerance: 0.002 },
        ],
        hints: ['做過的合併都列在散佈圖下面的表格裡：次、合併的兩群、距離、合併後點數。', '按「合併到剩一群」可以一次看到全部 23 次。'],
        explanation: '第 1 次合併的是車站旁的第 6 與第 10 間，只差 0.128 公里。第 22 次把山腳的店合成一群 5 間，距離 1.287；最後一次在 1.936 把山腳和其他 19 間合在一起。合併的距離一路變大，最後一次跳得最多。',
        mistakes: [
          { answer: { first: '0.128', hill: '0.992', size: '19', last: '1.936' }, why: '讀成第 21 次合併：那一次合起來的是舊城區、河濱路與車站的 19 間。' },
          { answer: { first: '0.128', hill: '1.287', size: '24', last: '1.936' }, why: '24 間是最後一次合併後的大小；第 22 次只合成山腳的 5 間。' },
        ],
      },
      {
        id: 'ml17-m-cut', kind: 'table', title: '切成三群',
        statement: '用「樹狀圖」把咖啡店切成 3 群（群依最小的列號編號）。分別讀出 single 與 ward 每一群有幾間店。',
        blanks: [
          { id: 's1', label: 'single：群 1', query: { of: 'hierarchy-size', dataset: 'ml17-shops', hierarchy: single, cluster: 1 }, answer: 19 },
          { id: 's2', label: 'single：群 2', query: { of: 'hierarchy-size', dataset: 'ml17-shops', hierarchy: single, cluster: 2 }, answer: 4 },
          { id: 's3', label: 'single：群 3', query: { of: 'hierarchy-size', dataset: 'ml17-shops', hierarchy: single, cluster: 3 }, answer: 1 },
          { id: 'w1', label: 'ward：群 1', query: { of: 'hierarchy-size', dataset: 'ml17-shops', hierarchy: ward, cluster: 1 }, answer: 11 },
          { id: 'w3', label: 'ward：群 3', query: { of: 'hierarchy-size', dataset: 'ml17-shops', hierarchy: ward, cluster: 3 }, answer: 8 },
        ],
        hints: ['樹狀圖下面的表格列出每一群的點數與列。', '「四種 linkage」也有每一群的點數。'],
        explanation: 'single 被河濱路串起來：舊城區、河濱路、車站一共 19 間是群 1，山腳 4 間是群 2，第 21 間自己一群。ward 切出三個地區：群 1 是車站加河濱路 11 間（含第 1 列），群 2 是山腳 5 間，群 3 是舊城區 8 間。',
        mistakes: [
          { answer: { s1: '11', s2: '5', s3: '8', w1: '11', w3: '8' }, why: 'single 的三群讀成 ward 的：single 會沿著河濱路把兩個地區串在一起。' },
          { answer: { s1: '19', s2: '5', s3: '0', w1: '11', w3: '8' }, why: '那是切成 2 群的結果；切成 3 群時，山腳的第 21 間會被單獨切出來。' },
        ],
      },
      {
        id: 'ml17-m-river', kind: 'table', title: '河濱路的店去哪裡',
        statement: '第 4、16 列是河濱路上的店。切成 3 群時，它們在 average 與 ward 各分到第幾群？（填群號）',
        blanks: [
          { id: 'a4', label: 'average：第 4 列', query: { of: 'hierarchy-of', dataset: 'ml17-shops', hierarchy: average, row: 4 }, answer: 3 },
          { id: 'a16', label: 'average：第 16 列', query: { of: 'hierarchy-of', dataset: 'ml17-shops', hierarchy: average, row: 16 }, answer: 1 },
          { id: 'w4', label: 'ward：第 4 列', query: { of: 'hierarchy-of', dataset: 'ml17-shops', hierarchy: ward, row: 4 }, answer: 1 },
          { id: 'w16', label: 'ward：第 16 列', query: { of: 'hierarchy-of', dataset: 'ml17-shops', hierarchy: ward, row: 16 }, answer: 1 },
        ],
        hints: ['在「樹狀圖」換 linkage，表格的「列」欄列出每一群有哪些列。'],
        explanation: 'average 把河濱路一分為二：靠舊城區的第 4 列和舊城區同一群（群 3），靠車站的第 16 列和車站同一群（群 1）。ward 把三間都分給車站。河濱路正好在兩區之間，分給誰都說得通；不同的 linkage 對「中間的點」會有不同的答案。',
        mistakes: [
          { answer: { a4: '1', a16: '1', w4: '1', w16: '1' }, why: 'average 的第 4 列和舊城區在一起，是群 3。' },
          { answer: { a4: '3', a16: '1', w4: '3', w16: '1' }, why: 'ward 的三間河濱路店都和車站同一群（群 1）。' },
        ],
      },
      {
        id: 'ml17-m-silhouette', kind: 'table', title: '哪種 linkage 分得開',
        statement: '用「四種 linkage」，k ＝ 3。讀出四種 linkage 的平均輪廓係數。',
        blanks: [
          { id: 'single', label: 'single', query: { of: 'hierarchy-silhouette', dataset: 'ml17-shops', hierarchy: single }, answer: 0.42, tolerance: 0.002 },
          { id: 'complete', label: 'complete', query: { of: 'hierarchy-silhouette', dataset: 'ml17-shops', hierarchy: complete }, answer: 0.57, tolerance: 0.002 },
          { id: 'average', label: 'average', query: { of: 'hierarchy-silhouette', dataset: 'ml17-shops', hierarchy: average }, answer: 0.697, tolerance: 0.002 },
          { id: 'ward', label: 'ward', query: { of: 'hierarchy-silhouette', dataset: 'ml17-shops', hierarchy: ward }, answer: 0.645, tolerance: 0.002 },
        ],
        hints: ['表格最右邊一欄是平均輪廓係數。'],
        explanation: 'single 只有 0.420：19 間擠在同一群，群裡的店彼此很遠。average 0.697 最高，ward 0.645 其次。輪廓係數最高的不一定是最好的分法：ward 的三群正好是三個地區，比較好解釋；average 把河濱路切成兩半，分數卻比較高。',
        mistakes: [
          { answer: { single: '0.645', complete: '0.57', average: '0.697', ward: '0.42' }, why: 'single 和 ward 讀反了。' },
        ],
      },
      {
        id: 'ml17-m-dbscan', kind: 'table', title: 'eps ＝ 1 的 DBSCAN',
        statement: '用「河岸的打卡」，min_samples ＝ 5，把 eps 拉到 1。讀出群數、核心點、邊界點與雜訊的數量，以及第 130 列分到第幾群（雜訊填 0）。',
        blanks: [
          { id: 'clusters', label: '群數', query: { of: 'dbscan-count', dataset: 'ml17-checkins', density: good, what: 'clusters' }, answer: 2 },
          { id: 'core', label: '核心點', query: { of: 'dbscan-count', dataset: 'ml17-checkins', density: good, what: 'core' }, answer: 118 },
          { id: 'border', label: '邊界點', query: { of: 'dbscan-count', dataset: 'ml17-checkins', density: good, what: 'border' }, answer: 4 },
          { id: 'noise', label: '雜訊', query: { of: 'dbscan-count', dataset: 'ml17-checkins', density: good, what: 'noise' }, answer: 13 },
          { id: 'row', label: '第 130 列的群（雜訊填 0）', query: { of: 'dbscan-of', dataset: 'ml17-checkins', density: good, row: 130 }, answer: 2 },
        ],
        hints: ['狀態列寫著群數與三種點的數量。', '在「畫出這一列的 eps 範圍」選第 130 列，下面會說明它是哪一種點、在哪一群。'],
        explanation: '兩條步道各成一群。118 個核心點、4 個邊界點、13 筆雜訊，加起來 135。第 130 列是一筆零散的打卡，eps 內只有 3 筆（含自己），不是核心點；但它在南岸一個核心點的 eps 內，所以是群 2 的邊界點。',
        mistakes: [
          { answer: { clusters: '9', core: '63', border: '26', noise: '46', row: '0' }, why: '讀的是 eps ＝ 0.4 的課程起點；要把 eps 拉到 1。' },
          { answer: { clusters: '2', core: '118', border: '4', noise: '13', row: '0' }, why: '第 130 列不是雜訊：它在某個核心點的 eps 內，是邊界點。' },
        ],
      },
      {
        id: 'ml17-m-eps', kind: 'table', title: 'eps 與 min_samples',
        statement: '用「河岸的打卡」。讀出 min_samples ＝ 5 時 eps ＝ 0.7 與 1.5 的群數；eps ＝ 1 時 min_samples ＝ 10 的雜訊數；以及「k-距離圖」上 min_samples ＝ 5 時 k-距離的中位數。',
        blanks: [
          { id: 'e07', label: 'eps ＝ 0.7 的群數', query: { of: 'dbscan-count', dataset: 'ml17-checkins', density: { ...small, eps: 0.7 }, what: 'clusters' }, answer: 2 },
          { id: 'e15', label: 'eps ＝ 1.5 的群數', query: { of: 'dbscan-count', dataset: 'ml17-checkins', density: { ...small, eps: 1.5 }, what: 'clusters' }, answer: 1 },
          { id: 'm10', label: 'eps ＝ 1、min_samples ＝ 10 的雜訊', query: { of: 'dbscan-count', dataset: 'ml17-checkins', density: { ...good, minSamples: 10 }, what: 'noise' }, answer: 22 },
          { id: 'median', label: 'k-距離的中位數（min_samples ＝ 5）', query: { of: 'k-distance', dataset: 'ml17-checkins', density: good }, answer: 0.411, tolerance: 0.002 },
        ],
        hints: ['滑桿一格是 0.1。', '「k-距離圖」下面的狀態列寫著中位數。'],
        explanation: 'eps ＝ 0.7 已經把兩條步道各連成一群；拉到 1.5，兩條步道最近的地方被連起來，只剩 1 群。min_samples 從 5 改成 10，要更擠才算核心點，雜訊從 13 增加到 22。k-距離的中位數 0.411：一半的點在 0.411 公里內就有 5 筆打卡（含自己）。',
        mistakes: [
          { answer: { e07: '2', e15: '2', m10: '22', median: '0.411' }, why: 'eps ＝ 1.5 時兩條步道已經連在一起，只剩 1 群。' },
          { answer: { e07: '2', e15: '1', m10: '13', median: '0.411' }, why: '13 是 min_samples ＝ 5 的雜訊；改成 10 以後更多點不算核心點。' },
        ],
      },
      {
        id: 'ml17-m-classify', kind: 'classify', title: '用哪一種分群？',
        statement: '下面每一份資料，最適合用哪一種分群方法？',
        categories: ['k-means', '階層式分群', 'DBSCAN'],
        items: [
          { id: 'river', text: '沿著兩條彎彎的步道的打卡點，還混著一些零散的打卡', answer: 2, why: '群是彎的，還有不屬於任何一群的點：DBSCAN 不限形狀，也能把雜訊挑出來。' },
          { id: 'beans', text: '30 種咖啡豆的風味分數，想畫成一棵樹，看哪些豆子先湊在一起、大類裡有哪些小類', answer: 1, why: '想看一層包一層的結構，資料又不多，正是階層式分群的樹狀圖。' },
          { id: 'members', text: '20 萬位會員的消費紀錄，行銷部要分成 4 群各發一種優惠', answer: 0, why: '資料很大、群數已經決定：k-means 快，也直接給 4 群。' },
          { id: 'fraud', text: '刷卡地點與金額，不知道有幾種正常的模式，想把不屬於任何模式的交易挑出來', answer: 2, why: '不用先定群數，雜訊就是不屬於任何密集區域的交易。' },
          { id: 'species', text: '50 種動物的特徵，想知道哪些是近親、再往上合成更大的類', answer: 1, why: '近親先合併、再一層層往上，就是凝聚式分群的樹。' },
        ],
        hints: ['先問：要不要先定群數？群是什麼形狀？有沒有雜訊？要不要看一層一層的結構？資料有多大？'],
        explanation: '群數已知、資料大、群一團一團的，用 k-means；想看一層包一層的結構、資料不多，用階層式分群；形狀彎、有雜訊、群數未知，用 DBSCAN。',
        mistakes: [
          { answer: { river: '0', beans: '1', members: '0', fraud: '2', species: '1' }, why: '彎的步道 k-means 切不出來，還會把零散的打卡硬塞進群裡。' },
          { answer: { river: '2', beans: '1', members: '1', fraud: '2', species: '1' }, why: '20 萬列做階層式分群太慢，群數也已經決定了，用 k-means。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml17-x-single', title: '自己做 single linkage',
      statement: '讀入 k 與一些點。一開始每一點自成一群，每一步找出距離最近的兩群合併：兩群的距離是兩群各取一點、最近的那兩點的直線距離（single linkage）。合併到剩 k 群為止。群依「群裡最小的列號」排序；有幾對一樣近時，合併排在最前面的那一對（先比第一群、再比第二群）。',
      inputFormat: '第一行是 k。接下來是 CSV：第一行是欄名，之後每一行是一個點，每一欄都是數字。',
      outputFormat: '每一次合併印一行：`merge 次數: rows 甲 + 乙 at 距離`，甲、乙是兩群各自最小的列號（從 1 開始），距離印到小數第三位。最後每一群印一行 `cluster 編號: 列號`，列號由小到大、以空白分隔。k 不在 1 到點數之間時只印 `k must be 1 to 點數`。',
      constraints: ['1 到 100 個點，1 到 6 欄'],
      samples: [{ kind: 'normal', input: '2\nx,y\n0,0\n1,0\n2.2,0\n3.5,0\n3.5,3\n9,0\n', output: 'merge 1: rows 1 + 2 at 1.000\nmerge 2: rows 1 + 3 at 1.200\nmerge 3: rows 1 + 4 at 1.300\nmerge 4: rows 1 + 5 at 3.000\ncluster 1: 1 2 3 4 5\ncluster 2: 6', note: '一排點一個接一個合併成一串，最遠的第 6 列自己一群' }],
      tests: [
        { kind: 'normal', input: '3\nx,y\n0,0\n0,1\n0,2\n5,0\n5,1\n9,9\n', output: 'merge 1: rows 1 + 2 at 1.000\nmerge 2: rows 1 + 3 at 1.000\nmerge 3: rows 4 + 5 at 1.000\ncluster 1: 1 2 3\ncluster 2: 4 5\ncluster 3: 6', note: '兩段直線與一個遠處的點' },
        { kind: 'normal', input: '3\nx\n1\n4\n9\n', output: 'cluster 1: 1\ncluster 2: 2\ncluster 3: 3', note: '只有一欄；k 等於點數時不必合併' },
        { kind: 'edge', input: '2\nx,y\n0,0\n1,0\n2,0\n10,0\n11,0\n', output: 'merge 1: rows 1 + 2 at 1.000\nmerge 2: rows 1 + 3 at 1.000\nmerge 3: rows 4 + 5 at 1.000\ncluster 1: 1 2 3\ncluster 2: 4 5', note: '三對都是 1：先合併第 1、2 列，再把第 3 列接上，最後才是第 4、5 列' },
        { kind: 'edge', input: '1\nx,y\n0,0\n3,4\n6,8\n', output: 'merge 1: rows 1 + 2 at 5.000\nmerge 2: rows 1 + 3 at 5.000\ncluster 1: 1 2 3', note: '合併到剩一群' },
        { kind: 'edge', input: '2\nx,y\n0,0\n2,0\n4,0\n', output: 'merge 1: rows 1 + 2 at 2.000\ncluster 1: 1 2\ncluster 2: 3', note: '第 1、2 列和第 2、3 列一樣近，合併排在前面的一對' },
        { kind: 'error', input: '0\nx,y\n0,0\n1,1\n', output: 'k must be 1 to 2', note: 'k 不能是 0' },
      ],
      errorPolicy: '題目保證格式正確；只需要處理 k 的範圍。',
      hints: [
        '`math.dist(p, q)` 是兩點的直線距離；兩群的距離是 `min(...)`。',
        '用兩層迴圈 `x < y` 找最近的一對，只在「比目前最小的還小」時才換，一樣近時就會留下前面那一對。',
        '把第二群併進第一群，再刪掉第二群，群的順序就一直是依最小的列號排好的。',
      ],
      solution: { Python: code`import csv
import math
import sys

k = int(sys.stdin.readline())
reader = csv.reader(sys.stdin)
next(reader)                                   # the header
points = [[float(v) for v in row] for row in reader if row]
n = len(points)

if not 1 <= k <= n:
    print(f"k must be 1 to {n}")
    sys.exit()
clusters = [[i] for i in range(n)]             # each cluster's rows, in order of its least row

def gap(a, b):                                 # single linkage: the nearest two points
    return min(math.dist(points[i], points[j]) for i in a for j in b)

step = 0
while len(clusters) > k:
    best = None
    for x in range(len(clusters)):
        for y in range(x + 1, len(clusters)):
            d = gap(clusters[x], clusters[y])
            if best is None or d < best[0]:    # a tie keeps the pair found first
                best = (d, x, y)
    d, x, y = best
    step += 1
    print(f"merge {step}: rows {clusters[x][0] + 1} + {clusters[y][0] + 1} at {d:.3f}")
    clusters[x] = sorted(clusters[x] + clusters[y])
    del clusters[y]
for c, rows in enumerate(clusters, start=1):
    print(f"cluster {c}: " + " ".join(str(r + 1) for r in rows))` },
      judge: 'none',
    },
    {
      id: 'ml17-x-dbscan', title: '自己做 DBSCAN',
      statement: '讀入 eps、min_samples 與一些點，做 DBSCAN：一點的鄰居是直線距離不超過 eps 的點（含自己）；鄰居至少 min_samples 個的是核心點。照列的順序，從第一個還沒有群的核心點開始一群，把它的鄰居都放進這一群，鄰居中的核心點再繼續往外擴，直到擴不動；然後找下一個還沒有群的核心點。不是核心點、但被放進某一群的是邊界點；沒有群的是雜訊。',
      inputFormat: '第一行是 eps 與 min_samples，以空白分隔。接下來是 CSV：第一行是欄名，之後每一行是一個點，每一欄都是數字。',
      outputFormat: '每一列印一行：`row 列號: cluster 群號 core` 或 `row 列號: cluster 群號 border`，雜訊印 `row 列號: noise`；群號從 1 開始。最後印 `clusters 群數 core 核心點數 border 邊界點數 noise 雜訊數`。eps 不是正數或 min_samples 小於 1 時只印 `eps must be positive and min_samples at least 1`。',
      constraints: ['1 到 200 個點，1 到 6 欄', 'min_samples 不超過 20'],
      samples: [{ kind: 'normal', input: '1 3\nx,y\n0,0\n0.5,0\n1,0\n1.5,0\n5,5\n5,5.5\n9,0\n', output: 'row 1: cluster 1 core\nrow 2: cluster 1 core\nrow 3: cluster 1 core\nrow 4: cluster 1 core\nrow 5: noise\nrow 6: noise\nrow 7: noise\nclusters 1 core 4 border 0 noise 3', note: '前四列一個接一個，都是核心點；第 5、6 列只有兩點，不夠 3 個' }],
      tests: [
        { kind: 'normal', input: '1 3\nx,y\n0,0\n1,0\n2,0\n3,0\n4,0\n3,1\n', output: 'row 1: cluster 1 border\nrow 2: cluster 1 core\nrow 3: cluster 1 core\nrow 4: cluster 1 core\nrow 5: cluster 1 border\nrow 6: cluster 1 border\nclusters 1 core 3 border 3 noise 0', note: '兩端與第 6 列不是核心點，但都在核心點旁邊：邊界點' },
        { kind: 'edge', input: '2 2\nx,y\n0,0\n2,0\n4,0\n7,0\n', output: 'row 1: cluster 1 core\nrow 2: cluster 1 core\nrow 3: cluster 1 core\nrow 4: noise\nclusters 1 core 3 border 0 noise 1', note: '距離剛好等於 eps 也算鄰居' },
        { kind: 'edge', input: '0.5 1\nx\n0\n3\n3.2\n', output: 'row 1: cluster 1 core\nrow 2: cluster 2 core\nrow 3: cluster 2 core\nclusters 2 core 3 border 0 noise 0', note: 'min_samples 是 1：每一點都是核心點，孤單的點自己一群' },
        { kind: 'edge', input: '1 4\nx,y\n0,0\n1,0\n2,0\n1,1\n', output: 'row 1: cluster 1 border\nrow 2: cluster 1 core\nrow 3: cluster 1 border\nrow 4: cluster 1 border\nclusters 1 core 1 border 3 noise 0', note: '只有中間一個核心點，其他三點都是它的邊界點' },
        { kind: 'error', input: '0 3\nx,y\n0,0\n1,1\n', output: 'eps must be positive and min_samples at least 1', note: 'eps 不能是 0' },
      ],
      errorPolicy: '題目保證格式正確；只需要處理 eps 與 min_samples 的範圍。',
      hints: [
        '先算好每一點的鄰居清單，判斷核心點就是看清單的長度。',
        '用一個 stack 往外擴：拿出一點，還沒有群就放進這一群；如果它是核心點，把它還沒有群的鄰居推進 stack。',
        '邊界點只會被放進群裡，不會再往外擴。',
      ],
      solution: { Python: code`import csv
import math
import sys

first = sys.stdin.readline().split()
eps, min_samples = float(first[0]), int(first[1])
reader = csv.reader(sys.stdin)
next(reader)                                   # the header
points = [[float(v) for v in row] for row in reader if row]

if eps <= 0 or min_samples < 1:
    print("eps must be positive and min_samples at least 1")
    sys.exit()
n = len(points)
neighbours = [[j for j in range(n) if math.dist(points[i], points[j]) <= eps] for i in range(n)]
core = [len(nb) >= min_samples for nb in neighbours]   # the point itself counts
labels = [0] * n                               # 0: no cluster (yet)
clusters = 0
for i in range(n):
    if labels[i] or not core[i]:
        continue
    clusters += 1
    stack = [i]
    while stack:
        j = stack.pop()
        if labels[j]:
            continue
        labels[j] = clusters
        if core[j]:                            # only a core point reaches further
            stack.extend(v for v in neighbours[j] if not labels[v])
for i in range(n):
    kind = "core" if core[i] else "border" if labels[i] else "noise"
    print(f"row {i + 1}: " + (f"cluster {labels[i]} {kind}" if labels[i] else "noise"))
print(f"clusters {clusters} core {sum(core)} border {sum(1 for i in range(n) if labels[i] and not core[i])} noise {labels.count(0)}")` },
      judge: 'none',
    },
    {
      id: 'ml17-x-pick', title: '四種方法比一比',
      statement: '讀入 k、eps、min_samples 與一張表。表的 `group` 欄是真正的分組（只拿來比較，不給分群用），其他欄是特徵。用四種方法分群：`KMeans(n_clusters=k, n_init=10, random_state=0)`、ward 與 single 的 `AgglomerativeClustering(n_clusters=k)`、`DBSCAN(eps, min_samples)`，算出每一種和真正分組的 ARI（`adjusted_rand_score`），再印出 ARI 最高的方法。',
      inputFormat: '第一行是 k、eps、min_samples，以空白分隔。接下來是 CSV：第一欄 `group` 是真正的分組，其他欄都是數字。',
      outputFormat: '依 k-means、ward、single、dbscan 的順序，每一種印一行 `名字: clusters 群數 noise 雜訊數 ARI 分數`（雜訊不算一群；ARI 印到小數第三位）。最後印 `best: ` 與 ARI 最高的方法（一樣高時全部列出，依上面的順序，以空白分隔）。k 小於 2 或不小於列數時只印 `k must be at least 2 and less than the rows`；eps 不是正數或 min_samples 小於 1 時只印 `eps must be positive and min_samples at least 1`。',
      constraints: ['3 到 200 列，1 到 6 個特徵'],
      samples: [{ kind: 'normal', input: '2 0.3 5\ngroup,x,y\n0,-0.460,0.929\n0,-0.738,0.570\n0,-0.714,0.715\n1,1.985,0.356\n1,1.818,0.110\n1,0.766,-0.552\n1,0.029,0.456\n1,1.767,-0.059\n0,-0.297,0.964\n0,0.374,0.983\n0,-0.254,0.988\n0,-0.936,0.138\n1,0.870,-0.497\n0,0.541,0.928\n1,1.548,-0.392\n1,0.714,-0.374\n1,0.028,0.201\n0,1.016,0.109\n0,-0.622,0.845\n1,1.546,-0.223\n1,0.451,-0.334\n1,0.780,-0.578\n0,-0.890,0.336\n1,0.144,-0.079\n0,-0.583,0.952\n0,0.784,0.743\n1,0.044,0.079\n1,1.024,-0.527\n0,0.075,0.963\n1,1.872,0.009\n0,0.965,-0.046\n0,0.760,0.701\n0,-0.896,0.556\n1,0.291,-0.200\n1,1.788,-0.100\n0,0.786,0.613\n1,2.026,0.172\n0,0.194,0.955\n1,1.947,0.530\n1,0.951,-0.448\n0,0.725,0.643\n1,1.145,-0.486\n1,1.926,0.407\n0,-0.577,0.762\n1,0.735,-0.355\n0,0.658,0.802\n1,0.535,-0.331\n0,0.308,0.961\n0,0.976,0.057\n1,1.231,-0.459\n0,0.096,0.985\n1,1.780,-0.244\n0,0.823,0.512\n1,0.091,-0.027\n1,1.435,-0.366\n0,-0.343,0.960\n0,1.125,0.433\n0,1.048,0.140\n0,-0.867,0.503\n1,1.336,-0.479\n0,-0.977,0.065\n1,1.470,-0.309\n1,0.434,-0.259\n1,1.926,0.209\n1,0.054,0.371\n0,0.876,0.300\n0,-0.982,0.031\n0,-0.939,0.198\n0,-0.097,0.964\n0,-0.861,0.691\n1,1.287,-0.433\n1,0.206,-0.051\n1,0.194,-0.184\n0,-0.927,0.467\n0,0.889,0.480\n1,0.062,0.297\n0,-0.253,0.974\n1,1.753,-0.018\n0,0.339,0.868\n1,-0.035,0.512\n', output: 'k-means: clusters 2 noise 0 ARI 0.192\nward: clusters 2 noise 0 ARI 0.193\nsingle: clusters 2 noise 0 ARI 1.000\ndbscan: clusters 2 noise 0 ARI 1.000\nbest: single dbscan', note: '兩個彎月：k-means 與 ward 用直線切開，single 與 DBSCAN 分得完全正確' }],
      tests: [
        { kind: 'normal', input: '3 1 5\ngroup,x,y\n0,0.068,-1.304\n1,4.283,0.630\n1,4.862,1.242\n2,0.475,4.401\n2,-0.959,5.167\n0,0.438,-0.112\n0,-0.563,-1.693\n0,-0.382,-1.083\n0,0.617,1.197\n1,4.528,0.105\n1,6.041,-0.783\n2,-0.017,4.378\n0,-0.830,-0.144\n0,-0.031,-0.334\n1,5.450,0.174\n0,-0.871,-0.438\n1,5.107,-0.745\n2,-0.584,5.941\n0,-0.538,-0.161\n2,-0.414,4.639\n2,-0.291,5.507\n0,1.252,0.306\n2,-0.483,5.340\n0,-0.647,-0.717\n1,5.709,0.597\n1,4.388,0.021\n2,-0.056,5.395\n0,-0.194,-0.248\n1,3.864,0.453\n1,3.426,-0.187\n0,-0.058,-0.439\n1,5.339,0.473\n2,0.863,5.104\n0,-0.920,0.619\n0,0.787,-0.092\n0,0.688,-0.771\n1,5.776,0.784\n1,4.892,1.239\n1,4.582,-0.412\n0,0.522,1.383\n1,5.307,1.357\n1,5.592,-1.303\n2,-0.362,4.868\n2,0.430,4.413\n2,-0.371,4.489\n1,4.751,-1.220\n2,-0.402,4.923\n2,-2.041,4.320\n2,0.612,4.095\n2,-0.210,6.511\n1,4.023,0.974\n0,1.040,0.166\n0,-0.717,-0.499\n2,0.452,5.219\n1,5.734,0.934\n0,0.035,-0.283\n2,0.102,5.818\n1,4.578,-1.340\n2,-0.672,5.264\n2,0.596,5.340\n', output: 'k-means: clusters 3 noise 0 ARI 1.000\nward: clusters 3 noise 0 ARI 1.000\nsingle: clusters 3 noise 0 ARI 1.000\ndbscan: clusters 3 noise 3 ARI 0.924\nbest: k-means ward single', note: '三團分得很開，三種要指定 k 的方法都完全正確；DBSCAN 把邊緣的幾點當成雜訊' },
        { kind: 'normal', input: '2 0.8 4\ngroup,x,y\n0,0.843,-0.315\n0,-1.119,-0.080\n0,0.912,-0.137\n0,0.764,0.425\n0,-0.942,-0.753\n0,-0.704,0.691\n0,0.283,-0.836\n0,0.541,1.054\n0,0.669,-0.698\n0,-1.064,-0.302\n0,0.749,-0.529\n0,-0.965,0.139\n0,-0.753,0.352\n0,0.196,-0.785\n0,0.898,-0.090\n0,-0.678,0.724\n0,1.059,-0.209\n0,1.121,-0.536\n0,0.394,0.806\n0,-0.853,-0.696\n0,-0.263,-0.902\n0,0.922,-0.346\n0,-0.431,-0.735\n0,0.570,0.633\n0,-0.922,0.012\n0,-0.880,0.035\n0,-1.000,-0.001\n0,0.898,-0.239\n0,-0.661,0.910\n0,0.167,1.002\n1,-2.988,-0.417\n1,-1.967,-2.414\n1,2.831,-1.139\n1,-2.607,-1.477\n1,-0.334,2.972\n1,2.702,-1.276\n1,-3.103,0.161\n1,-1.384,-2.750\n1,-3.002,0.455\n1,0.634,3.014\n1,-1.040,-2.756\n1,0.394,-3.026\n1,1.039,2.663\n1,-3.036,0.781\n1,-1.944,2.296\n1,1.442,2.652\n1,0.548,3.010\n1,2.916,-0.700\n1,2.222,-1.978\n1,-2.304,2.102\n1,-0.199,-3.005\n1,2.808,0.758\n1,2.621,-1.549\n1,-2.753,-0.655\n1,1.353,-2.862\n1,-0.484,2.943\n1,-2.140,2.110\n1,-1.864,2.633\n1,3.167,-0.554\n1,-2.721,1.292\n1,-3.062,0.006\n1,2.991,-0.849\n1,2.600,-1.810\n1,-2.360,1.831\n1,-1.063,2.820\n1,1.095,-2.924\n1,2.363,1.892\n1,-2.396,1.928\n1,2.184,-2.145\n1,2.509,-1.428\n', output: 'k-means: clusters 2 noise 0 ARI -0.014\nward: clusters 2 noise 0 ARI 0.103\nsingle: clusters 2 noise 0 ARI 1.000\ndbscan: clusters 4 noise 13 ARI 0.527\nbest: single', note: '兩個同心圓：DBSCAN 的 eps 太小，外圈斷成好幾段' },
        { kind: 'edge', input: '3 2 1\ngroup,x,y\n0,0,0\n0,1,0\n1,5,5\n1,5,6.5\n', output: 'k-means: clusters 3 noise 0 ARI 0.571\nward: clusters 3 noise 0 ARI 0.571\nsingle: clusters 3 noise 0 ARI 0.571\ndbscan: clusters 2 noise 0 ARI 1.000\nbest: dbscan', note: 'k 是列數減 1，三種方法都只能把一對拆開；min_samples 是 1，DBSCAN 每一點都是核心點' },
        { kind: 'error', input: '5 0.5 3\ngroup,x,y\n0,0.000,0.000\n0,1.000,0.000\n0,0.000,1.000\n1,5.000,5.000\n1,5.000,6.000\n', output: 'k must be at least 2 and less than the rows', note: '5 列不能分成 5 群' },
        { kind: 'error', input: '2 0 3\ngroup,x,y\n0,0.000,0.000\n0,1.000,0.000\n1,5.000,5.000\n1,5.000,6.000\n', output: 'eps must be positive and min_samples at least 1', note: 'eps 不能是 0' },
      ],
      errorPolicy: '題目保證格式正確、沒有缺值；只需要處理 k、eps 與 min_samples 的範圍。',
      hints: ['`table.drop(columns="group")` 拿掉答案欄。', '`len(set(labels) - {-1})` 是不算雜訊的群數。', '先找出最高的 ARI，再列出所有等於它的方法。'],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.cluster import DBSCAN, AgglomerativeClustering, KMeans
from sklearn.metrics import adjusted_rand_score

first = sys.stdin.readline().split()
k, eps, min_samples = int(first[0]), float(first[1]), int(first[2])
table = pd.read_csv(sys.stdin)
truth, X = table["group"], table.drop(columns="group")

if not 2 <= k < len(X):
    print("k must be at least 2 and less than the rows")
elif eps <= 0 or min_samples < 1:
    print("eps must be positive and min_samples at least 1")
else:
    methods = {
        "k-means": KMeans(n_clusters=k, n_init=10, random_state=0),
        "ward": AgglomerativeClustering(n_clusters=k, linkage="ward"),
        "single": AgglomerativeClustering(n_clusters=k, linkage="single"),
        "dbscan": DBSCAN(eps=eps, min_samples=min_samples),
    }
    scores = {}
    for name, model in methods.items():
        labels = model.fit_predict(X)
        scores[name] = adjusted_rand_score(truth, labels)
        noise = (labels == -1).sum()
        print(f"{name}: clusters {len(set(labels) - {-1})} noise {noise} ARI {scores[name]:z.3f}")
    best = max(scores.values())
    print("best: " + " ".join(name for name in methods if scores[name] == best))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml17-q-agglom', prompt: '凝聚式階層分群每一步做什麼？',
      options: ['把最近的兩群合併成一群', '把最大的一群切成兩半', '把每一點移到最近的中心', '刪掉離群最遠的點'],
      answer: 0, explanation: '一開始每一點自成一群，每一步合併最近的兩群，n 個點合併 n − 1 次就剩一群。「由上往下切」的是分裂式分群，這一課沒有做。',
    },
    {
      id: 'ml17-q-cut', prompt: '樹狀圖最後幾次合併的距離是 0.8、0.9、1.0、3.5。切成幾群最自然？',
      options: ['1 群', '2 群', '4 群', '看不出來'],
      answer: 1, explanation: '從 1.0 跳到 3.5 最多，表示最後一次合併的兩群離得很遠；在 1.0 與 3.5 之間切一刀，剛好是 2 群。',
    },
    {
      id: 'ml17-q-single', prompt: '兩團店中間有一排店一間接一間。用 single linkage 分成 2 群，最可能發生什麼？',
      options: ['兩團剛好分開', '兩團被那一排店連成一群，另一群只剩遠處的少數點', '每一排各成一群', '分不出來，程式出錯'],
      answer: 1, explanation: 'single linkage 只看兩群最近的兩點，一串彼此很近的點會把兩團一路連起來，這是鏈鎖效應。complete、average、ward 比較不會這樣。',
    },
    {
      id: 'ml17-q-ward', prompt: '哪一種 linkage 的目標和 k-means 最像？',
      options: ['single', 'complete', 'average', 'ward'],
      answer: 3, explanation: 'ward 每一步合併「組內平方和增加最少」的兩群，k-means 要讓組內平方和（慣性）最小，兩者的目標一樣，結果也常常很像。',
    },
    {
      id: 'ml17-q-core', prompt: 'DBSCAN 的 eps ＝ 1、min_samples ＝ 4。一點在距離 1 以內（含自己）有 3 個點，其中一個是核心點。它是什麼點？',
      options: ['核心點', '邊界點', '雜訊', '看 eps 再決定'],
      answer: 1, explanation: '3 個不到 4，不是核心點；但它在一個核心點的 eps 內，會被拉進那一群，所以是邊界點。',
    },
    {
      id: 'ml17-q-eps', prompt: 'DBSCAN 的 eps 設得太大，最可能發生什麼？',
      options: ['群越來越多、雜訊越來越多', '本來該分開的群被連成一群', '每一點都變成雜訊', '結果和 eps 無關'],
      answer: 1, explanation: 'eps 越大，鄰居越多，群和群之間稍微靠近的地方就被接起來；極端時全部變成一群。太小則相反：群斷成好幾段，雜訊很多。',
    },
    {
      id: 'ml17-q-kdist', prompt: 'k-距離圖是什麼，怎麼幫忙挑 eps？',
      options: ['每一點到最近中心的距離；挑最小的', '每一點到第 min_samples 近的點的距離，由小排到大；eps 挑在曲線突然往上翹的地方附近', '每一群的平均距離；挑最大的', '群數對 eps 的折線；挑群數最多的'],
      answer: 1, explanation: 'k-距離不超過 eps 的點就是核心點。密集區域的點 k-距離小，孤單的點很大，曲線翹起來的地方就是兩者的分界。',
    },
    {
      id: 'ml17-q-choose', prompt: '資料點沿著幾條彎曲的路分布，還有一些散落的點，你也不知道有幾條路。最適合的方法是？',
      options: ['k-means，k 從 1 試到 10', 'ward linkage 的階層式分群', 'DBSCAN', '先標準化再用 k-means'],
      answer: 2, explanation: '彎曲的形狀、不知道群數、還有雜訊，正是 DBSCAN 的強項。k-means 與 ward 會用直線切開彎的群，也會把散落的點硬塞進群裡。',
    },
  ],
};
