import type { LessonContent } from '../schema';
import type { ChoiceData, ChoiceExplorer, OutputData, OutputExplorer } from '@/lib/agent/choice';

/**
 * AG04 工具介面設計 (agent-explorer: tool-call-trace, AE3, docs/curriculum/AG0_AGENT_CAPABILITY.md §5). No programs: what is designed are words, sets
 * of tools and what comes back.
 *
 * The shop, its tools, the list of words and the token numbers are the course's own (示意資料). Which tool is taken is worked out from that list by
 * likeness, not by a model, and the lesson says so wherever it draws a conclusion. tests/ag04-facts.test.ts holds the prose to the engine.
 *
 * Sources, read on 2026-12-16: Anthropic, "Writing effective tools for AI agents" (2025-09-11: more tools are not always better, put together what is
 * always used together, prefixes, names rather than technical ids, concise and detailed answers of 72 and 206 tokens, pages and limits, errors that say
 * what to do, user_id rather than user, testing with real tasks and a held-out set); Claude, "Define tools" (the description matters most: what it
 * does, when to use it and when not, what each parameter means, its limits; at least three or four sentences); OpenAI, "Function calling" (the intern
 * test, do not ask the model for what the code already knows, fewer than 20 functions at the start of a turn as a soft suggestion).
 */
