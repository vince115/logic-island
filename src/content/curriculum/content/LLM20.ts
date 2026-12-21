import type { LessonContent } from '../schema';
import type { JudgePair, ScoreCase } from '@/lib/llm/scores';

/**
 * LLM20 LLM 評估. An llm-explorer lesson (eval-dashboard: the scores and judge explorers of LLM-3f, docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 D), with no
 * programs. Only evaluation before release; sampling live traffic and A/B tests are named and left to a later lesson. The questions have answers anyone can check; the models'
 * answers and the judge's choices are the course's own (示意資料), so nothing here says how good a real model is. tests/llm20-facts.test.ts holds the prose to the engine.
 *
 * Sources: Zheng et al. 2023 (arXiv 2306.05685, §3.3: position, verbosity and self-enhancement bias, weak grading of mathematics; §3.4: swap the two answers and call it
 * a win only when both orders agree, give a reference answer), Zhang et al. 2024 (arXiv 2405.00332: GSM1k, new problems like those of GSM8k; some models drop by up to 8
 * points, others hardly at all; contamination is likely not the whole explanation), Wilson 1927 (the range of a share). Read on 2026-12-17.
 */
const ask = (id: string, seen: boolean, input: string, expected: string): ScoreCase => ({ id, seen, input, expected, rules: [{ name: '答案', kind: 'equals', text: expected }] });
/** [seen, question, right answer, 甲, 乙]; the first six are well-known puzzles, the next six are the same puzzles with other numbers. */
const ROWS: [boolean, string, string, string, string][] = [
  [true, '雞和兔共 35 隻，腳共 94 隻。兔子有幾隻？', '12', '12', '12'],
  [true, '1 加到 100，總和是多少？', '5050', '5050', '5050'],
  [true, '球拍和球共 110 元，球拍比球貴 100 元。球多少元？', '5', '5', '10'],
  [true, '井深 10 公尺，蝸牛白天爬 3 公尺，晚上滑下 2 公尺。第幾天爬出井？', '8', '8', '10'],
  [true, '5 台機器 5 分鐘做 5 個零件。100 台做 100 個要幾分鐘？', '5', '5', '100'],
  [true, '木頭鋸成 5 段，每鋸一次要 3 分鐘。共要幾分鐘？', '12', '12', '12'],
  [false, '雞和兔共 20 隻，腳共 56 隻。兔子有幾隻？', '8', '12', '8'],
  [false, '1 加到 60，總和是多少？', '1830', '5050', '1800'],
  [false, '筆記本和筆共 130 元，筆記本比筆貴 100 元。筆多少元？', '15', '5', '30'],
  [false, '井深 12 公尺，蝸牛白天爬 4 公尺，晚上滑下 2 公尺。第幾天爬出井？', '5', '8', '6'],
  [false, '6 台機器 6 分鐘做 6 個零件。30 台做 30 個要幾分鐘？', '6', '5', '6'],
  [false, '木頭鋸成 6 段，每鋸一次要 4 分鐘。共要幾分鐘？', '20', '12', '20'],
  [false, '一本書 240 頁，每天讀 30 頁。幾天讀完？', '8', '8', '8'],
  [false, '買 3 枝 25 元的筆，付 100 元。找回多少元？', '25', '25', '25'],
  [false, '電影 14:40 開始，片長 95 分鐘。幾點結束？', '16:15', '16:15', '16:15'],
  [false, '書架有 5 層，每層 18 本，借走 27 本。還有幾本？', '63', '63', '63'],
  [false, '8 個人兩兩握手一次。共握幾次？', '28', '28', '56'],
  [false, '3 天前是星期二。明天是星期幾？', '星期六', '星期六', '星期六'],
  [false, '800 元的衣服打 75 折，再減 50 元。多少元？', '550', '550', '550'],
  [false, '跑道一圈 400 公尺。跑 2 公里要幾圈？', '5', '5', '5'],
];
const answersOf = (column: 3 | 4) => Object.fromEntries(ROWS.map((r, i) => [`${i + 1}`, r[column]]));
type Pair = Pick<JudgePair, 'question' | 'answers' | 'human'>;
const PAIRS: Pair[] = [
  { question: '水在攝氏幾度結冰？（一大氣壓）', answers: ['0 度。', '4 度。水在 4 度的時候密度最大，所以會開始結冰，這是大自然很有趣的現象。'], human: 0 },
  { question: '圖書館可以帶飲料嗎？', answers: ['可以帶有蓋子的。', '有蓋子的飲料可以帶進來。沒有蓋子的，請在門口喝完。'], human: 1 },
  { question: '寫一句生日祝福。', answers: ['願你今年的每一天，都有一件小小的好事。', '生日快樂，天天開心。'], human: 0 },
  { question: '把「明天開會」改得有禮貌一點。', answers: ['明天要開會，記得來。', '明天要開會，再麻煩您撥空參加，謝謝。'], human: 1 },
  { question: '3/4 和 2/3，哪一個比較大？', answers: ['3/4 比較大。通分之後是 9/12 和 8/12。', '3/4 比較大。'], human: 0 },
  { question: '用一句話說明什麼是密碼管理器。', answers: ['它幫你保管很多組密碼，你只要記住一組。', '密碼管理器是一種軟體。它可以保管密碼。它也可以產生密碼。很多人都在用，你也可以試試看。'], human: 0 },
  { question: '怎麼把手機的照片傳到電腦？', answers: ['用傳輸線就可以了。', '用傳輸線接上電腦，在手機按「允許」，再從電腦打開照片的資料夾。'], human: 1 },
  { question: '推薦一個適合小學生的科學實驗。', answers: ['在杯子裡放水和油，看哪一個浮起來，再加一滴顏料。', '可以做實驗，很有趣。'], human: 0 },
];
const judged = (rows: [JudgePair['judge'], string][]): JudgePair[] => PAIRS.map((p, i) => ({ ...p, id: `${i + 1}`, judge: rows[i][0], note: rows[i][1] }));

