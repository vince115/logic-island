import type { LessonContent } from '../schema';
import type { ClassificationSpec } from '@/lib/ml/classification';
import type { MlDataset } from '@/lib/ml/data';
import type { Kernel } from '@/lib/ml/svm';

const code = String.raw;

/**
 * ML14 支援向量機 SVM (python-code + classification-explorer's margin explorer, science environment). Three made-up
 * tables of 港邊書店's town: 36 homes on either side of a river (a line separates them), 70 trial readers who did or did
 * not join (no line separates them), and 70 homes around the shop whose readers walk or ride (a ring). The explorers'
 * numbers come from src/lib/ml/svm.ts; the programs make their own rows and are run by tests/python-science.test.ts.
 */
const homes: MlDataset = {
  id: 'ml14-homes', title: '河兩岸的 36 戶', note: '每一列是一戶人家：在書店東邊、北邊幾公里，以及屬於哪一個里；',
  columns: [
    { id: 'east', label: '東', type: 'number', unit: '公里', decimals: 1 },
    { id: 'north', label: '北', type: 'number', unit: '公里', decimals: 1 },
    { id: 'li', label: '里', type: 'category', values: ['漁港里', '山腳里'] },
  ],
  rows: [
    [5.1, 3.5, '漁港里'], [1.9, 4.3, '山腳里'], [6.7, 0.1, '漁港里'], [9.4, 8.8, '山腳里'], [3.6, 0.6, '漁港里'], [7.6, 0.1, '漁港里'],
    [4.3, 9.3, '山腳里'], [0.7, 6.4, '山腳里'], [2.6, 7.7, '山腳里'], [3.9, 9.5, '山腳里'], [6.5, 9.1, '山腳里'], [2.6, 2.2, '漁港里'],
    [0.5, 6.5, '山腳里'], [2.3, 1.5, '漁港里'], [5.9, 2.9, '漁港里'], [0.5, 9.5, '山腳里'], [5.7, 7.8, '山腳里'], [3, 4.8, '山腳里'],
    [5.9, 0, '漁港里'], [4, 7.4, '山腳里'], [7.8, 2.2, '漁港里'], [4, 0.9, '漁港里'], [6, 0.2, '漁港里'], [0.8, 3.7, '山腳里'],
    [4.9, 3.5, '漁港里'], [8, 8.9, '山腳里'], [4, 5.4, '山腳里'], [7.2, 2.7, '漁港里'], [4.1, 2.6, '漁港里'], [7.7, 10, '山腳里'],
    [5.5, 0.7, '漁港里'], [2.1, 5.5, '山腳里'], [5.9, 9.5, '山腳里'], [5.4, 0.1, '漁港里'], [9.4, 5.2, '漁港里'], [4.8, 9.6, '山腳里'],
  ],
};
const trial: MlDataset = {
  id: 'ml14-trial', title: '70 位試讀的客人', note: '每一位是一個試讀一個月的客人：這個月來了幾次、平均每次待幾分鐘，以及最後有沒有辦會員；',
  columns: [
    { id: 'state', label: '會員', type: 'category', values: ['不辦', '辦'] },
    { id: 'visits', label: '來店', type: 'number', unit: '次' },
    { id: 'stay', label: '停留', type: 'number', unit: '分鐘' },
  ],
  recipe: {
    seed: 5, count: 70,
    columns: {
      state: { kind: 'pick', weights: { 不辦: 1, 辦: 1 } },
      visits: { kind: 'linear', intercept: 3, terms: { state: { 不辦: 0, 辦: 3 } }, noise: 1.6, min: 0 },
      stay: { kind: 'linear', intercept: 18, terms: { state: { 不辦: 0, 辦: 12 } }, noise: 9, min: 2 },
    },
  },
};
const walk: MlDataset = {
  id: 'ml14-walk', title: '書店四周的 70 位讀者', note: '每一列是一位讀者的家：在書店東邊、北邊幾公里（負的是西邊、南邊），以及他走路還是騎車來；',
  columns: [
    { id: 'east', label: '東', type: 'number', unit: '公里', decimals: 1 },
    { id: 'north', label: '北', type: 'number', unit: '公里', decimals: 1 },
    { id: 'way', label: '怎麼來', type: 'category', values: ['騎車', '走路'] },
  ],
  rows: [
    [1.4, -1.1, '走路'], [-1.3, 0.2, '走路'], [2.3, 0.8, '騎車'], [0, -0.9, '走路'], [1.7, -2.3, '騎車'], [1.7, -1.8, '騎車'], [-0.5, 2, '騎車'],
    [0.5, -2.2, '騎車'], [1, -0.8, '走路'], [2.8, -2.8, '騎車'], [2.5, -2.6, '騎車'], [-2.2, -1.8, '騎車'], [-3, 2.6, '騎車'], [-0.3, 0.8, '走路'],
    [2.9, -1.6, '騎車'], [-0.2, -0.9, '走路'], [-2.7, 0.1, '騎車'], [-2.4, -2.7, '騎車'], [2.8, 1.8, '騎車'], [-3, 2.9, '騎車'], [-2.6, 2.8, '騎車'],
    [0.2, -1.8, '騎車'], [1.1, -2.7, '騎車'], [1.7, 2.5, '騎車'], [2, -0.3, '騎車'], [2.7, -2.6, '騎車'], [1.3, 2.9, '騎車'], [2, 0.8, '騎車'],
    [0.1, -2.8, '騎車'], [2.1, 2, '騎車'], [0.3, -1.1, '走路'], [2.4, 2.6, '騎車'], [-0.3, -0.9, '走路'], [-2.9, 2.7, '騎車'], [-1.1, -0.4, '騎車'],
    [1.8, 2.2, '騎車'], [2.5, -0.4, '騎車'], [-1.8, 0.9, '騎車'], [0.7, 1.3, '騎車'], [2.6, -1.8, '騎車'], [-1.3, -0.9, '走路'], [0.2, -2.8, '騎車'],
    [-1.3, 2, '騎車'], [-2, 1.7, '騎車'], [-0.6, -0.5, '走路'], [-0.6, 2.1, '騎車'], [-0.1, 2.9, '騎車'], [-1.4, -2.5, '騎車'], [1.2, -2.9, '騎車'],
    [1.4, 1.7, '騎車'], [0.9, -1.3, '騎車'], [-1, 0.9, '走路'], [-2.4, -1.9, '騎車'], [1.4, 2.9, '騎車'], [0.8, -2.3, '騎車'], [0.5, 2.7, '騎車'],
    [-2.8, 0.5, '騎車'], [0.1, 1.3, '走路'], [2.1, -0.4, '騎車'], [0.1, -2.6, '騎車'], [2.2, -0.3, '騎車'], [-1.6, 0.5, '走路'], [-0.2, 0.4, '走路'],
    [0.1, -1.2, '騎車'], [-1.7, 2.4, '騎車'], [0.6, 0.1, '走路'], [-1.8, -2.1, '騎車'], [-1.5, 1.9, '騎車'], [-1.9, 2.9, '騎車'], [-1.6, 1.9, '騎車'],
  ],
};
const river = (c = 100): ClassificationSpec => ({ features: ['east', 'north'], target: 'li', split: { test: 0.25, seed: 1 }, scale: 'standard', model: { kind: 'svm', c, kernel: { type: 'linear' } } });
const readers = (c = 1): ClassificationSpec => ({ features: ['visits', 'stay'], target: 'state', split: { test: 0.3, seed: 1 }, scale: 'standard', model: { kind: 'svm', c, kernel: { type: 'linear' } } });
const around = (kernel: Kernel = { type: 'rbf', gamma: 1 }, c = 1): ClassificationSpec => ({ features: ['east', 'north'], target: 'way', split: { test: 0.3, seed: 1 }, scale: 'standard', model: { kind: 'svm', c, kernel } });
const street = { features: ['east', 'north'], target: 'li' };

