import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import { mulberry32 } from '@/lib/llm/prng';
import { roundTo } from '@/lib/ml/strict';

/**
 * DL07 權重初始化與梯度消失. A simulation lesson on the training explorer (ENG-DL2), without Python. DL06 drew its first
 * weights without saying why; this lesson starts the same network from zeros, from tiny, large, Xavier and He weights, and
 * measures the gradient of every layer before any training. The made-up story is a greenhouse whose seedlings grow well
 * only in the middle of the temperatures and humidities. Every number in the prose is src/lib/ml/train.ts's
 * (tests/dl07-facts.test.ts recomputes them).
 */
/** Well inside a circle around the best temperature and humidity, badly outside it. */
const trays = (count: number, seed: number) => {
  const u = mulberry32(seed);
  return Array.from({ length: count }, () => { const a = roundTo(4 * u() - 2, 2), b = roundTo(4 * u() - 2, 2); return [a, b, a * a + b * b < 2 ? '長得好' : '長不好']; });
};
const greenhouse: MlDataset = {
  id: 'dl07-trays', title: '溫室的 100 盤苗', note: '每一列是一盤苗，溫度與溼度已經標準化，0 是平常的樣子；',
  columns: [{ id: 'heat', label: '溫度', type: 'number', decimals: 2 }, { id: 'damp', label: '溼度', type: 'number', decimals: 2 }, { id: 'grown', label: '結果', type: 'category', values: ['長不好', '長得好'] }],
  rows: trays(100, 6),
};
const from = { dataset: 'dl07-trays', columns: ['heat', 'damp'] as [string, string], target: 'grown' };
const deep = Array<number>(8).fill(8);

