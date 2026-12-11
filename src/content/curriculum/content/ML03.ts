import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML03 探索式資料分析 EDA (python-code + ml-explorer, science environment). One hand-written dataset, 24 rows of a made-up
 * bookshop's log, with planted problems: rows 10 and 24 repeat rows 9 and 17, three cells are missing, row 12's sales
 * has one zero too many (a rainy day, so the mean by weather is wrong), and the weather 晴 is also spelled 晴天. Row 21 is
 * a real outlier (a busy day). Planted relations: visitors and sales (r 0.996 without row 12), an arch between the
 * temperature and the terrace tables (r near 0), and picture books and coffee, which rise together only because of the
 * holidays. The explorers show all nine columns; the Python examples repeat the columns they need, and their printed
 * numbers are the explorers' (except the standard deviation, where pandas divides by n − 1).
 */
const LOG: MlDataset = {
  id: 'ml03-log', title: '港邊書店的營業紀錄', note: '每一列是一天；',
  columns: [
    { id: 'day', label: '第幾天', type: 'number' },
    { id: 'type', label: '日別', type: 'category', values: ['平日', '假日'] },
    { id: 'weather', label: '天氣', type: 'category', values: ['晴', '晴天', '雨'] },
    { id: 'temp', label: '氣溫', type: 'number', unit: '°C' },
    { id: 'visitors', label: '來客數', type: 'number', unit: '人' },
    { id: 'books', label: '繪本', type: 'number', unit: '本' },
    { id: 'coffee', label: '咖啡', type: 'number', unit: '杯' },
    { id: 'terrace', label: '露台', type: 'number', unit: '桌' },
    { id: 'sales', label: '營業額', type: 'number', unit: '元' },
  ],
  rows: [
    [1, '平日', '晴', 19, 34, 3, 14, 5, 4050],
    [2, '平日', '晴', 21, 38, 2, 17, 7, 4720],
    [3, '平日', '雨', 17, 26, 4, 12, 3, 3010],
    [4, '平日', '晴天', 23, 41, 5, 13, 8, 4620],
    [5, '平日', '晴', 25, null, 1, 15, 9, 4310],
    [6, '假日', '晴', 27, 66, 11, 30, 8, 7650],
    [7, '假日', '晴', 29, 71, 9, 31, 7, 8640],
    [8, '平日', '雨', 20, 24, 3, 11, 6, 2890],
    [9, '平日', '晴', 22, 36, 4, 16, 8, 4080],
    [9, '平日', '晴', 22, 36, 4, 16, 8, 4080],
    [10, '平日', '晴', 24, 39, 2, 12, 9, 4700],
    [11, '平日', '雨', 18, 28, 1, 13, 4, 34200],
    [12, '平日', '晴', null, 43, 5, 17, 8, 5210],
    [13, '假日', '晴', 31, 74, 13, 29, 5, 8380],
    [14, '假日', '雨', 26, 52, 12, 33, 9, 6150],
    [15, '平日', '晴', 28, 35, 4, 11, 8, 4130],
    [16, '平日', '晴', 30, 37, 1, 14, 6, 4390],
    [17, '平日', '晴天', 32, 33, 3, 15, 4, 3890],
    [18, '平日', '雨', 23, 25, 5, 14, 8, 2950],
    [19, '平日', '雨', 21, null, 2, 16, 7, 3080],
    [20, '假日', '晴', 25, 118, 10, 29, 9, 14900],
    [21, '假日', '晴', 29, 62, 14, 31, 7, 7020],
    [22, '平日', '晴', 33, 30, 3, 12, 4, 3540],
    [16, '平日', '晴', 30, 37, 1, 14, 6, 4390],
  ],
};

