import type { LessonContent } from '../schema';
import type { PcaSpec } from '@/lib/ml/pca';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML18 主成分分析 PCA (python-code + data-explorer, science environment). Two made-up tables: 40 fish (length and height)
 * and 60 coffee beans (five taste scores and the roasting seconds; the roast is only used as a colour). They are the rows
 * the programs make, so the page and the programs agree. The explorers' numbers come from src/lib/ml/pca.ts; the
 * programs are run by tests/python-science.test.ts. t-SNE and UMAP are compared in words only.
 */
const fish: MlDataset = {
  id: 'ml18-fish', title: '港邊市魚市場的 40 條魚', note: '每一列是一條魚的體長與體高（公分）；',
  columns: [
    { id: 'length', label: '體長', type: 'number', unit: '公分', decimals: 1 },
    { id: 'height', label: '體高', type: 'number', unit: '公分', decimals: 1 },
  ],
  rows: [
    [27.8, 9.8], [24.2, 7.5], [34.2, 13], [24.2, 8.4], [39.2, 15.6], [36.2, 13.7], [25.8, 10], [31.2, 10.8],
    [37.4, 16.7], [43.6, 18.3], [25.2, 8.4], [35.3, 14.6], [33.8, 10.9], [26.8, 9.5], [39, 14.7], [33.3, 10.4],
    [34.5, 12.9], [26.7, 11.2], [29.4, 11.5], [29.3, 11], [30.6, 11.1], [28.7, 11.7], [25.5, 8.2], [29.3, 11.3],
    [30.2, 11.8], [29.7, 10.8], [28.4, 12.4], [35.3, 12.9], [25.2, 9.1], [32.9, 13], [29.2, 10.2], [31, 10.3],
    [29.3, 10.2], [34.5, 12.7], [34.4, 14.8], [30.5, 13.1], [26.6, 9.5], [40, 13], [31.9, 12], [22.9, 8.7],
  ],
};
const beans: MlDataset = {
  id: 'ml18-beans', title: '60 支咖啡豆的杯測紀錄', note: '每一列是一支咖啡豆：五項風味分數（0 到 10）、烘了幾秒，以及烘焙度；',
  columns: [
    { id: 'acid', label: '酸度', type: 'number', decimals: 1 },
    { id: 'bitter', label: '苦味', type: 'number', decimals: 1 },
    { id: 'body', label: '醇厚度', type: 'number', decimals: 1 },
    { id: 'sweet', label: '甜感', type: 'number', decimals: 1 },
    { id: 'aroma', label: '香氣', type: 'number', decimals: 1 },
    { id: 'seconds', label: '烘豆時間', type: 'number', unit: '秒', decimals: 0 },
    { id: 'roast', label: '烘焙度', type: 'category', values: ['淺焙', '中焙', '深焙'] },
  ],
  rows: [
    [7.3, 2.7, 3.9, 5.2, 5.7, 602, '淺焙'], [5.9, 3.6, 2.9, 5.7, 5.3, 620, '淺焙'], [7.4, 2.1, 4.6, 6.7, 6.2, 578, '淺焙'],
    [6.9, 2.3, 4, 4.4, 5.1, 549, '淺焙'], [6.8, 2.3, 4.4, 5.2, 6.1, 581, '淺焙'], [7.2, 2.4, 3.2, 5.7, 5.8, 559, '淺焙'],
    [7, 2.5, 5.1, 6.5, 6.4, 603, '淺焙'], [7.8, 2.8, 4.5, 6.7, 6.2, 646, '淺焙'], [6.7, 3, 3, 4.6, 4.7, 576, '淺焙'],
    [6.6, 2.3, 4.3, 4.8, 5.6, 575, '淺焙'], [7.1, 2.9, 4.6, 6.4, 6.6, 606, '淺焙'], [6.6, 3.9, 3.9, 3.4, 3.6, 626, '淺焙'],
    [7.3, 3.1, 4.2, 5.7, 6.1, 618, '淺焙'], [7.4, 3.2, 2.8, 6.2, 6.3, 590, '淺焙'], [8.7, 3.4, 3.5, 6.5, 7.7, 566, '淺焙'],
    [7.2, 3.6, 3.3, 5.6, 6.9, 612, '淺焙'], [7.5, 2.4, 2.8, 4.9, 5.8, 533, '淺焙'], [6.5, 3.1, 3.6, 5.7, 5.3, 564, '淺焙'],
    [7.5, 1.7, 3.3, 5.4, 6.1, 551, '淺焙'], [9.4, 1.4, 4.3, 7.6, 7.5, 522, '淺焙'], [5.9, 4.3, 4.4, 5.3, 5.5, 671, '中焙'],
    [5.4, 3.8, 4.6, 4.4, 4.1, 671, '中焙'], [6.9, 4.1, 4.1, 5.7, 6.9, 661, '中焙'], [5.3, 4.9, 5.3, 5.8, 6.2, 703, '中焙'],
    [4.9, 5.1, 4.8, 5.9, 5.2, 691, '中焙'], [5, 4.3, 5.9, 5, 4.8, 704, '中焙'], [6.8, 2.4, 4.5, 5.7, 6.1, 597, '中焙'],
    [5.4, 4.5, 5.6, 5.3, 5.6, 714, '中焙'], [5.9, 4.4, 4.3, 7.6, 7.5, 712, '中焙'], [6.1, 4.8, 5.5, 6.2, 6.5, 694, '中焙'],
    [6.9, 4.3, 4.6, 5.4, 5.7, 690, '中焙'], [6.3, 4.5, 5, 5.9, 6.6, 699, '中焙'], [5.6, 4.3, 4.7, 5.3, 4.9, 658, '中焙'],
    [6, 4.6, 4.7, 7.1, 7.7, 661, '中焙'], [4.7, 5.4, 5.6, 5.1, 6.2, 768, '中焙'], [6, 4.2, 4.4, 6.4, 5.9, 641, '中焙'],
    [5.4, 4.6, 5.6, 4.9, 5, 703, '中焙'], [6.1, 5.1, 5.2, 5.3, 6.3, 750, '中焙'], [5.4, 4.4, 4.1, 3.6, 4.6, 670, '中焙'],
    [4.6, 5.3, 4.6, 3.4, 4.3, 685, '中焙'], [3.8, 7.6, 6.8, 5, 4.7, 800, '深焙'], [2.5, 6.2, 6.9, 4.7, 5, 746, '深焙'],
    [4.3, 5.7, 6.5, 6.6, 6.2, 736, '深焙'], [4.4, 6.2, 6.9, 7.3, 7.9, 761, '深焙'], [3.3, 7.9, 7.5, 4.1, 5.3, 820, '深焙'],
    [4, 5.8, 5.1, 4.1, 5.8, 742, '深焙'], [3.6, 7.5, 5.8, 5.2, 6.1, 820, '深焙'], [3.8, 7, 6.8, 5.3, 5.8, 811, '深焙'],
    [4.2, 5.5, 7, 5.5, 6.4, 761, '深焙'], [2.7, 7.1, 8.7, 4.9, 6.4, 824, '深焙'], [3.9, 6.1, 6.7, 6.5, 5.8, 834, '深焙'],
    [4.8, 5.5, 5.9, 5.8, 6.4, 743, '深焙'], [2.9, 6.7, 5.7, 3.6, 4.9, 812, '深焙'], [2.8, 6.9, 6.3, 4.8, 6.2, 790, '深焙'],
    [4.6, 6.2, 6.7, 5.3, 5.5, 797, '深焙'], [2.9, 7.4, 6.5, 3.6, 4.8, 807, '深焙'], [4.4, 6.1, 6.5, 4.9, 6.4, 759, '深焙'],
    [2.3, 7.1, 7.2, 3.7, 4.5, 786, '深焙'], [3.1, 7.3, 6.7, 6, 7, 806, '深焙'], [4.4, 5.8, 5.6, 4.8, 7, 762, '深焙'],
  ],
};
const both: PcaSpec = { features: ['length', 'height'], scale: 'none' };
const taste: PcaSpec = { features: ['acid', 'bitter', 'body', 'sweet', 'aroma', 'seconds'], scale: 'standard' };
const raw: PcaSpec = { ...taste, scale: 'none' };

