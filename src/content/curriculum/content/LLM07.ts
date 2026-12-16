import type { LessonContent } from '../schema';
import type { ToyContext, ToyModel } from '@/lib/llm/sampling';

/**
 * LLM07 解碼策略與取樣. An llm-explorer lesson (sampling-explorer, and the decoder explorer of LLM-2b: docs/curriculum/
 * LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 B), with no programs. Every model is a toy whose numbers are the lesson's own
 * (示意資料); they are chosen so that greedy misses the likelier sentence, the total prefers the short one, a strong penalty
 * changes a room number, and a stop sequence lies across two tokens. tests/llm07-facts.test.ts holds the prose to the engine.
 *
 * Sources: Holtzman et al. 2019 (arXiv 1904.09751, §2.2, §3: beam search suits output that is tightly scoped by its input and
 * makes open-ended text dull and repetitive; top-p), Wu et al. 2016 (arXiv 1609.08144, §7: without length normalization beam
 * search favours shorter results), Keskar et al. 2019 (arXiv 1909.05858, §4.1: the penalty, about 1.2 with greedy, not used in training).
 */
const p = (context: string[], of: [string, number][]): ToyContext => ({ context, candidates: of.map(([token, probability]) => ({ token, probability })) });
const l = (context: string[], of: [string, number][]): ToyContext => ({ context, candidates: of.map(([token, logit]) => ({ token, logit })) });

