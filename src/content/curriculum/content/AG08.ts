import type { Load, TrimData, TrimExplorer } from '@/lib/agent/trim';
import type { LessonContent } from '../schema';

/**
 * AG08 上下文工程與短期記憶 (agent-explorer: memory-inspector, AE4 `trim`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5).
 * What a long task sends again in every request, and four ways to keep it short: clear old tool results, sum up, write notes, load when needed.
 * Conversations (truncation, summaries, prompt caching) are LLM11's; memory across tasks is AG09's; handing work to other agents is AG15's.
 *
 * The tokens and what a summary keeps are the course's own (示意資料); the explorers show only whether a fact is still there. That models do worse with
 * a long context is never shown with made-up data: the figures of ag08-worse are the paper's. tests/ag08-facts.test.ts holds the prose to the engine.
 *
 * Sources, read on 2026-12-16: Liu et al. 2023, "Lost in the Middle" (arXiv 2307.03172: Table 6, 20 documents, accuracy by the place of the answer;
 * Table 1, closed book; Table 3, 2,946 tokens on average); Chroma, "Context Rot" (2025-07-14, 18 models, by a company that sells a database);
 * Anthropic, "Effective context engineering for AI agents" (2025-09-29: context as a limited budget, clearing tool results as the lightest touch,
 * compaction, notes outside the window, sub-agents that return 1,000 to 2,000 tokens, loading just in time and its cost); Claude Docs, "Context
 * editing" (the oldest results first, a placeholder in their stead, the calls stay, the cached prefix is lost).
 */
const part = (find: string, hits: number, read: string, result: number): { find: Load; read: Load } => ({ find: { label: find, result: hits }, read: { label: read, result } });
const REPAIRS: TrimData = {
  request: '看完這一年的維修紀錄，寫出明年要換哪些設備、要花多少錢。規則在管理委員會的會議紀錄裡。',
  steps: [
    { id: 'minutes', label: '讀管理委員會的會議紀錄', result: 3000 },
    { id: 'q1', label: '讀一月到三月的維修紀錄', result: 4200, part: part('搜尋一月到三月的維修紀錄', 250, '讀一月到三月的幾筆紀錄', 600) },
    { id: 'q2', label: '讀四月到六月的維修紀錄', result: 4600, part: part('搜尋四月到六月的維修紀錄', 300, '讀四月到六月的幾筆紀錄', 700) },
    { id: 'q3', label: '讀七月到九月的維修紀錄', result: 3900, part: part('搜尋七月到九月的維修紀錄', 250, '讀七月到九月的幾筆紀錄', 500) },
    { id: 'q4', label: '讀十月到十二月的維修紀錄', result: 4300, part: part('搜尋十月到十二月的維修紀錄', 250, '讀十月到十二月的幾筆紀錄', 600) },
    { id: 'air', label: '查冷氣的報價', result: 900 }, { id: 'lift', label: '查電梯零件的報價', result: 800 }, { id: 'heater', label: '查熱水器的報價', result: 700 },
  ],
  facts: [
    { id: 'budget', label: '總預算是 60,000 元', from: 'minutes', summed: true, note: 20 }, { id: 'stop', label: '六月底以前不能停用電梯', from: 'minutes', summed: false, note: 25 },
    { id: 'often', label: '冷氣在七月到九月修了五次', from: 'q3', summed: true, note: 20 },
  ],
  model: { base: 1500, call: 60, cleared: 20, summary: 500, answer: 600 }, limit: 12000, window: 100000, settings: { show: 'all', compact: false, notes: false, load: 'whole' },
};
const RETURNS: TrimData = {
  request: '這週退貨變多了。找出原因，寫一份說明給店長。',
  steps: [
    { id: 'policy', label: '讀客服的規定', result: 1800 }, { id: 'list', label: '讀這週的退貨清單', result: 5200, part: part('搜尋退貨清單', 300, '讀重複出現的商品', 900) },
    { id: 'chats', label: '讀客服的對話紀錄', result: 6400, part: part('搜尋客服的對話紀錄', 400, '讀提到那件商品的對話', 1200) }, { id: 'supplier', label: '讀供應商的來信', result: 1500 },
    { id: 'stock', label: '讀進貨紀錄', result: 3600, part: part('搜尋進貨紀錄', 200, '讀那一批的進貨紀錄', 500) },
  ],
  facts: [{ id: 'names', label: '說明裡不能寫出客人的名字', from: 'policy', summed: false, note: 25 }, { id: 'cups', label: '七成的退貨是同一批杯子', from: 'list', summed: true, note: 25 }],
  model: { base: 1200, call: 50, cleared: 20, summary: 400, answer: 500 }, limit: 8000, window: 30000, settings: { show: 'all', compact: false, notes: false, load: 'whole' },
};