const WORDS: ChoiceExplorer = {
  view: 'choice', id: 'ag04-words', title: '改寫說明，看選對幾個', set: 'shop', start: { find: 'vague', mine: 'vague', rent: 'vague' },
  description: '三個工具的功能都沒有變，只改名稱和說明。先看「含糊」選對幾個，再一次改一個工具。',
  topics: ['查庫存', '已經租的', '新的租借', '裝備'],
  words: {
    查: [0.6, 0, 0, 0], get: [0.5, 0.5, 0, 0], 處理: [0.3, 0.4, 0.3, 0], 租借: [0, 0.5, 0.4, 0.2], rental: [0, 0.5, 0.4, 0.2],
    search: [0.7, 0, 0, 0], gear: [0, 0, 0, 1], 裝備: [0, 0, 0, 1], 還剩: [0.6, 0, 0, 0.2], 價錢: [0.6, 0, 0, 0.3], 已經租: [0, 1, 0, 0], 歸還: [0, 1, 0, 0], create: [0, 0, 1, 0], 建立: [0, 0, 1, 0], 預訂: [0, 0, 1, 0.2],
    有沒有: [1, 0, 0, 0.1], 多少錢: [0.9, 0, 0, 0.2], 上次租: [0, 1, 0, 0], 我的租借單: [0, 1, 0.1, 0], 要還: [0, 0.9, 0, 0], 幫我租: [0, 0, 1, 0.1], 就訂: [0, 0, 0.8, 0], 帳篷: [0.1, 0, 0, 1], 睡袋: [0, 0, 0, 0.6], 露營燈: [0.1, 0, 0, 0.8],
  },
  tools: [
    { id: 'find', label: '查裝備的工具', versions: [
      { id: 'vague', label: '含糊', name: 'info', description: '店裡的事。' },
      { id: 'clear', label: '清楚', name: 'search_gear', description: '查店裡的裝備：一晚的價錢，以及某一天還剩幾件。' },
    ] },
    { id: 'mine', label: '查租借單的工具', versions: [
      { id: 'vague', label: '含糊', name: 'records', description: '客人的紀錄。' },
      { id: 'clear', label: '清楚', name: 'get_rental', description: '查一位客人已經租了什麼，哪天歸還。' },
    ] },
    { id: 'rent', label: '建立租借單的工具', versions: [
      { id: 'vague', label: '含糊', name: 'rental', description: '處理租借。' },
      { id: 'clear', label: '清楚', name: 'create_rental', description: '替客人預訂裝備，建立一張新的租借單。' },
    ] },
  ],
  sets: [{ id: 'shop', label: '三個工具', tools: ['find', 'mine', 'rent'] }],
  requests: [
    { id: 'tent', text: '週六有沒有四人帳篷？', right: ['find'] }, { id: 'lamp', text: '露營燈一晚多少錢？', right: ['find'] }, { id: 'back', text: '我上次租的睡袋哪天要還？', right: ['mine'] },
    { id: 'list', text: '我的租借單上有哪些東西？', right: ['mine'] }, { id: 'two', text: '幫我租兩個睡袋，週五取。', right: ['rent'] }, { id: 'this', text: '就訂這頂帳篷。', right: ['rent'] },
  ],
};
const SIZE: ChoiceExplorer = {
  view: 'choice', id: 'ag04-size', title: '五個、三個，還是一個', set: 'many', start: { name: 'v', day: 'v', price: 'v', search: 'v', mine: 'v', rent: 'v', desk: 'v' },
  description: '同一家店的三種切法，說明都寫得很清楚。看哪些要求會選錯，以及說明一共有多長。',
  topics: ['名稱', '日期', '價錢', '已經租的', '新的租借'],
  words: {
    名稱: [1, 0, 0, 0, 0], name: [1, 0, 0, 0, 0], 某一天: [0, 1, 0, 0, 0], day: [0, 1, 0, 0, 0], 還剩: [0, 0.8, 0, 0, 0], 一晚: [0, 0, 0.5, 0, 0], 價錢: [0, 0, 1, 0, 0], price: [0, 0, 1, 0, 0],
    已經租: [0, 0, 0, 1, 0], 歸還: [0, 0, 0, 1, 0], 預訂: [0, 0, 0, 0, 1], create: [0, 0, 0, 0, 1], 建立: [0, 0, 0, 0, 1], rental: [0, 0, 0, 0.4, 0.4], 裝備: [0.2, 0.2, 0.2, 0, 0], gear: [0.2, 0.2, 0.2, 0, 0],
    四人帳篷: [1, 0, 0, 0, 0], 睡袋: [0.7, 0, 0, 0, 0], 露營燈: [0.7, 0, 0, 0, 0], 登山杖: [1, 0, 0, 0, 0], 週六: [0, 0.7, 0, 0, 0], 週日: [0, 0.7, 0, 0, 0], '500 元以內': [0, 0, 0.6, 0, 0], 上次租: [0, 0, 0, 1, 0], 要還: [0, 0, 0, 0.8, 0], 幫我租: [0, 0, 0, 0, 1],
  },
  tools: [
    { id: 'name', label: '用名稱找', versions: [{ id: 'v', label: '清楚', name: 'find_by_name', description: '用名稱找裝備，回傳介紹。' }] },
    { id: 'day', label: '用日期找', versions: [{ id: 'v', label: '清楚', name: 'find_by_day', description: '查某一天還剩哪些裝備。' }] },
    { id: 'price', label: '用價錢找', versions: [{ id: 'v', label: '清楚', name: 'find_by_price', description: '用一晚的價錢找裝備。' }] },
    { id: 'search', label: '查裝備', versions: [{ id: 'v', label: '清楚', name: 'search_gear', description: '查裝備。名稱、某一天、價錢上限都可以填，也可以只填一個。' }] },
    { id: 'mine', label: '查租借單', versions: [{ id: 'v', label: '清楚', name: 'get_rental', description: '查一位客人已經租了什麼，哪天歸還。' }] },
    { id: 'rent', label: '建立租借單', versions: [{ id: 'v', label: '清楚', name: 'create_rental', description: '替客人預訂裝備，建立一張新的租借單。' }] },
    { id: 'desk', label: '全部放在一起', versions: [{ id: 'v', label: '清楚', name: 'gear_desk', description: 'action 填 search 查裝備，填 get 查已經租的，填 create 建立租借單。其他參數要填哪些，看 action 而定。' }] },
  ],
  sets: [{ id: 'many', label: '五個小工具', tools: ['name', 'day', 'price', 'mine', 'rent'] }, { id: 'few', label: '三個工具', tools: ['search', 'mine', 'rent'] }, { id: 'one', label: '一個大工具', tools: ['desk'] }],
  requests: [
    { id: 'tent', text: '週六還有四人帳篷嗎？', right: ['day', 'search', 'desk'] }, { id: 'cheap', text: '500 元以內的睡袋有哪些？', right: ['price', 'search', 'desk'] }, { id: 'lamp', text: '露營燈週日還剩幾個？', right: ['day', 'search', 'desk'] },
    { id: 'pole', text: '登山杖長什麼樣子？', right: ['name', 'search', 'desk'] }, { id: 'back', text: '我上次租的睡袋哪天要還？', right: ['mine', 'desk'] }, { id: 'two', text: '幫我租兩個睡袋。', right: ['rent', 'desk'] },
  ],
};
const OUT: OutputExplorer = {
  view: 'output', id: 'ag04-out', title: '查裝備，該回傳什麼', found: 40, rows: [40, 10, 5], row: 40, start: ['name', 'code', 'price', 'left', 'intro', 'uuid', 'image_url', 'updated_at'],
  description: '一開始是「資料庫有什麼就回傳什麼」。拿掉用不到的欄位，再減少筆數，看 token 剩多少、哪些事做不到。',
  fields: [
    { id: 'name', sample: '四人帳篷', tokens: 8 }, { id: 'code', sample: 'T4-02', tokens: 7 }, { id: 'price', sample: '450', tokens: 4 }, { id: 'left', sample: '3', tokens: 4 },
    { id: 'intro', sample: '雙層防水，附營柱和收納袋……', tokens: 60 }, { id: 'uuid', sample: '7f3a9c1e-…', tokens: 26 }, { id: 'image_url', sample: 'https://example.com/…', tokens: 30 }, { id: 'updated_at', sample: '2026-12-01T08:30:00Z', tokens: 16 },
  ],
  questions: [
    { id: 'tell', text: '推薦一頂帳篷，說出名稱和價錢', needs: ['name', 'price'] }, { id: 'stock', text: '確認那一天還剩幾件', needs: ['name', 'left'] },
    { id: 'rent', text: '替客人建立租借單（要填編號）', needs: ['code'] }, { id: 'count', text: '告訴客人一共有幾種', needs: ['name'], every: true },
  ],
};
/** The exercise's own office: lost things at a school. */
const LOST: ChoiceData = {
  topics: ['找', '登記', '領回'],
  words: {
    查: [1, 0, 0], find: [1, 0, 0], 有沒有: [1, 0, 0], 撿到: [0.9, 0.1, 0], 遺失: [0.5, 0.5, 0], lost: [0.5, 0.5, 0], item: [0.3, 0.3, 0.3], 物品: [0.3, 0.3, 0.3], 登記: [0, 1, 0], report: [0, 1, 0], 通知: [0, 0.7, 0.2], 領回: [0, 0, 1], claim: [0, 0, 1], 預約: [0, 0, 0.8],
    找到: [1, 0, 0], 我掉了: [0.1, 0.9, 0], 記下來: [0, 1, 0], 去拿: [0, 0, 1], 我的: [0.1, 0.1, 0.2],
  },
  tools: [
    { id: 'find', label: '查有沒有人撿到', versions: [
      { id: 'a', label: 'a', name: 'process', description: '處理相關事項。' }, { id: 'b', label: 'b', name: 'find_item', description: '查有沒有人撿到某樣東西，回傳編號、顏色和地點。' },
      { id: 'c', label: 'c', name: 'find_item', description: '查有沒有人撿到某樣東西。資料來自學務處的表格，每天早上八點和下午四點更新，欄位依撿到的時間排列，最早的在最前面，系統在去年換過一次。' },
    ] },
    { id: 'report', label: '登記遺失的東西', versions: [
      { id: 'a', label: 'a', name: 'submit', description: '送出表單。' }, { id: 'b', label: 'b', name: 'find_lost', description: '查有沒有遺失的東西，撿到的也在這裡。' }, { id: 'c', label: 'c', name: 'report_lost', description: '登記使用者遺失的東西，之後有人送來就通知。' },
    ] },
    { id: 'claim', label: '約時間領回', versions: [
      { id: 'a', label: 'a', name: 'claim_item', description: '預約領回的時間。要有編號，請先用 find_item。' }, { id: 'b', label: 'b', name: 'next_step', description: '進行下一步。' },
    ] },
  ],
  sets: [{ id: 'office', label: '失物招領', tools: ['find', 'report', 'claim'] }],
  requests: [
    { id: 'umbrella', text: '有沒有人撿到一把藍色的傘？', right: ['find'] }, { id: 'bottle', text: '我遺失的水壺找到了嗎？', right: ['find'] }, { id: 'lose', text: '我掉了學生證，請幫我記下來。', right: ['report'] }, { id: 'fetch', text: '那把傘是我的，明天中午去拿。', right: ['claim'] },
  ],
};
/** The exercise's own office: what a search of found things gives back. */
const FOUND: OutputData = {
  found: 24, rows: [24, 10, 5],
  fields: [
    { id: 'item_id', sample: 'L-208', tokens: 8 }, { id: 'what', sample: '藍色的傘', tokens: 8 }, { id: 'place', sample: '圖書館二樓', tokens: 9 }, { id: 'photo_base64', sample: 'iVBORw0KGgo…', tokens: 900 },
    { id: 'finder_phone', sample: '0900-000-000', tokens: 10 }, { id: 'row_version', sample: '17', tokens: 6 },
  ],
  questions: [{ id: 'same', text: '和使用者核對是不是他的東西，要說出樣子和撿到的地點', needs: ['what', 'place'] }, { id: 'book', text: '替使用者約時間領回，要填編號', needs: ['item_id'] }],
};
const MESSAGES = ['說出哪裡錯，也說出怎麼改', '沒有說下一步', '說了不該說的'], CUTS = ['合併成一個工具', '保持分開', '由程式處理，不給模型選'], FIXES = ['名稱和說明', '參數', '輸出', '合併工具'];

