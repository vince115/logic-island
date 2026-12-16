import type { LessonContent } from '../schema';
import type { BudgetQuery, ScalingExplorer } from '@/lib/ml/budget';

/**
 * LLM06 規模法則與運算預算. An ml-explorer lesson (scaling-budget: the scaling explorer, docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md
 * §15.4 A), with no programs: the blueprint's exercises are calculations. The law's coefficients are the lesson's own and no
 * real model's; the page says so beside every chart. tests/llm06-facts.test.ts holds the prose to the engine.
 *
 * Sources of the statements about real models: Kaplan et al. 2020 (arXiv 2001.08361, §2.1: 6 operations per parameter and token),
 * Hoffmann et al. 2022 (arXiv 2203.15556, abstract and table 1: two models of the same compute), Besiroglu et al. 2024
 * (arXiv 2404.10102: the published fit of the third approach is flawed, so its numbers are not quoted), Sardana et al. 2023
 * (arXiv 2401.00448: with inference counted the best model is smaller; 2 operations per parameter and token).
 */
const steps = (from: number, to: number) => { const out: number[] = []; for (let k = from; k <= to; k++) for (const m of ['1', '1.5', '2', '3', '5', '7']) out.push(Number(`${m}e${k}`)); return out; };
const LAW: ScalingExplorer['law'] = { floor: 2, a: 400, p: 0.35, b: 1200, q: 0.35 }, SIZES = steps(8, 12), TOKENS = steps(10, 13);
const flops = (params: number, tokens: number, use: 'train' | 'answer', unit: number): BudgetQuery => ({ of: 'flops', params, tokens, use, unit });
const reads = (params: number): BudgetQuery => ({ of: 'budget', law: LAW, sizes: SIZES, budget: 1e23, answers: 1e12, what: 'tokens', params, unit: 1e12 });
const best = (budget: number, answers: number, unit: number): BudgetQuery => ({ of: 'budget', law: LAW, sizes: SIZES, budget, answers, what: 'best', unit });