const GROW: TrimExplorer = {
  ...REPAIRS, view: 'trim', id: 'ag08-grow', title: '一次一次看，請求怎麼變長', switches: [],
  description: '從第一次請求開始往後看。注意長條：哪一種內容佔最多？會議紀錄一共被送了幾次？',
};
const CLEAR: TrimExplorer = {
  ...REPAIRS, view: 'trim', id: 'ag08-clear', title: '裁掉舊的工具結果', switches: ['show', 'notes'],
  description: '先把「工具結果完整送幾次」改成 1 次，看 token 少了多少，再看答案需要的三件事還在不在。然後打開筆記檔，比較一次。',
};
const FIT: TrimExplorer = {
  ...REPAIRS, window: 20000, view: 'trim', id: 'ag08-fit', title: '換成一次只能讀 20,000 個 token 的模型', switches: ['show', 'compact', 'notes', 'load'],
  description: '同一件工作，全部保留會放不下。四種做法都試試看，也可以合在一起用。哪些做法做得完，又不會弄丟重點？',
};
const WHERE = ['原文還在', '在筆記裡', '在摘要裡', '不在了'], TREAT = ['留在原處', '寫進筆記', '裁掉'];

export const AG08: LessonContent = {
  lessonId: 'AG08',
  motivation: 'Agent 一開始讀到「六月底以前不能停用電梯」。過了十幾步，它卻建議四月換電梯零件。它不是故意不聽，而是那句話早就被擠掉，或埋在幾萬個 token 中間。這一課看 Agent 的上下文為什麼越做越長，以及怎麼讓它變短，又不弄丟重要的事。',
  sections: [
    {
      id: 'ag08-longer', title: '為什麼越做越長',
      blocks: [
        { type: 'p', text: '模型不記得上一次請求。每走一步，程式都要把前面的內容再送一遍：指示、使用者的要求、用過的工具，還有每一次的工具結果。' },
        { type: 'example', id: 'ag08-grow' },
        { type: 'p', text: '最後一次請求有 24,380 個 token。其中 22,400 個是工具結果，超過九成。模型自己寫的請求，八步加起來才 480 個。所以要讓上下文變短，先看工具結果。' },
        { type: 'p', text: '會議紀錄只有 3,000 個 token，卻完整送了 8 次，一共讀進 24,000 個。整件事用掉 139,440 個 token。' },
        { type: 'p', text: '步數越多，增加得越快。假設每一步都帶回 2,000 個 token，只算這些結果被重讀的量：' },
        { type: 'table', head: ['步數', '一共讀進的 token', '和 5 步相比'], rows: [['5', '30,000', '1 倍'], ['10', '110,000', '3.7 倍'], ['20', '420,000', '14 倍']] },
        { type: 'p', text: '算法是 2,000 ×（1 ＋ 2 ＋ … ＋ 步數）。步數變成兩倍，總量大約變成四倍。開始做一件長的工作以前，可以先這樣估一次。' },
      ],
    },
    {
      id: 'ag08-worse', title: '太長，不只是貴',
      blocks: [
        { type: 'p', text: '放得下，不代表模型看得仔細。2023 年有一個實驗：給模型 20 份短文，只有一份寫著答案，平均約 2,900 個 token。研究者改變那一份的位置，看答對多少。' },
        { type: 'table', head: ['答案在第幾份', 'GPT-3.5-Turbo', 'Claude-1.3'], rows: [['第 1 份', '75.8%', '59.9%'], ['第 5 份', '57.2%', '55.9%'], ['第 10 份', '53.8%', '56.8%'], ['第 15 份', '55.4%', '57.2%'], ['第 20 份', '63.2%', '60.1%']] },
        { type: 'p', text: '第一個模型在開頭最好，結尾次之，中間最差。它完全不看短文時，也能答對 56.1%。也就是說，答案放在中間時，給了資料反而比不給還差。第二個模型的差別就小很多。（Liu 等人，Lost in the Middle，表 1 與表 6。）' },
        { type: 'p', text: '這些是 2023 年的模型，不能直接套用到現在的。2025 年 Chroma 測了 18 個模型，看到類似的方向：內容越長，答對的情形越不穩定；多放一段很像答案、其實不是的文字，也會變差。Chroma 是做向量資料庫的公司，看它的結論時要記得這一點。' },
        { type: 'p', text: '所以上下文像一筆有限的預算。上下文工程就是每一次請求都問：這一步真正需要哪些內容？其他的先拿掉。你用的模型會差多少，要用自己的題目量。' },
        { type: 'callout', tone: 'note', title: '和 LLM11 的分工', text: 'LLM11 處理的是人和模型的長對話。這一課處理 Agent 自己累積的工具結果。想法相通，差別在工具結果更長，而且大多可以再查一次。' },
      ],
    },
    {
      id: 'ag08-drop', title: '裁掉舊的工具結果',
      blocks: [
        { type: 'p', text: '第一種做法最簡單：工具結果只完整送前幾次，之後換成一句「結果已裁掉」。模型當初的請求留著，它才知道自己查過什麼，需要時可以再查。' },
        { type: 'example', id: 'ag08-clear' },
        { type: 'p', text: '只送 1 次時，整件事從 139,440 個 token 降到 39,700 個。可是寫答案的時候，三件重點都不在了。預算、電梯的限制、冷氣修了五次，全在裁掉的結果裡。' },
        { type: 'p', text: '打開筆記檔以後，token 只多了 460 個，三件事都還在。裁剪和筆記要一起用：先把重點記下來，再把原文丟掉。' },
        { type: 'p', text: '至少要完整送一次，否則模型從來沒看過那份結果。適合裁掉的是查得回來的東西，例如檔案內容和搜尋結果。查不回來的就不要裁，例如使用者中途說的話。' },
        { type: 'callout', tone: 'note', title: '裁剪也有代價', text: '改動了前面的內容，提示快取就從那裡開始失效（LLM11）。所以常見的做法是累積到一定長度，再一次裁掉一批，而不是每一步都裁一點。' },
      ],
    },
    {
      id: 'ag08-keep', title: '摘要與筆記',
      blocks: [
        { type: 'p', text: '第二種做法是壓縮：太長的時候，請模型把前面做過的事整理成一段摘要，再用摘要代替原文。它可以把很多步縮成幾百個 token，但是寫的時候要先判斷什麼重要。' },
        { type: 'p', text: '問題就出在這裡。「六月底以前不能停用電梯」看起來只是會議紀錄裡的一句話，寫摘要時很容易省略。等到要排工程日期，才發現需要它，這時原文已經沒有了。' },
        { type: 'p', text: '請模型寫摘要時，可以先說清楚要留什麼：' },
        { type: 'list', items: ['使用者的要求，以及所有的限制：不能做什麼、期限、金額。', '已經決定的事，和決定的原因。', '還沒解決的問題。', '做到哪裡，下一步是什麼。', '重要資料在哪裡：檔名、編號、網址。'] },
        { type: 'p', text: '第三種做法是筆記：把重點寫進上下文外面的檔案，例如 `notes.md`。讀到的時候就寫，不必等到太長才整理。AG07 的待辦清單就是一種筆記。程式中斷以後，筆記也還在。' },
        { type: 'table', head: ['', '摘要', '筆記'], rows: [['什麼時候寫', '快要放不下的時候', '一讀到重點就寫'], ['寫什麼', '前面所有的事，濃縮一次', '一條一條的事實、決定與進度'], ['主要的風險', '當時看不出重要的細節不見了', '忘了寫，或內容過時沒有更新']] },
      ],
    },
    {
      id: 'ag08-load', title: '需要時才讀',
      blocks: [
        { type: 'p', text: '前面三種都是讀進來以後再處理。第四種是一開始就少讀：先搜尋，看到檔名或標題，再打開需要的那幾筆。' },
        { type: 'p', text: '四季的維修紀錄加起來有 17,000 個 token。先搜尋再讀，只要 3,450 個，代價是多問了模型 4 次。' },
        { type: 'p', text: '它有兩個弱點。第一，多了來回，比較慢。第二，不知道要找什麼，就找不到。在會議紀錄裡搜尋「預算」，只會看到預算，不會看到電梯不能停用。所以短的、關係到規則的文件，還是整份讀比較安全；又長又只需要一小部分的，才用搜尋。' },
        { type: 'p', text: '要讓這種做法有效，檔名、標題和工具的說明都要寫清楚。模型是靠這些線索決定要打開哪一個（AG04）。' },
      ],
    },
    {
      id: 'ag08-together', title: '合在一起用',
      blocks: [
        { type: 'p', text: '現在換成一次只能讀 20,000 個 token 的模型。全部保留的話，第 6 次請求就放不下了：' },
        { type: 'example', id: 'ag08-fit' },
        { type: 'table', head: ['做法', '整件事的 token', '最長的一次請求', '三件重點'], rows: [
          ['只送 1 次', '39,700', '6,320', '都不在了'], ['整理成摘要', '93,500', '14,980', '少了電梯的限制'], ['先搜尋再讀', '91,950', '11,070', '都在'], ['只送 1 次＋筆記', '40,160', '6,365', '都在'], ['只送 1 次＋筆記＋先搜尋再讀', '36,330', '4,560', '都在'],
        ] },
        { type: 'p', text: '可以照這個順序試：先少讀，再裁掉舊結果並寫筆記；還是太長，最後才用摘要。摘要放在最後，是因為它最容易在不知不覺中丟掉東西。' },
        { type: 'p', text: '還有一種做法是把一段工作交給另一個 Agent，它自己讀完一大堆資料，只交回一兩千個 token 的結論。AG15 會介紹什麼時候值得這樣做。' },
        { type: 'callout', tone: 'warning', title: '改完以後要檢查', text: '縮短上下文不會出現錯誤訊息，Agent 只會安靜地少知道一件事。可以準備幾個問題，答案藏在很早的步驟裡，例如「電梯什麼時候可以停用？」，每次改完做法都問一次。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag08-q-most', prompt: '一個 Agent 已經用了 20 次工具。在下一次請求裡，通常哪一種內容最長？',
      options: ['開頭的指示', '使用者的問題', '累積的工具結果', '模型寫的工具請求'],
      answer: 2, explanation: '每一份工具結果都會被重送，長度又常常是請求的幾十倍。先處理它，效果最大。',
    },
    {
      id: 'ag08-q-double', prompt: '每一步帶回的結果差不多長，全部保留。步數從 15 步變成 30 步，重讀工具結果的總量大約變成幾倍？',
      options: ['不變', '四倍', '兩倍', '十五倍'],
      answer: 1, explanation: '1 加到 15 是 120，1 加到 30 是 465，大約四倍。後面的步驟，每一次都要重讀前面的全部。',
    },
    {
      id: 'ag08-q-once', prompt: '設定成「工具結果只完整送 1 次」。第 3 次請求決定要讀的檔案，哪一次請求裡看得到全文？',
      options: ['只有第 3 次', '從第 4 次起的每一次', '只有第 5 次', '只有第 4 次'],
      answer: 3, explanation: '第 3 次請求時，模型才決定要讀。結果拿到以後放進第 4 次請求，第 5 次就換成「已裁掉」。',
    },
    {
      id: 'ag08-q-summary', prompt: '使用者一開始說「不要寫信給客戶」。中間整理過一次摘要，後來 Agent 還是寄了信。最該先檢查什麼？',
      options: ['摘要裡有沒有留下這個限制', '寄信工具的速度', '模型的版本是不是最新', '客戶的信箱對不對'],
      answer: 0, explanation: '摘要代替了原文，漏寫的限制就從此不見。限制應該寫進筆記，或固定放在指示裡。',
    },
    {
      id: 'ag08-q-data', prompt: '看 2023 年那張表格，哪一個說法是資料支持的？',
      options: ['所有模型都看不懂長文', '短文超過 20 份，模型就會拒絕回答', '答案放在哪裡，會影響第一個模型答對的比例', '現在的模型，答案在中間時也只能答對 53.8%'],
      answer: 2, explanation: '第一個模型從 75.8% 降到 53.8%，第二個模型變化很小。這是兩個 2023 年的模型，不能直接推論到現在的模型。',
    },
    {
      id: 'ag08-q-stub', prompt: '裁掉工具結果時，為什麼要留下模型當初的請求，並寫一句「結果已裁掉」？',
      options: ['讓請求看起來比較完整', '讓模型知道查過什麼，需要時可以再查', '工具規定不能刪除請求', '這樣比較省 token'],
      answer: 1, explanation: '連請求都刪掉，模型會以為沒有查過，可能重複做一樣的事。',
    },
    {
      id: 'ag08-q-search', prompt: '合約裡有一條「提前解約要付三個月租金」。Agent 只搜尋了「租金金額」，沒有提醒使用者。這說明「需要時才讀」的哪個弱點？',
      options: ['搜尋比較花錢', '檔案太大，不能搜尋', '搜尋的結果不能寫進筆記', '沒想到要找的事，就不會讀到'],
      answer: 3, explanation: '搜尋只帶回你問的東西。關係到規則和限制的短文件，整份讀比較安全。',
    },
    {
      id: 'ag08-q-note', prompt: '下面哪一個最應該馬上寫進筆記？',
      options: ['使用者剛剛說：只能用週六施工', '剛讀完的 800 行紀錄的全文', '工具的參數說明', '模型上一步寫的請求'],
      answer: 0, explanation: '這是後面每一步都要遵守的限制，而且工具查不回來。紀錄的全文可以再讀一次，只要記下結論。',
    },
  ],
  agents: {
    memories: [GROW, CLEAR, FIT],
    exercises: [
      {
        id: 'ag08-p-count', kind: 'table', title: '練習一：先估算，再核對',
        statement: '先用步驟的 token 自己算一次，再用探索器核對。前兩格用「裁掉舊的工具結果」，後三格用「換成一次只能讀 20,000 個 token 的模型」。沒有提到的設定都用預設值。',
        blanks: [
          { id: 'fourth', label: '結果完整送 2 次：第 4 次請求讀多少 token', query: { of: 'trim-input', explorer: 'ag08-clear', request: 4, settings: { show: 2 } }, answer: 10500 },
          { id: 'budget', label: '結果完整送 3 次：寫答案時，「總預算」在哪裡', query: { of: 'trim-fact', explorer: 'ag08-clear', fact: 'budget', settings: { show: 3 } }, answer: '不在了', options: WHERE },
          { id: 'asked', label: '整理成摘要：一共有幾次請求', query: { of: 'trim-models', explorer: 'ag08-fit', settings: { compact: true } }, answer: 11 },
          { id: 'often', label: '整理成摘要：寫答案時，「冷氣修了五次」在哪裡', query: { of: 'trim-fact', explorer: 'ag08-fit', fact: 'often', settings: { compact: true } }, answer: '在摘要裡', options: WHERE },
          { id: 'search', label: '先搜尋再讀：一共有幾次請求', query: { of: 'trim-models', explorer: 'ag08-fit', settings: { load: 'part' } }, answer: 13 },
        ],
        hints: ['第 4 次請求有：指示 1,500、三個步驟的請求各 60，加上三份結果。哪一份已經裁掉，只剩 20？', '整理摘要也要請模型做，所以算一次請求。'],
        explanation: '第 4 次請求：1,500 ＋（60 ＋ 20）＋（60 ＋ 4,200）＋（60 ＋ 4,600）＝ 10,500。全部保留要 9 次請求；摘要做了 2 次，共 11 次；四季的紀錄各多搜尋一次，共 13 次。',
        mistakes: [
          { answer: { fourth: '13480', budget: WHERE[3], asked: '11', often: WHERE[2], search: '13' }, why: '會議紀錄已經完整送過 2 次，第 4 次請求裡只剩一句說明。' },
          { answer: { fourth: '10500', budget: WHERE[0], asked: '11', often: WHERE[2], search: '13' }, why: '會議紀錄是第一份結果，到寫答案時早就超過 3 次了。' },
          { answer: { fourth: '10500', budget: WHERE[3], asked: '9', often: WHERE[2], search: '13' }, why: '漏算了請模型整理摘要的那幾次。' },
        ],
      },
      {
        id: 'ag08-p-sort', kind: 'classify', title: '練習二：這段內容怎麼處理',
        statement: 'Agent 正在替網站修一個錯誤，上下文快滿了。下面每一段該怎麼處理？', categories: TREAT,
        items: [
          { id: 'log', text: '五步以前讀的 800 行錯誤紀錄。錯在哪一行已經找到，也記下來了', answer: 2, why: '結論已經記下，原文需要時可以再讀。' },
          { id: 'pay', text: '使用者中途說：「付款的程式不要動」', answer: 1, why: '後面每一步都要遵守，工具也查不回來。' },
          { id: 'now', text: '剛剛讀進來、正要修改的那個檔案', answer: 0, why: '下一步就要用，而且模型還沒有用過它。' },
          { id: 'why', text: '「決定升級套件，因為舊版不支援這個功能」，目前只出現在一段很長的討論裡', answer: 1, why: '決定和原因要留下來，否則之後可能又改回去。' },
          { id: 'miss', text: '上一輪搜尋的 60 筆結果，沒有一筆有關', answer: 2, why: '沒有用，還可能干擾。留下「搜尋過、沒有找到」就夠了。' },
          { id: 'test', text: '最近一次測試的輸出，還有兩項失敗沒有修', answer: 0, why: '正在處理的問題，要看得到完整的訊息。' },
        ],
        hints: ['下一步會用到全文嗎？', '如果拿掉，有沒有辦法再查回來？'],
        explanation: '正在用的留著。查不回來的限制和決定寫進筆記。已經用完、又查得回來的就裁掉。',
        mistakes: [
          { answer: { log: '2', pay: '0', now: '0', why: '1', miss: '2', test: '0' }, why: '留在對話裡，下次整理摘要時可能就不見了。重要的限制要寫進筆記。' },
          { answer: { log: '0', pay: '1', now: '0', why: '1', miss: '2', test: '0' }, why: '結論已經記下來，再留著 800 行全文，每一次請求都要重讀。' },
        ],
      },
      {
        id: 'ag08-p-design', kind: 'design', title: '練習三：替退貨調查選做法',
        statement: `${RETURNS.request}資料一共五份，最長的是 6,400 個 token 的客服對話。超過 8,000 個 token 時，可以先整理成摘要。選出一組設定，有好幾種都可以。`,
        task: { of: 'trim', data: RETURNS, tokens: 30000, peak: 8000 }, answer: { show: '1', compact: 'no', notes: 'yes', load: 'part' },
        hints: ['「不能寫出客人的名字」是一句不起眼的規定。哪些做法會把它弄丟？', '有了筆記，就可以放心裁掉舊結果。'],
        explanation: '規定在第一份文件裡，裁剪和摘要都會把它弄丟，所以要寫筆記。有了筆記，只送 1 次、先搜尋再讀，共用 21,210 個 token，最長的一次是 3,150 個。只送 1 次、一次讀整份也可以：27,625 個，最長 7,840 個。',
        mistakes: [
          { answer: { show: '1', compact: 'no', notes: 'no', load: 'part' }, why: '很省，但是規定和退貨的原因都不在了。' },
          { answer: { show: 'all', compact: 'yes', notes: 'no', load: 'whole' }, why: '摘要留下了杯子的事，漏掉了不能寫名字的規定，而且還是太長。' },
          { answer: { show: 'all', compact: 'no', notes: 'yes', load: 'part' }, why: '重點都在，但是舊結果每一次都重送。' },
        ],
      },
    ],
  },
};