export const ML18: LessonContent = {
  lessonId: 'ML18',
  motivation: '港邊市的烘豆廠替 60 支咖啡豆做杯測，每支豆子有酸度、苦味、醇厚度、甜感、香氣和烘豆時間六個數字。想畫成一張圖，看哪些豆子喝起來像，可是一張散佈圖只有兩個軸，六欄要畫十五張。其實這六欄說的事情有很多重複：烘得越久，越苦、越厚、越不酸。主成分分析（Principal Component Analysis，PCA）把重複的部分合起來，找出少數幾個新的軸，讓資料投影上去以後留下最多的變異。這一課從兩欄的魚開始，親手轉出第一主成分，再把六欄的咖啡豆壓成兩欄，看清楚留下了什麼、丟掉了什麼。',
  sections: [
    {
      id: 'ml18-direction', title: '主成分：變異最大的方向',
      blocks: [
        { type: 'p', text: '先看兩欄的資料：40 條魚的體長與體高。長的魚通常也高，所以點排成斜斜的一長條。如果只能留一個數字代表一條魚，要留哪一個？只留體長，就是把每一點垂直投影到橫軸上；只留體高，是投影到縱軸上。也可以投影到任何一條斜線上。' },
        { type: 'p', text: '投影之後散得越開，越分得出哪條魚和哪條魚不一樣；擠成一團，就分不出來了。「散得多開」用變異數來量。打開「轉一條線」，線在 0°（體長）時變異數是 23.52，占兩欄總變異的 80.6%；轉到 25°，升到 28.23，占 96.7%；再轉到 115°，只剩 0.97，占 3.3%，點幾乎疊在一起。' },
        { type: 'example', id: 'ml18-x-line' },
        { type: 'list', items: [
          '第一主成分（PC1）：通過資料的平均、投影後變異數最大的那個方向。',
          '第二主成分（PC2）：和 PC1 垂直的方向中，變異數最大的那一個。之後的主成分依此類推，有幾欄就有幾個。',
          '每個主成分的變異數加起來，剛好是原本每一欄變異數的總和：換了軸，總變異不變，只是重新分配，集中到前面幾個。',
        ] },
        { type: 'p', text: '按「畫出 PC1」，虛線就在最好的角度 24.6°。滑桿一格是 5°，所以 25° 已經非常接近。下面的程式先一個一個角度試，再讓 scikit-learn 的 `PCA` 直接算出答案：' },
        { type: 'example', id: 'ml18-e-direction' },
        { type: 'callout', tone: 'note', title: '電腦怎麼找', text: '不是一個角度一個角度試。先算出每兩欄一起變動的程度（共變異數矩陣），再求這個矩陣的特徵向量：特徵向量就是主成分的方向，對應的特徵值就是那個方向上的變異數。這一課只需要知道它在找什麼；想懂推導，要先學線性代數的特徵值。' },
        { type: 'callout', tone: 'tip', title: 'PCA 不是迴歸線', text: '迴歸（ML05）用體長預測體高，縮小的是上下方向的誤差；PCA 沒有要預測哪一欄，縮小的是點到線的垂直距離。兩條線通常不一樣。' },
      ],
    },
    {
      id: 'ml18-scale', title: '單位不同，要先標準化',
      blocks: [
        { type: 'p', text: 'PCA 比的是變異數，變異數會跟著單位變大變小。咖啡豆的風味分數在 0 到 10 之間，烘豆時間卻是幾百秒，上下差了將近三百秒。直接做 PCA，會發生什麼？' },
        { type: 'example', id: 'ml18-e-scale' },
        { type: 'p', text: '沒有縮放時，PC1 留下將近 100% 的變異，看起來好極了。可是負荷量顯示它就是烘豆時間自己（1.00），五項風味幾乎沒有份。把秒改成分鐘，結果又會完全不同。標準化（ML04）讓每一欄的標準差都變成 1，六欄才站在同樣的起點上：PC1 留下 63.7%，酸度、苦味、醇厚度和烘豆時間的份量差不多。' },
        { type: 'callout', tone: 'warning', title: '什麼時候可以不標準化', text: '每一欄的單位相同、大小的差別也有意義時，可以只置中，不標準化，例如前面的體長與體高都是公分，或圖片的每一格都是亮度。單位不同就先標準化。注意 scikit-learn 的 `PCA` 只會自動置中，不會幫你標準化。' },
      ],
    },
    {
      id: 'ml18-keep', title: '要留幾個主成分',
      blocks: [
        { type: 'p', text: '解釋變異比例（explained variance ratio）是一個主成分的變異數除以總變異。從 PC1 開始加，加到你要的比例為止，就是要保留的個數。打開「咖啡豆的六個主成分」的「解釋變異」：' },
        { type: 'example', id: 'ml18-x-beans' },
        { type: 'p', text: 'PC1 占 63.7%，PC2 占 27.8%，加起來 91.5%；PC3 之後每一個都不到 4%。要保留至少 90%，兩個就夠；要 95%，需要三個；要 99%，需要五個。把「縮放」改成「不縮放」，一個主成分就超過 99%，但那只是秒數太大造成的，不是真的只剩一件事。' },
        { type: 'example', id: 'ml18-e-keep' },
        { type: 'p', text: '`PCA(n_components=0.9)` 給的是 0 到 1 之間的小數，scikit-learn 會自己選出最少的個數，讓保留的比例達到 90%；給整數就是直接指定個數。' },
        { type: 'p', text: '要留多少沒有標準答案。為了畫圖，就留 2 個，但要寫出它們只占多少；為了給後面的模型用，可以從 90% 或 95% 開始，再用交叉驗證看哪一個分數最好。也可以看圖上的直條從哪裡開始變得又矮又平。' },
      ],
    },
    {
      id: 'ml18-project', title: '投影到 2D：看圖，也看負荷量',
      blocks: [
        { type: 'p', text: '每一支豆子在主成分上的座標叫分數（score）：先置中、標準化，再把六個數字各乘上一個係數加起來。這些係數叫負荷量（loading）。切到「2D 投影」，每一點是一支豆子，顏色是烘焙度：淺焙在右邊，深焙在左邊，中焙在中間。PCA 從頭到尾沒有看過烘焙度，是六欄數字自己把它們分開的。' },
        { type: 'p', text: '軸代表什麼，要看「負荷量」。PC1：酸度 0.496 是正的，苦味 −0.490、烘豆時間 −0.486、醇厚度 −0.449 是負的，所以越右邊越酸、越左邊越苦越厚，可以叫它「烘得淺不淺」。PC2：香氣 0.701 和甜感 0.637 最大，越上面越甜越香。名字是人取的，PCA 只給係數。' },
        { type: 'example', id: 'ml18-e-project' },
        { type: 'callout', tone: 'note', title: '正負號可以整個翻過來', text: '一條線沒有頭尾，所以一個主成分的負荷量和分數一起變號，還是同一個主成分。不同的軟體可能左右相反，圖的意思不變。scikit-learn 和這個頁面都讓絕對值最大的負荷量是正的。' },
        { type: 'callout', tone: 'warning', title: '圖上靠近，不一定真的靠近', text: '2D 投影只看得到留下來的 91.5%。兩點在圖上很近，可能在看不到的 PC3 上離得很遠。如果兩個主成分只占 40%，這張圖就只說了不到一半的故事。' },
      ],
    },
    {
      id: 'ml18-rebuild', title: '壓縮與重建：丟掉了什麼',
      blocks: [
        { type: 'p', text: '分數可以還原回原本的六欄：把分數乘回負荷量，再取消標準化、加回平均。用全部六個主成分，還原的數字和原本一樣；只用前幾個，會差一點，差的就是丟掉的變異。切到「重建」，選第 20 列，用前 2 個主成分：酸度 9.4 重建成 8.8，甜感 7.6 還是 7.6，烘豆時間 522 秒重建成 543 秒。' },
        { type: 'p', text: '重建誤差是每一列「原本的點和重建的點」距離平方的平均。用 1 個主成分是 2.18，2 個是 0.51，3 個是 0.28，6 個是 0。PC1 既是留下最多變異的線，也是重建誤差最小的線：這兩件事是同一件事。' },
        { type: 'p', text: '欄越多、彼此越重複，壓縮越划算。下面用 scikit-learn 內建的手寫數字：每張圖 8 × 8，是 64 欄的亮度。PCA 只用訓練資料學，再看測試資料重建得多好、分類準不準：' },
        { type: 'example', id: 'ml18-e-digits' },
        { type: 'p', text: '2 個主成分只留 28.4%，分類只對 58%；10 個就有 94%；20 個和全部 64 個只差 1 個百分點左右。欄數變成三分之一以下，準確率幾乎沒有少。每個像素都是亮度、單位相同，所以 PCA 之前沒有標準化；分類模型之前才標準化分數。' },
        { type: 'callout', tone: 'warning', title: 'PCA 也要放進 pipeline', text: '平均、標準差和主成分的方向都是從資料學來的。先對全部資料做 PCA 再切測試集，測試資料就洩漏進去了（ML04）。放進 `make_pipeline`，每次 `fit` 才會只用訓練資料。' },
      ],
    },
    {
      id: 'ml18-compare', title: 'PCA、t-SNE 與 UMAP',
      blocks: [
        { type: 'p', text: 'PCA 只會轉動和投影，是線性的：如果資料捲成一個捲餅，從哪個方向看都會疊在一起。t-SNE 和 UMAP 是為了畫圖設計的非線性方法：不保留變異，而是盡量讓原本是鄰居的點，在 2D 上還是鄰居。這一課只比較它們的用途，不執行它們；UMAP 也不在 scikit-learn 裡。' },
        { type: 'table', head: ['', 'PCA', 't-SNE／UMAP'], rows: [
          ['想保留的', '整體的變異', '誰和誰是鄰居'],
          ['圖的軸', '有意義，看負荷量就知道', '沒有意義，不能解釋'],
          ['群與群的距離、群的大小', '照比例（就留下的變異來說）', '不能拿來比較，常常是參數造成的'],
          ['重跑一次', '一樣（只可能變號）', '換起點或參數，圖可能不同'],
          ['新來的一列', '用同一組負荷量投影', 't-SNE 沒有現成的做法；UMAP 可以'],
          ['適合', '壓縮特徵、去掉重複、先看一眼', '探索：高維資料裡有沒有一團一團的'],
        ] },
        { type: 'p', text: '常見的順序是先用 PCA 壓到幾十欄，去掉雜訊、也算得比較快，再用 t-SNE 或 UMAP 畫圖。看到它們畫出一團一團時，先別急著說「這裡有五群」：換參數再畫一次，也回到原本的欄位檢查。' },
        { type: 'callout', tone: 'tip', title: '降維不是挑特徵', text: 'ML15 的特徵選擇是留下原本的幾欄；PCA 是把所有欄混成新的幾欄，每一支豆子還是要量六個數字。如果目的是少量幾項、或要向別人說明每一欄的作用，挑特徵比較合適。' },
      ],
    },
  ],
  examples: [
    { id: 'ml18-e-direction', title: '一個角度一個角度試', description: '把魚投影到不同角度的線上，看變異數；再和 PCA 找到的方向比較。', code: { Python: code`import numpy as np
from sklearn.decomposition import PCA

rng = np.random.default_rng(18)
size = rng.normal(0, 1, 40)                        # how big the fish is
length = 30 + 5 * size + rng.normal(0, 1.2, 40)
height = 11 + 2.6 * size + rng.normal(0, 1.0, 40)
X = np.column_stack([length, height]).round(1)     # 40 fish: length and height (cm)

centred = X - X.mean(axis=0)
total = centred.var(axis=0, ddof=1).sum()
for degrees in [0, 30, 60, 90, 120, 150]:
    direction = np.array([np.cos(np.radians(degrees)), np.sin(np.radians(degrees))])
    along = (centred @ direction).var(ddof=1)      # the variance of the shadows on this line
    print(f"{degrees:3d} degrees: variance {along:5.2f}, {along / total:5.1%}")

model = PCA().fit(X)
pc1 = model.components_[0]
print(f"PC1 points at {np.degrees(np.arctan2(pc1[1], pc1[0])) % 180:.1f} degrees: variance {model.explained_variance_[0]:.2f}, {model.explained_variance_ratio_[0]:.1%}")
print(f"PC1 · PC2 = {model.components_[0] @ model.components_[1]:z.3f}")` }, output: '  0 degrees: variance 23.52, 80.6%\n 30 degrees: variance 27.98, 95.8%\n 60 degrees: variance 19.06, 65.3%\n 90 degrees: variance  5.68, 19.4%\n120 degrees: variance  1.22,  4.2%\n150 degrees: variance 10.14, 34.7%\nPC1 points at 24.6 degrees: variance 28.23, 96.7%\nPC1 · PC2 = 0.000' },
    { id: 'ml18-e-scale', title: '有沒有標準化', description: '同一份咖啡豆，標準化前後的 PC1 由哪些欄組成。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(7)
roast = np.repeat(["light", "medium", "dark"], 20)
depth = np.repeat([-1.3, 0.0, 1.3], 20) + rng.normal(0, 0.35, 60)    # how dark the roast is
fruit = rng.normal(0, 1, 60)                                         # how fruity the bean is
noise = rng.normal(0, 1, (60, 6))
beans = pd.DataFrame({
    "acid": 5.5 - 1.3 * depth + 0.5 * fruit + 0.45 * noise[:, 0],
    "bitter": 4.8 + 1.4 * depth - 0.2 * fruit + 0.45 * noise[:, 1],
    "body": 5.2 + 1.0 * depth + 0.2 * fruit + 0.6 * noise[:, 2],
    "sweet": 5.6 - 0.2 * depth + 1.1 * fruit + 0.45 * noise[:, 3],
    "aroma": 6.0 - 0.1 * depth + 0.9 * fruit + 0.5 * noise[:, 4],
    "seconds": 690 + 75 * depth + 25 * noise[:, 5],
}).round({"acid": 1, "bitter": 1, "body": 1, "sweet": 1, "aroma": 1, "seconds": 0})

for name, table in [("as measured", beans), ("standardized", StandardScaler().fit_transform(beans))]:
    model = PCA().fit(table)
    top = np.abs(model.components_[0])
    print(f"{name}: PC1 keeps {model.explained_variance_ratio_[0]:.1%}")
    print("  |loadings| " + " ".join(f"{c} {v:.2f}" for c, v in zip(beans.columns, top)))` }, output: 'as measured: PC1 keeps 100.0%\n  |loadings| acid 0.02 bitter 0.02 body 0.01 sweet 0.00 aroma 0.00 seconds 1.00\nstandardized: PC1 keeps 63.7%\n  |loadings| acid 0.50 bitter 0.49 body 0.45 sweet 0.24 aroma 0.14 seconds 0.49' },
    { id: 'ml18-e-keep', title: '解釋變異比例', description: '每個主成分的比例、累積比例，以及達到 80%、90%、95% 各要幾個。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(7)
roast = np.repeat(["light", "medium", "dark"], 20)
depth = np.repeat([-1.3, 0.0, 1.3], 20) + rng.normal(0, 0.35, 60)    # how dark the roast is
fruit = rng.normal(0, 1, 60)                                         # how fruity the bean is
noise = rng.normal(0, 1, (60, 6))
beans = pd.DataFrame({
    "acid": 5.5 - 1.3 * depth + 0.5 * fruit + 0.45 * noise[:, 0],
    "bitter": 4.8 + 1.4 * depth - 0.2 * fruit + 0.45 * noise[:, 1],
    "body": 5.2 + 1.0 * depth + 0.2 * fruit + 0.6 * noise[:, 2],
    "sweet": 5.6 - 0.2 * depth + 1.1 * fruit + 0.45 * noise[:, 3],
    "aroma": 6.0 - 0.1 * depth + 0.9 * fruit + 0.5 * noise[:, 4],
    "seconds": 690 + 75 * depth + 25 * noise[:, 5],
}).round({"acid": 1, "bitter": 1, "body": 1, "sweet": 1, "aroma": 1, "seconds": 0})

Z = StandardScaler().fit_transform(beans)
model = PCA().fit(Z)
running = np.cumsum(model.explained_variance_ratio_)
for c, (share, so_far) in enumerate(zip(model.explained_variance_ratio_, running), start=1):
    print(f"PC{c}: {share:5.1%}  running {so_far:6.1%}")
for wanted in [0.8, 0.9, 0.95]:
    print(f"keep at least {wanted:.0%}: {PCA(n_components=wanted).fit(Z).n_components_} components")` }, output: 'PC1: 63.7%  running  63.7%\nPC2: 27.8%  running  91.5%\nPC3:  3.9%  running  95.4%\nPC4:  2.7%  running  98.1%\nPC5:  1.3%  running  99.4%\nPC6:  0.6%  running 100.0%\nkeep at least 80%: 2 components\nkeep at least 90%: 2 components\nkeep at least 95%: 3 components' },
    { id: 'ml18-e-project', title: '六欄變兩欄', description: '投影到兩個主成分，列出負荷量，再看三種烘焙度的平均位置。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(7)
roast = np.repeat(["light", "medium", "dark"], 20)
depth = np.repeat([-1.3, 0.0, 1.3], 20) + rng.normal(0, 0.35, 60)    # how dark the roast is
fruit = rng.normal(0, 1, 60)                                         # how fruity the bean is
noise = rng.normal(0, 1, (60, 6))
beans = pd.DataFrame({
    "acid": 5.5 - 1.3 * depth + 0.5 * fruit + 0.45 * noise[:, 0],
    "bitter": 4.8 + 1.4 * depth - 0.2 * fruit + 0.45 * noise[:, 1],
    "body": 5.2 + 1.0 * depth + 0.2 * fruit + 0.6 * noise[:, 2],
    "sweet": 5.6 - 0.2 * depth + 1.1 * fruit + 0.45 * noise[:, 3],
    "aroma": 6.0 - 0.1 * depth + 0.9 * fruit + 0.5 * noise[:, 4],
    "seconds": 690 + 75 * depth + 25 * noise[:, 5],
}).round({"acid": 1, "bitter": 1, "body": 1, "sweet": 1, "aroma": 1, "seconds": 0})

Z = StandardScaler().fit_transform(beans)
model = PCA(n_components=2).fit(Z)
scores = pd.DataFrame(model.transform(Z), columns=["PC1", "PC2"])      # 60 rows, 2 columns instead of 6
print("shape", Z.shape, "->", scores.shape)
loadings = pd.DataFrame(model.components_, columns=beans.columns, index=["PC1", "PC2"])
print(loadings.map(lambda v: f"{v:z.2f}").to_string())
for kind in ["light", "medium", "dark"]:            # the roast was never shown to PCA
    mine = scores[roast == kind]
    print(f"{kind:6s} PC1 {mine.PC1.mean():z5.2f}  PC2 {mine.PC2.mean():z5.2f}")` }, output: 'shape (60, 6) -> (60, 2)\n     acid bitter   body sweet aroma seconds\nPC1  0.50  -0.49  -0.45  0.24  0.14   -0.49\nPC2  0.01   0.12   0.24  0.64  0.70    0.17\nlight  PC1  2.11  PC2 -0.35\nmedium PC1  0.16  PC2 -0.08\ndark   PC1 -2.27  PC2  0.42' },
    { id: 'ml18-e-digits', title: '壓縮手寫數字', description: '64 欄壓成 2、10、20、40 欄，看測試資料的重建誤差與分類準確率。', code: { Python: code`from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_digits(return_X_y=True)                # 1797 images of 8 x 8 = 64 pixels
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)
for k in [2, 10, 20, 40, 64]:
    pca = PCA(n_components=k).fit(X_train)
    rebuilt = pca.inverse_transform(pca.transform(X_test))
    error = ((X_test - rebuilt) ** 2).mean()       # per pixel, on images PCA has not seen
    model = make_pipeline(PCA(n_components=k), StandardScaler(), LogisticRegression(max_iter=2000))
    accuracy = model.fit(X_train, y_train).score(X_test, y_test)
    print(f"{k:2d} components: keeps {pca.explained_variance_ratio_.sum():6.1%}, error {error:z5.2f}, accuracy {accuracy:.2f}")` }, output: ' 2 components: keeps  28.4%, error 13.52, accuracy 0.58\n10 components: keeps  73.9%, error  5.05, accuracy 0.94\n20 components: keeps  89.5%, error  2.10, accuracy 0.95\n40 components: keeps  98.8%, error  0.23, accuracy 0.96\n64 components: keeps 100.0%, error  0.00, accuracy 0.96' },
  ],
  ml: {
    datasets: [fish, beans],
    explorers: [
      {
        type: 'pca', id: 'ml18-x-line', title: '轉一條線', dataset: 'ml18-fish', views: ['direction', 'table'],
        description: '轉動這條線，看魚投影上去以後散得多開；找到變異數最大的角度，再按「畫出 PC1」對照。',
        pca: both, pair: ['length', 'height'],
      },
      {
        type: 'pca', id: 'ml18-x-beans', title: '咖啡豆的六個主成分', dataset: 'ml18-beans', views: ['scree', 'projection', 'loadings', 'rebuild', 'table'],
        description: '看每個主成分占多少變異、豆子投影到 2D 的樣子、每個軸由哪些欄組成，以及只留幾個主成分時能還原多少。',
        pca: taste, color: 'roast',
      },
    ],
    exercises: [
      {
        id: 'ml18-m-turn', kind: 'table', title: '轉到哪裡最散',
        statement: '用「轉一條線」。讀出線在 0°、25°、90°、115° 時，魚投影上去的變異數。',
        blanks: [
          { id: 'd0', label: '0°（只留體長）', query: { of: 'direction-variance', dataset: 'ml18-fish', pca: both, degrees: 0 }, answer: 23.52, tolerance: 0.02 },
          { id: 'd25', label: '25°', query: { of: 'direction-variance', dataset: 'ml18-fish', pca: both, degrees: 25 }, answer: 28.23, tolerance: 0.02 },
          { id: 'd90', label: '90°（只留體高）', query: { of: 'direction-variance', dataset: 'ml18-fish', pca: both, degrees: 90 }, answer: 5.68, tolerance: 0.02 },
          { id: 'd115', label: '115°', query: { of: 'direction-variance', dataset: 'ml18-fish', pca: both, degrees: 115 }, answer: 0.97, tolerance: 0.02 },
        ],
        hints: ['滑桿一格是 5°；變異數寫在圖上面那一行。'],
        explanation: '25° 最接近 PC1，變異數 28.23；和它垂直的 115° 只有 0.97。兩個互相垂直的方向加起來一定是總變異：23.52 ＋ 5.68 ＝ 29.20，28.23 ＋ 0.97 也是 29.20。',
        mistakes: [
          { answer: { d0: '80.6', d25: '96.7', d90: '19.4', d115: '3.3' }, why: '那是占總變異的百分比；題目問的是變異數。' },
          { answer: { d0: '5.68', d25: '28.23', d90: '23.52', d115: '0.97' }, why: '0° 是橫軸（體長），90° 才是縱軸（體高）。' },
        ],
      },
      {
        id: 'ml18-m-ratio', kind: 'table', title: '每個主成分占多少',
        statement: '用「咖啡豆的六個主成分」的「解釋變異」，先標準化。讀出 PC1、PC2 的比例，以及前 3 個主成分的累積比例（寫成小數，例如 12.3% 寫 0.123）。',
        blanks: [
          { id: 'pc1', label: 'PC1 的比例', query: { of: 'pca-ratio', dataset: 'ml18-beans', pca: taste, component: 1 }, answer: 0.637, tolerance: 0.002 },
          { id: 'pc2', label: 'PC2 的比例', query: { of: 'pca-ratio', dataset: 'ml18-beans', pca: taste, component: 2 }, answer: 0.278, tolerance: 0.002 },
          { id: 'three', label: '前 3 個的累積比例', query: { of: 'pca-kept', dataset: 'ml18-beans', pca: taste, k: 3 }, answer: 0.954, tolerance: 0.002 },
        ],
        hints: ['圖下面的表格有「比例」和「累積比例」兩欄。'],
        explanation: 'PC1 占 63.7%，PC2 占 27.8%，PC3 只占 3.9%，三個加起來 95.4%。前兩個主成分就說了這份資料九成的事。',
        mistakes: [
          { answer: { pc1: '0.637', pc2: '0.915', three: '0.954' }, why: '0.915 是前兩個的累積比例；PC2 自己是 0.278。' },
          { answer: { pc1: '1', pc2: '0', three: '1' }, why: '那是「不縮放」的結果：烘豆時間的秒數太大，把其他欄都蓋過去了。' },
        ],
      },
      {
        id: 'ml18-m-need', kind: 'table', title: '要留幾個',
        statement: '用同一個檢視的「至少保留多少變異」。標準化後，保留至少 80%、95%、99% 各要幾個主成分？如果不縮放，保留 99% 要幾個？',
        blanks: [
          { id: 's80', label: '標準化、80%', query: { of: 'pca-components-for', dataset: 'ml18-beans', pca: taste, share: 0.8 }, answer: 2 },
          { id: 's95', label: '標準化、95%', query: { of: 'pca-components-for', dataset: 'ml18-beans', pca: taste, share: 0.95 }, answer: 3 },
          { id: 's99', label: '標準化、99%', query: { of: 'pca-components-for', dataset: 'ml18-beans', pca: taste, share: 0.99 }, answer: 5 },
          { id: 'raw', label: '不縮放、99%', query: { of: 'pca-components-for', dataset: 'ml18-beans', pca: raw, share: 0.99 }, answer: 1 },
        ],
        hints: ['選好比例以後，圖上面那一行會寫最少要幾個。', '最後一格要先把「縮放」改成「不縮放（只置中）」。'],
        explanation: '要求越高，需要的主成分越多，而且後面每個只多一點點：從 95% 到 99%，要從 3 個加到 5 個。不縮放時 1 個就超過 99%，只是因為烘豆時間的單位是秒，不能當成「一個就夠」。',
        mistakes: [
          { answer: { s80: '1', s95: '3', s99: '5', raw: '1' }, why: 'PC1 只有 63.7%，不到 80%，要再加上 PC2。' },
          { answer: { s80: '2', s95: '3', s99: '5', raw: '5' }, why: '最後一格沒有改縮放：不縮放時 PC1 自己就超過 99%。' },
        ],
      },
      {
        id: 'ml18-m-loadings', kind: 'table', title: '這個軸是什麼意思',
        statement: '用「負荷量」，先標準化。讀出 PC1 上酸度與烘豆時間的負荷量、PC2 上香氣的負荷量，以及 PC2 中負荷量絕對值最大的欄。',
        blanks: [
          { id: 'acid', label: 'PC1：酸度', query: { of: 'pca-loading', dataset: 'ml18-beans', pca: taste, component: 1, column: 'acid' }, answer: 0.496, tolerance: 0.002 },
          { id: 'seconds', label: 'PC1：烘豆時間', query: { of: 'pca-loading', dataset: 'ml18-beans', pca: taste, component: 1, column: 'seconds' }, answer: -0.486, tolerance: 0.002 },
          { id: 'aroma', label: 'PC2：香氣', query: { of: 'pca-loading', dataset: 'ml18-beans', pca: taste, component: 2, column: 'aroma' }, answer: 0.701, tolerance: 0.002 },
          { id: 'top', label: 'PC2 最大的欄（欄名）', query: { of: 'pca-top-feature', dataset: 'ml18-beans', pca: taste, component: 2 }, answer: '香氣' },
        ],
        hints: ['表格一列是一個主成分，一欄是一個原本的欄位。', '負號也要寫。'],
        explanation: 'PC1 上酸度是正的、烘豆時間是負的：烘得越久，分數越往左、越不酸。PC2 由香氣（0.701）和甜感（0.637）組成。看負荷量的大小與正負，才說得出一個軸是什麼意思。',
        mistakes: [
          { answer: { acid: '0.496', seconds: '0.486', aroma: '0.701', top: '香氣' }, why: '烘豆時間的負荷量是負的：它和酸度往相反的方向。' },
          { answer: { acid: '0.496', seconds: '-0.486', aroma: '0.14', top: '香氣' }, why: '0.140 是香氣在 PC1 的負荷量；題目問 PC2。' },
        ],
      },
      {
        id: 'ml18-m-scores', kind: 'table', title: '豆子落在圖的哪裡',
        statement: '用「資料表」（先標準化）。讀出第 20 列在 PC1 與 PC2 的分數，以及第 60 列在 PC1 的分數。',
        blanks: [
          { id: 'a1', label: '第 20 列：PC1', query: { of: 'pca-score', dataset: 'ml18-beans', pca: taste, component: 1, row: 20 }, answer: 4.019, tolerance: 0.002 },
          { id: 'a2', label: '第 20 列：PC2', query: { of: 'pca-score', dataset: 'ml18-beans', pca: taste, component: 2, row: 20 }, answer: 1.975, tolerance: 0.002 },
          { id: 'b1', label: '第 60 列：PC1', query: { of: 'pca-score', dataset: 'ml18-beans', pca: taste, component: 1, row: 60 }, answer: -1.25, tolerance: 0.002 },
        ],
        hints: ['資料表最右邊兩欄是 PC1 與 PC2 的分數。', '改過縮放的話，先按「恢復預設設定」。'],
        explanation: '第 20 列是淺焙：酸度 9.4、苦味只有 1.4，所以 PC1 是 4.019，在圖的最右邊一帶；它也又甜又香，PC2 是正的。第 60 列是深焙，PC1 是 −1.250，在左半邊。',
        mistakes: [
          { answer: { a1: '1.975', a2: '4.019', b1: '-1.25' }, why: 'PC1 和 PC2 的分數讀反了。' },
          { answer: { a1: '4.019', a2: '1.975', b1: '1.25' }, why: '第 60 列的 PC1 是負的，在圖的左半邊。' },
        ],
      },
      {
        id: 'ml18-m-rebuild', kind: 'table', title: '丟掉了多少',
        statement: '用「重建」（先標準化）。讀出用前 1、2、6 個主成分時的重建誤差。',
        blanks: [
          { id: 'k1', label: '1 個', query: { of: 'pca-rebuild-error', dataset: 'ml18-beans', pca: taste, k: 1 }, answer: 2.18, tolerance: 0.02 },
          { id: 'k2', label: '2 個', query: { of: 'pca-rebuild-error', dataset: 'ml18-beans', pca: taste, k: 2 }, answer: 0.51, tolerance: 0.02 },
          { id: 'k6', label: '6 個', query: { of: 'pca-rebuild-error', dataset: 'ml18-beans', pca: taste, k: 6 }, answer: 0, tolerance: 0.02 },
        ],
        hints: ['重建誤差寫在選單下面那一行的最後。'],
        explanation: '標準化以後，總變異是 6（六欄，每欄 1）。只留 PC1，丟掉 36.3%，誤差是 6 × 0.363 ＝ 2.18；留兩個，丟掉 8.5%，誤差 0.51；六個都留，什麼都沒丟，誤差是 0。',
        mistakes: [
          { answer: { k1: '0.51', k2: '0.28', k6: '0' }, why: '那是 2 個與 3 個主成分的誤差，多數了一個。' },
          { answer: { k1: '0.637', k2: '0.915', k6: '1' }, why: '那是保留的比例，不是重建誤差：保留越多，誤差越小。' },
        ],
      },
      {
        id: 'ml18-m-classify', kind: 'classify', title: '該用哪一種？',
        statement: '下面每一件事，最適合用哪一種做法？',
        categories: ['PCA', 't-SNE／UMAP', '留下原本的欄位'],
        items: [
          { id: 'compress', text: '感測器每秒送來 200 欄、彼此高度相關的數字，想壓成 20 欄再給分類模型用，之後每天還有新資料', answer: 0, why: '相關的欄可以合併，新資料用同一組負荷量投影就好。' },
          { id: 'explore', text: '有 5000 張商品照片，每張是 512 個數字，想畫成一張圖，看長得像的照片有沒有聚成一團一團', answer: 1, why: '想看誰和誰是鄰居，軸的意思不重要，正是 t-SNE／UMAP 的用途。' },
          { id: 'explain', text: '銀行要向客戶說明貸款被拒絕，是因為哪幾項資料', answer: 2, why: '主成分是所有欄混在一起，很難說明；保留原本的欄位才說得清楚。' },
          { id: 'axes', text: '想把 8 項體能測驗畫成 2D，還要說出橫軸和縱軸各代表什麼', answer: 0, why: 'PCA 的軸有負荷量可以解讀；t-SNE／UMAP 的軸沒有意義。' },
          { id: 'fewer', text: '問卷有 40 題，想只留 8 題，下次少問一點', answer: 2, why: 'PCA 的每個分數都要用到全部 40 題；要少問，得用特徵選擇（ML15）留下原本的題目。' },
        ],
        hints: ['先問：之後還要量原本的每一欄嗎？軸需要有意思嗎？有沒有新資料要用同樣的方法處理？'],
        explanation: '要壓縮、要能解讀軸、要處理新資料，用 PCA；只想探索高維資料裡誰和誰靠近，用 t-SNE／UMAP；要少量欄位或向人說明每一欄，留下原本的欄位。',
        mistakes: [
          { answer: { compress: '0', explore: '1', explain: '2', axes: '1', fewer: '2' }, why: 't-SNE／UMAP 的軸沒有意義，說不出橫軸代表什麼。' },
          { answer: { compress: '0', explore: '1', explain: '2', axes: '0', fewer: '0' }, why: 'PCA 壓成 8 個分數，還是要問完 40 題才算得出來。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml18-x-project', title: '自己算投影的變異',
      statement: '讀入幾個角度和一些兩欄的點。先把點置中（每一欄減掉平均），再對每一個角度，把點投影到那個方向的線上，算投影的樣本變異數（除以 n − 1），以及它占總變異（兩欄樣本變異數的和）的比例。最後印出變異數最大的角度。',
      inputFormat: '第一行是一個以上的角度（度），以空白分隔。接下來是 CSV：第一行是欄名，之後每一行是一個點，有兩欄數字。',
      outputFormat: '每一個角度印一行 `角度: variance 變異數 share 比例`，都印到小數第三位；角度照輸入的寫法印。最後印 `best: 角度`。如果只有一個點，或所有的點都一樣，只印 `need at least two different points`。',
      constraints: ['1 到 200 個點', '變異數最大的角度只有一個'],
      samples: [{ kind: 'normal', input: '0 30 60 90\nx,y\n0,0\n2,1\n4,3\n6,3\n8,5\n', output: '0: variance 10.000 share 0.725\n30: variance 13.646 share 0.989\n60: variance 10.546 share 0.764\n90: variance 3.800 share 0.275\nbest: 30', note: '點排成往右上的一長條，30° 最散' }],
      tests: [
        { kind: 'normal', input: '0 45 135\na,b\n1,9\n2,7\n4,6\n5,3\n8,1\n', output: '0: variance 7.500 share 0.424\n45: variance 0.350 share 0.020\n135: variance 17.350 share 0.980\nbest: 135', note: '一欄變大、另一欄變小，最散的方向是 135°' },
        { kind: 'edge', input: '0 90\nx,y\n1,5\n3,5\n8,5\n', output: '0: variance 13.000 share 1.000\n90: variance 0.000 share 0.000\nbest: 0', note: '第二欄都一樣：全部的變異都在 0°' },
        { kind: 'edge', input: '-30 120 10.5\nx,y\n0,0\n4,-2\n', output: '-30: variance 9.964 share 0.996\n120: variance 6.964 share 0.696\n10.5: variance 6.367 share 0.637\nbest: -30', note: '只有兩個點；角度可以是負的，也可以有小數' },
        { kind: 'error', input: '0 45\nx,y\n3,3\n3,3\n', output: 'need at least two different points', note: '兩個點一樣，沒有變異' },
        { kind: 'error', input: '0\nx,y\n3,3\n', output: 'need at least two different points', note: '只有一個點，不能除以 n − 1' },
      ],
      errorPolicy: '題目保證格式正確；只需要處理沒有變異的情況。',
      hints: ['角度 a 的方向是 `(cos a, sin a)`，記得先用 `math.radians` 換算。', '一點的投影是 `x * cos a + y * sin a`。', '點已經置中，投影的平均就是 0，變異數是平方和除以 n − 1。'],
      solution: { Python: code`import csv
import math
import sys

angles = sys.stdin.readline().split()              # kept as text, to print them as they came
reader = csv.reader(sys.stdin)
next(reader)                                       # the header
points = [(float(x), float(y)) for x, y in (row for row in reader if row)]
n = len(points)
mean_x = sum(x for x, _ in points) / n
mean_y = sum(y for _, y in points) / n
centred = [(x - mean_x, y - mean_y) for x, y in points]
total = sum(x * x + y * y for x, y in centred) / (n - 1) if n > 1 else 0

if total == 0:
    print("need at least two different points")
    sys.exit()
best = None
for angle in angles:
    radians = math.radians(float(angle))
    ux, uy = math.cos(radians), math.sin(radians)
    shadows = [x * ux + y * uy for x, y in centred]      # their mean is 0, because the points are centred
    along = sum(s * s for s in shadows) / (n - 1)
    print(f"{angle}: variance {along:z.3f} share {along / total:z.3f}")
    if best is None or along > best[0]:
        best = (along, angle)
print(f"best: {best[1]}")` },
      judge: 'none',
    },
    {
      id: 'ml18-x-keep', title: '要留幾個主成分',
      statement: '讀入要保留的比例與一張表，把每一欄標準化後做 PCA。印出每個主成分的解釋變異比例與累積比例，再印出累積比例達到要求最少要幾個主成分。',
      inputFormat: '第一行是要保留的比例。接下來是 CSV：第一行是欄名，每一欄都是數字，列數比欄數多或一樣多。',
      outputFormat: '每個主成分印一行 `PC編號: 比例 running 累積比例`，都印到小數第三位。最後印 `keep 個數`。比例不在 0 與 1 之間（不含 0 與 1）時，只印 `share must be between 0 and 1`；有整欄都一樣的欄位時，只印 `constant: ` 與那些欄名，以空白分隔。兩種錯誤都有時，只印比例的錯誤。',
      constraints: ['3 到 200 列，2 到 10 欄', '累積比例不會剛好等於要保留的比例'],
      samples: [{ kind: 'normal', input: '0.9\nheight,weight,age\n150,45,30\n160,55,22\n165,62,41\n172,68,35\n180,80,27\n158,50,52\n', output: 'PC1: 0.693 running 0.693\nPC2: 0.305 running 0.998\nPC3: 0.002 running 1.000\nkeep 2', note: '身高和體重幾乎一起變，前兩個主成分就超過 0.9' }],
      tests: [
        { kind: 'normal', input: '0.6\na,b,c,d\n1,9,4,7\n2,8,9,1\n3,7,2,5\n4,6,8,8\n5,4,1,3\n6,5,7,2\n7,2,5,9\n8,1,3,4\n', output: 'PC1: 0.526 running 0.526\nPC2: 0.252 running 0.777\nPC3: 0.218 running 0.995\nPC4: 0.005 running 1.000\nkeep 2', note: '四欄，前兩個主成分超過 0.6' },
        { kind: 'edge', input: '0.99\ncm,inch\n2.54,1\n5.08,2\n12.7,5\n22.86,9\n', output: 'PC1: 1.000 running 1.000\nPC2: 0.000 running 1.000\nkeep 1', note: '公分和英吋是同一件事，一個主成分就夠' },
        { kind: 'error', input: '0.8\na,b,c\n1,5,2\n2,5,1\n3,5,7\n', output: 'constant: b', note: 'b 欄都是 5，沒有變異，不能標準化' },
        { kind: 'error', input: '1\na,b\n1,5\n2,4\n3,9\n', output: 'share must be between 0 and 1', note: '比例不能是 1' },
      ],
      errorPolicy: '題目保證格式正確、沒有缺值；只需要處理比例的範圍與整欄都一樣的欄位。',
      hints: ['`table[c].nunique() == 1` 找出整欄都一樣的欄位。', '`np.cumsum` 算累積比例。', '`running >= share` 是一排 True／False，`np.argmax` 會給第一個 True 的位置。'],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

share = float(sys.stdin.readline())
table = pd.read_csv(sys.stdin)
constant = [c for c in table.columns if table[c].nunique() == 1]

if not 0 < share < 1:
    print("share must be between 0 and 1")
elif constant:
    print("constant: " + " ".join(constant))
else:
    ratios = PCA().fit(StandardScaler().fit_transform(table)).explained_variance_ratio_
    running = np.cumsum(ratios)
    for c, (ratio, so_far) in enumerate(zip(ratios, running), start=1):
        print(f"PC{c}: {ratio:z.3f} running {so_far:.3f}")
    print(f"keep {int(np.argmax(running >= share)) + 1}")     # argmax: the first True` },
      judge: 'none',
    },
    {
      id: 'ml18-x-odd', title: '用重建誤差找不尋常的一列',
      statement: '讀入 k 與一張表。把特徵標準化，用前 k 個主成分壓縮再重建，每一列的重建誤差是標準化後的原值與重建值相差的平方和。大部分的列照著同樣的規律，重建得很好；不照規律的列誤差會特別大。印出每一列的誤差、保留的變異比例，以及誤差最大的列。',
      inputFormat: '第一行是 k。接下來是 CSV：第一欄 `id` 是名字，其他欄都是數字，沒有整欄都一樣的欄位。',
      outputFormat: '每一列印 `名字: 誤差`，再印 `keeps 保留的比例`，都印到小數第三位。最後印 `most unusual: 名字`。k 不在 1 到特徵數減 1 之間時，只印 `k must be 1 to 特徵數減 1 的值`。',
      constraints: ['3 到 200 列，2 到 10 個特徵，列數不少於特徵數', '誤差最大的列只有一個'],
      samples: [{ kind: 'normal', input: '1\nid,length,width,weight\np1,10,5,20\np2,12,6,24\np3,15,7.4,31\np4,20,10,39\np5,24,12.2,48\np6,22,11,15\n', output: 'p1: 0.024\np2: 0.047\np3: 0.163\np4: 0.154\np5: 0.329\np6: 3.032\nkeeps 0.792\nmost unusual: p6', note: '包裹越長就越寬、越重；p6 很大卻很輕，不照規律' }],
      tests: [
        { kind: 'normal', input: '2\nid,north,south,east,west\nmon,10,11,30,29\ntue,14,15,22,23\nwed,20,19,25,24\nthu,12,12,35,36\nfri,18,17,28,20\nsat,25,26,31,30\n', output: 'mon: 0.015\ntue: 0.281\nwed: 0.069\nthu: 0.010\nfri: 0.735\nsat: 0.031\nkeeps 0.952\nmost unusual: fri', note: '四個特徵，用兩個主成分' },
        { kind: 'edge', input: '1\nid,a,b\nu,1,2\nv,2,4.5\nw,3,5.5\nx,4,3\n', output: 'u: 0.001\nv: 0.504\nw: 0.364\nx: 1.803\nkeeps 0.666\nmost unusual: x', note: '兩個特徵時，k 只能是 1' },
        { kind: 'error', input: '3\nid,a,b,c\nu,1,2,9\nv,2,4,1\nw,3,5,5\n', output: 'k must be 1 to 2', note: 'k 等於特徵數：什麼都沒丟，誤差全是 0，比不出來' },
        { kind: 'error', input: '0\nid,a,b\nu,1,2\nv,2,4\nw,3,5\n', output: 'k must be 1 to 1', note: 'k 不能是 0' },
      ],
      errorPolicy: '題目保證格式正確、沒有缺值；只需要處理 k 的範圍。',
      hints: ['`table.drop(columns="id")` 留下特徵。', '`model.inverse_transform(model.transform(Z))` 就是壓縮再重建。', '`((Z - rebuilt) ** 2).sum(axis=1)` 是每一列的誤差。'],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

k = int(sys.stdin.readline())
table = pd.read_csv(sys.stdin)
X = table.drop(columns="id")

if not 1 <= k < X.shape[1]:
    print(f"k must be 1 to {X.shape[1] - 1}")
else:
    Z = StandardScaler().fit_transform(X)
    model = PCA(n_components=k).fit(Z)
    rebuilt = model.inverse_transform(model.transform(Z))
    errors = ((Z - rebuilt) ** 2).sum(axis=1)
    for name, error in zip(table["id"], errors):
        print(f"{name}: {error:.3f}")
    print(f"keeps {model.explained_variance_ratio_.sum():.3f}")
    print(f"most unusual: {table['id'][errors.argmax()]}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml18-q-pc1', prompt: '第一主成分（PC1）是什麼？',
      options: ['變異數最大的那一個原本的欄位', '投影上去以後變異數最大的方向', '和目標最相關的方向', '讓每一群分得最開的方向'],
      answer: 1, explanation: 'PC1 通常是斜的，混合了好幾欄，不是哪一個原本的欄位。PCA 也不看目標或分群的標籤，只看特徵自己的變異。',
    },
    {
      id: 'ml18-q-second', prompt: 'PC2 和 PC1 的關係是？',
      options: ['互相垂直，PC2 的變異數不會比 PC1 大', '互相平行', 'PC2 的變異數一定比較大', '沒有固定的關係'],
      answer: 0, explanation: '每個主成分都和前面的垂直，再從剩下的方向挑變異數最大的，所以變異數由大排到小。',
    },
    {
      id: 'ml18-q-keep', prompt: '五個主成分的解釋變異比例是 0.55、0.25、0.12、0.05、0.03。要保留至少 90% 的變異，最少要幾個？',
      options: ['2 個', '3 個', '4 個', '5 個'],
      answer: 1, explanation: '0.55 ＋ 0.25 ＝ 0.80，還不到；再加 0.12 是 0.92，超過 0.90，所以 3 個。',
    },
    {
      id: 'ml18-q-scale', prompt: '資料有「年齡（歲）」和「年收入（元）」兩欄。沒有標準化就做 PCA，PC1 最可能是？',
      options: ['年齡和年收入各一半', '幾乎就是年收入', '幾乎就是年齡', '無法計算'],
      answer: 1, explanation: '年收入的變異數比年齡大很多倍，變異最大的方向幾乎就是年收入那一軸。單位不同時要先標準化。',
    },
    {
      id: 'ml18-q-loading', prompt: 'PC1 的負荷量是：數學 0.58、物理 0.57、國文 −0.41、歷史 −0.42。一位學生的 PC1 分數很高，代表什麼？',
      options: ['四科都考得很好', '數學、物理相對高，國文、歷史相對低', '國文和歷史特別好', '總分最高'],
      answer: 1, explanation: '正的負荷量讓分數變高，負的讓分數變低。分數高表示數理高於平均、文科低於平均，和總分高低不是同一件事。',
    },
    {
      id: 'ml18-q-sign', prompt: '同事用另一套軟體做同一份資料的 PCA，PC1 的負荷量大小都和你一樣，正負號卻全部相反。怎麼回事？',
      options: ['其中一個算錯了', '同事沒有標準化', '是同一個主成分，只是方向定義相反，圖會左右翻轉', '同事的 PC1 其實是 PC2'],
      answer: 2, explanation: '一條線沒有頭尾，負荷量和分數一起變號，描述的是同一條線。解讀時看相對的正負，不看整體的正負。',
    },
    {
      id: 'ml18-q-leak', prompt: '想用 PCA 壓縮特徵再訓練分類器，並用測試集評估。哪一種做法正確？',
      options: ['對全部資料做 PCA，再切訓練集與測試集', '先切開，訓練集和測試集各自做一次 PCA', '先切開，用訓練集學標準化與 PCA，再把同樣的轉換套到測試集', '測試集不用轉換，直接丟進模型'],
      answer: 2, explanation: '平均、標準差與主成分都要只從訓練集學。各自做一次 PCA，兩邊的軸不一樣，分數不能比較；對全部資料做，測試集就洩漏了。',
    },
    {
      id: 'ml18-q-tsne', prompt: '一張 t-SNE 圖上有兩團點離得很遠，另外兩團很近。可以說「前兩團差異比較大」嗎？',
      options: ['可以，距離越遠差異越大', '可以，只要先標準化過', '不可以，t-SNE 盡量保留鄰居關係，團和團之間的距離不能這樣解讀', '不可以，因為 t-SNE 的軸是變異數'],
      answer: 2, explanation: 't-SNE 和 UMAP 在意的是誰和誰是鄰居；團的大小、團與團的距離會跟著參數和起點改變。想比較差異，要回到原本的欄位。',
    },
  ],
};