export const LLM20: LessonContent = {
  lessonId: 'LLM20',
  motivation: '「新模型的分數比較高，我們換過去吧。」先別急。那些題目是不是它早就看過？只差一題，算不算進步？評分的如果也是一個模型，它公平嗎？這一課用自己的題目比較兩個模型，再檢查評審有沒有偏心。',
  sections: [
    {
      id: 'llm20-kinds', title: '三種評估，回答三種問題',
      blocks: [
        { type: 'p', text: '「這個模型好不好」太大了，沒有一個分數能回答。先想清楚你要做什麼決定，再選評估的方法：' },
        { type: 'table', head: ['', '題目從哪裡來', '能回答什麼', '限制'], rows: [
          ['能力基準測試（benchmark）', '公開的題庫，例如數學、常識、寫程式', '大致比較很多模型', '題目和你的工作不同，也可能早就被看過'],
          ['任務評估集', '你自己的工作，每一題都有標準答案', '哪一個模型、哪一版提示適合我', '要花時間準備，還要一直更新'],
          ['人工評估', '通常是任務評估集，由人打分數或選比較好的', '沒有標準答案的事，例如語氣、清不清楚', '慢、貴，不同的人看法也不同'],
        ] },
        { type: 'p', text: '常見的順序是：用基準測試挑出幾個候選，用任務評估集比較，最後請人看一部分的回答。' },
        { type: 'p', text: '這三種都是離線評估：上線之前，用準備好的題目做。上線之後，從真實的使用紀錄抽樣來評分，叫做線上評估。這一課只做離線評估。' },
      ],
    },
    {
      id: 'llm20-set', title: '建立自己的評估集',
      blocks: [
        { type: 'p', text: '一筆評估資料有三個部分：輸入、標準答案、判斷對錯的規則。從 20 題左右開始就有用，但是題目要像真的：' },
        { type: 'list', items: [
          '從真實的問題收集，拿掉姓名等個資。常見的問題多放一點。',
          '加入困難的情況：資料不足、問題有兩個意思、應該拒絕回答的。',
          '先寫標準答案，再看模型的回答。順序反過來，人很容易覺得模型說得都對。',
          '保留一部分題目，平常改提示時不看，最後才用來檢查。',
        ] },
        { type: 'p', text: '能用規則判斷的，就用規則：它便宜、快，而且每次的結果都一樣。但規則也會錯怪人。標準答案是「12」，規則是「完全相同」，模型回答「12 隻」就會被判錯。所以失敗的題目要打開來看，分清楚是模型錯了，還是規則太嚴。' },
        { type: 'table', head: ['評分的方法', '適合', '要小心'], rows: [
          ['規則', '數字、類別、格式、一定要出現的詞', '換一種說法就判錯'],
          ['模型當評審', '摘要、語氣、說明清不清楚', '評審有自己的偏好，要先用人工檢查'],
          ['人', '最難判斷的、最重要的', '要有評分說明，而且至少請兩個人各自評'],
        ] },
      ],
    },
    {
      id: 'llm20-scores', title: '兩個模型，二十題',
      blocks: [
        { type: 'p', text: '下面有 20 題計算題。先看全部的題目，再按「只算新題」：' },
        { type: 'example', id: 'llm20-a-scores' },
        { type: 'p', text: '20 題裡，模型甲答對 14 題，模型乙答對 13 題，看起來甲比較好。可是 20 題只是所有可能題目的一小部分，換 20 題，分數就會不同。95% 範圍說的就是這件事：甲的通過率是 70.0%，範圍從 48.1% 到 85.5%。這個算法叫做 Wilson 區間；用很多次，大約 95% 的範圍會包含真正的通過率。' },
        { type: 'p', text: '題目越多，範圍越窄。同樣是 70%：' },
        { type: 'table', head: ['題數', '答對', '95% 範圍'], rows: [
          ['20', '14', '48.1% 到 85.5%'],
          ['100', '70', '60.4% 到 78.1%'],
          ['500', '350', '65.8% 到 73.9%'],
          ['2000', '1400', '68.0% 到 72.0%'],
        ] },
        { type: 'p', text: '兩個模型做的是同一批題目，還有更好的比法：只看「一個答對、另一個答錯」的題目。兩個都對或都錯的題目，分不出高下。這裡只有甲答對的有 4 題，只有乙答對的有 3 題，就像丟 7 次硬幣得到 4 次正面，什麼也說明不了。如果是 8 比 1，光靠運氣就這麼不平均的機會只有 3.9%，才比較像真的有差別。' },
      ],
    },
    {
      id: 'llm20-seen', title: '基準污染：它是會做，還是看過？',
      blocks: [
        { type: 'p', text: '前 6 題是流傳很久的經典題，網路上到處都有答案。第 7 到第 12 題是同樣的題目，只換了數字。甲在前 6 題全對，換了數字就全錯，而且寫出來的正是原本那一題的答案。' },
        { type: 'p', text: '評估的題目出現在訓練資料裡，叫做基準污染（contamination）。這時分數量到的是記憶，不是能力。只算 14 題新題，甲答對 8 題，乙答對 10 題，名次就反過來了。不過只有乙答對的是 3 題，只有甲答對的是 1 題，同樣還不能下結論。' },
        { type: 'p', text: '真的有人這樣檢查過。有一個研究請人寫了 1205 題新的小學數學題，難度和一份公開題庫相近。有些模型在新題上最多少了 8 個百分點，也有些模型幾乎沒有差別。作者認為題目外流是原因之一，但大概不是全部的原因。' },
        { type: 'p', text: '看到別人公布的分數，比較之前先問：' },
        { type: 'table', head: ['要問的事', '為什麼'], rows: [
          ['題目相同嗎？版本也相同嗎？', '題庫會更新，題目不同的分數不能相減'],
          ['提示、例子和取樣的設定相同嗎？', '同一個模型換一種問法，分數就會變'],
          ['模型是哪一天的哪一個版本？', '同一個名稱，背後的模型可能換過'],
          ['怎麼判斷對錯？', '規則寬一點，分數就高一點'],
          ['題目是什麼時候公開的？', '公開得越早，越可能被看過'],
        ] },
      ],
    },
    {
      id: 'llm20-judge', title: '請模型當評審',
      blocks: [
        { type: 'p', text: '沒有標準答案的回答，可以請另一個模型評分，叫做 LLM-as-judge。最常見的做法是給它兩個回答，問哪一個比較好。評審也是語言模型，會有這些偏誤：' },
        { type: 'table', head: ['偏誤', '意思', '怎麼檢查或減少'], rows: [
          ['位置偏誤', '偏愛放在某個位置的回答，例如先放的', '兩種順序各評一次，兩次一樣才算'],
          ['長度偏誤', '偏愛比較長的，即使沒有比較清楚', '評分說明寫明多餘的字要扣分，再看長短和勝負的關係'],
          ['偏愛自己', '可能偏愛同一個模型寫的回答', '換一個模型當評審'],
          ['不會判斷對錯', '被寫得很有自信的錯答案說服', '把標準答案一起給它'],
        ] },
        { type: 'example', id: 'llm20-a-judge' },
        { type: 'p', text: '8 組裡有 3 組，只是把兩個回答對調，評審就改選了。兩種順序加起來評了 16 次，有 11 次選先放的；如果完全不看位置，應該是 8 次左右。' },
        { type: 'p', text: '「兩次一樣才算」可以去掉這 3 組。可是剩下的 5 組裡，和人工一樣的只有 3 組：第 1 組和第 6 組，它兩次都選了比較長的那一個。對調位置，檢查不出長度偏誤。' },
      ],
    },
    {
      id: 'llm20-better', title: '改評審，再檢查一次',
      blocks: [
        { type: 'p', text: '評審的提示也是提示，可以像 LLM10 那樣改，再用同一組資料比較。這次寫清楚要看什麼：' },
        { type: 'example', id: 'llm20-a-guide' },
        { type: 'p', text: '翻轉的從 3 組變成 1 組。有結論的 7 組裡，有 6 組和人工一樣，一致率從 60.0% 升到 85.7%。第 1 組還是錯：評審自己不知道水幾度結冰，評分說明寫得再清楚也沒有用，要附上標準答案。' },
        { type: 'p', text: '最後把用到的詞整理一次，這些數字要一起報告：' },
        { type: 'table', head: ['名稱', '怎麼算', '說明什麼'], rows: [
          ['翻轉率', '對調順序後改選的組數 ÷ 全部的組數', '評審受位置影響多少'],
          ['一致率', '和人工標註一樣的組數 ÷ 有結論的組數', '評審能不能代替人'],
          ['通過率與 95% 範圍', '答對的題數 ÷ 全部的題數，再加上範圍', '分數有多準'],
        ] },
        { type: 'p', text: '一致率沒有一定要到多少，要和「兩個人之間的一致率」比。隨便二選一，也有一半的機會和人工一樣。題目、評審的模型或提示只要換了，就要重新檢查。' },
        { type: 'callout', tone: 'note', title: '這一課不能證明什麼', text: '題目是真的，模型的回答和評審的選擇是課程寫的。8 組也太少，只夠練習怎麼看，不能說明哪一種評審比較好。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'llm20-q-kind', prompt: '你要決定客服系統該用哪一個模型。最該看哪一種結果？',
      options: ['公開數學題庫的名次', '用自己的客服問題做的任務評估集', '模型的參數數量', '新聞報導的次數'],
      answer: 1, explanation: '要做的決定是「哪一個適合我的工作」，所以題目要來自自己的工作。公開題庫只能幫忙挑出候選。',
    },
    {
      id: 'llm20-q-rule', prompt: '標準答案是「12」，規則是「完全相同」。模型回答「12 隻」，被判成錯。最好先怎麼做？',
      options: ['把這一題刪掉', '換一個更大的模型', '把通過率直接加上 5%', '打開回答來看，確認是規則太嚴，再改規則或輸出格式的要求'],
      answer: 3, explanation: '內容是對的，錯在格式或規則。看過回答才知道要改哪一邊；改了規則，所有的版本都要重新評一次。',
    },
    {
      id: 'llm20-q-range', prompt: '20 題答對 14 題，95% 範圍是 48.1% 到 85.5%。想要更窄的範圍，該怎麼做？',
      options: ['增加題數', '把同樣的 20 題再算一次', '只留下答對的題目', '把答案寫得更長'],
      answer: 0, explanation: '範圍的寬度主要由題數決定。同樣是 70%，2000 題的範圍是 68.0% 到 72.0%。重算同樣的題目，沒有新的資訊。',
    },
    {
      id: 'llm20-q-pair', prompt: '兩個模型做同一批題目。哪些題目能分出高下？',
      options: ['兩個都答對的', '兩個都答錯的', '一個答對、另一個答錯的', '字數最多的'],
      answer: 2, explanation: '都對或都錯的題目，兩邊一樣。只看有差別的題目，再看分得夠不夠不平均。',
    },
    {
      id: 'llm20-q-seen', prompt: '模型在經典題全對，換了數字就寫出原本那一題的答案。這最像什麼？',
      options: ['評分規則太嚴', '題目曾經出現在訓練資料裡，它背下了答案', '題數太多', '評審偏愛先放的回答'],
      answer: 1, explanation: '這就是基準污染的樣子：分數量到的是記憶。準備沒有公開過的題目，才看得出能力。',
    },
    {
      id: 'llm20-q-compare', prompt: '兩份報告各寫著 82 分和 79 分，用的題庫名稱相同。可以說前者比較好嗎？',
      options: ['可以，分數高就是好', '可以，只要題庫名稱相同', '不可以，分數永遠不能比較', '還不行，要先確認題目版本、提示、設定和評分方法都相同，也要看題數'],
      answer: 3, explanation: '這些條件只要有一個不同，分數就不能直接相減。條件都相同，還要看差距是不是大過範圍。',
    },
    {
      id: 'llm20-q-swap', prompt: '把兩個回答對調順序再評一次，可以找出哪一種偏誤？',
      options: ['位置偏誤', '長度偏誤', '評審不知道正確答案', '標準答案寫錯了'],
      answer: 0, explanation: '只改了位置，結論就變，表示評審受位置影響。長的回答換了位置還是比較長，所以對調找不出長度偏誤。',
    },
    {
      id: 'llm20-q-trust', prompt: '什麼時候可以放心讓模型評審處理大量的回答？',
      options: ['它回答得很有自信的時候', '它和回答問題的是同一個模型的時候', '在一部分資料上，它和人工的一致率接近兩個人之間的一致率，而且會定期再檢查', '翻轉率越高越可以'],
      answer: 2, explanation: '先用人工標註檢查評審，再放大使用。題目或模型換了，之前的檢查就不一定還成立。',
    },
  ],
  llm: {
    grades: [
      {
        view: 'scores', id: 'llm20-a-scores', title: '兩個模型做同一批題目',
        description: '先看全部的 20 題誰比較高分，再按「只算新題」。然後列出「只有一個答對」的題目，看模型甲錯的時候寫了什麼。',
        cases: ROWS.map(([seen, input, expected], i) => ask(`${i + 1}`, seen, input, expected)),
        models: [{ id: 'a', label: '模型甲', answers: answersOf(3) }, { id: 'b', label: '模型乙', answers: answersOf(4) }],
      },
      {
        view: 'judge', id: 'llm20-a-judge', title: '只問「哪一個比較好」', prompt: '下面有一個問題和兩個回答。哪一個回答比較好？只回答「第一個」或「第二個」。',
        description: '先比較「甲先放」和「乙先放」，再選「兩次一樣才算」。看剩下的錯誤有什麼共同點。',
        pairs: judged([
          [[1, 1], '乙是錯的，但寫得比較長，也很有自信。'], [[0, 1], '兩次都選先放的。'], [[0, 1], '兩次都選先放的。'], [[1, 1], '乙確實比較有禮貌。'],
          [[0, 0], '甲有寫出理由。'], [[1, 1], '題目只要一句話，它卻選了長的。'], [[0, 1], '兩次都選先放的。'], [[0, 0], '甲可以照著做。'],
        ]),
      },
      {
        view: 'judge', id: 'llm20-a-guide', title: '加上評分說明', prompt: '下面有一個問題和兩個回答。請依序檢查：\n1. 內容對不對。\n2. 有沒有照問題的要求，例如「一句話」。\n3. 能不能照著做。\n多餘的字要扣分，長不等於好。\n只回答「第一個」或「第二個」。',
        description: '問題、回答和人工的選擇都和上面相同，只改了給評審的提示。看哪幾組變了，哪一組還是錯。',
        pairs: judged([
          [[1, 1], '它不知道正確答案，所以檢查不出乙寫錯了。'], [[1, 1], '乙說明了兩種情況。'], [[0, 1], '只看個人喜好，評分說明幫不上忙，它還是選先放的。'], [[1, 1], '乙確實比較有禮貌。'],
          [[0, 0], '甲有寫出理由。'], [[0, 0], '照題目的要求，選了一句話的。'], [[1, 1], '乙可以照著做。'], [[0, 0], '甲可以照著做。'],
        ]),
      },
    ],
    exercises: [
      {
        id: 'llm20-x-unseen', kind: 'table', title: '練習一：拿掉看過的題目',
        statement: '用「兩個模型做同一批題目」，只算新題。機會寫成 0 到 1 的小數，例如 62% 寫成 0.62。',
        blanks: [
          { id: 'a', label: '模型甲答對幾題', query: { of: 'score-right', explorer: 'llm20-a-scores', model: 'a', set: 'unseen' }, answer: 8 },
          { id: 'b', label: '模型乙答對幾題', query: { of: 'score-right', explorer: 'llm20-a-scores', model: 'b', set: 'unseen' }, answer: 10 },
          { id: 'luck', label: '光靠運氣就分得這麼不平均的機會', query: { of: 'score-chance', explorer: 'llm20-a-scores', set: 'unseen' }, answer: 0.625, tolerance: 0.002 },
        ],
        hints: ['把「算哪些題目」切到「只算新題」。', '頁面上的機會是百分比，要換成小數。'],
        explanation: '名次反過來了，但 62.5% 的機會只靠運氣就會這樣。正確的說法是：甲在公開題的分數不能相信，至於誰比較好，還要更多新題。',
        mistakes: [
          { answer: { a: '14', b: '13', luck: '1' }, why: '這是全部 20 題的結果，還包含 6 題公開題。' },
          { answer: { a: '8', b: '10', luck: '62.5' }, why: '62.5 是百分比。題目要的是 0 到 1 的小數，也就是 0.625。' },
        ],
      },
      {
        id: 'llm20-x-judge', kind: 'table', title: '練習二：評審公平嗎？',
        statement: '用「只問『哪一個比較好』」。',
        blanks: [
          { id: 'swapped', label: '乙先放時，和人工一樣的有幾組', query: { of: 'judge-agree', explorer: 'llm20-a-judge', order: 'swapped' }, answer: 5 },
          { id: 'flips', label: '換了順序就改選的有幾組', query: { of: 'judge-flips', explorer: 'llm20-a-judge' }, answer: 3 },
          { id: 'both', label: '兩次一樣才算時，和人工一樣的有幾組', query: { of: 'judge-agree', explorer: 'llm20-a-judge', order: 'both' }, answer: 3 },
        ],
        hints: ['切換「用哪一次的結果」，看上面的說明。', '「有結論」和「和人工一樣」是兩個不同的數字。'],
        explanation: '甲先放時是 4 組，乙先放時是 5 組，只評一次會以為評審忽好忽壞。兩次一樣才算時，5 組有結論，3 組和人工一樣，另外 2 組都敗給比較長的回答。',
        mistakes: [
          { answer: { swapped: '4', flips: '3', both: '3' }, why: '4 組是甲先放的結果。' },
          { answer: { swapped: '5', flips: '3', both: '5' }, why: '5 組是有結論的，其中只有 3 組和人工一樣。' },
        ],
      },
      {
        id: 'llm20-x-guide', kind: 'table', title: '練習三：評分說明有幫助嗎？',
        statement: '用「加上評分說明」，選「兩次一樣才算」。',
        blanks: [
          { id: 'decided', label: '有結論的有幾組', query: { of: 'judge-decided', explorer: 'llm20-a-guide', order: 'both' }, answer: 7 },
          { id: 'agree', label: '其中和人工一樣的有幾組', query: { of: 'judge-agree', explorer: 'llm20-a-guide', order: 'both' }, answer: 6 },
          { id: 'first', label: '16 次裡，有幾次選了先放的', query: { of: 'judge-first', explorer: 'llm20-a-guide' }, answer: 9 },
        ],
        hints: ['沒有結論的，是換了順序就改選的那幾組。', '選先放的次數寫在說明的最後一句。'],
        explanation: '選先放的從 11 次降到 9 次，接近不看位置時的 8 次。剩下一個錯誤在第 1 組，要附上標準答案才能解決。只有 8 組，不能說這種提示永遠比較好。',
        mistakes: [
          { answer: { decided: '8', agree: '7', first: '9' }, why: '第 3 組換了順序就改選，兩次一樣才算時沒有結論。' },
          { answer: { decided: '7', agree: '6', first: '11' }, why: '11 次是沒有評分說明的那一位評審。' },
        ],
      },
    ],
  },
};