const FERRY_FIRST: [string, number][] = [['船', 0.5], ['渡輪', 0.4], ['客輪', 0.1]];
const FERRY_REST = [
  p(['船'], [['在', 0.4], ['六點', 0.35], ['會', 0.25]]), p(['渡輪'], [['六點', 0.85], ['會', 0.15]]), p(['客輪'], [['六點', 0.6], ['在', 0.4]]),
  p(['會'], [['在', 0.7], ['六點', 0.3]]), p(['在'], [['六點', 0.9], ['傍晚', 0.1]]), p(['六點'], [['開', 0.6], ['出發', 0.4]]), p(['傍晚'], [['出發', 0.7], ['開', 0.3]]),
  p(['開'], [['。', 0.95], ['航', 0.05]]), p(['航'], [['。', 0.9], ['了', 0.1]]), p(['出發'], [['。', 0.95], ['了', 0.05]]), p(['了'], [['。', 0.97], ['嗎', 0.03]]), p(['嗎'], [['。', 0.9], ['了', 0.1]]),
];
const FERRY: ToyModel = { end: '。', contexts: [p([], FERRY_FIRST), ...FERRY_REST] };
const LINE: ToyModel = { end: '。', contexts: [
  p([], [['請', 0.9], ['先', 0.1]]), p(['先'], [['等候', 0.8], ['在', 0.2]]), p(['請'], [['在', 0.6], ['稍候', 0.4]]), p(['在'], [['黃線', 0.95], ['線', 0.05]]),
  p(['線'], [['後方', 0.9], ['後', 0.1]]), p(['黃線'], [['後方', 0.7], ['後', 0.3]]), p(['後方'], [['等候', 0.8], ['稍候', 0.2]]), p(['後'], [['等候', 0.75], ['稍候', 0.25]]),
  p(['等候'], [['。', 0.95], ['，', 0.05]]), p(['稍候'], [['。', 0.9], ['，', 0.1]]), p(['，'], [['請', 0.6], ['先', 0.4]]),
] };
const HEIGHT: ToyModel = { end: '。', contexts: [p(['是'], [['3952', 0.88], ['3592', 0.07], ['3925', 0.05]]), p(['公尺'], [['。', 0.95], ['左右', 0.05]]), p(['左右'], [['。', 0.95], ['，', 0.05]]), p([], [['公尺', 0.97], ['米', 0.03]]), p(['米'], [['。', 0.95], ['，', 0.05]])] };
const DOOR: ToyModel = { end: '。', contexts: [
  p(['站著'], [['一隻貓', 0.2], ['一個孩子', 0.18], ['一棵樹', 0.16], ['一位老人', 0.14], ['一頭鹿', 0.12], ['一封信', 0.1], ['一陣風', 0.06], ['月亮', 0.04]]),
  p(['，'], [['一動也不動', 0.55], ['輕輕敲門', 0.45]]), p(['一動也不動'], [['。', 0.9], ['，', 0.1]]), p(['輕輕敲門'], [['。', 0.9], ['，', 0.1]]), p([], [['，', 0.6], ['。', 0.4]]),
] };
const SEA: ToyModel = { end: '。', contexts: [
  l(['海風'], [['吹著', 2], ['很涼', 1]]), l(['吹著'], [['，', 2], ['石頭', 1.4], ['。', 0.5]]), l(['，'], [['吹著', 1.8], ['浪花', 1.6], ['遊客', 1]]),
  l(['浪花'], [['拍著', 2.2], ['很白', 1]]), l(['遊客'], [['走著', 1.5], ['。', 1]]), l(['走著'], [['。', 2], ['，', 1]]), l(['拍著'], [['石頭', 2], ['，', 1.8]]),
  l(['石頭'], [['。', 2], ['，', 1.5]]), l(['很涼'], [['。', 2], ['，', 1.6]]), l(['很白'], [['。', 2], ['，', 1.6]]),
] };
const AFTER: [string, number][] = [['號', 2.5], ['0', -1]];
const ROOM: ToyModel = { end: '。', contexts: [
  l(['是'], [['3', 2.4], ['5', 0.8]]), l(['是', '3'], [['0', 2.2], ['1', 1]]), l(['0'], [['3', 2], ['8', 1.2], ['5', 0.4]]), l(['3'], AFTER), l(['8'], AFTER), l(['5'], AFTER), l(['1'], AFTER),
  l(['號'], [['。', 2], ['房', 0.5]]), l(['房'], [['。', 2], ['間', 0.5]]), l(['間'], [['。', 2], ['房', 0.5]]),
] };
const NEW_QUESTION = '\n問：';
const DESK: ToyModel = { end: '<end>', contexts: [
  l(['答：'], [['六點', 2.2], ['七點', 0.8]]), l(['六點'], [['開船', 2], ['出發', 1.2]]), l(['七點'], [['開船', 2], ['出發', 1.2]]), l(['六點', '開船'], [['。', 2.5], ['，', 0.5]]), l(['，'], [['六點', 1], ['。', 0.5]]),
  l(['出發'], [['。', 2.5], ['，', 0.5]]), l(['。'], [['\n', 1.8], ['<end>', 1]]), l(['\n'], [['問：', 2], ['答：', 0.5]]), l(['？', '\n'], [['答：', 2.5], ['問：', 0.5]]), l(['問：'], [['幾點', 1.6], ['票價', 1.2]]),
  l(['幾點'], [['開船', 2], ['到岸', 1.1]]), l(['開船'], [['？', 2], ['。', 0.4]]), l(['到岸'], [['？', 2], ['。', 0.4]]), l(['票價'], [['？', 2], ['。', 0.4]]), l(['？'], [['\n', 2], ['答：', 0.5]]),
] };

