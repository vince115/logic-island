import type { LessonContent } from '../schema';
import type { NetSpec } from '@/lib/ml/net';
import type { Example } from '@/lib/ml/train';

/**
 * DL05 反向傳播. A calculation lesson on the backpropagation explorer (ENG-DL2), without Python. DL04 sent a slope back
 * through a graph; this lesson does it for a network of two layers, names the signal that is reused, checks it against
 * differences, and takes steps with it. The made-up story is a library's book-fetching robot that guesses how many minutes
 * a trip takes. Every number in the prose is src/lib/ml/train.ts's (tests/dl05-facts.test.ts recomputes them).
 */
/** Minutes from the distance and the floors: two relus and a plain answer. */
const robot: NetSpec = { inputs: ['距離', '樓層'], layers: [{ weights: [[1, 1], [2, -2]], bias: [-1, 0], activation: 'relu' }, { weights: [[2, 1]], bias: [1], activation: 'identity' }] };
const trips: Example[] = [{ x: [1, 2], t: [4] }, { x: [3, 1], t: [13] }];
/** Whether it comes late: two tanhs and a sigmoid. */
const late: NetSpec = { inputs: ['距離', '樓層'], layers: [{ weights: [[1, 0.5], [-1, 1]], bias: [-2, 0], activation: 'tanh' }, { weights: [[2, 1]], bias: [0], activation: 'sigmoid' }] };
const lates: Example[] = [{ x: [1, 2], t: [0] }, { x: [3, 1], t: [1] }, { x: [2, 0], t: [0] }, { x: [2, 3], t: [1] }];
/** 3 inputs, 4 hidden neurons, 2 answers: only its size is asked about. */
const sized: NetSpec = { inputs: ['甲', '乙', '丙'], layers: [{ weights: Array.from({ length: 4 }, () => [1, 1, 1]), bias: [0, 0, 0, 0], activation: 'relu' }, { weights: [[1, 1, 1, 1], [1, 1, 1, 1]], bias: [0, 0], activation: 'identity' }] };
const third: Example = { x: [2, 1], t: [8] };