export const DL07: LessonContent = {
  lessonId: 'DL07',
  motivation: '溫室主人想預測哪幾盤苗會長得好：太冷、太熱、太乾、太溼都不行，中間剛好的那一圈才行。他照 DL06 寫好網路，可是每次執行結果都不一樣，於是把一開始的權重全部改成 0，想讓它乾淨又公平。結果網路再也學不會，不管練多久，100 盤都說長不好。改成很大的數字，損失又一開始就衝得老高。網路的起點看起來只是小事，卻決定梯度傳不傳得回去。本課比較五種起點，量一量每一層收到多少梯度，再學會兩個幾乎每個套件都內建的方法。',
  sections: [
    {
      id: 'dl07-zero', title: '全部從 0 開始，會發生什麼事？',
      blocks: [
        { type: 'p', text: '隱藏層有 4 個神經元。如果它們的權重完全相同，對任何輸入都會算出相同的數字；往回傳時，收到的誤差訊號也相同；更新之後，還是相同。四個人永遠做一樣的事，等於只有一個人。這個問題叫對稱性。' },
        { type: 'p', text: '先用 sigmoid 當隱藏層，選「全部是 0」，按「開始訓練」，看四個神經元的權重：' },
        { type: 'example', id: 'dl07-x-zero' },
        { type: 'table', head: ['起點（4 個隱藏神經元，300 輪）', '幾種不同的權重', '平均損失', '100 盤對了'], rows: [
          ['全部是 0，sigmoid', '1', '0.6023', '48'], ['全部是 0，tanh', '1，而且還是 0', '0.659', '63'], ['Xavier，sigmoid', '4', '0.1467', '95'], ['Xavier，tanh', '4', '0.1453', '92'],
        ] },
        { type: 'p', text: '四個神經元練了 300 輪，權重一路都一樣，只切得出一條直線。換成 tanh 更糟：tanh(0) 是 0，隱藏層傳出去的全部是 0；輸出層的權重是 0，往回傳的訊號也是 0。前後都卡住，只有輸出層的偏差會動，所以它對每一盤說同一個機率。100 盤裡有 63 盤長不好，全部說「長不好」就對了 63 盤。' },
        { type: 'p', text: '解決方法很簡單：用不同的亂數開始，打破對稱。偏差可以全部是 0，因為只要權重不同，神經元就已經不一樣了。想要每次結果相同，固定亂數種子就好，不用把權重設成 0。' },
      ],
    },
    {
      id: 'dl07-sizes', title: '亂數該多大？看每一層收到多少梯度',
      blocks: [
        { type: 'p', text: 'DL04 算過，梯度往回走時，每過一層就乘上權重和激活函數的斜率。倍數平均小於 1，愈傳愈小，前面的層幾乎收不到，叫梯度消失（vanishing gradient）；大於 1，愈傳愈大，叫梯度爆炸（exploding gradient）。層數愈多，兩種都愈嚴重。' },
        { type: 'p', text: '下面的網路有 8 個隱藏層，每層 8 個神經元。還沒開始訓練，只做一次前向和反向，量出每一層權重的梯度有多大。縱軸是對數刻度，每一格差十倍以上：' },
        { type: 'example', id: 'dl07-x-sizes' },
        { type: 'table', head: ['激活函數', '起點', '第 1 層的梯度', '輸出層的梯度', '輸出層是第 1 層的幾倍'], rows: [
          ['sigmoid', 'Xavier', '9.03 × 10⁻⁸', '0.1354', '約 150 萬'], ['sigmoid', 'He', '9.55 × 10⁻⁷', '0.1426', '約 15 萬'], ['tanh', 'Xavier', '0.0033', '0.0074', '2.23'], ['ReLU', 'He', '0.0433', '0.324', '7.48'], ['ReLU', '很大（±2）', '47.7795', '173.2087', '3.63'],
        ] },
        { type: 'p', text: 'sigmoid 的斜率最多只有 0.25，Xavier 和 He 都救不回來：用 Xavier 時，第 1 層收到的梯度只有輸出層的一百五十萬分之一，幾乎學不動。tanh 在 0 附近、ReLU 在大於 0 的地方，斜率是 1，八層之後還在十倍以內。' },
        { type: 'p', text: '最後一列要看的是大小，不是倍數。±2 的權重配上 ReLU，每過一層數字就放大，所有的梯度合起來，長度是 918。用平常的學習率走一步，權重會飛到很遠的地方。把隱藏層換成「8、8 個」，同樣的 ±2 只有 5.87：淺的網路對起點比較不挑，深的網路才非小心不可。' },
      ],
    },
    {
      id: 'dl07-xavier', title: 'Xavier 與 He：讓每一層差不多大',
      blocks: [
        { type: 'p', text: '目標是訊號往前走、梯度往回走，經過每一層都差不多大。一個神經元把 n 個輸入加起來，輸入愈多，加總的起伏就愈大，所以每個權重要小一點來抵銷。用均勻分布時，每個權重從 −上限 到 ＋上限 之間隨機抽：' },
        { type: 'table', head: ['方法', '上限', '適合'], rows: [['Xavier（也叫 Glorot）', '√(6 ÷ (輸入數 + 神經元數))', 'tanh、sigmoid'], ['He（也叫 Kaiming）', '√(6 ÷ 輸入數)', 'ReLU']] },
        { type: 'p', text: 'Xavier 同時看輸入數和神經元數，是在「往前走」和「往回走」之間取中間。ReLU 會把大約一半的輸出變成 0，起伏也跟著減半，所以 He 把權重放大一些來補。兩種方法都從 −上限 到 ＋上限 抽，也都有用常態分布的版本，道理相同。' },
        { type: 'table', head: ['輸入數 → 神經元數', 'Xavier 的上限', 'He 的上限'], rows: [['2 → 8', '0.7746', '1.7321'], ['8 → 8', '0.6124', '0.866'], ['300 → 100', '0.1225', '0.1414']] },
        { type: 'p', text: '輸入愈多，上限愈小。所以「都用 ±0.5」這種固定的範圍，放在小網路剛好，放在大網路就太大了。' },
        { type: 'callout', tone: 'note', title: '套件預設用哪一種？', text: 'Keras 的 `Dense` 預設是 Xavier 均勻分布（寫成 `glorot_uniform`）。PyTorch 的 `nn.Linear` 有自己的預設，範圍是 ±1 ÷ √輸入數，想用 He 就呼叫 `nn.init.kaiming_uniform_`。更深的網路還會加上 DL12 的 Batch Normalization 和 DL14 的殘差連接，讓起點沒那麼要緊。' },
      ],
    },
    {
      id: 'dl07-train', title: '起點不同，訓練差多少？',
      blocks: [
        { type: 'p', text: '現在真的訓練：三個隱藏層，各 8 個神經元，用 ReLU，三種起點用同樣的資料順序，各看 150 輪：' },
        { type: 'example', id: 'dl07-x-inits' },
        { type: 'table', head: ['起點', '開始的損失', '10 輪', '50 輪', '150 輪', '100 盤對了'], rows: [['很小（±0.01）', '0.6931', '0.659', '0.659', '0.659', '63'], ['He', '0.6881', '0.4315', '0.0748', '0.0098', '99'], ['很大（±2）', '3.8194', '0.5293', '0.4882', '0.0465', '98']] },
        { type: 'p', text: '很小的起點幾乎等於全部是 0：訊號每過一層就縮小，傳到最後什麼都不剩，150 輪後還是每盤都說一樣。很大的起點一開始有把握地亂猜，損失是丟銅板的五倍多，花了好幾十輪才把權重收回來。He 從第一輪就穩穩往下。' },
        { type: 'p', text: '一次的結果可能是運氣，所以換種子 1 到 8 各練一次。很小的起點八次都卡在 0.659；He 八次都對 99 盤以上；很大的起點，開始的損失從 2.4 到 15.3，七次對了 98 盤以上，一次只對 92 盤。三層的小網路容錯很大，「很大」多半還救得回來，只是每次都在賭。上一節看過，網路愈深，這個賭注就愈大。' },
      ],
    },
    {
      id: 'dl07-clip', title: '梯度太大時：裁剪',
      blocks: [
        { type: 'p', text: '有時候起點沒問題，訓練到一半還是會遇到特別大的梯度。例如某一批資料很奇怪，或是 DL15 的循環神經網路，同一個權重要乘很多次。一個簡單的保險是梯度裁剪（gradient clipping）：把所有梯度合起來看成一個箭頭，長度超過上限，就整支縮短到上限，方向不變。' },
        { type: 'p', text: '梯度是（3, 4），長度是 5。上限設 1，就乘上 1 ÷ 5，變成（0.6, 0.8）。上限設 10，就不用動。不是把每個數字各自切到 1：那樣會變成（1, 1），方向就歪掉了。' },
        { type: 'p', text: '下面故意用「很大」的起點，加上很大的學習率 1，比較有沒有裁剪：' },
        { type: 'example', id: 'dl07-x-clip' },
        { type: 'table', head: ['學習率 1', '1 輪', '10 輪', '150 輪', '100 盤對了'], rows: [['不裁剪', '0.6726', '0.6603', '0.659', '63'], ['長度最多 1', '1.1065', '0.5522', '0.0126', '100'], ['長度最多 0.5', '0.7843', '0.6106', '0.0252', '98']] },
        { type: 'p', text: '不裁剪時，前幾步就把 ReLU 全部推到關著的那一邊，變成 DL05 看過的死掉的 ReLU，之後再也回不來。第 1 輪的損失看起來還比較低，其實是已經放棄，只會說平均。裁剪讓最危險的前幾步不會跨太遠，網路才有機會慢慢學。' },
        { type: 'callout', tone: 'warning', title: '裁剪不是萬靈丹', text: '裁剪只處理太大的梯度，救不了消失的梯度：把 0.0000001 縮短沒有意義，放大又會連雜訊一起放大。梯度常常碰到上限時，先檢查學習率和起點，不要只是把上限調低。上限也沒有標準答案，可以先印出平常的梯度長度，再取大一點的數字。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl07-q-symmetry', prompt: '隱藏層有 100 個神經元，所有權重都從 0.3 開始（不是 0），偏差都是 0。訓練之後會怎樣？',
      options: ['和隨機起點一樣好，因為不是 0', '100 個神經元永遠相同，等於只有 1 個', '損失立刻變成 NaN', '只有第一個神經元會學習'],
      answer: 1, explanation: '問題不在 0，在「相同」。算出相同的輸出、收到相同的訊號、做相同的更新，所以一直相同。每個神經元要有不同的起點，才會學到不同的東西。',
    },
    {
      id: 'dl07-q-bias', prompt: '下面哪一種起點可以正常訓練？',
      options: ['權重全部是 0，偏差隨機', '權重和偏差全部是 1', '權重和偏差全部是 0', '權重隨機，偏差全部是 0'],
      answer: 3, explanation: '權重隨機就已經打破對稱，偏差從 0 開始是很常見的做法。權重全是 0 時，輸入傳不進去，輸出層的權重也是 0，訊號傳不回來。',
    },
    {
      id: 'dl07-q-vanish', prompt: '20 層的 sigmoid 網路，最後幾層的權重一直在變，前面幾層練了很久幾乎沒動。最可能的原因是？',
      options: ['前面幾層已經學好了', '資料的前半段有問題', '梯度往回乘了很多個最多只有 0.25 的斜率，傳到前面幾乎是 0', '前面幾層沒有設定學習率'],
      answer: 2, explanation: '這是典型的梯度消失。換成 ReLU 這類斜率可以到 1 的激活函數、用合適的起點、加上正規化或殘差連接，都比把學習率加大有用。',
    },
    {
      id: 'dl07-q-choose', prompt: '隱藏層用 ReLU，某一層有 600 個輸入、200 個神經元。照 He 的均勻分布，權重的上限是多少？',
      options: ['0.1', '0.0866', '1', '0.01'],
      answer: 0, explanation: '√(6 ÷ 600) ＝ √0.01 ＝ 0.1。0.0866 是 Xavier 的 √(6 ÷ 800)；0.01 忘了開根號。',
    },
    {
      id: 'dl07-q-why-fan', prompt: '為什麼一層的輸入愈多，起始的權重就要愈小？',
      options: ['因為記憶體不夠', '因為很多項加起來，總和的起伏會變大，要用小一點的權重抵銷', '因為輸入多的層比較不重要', '因為小的權重算得比較快'],
      answer: 1, explanation: '獨立的亂數加得愈多，總和的變異數就愈大。把權重的變異數設成和輸入數成反比，總和的大小就不會隨層的寬度改變。',
    },
    {
      id: 'dl07-q-clip', prompt: '梯度是（6, 8），裁剪的上限是長度 5。裁剪後是多少？',
      options: ['（5, 5）', '（6, 8），不用動', '（1, 3）', '（3, 4）'],
      answer: 3, explanation: '長度是 10，超過 5，所以整支乘上 0.5，變成（3, 4），方向不變。（5, 5）是每個數字各自切掉，方向歪了。',
    },
    {
      id: 'dl07-q-clip-limit', prompt: '訓練很深的 sigmoid 網路，前面幾層的梯度只有 0.0000001。加上梯度裁剪有用嗎？',
      options: ['沒有用，裁剪只縮短太長的梯度，不會讓小的變大', '有用，它會讓每一層的梯度一樣大', '有用，只要把上限調小', '沒有用，因為裁剪會改變梯度的方向'],
      answer: 0, explanation: '裁剪處理的是爆炸，不是消失。依長度裁剪也不會改變方向。要解決消失，得從激活函數、起點和網路結構下手。',
    },
  ],
  ml: {
    datasets: [greenhouse],
    explorers: [
      {
        type: 'training', id: 'dl07-x-zero', title: '四個神經元，會不會變得不一樣？', views: ['weights', 'train'], ...from,
        description: '第一個隱藏層的權重，開始時和現在。換起點與激活函數，看有幾種不同的權重。',
        choices: { hidden: [[4]], activations: ['sigmoid', 'tanh'], inits: ['zero', 'xavier'], rates: [0.5], batches: [20], epochs: 300, seed: 1 },
      },
      {
        type: 'training', id: 'dl07-x-sizes', title: '每一層收到多少梯度', views: ['sizes'], ...from,
        description: '還沒訓練，只做一次前向與反向。換激活函數、層數與種子，看三條線是平的，還是一路往左掉。',
        choices: { hidden: [deep, [8, 8]], activations: ['sigmoid', 'tanh', 'relu'], inits: ['xavier', 'he', 'large'], rates: [0.1], batches: [20], epochs: 1, seed: 1 },
      },
      {
        type: 'training', id: 'dl07-x-inits', title: '三種起點，同樣的資料', views: ['inits', 'table'], ...from,
        description: '三個隱藏層，各 8 個神經元。三條線用同樣的資料順序；換種子再練一次，看結論有沒有變。',
        choices: { hidden: [[8, 8, 8]], activations: ['relu', 'tanh'], inits: ['small', 'he', 'large'], rates: [0.3], batches: [20], epochs: 150, seed: 1 },
      },
      {
        type: 'training', id: 'dl07-x-clip', title: '把太長的梯度縮短', views: ['train'], ...from,
        description: '起點故意用 ±2。換裁剪的上限與學習率，看前幾輪的損失，和最後分界的樣子。',
        choices: { hidden: [[8, 8, 8]], activations: ['relu'], inits: ['large'], rates: [1, 0.3], batches: [20], clips: [null, 1, 0.5], epochs: 150, seed: 1 },
      },
    ],
    exercises: [
      {
        id: 'dl07-m-limits', kind: 'table', title: '練習一：算出上限',
        statement: '用均勻分布，算出下面每一層權重的上限。（誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'x', label: 'Xavier：30 個輸入、24 個神經元', query: { of: 'init-limit', init: 'xavier', inputs: 30, outputs: 24 }, answer: 0.3333, tolerance: 0.001 },
          { id: 'h', label: 'He：24 個輸入、100 個神經元', query: { of: 'init-limit', init: 'he', inputs: 24, outputs: 100 }, answer: 0.5, tolerance: 0.001 },
          { id: 'h2', label: 'He：96 個輸入、100 個神經元', query: { of: 'init-limit', init: 'he', inputs: 96, outputs: 100 }, answer: 0.25, tolerance: 0.001 },
        ],
        hints: ['Xavier 的分母是輸入數加神經元數，He 的分母只有輸入數。', '最後要開根號。'],
        explanation: '√(6 ÷ 54) ＝ 0.3333，√(6 ÷ 24) ＝ 0.5，√(6 ÷ 96) ＝ 0.25。輸入變成四倍，上限剛好變成一半。He 的上限和神經元數無關。',
        mistakes: [
          { answer: { x: '0.4472', h: '0.5', h2: '0.25' }, why: '第一格用了 He 的公式；Xavier 的分母要加上神經元數。' },
          { answer: { x: '0.1111', h: '0.25', h2: '0.0625' }, why: '忘了開根號。' },
        ],
      },
      {
        id: 'dl07-m-fade', kind: 'table', title: '練習二：八層之後剩多少',
        statement: '用「每一層收到多少梯度」，種子維持 1，讀出「輸出層的梯度是第 1 層的幾倍」。（誤差 0.5 以內都算對。）',
        blanks: [
          { id: 'tanh', label: '8 層，tanh，Xavier', query: { of: 'fading', ...from, hidden: deep, activation: 'tanh', init: 'xavier', weightSeed: 1 }, answer: 2.23, tolerance: 0.5 },
          { id: 'short', label: '「8、8 個」，sigmoid，Xavier', query: { of: 'fading', ...from, hidden: [8, 8], activation: 'sigmoid', init: 'xavier', weightSeed: 1 }, answer: 84.04, tolerance: 0.5 },
          { id: 'relu', label: '8 層，ReLU，He', query: { of: 'fading', ...from, hidden: deep, activation: 'relu', init: 'he', weightSeed: 1 }, answer: 7.48, tolerance: 0.5 },
        ],
        hints: ['先選隱藏層，再選激活函數，最後看表格下面的那幾行。', '三行是三種起點，對準題目說的那一行。'],
        explanation: 'sigmoid 只過兩個隱藏層，就已經差了 84 倍；八層的 tanh 和 ReLU 還在十倍以內。差別主要來自激活函數的斜率，起點是第二步。',
        mistakes: [
          { answer: { tanh: '3.64', short: '71.37', relu: '3.48' }, why: '起點看錯行了：前兩格要看 Xavier，第三格要看 He。' },
          { answer: { tanh: '2.96', short: '84.04', relu: '3.9' }, why: '第一格和第三格的隱藏層還停在「8、8 個」，要換回 8 層。' },
        ],
      },
      {
        id: 'dl07-m-clip', kind: 'table', title: '練習三：裁剪',
        statement: '梯度有三個數字：2、−3、6。前兩格的上限是長度 3.5，第三格的上限是長度 10。',
        blanks: [
          { id: 'a', label: '上限 3.5：第二個數字變成', query: { of: 'clip', gradient: [2, -3, 6], most: 3.5, at: 2 }, answer: -1.5, tolerance: 0.001 },
          { id: 'b', label: '上限 3.5：第三個數字變成', query: { of: 'clip', gradient: [2, -3, 6], most: 3.5, at: 3 }, answer: 3, tolerance: 0.001 },
          { id: 'c', label: '上限 10：第三個數字變成', query: { of: 'clip', gradient: [2, -3, 6], most: 10, at: 3 }, answer: 6, tolerance: 0.001 },
        ],
        hints: ['長度 ＝ √(2² + 3² + 6²)。', '每個數字都乘上同一個倍數：上限 ÷ 長度。沒超過上限就不動。'],
        explanation: '長度是 √49 ＝ 7。上限 3.5，全部乘上 0.5，變成（1, −1.5, 3）。上限 10 比 7 大，不用裁剪。',
        mistakes: [
          { answer: { a: '-3', b: '3.5', c: '6' }, why: '把每個數字各自切到 3.5，方向就變了。要整支一起縮短。' },
          { answer: { a: '-1.5', b: '3', c: '8.5714' }, why: '裁剪只會縮短，長度 7 沒有超過 10，就保持原樣。' },
        ],
      },
      {
        id: 'dl07-m-seeds', kind: 'table', title: '練習四：換一個種子再比一次',
        statement: '用「三種起點，同樣的資料」，激活函數選 ReLU，把亂數種子改成 2，按「開始訓練」，從表格讀出結果。（損失誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'small', label: '很小（±0.01）：目前的損失', query: { of: 'trained', ...from, hidden: [8, 8, 8], activation: 'relu', init: 'small', weightSeed: 2, spec: { rate: 0.3, batch: 20, epochs: 150, seed: 2 }, what: 'loss' }, answer: 0.659, tolerance: 0.001 },
          { id: 'he', label: 'He：目前的損失', query: { of: 'trained', ...from, hidden: [8, 8, 8], activation: 'relu', init: 'he', weightSeed: 2, spec: { rate: 0.3, batch: 20, epochs: 150, seed: 2 }, what: 'loss' }, answer: 0.022, tolerance: 0.001 },
          { id: 'right', label: 'He：100 盤裡對了', query: { of: 'trained', ...from, hidden: [8, 8, 8], activation: 'relu', init: 'he', weightSeed: 2, spec: { rate: 0.3, batch: 20, epochs: 150, seed: 2 }, what: 'right' }, answer: 99 },
        ],
        hints: ['種子同時決定起始的權重和資料的順序。', '等到按鈕顯示「訓練完了」再讀。'],
        explanation: '很小的起點又卡在 0.659，和種子 1 一樣：那是一律猜 37% 的損失。He 的起點損失比較高（1.3735），最後還是學會了，對了 99 盤。一個種子只是一次運氣，兩次、八次都同一個樣子，才比較能相信。',
        mistakes: [
          { answer: { small: '0.659', he: '0.0098', right: '99' }, why: '這是種子 1 的結果，要把種子改成 2。' },
          { answer: { small: '0.6931', he: '1.3735', right: '99' }, why: '讀成「開始的損失」了，要看「目前的損失」。' },
        ],
      },
      {
        id: 'dl07-m-doctor', kind: 'classify', title: '練習五：是哪一種毛病？',
        statement: '六位同學描述自己的網路，最可能是哪一種情況？',
        categories: ['對稱的起點', '梯度消失', '梯度爆炸'],
        items: [
          { id: 'dl07-d-same', text: '隱藏層 64 個神經元，印出來的權重每一個都一模一樣', answer: 0, why: '起點相同，就永遠相同。' },
          { id: 'dl07-d-front', text: '30 層 sigmoid，前十層的權重練了一天只變了小數第八位', answer: 1, why: '每過一層就乘上最多 0.25 的斜率，傳到前面幾乎是 0。' },
          { id: 'dl07-d-nan', text: '練得好好的，某一批之後損失突然變成 NaN，印出來的梯度長度是 400 萬', answer: 2, why: '梯度太長，一步就把權重推到電腦存不下的地方。裁剪可以擋住。' },
          { id: 'dl07-d-constant', text: '為了公平，把所有權重都設成 0.5', answer: 0, why: '不是 0 也一樣，相同就是對稱。' },
          { id: 'dl07-d-tiny', text: '10 層的 tanh，起點都在 ±0.001 之間，損失停在一律猜平均的水準', answer: 1, why: '每過一層就乘上很小的權重，訊號和梯度都傳不過去。' },
          { id: 'dl07-d-wide', text: '每層 1,000 個神經元，起點卻用 ±2，第一步的損失就是好幾萬', answer: 2, why: '輸入很多，權重又大，每過一層就放大很多倍。' },
        ],
        hints: ['先看是「一樣」、「太小」還是「太大」。', '起點太小，會讓梯度往哪一邊走？'],
        explanation: '一樣的起點是對稱，換成亂數；傳到前面剩下很少，是消失，換激活函數或調整起點；愈傳愈大是爆炸，縮小起點、縮小學習率，或加上裁剪。',
        mistakes: [
          { answer: { 'dl07-d-same': '0', 'dl07-d-front': '1', 'dl07-d-nan': '2', 'dl07-d-constant': '2', 'dl07-d-tiny': '0', 'dl07-d-wide': '2' }, why: '全部 0.5 的問題是相同，不是太大；±0.001 的亂數彼此不同，問題是太小。' },
          { answer: { 'dl07-d-same': '0', 'dl07-d-front': '2', 'dl07-d-nan': '1', 'dl07-d-constant': '0', 'dl07-d-tiny': '2', 'dl07-d-wide': '1' }, why: '消失和爆炸記反了：傳到前面變成幾乎 0 是消失，變得很大是爆炸。' },
        ],
      },
    ],
  },
};
