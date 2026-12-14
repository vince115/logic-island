import type { LessonContent } from '../schema';
import type { SurfaceSpec } from '@/lib/ml/surface';

/**
 * DL03 梯度下降. A simulation lesson on the loss-surface explorer (ENG-DL1), without Python. ML05 let gradient descent find
 * a line; this lesson asks why a learning rate converges, swings or diverges, where descent gets stuck, and what a batch
 * changes. The made-up story is a probe that looks for the deepest place of a harbour, and a ferry whose crossing takes
 * longer against the wind. Every number in the prose is src/lib/ml/surface.ts's (tests/dl03-facts.test.ts recomputes them).
 */
/** (w − 3)². */
const bowl: SurfaceSpec = { axes: [{ name: 'w', min: -2, max: 8 }], terms: [{ c: 1, i: 2 }, { c: -6, i: 1 }, { c: 9, i: 0 }] };
/** w⁴ − 2w² + 0.4w + 2: a deep valley on the left, a shallow one on the right. */
const wells: SurfaceSpec = { axes: [{ name: 'w', min: -1.8, max: 1.8 }], terms: [{ c: 1, i: 4 }, { c: -2, i: 2 }, { c: 0.4, i: 1 }, { c: 2, i: 0 }] };
/** 0.5a² + 5b²: ten times as steep along b. */
const valley: SurfaceSpec = { axes: [{ name: 'a', min: -6, max: 6 }, { name: 'b', min: -3, max: 3 }], terms: [{ c: 0.5, i: 2 }, { c: 5, i: 0, j: 2 }] };
/** a² − b² + b⁴ ÷ 8 + 2: flat at the origin, lowest at b = ±2. */
const saddle: SurfaceSpec = { axes: [{ name: 'a', min: -2.5, max: 2.5 }, { name: 'b', min: -2.5, max: 2.5 }], terms: [{ c: 1, i: 2 }, { c: -1, i: 0, j: 2 }, { c: 0.125, i: 0, j: 4 }, { c: 2, i: 0 }] };
const small = { epochs: 10, seed: 1 };