export const DL05: LessonContent = {
  lessonId: 'DL05',
  motivation: '圖書館的取書機器人要先告訴讀者「大約幾分鐘後送到」。它用一個兩層的小網路來猜：吃進距離和樓層，吐出分鐘數。今天兩趟，一趟說 5 分鐘，其實 4 分鐘；另一趟說 11 分鐘，其實 13 分鐘。錯了要改，可是網路裡有 9 個數字，該怪誰？又該改多少？最後一層直接看得到答案和目標，中間那一層卻沒有人告訴它「你該輸出多少」。反向傳播就是一套分責任的方法：從錯誤出發，一層一層往回問，一趟就算出每個數字該負多少責任。',
  sections: [
    {
      id: 'dl05-signal', title: '從輸出開始問責任',
      blocks: [
        { type: 'p', text: '先把機器人的網路走一遍。隱藏層兩個神經元用 ReLU，輸出層直接把加總當成分鐘數。第一趟的距離是 1（百公尺）、樓層是 2，實際花了 4 分鐘：' },
        { type: 'table', head: ['神經元', '加總', '傳出去'], rows: [['第 1 層之 1', '1 × 1 + 1 × 2 − 1 ＝ 2', 'ReLU ＝ 2'], ['第 1 層之 2', '2 × 1 + (−2) × 2 + 0 ＝ −2', 'ReLU ＝ 0'], ['第 2 層之 1（輸出）', '2 × 2 + 1 × 0 + 1 ＝ 5', '5 分鐘']] },
        { type: 'p', text: '損失用平方誤差：（5 − 4）的平方 ＝ 1。DL04 說過，從損失往回走，一路乘上局部梯度。第一站是輸出神經元的加總：它增加一點點，損失跟著增加 2 ×（5 − 4）＝ 2 倍。' },
        { type: 'p', text: '「某個神經元的加總增加一點點，損失增加幾倍」，這個數字叫那個神經元的誤差訊號（常寫成 δ，讀作 delta）。正的表示它太大了，負的表示它太小了。整個反向傳播，就是把每個神經元的誤差訊號算出來。' },
        { type: 'example', id: 'dl05-x-passes' },
        { type: 'p', text: '按「下一步」走完四步：前向、損失、誤差訊號、每個權重的梯度。接下來兩節，一步一步說明後兩步的數字從哪裡來。' },
      ],
    },
    {
      id: 'dl05-hidden', title: '隱藏層的責任，從後面問回來',
      blocks: [
        { type: 'p', text: '第 1 層之 1 傳出去的數字，會乘上權重 2 進到輸出層。輸出層的誤差訊號是 2，所以分給它 2 × 2 ＝ 4。它自己的 ReLU 開著，斜率是 1，再乘 1，誤差訊號就是 4。' },
        { type: 'p', text: '第 1 層之 2 分到 1 × 2 ＝ 2，可是它的加總是 −2，ReLU 關著，斜率是 0，所以誤差訊號是 0。這一趟它沒有說話，答案的對錯就和它無關。' },
        { type: 'table', head: ['神經元', '後面的訊號 × 連過去的權重', '× 自己的斜率', '誤差訊號'], rows: [['第 2 層之 1（輸出）', '2 × (5 − 4) ＝ 2', '× 1（沒有激活函數）', '2'], ['第 1 層之 1', '2 × 2 ＝ 4', '× 1（ReLU 開著）', '4'], ['第 1 層之 2', '2 × 1 ＝ 2', '× 0（ReLU 關著）', '0']] },
        { type: 'p', text: '如果後面一層有很多個神經元，每個都會送一份回來，全部加起來，再乘自己的斜率。這正是 DL04 的「路上相乘、路和路相加」。要注意順序：一定要先有後面一層的訊號，才能算前面一層的，所以只能往回走。' },
      ],
    },
    {
      id: 'dl05-weights', title: '訊號乘上輸入，就是權重的梯度',
      blocks: [
        { type: 'p', text: '有了誤差訊號，權重的梯度只差一步。權重乘上的是傳進來的數字，所以它的梯度 ＝ 誤差訊號 × 傳進來的數字。偏差可以看成乘上 1，它的梯度就是誤差訊號本身。第一趟的結果：' },
        { type: 'table', head: ['權重', '算式', '梯度'], rows: [['第 1 層之 1，來自距離', '4 × 1', '4'], ['第 1 層之 1，來自樓層', '4 × 2', '8'], ['第 1 層之 1，偏差', '4', '4'], ['第 1 層之 2，全部', '0 × …', '0'], ['輸出，來自第 1 層之 1', '2 × 2', '4'], ['輸出，來自第 1 層之 2', '2 × 0', '0'], ['輸出，偏差', '2', '2']] },
        { type: 'p', text: '在上面的探索器換成第二趟：距離 3、樓層 1，猜 11 分鐘，其實 13 分鐘。這次猜太少，訊號變成負的，而且兩個隱藏神經元都開著，9 個梯度沒有一個是 0。' },
        { type: 'p', text: '一批資料有很多列時，每一列各算一份梯度，再取平均。第 1 層之 1 來自距離的權重，第一趟說 4（太大了），第二趟說 −24（太小了），平均是 −10。兩趟意見不同，最後聽錯得比較多的那一趟。來自樓層的剛好是 8 和 −8，平均是 0，這一步不會動它。' },
        { type: 'callout', tone: 'note', title: '寫成矩陣只要四行', text: '一整批資料放進矩陣 X，一列是一筆。輸出層的訊號是 `d2 = 2 * (out - t)`，隱藏層的訊號是 `d1 = (d2 @ W2.T) * slope(z1)`，兩層權重的梯度是 `H.T @ d2 / n` 和 `X.T @ d1 / n`。`@` 是矩陣乘法，`*` 是逐格相乘。下一課會用 NumPy 寫出來。' },
      ],
    },
    {
      id: 'dl05-reuse', title: '為什麼一趟就夠？',
      blocks: [
        { type: 'p', text: '也可以對每個權重單獨做一次連鎖律，答案一樣，卻會一直重算相同的東西：每一條從損失走到第 1 層的路，開頭都要經過輸出層。反向傳播把走到每個神經元的結果存成誤差訊號，前面的所有權重共用它。前向傳播算過的加總和輸出也留著，往回走時直接拿來用。' },
        { type: 'example', id: 'dl05-x-work' },
        { type: 'p', text: '把隱藏層拉到 100 個神經元，網路有 401 個參數。前向一趟 300 次乘法，反向一趟 400 次，合起來 700 次，就得到 401 個梯度。用差分的話，每個參數要重算兩趟前向，一共 240,600 次，是 344 倍。' },
        { type: 'table', head: ['網路', '參數', '前向加反向', '差分'], rows: [['2-2-1（機器人）', '9', '14', '108'], ['2-100-1', '401', '700', '240,600'], ['784-100-10（辨識手寫數字）', '79,510', '159,800', '超過 126 億']] },
        { type: 'p', text: '不管網路多大，反向一趟的乘法大約是前向的一到兩倍。參數再多，也只要兩趟。1986 年這個做法被廣泛介紹之後，訓練多層網路才變得實際。' },
      ],
    },
    {
      id: 'dl05-check', title: '用差分抓出寫錯的程式',
      blocks: [
        { type: 'p', text: '反向傳播的程式很容易寫錯，而且錯了不會當掉：損失可能照樣慢慢下降，只是永遠學不好。所以寫完第一件事是檢查：把每個權重往兩邊移一點點，用差分量出梯度，和程式的答案比。這叫梯度檢查（gradient check）。' },
        { type: 'p', text: '這次換一個網路，用同樣的兩個輸入判斷「會不會遲到」。隱藏層用 tanh，輸出層用 sigmoid，損失用交叉熵。先看檢查的結果，再勾選「故意漏乘隱藏層激活函數的斜率」：' },
        { type: 'example', id: 'dl05-x-check' },
        { type: 'p', text: '漏乘斜率之後，輸出層的 3 個梯度還是對的，隱藏層的 6 個全部對不上。哪一層開始出錯，檢查表一眼就看得出來。從後面往前看，第一個對不上的地方就是錯誤的位置。' },
        { type: 'p', text: '換到「前向與反向」，看輸出層的誤差訊號：sigmoid 配上交叉熵，剛好只剩「機率 − 答案」。第一列的機率是 0.6817，答案是 0，訊號就是 0.6817。這就是 DL02 說交叉熵「拉得動」的原因：答錯得愈有把握，訊號愈接近 1，不會被 sigmoid 平坦的地方吃掉。softmax 配交叉熵也一樣。' },
        { type: 'callout', tone: 'note', title: '檢查時的三個小地方', text: '只在開發時檢查，用小網路、幾列資料就夠，正式訓練要關掉。ReLU 的加總剛好在 0 附近時，左右兩邊的斜率不同，差分會對不上，這不是程式錯，換一列資料再試。比較時看相對誤差：梯度是 1000 時差 0.001 沒關係，梯度是 0.001 時差 0.001 就很嚴重。' },
      ],
    },
    {
      id: 'dl05-update', title: '走一步，再走很多步',
      blocks: [
        { type: 'p', text: '梯度有了，更新就是 DL03 的那一行：新的權重 ＝ 舊的權重 − 學習率 × 梯度。9 個數字同時更新，用的都是更新前算好的梯度。兩趟的平均損失是 2.5，學習率 0.01 走一步：' },
        { type: 'example', id: 'dl05-x-update' },
        { type: 'table', head: ['學習率', '走 1 步', '走 10 步', '走 100 步', '最後的樣子'], rows: [['0.001', '2.2796', '1.2502', '0.0644', '很穩，比較慢'], ['0.01', '1.1084', '0.0509', '幾乎是 0', '兩趟都猜對：4 和 13 分鐘'], ['0.05', '17.9345', '38.3326', '20.25', '卡住了，兩趟都猜 8.5 分鐘']] },
        { type: 'p', text: '學習率 0.05 很值得看。第一步就跨過頭，權重被推到很負的地方，兩個隱藏神經元對兩趟都變成關著。ReLU 關著，斜率是 0，誤差訊號是 0，從此再也收不到梯度。這叫死掉的 ReLU。剩下能動的只有輸出層的偏差，它只能猜一個固定的數字，最好的選擇就是平均：（4 + 13）÷ 2 ＝ 8.5。' },
        { type: 'p', text: '所以訓練的每一步都是同樣四件事：前向、算損失、反向、更新。下一課把它們寫成 NumPy，訓練一個真的會分類的網路。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl05-q-signal', prompt: '某個隱藏神經元的誤差訊號是 −3，傳進來的輸入是 2。連接這個輸入的權重，梯度是多少？更新時它會變大還是變小？',
      options: ['−6，變小', '−6，變大', '−1.5，變大', '6，變小'],
      answer: 1, explanation: '梯度 ＝ 訊號 × 輸入 ＝ −3 × 2 ＝ −6。更新時減掉學習率 × 梯度，減掉負數，權重就變大。訊號是負的，表示這個神經元的加總太小了。',
    },
    {
      id: 'dl05-q-off', prompt: '某一列資料讓一個 ReLU 神經元的加總是 −5。這一列會怎麼影響進到它的權重？',
      options: ['權重會往正的方向大幅調整', '權重會被設成 0', '梯度是 0，這一列不會改變它們', '梯度是 −5'],
      answer: 2, explanation: '加總小於 0，ReLU 的斜率是 0，誤差訊號就是 0，權重的梯度也是 0。別列資料還是可能讓它打開、得到梯度。每一列都關著的時候，它就死掉了。',
    },
    {
      id: 'dl05-q-order', prompt: '為什麼誤差訊號要從最後一層往前算？',
      options: ['因為前一層的訊號要用到後一層的訊號', '因為後面的層比較重要', '因為前向傳播也是從後面開始', '從哪一層開始都可以，只是習慣'],
      answer: 0, explanation: '隱藏神經元透過後一層影響損失，所以要先知道後一層每個神經元「動一下，損失變多少」，再乘上連過去的權重。沒有後一層的訊號，就算不出前一層的。',
    },
    {
      id: 'dl05-q-cost', prompt: '網路有一百萬個參數。用反向傳播算出全部梯度，大約要花多少時間？',
      options: ['一百萬次前向傳播', '兩百萬次前向傳播', '和參數的數量無關，永遠是固定的時間', '大約兩三次前向傳播'],
      answer: 3, explanation: '一趟前向，加一趟大約一到兩倍工作量的反向。兩百萬次是差分的做法。時間當然會隨網路變大而增加，只是前向和反向一起增加，比例不變。',
    },
    {
      id: 'dl05-q-check', prompt: '梯度檢查的結果：第 3 層（輸出層）全部吻合，第 2 層和第 1 層都對不上。最該先檢查哪裡？',
      options: ['資料有沒有讀錯', '第 1 層的程式，因為它離輸入最近', '學習率是不是太大', '從第 3 層的訊號算第 2 層訊號的那一步'],
      answer: 3, explanation: '第 2 層是往回走時第一個出錯的地方，第 1 層用了第 2 層的訊號，跟著錯。資料讀錯時，反向傳播和差分用的是同一份資料，兩邊還是會吻合。',
    },
    {
      id: 'dl05-q-entropy', prompt: '輸出層是 sigmoid，損失是交叉熵。模型說機率是 0.9，正確答案是 1。輸出神經元的誤差訊號是多少？',
      options: ['−0.1', '0.9', '0.1', '−0.009'],
      answer: 0, explanation: '訊號 ＝ 機率 − 答案 ＝ 0.9 − 1 ＝ −0.1。負的表示加總還可以再大一點。−0.009 是又多乘了一次 sigmoid 的斜率 0.09，那是平方誤差才要乘的。',
    },
    {
      id: 'dl05-q-dead', prompt: '訓練迴歸模型，損失停在某個數字不動，而且不管輸入什麼，模型都輸出同一個值，剛好是目標的平均。最可能發生什麼事？',
      options: ['模型已經學會了', '學習率太小，還沒開始學', '隱藏層的 ReLU 都死掉了，只剩輸出層的偏差會動', '資料太多'],
      answer: 2, explanation: '輸出和輸入無關，表示隱藏層傳出去的都是 0。能調整的只剩偏差，最好的固定答案就是平均。可以把學習率調小、重新初始化，或換成負的那一側還有斜率的激活函數，例如 DL02 的 GELU。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      { type: 'backprop', id: 'dl05-x-passes', title: '取書機器人，四步走一遍', views: ['passes'], net: robot, loss: 'squared', rows: trips, rates: [0.01], description: '選一趟，按「下一步」。圓圈下面的粗體數字是誤差訊號，往回一層一層算出來。' },
      { type: 'backprop', id: 'dl05-x-work', title: '數一數乘法', views: ['work'], net: robot, loss: 'squared', rows: trips, rates: [0.01], description: '把隱藏層加寬、加深，看三種做法的乘法次數怎麼增加。' },
      { type: 'backprop', id: 'dl05-x-check', title: '會不會遲到：檢查每一個梯度', views: ['check', 'passes'], net: late, loss: 'entropy', rows: lates, rates: [0.1], description: '先確認全部吻合，再故意弄錯，看檢查表怎麼指出問題。' },
      { type: 'backprop', id: 'dl05-x-update', title: '一步一步更新 9 個數字', views: ['update'], net: robot, loss: 'squared', rows: trips, rates: [0.01, 0.001, 0.05], description: '先走 1 步，對照舊的權重、梯度與新的權重，再走 10 步、50 步。換學習率會回到起點。' },
    ],
    exercises: [
      {
        id: 'dl05-m-hand', kind: 'table', title: '練習一：第三趟，自己算',
        statement: '同一個機器人網路，這一趟距離 2、樓層 1，實際花了 8 分鐘，損失是平方誤差。用紙筆算出下面的數字。',
        blanks: [
          { id: 'out', label: '輸出層的誤差訊號', query: { of: 'signal', net: robot, loss: 'squared', row: third, layer: 2, neuron: 1 }, answer: -2 },
          { id: 'h1', label: '第 1 層之 1 的誤差訊號', query: { of: 'signal', net: robot, loss: 'squared', row: third, layer: 1, neuron: 1 }, answer: -4 },
          { id: 'h2', label: '第 1 層之 2 的誤差訊號', query: { of: 'signal', net: robot, loss: 'squared', row: third, layer: 1, neuron: 2 }, answer: -2 },
          { id: 'w', label: '第 1 層之 1，來自距離的權重：梯度', query: { of: 'weight-slope', net: robot, loss: 'squared', rows: [third], layer: 1, neuron: 1, input: 1 }, answer: -8 },
        ],
        hints: ['前向：兩個隱藏神經元的加總都是 2，輸出是 2 × 2 + 1 × 2 + 1 ＝ 7。', '誤差訊號 ＝ 2 ×（輸出 − 目標）。往回時乘上連過去的權重，再乘 ReLU 的斜率。'],
        explanation: '輸出 7，目標 8，訊號 2 × (7 − 8) ＝ −2。兩個 ReLU 都開著：−2 × 2 ＝ −4，−2 × 1 ＝ −2。距離是 2，所以梯度是 −4 × 2 ＝ −8。',
        mistakes: [
          { answer: { out: '-1', h1: '-2', h2: '-1', w: '-4' }, why: '平方的斜率要乘 2。' },
          { answer: { out: '2', h1: '4', h2: '2', w: '8' }, why: '正負號反了：誤差訊號是「輸出 − 目標」，猜太少時是負的。' },
        ],
      },
      {
        id: 'dl05-m-mean', kind: 'table', title: '練習二：兩趟的平均',
        statement: '用「一步一步更新 9 個數字」，學習率 0.01，走 1 步，從表格讀出平均梯度與新的權重。',
        blanks: [
          { id: 'g', label: '第 1 層之 2，來自距離：梯度', query: { of: 'weight-slope', net: robot, loss: 'squared', rows: trips, layer: 1, neuron: 2, input: 1 }, answer: -6 },
          { id: 'n', label: '第 1 層之 2，來自距離：新的權重', query: { of: 'new-weight', net: robot, loss: 'squared', rows: trips, rate: 0.01, layer: 1, neuron: 2, input: 1 }, answer: 2.06, tolerance: 0.0001 },
          { id: 'o', label: '輸出，來自第 1 層之 2：新的權重', query: { of: 'new-weight', net: robot, loss: 'squared', rows: trips, rate: 0.01, layer: 2, neuron: 1, input: 2 }, answer: 1.08, tolerance: 0.0001 },
        ],
        hints: ['第一趟時第 1 層之 2 關著，那一份梯度是 0。', '平均要除以 2 列，不是只除以有梯度的列數。'],
        explanation: '第二趟的梯度是 −12，第一趟是 0，平均 −6。2 − 0.01 × (−6) ＝ 2.06。輸出那個權重的平均梯度是（0 − 16）÷ 2 ＝ −8，所以 1 + 0.08 ＝ 1.08。',
        mistakes: [
          { answer: { g: '-12', n: '2.12', o: '1.16' }, why: '關著的那一趟也是一列，要一起平均。' },
          { answer: { g: '-6', n: '1.94', o: '0.92' }, why: '更新要減掉學習率 × 梯度；減負數會變大。' },
        ],
      },
      {
        id: 'dl05-m-entropy', kind: 'table', title: '練習三：遲到的訊號',
        statement: '用「會不會遲到：檢查每一個梯度」，換到「前向與反向」，選距離 2、樓層 3、目標 1 的那一列，走到第 3 步。（誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'p', label: '輸出層的誤差訊號', query: { of: 'signal', net: late, loss: 'entropy', row: lates[3], layer: 2, neuron: 1 }, answer: -0.071, tolerance: 0.001 },
          { id: 'h', label: '第 1 層之 1 的誤差訊號', query: { of: 'signal', net: late, loss: 'entropy', row: lates[3], layer: 1, neuron: 1 }, answer: -0.0256, tolerance: 0.001 },
          { id: 'loss', label: '這一列的損失', query: { of: 'net-loss', net: late, loss: 'entropy', rows: [lates[3]] }, answer: 0.0736, tolerance: 0.001 },
        ],
        hints: ['輸出層的訊號 ＝ 機率 − 答案。', 'tanh 的斜率是 1 −（輸出的平方）。'],
        explanation: '機率 0.929，答案是 1，訊號 −0.071。往回乘上權重 2 和 tanh 的斜率 0.1807，得到 −0.0256。已經答對而且很有把握，所以訊號和損失都很小，這一列幾乎不會改變網路。',
        mistakes: [
          { answer: { p: '0.929', h: '-0.0256', loss: '0.0736' }, why: '0.929 是機率，還要減掉答案 1。' },
          { answer: { p: '-0.071', h: '-0.1419', loss: '0.0736' }, why: '漏乘了 tanh 的斜率，正是檢查表會抓到的錯。' },
        ],
      },
      {
        id: 'dl05-m-work', kind: 'table', title: '練習四：3-4-2 的網路要算幾次',
        statement: '網路有 3 個輸入、一層 4 個隱藏神經元、2 個輸出。只算權重的乘法。反向一趟包含：把訊號送回隱藏層，以及算出每個權重的梯度。',
        blanks: [
          { id: 'n', label: '參數有幾個（權重加偏差）', query: { of: 'work', net: sized, what: 'parameters' }, answer: 26 },
          { id: 'f', label: '前向一趟的乘法', query: { of: 'work', net: sized, what: 'forward' }, answer: 20 },
          { id: 'b', label: '反向一趟的乘法', query: { of: 'work', net: sized, what: 'backward' }, answer: 28 },
          { id: 'm', label: '全部改用差分的乘法', query: { of: 'work', net: sized, what: 'measured' }, answer: 1040 },
        ],
        hints: ['權重有 3 × 4 + 4 × 2 個，偏差有 4 + 2 個。', '每個權重的梯度要乘一次；訊號只需要穿過第二層的權重送回來，不用再送回輸入。'],
        explanation: '權重 20 個、偏差 6 個，共 26 個參數。前向每個權重乘一次，20 次。反向算梯度 20 次，送訊號回隱藏層 8 次，共 28 次。差分要 26 × 2 趟前向，52 × 20 ＝ 1,040 次。',
        mistakes: [
          { answer: { n: '20', f: '20', b: '28', m: '800' }, why: '偏差也是參數，差分也要為每個偏差重算兩趟。' },
          { answer: { n: '26', f: '20', b: '40', m: '1040' }, why: '輸入不需要誤差訊號，所以訊號不用再穿過第一層的權重。' },
        ],
      },
      {
        id: 'dl05-m-bugs', kind: 'classify', title: '練習五：這個症狀，錯在哪一步？',
        statement: '四位同學各自寫反向傳播，六個症狀分別最可能錯在哪裡？',
        categories: ['誤差訊號算錯', '權重的梯度算錯，訊號是對的', '更新的步驟錯了'],
        items: [
          { id: 'dl05-b-slope', text: '輸出層的梯度都對，隱藏層的權重和偏差全部對不上', answer: 0, why: '隱藏層的偏差梯度就是誤差訊號，它錯了，表示訊號本身就錯。' },
          { id: 'dl05-b-input', text: '每一層的偏差梯度都對，權重梯度全都不對', answer: 1, why: '偏差的梯度等於訊號，所以訊號沒問題；錯在乘上傳進來的數字那一步。' },
          { id: 'dl05-b-sign', text: '梯度檢查全部吻合，損失卻每一步都上升，學習率很小也一樣', answer: 2, why: '梯度沒錯，多半是把減號寫成加號，往上坡走了。' },
          { id: 'dl05-b-half', text: '所有梯度都剛好是差分的兩倍，包括偏差', answer: 0, why: '從最後一層的訊號就多了 2 倍，例如損失用了乘 ½ 的版本，訊號卻還乘 2。' },
          { id: 'dl05-b-order', text: '梯度檢查全部吻合，可是先更新了第 2 層，再用新的第 2 層權重去算第 1 層的訊號', answer: 2, why: '單獨檢查時沒有更新，所以看不出來。要先算完全部的梯度，再一起更新。' },
          { id: 'dl05-b-transpose', text: '偏差梯度對，第 1 層權重的梯度數字都對，但是放錯位置：該在第 1 列第 2 格的，跑到第 2 列第 1 格', answer: 1, why: '輸入和訊號相乘的順序寫反，結果轉了 90 度。形狀剛好是正方形時，程式不會報錯。' },
        ],
        hints: ['偏差的梯度就是誤差訊號，先看偏差對不對。', '梯度檢查吻合，問題就在梯度以外的地方。'],
        explanation: '先看梯度檢查，再看偏差。檢查不吻合而且偏差也錯，是訊號；偏差對、權重錯，是乘輸入那一步；檢查全部吻合，問題在更新。',
        mistakes: [
          { answer: { 'dl05-b-slope': '1', 'dl05-b-input': '1', 'dl05-b-sign': '2', 'dl05-b-half': '1', 'dl05-b-order': '2', 'dl05-b-transpose': '1' }, why: '偏差的梯度也錯的時候，問題在訊號，不在乘輸入那一步。' },
          { answer: { 'dl05-b-slope': '0', 'dl05-b-input': '1', 'dl05-b-sign': '0', 'dl05-b-half': '0', 'dl05-b-order': '0', 'dl05-b-transpose': '1' }, why: '梯度檢查已經吻合，訊號就沒有錯，要看更新的步驟。' },
        ],
      },
    ],
  },
};
