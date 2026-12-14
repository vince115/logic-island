import type { LessonContent } from '../schema';
import type { DiffusionExplorer } from '@/lib/ml/generate';
import { ISLANDS } from './GEN05';

/**
 * GEN07 擴散取樣器與排程. A simulation lesson on GEN05's diffusion explorer, with the view that compares one seed at
 * several numbers of steps (ENG-GEN3). Without Python. Nothing is trained. What it says about DDIM and DDPM holds for
 * five blocks of 60 seeds (GEN2_GENERATIVE_ENGINES.md §6); it says that the two are about as near the examples, because
 * which one is nearer depends on the seeds. Every number in the prose is the engine's (tests/gen07-facts.test.ts).
 */
const plane = { ...ISLANDS, levels: 100, seed: 1 } satisfies Partial<DiffusionExplorer>;
const HUNDRED = { ...ISLANDS, levels: 100, seed: 100 };

export const GEN07: LessonContent = {
  lessonId: 'GEN07',
  motivation: '你用 10 步快速試了二十張圖，終於看到一張喜歡的。記下種子，把步數調到 50 步準備定稿，結果出來的卻是另一張完全不同的圖。問題不在運氣，而在取樣器：有的取樣器能讓同一個種子在不同步數下走到同一個地方，有的不行。本課弄清楚取樣器、步數、排程與種子各管什麼，以後調設定就不用亂試。',
  sections: [
    {
      id: 'gen07-sampler', title: '模型沒變，走法可以變',
      blocks: [
        { type: 'p', text: 'GEN05 說過，擴散模型學會的只有一件事：看著第幾級的雜訊圖，猜出乾淨的樣子。至於要走哪幾級、每一步走多遠、要不要加新的亂數，都不是模型決定的。這些規則合起來叫取樣器（sampler），有些工具稱為 scheduler。' },
        { type: 'p', text: '所以換取樣器不用重新訓練，也不用下載新的模型。你可以用同一個模型，預覽時選快的走法，定稿時選仔細的走法。' },
        { type: 'table', head: ['設定', '它決定什麼', '改了要重新訓練嗎'], rows: [
          ['取樣器', '每一步怎麼走，加不加新的亂數', '不用'],
          ['步數', '一共呼叫幾次模型', '不用'],
          ['取樣時走哪幾級', '這些步數花在雜訊多還是少的地方', '不用'],
          ['隨機種子', '所有亂數從哪裡開始', '不用'],
          ['訓練時的雜訊排程', '每一級有多少訊號、多少雜訊', '要'],
        ] },
      ],
    },
    {
      id: 'gen07-two', title: 'DDIM 與 DDPM：要不要加新的亂數',
      blocks: [
        { type: 'p', text: '每走一步，都先猜出乾淨的圖，再混入下一級該有的雜訊量。差別在這份雜訊從哪裡來：' },
        { type: 'list', items: ['DDIM：全部沿用剛才猜到的雜訊。除了起點，再也沒有新的亂數。', 'DDPM：一部分沿用，另一部分換成新抽的亂數。兩部分的平方加起來，等於下一級雜訊量的平方。'] },
        { type: 'table', head: ['線性排程，DDPM', '下一級的雜訊量', '沿用的部分', '新抽的部分'], rows: [['第 50 級走到第 45 級', '0.937', '0.71', '0.611'], ['第 50 級走到第 25 級', '0.687', '0.184', '0.662']] },
        { type: 'p', text: '第二列的步子大，舊的雜訊幾乎全換掉了。所以用 DDPM 時，步數一改，路就完全不同。下面一步一步走走看，再換成另一種，比較路的形狀：' },
        { type: 'example', id: 'gen07-x-walk' },
        { type: 'p', text: 'DDPM 的路會左右抖動，DDIM 的路平滑得多。兩種都會走到島上，沒有一種是錯的。' },
      ],
    },
    {
      id: 'gen07-seed', title: '同一個種子，換步數還會是同一張嗎？',
      blocks: [
        { type: 'p', text: '現在回到開頭的問題。固定種子，只改步數，看終點在哪一座島：' },
        { type: 'example', id: 'gen07-x-seed' },
        { type: 'table', head: ['種子 1', 'DDIM', 'DDPM'], rows: [['5 步', '乙島（−0.03，0.8）', '乙島（−0.52，0.3）'], ['10 步', '乙島（−0.71，1.07）', '乙島（−0.98，1.09）'], ['20 步', '乙島（−0.73，1.1）', '乙島（−0.95，1.16）'], ['50 步', '乙島（−0.71，1.11）', '甲島（1.25，0.54）']] },
        { type: 'p', text: 'DDIM 從 10 步到 50 步，幾乎停在同一個位置。5 步時方向對了，但還沒有上岸，畫面會比較模糊。DDPM 在 50 步時跑到別的島去了。只看一個種子可能是碰巧，所以再試 60 個：' },
        { type: 'table', head: ['和走 50 步時到同一座島', 'DDIM', 'DDPM'], rows: [['5 步', '58／60', '24／60'], ['10 步', '60／60', '22／60'], ['20 步', '60／60', '25／60']] },
        { type: 'p', text: 'DDIM 幾乎每次都到同一座島。DDPM 只有四成左右，而島一共有三座，隨便猜也有三分之一。所以要先用少步數預覽、再用同一個種子定稿，就要選不加新雜訊的取樣器。' },
        { type: 'callout', tone: 'warning', title: '「DDPM 的結果不能重現」', text: '不對。新抽的亂數也由種子決定，所以種子、步數和其他設定都一樣時，DDPM 一樣會得到同一張圖。不能做的是「改了步數，還想要同一張」。' },
      ],
    },
    {
      id: 'gen07-repeat', title: '要重現一張圖，得記下什麼？',
      blocks: [
        { type: 'p', text: '電腦的亂數其實是照公式算出來的，隨機種子（seed）就是公式的起點。同一個種子，永遠得到同一串亂數。但只記種子是不夠的，下面任何一項改變，結果都可能不同：' },
        { type: 'list', items: ['模型的名稱和版本，以及另外加上的小模型。', '文字提示，包括標點和不想要的內容。', '取樣器、步數和排程。', '圖的寬與高。大小不同，起點需要的亂數個數就不同。', '引導強度等其他參數。'] },
        { type: 'p', text: '就算全部一樣，換了顯示卡或軟體版本，也可能有很小的差別。因為有小數的計算順序一改，最後幾位就會不同。多數時候看不出來，但不該拿「每個像素都要相同」當作檢查標準。' },
        { type: 'callout', tone: 'tip', title: '一次只改一項', text: '想知道某個設定有什麼作用，就固定種子，其他都不動，只改那一項。如果連種子也換了，就分不出差別是設定造成的，還是運氣。' },
      ],
    },
    {
      id: 'gen07-steps', title: '步數、品質與時間',
      blocks: [
        { type: 'p', text: '每一步都要呼叫一次模型，時間幾乎和步數成正比。模型一次要 0.1 秒，10 步是 1 秒，50 步就是 5 秒。有些取樣器每一步會呼叫兩次，比較時要看呼叫次數，不能只看步數。' },
        { type: 'p', text: '多花的時間換到什麼？下面量 60 份雜訊的終點，離最近的範例平均多遠：' },
        { type: 'example', id: 'gen07-x-cost' },
        { type: 'table', head: ['步數（DDIM，種子 1 起）', '線性排程', '餘弦排程', '模型一次 0.1 秒'], rows: [['3', '0.58', '0.284', '0.3 秒'], ['5', '0.319', '0.134', '0.5 秒'], ['10', '0.122', '0.086', '1 秒'], ['20', '0.081', '0.086', '2 秒'], ['50', '0.089', '0.094', '5 秒']] },
        { type: 'p', text: '從 3 步到 10 步進步很大，20 步之後就看不出好處了。範例本身有寬度，離範例 0.08 左右已經是正常的散開，不是誤差。這就是步數與品質的取捨：找到開始變平的地方，停在那裡。' },
        { type: 'p', text: '在探索器裡切換 DDIM 和 DDPM，兩者的距離差不多，換一批種子，誰比較近也會跟著變。在這份資料上，選哪一種不是品質問題，而是你要不要「換步數還是同一張」。真正的模型會猜錯，情況比較複雜：加一點新的亂數，有機會修正前面的錯，但通常需要更多步。' },
      ],
    },
    {
      id: 'gen07-schedule', title: '雜訊排程：步數該花在哪裡',
      blocks: [
        { type: 'p', text: '上面的表裡，5 步時餘弦排程的 0.134，比線性的 0.319 好得多。把探索器切到「雜訊排程」就知道原因：線性排程到第 50 級，訊號只剩 0.272，後面一半的級數幾乎都是雜訊，在那裡走的步收穫很少。' },
        { type: 'p', text: '「排程」這個詞其實有兩個意思，要分清楚：' },
        { type: 'list', items: ['訓練時的雜訊排程：每一級有多少訊號和雜訊。模型照它學習，取樣時不能隨便換。', '取樣時的步伐安排：在同樣的級數裡挑哪幾級停下來。可以平均地挑，也可以在雜訊少的地方多停幾次。這個可以自由改。'] },
        { type: 'p', text: '圖像工具選單裡的排程，多半是第二種。它們的差別在步數少時比較明顯；步數夠多，怎麼挑都差不多。所以步數已經很充足時，不必花時間一一比較。' },
        { type: 'callout', tone: 'note', title: '這裡可以直接換排程', text: '這個探索器沒有訓練網路，最好的猜測是當場算出來的，所以兩種排程都能用。真正的模型只學過其中一種。' },
      ],
    },
    {
      id: 'gen07-choose', title: '預覽與定稿，各選哪一組設定',
      blocks: [
        { type: 'table', head: ['情境', '取樣器', '步數', '種子'], rows: [
          ['快速預覽，找構圖', '不加新雜訊', '少，例如 10', '每張換一個，並記下來'],
          ['把選中的那張定稿', '和預覽相同', '加到變平為止，例如 20 到 30', '用選中的那個，不要換'],
          ['比較兩個提示詞', '固定', '固定', '兩邊用同一組種子'],
          ['同一個提示要很多種變化', '都可以', '固定', '每張不同'],
        ] },
        { type: 'p', text: '工具裡還有很多取樣器的名字。不用全部記住，先問兩個問題就好。第一，它每一步加不加新的亂數？名稱裡有 ancestral、SDE，或單獨一個字母 a 的，通常會加。第二，它每一步呼叫幾次模型？Heun 這一類會呼叫兩次，走同樣的步數，時間就加倍。' },
        { type: 'p', text: 'DPM-Solver 這類取樣器會估計路往哪裡彎，所以十幾、二十步就能有不錯的結果。它有兩種版本，差別正好在第二個問題。多步（multistep）版本沿用前幾步的猜測，例如 DPM-Solver++ 2M，每一步只要呼叫一次模型。單步（singlestep）版本和 Heun 同一類，在同一步裡多呼叫幾次。另外有專門訓練成只走 1 到 4 步的模型，它們有自己建議的取樣器與步數，照一般的習慣設 50 步，不一定會更好。' },
        { type: 'callout', tone: 'tip', title: '調不好時的順序', text: '構圖不喜歡，換種子。畫面還模糊，加步數。步數已經夠了還是不對，改提示詞或換模型，不要一直換取樣器。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen07-q-sampler', prompt: '想把取樣器從 DDPM 換成 DDIM，需要做什麼？',
      options: ['用原本的資料重新訓練模型', '換掉文字提示', '什麼都不用，同一個模型直接換走法', '把級數改成 1000'],
      answer: 2, explanation: '模型只負責猜測，怎麼走是取樣器的事。兩者用的是同一個訓練好的模型。',
    },
    {
      id: 'gen07-q-preview', prompt: '用 10 步預覽，選中一張後想用 50 步定稿，而且要是同一張圖。應該怎麼做？',
      options: ['用不加新雜訊的取樣器，種子不變', '用 DDPM，種子不變', '用 DDIM，換一個新的種子', '用任何取樣器都可以，只要模型相同'],
      answer: 0, explanation: 'DDIM 的亂數只用在起點，換步數後路差不多，終點也差不多。DDPM 換了步數就換了中間的亂數。',
    },
    {
      id: 'gen07-q-repeat', prompt: '用 DDPM，種子、步數、模型、提示和大小都不變，再跑一次。結果會怎樣？',
      options: ['一定完全不同，因為每一步都加亂數', '只有構圖相同', '比上一次清楚', '得到同一張圖，因為中間的亂數也由種子決定'],
      answer: 3, explanation: '亂數是照公式算的，種子相同就一樣。換了硬體或軟體版本，才可能出現很小的差別。',
    },
    {
      id: 'gen07-q-cost', prompt: '取樣器甲每步呼叫模型 1 次，走 30 步。取樣器乙每步呼叫 2 次，走 20 步。哪一個比較快？',
      options: ['甲，30 次比 40 次少', '乙，因為步數少', '一樣快', '要看種子'],
      answer: 0, explanation: '時間主要看呼叫模型的次數：甲 30 次，乙 40 次。比較品質時也要用同樣的呼叫次數才公平。',
    },
    {
      id: 'gen07-q-flat', prompt: '某個設定走 20 步和 100 步看不出差別，但圖裡的手還是畫錯。接下來最該試什麼？',
      options: ['加到 200 步', '換種子、改提示，或換模型', '把步數降到 3', '換另一個雜訊排程再加步數'],
      answer: 1, explanation: '品質已經不再隨步數進步，代表問題不在走得不夠細。模型的猜測本身有限，再多走也不會變好。',
    },
    {
      id: 'gen07-q-schedule', prompt: '下面哪一項改變之後，原本訓練好的模型就不能直接用了？',
      options: ['取樣時只挑 20 級停下來', '隨機種子', '取樣器從 DDPM 換成 DDIM', '每一級的訊號與雜訊量'],
      answer: 3, explanation: '模型是照著每一級的訊號和雜訊量學習的。換了這個，它看到的「第 50 級」就不是學過的樣子。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'diffusion', ...plane, id: 'gen07-x-walk', title: '同一個起點，兩種走法', views: ['steps'], schedules: ['linear'], steps: [20, 5, 10, 50], stirs: [1, 0],
        description: '按「走到底」看整條路。再把「每一步要不要加新雜訊」換成不加，起點相同，路卻不同。',
      },
      {
        type: 'diffusion', ...plane, id: 'gen07-x-seed', title: '換了步數，還是同一座島嗎？', views: ['seeds'], schedules: ['linear', 'cosine'], steps: [5, 10, 20, 50], stirs: [0, 1],
        description: '上面的表是一個種子的終點，下面的表連續試 60 個種子。換種子，看結論會不會變。',
      },
      {
        type: 'diffusion', ...plane, id: 'gen07-x-cost', title: '步數、排程與距離', views: ['counts', 'schedules'], schedules: ['linear', 'cosine'], steps: [3, 5, 10, 20, 50], stirs: [0, 1],
        description: '看走到第幾步之後就不再進步。切換加不加新雜訊，比較兩種走法。',
      },
    ],
    exercises: [
      {
        id: 'gen07-m-walk', kind: 'table', title: '練習一：DDIM 走一步',
        statement: '模型分 100 級，取樣時平均走 4 步。某一步時，這一級的訊號是 0.6、雜訊量是 0.8，數字是 −0.2，模型猜雜訊是 −1。下一級的訊號是 0.8、雜訊量是 0.6。（誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'level', label: '走了 1 步之後在第幾級', query: { of: 'visited', steps: 4, levels: 100, stop: 1 }, answer: 75 },
          { id: 'clean', label: '猜測的乾淨值', query: { of: 'cleaned', x: -0.2, level: { signal: 0.6, noise: 0.8 }, noise: -1 }, answer: 1, tolerance: 0.001 },
          { id: 'next', label: '用 DDIM 走到下一級，數字變成', query: { of: 'stepped', x: -0.2, from: { signal: 0.6, noise: 0.8 }, to: { signal: 0.8, noise: 0.6 }, noise: -1 }, answer: 0.2, tolerance: 0.001 },
        ],
        hints: ['100 級走 4 步，每步 25 級。', '乾淨值 ＝（目前的數字 − 雜訊量 × 猜的雜訊）÷ 訊號。', 'DDIM 沿用同一個雜訊：下一級的訊號 × 乾淨值 ＋ 下一級的雜訊量 × 同一個雜訊。'],
        explanation: '100 − 25 ＝ 75。（−0.2 ＋ 0.8）÷ 0.6 ＝ 1。0.8 × 1 ＋ 0.6 ×（−1）＝ 0.2。換成 DDPM 的話，−1 會有一部分換成新抽的亂數，答案就不固定了。',
        mistakes: [
          { answer: { level: '25', clean: '1', next: '0.2' }, why: '級數從 100 往下走，走 1 步是減 25，不是到第 25 級。' },
          { answer: { level: '75', clean: '-1.667', next: '-1.933' }, why: '減掉負的雜訊要變成加：−0.2 −（−0.8）＝ 0.6。' },
        ],
      },
      {
        id: 'gen07-m-seed', kind: 'table', title: '練習二：換了步數，還是同一座島嗎？',
        statement: '在「換了步數，還是同一座島嗎？」把亂數種子改成 100，用線性排程，讀第二張表：60 個種子裡，有幾個和走 50 步時到同一座島？',
        blanks: [
          { id: 'i5', label: '5 步，DDIM', query: { of: 'same-end', explorer: HUNDRED, schedule: 'linear', steps: 5, against: 50, stir: 0 }, answer: 60 },
          { id: 'p5', label: '5 步，DDPM', query: { of: 'same-end', explorer: HUNDRED, schedule: 'linear', steps: 5, against: 50, stir: 1 }, answer: 19 },
          { id: 'p20', label: '20 步，DDPM', query: { of: 'same-end', explorer: HUNDRED, schedule: 'linear', steps: 20, against: 50, stir: 1 }, answer: 26 },
        ],
        hints: ['改完種子，兩張表都會重算。要讀的是下面那一張。', '欄名是取樣器，列是步數。'],
        explanation: 'DDIM 只走 5 步，60 個種子就全部到了同一座島。DDPM 是 19 和 26 個，和隨便猜的 20 個差不多，加到 20 步也沒有幫助。',
        mistakes: [
          { answer: { i5: '58', p5: '24', p20: '25' }, why: '這是種子 1 的結果，要把種子改成 100。' },
          { answer: { i5: '19', p5: '60', p20: '60' }, why: '兩欄對調了。換步數後還在同一座島的是 DDIM。' },
        ],
      },
      {
        id: 'gen07-m-fix', kind: 'classify', title: '練習三：先改哪一項？',
        statement: '每個情況都只能先改一項設定。最該先改什麼？',
        categories: ['換種子', '加步數', '換成不加新雜訊的取樣器'],
        items: [
          { id: 'gen07-f-layout', text: '畫面清楚，但主角的位置和姿勢都不喜歡', answer: 0, why: '構圖主要由起點的雜訊決定。' },
          { id: 'gen07-f-blur', text: '只走 4 步，構圖很好，但整張糊糊的；取樣器是 DDIM', answer: 1, why: 'DDIM 加步數會走到差不多的地方，只是更清楚。' },
          { id: 'gen07-f-jump', text: '種子固定，每次調整步數，圖就變成另一張', answer: 2, why: '中間的新亂數隨步數改變，換成不加的就穩定了。' },
          { id: 'gen07-f-set', text: '已經定稿，還想要十張不同構圖的版本', answer: 0, why: '每張用不同的種子，其他設定不變。' },
          { id: 'gen07-f-plan', text: '團隊打算用 8 步選圖，再用 30 步產出同一張', answer: 2, why: '這個流程要求換步數後結果不變，先選對取樣器。' },
        ],
        hints: ['先分清楚：是「不喜歡這一張」，還是「這一張不夠清楚」？', '凡是需要「換步數後還是同一張」，就看取樣器。'],
        explanation: '種子決定是哪一張，步數決定夠不夠清楚，取樣器決定改步數時會不會變成別張。',
        mistakes: [
          { answer: { 'gen07-f-layout': '1', 'gen07-f-blur': '1', 'gen07-f-jump': '2', 'gen07-f-set': '0', 'gen07-f-plan': '2' }, why: '畫面已經清楚，加步數只會花更多時間，構圖不會改變。' },
          { answer: { 'gen07-f-layout': '0', 'gen07-f-blur': '0', 'gen07-f-jump': '1', 'gen07-f-set': '0', 'gen07-f-plan': '1' }, why: '構圖已經很好，換種子會失去它；步數一改圖就變，問題在取樣器，不在步數不夠。' },
        ],
      },
    ],
  },
};