export const DL03: LessonContent = {
  lessonId: 'DL03',
  motivation: '港務局放下一台小探測器，要它找出港灣最深的地方。水很濁，它看不到遠方，只量得到腳下的斜率。第一次它每步跨太小，電池用完還在半路；第二次跨太大，在兩邊岩壁之間彈來彈去；第三次終於停住了，量出來卻只是旁邊的小坑。訓練神經網路遇到的就是同一件事：把海底換成損失，把位置換成權重。本課用看得見的地形，弄清楚學習率怎麼決定成敗、什麼地方會讓它停錯，以及每一步該看多少資料。',
  sections: [
    {
      id: 'dl03-slope', title: '斜率告訴你往哪走，也告訴你跨多大',
      blocks: [
        { type: 'p', text: 'DL02 的損失函數把「錯得多嚴重」變成一個數字。把損失當成高度、權重當成位置，畫出來的地形叫損失曲面。先看只有一個權重的情況，損失是（w − 3）的平方，最低點在 w ＝ 3。' },
        { type: 'p', text: '站在 w ＝ 0，損失是 9，斜率是 −6。負的斜率表示 w 變大，損失會變小，所以要往右走。梯度下降（gradient descent）的規則只有一行：新的 w ＝ 舊的 w − 學習率 × 斜率。減號讓它永遠往下坡走，不管斜率是正是負。學習率 0.1 的前三步是：' },
        { type: 'table', head: ['步', '現在的 w', '斜率', '算式', '新的 w', '新的損失'], rows: [
          ['1', '0', '−6', '0 − 0.1 × (−6)', '0.6', '5.76'],
          ['2', '0.6', '−4.8', '0.6 − 0.1 × (−4.8)', '1.08', '3.6864'],
          ['3', '1.08', '−3.84', '1.08 − 0.1 × (−3.84)', '1.464', '2.3593'],
        ] },
        { type: 'p', text: '學習率一直是 0.1，步伐卻從 0.6 縮到 0.48、0.384。愈靠近谷底愈平，斜率愈小，步伐就自動變小。到了 w ＝ 3，斜率是 0，它就停了。拖動 w，看切線和下一步：' },
        { type: 'example', id: 'dl03-x-slope' },
        { type: 'p', text: '權重有兩個、一百萬個也一樣。每個權重各有一個斜率，合起來叫梯度（gradient）。梯度指向損失上升最快的方向，所以所有權重同時往它的反方向走一步。' },
      ],
    },
    {
      id: 'dl03-rate', title: '學習率：收斂、震盪與發散',
      blocks: [
        { type: 'p', text: '同一個碗、同一個起點 w ＝ 0，換六種學習率各走 40 步。先猜猜看哪一個最快，再看圖和表格：' },
        { type: 'example', id: 'dl03-x-rates' },
        { type: 'table', head: ['學習率', '每一步，離谷底的距離變成幾倍', '40 步後的 w', '結果'], rows: [
          ['0.01', '0.98', '1.6629', '還在路上：方向對，太慢'],
          ['0.1', '0.8', '2.9996', '收斂'],
          ['0.5', '0', '3', '收斂：一步就到'],
          ['0.9', '−0.8', '2.9996', '收斂：每步都跨到對面，但愈來愈近'],
          ['1', '−1', '0', '震盪：在 0 和 6 之間來回，永遠不靠近'],
          ['1.1', '−1.2', '超過 3,000', '發散：愈跨愈遠'],
        ] },
        { type: 'p', text: '中間那一欄是關鍵。這個碗的斜率是 2 ×（w − 3），走一步之後，離谷底的距離剛好變成原來的（1 − 2 × 學習率）倍。倍數在 −1 到 1 之間，距離就會縮小；負的表示跨到對面；超過範圍，每一步都離得更遠。所以「太大」不是一種感覺，而是一條界線：對這個碗來說是 1。' },
        { type: 'p', text: '界線在哪裡，看地形有多彎。下面的長谷有兩個權重，b 方向的彎曲是 a 方向的十倍。從 a ＝ 5、b ＝ 2 出發：' },
        { type: 'example', id: 'dl03-x-valley' },
        { type: 'table', head: ['學習率', '40 步後的 a', '40 步後的 b', '發生什麼事'], rows: [
          ['0.05', '0.6426', '幾乎是 0', 'b 早就到了，a 還在慢慢走'], ['0.2', '0.0007', '2', 'b 在 2 和 −2 之間跳，損失停在 20'], ['0.21', '0.0004', '90.5185', 'b 發散，損失超過 40,000'],
        ] },
        { type: 'p', text: '最陡的方向決定學習率的上限，最平的方向決定要走多久。兩個方向差愈多，愈難找到一個大家都合適的學習率。ML04 和 ML05 把資料標準化，就是為了讓每個方向差不多彎；DL11 的 Momentum 和 Adam 則是從走路的方法下手。' },
        { type: 'callout', tone: 'note', title: '真的網路怎麼選學習率', text: '損失曲面的彎曲沒辦法事先知道，所以用試的：從 0.1、0.01、0.001 這樣每次差十倍開始，畫出損失隨步數的變化。損失一路往上或變成 NaN，就縮小十倍；幾乎不動，就放大。訓練到後面再把學習率慢慢調小，也是常見的做法。' },
      ],
    },
    {
      id: 'dl03-traps', title: '會停錯的地方：局部最小與鞍點',
      blocks: [
        { type: 'p', text: '梯度下降在斜率是 0 的地方停下來，可是平的地方不一定最低。下面有兩種地形，先選「兩個谷」，學習率留在 0.1：' },
        { type: 'example', id: 'dl03-x-traps' },
        { type: 'table', head: ['起點', '走 50 步後的 w', '損失', '停在哪裡'], rows: [
          ['w ＝ 0.1', '−1.0467', '0.5905', '左邊的深谷：全域最小'], ['w ＝ 0.15', '0.9456', '1.3894', '右邊的淺谷：局部最小'], ['w ＝ 1.5', '0.9456', '1.3894', '右邊的淺谷：局部最小'],
        ] },
        { type: 'p', text: '起點只差 0.05，結果落在不同的谷。兩個谷中間的山頂在 0.101，站在山頂左邊就往左滑，右邊就往右滑。附近最低、整體卻不是最低的地方，叫局部最小（local minimum）。探測器自己分不出來，因為兩個谷底的斜率都是 0。' },
        { type: 'p', text: '把學習率換成 0.2，再從 1.5 出發：第一步就跨過山頂，最後落在深谷。看起來是大步的功勞，可是從 −1.6 出發，同樣的 0.2 會從深谷那一邊跨進淺谷。大步可以離開一個谷，至於會掉進哪裡，要看運氣。' },
        { type: 'p', text: '再選「馬鞍」。原點沿著 a 是谷底，沿著 b 卻是山頂，這種地方叫鞍點（saddle point）。從 a ＝ 2、b ＝ 0 出發，會一路走到原點停住，損失是 2。把起點的 b 改成 0.05，情況就不同了：' },
        { type: 'table', head: ['走了幾步', 'b ＝ 0 的損失', 'b ＝ 0.05 的損失'], rows: [['10', '2.0461', '1.9531'], ['20', '2.0005', '0.4501'], ['30', '2', '0.0001']] },
        { type: 'p', text: '前十步兩條路幾乎一樣，像是卡住了。接著 b 的小小偏移愈滾愈大，損失突然往下掉。訓練曲線平了一陣子又往下降，常常就是經過鞍點附近的平緩地帶。' },
        { type: 'callout', tone: 'note', title: '權重很多的時候，哪一種比較常見？', text: '要成為局部最小，每一個方向都得往上彎；只要有一個方向往下，就是鞍點。權重有幾百萬個，全部剛好往上的機會很小，所以大型網路裡，鞍點和平緩地帶通常比很差的局部最小更常遇到。好在鞍點不穩定，只要有一點點偏移就會滑下去，下一節就會看到偏移從哪裡來。' },
      ],
    },
    {
      id: 'dl03-batch', title: '一步要看多少資料？',
      blocks: [
        { type: 'p', text: '前面的地形都是畫好的。真的訓練時，損失是所有資料的平均，每算一次斜率就要把資料看過一遍。一百萬張照片看完才走一步，太慢了。可以只抽一部分來估計斜率：' },
        { type: 'table', head: ['名稱', '一步看幾列', '好處', '壞處'], rows: [
          ['批次（batch）', '全部', '斜率準確，走得平穩', '每一步都很慢，資料太大時記憶體放不下'],
          ['隨機（stochastic，SGD）', '1 列', '更新很頻繁，一下子就靠近', '每一步都有偏差，一直抖動'],
          ['小批次（mini-batch）', '例如 32 或 64 列', '兩者之間，GPU 可以一次算完一批', '多一個要選的數字'],
        ] },
        { type: 'p', text: '全部資料看過一輪，叫一個 epoch。1,000 列、一批 64 列，一輪要更新 16 次，最後一批只有 40 列。每一輪開始前要把順序打亂，免得每批總是同一群資料。' },
        { type: 'p', text: '下面是 64 次渡輪過港的記錄：逆風比平常強幾級，以及過港花了幾分鐘。用一條直線預測時間，從斜率 0、截距 0 開始，三種批次大小都把資料看過 10 輪：' },
        { type: 'example', id: 'dl03-x-batches' },
        { type: 'table', head: ['學習率 0.05', '一共更新', '最後的 MSE', '最後一輪的最低與最高'], rows: [
          ['全部 64 列', '10 次', '85.7265', '只更新一次'], ['8 列', '80 次', '8.4742', '8.4738 到 8.5294'], ['1 列', '640 次', '9.0969', '8.4678 到 11.5318'],
        ] },
        { type: 'p', text: '最好的直線，MSE 是 8.4665。看過同樣多的資料，全部一起算的只走了 10 步，還差得遠；一次 8 列的走了 80 步，幾乎到了；一次 1 列的很早就靠近，之後一直在旁邊抖，沒有停下來。' },
        { type: 'p', text: '把學習率換成 0.2，全部一起算的也到了 8.4893，一次 1 列的卻抖得更厲害，最後一輪最高到 37.4335。批次愈小，斜率愈不準，學習率就要愈小。改了批次大小，通常要重新選學習率。' },
        { type: 'callout', tone: 'note', title: '抖動也有好處', text: '斜率的偏差會把權重推離鞍點，也可能推出很淺的局部最小，所以小批次不只是為了省時間。要注意的是，「SGD」這個詞在論文和套件裡常常也用來指小批次，例如 PyTorch 的 `torch.optim.SGD`，一批多少列由餵進去的資料決定。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl03-q-direction', prompt: '某個權重現在是 2，損失對它的斜率是 ＋4，學習率是 0.1。走一步之後，權重是多少？',
      options: ['2.4', '1.6', '6', '−2'],
      answer: 1, explanation: '2 − 0.1 × 4 ＝ 1.6。斜率是正的，表示權重變大，損失會變大，所以要往小的方向走。2.4 是忘了減號，會往上坡走。',
    },
    {
      id: 'dl03-q-small', prompt: '學習率固定不變。為什麼梯度下降愈靠近碗底，步伐愈小？',
      options: ['因為程式偷偷調小了學習率', '因為剩下的資料愈來愈少', '因為愈靠近碗底，斜率愈接近 0，而步伐是學習率乘斜率', '因為損失變成負的'],
      answer: 2, explanation: '步伐 ＝ 學習率 × 斜率。碗底是平的，斜率接近 0，步伐自然變小，不用任何人調整學習率。這也表示在平緩的地方，就算離谷底很遠，步伐也一樣很小。',
    },
    {
      id: 'dl03-q-curve', prompt: '訓練開始後，損失是 2.3、5.8、41、900、NaN。第一件該試的事是？',
      options: ['把學習率縮小，例如變成十分之一', '訓練更多輪，等它降下來', '增加更多層', '把學習率放大，快點衝過去'],
      answer: 0, explanation: '損失一路往上，最後大到電腦存不下，是典型的發散：每一步都跨過頭。再多走幾步只會更遠。先縮小學習率，如果還是一樣，再檢查資料有沒有縮放、有沒有缺值。',
    },
    {
      id: 'dl03-q-valley', prompt: '長谷的兩個方向，彎曲差了十倍。為什麼學習率 0.2 的時候，a 很順利，b 卻一直跳？',
      options: ['b 的起點比較小', 'a 和 b 用了不同的學習率', 'b 的損失已經是最小了', '同一個學習率，對比較彎的 b 來說步伐太大，剛好跨到對面一樣遠的地方'],
      answer: 3, explanation: 'b 的斜率是 10 × b，走一步變成 b − 0.2 × 10 × b ＝ −b，所以在 2 和 −2 之間來回。a 的斜率只有 a，每步縮成 0.8 倍。最陡的方向決定學習率的上限。',
    },
    {
      id: 'dl03-q-saddle', prompt: '訓練了很久，損失平了五百步，然後突然往下掉。最可能的解釋是？',
      options: ['模型剛離開局部最大', '權重經過鞍點附近的平緩地帶，接著找到往下的方向', '資料在中途換了一批新的', '學習率太大，所以發散了'],
      answer: 1, explanation: '鞍點附近的斜率很小，步伐也小，看起來像停住。只要有一點偏移往下彎的方向，就會愈滑愈快。發散時損失是往上走。這也提醒我們，損失平了不代表訓練結束。',
    },
    {
      id: 'dl03-q-updates', prompt: '有 10,000 列資料，一批 100 列，訓練 3 個 epoch。權重一共更新幾次？',
      options: ['3 次', '100 次', '300 次', '30,000 次'],
      answer: 2, explanation: '一輪有 10,000 ÷ 100 ＝ 100 批，每批更新一次，三輪就是 300 次。3 次是每輪只更新一次的批次梯度下降；30,000 次是一次看一列。',
    },
    {
      id: 'dl03-q-noise', prompt: '一次看 1 列資料的梯度下降，損失降到接近最低之後一直上下抖動。下面哪個做法最能讓它安定下來？',
      options: ['把學習率慢慢調小，或把批次加大', '把學習率加大，讓它跨過抖動', '不要打亂資料的順序', '換一個起點重新開始'],
      answer: 0, explanation: '抖動來自用一列估計的斜率不準，步伐愈大抖得愈厲害。學習率變小，每次的偏差影響就小；批次變大，斜率會更準。換起點或固定順序，斜率還是一樣不準。',
    },
  ],
  ml: {
    datasets: [
      {
        id: 'dl03-ferry', title: '64 次渡輪過港', note: '每一列是一班渡輪；',
        columns: [{ id: 'wind', label: '逆風比平常強', type: 'number', unit: '級', decimals: 1 }, { id: 'minutes', label: '過港時間', type: 'number', unit: '分鐘', decimals: 1 }],
        recipe: { seed: 5, count: 64, columns: { wind: { kind: 'uniform', min: -2, max: 2 }, minutes: { kind: 'linear', intercept: 25, terms: { wind: 6 }, noise: 3 } } },
      },
    ],
    explorers: [
      {
        type: 'surface', id: 'dl03-x-slope', title: '腳下的斜率，和下一步', views: ['slope'], rates: [0.1, 0.5],
        description: '拖動 w，看虛線的斜率、步伐的算式，再按「走這一步」。谷底的兩邊都試試看。', surfaces: [{ label: '碗', surface: bowl, start: [0] }],
      },
      {
        type: 'surface', id: 'dl03-x-rates', title: '六種學習率，同一個碗', views: ['rates', 'path'], rates: [0.1, 0.01, 0.5, 0.9, 1, 1.1],
        description: '比較六條損失曲線，再換到「一步一步走」，看 0.9、1 和 1.1 怎麼跨到對面。', surfaces: [{ label: '碗', surface: bowl, start: [0] }],
      },
      {
        type: 'surface', id: 'dl03-x-valley', title: '一個方向陡，一個方向平', views: ['path', 'rates'], rates: [0.05, 0.1, 0.19, 0.2, 0.21],
        description: '從上往下看的地圖。換學習率，看路線怎麼走，以及 a 和 b 誰先到、誰先失控。', surfaces: [{ label: '長谷', surface: valley, start: [5, 2] }],
      },
      {
        type: 'surface', id: 'dl03-x-traps', title: '兩個谷，和一個馬鞍', views: ['path'], rates: [0.1, 0.2, 0.01],
        description: '選一種地形，改起點，再按「走 10 步」「走 50 步」，看它停在哪裡、損失是多少。', surfaces: [{ label: '兩個谷', surface: wells, start: [1.5] }, { label: '馬鞍', surface: saddle, start: [2, 0] }],
      },
      {
        type: 'surface', id: 'dl03-x-batches', title: '一批 64 列、8 列或 1 列', views: ['batches', 'table'], rates: [], surfaces: [], dataset: 'dl03-ferry',
        description: '三種批次大小看過一樣多的資料。換學習率和打亂順序的種子，看誰先靠近、誰在抖動。', batches: { x: 'wind', y: 'minutes', sizes: [64, 8, 1], rates: [0.05, 0.2], ...small },
      },
    ],
    exercises: [
      {
        id: 'dl03-m-hand', kind: 'table', title: '練習一：手算兩步',
        statement: '損失是（w − 3）的平方，斜率是 2 ×（w − 3）。從 w ＝ 0 出發，學習率 0.2，用紙筆走兩步。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'one', label: '第一步之後的 w', query: { of: 'surface-step', surface: bowl, start: [0], rate: 0.2, steps: 1, what: 1 }, answer: 1.2, tolerance: 0.002 },
          { id: 'slope', label: '在那裡的斜率', query: { of: 'surface-at', surface: bowl, at: [1.2], what: 1 }, answer: -3.6, tolerance: 0.002 },
          { id: 'two', label: '第二步之後的 w', query: { of: 'surface-step', surface: bowl, start: [0], rate: 0.2, steps: 2, what: 1 }, answer: 1.92, tolerance: 0.002 },
          { id: 'loss', label: '第二步之後的損失', query: { of: 'surface-step', surface: bowl, start: [0], rate: 0.2, steps: 2, what: 'loss' }, answer: 1.1664, tolerance: 0.002 },
        ],
        hints: ['新的 w ＝ 舊的 w − 0.2 × 斜率。', '第二步的斜率要在新的位置重新算。'],
        explanation: '第一步：0 − 0.2 × (−6) ＝ 1.2。斜率變成 2 × (−1.8) ＝ −3.6。第二步：1.2 − 0.2 × (−3.6) ＝ 1.92。損失是 (−1.08) 的平方 ＝ 1.1664。',
        mistakes: [
          { answer: { one: '1.2', slope: '-3.6', two: '2.4', loss: '0.36' }, why: '第二步用了舊的斜率 −6，每一步都要重新量斜率。' },
          { answer: { one: '-1.2', slope: '-8.4', two: '-2.88', loss: '34.5744' }, why: '忘了減號，往上坡走了：損失比一開始的 9 還大。' },
        ],
      },
      {
        id: 'dl03-m-swing', kind: 'choice', title: '練習二：長谷裡的 0.2',
        statement: '用「一個方向陡，一個方向平」，從 a ＝ 5、b ＝ 2 出發，學習率 0.2，走 40 步。結果是哪一種？',
        query: { of: 'surface-outcome', surface: valley, start: [5, 2], rate: 0.2, steps: 40 }, options: ['收斂', '震盪', '發散', '還在路上'], answer: 1,
        hints: ['看最後幾步的表格裡，b 怎麼變化。', '發散的意思是損失比起點還高。起點的損失是 32.5。'],
        explanation: '震盪。a 已經接近 0，b 卻在 2 和 −2 之間來回，損失停在 20，比起點的 32.5 低，但不會再降。學習率小一點點，變成 0.19，b 就會慢慢縮小；大一點點，變成 0.21，就發散。',
        mistakes: [{ answer: { choice: '0' }, why: '只看了 a。b 還在 2 和 −2 之間跳，損失停在 20。' }, { answer: { choice: '2' }, why: '損失沒有超過起點的 32.5，b 也沒有愈跳愈遠；再大一點的 0.21 才會發散。' }],
      },
      {
        id: 'dl03-m-wells', kind: 'table', title: '練習三：落在哪一個谷？',
        statement: '用「兩個谷，和一個馬鞍」，地形選「兩個谷」。每一格都按「走 50 步」，讀出最後的損失。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'right', label: '起點 0.5，學習率 0.1', query: { of: 'surface-step', surface: wells, start: [0.5], rate: 0.1, steps: 50, what: 'loss' }, answer: 1.3894, tolerance: 0.002 },
          { id: 'left', label: '起點 −0.5，學習率 0.1', query: { of: 'surface-step', surface: wells, start: [-0.5], rate: 0.1, steps: 50, what: 'loss' }, answer: 0.5905, tolerance: 0.002 },
          { id: 'jump', label: '起點 1.5，學習率 0.2', query: { of: 'surface-step', surface: wells, start: [1.5], rate: 0.2, steps: 50, what: 'loss' }, answer: 0.5905, tolerance: 0.002 },
        ],
        hints: ['換學習率或起點，都會自動回到第 0 步。', '深谷在左邊，淺谷在右邊。'],
        explanation: '0.5 在山頂右邊，滑進淺谷；−0.5 在左邊，滑進深谷。從 1.5 用 0.2 的大步，第一步就跨到 −0.08，過了山頂，所以到了深谷。',
        mistakes: [
          { answer: { right: '0.9456', left: '-1.0467', jump: '-1.0467' }, why: '讀成最後的 w 了，題目問損失。' },
          { answer: { right: '1.3894', left: '0.5905', jump: '1.3894' }, why: '第三格的學習率沒有換成 0.2；用 0.1 會留在淺谷。' },
        ],
      },
      {
        id: 'dl03-m-saddle', kind: 'table', title: '練習四：從馬鞍滑下來',
        statement: '地形選「馬鞍」，學習率 0.1，起點 a ＝ 2。讀出下面的損失。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'stuck', label: '起點 b ＝ 0，走 50 步', query: { of: 'surface-step', surface: saddle, start: [2, 0], rate: 0.1, steps: 50, what: 'loss' }, answer: 2, tolerance: 0.002 },
          { id: 'ten', label: '起點 b ＝ −0.1，走 10 步', query: { of: 'surface-step', surface: saddle, start: [2, -0.1], rate: 0.1, steps: 10, what: 'loss' }, answer: 1.7043, tolerance: 0.002 },
          { id: 'fifty', label: '起點 b ＝ −0.1，走 50 步', query: { of: 'surface-step', surface: saddle, start: [2, -0.1], rate: 0.1, steps: 50, what: 'loss' }, answer: 0, tolerance: 0.002 },
        ],
        hints: ['先按「走 10 步」就能走 10 步；再按四次，就是 50 步。', 'b 是負的，會往哪一邊滑？損失會不會不同？'],
        explanation: 'b 剛好是 0 的時候，那個方向的斜率也是 0，永遠不會離開。偏一點點，不管往哪一邊，最後都滑到損失 0 的谷底，正的到 b ＝ 2，負的到 b ＝ −2。',
        mistakes: [
          { answer: { stuck: '0', ten: '1.7043', fifty: '0' }, why: 'b 剛好是 0 就不會滑下去，損失停在 2。' },
          { answer: { stuck: '2', ten: '2', fifty: '2' }, why: '起點的 b 沒有改成 −0.1。' },
        ],
      },
      {
        id: 'dl03-m-batch', kind: 'table', title: '練習五：更新幾次，到了哪裡',
        statement: '前三格用算的：2,000 列資料，訓練 5 個 epoch。後兩格用「一批 64 列、8 列或 1 列」，學習率選 0.2、種子維持 1，讀出最後的 MSE。（MSE 誤差 0.01 以內都算對。）',
        blanks: [
          { id: 'mini', label: '一批 64 列，一共更新幾次', query: { of: 'updates', rows: 2000, batch: 64, epochs: 5 }, answer: 160 },
          { id: 'full', label: '一批 2,000 列，一共更新幾次', query: { of: 'updates', rows: 2000, batch: 2000, epochs: 5 }, answer: 5 },
          { id: 'one', label: '一批 1 列，一共更新幾次', query: { of: 'updates', rows: 2000, batch: 1, epochs: 5 }, answer: 10000 },
          { id: 'end64', label: '渡輪資料，全部 64 列：最後的 MSE', query: { of: 'batch-end', dataset: 'dl03-ferry', x: 'wind', y: 'minutes', batches: { rate: 0.2, batch: 64, ...small }, what: 'loss' }, answer: 8.4893, tolerance: 0.01 },
          { id: 'end1', label: '渡輪資料，1 列：最後的 MSE', query: { of: 'batch-end', dataset: 'dl03-ferry', x: 'wind', y: 'minutes', batches: { rate: 0.2, batch: 1, ...small }, what: 'loss' }, answer: 14.4471, tolerance: 0.01 },
        ],
        hints: ['2,000 ÷ 64 ＝ 31.25。剩下的列也要算一批。', '後兩格要先把學習率從 0.05 換成 0.2。'],
        explanation: '一輪有 32 批（最後一批只有 16 列），五輪就是 160 次。學習率 0.2 對全部一起算的剛好，對一次 1 列的太大，所以最後還停在 14.4471，離最好的 8.4665 很遠。',
        mistakes: [
          { answer: { mini: '155', full: '5', one: '10000', end64: '8.4893', end1: '14.4471' }, why: '丟掉了最後一批：31 × 5 ＝ 155。剩下的 16 列也會更新一次。' },
          { answer: { mini: '160', full: '5', one: '10000', end64: '85.7265', end1: '9.0969' }, why: '後兩格的學習率還在 0.05。' },
        ],
      },
      {
        id: 'dl03-m-doctor', kind: 'classify', title: '練習六：看損失曲線，開處方',
        statement: '六位同學描述自己的訓練情形。最先該試的是哪一種？',
        categories: ['把學習率調小', '把學習率調大', '先別動學習率，原因在別處'],
        items: [
          { id: 'dl03-d-nan', text: '損失從 2 變成 60，再變成 9,000，然後是 NaN', answer: 0, why: '損失愈來愈大，每一步都跨過頭。' },
          { id: 'dl03-d-slow', text: '走了一萬步，損失很平滑地從 2.30 降到 2.29', answer: 1, why: '方向對，只是步伐太小。' },
          { id: 'dl03-d-swing', text: '一次看全部資料，損失還是在 5 和 7 之間規律地來回', answer: 0, why: '看的是全部資料，抖動不是抽樣造成的，是在谷的兩邊來回跨。' },
          { id: 'dl03-d-test', text: '訓練損失降到很低，驗證損失卻愈來愈高', answer: 2, why: '這是 ML06 講過的過擬合，走得到谷底，只是谷底不適合新資料。' },
          { id: 'dl03-d-late', text: '小批次訓練，損失降到很低之後一直小幅抖動，想再低一點', answer: 0, why: '步伐相對於剩下的距離太大了，訓練後期把學習率調小很常見。' },
          { id: 'dl03-d-label', text: '損失停在 ln 10（約 2.303）完全不動，後來發現每張圖片的標籤都錯位了一列', answer: 2, why: '標籤和圖片對不上，學不到任何關係。要先修資料。2.303 正是十類各猜一成的交叉熵。' },
        ],
        hints: ['先看方向：損失整體往上、往下，還是來回？', '有兩位同學的問題，用什麼學習率都解決不了。'],
        explanation: '往上衝或規律來回，調小；平滑但很慢，調大；後期抖動，調小。訓練和驗證走向相反、資料本身有錯，都不是學習率的問題。DL22 會有更完整的檢查順序。',
        mistakes: [
          { answer: { 'dl03-d-nan': '1', 'dl03-d-slow': '1', 'dl03-d-swing': '1', 'dl03-d-test': '2', 'dl03-d-late': '0', 'dl03-d-label': '2' }, why: '損失往上衝或在兩邊來回，都是步伐太大，要調小。' },
          { answer: { 'dl03-d-nan': '0', 'dl03-d-slow': '1', 'dl03-d-swing': '0', 'dl03-d-test': '1', 'dl03-d-late': '0', 'dl03-d-label': '1' }, why: '過擬合和標籤錯位，換學習率都不會好。' },
        ],
      },
    ],
  },
};
