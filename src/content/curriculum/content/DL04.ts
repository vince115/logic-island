import type { LessonContent } from '../schema';
import type { GraphSpec } from '@/lib/ml/graph';
import type { NamedGraph } from '@/lib/ml/learn';

/**
 * DL04 計算圖與連鎖律. A calculation lesson on the graph explorer (ENG-DL2), without Python. DL03 walked down a slope that
 * was given; this lesson finds the slope of any expression by cutting it into small steps. The made-up story is a café
 * that wonders what one dollar more a cup does to its profit: the price reaches the profit along two paths. Every number
 * in the prose is src/lib/ml/graph.ts's (tests/dl04-facts.test.ts recomputes them).
 */
/** 利潤 ＝（售價 − 成本）×（基本 − 售價 × 少賣）: the price is used twice. */
const cafe = (price = 50): GraphSpec => ({ nodes: [
  { id: '售價', value: price }, { id: '成本', value: 20 }, { id: '少賣', value: 2 }, { id: '基本', value: 200 },
  { id: '每杯賺', op: 'sub', from: ['售價', '成本'] }, { id: '流失', op: 'mul', from: ['售價', '少賣'] }, { id: '杯數', op: 'sub', from: ['基本', '流失'] }, { id: '利潤', op: 'mul', from: ['每杯賺', '杯數'] },
] });
/** L ＝ (w × x + b − t)²: one neuron without an activation, and its squared error. */
const neuron = (w = 2, x = 3, b = -1, t = 4): GraphSpec => ({ nodes: [
  { id: 'w', value: w }, { id: 'x', value: x }, { id: 'b', value: b }, { id: 't', value: t },
  { id: 'wx', op: 'mul', from: ['w', 'x'] }, { id: 'z', op: 'add', from: ['wx', 'b'] }, { id: 'd', op: 'sub', from: ['z', 't'] }, { id: 'L', op: 'square', from: ['d'] },
] });
/** Four sigmoids one after another, from x ＝ 0. */
const chain: GraphSpec = { nodes: [{ id: 'x', value: 0 }, { id: 's1', op: 'sigmoid', from: ['x'] }, { id: 's2', op: 'sigmoid', from: ['s1'] }, { id: 's3', op: 'sigmoid', from: ['s2'] }, { id: 's4', op: 'sigmoid', from: ['s3'] }] };
/** y ＝ (a + b) × b, worked out by hand in the first exercise. */
const small: GraphSpec = { nodes: [{ id: 'a', value: 1 }, { id: 'b', value: 2 }, { id: 's', op: 'add', from: ['a', 'b'] }, { id: 'y', op: 'mul', from: ['s', 'b'] }] };

const CAFE: NamedGraph = { label: '咖啡店的利潤', graph: cafe(), places: { 成本: [0, 0], 售價: [0, 1], 少賣: [0, 2], 基本: [0, 3], 每杯賺: [1, 0.5], 流失: [1, 1.5], 杯數: [2, 2], 利潤: [3, 1] },
  input: { 售價: { min: 20, max: 100, step: 1 }, 成本: { min: 0, max: 50, step: 1 }, 少賣: { min: 0, max: 5, step: 0.5 }, 基本: { min: 100, max: 300, step: 10 } } };
const NEURON: NamedGraph = { label: '一個神經元的損失', graph: neuron(), places: { w: [0, 0], x: [0, 1], b: [0, 2], t: [0, 3], wx: [1, 0.5], z: [2, 1], d: [3, 1.5], L: [4, 1.5] },
  input: { w: { min: -3, max: 3, step: 0.5 }, x: { min: -3, max: 3, step: 0.5 }, b: { min: -3, max: 3, step: 0.5 }, t: { min: -5, max: 5, step: 0.5 } } };
const CHAIN: NamedGraph = { label: '四個 sigmoid 排成一串', graph: chain, places: { x: [0, 0], s1: [1, 0], s2: [2, 0], s3: [3, 0], s4: [4, 0] }, input: { x: { min: -6, max: 6, step: 0.5 } } };