export const ML03: LessonContent = {
  lessonId: 'ML03',
  motivation: '港邊書店的店長把這個月的營業紀錄交給你，他自己先算了一個結論：「雨天的平均營業額是 8,713 元，晴天只有 5,887 元，所以雨天生意最好，下雨天要多排人手。」數字沒有算錯，結論卻是錯的：有一格營業額在記帳時多打了一個 0，剛好落在雨天。這種問題不會跳出錯誤訊息，任何模型拿到這份資料，也會一本正經地學到「下雨會賺錢」。本課教你在建模之前先看資料：用幾個統計量描述它、用圖看出形狀、量出兩欄的關係，再把找到的問題與自己的假設寫成一頁摘要。',
  sections: [
    {
      id: 'ml03-look', title: '建模之前先看資料：列、欄、缺值與重複',
      blocks: [
        { type: 'p', text: '探索式資料分析（exploratory data analysis，EDA）是拿到資料後、訓練模型前的第一件事：不急著回答問題，先弄清楚手上有什麼。它沒有固定的公式，但有固定的順序：先看整張表，再看一欄，再看兩欄，最後把看到的寫下來。本課的六節就是這個順序。' },
        { type: 'p', text: '第一眼要回答五個問題。這些 pandas 的寫法有幾個在 ML02 用過；這一課的重點是為什麼要問。' },
        { type: 'table', head: ['要問的問題', '為什麼要問', '在 pandas 怎麼查'], rows: [
          ['一列代表什麼？有幾列幾欄？', '不知道一列是「一天」還是「一筆結帳」，後面的平均數就沒有意義', '`df.shape`、`df.head()`'],
          ['每一欄是什麼型別？', '數字被讀成文字，就不能計算；編號看起來是數字，卻不該拿來平均', '`df.dtypes`'],
          ['哪些格子是空的？', '缺值（missing value）多的欄要小心使用，也要問為什麼會缺', '`df.isna().sum()`'],
          ['有沒有重複的列？', '同一天記了兩次，那一天在平均數裡就算了兩次', '`df.duplicated()`'],
          ['類別的寫法一致嗎？', '「晴」和「晴天」在程式眼中是兩種不同的天氣', '`df["weather"].value_counts()`'],
        ] },
        { type: 'p', text: '下面是書店的紀錄。先不要往下看答案：在「資料表」按「顯示全部 24 列」，再切到「摘要統計」，試著找出三種問題（有一種要到第 3 節的圖才看得清楚）。' },
        { type: 'example', id: 'ml03-x-look' },
        { type: 'p', text: '在「摘要統計」裡，來客數的缺值是 2、氣溫的缺值是 1；類別欄的天氣列出「晴 16、晴天 2、雨 6」，同一種天氣有兩種寫法。「第幾天」這一欄的平均數是 11.58，這個數字沒有任何意義：它是編號，不是數量，電腦不會提醒你。重複的列要看「資料表」：第 10 列和第 9 列每一格都相同，第 24 列和第 17 列每一格都相同，所以這 24 列其實只有 22 天。' },
        { type: 'p', text: '同樣的檢查用 Python 做一次。為了讓程式短一點，這裡只留下五欄；第 5 列的 `,,` 就是空的格子。`df.index` 從 0 開始，加 1 才是頁面上的列號。' },
        { type: 'example', id: 'ml03-e-look' },
        { type: 'p', text: '留意 `visitors` 的型別是 `float64`，其他數值欄卻是 `int64`。來客數明明都是整數，變成小數是因為 pandas 用 `NaN` 表示缺值，而 `NaN` 是一個浮點數。看到「應該是整數的欄變成 float64」，常常就是有缺值的線索。' },
        { type: 'callout', tone: 'warning', title: '「同一天」不等於「重複的列」', text: '`df.duplicated()` 只標出每一格都相同的列，而且保留第一次出現的那一列、標出後面的。如果同一天有兩列、營業額卻不同，它不會被標出來，那可能是早晚班各記一次，兩列都是真的；刪掉任何一列都會少算錢。看到疑似重複，先問「一列代表什麼」，再決定要不要刪。' },
      ],
    },
    {
      id: 'ml03-center', title: '描述統計：資料的中心在哪裡、散得多開',
      blocks: [
        { type: 'p', text: '24 個營業額沒辦法一個一個記，描述統計（descriptive statistics）用幾個數字代表整欄。最常用的兩個中心是平均數（mean）與中位數（median）：平均數是全部相加再除以筆數；中位數是由小到大排好之後正中間的值，筆數是偶數時取中間兩個的平均。' },
        { type: 'p', text: '用五天的咖啡杯數手算一次：12、14、15、16、18。相加是 75，除以 5，平均數是 15；正中間的是 15，中位數也是 15。現在把最後一天的 18 誤打成 180：平均數變成 47.4，五天裡有四天不到它的一半；中位數還是 15，因為它只看排在中間的是誰，不看最大的那個有多大。' },
        { type: 'p', text: '散得多開，最常用標準差（standard deviation，SD）：每個值離平均數有多遠，平方之後平均，再開根號。12、14、15、16、18 離 15 的距離是 −3、−1、0、1、3，平方是 9、1、0、1、9，總和 20。除以 5 是 4，開根號得到 2 杯：典型的一天大約離平均 2 杯。平方讓很遠的值影響特別大，所以標準差也會被打錯的 180 拉走，從 2 變成 66.3。' },
        { type: 'p', text: '另一種量法是分位數（quantile）：把值由小到大排好，問「排在 25% 位置的是多少」。25%、50%、75% 的三個分位數稱為四分位數 Q1、Q2、Q3，Q2 就是中位數；Q3 − Q1 稱為四分位距（interquartile range，IQR），是中間那一半資料的寬度。上面五個數的 Q1 是 14、Q3 是 16，IQR 是 2；打錯成 180 之後，這三個數字一個都沒變。' },
        { type: 'table', head: ['', '原本：12、14、15、16、18', '打錯：12、14、15、16、180', '會被極端值拉走嗎'], rows: [
          ['平均數', '15', '47.4', '會'],
          ['標準差（除以 n）', '2', '66.3', '會，而且更嚴重'],
          ['中位數', '15', '15', '不會'],
          ['IQR', '2', '2', '不會'],
        ] },
        { type: 'p', text: '所以兩個中心要一起看。差不多，通常表示資料大致對稱；差很多，表示有東西把平均數拉走，值得去找是誰。在上一節的「摘要統計」裡，營業額的平均數是 6457.5、中位數是 4390，平均數多了將近一半；標準差 6329.03 幾乎和平均數一樣大。拿掉第 12 列再算，平均數剩下 5251.3、標準差剩下 2623.07，中位數仍然是 4390：一格資料就能做到這件事。' },
        { type: 'example', id: 'ml03-e-center' },
        { type: 'p', text: '程式的後半段印出一個很容易踩到的差別：同樣五個數，NumPy 的標準差是 2.000，pandas 是 2.236。兩個都沒有錯，差在除數。把手上的資料當成全部，就除以 n；把它當成更大母體的一份樣本、想推估母體有多散，就除以 n − 1（稱為樣本標準差），會稍微大一點。筆數越多，兩者越接近。' },
        { type: 'table', head: ['', '這個頁面的瀏覽器互動', 'NumPy', 'pandas', '標準函式庫 statistics'], rows: [
          ['標準差的除數', 'n', '`np.std`：n；加 `ddof=1` 才是 n − 1', '`std`、`describe`：n − 1', '`pstdev`：n；`stdev`：n − 1'],
          ['四分位數', '線性內插', '`np.quantile`：線性內插（相同）', '`quantile`、`describe`：線性內插（相同）', '`quantiles` 預設是 `exclusive`，算法不同；`method="inclusive"` 才相同'],
          ['缺值', '不列入計算', '結果變成 `nan`；要改用 `np.nanmean` 等', '不列入計算（相同）', '要自己先拿掉'],
        ] },
        { type: 'p', text: '線性內插的意思是：排在 25% 的位置如果落在兩個值中間，就按比例取。例如 10、20、30、40 四個數，最前面是位置 0、最後面是位置 3，25% 的位置是 0.75，也就是 10 往 20 走四分之三，得到 17.5。' },
        { type: 'callout', tone: 'warning', title: '同事算的標準差和你的對不上', text: '報告只寫「標準差 21.4」，別人用 pandas 重算卻得到 21.9，通常不是誰算錯，而是一個除以 n、一個除以 n − 1。第 1 節來客數的標準差，頁面顯示 21.43，pandas 的 `std()` 會得到 21.93。比較數字之前先確認兩邊用的定義相同，報告裡也寫清楚是哪一種。' },
      ],
    },
    {
      id: 'ml03-dist', title: '分布與離群值：直方圖與箱型圖',
      blocks: [
        { type: 'p', text: '幾個數字相同的資料，形狀可以完全不同，所以還要畫圖看分布（distribution）：哪些值常出現、哪些很少。把資料變成圖來看，就是資料視覺化（data visualization）。看一欄數字最常用的是直方圖（histogram）：把範圍切成等寬的幾組，數每一組有幾筆，畫成長條。' },
        { type: 'p', text: '組數由你決定，而它會改變圖的樣子。下面的探索器一開始把來客數分成 4 組：最左邊的長條最高，有 16 筆，往右是 3、2、1，看起來是「大多數日子人很少」。把「直方圖分成幾組」拉到 10：左邊一大群在 24–52 人之間，中間 52.2–61.6 人那一組是空的，右邊又有一小群在 61.6–80.4 人，最右邊還有孤零零的一天。' },
        { type: 'example', id: 'ml03-x-dist' },
        { type: 'p', text: '資料沒有變，變的是切法。組太少，兩群會被擠成一群；組太多，每一組只剩一兩筆，圖上全是雜訊。所以不要只看一種組數：換幾種，看哪些特徵一直都在。拉到 8 組，中間不再是空的，有 1 筆；拉到 12 組，中間是一段低低的長條。可見「完全空的」只是切法剛好，「中間比兩邊少」才是一直都在的特徵，值得追問：兩群是不是兩種不同的日子？打開第 1 節的資料表對照，右邊那一群全都是假日，落在中間的 52 人是下雨的假日。' },
        { type: 'p', text: '箱型圖（box plot）是另一種看法：盒子從 Q1 到 Q3，裡面的線是中位數，盒子裝著中間那一半資料。盒子外的兩條鬚延伸到「還不算太遠」的最後一個值，更遠的畫成單獨的點，稱為離群值（outlier）。太遠的標準是 1.5 × IQR 規則：小於 Q1 − 1.5 × IQR，或大於 Q3 + 1.5 × IQR。' },
        { type: 'p', text: '用來客數算一次：Q1 是 33.25、Q3 是 49.75，IQR 是 16.5，1.5 倍是 24.75。下界是 33.25 − 24.75 = 8.5，上界是 49.75 + 24.75 = 74.5。只有 118 超出去，是第 21 列。把「欄位」換成營業額：門檻是 473.75 與 9903.75，超出的有第 12 列（34200）與第 21 列（14900）。' },
        { type: 'example', id: 'ml03-e-dist' },
        { type: 'p', text: '沒有畫圖工具時，用 `#` 排成的文字直方圖也夠用。`np.histogram` 和頁面的規則相同：每一組包含左邊界、不含右邊界，最後一組兩邊都包含。資料裡有缺值，所以先用 `~np.isnan` 篩掉，分位數也改用會忽略 `nan` 的 `np.nanquantile`。' },
        { type: 'p', text: '現在有兩個離群值，它們是同一種問題嗎？回到資料表看同一列的其他欄：' },
        { type: 'table', head: ['列', '營業額', '來客數', '每位來客平均花費', '判斷'], rows: [
          ['第 12 列', '34,200 元', '28 人', '1,221 元', '可疑。其他日子每人大約 112–127 元，28 個人不太可能花這麼多；如果是 3,420 元，每人 122 元，就和其他天一樣'],
          ['第 21 列', '14,900 元', '118 人', '126 元', '合理。營業額高是因為人多，那天可能有活動，要問店長'],
        ] },
        { type: 'callout', tone: 'warning', title: '離群值是一個問題，不是自動等於錯誤', text: '1.5 × IQR 規則只告訴你「這個值離其他值很遠」，不知道為什麼。把「欄位」換成繪本，會看到 13 本與 14 本被列為離群值，它們只是假日賣得好，一點也沒錯；刪掉它們，就等於告訴模型「假日不存在」。相反的，打錯的數字也可能藏在正常範圍裡，完全不會被標出來。正確的順序是：標出來、對照其他欄、問知道的人，確認是記錯才修正或排除，並且寫進摘要。' },
      ],
    },
    {
      id: 'ml03-relation', title: '兩欄的關係：散佈圖與相關係數',
      blocks: [
        { type: 'p', text: '看兩欄數字的關係用散佈圖（scatter plot）：每一列是一個點，橫軸一欄、縱軸一欄。點大致由左下往右上，是一起變大；由左上往右下，是一個變大、另一個變小；一團散開，就看不出關係。' },
        { type: 'p', text: '皮爾森相關係數（Pearson correlation coefficient）r 把「多接近一條直線」濃縮成 −1 到 1 的數字：1 是全部落在一條往上的直線上，−1 是往下的直線，0 是沒有直線關係。算法是：每個點的橫軸偏差（減去橫軸平均）乘上縱軸偏差，全部加起來，再除以「橫軸偏差平方和」與「縱軸偏差平方和」相乘後的平方根。用三個點 (1, 2)、(2, 4)、(3, 3) 算一次：橫軸偏差 −1、0、1，縱軸偏差 −1、1、0，乘積是 1、0、0，總和 1；兩個平方和都是 2，相乘開根號是 2；r = 1 ÷ 2 = 0.5。' },
        { type: 'example', id: 'ml03-x-relation' },
        { type: 'p', text: '先看來客數與營業額。人越多賣得越多，是最直覺的關係，探索器卻說 r = 0.238，像是幾乎無關。看圖就知道原因：有一個點高高地掛在左上角，正是第 12 列。下面的 Python 範例把它拿掉再算，r 變成 0.996。22 個點裡的一個點，就能把一條近乎完美的直線說成看不出關係；反過來，一個離得很遠的點，也能讓一團散開的點得到很高的 r。所以不看圖就不要相信 r。' },
        { type: 'p', text: '再把橫軸改成氣溫、縱軸改成露台（有客人坐的露台桌數）：r = −0.011，幾乎是 0。看圖卻有很清楚的形狀：太冷沒人坐，24–26 度最多，太熱又沒人坐，是一座拱橋。r 只量直線，拱橋的左半邊往上、右半邊往下，剛好互相抵消。「r 接近 0」只能說沒有直線關係，不能說沒有關係。' },
        { type: 'example', id: 'ml03-e-corr' },
        { type: 'p', text: '最後把橫軸改成繪本、縱軸改成咖啡，「依類別區分」選日別：r = 0.904，非常高。繪本會讓人想喝咖啡嗎？看兩種形狀的點：平日的點全擠在左下角，假日的點全在右上角。Python 範例把兩群分開算，平日的 r 是 0，假日是 0.106；同一種日子裡，繪本賣得多的那天，咖啡並沒有比較多。讓兩者一起變高的是假日：假日親子客人多，繪本和咖啡就都賣得多。' },
        { type: 'p', text: '這就是「相關不等於因果」（correlation is not causation）。看到 A 與 B 相關，至少有四種可能：A 造成 B；B 造成 A；有一個共同原因同時影響兩者（例如這裡的假日，統計上稱為混淆因素，confounder）；或者只是剛好，筆數少時尤其常見。單看 r 分不出是哪一種。想知道「多擺繪本會不會多賣咖啡」，要真的去試：找一些日子多擺、一些日子不多擺，再比較。' },
        { type: 'callout', tone: 'warning', title: '「r 很高，所以……」後面接的話要小心', text: '「繪本與咖啡的 r 是 0.904，所以多進繪本就能多賣咖啡」是最常見的錯誤。比較安全的寫法是：「繪本與咖啡同時偏高（r = 0.904），但分成平日與假日之後幾乎沒有相關，可能都是假日造成的。」另外，r 也不是斜率：r 高只表示點靠近一條直線，不表示多一個客人會多賺很多錢。' },
        { type: 'callout', tone: 'note', title: '相關還是有用', text: '不是因果，不代表沒有用。假日能讓你猜到今天咖啡會賣得多，對預測來說已經足夠；機器學習的模型大多只學到「一起出現」。只有當你打算改變其中一個、期待另一個跟著變的時候，才一定要問因果。' },
      ],
    },
    {
      id: 'ml03-groups', title: '分組比較：一格錯字怎麼變成錯的結論',
      blocks: [
        { type: 'p', text: '店長的結論來自分組比較：依天氣把日子分開，各組算一個數字。在上一節的探索器按「分組比較」，「依哪一欄分組」選天氣、「比較哪一欄」選營業額，就能重現它：雨天的平均數是 8713.33，晴是 5886.88，「晴天」是 4255。只看平均數，雨天確實最高。' },
        { type: 'p', text: '再看同一張表的其他欄，馬上會發現不對：雨天的中位數只有 3045，是三組裡最低的；最大值是 34200，正是第 12 列。6 個雨天裡有 5 個的營業額不超過 6,150 元，是一格打錯的數字把平均數抬了上去。平均數與中位數給出相反的名次，就是要去找離群值的訊號。' },
        { type: 'p', text: '第 12 列的真正金額還沒查到，這裡先不猜，直接排除它；再刪掉重複的列、把「晴天」併入「晴」，重算一次：' },
        { type: 'example', id: 'ml03-e-group' },
        { type: 'p', text: '整理後，雨天的平均數從 8713.3 變成 3616，名次整個反過來。但還差一步：晴的 16 天裡有 5 天是假日，雨的 5 天裡只有 1 天是。晴天比較高，也可能只是因為假日比較多。只拿平日和平日比，晴的中位數是 4310、雨是 2980，差距還在，只是沒有那麼大。這才是公平的比較：除了天氣，其他條件盡量相同。' },
        { type: 'list', items: [
          '每一組都要寫出筆數。平日的雨天只有 4 天，「雨天少賣一千多元」只是初步觀察，再多記幾週才知道是不是穩定。',
          '平均數與中位數並列；兩者差很多的那一組，先看最大值與最小值。',
          '類別名稱先統一再分組，否則「晴天」會自成一組，讓每一組都變小。',
          '比較兩組之前，先想它們還有什麼不同（假日、季節、活動），能固定的就固定。',
        ] },
        { type: 'callout', tone: 'tip', title: '修正前後各算一次', text: '把「原始資料」與「整理後」的數字並排印出來，別人才看得出你的處理改變了什麼。如果刪掉一列就讓結論翻轉，這件事本身就是最重要的發現，要寫在摘要的最前面。' },
      ],
    },
    {
      id: 'ml03-summary', title: 'EDA 摘要：寫下問題、發現、假設與下一步',
      blocks: [
        { type: 'p', text: 'EDA 的成果不是一堆圖，而是一頁別人看得懂、能檢查的摘要。三個月後你自己也會忘記為什麼刪掉第 12 列，所以每一項都寫出證據。關鍵是把兩種話分開：發現（finding）是資料直接算得出來、別人重算會得到同樣結果的事；假設（assumption）是你推測、但還沒有證實的事。' },
        { type: 'table', head: ['段落', '要寫什麼', '港邊書店的例子'], rows: [
          ['資料是什麼', '一列代表什麼、幾列幾欄、從哪裡來', '24 列、每列一天、9 欄，由店員手動記錄'],
          ['資料問題', '問題、在哪幾列、打算怎麼處理', '第 10、24 列重複，刪除；來客數缺第 5、20 列，氣溫缺第 13 列，先保留；「晴天」2 列併入「晴」'],
          ['可疑的值', '哪一列、為什麼可疑、要問誰', '第 12 列營業額 34,200 元，每位來客 1,221 元，其他列約 118 元；先排除，請店長查收據'],
          ['發現', '數字，加上用了幾列', '整理後 21 列：平日營業額中位數 4,080 元、假日 8,015 元；來客數與營業額 r = 0.996（兩欄都有值的 19 列）'],
          ['假設', '你推測了什麼、怎麼查證', '第 12 列多打了一個 0；第 21 列有活動；繪本與咖啡一起變高是因為假日'],
          ['限制與下一步', '資料不足的地方、接下來做什麼', '雨天的平日只有 4 天，再記一個月；確認問題後再開始訓練模型'],
        ] },
        { type: 'p', text: '前面五節的檢查可以寫成一支程式，換一份新資料就能先跑一次。注意順序：先刪掉重複、排除可疑的列，再算發現；而問題清單裡的列號，用的是整理之前的列號，別人才能對照原始檔案。' },
        { type: 'example', id: 'ml03-e-summary' },
        { type: 'p', text: '程式能找出「離得遠」與「對不上」的列，但「多打了一個 0」這句話是人寫的推測，程式只是把它放在【假設】底下，等店長回答。EDA 摘要寫到這裡就夠了：它不訓練任何模型，卻已經阻止了一個「雨天多排人手」的錯誤決定。缺值要補還是要刪、怎麼把資料整理成可以訓練的樣子，是之後的課會教的資料前處理。' },
        { type: 'callout', tone: 'warning', title: '改了資料，卻沒有留下紀錄', text: '直接在原始檔案上把 34200 改成 3420，是很難追查的錯誤：猜錯了也沒有人知道原本是多少。保留原始檔案不動，所有的刪除與修正都寫在程式裡，並在摘要列出改了哪幾列、為什麼。' },
        { type: 'list', ordered: true, items: [
          '看整張表：一列代表什麼、型別、缺值、重複、類別的寫法。',
          '看一欄：平均數與中位數並列，標準差或 IQR，換幾種組數的直方圖，加上箱型圖。',
          '看兩欄：先看散佈圖，再看 r；分組比較時固定其他條件。',
          '離群值逐一對照其他欄，分成「記錯」、「真的很特別」與「還不知道」。',
          '寫摘要：問題與列號、發現與筆數、假設與查證方法、下一步。',
        ] },
      ],
    },
  ],
  examples: [
    {
      id: 'ml03-e-look', title: '第一眼：大小、型別、缺值、重複與類別',
      description: '`io.StringIO` 把字串當成檔案讀；換成真的檔案時寫 `pd.read_csv("log.csv")`。`df.duplicated()` 標出和前面某一列完全相同的列。',
      code: { Python: code`import io
import pandas as pd

rows = """day,type,weather,visitors,sales
1,平日,晴,34,4050  2,平日,晴,38,4720  3,平日,雨,26,3010
4,平日,晴天,41,4620  5,平日,晴,,4310  6,假日,晴,66,7650
7,假日,晴,71,8640  8,平日,雨,24,2890  9,平日,晴,36,4080
9,平日,晴,36,4080  10,平日,晴,39,4700  11,平日,雨,28,34200
12,平日,晴,43,5210  13,假日,晴,74,8380  14,假日,雨,52,6150
15,平日,晴,35,4130  16,平日,晴,37,4390  17,平日,晴天,33,3890
18,平日,雨,25,2950  19,平日,雨,,3080  20,假日,晴,118,14900
21,假日,晴,62,7020  22,平日,晴,30,3540  16,平日,晴,37,4390
""".split()
df = pd.read_csv(io.StringIO("\n".join(rows)))

print("shape:", df.shape)
for name in df.columns:
    print(f"{name:9}{str(df[name].dtype):9}missing {df[name].isna().sum()}")
repeated = df.index[df.duplicated()] + 1
print("repeated rows:", repeated.tolist())
print("days:", df["day"].nunique(), "different")
print("weather:", df["weather"].value_counts().to_dict())` },
      output: 'shape: (24, 5)\nday      int64    missing 0\ntype     str      missing 0\nweather  str      missing 0\nvisitors float64  missing 2\nsales    int64    missing 0\nrepeated rows: [10, 24]\ndays: 22 different\nweather: {\'晴\': 16, \'雨\': 6, \'晴天\': 2}',
    },
    {
      id: 'ml03-e-center', title: '平均數、中位數、標準差與四分位數',
      description: '同樣五個數，把 18 打錯成 180，比較哪些統計量會變；再比較 NumPy、pandas 與標準函式庫的定義。',
      code: { Python: code`import statistics
import numpy as np
import pandas as pd

cups = [12, 14, 15, 16, 18]
typo = [12, 14, 15, 16, 180]
for name, data in [("cups", cups), ("typo", typo)]:
    q1, median, q3 = np.quantile(data, [0.25, 0.5, 0.75])
    print(f"{name}: mean {np.mean(data):.1f}, median {median:.1f}")
    print(f"  sd {np.std(data):.3f}, sample sd {np.std(data, ddof=1):.3f}")
    print(f"  Q1 {q1:.1f}, Q3 {q3:.1f}, IQR {q3 - q1:.1f}")

print(f"NumPy std     {np.std(cups):.3f}")
print(f"pandas std    {pd.Series(cups).std():.3f}")
print(f"pstdev/stdev  {statistics.pstdev(cups):.3f} / {statistics.stdev(cups):.3f}")
print("pandas    ", pd.Series(cups).quantile([0.25, 0.75]).tolist())
print("exclusive ", statistics.quantiles(cups, n=4))
print("inclusive ", statistics.quantiles(cups, n=4, method="inclusive"))` },
      output: 'cups: mean 15.0, median 15.0\n  sd 2.000, sample sd 2.236\n  Q1 14.0, Q3 16.0, IQR 2.0\ntypo: mean 47.4, median 15.0\n  sd 66.313, sample sd 74.140\n  Q1 14.0, Q3 16.0, IQR 2.0\nNumPy std     2.000\npandas std    2.236\npstdev/stdev  2.000 / 2.236\npandas     [14.0, 16.0]\nexclusive  [13.0, 15.0, 17.0]\ninclusive  [14.0, 15.0, 16.0]',
    },
    {
      id: 'ml03-e-dist', title: '文字直方圖與 1.5 × IQR 規則',
      description: '同一欄來客數分成 4 組與 10 組，再找出來客數與營業額的離群值。列號從 1 開始，和頁面的資料表相同。',
      code: { Python: code`import numpy as np

visitors = np.array([34, 38, 26, 41, np.nan, 66, 71, 24, 36, 36, 39, 28,
                     43, 74, 52, 35, 37, 33, 25, np.nan, 118, 62, 30, 37])
sales = np.array([4050, 4720, 3010, 4620, 4310, 7650, 8640, 2890, 4080, 4080, 4700, 34200,
                  5210, 8380, 6150, 4130, 4390, 3890, 2950, 3080, 14900, 7020, 3540, 4390])

def show(values, bins):
    known = values[~np.isnan(values)]
    counts, edges = np.histogram(known, bins=bins)
    print(f"{bins} bins")
    for n, low, high in zip(counts, edges[:-1], edges[1:]):
        print(f"{low:6.1f} -{high:6.1f} |{'#' * n}")

def outliers(name, values):
    q1, q3 = np.nanquantile(values, [0.25, 0.75])
    low, high = q1 - 1.5 * (q3 - q1), q3 + 1.5 * (q3 - q1)
    out = [(i + 1, int(v)) for i, v in enumerate(values) if v < low or v > high]
    print(f"{name}: fences {low:.2f} and {high:.2f}")
    print("  (row, value):", out)
    return out

show(visitors, 4)
show(visitors, 10)
odd_visitors = outliers("visitors", visitors)
odd_sales = outliers("sales", sales)` },
      output: '4 bins\n  24.0 -  47.5 |################\n  47.5 -  71.0 |###\n  71.0 -  94.5 |##\n  94.5 - 118.0 |#\n10 bins\n  24.0 -  33.4 |######\n  33.4 -  42.8 |#########\n  42.8 -  52.2 |##\n  52.2 -  61.6 |\n  61.6 -  71.0 |##\n  71.0 -  80.4 |##\n  80.4 -  89.8 |\n  89.8 -  99.2 |\n  99.2 - 108.6 |\n 108.6 - 118.0 |#\nvisitors: fences 8.50 and 74.50\n  (row, value): [(21, 118)]\nsales: fences 473.75 and 9903.75\n  (row, value): [(12, 34200), (21, 14900)]',
    },
    {
      id: 'ml03-e-corr', title: '相關係數的三個陷阱',
      description: '一個離群值、一條彎的關係、一個共同原因。`Series.corr` 預設就是皮爾森相關係數，缺值的列會自動略過。平日的 r 剛好是 0，電腦用小數一步步加出來的卻是 0.00000000000000001 這種極小的誤差，是正是負要看電腦；格式裡的 `z` 讓四捨五入後的 `-0.000` 也印成 `0.000`。',
      code: { Python: code`import pandas as pd

df = pd.DataFrame({
    "visitors": [34, 38, 26, 41, None, 66, 71, 24, 36, 36, 39, 28,
                 43, 74, 52, 35, 37, 33, 25, None, 118, 62, 30, 37],
    "sales": [4050, 4720, 3010, 4620, 4310, 7650, 8640, 2890, 4080, 4080, 4700, 34200,
              5210, 8380, 6150, 4130, 4390, 3890, 2950, 3080, 14900, 7020, 3540, 4390],
    "temp": [19, 21, 17, 23, 25, 27, 29, 20, 22, 22, 24, 18,
             None, 31, 26, 28, 30, 32, 23, 21, 25, 29, 33, 30],
    "terrace": [5, 7, 3, 8, 9, 8, 7, 6, 8, 8, 9, 4, 8, 5, 9, 8, 6, 4, 8, 7, 9, 7, 4, 6],
    "books": [3, 2, 4, 5, 1, 11, 9, 3, 4, 4, 2, 1, 5, 13, 12, 4, 1, 3, 5, 2, 10, 14, 3, 1],
    "coffee": [14, 17, 12, 13, 15, 30, 31, 11, 16, 16, 12, 13,
               17, 29, 33, 11, 14, 15, 14, 16, 29, 31, 12, 14],
}, index=range(1, 25))
holiday = df.index.isin([6, 7, 14, 15, 21, 22])

def r(table, a, b):
    return f"{table[a].corr(table[b]):z.3f}"

print("visitors, sales:", r(df, "visitors", "sales"))
print("  without row 12:", r(df.drop(index=12), "visitors", "sales"))
print("temp, terrace:  ", r(df, "temp", "terrace"))
print("books, coffee:  ", r(df, "books", "coffee"))
print("  weekdays only:", r(df[~holiday], "books", "coffee"))
print("  holidays only:", r(df[holiday], "books", "coffee"))` },
      output: 'visitors, sales: 0.238\n  without row 12: 0.996\ntemp, terrace:   -0.011\nbooks, coffee:   0.904\n  weekdays only: 0.000\n  holidays only: 0.106',
    },
    {
      id: 'ml03-e-group', title: '依天氣比較營業額：整理前、整理後、只看平日',
      description: '`groupby("weather")` 分組，`agg` 一次算三個統計量。整理的步驟：刪重複、統一寫法、排除第 11 天（第 12 列）。',
      code: { Python: code`import io
import pandas as pd

rows = """day,type,weather,sales
1,平日,晴,4050  2,平日,晴,4720  3,平日,雨,3010  4,平日,晴天,4620
5,平日,晴,4310  6,假日,晴,7650  7,假日,晴,8640  8,平日,雨,2890
9,平日,晴,4080  9,平日,晴,4080  10,平日,晴,4700  11,平日,雨,34200
12,平日,晴,5210  13,假日,晴,8380  14,假日,雨,6150  15,平日,晴,4130
16,平日,晴,4390  17,平日,晴天,3890  18,平日,雨,2950  19,平日,雨,3080
20,假日,晴,14900  21,假日,晴,7020  22,平日,晴,3540  16,平日,晴,4390
""".split()
df = pd.read_csv(io.StringIO("\n".join(rows)))

def by_weather(title, table):
    print(title)
    result = table.groupby("weather")["sales"].agg(["count", "mean", "median"])
    for name, row in result.iterrows():
        print(f"  {name}: {row['count']:.0f} days, mean {row['mean']:.1f}, median {row['median']:.0f}")
    return result

raw = by_weather("as recorded", df)
clean = df.drop_duplicates().replace({"weather": {"晴天": "晴"}})
clean = clean[clean["day"] != 11]
fixed = by_weather("cleaned", clean)
weekdays = by_weather("cleaned, weekdays", clean[clean["type"] == "平日"])` },
      output: 'as recorded\n  晴: 16 days, mean 5886.9, median 4545\n  晴天: 2 days, mean 4255.0, median 4255\n  雨: 6 days, mean 8713.3, median 3045\ncleaned\n  晴: 16 days, mean 5889.4, median 4660\n  雨: 5 days, mean 3616.0, median 3010\ncleaned, weekdays\n  晴: 11 days, mean 4330.9, median 4310\n  雨: 4 days, mean 2982.5, median 2980',
    },
    {
      id: 'ml03-e-summary', title: '印出一份 EDA 摘要',
      description: '先列出資料問題，再用整理後的資料算發現，最後寫下假設。`per_visitor` 是每位來客的平均花費，用來分辨「人多所以賣得多」與「數字記錯」。',
      code: { Python: code`import io
import pandas as pd

rows = """day,type,weather,visitors,sales
1,平日,晴,34,4050  2,平日,晴,38,4720  3,平日,雨,26,3010
4,平日,晴天,41,4620  5,平日,晴,,4310  6,假日,晴,66,7650
7,假日,晴,71,8640  8,平日,雨,24,2890  9,平日,晴,36,4080
9,平日,晴,36,4080  10,平日,晴,39,4700  11,平日,雨,28,34200
12,平日,晴,43,5210  13,假日,晴,74,8380  14,假日,雨,52,6150
15,平日,晴,35,4130  16,平日,晴,37,4390  17,平日,晴天,33,3890
18,平日,雨,25,2950  19,平日,雨,,3080  20,假日,晴,118,14900
21,假日,晴,62,7020  22,平日,晴,30,3540  16,平日,晴,37,4390
""".split()
df = pd.read_csv(io.StringIO("\n".join(rows)))
df.index += 1

copies = df.index[df.duplicated()].tolist()
gaps = df.index[df["visitors"].isna()].tolist()
q1, q3 = df["sales"].quantile([0.25, 0.75])
odd = df[df["sales"] > q3 + 1.5 * (q3 - q1)]
per_visitor = df["sales"] / df["visitors"]
wrong = [row for row in odd.index if per_visitor[row] > 3 * per_visitor.median()]

clean = df.drop(index=copies + wrong).replace({"weather": {"晴天": "晴"}})
median = clean.groupby("type")["sales"].median()
r = clean["visitors"].corr(clean["sales"])

print("【資料問題】")
print("重複的列:", copies)
print("缺少來客數的列:", gaps)
print("天氣的寫法:", df["weather"].value_counts().to_dict())
print(f"營業額離群的列: {odd.index.tolist()}，門檻 {q3 + 1.5 * (q3 - q1):.2f}")
for row in odd.index:
    print(f"  第 {row} 列: 每位來客 {per_visitor[row]:.0f} 元（中位數 {per_visitor.median():.0f} 元）")
print(f"【發現】整理後 {len(clean)} 列")
print(f"營業額中位數: 平日 {median['平日']:.0f} 元，假日 {median['假日']:.0f} 元")
print(f"來客數與營業額: r = {r:.3f}")
print("【假設】")
print(f"第 {wrong} 列多打了一個 0，要對收據確認")` },
      output: '【資料問題】\n重複的列: [10, 24]\n缺少來客數的列: [5, 20]\n天氣的寫法: {\'晴\': 16, \'雨\': 6, \'晴天\': 2}\n營業額離群的列: [12, 21]，門檻 9903.75\n  第 12 列: 每位來客 1221 元（中位數 118 元）\n  第 21 列: 每位來客 126 元（中位數 118 元）\n【發現】整理後 21 列\n營業額中位數: 平日 4080 元，假日 8015 元\n來客數與營業額: r = 0.996\n【假設】\n第 [12] 列多打了一個 0，要對收據確認',
    },
  ],
  exercises: [
    {
      id: 'ml03-c-describe', title: '描述一欄數字',
      statement: '讀入一行以空白分開的資料，每一項是一個數字，或以 `NA` 表示缺值。印出筆數、缺值數、平均數、中位數、標準差與四分位數。標準差用 pandas 的定義（除以 n − 1），四分位數用線性內插。',
      inputFormat: '一行，至少一項，以空白分開；每一項是數字或 `NA`。',
      outputFormat: '依序印出 `count`、`missing`、`mean`、`median`、`sd`、`Q1`、`Q3`，每行一項，項目名稱與數值以一個空白分開；`count` 與 `missing` 是整數，其餘四捨五入到小數兩位。`count` 不含缺值。只有一個數字時，標準差那一行印 `sd -`。一個數字都沒有時，印完前兩行後印 `no data`。',
      constraints: ['項目數 1–1000', '數字的絕對值不超過 1,000,000', '只能使用標準函式庫、NumPy 與 pandas'],
      samples: [
        { kind: 'normal', input: '12 14 NA 15 16 18\n', output: 'count 5\nmissing 1\nmean 15.00\nmedian 15.00\nsd 2.24\nQ1 14.00\nQ3 16.00', note: '5 個數字、1 個缺值。平均 15，離差平方和 20，除以 4 再開根號是 2.236。' },
      ],
      tests: [
        { kind: 'normal', input: '12 14 15 16 180\n', output: 'count 5\nmissing 0\nmean 47.40\nmedian 15.00\nsd 74.14\nQ1 14.00\nQ3 16.00', note: '一個很大的值：平均數與標準差被拉走，中位數與四分位數沒有變。' },
        { kind: 'normal', input: '10 40 20 30\n', output: 'count 4\nmissing 0\nmean 25.00\nmedian 25.00\nsd 12.91\nQ1 17.50\nQ3 32.50', note: '沒有排序，而且要內插：Q1 是 17.50。用 statistics.quantiles 的預設算法會得到 12.50。' },
        { kind: 'edge', input: '0 -3.5 2.25 -3.5\n', output: 'count 4\nmissing 0\nmean -1.19\nmedian -1.75\nsd 2.82\nQ1 -3.50\nQ3 0.56', note: '負數、小數、重複的值，以及真的是 0 的值（0 不是缺值）。' },
        { kind: 'edge', input: '7\n', output: 'count 1\nmissing 0\nmean 7.00\nmedian 7.00\nsd -\nQ1 7.00\nQ3 7.00', note: '只有一個數字：除以 n − 1 會是除以 0，所以標準差印 -。' },
        { kind: 'error', input: 'NA NA\n', output: 'count 0\nmissing 2\nno data', note: '全部都是缺值，沒有東西可以計算。' },
      ],
      hints: [
        '先把不是 `NA` 的項目轉成 `float`，放進 `pd.Series(..., dtype=float)`；缺值數是項目數減去筆數。',
        '`values.quantile([0.25, 0.75])` 一次取得 Q1 與 Q3；`values.std()` 已經是除以 n − 1。',
        '先處理沒有數字的情況，再處理只有一個數字的情況。',
      ],
      solution: { Python: code`import pandas as pd

tokens = input().split()
values = pd.Series([float(t) for t in tokens if t != "NA"], dtype=float)
print("count", len(values))
print("missing", len(tokens) - len(values))
if values.empty:
    print("no data")
else:
    q1, q3 = values.quantile([0.25, 0.75])
    print(f"mean {values.mean():.2f}")
    print(f"median {values.median():.2f}")
    print("sd -" if len(values) == 1 else f"sd {values.std():.2f}")
    print(f"Q1 {q1:.2f}")
    print(f"Q3 {q3:.2f}")` },
      judge: 'none',
    },
    {
      id: 'ml03-c-corr', title: '分組之後還相關嗎',
      statement: '讀入一份 CSV，有 `group`、`x`、`y` 三欄。先算全部資料裡 x 與 y 的相關係數，再分別算每一組裡的相關係數，檢查相關是不是由分組造成的。有任何一格缺值的列不列入計算。',
      inputFormat: '標準輸入是一份 CSV，第一行是 `group,x,y`，之後每行一列；空的格子是缺值。',
      outputFormat: '第一行印 `all` 與全部資料的 r；之後每一組印一行組名與 r，依組名的字母順序。r 四捨五入到小數三位，結果是 0 時印 `0.000`，不印 `-0.000`。剩下不到兩列，或 x、y 其中一欄的值全部相同時，r 無法計算，印 `-`。',
      constraints: ['去掉有缺值的列之後，至少有一列資料', '組名是英文小寫字母', '只能使用標準函式庫、NumPy 與 pandas'],
      samples: [
        { kind: 'normal', input: 'group,x,y\nweekday,3,14\nweekday,2,13\nweekday,4,12\nweekday,1,13\nholiday,11,30\nholiday,9,31\nholiday,13,29\nholiday,12,33\nholiday,10,29\nholiday,14,31\n', output: 'all 0.939\nholiday 0.106\nweekday -0.316', note: '全部一起算 r 很高；同一種日子裡，x 大的那天 y 並沒有比較大。' },
      ],
      tests: [
        { kind: 'normal', input: 'group,x,y\na,1,1\na,2,3\na,3,2\na,30,30\nb,9,9\n', output: 'all 0.998\na 0.998\nb -', note: '一個很遠的點讓 r 接近 1；b 組只有一列，無法計算。' },
        { kind: 'edge', input: 'group,x,y\na,-2,4\na,-1,1\na,0,0\na,1,1\na,2,4\n', output: 'all 0.000\na 0.000', note: '完美的拋物線：y 完全由 x 決定，r 卻是 0。' },
        { kind: 'edge', input: 'group,x,y\na,1,10\na,2,20\na,,30\na,4,40\nb,5,7\nb,6,7\nb,8,7\n', output: 'all -0.302\na 1.000\nb -', note: '有一列缺值；b 組的 y 全部相同，印 -。' },
      ],
      errorPolicy: '輸入保證是有這三欄的 CSV，x 與 y 的格子是數字或空的，所以沒有錯誤輸入；無法計算的情況（筆數太少、值全部相同）在邊界測資中檢查。',
      hints: [
        '`pd.read_csv(sys.stdin).dropna()` 讀入資料並去掉有缺值的列。',
        '`df.groupby("group")` 可以直接用在 for 迴圈裡，每次得到組名與那一組的表，順序就是組名的順序。',
        '計算之前先檢查列數與 `nunique()`（有幾種不同的值）。',
        '印 r 用 `f"{value:z.3f}"`：`.3f` 是小數三位，前面的 `z` 讓 `-0.000` 印成 `0.000`。',
      ],
      solution: { Python: code`import sys
import pandas as pd

df = pd.read_csv(sys.stdin).dropna()

def r(table):
    if len(table) < 2 or table["x"].nunique() == 1 or table["y"].nunique() == 1:
        return "-"
    return f"{table['x'].corr(table['y']):z.3f}"

print("all", r(df))
for name, table in df.groupby("group"):
    print(name, r(table))` },
      judge: 'none',
    },
    {
      id: 'ml03-c-report', title: '自動產生資料檢查報告',
      statement: '讀入一份 CSV，有 `day`、`weather`、`sales` 三欄，印出資料檢查報告：重複的列、缺少營業額的列、要查證的離群值，以及營業額的平均數與中位數。離群值只是列出來等人查證，不可以刪除，所以平均數與中位數仍然包含它們；重複的列則要先拿掉，再做其他檢查。',
      inputFormat: '標準輸入是一份 CSV，第一行是 `day,weather,sales`，之後每行一列；`sales` 可能是空的。',
      outputFormat: '第一行 `rows` 與列數（不含標題列）。第二行 `repeated:` 與重複的列號。第三行 `missing:` 與缺少 `sales` 的列號（不含重複的列）。去掉重複與缺值後，如果沒有任何營業額，印 `no data` 就結束；否則第四行 `to check:` 與離群值的列號，再印 `mean` 與 `median`，四捨五入到小數兩位。列號是原始資料的列號，從 1 開始，以空白分開；沒有時印 `none`。離群值是小於 Q1 − 1.5 × IQR 或大於 Q3 + 1.5 × IQR 的值，剛好等於門檻不算。',
      constraints: ['列數 0–1000', '`sales` 是數字或空的', '只能使用標準函式庫、NumPy 與 pandas'],
      samples: [
        { kind: 'normal', input: 'day,weather,sales\n1,sunny,4050\n2,sunny,4720\n3,rain,3010\n4,sunny,\n5,sunny,4080\n5,sunny,4080\n6,rain,34200\n7,sunny,3890\n', output: 'rows 8\nrepeated: 6\nmissing: 4\nto check: 7\nmean 8991.67\nmedian 4065.00', note: '第 6 列和第 5 列相同；第 4 列沒有營業額；第 7 列要查證，但平均數仍然包含它。' },
      ],
      tests: [
        { kind: 'normal', input: 'day,weather,sales\n1,sunny,50\n2,sunny,52\n3,rain,\n4,sunny,48\n5,sunny,51\n6,rain,2\n7,sunny,49\n8,sunny,50\n2,sunny,52\n2,rain,52\n', output: 'rows 10\nrepeated: 9\nmissing: 3\nto check: 6\nmean 44.25\nmedian 50.00', note: '離群值在偏小的一邊；第 9 列重複，第 10 列同一天但天氣不同，不算重複。' },
        { kind: 'edge', input: 'day,weather,sales\n1,sunny,40\n2,rain,10\n3,sunny,20\n4,sunny,30\n5,sunny,100\n5,sunny,100\n', output: 'rows 6\nrepeated: 6\nmissing: none\nto check: 5\nmean 40.00\nmedian 30.00', note: '先拿掉重複，100 才會被列為離群值；連重複一起算，門檻會變成 178.75。' },
        { kind: 'edge', input: 'day,weather,sales\n1,sunny,10\n2,rain,20\n3,sunny,30\n4,sunny,40\n5,sunny,70\n', output: 'rows 5\nrepeated: none\nmissing: none\nto check: none\nmean 34.00\nmedian 30.00', note: '70 剛好等於上界 40 + 1.5 × 20，不算離群值。' },
        { kind: 'edge', input: 'day,weather,sales\n1,rain,500\n', output: 'rows 1\nrepeated: none\nmissing: none\nto check: none\nmean 500.00\nmedian 500.00', note: '只有一列：IQR 是 0，值剛好等於門檻。' },
        { kind: 'error', input: 'day,weather,sales\n1,sunny,\n2,rain,\n2,rain,\n', output: 'rows 3\nrepeated: 3\nmissing: 1 2\nno data', note: '沒有任何營業額；重複的缺值列只列在 repeated。' },
        { kind: 'error', input: 'day,weather,sales\n', output: 'rows 0\nrepeated: none\nmissing: none\nno data', note: '只有標題列，一列資料也沒有。' },
      ],
      hints: [
        '`df.index += 1` 讓列號從 1 開始；之後用 `drop_duplicates()` 與 `dropna()` 篩選，原本的列號會跟著留下來。',
        '順序很重要：先找重複，再用拿掉重複之後的表找缺值與離群值。',
        '把「一串列號變成文字，沒有就印 none」寫成一個函式，三行都用它。',
      ],
      solution: { Python: code`import sys
import pandas as pd

df = pd.read_csv(sys.stdin)
df.index += 1

def show(rows):
    return " ".join(str(row) for row in rows) or "none"

print("rows", len(df))
print("repeated:", show(df.index[df.duplicated()]))
kept = df.drop_duplicates()
print("missing:", show(kept.index[kept["sales"].isna()]))
sales = kept["sales"].dropna()
if sales.empty:
    print("no data")
else:
    q1, q3 = sales.quantile([0.25, 0.75])
    reach = 1.5 * (q3 - q1)
    odd = (sales < q1 - reach) | (sales > q3 + reach)
    print("to check:", show(sales.index[odd]))
    print(f"mean {sales.mean():.2f}")
    print(f"median {sales.median():.2f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml03-q-typo', prompt: '五天的來客數是 72、75、78、80、85，輸入時把 85 誤打成 850。下列哪一個統計量完全不受影響？',
      options: ['平均數', '中位數', '標準差', '最大值減最小值（全距）'],
      answer: 1, explanation: '排序後正中間的值仍然是 78，中位數不變。平均數從 78 變成 231；標準差（除以 n）從大約 4.4 變成大約 309.5；全距從 13 變成 778。後三者都用到了最大值的大小，中位數只看排在中間的是誰。',
    },
    {
      id: 'ml03-q-std', prompt: '下面兩行對同樣三個數算標準差，為什麼結果不同？',
      code: { language: 'Python', text: 'print(round(float(np.std([2, 4, 6])), 3))            # 1.633\nprint(round(float(pd.Series([2, 4, 6]).std()), 3))   # 2.0' },
      options: [
        'pandas 會先去掉離群值再計算',
        'NumPy 印出的其實是變異數，還沒有開根號',
        '浮點數的誤差，筆數變多之後差距會越來越大',
        'NumPy 預設除以 n，pandas 預設除以 n − 1',
      ],
      answer: 3, explanation: '離差平方和是 8：除以 3 再開根號是 1.633，除以 2 再開根號是 2。pandas 不會自動去掉離群值；變異數（除以 n）是 2.667，不是 1.633；這也不是浮點誤差，而且筆數越多，n 與 n − 1 越接近，差距會變小而不是變大。',
    },
    {
      id: 'ml03-q-bins', prompt: '同一欄來客數，分成 4 組時像一座往右下降的坡，分成 10 組時看得出兩群。該怎麼解讀？',
      options: [
        '兩張圖都對，組數會改變看到的形狀；多換幾種組數，再用分組檢查兩群的線索',
        '4 組的圖才對，組數越少越能看出整體的趨勢',
        '10 組的圖才對，組數越多越精確，所以應該用最多的組數',
        '其中一張一定算錯了，同一份資料只會有一種直方圖',
      ],
      answer: 0, explanation: '直方圖的組數是人選的，兩張都是正確的計數。組太少會把兩群擠在一起，組太多則每組只剩一兩筆、全是雜訊，所以沒有「越少越好」或「越多越好」；換幾種組數都還在的特徵才值得追，例如用平日與假日分組去檢查。',
    },
    {
      id: 'ml03-q-iqr', prompt: '一欄資料的 Q1 是 20、Q3 是 32。依 1.5 × IQR 規則，1、5、48、52 這四個值裡，哪些是離群值？',
      options: ['只有 52', '48 與 52', '1 與 52', '四個都是'],
      answer: 2, explanation: 'IQR 是 32 − 20 = 12，1.5 倍是 18。下界是 20 − 18 = 2，上界是 32 + 18 = 50，所以 1 與 52 超出。只答 52 是忘了下界；答 48 與 52，多半是只用 1 × IQR，把上界算成 44；超出盒子（小於 Q1 或大於 Q3）並不等於離群值，所以不是四個都是。',
    },
    {
      id: 'ml03-q-zero', prompt: '氣溫與露台桌數的相關係數是 −0.011。下列哪一個說法正確？',
      options: [
        '氣溫對露台完全沒有影響，建模時可以直接刪掉氣溫這一欄',
        '氣溫越高，露台的客人越少，只是影響很小',
        '資料一定有離群值，修正之後 r 就會變高',
        '兩欄沒有明顯的直線關係，要看散佈圖才知道有沒有別的關係',
      ],
      answer: 3, explanation: 'r 只量直線關係。這裡的散佈圖是一座拱橋：太冷、太熱都沒人坐，r 卻接近 0，所以不能說「完全沒有影響」而刪掉這一欄。−0.011 幾乎就是 0，不能解讀成「越熱越少」；r 低也可能因為關係是彎的，不一定有離群值。',
    },
    {
      id: 'ml03-q-cause', prompt: '繪本與咖啡的銷量 r = 0.904，店長想多進繪本來帶動咖啡。下列哪一個證據最能說明「假日才是共同的原因」？',
      options: [
        '繪本的平均銷量比咖啡少',
        '分成平日與假日分別計算，兩組的 r 都接近 0',
        'r 沒有到 1，還有 0.096 無法解釋',
        '把橫軸與縱軸對調之後，r 還是 0.904',
      ],
      answer: 1, explanation: '把假日固定住之後相關就消失，表示兩者一起變高是因為「那天是不是假日」。銷量誰多誰少和是否相關無關；r 沒有到 1 很正常，而且 1 − r 不是「無法解釋的比例」；對調兩軸 r 本來就不變，對任何資料都成立，所以不能說明任何原因。',
    },
    {
      id: 'ml03-q-outlier', prompt: '某一天的營業額被箱型圖列為離群值。EDA 時最適合先做什麼？',
      options: [
        '標記起來，對照同一天的來客數等其他欄，再向記錄的人查證',
        '直接刪掉，離群值就是錯誤的資料',
        '改成該欄的平均數，這樣筆數才不會變少',
        '不用理它，模型會自己忽略離群值',
      ],
      answer: 0, explanation: '離群值只是離其他值很遠，可能是打錯，也可能是真的很特別的一天，要有其他證據才能分辨。直接刪掉可能刪掉真實而重要的日子；換成平均數是用猜的數字蓋掉紀錄，而且平均數本身已經被它拉走；許多模型會受極端值影響，不會自動忽略。',
    },
    {
      id: 'ml03-q-dup', prompt: '下面的程式印出多少？',
      code: { language: 'Python', text: 'df = pd.DataFrame({"day":   [1, 2, 2, 3, 2],\n                   "sales": [5, 7, 7, 9, 8]})\nprint(df.duplicated().sum())' },
      options: ['3', '2', '1', '0'],
      answer: 2, explanation: '`duplicated()` 要求每一格都和前面某一列相同。第三列 (2, 7) 和第二列完全相同，標成 True；最後一列 (2, 8) 雖然也是第 2 天，營業額不同，不算重複。答 3 是把所有第 2 天都算進去；答 2 是只看 `day` 這一欄；第一次出現的那一列不會被標，但後面的會，所以也不是 0。',
    },
  ],
  ml: {
    datasets: [LOG],
    explorers: [
      {
        id: 'ml03-x-look', title: '第一眼：整張表與各欄的摘要', dataset: 'ml03-log', views: ['table', 'summary'],
        description: '「資料表」按「顯示全部 24 列」看每一列；「摘要統計」看各欄的筆數、缺值與統計量。找找看哪裡不對勁。',
      },
      {
        id: 'ml03-x-dist', title: '一欄的形狀：直方圖與箱型圖', dataset: 'ml03-log', views: ['distribution'], start: { column: 'visitors', bins: 4 },
        description: '拉動「直方圖分成幾組」，看來客數的形狀怎麼變；再把「欄位」換成營業額與繪本，看箱型圖把哪幾列列為離群值。',
      },
      {
        id: 'ml03-x-relation', title: '兩欄的關係與分組比較', dataset: 'ml03-log', views: ['relation', 'groups'], start: { x: 'visitors', y: 'sales', by: 'weather', column: 'sales' },
        description: '依序看三組：來客數與營業額、氣溫與露台、繪本與咖啡（「依類別區分」選日別）。「分組比較」是下一節要用的。',
      },
    ],
    exercises: [
      {
        id: 'ml03-p-problems', kind: 'table', title: '找出這份資料的三個問題',
        statement: '書店的紀錄裡有重複的列、缺值，以及記錯的營業額。用第 1 節的探索器「第一眼」（「資料表」按「顯示全部 24 列」，以及「摘要統計」）和第 3 節的探索器「一欄的形狀」（「欄位」選營業額）找出來。列號是表格最左邊的「列」。',
        blanks: [
          { id: 'twice', label: '和前面某一列完全相同的列（列號）', query: { of: 'duplicates', dataset: 'ml03-log' }, answer: '10、24' },
          { id: 'gaps', label: '缺少來客數的列（列號）', query: { of: 'missing-rows', dataset: 'ml03-log', column: 'visitors' }, answer: '5、20' },
          { id: 'columns', label: '有缺值的欄位（欄名，不含單位）', query: { of: 'missing-columns', dataset: 'ml03-log' }, answer: '氣溫、來客數' },
          { id: 'odd', label: '營業額被列為離群值的列（列號）', query: { of: 'outliers', dataset: 'ml03-log', column: 'sales' }, answer: '12、21' },
        ],
        hints: ['資料表裡「第幾天」出現兩次相同數字的地方，比一比那兩列的每一格；要填的是後面出現的那一列。', '「摘要統計」的缺值欄告訴你哪幾欄有缺；回到資料表找「（缺）」在哪幾列。', '離群值的列號寫在箱型圖下面的那段文字裡。'],
        explanation: '第 10 列重複第 9 列（第 9 天），第 24 列重複第 17 列（第 16 天）；來客數缺第 5、20 列，氣溫缺第 13 列。營業額有兩個離群值，但性質不同：第 12 列的 28 個客人不太可能花 34,200 元，多半是記錯；第 21 列有 118 個客人，14,900 元是合理的。',
        mistakes: [
          { answer: { twice: '9、17', gaps: '5、20', columns: '氣溫、來客數', odd: '12、21' }, why: '把第一次出現的列當成重複的列；該刪的是後面多記的那一列。' },
          { answer: { twice: '10、24', gaps: '5、20', columns: '氣溫、來客數', odd: '12' }, why: '只填了記錯的那一列；第 21 列雖然合理，依 1.5 × IQR 規則一樣被列為離群值。' },
          { answer: { twice: '10、24', gaps: '5、20', columns: '來客數', odd: '12、21' }, why: '漏看氣溫欄的缺值。' },
        ],
      },
      {
        id: 'ml03-p-describe', kind: 'table', title: '描述營業額與來客數',
        statement: '用第 1 節的探索器切到「摘要統計」，讀出營業額的平均數與中位數，並用 Q1 與 Q3 算出 IQR。再到第 3 節的探索器，「欄位」選來客數、「直方圖分成幾組」拉到 10，打開「直方圖的數字（10 組）」。容許誤差 0.5。',
        blanks: [
          { id: 'mean', label: '營業額的平均數', query: { of: 'stat', dataset: 'ml03-log', column: 'sales', stat: 'mean' }, answer: 6457.5, tolerance: 0.5 },
          { id: 'median', label: '營業額的中位數', query: { of: 'stat', dataset: 'ml03-log', column: 'sales', stat: 'median' }, answer: 4390, tolerance: 0.5 },
          { id: 'iqr', label: '營業額的 IQR', query: { of: 'stat', dataset: 'ml03-log', column: 'sales', stat: 'iqr' }, answer: 2357.5, tolerance: 0.5 },
          { id: 'bin', label: '來客數分成 10 組時，第 2 組的筆數', query: { of: 'bin', dataset: 'ml03-log', column: 'visitors', bins: 10, bin: 2 }, answer: 9 },
        ],
        hints: ['IQR = Q3 − Q1，兩個數字都在「摘要統計」的營業額那一列。', '第 2 組是 33.4–42.8 人。'],
        explanation: 'Q1 是 4010、Q3 是 6367.5，IQR 是 2357.5。平均數 6457.5 比 Q3 還大：一半以上、甚至四分之三的日子都不到「平均」，這就是被離群值拉走的平均數。來客數的第 2 組（33.4–42.8 人）有 9 筆，是最高的一組，一般的平日都在這裡。',
        mistakes: [
          { answer: { mean: '4390', median: '6457.5', iqr: '2357.5', bin: '9' }, why: '把平均數與中位數看反了。' },
          { answer: { mean: '6457.5', median: '4390', iqr: '31310', bin: '9' }, why: '用最大值減最小值，那是全距，不是 IQR。' },
          { answer: { mean: '6457.5', median: '4390', iqr: '2357.5', bin: '3' }, why: '組數停在 4 組，看的是 4 組時的第 2 組。' },
        ],
      },
      {
        id: 'ml03-p-relation', kind: 'table', title: '相關係數與分組比較',
        statement: '用第 4 節的探索器「兩欄的關係與分組比較」。在「兩欄關係」讀出兩個相關係數（要含正負號，容許誤差 0.01）；再切到「分組比較」，「依哪一欄分組」選天氣、「比較哪一欄」選營業額，填組名。',
        blanks: [
          { id: 'sales', label: '來客數與營業額的相關係數', query: { of: 'correlation', dataset: 'ml03-log', x: 'visitors', y: 'sales' }, answer: 0.238, tolerance: 0.01 },
          { id: 'terrace', label: '氣溫與露台的相關係數', query: { of: 'correlation', dataset: 'ml03-log', x: 'temp', y: 'terrace' }, answer: -0.011, tolerance: 0.01 },
          { id: 'mean', label: '營業額平均數最高的天氣', query: { of: 'best-group', dataset: 'ml03-log', by: 'weather', column: 'sales', stat: 'mean', order: 'highest' }, answer: '雨' },
          { id: 'median', label: '營業額中位數最高的天氣', query: { of: 'best-group', dataset: 'ml03-log', by: 'weather', column: 'sales', stat: 'median', order: 'highest' }, answer: '晴' },
        ],
        hints: ['相關係數寫在散佈圖下面，「相關係數 r =」的後面。', '「分組比較」的表格裡，平均數與中位數是不同的兩欄，名次可能相反。'],
        explanation: '兩個 r 都不高，原因卻不同：0.238 是被第 12 列一個點破壞的直線（拿掉後是 0.996），−0.011 是一條拱形的關係。平均數最高的是雨（8713.33），中位數最高的是晴（4545），雨的中位數反而最低（3045），因為第 12 列記錯的金額落在雨天。',
        mistakes: [
          { answer: { sales: '0.996', terrace: '-0.011', mean: '雨', median: '晴' }, why: '填了拿掉第 12 列之後的 r；探索器用的是全部的列。' },
          { answer: { sales: '0.238', terrace: '-0.011', mean: '雨', median: '雨' }, why: '以為平均數最高的組，中位數也一定最高。' },
        ],
      },
      {
        id: 'ml03-p-summary', kind: 'classify', title: 'EDA 摘要裡的話該放在哪裡',
        statement: '下面六句話是某人寫的港邊書店 EDA 摘要草稿。每一句該放進「發現」（資料直接算得出來）、「假設」（合理的推測，但要查證），還是「不該寫」（資料不支持的說法）？',
        categories: ['發現', '假設', '不該寫'],
        items: [
          { id: 'rows', text: '這份紀錄有 24 列，其中 2 列和前面的列完全相同。', answer: 0, why: '數一數就知道，任何人重算都會得到同樣的結果，是發現。' },
          { id: 'zero', text: '第 12 列的營業額應該是 3,420 元，記帳時多打了一個 0。', answer: 1, why: '每位來客的花費高得不合理，是很有道理的推測，但要查收據才能確定，所以是假設。' },
          { id: 'drive', text: '多賣繪本就能帶動咖啡的銷量，因為兩者的 r 高達 0.904。', answer: 2, why: '把相關當成因果；分成平日與假日之後，兩者幾乎沒有相關，所以資料不支持這個說法。' },
          { id: 'within', text: '只看平日的紀錄，繪本與咖啡的相關係數接近 0。', answer: 0, why: '這句話只描述算出來的數字，沒有說原因，是發現。' },
          { id: 'event', text: '第 21 列的來客數特別多，那天可能辦了活動。', answer: 1, why: '資料裡沒有活動這一欄，要問店長才知道，所以是假設。' },
          { id: 'delete', text: '離群值都是記錯的，所以第 12 列與第 21 列都要刪除。', answer: 2, why: '離群值不等於錯誤；第 21 列的營業額和來客數相符，沒有證據說它記錯，所以資料不支持這個說法。' },
        ],
        hints: ['問自己：別人拿同一份資料重算，會得到同樣的結論嗎？會，就是發現。', '句子裡有「可能」「應該」，而且有辦法查證，通常是假設。', '句子說了原因，資料卻只有相關，就要小心。'],
        explanation: '發現寫數字與列號，假設寫推測與查證的方法。把兩者分開，讀的人才知道哪些可以直接用、哪些還要等答案；超出資料的說法不該出現在摘要裡。',
        mistakes: [
          { answer: { rows: '0', zero: '0', drive: '2', within: '0', event: '1', delete: '2' }, why: '把還沒查證的「多打了一個 0」寫成發現。' },
          { answer: { rows: '0', zero: '1', drive: '0', within: '0', event: '1', delete: '2' }, why: '因為 r 很高，就把因果的說法當成發現。' },
        ],
      },
    ],
  },
};
