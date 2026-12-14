import type { LessonContent } from '../schema';
import type { NetSpec } from '@/lib/ml/net';

/**
 * DL02 激活函數與損失函數. A calculation lesson on the activation explorer (ENG-DL1), without Python and without training.
 * The made-up story is an aquarium that names the animal in a photo. Every number in the prose is src/lib/ml/net.ts's
 * (tests/dl02-facts.test.ts recomputes them); the page shows up to four decimals and so does the text.
 */
/** DL01's café, with the ReLU taken out. */
const straight: NetSpec = { inputs: ['溫差', '假日'], layers: [{ weights: [[1, 2], [-1, 1]], bias: [0, -1], activation: 'identity' }, { weights: [[10, -5]], bias: [40], activation: 'identity' }] };
const bent: NetSpec = { ...straight, layers: [{ ...straight.layers[0], activation: 'relu' }, straight.layers[1]] };

export const DL02: LessonContent = {
  lessonId: 'DL02',
  motivation: '港邊水族館想讓遊客拍一張照片，手機就說出那是海龜、水母還是魟魚。工讀生照 DL01 的方法接了五層網路，卻忘了在層與層之間放激活函數，結果和只有一層一模一樣。補上 sigmoid 之後，網路又幾乎學不動。最後一關更麻煩：網路吐出 2、1、−1 三個數字，這樣算答對還是答錯？錯得多嚴重？本課處理網路的兩個零件：中間的激活函數，和最後面的損失函數。',
  sections: [
    {
      id: 'dl02-straight', title: '沒有激活函數，疊再多層也是一層',
      blocks: [
        { type: 'p', text: '拿 DL01 的咖啡店網路，把隱藏層的 `ReLU` 拿掉，加總直接往後傳。溫差叫 t、假日叫 h，代進去展開：' },
        { type: 'list', items: [
          '隱藏層傳出兩個數字：t ＋ 2h，以及 −t ＋ h − 1。',
          '輸出 ＝ 10 ×（t ＋ 2h）− 5 ×（−t ＋ h − 1）＋ 40。',
          '整理之後 ＝ 15t ＋ 15h ＋ 45。',
        ] },
        { type: 'p', text: '九個參數的兩層網路，變成一個只有三個參數的神經元。不管疊幾層都會這樣，因為「加權再相加」做很多次，結果還是一次加權再相加。輸出對每個輸入都是一條直線，DL01 的樓梯燈也就解不開。' },
        { type: 'p', text: '在中間放一個會轉彎的函數，就不能這樣合併了。有 `ReLU` 的咖啡店，溫差 −4 的上班日是 25 人；拿掉之後，同一天變成 −15 人。激活函數讓每個神經元可以在某些情況安靜、某些情況發聲，很多個合起來，就能拼出彎曲的形狀。只要隱藏層夠寬，再加上這種彎曲，理論上可以逼近任何連續的函數；需要多少神經元、學不學得到，則是另一回事。' },
      ],
    },
    {
      id: 'dl02-curves', title: '四種常見的激活函數',
      blocks: [
        { type: 'table', head: ['名稱', '做什麼', '傳出去的範圍', '常用在哪裡'], rows: [
          ['sigmoid', '1 ÷（1 ＋ e 的 −z 次方）', '0 到 1', '是非題的輸出層'],
          ['tanh', '和 sigmoid 一樣是 S 形，但以 0 為中心', '−1 到 1', '早期的隱藏層、循環神經網路'],
          ['ReLU', 'z 是正的就照傳，否則傳 0', '0 以上', '隱藏層最常見的選擇'],
          ['GELU', 'z 乘上「標準常態分布裡比 z 小的比例」', '大約 −0.17 以上', 'Transformer 的隱藏層'],
        ] },
        { type: 'p', text: '除了傳出去的值，還要看斜率，也就是 z 動一點點，傳出去的值會動多少。DL03 會看到，訓練就是靠斜率得知該往哪個方向調。斜率接近 0，等於輸入怎麼變，後面都感覺不到。拖動 z，比較四條曲線和它們的斜率（虛線）：' },
        { type: 'example', id: 'dl02-x-shape' },
        { type: 'table', head: ['z', 'sigmoid 的斜率', 'tanh 的斜率', 'ReLU 的斜率', 'GELU 的斜率'], rows: [
          ['0', '0.25', '1', '0（轉角，照慣例取 0）', '0.5'], ['2', '0.105', '0.0707', '1', '1.0852'], ['4', '0.0177', '0.0013', '1', '1.0005'], ['−2', '0.105', '0.0707', '0', '−0.0852'],
        ] },
        { type: 'p', text: 'sigmoid 和 tanh 的兩端都是平的。z 走到 4，sigmoid 的斜率只剩 0.0177，再怎麼推，傳出去的值都停在 1 附近，這種情形叫飽和。ReLU 在正的那一邊斜率永遠是 1，不會飽和，而且算起來只是一次比較，所以成為隱藏層的預設選擇。' },
        { type: 'callout', tone: 'warning', title: 'ReLU 也有它的問題', text: 'z 是負的時候，ReLU 的斜率是 0。如果一個神經元對每一筆資料的加總都是負的，它永遠傳 0，斜率也永遠是 0，訓練就再也叫不醒它，稱為「死掉的 ReLU」。GELU 在 0 附近是平滑的，負的那一邊也留著一點斜率，可以減少這種情形，代價是計算比較貴。' },
      ],
    },
    {
      id: 'dl02-deep', title: '斜率穿過很多層會怎樣？',
      blocks: [
        { type: 'p', text: '訓練時，最後面的錯誤要一層一層往前傳，告訴前面的權重該怎麼調。每穿過一層激活函數，就要乘上那裡的斜率（為什麼是相乘，DL04 會推導）。乘很多個比 1 小的數字，很快就接近 0。在下面選一種函數，把層數往上拉：' },
        { type: 'example', id: 'dl02-x-deep' },
        { type: 'table', head: ['激活函數與 z', '一層的斜率', '穿過 5 層', '穿過 10 層'], rows: [
          ['sigmoid，z ＝ 0（最陡的地方）', '0.25', '9.77 × 10⁻⁴', '9.54 × 10⁻⁷'],
          ['tanh，z ＝ 1', '0.42', '0.0131', '1.71 × 10⁻⁴'],
          ['ReLU，z ＝ 1', '1', '1', '1'],
        ] },
        { type: 'p', text: 'sigmoid 就算每一層都停在最陡的地方，十層之後也只剩百萬分之一，前面幾層幾乎收不到消息。這叫梯度消失，是工讀生的網路學不動的原因。換成 ReLU，只要加總是正的，斜率就原封不動地傳過去。' },
        { type: 'p', text: 'GELU 在 z ＝ 1 的斜率是 1.0833，比 1 大一點，十層相乘是 2.2261。真的網路還會乘上權重，所以也可能愈乘愈大，變成梯度爆炸。DL07 會講怎麼選起始權重，把它控制住。' },
      ],
    },
    {
      id: 'dl02-softmax', title: 'softmax：把分數變成機率',
      blocks: [
        { type: 'p', text: '水族館的網路最後一層有三個神經元，一個動物一個，直接傳出加總。某張照片得到海龜 2、水母 1、魟魚 −1。這三個數字叫分數（logits），只知道海龜最高，看不出有多確定。softmax 分三步把它們變成機率：' },
        { type: 'list', ordered: true, items: [
          '每個分數取 e 的次方：7.3891、2.7183、0.3679。負的分數也變成正的。',
          '全部加起來：10.4752。',
          '各自除以總和：0.7054、0.2595、0.0351。每個都在 0 到 1 之間，加起來是 1。',
        ] },
        { type: 'example', id: 'dl02-x-softmax' },
        { type: 'p', text: '試兩件事。第一，把「每個分數都加上」拉到 10，機率完全不變：softmax 只看分數之間差多少。第二，把三個分數都變成兩倍，也就是 4、2、−2，海龜的機率從 0.7054 升到 0.8789：差距拉大，答案就更篤定。' },
        { type: 'p', text: '只有兩類的時候，用一個神經元加 sigmoid 就夠了，它等於兩個分數的 softmax，其中一個分數固定是 0。如果一張照片可以同時有海龜和魟魚，類別不互斥，就不要用 softmax，改成每一類各用一個 sigmoid。' },
        { type: 'callout', tone: 'note', title: '機率高，不等於一定對', text: 'softmax 的三個數字加起來一定是 1，就算照片裡是一隻貓，也會分給這三種動物。0.7054 只是模型自己的把握，準不準要用測試集檢查，和 ML19 一樣。' },
      ],
    },
    {
      id: 'dl02-loss', title: '損失函數：錯得多嚴重',
      blocks: [
        { type: 'p', text: '訓練需要一個數字說明「現在錯得多嚴重」，愈小愈好，這就是損失函數（loss function）。用哪一種，看題目要什麼答案。' },
        { type: 'p', text: '預測數字，用均方誤差（MSE），ML05 用過：每筆的誤差平方，再平均。預測來客 28、35、20 人，實際是 30、30、20 人，MSE 是（4 ＋ 25 ＋ 0）÷ 3 ＝ 9.6667。平方讓差 5 人的那天，比差 2 人的那天重要得多。' },
        { type: 'p', text: '預測類別，用交叉熵（cross-entropy），ML09 也用過：看模型給「正確答案」多少機率，取 −ln。照片真的是海龜，損失是 −ln(0.7054) ＝ 0.349；如果其實是魟魚，模型只給它 0.0351，損失就是 3.349。給正確答案的機率愈接近 1，損失愈接近 0；愈接近 0，損失會一直往上升，沒有上限。' },
        { type: 'p', text: '分類為什麼不用平方誤差？看一題是非題，正確答案是「是」。下面的 z 是模型的分數，先停在 −4，也就是模型很有把握地答錯：' },
        { type: 'example', id: 'dl02-x-loss' },
        { type: 'table', head: ['模型的分數 z', '說「是」的機率', '平方誤差的斜率', '交叉熵的斜率'], rows: [
          ['−4（錯得離譜）', '0.018', '−0.0347', '−0.982'], ['0（不確定）', '0.5', '−0.25', '−0.5'], ['4（答對了）', '0.982', '−6.35 × 10⁻⁴', '−0.018'],
        ] },
        { type: 'p', text: '錯得離譜的時候，最需要大力修正。交叉熵的斜率是 −0.982，拉得很用力；平方誤差只有 −0.0347，因為 sigmoid 在 −4 已經飽和，斜率被壓扁了。圖上也看得到：平方誤差的左邊是一片平地，交叉熵是一條下坡。交叉熵配上 sigmoid 或 softmax，斜率剛好等於「機率 − 正確答案」，錯多少就拉多少。' },
        { type: 'table', head: ['任務', '輸出層', '激活函數', '損失函數'], rows: [
          ['預測數字：來客數、溫度', '1 個神經元', '不用，直接傳出加總', 'MSE'],
          ['是非題：會不會下雨', '1 個神經元', 'sigmoid', '二元交叉熵'],
          ['多選一：海龜、水母或魟魚', '一類一個神經元', 'softmax', '交叉熵'],
        ] },
        { type: 'callout', tone: 'warning', title: '套件常常已經幫你做了 softmax', text: 'PyTorch 的 `CrossEntropyLoss` 收的是原始分數，裡面會自己做 softmax。如果先套一次再交給它，等於做了兩次：程式不會報錯，只是答案再怎麼對，損失也降不到接近 0，學得也比較慢。用任何損失函數之前，先看說明文件，它要的是分數還是機率。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl02-q-linear', prompt: '一個十層的網路，每一層都沒有激活函數。它能學會的東西和下面哪一個一樣多？',
      options: ['有一層隱藏層和 ReLU 的網路', '線性迴歸', '十棵決策樹', '任何連續函數'],
      answer: 1, explanation: '沒有彎曲，十層加權相加可以合併成一次加權相加，就是線性迴歸。層數多只是參數多，能表達的關係沒有增加。要有非線性的激活函數，深度才有意義。',
    },
    {
      id: 'dl02-q-saturate', prompt: '某個 sigmoid 神經元對每筆資料的加總都在 8 以上。訓練時會發生什麼事？',
      options: ['它傳出去的值會超過 1', '它會自動換成 ReLU', '它學得特別快，因為傳出去的值很大', '它在飽和區，斜率接近 0，權重幾乎不會再動'],
      answer: 3, explanation: 'z 是 8 的時候，sigmoid 大約是 0.9997，斜率只有約 0.0003。前面的權重收到的訊號被乘上這麼小的數字，幾乎不動。sigmoid 永遠不會超過 1。',
    },
    {
      id: 'dl02-q-hidden', prompt: '要替一個二十層的影像網路選隱藏層的激活函數，下面哪個理由最合理？',
      options: ['用 ReLU，因為正的那一邊斜率是 1，穿過很多層也不會縮小', '用 sigmoid，因為傳出去的值可以當成機率', '用 tanh，因為它的斜率永遠是 1', '不用激活函數，計算最快'],
      answer: 0, explanation: '隱藏層不需要是機率，需要的是讓斜率傳得回去。sigmoid 一層最多留下四分之一；tanh 只有在 z ＝ 0 的斜率是 1；不用激活函數，二十層等於一層。',
    },
    {
      id: 'dl02-q-shift', prompt: '三個類別的分數是 5、3、1。把每個分數都減掉 5，變成 0、−2、−4。softmax 之後會怎樣？',
      options: ['三個機率都變成負的', '最大的機率變小', '三個機率完全不變', '算不出來，因為分數有 0 和負數'],
      answer: 2, explanation: '每個分數減 5，e 的次方就都除以同一個數字，相除時剛好消掉。程式其實常這樣做：先減掉最大的分數，避免 e 的次方大到電腦存不下。分數可以是任何數字，e 的次方一定是正的。',
    },
    {
      id: 'dl02-q-ce', prompt: '兩個模型看同一張海龜的照片。甲給海龜 0.6、水母 0.4、魟魚 0；乙給海龜 0.6、水母 0.2、魟魚 0.2。用交叉熵比較，誰的損失小？',
      options: ['甲，因為它只錯在一類', '乙，因為它比較平均', '一樣，交叉熵只看給正確答案的機率', '無法比較，因為甲有一個機率是 0'],
      answer: 2, explanation: '正確答案是海龜，兩個模型都給 0.6，損失都是 −ln(0.6)，約 0.511。其他類別怎麼分，這一筆的損失不管。只有在「正確答案」的機率是 0 時，損失才會變成無限大。',
    },
    {
      id: 'dl02-q-task', prompt: '模型要從房子的照片預測售價（萬元）。輸出層和損失函數怎麼配？',
      options: ['sigmoid 配二元交叉熵', '不用激活函數，配 MSE', 'softmax 配交叉熵', 'ReLU 配交叉熵'],
      answer: 1, explanation: '售價是一個數字，可以很大，輸出層直接傳出加總，損失用 MSE。sigmoid 會把答案限制在 0 到 1 之間；softmax 和交叉熵是給類別用的。實務上常先把售價縮放再訓練，原則不變。',
    },
    {
      id: 'dl02-q-why', prompt: '是非題用 sigmoid 加平方誤差也算得出損失。為什麼大家還是用交叉熵？',
      options: ['模型很有把握地答錯時，平方誤差的斜率反而接近 0，修正得很慢', '平方誤差算出來會是負的', '交叉熵的值一定比較小', '平方誤差只能用在兩筆以上的資料'],
      answer: 0, explanation: '答錯又有把握，表示 z 在 sigmoid 的平坦區，平方誤差的斜率會乘上那個很小的斜率。交叉熵剛好把它抵消，斜率是「機率 − 正確答案」。交叉熵的值可以很大，並不會比較小；比較兩種損失的大小也沒有意義。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'activation', id: 'dl02-x-shape', title: '四條曲線和它們的斜率', views: ['shape'], kinds: ['sigmoid', 'tanh', 'relu', 'gelu'],
        description: '選一種激活函數，拖動加總 z。實線是傳出去的值，虛線是斜率；下面的表格把四種放在一起。',
      },
      {
        type: 'activation', id: 'dl02-x-deep', title: '穿過很多層之後', views: ['deep'], kinds: ['sigmoid', 'tanh', 'relu', 'gelu'],
        description: '假設每一層的加總都是同一個 z，看斜率一層一層相乘之後剩下多少。',
      },
      {
        type: 'activation', id: 'dl02-x-softmax', title: '三種動物的分數', views: ['softmax'], kinds: ['sigmoid'],
        description: '調整三個分數，看 softmax 給的機率，以及正確答案不同時的交叉熵。', scores: { classes: ['海龜', '水母', '魟魚'], start: [2, 1, -1], truth: 0 },
      },
      {
        type: 'activation', id: 'dl02-x-loss', title: '同樣答錯，哪一種損失拉得動？', views: ['loss'], kinds: ['sigmoid'],
        description: '正確答案是「是」。拖動模型的分數，比較平方誤差和交叉熵的大小與斜率。',
      },
    ],
    exercises: [
      {
        id: 'dl02-m-merge', kind: 'table', title: '練習一：合併兩層',
        statement: '課文把沒有激活函數的咖啡店網路合併成「來客數 ＝ 15 × 溫差 ＋ 15 × 假日 ＋ 45」。用它填前兩格；第三格換回有 `ReLU` 的原始網路（隱藏層的加總是 t ＋ 2h 和 −t ＋ h − 1，輸出是 10 × 第一個 − 5 × 第二個 ＋ 40）。',
        blanks: [
          { id: 'warm', label: '沒有 ReLU：溫差 2 的上班日', query: { of: 'net-output', net: straight, x: [2, 0], output: 1 }, answer: 75 },
          { id: 'cold', label: '沒有 ReLU：溫差 −5 的假日', query: { of: 'net-output', net: straight, x: [-5, 1], output: 1 }, answer: -15 },
          { id: 'bent', label: '有 ReLU：溫差 −5 的假日', query: { of: 'net-output', net: bent, x: [-5, 1], output: 1 }, answer: 15 },
        ],
        hints: ['假日是 1，上班日是 0。', '有 ReLU 的那一格，要先算隱藏層的兩個加總，把負的變成 0。'],
        explanation: '30 ＋ 45 ＝ 75；−75 ＋ 15 ＋ 45 ＝ −15。有 ReLU 時，加總是 −3 和 5，變成 0 和 5，所以是 −25 ＋ 40 ＝ 15。直線往冷的方向一路掉到負的人數，彎曲讓網路在冷和熱的兩邊有不同的斜率。',
        mistakes: [
          { answer: { warm: '75', cold: '-15', bent: '-15' }, why: '第三格忘了 ReLU：第一個加總 −3 要變成 0。' },
          { answer: { warm: '75', cold: '-30', bent: '15' }, why: '第二格漏了假日的 15。' },
        ],
      },
      {
        id: 'dl02-m-slope', kind: 'table', title: '練習二：誰飽和了？',
        statement: '用「四條曲線和它們的斜率」，把 z 拉到 3，讀出下面的數字。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'sv', label: 'sigmoid 傳出去的值', query: { of: 'activation', kind: 'sigmoid', x: 3, what: 'value' }, answer: 0.9526, tolerance: 0.002 },
          { id: 'ss', label: 'sigmoid 的斜率', query: { of: 'activation', kind: 'sigmoid', x: 3, what: 'slope' }, answer: 0.0452, tolerance: 0.002 },
          { id: 'ts', label: 'tanh 的斜率', query: { of: 'activation', kind: 'tanh', x: 3, what: 'slope' }, answer: 0.0099, tolerance: 0.002 },
          { id: 'rs', label: 'ReLU 的斜率', query: { of: 'activation', kind: 'relu', x: 3, what: 'slope' }, answer: 1 },
        ],
        hints: ['圖下面的表格一次列出四種函數在同一個 z 的值和斜率。', '很小的數字會寫成「9.87 × 10⁻³」，也就是 0.00987。'],
        explanation: 'sigmoid 的斜率等於 p ×（1 − p），0.9526 × 0.0474 約 0.0452。tanh 在同一個位置更平。ReLU 還是 1。',
        mistakes: [
          { answer: { sv: '0.0452', ss: '0.9526', ts: '0.0099', rs: '1' }, why: '值和斜率填反了。' },
          { answer: { sv: '0.9526', ss: '0.0452', ts: '0.9951', rs: '3' }, why: 'tanh 和 ReLU 填成傳出去的值，題目問斜率。' },
        ],
      },
      {
        id: 'dl02-m-deep', kind: 'table', title: '練習三：八層之後',
        statement: '用「穿過很多層之後」，層數設成 8。讀出下面三種情況剩下的斜率。（誤差 0.0002 以內都算對；可以寫成小數。）',
        blanks: [
          { id: 'near', label: 'tanh，z ＝ 0.5，8 層', query: { of: 'activation', kind: 'tanh', x: 0.5, what: 'slope', layers: 8 }, answer: 0.1463, tolerance: 0.0002 },
          { id: 'far', label: 'tanh，z ＝ 1，8 層', query: { of: 'activation', kind: 'tanh', x: 1, what: 'slope', layers: 8 }, answer: 0.00097, tolerance: 0.0002 },
          { id: 'relu', label: 'ReLU，z ＝ 1，8 層', query: { of: 'activation', kind: 'relu', x: 1, what: 'slope', layers: 8 }, answer: 1 },
        ],
        hints: ['z 和層數都要設定，再看表格最右邊那一欄。', '「9.68 × 10⁻⁴」就是 0.000968。'],
        explanation: '同樣是 tanh，z 從 0.5 移到 1，八層之後就差了一百五十倍。離中間愈遠，縮得愈快，所以 DL07 會講起始權重怎麼讓加總留在中間。',
        mistakes: [
          { answer: { near: '0.7864', far: '0.42', relu: '1' }, why: '這是一層的斜率，要看八層相乘的那一欄。' },
          { answer: { near: '0.1463', far: '9.68', relu: '1' }, why: '漏看了後面的 10⁻⁴。' },
        ],
      },
      {
        id: 'dl02-m-softmax', kind: 'table', title: '練習四：一張水母的照片',
        statement: '另一張照片的分數是海龜 1、水母 3、魟魚 0，正確答案是水母。用「三種動物的分數」設定這三個分數和正確答案，讀出下面的數字。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'turtle', label: '海龜的機率', query: { of: 'softmax', scores: [1, 3, 0], at: 1 }, answer: 0.1142, tolerance: 0.002 },
          { id: 'jelly', label: '水母的機率', query: { of: 'softmax', scores: [1, 3, 0], at: 2 }, answer: 0.8438, tolerance: 0.002 },
          { id: 'loss', label: '交叉熵（正確答案是水母）', query: { of: 'scores-loss', scores: [1, 3, 0], truth: 2 }, answer: 0.1698, tolerance: 0.002 },
          { id: 'wrong', label: '交叉熵（如果正確答案是魟魚）', query: { of: 'scores-loss', scores: [1, 3, 0], truth: 3 }, answer: 3.1698, tolerance: 0.002 },
        ],
        hints: ['「每個分數都加上」留在 0 就好，拉動它也不會改變答案。', '換「正確答案」，交叉熵會跟著變，機率不會。'],
        explanation: 'e 的次方是 2.7183、20.0855、1，總和 23.8038。交叉熵是 −ln(0.8438) ＝ 0.1698。兩個交叉熵剛好差 3，也就是水母和魟魚的分數差。',
        mistakes: [
          { answer: { turtle: '0.25', jelly: '0.75', loss: '0.2877', wrong: '0' }, why: '直接用分數除以總和，沒有先取 e 的次方。' },
          { answer: { turtle: '0.1142', jelly: '0.8438', loss: '2.1698', wrong: '3.1698' }, why: '第三格把正確答案留在海龜了。' },
        ],
      },
      {
        id: 'dl02-m-loss', kind: 'table', title: '練習五：手算兩種損失',
        statement: '用計算機算出下面的損失。`ln` 是自然對數。（誤差 0.01 以內都算對。）',
        blanks: [
          { id: 'mse', label: 'MSE：預測 12、18、25、30，實際 10、18、28、34', query: { of: 'mean-squared', answers: [12, 18, 25, 30], truths: [10, 18, 28, 34] }, answer: 7.25, tolerance: 0.01 },
          { id: 'good', label: '交叉熵：給正確答案的機率是 0.9', query: { of: 'cross-entropy', share: 0.9 }, answer: 0.105, tolerance: 0.01 },
          { id: 'bad', label: '交叉熵：給正確答案的機率是 0.1', query: { of: 'cross-entropy', share: 0.1 }, answer: 2.303, tolerance: 0.01 },
        ],
        hints: ['MSE：先把每個誤差平方，加起來，再除以 4。', '交叉熵 ＝ −ln(給正確答案的機率)。'],
        explanation: '（4 ＋ 0 ＋ 9 ＋ 16）÷ 4 ＝ 7.25。−ln(0.9) ＝ 0.105，−ln(0.1) ＝ 2.303。機率從 0.9 掉到 0.1，損失變成二十幾倍。',
        mistakes: [
          { answer: { mse: '29', good: '0.105', bad: '2.303' }, why: '忘了除以筆數 4：均方誤差是平均。' },
          { answer: { mse: '7.25', good: '-0.105', bad: '-2.303' }, why: '交叉熵前面有負號，損失不會是負的。' },
        ],
      },
      {
        id: 'dl02-m-match', kind: 'classify', title: '練習六：配哪一種輸出層？',
        statement: '替六個任務選輸出層和損失函數。',
        categories: ['直接傳出加總，MSE', 'sigmoid，二元交叉熵', 'softmax，交叉熵'],
        items: [
          { id: 'dl02-t-weight', text: '從照片估計一隻海龜的體重', answer: 0, why: '體重是一個數字。' },
          { id: 'dl02-t-sick', text: '判斷一隻海龜需不需要送醫', answer: 1, why: '只有需要和不需要，是一題是非題。' },
          { id: 'dl02-t-digit', text: '辨認信封上的手寫數字是 0 到 9 的哪一個', answer: 2, why: '十個類別裡剛好一個正確，互相排斥。' },
          { id: 'dl02-t-temp', text: '預測明天中午的水溫', answer: 0, why: '水溫是連續的數字。' },
          { id: 'dl02-t-tank', text: '把新來的魚分到五個水槽之一', answer: 2, why: '五選一，每條魚只去一個水槽。' },
          { id: 'dl02-t-tags', text: '一張照片可以同時標上「海龜」「小孩」「下雨」，每個標籤各自判斷', answer: 1, why: '標籤不互斥，每一個都是獨立的是非題，各用一個 sigmoid。softmax 會逼它們搶同一份機率。' },
        ],
        hints: ['先問：答案是數字，還是類別？', '是類別的話，再問：只會有一個正確，還是可以同時成立？'],
        explanation: '數字用 MSE；單獨的是非題，或可以同時成立的好幾個是非題，用 sigmoid；多選一用 softmax。最容易弄錯的是可以同時貼好幾個標籤的情況。',
        mistakes: [
          { answer: { 'dl02-t-weight': '0', 'dl02-t-sick': '1', 'dl02-t-digit': '2', 'dl02-t-temp': '0', 'dl02-t-tank': '2', 'dl02-t-tags': '2' }, why: '多個標籤可以同時成立，不能用加起來等於 1 的 softmax。' },
          { answer: { 'dl02-t-weight': '0', 'dl02-t-sick': '1', 'dl02-t-digit': '0', 'dl02-t-temp': '0', 'dl02-t-tank': '0', 'dl02-t-tags': '1' }, why: '數字 7 和 5 號水槽只是名稱，不能拿來算誤差：把 3 認成 8，不會比把 3 認成 4 更錯。' },
        ],
      },
    ],
  },
};
