import type { LessonContent } from '../schema';
import type { OptimizerSpec } from '@/lib/ml/optimize';
import type { SurfaceSpec } from '@/lib/ml/surface';

/**
 * DL11 最佳化器：SGD、Momentum 與 Adam (ml-explorer, the surface explorer's optimizers and schedule views; DE2,
 * docs/curriculum/DL4A_TRAINING_LOOP_OPTIMIZERS.md §2.2). A made-up coffee roaster with two knobs, one twenty times as
 * touchy as the other. Nothing is run in Python; the dl-python job compares the engine with torch.optim step by step.
 * tests/dl11-facts.test.ts recomputes every number of the prose.
 */
const knobs = (reach: number): SurfaceSpec['axes'] => [{ name: '轉速差', min: -reach, max: reach }, { name: '火力差', min: -3, max: 3 }];
/** 0.5 × speed² + 10 × heat²: the slopes are the speed itself and 20 times the heat. */
const roast: SurfaceSpec = { terms: [{ c: 0.5, i: 2 }, { c: 10, i: 0, j: 2 }], axes: knobs(10) };
/** The same roaster with the speed knob disconnected: the loss does not know it. */
const loose: SurfaceSpec = { terms: [{ c: 10, i: 0, j: 2 }], axes: knobs(5) };
const START = [-8, 2], LOOSE = [4, 2];
const move = (kind: OptimizerSpec['kind'], rate: number, step: number, axis: number) => ({ of: 'optimizer-move', surface: roast, start: START, optimizer: { kind, rate }, step, axis } as const);
const plan = { kind: 'cosine', warmup: 8, total: 28 } as const;

