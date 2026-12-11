import type { LessonContent } from '../schema';
import type { Cell } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML02 NumPy 與 pandas 資料處理 (python-code + ml-explorer, science environment). One made-up sales record of 港邊書店:
 * four days × three kinds of books, twelve rows, `visitors` missing in rows 5 and 12. The explorers show exactly the CSV
 * that the pandas examples read (the second one with the computed `amount`), and the NumPy examples use its `qty` as a
 * 4 × 3 array, so the learner meets the same numbers three times. The kids mean of `visitors` is 21.33 with the gap
 * skipped and 16 with the gap filled by 0, which changes the ranking against novel (18).
 * Nothing is timed: the efficiency section counts calls and bytes.
 */
const SALES: Cell[][] = [
  ['Thu', 'novel', 360, 5, 14], ['Thu', 'kids', 280, 3, 8], ['Thu', 'travel', 420, 2, 5],
  ['Fri', 'novel', 360, 6, 16], ['Fri', 'kids', 280, 4, null], ['Fri', 'travel', 420, 1, 4],
  ['Sat', 'novel', 360, 9, 22], ['Sat', 'kids', 280, 12, 30], ['Sat', 'travel', 420, 4, 10],
  ['Sun', 'novel', 360, 8, 20], ['Sun', 'kids', 280, 10, 26], ['Sun', 'travel', 420, 6, null],
];

