import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { DuelSetting } from '@/lib/ml/generate';
import { mulberry32 } from '@/lib/llm/prng';
import { normal, roundTo } from '@/lib/ml/strict';

/**
 * GEN04 GAN 生成對抗網路. An analysis lesson on the duel explorer (ENG-GEN2, GE2), without Python. The made-up story is an
 * orchard whose oranges come in two sizes; the generator makes weights, one standardized number each, so what it makes can
 * be drawn as a bar chart. Every number in the prose is src/lib/ml/gan.ts's (tests/gen04-facts.test.ts recomputes them).
 * DL05 and DL08 are only recommended: backpropagation is mentioned as "the gradient", nothing more.
 */
const oranges: MlDataset = (() => {
  const next = mulberry32(5);
  return {
    id: 'gen04-oranges', title: '果園的 60 顆橘子', note: '重量已經標準化，0 是全部的平均；兩個品種，一種小顆、一種大顆，各 30 顆；',
    columns: [{ id: 'weight', label: '重量', type: 'number', decimals: 2 }, { id: 'size', label: '品種', type: 'category', values: ['小顆', '大顆'] }],
    rows: Array.from({ length: 60 }, (_, i) => [roundTo((i % 2 ? 2 : -2) + 0.35 * normal(next), 2), i % 2 ? '大顆' : '小顆']),
  };
})();
const from = { dataset: 'gen04-oranges', value: 'weight', kind: 'size', hidden: [8, 8] as [number, number], batch: 16, rounds: 2500 };
const even: DuelSetting = { label: '勢均力敵', rates: [0.5, 0.1], looks: 1, seed: 1 };
const strong: DuelSetting = { label: '判別器學得快', rates: [0.1, 1], looks: 1, seed: 3 };
const hasty: DuelSetting = { label: '兩邊都走太大步', rates: [1, 0.5], looks: 1, seed: 3 };