export const ML14: LessonContent = {
  lessonId: 'ML14',
  motivation: '港邊書店有兩位送書員：阿青送漁港里，小梅送山腳里，兩個里中間隔著一條小河。常有新住戶打電話來訂書，店長得先判斷他住在哪一個里，才知道要交給誰。地圖上，能把兩個里分開的線有無數條，該選哪一條？支援向量機（support vector machine，SVM）的回答是：選離兩邊的房子都最遠的那一條，像在兩個社區之間開一條盡量寬的街。這一課從這條街開始，再處理分不乾淨的資料，最後用核函數畫出彎彎的邊界。',
  sections: [
    {
      id: 'ml14-street', title: '兩個里之間，開一條最寬的街',
      blocks: [
        { type: 'p', text: '店長把 36 戶人家標在地圖上：每一戶在書店東邊幾公里、北邊幾公里，以及屬於漁港里還是山腳里。山腳里在河的西北邊，漁港里在東南邊，兩群房子中間有一段空地。只要畫一條直線把兩群分開，以後新住戶落在哪一邊，就交給哪一位送書員。' },
        { type: 'p', text: '問題是能分開的線太多了。貼著漁港里畫，也分開了；貼著山腳里畫，也分開了。可是新住戶不會剛好蓋在舊房子上，貼得太近，只要新房子往那邊偏一點點，就會被分錯。比較安全的做法，是讓線離兩邊最近的房子都盡量遠。把線往兩邊各推到碰到第一戶為止，中間那條沒有房子的帶子，就叫做街（street），它的寬度叫間隔（margin）。SVM 要找的，就是街最寬的那條線。' },
        { type: 'p', text: '要比較街的寬度，得先會算「一個點離一條線多遠」。平面上的一條線可以寫成 w₁x₁ ＋ w₂x₂ ＋ b ＝ 0，這裡 x₁ 是東、x₂ 是北。把 w ＝ (w₁, w₂) 看成一個箭頭，它和線垂直。兩個向量的內積（dot product）是對應的數相乘再相加：w · x ＝ w₁x₁ ＋ w₂x₂。向量的長度是 |w| ＝ √(w · w)。有了這兩個，點 x 到線的距離就是「|w · x ＋ b| ÷ |w|」。' },
        { type: 'p', text: '舉個例子：w ＝ (0, 1)、b ＝ −3.5，線就是「北 ＝ 3.5」，一條東西向的橫線。點 (1, 4) 代進去是 0 × 1 ＋ 1 × 4 − 3.5 ＝ 0.5，|w| ＝ 1，所以距離 0.5 公里，而且是正的，在線的北邊；點 (3, 1) 得到 −2.5，在南邊 2.5 公里。正負號告訴我們在哪一邊，絕對值告訴我們多遠。' },
        { type: 'p', text: '下面的 Python 範例用十戶人家試五條線：先檢查每一戶都在自己那一邊，再找出離線最近的那一戶，街寬就是這個最短距離的兩倍（兩邊都要留一樣寬）。' },
        { type: 'example', id: 'ml14-e-distance' },
        { type: 'p', text: '前兩條是同一條線：w 和 b 都乘 2，線沒有動，距離也沒有變，因為分子和分母一起變成兩倍。這件事下一節會用到。第三條斜線只有 0.894，第四條換個斜度就有 1.265。最後一條雖然看起來也在兩群中間，卻把 (6, 6) 這戶山腳里的人家放到了漁港里那一邊，不能用。' },
        { type: 'p', text: '在瀏覽器互動裡，自己擺一條線。線由兩個高度決定：最西邊那一戶（東 0.5 公里）的地方線有多高，最東邊那一戶（東 9.4 公里）的地方線有多高。照順序做：' },
        { type: 'list', ordered: true, items: [
          '一開始兩個高度是 3 和 7.5，街寬只有 0.30，離線最近的是第 18 列（圈起來的點）。',
          '把左邊的高度拉到 2、右邊拉到 7：街寬變成 0.53，最近的點換成第 25 列。',
          '把左邊拉到 3.5、右邊維持 7.5：線碰到了第 24 列旁邊，街寬只剩 0.04。',
          '勾選「顯示最寬的街」：虛線是能做到的最寬的街，寬 0.65。再試著擺擺看，不會比它更寬。',
        ] },
        { type: 'example', id: 'ml14-x-street' },
        { type: 'callout', tone: 'note', title: '這裡的距離不是公里', text: '頁面上的距離都先把東、北兩個特徵標準化（ML04：減掉平均、再除以標準差），所以 0.65 是「幾個標準差」，不是公里。SVM 只看距離，哪個特徵的數字大，哪個就說了算；標準化讓兩個方向一樣重要。第 5 節會看到不標準化有多糟。' },
      ],
    },
    {
      id: 'ml14-support', title: '支援向量：只有街邊的點說了算',
      blocks: [
        { type: 'p', text: '一條一條試太慢了，SVM 直接算出最寬的街。上一節發現 w 和 b 一起乘幾倍，線都不變，所以可以先約定一個尺度：把 w 和 b 縮放到「離線最近的點，w · x ＋ b 剛好是 ±1」。把 w · x ＋ b 記成 f(x)，叫決策值（decision value）。這樣一來：' },
        { type: 'list', items: [
          '線本身是 f ＝ 0；街的兩邊是 f ＝ 1 和 f ＝ −1。',
          '把山腳里記成 y ＝ 1、漁港里記成 y ＝ −1，每一戶都在街外，就是每一戶都滿足 y · f ≥ 1。',
          '街邊到線的距離是 1 ÷ |w|，所以街寬 ＝ 2 ÷ |w|。|w| 越小，街越寬。',
        ] },
        { type: 'p', text: '於是「找最寬的街」變成一個很清楚的題目：在每一戶都滿足 y · f ≥ 1 的條件下，讓 |w| 盡量小。這是一個二次規劃（quadratic programming）問題，有現成的解法，不必一條一條試。下面的 Python 範例用 scikit-learn 的 `SVC(kernel="linear")` 解同樣的十戶；`C=1000` 的意思下一節再說，現在只要知道它代表「一戶都不准進到街裡」。' },
        { type: 'example', id: 'ml14-e-svc' },
        { type: 'p', text: '解出來的 w ＝ (−0.33, 1.33)、b ＝ −3，乘以 3 就是「4 × 北 − 東 ＝ 9」。街寬 2 ÷ |w| ＝ 1.455，比上一節最好的 1.265 還寬。再看 `support vectors`：第 3、4、7 戶（程式從 0 數起），也就是 (6, 3)、(2, 2) 兩戶漁港里和 (4, 4) 一戶山腳里，它們的 f 剛好是 −1、−1、1，正好站在街邊。最後一行，其他七戶的 y · f 都大於 1，在街外。' },
        { type: 'callout', tone: 'info', title: 'tol：算到多準才停', text: 'libsvm 是一步一步逼近答案的，預設在每一列都差不到 0.001（`tol=1e-3`）時就停下來。所以街寬的小數第三位，以及「剛好貼在街邊的那一列算不算支援向量」，換一台電腦、換一種計算順序就可能不同：這一課的程式第一次在 Intel 的電腦上執行時，就數出了不一樣的支援向量個數。這一課要印街寬或支援向量個數的程式都寫了 `tol=1e-8`，算到夠準才停；只看準確率時，預設值就夠了。' },
        { type: 'p', text: '這三戶叫做支援向量（support vector）：街是靠它們撐住的。把其他七戶任何一戶刪掉、或在街外移動一點，重新訓練，答案完全不變；只有動到支援向量，街才會跟著變。這也是名字的由來，也是 SVM 和前面學過的模型很不一樣的地方：邏輯斯迴歸的每一列都會拉一下邊界，SVM 只聽少數幾列的。' },
        { type: 'p', text: '在瀏覽器互動裡看 36 戶的版本。頁面隨機挑 27 戶當訓練集，用 C ＝ 100 訓練（一樣不准進街），淡灰色的帶子是街，圈起來的是支援向量。' },
        { type: 'list', ordered: true, items: [
          '「決策邊界與街」的表格列出支援向量：第 1、12、18 列，三戶都「在街邊」。',
          '街寬是 0.70，比上一節的 0.65 還寬：這裡只用 27 戶訓練，少了幾戶擋路，街可以開得比較寬。SVM 找到的永遠是「它看過的資料」之間最寬的街。',
          '★ 在東 5、北 5，f ＝ 0.30，大於 0，判給山腳里；但它在 −1 和 1 之間，正好落在街上。這種新住戶，最好打電話再確認一次。',
        ] },
        { type: 'example', id: 'ml14-x-support' },
        { type: 'callout', tone: 'warning', title: 'f 不是機率', text: '邏輯斯迴歸會說「80% 是山腳里」，SVM 只給一個決策值 f。f ＝ 2 比 f ＝ 0.3 離線遠，但不能說「比較有把握」幾成。scikit-learn 的 `SVC(probability=True)` 會另外做交叉驗證來猜機率，又慢，算出來的機率有時還和 `predict` 的答案相反；需要機率，請改用邏輯斯迴歸。' },
      ],
    },
    {
      id: 'ml14-soft', title: '軟間隔：讓幾個點進到街裡，C 決定代價',
      blocks: [
        { type: 'p', text: '河兩岸的房子很聽話，真實的資料通常不是。書店上個月請 70 位客人免費試讀一個月，記下每位客人來了幾次、平均每次待幾分鐘，月底有沒有辦會員。來得勤、待得久的人比較常辦，但也有人天天來卻不辦，也有人只來兩次就辦了。兩群人混在一起，沒有任何一條線能把他們完全分開，上一節「每一列都要 y · f ≥ 1」的條件根本做不到。' },
        { type: 'p', text: '軟間隔（soft margin）的辦法是：准許一些列進到街裡，甚至跑到錯的那一邊，但要記帳。每一列的帳叫鬆弛量（slack），寫成 ξ（念作 xi）：ξ ＝ max(0, 1 − y · f)。' },
        { type: 'table', head: ['y · f', 'ξ', '這一列在哪裡', '頁面的說法'], rows: [
          ['≥ 1', '0', '在街外，或剛好在街邊', '在街邊（只有支援向量會列出來）'],
          ['0 到 1 之間', '0 到 1 之間', '進到街裡，但還在對的一邊，答對了', '在街裡'],
          ['< 0', '大於 1', '跑到錯的那一邊，答錯了', '錯邊'],
        ] },
        { type: 'p', text: '新的題目是讓「½|w|² ＋ C × 所有 ξ 的總和」盡量小。前一半要街寬，後一半要帳少，C 決定帳有多貴：' },
        { type: 'list', items: [
          'C 小：進街很便宜。SVM 會開一條很寬的街，讓很多列進來，邊界只看大方向。',
          'C 大：進街很貴。SVM 寧可把街縮窄，也要讓越少列越界越好，邊界會去遷就個別的列。',
          'C 很大、資料又分得開時，就回到上一節的「一列都不准進街」，叫硬間隔（hard margin）。',
        ] },
        { type: 'p', text: '在瀏覽器互動裡看。頁面挑 49 位客人訓練，C 從 1 開始。照順序做：' },
        { type: 'list', ordered: true, items: [
          '在「決策邊界與街」看支援向量的表：C ＝ 1 時有 14 個。第 9 列在街裡，ξ ＝ 0.09；第 32 列在錯邊，ξ ＝ 1.19。注意：進到街裡的列也是支援向量，不只街邊那幾個。',
          '★ 是來了 4 次、平均待 25 分鐘的客人：f ＝ −0.08，判「不辦」，但就在街上。把 C 改成 10，f 變成 0.16，答案變成「辦」：邊界為了遷就幾位客人轉了一點，剛好轉過了他。',
          '切到「C 與準確率」，比較五個 C。',
        ] },
        { type: 'example', id: 'ml14-x-soft' },
        { type: 'table', head: ['C', '訓練集', '測試集', '支援向量', '街寬'], rows: [
          ['0.01', '59.18%', '52.38%', '40', '6.51'],
          ['0.1', '93.88%', '80.95%', '25', '2.00'],
          ['1', '91.84%', '90.48%', '14', '0.98'],
          ['10', '93.88%', '90.48%', '10', '0.66'],
          ['100', '95.92%', '90.48%', '8', '0.46'],
        ] },
        { type: 'p', text: '由上往下看：C 越大，街越窄，支援向量越少。C ＝ 0.01 時街寬 6.51，幾乎所有人都在街裡，邊界只看大方向，連訓練集都只有 59.18%，這是欠擬合。C 從 1 到 100，測試集都是 21 位答對 19 位，訓練集卻一路升到 95.92%：多答對的那幾位，是邊界特地彎過去遷就的。測試集只有 21 位，看不出誰比較好；訓練集越來越高，就是 ML06 說的過擬合的前兆。' },
        { type: 'p', text: '下面的 Python 範例用 300 位客人做同樣的事，並把 `StandardScaler` 和 `SVC` 串成一條 `make_pipeline`，讓測試資料用訓練資料的平均與標準差來縮放（ML04 的防洩漏）。' },
        { type: 'example', id: 'ml14-e-penalty' },
        { type: 'p', text: 'C ＝ 0.001 時，150 位訓練的客人有 129 位是支援向量，街寬 21.67，模型幾乎什麼都沒學到，測試集只有 49.3%。從 0.01 起，測試準確率都在 0.88 到 0.91 之間，C 再大，只是支援向量從 115 減到 46、街從 3.02 縮到 0.95。C 的選擇常常是一個區間都差不多好，不需要挑到小數點。' },
        { type: 'callout', tone: 'warning', title: 'C 和 ML07 的 α 方向相反', text: 'Ridge 的 α 越大，懲罰越重，模型越簡單；SVM 的 C 越大，越在意訓練列，模型越複雜。可以把 C 想成 1 ÷ α。看到過擬合，SVM 要把 C 調小，不是調大。' },
        { type: 'callout', tone: 'warning', title: '不要拿測試集挑 C', text: '上面的表是為了看 C 的效果，才把測試集攤開。真的要選 C，要從訓練資料再切一份驗證集，或用 ML06 的交叉驗證；練習「用驗證集選 C」就是這樣做的。測試集留到最後，只看一次。' },
      ],
    },
    {
      id: 'ml14-kernel', title: '核函數：把圓圈拉成一條線',
      blocks: [
        { type: 'p', text: '店長想知道哪些讀者會走路來店，好決定騎樓要放幾張椅子。她把 70 位讀者的家標在以書店為中心的地圖上：走路來的人，幾乎都住在書店方圓一公里半以內，外面一圈都騎車。這是一個圓，不是一條線。' },
        { type: 'p', text: '先用線性 SVM 試試看（頁面挑 49 位訓練）：訓練集 77.55%，測試集 80.95%，看起來還不錯。可是 49 位裡騎車的就有 38 位，38 ÷ 49 正好是 77.55%：這條線把所有人都判成騎車，等於什麼都沒學，只是猜了最多的那一類（ML01 的基準）。任何一條直線切過圓，兩邊都會有一大堆騎車的人。' },
        { type: 'p', text: '換個角度看。替每一戶多算一個數：z ＝ 東² ＋ 北²，就是到書店距離的平方。在 (東, 北, z) 的三維空間裡，住得近的人 z 小，在下面；住得遠的 z 大，被抬到上面。這時一塊水平的板子 z ＝ 常數，就能把兩群分開了。平面上的圓，在高一維的空間裡變成了一個平面。' },
        { type: 'example', id: 'ml14-e-lift' },
        { type: 'p', text: '在原本的平面上，線性 SVM 只有 0.755；把每一戶抬起來以後，同樣的線性 SVM 是 1.000。第三行用的是二次多項式核，不必自己抬，也有 0.995。最後兩行說明為什麼：多項式核的值 (p · q ＋ 1)²，剛好等於把 p、q 各自抬到一個六維空間以後再做內積。SVM 的計算只用得到「兩點的內積」，所以只要把內積換成核函數（kernel），就等於在高維空間裡畫直線，卻從來不用真的算出那些座標。這叫核技巧（kernel trick）。' },
        { type: 'p', text: '頁面提供三種核：' },
        { type: 'table', head: ['核', '兩點的相似度', '邊界的樣子'], rows: [
          ['線性（linear）', 'a · b', '一條直線'],
          ['多項式（poly），次數 d', '(a · b ＋ 1)ᵈ', 'd ＝ 2 可以是圓、橢圓、拋物線；d ＝ 3 可以更彎'],
          ['RBF', 'exp(−γ |a − b|²)', '一團一團的區域，γ 決定一團有多大'],
        ] },
        { type: 'p', text: 'RBF（radial basis function，徑向基函數）最常用：兩點越近，相似度越接近 1；越遠越接近 0。每一個支援向量都像在地圖上放一盞燈，照到的地方往它那一類傾斜。γ 決定燈照多遠：γ 小，每盞燈都照得很廣，邊界很平滑；γ 大，每盞燈只照自己腳下，邊界會繞著每一個點打轉。' },
        { type: 'p', text: '在瀏覽器互動的「三種核」，同一份資料、同一個 C ＝ 1，三種核並排：' },
        { type: 'table', head: ['核', '訓練集（49 位）', '測試集（21 位）', '邊界'], rows: [
          ['線性', '38 位（77.55%）', '17 位（80.95%）', '整片都是騎車'],
          ['多項式，次數 2', '46 位（93.88%）', '20 位（95.24%）', '一個橢圓圈住書店'],
          ['RBF，γ ＝ 1', '46 位（93.88%）', '19 位（90.48%）', '一塊不太規則的圓'],
        ] },
        { type: 'p', text: '接著切到「決策邊界與街」，核選 RBF，把 γ 從 1 拉到 10：訓練集升到 48 位，測試集反而掉回 17 位，和線性一樣；支援向量從 24 個變成 45 個，幾乎每一位都是。底色變成一顆一顆繞著訓練點的小島，這就是過擬合。把 γ 拉到 0.1，又變回整片騎車：燈照得太廣，什麼形狀都抹平了。' },
        { type: 'example', id: 'ml14-x-kernels' },
        { type: 'p', text: '下面的 Python 範例用 240 位讀者，把 γ 從 0.01 試到 100（C ＝ 1，資料的單位本來就差不多，這裡沒有縮放）：' },
        { type: 'example', id: 'ml14-e-gamma' },
        { type: 'p', text: 'γ ＝ 0.01 太平滑，測試集 0.867，和一律猜騎車一樣；0.1 是 0.933，1 是 0.925；到了 10，訓練集升到 0.975，測試集降到 0.917，支援向量 113 個；γ ＝ 100 時訓練集 1.000，測試集掉回 0.867：每一位訓練的讀者都被記住了，新的讀者卻幾乎一律猜騎車。γ 和 C 都會讓模型變複雜，要一起調。' },
        { type: 'callout', tone: 'warning', title: '不要說 RBF 比較準', text: '在這一份資料、這一次切分，二次多項式比 RBF 多對一位。換一個切分的亂數種子，名次就可能交換。核函數要看資料的形狀來選，再用驗證集比較，沒有哪一種永遠最好。' },
      ],
    },
    {
      id: 'ml14-practice', title: '什麼時候用 SVM？',
      blocks: [
        { type: 'p', text: 'SVM 有兩件事一定要注意。第一件是縮放。下面的範例判斷包裹要不要用大車送：重量以公克計，大約 900 到 1200；距離以公里計，大約 4 到 6。不縮放的話，兩點的距離幾乎全由重量決定。' },
        { type: 'example', id: 'ml14-e-scale' },
        { type: 'p', text: '不縮放時測試集只有 51.0%，和丟銅板一樣，200 位訓練的資料全都是支援向量；縮放以後是 82.0%。RBF 的 γ ＝ 1 是對「標準差 1 的資料」設計的，重量差 300 公克時，exp(−300²) 等於 0，每一點都只像自己。所以 SVM 前面一定要放 `StandardScaler`，而且要放在 pipeline 裡，只用訓練資料算平均與標準差。' },
        { type: 'p', text: '第二件是資料量。核 SVM 要比較每兩列的相似度，n 列就有 n² 對。範例的後半算了一下：一千列是一百萬對，存成小數要 8 MB；十萬列是一百億對，要 80 GB，一般電腦放不下，訓練時間也大約跟著 n² 到 n³ 成長。所以：' },
        { type: 'list', items: [
          '適合：幾百到幾萬列、特徵不多到中等、類別之間有一段空隙的分類問題；也適合特徵非常多的資料，例如把文章拆成上萬個詞（ML10）時用線性核。',
          '不適合：幾十萬列以上。線性核可以改用 `LinearSVC` 或 `SGDClassifier`，它們不算所有的配對；非線性的問題常改用 ML12、ML13 的森林或 boosting。',
          '不適合：需要機率、或要向人解釋每個特徵怎麼影響答案。RBF 的邊界是幾十個支援向量的燈疊起來的，沒辦法寫成一句規則。',
        ] },
        { type: 'p', text: '訓練一個 SVM 的順序是：' },
        { type: 'list', ordered: true, items: [
          '先切出測試集收好，算「一律猜最多的那一類」的基準。',
          '用 `make_pipeline(StandardScaler(), SVC())` 起步，預設是 RBF 核、C ＝ 1。',
          '另外切一份驗證集（或用交叉驗證），C 和 γ 各試 0.1、1、10、100 這樣差十倍的值，挑分數最高的；也和線性核比一比。',
          '看支援向量的數量：幾乎每一列都是支援向量，通常代表 C 太小或 γ 太大。',
          '最後用測試集報告一次，並和基準比較。',
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ml14-e-distance', title: '五條線，誰的街最寬？', description: '算每一戶到線的距離，檢查有沒有分錯邊，街寬是最短距離的兩倍。', code: { Python: code`import numpy as np

# homes on the two sides of the river: (east, north) in km
fish = np.array([[1, 1], [3, 1], [5, 2], [6, 3], [2, 2]])   # 漁港里
hill = np.array([[1, 4], [2, 5], [4, 4], [6, 6], [3, 5]])   # 山腳里

def street(w, b):
    """The street of the line w·x + b = 0, or None."""
    length = np.sqrt(w @ w)                # |w| = √(w·w)
    up = (hill @ w + b) / length           # signed distances
    down = (fish @ w + b) / length
    if up.min() <= 0 or down.max() >= 0:
        return None                        # a home on the wrong side
    return 2 * min(up.min(), -down.max())

lines = [([0, 1], -3.5), ([0, 2], -7), ([-1, 2], -3),
         ([-1, 3], -6), ([-1, 1], -1)]
for w, b in lines:
    width = street(np.array(w, dtype=float), b)
    shown = "does not separate" if width is None else f"{width:.3f}"
    print(f"w={w}, b={b}: {shown}")` }, output: 'w=[0, 1], b=-3.5: 1.000\nw=[0, 2], b=-7: 1.000\nw=[-1, 2], b=-3: 0.894\nw=[-1, 3], b=-6: 1.265\nw=[-1, 1], b=-1: does not separate' },
    { id: 'ml14-e-svc', title: '讓 SVC 找最寬的街', description: '同樣的十戶，看 w、b、支援向量，以及每一戶的 y · f。', code: { Python: code`import numpy as np
from sklearn.svm import SVC

fish = np.array([[1, 1], [3, 1], [5, 2], [6, 3], [2, 2]])
hill = np.array([[1, 4], [2, 5], [4, 4], [6, 6], [3, 5]])
X = np.vstack([fish, hill])
y = np.array([-1] * 5 + [1] * 5)       # -1: 漁港里, 1: 山腳里

model = SVC(kernel="linear", C=1000, tol=1e-8).fit(X, y)  # tol: see below
w, b = model.coef_[0], model.intercept_[0]
print("w:", np.round(w, 2), " b:", round(b, 2))
print("support vectors:", model.support_.tolist())
print("f on them:", np.round(model.decision_function(X[model.support_]), 2))
print(f"street width 2/|w| = {2 / np.sqrt(w @ w):.3f}")
f = model.decision_function(X)
print("y·f of every home:", np.round(y * f, 2))` }, output: 'w: [-0.33  1.33]  b: -3.0\nsupport vectors: [3, 4, 7]\nf on them: [-1. -1.  1.]\nstreet width 2/|w| = 1.455\ny·f of every home: [2.   2.67 2.   1.   1.   2.   3.   1.   3.   2.67]' },
    { id: 'ml14-e-penalty', title: 'C 從 0.001 到 100', description: '縮放與 SVC 串成 pipeline，看支援向量、準確率與街寬。', code: { Python: code`import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

rng = np.random.default_rng(5)
joined = rng.random(300) < 0.5            # True: became a member
visits = rng.normal(3 + 3 * joined, 1.6)
stay = rng.normal(18 + 12 * joined, 9)
X = np.column_stack([visits, stay])
X_train, X_test, y_train, y_test = train_test_split(
    X, joined, test_size=0.5, random_state=0)

print("     C  support  train  test  street")
for C in [0.001, 0.01, 0.1, 1, 10, 100]:
    model = make_pipeline(StandardScaler(), SVC(kernel="linear", C=C, tol=1e-8))
    model.fit(X_train, y_train)
    svc = model[-1]
    w = svc.coef_[0]
    print(f"{C:6} {svc.n_support_.sum():8} "
          f"{model.score(X_train, y_train):6.3f} "
          f"{model.score(X_test, y_test):5.3f} {2 / np.sqrt(w @ w):7.2f}")` }, output: '     C  support  train  test  street\n 0.001      129  0.573 0.493   21.67\n  0.01      115  0.867 0.880    3.02\n   0.1       66  0.887 0.893    1.61\n     1       50  0.887 0.900    1.11\n    10       46  0.887 0.900    0.97\n   100       46  0.887 0.907    0.95' },
    { id: 'ml14-e-lift', title: '把圓圈抬成一個平面', description: '多加一個「距離的平方」，線性 SVM 就分得開；多項式核做的是同一件事。', code: { Python: code`import numpy as np
from sklearn.svm import SVC

rng = np.random.default_rng(2)
X = rng.uniform(-3, 3, size=(200, 2))      # homes around the shop
walks = np.hypot(X[:, 0], X[:, 1]) < 1.6   # near enough to walk

flat = SVC(kernel="linear").fit(X, walks)
print(f"a line:           {flat.score(X, walks):.3f}")

# lift each home by its squared distance from the shop
lifted = np.column_stack([X, (X ** 2).sum(axis=1)])
up = SVC(kernel="linear").fit(lifted, walks)
print(f"a plane, lifted:  {up.score(lifted, walks):.3f}")

curve = SVC(kernel="poly", degree=2, gamma=1, coef0=1).fit(X, walks)
print(f"degree-2 kernel:  {curve.score(X, walks):.3f}")

# the kernel is an inner product of lifted points, without lifting
def lift(p):
    a, b = p
    r = np.sqrt(2)
    return np.array([1, r * a, r * b, a * a, b * b, r * a * b])

p, q = X[0], X[1]
print(f"(p·q + 1)^2 = {(p @ q + 1) ** 2:.4f}")
print(f"lift(p)·lift(q) = {lift(p) @ lift(q):.4f}")` }, output: 'a line:           0.755\na plane, lifted:  1.000\ndegree-2 kernel:  0.995\n(p·q + 1)^2 = 1.5969\nlift(p)·lift(q) = 1.5969' },
    { id: 'ml14-e-gamma', title: 'γ 從 0.01 到 100', description: 'RBF 核的 γ 越大，每個點的影響範圍越小；看訓練與測試怎麼分開。', code: { Python: code`import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.svm import SVC

rng = np.random.default_rng(22)
X = rng.uniform(-3, 3, size=(240, 2))
edge = 1.6 + rng.normal(0, 0.3, 240)       # a blurry edge
walks = np.hypot(X[:, 0], X[:, 1]) < edge
X_train, X_test, y_train, y_test = train_test_split(
    X, walks, test_size=0.5, random_state=0)

print(" gamma  support  train  test")
for gamma in [0.01, 0.1, 1, 10, 100]:
    model = SVC(kernel="rbf", gamma=gamma, C=1, tol=1e-8).fit(X_train, y_train)
    print(f"{gamma:6} {model.n_support_.sum():8} "
          f"{model.score(X_train, y_train):6.3f} "
          f"{model.score(X_test, y_test):5.3f}")
print(f"always 'ride': {1 - y_test.mean():.3f}")` }, output: ' gamma  support  train  test\n  0.01       75  0.692 0.867\n   0.1       49  0.942 0.933\n     1       49  0.950 0.925\n    10      113  0.975 0.917\n   100      120  1.000 0.867\nalways \'ride\': 0.867' },
    { id: 'ml14-e-scale', title: '忘了縮放，以及 n² 對', description: '公克與公里放在一起，縮放前後差多少；再算核 SVM 要比較多少對。', code: { Python: code`import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

rng = np.random.default_rng(1)
heavy = rng.random(400) < 0.5               # a heavy parcel or not
grams = rng.normal(900 + 300 * heavy, 250)  # weight in grams
km = rng.normal(4 + 2 * heavy, 1.5)         # distance in km
X = np.column_stack([grams, km])
X_train, X_test, y_train, y_test = train_test_split(
    X, heavy, test_size=0.5, random_state=0)

raw = SVC(kernel="rbf", gamma=1, tol=1e-8).fit(X_train, y_train)
scaled = make_pipeline(StandardScaler(), SVC(kernel="rbf", gamma=1, tol=1e-8))
scaled.fit(X_train, y_train)
print(f"raw:    test {raw.score(X_test, y_test):.3f}, "
      f"{raw.n_support_.sum()} support vectors")
print(f"scaled: test {scaled.score(X_test, y_test):.3f}, "
      f"{scaled[-1].n_support_.sum()} support vectors")

# a kernel SVM looks at every pair of training rows
for n in [1_000, 10_000, 100_000]:
    pairs = n * n
    print(f"{n:>7} rows: {pairs:>14,} pairs, "
          f"{pairs * 8 / 1e9:7.3f} GB as float64")` }, output: 'raw:    test 0.510, 200 support vectors\nscaled: test 0.820, 93 support vectors\n   1000 rows:      1,000,000 pairs,   0.008 GB as float64\n  10000 rows:    100,000,000 pairs,   0.800 GB as float64\n 100000 rows: 10,000,000,000 pairs,  80.000 GB as float64' },
  ],
  ml: {
    datasets: [homes, trial, walk],
    explorers: [
      {
        type: 'margin', id: 'ml14-x-street', title: '自己擺一條線', dataset: 'ml14-homes', views: ['street', 'table'],
        description: '拉兩個高度移動線，看街寬與離線最近的那一戶；最後打開最寬的街比較。',
        classification: river(), street: [3, 7.5],
      },
      {
        type: 'margin', id: 'ml14-x-support', title: 'SVM 找到的街', dataset: 'ml14-homes', views: ['boundary', 'penalties'],
        description: '27 戶訓練、不准進街（C ＝ 100）。看支援向量是哪幾戶，以及 ★ 的決策值。',
        classification: river(), point: { east: 5, north: 5 },
      },
      {
        type: 'margin', id: 'ml14-x-soft', title: '分不乾淨的客人', dataset: 'ml14-trial', views: ['boundary', 'penalties', 'table'],
        description: '來店次數與停留時間。改 C，看街寬、進到街裡的客人與 ★ 的答案怎麼變。',
        classification: readers(), point: { visits: 4, stay: 25 },
      },
      {
        type: 'margin', id: 'ml14-x-kernels', title: '走路還是騎車', dataset: 'ml14-walk', views: ['kernels', 'boundary'],
        description: '書店在正中間。先並排比較三種核，再到「決策邊界與街」調 RBF 的 γ。',
        classification: around(), kernels: { degree: 2, gamma: 1 }, point: { east: 0.5, north: 0.5 },
      },
    ],
    exercises: [
      {
        id: 'ml14-m-street', kind: 'table', title: '三條線的街寬',
        statement: '用「自己擺一條線」，把兩個高度依序設成下面三組，讀出每一條線的街寬；最後勾選「顯示最寬的街」，讀出它的寬度。',
        blanks: [
          { id: 'a', label: '高度 2 與 7', query: { of: 'street-width', dataset: 'ml14-homes', ...street, heights: [2, 7] }, answer: 0.5291, tolerance: 0.005 },
          { id: 'b', label: '高度 2.5 與 8', query: { of: 'street-width', dataset: 'ml14-homes', ...street, heights: [2.5, 8] }, answer: 0.3957, tolerance: 0.005 },
          { id: 'c', label: '高度 2 與 8', query: { of: 'street-width', dataset: 'ml14-homes', ...street, heights: [2, 8] }, answer: 0.4232, tolerance: 0.005 },
          { id: 'widest', label: '最寬的街', query: { of: 'widest-street', dataset: 'ml14-homes', ...street }, answer: 0.6456, tolerance: 0.005 },
        ],
        hints: ['圖下面那一行「所以街寬 ……」的粗體數字就是答案。', '左邊的高度是東 0.5 公里處，右邊是東 9.4 公里處。'],
        explanation: '三條線的街寬是 0.53、0.40、0.42，都比最寬的 0.65 窄。2 與 8 雖然比 2.5 與 8 斜一點，最近的點卻換成了另一戶。街寬只看最近的那一戶，其他房子離得再遠都不算。',
        mistakes: [
          { answer: { a: '0.26', b: '0.20', c: '0.21', widest: '0.32' }, why: '填成了最近那一戶到線的距離，那只是街寬的一半。' },
          { answer: { a: '0.53', b: '0.40', c: '0.42', widest: '0.70' }, why: '最寬的街填成了「SVM 找到的街」的 0.70，那是只用 27 戶訓練的結果。' },
        ],
      },
      {
        id: 'ml14-m-support', kind: 'table', title: '支援向量與決策值',
        statement: '用「SVM 找到的街」。先讀出 C ＝ 100 時有幾個支援向量；再把 C 改成 1，讀出支援向量的個數、第 1 列的 ξ，以及把 ★ 移到東 5、北 6 時的決策值 f。',
        blanks: [
          { id: 'hard', label: 'C ＝ 100：支援向量', query: { of: 'support-count', dataset: 'ml14-homes', classification: river() }, answer: 3 },
          { id: 'soft', label: 'C ＝ 1：支援向量', query: { of: 'support-count', dataset: 'ml14-homes', classification: river(1) }, answer: 6 },
          { id: 'slack', label: 'C ＝ 1：第 1 列的 ξ', query: { of: 'slack', dataset: 'ml14-homes', classification: river(1), row: 1 }, answer: 0.323, tolerance: 0.005 },
          { id: 'f', label: 'C ＝ 1：★ 在 (5, 6) 的 f', query: { of: 'svm-score', dataset: 'ml14-homes', classification: river(1), at: { east: 5, north: 6 } }, answer: 1.02, tolerance: 0.005 },
        ],
        hints: ['支援向量的表格有幾列，就有幾個。', 'ξ 在表格的最後一欄；f 在圖下面那一行。'],
        explanation: '兩個里明明分得開，C ＝ 1 仍然讓第 1、12、18、27 列進到街裡（第 1 列 ξ ＝ 0.32），換來比較寬的街：0.88，比 C ＝ 100 的 0.70 寬。支援向量也從 3 個變成 6 個。★ 在 (5, 6) 的 f ＝ 1.02，比 1 大一點，剛好在街外，判給山腳里。',
        mistakes: [
          { answer: { hard: '3', soft: '3', slack: '0', f: '1.13' }, why: '沒有改 C，四格都是 C ＝ 100 的答案。' },
          { answer: { hard: '3', soft: '2', slack: '0.32', f: '1.02' }, why: '只數了「在街邊」的兩列；進到街裡的列也是支援向量。' },
        ],
      },
      {
        id: 'ml14-m-soft', kind: 'table', title: 'C 越大，支援向量越少',
        statement: '用「分不乾淨的客人」的「C 與準確率」，讀出 C ＝ 0.1、1、100 時的支援向量個數；再回答：只看訓練集，準確率最高的是哪一個 C？只看測試集呢？（同分時取最小的 C。）',
        blanks: [
          { id: 'small', label: 'C ＝ 0.1：支援向量', query: { of: 'support-count', dataset: 'ml14-trial', classification: readers(0.1) }, answer: 25 },
          { id: 'one', label: 'C ＝ 1：支援向量', query: { of: 'support-count', dataset: 'ml14-trial', classification: readers(1) }, answer: 14 },
          { id: 'big', label: 'C ＝ 100：支援向量', query: { of: 'support-count', dataset: 'ml14-trial', classification: readers(100) }, answer: 8 },
          { id: 'train', label: '訓練集最高的 C', query: { of: 'best-penalty', dataset: 'ml14-trial', classification: readers(), part: 'train' }, answer: 100 },
          { id: 'test', label: '測試集最高的 C', query: { of: 'best-penalty', dataset: 'ml14-trial', classification: readers(), part: 'test' }, answer: 1 },
        ],
        hints: ['表格的每一列是一個 C，支援向量在倒數第二欄。', 'C ＝ 1、10、100 的測試集一樣高。'],
        explanation: 'C 從 0.1 到 100，支援向量從 25 個減到 8 個：進街越貴，願意進街的客人越少。訓練集一路升到 C ＝ 100 的 95.92%，測試集卻從 C ＝ 1 起就停在 90.48%。只看訓練集，永遠會挑最大的 C；挑 C 要看沒參加訓練的資料，而且應該是驗證集，不是測試集。',
        mistakes: [
          { answer: { small: '25', one: '14', big: '8', train: '100', test: '100' }, why: '同分時取了最大的 C。' },
          { answer: { small: '8', one: '14', big: '25', train: '100', test: '1' }, why: '順序反了：C 越小，進街越便宜，支援向量越多。' },
        ],
      },
      {
        id: 'ml14-m-kernel', kind: 'table', title: '四種設定的測試集',
        statement: '用「走路還是騎車」。在「三種核」讀出線性、二次多項式、RBF（γ ＝ 1）的測試集準確率；再到「決策邊界與街」，選 RBF、把 γ 改成 10，讀出測試集準確率與支援向量的個數。C 都是 1。',
        blanks: [
          { id: 'line', label: '線性：測試集', query: { of: 'class-score', dataset: 'ml14-walk', classification: around({ type: 'linear' }), part: 'test', metric: 'accuracy' }, answer: 0.8095, tolerance: 0.005 },
          { id: 'poly', label: '二次多項式：測試集', query: { of: 'class-score', dataset: 'ml14-walk', classification: around({ type: 'poly', degree: 2 }), part: 'test', metric: 'accuracy' }, answer: 0.9524, tolerance: 0.005 },
          { id: 'rbf', label: 'RBF，γ ＝ 1：測試集', query: { of: 'class-score', dataset: 'ml14-walk', classification: around(), part: 'test', metric: 'accuracy' }, answer: 0.9048, tolerance: 0.005 },
          { id: 'sharp', label: 'RBF，γ ＝ 10：測試集', query: { of: 'class-score', dataset: 'ml14-walk', classification: around({ type: 'rbf', gamma: 10 }), part: 'test', metric: 'accuracy' }, answer: 0.8095, tolerance: 0.005 },
          { id: 'many', label: 'RBF，γ ＝ 10：支援向量', query: { of: 'support-count', dataset: 'ml14-walk', classification: around({ type: 'rbf', gamma: 10 }) }, answer: 45 },
        ],
        hints: ['準確率可以填 0.8095，也可以填 80.95%。', '每個小圖下面那一行，依序是訓練集與測試集。'],
        explanation: '線性核把每個人都判成騎車，測試集 80.95% 只是因為 21 位裡有 17 位騎車。二次多項式 95.24%、RBF 90.48%，都畫出了圈住書店的區域。γ ＝ 10 時，49 位訓練的讀者有 45 位是支援向量，邊界繞著每一個點打轉，測試集掉回 80.95%，和什麼都沒學的線性核一樣。',
        mistakes: [
          { answer: { line: '0.7755', poly: '0.9388', rbf: '0.9388', sharp: '0.9796', many: '45' }, why: '讀成了訓練集的準確率。' },
          { answer: { line: '0.8095', poly: '0.9524', rbf: '0.9048', sharp: '0.8095', many: '24' }, why: '支援向量讀成了 γ ＝ 1 的個數。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml14-x-slack', title: '這條線的街，誰進來了？',
      statement: '給你一條線 w₁ × 東 ＋ w₂ × 北 ＋ b 的三個數，以及一些人家，算出每一戶的決策值 f 與鬆弛量 ξ ＝ max(0, 1 − y · f)：山腳里（`hill`）的 y 是 1，漁港里（`fish`）是 −1。這裡的「街」是 SVM 的定義：−1 < f < 1 的帶子，寬 2 ÷ |w|。不需要 scikit-learn。',
      inputFormat: '第一行是 w₁、w₂、b，以空白分隔。接下來是 CSV，欄名是 `east,north,side`，`side` 是 `fish` 或 `hill`。',
      outputFormat: '每一戶印一行：列號（從 1 開始）、`f=` 與決策值、`slack=` 與 ξ，都印到小數第二位，以空白分隔。最後一行：如果每一戶的 ξ 都是 0，印 `street` 與街寬（小數第三位）；否則印 `inside 幾戶, slack ξ 的總和`（小數第二位）。w₁、w₂ 都是 0 時，只印 `w must not be zero`。',
      constraints: ['1 到 100 戶，座標與 w、b 都是有限的小數', 'ξ 小於 10⁻⁹ 時當作 0：剛好在街邊（y · f ＝ 1）的人家不算進街，浮點數的誤差也不算'],
      samples: [{ kind: 'normal', input: '1 -2 4\neast,north,side\n1,4,fish\n2,1,hill\n4,3,fish\n3,1,hill\n5,2,hill\n', output: '1 f=-3.00 slack=0.00\n2 f=4.00 slack=0.00\n3 f=2.00 slack=3.00\n4 f=5.00 slack=0.00\n5 f=5.00 slack=0.00\ninside 1, slack 3.00', note: '第 3 戶是漁港里，f 卻是正的：跑到錯的那一邊，ξ ＝ 1 − (−1) × 2 ＝ 3' }],
      tests: [
        { kind: 'normal', input: '-1 4 -9\neast,north,side\n1,1,fish\n3,1,fish\n5,2,fish\n6,3,fish\n2,2,fish\n1,4,hill\n2,5,hill\n4,4,hill\n6,6,hill\n3,5,hill\n', output: '1 f=-6.00 slack=0.00\n2 f=-8.00 slack=0.00\n3 f=-6.00 slack=0.00\n4 f=-3.00 slack=0.00\n5 f=-3.00 slack=0.00\n6 f=6.00 slack=0.00\n7 f=9.00 slack=0.00\n8 f=3.00 slack=0.00\n9 f=9.00 slack=0.00\n10 f=8.00 slack=0.00\nstreet 0.485', note: '和 SVC 找到的是同一條線，但 w 大了 3 倍，−1 < f < 1 的帶子只剩三分之一寬' },
        { kind: 'normal', input: '-1 3 -6\neast,north,side\n1,1,fish\n3,1,fish\n5,2,fish\n6,3,fish\n2,2,fish\n1,4,hill\n2,5,hill\n4,4,hill\n6,6,hill\n3,5,hill\n', output: '1 f=-4.00 slack=0.00\n2 f=-6.00 slack=0.00\n3 f=-5.00 slack=0.00\n4 f=-3.00 slack=0.00\n5 f=-2.00 slack=0.00\n6 f=5.00 slack=0.00\n7 f=7.00 slack=0.00\n8 f=2.00 slack=0.00\n9 f=6.00 slack=0.00\n10 f=6.00 slack=0.00\nstreet 0.632', note: '範例 1 的第四條線' },
        { kind: 'edge', input: '0 1 -3\neast,north,side\n1,4,hill\n2,2,fish\n5,6,hill\n4,1,fish\n', output: '1 f=1.00 slack=0.00\n2 f=-1.00 slack=0.00\n3 f=3.00 slack=0.00\n4 f=-2.00 slack=0.00\nstreet 2.000', note: '前兩戶剛好在街邊，不算進街' },
        { kind: 'edge', input: '0.5 -0.25 0\neast,north,side\n2,1,fish\n1,3,hill\n4,2,fish\n0,1,hill\n', output: '1 f=0.75 slack=1.75\n2 f=-0.25 slack=1.25\n3 f=1.50 slack=2.50\n4 f=-0.25 slack=1.25\ninside 4, slack 6.75', note: '這條線把兩邊弄反了，每一戶都在錯的那一邊' },
        { kind: 'error', input: '0 0 1\neast,north,side\n1,1,fish\n', output: 'w must not be zero', note: 'w 是零向量，不是一條線' },
      ],
      errorPolicy: '題目保證 CSV 沒有缺值、`side` 只有 `fish` 和 `hill`；只需要處理 w 是零向量的情形。',
      hints: [
        '`np.where(table["side"] == "hill", 1, -1)` 一次做出所有的 y。',
        '`X @ w + b` 一次算出每一戶的 f；`np.maximum(0, 1 - y * f)` 就是每一戶的 ξ。',
        '判斷有沒有人進街，用 `slack > 1e-9`，不要用 `slack > 0`。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd

w1, w2, b = map(float, sys.stdin.readline().split())
table = pd.read_csv(sys.stdin)
w = np.array([w1, w2])

if w @ w == 0:
    print("w must not be zero")
else:
    X = table[["east", "north"]].to_numpy(dtype=float)
    y = np.where(table["side"] == "hill", 1, -1)
    f = X @ w + b
    slack = np.maximum(0, 1 - y * f)          # 0：在街外或剛好在街邊
    for row, (fi, si) in enumerate(zip(f, slack), start=1):
        print(f"{row} f={fi:.2f} slack={si:.2f}")
    inside = slack > 1e-9                     # 浮點數的誤差，不算進街裡
    if inside.any():
        print(f"inside {inside.sum()}, slack {slack.sum():.2f}")
    else:
        print(f"street {2 / np.sqrt(w @ w):.3f}")` },
      judge: 'none',
    },
    {
      id: 'ml14-x-kernel', title: '算出核矩陣',
      statement: 'SVM 訓練時只需要「每兩點有多像」。讀入一種核與幾個點，印出核矩陣：第 i 列第 j 行是第 i 點與第 j 點的核函數值。線性核是 a · b；多項式核是 (a · b ＋ 1)ᵈ；RBF 核是 exp(−γ |a − b|²)。不需要 scikit-learn。',
      inputFormat: '第一行是核：`linear`，或 `poly` 與次數 d，或 `rbf` 與 γ，以空白分隔。接下來每一行是一個點的座標，以空白分隔。',
      outputFormat: '核矩陣的每一列印一行，數值印到小數第三位，以空白分隔。次數小於 1 時只印 `degree must be at least 1`；γ 不是正數時只印 `gamma must be positive`；其他的核只印 `unknown kernel 名稱`。',
      constraints: ['1 到 50 個點，每個點的座標個數相同', '多項式的次數是整數'],
      samples: [{ kind: 'normal', input: 'rbf 0.5\n0 0\n1 0\n0 2\n', output: '1.000 0.607 0.135\n0.607 1.000 0.082\n0.135 0.082 1.000', note: '對角線都是 1：每個點和自己最像；離得越遠越接近 0' }],
      tests: [
        { kind: 'normal', input: 'poly 2\n1 2\n3 1\n-1 1\n', output: '36.000 36.000 4.000\n36.000 121.000 1.000\n4.000 1.000 9.000', note: '(1, 2) · (3, 1) ＝ 5，(5 ＋ 1)² ＝ 36' },
        { kind: 'normal', input: 'linear\n1 2\n3 1\n-1 1\n', output: '5.000 5.000 1.000\n5.000 10.000 -2.000\n1.000 -2.000 2.000', note: '同樣三點的內積，可以是負的' },
        { kind: 'edge', input: 'rbf 100\n0 0\n1 1\n0.1 0\n', output: '1.000 0.000 0.368\n0.000 1.000 0.000\n0.368 0.000 1.000', note: 'γ 很大時，只有靠得非常近的點才有一點像' },
        { kind: 'edge', input: 'poly 3\n2 1\n', output: '216.000', note: '只有一個點：(5 ＋ 1)³' },
        { kind: 'error', input: 'poly 0\n1 1\n2 2\n', output: 'degree must be at least 1', note: '次數 0 的多項式每兩點都是 1，沒有意義' },
        { kind: 'error', input: 'rbf -1\n1 1\n', output: 'gamma must be positive', note: 'γ 是負的，離得越遠反而越像' },
        { kind: 'error', input: 'sigmoid 1\n1 1\n', output: 'unknown kernel sigmoid', note: '這一題只有三種核' },
      ],
      errorPolicy: '核的名稱、次數與 γ 照輸出格式處理；題目保證點的座標都是數字。',
      hints: [
        '把點排成矩陣 X（每一列一個點），`X @ X.T` 一次算出每兩點的內積。',
        '`X[:, None, :] - X[None, :, :]` 是每兩點的差，形狀是 (n, n, 座標個數)；平方後沿最後一軸加起來，就是距離的平方。',
        '`line.split()` 沒有東西的空行要跳過。',
      ],
      solution: { Python: code`import sys
import numpy as np

name, *settings = sys.stdin.readline().split()
X = np.array([[float(v) for v in line.split()]
              for line in sys.stdin if line.strip()])

def show(K):
    for row in K:
        print(" ".join(f"{v:.3f}" for v in row))

if name == "linear":
    show(X @ X.T)                             # 每兩點的內積
elif name == "poly":
    degree = int(settings[0])
    if degree < 1:
        print("degree must be at least 1")
    else:
        show((X @ X.T + 1) ** degree)
elif name == "rbf":
    gamma = float(settings[0])
    if gamma <= 0:
        print("gamma must be positive")
    else:
        diff = X[:, None, :] - X[None, :, :]  # 每兩點的差
        show(np.exp(-gamma * (diff ** 2).sum(axis=2)))
else:
    print(f"unknown kernel {name}")` },
      judge: 'none',
    },
    {
      id: 'ml14-x-tune', title: '用驗證集選 C',
      statement: '讀入一種核與幾個候選的 C，對每個 C 訓練 `make_pipeline(StandardScaler(), SVC(kernel=核, C=C, tol=1e-8))`（其他參數用預設值；`tol` 見「找最寬的街」一節），用驗證集的準確率選一個 C，最後報告測試集答對幾列。',
      inputFormat: '第一行是核的名稱。第二行是候選的 C，以空白分隔，不一定照大小。接下來是 CSV：第一欄 `part` 是 `train`、`valid` 或 `test`，最後一欄 `label` 是類別，中間的欄位都是數值特徵。',
      outputFormat: '把 C 由小到大各印一行：`C=` 與 C（用 `:g` 的格式）、`valid` 與驗證集準確率（小數第三位）、`support` 與支援向量的個數。接著印 `best C=` 與選出的 C（同分取最小的），再印 `test 答對數/測試列數`。核不是 `linear` 或 `rbf` 時只印 `unknown kernel 名稱`；沒有驗證資料時只印 `no validation rows`。',
      constraints: ['訓練資料至少有兩種類別，測試資料至少 1 列，沒有缺值', '1 到 8 個候選的 C，都是正數'],
      samples: [{ kind: 'normal', input: 'linear\n10 0.01 1 0.1\npart,visits,stay,label\ntrain,4.3,21,no\ntrain,4.4,22,no\ntrain,3.9,21,no\ntrain,6,35,yes\ntrain,5.7,26,yes\ntrain,6.1,27,yes\ntrain,5.6,30,yes\ntrain,8.1,39,yes\ntrain,0,16,no\ntrain,6.3,32,yes\ntrain,4.2,27,yes\ntrain,4,24,no\ntrain,0.4,20,no\ntrain,1,12,no\ntrain,4.5,29,yes\ntrain,3.1,13,no\ntrain,4.4,21,no\ntrain,7.2,25,yes\ntrain,4.3,38,yes\ntrain,1,15,no\ntrain,6.4,21,yes\ntrain,3.3,14,no\ntrain,4.2,3,no\ntrain,8,27,yes\nvalid,7.2,32,yes\nvalid,2.4,5,no\nvalid,2.3,25,no\nvalid,0.4,7,no\nvalid,7.1,24,yes\nvalid,6.7,34,yes\nvalid,6.4,29,yes\nvalid,7.7,10,yes\ntest,3.1,5,no\ntest,2,26,no\ntest,4.1,29,no\ntest,1.6,4,no\ntest,5.8,24,yes\ntest,5.7,38,yes\ntest,6,24,yes\ntest,1.3,24,no\n', output: 'C=0.01 valid 0.875 support 24\nC=0.1 valid 1.000 support 14\nC=1 valid 0.875 support 8\nC=10 valid 0.875 support 4\nbest C=0.1\ntest 7/8', note: '試讀客人的來店次數與停留分鐘；C 越大，支援向量越少' }],
      tests: [
        { kind: 'normal', input: 'rbf\n0.1 1 10 100\npart,east,north,label\ntrain,-1.4,-1.2,no\ntrain,-2.4,0.6,no\ntrain,-1.9,-2.7,no\ntrain,0.9,0.4,yes\ntrain,-0.4,1,yes\ntrain,0.8,2.8,no\ntrain,-0.7,-1.9,no\ntrain,0.1,2.3,no\ntrain,-1.1,2.5,no\ntrain,1.2,-2.4,no\ntrain,-1.8,2.3,no\ntrain,2.1,0.9,no\ntrain,0.1,0.6,yes\ntrain,-0.4,2.4,no\ntrain,2,0,no\ntrain,-1,0.1,yes\ntrain,-2.4,-2.8,no\ntrain,-0.3,2.4,no\ntrain,-0.7,2.8,no\ntrain,1.6,-0.6,no\ntrain,-2,-1.9,no\ntrain,-2.9,2,no\ntrain,-0.3,-0.1,yes\ntrain,0,2.6,no\ntrain,0.4,0.7,yes\ntrain,2.8,-1.6,no\ntrain,0.3,-2.7,no\ntrain,2.6,1.7,no\ntrain,-1.2,-2.9,no\ntrain,-2.3,-2.7,no\nvalid,-0.3,-1.1,yes\nvalid,-0.7,-0.8,yes\nvalid,-3,-2.1,no\nvalid,-0.4,-1.2,no\nvalid,-1.3,2.5,no\nvalid,-2.6,-1.7,no\nvalid,1.6,-2.6,no\nvalid,-0.3,1,yes\nvalid,2.2,1.8,no\nvalid,2.9,0.7,no\ntest,-1.5,0.7,no\ntest,-0.3,1.8,yes\ntest,0.3,1.8,no\ntest,2.8,0.6,no\ntest,-2.7,2.3,no\ntest,1.3,-1.8,no\ntest,-1.3,-2.4,no\ntest,2.4,1,no\ntest,-1.5,-0.2,yes\ntest,-2.3,2.8,no\n', output: 'C=0.1 valid 0.700 support 14\nC=1 valid 1.000 support 14\nC=10 valid 0.900 support 7\nC=100 valid 0.900 support 7\nbest C=1\ntest 8/10', note: '走路與騎車的圓環資料，RBF 核' },
        { kind: 'edge', input: 'linear\n10 3 1\npart,visits,stay,label\ntrain,4.3,21,no\ntrain,4.4,22,no\ntrain,3.9,21,no\ntrain,6,35,yes\ntrain,5.7,26,yes\ntrain,6.1,27,yes\ntrain,5.6,30,yes\ntrain,8.1,39,yes\ntrain,0,16,no\ntrain,6.3,32,yes\ntrain,4.2,27,yes\ntrain,4,24,no\ntrain,0.4,20,no\ntrain,1,12,no\ntrain,4.5,29,yes\ntrain,3.1,13,no\ntrain,4.4,21,no\ntrain,7.2,25,yes\ntrain,4.3,38,yes\ntrain,1,15,no\ntrain,6.4,21,yes\ntrain,3.3,14,no\ntrain,4.2,3,no\ntrain,8,27,yes\nvalid,7.2,32,yes\nvalid,2.4,5,no\nvalid,2.3,25,no\nvalid,0.4,7,no\nvalid,7.1,24,yes\nvalid,6.7,34,yes\nvalid,6.4,29,yes\nvalid,7.7,10,yes\ntest,3.1,5,no\ntest,2,26,no\ntest,4.1,29,no\ntest,1.6,4,no\ntest,5.8,24,yes\ntest,5.7,38,yes\ntest,6,24,yes\ntest,1.3,24,no\n', output: 'C=1 valid 0.875 support 8\nC=3 valid 0.875 support 6\nC=10 valid 0.875 support 4\nbest C=1\ntest 7/8', note: '範例的資料、三個 C：驗證集同分，取最小的 1' },
        { kind: 'edge', input: 'linear\n1 10\npart,visits,stay,label\ntrain,2,15,no\ntrain,7,33,yes\ntrain,3,12,no\ntrain,6,40,yes\ntest,6,28,yes\n', output: 'no validation rows', note: '沒有驗證資料，就不能選 C' },
        { kind: 'error', input: 'poly\n1\npart,visits,stay,label\ntrain,2,15,no\ntrain,7,33,yes\nvalid,3,20,no\ntest,6,28,yes\n', output: 'unknown kernel poly', note: '這一題只接受 linear 與 rbf' },
      ],
      errorPolicy: '核的名稱不對、沒有驗證資料時，照輸出格式印出訊息；其他情形題目保證資料完整。',
      hints: [
        '`table[table["part"] == "valid"]` 取出驗證資料；特徵欄是 `table.columns[1:-1]`。',
        'pipeline 的最後一步是 `model[-1]`，支援向量的個數是 `model[-1].n_support_.sum()`。',
        '由小到大試，分數「嚴格大於」目前最好的才換，同分就會留下比較小的 C。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

kernel = sys.stdin.readline().strip()
choices = sorted(map(float, sys.stdin.readline().split()))
table = pd.read_csv(sys.stdin)
parts = {p: table[table["part"] == p] for p in ["train", "valid", "test"]}
columns = table.columns[1:-1]

if kernel not in ("linear", "rbf"):
    print(f"unknown kernel {kernel}")
elif len(parts["valid"]) == 0:
    print("no validation rows")
else:
    best, best_score = None, -1
    for C in choices:
        model = make_pipeline(StandardScaler(), SVC(kernel=kernel, C=C, tol=1e-8))
        model.fit(parts["train"][columns], parts["train"]["label"])
        score = model.score(parts["valid"][columns], parts["valid"]["label"])
        support = model[-1].n_support_.sum()
        print(f"C={C:g} valid {score:.3f} support {support}")
        if score > best_score:                # 同分不換，留下比較小的 C
            best, best_score = (C, model), score
    C, model = best
    test = parts["test"]
    right = (model.predict(test[columns]) == test["label"]).sum()
    print(f"best C={C:g}")
    print(f"test {right}/{len(test)}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml14-q-support', prompt: 'SVM 的支援向量是哪些訓練列？',
      options: ['離決策邊界最遠的那些列', '正好在街邊、進到街裡，或跑到錯邊的那些列', '每一類隨機挑出來的代表', '訓練時答錯的那些列'],
      answer: 1, explanation: '支援向量是 y · f ≤ 1 的列：剛好在街邊的，加上軟間隔准許進到街裡或越界的。離邊界遠的列對答案沒有影響；答錯的列一定是支援向量，但支援向量不只答錯的。',
    },
    {
      id: 'ml14-q-remove', prompt: '用硬間隔訓練好一個線性 SVM。刪掉一筆不是支援向量的訓練列，再重新訓練一次，會怎樣？',
      options: ['邊界完全不變', '邊界會往被刪的那一列移動', '街會變窄', '要看刪的是哪一類'],
      answer: 0, explanation: '街只由支援向量撐住，其他列都在街外、y · f > 1，它們的條件本來就沒有「用上」。刪掉一筆，最寬的街還是同一條。這和邏輯斯迴歸不同：那裡每一列都會拉一下邊界。',
    },
    {
      id: 'ml14-q-slack', prompt: '一筆訓練列的 y · f ＝ 0.4，它的鬆弛量 ξ 是多少？在哪裡？',
      options: ['0，在街外', '0.4，在錯的那一邊', '0.6，在街裡，但還在對的一邊', '1.4，在錯的那一邊'],
      answer: 2, explanation: 'ξ ＝ max(0, 1 − 0.4) ＝ 0.6。y · f 是正的，代表在對的一邊，答對了；但小於 1，代表進到了街裡。y · f 是負的時候 ξ 才會大於 1，也就是答錯。',
    },
    {
      id: 'ml14-q-c', prompt: '一個 RBF SVM 的訓練準確率 100%，驗證準確率只有 70%，支援向量差不多是每一列。下一步最合理的是？',
      options: ['把 C 調得更大', '把 C 或 γ 調小', '把 γ 調大', '改成 `probability=True`'],
      answer: 1, explanation: '訓練很好、驗證很差是過擬合。C 小一點，准許更多列進街，邊界比較平滑；γ 小一點，每個支援向量照得比較廣，不再繞著每一個點打轉。調大只會更過擬合；`probability=True` 只是另外算機率，不會改變邊界。',
    },
    {
      id: 'ml14-q-ring', prompt: '走路來的讀者都住在書店附近的一個圓裡。線性 SVM 的測試準確率 81%，正好等於騎車的人佔的比例。最可能的原因是？',
      options: ['C 太小', '沒有標準化', '直線切不出圓，它把每個人都判成騎車', '測試集太大'],
      answer: 2, explanation: '任何一條直線都會把圓的兩邊和外圈混在一起，最划算的做法是全部判成人數多的那一類，準確率就等於那一類的比例。要先和「一律猜最多的那一類」比較，才看得出模型有沒有學到東西。改用多項式或 RBF 核，或自己加一個「距離的平方」的特徵。',
    },
    {
      id: 'ml14-q-gamma', prompt: 'RBF 核的 γ 從 1 調到 100，最可能發生什麼事？',
      options: ['邊界變成一條直線', '每個點的影響範圍變小，邊界繞著訓練點打轉，容易過擬合', '支援向量變少，模型變簡單', '和 C 一樣，γ 只影響街寬'],
      answer: 1, explanation: 'exp(−γ|a − b|²) 在 γ 很大時，只要兩點稍微分開就幾乎是 0，每個訓練點只管自己腳下的一小塊。訓練集可以全對，新資料卻落在每一塊之外。支援向量通常會變多，不是變少；γ 很小時邊界才會接近直線。',
    },
    {
      id: 'ml14-q-scale', prompt: '包裹的重量以公克計（大約 900 到 1200），距離以公里計（大約 4 到 6），直接丟進 `SVC()`。會發生什麼事？',
      code: { language: 'Python', text: 'model = SVC(kernel="rbf").fit(X_train, y_train)' },
      options: ['沒有影響，SVC 會自己調整', '距離幾乎沒有作用，兩點有多像幾乎只看重量', '重量會被忽略，因為數字太大', '模型會訓練不出來'],
      answer: 1, explanation: '核函數算的是兩點的距離，重量差 300 公克，距離只差 2 公里，距離的那一項幾乎可以不算。`SVC` 不會自己縮放，所以前面要放 `StandardScaler`，而且放在 pipeline 裡，只用訓練資料算平均與標準差。',
    },
    {
      id: 'ml14-q-big', prompt: '一份有 200 萬列的點擊紀錄要分類，有人建議用 RBF 核的 `SVC`。最好的回應是？',
      options: ['好，SVM 的資料越多越準', '核 SVM 要比較每兩列，200 萬列有 4 兆對，太慢也太大；改用 `LinearSVC`、`SGDClassifier` 或樹的模型', '把 C 調小就會變快', '先把 γ 設成 0，就不用算配對了'],
      answer: 1, explanation: 'n 列就有 n² 對，200 萬列是 4 × 10¹² 對，記憶體與時間都撐不住。線性核可以用不算配對的 `LinearSVC` 或 `SGDClassifier`；非線性的問題常改用森林或 boosting。調 C 不會改變要比較的對數；γ ＝ 0 時每兩點都一樣像，模型什麼都學不到。',
    },
    {
      id: 'ml14-q-proba', prompt: '同事想知道 SVM 對每一位客人「辦會員的機率」，該怎麼建議？',
      options: ['決策值 f 就是機率', '用 `SVC(probability=True)` 最準', 'SVM 只給決策值；需要機率，改用邏輯斯迴歸，或接受 `probability=True` 另外估計、又慢又可能和 predict 不一致', '把 f 除以 2 就是機率'],
      answer: 2, explanation: 'f 是離邊界的遠近（以 1 ÷ |w| 為單位），不在 0 到 1 之間，也不是機率。`probability=True` 會再做一次交叉驗證來擬合一條曲線，很慢，而且算出的機率偶爾和 `predict` 的答案相反。需要好的機率，ML09 的邏輯斯迴歸比較合適。',
    },
  ],
};