export const LLM06: LessonContent = {
  lessonId: 'LLM06',
  motivation: '三個學校合起來，借到一段機器時間，總共可以做 10²³ 次運算，想訓練一個自己的語言模型。第一個人說：「做大一點，7000 億個參數，大的比較聰明。」第二個人說：「小一點，10 億個參數就好，多讀一些書。」兩邊都有道理，可是機器時間只有一份。錢還沒花之前，能不能先算出哪一個比較好？這一課用一個簡單的公式，把參數量、讀過的文字、運算量和損失連在一起，最後再把「模型做好之後要回答很多問題」也算進去。',
  sections: [
    {
      id: 'llm06-count', title: '參數、token、運算量',
      blocks: [
        { type: 'p', text: '訓練一個模型，有兩個數字可以自己決定。參數量是模型裡可以調整的數字有幾個。訓練 token 數是模型總共讀過幾個 token，同一段文字讀兩次，就算兩次。' },
        { type: 'p', text: '這兩個數字決定了運算量。運算量用 FLOPs 計算，也就是加法、乘法這類浮點數運算總共做幾次。常用的粗估是：' },
        { type: 'list', items: ['訓練：6 × 參數量 × 訓練 token 數', '回答：2 × 參數量 × 回答時處理的 token 數'] },
        { type: 'p', text: '為什麼是 6？每讀一個 token，前向計算時每個參數大約用到一次乘法、一次加法，是 2 次。訓練還要反向傳播，大約是前向的兩倍，再加 4 次，合起來 6 次。回答時不必反向傳播，所以只有 2。這個算法來自 2020 年 Kaplan 等人的論文。' },
        { type: 'table', head: ['參數量', '訓練 token 數', '6 × 參數量 × token 數'], rows: [
          ['10⁹', '10¹²', '6 × 10²¹'],
          ['10¹⁰', '10¹²', '6 × 10²²'],
          ['10¹¹', '10¹¹', '6 × 10²²'],
        ] },
        { type: 'p', text: '數字太大時，先處理前面的數，再把 10 的次方相加。例如 6 × 10¹⁰ × 10¹²：次方是 10 + 12 = 22，所以是 6 × 10²²。第二列和第三列的模型差了 10 倍，運算量卻一樣，因為第三列讀的文字少了 10 倍。' },
        { type: 'callout', tone: 'warning', title: 'FLOPs 和 FLOP/s 不一樣', text: 'FLOPs 是總共做幾次，像路程。FLOP/s 是一秒做幾次，像速度。假設一組機器實際上每秒做 10¹⁷ 次，10²³ 次就要 10⁶ 秒，大約 12 天。廣告上的速度通常是最高值，實際訓練時達不到。' },
        { type: 'p', text: '這個粗估沒有算進注意力、記憶體與批次的影響，所以只適合看數量級：是 10²² 還是 10²³。要排工作時間或估費用，得實際量一小段。' },
      ],
    },
    {
      id: 'llm06-curve', title: '損失怎麼隨規模下降',
      blocks: [
        { type: 'p', text: '模型變大，或讀得更多，平均損失（就是 LLM05 的交叉熵）通常會下降，而且下降的樣子很規律。研究的人把它寫成這樣的形狀：' },
        { type: 'p', text: '損失 = 固定的部分 + 參數量造成的部分 + token 數造成的部分' },
        { type: 'p', text: '固定的部分降不下去：文字本來就有猜不準的地方。後面兩部分會隨著規模變小，規律是「每變成 10 倍，就乘上同一個比例」。這種規律叫做冪律。' },
        { type: 'p', text: '下面的探索器照這個形狀算。先用一般座標看：左邊掉得很快，右邊幾乎是平的。' },
        { type: 'example', id: 'llm06-x-law' },
        { type: 'p', text: '讀 10¹² 個 token 時，參數從 10⁸ 變成 10⁹，損失從 2.710 降到 2.359，少了 0.351。從 10¹¹ 變成 10¹²，一樣是 10 倍，損失只從 2.132 降到 2.101，少了 0.031。越後面，同樣的倍數換到的進步越少。' },
        { type: 'p', text: '一般座標有個問題：從 10⁸ 到 10¹¹ 的點全部擠在最左邊。把「座標軸」換成對數座標，每往右一格就是 10 倍，點就散開了。再把「看哪個數字」換成「扣掉固定的部分」，會看到一條直線。' },
        { type: 'list', ordered: true, items: [
          '兩軸都是對數座標時，冪律是直線。每變成 10 倍，這一項就變成原來的 0.447 倍。',
          '如果看整個損失，線會往右慢慢變平，因為固定的部分不會縮小。',
          '直線只說明量過的範圍。往右延長到沒有試過的大小，只是猜測。',
        ] },
        { type: 'callout', tone: 'note', title: '這些係數是課程自己選的', text: '探索器用的是「固定的部分 2，加上 400 ÷ 參數量的 0.35 次方，加上 1200 ÷ token 數的 0.35 次方」。形狀和論文用的一樣，數字不是。真實的係數要用很多次訓練量出來，而且換了資料或模型就會改變。' },
      ],
    },
    {
      id: 'llm06-budget', title: '一份預算，怎麼分',
      blocks: [
        { type: 'p', text: '回到三個學校的 10²³ 次。參數量定了，能讀的 token 數也就定了：用 10²³ 除以「6 × 參數量」。模型越大，讀得越少。' },
        { type: 'example', id: 'llm06-x-budget' },
        { type: 'p', text: '第一個人的 7 × 10¹¹ 個參數，只讀得起 2.38 × 10¹⁰ 個 token，損失 2.309。第二個人的 10⁹ 個參數，能讀 1.67 × 10¹³ 個，損失 2.311。兩邊幾乎一樣差：一個讀太少，一個裝不下。中間的 3 × 10¹⁰ 讀 5.56 × 10¹¹ 個，損失 2.179，是這份預算最好的。' },
        { type: 'p', text: '在固定的訓練運算量下，讓損失最低的分配方式，叫做 compute-optimal。看圖時注意兩件事：' },
        { type: 'list', items: [
          '最低點附近很平，差一點的大小幾乎一樣好。2 × 10¹⁰ 的損失是 2.180，只差不到 0.001。所以不必追求剛剛好，避開兩端比較重要。',
          '預算變大，最好的模型跟著變大，讀的也變多。把總運算量從 10²¹ 換成 10²³，多了 100 倍，最好的參數量從 3 × 10⁹ 變成 3 × 10¹⁰，token 數從 5.56 × 10¹⁰ 變成 5.56 × 10¹¹，兩個都是 10 倍。',
        ] },
        { type: 'p', text: '2022 年 Hoffmann 等人的論文，在真實的模型上看到類似的情形：參數量和 token 數大約要一起等比例增加。他們用差不多的訓練運算量，比較 2800 億個參數、讀 3000 億個 token 的模型，和 700 億個參數、讀 1.4 兆個 token 的模型。比較小、讀得比較多的那個，測驗表現更好。' },
        { type: 'callout', tone: 'warning', title: '不要背「每個參數配幾個 token」', text: '這裡最好的點，大約是每個參數 18.5 個 token，很像網路上常見的「20 個」。這只是課程剛好選了這樣的係數，不能當成佐證。後來也有研究指出，那篇論文其中一種估計係數的方法有問題。比例會隨資料、模型和計算方法改變，值得記住的是「兩個要一起增加」。' },
      ],
    },
    {
      id: 'llm06-serve', title: '模型做好之後，還要回答問題',
      blocks: [
        { type: 'p', text: '訓練只做一次，回答卻是天天要做。參數越多，每回答一個 token 就越貴。假設同一筆運算量要同時付訓練和回答，回答越多，能拿來讀書的就越少。' },
        { type: 'example', id: 'llm06-x-serve' },
        { type: 'table', head: ['之後要回答的 token', '最好的參數量', '能讀的 token', '損失'], rows: [
          ['不回答', '3 × 10¹⁰', '5.56 × 10¹¹', '2.179'],
          ['10¹²', '1.5 × 10¹⁰', '7.78 × 10¹¹', '2.192'],
          ['10¹³', '3 × 10⁹', '2.22 × 10¹²', '2.250'],
        ] },
        { type: 'p', text: '回答越多，最好的模型越小，而且讀得更多。小模型把省下來的運算量拿去讀書，補回一部分損失。2023 年 Sardana 等人的研究把回答的需求算進去，也得到一樣的方向。' },
        { type: 'p', text: '選到太大的模型時，表格會寫「預算不夠」。例如要回答 10¹³ 個 token，10¹⁰ 個參數光是回答就要 2 × 10²³ 次，超過全部的預算。再把總運算量換成 10²¹，列出的大小就全部都負擔不起了。' },
        { type: 'callout', tone: 'tip', title: '先問用途，再決定大小', text: '只用幾次的研究模型，可以照訓練的最低點選。每天有很多人用的模型，通常值得選小一點、多讀一點。' },
      ],
    },
    {
      id: 'llm06-limits', title: '這樣算，還缺什麼',
      blocks: [
        { type: 'p', text: '損失低，不等於有用。這個公式只預測「猜下一個 token 猜得多準」，不會告訴你模型會不會算數、會不會亂編答案。做決定時還要看這些：' },
        { type: 'table', head: ['公式沒有算的事', '為什麼重要'], rows: [
          ['記憶體', '參數要放得進機器。放不下時，運算量夠也不能用'],
          ['資料夠不夠', '預算讀得起 10¹³ 個 token，不代表真的有那麼多不同的好文字。同一段讀很多次，效果不會一直增加'],
          ['資料的品質', '公式假設讀的都是同一類文字。LLM05 的清理與去重會改變整條曲線'],
          ['回答的速度', '人在等答案。比較小的模型通常也比較快'],
          ['實際的工作表現', '要用自己的工作題目測，不能只看損失'],
        ] },
        { type: 'p', text: '所以正確的用法是：先用粗估刪掉明顯不合理的選擇，再訓練幾個小的來量自己的曲線，最後才決定要花大錢的那一次。' },
        { type: 'p', text: '下面換一份比較小的預算，給練習三使用。先猜三種回答量各自最好的大小，再操作。' },
        { type: 'example', id: 'llm06-x-practice' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'llm06-q-six', prompt: '粗估訓練運算量的「6 × 參數量 × token 數」，6 是怎麼來的？',
      options: ['模型有 6 層', '每個 token 平均有 6 個字元', '前向大約 2 次，反向大約 4 次', '同一份資料讀 6 次'],
      answer: 2, explanation: '每個 token、每個參數，前向大約一次乘法加一次加法，反向傳播大約是前向的兩倍。層數已經包含在參數量裡；資料讀幾次，算在 token 數裡。',
    },
    {
      id: 'llm06-q-same', prompt: '兩個模型的訓練運算量相同。甲的參數是乙的 5 倍，乙讀的 token 是甲的幾倍？',
      options: ['5 倍', '一樣多', '30 倍', '五分之一'],
      answer: 0, explanation: '運算量是 6 × 參數量 × token 數。乘積相同時，參數少 5 倍，就能讀 5 倍的 token。',
    },
    {
      id: 'llm06-q-line', prompt: '把某一項畫在兩軸都是對數的圖上，得到一條往下的直線。這代表什麼？',
      options: ['每增加一樣多的參數，就減少一樣多的損失', '損失很快會變成 0', '再大 1000 倍，也一定會照同一條線下降', '參數量每變成同樣的倍數，這一項就乘上同樣的比例'],
      answer: 3, explanation: '對數座標上，走一樣的距離代表乘上一樣的倍數。一般座標上的直線才是「增加一樣多，減少一樣多」。沒有量過的範圍，圖並沒有保證。',
    },
    {
      id: 'llm06-q-flat', prompt: '同一份預算下，參數量 2 × 10¹⁰ 的損失是 2.180，3 × 10¹⁰ 是 2.179。小的那個回答比較便宜。比較合理的決定是？',
      options: ['一定要選 3 × 10¹⁰，因為它的損失最低', '選 2 × 10¹⁰ 也很合理，因為最低點附近很平，差距很小', '兩個都不選，改用 10¹² 個參數', '這個差距代表公式算錯了'],
      answer: 1, explanation: '最低點附近很平，這樣的差距比粗估本身的誤差還小。這時可以用別的理由決定，例如回答的成本或記憶體。',
    },
    {
      id: 'llm06-q-more-data', prompt: '運算量固定。一個很大的模型讀得太少，損失偏高。哪一個改法最可能有幫助？',
      options: ['把參數再加 10 倍', '維持參數量，並且減少 token', '縮小模型，把省下的運算量拿去多讀 token', '把學習率設成 0'],
      answer: 2, explanation: '問題出在讀得太少。運算量固定時，縮小模型才有空間多讀。再放大模型只會讀得更少。',
    },
    {
      id: 'llm06-q-serve', prompt: '同一筆運算量要付訓練和回答。預計的回答量增加 10 倍，最好的參數量通常怎麼變？',
      options: ['變小', '變大', '不變，因為訓練和回答沒有關係', '一定變成原來的 10 倍'],
      answer: 0, explanation: '每個回答的 token 都要付 2 × 參數量。回答越多，大模型越吃虧，最好的大小就往小的方向移動。',
    },
    {
      id: 'llm06-q-claim', prompt: '朋友說：「課程的圖顯示每個參數約 18.5 個 token 最好，所以證明了 20 個是對的。」問題出在哪裡？',
      options: ['18.5 和 20 差太多', '18.5 應該換成 FLOPs 才能比', '沒有問題，兩個數字很接近', '係數是課程自己選的，算出來的比例不能證明真實模型的情形'],
      answer: 3, explanation: '換一組係數，比例就會跟著變。自訂的例子可以說明道理，不能當成真實模型的證據。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'scaling', id: 'llm06-x-law', title: '損失隨規模下降', views: ['curve'],
        description: '先看一般座標，再把兩軸換成對數座標，最後只看參數量的那一項。也可以換成沿著訓練 token 數看。',
        law: LAW, sizes: SIZES, tokens: TOKENS, budgets: [1e23], answers: [0], size: 1e10, read: 1e12,
      },
      {
        type: 'scaling', id: 'llm06-x-budget', title: '三個學校的預算', views: ['budget'],
        description: '先看第一個人要的 7 × 10¹¹，再選第二個人要的 10⁹，最後找最低點。接著換總運算量，看最好的大小怎麼移動。',
        law: LAW, sizes: SIZES, tokens: TOKENS, budgets: [1e23, 1e21, 1e22, 1e24], answers: [0], size: 7e11, read: 1e12,
      },
      {
        type: 'scaling', id: 'llm06-x-serve', title: '加上回答的運算量', views: ['budget'],
        description: '總運算量先不動，把回答量從不回答換成 10¹²，再換成 10¹³，看最好的大小往哪裡移。',
        law: LAW, sizes: SIZES, tokens: TOKENS, budgets: [1e23, 1e21], answers: [0, 1e12, 1e13], size: 1e10, read: 1e12,
      },
      {
        type: 'scaling', id: 'llm06-x-practice', title: '另一份預算', views: ['budget'],
        description: '總運算量固定是 3 × 10²² 次。換三種回答量，找出各自最好的大小。',
        law: LAW, sizes: SIZES, tokens: TOKENS, budgets: [3e22], answers: [0, 3e12, 1e13], size: 1e8, read: 1e12,
      },
    ],
    exercises: [
      {
        id: 'llm06-m-flops', kind: 'table', title: '練習一：算運算量',
        statement: '一個模型有 2 × 10¹⁰ 個參數，訓練時讀 3 × 10¹² 個 token。用粗估的公式，填入 10 的次方前面的數。',
        blanks: [
          { id: 'train', label: '訓練的運算量，是幾 × 10²³', query: flops(2e10, 3e12, 'train', 1e23), answer: 3.6, tolerance: 0.01 },
          { id: 'twice', label: '參數量變成 2 倍、token 數不變，是幾 × 10²³', query: flops(4e10, 3e12, 'train', 1e23), answer: 7.2, tolerance: 0.01 },
          { id: 'answer', label: '原本的模型，回答 10¹² 個 token，是幾 × 10²²', query: flops(2e10, 1e12, 'answer', 1e22), answer: 4, tolerance: 0.01 },
        ],
        hints: ['6 × 2 × 3 = 36，次方是 10 + 12 = 22。', '36 × 10²² 就是 3.6 × 10²³。', '回答時用 2，不是 6。'],
        explanation: '訓練：6 × 2 × 10¹⁰ × 3 × 10¹² = 36 × 10²² = 3.6 × 10²³。參數量變 2 倍，運算量也變 2 倍，是 7.2 × 10²³。回答：2 × 2 × 10¹⁰ × 10¹² = 4 × 10²²。',
        mistakes: [
          { answer: { train: '36', twice: '72', answer: '4' }, why: '36 × 10²² 要換成 10²³ 的幾倍，所以是 3.6。' },
          { answer: { train: '1.2', twice: '2.4', answer: '4' }, why: '訓練用 6，不是 2：反向傳播也要算。' },
          { answer: { train: '3.6', twice: '7.2', answer: '12' }, why: '回答時沒有反向傳播，用 2，不是 6。' },
        ],
      },
      {
        id: 'llm06-m-share', kind: 'table', title: '練習二：先留下回答的份',
        statement: '總運算量是 10²³ 次，之後要回答 10¹² 個 token。用「加上回答的運算量」的設定，先自己算前兩格，再用探索器核對並填第三格。',
        blanks: [
          { id: 'large', label: '2 × 10¹⁰ 個參數，能讀幾 × 10¹² 個 token', query: reads(2e10), answer: 0.5, tolerance: 0.005 },
          { id: 'small', label: '10¹⁰ 個參數，能讀幾 × 10¹² 個 token', query: reads(1e10), answer: 1.333, tolerance: 0.005 },
          { id: 'best', label: '最好的參數量，是幾 × 10¹⁰', query: best(1e23, 1e12, 1e10), answer: 1.5, tolerance: 0.01 },
        ],
        hints: ['先算回答要多少：2 × 2 × 10¹⁰ × 10¹² = 4 × 10²²。', '剩下 6 × 10²²，再除以 6 × 2 × 10¹⁰。'],
        explanation: '2 × 10¹⁰ 個參數：回答用掉 4 × 10²²，剩 6 × 10²²，除以 1.2 × 10¹¹，是 5 × 10¹¹，也就是 0.5 × 10¹²。10¹⁰ 個參數：回答只用掉 2 × 10²²，剩 8 × 10²²，除以 6 × 10¹⁰，約是 1.333 × 10¹²。參數少一半，能讀的多了不只一倍。',
        mistakes: [
          { answer: { large: '0.833', small: '1.667', best: '3' }, why: '這是完全不回答的情形。要先扣掉回答的運算量。' },
          { answer: { large: '1.5', small: '4', best: '1.5' }, why: '剩下的要除以 6 × 參數量，不是 2 × 參數量。' },
        ],
      },
      {
        id: 'llm06-m-best', kind: 'table', title: '練習三：回答量改變，大小跟著變',
        statement: '用「另一份預算」的探索器，總運算量是 3 × 10²² 次。三種回答量，最好的參數量各是幾 × 10⁹？',
        blanks: [
          { id: 'none', label: '不回答', query: best(3e22, 0, 1e9), answer: 15, tolerance: 0.01 },
          { id: 'some', label: '回答 3 × 10¹² 個 token', query: best(3e22, 3e12, 1e9), answer: 3, tolerance: 0.01 },
          { id: 'many', label: '回答 10¹³ 個 token', query: best(3e22, 1e13, 1e9), answer: 1, tolerance: 0.01 },
        ],
        hints: ['圖上「最好」指著最低點，表格的說明欄也有標。', '1.5 × 10¹⁰ 就是 15 × 10⁹。'],
        explanation: '三個答案是 15、3、1（× 10⁹）。回答越多，最好的模型越小。回答 10¹³ 個 token 時，1.5 × 10¹⁰ 個參數光是回答就要 3 × 10²³，是整份預算的 10 倍。',
        mistakes: [
          { answer: { none: '1.5', some: '3', many: '1' }, why: '1.5 × 10¹⁰ 要換成 10⁹ 的幾倍，是 15。' },
          { answer: { none: '15', some: '15', many: '15' }, why: '回答也要付運算量，所以最好的大小會改變。' },
        ],
      },
      {
        id: 'llm06-m-enough', kind: 'classify', title: '練習四：粗估夠不夠回答這個問題',
        statement: '手上只有這一課的兩個粗估公式，也知道參數量、token 數與總運算量。下面的問題，哪些算得出來？',
        categories: ['粗估就算得出來', '還需要別的資料'],
        items: [
          { id: 'llm06-c-order', text: '訓練大約是 10²² 次還是 10²⁴ 次運算', answer: 0, why: '這是數量級的問題，6 × 參數量 × token 數就夠了。' },
          { id: 'llm06-c-memory', text: '模型放不放得進一張顯示卡', answer: 1, why: '公式沒有算記憶體。要知道每個參數用幾個位元組，以及計算時還要放什麼。' },
          { id: 'llm06-c-left', text: '扣掉回答之後，還剩多少運算量可以訓練', answer: 0, why: '總運算量減去 2 × 參數量 × 回答的 token 數。' },
          { id: 'llm06-c-days', text: '要訓練幾天', answer: 1, why: '還要知道機器實際上每秒做幾次。FLOPs 是總數，不是速度。' },
          { id: 'llm06-c-useful', text: '客服問答會不會答對', answer: 1, why: '運算量和損失都不能直接換成某項工作的答對率，要拿真的題目來測。' },
        ],
        hints: ['先看問題問的是總數，還是時間、容量、答對率。', '有兩題算得出來。'],
        explanation: '粗估可以回答「大約幾次」和「還剩幾次」。時間要機器的實際速度，記憶體要資料型別與執行方式，答對率要實際測驗。',
        mistakes: [
          { answer: { 'llm06-c-order': '0', 'llm06-c-memory': '1', 'llm06-c-left': '0', 'llm06-c-days': '0', 'llm06-c-useful': '1' }, why: 'FLOPs 是總共幾次。換成天數，還要除以每秒實際做幾次。' },
          { answer: { 'llm06-c-order': '0', 'llm06-c-memory': '0', 'llm06-c-left': '0', 'llm06-c-days': '1', 'llm06-c-useful': '1' }, why: '參數量能估出一部分記憶體，但還要知道每個參數用幾個位元組。' },
        ],
      },
    ],
  },
};