export const GEN04: LessonContent = {
  lessonId: 'GEN04',
  motivation: '果園想產生一批假的橘子重量，拿來測試分裝機。一位同學說，先讓電腦亂編，再請一位老師傅看：「這個像真的，那個一看就是假的。」電腦依老師傅的反應修改，老師傅也愈看愈厲害。兩邊一直比下去，最後連老師傅也分不出來，假資料就算合格了。生成對抗網路（GAN）就是這樣訓練的，只是兩邊都是神經網路。這個想法很漂亮，做起來卻常常出事：有時候一邊太強，另一邊學不下去；有時候電腦發現只編一種就騙得過，從此不再編別種。本課讓兩個小網路當場比賽，學會從損失曲線和產出，看出比賽出了什麼問題。',
  sections: [
    {
      id: 'gen04-two', title: '生成器與判別器',
      blocks: [
        { type: 'p', text: '生成器（generator，G）負責造假。它的輸入是一個從標準常態分布抽出的亂數 z，輸出是一個假的重量。不同的 z 要變成不同的重量，合起來的分布要像真的資料。它從頭到尾看不到任何一顆真橘子。' },
        { type: 'p', text: '判別器（discriminator，D）負責抓假。它的輸入是一個重量，有時是真的，有時是生成器做的；輸出是 0 到 1 的機率，代表「這是真的」。這就是一個二元分類器，真的標成 1，假的標成 0。' },
        { type: 'p', text: '果園有兩個品種，所以真資料有兩座山，一座在 −2 附近，一座在 2 附近。下面是兩個各有 8 個神經元的小網路，按「開始訓練」，看生成器的長條怎麼追上真資料：' },
        { type: 'example', id: 'gen04-x-duel' },
        { type: 'p', text: '2,500 回合後，生成器做的 200 個數字，有 44% 落在小顆的範圍，46.5% 落在大顆的範圍，其餘的 9.5% 掉在外面。真資料是各 50%。它從一個亂數出發，只靠判別器的意見，就學會了兩座山。' },
      ],
    },
    {
      id: 'gen04-minimax', title: '極小極大目標與兩條損失',
      blocks: [
        { type: 'p', text: '兩邊爭的是同一個數字。判別器想讓它變大，生成器想讓它變小，所以叫極小極大目標（minimax objective）：min_G max_D，對真資料的 ln D(x) 取平均，加上對假資料的 ln(1 − D(G(z))) 取平均。判別器對真的說 1、對假的說 0，這個數字就最大。' },
        { type: 'p', text: '寫程式時，通常改寫成兩個「愈小愈好」的損失：' },
        { type: 'list', items: ['判別器的損失 ＝ 真資料的 −ln D(x) 平均 ＋ 假資料的 −ln(1 − D(G(z))) 平均。', '生成器的損失 ＝ 假資料的 −ln D(G(z)) 平均。愈能讓判別器說「是真的」，損失愈小。'] },
        { type: 'p', text: '第二項和極小極大的寫法有一點不同。一開始生成器做得很差，D(G(z)) 接近 0，這時 ln(1 − D) 幾乎是平的，斜率很小，生成器學不動；−ln D 在同一個地方卻很陡。目標的方向沒變，只是讓落後的一邊收到夠大的梯度。' },
        { type: 'table', head: ['判別器的回答', '判別器的損失', '生成器的損失', '表示'], rows: [['真的 0.9，假的 0.1', '0.2107', '2.3026', '判別器大勝'], ['真的 0.5，假的 0.5', '1.3863', '0.6931', '完全分不出來'], ['真的 0.2，假的 0.9', '3.912', '0.1054', '判別器被騙倒']] },
        { type: 'p', text: '中間那一列是重要的記號。判別器分不出真假時，只能全部說 0.5，損失會停在 1.3863（2 × ln 2）和 0.6931（ln 2）。上面的比賽最後停在判別器 1.38、生成器 0.73，很接近。' },
        { type: 'callout', tone: 'warning', title: '損失變低，不代表做得比較好', text: 'DL03 的損失是固定的地形，往下走就是進步。GAN 沒有固定的地形：對手每回合都在變，生成器的損失變低，可能是自己進步，也可能只是判別器變差。健康的訓練，兩條線通常是停在中間上下跳動，而不是一路下降。' },
      ],
    },
    {
      id: 'gen04-round', title: '一個回合怎麼走',
      blocks: [
        { type: 'list', ordered: true, items: ['拿 16 個真的重量，再讓生成器用 16 個 z 做出 16 個假的。', '固定生成器，依判別器的損失，調整判別器一步。', '抽 16 個新的 z，做出新的假資料，交給判別器評分。', '固定判別器，依生成器的損失，調整生成器一步。梯度會先穿過判別器，才傳到生成器：判別器等於在告訴它「往大一點走，會更像真的」。', '換下一批，重複幾千回合。'] },
        { type: 'p', text: '兩邊輪流，而且一次只動一邊。生成完成後，判別器就可以丟掉；要產生新資料，只需要抽 z、跑一次生成器。這也是 GAN 最大的優點：一次就產生，很快。' },
      ],
    },
    {
      id: 'gen04-trouble', title: '從曲線看出訓練不穩定',
      blocks: [
        { type: 'p', text: '同樣的網路、同樣的資料，只改兩邊的學習率，結果可以完全不同。下面三種設定都練一次，先看兩條損失，再切到「做出來的數字」：' },
        { type: 'example', id: 'gen04-x-trouble' },
        { type: 'table', head: ['設定', '學習率（生成器、判別器）', '生成器損失', '判別器損失', '落在小顆', '落在大顆'], rows: [
          ['勢均力敵（種子 1）', '0.5、0.1', '0.73', '1.38', '44%', '46.5%'], ['判別器學得快（種子 3）', '0.1、1', '1.14', '0.97', '0%', '99.5%'], ['兩邊都走太大步（種子 3）', '1、0.5', '6.94', '0.04', '0%', '0%'],
        ] },
        { type: 'p', text: '第三種最容易認：判別器的損失掉到接近 0，生成器的損失一路往上。生成器一步跨太大，跑到離真資料很遠的地方；判別器一眼就認出來，在那裡說「假的」說得非常肯定，曲線變得很平，幾乎沒有斜率可以告訴生成器該往哪裡走。它就回不來了。' },
        { type: 'p', text: '第二種從曲線只看得出「判別器佔上風」：判別器 0.97，比 1.39 低；生成器 1.14，比 0.69 高。兩條線都很平穩，看起來甚至像是練好了。真正的問題要看產出才知道。' },
      ],
    },
    {
      id: 'gen04-collapse', title: '模式崩潰：只會做一種',
      blocks: [
        { type: 'p', text: '切到「做出來的數字」，第二種設定的生成器，200 個數字有 199 個擠在大顆那一邊，一顆小顆的都沒有。這叫模式崩潰（mode collapse）：資料有好幾種樣子（mode），生成器卻只學會其中一種。不同的 z，做出幾乎一樣的東西。' },
        { type: 'p', text: '為什麼會這樣？生成器的損失只問「每一個假的，像不像真的」，沒有問「合起來，種類夠不夠多」。如果大顆那邊暫時比較容易過關，把所有的 z 都變成大顆就是划算的。判別器之後會發現大顆裡有太多假的，於是壓低那裡的分數；生成器有時會整批搬到小顆那邊，過一陣子再搬回來，兩邊繞圈子。' },
        { type: 'p', text: '把種子換成 1、2、4、5，同一個設定會有不同的結果：種子 1 和 2 兩座山都在，種子 4 崩潰到小顆，種子 5 到最後整批跑到外面。這就是 GAN 有名的不穩定：不是設定錯了一定會壞，而是每次練，結果可能都不一樣。「勢均力敵」的設定也不保證完美，種子 5 會偏到大顆那邊。' },
        { type: 'table', head: ['看到什麼', '可能的問題', '可以試的調整'], rows: [['判別器損失接近 0，生成器損失一直升高', '判別器太強，或生成器走太大步', '調低學習率；讓判別器弱一點，例如加一點雜訊、少練幾步'], ['損失平穩，但產出彼此太像', '模式崩潰', '看一整批產出的多樣性；讓判別器一次看一批，或改用其他目標函數'], ['兩條線大幅來回震盪', '兩邊互相追趕，停不下來', '調低學習率；把最近多步的權重平均，再拿來生成']] },
        { type: 'callout', tone: 'tip', title: '先看產出，再看曲線', text: '固定一組 z，每隔幾百回合就用它們做一批結果，存下來比較。曲線告訴你誰佔上風，只有產出會告訴你種類還在不在。' },
      ],
    },
    {
      id: 'gen04-told', title: '條件 GAN：指定要哪一種',
      blocks: [
        { type: 'p', text: '到目前為止，要小顆還是大顆，由亂數決定。條件 GAN（conditional GAN）讓你指定。做法是把想要的類別，同時告訴兩邊：生成器收到 z 和「小顆」，判別器收到重量和「小顆」。判別器要回答的變成：「這是真的小顆嗎？」就算做出一顆完美的大顆，只要要求的是小顆，也算假的。' },
        { type: 'example', id: 'gen04-x-told' },
        { type: 'p', text: '訓練完，要求小顆，200 個全部落在小顆；要求大顆，也全部落在大顆。這裡還有一個附帶的好處：兩種類別都被要求到，生成器就不能只做一種。但同一個類別裡面，還是可能崩潰，例如每一顆小顆的都一樣重。' },
        { type: 'p', text: '代價是訓練資料要有標籤。條件也不一定是類別，可以是一句話、一張草圖，或一張低解析度的圖。' },
      ],
    },
    {
      id: 'gen04-compare', title: '和擴散模型比一比',
      blocks: [
        { type: 'p', text: 'GEN01 提過擴散模型：把資料加上雜訊，再學著一步步去掉，GEN05 會詳細說明。兩種都能做出清楚的結果，取捨卻不同：' },
        { type: 'table', head: ['', 'GAN', '擴散模型'], rows: [['產生一個樣本', '生成器跑一次，很快', '網路要跑很多步，比較慢'], ['品質', '可以很清晰', '可以很清晰，細節和構圖常常更好'], ['多樣性', '可能模式崩潰，少掉一些種類', '通常比較完整'], ['訓練', '兩個網路互相拉扯，不穩定，損失難判讀', '一個網路，固定的目標，穩定得多'], ['適合', '需要即時、反覆產生的地方，例如放大圖片、把頻譜變成聲音', '重視品質和種類，可以多等一下的地方']] },
        { type: 'p', text: '這張表說的是一般的傾向，不是定理。兩邊都有改良的方法，例如減少擴散模型的步數，也有模型把判別器加進擴散模型裡，一起訓練。' },
        { type: 'callout', tone: 'note', title: '本課算的是小模型', text: '這裡的生成器一次只做一個數字，是為了讓你看得到整個分布。真正的 GAN 一次產生整張圖或一段聲音，網路大得多，但兩條損失、模式崩潰和條件的道理是一樣的。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen04-q-see', prompt: '生成器怎麼知道自己做的資料哪裡不像？',
      options: ['直接和真資料逐筆比較', '從判別器的評分傳回來的梯度', '由人一筆一筆標記', '從 z 的大小判斷'],
      answer: 1, explanation: '生成器看不到真資料。判別器看過真的和假的，它的評分對輸入有斜率，順著斜率就知道往哪個方向改會更像真的。',
    },
    {
      id: 'gen04-q-half', prompt: '訓練很久之後，判別器對所有資料都說 0.5 左右。最好的解讀是？',
      options: ['判別器壞了，要重新訓練', '生成器一定發生了模式崩潰', '學習率太大', '判別器分不出真假，這是理想的結果，但還要看產出確認'],
      answer: 3, explanation: '全部 0.5 表示真假混在一起分不開，損失會停在 ln 2 和 2 ln 2 附近。不過判別器太弱也會這樣，所以還是要看產出。',
    },
    {
      id: 'gen04-q-collapse', prompt: '哪一個現象最能說明模式崩潰？',
      options: ['用 100 個不同的 z，做出來的臉幾乎都是同一張', '生成器的損失每回合上下跳動', '做出來的圖每一張都很模糊', '判別器的損失是 1.39'],
      answer: 0, explanation: '模式崩潰是多樣性的問題：不同的輸入得到幾乎相同的輸出。每一張單獨看，可能都很清楚。',
    },
    {
      id: 'gen04-q-curve', prompt: '判別器的損失從 1.3 一路掉到 0.02，生成器的損失從 0.8 升到 7。接下來最合理的做法是？',
      options: ['繼續練，生成器遲早會追上', '把判別器的學習率調高', '調低學習率，或讓判別器弱一點，再重新訓練', '把 z 固定成同一個數字'],
      answer: 2, explanation: '判別器太有把握時，生成器收到的梯度沒有用處，繼續練通常追不回來。要讓兩邊的程度接近，比賽才有意義。',
    },
    {
      id: 'gen04-q-told', prompt: '條件 GAN 裡，如果只把類別告訴生成器，沒有告訴判別器，會怎樣？',
      options: ['效果一樣，判別器不需要知道', '判別器會自動猜到類別', '生成器會停止訓練', '生成器可以不理會類別，因為做錯類別也不會被扣分'],
      answer: 3, explanation: '判別器不知道要求的是什麼，就只能判斷「像不像橘子」。要求小顆卻做出大顆，也會被當成真的，生成器沒有理由聽話。',
    },
    {
      id: 'gen04-q-diffusion', prompt: '要在手機上即時把模糊的影片變清楚，每秒 30 張。只看產生的速度，哪一種比較有利？',
      options: ['GAN，因為生成器只要跑一次', '擴散模型，因為步數多比較準', '兩種一樣快', '都不行，生成模型不能處理影片'],
      answer: 0, explanation: 'GAN 一次就產生結果，適合即時的工作。擴散模型要跑很多步，除非用特別減少步數的版本。',
    },
  ],
  ml: {
    datasets: [oranges],
    explorers: [
      {
        type: 'duel', id: 'gen04-x-duel', title: '兩個網路比賽做橘子', views: ['numbers', 'losses', 'table'], ...from, settings: [even],
        description: '上圖比較真資料和生成器的產出，下圖是判別器在每個重量給的機率。訓練時看長條怎麼移動。',
      },
      {
        type: 'duel', id: 'gen04-x-trouble', title: '三種學習率，三種結果', views: ['losses', 'numbers'], ...from, settings: [even, strong, hasty],
        description: '先看兩條線離虛線多遠，再看產出。換種子，看同一個設定會不會每次都一樣。',
      },
      {
        type: 'duel', id: 'gen04-x-told', title: '指定要小顆還是大顆', views: ['numbers', 'losses'], ...from, settings: [{ ...even, label: '條件 GAN', told: true }],
        description: '兩邊都知道要求的是哪一種。判別器現在有兩條曲線，一種要求一條。',
      },
    ],
    exercises: [
      {
        id: 'gen04-m-loss', kind: 'table', title: '練習一：從判別器的回答算損失',
        statement: '判別器看了兩顆真的，說 0.8 和 0.5；看了兩顆假的，說 0.2 和 0.5。已知 ln 0.8 ≈ −0.2231，ln 0.5 ≈ −0.6931，ln 0.2 ≈ −1.6094。（誤差 0.005 以內都算對。）',
        blanks: [
          { id: 'd', label: '判別器的損失', query: { of: 'judge-loss', real: [0.8, 0.5], made: [0.2, 0.5] }, answer: 0.9163, tolerance: 0.005 },
          { id: 'g', label: '生成器的損失', query: { of: 'make-loss', made: [0.2, 0.5] }, answer: 1.1513, tolerance: 0.005 },
          { id: 'even', label: '如果四個回答都是 0.5，判別器的損失', query: { of: 'judge-loss', real: [0.5, 0.5], made: [0.5, 0.5] }, answer: 1.3863, tolerance: 0.005 },
        ],
        hints: ['真的用 −ln D，假的用 −ln(1 − D)，各自平均再相加。', '生成器只看假的：−ln D 的平均。'],
        explanation: '真的：（0.2231 ＋ 0.6931）÷ 2 ＝ 0.4581。假的：1 − 0.2 ＝ 0.8、1 − 0.5 ＝ 0.5，平均也是 0.4581。合起來 0.9163。生成器是（1.6094 ＋ 0.6931）÷ 2 ＝ 1.1513。全部 0.5 時是 2 × 0.6931。',
        mistakes: [
          { answer: { d: '1.6094', g: '1.1513', even: '1.3863' }, why: '假的那一半要用 1 − D，不是 D。' },
          { answer: { d: '0.9163', g: '0.4581', even: '1.3863' }, why: '生成器希望判別器說「是真的」，所以用 −ln D，不是 −ln(1 − D)。' },
        ],
      },
      {
        id: 'gen04-m-read', kind: 'table', title: '練習二：換一個種子，找出問題',
        statement: '在「三種學習率，三種結果」選「判別器學得快」，把亂數種子改成 4，訓練完讀出數字。百分比只填數字，例如 44。（損失誤差 0.01、百分比誤差 1 以內都算對。）',
        blanks: [
          { id: 'g', label: '生成器最近的平均損失', query: { of: 'duel-end', ...from, setting: { ...strong, seed: 4 }, what: 'generator' }, answer: 1.18, tolerance: 0.01 },
          { id: 'small', label: '落在小顆的範圍（%）', query: { of: 'duel-end', ...from, setting: { ...strong, seed: 4 }, what: { percent: 0 } }, answer: 100, tolerance: 1 },
          { id: 'large', label: '落在大顆的範圍（%）', query: { of: 'duel-end', ...from, setting: { ...strong, seed: 4 }, what: { percent: 1 } }, answer: 0, tolerance: 1 },
        ],
        hints: ['先選訓練設定，再改種子；選設定時，種子會回到那個設定原本的數字。', '百分比在最下面的表格，看「生成器」那一欄。'],
        explanation: '種子 3 幾乎全部擠到大顆，種子 4 全部擠到小顆。崩潰到哪一邊，由起點決定。損失卻差不多：只看曲線，分不出少了哪一種。',
        mistakes: [
          { answer: { g: '1.14', small: '0', large: '99.5' }, why: '這是種子 3 的結果，要把種子改成 4。' },
          { answer: { g: '1.18', small: '50', large: '50' }, why: '讀到「真實資料」那一欄了，要看「生成器」。' },
        ],
      },
      {
        id: 'gen04-m-doctor', kind: 'classify', title: '練習三：替訓練看病',
        statement: '五位同學描述自己的 GAN，最可能是哪一種情況？',
        categories: ['大致健康', '判別器太強', '模式崩潰'],
        items: [
          { id: 'gen04-d-shoes', text: '資料有 10 種鞋子，做出 1,000 張圖，全部都是白色球鞋，每一張都很清楚', answer: 2, why: '單張品質好，種類卻只剩一種。' },
          { id: 'gen04-d-zero', text: '判別器損失 0.001，生成器損失 9，圖從第 500 回合起就沒有再變過', answer: 1, why: '判別器非常有把握，生成器收不到有用的梯度。' },
          { id: 'gen04-d-fine', text: '兩條損失在 0.7 和 1.4 附近跳動，做出來的字母 26 個都有', answer: 0, why: '損失接近分不出真假的值，而且種類完整。' },
          { id: 'gen04-d-switch', text: '前 100 回合只做數字 3，接下來 100 回合只做數字 8，然後又換回 3', answer: 2, why: '每個時候都只會一種，判別器一抓到就整批搬家，也是模式崩潰。' },
          { id: 'gen04-d-acc', text: '判別器的正確率一直是 100%，做出來的圖仍然是雜訊', answer: 1, why: '判別器一開始就贏太多，生成器沒有機會學。' },
        ],
        hints: ['先看一整批產出的種類，再看損失。', '損失平穩，不代表種類完整。'],
        explanation: '判別器太強，看得到的是曲線：一條接近 0，一條很高。模式崩潰要看產出：每一張都像真的，合起來卻太像。',
        mistakes: [
          { answer: { 'gen04-d-shoes': '0', 'gen04-d-zero': '1', 'gen04-d-fine': '0', 'gen04-d-switch': '0', 'gen04-d-acc': '1' }, why: '圖很清楚不等於健康；只做得出一種，是模式崩潰。' },
          { answer: { 'gen04-d-shoes': '2', 'gen04-d-zero': '2', 'gen04-d-fine': '0', 'gen04-d-switch': '2', 'gen04-d-acc': '2' }, why: '判別器損失接近 0、正確率 100%，問題在兩邊實力差太多，還談不上種類。' },
        ],
      },
      {
        id: 'gen04-m-pick', kind: 'classify', title: '練習四：GAN 還是擴散模型？',
        statement: '只依本課的取捨，下面的需求，比較適合先考慮哪一種？',
        categories: ['GAN', '擴散模型'],
        items: [
          { id: 'gen04-p-live', text: '視訊會議中，每秒把 30 張低解析度畫面即時放大', answer: 0, why: '要即時，一次就產生的生成器有利。' },
          { id: 'gen04-p-poster', text: '依一句話設計海報，等 20 秒沒關係，但希望每次都有不同的構圖', answer: 1, why: '可以等，又重視品質和種類。' },
          { id: 'gen04-p-team', text: '團隊第一次訓練生成模型，最怕練到一半整個壞掉', answer: 1, why: '擴散模型只有一個網路和固定的目標，訓練穩定得多。' },
          { id: 'gen04-p-voice', text: '導航裝置要在很小的晶片上，立刻把頻譜變成聲音', answer: 0, why: '算力小、又要立刻出聲，跑一次就完成比較合適。' },
        ],
        hints: ['先問：能不能等？', '再問：比較怕少掉種類，還是比較怕慢？'],
        explanation: '需要即時或算力很小，先考慮 GAN；重視種類、品質和訓練穩定，先考慮擴散模型。實際選擇時，還要看有沒有現成的模型、資料量和測試結果。',
        mistakes: [
          { answer: { 'gen04-p-live': '1', 'gen04-p-poster': '1', 'gen04-p-team': '1', 'gen04-p-voice': '1' }, why: '擴散模型要跑很多步，每秒 30 張和小晶片都很吃力。' },
          { answer: { 'gen04-p-live': '0', 'gen04-p-poster': '0', 'gen04-p-team': '0', 'gen04-p-voice': '0' }, why: 'GAN 很快，但訓練不穩定，也可能少掉一些種類。' },
        ],
      },
    ],
  },
};