export const DL04: LessonContent = {
  lessonId: 'DL04',
  motivation: '咖啡店一杯賣 50 元，老闆想漲價一元。每杯多賺一元，聽起來不錯；可是貴了，客人會變少，每一杯原本賺的錢也跟著不見。一來一往，利潤到底是多還是少？老闆其實在問：利潤對售價的斜率是多少。神經網路也在問同一個問題，只是把利潤換成損失，把售價換成幾百萬個權重。本課把一條算式拆成一個一個小步驟，畫成一張圖，再沿著線把斜率傳回去。學會這件事，再大的網路也只是更大的一張圖。',
  sections: [
    {
      id: 'dl04-graph', title: '把算式拆成小步驟',
      blocks: [
        { type: 'p', text: '一杯咖啡的成本是 20 元。如果不用錢，一天會有 200 個人來拿；售價每多一元，就少 2 個人。利潤寫成一條算式是（售價 − 成本）×（200 − 售價 × 2）。一口氣看很難看出漲價的後果，所以拆開來，每一步只做一次運算：' },
        { type: 'table', head: ['節點', '怎麼算', '售價 50 元時'], rows: [['每杯賺', '售價 − 成本', '30'], ['流失', '售價 × 少賣', '100'], ['杯數', '基本 − 流失', '100'], ['利潤', '每杯賺 × 杯數', '3,000']] },
        { type: 'p', text: '每個數字畫成一個節點，「用到誰」畫成一條線，就是計算圖（computational graph）。線只往一個方向走，不會繞回來，所以一定排得出先後順序：算某個節點之前，它用到的節點都已經算好了。從輸入一路算到最後一個節點，叫前向傳播（forward pass），和 DL01 的做法完全一樣。' },
        { type: 'example', id: 'dl04-x-cafe' },
        { type: 'p', text: '拖動售價，看哪些節點跟著變、哪些不動。售價有兩條線往外走，一條到「每杯賺」，一條到「流失」。這就是老闆為難的原因：漲價同時做了兩件事。' },
      ],
    },
    {
      id: 'dl04-chain', title: '局部梯度與連鎖律',
      blocks: [
        { type: 'p', text: '每一條線都可以單獨問一個小問題：左邊的節點增加一點點，右邊的節點跟著增加幾倍？這個倍數叫局部梯度（local gradient）。它只和這一步的運算有關，完全不用管整張圖長什麼樣子：' },
        { type: 'table', head: ['運算', '對第一個數字的局部梯度', '對第二個數字的局部梯度'], rows: [
          ['a + b', '1', '1'], ['a − b', '1', '−1'], ['a × b', 'b（另一個數字）', 'a（另一個數字）'], ['a 的平方', '2 × a', '—'], ['sigmoid(a)', 's × (1 − s)，s 是算出來的值', '—'], ['ReLU(a)', 'a 大於 0 是 1，小於 0 是 0', '—'],
        ] },
        { type: 'p', text: '從成本走到利潤只有一條路。成本多一元，每杯就少賺一元，局部梯度是 −1；每杯賺多一元，一天有 100 杯，利潤就多 100 元，局部梯度是 100。兩個倍數接在一起就相乘：（−1）× 100 ＝ −100。成本漲一元，一天少賺 100 元。' },
        { type: 'p', text: '沿著一條路把局部梯度全部乘起來，就是連鎖律（chain rule）。像齒輪：第一個轉一圈帶動第二個轉 3 圈，第二個轉一圈帶動第三個轉 2 圈，第一個轉一圈，第三個就轉 6 圈。' },
        { type: 'p', text: '路愈長，乘的次數愈多。下面的圖選「四個 sigmoid 排成一串」，從 x ＝ 0 出發，按「走到底」：' },
        { type: 'example', id: 'dl04-x-back' },
        { type: 'table', head: ['走到哪裡', 's4', 's3', 's2', 's1', 'x'], rows: [['s4 對它的梯度', '1', '0.2253', '0.0512', '0.012', '0.003']] },
        { type: 'p', text: 'sigmoid 的局部梯度最大只有 0.25，每過一個就至少縮成四分之一。走完四個，x 動一下，s4 只動 0.003 倍。DL02 看過斜率穿過十層之後幾乎不見，原因就在這裡；DL07 會想辦法救它。' },
      ],
    },
    {
      id: 'dl04-paths', title: '兩條路，就要相加',
      blocks: [
        { type: 'p', text: '回到老闆的問題。把上面的圖換成「咖啡店的利潤」，按「重來」，再一條線一條線往回走。做法固定：從最後一個節點開始，它對自己的梯度是 1；每走一條線，就把收到的梯度乘上那條線的局部梯度，送給左邊的節點。' },
        { type: 'table', head: ['售價經過哪裡', '沿路相乘', '意思'], rows: [['每杯賺', '100 × 1 ＝ 100', '100 杯各多賺一元'], ['流失、杯數', '30 × (−1) × 2 ＝ −60', '少賣 2 杯，每杯原本賺 30 元'], ['兩條路加起來', '100 + (−60) ＝ 40', '漲一元，利潤大約多 40 元']] },
        { type: 'p', text: '一個節點被用到幾次，就會收到幾份梯度，全部加起來才是答案。少加一份，老闆就會以為漲價一定多賺 100 元，或以為漲價一定賠 60 元。寫程式時最常見的錯，就是後到的那一份把先到的蓋掉，而不是加上去。' },
        { type: 'p', text: '把售價拖到 60 元，梯度剛好變成 0：多賺的和少賣的互相抵銷，利潤 3,200 元，是最高的地方。再往上拖到 70 元，梯度變成 −40，再漲就會開始虧。這和 DL03 的碗是同一件事，只是這次在找山頂。' },
        { type: 'callout', tone: 'note', title: '為什麼說「大約」多 40 元？', text: '真的漲到 51 元，每杯賺 31 元，賣 98 杯，利潤是 3,038 元，只多了 38 元。梯度說的是「只動一點點」的倍數，走得愈遠，地形愈可能已經彎掉。這也是梯度下降一次只走一小步、走完要重新算梯度的原因。' },
      ],
    },
    {
      id: 'dl04-modes', title: '往回走，還是往前走？',
      blocks: [
        { type: 'p', text: '連鎖律只說要相乘、要相加，沒有規定從哪一頭開始。從最後一個節點往回走，叫反向模式；從某一個輸入往前走，叫前向模式。往前走的時候，每個節點記的是「它對那個輸入的梯度」。下面是一個神經元和它的平方誤差，兩種都走走看：' },
        { type: 'example', id: 'dl04-x-modes' },
        { type: 'table', head: ['', '前向模式', '反向模式'], rows: [['從哪裡開始', '一個輸入', '最後一個節點'], ['走一趟得到什麼', '所有節點對這一個輸入的梯度', '最後的節點對所有輸入的梯度'], ['這張圖要走幾趟', '4 趟（w、x、b、t 各一趟）', '1 趟'], ['適合', '輸入少、輸出多', '輸入多、輸出少']] },
        { type: 'p', text: '兩種走法的答案完全相同：L 對 w 是 6，對 b 是 2。差別只在要走幾趟。訓練神經網路時，輸入是所有的權重，可能有幾百萬個，輸出只有一個損失。反向模式走一趟就全部拿到，前向模式要走幾百萬趟。所以訓練一律往回走，這個做法用在神經網路上，就叫反向傳播，是下一課的主題。' },
        { type: 'callout', tone: 'warning', title: '往回走的代價是記憶體', text: '乘法的局部梯度是「另一個數字」，sigmoid 的局部梯度要用它自己的值。往回走的時候需要這些數字，所以前向傳播算過的值都要先留著。同一個網路，訓練需要的記憶體比只拿來預測多得多，原因就在這裡。' },
      ],
    },
    {
      id: 'dl04-check', title: '怎麼知道自己沒算錯？',
      blocks: [
        { type: 'p', text: '有一個笨方法，不用懂連鎖律也能量出梯度：把輸入往右移一點點 h，算一次答案；往左移 h，再算一次；相減，除以 2h。這叫中央差分。它只需要會算前向傳播，所以很適合拿來檢查往回走的程式。' },
        { type: 'example', id: 'dl04-x-check' },
        { type: 'table', head: ['h', '四個 sigmoid 的差分', '和計算圖的 0.003008 相差'], rows: [['0.5', '0.002944', '0.000064'], ['0.1', '0.003006', '0.000003'], ['0.01', '0.003008', '不到 0.000001']] },
        { type: 'p', text: 'h 愈小愈接近。但也不能無限小：兩個答案幾乎一樣時，相減剩下的幾乎都是捨入誤差。實務上常用 0.0001 到 0.00001。' },
        { type: 'p', text: '那為什麼不乾脆都用差分？因為每個輸入都要把整張圖重算兩次。4 個輸入是 8 次，一百萬個權重就是兩百萬次，只為了走一步。所以差分用來檢查，真正訓練時用反向模式。' },
        { type: 'callout', tone: 'note', title: '套件幫你做了什麼？', text: 'PyTorch 這類套件會在你寫前向傳播的時候，悄悄記下每一步運算和需要的數字，也就是這張圖。呼叫 `loss.backward()`，它就從損失往回走一趟，把梯度放在每個權重上。每種運算只要有人寫好局部梯度，怎麼組合都能自動求導，這就叫自動微分。DL08 會實際操作。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl04-q-local', prompt: '節點 c ＝ a × b，現在 a ＝ 4、b ＝ −3。c 對 a 的局部梯度是多少？',
      options: ['4', '1', '−3', '−12'],
      answer: 2, explanation: '乘法的局部梯度是「另一個數字」。a 增加 1，c 就增加 b，也就是 −3。−12 是 c 的值，不是斜率。',
    },
    {
      id: 'dl04-q-chain', prompt: 'x 到 y 的局部梯度是 3，y 到 z 的局部梯度是 −2，中間沒有別條路。z 對 x 的梯度是多少？',
      options: ['−6', '1', '5', '−1.5'],
      answer: 0, explanation: '同一條路上的倍數要相乘：3 × (−2) ＝ −6。x 多 1，y 多 3；y 多 3，z 就少 6。1 是相加的結果，相加用在「不同的路」。',
    },
    {
      id: 'dl04-q-paths', prompt: '某個權重經過兩條路影響損失，沿路相乘的結果分別是 0.8 和 −0.5。損失對它的梯度是多少？',
      options: ['−0.4', '0.8，取比較大的那一條', '−0.5，取最後算到的那一條', '0.3'],
      answer: 3, explanation: '路上相乘，路和路之間相加：0.8 + (−0.5) ＝ 0.3。只留最後算到的那一條，是程式把先到的梯度蓋掉的典型錯誤。',
    },
    {
      id: 'dl04-q-mode', prompt: '模型有 200 萬個權重，輸出一個損失。要得到所有權重的梯度，哪個說法正確？',
      options: ['前向模式走一趟就夠', '反向模式走一趟就夠', '兩種模式都要走 200 萬趟', '反向模式算得快，但答案只是近似'],
      answer: 1, explanation: '反向模式一趟得到一個輸出對所有輸入的梯度。前向模式一趟只得到一個輸入的。兩者都是照連鎖律算，答案相同，不是近似。',
    },
    {
      id: 'dl04-q-memory', prompt: '為什麼訓練時需要的記憶體，比只拿同一個模型來預測多？',
      options: ['訓練時的權重比較多', '往回走要用到前向傳播算出來的數字，所以得先留著', '反向模式會把圖複製很多份', '訓練資料必須全部放進記憶體'],
      answer: 1, explanation: '乘法、sigmoid 這些運算的局部梯度，都要用到前向時的值。只做預測時，算完一層就可以把上一層丟掉。權重的數量在兩種情況下是一樣的。',
    },
    {
      id: 'dl04-q-check', prompt: '寫好往回走的程式後，用差分檢查。下面哪種結果最可能表示程式有錯？',
      options: ['差分是 1.000002，程式是 1.000000', '差分是 0，程式也是 0', '差分是 0.5000，程式是 0.2500', 'h 換成 0.01 後，兩者差得比 0.0001 時多一點'],
      answer: 2, explanation: '差了整整一倍，可能少加了一條路或漏乘一個局部梯度。差在小數第六位是差分本身的誤差，h 變大時誤差變大也很正常。',
    },
    {
      id: 'dl04-q-zero', prompt: '咖啡店的售價拖到 60 元時，利潤對售價的梯度是 0。這表示什麼？',
      options: ['售價不影響利潤', '利潤是 0', '圖上有一條線斷掉了', '多賺的和少賣的剛好抵銷，動一點點售價，利潤幾乎不變'],
      answer: 3, explanation: '兩條路各是 80 和 −80，加起來是 0。售價當然還是有影響，只是在這一點附近是平的：再貴或再便宜一點，利潤都會低一些，所以這裡是最高點。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      { type: 'graph', id: 'dl04-x-cafe', title: '咖啡店的利潤，一步一步算', views: ['values'], graphs: [CAFE], description: '拖動四個輸入，看每個節點的值和每條線的局部梯度怎麼變。' },
      { type: 'graph', id: 'dl04-x-back', title: '從最後一個節點往回走', views: ['backward'], graphs: [CHAIN, CAFE], description: '一次走一條線。粗體的數字是目前收到的梯度；有兩條路的節點會收到兩份，加起來。' },
      { type: 'graph', id: 'dl04-x-modes', title: '同一張圖，兩個方向', views: ['forward', 'backward'], graphs: [NEURON, CAFE], description: '「往前傳」先選一個輸入，一趟得到它的梯度；「往回傳」一趟得到全部。比較兩邊的答案。' },
      { type: 'graph', id: 'dl04-x-check', title: '用差分檢查每一個梯度', views: ['check'], graphs: [CHAIN, NEURON, CAFE], description: '換不同的 h，看差分和計算圖的梯度差多少。' },
    ],
    exercises: [
      {
        id: 'dl04-m-hand', kind: 'table', title: '練習一：手算一張小圖',
        statement: 'y ＝（a + b）× b，a ＝ 1、b ＝ 2。先令 s ＝ a + b，再算 y ＝ s × b。在紙上畫出計算圖，注意 b 用了兩次。',
        blanks: [
          { id: 'y', label: 'y 的值', query: { of: 'graph-value', graph: small, node: 'y' }, answer: 6 },
          { id: 's', label: 'y 對 s 的梯度', query: { of: 'graph-slope', graph: small, node: 's' }, answer: 2 },
          { id: 'a', label: 'y 對 a 的梯度', query: { of: 'graph-slope', graph: small, node: 'a' }, answer: 2 },
          { id: 'b', label: 'y 對 b 的梯度', query: { of: 'graph-slope', graph: small, node: 'b' }, answer: 5 },
        ],
        hints: ['s × b 對 s 的局部梯度是 b，對 b 的局部梯度是 s。', 'b 有兩條路：直接到 y，以及經過 s 再到 y。'],
        explanation: 's ＝ 3，y ＝ 6。y 對 s 是 b ＝ 2；a 經過 s，2 × 1 ＝ 2。b 直接到 y 的那條路是 s ＝ 3，經過 s 的那條路是 2 × 1 ＝ 2，加起來是 5。',
        mistakes: [
          { answer: { y: '6', s: '2', a: '2', b: '3' }, why: '只算了 b 直接到 y 的那條路，漏掉經過 s 的 2。' },
          { answer: { y: '6', s: '2', a: '2', b: '6' }, why: '兩條路要相加，不是相乘：3 + 2，不是 3 × 2。' },
        ],
      },
      {
        id: 'dl04-m-price', kind: 'table', title: '練習二：現在該漲價還是降價？',
        statement: '用「從最後一個節點往回走」，圖選「咖啡店的利潤」。把售價改成下面的數字，按「走到底」，讀出利潤對它的梯度。',
        blanks: [
          { id: 'p40', label: '售價 40 元：利潤對售價的梯度', query: { of: 'graph-slope', graph: cafe(40), node: '售價' }, answer: 80 },
          { id: 'p70', label: '售價 70 元：利潤對售價的梯度', query: { of: 'graph-slope', graph: cafe(70), node: '售價' }, answer: -40 },
          { id: 'c70', label: '售價 70 元：利潤對成本的梯度', query: { of: 'graph-slope', graph: cafe(70), node: '成本' }, answer: -60 },
        ],
        hints: ['改售價之後會回到第 0 步，要再按一次「走到底」。', '表格「每個輸入的梯度」裡，一個輸入一列。'],
        explanation: '40 元時賣 120 杯，每杯賺 20 元：120 − 20 × 2 ＝ 80，漲價會多賺。70 元時賣 60 杯，每杯賺 50 元：60 − 50 × 2 ＝ −40，該降價。成本只影響每杯賺多少，一天 60 杯，所以是 −60。',
        mistakes: [
          { answer: { p40: '120', p70: '60', c70: '-60' }, why: '只算了「每杯多賺一元」那條路，沒有加上少賣的損失。' },
          { answer: { p40: '80', p70: '40', c70: '60' }, why: '正負號掉了。負的梯度表示售價或成本增加時，利潤會變少。' },
        ],
      },
      {
        id: 'dl04-m-neuron', kind: 'table', title: '練習三：一個神經元的四個梯度',
        statement: '用「同一張圖，兩個方向」，把輸入改成 w ＝ 1、x ＝ −2、b ＝ 3、t ＝ 0。先用手算，再用圖檢查。',
        blanks: [
          { id: 'd', label: 'L 對 d 的梯度', query: { of: 'graph-slope', graph: neuron(1, -2, 3, 0), node: 'd' }, answer: 2 },
          { id: 'w', label: 'L 對 w 的梯度', query: { of: 'graph-slope', graph: neuron(1, -2, 3, 0), node: 'w' }, answer: -4 },
          { id: 'b', label: 'L 對 b 的梯度', query: { of: 'graph-slope', graph: neuron(1, -2, 3, 0), node: 'b' }, answer: 2 },
          { id: 't', label: 'L 對 t 的梯度', query: { of: 'graph-slope', graph: neuron(1, -2, 3, 0), node: 't' }, answer: -2 },
        ],
        hints: ['先算前向：wx ＝ −2，z ＝ 1，d ＝ 1，L ＝ 1。', '減法對第二個數字的局部梯度是 −1。'],
        explanation: 'd ＝ 1，平方的局部梯度是 2 × 1 ＝ 2。加法和減法把它原封不動送到 wx 和 b，到 t 要乘 −1。w 再乘上另一個數字 x ＝ −2，得到 −4。',
        mistakes: [
          { answer: { d: '2', w: '2', b: '2', t: '-2' }, why: 'w 那條線經過乘法，還要乘上 x ＝ −2。' },
          { answer: { d: '2', w: '-4', b: '2', t: '2' }, why: 'd ＝ z − t，對 t 的局部梯度是 −1，正負號要反過來。' },
        ],
      },
      {
        id: 'dl04-m-chain', kind: 'table', title: '練習四：sigmoid 離 0 愈遠',
        statement: '用「從最後一個節點往回走」，圖選「四個 sigmoid 排成一串」。讀出 x 改變之後的梯度。（誤差 0.0002 以內都算對。）',
        blanks: [
          { id: 'x4', label: 'x ＝ 4：s4 對 x 的梯度', query: { of: 'graph-slope', graph: { nodes: [{ id: 'x', value: 4 }, ...chain.nodes.slice(1)] }, node: 'x' }, answer: 0.0002, tolerance: 0.0002 },
          { id: 's1', label: 'x ＝ 4：s4 對 s1 的梯度', query: { of: 'graph-slope', graph: { nodes: [{ id: 'x', value: 4 }, ...chain.nodes.slice(1)] }, node: 's1' }, answer: 0.0098, tolerance: 0.0002 },
          { id: 'local', label: 'x ＝ 4：從 x 到 s1 的局部梯度', query: { of: 'graph-local', graph: { nodes: [{ id: 'x', value: 4 }, ...chain.nodes.slice(1)] }, from: 'x', to: 's1' }, answer: 0.0177, tolerance: 0.0002 },
        ],
        hints: ['局部梯度寫在「走過的線」最後一步裡。', '0.0177 × 0.0098 大約是多少？'],
        explanation: 'x ＝ 4 已經在 sigmoid 很平的地方，第一個局部梯度只剩 0.0177，是 x ＝ 0 時的十四分之一。後面再乘三個不到 0.25 的數字，整條路幾乎是 0。只要路上有一個很小的倍數，整條路就跟著變小。',
        mistakes: [
          { answer: { x4: '0.003', s1: '0.012', local: '0.25' }, why: '這是 x ＝ 0 的答案，x 還沒有改成 4。' },
          { answer: { x4: '0.0275', s1: '0.0098', local: '0.0177' }, why: '同一條路要相乘：0.0177 × 0.0098，不是相加。' },
        ],
      },
      {
        id: 'dl04-m-modes', kind: 'classify', title: '練習五：哪一個方向比較省？',
        statement: '下面每個情況，要得到題目說的全部梯度，哪一種走法需要的趟數比較少？',
        categories: ['前向模式', '反向模式', '兩種一樣'],
        items: [
          { id: 'dl04-c-train', text: '1 個損失，對 50 萬個權重的梯度', answer: 1, why: '輸出只有一個，往回走一趟就拿到全部。' },
          { id: 'dl04-c-knob', text: '1 個旋鈕的角度，影響 300 個感測器的讀數；要每個讀數對旋鈕的梯度', answer: 0, why: '輸入只有一個，往前走一趟，300 個讀數的梯度都有了。' },
          { id: 'dl04-c-one', text: '1 個輸入經過五個步驟，變成 1 個輸出', answer: 2, why: '兩種都走一趟。' },
          { id: 'dl04-c-cafe', text: '利潤對售價、成本、少賣、基本四個數字的梯度', answer: 1, why: '四個輸入、一個輸出：往回一趟，往前要四趟。' },
          { id: 'dl04-c-two', text: '3 個輸入、3 個輸出，要全部九個梯度', answer: 2, why: '往前每個輸入一趟，往回每個輸出一趟，都是三趟。' },
        ],
        hints: ['前向模式的趟數等於輸入的數量。', '反向模式的趟數等於輸出的數量。'],
        explanation: '數一數輸入和輸出哪一邊比較少，就從那一邊開始走。神經網路的訓練永遠是一大堆輸入、一個損失，所以用反向模式。',
        mistakes: [
          { answer: { 'dl04-c-train': '1', 'dl04-c-knob': '1', 'dl04-c-one': '1', 'dl04-c-cafe': '1', 'dl04-c-two': '1' }, why: '反向模式不是永遠比較省，要看輸入和輸出誰比較少。' },
          { answer: { 'dl04-c-train': '0', 'dl04-c-knob': '1', 'dl04-c-one': '2', 'dl04-c-cafe': '0', 'dl04-c-two': '2' }, why: '方向記反了：前向模式一趟處理一個輸入，反向模式一趟處理一個輸出。' },
        ],
      },
    ],
  },
};