export const ML02: LessonContent = {
  lessonId: 'ML02',
  motivation: '機器學習的第一步不是模型，而是把資料放進程式裡算對。「港邊書店」留下一份四天的銷售紀錄，店長問：哪一種書賺最多？週末賣了幾本？哪些格子忘了填？用迴圈一格一格算也做得到，但程式長、容易寫錯，資料一多就慢。Python 的資料工作幾乎都靠兩個套件：NumPy 把同型別的數字放進陣列，一個運算式就算完整欄；pandas 在它上面加上欄名與列標籤，讀 CSV、篩選、分組都只要一行。本課用同一份紀錄走一遍，先用陣列算，再用資料表算，最後說明為什麼這樣寫比較省。scikit-learn 等機器學習套件收的就是這兩種資料。',
  sections: [
    {
      id: 'ml02-array', title: 'ndarray 與向量化：一次算一整排',
      blocks: [
        { type: 'p', text: '先認識資料。下面的探索器是港邊書店四天的銷售紀錄，一列是「某一天、某一種書」：`day` 是星期，`kind` 是種類（`novel` 小說、`kids` 童書、`travel` 旅遊書），`price` 是單價，`qty` 是賣出的本數，`visitors` 是在那一櫃前停下來的人數。欄名與值用英文，因為後面的程式讀的是同一份資料。按「顯示全部 12 列」看完整張表。' },
        { type: 'example', id: 'ml02-sales' },
        { type: 'p', text: '星期四三種書的單價是 360、280、420 元，賣出 5、3、2 本。要算三個營業額，用串列（list）就得寫迴圈，一次算一個。NumPy 的核心是 ndarray（n-dimensional array，多維陣列），慣例以 `import numpy as np` 匯入；`np.array(串列)` 建立陣列之後，`price * qty` 會把對應位置的數字兩兩相乘，得到一個新陣列。對整個陣列寫一次運算、不寫迴圈，稱為向量化（vectorization）。' },
        { type: 'example', id: 'ml02-e-array' },
        { type: 'p', text: '前兩行是最容易混淆的地方：串列乘 2 是「重複兩次」，變成六個元素；陣列乘 2 是「每一格乘 2」。接下來的兩行證明向量化和迴圈的結果相同，而 `.sum()` 直接給出總和 3,480 元。' },
        { type: 'table', head: ['', 'Python list', 'ndarray'], rows: [
          ['元素型別', '每一格可以不同', '全部相同，記在 `dtype`'],
          ['`x * 2`', '把串列重複兩次', '每一格乘 2'],
          ['`x + y`', '把兩個串列接起來', '對應位置相加'],
          ['形狀', '只有長度 `len(x)`', '`shape`，例如 `(3,)`、`(4, 3)`'],
          ['增加元素', '`append` 很方便', '大小固定，要增加就得建立新陣列'],
        ] },
        { type: 'p', text: '`dtype` 是元素的型別，例如 `int64`（64 位元整數）、`float64`（小數）、`bool`。整個陣列只有一種：`np.array([360, 279.5])` 裡只要有一個小數，360 也會變成 360.0。`shape` 是形狀：`(3,)` 表示一維、三個元素，逗號是 Python 一個元素的 tuple 的寫法。除了從串列建立，也可以用 `np.arange(起點, 終點, 間隔)` 產生等差數列（不含終點）、用 `np.zeros(個數)` 產生全部是 0 的陣列。' },
        { type: 'callout', tone: 'warning', title: '把小數放進整數陣列，小數會不見', text: '`dtype` 在建立時就決定了。`x = np.array([1, 2])` 是整數陣列，之後寫 `x[0] = 3.9`，存進去的是 3，沒有錯誤訊息。之後要放小數，就在建立時寫 `np.array([1, 2], dtype=float)`。' },
      ],
    },
    {
      id: 'ml02-slice', title: '切片、布林索引與 axis：取出要的部分',
      blocks: [
        { type: 'p', text: '把 12 列的 `qty` 排成「4 天 × 3 種書」，就是一個二維陣列，形狀是 `(4, 3)`：第 0 軸（axis 0）是列，一列一天；第 1 軸（axis 1）是欄，一欄一種書。F12 的二維陣列要寫 `qty[2][1]`，NumPy 用一個逗號就好：`qty[2, 1]` 是星期六的童書，12 本。編號一樣從 0 開始。' },
        { type: 'table', head: ['寫法', '意思', '結果'], rows: [
          ['`qty[2]`', '第 2 列（星期六）', '`[9, 12, 4]`'],
          ['`qty[:, 1]`', '所有列的第 1 欄（童書）', '`[3, 4, 12, 10]`'],
          ['`qty[2:, :2]`', '第 2 列以後、前兩欄', '`[[9, 12], [8, 10]]`'],
          ['`qty >= 8`', '每一格比一次，得到同形狀的 True／False', '4 個 True'],
          ['`qty[qty >= 8]`', '只留下 True 的格子', '`[9, 12, 8, 10]`'],
        ] },
        { type: 'p', text: '最後兩種寫法合起來就是布林索引（boolean indexing）：先用條件做出一個全是 True／False 的遮罩（mask），再用遮罩挑出元素，不必寫 `if`。因為 True 當成 1、False 當成 0，`(qty >= 8).sum()` 就是「有幾格至少 8 本」。' },
        { type: 'example', id: 'ml02-e-slice' },
        { type: 'p', text: '`axis` 說的是「沿著哪一軸加起來」，也就是哪一軸會消失。`qty.sum(axis=0)` 把 4 天疊起來加，剩下 3 種書各一個數：28、29、13；`qty.sum(axis=1)` 把一天裡的 3 種書加起來，剩下 4 天各一個數：10、11、25、24。記不住時看形狀：`(4, 3)` 消掉第 0 軸剩 `(3,)`，消掉第 1 軸剩 `(4,)`。' },
        { type: 'callout', tone: 'warning', title: '切片是 view：改了切片，原來的陣列也跟著變', text: '串列的切片會複製一份，ndarray 的切片不會。範例的 `weekend = qty[2:]` 只是看著同一塊記憶體的另一扇窗，這叫 view；執行 `weekend[0, 0] = 99` 之後，`qty[2, 0]` 也變成 99，原始紀錄就被改壞了。這樣設計是為了不複製大量資料。要安全地修改，寫 `weekend = qty[2:].copy()`。布林索引相反，它挑出的格子不一定相連，所以一律複製成新陣列（copy），改它不會影響原來的陣列。' },
      ],
    },
    {
      id: 'ml02-broadcast', title: '廣播：形狀不同也能一起算',
      blocks: [
        { type: 'p', text: '要算每一格的營業額，`qty` 是 `(4, 3)`，單價 `price` 只有三個數，形狀是 `(3,)`。不必把單價抄成四列：NumPy 會自動把它沿著「天」的方向重複使用，像是每一天都有同一張價目表，這叫廣播（broadcasting）。' },
        { type: 'p', text: '廣播有固定的規則。把兩個形狀靠右對齊，由右往左一軸一軸比，每一軸都要符合其中一種：兩個數字相同；其中一個是 1；其中一個沒有這一軸（當成 1）。1 的那一邊會被重複成另一邊的大小。只要有一軸不符合，就出現 ValueError。' },
        { type: 'table', head: ['左邊的形狀', '右邊的形狀', '靠右對齊後比較', '結果'], rows: [
          ['`(4, 3)`', '單一數字', '沒有任何軸，全部當成 1', '`(4, 3)`'],
          ['`(4, 3)`', '`(3,)`', '3 對 3；4 對「沒有」', '`(4, 3)`'],
          ['`(4, 3)`', '`(4, 1)`', '3 對 1；4 對 4', '`(4, 3)`'],
          ['`(4, 1)`', '`(3,)`', '1 對 3；4 對「沒有」', '`(4, 3)`'],
          ['`(4, 3)`', '`(4,)`', '3 對 4，不符合', 'ValueError'],
        ] },
        { type: 'example', id: 'ml02-e-broadcast' },
        { type: 'p', text: '範例先用廣播得到 4 × 3 的營業額，再沿兩個軸加總：小說 10,080 元最高，雖然賣最多本的是童書（29 本）。接著店長規定「每買一本得 1 點，週末加倍」，倍率是每天一個數，形狀 `(4,)`。直接相乘時，3 對 4 不符合，NumPy 的錯誤訊息是 operands could not be broadcast together with shapes (4,3) (4,)。解法是用 `reshape(4, 1)` 把它立成一欄，讓 4 對到「天」那一軸、1 沿著書的種類重複。' },
        { type: 'callout', tone: 'warning', title: '正方形的陣列不會報錯，只會算錯', text: '如果只看三天，`qty` 是 `(3, 3)`，三天的倍率是 `(3,)`：3 對 3 符合規則，程式順利跑完，但倍率是乘在「書的種類」上，不是乘在「天」上。廣播只檢查形狀，不知道每一軸代表什麼。所以每一次廣播前先說出每一軸的意思，需要「一列一個數」時一律 `reshape(-1, 1)`（-1 表示由 NumPy 自己算出列數）。' },
      ],
    },
    {
      id: 'ml02-dataframe', title: 'DataFrame：讀取 CSV、選取欄列與條件篩選',
      blocks: [
        { type: 'p', text: '陣列只有編號，「第 1 欄是童書」要靠人記住；而且一個陣列只有一種型別，放不下文字與數字混在一起的紀錄。pandas 的 DataFrame（資料表）解決這兩件事：每一欄有名稱、有自己的 dtype，每一列有標籤，稱為索引（index）。單獨的一欄叫做 Series。慣例以 `import pandas as pd` 匯入。' },
        { type: 'p', text: 'CSV 是用逗號分隔的文字檔，第一行是欄名。自己電腦上的檔案用 `pd.read_csv("sales.csv")` 讀取；範例為了完整，把檔案內容直接寫在程式裡，用 `io.StringIO` 把字串包成「像檔案一樣可以讀」的物件。內容就是上面「四天的銷售紀錄」探索器的 12 列。' },
        { type: 'example', id: 'ml02-e-dataframe' },
        { type: 'p', text: '拿到一份資料，先看三件事：`df.shape` 是（列數, 欄數）；`df.head(3)` 看前三列；`df.dtypes` 看每一欄的型別，文字欄在 pandas 3 是 `str`。注意 `visitors` 明明是人數，卻是 `float64`，14 顯示成 14.0：只要一欄整數裡有空格，pandas 就用 NaN（not a number）代表缺失值，而 NaN 是小數，所以整欄變成小數。看到不該有小數的欄位變成 `float64`，就該懷疑有缺失值。' },
        { type: 'table', head: ['想要', '寫法', '說明'], rows: [
          ['一欄', '`df["qty"]`', '得到一個 Series'],
          ['好幾欄', '`df[["day", "qty"]]`', '外層是選取，內層是欄名的串列，所以有兩層中括號'],
          ['依標籤取列', '`df.loc[6:8, "kind"]`', '標籤 6、7、8，包含結尾，共 3 列'],
          ['依位置取列', '`df.iloc[6:8, 1]`', '位置 6、7，不含結尾，共 2 列'],
          ['依條件篩選', '`df[df["qty"] >= 8]`', '布林索引：留下 True 的列'],
          ['新增一欄', '`df["amount"] = df["price"] * df["qty"]`', '兩欄向量化相乘'],
        ] },
        { type: 'p', text: '頁面上的列號從 1 開始，pandas 的索引從 0 開始，所以頁面的第 7 列（星期六的小說）是索引 6。篩選不會重新編號：範例篩出的兩列仍然標著 7 與 10。這時 `iloc[0]` 是「篩選結果的第一列」，`loc[0]` 卻是「標籤 0 的那一列」，它已經被篩掉了，會出現 KeyError。' },
        { type: 'callout', tone: 'warning', title: '組合條件要用 &、|，而且每個條件都要加括號', text: '`and` 與 `or` 只能處理一個 True 或 False，遇到整欄會出現 ValueError: The truth value of a Series is ambiguous。要改用 `&`（而且）、`|`（或者）、`~`（不是），它們逐列比較。括號也不能省：`&` 比 `>=` 與 `==` 先算，`df["qty"] >= 8 & df["kind"] == "kids"` 會先計算 `8 & df["kind"]`，拿數字和文字做運算，出現 TypeError。正確的寫法是 `(df["qty"] >= 8) & (df["kind"] == "kids")`。' },
        { type: 'callout', tone: 'warning', title: '連續兩個中括號的指定，改不到原來的表', text: '想把童書的數量都改成 0，寫成 `df[df["kind"] == "kids"]["qty"] = 0` 沒有用：第一個中括號已經產生另一張表，第二個中括號改的是那張馬上被丟掉的表。pandas 3 採用 copy-on-write（寫入時才複製），從一張表取出的任何部分都當成獨立的資料，並對這種寫法發出 ChainedAssignmentError 警告。正確的寫法是一次指定列與欄：`df.loc[df["kind"] == "kids", "qty"] = 0`。這和 NumPy 的切片不同，不要混在一起記。' },
      ],
    },
    {
      id: 'ml02-groupby', title: 'groupby 彙總與缺失值',
      blocks: [
        { type: 'p', text: '「每一種書各賣了多少錢」這類問題，都是同樣的三步：依 `kind` 把 12 列分成三堆，對每一堆算一個數，再把結果合成一張表。pandas 用 `df.groupby("kind")["amount"].sum()` 一行完成，依序讀作：依種類分組、取營業額那一欄、加總。把 `sum` 換成 `mean`、`max`、`count` 就是別的統計。學過 DB04 的話，這就是 SQL 的 `GROUP BY`。' },
        { type: 'p', text: '下面的探索器是加上 `amount` 欄的同一張表。把「依哪一欄分組」設成 kind、「比較哪一欄」設成 amount，三種書的平均數是 2,520、2,030、1,365 元，就是 `df.groupby("kind")["amount"].mean()` 的答案。再把「比較哪一欄」換成 visitors，注意「筆數」：不是三組都有 4 筆。' },
        { type: 'example', id: 'ml02-amount' },
        { type: 'p', text: '少掉的是缺失值（missing value）。`df["visitors"].isna()` 對每一列回答「是不是空的」，加上 `.sum()` 就是缺了幾格：2 格，在頁面的第 5 與第 12 列。`read_csv` 會把空的格子與 `NA`、`NaN` 這類寫法都讀成 NaN。分組時有兩種筆數：`size()` 數列數，不管有沒有值；`count()` 只數有值的格子。兩者的差就是那一組缺了幾格，和 SQL 的 `COUNT(*)` 與 `COUNT(欄位)` 一樣。' },
        { type: 'example', id: 'ml02-e-groupby' },
        { type: 'p', text: '範例的最後一張表示範收尾的兩步：`reset_index()` 把組名從索引變回一般的欄，`sort_values("amount", ascending=False)` 由大到小排序。每一列前面的 1、0、2 是排序前的索引。' },
        { type: 'p', text: '缺失值會改變結論。童書四天的停留人數是 8、空、30、26，pandas 的 `mean()` 略過空格，算 64 ÷ 3 = 21.33，是三種書的第一名。若先用 `fillna` 把空格補成 0，就變成 64 ÷ 4 = 16，輸給小說的 18。「忘了記」不等於「沒有人」，補 0 等於捏造了一天沒有客人的紀錄。該怎麼補、什麼時候該刪掉，之後的課會教；現在先養成習慣：平均之前，先數出缺了幾格。' },
        { type: 'callout', tone: 'note', title: '同樣是空格，NumPy 與 pandas 的行為不同', text: 'pandas 的 `mean`、`sum`、`std` 預設略過 NaN；NumPy 的 `.mean()` 不會，只要有一個 NaN，結果就是 NaN，要略過得改用 `np.nanmean`。另外，NaN 不等於任何值，連自己都不等，所以 `df["visitors"] == np.nan` 全部都是 False，檢查缺失值一定要用 `isna()`。分組的那一欄本身是空的時候，那一列預設不屬於任何一組，會從結果中消失。' },
        { type: 'callout', tone: 'note', title: '標準差對不上？先看除以 n 還是 n − 1', text: '探索器「摘要統計」裡 qty 的標準差是 3.21，pandas 的 `df["qty"].std()` 卻是 3.35，兩個都沒算錯。頁面與 NumPy 的 `.std()` 除以筆數 n = 12；pandas 預設除以 n − 1 = 11（參數 `ddof=1`），是把這 12 筆當成樣本、用來估計更大母體時的算法。要 pandas 和 NumPy 一致，寫 `df["qty"].std(ddof=0)`。' },
      ],
    },
    {
      id: 'ml02-efficiency', title: '為什麼比較快：運算次數與記憶體',
      blocks: [
        { type: 'p', text: '三列資料用什麼寫都可以；一百萬列時，list 的迴圈與 ndarray 的向量化就差很多。實際快幾倍，和電腦、資料大小、運算種類都有關，所以這裡不列秒數，改看兩件每一台電腦都一樣的事：Python 要親自做幾次工作，以及資料佔多少空間。' },
        { type: 'example', id: 'ml02-e-efficiency' },
        { type: 'p', text: '第一行：1,000 筆資料用迴圈，Python 呼叫了 `multiply` 1,000 次。每一次都要從串列取出兩個物件、查看它們是什麼型別、找到對應的乘法、建立一個新的物件放結果。第三行：`price * qty` 只有一個運算式，Python 呼叫 `multiply` 0 次。1,000 次乘法當然還是要做，但做的人換成 NumPy 裡已經編譯好的迴圈：型別只在開頭確認一次，數字緊密地排在一起，一個接一個乘過去。用 F19 的說法，兩種寫法都是 O(n)，差別在每一步的成本，而不是步數的等級。' },
        { type: 'table', head: ['', 'Python list', 'ndarray'], rows: [
          ['存的是什麼', '一排位址，每個位址指向另一處的數字物件', '數字本身，一個接一個'],
          ['1,000 個小數', '位址加上 1,000 個物件，範例量到超過陣列的兩倍', '1,000 × 8 = 8,000 位元組'],
          ['型別檢查', '每一格每一次都要', '整個陣列一次'],
          ['適合', '型別混雜、常常增減、筆數不多', '大量同型別的數字、整批運算'],
        ] },
        { type: 'p', text: '`nbytes` 是陣列資料佔的位元組數，等於元素個數乘上每個元素的大小，所以 1,000 個 `float64` 是 8,000，換成 `int8` 只要 1,000。list 的確實大小會隨 Python 的版本改變，範例因此只印出「list 是否超過陣列的兩倍」，不印數字。' },
        { type: 'callout', tone: 'warning', title: 'np.vectorize 的名字會騙人', text: '範例的第二行：用 `np.vectorize` 包起來的函式，仍然對每一格呼叫一次，1,000 筆就是 1,000 次。它只是把迴圈藏起來，讓寫法比較短，不會變快；對整欄使用 pandas 的 `apply` 加上自己的函式也是同樣的道理。真正的向量化是用 NumPy 與 pandas 提供的運算：`+`、`*`、`>=`、`.sum()`、`.mean()`、`.max()`。' },
        { type: 'callout', tone: 'warning', title: '省記憶體要看數字的範圍', text: '`int8` 只能存 -128 到 127。`np.array([100], dtype=np.int8) * 2` 的結果不是 200，而是 -56：超出範圍的整數會繞回來，而且沒有任何訊息。不確定時用預設的 `int64` 與 `float64`；真的需要省空間，先確認最大值，連加總的結果都要放得下。' },
      ],
    },
  ],
  examples: [
    {
      id: 'ml02-e-array', title: '串列與陣列：同樣的乘法，不同的意思',
      description: '星期四三種書的單價與數量，分別用迴圈與向量化計算營業額，再看陣列的 dtype、shape 與幾種建立方法。',
      code: { Python: code`import numpy as np

prices = [360, 280, 420]        # Python list
price = np.array(prices)        # ndarray
qty = np.array([5, 3, 2])       # Thu: novel, kids, travel

print("list  * 2:", prices * 2)
print("array * 2:", (price * 2).tolist())

amount = []                     # 迴圈：一次算一格
for p, q in zip(prices, [5, 3, 2]):
    amount.append(p * q)
print("loop  :", amount)
print("vector:", (price * qty).tolist(), (price * qty).sum())

print("dtype:", price.dtype, "shape:", price.shape)
print("mixed:", np.array([360, 279.5]).tolist())
print("arange:", np.arange(1, 8, 2).tolist())
print("zeros :", np.zeros(3, dtype=int).tolist())` },
      output: 'list  * 2: [360, 280, 420, 360, 280, 420]\narray * 2: [720, 560, 840]\nloop  : [1800, 840, 840]\nvector: [1800, 840, 840] 3480\ndtype: int64 shape: (3,)\nmixed: [360.0, 279.5]\narange: [1, 3, 5, 7]\nzeros : [0, 0, 0]',
    },
    {
      id: 'ml02-e-slice', title: '4 天 × 3 種書的二維陣列',
      description: '切片、axis、布林索引，最後親眼看到 view 與 copy 的差別：改切片會動到原來的陣列，改布林索引的結果不會。',
      code: { Python: code`import numpy as np

# 列：Thu Fri Sat Sun；欄：novel kids travel
qty = np.array([[5, 3, 2], [6, 4, 1], [9, 12, 4], [8, 10, 6]])
print("shape:", qty.shape, "ndim:", qty.ndim)
print("Sat:", qty[2].tolist())
print("kids:", qty[:, 1].tolist())
print("weekend, first two:", qty[2:, :2].tolist())
print("sum axis=0:", qty.sum(axis=0).tolist())
print("sum axis=1:", qty.sum(axis=1).tolist())

mask = qty >= 8                 # 布林索引
print("mask of Sat:", mask[2].tolist())
print("qty >= 8:", qty[mask].tolist(), "count:", mask.sum())

weekend = qty[2:]               # 切片是 view
weekend[0, 0] = 99
print("after view edit:", qty[2, 0])
qty[2, 0] = 9                   # 改回來

picked = qty[qty >= 10]         # 布林索引是 copy
picked[0] = 99
print("after copy edit:", qty[2, 1])` },
      output: 'shape: (4, 3) ndim: 2\nSat: [9, 12, 4]\nkids: [3, 4, 12, 10]\nweekend, first two: [[9, 12], [8, 10]]\nsum axis=0: [28, 29, 13]\nsum axis=1: [10, 11, 25, 24]\nmask of Sat: [True, True, False]\nqty >= 8: [9, 12, 8, 10] count: 4\nafter view edit: 99\nafter copy edit: 12',
    },
    {
      id: 'ml02-e-broadcast', title: '一張價目表乘上四天的數量',
      description: '用廣播算出每一格的營業額；再故意用形狀不合的倍率相乘，看它出錯，用 `reshape` 改成一欄之後就能算。',
      code: { Python: code`import numpy as np

qty = np.array([[5, 3, 2], [6, 4, 1], [9, 12, 4], [8, 10, 6]])
price = np.array([360, 280, 420])     # 每種書一個單價

amount = qty * price                  # (4, 3) * (3,)
print("amount:", amount.shape)
print(amount)
print("by day :", amount.sum(axis=1).tolist())
print("by kind:", amount.sum(axis=0).tolist())
print("total  :", amount.sum())

bonus = np.array([1, 1, 2, 2])        # 每一天一個點數倍率
try:
    qty * bonus                       # (4, 3) * (4,)
except ValueError:
    print("ValueError:", qty.shape, bonus.shape)

column = bonus.reshape(4, 1)          # 變成一欄
points = qty * column                 # (4, 3) * (4, 1)
print("column:", column.shape)
print("points by day:", points.sum(axis=1).tolist())` },
      output: 'amount: (4, 3)\n[[1800  840  840]\n [2160 1120  420]\n [3240 3360 1680]\n [2880 2800 2520]]\nby day : [3480, 3700, 8280, 8200]\nby kind: [10080, 8120, 5460]\ntotal  : 23660\nValueError: (4, 3) (4,)\ncolumn: (4, 1)\npoints by day: [10, 11, 50, 48]',
    },
    {
      id: 'ml02-e-dataframe', title: '用 pandas 讀進同一份紀錄',
      description: 'CSV 的 12 列和「四天的銷售紀錄」探索器完全相同，可以逐列對照。注意兩個空格、`loc` 與 `iloc` 的差別，以及篩選後保留下來的索引。',
      code: { Python: code`import io
import pandas as pd

CSV = """day,kind,price,qty,visitors
Thu,novel,360,5,14
Thu,kids,280,3,8
Thu,travel,420,2,5
Fri,novel,360,6,16
Fri,kids,280,4,
Fri,travel,420,1,4
Sat,novel,360,9,22
Sat,kids,280,12,30
Sat,travel,420,4,10
Sun,novel,360,8,20
Sun,kids,280,10,26
Sun,travel,420,6,
"""
df = pd.read_csv(io.StringIO(CSV))
print(df.shape)
print(df.head(3))
for name, dtype in df.dtypes.items():
    print(f"{name:9}{dtype}")

print("loc :", df.loc[6:8, "kind"].tolist())
print("iloc:", df.iloc[6:8, 1].tolist())

big_kids = df[(df["qty"] >= 8) & (df["kind"] == "kids")]
print(big_kids[["day", "qty"]])

df["amount"] = df["price"] * df["qty"]
print("total:", df["amount"].sum())` },
      output: '(12, 5)\n   day    kind  price  qty  visitors\n0  Thu   novel    360    5      14.0\n1  Thu    kids    280    3       8.0\n2  Thu  travel    420    2       5.0\nday      str\nkind     str\nprice    int64\nqty      int64\nvisitors float64\nloc : [\'novel\', \'kids\', \'travel\']\niloc: [\'novel\', \'kids\']\n    day  qty\n7   Sat   12\n10  Sun   10\ntotal: 23660',
    },
    {
      id: 'ml02-e-groupby', title: '依種類彙總，並檢查缺失值',
      description: '同一份 CSV。比較 `size` 與 `count`、略過缺值與補 0 的平均、pandas 與 NumPy 的標準差，最後把彙總結果排序。',
      code: { Python: code`import io
import pandas as pd

CSV = """day,kind,price,qty,visitors
Thu,novel,360,5,14
Thu,kids,280,3,8
Thu,travel,420,2,5
Fri,novel,360,6,16
Fri,kids,280,4,
Fri,travel,420,1,4
Sat,novel,360,9,22
Sat,kids,280,12,30
Sat,travel,420,4,10
Sun,novel,360,8,20
Sun,kids,280,10,26
Sun,travel,420,6,
"""
df = pd.read_csv(io.StringIO(CSV))
df["amount"] = df["price"] * df["qty"]
print("missing:", df["visitors"].isna().sum())

groups = df.groupby("kind")
print("size :", groups.size().to_dict())
print("count:", groups["visitors"].count().to_dict())

skipped = groups["visitors"].mean().round(2)
zeros = df.fillna({"visitors": 0})
filled = zeros.groupby("kind")["visitors"].mean()
print("mean :", skipped.to_dict())
print("fill0:", filled.to_dict())

std = df["qty"].std()
print(f"std: pandas {std:.2f}, NumPy {df['qty'].to_numpy().std():.2f}")

table = groups[["qty", "amount"]].sum().reset_index()
print(table.sort_values("amount", ascending=False))` },
      output: 'missing: 2\nsize : {\'kids\': 4, \'novel\': 4, \'travel\': 4}\ncount: {\'kids\': 3, \'novel\': 4, \'travel\': 3}\nmean : {\'kids\': 21.33, \'novel\': 18.0, \'travel\': 6.33}\nfill0: {\'kids\': 16.0, \'novel\': 18.0, \'travel\': 4.75}\nstd: pandas 3.35, NumPy 3.21\n     kind  qty  amount\n1   novel   28   10080\n0    kids   29    8120\n2  travel   13    5460',
    },
    {
      id: 'ml02-e-efficiency', title: '數一數：Python 做了幾次、資料佔多大',
      description: '每呼叫一次 `multiply` 就把 `calls` 加 1，比較迴圈、`np.vectorize` 與真正的向量化各呼叫了幾次，再比較記憶體。結果都相同，程式不計時。',
      code: { Python: code`import sys
import numpy as np

n = 1000
prices = [float(i) for i in range(n)]
qtys = [2.0] * n
calls = 0

def multiply(p, q):
    global calls
    calls += 1
    return p * q

looped = [multiply(p, q) for p, q in zip(prices, qtys)]
print("loop        :", calls)

price, qty = np.array(prices), np.array(qtys)
calls = 0
pretend = np.vectorize(multiply, otypes=[float])(price, qty)
print("np.vectorize:", calls)

calls = 0
vector = price * qty
print("price * qty :", calls)
print("same result :", looped == vector.tolist() == pretend.tolist())

list_bytes = sys.getsizeof(prices)      # 一排位址
for p in prices:
    list_bytes += sys.getsizeof(p)      # 每一個數字物件
print("array bytes :", price.nbytes)
print("list > 2x   :", list_bytes > 2 * price.nbytes)
print("int8 bytes  :", np.ones(n, dtype=np.int8).nbytes)` },
      output: 'loop        : 1000\nnp.vectorize: 1000\nprice * qty : 0\nsame result : True\narray bytes : 8000\nlist > 2x   : True\nint8 bytes  : 1000',
    },
  ],
  exercises: [
    {
      id: 'ml02-p-matrix', title: '用 NumPy 算銷售矩陣',
      statement: '書店的銷售矩陣有 d 列（天）、k 欄（書的種類），每一格是本數；另外有 k 個單價。請用 ndarray 算出：每天的營業額、每種書的總本數、營業額最高的是第幾天（從 1 開始，同分取最早的一天），以及有幾格的本數「大於」整個矩陣的平均本數。計算的部分不要寫迴圈，用廣播、axis 與布林索引。',
      inputFormat: '第一行兩個整數 d k。第二行 k 個整數：單價。接著 d 行，每行 k 個整數：那一天各種書的本數。',
      outputFormat: '四行：`day:` 後面是 d 個營業額；`kind:` 後面是 k 個總本數；`best day:` 後面是天數；`above mean:` 後面是格數。數字之間用一個空白分開。',
      constraints: ['1 ≤ d, k ≤ 50', '1 ≤ 單價 ≤ 10000，0 ≤ 本數 ≤ 1000', '所有數字都是整數'],
      samples: [
        { kind: 'normal', input: '4 3\n360 280 420\n5 3 2\n6 4 1\n9 12 4\n8 10 6\n', output: 'day: 3480 3700 8280 8200\nkind: 28 29 13\nbest day: 3\nabove mean: 6\n', note: '課文的銷售紀錄；平均是 70 ÷ 12 = 5.83 本' },
      ],
      tests: [
        { kind: 'normal', input: '3 4\n360 280 420 150\n2 0 1 8\n3 3 3 3\n0 5 2 1\n', output: 'day: 2340 3630 2390\nkind: 5 8 6 12\nbest day: 2\nabove mean: 6\n', note: '欄比列多' },
        { kind: 'edge', input: '3 3\n100 10 1\n1 2 3\n4 5 6\n7 8 9\n', output: 'day: 123 456 789\nkind: 12 15 18\nbest day: 3\nabove mean: 4\n', note: '正方形：單價乘錯軸、axis 寫反都不會報錯，只會算錯；平均剛好是 5，等於平均的那一格不算' },
        { kind: 'edge', input: '2 3\n10 20 30\n3 0 0\n0 0 1\n', output: 'day: 30 30\nkind: 3 0 1\nbest day: 1\nabove mean: 2\n', note: '兩天同分，取最早的一天' },
        { kind: 'edge', input: '4 1\n50\n2\n0\n5\n1\n', output: 'day: 100 0 250 50\nkind: 8\nbest day: 3\nabove mean: 1\n', note: '只有一種書：每一行一個數字，平均 2 本' },
        { kind: 'edge', input: '1 1\n250\n4\n', output: 'day: 1000\nkind: 4\nbest day: 1\nabove mean: 0\n', note: '只有一格，不可能大於自己的平均' },
      ],
      errorPolicy: '題目保證格式正確、每一行的數字個數相符，所以沒有錯誤輸入的測資。',
      hints: [
        '讀取：`sys.stdin.read().splitlines()` 得到每一行；`np.array([line.split() for line in lines[2:]], dtype=int)` 直接變成二維陣列。',
        '`qty` 是 `(d, k)`、單價是 `(k,)`，靠右對齊後可以直接相乘。',
        '每天一個數，表示「書的種類」那一軸（axis 1）消失；每種書一個數，表示「天」那一軸（axis 0）消失。',
        '`argmax()` 回傳最大值第一次出現的位置，從 0 開始。印出一排數字可以寫 `print("day:", *by_day.tolist())`。',
      ],
      solution: { Python: code`import sys
import numpy as np

lines = sys.stdin.read().splitlines()
d, k = map(int, lines[0].split())
price = np.array(lines[1].split(), dtype=int)
qty = np.array([line.split() for line in lines[2:2 + d]], dtype=int)

amount = qty * price                 # (d, k) * (k,)：每一欄乘自己的單價
by_day = amount.sum(axis=1)          # 書的種類那一軸消失，每天剩一個數
by_kind = qty.sum(axis=0)            # 天那一軸消失，每種書剩一個數
print("day:", *by_day.tolist())
print("kind:", *by_kind.tolist())
print("best day:", by_day.argmax() + 1)
print("above mean:", (qty > qty.mean()).sum())` },
      judge: 'none',
    },
    {
      id: 'ml02-p-filter', title: '用 pandas 篩選並彙總一天的銷售',
      statement: '店長給你一個星期代號與一個最低本數，請從 CSV 留下「那一天，而且本數至少是最低本數」的紀錄，算出每種書的總本數與總營業額（單價 × 本數，逐列計算後加總）。依總營業額由高到低列出，同分依種類名稱的字母順序。',
      inputFormat: '第一行：星期代號與最低本數，以一個空白分開。接著是 CSV，第一行是欄名 `day,kind,price,qty`，之後每行一筆；同一天的同一種書可能有好幾筆，單價也可能不同。',
      outputFormat: '每種書一行：`kind 總本數 總營業額`。沒有任何紀錄符合時只印 `no rows`；最低本數不是非負整數時只印 `invalid input`。',
      constraints: ['CSV 有 1–200 筆，沒有缺失值', '單價與本數是整數，0 ≤ 本數 ≤ 1000', '種類名稱是英文小寫'],
      samples: [
        { kind: 'normal', input: 'Sat 5\nday,kind,price,qty\nFri,kids,280,4\nFri,travel,420,1\nSat,novel,360,9\nSat,kids,280,12\nSat,travel,420,4\nSun,novel,360,8\n', output: 'kids 12 3360\nnovel 9 3240\n', note: '星期六的旅遊書只有 4 本，不到 5 本' },
      ],
      tests: [
        { kind: 'normal', input: 'Sat 4\nday,kind,price,qty\nSat,novel,360,4\nSat,kids,280,3\nSat,novel,300,6\nFri,novel,360,9\nSat,travel,420,5\n', output: 'novel 10 3240\ntravel 5 2100\n', note: '小說有兩筆、單價不同：360 × 4 + 300 × 6；剛好 4 本的那一筆要留下' },
        { kind: 'edge', input: 'Sun 1\nday,kind,price,qty\nSun,travel,200,3\nSun,kids,300,2\nSun,novel,100,6\n', output: 'kids 2 600\nnovel 6 600\ntravel 3 600\n', note: '三種書同分，依字母順序' },
        { kind: 'edge', input: 'Thu 0\nday,kind,price,qty\nThu,kids,280,0\nThu,novel,360,1\n', output: 'novel 1 360\nkids 0 0\n', note: '最低本數是 0：沒賣出的書也要列出' },
        { kind: 'edge', input: 'Mon 1\nday,kind,price,qty\nSat,novel,360,9\nSun,kids,280,10\n', output: 'no rows\n', note: '沒有這一天的紀錄' },
        { kind: 'error', input: 'Sat many\nday,kind,price,qty\nSat,novel,360,9\n', output: 'invalid input\n', note: '最低本數不是數字' },
      ],
      hints: [
        '先用 `sys.stdin.readline()` 讀第一行，剩下的交給 `pd.read_csv(sys.stdin)`。',
        '兩個條件用 `&` 連接，每個條件都要加括號。',
        '要在篩選結果上新增 `amount` 欄，先 `.copy()`，意思最清楚。先逐列相乘再 `groupby`；不能拿平均單價乘總本數。',
        '排序：`sort_values(["amount", "kind"], ascending=[False, True])`，依營業額由大到小，同分再依種類由小到大。',
      ],
      solution: { Python: code`import sys
import pandas as pd

day, least = sys.stdin.readline().split()
df = pd.read_csv(sys.stdin)
if not least.isdigit():
    print("invalid input")
else:
    picked = df[(df["day"] == day) & (df["qty"] >= int(least))].copy()
    if picked.empty:
        print("no rows")
    else:
        picked["amount"] = picked["price"] * picked["qty"]
        totals = picked.groupby("kind")[["qty", "amount"]].sum().reset_index()
        totals = totals.sort_values(["amount", "kind"], ascending=[False, True])
        for row in totals.itertuples():
            print(row.kind, row.qty, row.amount)` },
      judge: 'none',
    },
    {
      id: 'ml02-p-missing', title: '每一組缺了幾格',
      statement: '讀入一份 CSV，依 `kind` 分組檢查 `visitors` 欄：每一組有幾列、其中幾列有填、有填的平均是多少；最後列出哪幾列忘了填。空格不可以當成 0。',
      inputFormat: '一份 CSV，第一行是欄名。`visitors` 是非負整數或空的；可能還有其他欄。',
      outputFormat: '每一組一行，依種類名稱的字母順序：`kind 列數 有填的列數 平均`，平均印到小數第二位，整組都沒填時印 `NA`。最後一行 `missing rows:` 後面是沒填的列號（不算欄名那一行，從 1 開始，由小到大），沒有就印 `none`。CSV 沒有 `kind` 或 `visitors` 欄時，只印 `invalid input`。',
      constraints: ['CSV 有 1–200 列', '`kind` 不會是空的，是英文小寫'],
      samples: [
        { kind: 'normal', input: 'day,kind,price,qty,visitors\nThu,novel,360,5,14\nThu,kids,280,3,8\nThu,travel,420,2,5\nFri,novel,360,6,16\nFri,kids,280,4,\nFri,travel,420,1,4\nSat,novel,360,9,22\nSat,kids,280,12,30\nSat,travel,420,4,10\nSun,novel,360,8,20\nSun,kids,280,10,26\nSun,travel,420,6,\n', output: 'kids 4 3 21.33\nnovel 4 4 18.00\ntravel 4 3 6.33\nmissing rows: 5 12\n', note: '課文的銷售紀錄；列號和探索器的資料表一致' },
      ],
      tests: [
        { kind: 'normal', input: 'kind,visitors\nkids,5\ncomic,9\nkids,8\n', output: 'comic 1 1 9.00\nkids 2 2 6.50\nmissing rows: none\n', note: '沒有缺失值' },
        { kind: 'edge', input: 'kind,visitors\nnovel,0\nnovel,6\nkids,\nkids,3\nkids,\n', output: 'kids 3 1 3.00\nnovel 2 2 3.00\nmissing rows: 3 5\n', note: '真正的 0 是有填的，空格才是缺失值；補 0 的話 kids 會變成 1.00' },
        { kind: 'edge', input: 'kind,visitors\natlas,\nnovel,7\natlas,\n', output: 'atlas 2 0 NA\nnovel 1 1 7.00\nmissing rows: 1 3\n', note: '整組都沒填：那一組仍然要列出，平均印 NA' },
        { kind: 'edge', input: 'kind,visitors\nnovel,4\n', output: 'novel 1 1 4.00\nmissing rows: none\n', note: '只有一列' },
        { kind: 'error', input: 'kind,qty\nnovel,4\n', output: 'invalid input\n', note: '沒有 visitors 欄' },
      ],
      hints: [
        '`groups.size()`、`groups.count()`、`groups.mean()` 得到三個索引相同的 Series，可以用 `pd.DataFrame({"rows": …, "known": …})` 合成一張表。',
        '整組都是缺失值時，平均是 NaN；用 `pd.isna(值)` 檢查，不能用 `== np.nan`。',
        '`df.index[df["visitors"].isna()]` 是缺失值的索引，從 0 開始；題目的列號從 1 開始，整個加 1 即可。',
        '表格的每一列可以用 `for kind, row in table.iterrows():` 取出；只是為了印出結果，用迴圈沒有關係。',
      ],
      solution: { Python: code`import sys
import pandas as pd

df = pd.read_csv(sys.stdin)
if not {"kind", "visitors"} <= set(df.columns):
    print("invalid input")
else:
    groups = df.groupby("kind")["visitors"]
    table = pd.DataFrame({"rows": groups.size(),
                          "known": groups.count(),
                          "mean": groups.mean()})
    for kind, row in table.iterrows():
        mean = "NA" if pd.isna(row["mean"]) else f"{row['mean']:.2f}"
        print(kind, int(row["rows"]), int(row["known"]), mean)
    missing = df.index[df["visitors"].isna()] + 1
    print("missing rows:", *(missing.tolist() or ["none"]))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml02-q-list', prompt: '這段程式印出什麼？',
      code: { language: 'Python', text: 'import numpy as np\n\nprices = [360, 280]\nprice = np.array(prices)\nprint(prices + [20])\nprint((price + 20).tolist())' },
      options: ['`[380, 300]` 與 `[380, 300]`', '`[360, 280, 20]` 與 `[360, 280, 20]`', '`[360, 280, 20]` 與 `[380, 300]`', '第一行就出現 TypeError'],
      answer: 2, explanation: '串列的 `+` 是把兩個串列接起來，所以多了一個元素 20；陣列的 `+` 是向量化運算，單一數字 20 廣播到每一格，360 與 280 各加 20。第一個選項把串列當成陣列，第二個把陣列當成串列；串列加串列是合法的，不會出現 TypeError（串列直接加數字 20 才會）。',
    },
    {
      id: 'ml02-q-view', prompt: '這段程式最後印出什麼？',
      code: { language: 'Python', text: 'import numpy as np\n\nqty = np.array([5, 6, 9, 8])\npart = qty[2:]\npart[0] = 0\nbig = qty[qty >= 6]\nbig[0] = 99\nprint(qty.tolist())' },
      options: ['`[5, 6, 9, 8]`', '`[5, 6, 0, 8]`', '`[5, 99, 0, 8]`', '`[5, 99, 9, 8]`'],
      answer: 1, explanation: '切片 `qty[2:]` 是 view，和原陣列共用記憶體，所以 `part[0] = 0` 把 9 改成 0。布林索引 `qty[qty >= 6]` 是 copy，改 `big` 不影響 `qty`，所以 6 沒有變成 99。第一個選項以為切片像串列一樣會複製；第三個以為兩種都是 view；第四個剛好記反了。',
    },
    {
      id: 'ml02-q-axis', prompt: '`qty` 的形狀是 `(4, 3)`：4 列是四天，3 欄是三種書。要得到「每一天總共賣幾本」（4 個數），該怎麼寫？',
      options: ['`qty.sum(axis=0)`', '`qty.sum()`', '`qty[:, 0]`', '`qty.sum(axis=1)`'],
      answer: 3, explanation: '`axis` 指定要消失的軸。每天一個數，表示「書的種類」那一軸（axis 1）要被加總而消失，`(4, 3)` 變成 `(4,)`。`axis=0` 消掉的是天，得到每種書的總數（3 個）；不寫 axis 會把 12 格全部加成一個數；`qty[:, 0]` 只是取出第一種書四天的數量，沒有加總。',
    },
    {
      id: 'ml02-q-broadcast', prompt: '`qty` 的形狀是 `(4, 3)`（4 天 × 3 種書），`bonus` 的形狀是 `(4,)`，每天一個倍率。哪一種寫法能讓每一天的數量乘上那一天的倍率？',
      options: ['`qty * bonus.reshape(4, 1)`', '`qty * bonus`，NumPy 會自己找到大小是 4 的那一軸', '`qty * bonus.reshape(1, 4)`', '`qty * bonus[:3]`，把多的一個去掉'],
      answer: 0, explanation: '形狀靠右對齊比較：`(4, 3)` 與 `(4, 1)` 是 3 對 1、4 對 4，符合規則，1 會沿著三種書重複。直接乘 `(4,)` 是 3 對 4，會出現 ValueError，NumPy 不會幫你找軸；`(1, 4)` 一樣是 3 對 4；切成三個雖然能執行，但會把前三天的倍率乘到三種書上，答案是錯的，這比出現錯誤更危險。',
    },
    {
      id: 'ml02-q-filter', prompt: '想從 DataFrame `df` 選出「賣出至少 8 本，而且是童書」的列，哪一個正確？',
      options: ['`df[df["qty"] >= 8 and df["kind"] == "kids"]`', '`df[df["qty"] >= 8 & df["kind"] == "kids"]`', '`df[(df["qty"] >= 8) & (df["kind"] == "kids")]`', '`df["qty" >= 8, "kind" == "kids"]`'],
      answer: 2, explanation: '整欄的條件要用逐列比較的 `&`，而且每個條件都要加括號。`and` 需要單一的 True 或 False，遇到整欄會出現 ValueError；省略括號時 `&` 會先算，變成 `8 & df["kind"]`，出現 TypeError；最後一個選項是拿文字 "qty" 和數字 8 比大小，根本沒有用到欄位的內容，也會出現 TypeError。',
    },
    {
      id: 'ml02-q-iloc', prompt: '`df` 的索引是 0–11。`busy` 是篩選的結果，要取得 `busy` 的第一列，該怎麼寫？',
      code: { language: 'Python', text: 'busy = df[df["qty"] >= 8]\nprint(busy.index.tolist())  # [6, 7, 9, 10]' },
      options: ['`busy.loc[0]`', '`busy.iloc[0]`', '`busy.loc[1]`', '`busy[0]`'],
      answer: 1, explanation: '篩選會保留原來的索引，`busy` 的第一列標籤是 6。`iloc` 依位置，`iloc[0]` 就是第一列；`loc` 依標籤，`busy` 裡沒有標籤 0 或 1，都會出現 KeyError；`busy[0]` 是找名稱為 0 的「欄」，同樣是 KeyError。',
    },
    {
      id: 'ml02-q-missing', prompt: '童書（kids）四天的 `visitors` 是 8、空格、30、26。用 `groupby("kind")` 分組後，kids 這一組的 `size()`、`visitors` 的 `count()` 與 `mean()` 各是多少？',
      options: ['4、4、16', '3、3、21.33', '4、3、16', '4、3、21.33'],
      answer: 3, explanation: '`size()` 數列數，有沒有值都算，是 4；`count()` 只數有值的格子，是 3；`mean()` 略過缺失值，(8 + 30 + 26) ÷ 3 = 21.33。16 是把空格當成 0、除以 4 的結果，等於捏造了一天沒有人的紀錄；把 size 算成 3 是把它和 count 混在一起。',
    },
    {
      id: 'ml02-q-fast', prompt: '對一百萬個數字做同樣的乘法，ndarray 的 `price * qty` 通常比 Python 的 for 迴圈快很多。主要的原因是什麼？',
      options: ['逐格的工作交給編譯好的迴圈，在緊密排列、型別相同的資料上進行，省下 Python 每一格都要做的取物件與型別檢查', '向量化只做一次乘法，時間複雜度從 O(n) 變成 O(1)', '只要把函式用 `np.vectorize` 包起來，Python 就不必逐格呼叫它', 'ndarray 會先把重複的數字合併，所以要算的格子比較少'],
      answer: 0, explanation: 'Python 只執行一個運算式，型別只確認一次，之後由 NumPy 編譯好的程式連續處理。一百萬次乘法一次也沒有少，兩種寫法都是 O(n)，差別在每一步的成本；`np.vectorize` 仍然對每一格呼叫一次 Python 函式，範例中 1,000 筆就是 1,000 次；NumPy 也不會合併重複的數字。',
    },
  ],
  ml: {
    datasets: [
      {
        id: 'ml02-data-sales', title: '港邊書店四天的銷售紀錄', note: '每一列是某一天、某一種書的銷售；`novel` 是小說、`kids` 是童書、`travel` 是旅遊書，`visitors` 有空格是因為店員忘了記。',
        columns: [
          { id: 'day', label: 'day 星期', type: 'category', values: ['Thu', 'Fri', 'Sat', 'Sun'] },
          { id: 'kind', label: 'kind 種類', type: 'category', values: ['novel', 'kids', 'travel'] },
          { id: 'price', label: 'price 單價', type: 'number', unit: '元' },
          { id: 'qty', label: 'qty 本數', type: 'number', unit: '本' },
          { id: 'visitors', label: 'visitors 停留人數', type: 'number', unit: '人' },
        ],
        rows: SALES,
      },
      {
        id: 'ml02-data-amount', title: '加上 amount 欄的銷售紀錄', note: '和前一張表相同的 12 列，多了一欄 `amount`（單價 × 本數）。',
        columns: [
          { id: 'day', label: 'day 星期', type: 'category', values: ['Thu', 'Fri', 'Sat', 'Sun'] },
          { id: 'kind', label: 'kind 種類', type: 'category', values: ['novel', 'kids', 'travel'] },
          { id: 'price', label: 'price 單價', type: 'number', unit: '元' },
          { id: 'qty', label: 'qty 本數', type: 'number', unit: '本' },
          { id: 'visitors', label: 'visitors 停留人數', type: 'number', unit: '人' },
          { id: 'amount', label: 'amount 營業額', type: 'number', unit: '元' },
        ],
        rows: SALES.map(row => [...row, (row[2] as number) * (row[3] as number)]),
      },
    ],
    explorers: [
      {
        id: 'ml02-sales', title: '四天的銷售紀錄', dataset: 'ml02-data-sales', views: ['table', 'summary'],
        description: '後面 pandas 的範例讀的就是這 12 列。在「資料表」找出兩個空格；再切到「摘要統計」，看每一欄的筆數、缺值與平均數，等一下和 pandas 的輸出對照。',
      },
      {
        id: 'ml02-amount', title: '依種類或星期分組', dataset: 'ml02-data-amount', views: ['groups', 'table'],
        description: '同一張表多了營業額 `amount`。換掉「依哪一欄分組」與「比較哪一欄」，就等於換掉 `df.groupby(…)[…]` 的兩個欄名；表格的每一列是一組。',
        start: { by: 'kind', column: 'amount' },
      },
    ],
    exercises: [
      {
        id: 'ml02-x-predict', kind: 'table', title: '不執行程式，預測 pandas 的答案',
        statement: '在「四天的銷售紀錄」探索器選「資料表」，按「顯示全部 12 列」，用眼睛找出下面每個運算式的答案。列號用頁面上的列號（從 1 開始）。',
        blanks: [
          { id: 'rows', label: '`len(df)`', query: { of: 'rows', dataset: 'ml02-data-sales' }, answer: 12 },
          { id: 'both', label: '`len(df[(df["qty"] >= 8) & (df["kind"] == "kids")])`', query: { of: 'rows', dataset: 'ml02-data-sales', where: [{ column: 'qty', op: '≥', value: 8 }, { column: 'kind', op: '=', value: 'kids' }] }, answer: 2 },
          { id: 'gaps', label: '`df["visitors"].isna().sum()`', query: { of: 'stat', dataset: 'ml02-data-sales', column: 'visitors', stat: 'missing' }, answer: 2 },
          { id: 'where', label: '`visitors` 是空格的列號（頁面上的）', query: { of: 'missing-rows', dataset: 'ml02-data-sales', column: 'visitors' }, answer: '5、12' },
        ],
        hints: ['資料表一開始只顯示前 10 列，記得按「顯示全部 12 列」。', '`&` 表示兩個條件同時成立：先找 kind 是 kids 的四列，再看其中本數至少 8 的。', '空格在頁面上顯示為「（缺）」。'],
        explanation: '表有 12 列。童書四列的本數是 3、4、12、10，至少 8 的有 2 列（頁面的第 8 與第 11 列，pandas 的索引 7 與 10）。`visitors` 有兩個空格，在第 5 與第 12 列；pandas 的索引從 0 開始，所以 `df[df["visitors"].isna()]` 印出的索引會是 4 與 11。',
        mistakes: [
          { answer: { rows: '12', both: '2', gaps: '2', where: '4、11' }, why: '填了 pandas 的索引；題目要頁面上從 1 開始的列號' },
          { answer: { rows: '12', both: '6', gaps: '2', where: '5、12' }, why: '把 & 當成「或者」，算了所有童書加上所有至少 8 本的列' },
          { answer: { rows: '10', both: '1', gaps: '1', where: '5' }, why: '只看了一開始顯示的前 10 列' },
        ],
      },
      {
        id: 'ml02-x-summary', kind: 'table', title: '對照摘要統計與 pandas',
        statement: '在「四天的銷售紀錄」探索器選「摘要統計」，從「數值欄」的表填入四個數字。小數填到第二位，容許誤差 0.01。',
        blanks: [
          { id: 'count', label: '`df["visitors"].count()`', query: { of: 'stat', dataset: 'ml02-data-sales', column: 'visitors', stat: 'count' }, answer: 10 },
          { id: 'mean', label: '`df["visitors"].mean()`', query: { of: 'stat', dataset: 'ml02-data-sales', column: 'visitors', stat: 'mean' }, answer: 15.5, tolerance: 0.01 },
          { id: 'median', label: '`df["qty"].median()`', query: { of: 'stat', dataset: 'ml02-data-sales', column: 'qty', stat: 'median' }, answer: 5.5, tolerance: 0.01 },
          { id: 'sd', label: 'qty 的標準差，除以 n：`df["qty"].std(ddof=0)`', query: { of: 'stat', dataset: 'ml02-data-sales', column: 'qty', stat: 'sd' }, answer: 3.21, tolerance: 0.01 },
        ],
        hints: ['`count()` 只數有值的格子，對應「筆數」那一欄。', '中位數是把 12 個數排好後，中間兩個（5 與 6）的平均。', '頁面的標準差除以 n，正好就是 `ddof=0`。'],
        explanation: '`visitors` 有 10 個值，合計 155，平均 155 ÷ 10 = 15.5；兩個空格不計入分子，也不計入分母。qty 的標準差在頁面上是 3.21，等於 NumPy 的預設與 pandas 的 `std(ddof=0)`；pandas 不寫 `ddof` 時除以 n − 1，會得到 3.35。',
        mistakes: [
          { answer: { count: '12', mean: '12.92', median: '5.5', sd: '3.21' }, why: '把空格當成 0，用 155 ÷ 12' },
          { answer: { count: '10', mean: '15.5', median: '5.5', sd: '3.35' }, why: '填了 pandas 預設（除以 n − 1）的標準差' },
          { answer: { count: '10', mean: '15.5', median: '5.83', sd: '3.21' }, why: '把 qty 的平均數當成中位數' },
        ],
      },
      {
        id: 'ml02-x-groups', kind: 'table', title: '用分組比較讀出 groupby 的結果',
        statement: '在「依種類或星期分組」探索器選「分組比較」，依題目換「依哪一欄分組」與「比較哪一欄」，讀表格的「筆數」與「平均數」。文字答案請照表上的英文填；小數填到第二位，容許誤差 0.01。',
        blanks: [
          { id: 'rich', label: '依 kind 分組，`amount` 平均最高的種類', query: { of: 'best-group', dataset: 'ml02-data-amount', by: 'kind', column: 'amount', stat: 'mean', order: 'highest' }, answer: 'novel' },
          { id: 'crowd', label: '依 kind 分組，`visitors` 平均最高的種類', query: { of: 'best-group', dataset: 'ml02-data-amount', by: 'kind', column: 'visitors', stat: 'mean', order: 'highest' }, answer: 'kids' },
          { id: 'mean', label: '那一個種類的 `visitors` 平均', query: { of: 'stat', dataset: 'ml02-data-amount', column: 'visitors', stat: 'mean', where: [{ column: 'kind', op: '=', value: 'kids' }] }, answer: 21.33, tolerance: 0.01 },
          { id: 'fri', label: '依 day 分組，Fri 的 `visitors` 筆數', query: { of: 'stat', dataset: 'ml02-data-amount', column: 'visitors', stat: 'count', where: [{ column: 'day', op: '=', value: 'Fri' }] }, answer: 2 },
        ],
        hints: ['第一格：「依哪一欄分組」選 kind、「比較哪一欄」選 amount。', '第二、三格：「比較哪一欄」換成 visitors。', '第四格：「依哪一欄分組」換成 day，看 Fri 那一列的「筆數」。'],
        explanation: '小說的營業額平均最高（2,520 元），停留人數平均最高的卻是童書：(8 + 30 + 26) ÷ 3 = 21.33，空格不算。如果把空格當成 0，童書會變成 16，輸給小說的 18，結論就反過來了。Fri 有 3 列，但童書那一列沒有填人數，所以 `count()` 是 2，`size()` 才是 3。',
        mistakes: [
          { answer: { rich: 'novel', crowd: 'novel', mean: '18', fri: '2' }, why: '把童書的空格補成 0（平均 16），以為小說的 18 最高' },
          { answer: { rich: 'kids', crowd: 'kids', mean: '21.33', fri: '2' }, why: '用本數比較：童書賣最多本，但營業額最高的是小說' },
          { answer: { rich: 'novel', crowd: 'kids', mean: '21.33', fri: '3' }, why: '把 count 當成 size，算進了空格那一列' },
        ],
      },
      {
        id: 'ml02-x-shapes', kind: 'classify', title: '能不能廣播',
        statement: '每一項是兩個形狀的陣列相乘。把形狀靠右對齊，由右往左逐軸比較，判斷可以廣播，還是會出現 ValueError。這一題不需要探索器。',
        categories: ['可以廣播', '出現 ValueError'],
        items: [
          { id: 'price', text: '`(4, 3)` 乘 `(3,)`', answer: 0, why: '3 對 3 相同，右邊沒有第二軸，當成 1。' },
          { id: 'days', text: '`(4, 3)` 乘 `(4,)`', answer: 1, why: '靠右對齊後是 3 對 4，不相同，也都不是 1。' },
          { id: 'column', text: '`(4, 3)` 乘 `(4, 1)`', answer: 0, why: '3 對 1、4 對 4，1 的那一軸會重複三次。' },
          { id: 'cross', text: '`(4, 1)` 乘 `(3,)`', answer: 0, why: '1 對 3、4 對「沒有」，兩邊都重複，結果是 `(4, 3)`。' },
          { id: 'half', text: '`(4, 3)` 乘 `(2, 3)`', answer: 1, why: '3 對 3 符合，但 4 對 2 不符合；只有 1 可以重複，2 不會自動重複成 4。' },
          { id: 'scalar', text: '`(4, 3)` 乘單一數字', answer: 0, why: '單一數字沒有任何軸，會用在每一格。' },
        ],
        hints: ['先把兩個形狀靠右寫成上下兩行，再比較每一軸。', '每一軸只有三種情形可以通過：相同、其中一個是 1、其中一個沒有這一軸。'],
        explanation: '六項中只有兩項不行：`(4, 3)` 與 `(4,)` 是 3 對 4，`(4, 3)` 與 `(2, 3)` 是 4 對 2。會重複的只有大小是 1（或不存在）的軸，NumPy 不會因為 4 是 2 的倍數就替你重複。',
        mistakes: [
          { answer: { price: '0', days: '0', column: '0', cross: '0', half: '1', scalar: '0' }, why: '以為 NumPy 會找到大小是 4 的軸；實際上從最右邊比' },
          { answer: { price: '0', days: '1', column: '0', cross: '1', half: '1', scalar: '0' }, why: '以為只有一邊可以重複；兩邊都有 1 時兩邊都會重複' },
          { answer: { price: '0', days: '1', column: '0', cross: '0', half: '0', scalar: '0' }, why: '以為倍數就能重複；只有 1 可以' },
        ],
      },
    ],
  },
};
