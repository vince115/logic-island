import type { LessonContent } from '../schema';
import type { NetLayer, NetSpec } from '@/lib/ml/net';

/**
 * DL01 神經網路基礎. A calculation lesson on the network explorer (ENG-DL1), without Python and without training: every
 * weight is the lesson's or the learner's. Three stories: closing a shop early (one neuron), a safe, a doorbell and a
 * staircase light on two switches (AND, OR, XOR), and the visitors of a lookout café (two layers with ReLU). Every number
 * in the prose is src/lib/ml/net.ts's (tests/dl01-facts.test.ts recomputes them).
 */
const closing: NetSpec = { inputs: ['風力', '雨量'], layers: [{ weights: [[1, 2]], bias: [-9], activation: 'step' }] };
const single: NetSpec = { inputs: ['甲', '乙'], layers: [{ weights: [[1, 1]], bias: [-1], activation: 'step' }] };
const stairs: NetSpec = { inputs: ['甲', '乙'], layers: [{ weights: [[1, 1], [1, 1]], bias: [-1, -2], activation: 'step' }, { weights: [[1, -1]], bias: [-1], activation: 'step' }] };
const cafe: NetSpec = { inputs: ['溫差', '假日'], layers: [{ weights: [[1, 2], [-1, 1]], bias: [0, -1], activation: 'relu' }, { weights: [[10, -5]], bias: [40], activation: 'identity' }] };
/** A network of these sizes; only its parameters are counted. */
const sized = (...sizes: number[]): NetSpec => ({ inputs: Array.from({ length: sizes[0] }, (_, i) => `x${i + 1}`), layers: sizes.slice(1).map((n, i): NetLayer => ({ weights: Array.from({ length: n }, () => Array.from({ length: sizes[i] }, () => 1)), bias: Array.from({ length: n }, () => 0), activation: 'relu' })) });