export const DL11: LessonContent = {
  lessonId: 'DL11',
  motivation: '咖啡店買了一台舊烘豆機，有兩個旋鈕。火力差一點點，味道就走樣；滾筒轉速差很多，喝起來才有感覺。老闆照 DL03 的方法調：每次都往味道變好的方向轉，轉多少看斜率。步子小，轉速永遠調不到位；步子大，火力又在太焦和太生之間跳來跳去。同一個學習率，很難讓兩個旋鈕都滿意。這一課看四種走法怎麼處理這件事，再學會讓學習率隨時間改變。',
  sections: [
    {
      id: 'dl11-valley', title: '又長又窄的谷',
      blocks: [
        { type: 'p', text: '把「和理想味道的差距」當作損失，兩個旋鈕偏離理想值多少當作參數。火力方向的坡，比轉速方向陡 20 倍，畫成地圖就是一條又長又窄的谷。真正的網路也常常這樣：有些權重動一點點，損失就大變，有些動很多也沒感覺。' },
        { type: 'p', text: 'DL03 的梯度下降，每一步走「學習率 × 斜率」，這一課叫它 SGD。從轉速差 −8、火力差 2 出發，斜率是 −8 和 40。先在探索器裡選 0.03、0.09 和 0.3，看四種走法各走 50 步到哪裡：' },
        { type: 'example', id: 'dl11-x-walks' },
        { type: 'table', head: ['50 步之後的損失', '學習率 0.03', '0.09', '0.3'], rows: [
          ['SGD', '1.52', '0.00', '發散'], ['Momentum', '0.24', '0.17', '發散'], ['RMSProp', '9.79', '0.18', '0.00'], ['Adam', '26.04', '7.70', '0.20'],
        ] },
        { type: 'p', text: '沒有一種在每一欄都贏：0.03 時 Momentum 最低，0.09 時 SGD 最低，0.3 時 RMSProp 最低。SGD 的學習率超過 0.1 就會發散：火力的坡太陡，一步就跨到更高的對岸。Adam 在小學習率下很慢，放大到 0.3 卻依然走得穩。比較最佳化器時，一定要各自調過學習率再比，用同一個數字比並不公平。' },
      ],
    },
    {
      id: 'dl11-momentum', title: 'Momentum：記住之前的方向',
      blocks: [
        { type: 'p', text: '第一個想法是加上慣性。多記一個數字 v，每一步先算 v ＝ 0.9 × 舊的 v ＋ 現在的斜率，再走 學習率 × v。0.9 叫動量係數。' },
        { type: 'list', items: [
          '方向一直相同時，v 愈積愈大，最多大約是斜率的 10 倍，走得愈來愈快。',
          '方向來回改變時，正的和負的互相抵消，左右搖晃會變小。',
          '代價是停不下來：到了谷底還會衝過頭，再慢慢繞回來。',
        ] },
        { type: 'p', text: '學習率 0.03 時看得最清楚。轉速方向的斜率一直指著同一邊，SGD 走了 50 步還差 1.74；Momentum 已經衝過 0，到了另一邊的 0.25，損失從 1.52 降到 0.24。在探索器裡把「走幾步」往回拉，可以看到它怎麼繞。' },
      ],
    },
    {
      id: 'dl11-rmsprop', title: 'RMSProp：每個參數有自己的步伐',
      blocks: [
        { type: 'p', text: '第二個想法是讓每個參數按照自己的坡度調整。RMSProp 對每個參數記住「斜率平方的平均」s：s ＝ 0.99 × 舊的 s ＋ 0.01 × 斜率²，然後走 學習率 × 斜率 ÷ √s。坡陡的參數除以大的數字，坡緩的除以小的數字，兩個旋鈕走的距離就差不多了。' },
        { type: 'p', text: '第一步最明顯。學習率 0.09 時，SGD 的轉速走 0.72、火力走 3.60，差 5 倍；RMSProp 兩個都走 0.90。不過 0.90 是學習率的 10 倍：s 從 0 開始，第一步只放進 1% 的斜率平方，除數太小，步伐就太大。' },
        { type: 'callout', tone: 'note', title: '除以 0 怎麼辦', text: '真正的公式是除以 √s ＋ ε，ε 是很小的數字，例如 0.00000001。斜率一直是 0 的參數，s 也是 0，加上 ε 才不會除以 0。' },
      ],
    },
    {
      id: 'dl11-adam', title: 'Adam：兩個平均，再修正開頭',
      blocks: [
        { type: 'p', text: 'Adam 把兩個想法合起來，每個參數記兩個數字。m 是斜率的平均，像 Momentum，負責方向；v 是斜率平方的平均，像 RMSProp，負責步伐。下面從同一個起點，用學習率 0.3 走 10 步：' },
        { type: 'example', id: 'dl11-x-adam' },
        { type: 'table', head: ['第一步', '轉速', '火力'], rows: [
          ['斜率 g', '−8', '40'], ['m ＝ 0.9 × 0 ＋ 0.1 × g', '−0.8', '4'], ['v ＝ 0.999 × 0 ＋ 0.001 × g²', '0.064', '1.6'],
          ['修正 m：除以 1 − 0.9', '−8', '40'], ['修正 v：除以 1 − 0.999', '64', '1600'], ['走：0.3 × m ÷ √v', '往右 0.3', '往下 0.3'],
        ] },
        { type: 'p', text: 'm 和 v 都從 0 開始，前幾步會太小，所以第 t 步要除以 1 − 0.9ᵗ 和 1 − 0.999ᵗ。走得夠久，這兩個數字都接近 1，修正就沒有作用了。如果不修正，第一步會變成 0.3 × 0.1 ÷ √0.001，大約 0.95，是原本的三倍多。' },
        { type: 'p', text: '斜率是 −8 還是 40，Adam 的第一步都剛好走 0.3，也就是學習率。所以 Adam 的學習率可以當成「一步大約最多走多遠」來理解，這也是它換了任務還常常能用同一個預設值的原因。' },
      ],
    },
    {
      id: 'dl11-schedule', title: '排程：學習率隨時間改變',
      blocks: [
        { type: 'p', text: '開始時離谷底很遠，可以走大步；接近谷底時，要走小步才停得住。按照事先排好的計畫改變學習率，叫學習率排程。餘弦下降是很常用的一種：照著餘弦曲線的形狀，從最高慢慢降到 0，前面和後面變得慢，中間變得快。' },
        { type: 'example', id: 'dl11-x-schedule' },
        { type: 'p', text: '先看 SGD，學習率 0.1。固定不變時，火力剛好在 2 和 −2 之間來回跳，永遠停不下來，60 步後損失還有 40。用餘弦下降，步伐一變小就停住了，損失是 0.0562。' },
        { type: 'p', text: '再換成 RMSProp，學習率 0.5。固定不變時，第一步太大，損失從 72 先衝到 94.5，不過很快就停住，最後是 0.0000。前 10 步慢慢加大學習率，叫暖身（warmup），開頭就不會衝高。可是只加暖身，最後的損失反而是 5.2092：火力先停在谷底，後來又在兩邊來回跳，愈跳愈遠。' },
        { type: 'p', text: '學習率同樣是 0.5，差別在 s。固定時，第一步衝到對岸，那裡的火力斜率是 −60，把火力的 s 撐到 57 左右。除數大，之後每一步都更接近谷底。暖身避開了那麼陡的地方，s 最多只有 28 左右，而且到了谷底以後斜率很小，s 還會慢慢變小。除數愈小，步伐愈大，最後一步就跨過谷底，落在更遠的另一邊。' },
        { type: 'p', text: '暖身之後接著餘弦下降，步伐會跟著學習率變小，最後的損失也是 0.0000。在這個例子裡，這並沒有比固定的學習率停得更好，它解決的是開頭衝高。' },
        { type: 'p', text: '第三個選項是 Adam。在這個平滑的小谷裡，固定的學習率反而最好，排程讓它太早慢下來。排程不是加了就會變好。真正訓練網路時，每一批資料的梯度都不一樣，到了後面還會在谷底附近亂跳，學習率下降通常才有明顯的幫助；大型模型剛開始的梯度很不穩定，所以常常加上暖身。' },
      ],
    },
    {
      id: 'dl11-decay', title: '權重衰減：L2 與 AdamW',
      blocks: [
        { type: 'p', text: '權重衰減讓權重每一步都往 0 縮一點，避免模型用很大的權重硬記資料。強度用 λ 表示。有兩種寫法：L2 把 λ × 權重加進斜率，當成損失的一部分；解耦的寫法不動斜率，直接讓權重縮小 學習率 × λ 那麼多。' },
        { type: 'p', text: '用 SGD 時，兩種寫法完全一樣。用 Adam 就不同了。假設轉速旋鈕鬆脫了，轉多少都不影響味道，它的斜率永遠是 0，只剩下權重衰減在拉它。從 4 開始，學習率 0.05，走 40 步：' },
        { type: 'example', id: 'dl11-x-decay' },
        { type: 'table', head: ['40 步後的轉速', 'λ ＝ 0.1', 'λ ＝ 1'], rows: [['SGD', '3.27', '0.51'], ['Adam 加 L2', '2.13', '2.13'], ['AdamW（解耦）', '3.27', '0.51']] },
        { type: 'p', text: 'λ 大了 10 倍，Adam 加 L2 的結果卻一模一樣。原因在除法：加進斜率的 λ × 權重，也會被除以自己的平均大小，λ 就這樣被約掉了。AdamW 把衰減留在外面，λ 說縮多少就縮多少。這裡是最極端的例子；斜率不是 0 時，L2 的效果也會被打折，斜率愈大的權重縮得愈少。' },
      ],
    },
    {
      id: 'dl11-choose', title: '怎麼選',
      blocks: [
        { type: 'table', head: ['PyTorch 的寫法', '適合先試的情況', '要調的'], rows: [
          ['`torch.optim.SGD(…, momentum=0.9)`', '影像分類的卷積網路；有時間仔細調學習率', '學習率很敏感，通常搭配逐步下降'],
          ['`torch.optim.AdamW(…)`', '新任務的第一次嘗試、Transformer', '先試 0.001 附近，再往上下各試幾個'],
          ['`torch.optim.Adam(…)`', '不需要權重衰減時，和 AdamW 一樣', '要衰減就改用 AdamW'],
          ['`torch.optim.RMSprop(…)`', '沿用既有的程式', '留意第一步特別大'],
        ] },
        { type: 'list', ordered: true, items: [
          '先用 AdamW 和固定的學習率，讓損失降得下來。',
          '學習率一次換 3 倍左右，找到會發散的邊緣，再退回來一點。',
          '最後才加排程：後半段震盪就讓學習率下降，一開始就衝高才加暖身。',
          '用驗證損失決定，不要只看訓練損失降得多快（DL09）。',
        ] },
        { type: 'callout', tone: 'note', title: '這張地圖很小', text: '這一課的損失只有兩個參數，由課程自己寫成公式，在你的瀏覽器裡計算，公式和 PyTorch 相同。真正的網路有幾百萬個參數，每一批的梯度還帶著雜訊。這裡看得到每種走法的性格，看不出哪一種在你的任務上最好，那要實際試。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl11-q-diverge', prompt: '用 SGD 訓練，損失愈來愈大，最後變成 NaN。最先該試什麼？',
      options: ['加上動量，讓它衝過去', '多訓練幾輪', '把學習率降低，例如除以 3 或 10', '加上權重衰減'],
      answer: 2, explanation: '步伐太大，每一步都跨到更高的地方。動量會讓步伐更大。先降低學習率，確定損失會往下，再調別的。',
    },
    {
      id: 'dl11-q-momentum', prompt: '動量係數 0.9，某個參數的斜率一直是 2。走很多步之後，v 大約是多少？',
      options: ['20', '2', '1.8', '一直變大，沒有上限'],
      answer: 0, explanation: 'v 不再改變時，v ＝ 0.9v ＋ 2，所以 0.1v ＝ 2，v ＝ 20，是斜率的 10 倍。這就是方向一致時會愈走愈快的原因。',
    },
    {
      id: 'dl11-q-first', prompt: 'Adam，學習率 0.001。兩個參數第一步的斜率分別是 0.01 和 500。它們各走多遠？',
      options: ['0.00001 和 0.5', '都大約 0.01', '斜率小的走得比較遠', '都大約 0.001'],
      answer: 3, explanation: '第一步修正之後，m 就是斜率，√v 是斜率的大小，相除是 1 或 −1，所以都走一個學習率那麼遠。第一個答案是 SGD。',
    },
    {
      id: 'dl11-q-correct', prompt: 'Adam 為什麼要把 m 和 v 除以 1 − 0.9ᵗ 和 1 − 0.999ᵗ？',
      options: ['讓後面的步伐愈來愈小', '兩個平均從 0 開始，前幾步會偏小，要補回來', '避免除以 0', '讓不同參數的步伐一樣大'],
      answer: 1, explanation: '第一步時 m 只有斜率的一成，v 只有千分之一。t 變大後，兩個除數都接近 1，修正自動消失。避免除以 0 的是 ε。',
    },
    {
      id: 'dl11-q-adamw', prompt: '同事用 `torch.optim.Adam(…, weight_decay=0.01)`，發現把 0.01 改成 0.1，權重的大小幾乎沒變。最好的建議是？',
      options: ['weight_decay 要超過 1 才有作用', '把學習率也放大 10 倍', '改用 `torch.optim.AdamW`，衰減才不會被 Adam 的除法抵消', '這是正常的，權重衰減沒有用'],
      answer: 2, explanation: '`Adam` 的 weight_decay 是加進梯度的 L2，會一起被除以平均大小。`AdamW` 直接縮小權重，λ 的大小才有明確的意義。',
    },
    {
      id: 'dl11-q-schedule', prompt: '訓練的前半段損失降得很順，後半段在低處上下跳動，降不下去。哪一種改法最對症？',
      options: ['讓學習率在後半段逐漸下降', '在最前面加長暖身', '把動量係數改成 0.99', '一開始就用十分之一的學習率，其他不變'],
      answer: 0, explanation: '在谷底附近跳動，是步伐相對太大。暖身只影響最前面。全程用小學習率也許停得住，可是前半段會慢很多。',
    },
    {
      id: 'dl11-q-fair', prompt: '有人說：「同樣用學習率 0.01，Adam 的損失比 SGD 低很多，所以 Adam 比較好。」問題出在哪裡？',
      options: ['Adam 不能用 0.01', '損失低不代表比較好，應該比步數', '沒有問題，同樣的設定才公平', '同一個學習率對兩者的意義不同，應該各自調到好再比'],
      answer: 3, explanation: 'SGD 走學習率 × 斜率，Adam 大約走一個學習率那麼遠，同一個數字代表的步伐差很多。公平的比法是各自試幾個學習率，用各自最好的來比。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'surface', id: 'dl11-x-walks', title: '四種走法，同一條谷', views: ['optimizers'],
        description: '顏色愈濃，味道差得愈多。換學習率，再選要強調的走法；其他三條用淡色畫出。',
        surfaces: [{ label: '烘豆機', surface: roast, start: START }], rates: [], optimizers: { kinds: ['sgd', 'momentum', 'rmsprop', 'adam'], rates: [0.03, 0.09, 0.3], steps: 50 },
      },
      {
        type: 'surface', id: 'dl11-x-adam', title: 'Adam 的兩個平均', views: ['optimizers'],
        description: '把步數拉到 1，對照下方表格的第一步；再一步一步增加，看兩個平均怎麼變。也可以和 RMSProp 比較。',
        surfaces: [{ label: '烘豆機', surface: roast, start: START }], rates: [], optimizers: { kinds: ['adam', 'rmsprop'], rates: [0.3, 0.09], steps: 10 },
      },
      {
        type: 'surface', id: 'dl11-x-schedule', title: '固定、暖身與餘弦下降', views: ['schedule'],
        description: '四種排程的最高學習率相同。換最佳化器，看哪一種排程解決了它的問題。',
        surfaces: [{ label: '烘豆機', surface: roast, start: START }], rates: [],
        schedules: { runs: [{ kind: 'sgd', rate: 0.1 }, { kind: 'rmsprop', rate: 0.5 }, { kind: 'adam', rate: 0.3 }], steps: 60, choices: [
          { label: '固定', schedule: { kind: 'constant' } }, { label: '暖身 10 步', schedule: { kind: 'warmup', warmup: 10 } },
          { label: '餘弦下降', schedule: { kind: 'cosine', warmup: 0, total: 60 } }, { label: '暖身 10 步，再餘弦下降', schedule: { kind: 'cosine', warmup: 10, total: 60 } },
        ] },
      },
      {
        type: 'surface', id: 'dl11-x-decay', title: '鬆脫的旋鈕', views: ['optimizers'],
        description: '轉速不影響損失，只有權重衰減會拉它。把 λ 從 0.1 換成 1，看誰有反應。',
        surfaces: [{ label: '轉速鬆脫的烘豆機', surface: loose, start: LOOSE }], rates: [], optimizers: { kinds: ['adam', 'adamw', 'sgd'], rates: [0.05], steps: 40, decays: [0.1, 1, 0] },
      },
    ],
    exercises: [
      {
        id: 'dl11-m-first', kind: 'table', title: '練習一：第一步走多遠',
        statement: '從轉速差 −8、火力差 2 出發，斜率是 −8 和 40。先用公式算，再用第一個探索器核對。距離都填正數。',
        blanks: [
          { id: 'sgd', label: 'SGD，學習率 0.03，火力走了多少', query: move('sgd', 0.03, 1, 2), answer: 1.2, tolerance: 0.001 },
          { id: 'momentum', label: 'Momentum，學習率 0.03，火力的第一步走了多少', query: move('momentum', 0.03, 1, 2), answer: 1.2, tolerance: 0.001 },
          { id: 'rmsprop', label: 'RMSProp，學習率 0.03，轉速走了多少', query: move('rmsprop', 0.03, 1, 1), answer: 0.3, tolerance: 0.001 },
          { id: 'adam', label: 'Adam，學習率 0.03，轉速走了多少', query: move('adam', 0.03, 1, 1), answer: 0.03, tolerance: 0.001 },
        ],
        hints: ['SGD 走 學習率 × 斜率。', 'Momentum 的 v 從 0 開始，第一步的 v 就是斜率。', 'RMSProp 第一步的 √s 是斜率大小的 0.1 倍。'],
        explanation: 'SGD：0.03 × 40 ＝ 1.2。Momentum 第一步還沒有累積，和 SGD 相同。RMSProp：√(0.01 × 64) ＝ 0.8，0.03 × 8 ÷ 0.8 ＝ 0.3，是學習率的 10 倍。Adam 修正了開頭，剛好是一個學習率，0.03。',
        mistakes: [
          { answer: { sgd: '1.2', momentum: '1.2', rmsprop: '0.03', adam: '0.03' }, why: 'RMSProp 沒有修正開頭：s 只放進 1% 的斜率平方，除數是斜率的 0.1 倍，步伐是學習率的 10 倍。' },
          { answer: { sgd: '1.2', momentum: '2.28', rmsprop: '0.3', adam: '0.03' }, why: '第一步之前沒有舊的 v，慣性要到第二步才出現。' },
        ],
      },
      {
        id: 'dl11-m-schedule', kind: 'table', title: '練習二：這一步的學習率是多少',
        statement: '最高的學習率是 0.4。前 8 步暖身：第 t 步用 0.4 × t ÷ 8。接著 20 步餘弦下降，第 9 步還是最高，學習率是 0.4 ×（1 ＋ cos(180° × 進度)）÷ 2，第 9 步的進度是 0，之後每一步增加 1/20。',
        blanks: [
          { id: 'two', label: '第 2 步', query: { of: 'scheduled-rate', rate: 0.4, schedule: plan, step: 2 }, answer: 0.1, tolerance: 0.001 },
          { id: 'nine', label: '第 9 步', query: { of: 'scheduled-rate', rate: 0.4, schedule: plan, step: 9 }, answer: 0.4, tolerance: 0.001 },
          { id: 'nineteen', label: '第 19 步', query: { of: 'scheduled-rate', rate: 0.4, schedule: plan, step: 19 }, answer: 0.2, tolerance: 0.001 },
        ],
        hints: ['暖身是一條直線，第 8 步到達最高。', '第 19 步的進度是 10 ÷ 20 ＝ 0.5，cos 90° ＝ 0。'],
        explanation: '第 2 步：0.4 × 2 ÷ 8 ＝ 0.1。第 9 步剛開始下降，進度 0，cos 0° ＝ 1，還是 0.4。第 19 步走到一半，cos 90° ＝ 0，是最高的一半，0.2。',
        mistakes: [
          { answer: { two: '0.4', nine: '0.4', nineteen: '0.2' }, why: '第 2 步還在暖身，還沒到最高的學習率。' },
          { answer: { two: '0.1', nine: '0.4', nineteen: '0' }, why: 'cos 90° 是 0，可是公式還要加 1 再除以 2，所以是一半，不是 0。' },
        ],
      },
      {
        id: 'dl11-m-decay', kind: 'classify', title: '練習三：L2 還是解耦？',
        statement: '下面的敘述說的是哪一種權重衰減？',
        categories: ['Adam 加 L2', 'AdamW（解耦）', '兩種都是'],
        items: [
          { id: 'dl11-c-gradient', text: '把 λ × 權重加進斜率，再更新兩個平均', answer: 0, why: '衰減變成斜率的一部分，會進入 m 和 v。' },
          { id: 'dl11-c-direct', text: '權重直接縮小 學習率 × λ 的比例，斜率不變', answer: 1, why: '衰減不經過兩個平均，所以叫解耦。' },
          { id: 'dl11-c-same', text: '斜率一直是 0 的權重，λ 改成 10 倍，每一步走的距離不變', answer: 0, why: 'λ × 權重被除以自己的平均大小，λ 約掉了。' },
          { id: 'dl11-c-smaller', text: '目的是讓權重不要太大', answer: 2, why: '兩種都把權重往 0 拉，差別在力道怎麼算。' },
          { id: 'dl11-c-torch', text: '`torch.optim.Adam(…, weight_decay=0.01)`', answer: 0, why: 'PyTorch 的 `Adam` 預設把衰減加進梯度。' },
        ],
        hints: ['先看 λ 有沒有經過「除以平均大小」那一步。'],
        explanation: 'L2 把衰減放進斜率，會被 Adam 的除法改變力道；解耦的寫法放在外面，λ 的意義固定。',
        mistakes: [
          { answer: { 'dl11-c-gradient': '0', 'dl11-c-direct': '1', 'dl11-c-same': '1', 'dl11-c-smaller': '2', 'dl11-c-torch': '0' }, why: 'AdamW 的 λ 改成 10 倍，縮小的比例就是 10 倍。沒有反應的是 L2。' },
          { answer: { 'dl11-c-gradient': '0', 'dl11-c-direct': '1', 'dl11-c-same': '0', 'dl11-c-smaller': '2', 'dl11-c-torch': '1' }, why: '`Adam` 的 weight_decay 是 L2。解耦的是 `AdamW`。' },
        ],
      },
    ],
  },
};
