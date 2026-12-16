import type { LessonContent } from '../schema';

/**
 * LLM23 模型量化. An llm-explorer lesson (quantization-lab: the quantisation explorer of LLM-4b, docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 M), with no
 * programs: one number in four formats, the memory of the weights, 64 weights on a grid, after or during training, and a score before and after. The memory is the sum
 * of LLM21 (src/lib/llm/memory.ts): 4 bits with a 16-bit factor for every 32 weights, 3.94 GB for 7 × 10⁹. No model is quantised here: the weights are random numbers
 * and the answers to the questions are the course's own (示意資料); what is stored, how far it is off and who is right are worked out.
 * tests/llm23-facts.test.ts holds the prose to the engine.
 *
 * Sources, read 2026-12-17: GPTQ (arXiv 2210.17323: after training, the weights, 3 or 4 bits), AWQ (2306.00978: weights only, a small share of the weights matters most,
 * no backpropagation, statistics from a calibration set), Jacob et al. 2017 (1712.05877: quantisation simulated in the forward pass while training), QLoRA (2305.14314),
 * the transformers documentation on bitsandbytes, and Wikipedia on half precision and bfloat16 (largest values, bits), checked against Python's struct.
 */
/** Question, right answer, what is answered with 16 bits, and with 4 (only where it is another). `seen` here: an everyday question, not a sum. */
const ROWS: [everyday: boolean, input: string, expected: string, before: string, after?: string][] = [
  [true, '「圖書館」的英文是什麼？只寫一個字。', 'library', 'library'],
  [true, '把「開會時間改到三點」改成有禮貌的說法，要有「請」。', '請', '請將會議時間改到三點，謝謝。'],
  [true, '台灣最高的山是哪一座？', '玉山', '玉山。'],
  [true, '「畫蛇添足」是稱讚還是批評？', '批評', '批評，指做了多餘的事。'],
  [true, '水在一大氣壓下，攝氏幾度沸騰？', '100', '100 度。'],
  [true, '「他昨天去圖書館」這句話說的是過去還是未來？', '過去', '過去。'],
  [true, '海龜是哪一類動物？', '爬蟲', '兩棲類。', '爬蟲類。'],
  [true, '摘要：「週五停電，圖書館下午兩點關門。」要寫出幾點關門。', '兩點', '週五下午兩點關門。'],
  [true, '英文的「Thank you」是什麼意思？', '謝謝', '謝謝。'],
  [true, '「蘋果、香蕉、鉛筆」哪一個不是水果？', '鉛筆', '鉛筆。'],
  [true, '唐詩「床前明月光」的作者是誰？', '李白', '杜甫。', '杜甫。'],
  [true, '把「good morning」翻成中文。', '早安', '早安。'],
  [false, '17 × 6 是多少？', '102', '102', '102'],
  [false, '一本書 250 元，打 8 折後再減 20 元，是多少元？', '180', '180 元', '200 元'],
  [false, '從 9:40 到 11:15 是幾分鐘？', '95', '95 分鐘', '95 分鐘'],
  [false, '3 人平分 84 顆糖，每人再送出 5 顆，各剩幾顆？', '23', '23 顆', '28 顆'],
  [false, '影印一張 2 元，20 張以上每張 1.5 元，印 24 張要多少元？', '36', '36 元', '48 元'],
  [false, '今天是星期三，10 天後是星期幾？', '星期六', '星期六', '星期六'],
  [false, '一箱 12 瓶，買 7 箱送 3 瓶，一共幾瓶？', '87', '87 瓶', '84 瓶'],
  [false, '罰款每天 5 元，上限 60 元，遲還 15 天要付多少元？', '60', '75 元', '75 元'],
];
const answers = (which: 'before' | 'after') => Object.fromEntries(ROWS.map(([, , , before, after], i) => [`${i + 1}`, which === 'before' ? before : after ?? before]));
const WEIGHTS = { view: 'grid', seed: 3, spread: 0.02, odd: { at: 20, value: 0.6 }, bits: [4, 8], groups: [8, 32, 64], params: 7e9 } as const;