export const DL01: LessonContent = {
  lessonId: 'DL01',
  motivation: '港邊的老公寓有一盞樓梯燈，樓上樓下各有一個開關，按哪一個都能開燈或關燈。水電師傅的女兒想寫一個會判斷「燈現在亮不亮」的小模型。她用 ML09 學過的方法，把兩個開關各乘上一個權重、加起來、看有沒有超過門檻，調了一個下午，四種情況最多只對三種。問題不在她的耐心：這種模型不管怎麼調，都做不到。本課先看一個神經元能做什麼、不能做什麼，再把三個神經元接起來解決這盞燈，最後用一個矩陣寫下一整層的計算。',
  sections: [
    {
      id: 'dl01-neuron', title: '一個神經元：加權、加總、過門檻',
      blocks: [
        { type: 'p', text: '先看一個真的要做的決定。碼頭邊的小吃店老闆，每天下午看預報決定要不要提早打烊。他在意兩件事：風力（級）和雨量（公分），而雨比風更麻煩。把他的想法寫成算式：' },
        { type: 'list', ordered: true, items: [
          '每個輸入乘上一個權重（weight）：風力乘 1，雨量乘 2。權重愈大，這個輸入說話愈大聲；負的權重會把結果往反方向推。',
          '全部加起來，再加上偏差（bias）−9。偏差不看任何輸入，它決定要多大的風雨才算數。',
          '加總不小於 0 就答 1（提早打烊），否則答 0（照常營業）。',
        ] },
        { type: 'table', head: ['今天的預報', '加總', '答案'], rows: [
          ['風力 5、雨量 1', '1 × 5 ＋ 2 × 1 − 9 ＝ −2', '0，照常營業'],
          ['風力 5、雨量 3', '1 × 5 ＋ 2 × 3 − 9 ＝ 2', '1，提早打烊'],
          ['風力 8、雨量 0', '1 × 8 ＋ 2 × 0 − 9 ＝ −1', '0，照常營業'],
        ] },
        { type: 'p', text: '這就是一個人工神經元，也叫感知器（perceptron），1958 年由 Rosenblatt 提出。最後那個「過門檻就答 1」的步驟，叫激活函數，英文是 activation function。偏差和門檻是同一件事的兩種寫法：「加總不小於 9」和「加總減 9 不小於 0」完全一樣，寫成偏差，門檻就可以永遠是 0。' },
        { type: 'p', text: 'ML09 的邏輯迴歸也是一個神經元，只是最後一步換成 sigmoid，答的是 0 到 1 之間的機率，而不是只有 0 和 1。所以你早就用過神經元了，只是當時只有一個。' },
      ],
    },
    {
      id: 'dl01-line', title: '一個神經元只能畫一條直線',
      blocks: [
        { type: 'p', text: '現在只看兩個輸入，每個不是 0 就是 1，一共四種情況。公寓裡有三個東西接在開關甲和開關乙上：' },
        { type: 'table', head: ['甲', '乙', '保險箱（兩把鑰匙都要轉）', '門鈴（按一個就響）', '樓梯燈（剛好一個往上才亮）'], rows: [
          ['0', '0', '0', '0', '0'], ['0', '1', '0', '1', '1'], ['1', '0', '0', '1', '1'], ['1', '1', '1', '1', '0'],
        ] },
        { type: 'p', text: '程式裡管這三種關係叫 `AND`、`OR` 和 `XOR`。在下面調整兩個權重和偏差，先讓保險箱四列全對，再換成門鈴。底色的交界就是這個神經元畫出來的線，線的一邊答 1，另一邊答 0：' },
        { type: 'example', id: 'dl01-x-neuron' },
        { type: 'p', text: '保險箱的一組答案是權重 1 和 1、偏差 −1.5；門鈴把偏差改成 −0.5 就行，線往左下平移，多圈進兩個點。換成樓梯燈，怎麼調都最多對三列。看圖就知道原因：要答 1 的兩個點在對角，要答 0 的兩個點在另一個對角，一條直線分不開它們。' },
        { type: 'p', text: '也可以用算式證明。假設有一組權重做得到，那麼：' },
        { type: 'list', items: [
          '甲乙都是 0 要答 0：偏差 ＜ 0。',
          '只有甲是 1 要答 1：甲的權重 ＋ 偏差 ≥ 0；只有乙是 1 也一樣：乙的權重 ＋ 偏差 ≥ 0。',
          '把後面兩條相加：兩個權重 ＋ 兩份偏差 ≥ 0。偏差是負的，拿掉一份只會變大，所以兩個權重 ＋ 一份偏差 ＞ 0。',
          '可是甲乙都是 1 要答 0，需要兩個權重 ＋ 偏差 ＜ 0。兩句話互相矛盾，所以這組權重不存在。',
        ] },
        { type: 'callout', tone: 'note', title: '一個例子讓研究停了好幾年', text: '1969 年 Minsky 和 Papert 在《Perceptrons》這本書裡證明了單層感知器的這類限制，`XOR` 是最有名的例子。接下來好些年，神經網路的研究經費和熱度都掉了下來。多接一層就能解決，當時的人也知道；難的是沒有好方法算出中間那一層的權重，那是 DL05 的主題。' },
      ],
    },
    {
      id: 'dl01-layers', title: '接成兩層，樓梯燈就亮了',
      blocks: [
        { type: 'p', text: '一個神經元不會，就分工。樓梯燈可以換句話說：「至少一個往上，而且不是兩個都往上」。前半句是門鈴，後半句是保險箱的相反，這兩件事單一神經元都會做：' },
        { type: 'list', items: [
          '第一個神經元問「至少一個嗎？」：甲 ＋ 乙 − 1 不小於 0。',
          '第二個神經元問「兩個都是嗎？」：甲 ＋ 乙 − 2 不小於 0。',
          '輸出的神經元看這兩個答案：第一個 − 第二個 − 1 不小於 0，意思是「第一個說是，第二個說不是」。',
        ] },
        { type: 'table', head: ['甲', '乙', '至少一個', '兩個都是', '輸出的加總', '燈'], rows: [
          ['0', '0', '0', '0', '0 − 0 − 1 ＝ −1', '0'], ['0', '1', '1', '0', '1 − 0 − 1 ＝ 0', '1'], ['1', '0', '1', '0', '1 − 0 − 1 ＝ 0', '1'], ['1', '1', '1', '1', '1 − 1 − 1 ＝ −1', '0'],
        ] },
        { type: 'p', text: '中間那兩個神經元，外面看不到它們的答案，所以叫隱藏層（hidden layer）。最後一個叫輸出層。從輸入開始，一層一層往後算，直到輸出，這個過程叫前向傳播（forward propagation）。在下面切換兩個網路，看平面被切成什麼樣子，再到「逐層計算」撥動兩個開關：' },
        { type: 'example', id: 'dl01-x-stairs' },
        { type: 'p', text: '兩層的網路在平面上切出一條斜的帶子，帶子裡答 1。它沒有把直線變彎，而是用兩條直線夾出一塊。看表格裡隱藏層的兩欄，會發現另一種說法：（0, 1）和（1, 0）經過隱藏層之後都變成（1, 0），原本在對角的兩個點疊在一起，後面的神經元要分開它們就很容易。隱藏層的工作，是把資料換成另一種比較好分的樣子。' },
        { type: 'callout', tone: 'note', title: '怎麼數有幾層', text: '輸入不會計算，通常不算一層。所以「兩個輸入、兩個隱藏神經元、一個輸出」叫兩層網路，也有人說「有一層隱藏層的網路」。隱藏層多的網路就稱為深度神經網路，深度學習的「深」就是指層數。' },
      ],
    },
    {
      id: 'dl01-matrix', title: '一整層寫成一次矩陣乘法',
      blocks: [
        { type: 'p', text: '門檻只會答 0 和 1，答不出「會來幾個人」。山頂的咖啡店想估每天的來客數，用兩個輸入：溫差（今天比平常高幾度）和假日（放假是 1，上班是 0）。隱藏層換一種激活函數 `ReLU`：加總是正的就照樣傳出去，是負的就傳 0。輸出層直接傳出加總。' },
        { type: 'p', text: '以「比平常高 3 度的假日」為例，x ＝ [3, 1]：' },
        { type: 'table', head: ['神經元', '加總', '傳出去'], rows: [
          ['隱藏層之 1', '1 × 3 ＋ 2 × 1 ＋ 0 ＝ 5', '5'],
          ['隱藏層之 2', '(−1) × 3 ＋ 1 × 1 − 1 ＝ −3', '0'],
          ['輸出', '10 × 5 ＋ (−5) × 0 ＋ 40 ＝ 90', '90 人'],
        ] },
        { type: 'p', text: '隱藏層的兩行算式長得一樣，只有權重不同。把權重排成矩陣 W，一列放一個神經元、一欄放一個輸入，偏差排成 b，整層就是一行：z ＝ W x ＋ b。這裡 W ＝ [[1, 2], [−1, 1]]，b ＝ [0, −1]，算出 z ＝ [5, −3]。矩陣乘向量的規則就是「拿一列，和 x 一個一個相乘再加起來」，也就是 ML14 的內積。在下面換輸入，比較「逐層計算」和「寫成矩陣」：' },
        { type: 'example', id: 'dl01-x-cafe' },
        { type: 'p', text: '寫成矩陣不只是省紙。形狀可以先檢查對不對：上一層傳來 4 個數字，這一層有 6 個神經元，W 就一定是 6 × 4。電腦算矩陣乘法也特別快，ML02 看過向量化比迴圈快多少，整個深度學習的程式都建立在這上面。' },
        { type: 'p', text: '權重和偏差合稱參數。咖啡店的網路有 4 ＋ 2 ＋ 2 ＋ 1 ＝ 9 個。辨認手寫數字的小網路，輸入是 28 × 28 ＝ 784 個像素，隱藏層 128 個神經元，輸出 10 個：第一層 784 × 128 ＋ 128 ＝ 100,480，第二層 128 × 10 ＋ 10 ＝ 1,290，合計 101,770 個。沒有人能用手調十萬個旋鈕。' },
        { type: 'callout', tone: 'note', title: '權重從哪裡來？', text: '這一課的權重都是人寫的，只是為了看清楚網路怎麼計算。真正的網路從亂數開始，用資料把權重慢慢調好：先量出答案錯得多嚴重（DL02 的損失函數），再一步一步往錯得比較少的方向走（DL03 的梯度下降），每個權重該動多少則由反向傳播算出（DL05）。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl01-q-bias', prompt: '小吃店老闆變得更小心，希望風雨沒那麼大也提早打烊，但風和雨哪個比較重要維持不變。該改什麼？',
      options: ['把偏差從 −9 改成 −12', '把偏差從 −9 改成 −6', '把兩個權重都改成負的', '把雨量的權重改成 0'],
      answer: 1, explanation: '偏差 −6 表示風力加兩倍雨量只要到 6 就打烊，比 9 容易達到。改成 −12 方向相反，會更難打烊。權重的比例決定哪個輸入重要，題目說維持不變，所以不要動它。',
    },
    {
      id: 'dl01-q-xor', prompt: '有人說：「樓梯燈的問題，只要把權重調得更精細，單一神經元總有一天能四列全對。」這句話對嗎？',
      options: ['對，只要權重的小數位數夠多', '對，只要把門檻改成 sigmoid', '不對，因為資料只有四列，太少了', '不對，一個神經元只能用一條直線切開平面，這四個點沒有任何一條直線分得開'],
      answer: 3, explanation: '要答 1 的兩個點在一條對角線上，要答 0 的在另一條，這是位置的問題，和精細程度或資料多少無關。換成 sigmoid，機率 0.5 的交界仍然是一條直線，所以邏輯迴歸也做不到。',
    },
    {
      id: 'dl01-q-hidden', prompt: '樓梯燈的兩層網路裡，隱藏層為什麼有用？',
      options: ['它把四種情況換成新的兩個數字，換完之後一條直線就分得開', '它記住了四種情況的答案', '它讓輸出層的直線變成曲線', '它把每個輸入都標準化了'],
      answer: 0, explanation: '隱藏層答的是「至少一個嗎？」和「兩個都是嗎？」。（0, 1）和（1, 0）都變成（1, 0），輸出層用一條直線就能把它和其他兩個點分開。輸出層自己仍然只會畫直線，權重裡也沒有存任何一列資料。',
    },
    {
      id: 'dl01-q-shape', prompt: '某一層有 5 個神經元，上一層傳來 8 個數字。照本課的寫法（一列一個神經元），W 的形狀與這一層的參數個數是？',
      options: ['8 × 5，共 40 個', '5 × 8，共 40 個', '5 × 8，共 45 個', '8 × 5，共 48 個'],
      answer: 2, explanation: '一列一個神經元，所以 5 列；一欄一個輸入，所以 8 欄，權重 40 個。每個神經元還有一個偏差，再加 5 個，共 45 個。40 是忘了偏差；48 是替每個輸入加了偏差。',
    },
    {
      id: 'dl01-q-forward', prompt: '咖啡店的網路，輸入 x ＝ [0, 0]（和平常一樣熱的上班日）。隱藏層的加總是 [0, −1]，經過 ReLU 之後，輸出是多少人？',
      options: ['35', '40', '45', '0'],
      answer: 1, explanation: 'ReLU 把負的變成 0，所以隱藏層傳出 [0, 0]，輸出只剩偏差 40。45 是忘了套 ReLU，拿 −1 去乘 −5。輸入全是 0，答案不一定是 0，偏差就是負責這件事。',
    },
    {
      id: 'dl01-q-logistic', prompt: '下面哪一句正確描述邏輯迴歸和神經網路的關係？',
      options: ['兩者毫無關係，一個是統計，一個是仿生', '邏輯迴歸是有一層隱藏層的神經網路', '神經網路的每個神經元都必須用 sigmoid', '邏輯迴歸可以看成只有一個神經元的網路，激活函數是 sigmoid'],
      answer: 3, explanation: '邏輯迴歸就是加權、加總、加偏差，再經過 sigmoid，沒有隱藏層。神經元的激活函數可以換，這一課就用過門檻和 ReLU。',
    },
    {
      id: 'dl01-q-params', prompt: '一個網路有 10 個輸入、一層 20 個神經元的隱藏層、2 個輸出。隱藏層改成 40 個神經元，參數大約變成幾倍？',
      options: ['兩倍', '四倍', '不變，因為輸入和輸出沒變', '二十倍'],
      answer: 0, explanation: '原來是 10 × 20 ＋ 20 ＋ 20 × 2 ＋ 2 ＝ 262，改完是 10 × 40 ＋ 40 ＋ 40 × 2 ＋ 2 ＝ 522，將近兩倍。如果是兩層相鄰的隱藏層都加倍，它們之間的權重才會變成四倍。',
    },
  ],
  ml: {
    datasets: [
      {
        id: 'dl01-flat', title: '兩個開關的四種情況', note: '每一列是開關甲與開關乙的一種位置，以及三個東西該有的反應；',
        columns: [
          { id: 'a', label: '甲', type: 'number' }, { id: 'b', label: '乙', type: 'number' },
          { id: 'safe', label: '保險箱', type: 'category', values: ['鎖著', '打開'] },
          { id: 'bell', label: '門鈴', type: 'category', values: ['安靜', '響'] },
          { id: 'lamp', label: '樓梯燈', type: 'category', values: ['暗', '亮'] },
        ],
        rows: [[0, 0, '鎖著', '安靜', '暗'], [0, 1, '鎖著', '響', '亮'], [1, 0, '鎖著', '響', '亮'], [1, 1, '打開', '響', '暗']],
      },
    ],
    explorers: [
      {
        type: 'network', id: 'dl01-x-neuron', title: '親手調一個神經元', dataset: 'dl01-flat', views: ['neuron', 'table'], columns: ['a', 'b'], targets: ['safe', 'bell', 'lamp'],
        description: '選一個要學的東西，調整兩個權重和偏差，讓四列全對。先試保險箱和門鈴，最後試樓梯燈。',
        nets: [{ label: '一個神經元', net: single }], at: [0, 0], input: [{ min: 0, max: 1, step: 1 }, { min: 0, max: 1, step: 1 }],
        neuron: { weights: [1, 1], bias: 0, range: { min: -3, max: 3, step: 0.5 } },
      },
      {
        type: 'network', id: 'dl01-x-stairs', title: '一個神經元和三個神經元', dataset: 'dl01-flat', views: ['boundary', 'forward'], columns: ['a', 'b'], targets: ['lamp'],
        description: '同一盞樓梯燈，換成兩層的網路。看平面怎麼被切開，再撥動開關，追蹤每個神經元傳出去的數字。',
        nets: [{ label: '一個神經元', net: single }, { label: '兩層，三個神經元', net: stairs }], at: [1, 0], input: [{ min: 0, max: 1, step: 1 }, { min: 0, max: 1, step: 1 }],
      },
      {
        type: 'network', id: 'dl01-x-cafe', title: '山頂咖啡店的來客數', views: ['forward', 'matrix'],
        description: '兩個輸入、兩個 ReLU 神經元、一個輸出。換溫差和假日，比較一個一個算，和一整層用矩陣算。',
        nets: [{ label: '來客數', net: cafe }], at: [3, 1], input: [{ min: -6, max: 6, step: 1 }, { min: 0, max: 1, step: 1 }],
      },
    ],
    exercises: [
      {
        id: 'dl01-m-closing', kind: 'table', title: '練習一：今天提早打烊嗎？',
        statement: '小吃店的神經元：風力的權重 1、雨量的權重 2、偏差 −9，加總不小於 0 就答 1。用紙筆算出下面的加總與答案。',
        blanks: [
          { id: 'calm', label: '風力 3、雨量 2：加總', query: { of: 'neuron', net: closing, x: [3, 2], layer: 1, neuron: 1, what: 'sum' }, answer: -2 },
          { id: 'storm', label: '風力 7、雨量 4：加總', query: { of: 'neuron', net: closing, x: [7, 4], layer: 1, neuron: 1, what: 'sum' }, answer: 6 },
          { id: 'edge', label: '風力 5、雨量 2：答案（0 或 1）', query: { of: 'neuron', net: closing, x: [5, 2], layer: 1, neuron: 1, what: 'answer' }, answer: 1 },
        ],
        hints: ['加總 ＝ 1 × 風力 ＋ 2 × 雨量 − 9。', '加總剛好是 0 的時候，照題目的規則該答什麼？'],
        explanation: '3 ＋ 4 − 9 ＝ −2；7 ＋ 8 − 9 ＝ 6；5 ＋ 4 − 9 ＝ 0，不小於 0，所以答 1。剛好在門檻上的情況，規則要先講清楚。',
        mistakes: [
          { answer: { calm: '7', storm: '15', edge: '1' }, why: '忘了加上偏差 −9。' },
          { answer: { calm: '-2', storm: '6', edge: '0' }, why: '加總是 0，規則是「不小於 0 就答 1」。' },
        ],
      },
      {
        id: 'dl01-m-lamp', kind: 'choice', title: '練習二：樓梯燈調得出來嗎？',
        statement: '用「親手調一個神經元」，把要學的標籤換成「樓梯燈」。一個神經元可不可以四列全對？',
        query: { of: 'separable', dataset: 'dl01-flat', columns: ['a', 'b'], target: 'lamp' }, options: ['可以', '不可以'], answer: 1,
        hints: ['先試著讓三列對，再看剩下那一列在哪裡。', '要答 1 的兩個點在對角。能不能畫一條直線，把它們和另外兩個點分開？'],
        explanation: '不可以。一個神經元只能畫一條直線，而這四個點要兩條線才夾得出來。調不出來不是因為試得不夠久，課文裡有證明。',
        mistakes: [{ answer: { choice: '0' }, why: '最多只能對三列：圈進其中兩個點的線，一定也會圈進第三個，或漏掉一個。' }],
      },
      {
        id: 'dl01-m-forward', kind: 'table', title: '練習三：兩個開關都往上',
        statement: '用樓梯燈的兩層網路，手算甲 ＝ 1、乙 ＝ 1 的前向傳播。第一個隱藏神經元是甲 ＋ 乙 − 1，第二個是甲 ＋ 乙 − 2，輸出是第一個的答案 − 第二個的答案 − 1，每個都是不小於 0 就答 1。',
        blanks: [
          { id: 'h1', label: '第一個隱藏神經元的答案', query: { of: 'neuron', net: stairs, x: [1, 1], layer: 1, neuron: 1, what: 'answer' }, answer: 1 },
          { id: 'h2', label: '第二個隱藏神經元的答案', query: { of: 'neuron', net: stairs, x: [1, 1], layer: 1, neuron: 2, what: 'answer' }, answer: 1 },
          { id: 'sum', label: '輸出層的加總', query: { of: 'neuron', net: stairs, x: [1, 1], layer: 2, neuron: 1, what: 'sum' }, answer: -1 },
          { id: 'out', label: '輸出（燈亮是 1）', query: { of: 'net-output', net: stairs, x: [1, 1], output: 1 }, answer: 0 },
        ],
        hints: ['兩個隱藏神經元的加總分別是 1 和 0。', '輸出層看的是隱藏神經元的答案（0 或 1），不是它們的加總。'],
        explanation: '加總是 1 和 0，都不小於 0，所以兩個都答 1。輸出層的加總是 1 − 1 − 1 ＝ −1，答 0：兩個開關都往上，燈是暗的。',
        mistakes: [
          { answer: { h1: '1', h2: '0', sum: '0', out: '1' }, why: '第二個神經元的加總是 1 ＋ 1 − 2 ＝ 0，不小於 0，要答 1。' },
          { answer: { h1: '1', h2: '1', sum: '0', out: '1' }, why: '輸出層用到隱藏層的加總（1 和 0），應該用它們的答案（1 和 1）。' },
        ],
      },
      {
        id: 'dl01-m-cafe', kind: 'table', title: '練習四：咖啡店的兩天',
        statement: '用咖啡店的網路手算：W ＝ [[1, 2], [−1, 1]]，b ＝ [0, −1]，隱藏層用 ReLU；輸出 ＝ 10 × 第一個 − 5 × 第二個 ＋ 40。算完再用瀏覽器互動核對。',
        blanks: [
          { id: 'hot1', label: 'x ＝ [2, 1]：隱藏層第一個的加總', query: { of: 'neuron', net: cafe, x: [2, 1], layer: 1, neuron: 1, what: 'sum' }, answer: 4 },
          { id: 'hot2', label: 'x ＝ [2, 1]：隱藏層第二個傳出去', query: { of: 'neuron', net: cafe, x: [2, 1], layer: 1, neuron: 2, what: 'answer' }, answer: 0 },
          { id: 'hot', label: 'x ＝ [2, 1]：來客數', query: { of: 'net-output', net: cafe, x: [2, 1], output: 1 }, answer: 80 },
          { id: 'cold', label: 'x ＝ [−4, 0]：來客數', query: { of: 'net-output', net: cafe, x: [-4, 0], output: 1 }, answer: 25 },
        ],
        hints: ['W 的第一列 [1, 2] 是第一個神經元的權重，和 x 相乘再相加。', 'ReLU：負的變成 0，正的不變。'],
        explanation: '第一天：z ＝ [4, −2]，ReLU 之後是 [4, 0]，10 × 4 ＋ 40 ＝ 80。第二天：z ＝ [−4, 3]，ReLU 之後是 [0, 3]，−5 × 3 ＋ 40 ＝ 25。兩天由不同的神經元負責：熱的時候第一個有反應，冷的時候換第二個。',
        mistakes: [
          { answer: { hot1: '4', hot2: '-2', hot: '90', cold: '-15' }, why: '忘了 ReLU，把負的加總直接傳給輸出層。' },
          { answer: { hot1: '1', hot2: '4', hot: '30', cold: '40' }, why: '把 W 的欄當成列：一個神經元的權重是一整列。' },
        ],
      },
      {
        id: 'dl01-m-count', kind: 'table', title: '練習五：數參數',
        statement: '算出下面三個網路各有多少參數（權重加上偏差）。「4 → 6 → 3」的意思是 4 個輸入、6 個隱藏神經元、3 個輸出。',
        blanks: [
          { id: 'one', label: '3 → 1', query: { of: 'net-parameters', net: sized(3, 1) }, answer: 4 },
          { id: 'two', label: '4 → 6 → 3', query: { of: 'net-parameters', net: sized(4, 6, 3) }, answer: 51 },
          { id: 'three', label: '4 → 6 → 6 → 3', query: { of: 'net-parameters', net: sized(4, 6, 6, 3) }, answer: 93 },
        ],
        hints: ['一層的權重 ＝ 上一層的個數 × 這一層的個數。', '輸入沒有偏差，其他每個神經元都有一個。'],
        explanation: '3 ＋ 1 ＝ 4；24 ＋ 6 ＋ 18 ＋ 3 ＝ 51；多一層 6 個的隱藏層，再加 6 × 6 ＋ 6 ＝ 42，變成 93。',
        mistakes: [
          { answer: { one: '3', two: '42', three: '78' }, why: '只數了權重，忘了偏差。' },
          { answer: { one: '4', two: '13', three: '19' }, why: '把各層的個數相加了；每個神經元都接到上一層的全部，所以要相乘。' },
        ],
      },
      {
        id: 'dl01-m-who', kind: 'classify', title: '練習六：這個數字是誰決定的？',
        statement: '網路裡有很多數字，來源不同。把下面六項分成三類。',
        categories: ['人先決定好的', '用資料訓練出來的', '每筆資料當場算出來的'],
        items: [
          { id: 'dl01-w-weight', text: '咖啡店網路裡，溫差接到第一個神經元的權重', answer: 1, why: '權重是參數，真正的網路由訓練調出來。這一課為了示範才用手寫。' },
          { id: 'dl01-w-hidden', text: '隱藏層有幾個神經元', answer: 0, why: '網路的形狀在訓練之前就要決定，屬於 ML22 的超參數。' },
          { id: 'dl01-w-answer', text: '隱藏層第二個神經元，今天傳出去的數字', answer: 2, why: '換一筆輸入，這個數字就不同。它是前向傳播的中間結果。' },
          { id: 'dl01-w-bias', text: '輸出層的偏差', answer: 1, why: '偏差也是參數，和權重一起訓練。' },
          { id: 'dl01-w-curve', text: '隱藏層用 ReLU 還是 sigmoid', answer: 0, why: '激活函數由設計網路的人選，訓練不會改變它。' },
          { id: 'dl01-w-sum', text: '輸出層的加總', answer: 2, why: '它由權重、偏差和這筆資料一起算出來，每筆資料都不同。' },
        ],
        hints: ['問自己：換一筆輸入，它會變嗎？會變的就是當場算出來的。', '不會變的裡面，再分成「開始之前就要選」和「訓練時慢慢調」。'],
        explanation: '形狀和激活函數先選好，權重與偏差用資料訓練，加總和傳出去的數字每筆資料重算。分清楚這三類，之後讀訓練程式就不會混淆。',
        mistakes: [
          { answer: { 'dl01-w-weight': '1', 'dl01-w-hidden': '1', 'dl01-w-answer': '1', 'dl01-w-bias': '1', 'dl01-w-curve': '0', 'dl01-w-sum': '2' }, why: '神經元的個數不會在訓練中改變；隱藏層傳出去的數字每筆資料都不同。' },
          { answer: { 'dl01-w-weight': '1', 'dl01-w-hidden': '0', 'dl01-w-answer': '2', 'dl01-w-bias': '0', 'dl01-w-curve': '0', 'dl01-w-sum': '2' }, why: '偏差也是訓練出來的參數，不是人先決定的。' },
        ],
      },
    ],
  },
};
