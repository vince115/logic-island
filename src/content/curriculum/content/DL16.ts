import type { LessonContent } from '../schema';
import type { Head } from '@/lib/ml/attend';
import type { Sentence } from '@/lib/ml/sequential';

/**
 * DL16 注意力機制 (ml-explorer alone: the self-attention explorer; its blueprint is a calculation; DE6,
 * docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.2). A notice for new neighbours that has to be translated. The
 * vectors and weights are the author's, and the lesson says so; masks and positions are DL17's.
 * tests/dl16-facts.test.ts holds every number of the prose to the page's engine.
 */
const THREE: Sentence = { label: '三個位置', tokens: [{ label: '甲', vector: [2, 0, 0, 0] }, { label: '乙', vector: [0, 2, 0, 0] }, { label: '丙', vector: [2, 2, 0, 0] }] };
/** What each number of a vector stands for: a thing, a time, an action, a pronoun. */
const THING = [2, 0, 0, 0], TIME = [0, 2, 0, 0], ACTION = [0, 0, 2, 0];
const NOTICE: Sentence = { label: '公告', tokens: [{ label: '垃圾車', vector: THING }, { label: '七點', vector: TIME }, { label: '到', vector: ACTION }, { label: '它', vector: [1.5, 0, 0, 1] }, { label: '不等人', vector: [0, 0, 1.5, 0] }] };
/** Actions ask for things, and so do things and pronouns; a time asks for times. */
const WHO: Head = { query: [[2, 0, 0, 0], [0, 2, 0, 0], [3, 0, 0, 0], [0, 0, 0, 0]] };
const DOG = { label: '狗', vector: [2, 0, 0, 1] }, CAT = { label: '貓', vector: [1, 0, 0, 2] }, CHASE = { label: '追', vector: [1, 0, 2, 0] };
const HAND = [[2, 0, 0, 0], [0, 2, 0, 0], [1, 1, 1, 1]], notice = NOTICE.tokens.map(t => t.vector);
const share = (row: number, column: number, what: 'score' | 'scaled' | 'weight') => ({ of: 'attention-share' as const, tokens: HAND, row, column, what });
const read = (row: number, column: number) => ({ of: 'attention-share' as const, tokens: notice, head: WHO, row, column, what: 'weight' as const });