export const AG04: LessonContent = {
  lessonId: 'AG04',
  motivation: '露營用品店做了一個客服 Agent，工具都能正常執行，卻常常用錯：客人問「我租的睡袋哪天要還」，它跑去查庫存。程式沒有壞，是模型看不懂工具。這一課把工具當成給模型用的介面來設計：名稱和說明怎麼寫、要切成幾個、該回傳什麼，以及怎麼知道改了有沒有用。',
  sections: [
    {
      id: 'ag04-pick', title: '模型只看得到你寫的字',
      blocks: [
        { type: 'p', text: '模型看不到工具的程式，只看得到名稱、說明和參數。它拿這些字和使用者的話比較，決定要用哪一個。說明寫得含糊，功能再好也不會被選到。' },
        { type: 'example', id: 'ag04-words' },
        { type: 'p', text: '三個工具都含糊時，六個要求全部送到 `rental`，只有兩個剛好是對的。另外兩個工具的說明是「店裡的事」「客人的紀錄」，沒有說能做什麼，所以從來沒有被選到。把三個工具都改清楚，六個全部選對。工具的程式一行都沒有改。' },
        { type: 'callout', tone: 'note', title: '這個模型比真的簡單', text: '探索器只比較字詞像不像。真的模型讀得懂整句話，也會看前面的對話，同樣含糊的說明，它可能選對更多。這裡只用來看一件事：模型能用的線索，就是你寫的字。實際選對幾個，要用你的模型測，最後一節會說明怎麼測。' },
      ],
    },
    {
      id: 'ag04-write', title: '名稱和說明怎麼寫',
      blocks: [
        { type: 'p', text: '想像有一位剛到職的同事，只拿到這份說明，沒有人可以問。他知道什麼時候該用、每個欄位填什麼嗎？如果他會猜錯，模型也會。' },
        { type: 'p', text: '一份好的說明會回答五件事。Claude 的文件建議至少寫三到四句：' },
        { type: 'table', head: ['要回答的事', '例子：`get_rental`'], rows: [
          ['做什麼', '查一位客人目前的租借單。'],
          ['什麼時候用', '客人問「我租了什麼」「哪天要還」時使用。'],
          ['什麼時候不要用', '要查店裡還有哪些裝備，請用 `search_gear`。'],
          ['參數是什麼', '`return_date` 是歸還日期，格式是 YYYY-MM-DD；不填就回傳全部。是哪一位客人由程式決定，不放進參數。'],
          ['有什麼限制', '只查得到三個月內的租借單，不包含押金。'],
        ] },
        { type: 'p', text: '名稱和參數也是說明的一部分：' },
        { type: 'list', items: [
          '名稱寫出動作和對象：`create_rental` 比 `handle_rental` 清楚。',
          '參數名稱要分得出是什麼：`customer_id` 比 `customer` 清楚，後者可能是姓名、電話或編號。',
          '可以選的值用 `enum` 列出來，日期寫明格式，例如 `2026-12-19`。',
          '接了好幾個系統時，加上共同的開頭，例如 `shop_search`、`map_search`，才不會有兩個工具都叫 `search`。',
        ] },
        { type: 'p', text: '程式本來就知道的事，不要叫模型填。客人登入以後，程式已經有他的編號。讓模型填，它可能會填錯，也可能被騙去查別人的資料。' },
      ],
    },
    {
      id: 'ag04-size-s', title: '一個大的，還是好幾個小的',
      blocks: [
        { type: 'p', text: '說明寫清楚了，還是可能選錯，因為工具之間的分工不清楚。下面是同一家店的三種切法：' },
        { type: 'example', id: 'ag04-size' },
        { type: 'p', text: '切成五個時，「週六還有四人帳篷嗎？」和「500 元以內的睡袋有哪些？」選錯了。它們都同時提到兩個條件，可是每個查詢工具只收一個。就算選對了，也要再用另一個工具才查得完。把三個查詢工具合併成 `search_gear`，條件當成參數，六個要求都選對，名稱和說明也從 127 個字減到 97 個字。' },
        { type: 'p', text: '只剩一個大工具時，當然不會選錯工具。但是選擇沒有消失，只是搬進了 `action` 這個參數：模型還是要決定填 `search`、`get` 還是 `create`，而且每一種要填的參數都不同，schema 很難寫清楚。' },
        { type: 'p', text: '切工具的時候，可以用這些問題判斷：' },
        { type: 'table', head: ['情況', '做法', '例子'], rows: [
          ['條件常常一起出現', '合併，條件當參數', '用名稱、日期、價錢找裝備'],
          ['每次都照同樣的順序連著用', '合併成一個，順序寫在程式裡', '查客人、查空檔、建立預約，變成 `book_visit`'],
          ['一個只讀資料，一個會改資料', '分開', '查租借單、取消租借單'],
          ['需要的權限不同', '分開', '店員改價錢、客人查價錢'],
        ] },
        { type: 'p', text: '讀和寫分開很重要。查詢通常可以直接重試，修改不能；修改之前還可以多一道人的確認。混在一個工具裡，就沒辦法只擋其中一半。' },
        { type: 'p', text: '工具也不是越多越好。每一個工具的說明都會占用 token，也多一個選錯的機會。OpenAI 的文件建議，一開始提供的工具少於 20 個，並說明這只是參考值（查閱日期 2026-12-16）。' },
      ],
    },
    {
      id: 'ag04-out-s', title: '只回傳用得到的',
      blocks: [
        { type: 'p', text: '工具的結果會放進對話，之後每一輪都要再讀一次。把資料庫的整列資料丟回去，既花錢，也讓重要的東西更難找。' },
        { type: 'example', id: 'ag04-out' },
        { type: 'p', text: '全部回傳是 6,200 個 token。只留名稱、編號、價錢、剩下幾件，再限制成 5 筆，剩下 115 個，前三件事還是做得到。' },
        { type: 'list', items: [
          '留下看得懂的名稱，拿掉 `uuid`、圖片網址、更新時間這些欄位。',
          '下一個工具需要的編號要留著。沒有 `code`，模型就只能自己編一個。編號短一點比較好，長的 `uuid` 容易抄錯。',
          '筆數要有預設的上限，並提供篩選或換頁的參數。',
        ] },
        { type: 'p', text: '第四件事「一共有幾種」做不到了。這不代表要把 40 筆全部回傳。在結果最後加一句就好：「共 40 筆，這裡是前 5 筆。想看更少，請加上日期或價錢上限。」模型知道後面還有，也知道怎麼縮小範圍。' },
        { type: 'p', text: '有時要精簡，有時要完整，可以加一個參數讓模型選，例如 `response_format` 填 `concise` 或 `detailed`。Anthropic 的文章舉過一個例子：同一筆資料，完整版是 206 個 token，精簡版是 72 個。' },
      ],
    },
    {
      id: 'ag04-error', title: '讓錯誤訊息說出下一步',
      blocks: [
        { type: 'p', text: 'AG03 說過，錯誤也要送回給模型。這一節看它該怎麼寫。模型讀完這句話就要決定下一步，所以錯誤訊息也是給模型的說明。' },
        { type: 'table', head: ['原本的訊息', '改寫以後', '多了什麼'], rows: [
          ['`400 Bad Request`', '`day` 要寫成 `2026-12-19` 這種格式，你給的是「週六」。', '哪個參數、正確的格式'],
          ['找不到', '沒有編號 T9 的裝備。請先用 `search_gear` 查編號。', '該先用哪個工具'],
          ['庫存不足', '12 月 19 日只剩 2 頂，你要 3 頂。可以改成 2 頂，或換 12 月 20 日，那天還有 5 頂。', '做得到的選項'],
          ['權限錯誤', '客人不能自己改價錢。不用重試，請告訴客人聯絡店員。', '不要再試，要轉給誰'],
        ] },
        { type: 'p', text: '第四個特別重要。有些錯誤重試也沒有用，要直接說出來，否則模型可能換幾種參數一直試。' },
        { type: 'callout', tone: 'warning', title: '有些東西不能寫進去', text: '錯誤堆疊、資料庫位址、金鑰、別人的資料，都不要放進錯誤訊息。模型看得到的，就可能出現在給使用者的回答裡。詳細的原因寫進自己的紀錄，留給工程師看。' },
      ],
    },
    {
      id: 'ag04-test', title: '用案例測，不要用感覺',
      blocks: [
        { type: 'p', text: '回到第一個探索器，只把「查裝備的工具」改清楚。兩個查庫存的要求選對了，可是「就訂這頂帳篷。」本來是對的，現在卻被送到 `search_gear`。改好一個地方，別的地方可能變壞。所以要有一組固定的案例，每次改完都全部再跑一次：' },
        { type: 'list', ordered: true, items: [
          '從真實的對話收集要求，寫下每一個該用哪個工具。也要放「不該用任何工具」的例子。',
          '用你實際要用的模型跑。同一個要求跑好幾次，因為每次的選擇可能不同。',
          '把選錯的列出來，看它選了哪一個、參數填了什麼。',
          '一次改一個地方，再全部跑一次。',
          '留一部分案例不拿來修改，最後才用。否則說明可能只適合你看過的那幾句話。',
        ] },
        { type: 'p', text: '選錯的樣子，會告訴你該改哪裡：' },
        { type: 'table', head: ['看到的情況', '先檢查'], rows: [
          ['兩個工具常常互相選錯', '兩份說明有沒有講清楚分工，或該不該合併'],
          ['工具對了，參數填錯', '參數的名稱、格式、`enum`'],
          ['同樣的查詢連續做好幾次', '結果有沒有說完整，錯誤有沒有說怎麼改'],
          ['該用工具卻直接回答', '說明有沒有寫什麼時候要用'],
          ['結果很長，模型漏看重點', '欄位和筆數是不是太多'],
        ] },
        { type: 'p', text: '除了選對幾個，也可以記下用了幾次工具、花多少 token 和時間、出現幾次錯誤。兩種寫法都全對時，這些數字能幫你選。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag04-q-see', prompt: '工具的程式寫得很完整，註解也很清楚。模型選工具時會看到哪些東西？',
      options: ['程式和註解', '名稱、說明和參數的 schema', '資料庫的欄位', '上一次執行花的時間'],
      answer: 1, explanation: '送給模型的只有名稱、說明和參數。寫在程式裡的註解它看不到，重要的事要寫進說明。',
    },
    {
      id: 'ag04-q-when', prompt: '`search_gear` 和 `get_rental` 常常被選錯。哪一句加進說明最有幫助？',
      options: ['「這是很重要的工具，請優先使用。」', '「使用 PostgreSQL 查詢。」', '「版本 2.1，上個月更新。」', '「要查客人已經租的東西，請改用 `get_rental`。」'],
      answer: 3, explanation: '它說清楚兩個工具的分工。「優先使用」只會讓模型更常選它，包括不該選的時候。',
    },
    {
      id: 'ag04-q-param', prompt: '租借工具有一個參數叫 `customer`。模型有時填姓名，有時填電話。先改什麼？',
      options: ['改名成 `customer_id`，並寫明格式', '把工具拆成兩個', '讓輸出更短', '在提示裡要求模型小心'],
      answer: 0, explanation: '名稱沒有說要填哪一種，模型只能猜。名稱和格式寫清楚，比提醒它小心有用。如果程式已經知道是誰，就連這個參數都不用給。',
    },
    {
      id: 'ag04-q-merge', prompt: '模型每次都連續呼叫「查客人」「查空檔」「建立預約」，順序從來不變。比較好的設計是什麼？',
      options: ['再加一個「檢查順序」的工具', '把三個工具的說明都寫長一點', '提供一個預約的工具，三個步驟在程式裡依序做完', '限制模型一次只能用一個工具'],
      answer: 2, explanation: '順序固定就不需要模型決定。合併以後少了兩次往返，也不會漏掉步驟。',
    },
    {
      id: 'ag04-q-split', prompt: '同事想把「查租借單」和「取消租借單」合成一個工具，用參數決定要做哪一件。最大的問題是什麼？',
      options: ['名稱會變長', '查詢和修改混在一起，就很難只對取消要求確認或限制權限', '模型一定看不懂參數', '輸出會變成兩倍長'],
      answer: 1, explanation: '查詢沒有副作用，取消有。分成兩個工具，才能只替取消加上確認、權限和不重複執行的保護。',
    },
    {
      id: 'ag04-q-id', prompt: '為了省 token，有人把查詢結果裡的裝備編號也拿掉，只留名稱。建立租借單需要編號。會發生什麼事？',
      options: ['模型可能拿名稱當編號，或自己編一個', '沒有影響，模型記得所有編號', '工具會自動補上編號', '結果會變得更長'],
      answer: 0, explanation: '下一步需要的資料不能省。該拿掉的是沒有人用到的欄位，例如更新時間和圖片網址。',
    },
    {
      id: 'ag04-q-cut', prompt: '查詢找到 300 筆，工具只回傳前 10 筆。結果裡還應該寫什麼？',
      options: ['什麼都不用寫', '「資料太多」', '其他 290 筆的 uuid', '「共 300 筆，這裡是前 10 筆，可以加上日期縮小範圍」'],
      answer: 3, explanation: '沒有說明，模型會以為只有 10 筆，就給出錯的答案。告訴它還有多少、怎麼縮小，它才能決定下一步。',
    },
    {
      id: 'ag04-q-test', prompt: '改寫說明以後，原本選錯的 8 個案例都對了。接下來最該做什麼？',
      options: ['直接上線', '把這 8 個案例刪掉', '跑完全部的案例，再跑一組修改時沒看過的案例', '把說明再寫長一倍'],
      answer: 2, explanation: '原本對的可能變成錯，說明也可能只適合這 8 句話。全部重跑，再用沒看過的案例確認，才知道是不是真的變好。',
    },
  ],
  agents: {
    choices: [WORDS, SIZE, OUT],
    exercises: [
      {
        id: 'ag04-x-words', kind: 'table', title: '練習一：改一個，影響幾個',
        statement: '用「改寫說明，看選對幾個」。沒有提到的工具都保持「含糊」。',
        blanks: [
          { id: 'none', label: '三個都含糊：選對幾個', query: { of: 'choice-right', explorer: 'ag04-words', set: 'shop', versions: {} }, answer: 2 },
          { id: 'find', label: '只把「查裝備的工具」改清楚：選對幾個', query: { of: 'choice-right', explorer: 'ag04-words', set: 'shop', versions: { find: 'clear' } }, answer: 3 },
          { id: 'this', label: '只把「查裝備的工具」改清楚：「就訂這頂帳篷。」選到哪一個', query: { of: 'choice-takes', explorer: 'ag04-words', set: 'shop', versions: { find: 'clear' }, request: 'this' }, answer: 'search_gear', options: ['search_gear', 'records', 'rental'] },
          { id: 'two', label: '再把「查租借單的工具」也改清楚：選對幾個', query: { of: 'choice-right', explorer: 'ag04-words', set: 'shop', versions: { find: 'clear', mine: 'clear' } }, answer: 5 },
        ],
        hints: ['一次只按一個按鈕，再看「選對幾個」。', '不要只看總數。比較一下，有沒有哪個要求從選對變成選錯。'],
        explanation: '只改查裝備的工具，兩個查庫存的要求選對了，「就訂這頂帳篷。」卻變成選錯，所以是 3 個，不是 4 個。因為 `rental` 還沒說清楚它會建立租借單，「帳篷」這個詞就把要求拉到查裝備去了。三個都改清楚，才會全對。',
        mistakes: [
          { answer: { none: '2', find: '4', this: 'rental', two: '6' }, why: '以為原本對的會一直對。改了一個工具的說明，別的要求也可能換一個工具。' },
          { answer: { none: '0', find: '3', this: 'search_gear', two: '5' }, why: '三個都含糊時，六個要求都送到 `rental`，其中兩個剛好就是要建立租借單。' },
        ],
      },
      {
        id: 'ag04-x-size', kind: 'table', title: '練習二：切法和輸出',
        statement: '前兩格用「五個、三個，還是一個」，後兩格用「查裝備，該回傳什麼」。',
        blanks: [
          { id: 'many', label: '五個小工具：選對幾個', query: { of: 'choice-right', explorer: 'ag04-size', set: 'many', versions: {} }, answer: 4 },
          { id: 'tent', label: '五個小工具：「週六還有四人帳篷嗎？」選到哪一個', query: { of: 'choice-takes', explorer: 'ag04-size', set: 'many', versions: {}, request: 'tent' }, answer: 'find_by_name', options: ['find_by_name', 'find_by_day', 'find_by_price'] },
          { id: 'tokens', label: '只回傳 `name`、`code`、`price`、`left`，最多 5 筆：幾個 token', query: { of: 'output-tokens', explorer: 'ag04-out', fields: ['name', 'code', 'price', 'left'], rows: 5 }, answer: 115 },
          { id: 'able', label: '同樣的設定：做得到幾件事', query: { of: 'output-answers', explorer: 'ag04-out', fields: ['name', 'code', 'price', 'left'], rows: 5 }, answer: 3 },
        ],
        hints: ['一筆的 token 是每個欄位加起來，再乘以筆數。'],
        explanation: '「週六還有四人帳篷嗎？」需要查那一天的庫存，`find_by_name` 只會回傳介紹。輸出的部分，一筆是 8 + 7 + 4 + 4 = 23 個 token，5 筆是 115 個。只有「一共有幾種」做不到，加一句總數就能解決。',
        mistakes: [
          { answer: { many: '4', tent: 'find_by_day', tokens: '115', able: '3' }, why: '`find_by_day` 才查得到庫存，但是這句話提到「四人帳篷」，被選到的是用名稱找的工具。' },
          { answer: { many: '4', tent: 'find_by_name', tokens: '920', able: '4' }, why: '那是 40 筆全部回傳的結果。' },
        ],
      },
      {
        id: 'ag04-x-write', kind: 'design', title: '練習三：替失物招領選說明',
        statement: '學校的失物招領處有三個工具。替每一個選一份說明，讓四個要求都選對，而且不要太長。',
        task: { of: 'choice', data: LOST, set: 'office', long: 110 }, answer: { find: 'b', report: 'c', claim: 'a' },
        hints: ['先刪掉沒有說出做什麼的寫法。', '兩個工具都說自己能查，模型就分不清楚。', '長的說明不一定好。哪些字對「選哪一個工具」沒有幫助？'],
        explanation: '三份說明各自說出不同的動作：查、登記、預約領回。說明很長的那一份也選得對，但是更新時間、欄位順序這些事，對選工具沒有幫助，卻每次都要送出。',
        mistakes: [
          { answer: { find: 'a', report: 'c', claim: 'a' }, why: '「處理相關事項」沒有說出做什麼，找東西的要求就被送到別的工具。' },
          { answer: { find: 'b', report: 'b', claim: 'a' }, why: '登記的工具寫成「查」，和找東西的工具搶同樣的要求。' },
          { answer: { find: 'c', report: 'c', claim: 'a' }, why: '選得對，但是太長，多出來的字和選工具無關。' },
        ],
      },
      {
        id: 'ag04-x-out', kind: 'design', title: '練習四：決定回傳什麼',
        statement: '使用者說在學校掉了一把傘，`find_item` 找到 24 筆。決定要回傳哪些欄位、最多幾筆。',
        task: { of: 'output', data: FOUND, tokens: 150 }, answer: { item_id: 'yes', what: 'yes', place: 'yes', photo_base64: 'no', finder_phone: 'no', row_version: 'no', rows: '5' },
        hints: ['從模型接下來要做的事往回推：每一件事需要哪些欄位？', '有一個欄位不管多短都不該給。'],
        explanation: '核對需要樣子和地點，領回需要編號，一筆 25 個 token，5 筆是 125 個。照片的編碼一筆就要 900 個。撿到的人的電話是個人資料，就算放得下也不該回傳：模型看得到，就可能說給別人聽。',
        mistakes: [
          { answer: { item_id: 'no', what: 'yes', place: 'yes', photo_base64: 'no', finder_phone: 'no', row_version: 'no', rows: '5' }, why: '省掉編號，下一步就沒辦法約時間領回。' },
          { answer: { item_id: 'yes', what: 'yes', place: 'yes', photo_base64: 'no', finder_phone: 'yes', row_version: 'no', rows: '5' }, why: '沒有一件事需要撿到的人的電話，而且它是別人的個人資料。' },
          { answer: { item_id: 'yes', what: 'yes', place: 'yes', photo_base64: 'no', finder_phone: 'no', row_version: 'no', rows: '24' }, why: '欄位選對了，但是沒有限制筆數。' },
        ],
      },
      {
        id: 'ag04-x-cuts', kind: 'classify', title: '練習五：合併、分開，還是不給選',
        statement: '下面的情況，工具該怎麼切？', categories: CUTS,
        items: [
          { id: 'search', text: '用書名找書、用作者找書、用主題找書，讀者常常一次說兩個條件', answer: 0, why: '合成一個查詢，條件當成參數。' },
          { id: 'refund', text: '查訂單、退款', answer: 1, why: '一個只讀，一個會動到錢。退款要另外加上確認和權限。' },
          { id: 'log', text: '每次修改資料以後，都要寫一筆紀錄', answer: 2, why: '一定要做的事寫在程式裡，模型才不會忘記。' },
          { id: 'who', text: '查詢時要帶上目前登入的使用者編號', answer: 2, why: '程式已經知道是誰。讓模型填，可能查到別人的資料。' },
          { id: 'visit', text: '查老師的空檔、訂教室、寄出通知，每次都照這個順序全部做完', answer: 0, why: '順序固定，合併成一個「安排會面」就好。' },
        ],
        hints: ['先問：這件事需要模型決定嗎？', '再問：它們的權限和風險一樣嗎？'],
        explanation: '常常一起出現、順序固定的，合併。風險不同的，分開。每次都一定要做，或程式已經知道的，根本不用變成模型的選擇。',
        mistakes: [
          { answer: { search: '0', refund: '0', log: '2', who: '2', visit: '0' }, why: '查訂單和退款常常一起用，但是風險差很多，不能合併。' },
          { answer: { search: '0', refund: '1', log: '1', who: '2', visit: '0' }, why: '寫紀錄做成工具，模型就有可能忘記用。' },
        ],
      },
      {
        id: 'ag04-x-messages', kind: 'classify', title: '練習六：這個錯誤訊息好不好',
        statement: '工具失敗了，下面是送回給模型的訊息。', categories: MESSAGES,
        items: [
          { id: 'range', text: '「`people` 要在 1 到 6 之間，你給的是 12。超過 6 人請告訴使用者找櫃台。」', answer: 0, why: '說出哪個值錯、範圍是什麼，也說了超過時怎麼辦。' },
          { id: 'code', text: '「Error 1042」', answer: 1, why: '模型不知道這個代碼是什麼意思。' },
          { id: 'trace', text: '「連不上 db-3.internal:5432，帳號 gear_admin」', answer: 2, why: '內部的位址和帳號不該進到對話裡。' },
          { id: 'limit', text: '「一分鐘內查太多次了。請等 60 秒再試，或把條件合併成一次查詢。」', answer: 0, why: '說出原因和兩種做法。' },
          { id: 'bad', text: '「參數錯誤」', answer: 1, why: '沒有說是哪個參數，模型只能亂猜。' },
        ],
        hints: ['假裝你是模型：讀完這一句，知道下一步要做什麼嗎？'],
        explanation: '好的訊息說出哪裡錯，也說出做得到的下一步。代碼和「參數錯誤」讓模型只能亂試。內部的位址和帳號寫進自己的紀錄就好。',
        mistakes: [
          { answer: { range: '0', code: '1', trace: '0', limit: '0', bad: '1' }, why: '寫得詳細不代表寫得好。那些細節對模型沒有用，還會洩漏出去。' },
          { answer: { range: '0', code: '1', trace: '2', limit: '0', bad: '0' }, why: '「參數錯誤」說了類別，但是沒有說是哪一個、該怎麼改。' },
        ],
      },
      {
        id: 'ag04-x-fix', kind: 'classify', title: '練習七：從選錯的樣子找原因',
        statement: '跑完測試案例，看到下面的情況。先改哪裡？', categories: FIXES,
        items: [
          { id: 'mixed', text: '兩個工具的說明都只寫「查詢資料」。問「我的訂單到哪了」，模型有一半的時候去查商品', answer: 0, why: '兩個工具的分工沒有寫清楚。' },
          { id: 'date', text: '工具選對了，日期卻一下寫「週六」，一下寫「12/19」', answer: 1, why: '寫明格式，例如 `2026-12-19`。' },
          { id: 'made', text: '模型拿商品名稱當編號去下單，因為查詢結果裡沒有編號', answer: 2, why: '下一步需要的欄位沒有回傳。' },
          { id: 'three', text: '每個要求都照同樣的順序用三個工具，偶爾漏掉第二個', answer: 3, why: '順序固定就寫進程式，不會再漏掉。' },
          { id: 'direct', text: '問「今天還有位子嗎」，模型沒有查就直接回答', answer: 0, why: '說明裡沒有寫什麼時候一定要用。' },
        ],
        hints: ['選錯工具、填錯參數、缺少資料，是三種不同的問題。'],
        explanation: '選錯或該用沒用，先看名稱和說明。工具對了但是值填錯，看參數。下一步缺資料，看輸出。步驟固定還會漏掉，就合併。',
        mistakes: [
          { answer: { mixed: '0', date: '0', made: '2', three: '3', direct: '0' }, why: '工具已經選對，問題在參數的格式。' },
          { answer: { mixed: '0', date: '1', made: '1', three: '3', direct: '0' }, why: '模型不是填錯格式，是根本沒拿到編號。' },
        ],
      },
    ],
  },
};
