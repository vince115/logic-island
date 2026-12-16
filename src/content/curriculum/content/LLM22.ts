import type { LessonContent } from '../schema';

/**
 * LLM22 推論與 KV Cache. An llm-explorer lesson (inference-lab: the inference explorer of LLM-4b, docs/curriculum/
 * LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 L), with no programs: reading the prompt and writing one token at a time, what a cache of keys and
 * values saves, places in a batch, and a small model that writes ahead. OPS07 teaches how many conversations fit on a card and measures the
 * two kinds of batching; this lesson is about why. The sentences, the chances of both models and the requests are the course's own (示意資料);
 * the counts, the schedule and the drafts are worked out on the page. tests/llm22-facts.test.ts holds the prose to the engine.
 *
 * Sources: Leviathan et al. 2022 (arXiv 2211.17192: min(1, p ÷ q), a refused token drawn again from max(0, p − q), the same distribution, and
 * the mean number of tokens under the simplifying assumption of independent, equal acceptance), Yu et al., Orca, OSDI 2022 (scheduling one
 * iteration at a time), Kwon et al. 2023 (2309.06180: the cache grows and is hard to manage), Ainslie et al. 2023 (2305.13245: query heads
 * that share keys and values).
 */
export const LLM22: LessonContent = {
  lessonId: 'LLM22',
  motivation: '你把 20 頁的會議紀錄貼給模型，請它寫摘要。畫面先停了好幾秒，什麼都沒有；第一個字出現之後，後面的字就一個接一個，很穩定地冒出來。為什麼一開始要等，後來又不用？同一台伺服器要服務很多人時，又是誰在等誰？',
  sections: [
    {
      id: 'llm22-two', title: '讀一次，寫很多次',
      blocks: [
        { type: 'p', text: '用訓練好的模型產生回答，叫做推論。LLM07 說過，模型一次只寫一個 token，寫完再接回去，寫下一個。這個過程分成兩個階段：' },
        { type: 'table', head: ['', 'prefill（讀提示）', 'decode（逐字寫）'], rows: [
          ['做什麼', '把整段提示讀完，寫出第一個 token', '讀剛寫的那一個，再寫下一個'],
          ['一次處理', '提示的全部位置，可以同時算', '一個位置，不能提前算'],
          ['執行幾次', '1 次', '回答有幾個 token，大約就幾次'],
          ['使用者的感覺', '第一個字要等多久', '後面的字出現得多快'],
        ] },
        { type: 'p', text: '提示越長，prefill 越久；回答越長，decode 越多次。會議紀錄很長、摘要很短，所以主要在等 prefill。反過來，請模型寫一篇長故事，提示只有一句，時間幾乎都花在 decode。' },
      ],
    },
    {
      id: 'llm22-cache', title: 'KV cache：算過的留下來',
      blocks: [
        { type: 'p', text: 'LLM04 說過，注意力讓每個位置回頭看前面的位置：用自己的 query，去比對前面每個位置的 key，再把 value 加權相加。前面的位置看不到後面，所以寫出新的 token 之後，它們的 key 和 value 都不會變。既然不變，就存起來。這份紀錄叫 KV cache。' },
        { type: 'p', text: '先看「有快取」的每一步，再關掉快取，看同一步要算幾個位置：' },
        { type: 'example', id: 'llm22-a-cache' },
        { type: 'p', text: '提示有 6 個位置，回答有 5 個。有快取時，第一步算 6 個，之後每步只算 1 個，一共 10 個。沒有快取時，每一步都從頭算：6、7、8、9、10，一共 40 個。兩種寫法算出的數字完全相同，快取只省時間，不改變答案。' },
        { type: 'p', text: '回答越長，差得越多。提示 1,000 個、回答 200 個時，有快取要算 1,199 個位置，沒有快取要算 219,900 個。' },
        { type: 'callout', tone: 'warning', title: '「有快取，每一步的時間就都一樣」', text: '不完全對。每一步只算一個位置，但這個位置還是要和前面所有的 key 比對一次。對話越長，比對越多，也要讀更多記憶體，所以會慢慢變慢，只是比全部重算慢得少。' },
      ],
    },
    {
      id: 'llm22-memory', title: '代價是記憶體',
      blocks: [
        { type: 'p', text: '每個位置，在每一層、每個頭，都要存一個 key 和一個 value。一個位置要多少位元組，可以直接乘出來：' },
        { type: 'p', text: '2（key 和 value）× 層數 × 頭數 × 每個頭的大小 × 每個數字的位元組' },
        { type: 'p', text: '例如 32 層、8 個頭、每個頭 128、用 16 bit（2 位元組）存：2 × 32 × 8 × 128 × 2 ＝ 131,072 位元組。4,096 個 token 的對話就是 536.87 MB。這只是一個人的份，十個人同時聊就要十份。' },
        { type: 'list', items: [
          '快取會隨著對話變長，不是固定的大小。事先替每個人留最長的份，會浪費很多空間；現在的推論伺服器會切成小塊，用到才給。',
          '這裡的「頭數」是 key 和 value 的頭數。很多模型讓幾個 query 的頭共用一組 key 和 value，快取就小很多。查規格時，不要拿 query 的頭數來算。',
          '一張卡放得下幾個人，OPS07 有完整的計算。',
        ] },
      ],
    },
    {
      id: 'llm22-batch', title: '一起算：誰在等誰',
      blocks: [
        { type: 'p', text: 'decode 一次只算一個位置，顯示卡大部分的能力都閒著。所以伺服器會把好幾個人的請求放在一起，每一步替每個人各寫一個 token，叫做批次。問題是每個人要寫的長度不同。' },
        { type: 'p', text: '下面有 3 個位子、5 個請求。先看靜態批次，找出「占著」的格子，那是寫完了還在等別人，再換成連續批次：' },
        { type: 'example', id: 'llm22-a-slots' },
        { type: 'p', text: '靜態批次要等整批都寫完，才換下一批。小林第 2 步就寫完了，位子卻要等小方寫到第 8 步，所以小吳到第 12 步才寫完。連續批次每一步都檢查一次，有人寫完就補上，小吳提早到第 6 步，全部的人 8 步就寫完。' },
        { type: 'table', head: ['', '靜態批次', '連續批次'], rows: [
          ['全部寫完', '12 步', '8 步'],
          ['沒有用到的格子', '17 格', '5 格'],
          ['平均每一步寫出', '1.58 個 token', '2.38 個 token'],
        ] },
        { type: 'p', text: '最後一列就是吞吐量：同一段時間裡，替所有人一共寫出多少。單一使用者在意的是延遲，也就是自己要等多久。兩個是不同的問題：一起算的人越多，吞吐量通常越高，但每一步也會變慢一點。這張圖沒有算進變慢的部分，OPS07 有量過。' },
      ],
    },
    {
      id: 'llm22-draft', title: '推測解碼：先猜，再檢查',
      blocks: [
        { type: 'p', text: 'decode 不能提前算，是因為不知道下一個 token 是什麼。可是很多字很好猜。推測解碼（speculative decoding）請一個又小又快的模型先寫好幾個，大模型再一次檢查全部。檢查可以一次做完，因為字已經在那裡了，和讀提示一樣。' },
        { type: 'p', text: '檢查從第一個開始，照這個規則：大模型給這個詞的機率是 p，小模型是 q，留下的機率是 p ÷ q，最多是 1。被拒絕時，後面的都不要，由大模型改寫這一個。全部留下時，大模型再多寫一個。' },
        { type: 'example', id: 'llm22-a-draft' },
        { type: 'p', text: '第 1 輪，小模型寫了「開放、到、週日」。前兩個留下，「週日」被拒絕，大模型改寫成「五點」，所以大模型跑 1 次，得到 3 個詞。就算第一個就被拒絕，也至少得到 1 個，不會比原本少。' },
        { type: 'p', text: '那麼寫出來的東西，會不會偏向小模型？不會。改寫時，大模型不是照自己的機率重抽，而是只從「自己給得比小模型多」的詞裡抽。以「圖書館」的下一個詞為例，拒絕的機率一共是 0.20，補給兩個詞各一半：' },
        { type: 'table', head: ['下一個詞', '大模型 p', '小模型 q', '猜中並留下', '拒絕後補上', '合計'], rows: [
          ['週日', '0.30', '0.50', '0.30', '0.00', '0.30'],
          ['開放', '0.50', '0.40', '0.40', '0.10', '0.50'],
          ['到', '0.10', '0.10', '0.10', '0.00', '0.10'],
          ['。', '0.10', '0.00', '0.00', '0.10', '0.10'],
        ] },
        { type: 'p', text: '最後一欄和大模型的 p 完全相同。所以推測解碼只會變快，不會改變每個詞出現的機率。小模型很差時，損失的是速度，不是品質。' },
      ],
    },
    {
      id: 'llm22-worth', title: '要先寫幾個？',
      blocks: [
        { type: 'p', text: '寫得越多，一輪可能得到越多，可是前面一個被拒絕，後面就全部白寫。下面用公式計算，換一換留下的機率和小模型的成本：' },
        { type: 'example', id: 'llm22-a-speed' },
        { type: 'p', text: '每個詞有 70% 留下、小模型的成本是 0.1 時，先寫 4 個最划算，是原本的 1.98 倍。寫到 8 個，只剩 1.78 倍。如果留下的機率只有 50%，成本又是 0.3，先寫 8 個只有 0.59 倍，比不用還慢。' },
        { type: 'callout', tone: 'warning', title: '這些倍數不是實測', text: '公式假設每個詞留下的機率都相同，而且互相沒有影響；真實的文字不是這樣，有些段落很好猜，有些很難。公式也忽略了大模型一次檢查好幾個詞多花的時間。要知道自己的服務快多少，只能實際量。' },
      ],
    },
    {
      id: 'llm22-choose', title: '先找出慢在哪裡',
      blocks: [
        { type: 'table', head: ['看到的情況', '慢在哪裡', '先試什麼'], rows: [
          ['第一個字等很久，後面很順', 'prefill', '縮短提示；很多請求開頭相同時，重複使用那一段的快取（LLM11 的提示快取）'],
          ['第一個字很快，後面很慢', 'decode', '推測解碼；換比較小的模型'],
          ['一個人用很快，人多就排隊', '位子或記憶體不夠', '連續批次；減少快取的大小；限制對話長度'],
          ['對話一長就記憶體不足', 'KV cache', '算出一個人要多少，再決定上限'],
        ] },
        { type: 'p', text: '回到會議紀錄。20 頁的提示讓 prefill 很久，推測解碼幫不上忙，因為它只加速 decode。比較有用的是先切段、只放需要的部分；如果會對同一份紀錄連續問好幾題，就重複使用讀過的快取，第二題開始就不用再等。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'llm22-q-first', prompt: '貼上很長的文件、只要求一句話的回答。時間主要花在哪裡？',
      options: ['decode，因為每個字都要重新讀文件', 'prefill，因為要先把整份文件讀完', '推測解碼', '最後的標點符號'],
      answer: 1, explanation: 'prefill 要處理提示的每一個位置。回答只有一句，decode 的次數很少。',
    },
    {
      id: 'llm22-q-why', prompt: '為什麼前面位置的 key 和 value 可以存起來重複使用？',
      options: ['因為它們很小', '因為使用者不會修改提示', '因為模型每次都寫同樣的字', '因為前面的位置看不到後面，多寫一個 token 也不會改變它們'],
      answer: 3, explanation: '這是因果遮罩帶來的好處。如果前面的位置能看到後面，每多寫一個字，全部都要重算。',
    },
    {
      id: 'llm22-q-total', prompt: '提示 100 個 token、回答 10 個。有快取時，一共要算幾個位置？',
      options: ['109', '1,045', '10', '1,000'],
      answer: 0, explanation: '第一步算 100 個，寫出第一個 token；後面 9 步各算 1 個。最後寫出的那個不用再讀。1,045 是沒有快取的結果。',
    },
    {
      id: 'llm22-q-size', prompt: '對話的長度變成 2 倍，同時使用的人數變成 3 倍。KV cache 一共變成幾倍？',
      options: ['2 倍', '5 倍', '6 倍', '不變，因為模型沒有變大'],
      answer: 2, explanation: '每個人各有一份，每一份和對話長度成正比，所以是 2 × 3。權重只有一份，不會變。',
    },
    {
      id: 'llm22-q-static', prompt: '靜態批次裡，有人早就寫完了，位子卻不能給別人。改成連續批次之後，什麼變了？',
      options: ['每個人的回答變短', '有人寫完，下一步就能讓等待的人進來', '每個人都不用再等', '不再需要 KV cache'],
      answer: 1, explanation: '改變的是排程，不是模型寫出的內容。人數超過位子的時候，還是有人要等。',
    },
    {
      id: 'llm22-q-quality', prompt: '推測解碼用了一個很差的小模型，而且照規則檢查。會發生什麼事？',
      options: ['常常被拒絕，速度沒有變快，但每個詞出現的機率不變', '回答變得和小模型一樣差', '大模型不再需要執行', '回答一定會變短'],
      answer: 0, explanation: '最後留下什麼，由大模型的機率決定。小模型猜不中，只是白寫，還可能比不用更慢。',
    },
    {
      id: 'llm22-q-redraw', prompt: '有人把規則簡化：被拒絕時，直接照大模型原本的機率 p 重抽。會怎樣？',
      options: ['完全一樣，只是比較簡單', '大模型要多跑一次', '小模型常寫的詞會出現得太多，分布就不對了', '永遠不會被拒絕'],
      answer: 2, explanation: '小模型常寫的詞已經有機會被留下，重抽時再照 p 給一次，就多算了。所以要先扣掉小模型的份，只從 p 比 q 多的部分抽。',
    },
    {
      id: 'llm22-q-measure', prompt: '團隊回報「吞吐量變成 2 倍」。使用者一定會覺得比較快嗎？',
      options: ['會，兩個是同一件事', '會，而且回答會更正確', '不會，吞吐量只和提示的長度有關', '不一定，一起算的人變多，每個人自己的延遲可能變長'],
      answer: 3, explanation: '吞吐量是所有人加起來，延遲是一個人要等多久。兩個都要量，而且延遲要分開看第一個字和後面的字。',
    },
  ],
  llm: {
    inferences: [
      {
        view: 'cache', id: 'llm22-a-cache', title: '一步一步寫出回答',
        description: '先一步一步按到最後，看每一步算了幾個位置。再選「沒有快取」，比較同一步。',
        seed: 7, prompt: ['圖書館', '週日', '開', '到', '幾點', '？'], answer: ['開', '到', '下午', '五點', '。'], cached: true, model: { layers: 32, heads: 8, size: 128 },
      },
      {
        view: 'slots', id: 'llm22-a-slots', title: '三個位子，五個請求',
        description: '先看靜態批次的每一格，再換成連續批次。看小吳和小葉各在第幾步寫完。',
        slots: 3, way: 'static', requests: [
          { id: 'an', label: '小安', arrive: 1, length: 3 }, { id: 'fang', label: '小方', arrive: 1, length: 8 }, { id: 'lin', label: '小林', arrive: 1, length: 2 },
          { id: 'wu', label: '小吳', arrive: 2, length: 4 }, { id: 'ye', label: '小葉', arrive: 4, length: 2 },
        ],
      },
      {
        view: 'draft', id: 'llm22-a-draft', title: '小模型先寫，大模型檢查',
        description: '看第 1 輪哪一個詞被拒絕，大模型改寫成什麼。再按「換一組亂數」，看一輪最少和最多得到幾個。',
        words: ['圖書館', '週日', '開放', '到', '五點', '。'], start: 0,
        big: [[0, 0.3, 0.5, 0.1, 0, 0.1], [0, 0, 0.6, 0.1, 0.2, 0.1], [0, 0.1, 0, 0.7, 0.1, 0.1], [0, 0.1, 0, 0, 0.8, 0.1], [0, 0, 0.1, 0, 0, 0.9], [0.6, 0.3, 0.1, 0, 0, 0]],
        small: [[0, 0.5, 0.4, 0.1, 0, 0], [0, 0, 0.8, 0, 0.1, 0.1], [0, 0.2, 0, 0.5, 0.1, 0.2], [0, 0.5, 0, 0, 0.4, 0.1], [0, 0, 0.2, 0.1, 0, 0.7], [0.4, 0.5, 0.1, 0, 0, 0]],
        lengths: [1, 3, 5], length: 3, rounds: 4, seed: 2,
      },
      {
        view: 'speed', id: 'llm22-a-speed', title: '草稿寫幾個最划算',
        description: '先看 70% 和 0.1，再把留下的機率降到 50%。接著把小模型的成本改成 0.3。',
        keeps: [0.5, 0.7, 0.8], keep: 0.7, costs: [0.1, 0.3], cost: 0.1, most: 8,
      },
    ],
    exercises: [
      {
        id: 'llm22-x-memory', kind: 'table', title: '練習一：一段長對話的快取',
        statement: '模型和課文相同：32 層、8 個頭、每個頭 128、16 bit，一個位置 131,072 位元組。算出快取的大小，單位是 MB（1 MB ＝ 1,000,000 位元組），寫到小數第 1 位。',
        blanks: [
          { id: 'short', label: '1,000 個 token', query: { of: 'cache-megabytes', explorer: 'llm22-a-cache', tokens: 1000 }, answer: 131.1, tolerance: 0.2 },
          { id: 'long', label: '20,000 個 token', query: { of: 'cache-megabytes', explorer: 'llm22-a-cache', tokens: 20000 }, answer: 2621.4, tolerance: 0.2 },
        ],
        hints: ['131,072 × token 數 ÷ 1,000,000。', '長度變成 20 倍，大小也變成 20 倍。'],
        explanation: '20,000 個 token 就要 2.6 GB。24 GB 的卡就算完全不放權重，也只放得下 9 個這樣的對話。所以長對話的上限，常常是快取決定的，不是模型看不懂。',
        mistakes: [
          { answer: { short: '65.5', long: '1310.7' }, why: '少了一半：key 和 value 要各存一份。' },
          { answer: { short: '262.1', long: '5242.9' }, why: '多了一倍：16 bit 是 2 位元組，不是 4 位元組。' },
        ],
      },
      {
        id: 'llm22-x-slots', kind: 'table', title: '練習二：誰提早寫完',
        statement: '用「三個位子，五個請求」，兩種排程都看一次。填入步數。',
        blanks: [
          { id: 'static', label: '靜態批次，小葉在第幾步寫完', query: { of: 'slots-finish', explorer: 'llm22-a-slots', way: 'static', request: 'ye' }, answer: 10 },
          { id: 'continuous', label: '連續批次，小葉在第幾步寫完', query: { of: 'slots-finish', explorer: 'llm22-a-slots', way: 'continuous', request: 'ye' }, answer: 5 },
          { id: 'fang', label: '連續批次，小方在第幾步寫完', query: { of: 'slots-finish', explorer: 'llm22-a-slots', way: 'continuous', request: 'fang' }, answer: 8 },
        ],
        hints: ['最下面的表格列出每個請求在兩種排程裡何時寫完。', '小方要寫 8 個，從第 1 步就開始寫。'],
        explanation: '小葉只要寫 2 個，靜態批次卻讓他等到第 10 步。小方在兩種排程裡都是第 8 步，因為他一開始就有位子。連續批次幫到的是後面才來的人和回答很短的人。',
        mistakes: [
          { answer: { static: '12', continuous: '6', fang: '8' }, why: '這是小吳寫完的步數。小葉在第 4 步才到，只要寫 2 個。' },
          { answer: { static: '10', continuous: '10', fang: '8' }, why: '兩種排程不同。把「排程」切到連續批次，再讀一次。' },
        ],
      },
      {
        id: 'llm22-x-draft', kind: 'table', title: '練習三：留下的機率',
        statement: '前面的詞是「到」。大模型的機率：週日 0.1、五點 0.8、句號 0.1；小模型的機率：週日 0.5、五點 0.4、句號 0.1。寫到小數第 2 位。',
        blanks: [
          { id: 'day', label: '小模型寫「週日」，留下的機率', query: { of: 'draft-chance', explorer: 'llm22-a-draft', after: '到', word: '週日' }, answer: 0.2, tolerance: 0.01 },
          { id: 'five', label: '小模型寫「五點」，留下的機率', query: { of: 'draft-chance', explorer: 'llm22-a-draft', after: '到', word: '五點' }, answer: 1, tolerance: 0.01 },
          { id: 'all', label: '不管寫哪一個，平均留下的機率', query: { of: 'draft-share', explorer: 'llm22-a-draft', after: '到' }, answer: 0.6, tolerance: 0.01 },
        ],
        hints: ['留下的機率是 p ÷ q，超過 1 就當作 1。', '平均時，每個詞要乘上小模型寫它的機率，再加起來。'],
        explanation: '0.5 × 0.2 ＋ 0.4 × 1 ＋ 0.1 × 1 ＝ 0.6。這也等於兩個模型的機率中，每個詞取比較小的那一個再相加：0.1 ＋ 0.4 ＋ 0.1。兩個模型越像，留下的越多。',
        mistakes: [
          { answer: { day: '0.2', five: '2', all: '0.6' }, why: '0.8 ÷ 0.4 是 2，但機率最多是 1。' },
          { answer: { day: '0.2', five: '1', all: '0.73' }, why: '0.73 是三個詞直接平均。小模型比較常寫「週日」，要照它寫的機率加權。' },
        ],
      },
    ],
  },
};