export const DL16: LessonContent = {
  lessonId: 'DL16',
  motivation: '里長要把公告翻成英文，貼給新搬來的鄰居：「垃圾車七點到，它不等人。」用 DL15 的做法，編碼器從頭讀到尾，把整句壓成一小排數字，解碼器只靠這排數字寫出英文。句子短還可以，公告一長，前面的內容就糊掉了。人翻譯的時候不會這樣，寫到哪個字，就回頭看原文的哪幾個字。而且讀到「它」，會自動想到垃圾車。這一課把「回頭看」變成算得出來的東西。',
  sections: [
    {
      id: 'dl16-why', title: '一張便條裝不下整篇公告',
      blocks: [
        { type: 'p', text: 'DL15 的最後，程式把數字倒過來寫。4 個數字幾乎都對，8 個數字就常常出錯。編碼器不管讀了多長，交給解碼器的都是同樣大小的狀態，這就是固定長度向量的瓶頸。' },
        { type: 'p', text: '注意力的做法是把編碼器每一步的狀態都留著。解碼器要寫下一個字的時候，先問：「現在該看原文的哪裡？」給每個位置一個權重，加起來是 1，再照權重把那些狀態平均起來。寫不同的字，權重就不同。' },
        { type: 'p', text: '把權重排成表，一列是正在寫的字，一欄是原文的位置，就是常見的注意力熱圖。下面是手寫的示意，不是訓練出來的：' },
        { type: 'table', head: ['正在寫', '垃圾車', '七點', '到'], rows: [['truck', '0.90', '0.03', '0.07'], ['comes', '0.15', '0.05', '0.80'], ['seven', '0.02', '0.95', '0.03']] },
        { type: 'p', text: '要橫著讀：寫 `comes` 的時候，八成的注意力在「到」。英文先說 comes 再說 seven，中文的順序剛好相反，所以大的數字不在對角線上。這種「哪個字對到哪個字」的關係叫做對齊，沒有人教它，是翻譯練多了自己學會的。' },
      ],
    },
    {
      id: 'dl16-qkv', title: 'query、key、value：問題、標籤、內容',
      blocks: [
        { type: 'p', text: '想像一排貼了標籤的抽屜。你手上有一個問題，拿去和每個標籤比對，越合的抽屜打開越大，最後把各抽屜的內容照比例混在一起。注意力裡，這三樣東西都是向量：' },
        { type: 'table', head: ['名稱', '意思', '翻譯時從哪裡來'], rows: [['query（查詢）', '我現在想找什麼？', '解碼器目前的狀態'], ['key（鍵）', '我可以用什麼被找到？', '編碼器每一步的狀態'], ['value（值）', '找到我之後，拿走什麼？', '編碼器每一步的狀態']] },
        { type: 'p', text: 'key 和 value 可以來自同一個地方，用途卻不同：key 只影響權重，value 才會進到結果裡。所以實際上會用三個權重矩陣，把同一個向量分別變成 query、key 和 value。這三個矩陣就是要訓練的參數。' },
      ],
    },
    {
      id: 'dl16-compute', title: '四個步驟算出一個位置',
      blocks: [
        { type: 'list', items: [
          '算分數：query 和每一個 key 做內積。方向越接近，分數越高。',
          '縮小：每個分數除以 √d，d 是 key 有幾個數字。',
          '變成權重：整排做 softmax，每個都大於 0，加起來是 1。',
          '混合：用權重把所有的 value 加權平均。',
        ] },
        { type: 'p', text: '這叫做縮放點積注意力，寫成一行是：softmax(Q Kᵀ ÷ √d) V。先不管權重矩陣，直接拿向量當 query、key 和 value，用小數字算一次：' },
        { type: 'example', id: 'dl16-x-one' },
        { type: 'p', text: '從「甲」看出去：甲是（2, 0, 0, 0），和自己的內積是 4，和乙是 0，和丙（2, 2, 0, 0）也是 4。d 是 4，每個分數除以 2，得到 2、0、2。e² 大約是 7.39，e⁰ 是 1，所以權重是 7.39 ÷ 15.78 ＝ 0.468、1 ÷ 15.78 ＝ 0.063，和另一個 0.468。' },
        { type: 'p', text: '輸出的第 1 個數是 0.468 × 2 ＋ 0.063 × 0 ＋ 0.468 × 2 ＝ 1.873。乙的分數是 0，權重卻不是 0：softmax 不會給出真正的 0，每個位置都分得到一點點。' },
        { type: 'p', text: '再把權重換成「value 換成別的內容」。分數和權重一個都沒變，因為 query 和 key 沒變；輸出卻完全不同。看誰，由 query 和 key 決定；拿到什麼，由 value 決定。' },
      ],
    },
    {
      id: 'dl16-scale', title: '為什麼要除以 √d',
      blocks: [
        { type: 'p', text: '內積是 d 個乘積加起來的。向量越長，分數的起伏就越大，softmax 放大差距之後，幾乎全部的權重都集中到一個位置。用亂數做個實驗：隨機的 query 對 8 個隨機的 key，重複 2,000 次，記下最大的那個權重，再取平均：' },
        { type: 'table', head: ['d', '不除以 √d', '除以 √d'], rows: [['4', '0.53', '0.35'], ['16', '0.76', '0.36'], ['64', '0.87', '0.36'], ['256', '0.94', '0.36']] },
        { type: 'p', text: '沒有除以 √d，d 到 256 時，還沒開始學，就已經把九成四的注意力給了某一個隨機的位置。這時 softmax 已經飽和：分數再改一點，權重幾乎不動，梯度接近 0，學不動。除以 √d 之後，不管 d 多大，起點都差不多。' },
        { type: 'callout', tone: 'note', title: '為什麼剛好是 √d', text: '每個數字的平均是 0、變異數是 1，而且互相獨立時，一個乘積的變異數也是 1，d 個加起來是 d。標準差是變異數的平方根，所以除以 √d，分數的標準差就回到 1。' },
      ],
    },
    {
      id: 'dl16-self', title: '自注意力：一句話自己看自己',
      blocks: [
        { type: 'p', text: '翻譯時，query 來自解碼器，key 和 value 來自編碼器。如果三個都來自同一句話呢？每個字都拿自己的 query，去看同一句裡的每個字，包括自己。這叫做自注意力（self-attention）。5 個字就有 5 列，每一列是一個字的注意力：' },
        { type: 'example', id: 'dl16-x-map' },
        { type: 'p', text: '這裡每個字的四個數字，依序代表「是東西」「是時間」「是動作」「是代名詞」，都是手寫的，好讓你看得懂。真正的模型裡，向量有幾百個數字，是學出來的，沒有這麼清楚的意思。' },
        { type: 'p', text: '先選「直接用向量」：只有相像的字會互相注意。「到」最注意自己，其次是「不等人」，因為兩個都是動作。再換成「找主詞」：query 的權重讓動作去找東西，「到」有 0.81 的注意力在「垃圾車」，「它」也有 0.62 在「垃圾車」。「它」的新向量於是混進了垃圾車的內容，後面的層就知道「它」指的是誰。' },
        { type: 'p', text: 'RNN 裡，第 1 個字要影響第 40 個字，得穿過 39 次更新。自注意力只要一步，距離多遠都一樣。而且每一列可以同時算，不必等前一步。代價是每個字都要看每個字：1,000 個字，就要算 1,000 × 1,000 ＝ 1,000,000 個分數。長度加倍，分數變成 4 倍。' },
      ],
    },
    {
      id: 'dl16-order', title: '它看不到順序',
      blocks: [
        { type: 'p', text: '自注意力把整句當成一袋字。把字的位置對調，會發生什麼事？' },
        { type: 'example', id: 'dl16-x-order' },
        { type: 'p', text: '「狗追貓」換成「貓追狗」，「追」的輸出一個數字都沒變。計算的過程從頭到尾沒有用到「第幾個」，所以誰追誰，它分不出來。RNN 一步一步讀，天生就有順序；注意力沒有，得另外把位置的資訊加進向量裡，叫做位置編碼。' },
        { type: 'callout', tone: 'warning', title: '熱圖不等於理由', text: '權重告訴你這一層從哪裡拿了多少內容，沒有告訴你模型為什麼做出最後的決定。後面還有很多層，內容也早就混過了。把熱圖當成找線索的工具就好，不要拿來當證據。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl16-q-why', prompt: '不用注意力的 seq2seq，翻譯短句很好，長句就常常漏掉前面的內容。加上注意力之後改善了，主要的原因是？',
      options: ['解碼器的參數變少了', '編碼器不用再讀整句', '寫每個字時都能回頭看編碼器每一步的狀態，不必全靠最後那一份', '句子會先被切成短句'],
      answer: 2, explanation: '瓶頸是固定大小的最後狀態。注意力把每一步的狀態都留下來，每次要用時再挑。編碼器照樣要從頭讀到尾。',
    },
    {
      id: 'dl16-q-value', prompt: '只改變某個位置的 value，query 和所有的 key 都不動。會發生什麼事？',
      options: ['權重不變，輸出改變', '權重和輸出都改變', '只有那個位置的權重改變', '什麼都不變'],
      answer: 0, explanation: '權重只由 query 和 key 算出來。value 是照權重拿走的內容，換了內容，平均的結果就不同。',
    },
    {
      id: 'dl16-q-scale', prompt: '同事自己寫注意力，忘了除以 √d。d ＝ 4 的小例子看不出問題，d ＝ 256 時模型幾乎學不動。為什麼？',
      options: ['權重加起來不再是 1', '矩陣的形狀不對', '分數變成負的', '分數的起伏太大，softmax 幾乎只選一個位置，梯度接近 0'],
      answer: 3, explanation: 'softmax 之後權重永遠加起來是 1，形狀也沒錯，所以不會報錯。只是一開始就集中在隨機的位置，很難再改變。',
    },
    {
      id: 'dl16-q-zero', prompt: '某個位置的分數是 0，其他位置的分數都是 2。它的權重是多少？',
      options: ['剛好是 0', '比其他位置小，但是大於 0', '和其他位置一樣', '是負的'],
      answer: 1, explanation: 'e⁰ ＝ 1，不是 0。softmax 的每個權重都大於 0，分數小只代表分到的比較少。',
    },
    {
      id: 'dl16-q-read', prompt: '自注意力的熱圖，一列是「誰在看」，一欄是「看誰」。「它」那一列，「垃圾車」那一格是 0.62。怎麼讀？',
      options: ['「垃圾車」有 62% 的注意力在「它」', '「它」有 62% 的機率就是垃圾車', '算「它」的新向量時，62% 的份量來自「垃圾車」的 value', '「它」和「垃圾車」的向量有 62% 相同'],
      answer: 2, explanation: '權重是混合的比例，不是機率判斷，也不是相似度的百分比。反過來，「垃圾車」看「它」是另一列的另一格，通常不一樣。',
    },
    {
      id: 'dl16-q-order', prompt: '只用自注意力、沒有加任何位置資訊，拿來判斷「誰追誰」。結果會怎樣？',
      options: ['兩種順序的結果一樣，分不出來', '照樣分得出來，因為每個字都看得到每個字', '只有短句分得出來', '要先除以 √d 才分得出來'],
      answer: 0, explanation: '看得到每個字，卻不知道字在哪個位置。對調之後，每個字的輸出只是跟著換位置，數字不變。',
    },
    {
      id: 'dl16-q-cost', prompt: '自注意力讀 500 個字的文章要 1 秒。在其他條件不變、時間主要花在算分數的情況下，2,000 個字大約要多久？',
      options: ['4 秒', '16 秒', '1 秒，因為每一列可以同時算', '8 秒'],
      answer: 1, explanation: '字數變成 4 倍，分數的個數是 4 × 4 ＝ 16 倍。同時算可以縮短等待，總共的工作量還是增加。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'self-attention', id: 'dl16-x-one', title: '一步一步算一個位置', views: ['one'],
        description: '選一個位置當 query，由左往右看分數、縮小、權重，最後混合 value。',
        sentences: [THREE], heads: [{ label: '直接用向量' }, { label: 'value 換成別的內容', value: [[10], [20], [0], [0]] }], masks: ['none'],
      },
      {
        type: 'self-attention', id: 'dl16-x-map', title: '公告裡，誰在看誰', views: ['map', 'one'],
        description: '換權重，看同一句話的熱圖怎麼變。想知道某一格怎麼來的，換到「算一個位置」。',
        sentences: [NOTICE], heads: [{ label: '直接用向量' }, { label: '找主詞', ...WHO }], masks: ['none'],
      },
      {
        type: 'self-attention', id: 'dl16-x-order', title: '對調之後', views: ['one'],
        description: '從「追」看出去，換一句，比較兩次的輸出。',
        sentences: [{ label: '狗追貓', tokens: [DOG, CHASE, CAT] }, { label: '貓追狗', tokens: [CAT, CHASE, DOG] }], heads: [{ label: '直接用向量' }], masks: ['none'],
      },
    ],
    exercises: [
      {
        id: 'dl16-m-one', kind: 'table', title: '練習一：手算一個位置',
        statement: '三個位置的向量是甲（2, 0, 0, 0）、乙（0, 2, 0, 0）、丙（1, 1, 1, 1），直接當作 query、key 和 value。從甲看出去。已知 e² ≈ 7.39，e¹ ≈ 2.72，e⁰ ＝ 1。',
        blanks: [
          { id: 'score', label: '甲對丙的分數（還沒除以 √d）', query: share(1, 3, 'score'), answer: 2 },
          { id: 'scaled', label: '甲對甲的分數，除以 √d 之後', query: share(1, 1, 'scaled'), answer: 2 },
          { id: 'most', label: '甲給自己的權重', query: share(1, 1, 'weight'), answer: 0.665, tolerance: 0.005 },
          { id: 'least', label: '甲給乙的權重', query: share(1, 2, 'weight'), answer: 0.09, tolerance: 0.005 },
          { id: 'output', label: '輸出的第 1 個數', query: { of: 'attention-output', tokens: HAND, row: 1, column: 1 }, answer: 1.575, tolerance: 0.01 },
        ],
        hints: ['d 是 4，√d ＝ 2。', '權重的分母是 7.39 ＋ 1 ＋ 2.72 ＝ 11.11。', '輸出的第 1 個數，只用到每個 value 的第 1 個數：2、0、1。'],
        explanation: '分數是 4、0、2，除以 2 是 2、0、1。權重是 7.39 ÷ 11.11 ＝ 0.665、1 ÷ 11.11 ＝ 0.090、2.72 ÷ 11.11 ＝ 0.245。輸出的第 1 個數是 0.665 × 2 ＋ 0.090 × 0 ＋ 0.245 × 1 ＝ 1.575。',
        mistakes: [
          { answer: { score: '2', scaled: '4', most: '0.867', least: '0.016', output: '1.851' }, why: '忘了除以 √d。每個分數都要先除以 2，再做 softmax。' },
          { answer: { score: '2', scaled: '2', most: '0.667', least: '0', output: '1.667' }, why: '直接用分數除以總和了。softmax 要先取 e 的次方，分數是 0 的位置也會分到一點。' },
        ],
      },
      {
        id: 'dl16-m-read', kind: 'table', title: '練習二：讀熱圖',
        statement: '用「公告裡，誰在看誰」，權重選「找主詞」。填到小數第二位就好。',
        blanks: [
          { id: 'it', label: '算「它」的新向量時，來自「垃圾車」的比例', query: read(4, 1), answer: 0.617, tolerance: 0.01 },
          { id: 'comes', label: '「到」給「垃圾車」的權重', query: read(3, 1), answer: 0.813, tolerance: 0.01 },
          { id: 'back', label: '「垃圾車」給「到」的權重', query: read(1, 3), answer: 0.013, tolerance: 0.005 },
          { id: 'time', label: '「七點」給自己的權重', query: read(2, 2), answer: 0.932, tolerance: 0.01 },
        ],
        hints: ['一列是「誰在看」，一欄是「看誰」。', '「到」看「垃圾車」，和「垃圾車」看「到」，是不同的兩格。'],
        explanation: '「它」看「垃圾車」是 0.62，「到」看「垃圾車」是 0.81。反過來，「垃圾車」只給「到」0.01，因為它的 query 找的是東西，不是動作。「七點」的 query 找時間，句子裡只有它自己。',
        mistakes: [
          { answer: { it: '0.259', comes: '0.013', back: '0.813', time: '0.932' }, why: '列和欄看反了。先找到「誰在看」那一列，再往右找「看誰」。' },
        ],
      },
      {
        id: 'dl16-m-what', kind: 'classify', title: '練習三：哪一個向量？',
        statement: '下面說的是 query、key，還是 value？',
        categories: ['query', 'key', 'value'],
        items: [
          { id: 'dl16-c-ask', text: '「它」想知道自己指的是誰，送出這個向量', answer: 0, why: '「我想找什麼」就是 query。' },
          { id: 'dl16-c-tag', text: '「垃圾車」讓別人找得到自己的標籤', answer: 1, why: '別人的 query 會和它做內積。' },
          { id: 'dl16-c-mix', text: '照權重加起來，成為輸出的向量', answer: 2, why: '輸出是 value 的加權平均。' },
          { id: 'dl16-c-decoder', text: '翻譯時，由解碼器目前的狀態產生', answer: 0, why: '解碼器在問「現在該看原文的哪裡」。' },
          { id: 'dl16-c-same', text: '換掉它，權重不變，只有輸出會變', answer: 2, why: '權重只用到 query 和 key。' },
        ],
        hints: ['分數由哪兩個向量算出來？剩下的那一個就是內容。'],
        explanation: 'query 拿去比對，key 被比對，value 被拿走。自注意力裡，同一個字會同時產生這三個向量。',
        mistakes: [
          { answer: { 'dl16-c-ask': '0', 'dl16-c-tag': '1', 'dl16-c-mix': '1', 'dl16-c-decoder': '0', 'dl16-c-same': '2' }, why: 'key 只用來算分數，不會進到輸出。被加權平均的是 value。' },
        ],
      },
    ],
  },
};
