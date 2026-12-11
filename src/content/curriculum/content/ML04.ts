import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { PrepSpec } from '@/lib/ml/prep';

const code = String.raw;

/**
 * ML04 資料前處理與資料切分 (python-code + ml-explorer, science environment). Three made-up tables of 港邊書店: ten hand-written
 * books whose statistics are whole numbers (missing values, scaling by hand), 160 books by a seeded recipe (scaling and
 * the validation set), and 160 member records of which 60 are exact copies (the leak). Every score in the prose comes
 * from a run: the explorer's from src/lib/ml (averages over the split seeds 1–20, 30% test rows), the programs' from
 * tests/python-science.test.ts. A leak that barely moves the score is reported as such.
 */
const shelf: MlDataset = {
  id: 'ml04-shelf', title: '書架上的十本書', note: '每一列是一本書；',
  columns: [
    { id: 'kind', label: '類型', type: 'category', values: ['小說', '漫畫', '食譜', '旅遊'] },
    { id: 'size', label: '開本', type: 'category', values: ['小', '中', '大'] },
    { id: 'pages', label: '頁數', type: 'number', unit: '頁' },
    { id: 'price', label: '定價', type: 'number', unit: '元' },
  ],
  rows: [
    ['小說', '中', 240, 280], ['小說', '小', 220, 240], ['漫畫', '小', 180, 200], ['食譜', '大', 300, 1260], ['旅遊', '中', 260, null],
    ['小說', '中', 240, 300], ['漫畫', null, 180, 260], ['旅遊', '大', 300, null], ['小說', '中', 260, 320], ['食譜', '中', 220, 340],
  ],
};
const books: MlDataset = {
  id: 'ml04-books', title: '160 本新書', note: '每一列是一本書，「賣得好」是上架一個月後才知道的結果；',
  columns: [
    { id: 'kind', label: '類型', type: 'category', values: ['小說', '漫畫', '食譜', '旅遊'] },
    { id: 'size', label: '開本', type: 'category', values: ['小', '中', '大'] },
    { id: 'price', label: '定價', type: 'number', unit: '元' },
    { id: 'stars', label: '試讀評分', type: 'number', unit: '星', decimals: 1 },
    { id: 'hot', label: '賣得好', type: 'category', values: ['是', '否'] },
  ],
  recipe: {
    seed: 2, count: 160,
    columns: {
      kind: { kind: 'pick', weights: { 小說: 4, 漫畫: 3, 食譜: 2, 旅遊: 1 } },
      size: { kind: 'pick', weights: { 小: 3, 中: 4, 大: 2 } },
      price: { kind: 'linear', intercept: 260, terms: { size: { 小: 0, 中: 60, 大: 160 } }, noise: 90, min: 120, max: 900 },
      stars: { kind: 'normal', mean: 3.6, sd: 0.7, min: 1, max: 5 },
      hot: { kind: 'threshold', intercept: 0, terms: { stars: 1, kind: { 小說: 0.1, 漫畫: 0.3, 食譜: -0.2, 旅遊: -0.1 } }, noise: 0.25, at: 3.75, above: '是', below: '否' },
    },
    edits: [
      ...[7, 23, 41, 66, 90, 118].map(row => ({ row, column: 'price', value: null })),
      ...[15, 58, 101, 133].map(row => ({ row, column: 'stars', value: null })),
      { row: 33, column: 'kind', value: null },
    ],
  },
};
/** 100 records; rows 101–160 are rows 1–60 exported a second time. */
const members: MlDataset = {
  id: 'ml04-members', title: '160 張會員紀錄', note: '每一列是一張會員紀錄；',
  columns: [
    { id: 'visits', label: '半年來店', type: 'number', unit: '次' },
    { id: 'spend', label: '平均消費', type: 'number', unit: '元' },
    { id: 'gap', label: '距上次來店', type: 'number', unit: '天' },
    { id: 'fav', label: '最愛類型', type: 'category', values: ['小說', '漫畫', '食譜', '旅遊'] },
    { id: 'back', label: '下個月再來', type: 'category', values: ['會', '不會'] },
  ],
  recipe: {
    seed: 11, count: 160,
    columns: {
      visits: { kind: 'normal', mean: 8, sd: 3, min: 1, max: 20 },
      spend: { kind: 'normal', mean: 420, sd: 140, min: 60 },
      gap: { kind: 'uniform', min: 1, max: 60 },
      fav: { kind: 'pick', weights: { 小說: 4, 漫畫: 3, 食譜: 2, 旅遊: 1 } },
      back: { kind: 'threshold', intercept: 0, terms: { visits: 0.3, gap: -0.04 }, noise: 1.8, at: 0.7, above: '會', below: '不會' },
    },
    edits: [
      ...[4, 27, 72].map(row => ({ row, column: 'spend', value: null })),
      ...[19, 88].map(row => ({ row, column: 'gap', value: null })),
    ],
    copies: Array.from({ length: 60 }, (_, i) => ({ row: 101 + i, of: 1 + i })),
  },
};
/** The ten books taken as a training set: what the learner works out by hand from the summary view. */
const shelfPrep = (scale: PrepSpec['scale']): PrepSpec => ({ features: ['pages'], target: 'kind', split: { test: 0.2, seed: 1 }, missing: 'mean', scale, encode: 'one-hot', fitOn: 'all', model: { kind: 'baseline' } });
const booksPrep = (patch: Partial<PrepSpec> = {}): PrepSpec => ({ features: ['kind', 'price', 'stars'], target: 'hot', split: { test: 0.3, seed: 1 }, dropDuplicates: false, missing: 'median', scale: 'none', encode: 'one-hot', fitOn: 'train', model: { kind: 'knn', k: 5 }, ...patch });
const membersPrep = (patch: Partial<PrepSpec> = {}): PrepSpec => ({ features: ['visits', 'spend', 'gap', 'fav'], target: 'back', split: { test: 0.3, seed: 1 }, dropDuplicates: false, missing: 'median', scale: 'standard', encode: 'one-hot', fitOn: 'train', model: { kind: 'knn', k: 1 }, ...patch });
const validated: Partial<PrepSpec> = { scale: 'standard', split: { test: 0.2, validation: 0.2, seed: 1 }, model: { kind: 'knn', k: 25 } };