export const LLM23: LessonContent = {
  lessonId: 'LLM23',
  motivation: '你想在自己的電腦上跑一個 70 億個參數的模型，下載頁面卻列了一排檔案：FP16、Q8、Q4……最大的 14 GB，最小的不到 4 GB，說明都寫「同一個模型」。少掉的 10 GB 去哪裡了？挑最小的，會失去什麼？',
  sections: [
    {
      id: 'llm23-numbers', title: '一個數字要用幾個位元',
      blocks: [
        { type: 'p', text: '模型的權重是一大堆數字。每個數字用比較少的位元（bit）存，模型就比較小，這件事叫做量化。位元少了，能表示的值也少了，存進去的數字常常和原本差一點。常見的格式有四種：' },
        { type: 'table', head: ['格式', '位元', '怎麼分配', '最大的數'], rows: [
          ['FP16', '16', '1 個正負號、5 個指數、10 個小數', '65,504'],
          ['BF16', '16', '1 個正負號、8 個指數、7 個小數', '約 3.4 × 10³⁸'],
          ['INT8', '8', '整數 −127 到 127', '看係數'],
          ['INT4', '4', '整數 −7 到 7', '看係數'],
        ] },
        { type: 'p', text: 'FP16 和 BF16 是浮點數，每個數字自己帶著大小的資訊。指數的位元越多，能存越大的數；小數的位元越多，存得越細。INT8 和 INT4 只能存整數，所以一組數字要共用一個係數：存「整數」，用的時候再乘回係數。用同一個數字試試四種格式：' },
        { type: 'example', id: 'llm23-a-format' },
        { type: 'p', text: '0.1 在 FP16 變成 0.0999756，差 0.0000244；在 INT4 變成 0.107143，差 0.00714。−0.0325 在 INT4 直接變成 0，因為它不到半個係數。' },
        { type: 'callout', tone: 'note', title: '為什麼是 −7 到 7？', text: '4 個位元可以表示 16 種值，也就是 −8 到 7。這一課用左右對稱的 −7 到 7，0 剛好在正中間，算法比較簡單。實際的格式有好幾種，QLoRA 用的 NF4 就把 16 個值排得不一樣密，靠近 0 的地方比較密。' },
      ],
    },
    {
      id: 'llm23-large', title: '一個很大的數，拖累整組',
      blocks: [
        { type: 'p', text: '整數格式的係數，由這組裡最大的數字決定。下面的數字多了一個 70,000。先看 0.42 用 INT8 存成什麼，再看 70,000 用 FP16 存：' },
        { type: 'example', id: 'llm23-a-large' },
        { type: 'p', text: '同樣是 INT8，0.42 在上一組差 0.000709，在這一組變成 0。格式沒有變，變的是鄰居。浮點數的每個數字各自存，不會互相影響，但是有上限：FP16 最多到 65,504，70,000 存不下；BF16 存得下，只是變成 70,144，因為它的小數位元比較少。' },
      ],
    },
    {
      id: 'llm23-memory', title: '模型會變多小',
      blocks: [
        { type: 'p', text: '權重的大小＝參數的個數 × 每個權重的位元 ÷ 8。整數格式要加上係數：例如每 32 個權重共用一個 16 bit 的係數，平均每個權重多 16 ÷ 32 ＝ 0.5 bit。70 億個參數是：' },
        { type: 'table', head: ['格式', '每個權重', '70 億個參數'], rows: [
          ['FP16、BF16', '16 bit', '14.00 GB'],
          ['INT8，每 32 個一組', '8.5 bit', '7.44 GB'],
          ['INT4，每 32 個一組', '4.5 bit', '3.94 GB'],
        ] },
        { type: 'p', text: '3.94 GB 和 LLM21 的 QLoRA 用的是同一個算法。如果忘了係數，會算成 3.5 GB，少了 0.44 GB。這裡 1 GB 當作 10 億個位元組。' },
        { type: 'list', items: [
          '這只是權重。執行時還要加上 LLM22 的 KV cache，以及計算中暫時存的數字。',
          '檔案變小，不保證變快。每一步要讀的權重變少，通常有幫助；但是計算前要把整數乘回係數，實際的速度要量過才知道。',
        ] },
      ],
    },
    {
      id: 'llm23-grid', title: '把權重放上格子',
      blocks: [
        { type: 'p', text: '現在換成 64 個權重。大部分都很小，在 −0.05 到 0.05 之間。先用預設的設定，再把「特別大的權重」切到「有一個」，看誤差怎麼變。接著換成「每 8 個」一組：' },
        { type: 'example', id: 'llm23-a-grid' },
        { type: 'p', text: '「平均誤差」是均方根誤差：把每個誤差平方、平均，再開根號。特別大的那一個不算進去，只看其他 63 個。4 bit 的結果是：' },
        { type: 'table', head: ['', '全部 64 個一組', '每 8 個一組'], rows: [
          ['沒有特別大的權重', '0.00185', '0.00121'],
          ['有一個 0.6', '0.01960', '0.00823'],
        ] },
        { type: 'p', text: '多了一個 0.6，全部一組時，誤差變成 10.6 倍：其他 63 個只剩 2 種整數，61 個變成 0。每 8 個一組時，只有同一組的 7 個受影響，其他 7 組和原來完全一樣。' },
        { type: 'p', text: '分組越小，誤差越小，係數卻越多。每 8 個一組時，每個權重要 6 bit，70 億個參數是 5.25 GB，不是 3.94 GB。所以要在誤差和大小之間選一個平衡。' },
      ],
    },
    {
      id: 'llm23-when', title: '訓練完再量化，還是邊訓練邊量化',
      blocks: [
        { type: 'table', head: ['', '訓練後量化', '量化感知訓練'], rows: [
          ['什麼時候做', '模型已經訓練好', '訓練（或再訓練一段）的時候'],
          ['怎麼做', '把權重換成格子上的值', '每一步計算時先假裝量化，讓模型學著適應誤差'],
          ['需要什麼', '權重；有些方法還要一小批有代表性的文字', '訓練資料、顯示卡和時間'],
          ['花多少', '少', '和微調相近'],
          ['什麼時候值得', '先試這個', '訓練後量化的品質不夠，而且有資料可以訓練'],
        ] },
        { type: 'p', text: '大型語言模型大多用訓練後量化。直接取最接近的格子是最簡單的做法，也就是上面的探索器。GPTQ 與 AWQ 再多做一步：用一小批文字（校準資料）看看哪些權重比較重要，想辦法讓重要的誤差小一點。兩種都只處理權重，不用重新訓練。' },
        { type: 'callout', tone: 'warning', title: '「量化感知訓練一定比較好」', text: '不一定。它讓模型有機會適應，但是也可能學得不好，還要花訓練的成本。一樣要用評估集比較，才知道值不值得。' },
      ],
    },
    {
      id: 'llm23-quality', title: '品質掉了多少，要用題目量',
      blocks: [
        { type: 'p', text: '權重差 0.002，回答會差多少？算不出來，只能量。做法和 LLM20 一樣：同一組題目，量化前做一次，量化後再做一次。下面有 12 題一般題和 8 題計算題，先看全部，再按「只算計算題」：' },
        { type: 'example', id: 'llm23-a-scores' },
        { type: 'p', text: '全部 20 題，從 17 題變成 14 題。分開看就清楚多了：一般題從 10 題變成 11 題，計算題從 7 題變成 3 題。只看總分，會以為「每一種都差一點」。' },
        { type: 'p', text: '8 題很少。就算兩個版本一樣好，光靠運氣分得這麼不平均的機會也有 12.5%。所以還不能說「量化弄壞了計算」，只能說「計算很可疑」，下一步是多出一些計算題再量。反過來也一樣：一般題多對一題，不代表量化讓它變聰明。' },
        { type: 'p', text: '能不能接受，要在量之前就說好，而且每一類分開訂。例如圖書館小幫手常常要算罰款，就先訂「計算題最多只能少對 1 題」。7 題變 3 題，不合格。可以改用 8 bit、換一種量化方法，或是把計算交給程式（LLM13 的工具）。' },
      ],
    },
    {
      id: 'llm23-steps', title: '選一個檔案的順序',
      blocks: [
        { type: 'list', items: [
          '算記憶體：權重（含係數）加上 KV cache，再留一點空間。放不下的先刪掉。',
          '訂及格線：把自己的題目分類，寫下每一類最多能差多少。',
          '從比較大的開始量：先量 16 bit 當作比較的基準，再量 8 bit、4 bit。溫度等設定要全部相同。',
          '分類看結果：找出變差的題目，一題一題讀。題目太少就多出幾題。',
          '量速度：在真正要用的機器上量，不要用檔案的大小推測。',
        ] },
        { type: 'p', text: '同樣寫「4 bit」，每組幾個、有沒有校準、係數怎麼存都可能不同。換一個檔案，就要重新量一次。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  llm: {
    quantizers: [
      { view: 'format', id: 'llm23-a-format', title: '同一個數字，四種格式', description: '先看 0.1 在四種格式裡變成什麼，再換成 −0.0325，用 INT4 存。', numbers: [0.1, -0.0325, 0.42, -0.75], number: 0.1, format: 'fp16' },
      { view: 'format', id: 'llm23-a-large', title: '多了一個 70,000', description: '0.1 和 0.42 與上面相同。換成 INT8，看它們變成什麼；再選 70,000，比較 FP16 和 BF16。', numbers: [0.1, 0.42, 1000.5, 70000], number: 0.42, format: 'int8' },
      { ...WEIGHTS, odd: { ...WEIGHTS.odd }, bits: [...WEIGHTS.bits], groups: [...WEIGHTS.groups], id: 'llm23-a-grid', title: '64 個權重放上格子', description: '第 21 個權重可以換成 0.6。每次只改一個設定，看平均誤差、用到幾種整數，以及整個模型的大小。', bit: 4, group: 64, withOdd: false },
    ],
    grades: [
      {
        view: 'scores', id: 'llm23-a-scores', title: '量化前後，同樣的 20 題', kinds: { seen: '一般題', unseen: '計算題' },
        description: '先看全部，再按「只算計算題」。然後列出「只有一個答對」的題目，讀 4 bit 版寫了什麼。',
        cases: ROWS.map(([seen, input, expected], i) => ({ id: `${i + 1}`, seen, input, expected, rules: [{ name: '答案', kind: 'contains' as const, text: expected }] })),
        models: [{ id: 'before', label: '16 bit 版', answers: answers('before') }, { id: 'after', label: '4 bit 版', answers: answers('after') }],
      },
    ],
    exercises: [
      {
        id: 'llm23-x-memory', kind: 'table', title: '練習一：130 億個參數要多大',
        statement: '換一個 130 億個參數的模型，只算權重。整數格式每 32 個權重共用一個 16 bit 的係數。單位是 GB（10 億個位元組），寫到小數第 2 位。',
        blanks: [
          { id: 'fp16', label: 'FP16', query: { of: 'grid-gigabytes', explorer: 'llm23-a-grid', params: 13e9 }, answer: 26, tolerance: 0.02 },
          { id: 'int8', label: 'INT8', query: { of: 'grid-gigabytes', explorer: 'llm23-a-grid', params: 13e9, bits: 8, group: 32 }, answer: 13.81, tolerance: 0.02 },
          { id: 'int4', label: 'INT4', query: { of: 'grid-gigabytes', explorer: 'llm23-a-grid', params: 13e9, bits: 4, group: 32 }, answer: 7.31, tolerance: 0.02 },
        ],
        hints: ['每個權重的位元：16、8.5、4.5。', '13,000,000,000 × 位元 ÷ 8 ÷ 1,000,000,000。'],
        explanation: '一張 8 GB 的卡，4 bit 的權重只剩 0.69 GB 的空間給 KV cache 和其他計算，很可能不夠。算記憶體時不要剛好塞滿。',
        mistakes: [
          { answer: { fp16: '26', int8: '13', int4: '6.5' }, why: '忘了係數。每 32 個權重共用一個 16 bit 的係數，每個權重要多 0.5 bit。' },
          { answer: { fp16: '208', int8: '110.5', int4: '58.5' }, why: '這是 10 億個位元。8 個位元才是 1 個位元組，還要除以 8。' },
        ],
      },
      {
        id: 'llm23-x-format', kind: 'table', title: '練習二：手算一次 INT4',
        statement: '四個權重是 0.1、−0.0325、0.42、−0.75，共用一個係數，整數的範圍是 −7 到 7。係數是 0.75 ÷ 7 ≈ 0.10714。',
        blanks: [
          { id: 'whole', label: '0.42 存成哪個整數', query: { of: 'stored-whole', explorer: 'llm23-a-format', number: 0.42, format: 'int4' }, answer: 4 },
          { id: 'back', label: '乘回係數是多少（寫到小數第 4 位）', query: { of: 'stored-value', explorer: 'llm23-a-format', number: 0.42, format: 'int4' }, answer: 0.4286, tolerance: 0.0002 },
          { id: 'small', label: '−0.0325 存成哪個整數', query: { of: 'stored-whole', explorer: 'llm23-a-format', number: -0.0325, format: 'int4' }, answer: 0 },
        ],
        hints: ['0.42 ÷ 0.10714 大約是 3.92，取最接近的整數。', '−0.0325 ÷ 0.10714 大約是 −0.30。'],
        explanation: '最接近 3.92 的整數是 4，乘回去是 0.4286，差 0.0086。−0.30 最接近 0，所以這個權重等於被刪掉了。',
        mistakes: [
          { answer: { whole: '3', back: '0.3214', small: '0' }, why: '3.92 要取最接近的整數，不是直接捨去小數。' },
          { answer: { whole: '71', back: '0.4193', small: '-6' }, why: '這是 INT8 的結果，係數是 0.75 ÷ 127。INT4 最大的整數是 7。' },
        ],
      },
      {
        id: 'llm23-x-grid', kind: 'table', title: '練習三：8 bit 能不能解決大權重',
        statement: '用「64 個權重放上格子」，把「特別大的權重」切到「有一個」。平均誤差寫到小數第 5 位。',
        blanks: [
          { id: 'eight', label: '8 bit、全部 64 個一組的平均誤差', query: { of: 'grid-off', explorer: 'llm23-a-grid', bits: 8, group: 64, odd: true }, answer: 0.00133, tolerance: 0.00002 },
          { id: 'four', label: '4 bit、每 8 個一組的平均誤差', query: { of: 'grid-off', explorer: 'llm23-a-grid', bits: 4, group: 8, odd: true }, answer: 0.00823, tolerance: 0.00002 },
          { id: 'size', label: '8 bit、全部 64 個一組，每個權重幾 bit', query: { of: 'grid-bits', explorer: 'llm23-a-grid', bits: 8, group: 64 }, answer: 8.25, tolerance: 0.01 },
        ],
        hints: ['最下面的表格一次列出六種設定。', '每 64 個權重共用一個 16 bit 的係數，平均多 0.25 bit。'],
        explanation: '8 bit 就算全部一組，誤差也比 4 bit 分成小組還小，代價是每個權重 8.25 bit，而不是 6 bit。位元數和分組都能減少誤差，要一起比較。',
        mistakes: [
          { answer: { eight: '0.00011', four: '0.00121', size: '8.25' }, why: '這是沒有特別大的權重時的結果。先把它切到「有一個」。' },
          { answer: { eight: '0.00133', four: '0.00823', size: '8' }, why: '漏了係數：16 ÷ 64 ＝ 0.25 bit。' },
        ],
      },
    ],
  },
  quiz: [
    { id: 'llm23-q-what', prompt: '把權重從 FP16 換成 INT4，改變的是什麼？', options: ['參數的個數變成四分之一', '每個參數用比較少的位元存，值可能差一點', '模型的層數變少', '模型重新學過一次'], answer: 1, explanation: '參數一個也沒少，層數也沒變，只是每一個數字存得比較粗，所以檔案變小。模型並沒有重新訓練。' },
    { id: 'llm23-q-bf16', prompt: 'FP16 和 BF16 都是 16 bit，差在哪裡？', options: ['BF16 能存比較大的數，FP16 存得比較細', 'FP16 能存比較大的數，BF16 存得比較細', 'BF16 只能存整數', '兩種完全相同，只是名稱不同'], answer: 0, explanation: 'BF16 有 8 個指數位元、7 個小數位元；FP16 是 5 個和 10 個。指數多，範圍大；小數多，存得細。' },
    { id: 'llm23-q-size', prompt: '70 億個參數，4 bit，每 32 個權重共用一個 16 bit 的係數。權重有多大？', options: ['3.5 GB', '7 GB', '28 GB', '3.94 GB'], answer: 3, explanation: '每個權重是 4 ＋ 16 ÷ 32 ＝ 4.5 bit，7,000,000,000 × 4.5 ÷ 8 ＝ 3.94 GB。3.5 GB 漏了係數。' },
    { id: 'llm23-q-odd', prompt: '一組權重裡有一個特別大，用 INT4 存會怎麼樣？', options: ['只有那一個不準，其他不受影響', '那一個會變成 0', '係數變大，其他的權重都變粗，很多會變成 0', '整組都會存不下'], answer: 2, explanation: '係數由最大的數字決定。它變大，格子就變寬，小的權重不到半格就變成 0。' },
    { id: 'llm23-q-group', prompt: '把每 64 個一組改成每 8 個一組，會怎麼樣？', options: ['誤差通常變小，但是係數變多，模型變大', '誤差變小，模型也變小', '誤差變大，模型變小', '只影響速度，不影響大小'], answer: 0, explanation: '特別大的權重只會影響自己那一組。每組都要一個係數，所以組越小，每個權重平均要更多位元。' },
    { id: 'llm23-q-when', prompt: '手上有一個訓練好的模型，沒有訓練資料，也沒有顯示卡可以訓練。想讓它變小，先試哪一個？', options: ['量化感知訓練', '從頭訓練一個小模型', '把一半的權重刪掉', '訓練後量化'], answer: 3, explanation: '訓練後量化只需要權重，有些方法再加一小批文字。量化感知訓練要有訓練資料和顯示卡。' },
    { id: 'llm23-q-kinds', prompt: '量化後總分只少一點。為什麼還要分類別看？', options: ['因為總分一定算錯', '因為某一類可能掉很多，被其他類的分數蓋住', '因為分類之後，每一類的分數都會變高', '因為題目分類後，就不用管題數多少'], answer: 1, explanation: '課文的例子裡，一般題多對 1 題，計算題少對 4 題。分類之後每一類的題目更少，更要注意會不會只是運氣。' },
    { id: 'llm23-q-decide', prompt: '4 bit 版在你自己的題目上，每一類都在及格線內。下一步最合理的是？', options: ['宣布 4 bit 對所有模型都夠用', '不用再量，改用 2 bit', '在要用的機器上量速度和記憶體，再決定', '把題目換成比較難的，直到它不及格'], answer: 2, explanation: '結果只適用這個檔案、這些題目。品質合格之後，還要確認放得下，而且夠快。' },
  ],
};