export const LLM07: LessonContent = {
  lessonId: 'LLM07',
  motivation: '港口要做三件事：把船班告示翻成中文、替服務台回答旅客的問題、替兒童區寫海邊的小故事。三件事用的是同一個模型，第一次試用卻很不順：告示少翻了一半，服務台回答完還自己編出下一個問題，故事則一直寫「吹著，吹著，吹著」。模型的參數沒有壞，問題出在「從機率裡選字」的方法。這一課用看得見每個機率的小模型，把選字的方法一個一個試過，再替三件事各選一組設定。',
  sections: [
    {
      id: 'llm07-beam', title: '每一步選最好，整句不一定最好',
      blocks: [
        { type: 'p', text: 'LLM01 說過，模型每一步給出下一個 token 的機率，greedy 就選最高的那一個。它很快，可是選了就不能回頭。' },
        { type: 'p', text: '把告示「The ferry leaves at six.」翻成中文。第一個 token，「船」是 0.5，「渡輪」是 0.4，greedy 選「船」。但是「渡輪」後面幾乎一定接「六點」，「船」後面卻有好幾種接法，機率就分散了。整句的機率要把每一步乘起來：' },
        { type: 'table', head: ['句子', '每一步的機率', '整句的機率'], rows: [
          ['船在六點開。（greedy）', '0.5 × 0.4 × 0.9 × 0.6 × 0.95', '0.1026'],
          ['渡輪六點開。', '0.4 × 0.85 × 0.6 × 0.95', '0.1938'],
        ] },
        { type: 'p', text: 'beam search（束搜尋）的做法是多留幾句。寬度 2 就是每一步都留下目前最好的 2 句，各自往下接，再從全部接法裡挑出 2 句。' },
        { type: 'example', id: 'llm07-d-ferry' },
        { type: 'p', text: '按到第 2 步，「渡輪六點」已經排到「船在」前面，原本第二名的開頭追上來了。寬度 1 就是 greedy，問了模型 5 次。寬度 2 問了 8 次，找到機率高將近一倍的句子。再加寬到 3 或 4，第一名沒有變，只是問得更多。' },
        { type: 'callout', tone: 'note', title: '分數是把對數加起來', text: '很多小於 1 的數相乘會變得太小。所以探索器和真正的程式一樣，把每個機率取對數再相加。分數都是負的，越接近 0 越好。探索器的機率都是課程寫的示意資料，不是真實模型的輸出。' },
      ],
    },
    {
      id: 'llm07-length', title: '總分會偏愛短句',
      blocks: [
        { type: 'p', text: '另一張告示是「Please wait behind the yellow line.」。這次 greedy 翻得完整：「請在黃線後方等候。」。寬度 2 以上反而選了「請稍候。」，黃線不見了。多找幾句，找到的是分數更高的，不一定是更好的。' },
        { type: 'example', id: 'llm07-d-line' },
        { type: 'p', text: '每多一個 token，就要多乘一個小於 1 的數，分數只會變低。「請稍候。」只有 3 個 token，總分 −1.13；「請在黃線後方等候。」有 6 個 token，總分 −1.30。句子短就占便宜，意思有沒有翻完，分數看不出來。' },
        { type: 'p', text: '常見的補救是把總分除以長度，比較平均每個 token 的分數。按「每個 token 的平均分數」，短句是 −0.38，長句是 −0.22，完整的那句回到第一名。實際的系統常常只除以長度的某個次方，因為直接除有時會反過來偏愛長句。' },
        { type: 'callout', tone: 'warning', title: '「機率最高的句子就是最好的句子」', text: '不一定。翻譯、摘要、把語音變成文字，答案被輸入限制得很緊，多找幾句通常有幫助。寫故事或聊天沒有標準答案，一直挑最可能的字，研究發現反而容易平淡、重複。' },
      ],
    },
    {
      id: 'llm07-sample', title: 'temperature、top-k、top-p：要留下多少可能',
      blocks: [
        { type: 'p', text: '取樣是照機率抽籤。三個設定都在決定「哪些字有機會被抽到」，差別在切的方法。先看答案只有一個的問題：玉山的高度是 3952 公尺，模型給正確答案 0.88，另外兩個寫錯的數字合起來 0.12。' },
        { type: 'example', id: 'llm07-s-height' },
        { type: 'p', text: '再看沒有標準答案的故事開頭：「門後站著」。八個接法的機率從 0.2 到 0.04，都說得通。' },
        { type: 'example', id: 'llm07-s-door' },
        { type: 'p', text: '兩個探索器用同樣的設定，結果差很多。空格裡的數字是留下幾個候選：' },
        { type: 'table', head: ['設定', '玉山的高度', '門後站著'], rows: [
          ['temperature 1，不篩選', '3 個，有 12% 會寫錯', '8 個'],
          ['top-k = 3', '3 個，一個也沒刪掉', '3 個，刪掉五個說得通的'],
          ['top-p = 0.75', '1 個，只剩正確的', '5 個'],
          ['temperature 2，top-p = 0.75', '2 個，又有 22% 會寫錯', '6 個'],
        ] },
        { type: 'p', text: 'top-k 不管分布長什麼樣子，永遠留一樣多。top-p 會看情況：很有把握時留得少，很多種都可以時留得多。所以候選的把握程度常常改變時，top-p 通常比較好用。' },
        { type: 'p', text: '最後一列要小心。temperature 先算，top-p 後算。temperature 提高之後，正確答案從 0.88 變成 0.66，不到 0.75，所以錯的數字又被留下來了。調高一個設定，可能抵消另一個設定。' },
        { type: 'callout', tone: 'tip', title: '一次只動一個', text: '先固定 top-p 調 temperature，或固定 temperature 調 top-p。兩個一起改，看到輸出變了，也不知道是誰造成的。' },
      ],
    },
    {
      id: 'llm07-repeat', title: '重複懲罰：打斷迴圈，也可能寫錯',
      blocks: [
        { type: 'p', text: '「吹著，」後面最可能的字還是「吹著」，於是一直繞圈。重複懲罰會把已經出現過的 token 的 logit 變小，再算 softmax。' },
        { type: 'example', id: 'llm07-d-sea' },
        { type: 'p', text: '第 3 步，「吹著」的 logit 是 1.8，「浪花」是 1.6。懲罰設成 1.2，「吹著」變成 1.8 ÷ 1.2 = 1.5，輸給「浪花」，句子就往前走了。' },
        { type: 'list', items: [
          'logit 大於 0 時除以懲罰值，小於 0 時乘以懲罰值，兩種都是變小。如果負數也用除的，反而會變大。',
          '懲罰 1 等於沒有懲罰。提出這個方法的論文搭配 greedy，用的大約是 1.2，而且只在生成時用，訓練時不用。',
          '有些服務的「重複懲罰」是直接減掉一個數，不是用除的。兩種的數值不能互換，要看文件。',
        ] },
        { type: 'p', text: '懲罰分不出「囉嗦的重複」和「必要的重複」。下面的房號是 303，第二個 3 本來就該重複：' },
        { type: 'example', id: 'llm07-d-room' },
        { type: 'p', text: '懲罰 1.2 時還是 303。調到 2，第二個 3 的 logit 從 2 變成 1，輸給 1.2 的「8」，房號就變成 308。號碼、人名、程式碼和 JSON 的括號都需要重複，這類輸出不要用太重的懲罰。' },
      ],
    },
    {
      id: 'llm07-stop', title: '什麼時候停',
      blocks: [
        { type: 'p', text: '服務台的提示寫成「問：……答：……」。模型學過很多這種格式，回答完一題，很自然就接著寫下一個「問：」。它不知道你只要一題。' },
        { type: 'p', text: '生成會因為三種原因停下來：' },
        { type: 'table', head: ['原因', '誰決定', '輸出完整嗎'], rows: [
          ['選到結束 token', '模型', '通常完整'],
          ['出現停止序列', '你指定的一段文字', '停在那段文字之前，通常完整'],
          ['到達長度上限', '你設定的 token 數', '可能斷在一句話中間'],
        ] },
        { type: 'example', id: 'llm07-d-desk' },
        { type: 'p', text: '不使用停止序列時，模型把同一題又問又答，寫到 16 個 token 的上限，斷在「問：」。把停止序列設成「換行，再接問：」，就停在第一個答案後面。這段文字其實是兩個 token，程式比對的是接起來的文字，所以跨 token 也找得到。停止序列本身不會出現在輸出裡。' },
        { type: 'p', text: '改用「。」當停止序列也會停，但句號不見了，而且答案如果有兩句話，第二句就沒有了。停止序列要選正常答案裡不會出現的文字。' },
        { type: 'callout', tone: 'warning', title: '別只看文字，也要看停止的原因', text: '長度上限只會切斷，不會讓模型寫得比較短。想要短的答案，要在提示裡說明。程式收到結果時，應該檢查是哪一種原因：如果是長度上限，內容可能不完整，不能直接拿去用。' },
      ],
    },
    {
      id: 'llm07-choose', title: '替三件事選設定',
      blocks: [
        { type: 'p', text: '選設定之前，先問兩個問題：正確答案是不是只有一種？寫錯的代價高不高？' },
        { type: 'table', head: ['工作', '先從這裡試', '理由'], rows: [
          ['翻譯告示', 'greedy，或寬度小的 beam search，並用長度修正', '意思由原文決定，要完整、穩定'],
          ['抽取日期、房號、金額', 'temperature 0，不用重複懲罰', '只有一個答案，而且號碼需要重複'],
          ['服務台問答', '低 temperature，搭配 top-p，設定停止序列和長度上限', '用詞可以有一點變化，事實不行'],
          ['寫故事、想點子', 'temperature 接近 1，搭配 top-p，多試幾個種子', '要有變化；輕微的重複懲罰可以打斷迴圈'],
        ] },
        { type: 'list', items: [
          '這些是開始試的位置，不是標準答案。要拿自己的題目試，每組設定多跑幾次，再比較。',
          'temperature 0 讓選擇固定，不會讓答案變正確。模型把錯的答案排在第一名時，它每次都會給同一個錯的答案。',
          '很多聊天服務不提供 beam search，有些模型也不開放調 temperature。能用什麼，以服務的文件為準。',
          '就算設成 0，真實的服務偶爾還是會有小差異，因為很多計算同時進行，加總的順序會影響最後幾位數字。',
        ] },
        { type: 'p', text: '三件事的毛病都找到了：告示被總分偏愛短句害的，加上長度修正；服務台少了停止序列；故事需要取樣，或輕微的重複懲罰。模型一個參數都沒有改。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'llm07-q-greedy', prompt: 'greedy 每一步都選機率最高的 token，為什麼整句的機率不一定最高？',
      options: ['因為它每一步都有亂數', '因為第一步的高機率，後面可能接著一連串分散的低機率', '因為它不看前面的 token', '因為它會跳過結束 token'],
      answer: 1, explanation: '整句的機率是每一步相乘。「船」開頭比較高，後面卻比「渡輪」分散，乘起來就輸了。greedy 沒有亂數，也看得到前面的 token。',
    },
    {
      id: 'llm07-q-short', prompt: '翻譯系統用 beam search，常常漏翻後半句。最先該檢查什麼？',
      options: ['temperature 是不是太高', '亂數種子有沒有固定', '重複懲罰是不是 1', '有沒有用句子的長度修正分數'],
      answer: 3, explanation: '只比總分時，每多一個 token 分數就更低，短句占便宜。beam search 沒有抽籤，所以和種子無關。',
    },
    {
      id: 'llm07-q-topp', prompt: '下一個 token 的機率是 0.9、0.05、0.03、0.02。top-k = 3 和 top-p = 0.8 各留下幾個？',
      options: ['3 個和 1 個', '3 個和 3 個', '1 個和 3 個', '3 個和 4 個'],
      answer: 0, explanation: 'top-k 固定留 3 個。top-p 從最大的開始加，0.9 已經超過 0.8，所以只留 1 個。模型很有把握時，top-p 留得少。',
    },
    {
      id: 'llm07-q-hot', prompt: 'top-p 固定是 0.75。把 temperature 從 1 提高到 2，通常會怎樣？',
      options: ['留下的候選一定不變，因為 top-p 沒有改', '留下的候選變少，因為分布更集中', '留下的候選可能變多，因為分布變平了', '只有生成速度改變'],
      answer: 2, explanation: 'temperature 先算。分布變平之後，要加更多候選才到 0.75，原本被刪掉的不可能的字又回來了。',
    },
    {
      id: 'llm07-q-json', prompt: '模型要輸出一份 JSON，裡面有很多重複的欄位名稱和引號。重複懲罰設成 2，最可能發生什麼事？',
      options: ['JSON 變得更整齊', '沒有影響，懲罰只管中文字', '輸出一定變短', '需要重複的符號或名稱被換成別的字，格式壞掉'],
      answer: 3, explanation: '懲罰分不出必要的重複。欄位名稱、引號和括號都需要一再出現，重的懲罰會讓它們輸給別的 token，就像房號 303 變成 308。',
    },
    {
      id: 'llm07-q-cut', prompt: '服務回傳一段文字，停止的原因是「到達長度上限」。程式應該怎麼做？',
      options: ['當成可能不完整，加大上限重試，或告訴使用者被切斷了', '直接採用，因為模型寫完了', '把最後一個字刪掉就好', '把 temperature 調成 0 再讀一次同一段文字'],
      answer: 0, explanation: '長度上限是外面的限制，模型可能還沒寫完。選到結束 token 才表示模型自己覺得寫完了。',
    },
    {
      id: 'llm07-q-task', prompt: '要從收據的文字抽出金額，再填進帳本。哪一組設定最適合先試？',
      options: ['temperature 1.2，多跑幾次挑最有創意的', '重複懲罰 2，避免出現一樣的數字', 'temperature 0，不用重複懲罰，並檢查格式', 'temperature 1，不設長度上限'],
      answer: 2, explanation: '金額只有一個正確答案，需要穩定，數字也可能需要重複。設定不能保證正確，所以還要檢查格式，重要的欄位再人工核對。',
    },
  ],
  llm: {
    samplers: [
      {
        id: 'llm07-s-height', title: '只有一個答案：玉山的高度',
        description: '先記下三個候選的機率，再試 top-k = 3、top-p = 0.75，最後把 temperature 拉到 2。看寫錯的數字什麼時候被刪掉，什麼時候又回來。',
        model: HEIGHT, prompt: ['玉山', '的', '高度', '是'], settings: { temperature: 1, topK: 0, topP: 1, seed: 1 }, maxSteps: 6,
      },
      {
        id: 'llm07-s-door', title: '很多種都可以：門後站著誰',
        description: '用同樣的設定再試一次，比較留下幾個候選。接著換幾個種子，看故事怎麼改變；temperature 設成 0，不管換哪個種子都一樣。',
        model: DOOR, prompt: ['門', '後', '站著'], settings: { temperature: 1, topK: 0, topP: 1, seed: 1 }, maxSteps: 8,
      },
    ],
    decoders: [
      { id: 'llm07-d-ferry', view: 'beam', title: '翻譯船班告示', description: '從寬度 2 開始，一步一步看哪幾句留下來、哪幾句被刪掉。再換成寬度 1，也就是 greedy。', model: FERRY, prompt: [], width: 2, most: 10 },
      { id: 'llm07-d-line', view: 'beam', title: '翻譯候船告示', description: '按到最後一步，再切換「分數總和」和「每個 token 的平均分數」，看第一名怎麼換人。', model: LINE, prompt: [], width: 2, most: 10 },
      { id: 'llm07-d-sea', view: 'repeat', title: '一直吹的海風', description: '先不懲罰，按到最後，看它繞圈。再把懲罰換成 1.2，看第 3 步選了什麼。', model: SEA, prompt: ['海風'], most: 10, penalties: [1, 1.2, 2], penalty: 1, stops: [] },
      { id: 'llm07-d-room', view: 'repeat', title: '房號 303', description: '依序試 1、1.2、2 三種懲罰，看第 3 步的兩個數字誰比較高。', model: ROOM, prompt: ['你的', '房號', '是'], most: 8, penalties: [1, 1.2, 2], penalty: 1, stops: [] },
      { id: 'llm07-d-desk', view: 'repeat', title: '服務台回答完，又問了一題', description: '先不使用停止序列，按到最後。再換成另外兩種，看停在哪裡、停止的原因是什麼。↵ 代表換行。', model: DESK, prompt: ['問：', '幾點', '開船', '？', '\n'], most: 16, penalties: [1], penalty: 1, stops: [NEW_QUESTION, '。'] },
    ],
    exercises: [
      {
        id: 'llm07-x-beam', kind: 'table', title: '練習一：兩種寬度差多少',
        statement: '用「翻譯船班告示」。先自己把每一步的機率乘起來，算出 greedy 那句的整句機率，再從探索器讀出寬度 2 的結果（機率取到小數第 4 位）。',
        blanks: [
          { id: 'greedy', label: '寬度 1 第一名的整句機率', query: { of: 'beam-probability', explorer: 'llm07-d-ferry', width: 1 }, answer: 0.1026, tolerance: 0.0005 },
          { id: 'two', label: '寬度 2 第一名的整句機率', query: { of: 'beam-probability', explorer: 'llm07-d-ferry', width: 2 }, answer: 0.1938, tolerance: 0.0005 },
          { id: 'asked', label: '寬度 2 總共問模型幾次', query: { of: 'beam-asked', explorer: 'llm07-d-ferry', width: 2 }, answer: 8 },
        ],
        hints: ['greedy 的句子是「船在六點開。」，句號也算一步。', '0.5 × 0.4 × 0.9 × 0.6 × 0.95。'],
        explanation: 'greedy 是 0.1026，寬度 2 是 0.4 × 0.85 × 0.6 × 0.95 = 0.1938。第 1 步只問一次，第 2 到第 4 步各問兩次，第 5 步其中一句已經結束，只剩一句要問，所以是 1 + 2 + 2 + 2 + 1 = 8 次。',
        mistakes: [
          { answer: { greedy: '0.108', two: '0.204', asked: '8' }, why: '少乘了句號的 0.95。結束也是一步。' },
          { answer: { greedy: '0.1026', two: '0.1938', asked: '10' }, why: '不是 5 步 × 2 句：第一步只有一個開頭，結束的句子也不用再問。' },
        ],
      },
      {
        id: 'llm07-x-average', kind: 'choice', title: '練習二：換一種排名',
        statement: '用「翻譯候船告示」，寬度 2，最後改用「每個 token 的平均分數」排名。第一名是哪一句？',
        query: { of: 'beam-best', explorer: 'llm07-d-line', width: 2, by: 'average' },
        options: ['請稍候', '先等候', '請在黃線後方等候', '請在黃線後等候'], answer: 2,
        hints: ['兩句的總分是 −1.13 和 −1.30。', '分別除以 3 和 6，再看誰比較接近 0。'],
        explanation: '−1.13 ÷ 3 約是 −0.38，−1.30 ÷ 6 約是 −0.22。−0.22 比較接近 0，所以完整的句子是第一名。',
        mistakes: [
          { answer: { choice: '0' }, why: '這是用分數總和排名的第一名。' },
          { answer: { choice: '3' }, why: '寬度 2 時，這句在中途就被刪掉了。' },
        ],
      },
      {
        id: 'llm07-x-keep', kind: 'table', title: '練習三：同一個 top-p，兩種題目',
        statement: 'temperature 1、top-p = 0.5。先用手算，再到兩個取樣探索器核對。',
        blanks: [
          { id: 'height', label: '「玉山的高度是」：3952 最後的機率', query: { of: 'probability', explorer: 'llm07-s-height', context: ['是'], token: '3952', settings: { temperature: 1, topP: 0.5 } }, answer: 1, tolerance: 0.001 },
          { id: 'cat', label: '「門後站著」：一隻貓最後的機率', query: { of: 'probability', explorer: 'llm07-s-door', context: ['站著'], token: '一隻貓', settings: { temperature: 1, topP: 0.5 } }, answer: 0.37, tolerance: 0.005 },
          { id: 'old', label: '「門後站著」：一位老人最後的機率', query: { of: 'probability', explorer: 'llm07-s-door', context: ['站著'], token: '一位老人', settings: { temperature: 1, topP: 0.5 } }, answer: 0, tolerance: 0.001 },
        ],
        hints: ['從最大的開始加，第一次達到 0.5 就停。', '0.2 + 0.18 = 0.38，還不到；再加 0.16 是 0.54。', '留下的要除以它們的總和。'],
        explanation: '3952 一個就有 0.88，超過 0.5，只留它，機率變成 1。門後的故事要留三個，總和 0.54：一隻貓是 0.2 ÷ 0.54 = 0.37。一位老人排第四，被刪掉，機率是 0。',
        mistakes: [
          { answer: { height: '0.88', cat: '0.2', old: '0' }, why: '刪掉一些候選之後，剩下的要重新分配，加起來才是 1。' },
          { answer: { height: '1', cat: '0.526', old: '0' }, why: '只留了兩個，加起來 0.38，還沒有達到 0.5。' },
        ],
      },
      {
        id: 'llm07-x-penalty', kind: 'table', title: '練習四：懲罰之後誰比較高',
        statement: '用「房號 303」，懲罰設成 2，看第 3 步。先算 3 的新 logit，再讀出兩個機率（可以寫百分比）。',
        blanks: [
          { id: 'three', label: '懲罰後，選 3 的機率', query: { of: 'repeat-probability', explorer: 'llm07-d-room', penalty: 2, step: 3, token: '3' }, answer: 0.361, tolerance: 0.002 },
          { id: 'eight', label: '懲罰後，選 8 的機率', query: { of: 'repeat-probability', explorer: 'llm07-d-room', penalty: 2, step: 3, token: '8' }, answer: 0.441, tolerance: 0.002 },
        ],
        hints: ['3 已經出現過，logit 是 2 ÷ 2 = 1。', '8 沒有出現過，logit 還是 1.2。'],
        explanation: '3 的 logit 從 2 變成 1，比 8 的 1.2 低，所以機率從 60.6% 掉到 36.1%，8 變成 44.1%，房號就寫錯了。',
        mistakes: [
          { answer: { three: '0.606', eight: '0.272' }, why: '這是沒有懲罰時的機率。' },
          { answer: { three: '0.303', eight: '0.272' }, why: '懲罰除的是 logit，不是機率；改完要重新算 softmax。' },
        ],
      },
      {
        id: 'llm07-x-stop', kind: 'choice', title: '練習五：為什麼停下來',
        statement: '用「服務台回答完，又問了一題」，不使用停止序列。生成是因為什麼停下來的？',
        query: { of: 'repeat-stop', explorer: 'llm07-d-desk', penalty: 1 },
        options: ['到達長度上限', '選到結束 token', '出現停止序列'], answer: 0,
        hints: ['按到最後一步，看說明區的「停止的原因」。', '輸出的最後是「問：」，這是一句完整的話嗎？'],
        explanation: '它寫滿了 16 個 token，斷在「問：」。模型在每個句號之後，都比較想換行再寫一題，沒有選結束 token。',
        mistakes: [
          { answer: { choice: '1' }, why: '輸出斷在「問：」，表示模型還想繼續寫。' },
          { answer: { choice: '2' }, why: '這次沒有設定停止序列。' },
        ],
      },
    ],
  },
};