export const ML04: LessonContent = {
  lessonId: 'ML04',
  motivation: '港邊書店的店長拿會員紀錄訓練了一個模型，測試正確率將近九成，高興地準備上線。同一份資料，只是先把匯出兩次的重複紀錄刪掉，正確率就掉到六成出頭，和「一律猜會再來」差不多。模型沒有變，變的是資料準備的方式：九成是假的，因為測試題早就出現在訓練資料裡。ML03 教你找出資料的問題，本課教你怎麼處理：缺的格子補什麼、差了幾百倍的單位怎麼放在一起比、文字怎麼變成數字、資料怎麼切成訓練、驗證與測試三份，以及最重要的一件事：怎麼確定分數沒有被「資料洩漏」灌水。',
  sections: [
    {
      id: 'ml04-missing', title: '缺失值：刪掉，還是補上？',
      blocks: [
        { type: 'p', text: '前處理（preprocessing）是把原始資料整理成模型能直接計算的樣子。第一道關卡是缺失值（missing value），也就是空的格子。大部分模型算到空格就停住：把含有 `NaN`（pandas 表示缺值的方式）的表格交給 scikit-learn 的 k-NN，會直接得到 `ValueError`。所以訓練之前，每一個空格都要有個交代，做法只有兩大類：刪除，或缺失值插補（imputation，用一個合理的值補上）。' },
        { type: 'p', text: '先打開下面這個瀏覽器互動，看「資料表」：十本書裡，第 5、8 列缺定價，第 7 列缺開本。再切到「摘要統計」，記下定價的平均數 400 和中位數 290。兩個數字差很多，因為第 4 列是一本 1260 元的精裝食譜；它是真的，不是打錯，所以不能刪。' },
        { type: 'example', id: 'ml04-shelf-explorer' },
        { type: 'table', head: ['做法', '做了什麼', '代價'], rows: [
          ['刪除那一列', '有缺值的書整本不要', '十本剩七本；而且兩本旅遊書剛好都缺定價，整個類型消失了'],
          ['刪除那一欄', '定價這個特徵不要', '八本書已知的定價也一起丟掉；一欄缺了大半時才划算'],
          ['補平均數', '缺的定價填 400', '被 1260 元那一本拉高：八本書裡有七本不到 400 元'],
          ['補中位數', '缺的定價填 290', '不受極端值影響；但和平均數一樣，補的是猜的值，會讓資料看起來比實際整齊'],
          ['補最常見的值', '缺的開本填「中」', '類別欄沒有平均數，常用眾數（mode）；少數的類別會被低估'],
        ] },
        { type: 'p', text: '「看起來比實際整齊」可以量出來。下面的 Python 範例用同樣的十本書：已知的八個定價，標準差是 327.7；補上兩個一模一樣的值以後，標準差就降到 293.1（平均數）或 296.4（中位數）。補得越多，資料的變化被抹掉得越多，所以一欄缺了一半以上時，補值只是在編造資料。' },
        { type: 'example', id: 'ml04-e-missing' },
        { type: 'p', text: '那什麼時候刪、什麼時候補？缺的列很少、而且看起來是隨機漏填的，刪掉最單純。缺的列多，或集中在某一類（像這裡的旅遊書），刪除會讓資料偏掉，應該補。另外有兩件事不能忘：要預測的答案（標籤）缺了，那一列只能刪，不能補，不然等於拿自己猜的答案來教模型；反過來，上線以後來了一本缺定價的新書，你不能回答「這本刪掉」，還是得給出預測，所以正式的流程幾乎都需要一套補值的規則。' },
        { type: 'callout', tone: 'warning', title: '把缺值填成 0', text: '「沒有資料」和「零元」是兩回事。這十本書缺的定價如果填 0，平均定價會從 400 元掉到 320 元，模型還會學到世界上有兩本免費的書。補 0 只有在 0 真的是答案時才對，例如「這個月沒有來店」就是來店 0 次。' },
        { type: 'callout', tone: 'tip', title: '缺值本身也可能是線索', text: '兩本旅遊書都缺定價，不像是巧合：也許是進口書還沒定價。遇到這種情形，可以多加一欄「定價有沒有缺」（1 或 0），讓模型知道這個值是補的；scikit-learn 的 `SimpleImputer(add_indicator=True)` 就是做這件事。' },
      ],
    },
    {
      id: 'ml04-scaling', title: '特徵縮放：別讓「元」淹沒「星」',
      blocks: [
        { type: 'p', text: '店長想找「和這本新書最像的書」。比像不像，最直接的方法是算距離，k-NN（k 個最近的鄰居）就是這樣預測的：找出最近的 k 本書，看它們多數是什麼答案。問題是各欄的單位不同：兩本書定價差 100 元、評分差 2 星，距離平方是 100² + 2² = 10004，評分的部分只佔 4。對讀者來說，2 星是好書與壞書的差別，在距離裡卻幾乎消失了。' },
        { type: 'p', text: '特徵縮放（feature scaling）把每一欄換成可以互相比較的尺度。常用的有兩種：' },
        { type: 'table', head: ['做法', '算式', '結果'], rows: [
          ['標準化（standardization）', '（值 − 平均數）÷ 標準差', '平均變成 0、標準差變成 1；數字的意思是「離平均幾個標準差」'],
          ['min-max 縮放', '（值 − 最小值）÷（最大值 − 最小值）', '學習時看過的值都落在 0 到 1 之間'],
        ] },
        { type: 'p', text: '手算一次：前面十本書的頁數，平均 240、標準差 40、最小 180、最大 300。第 4 列有 300 頁，標準化是（300 − 240）÷ 40 = 1.5，比平均多一個半標準差；min-max 是（300 − 180）÷（300 − 180）= 1。第 2 列有 220 頁，標準化是 −0.5，min-max 是 40 ÷ 120，約 0.33。' },
        { type: 'p', text: '下面的 Python 範例先用 NumPy 照算式算一遍，再用 scikit-learn 的 `StandardScaler` 與 `MinMaxScaler` 算一遍，確認兩者相同。接著找出和新書（290 元、4.9 星）最近的書：不縮放時，最近的是 C（300 元、2.0 星），只因為它便宜得剛剛好；縮放之後，最近的變成 B（260 元、4.6 星），這才是讀者會說「像」的那一本。' },
        { type: 'example', id: 'ml04-e-scale' },
        { type: 'p', text: '再看它對預測的影響。下面這個瀏覽器互動用類型、定價與試讀評分，預測一本書會不會賣得好，一開始是「不縮放」。先看測試集的正確率，再把「數值怎麼縮放」改成「標準化」，其他都不動。預設的切分下，測試集 48 本書答對的數目從 23 本變成 38 本。不縮放的 47.92% 甚至輸給「基準：都猜最常見的類別」的 56.25%，因為它等於只看定價找鄰居，而這份資料裡定價和賣得好不好沒什麼關係。' },
        { type: 'example', id: 'ml04-books-explorer' },
        { type: 'p', text: '只看一次切分，可能剛好運氣好。把種子 1 到 20 各切一次再平均：不縮放 50.9%、標準化 83.0%、min-max 81.6%，基準是 52.6%。縮放與不縮放的差距大而且穩定；兩種縮放之間只差一點多個百分點，不足以說誰一定比較好。' },
        { type: 'list', items: [
          '需要縮放：靠距離的模型（k-NN），以及之後的課會教的正則化、神經網路。',
          '不需要縮放：之後的課會教的決策樹，它一次只問一欄「有沒有超過某個值」，單位不影響答案。',
          '有極端值時，min-max 會把其他值擠在一起：十本書的定價裡最大的是 1260，其餘已知的七本縮放後全部落在 0 到 0.14 之間。這時通常選標準化。',
          '標準差有除以 n 與除以 n − 1 兩種。`StandardScaler`、NumPy 的 `std` 與本頁的瀏覽器互動都除以 n；pandas 的 `std` 預設除以 n − 1，要寫 `std(ddof=0)` 才會一樣。',
        ] },
        { type: 'callout', tone: 'warning', title: '新資料自己算自己的平均', text: '新書來了，要用「訓練時記下來的」平均與標準差去換算，不能用新書自己的。只有一本新書時，它的平均就是它自己，標準化永遠得到 0：200 元的書和 2000 元的書變得一模一樣。在 scikit-learn 裡，就是對訓練集呼叫 `fit`（學），對其他資料只呼叫 `transform`（套用）。' },
      ],
    },
    {
      id: 'ml04-encoding', title: '類別編碼：one-hot 與 ordinal',
      blocks: [
        { type: 'p', text: '「小說」減「漫畫」是多少？文字不能算距離，也不能乘上係數，所以類別欄要先編碼（encoding）成數字。用哪一種編碼，看這些類別有沒有天生的順序。' },
        { type: 'table', head: ['', 'ordinal 編碼', 'one-hot 編碼'], rows: [
          ['做法', '依順序給 0、1、2……', '每一類一欄，是就填 1，不是就填 0'],
          ['適合', '有順序的類別：開本 小 < 中 < 大', '沒有順序的類別：小說、漫畫、食譜、旅遊'],
          ['例子', '小 → 0，中 → 1，大 → 2', '漫畫 → 0, 1, 0, 0'],
          ['欄數', '一欄', '有幾類就有幾欄'],
        ] },
        { type: 'p', text: '把沒有順序的類型編成 小說 0、漫畫 1、食譜 2、旅遊 3，等於告訴模型「旅遊離小說三步，漫畫離小說一步」，還有「漫畫和食譜的平均是 1.5」，這些都不是真的。one-hot 編碼則讓任兩類的距離都一樣遠。代價是欄位變多：4 種類型變 4 欄沒問題，把 160 個不同的書名做 one-hot 就會多出 160 欄，而且每欄只有一個 1，學不到東西。' },
        { type: 'example', id: 'ml04-e-encode' },
        { type: 'p', text: '範例裡，「繪本」在訓練時沒出現過。`OneHotEncoder` 預設遇到沒看過的類別就丟出 `ValueError`；加上 `handle_unknown="ignore"` 之後，這一列的每一欄都是 0，意思是「不屬於任何我認識的類型」，程式不會中斷。上線後一定會有新的類別，所以要在訓練時就決定怎麼辦。本頁瀏覽器互動的做法相同：one-hot 全部填 0，ordinal 填 −1。' },
        { type: 'p', text: '回到上一節的瀏覽器互動，展開「處理後的訓練集」，把「類別怎麼編碼」在兩種之間切換，看類型從四欄變成一欄。分數怎麼變？誠實的答案是幾乎沒有：標準化之後，20 次切分的平均，one-hot 是 83.0%，ordinal 是 84.2%，差距只有一個百分點左右，換一份資料就可能反過來。編碼要依「這個順序是不是真的」來選，不能拿一次分數決定。' },
        { type: 'callout', tone: 'warning', title: '讓 OrdinalEncoder 自己猜順序', text: '沒有指定順序時，`OrdinalEncoder` 按照文字的編碼排序，開本會排成 中、大、小，於是小開本是 2、大開本是 1，順序全錯，而且不會有任何錯誤訊息。一定要自己寫：`OrdinalEncoder(categories=[["小", "中", "大"]])`。' },
      ],
    },
    {
      id: 'ml04-split', title: '訓練集、驗證集與測試集',
      blocks: [
        { type: 'p', text: 'ML01 說過，訓練與測試要分開，因為模型在看過的資料上答對不算本事。實際工作還需要第三份：你會試很多種設定（補平均數還是中位數、k 選多少），總要有一份資料來比較它們。這份資料叫驗證集（validation set）。' },
        { type: 'table', head: ['哪一份', '常見比例', '用來做什麼', '看幾次'], rows: [
          ['訓練集（training set）', '60–80%', '學：補值用的中位數、縮放用的平均、模型本身', '想看幾次都可以'],
          ['驗證集（validation set）', '10–20%', '選：比較不同的設定，挑一個最好的', '每試一種設定看一次'],
          ['測試集（test set）', '10–20%', '估：最後交卷，預估上線後的表現', '全部決定好之後，一次'],
        ] },
        { type: 'p', text: '用「160 本新書」的瀏覽器互動走一次：「測試集的比例」改成 20%，「驗證集的比例」改成 20%，「數值怎麼縮放」選「標準化」，種子維持 1。然後把「鄰居數 k」改成 1、5、25，比較驗證集的分數。（頁面為了教學把三個分數都列出來；自己做專案時，測試集的分數要忍住不看。）' },
        { type: 'table', head: ['k', '訓練集（96 列）', '驗證集（32 列）'], rows: [
          ['1', '100%', '87.5%'],
          ['5', '92.71%', '84.38%'],
          ['25', '87.5%', '93.75%'],
        ] },
        { type: 'p', text: '只看訓練集會選 k = 1，而它的 100% 毫無意義：每本書最近的鄰居就是自己。看驗證集應該選 k = 25。選定以後才看測試集：84.38%，比驗證集的 93.75% 低了不少。這不是程式錯了：k = 25 是「因為驗證分數高」才被選中的，運氣的成分也一起選進來了，所以驗證分數會偏樂觀，對外報告要用測試分數。同時記得，一份只有 32 列，差一本書就是 3.125 個百分點，這種大小的資料分不出細微的好壞。' },
        { type: 'p', text: '在 Python 裡，scikit-learn 的 `train_test_split` 一次切成兩份，呼叫兩次就有三份。下面的範例把 100 本書（其中 20 本賣得好）切成 60、20、20。第二次的 `test_size=0.25` 是從剩下的 80 本裡切出四分之一，剛好 20 本。' },
        { type: 'example', id: 'ml04-e-split' },
        { type: 'p', text: '`stratify=y` 是分層切分：讓每一份裡「賣得好」的比例和全體一樣，都是 20%。不分層時全憑運氣，範例最後兩行換了十個種子，測試集 20 本裡賣得好的，少則 2 本、多則 6 本；分層以後每次都是 4 本。類別越不平均、資料越少，越需要分層。`random_state` 是亂數種子，固定它，切分就能重現，換一個數字就是另一種切法。要注意，同一個種子只在同一個工具裡有用：本頁的瀏覽器互動和 scikit-learn 用不同的方法洗牌，種子一樣，切出的列也不一樣。' },
        { type: 'callout', tone: 'warning', title: '一邊看測試分數，一邊調設定', text: '試了 k = 1、5、25，挑測試分數最高的來報告，測試集就變成了驗證集，分數會偏高，而你手上已經沒有一份乾淨的資料可以知道真相。每看一次測試分數再回頭改設定，它就髒一點。' },
        { type: 'callout', tone: 'tip', title: '不是什麼資料都能隨機切', text: '資料有時間順序時（例如每天的營業額），應該用前面的日子訓練、後面的日子測試，否則就是拿明天的資料預測昨天。同一個人有好幾列時（例如同一位會員的五張問卷），要整組放在同一邊。' },
      ],
    },
    {
      id: 'ml04-leakage', title: '資料洩漏：同一份資料，分數差多少',
      blocks: [
        { type: 'p', text: '資料洩漏（data leakage）是指：訓練的過程用到了「真正要預測的當下不可能知道」的資訊。結果是測試分數很漂亮，上線之後卻完全不是那回事。它危險的地方在於不會出現任何錯誤訊息，分數還會變好，讓人捨不得懷疑。' },
        { type: 'p', text: '現在來看開頭那位店長的資料：用半年來店次數、平均消費、距上次來店幾天與最愛類型，預測會員下個月會不會再來。匯出時按了兩次，所以第 101 到 160 列和第 1 到 60 列一模一樣。請在下面的瀏覽器互動依序做三件事，每次都記下測試集的正確率：先看預設設定；再勾選「先刪除重複的列」；最後保持勾選，把「補值與縮放看哪些列」改成「看全部（資料洩漏）」。' },
        { type: 'example', id: 'ml04-members-explorer' },
        { type: 'table', head: ['設定（k = 1）', '預設的切分（種子 1）', '種子 1 到 20 的平均'], rows: [
          ['保留重複的列', '89.58%（43／48）', '83.4%'],
          ['先刪除重複的列', '63.33%（19／30）', '60.3%'],
          ['刪除重複，補值與縮放看全部', '63.33%（19／30）', '60.7%'],
          ['對照：刪除重複，基準模型', '60.00%（18／30）', '57.8%'],
        ] },
        { type: 'p', text: '第一行到第二行掉了二十幾個百分點。原因很直接：預設的切分裡，測試集 48 列中有 27 列，在訓練集裡就有一張完全一樣的紀錄。k = 1 的模型只要找到距離 0 的那一張，照抄答案就好。這不是預測，是背答案。刪掉重複之後，它只比基準好三個百分點左右，這才是這個模型真正的本事。兩行的測試集列數不同（48 與 30），一次切分的差距會晃動，所以表格多列了 20 次的平均；不管哪一種算法，差距都很大。' },
        { type: 'p', text: '第二行到第三行呢？這一次，測試集的列確實參與了計算：展開下方「學到的值」那張表，平均消費那一列的「減去」（也就是平均）從 409.24 變成 418.9。但分數一列都沒變，20 次平均也只差 0.4 個百分點。這很常見：只用來補值和縮放的洩漏，影響往往小到看不出來。規則還是「只從訓練集學」，因為事前沒人知道這一次會差多少，而守規矩不需要多花力氣。只是不要因為「這樣做分數沒變」，就以為所有洩漏都無害。' },
        { type: 'p', text: '另外兩種洩漏就嚴重得多。下面的 Python 範例用純粹的雜訊：60 位讀者、500 欄亂數，答案也是亂數抽的，所以沒有任何模型能真的贏過亂猜的 50%。' },
        { type: 'example', id: 'ml04-e-leak' },
        { type: 'list', items: [
          '只用訓練集挑出「最有關係」的 10 欄：0.478，和亂猜的 0.5 差不多（每次測試 18 列，20 次平均仍會晃動幾個百分點）。這是正確答案：雜訊裡本來就沒有東西可學。',
          '切分之前，用全部 60 列的答案挑 10 欄：0.744。500 欄雜訊裡，總有幾欄湊巧和「這 60 個答案」長得像，包括測試集的答案；挑中它們，就等於偷看了考卷。',
          '多了一欄「會員點數」，而點數是加入會員以後才有的，問題卻是「他會不會加入會員」：0.981。這一欄就是答案的另一種寫法，預測的當下根本還不存在。',
        ] },
        { type: 'table', head: ['洩漏的來源', '怎麼發現', '怎麼避免'], rows: [
          ['重複的列分到兩邊', '算一算測試集有幾列在訓練集出現過', '切分之前先刪重複；同一個人的多筆紀錄整組放同一邊'],
          ['答案之後才知道的欄位', '問：「要預測的那一刻，這一欄填得出來嗎？」', '拿掉那一欄'],
          ['用全部資料的答案挑特徵', '檢查挑選的程式是不是在切分之前', '先切分，只用訓練集挑'],
          ['用全部資料補值、縮放', '檢查 `fit` 的對象是不是訓練集', '用 Pipeline，下一節'],
        ] },
        { type: 'callout', tone: 'warning', title: '分數高得不像話，先別慶祝', text: '第一版模型就有 98%，通常不是你特別厲害，而是哪裡洩漏了。先和基準比，再檢查最重要的那一欄是什麼時候產生的，最後看訓練集與測試集有沒有相同的列。' },
      ],
    },
    {
      id: 'ml04-pipeline', title: 'Pipeline：讓每一步都只從訓練集學',
      blocks: [
        { type: 'p', text: '補值、縮放、編碼、模型，每一步都要記得「訓練集 `fit`，其他只 `transform`」，漏一步就洩漏。scikit-learn 的 Pipeline 把這些步驟串成一個物件：對它呼叫 `fit(X_train, y_train)`，每一步都只從訓練集學；呼叫 `predict` 或 `score` 時，每一步自動改用學好的值。`ColumnTransformer` 則負責分工，讓數值欄走「補值 → 縮放」，類別欄走「one-hot 編碼」。' },
        { type: 'example', id: 'ml04-e-pipeline' },
        { type: 'p', text: '`make_pipeline` 與 `make_column_transformer` 是自動取名字的簡寫。注意迴圈裡的 `prepare()`：每次切分都建立一個全新的 Pipeline，從那一次的訓練集重新學起。範例也算了「先用全部的列做前處理」的分數當對照：0.7067 對 0.7050，20 次切分共 1200 個預測，答對的數目只差 2 個。和上一節一樣，這種洩漏的影響很小，但 Pipeline 讓你不必賭它小不小。' },
        { type: 'p', text: '最後一行是 Pipeline 的另一個好處：一本沒有定價、類型是「繪本」（訓練時沒看過）的新書，直接交給 `model.predict`，補值、縮放、編碼全部自動套用訓練時學到的規則。上線時要部署的就是這一個物件，不會發生「訓練時補中位數，上線時忘了補」的意外。' },
        { type: 'callout', tone: 'warning', title: '有了 Pipeline 就不會洩漏？', text: 'Pipeline 只保證「每一步從你交給 `fit` 的列學習」。如果交進去的表格本來就有重複的列，或有一欄是答案之後才知道的，Pipeline 一樣照單全收。上一節的 0.981 裡，挑欄位那一步就只用了訓練集，還是擋不住。' },
        { type: 'p', text: '把整課串起來，一份原始資料照下面的順序處理：' },
        { type: 'list', ordered: true, items: [
          '修正不需要「學」的問題：打錯的值、單位不一致、完全重複的列、沒有答案的列。',
          '逐欄問「預測的那一刻知道嗎？」，拿掉答案之後才有的欄位。',
          '切成訓練、驗證、測試三份；分類問題用 `stratify`，固定 `random_state`。',
          '把補值、縮放、編碼與模型放進一個 Pipeline，只用訓練集 `fit`。',
          '用驗證集比較不同的設定，選一個。',
          '用測試集算一次分數，和基準一起報告，並寫出測試集有幾列。',
        ] },
        { type: 'p', text: '第 1 步在切分之前做不算洩漏：刪掉重複的列，不需要從資料學任何數值。判斷的方法很簡單：這一步有沒有「算出一個值，再拿去用在別列」？有（平均、中位數、最大值、類別清單、挑哪幾欄），就只能從訓練集算。' },
      ],
    },
  ],
  examples: [
    { id: 'ml04-e-missing', title: '刪除與補值，各付出什麼', description: '十本書：刪掉有缺值的列會失去什麼？補平均數和中位數，標準差怎麼變？', code: { Python: code`import io
import pandas as pd

CSV = """kind,size,pages,price
小說,中,240,280
小說,小,220,240
漫畫,小,180,200
食譜,大,300,1260
旅遊,中,260,
小說,中,240,300
漫畫,,180,260
旅遊,大,300,
小說,中,260,320
食譜,中,220,340
"""
books = pd.read_csv(io.StringIO(CSV))
print("missing:", books.isna().sum().to_dict())

dropped = books.dropna()
print("rows:", len(books), "->", len(dropped))
print("before:", books["kind"].value_counts().to_dict())
print("after: ", dropped["kind"].value_counts().to_dict())

price = books["price"]
print(f"known price sd: {price.std(ddof=0):.1f}")
for name, value in [("mean", price.mean()), ("median", price.median())]:
    filled = price.fillna(value)
    print(f"fill {name} {value:.0f}: sd {filled.std(ddof=0):.1f}")

size = books["size"].fillna(books["size"].mode()[0])
print("size:", size.value_counts().to_dict())` }, output: 'missing: {\'kind\': 0, \'size\': 1, \'pages\': 0, \'price\': 2}\nrows: 10 -> 7\nbefore: {\'小說\': 4, \'漫畫\': 2, \'食譜\': 2, \'旅遊\': 2}\nafter:  {\'小說\': 4, \'食譜\': 2, \'漫畫\': 1}\nknown price sd: 327.7\nfill mean 400: sd 293.1\nfill median 290: sd 296.4\nsize: {\'中\': 6, \'小\': 2, \'大\': 2}' },
    { id: 'ml04-e-scale', title: '標準化、min-max 與最近的書', description: '照算式算一遍，和 scikit-learn 比對，再看縮放前後「最像的書」是哪一本。', code: { Python: code`import numpy as np
from sklearn.preprocessing import MinMaxScaler, StandardScaler

names = ["A", "B", "C", "D"]
shelf = np.array([[200, 4.8], [260, 4.6], [300, 2.0], [440, 2.6]])
new = np.array([[290, 4.9]])  # price (NT$), stars

mean, sd = shelf.mean(axis=0), shelf.std(axis=0)  # sd: divide by n
low, high = shelf.min(axis=0), shelf.max(axis=0)
print("mean", mean.round(2).tolist(), "sd", sd.round(2).tolist())
by_hand = (shelf - mean) / sd
scaled = (shelf - low) / (high - low)

standard = StandardScaler().fit(shelf)
minmax = MinMaxScaler().fit(shelf)
print("same:", np.allclose(by_hand, standard.transform(shelf)),
      np.allclose(scaled, minmax.transform(shelf)))

def show(label, rows, target):
    distance = np.sqrt(((rows - target) ** 2).sum(axis=1))
    nearest = names[int(distance.argmin())]
    print(f"{label}: {distance.round(2).tolist()} -> {nearest}")

show("raw     ", shelf, new)
show("standard", standard.transform(shelf), standard.transform(new))
show("min-max ", minmax.transform(shelf), minmax.transform(new))` }, output: 'mean [300.0, 3.5] sd [88.32, 1.22]\nsame: True True\nraw     : [90.0, 30.0, 10.41, 150.02] -> C\nstandard: [1.02, 0.42, 2.38, 2.54] -> B\nmin-max : [0.38, 0.16, 1.04, 1.03] -> B' },
    { id: 'ml04-e-encode', title: 'one-hot、ordinal 與沒看過的類別', description: '類型用 one-hot，開本用指定順序的 ordinal；訓練時沒有「繪本」。', code: { Python: code`import pandas as pd
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder

train = pd.DataFrame({"kind": ["小說", "漫畫", "食譜", "小說"],
                      "size": ["小", "大", "中", "小"]})
new = pd.DataFrame({"kind": ["漫畫", "繪本"], "size": ["中", "大"]})

kind = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
kind.fit(train[["kind"]])
print("columns:", kind.categories_[0].tolist())
for name, row in zip(new["kind"], kind.transform(new[["kind"]])):
    print(name, row.astype(int).tolist())

strict = OneHotEncoder(sparse_output=False).fit(train[["kind"]])
try:
    strict.transform(new[["kind"]])
except ValueError:
    print("strict: ValueError")

guess = OrdinalEncoder().fit(train[["size"]])
print("guessed order:", guess.categories_[0].tolist())
size = OrdinalEncoder(categories=[["小", "中", "大"]])
codes = size.fit_transform(train[["size"]])
print("given order:", size.categories_[0].tolist())
print("codes:", codes.ravel().astype(int).tolist())` }, output: 'columns: [\'小說\', \'漫畫\', \'食譜\']\n漫畫 [0, 1, 0]\n繪本 [0, 0, 0]\nstrict: ValueError\nguessed order: [\'中\', \'大\', \'小\']\ngiven order: [\'小\', \'中\', \'大\']\ncodes: [0, 2, 1, 0]' },
    { id: 'ml04-e-split', title: '切成三份，以及分層的效果', description: '100 本書裡有 20 本賣得好；切成 60、20、20，並比較分層與不分層。', code: { Python: code`import numpy as np
from sklearn.model_selection import train_test_split

X = np.arange(100).reshape(-1, 1)          # 100 books
y = np.array([1] * 20 + [0] * 80)          # 20 sell well

rest, X_test, y_rest, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=7)
X_train, X_val, y_train, y_val = train_test_split(
    rest, y_rest, test_size=0.25, stratify=y_rest, random_state=7)
for name, part in [("train", y_train), ("val", y_val), ("test", y_test)]:
    print(f"{name:5} {len(part):3} rows, {part.mean():.0%} sell well")

shared = set(X_train[:, 0]) & set(X_test[:, 0])
print("rows in both train and test:", len(shared))

plain, kept = [], []
for seed in range(10):
    plain.append(int(train_test_split(
        X, y, test_size=0.2, random_state=seed)[3].sum()))
    kept.append(int(train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=seed)[3].sum()))
print("plain:   ", plain)
print("stratify:", kept)` }, output: 'train  60 rows, 20% sell well\nval    20 rows, 20% sell well\ntest   20 rows, 20% sell well\nrows in both train and test: 0\nplain:    [5, 2, 6, 3, 5, 3, 2, 5, 5, 2]\nstratify: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4]' },
    { id: 'ml04-e-leak', title: '從純雜訊得到 74% 的正確率', description: '答案是亂數，正確率應該在 50% 左右；看兩種洩漏把它推到多高（20 次的平均）。', code: { Python: code`import numpy as np
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier

def score(X, y, seed, peek=False):
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.3, stratify=y, random_state=seed)
    best = SelectKBest(f_classif, k=10)  # the 10 "best" columns
    if peek:
        best.fit(X, y)                   # leak: sees the test labels
    else:
        best.fit(X_train, y_train)
    model = KNeighborsClassifier(n_neighbors=5)
    model.fit(best.transform(X_train), y_train)
    return model.score(best.transform(X_test), y_test)

runs = []
for seed in range(20):
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(60, 500))              # pure noise
    y = rng.permutation(np.repeat([0, 1], 30))  # random labels
    points = 5 * y + rng.normal(size=60)        # known after the answer
    X_late = np.column_stack([X, points])
    runs.append([score(X, y, seed), score(X, y, seed, peek=True),
                 score(X_late, y, seed)])
fair, peek, late = np.mean(runs, axis=0)
print(f"chosen on training rows: {fair:.3f}")
print(f"chosen on all rows:      {peek:.3f}")
print(f"with a later column:     {late:.3f}")` }, output: 'chosen on training rows: 0.478\nchosen on all rows:      0.744\nwith a later column:     0.981' },
    { id: 'ml04-e-pipeline', title: '一個 Pipeline 從補值做到預測', description: '數值欄補中位數再標準化，類別欄做 one-hot；每次切分只從訓練集學，再預測一本新書。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

rng = np.random.default_rng(11)
X = pd.DataFrame({"price": rng.normal(400, 120, 200).round(),
                  "stars": rng.normal(3.6, 0.7, 200).round(1),
                  "kind": rng.choice(["小說", "漫畫", "食譜"], 200)})
y = (X["stars"] + rng.normal(0, 0.7, 200) > 3.6).astype(int)
X.loc[rng.choice(200, 20, replace=False), "price"] = np.nan

def prepare():
    numbers = make_pipeline(
        SimpleImputer(strategy="median"), StandardScaler())
    return make_column_transformer(
        (numbers, ["price", "stars"]),
        (OneHotEncoder(handle_unknown="ignore"), ["kind"]))

early = prepare().fit_transform(X)  # leak: learns from every row
clean_scores, early_scores = [], []
for seed in range(20):
    train, test = train_test_split(
        np.arange(200), test_size=0.3, random_state=seed)
    model = make_pipeline(prepare(), KNeighborsClassifier(5))
    model.fit(X.iloc[train], y.iloc[train])  # training rows only
    clean_scores.append(model.score(X.iloc[test], y.iloc[test]))
    knn = KNeighborsClassifier(5).fit(early[train], y.iloc[train])
    early_scores.append(knn.score(early[test], y.iloc[test]))

print(f"pipeline:          {np.mean(clean_scores):.4f}")
print(f"prepared all rows: {np.mean(early_scores):.4f}")
new = pd.DataFrame({"price": [np.nan], "stars": [4.6],
                    "kind": ["繪本"]})
print("new book:", model.predict(new).tolist())` }, output: 'pipeline:          0.7050\nprepared all rows: 0.7067\nnew book: [1]' },
  ],
  ml: {
    datasets: [shelf, books, members],
    explorers: [
      { id: 'ml04-shelf-explorer', title: '有三個空格的書單', description: '在「資料表」找出空格，在「摘要統計」比較平均數與中位數，在「分布」看極端值。', dataset: 'ml04-shelf', views: ['table', 'summary', 'distribution'], start: { column: 'price', bins: 6 } },
      { id: 'ml04-books-explorer', title: '縮放、編碼與切分', description: '改一個設定，看測試集的正確率怎麼變；展開下方的兩個表格，看模型實際拿到的數字。', dataset: 'ml04-books', views: ['prep', 'table', 'relation'], start: { x: 'price', y: 'stars', color: 'hot' }, prep: booksPrep() },
      { id: 'ml04-members-explorer', title: '洩漏前後的分數', description: '這份資料有重複的列。勾選「先刪除重複的列」，再切換「補值與縮放看哪些列」，比較測試集的正確率。', dataset: 'ml04-members', views: ['prep', 'table', 'summary'], prep: membersPrep() },
    ],
    exercises: [
      {
        id: 'ml04-m-hand', kind: 'table', title: '手算補值與縮放',
        statement: '用「有三個空格的書單」的「資料表」與「摘要統計」。把這十本書當成訓練集，回答：（一）只要有任何一個空格就刪掉那一列，會剩下幾列？（二）用已知的定價補值，補平均數是多少、補中位數是多少？（三）第 4 列的頁數做標準化，以及第 9 列的頁數做 min-max 縮放，各得到多少？最後一格寫到小數第二位。',
        blanks: [
          { id: 'left', label: '刪除後剩下的列數', query: { of: 'rows', dataset: 'ml04-shelf', where: [{ column: 'price', op: '>', value: 0 }, { column: 'size', op: '≠', value: '無' }] }, answer: 7 },
          { id: 'mean', label: '定價補平均數（元）', query: { of: 'stat', dataset: 'ml04-shelf', column: 'price', stat: 'mean' }, answer: 400 },
          { id: 'median', label: '定價補中位數（元）', query: { of: 'stat', dataset: 'ml04-shelf', column: 'price', stat: 'median' }, answer: 290 },
          { id: 'z', label: '第 4 列的頁數，標準化後', query: { of: 'prepared', dataset: 'ml04-shelf', prep: shelfPrep('standard'), row: 4, column: 'pages' }, answer: 1.5, tolerance: 0.01 },
          { id: 'minmax', label: '第 9 列的頁數，min-max 縮放後', query: { of: 'prepared', dataset: 'ml04-shelf', prep: shelfPrep('minmax'), row: 9, column: 'pages' }, answer: 0.667, tolerance: 0.01 },
        ],
        hints: ['空格出現在第 5、7、8 列。', '標準化是（值 − 平均數）÷ 標準差；頁數的平均是 240，標準差在「摘要統計」裡。', 'min-max 是（值 − 最小值）÷（最大值 − 最小值）：第 9 列是（260 − 180）÷（300 − 180）。'],
        explanation: '三列有空格，剩 7 列。已知的八個定價平均 400、中位數 290。第 4 列 300 頁：（300 − 240）÷ 40 = 1.5。第 9 列 260 頁：80 ÷ 120，約 0.67。',
        mistakes: [
          { answer: { left: '8', mean: '400', median: '290', z: '1.5', minmax: '0.67' }, why: '只算了缺定價的兩列，漏掉缺開本的那一列。' },
          { answer: { left: '7', mean: '320', median: '290', z: '1.5', minmax: '0.67' }, why: '把缺的定價當成 0，用 3200 ÷ 10。' },
          { answer: { left: '7', mean: '400', median: '290', z: '1.5', minmax: '0.5' }, why: '第 9 列也算成標準化。' },
        ],
      },
      {
        id: 'ml04-m-scale', kind: 'table', title: '縮放的效果，與用驗證集選 k',
        statement: '用「縮放、編碼與切分」的「前處理與評分」。先按「恢復預設設定」（測試集 30%、驗證集不切出、種子 1、k = 5），讀出「不縮放」與「標準化」時測試集的正確率。接著把測試集的比例改成 20%、驗證集的比例改成 20%，維持標準化，把鄰居數 k 改成 25，讀出驗證集與測試集的正確率。容許誤差 1 個百分點。',
        blanks: [
          { id: 'none', label: '預設切分、不縮放：測試集', query: { of: 'score', dataset: 'ml04-books', prep: booksPrep(), part: 'test' }, answer: 0.4792, tolerance: 0.01 },
          { id: 'standard', label: '預設切分、標準化：測試集', query: { of: 'score', dataset: 'ml04-books', prep: booksPrep({ scale: 'standard' }), part: 'test' }, answer: 0.7917, tolerance: 0.01 },
          { id: 'val', label: '切成三份、k = 25：驗證集', query: { of: 'score', dataset: 'ml04-books', prep: booksPrep(validated), part: 'validation' }, answer: 0.9375, tolerance: 0.01 },
          { id: 'test', label: '切成三份、k = 25：測試集', query: { of: 'score', dataset: 'ml04-books', prep: booksPrep(validated), part: 'test' }, answer: 0.8438, tolerance: 0.01 },
        ],
        hints: ['分數那一行依序列出訓練集、驗證集、測試集，別看錯。', '可以直接填百分比，例如 47.92%。', '第二部分要維持「標準化」：測試集 20%、驗證集 20%、k = 25。'],
        explanation: '不縮放 23／48 = 47.92%，標準化 38／48 = 79.17%。k = 25 的驗證集是 30／32 = 93.75%，測試集是 27／32 = 84.38%。驗證分數比較高，因為 k = 25 就是靠它挑出來的；要對外報告的是測試分數。',
        mistakes: [
          { answer: { none: '75.89%', standard: '93.75%', val: '93.75%', test: '84.38%' }, why: '前兩格讀成訓練集的分數。' },
          { answer: { none: '47.92%', standard: '79.17%', val: '84.38%', test: '93.75%' }, why: '把驗證集和測試集弄反了。' },
        ],
      },
      {
        id: 'ml04-m-leak', kind: 'table', title: '洩漏前後的分數',
        statement: '用「洩漏前後的分數」的「前處理與評分」。先按「恢復預設設定」，讀出測試集的正確率。接著勾選「先刪除重複的列」，讀出測試集的列數與正確率。再把「補值與縮放看哪些列」改成「看全部（資料洩漏）」，讀出正確率。最後改回「只看訓練集」，把模型換成基準，讀出正確率。容許誤差 1 個百分點。',
        blanks: [
          { id: 'before', label: '保留重複的列：測試集正確率', query: { of: 'score', dataset: 'ml04-members', prep: membersPrep(), part: 'test' }, answer: 0.8958, tolerance: 0.01 },
          { id: 'rows', label: '刪除重複後，測試集的列數', query: { of: 'part-size', dataset: 'ml04-members', prep: membersPrep({ dropDuplicates: true }), part: 'test' }, answer: 30 },
          { id: 'after', label: '刪除重複後：測試集正確率', query: { of: 'score', dataset: 'ml04-members', prep: membersPrep({ dropDuplicates: true }), part: 'test' }, answer: 0.6333, tolerance: 0.01 },
          { id: 'all', label: '刪除重複、補值與縮放看全部：測試集正確率', query: { of: 'score', dataset: 'ml04-members', prep: membersPrep({ dropDuplicates: true, fitOn: 'all' }), part: 'test' }, answer: 0.6333, tolerance: 0.01 },
          { id: 'base', label: '刪除重複、基準模型：測試集正確率', query: { of: 'score', dataset: 'ml04-members', prep: membersPrep({ dropDuplicates: true, model: { kind: 'baseline' } }), part: 'test' }, answer: 0.6, tolerance: 0.01 },
        ],
        hints: ['k = 1 時訓練集永遠是 100%，要看的是測試集。', '第四格和第三格可能一樣，這不是你操作錯了。', '基準在「模型」選單裡：「基準：都猜最常見的類別」。'],
        explanation: '保留重複是 43／48 = 89.58%；刪除後是 19／30 = 63.33%，只比基準的 18／30 = 60% 多答對一列。補值與縮放看全部時分數完全沒變：這種洩漏存在，但這一次影響小到看不出來。',
        mistakes: [
          { answer: { before: '100%', rows: '30', after: '100%', all: '100%', base: '58.57%' }, why: '讀成訓練集的分數。' },
          { answer: { before: '63.33%', rows: '48', after: '89.58%', all: '89.58%', base: '66.67%' }, why: '前後弄反了：勾選「先刪除重複的列」之後，分數是變低。' },
        ],
      },
      {
        id: 'ml04-m-classify', kind: 'classify', title: '這樣做有沒有洩漏？',
        statement: '書店要在新書上架之前，預測它第一個月會不會賣得好。判斷下面每一種做法有沒有資料洩漏。',
        categories: ['沒有洩漏', '資料洩漏'],
        items: [
          { id: 'ml04-c-price', text: '把書的定價當成特徵', answer: 0, why: '定價在上架之前就決定了，預測的當下知道。' },
          { id: 'ml04-c-reorder', text: '把「上架第一個月補貨幾次」當成特徵', answer: 1, why: '補貨是賣得好的結果，預測的當下還沒發生。' },
          { id: 'ml04-c-author', text: '把「同一位作者上一本書第一個月的銷量」當成特徵', answer: 0, why: '上一本書的銷量是過去的紀錄，新書上架前就查得到。' },
          { id: 'ml04-c-dup', text: '切分之前，先刪掉完全重複的列', answer: 0, why: '刪重複不需要從資料學任何值，而且能避免同一本書出現在兩邊。' },
          { id: 'ml04-c-fill', text: '切分之前，用全部的書算出定價的中位數來補缺值', answer: 1, why: '中位數看過了測試集的定價；影響通常很小，但仍然是洩漏。' },
          { id: 'ml04-c-apply', text: '用訓練集的平均與標準差，換算測試集的定價', answer: 0, why: '這正是正確的做法：從訓練集學，套用到測試集。' },
          { id: 'ml04-c-select', text: '用全部書的「賣得好」挑出最相關的 5 欄，再切分', answer: 1, why: '挑欄位時用了測試集的答案，純雜訊也能得到很高的分數。' },
        ],
        hints: ['問自己：新書上架前的那一刻，這個資訊知道嗎？', '再問：這一步算出來的值，有沒有用到測試集的列？'],
        explanation: '三種洩漏：答案之後才知道的欄位（補貨次數）、用全部的列學補值、用全部的答案挑特徵。其餘只用了上架前知道的資訊，或只從訓練集學。',
        mistakes: [
          { answer: { 'ml04-c-price': '0', 'ml04-c-reorder': '0', 'ml04-c-author': '0', 'ml04-c-dup': '0', 'ml04-c-fill': '1', 'ml04-c-apply': '0', 'ml04-c-select': '1' }, why: '以為資料表裡有的欄位都可以用，沒有想到補貨次數是一個月後才有的。' },
          { answer: { 'ml04-c-price': '0', 'ml04-c-reorder': '1', 'ml04-c-author': '1', 'ml04-c-dup': '0', 'ml04-c-fill': '1', 'ml04-c-apply': '1', 'ml04-c-select': '1' }, why: '以為只要和銷量或測試集有關就是洩漏，沒有看是不是事先知道、從哪裡學的。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml04-x-scale', title: '只從訓練集學會補值與標準化',
      statement: '讀入一份 CSV，`part` 欄是 `train` 或 `test`，`price` 欄是定價，可能是空的。依序做：用訓練集已知的定價算出中位數；用它補上所有的空格（訓練集與測試集都補）；用補完的訓練集算出平均數與標準差（除以 n）；最後用這兩個值把測試集的定價標準化。',
      inputFormat: '第一行是欄名 `part,price`，之後每行一本書。訓練集與測試集的列可能交錯。',
      outputFormat: '第一行印出訓練集的中位數、平均數與標準差，以空白分隔；之後依原本的順序，每本測試集的書印一行標準化後的定價。所有數字印到小數第二位，結果是 0 時印 `0.00`，不印 `-0.00`。標準差是 0 時，第一行照樣印 `0.00`，但換算時改除以 1。訓練集沒有任何已知的定價時，只印 `no training price`。',
      constraints: ['1 到 200 列，`part` 只會是 `train` 或 `test`', '定價是 0 到 10000 的數字，或空的', '測試集可能沒有任何一列'],
      samples: [
        { kind: 'normal', input: 'part,price\ntrain,200\ntrain,300\ntrain,\ntrain,400\ntest,350\ntest,\ntest,1000\n', output: '300.00 300.00 70.71\n0.71\n0.00\n9.90', note: '中位數只看訓練集：300；補值後的訓練集是 200、300、300、400，平均 300、標準差 70.71' },
      ],
      tests: [
        { kind: 'normal', input: 'part,price\ntest,900\ntrain,180\ntrain,220\ntest,250\ntrain,260\ntrain,1260\ntrain,\ntest,\n', output: '240.00 432.00 414.84\n1.13\n-0.44\n-0.46', note: '兩份交錯；訓練集有一本 1260 元：補中位數 240，測試集的 900 元不能參與計算' },
        { kind: 'edge', input: 'part,price\ntrain,250\ntrain,250\ntrain,\ntest,250\ntest,280\n', output: '250.00 250.00 0.00\n0.00\n30.00', note: '訓練集補值後全部相同，標準差是 0，換算時除以 1' },
        { kind: 'edge', input: 'part,price\ntrain,120.5\ntrain,130.5\n', output: '125.50 125.50 5.00', note: '沒有測試集的列，只印第一行' },
        { kind: 'error', input: 'part,price\ntrain,\ntrain,\ntest,300\n', output: 'no training price', note: '訓練集沒有任何已知的定價' },
      ],
      hints: [
        '`books.loc[books["part"] == "train", "price"]` 取出訓練集的定價；`median()` 會自動略過空格。',
        '順序很重要：先補值，再算平均與標準差；標準差要寫 `std(ddof=0)`。',
        '印標準化後的定價用 `f"{value:z.2f}"`：`z` 讓 `-0.00` 印成 `0.00`。',
        '常見錯誤（測資會抓到）：用全部的列算中位數、補平均數、用 pandas 預設的 `std()`、補值之前就算好標準差。',
      ],
      solution: { Python: code`import sys
import pandas as pd

books = pd.read_csv(sys.stdin)
train = books.loc[books["part"] == "train", "price"]
test = books.loc[books["part"] == "test", "price"]

if train.notna().sum() == 0:
    print("no training price")
else:
    fill = train.median()           # 只從訓練集學
    train = train.fillna(fill)      # 先補值，再學平均與標準差
    mean, sd = train.mean(), train.std(ddof=0)
    print(f"{fill:.2f} {mean:.2f} {sd:.2f}")
    if sd == 0:
        sd = 1                      # 全部一樣的欄，不能除以 0
    for price in test.fillna(fill):
        print(f"{(price - mean) / sd:z.2f}")` },
      judge: 'none',
    },
    {
      id: 'ml04-x-encode', title: '用 ColumnTransformer 編碼類型與開本',
      statement: '讀入一份 CSV，欄位是 `part`、`kind`（類型，可能是空的）與 `size`（開本，`S`、`M` 或 `L`）。只用訓練集決定編碼的規則，再印出測試集編碼後的樣子：類型用 one-hot，開本依 S、M、L 編成 0、1、2。類型是空的時，補上訓練集最常見的類型（一樣多時取字母順序在前的）；測試集出現訓練集沒有的類型時，one-hot 的每一欄都是 0。',
      inputFormat: '第一行是欄名 `part,kind,size`，之後每行一本書。類型是小寫英文單字，例如 novel、comic、cook、travel、poetry。',
      outputFormat: '第一行印出 one-hot 的欄名（訓練集有的類型，依字母順序），最後加上 `size`。之後每本測試集的書印一行整數。全部以一個空白分隔。',
      constraints: ['訓練集至少一列有類型，測試集至少一列', '開本一定是 S、M、L 其中之一'],
      samples: [
        { kind: 'normal', input: 'part,kind,size\ntrain,novel,S\ntrain,comic,L\ntrain,novel,M\ntrain,cook,M\ntest,cook,L\ntest,travel,S\ntest,,M\n', output: 'comic cook novel size\n0 1 0 2\n0 0 0 0\n0 0 1 1', note: 'travel 沒在訓練集出現，類型全部是 0；空的類型補上最常見的 novel' },
      ],
      tests: [
        { kind: 'normal', input: 'part,kind,size\ntest,comic,M\ntrain,travel,L\ntrain,comic,S\ntest,poetry,L\ntrain,travel,S\ntest,travel,S\n', output: 'comic travel size\n1 0 1\n0 0 2\n0 1 0', note: '測試集的 poetry 不會多出一欄；L 是 2、S 是 0' },
        { kind: 'edge', input: 'part,kind,size\ntrain,comic,S\ntrain,,M\ntrain,novel,L\ntest,,S\ntest,novel,M\n', output: 'comic novel size\n1 0 0\n0 1 1', note: 'comic 與 novel 一樣多，空的補字母順序在前的 comic' },
        { kind: 'edge', input: 'part,kind,size\ntrain,novel,M\ntest,comic,M\n', output: 'novel size\n0 1', note: '訓練集只有一種類型；沒看過的 comic 是 0' },
      ],
      errorPolicy: '題目保證輸入格式正確：part、size 都不會是空的或其他值，所以沒有錯誤輸入的測資。',
      hints: [
        '類型要先補值再編碼：`make_pipeline(SimpleImputer(strategy="most_frequent"), OneHotEncoder(...))`。',
        '`OneHotEncoder` 加上 `handle_unknown="ignore"` 與 `sparse_output=False`；`OrdinalEncoder` 要寫明 `categories=[["S", "M", "L"]]`。',
        '常見錯誤（測資會抓到）：對整張表做 `pd.get_dummies`，測試集才有的類型就多出一欄；沒有指定開本的順序，L 會變成 0。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder

books = pd.read_csv(sys.stdin)
train = books[books["part"] == "train"]
test = books[books["part"] == "test"]

kind = make_pipeline(
    SimpleImputer(strategy="most_frequent"),
    OneHotEncoder(handle_unknown="ignore", sparse_output=False))
size = OrdinalEncoder(categories=[["S", "M", "L"]])
encoder = make_column_transformer((kind, ["kind"]), (size, ["size"]))
encoder.fit(train)                  # 欄位只由訓練集決定

names = encoder.named_transformers_["pipeline"][-1].categories_[0]
print(*names, "size")
for row in encoder.transform(test).astype(int):
    print(*row)` },
      judge: 'none',
    },
    {
      id: 'ml04-x-overlap', title: '揪出重複列造成的假分數',
      statement: '讀入一份已經切好的 CSV，檢查測試集有幾列在訓練集出現過（`price`、`stars`、`label` 三欄都相同），並比較洩漏前後的分數。模型固定是：用訓練集的平均與標準差做標準化，再用 `KNeighborsClassifier(n_neighbors=1)`，以 `price` 與 `stars` 預測 `label`。先算全部測試集的正確率，再算「沒有在訓練集出現過」的那些列的正確率；兩次用同一個訓練好的模型。',
      inputFormat: '第一行是欄名 `part,price,stars,label`，之後每行一本書；`label` 是 0 或 1。',
      outputFormat: '印三行：`overlap 重複的列數 of 測試集列數`、`all 正確率`、`clean 正確率`。正確率是 0 到 1 的小數，印到小數第二位；測試集的每一列都重複時，第三行印 `clean none`。',
      constraints: ['訓練集至少 2 列，測試集至少 1 列，沒有空格', '沒有兩個訓練集的列，和同一個測試集的列距離相同但 `label` 不同'],
      samples: [
        { kind: 'normal', input: 'part,price,stars,label\ntrain,200,4.5,1\ntrain,260,4.0,0\ntrain,320,2.5,0\ntrain,480,3.0,1\ntest,200,4.5,1\ntest,480,3.0,1\ntest,300,2.8,0\ntest,250,4.1,1\n', output: 'overlap 2 of 4\nall 0.75\nclean 0.50', note: '兩列在訓練集出現過，都答對；剩下兩列只對一列' },
      ],
      tests: [
        { kind: 'normal', input: 'part,price,stars,label\ntest,300,4.9,1\ntrain,200,4.8,1\ntrain,290,1.5,0\ntrain,410,4.7,1\ntest,290,1.5,0\ntrain,430,1.9,0\ntest,422,2.2,0\n', output: 'overlap 1 of 3\nall 1.00\nclean 1.00', note: '不標準化時，300 元 4.9 星的書會找到 290 元 1.5 星的鄰居而答錯' },
        { kind: 'edge', input: 'part,price,stars,label\ntrain,200,4.5,1\ntrain,300,2.0,0\ntest,200,4.5,0\ntest,300,2.0,0\n', output: 'overlap 1 of 2\nall 0.50\nclean 0.00', note: '第一列特徵相同、標籤不同，不算重複' },
        { kind: 'edge', input: 'part,price,stars,label\ntrain,200,4.5,1\ntrain,300,2.0,0\ntest,300,2.0,0\ntest,200,4.5,1\n', output: 'overlap 2 of 2\nall 1.00\nclean none', note: '每一列都重複：1.00 是假的，沒有乾淨的列可以評分' },
        { kind: 'edge', input: 'part,price,stars,label\ntrain,250,4.5,1\ntrain,250,2.0,0\ntest,250,2.4,0\ntest,900,4.4,0\n', output: 'overlap 0 of 2\nall 0.50\nclean 0.50', note: '定價全部相同的欄標準差是 0，StandardScaler 會改除以 1' },
      ],
      errorPolicy: '題目保證輸入是已經切好、沒有缺值的 CSV，所以沒有錯誤輸入的測資。',
      hints: [
        '把訓練集的每一列變成 tuple 放進集合：`set(train[whole].itertuples(index=False, name=None))`，再逐列檢查測試集。',
        '重複要連 `label` 一起比：特徵相同但答案不同，不算重複。',
        '常見錯誤（測資會抓到）：沒有標準化就算距離、把「沒有重複的列」是 0 列時拿來除。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

books = pd.read_csv(sys.stdin)
train = books[books["part"] == "train"]
test = books[books["part"] == "test"]
features, whole = ["price", "stars"], ["price", "stars", "label"]

seen = set(train[whole].itertuples(index=False, name=None))
copied = [row in seen for row in test[whole].itertuples(index=False, name=None)]
print(f"overlap {sum(copied)} of {len(test)}")

model = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=1))
model.fit(train[features], train["label"])
right = (model.predict(test[features]) == test["label"]).tolist()
clean = [ok for ok, copy in zip(right, copied) if not copy]
print(f"all {sum(right) / len(right):.2f}")
print(f"clean {sum(clean) / len(clean):.2f}" if clean else "clean none")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml04-q-fill', prompt: '訓練集已知的定價是 200、240、260、280、300、320、340、1260 元，另外有兩本缺定價。1260 元那本是真的精裝書，不是打錯。補哪一個值最合理？',
      options: ['400，因為平均數用到了每一本書的資訊', '290，因為中位數不會被那一本精裝書拉走', '0，因為沒有資料就該是 0，之後模型會自己學會', '1260，因為補最大值最不會低估'],
      answer: 1, explanation: '排序後第 4、5 個是 280 與 300，中位數 290，接近大多數的書。平均數 400 被 1260 拉高，八本裡有七本比它便宜。補 0 等於說這是免費的書，會讓平均掉到 320。補最大值則把兩本普通的書變成精裝書的價格。',
    },
    {
      id: 'ml04-q-fit', prompt: '這段程式切分之後才縮放，問題出在哪裡？',
      code: { language: 'Python', text: 'scaler = StandardScaler()\nX_train = scaler.fit_transform(X_train)\nX_test = scaler.fit_transform(X_test)\nmodel.fit(X_train, y_train)\nprint(model.score(X_test, y_test))' },
      options: ['第 3 行應該用 `transform`：測試集要用訓練集學到的平均與標準差', '應該把縮放移到切分之前，訓練集和測試集才會用同一組平均與標準差', '第 2 行應該用 `transform`，因為訓練集不需要學', '沒有問題：兩邊各自縮放，互不影響，所以沒有洩漏'],
      answer: 0, explanation: '第 3 行的 `fit_transform` 讓測試集用自己的平均與標準差，同樣 300 元在兩邊會變成不同的數字，模型學到的尺度就對不上；只有一列新資料時更會全部變成 0。移到切分之前雖然尺度一致，卻讓訓練看過測試集。第 2 行是對的：一定要先從訓練集 `fit`。「互不影響」正是問題所在。',
    },
    {
      id: 'ml04-q-minmax', prompt: '訓練集的定價最小是 200 元、最大是 600 元，用它學 min-max 縮放。測試集有一本 700 元的書，縮放後是多少？',
      options: ['1，因為 min-max 的結果不會超過 1', '約 1.17，因為 700 ÷ 600', '1.25，用訓練集的最小值與最大值計算，超過 1 是正常的', '會出錯，這一列必須刪掉'],
      answer: 2, explanation: '（700 − 200）÷（600 − 200）= 1.25。只有學習時看過的值保證在 0 到 1 之間，新資料超出範圍是正常的。把它壓成 1 會讓 600 元和 700 元分不出來；700 ÷ 600 忘了先減掉最小值；縮放只是減法與除法，不會出錯，也不需要刪列。',
    },
    {
      id: 'ml04-q-encode', prompt: '有兩個類別欄：開本（小、中、大）與類型（小說、漫畫、食譜、旅遊）。要用 k-NN，哪一種編碼最合理？',
      options: ['兩欄都用 ordinal，欄位最少，距離也最好算', '兩欄都不用編碼，k-NN 會自己比較文字', '類型用 ordinal（依書架位置），開本用 one-hot', '開本用 ordinal（小 0、中 1、大 2），類型用 one-hot'],
      answer: 3, explanation: '開本有天生的順序，大和小的差距本來就該比中和小大，ordinal 保留了這件事。類型沒有順序，編成 0 到 3 會讓「旅遊離小說三步」這種不存在的距離影響鄰居，所以用 one-hot。第三個選項剛好弄反；文字不能算距離，不編碼會出錯。',
    },
    {
      id: 'ml04-q-unknown', prompt: '`OneHotEncoder(handle_unknown="ignore")` 從訓練集學到小說、漫畫、食譜三類。上線後來了一本「繪本」，會得到什麼？',
      options: ['自動多出第四欄，變成 0 0 0 1', '三欄都是 0：0 0 0', '當成最常見的小說：1 0 0', '丟出 `ValueError`，要重新訓練才能用'],
      answer: 1, explanation: '`ignore` 表示沒看過的類別每一欄都填 0，也就是「不屬於認識的任何一類」。欄數在 `fit` 時就固定了，模型只認得三欄，不會多出第四欄。它也不會偷偷換成小說（那是補值做的事）。丟出 `ValueError` 是沒有設定 `handle_unknown` 時的預設行為。',
    },
    {
      id: 'ml04-q-validation', prompt: '你試了 k = 1、5、25 三種設定，想選一個，並告訴店長上線後大概多準。哪一種做法正確？',
      options: ['用訓練集的分數選，再用驗證集的分數告訴店長', '用測試集的分數選，並把這個最高分告訴店長', '用驗證集的分數選，並把這個驗證分數告訴店長', '用驗證集的分數選，選定後再看一次測試集，把測試分數告訴店長'],
      answer: 3, explanation: '驗證集用來選，測試集留到最後估計表現。用訓練集選，永遠會選到 k = 1（它在訓練集上是 100%）。用測試集選再報告同一個分數，或用驗證集選再報告驗證分數，都把「挑中最高的」運氣成分算進去，會偏高；本課的例子裡，驗證集 93.75%，測試集只有 84.38%。',
    },
    {
      id: 'ml04-q-duplicate', prompt: '會員資料有 60 列是重複的。k = 1 的模型，保留重複時測試正確率 89.58%，刪除後 63.33%，基準是 60%。哪一個說法最恰當？',
      options: ['刪除重複讓資料變少，模型才變差，所以應該保留重複的列', '89.58% 才是模型的實力，63.33% 只是測試集變小造成的誤差', '63.33% 比較接近實力：保留重複時，許多測試列在訓練集裡有一模一樣的答案可抄', '重複的列只影響訓練集，測試分數不受影響，兩個數字都可以用'],
      answer: 2, explanation: '預設的切分裡，測試集 48 列有 27 列在訓練集有完全相同的一張，k = 1 找到距離 0 的那一張就照抄。上線後的新會員不會有答案可抄，所以 63.33% 才接近實力。重複的列沒有新資訊，刪掉不會讓模型變笨；測試集變小確實會讓分數晃動，但 20 次切分的平均也從 83.4% 掉到 60.3%，不是誤差。',
    },
    {
      id: 'ml04-q-order', prompt: '資料有 500 欄，你想挑出 10 欄再訓練 k-NN。哪一種順序得到的測試分數可以相信？',
      options: ['先切分，只用訓練集挑欄位、學縮放、訓練，最後用測試集評分', '先用全部的列挑欄位，再切分、縮放、訓練，因為挑欄位不算訓練', '先切分，用測試集挑欄位，再用訓練集訓練，這樣欄位最適合測試', '先用全部的列挑欄位並縮放，再切分，只要模型沒看過測試集就好'],
      answer: 0, explanation: '挑欄位用到了答案，所以它也是訓練的一部分，只能看訓練集。本課的純雜訊範例裡，切分前先用全部的列挑欄位，正確率從 0.478 變成 0.744，全是假的。用測試集挑欄位更直接地偷看考卷。「模型沒看過測試集」不夠，前面每一個學習的步驟都不能看過。',
    },
  ],
};
