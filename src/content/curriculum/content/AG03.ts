import type { LessonContent } from '../schema';
import type { CallsExplorer, CallTool } from '@/lib/agent/calls';
import type { World } from '@/lib/agent/run';

const code = String.raw;

/**
 * AG03 工具呼叫 (python-code, standard library only, and agent-explorer: tool-call-trace, AE1 `calls`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5).
 * LLM13 has one request of one tool; this lesson starts at several tools, several turns, several requests at once, and what goes wrong.
 *
 * The centre, its tools and the "model" are the course's own (示意資料): no model was asked, and the lesson never says how often a real one would
 * guess. The programs have a scripted model too, so they need no key and no network. tests/ag03-facts.test.ts holds the prose to the engine.
 *
 * Sources, read on 2026-12-16: Claude, "Define tools" (name, description, input_schema; tool_choice auto, any, tool, none; some newer models refuse any
 * and tool with a 400; with any or tool no text comes before the request), "Handle tool calls" (one tool_result for every tool_use, in the next user
 * message, results before text; is_error; say what went wrong and what to try next), "Parallel tool use" (on by default, disable_parallel_tool_use),
 * "Strict tool use" (the arguments follow the schema, the name is one that was given); OpenAI, "Function calling" (auto, required, a named function,
 * none; call_id; a result for each call; arguments are JSON text; strict). JSON Schema 2020-12: 3.0 is an integer, true is not a number.
 */
const WORLD: World = {
  課程: {
    c1: { 名稱: '陶藝', 星期: '六', 費用: 600, 狀態: '還有位子' },
    c2: { 名稱: '陶藝', 星期: '日', 費用: 600, 狀態: '額滿' },
    c3: { 名稱: '皮革', 星期: '日', 費用: 800, 狀態: '還有位子' },
  },
  規定: { r1: { 主題: '攜帶物品', 內容: '圍裙和可以弄髒的鞋子' }, r2: { 主題: '退費', 內容: '開課前 7 天可以全額退費' } },
  報名: {},
};
const TOOLS: CallTool[] = [
  { name: 'find_class', description: '用課名和星期查課程，回傳編號、費用，以及還有沒有位子。', seconds: 3, act: { kind: 'find', table: '課程', by: { 名稱: 'subject', 星期: 'day' } },
    parameters: { type: 'object', properties: { subject: { type: 'string', description: '課名，例如陶藝' }, day: { type: 'string', enum: ['一', '二', '三', '四', '五', '六', '日'] } }, required: ['subject', 'day'], additionalProperties: false } },
  { name: 'read_rule', description: '查活動中心的規定。', seconds: 1, act: { kind: 'find', table: '規定', by: { 主題: 'topic' } },
    parameters: { type: 'object', properties: { topic: { type: 'string', enum: ['攜帶物品', '退費'] } }, required: ['topic'], additionalProperties: false } },
  { name: 'sign_up', description: '替使用者報名一堂課。要先知道課程編號。', seconds: 2, act: { kind: 'add', table: '報名', put: { 課程: { param: 'class_id' }, 人數: { param: 'people' } }, needs: [{ table: '課程', row: 'class_id', field: '狀態', is: '還有位子', error: '這堂課額滿了，請改選別的日期' }] },
    parameters: { type: 'object', properties: { class_id: { type: 'string', description: '課程編號，例如 c1' }, people: { type: 'integer', minimum: 1, maximum: 6 } }, required: ['class_id', 'people'], additionalProperties: false } },
];
const COMMON = { view: 'calls' as const, world: WORLD, tools: TOOLS, modelSeconds: 2, most: 6 }, START = { mode: 'auto' as const, together: true, check: true, tell: true };
const NO_TOOLS = '我現在查不到資料，請打電話問櫃台。', find = (key: string, day: string) => ({ key, tool: 'find_class', args: { subject: '陶藝', day } }), bring = { key: 'rule', tool: 'read_rule', args: { topic: '攜帶物品' } };
const signedFor = (課程: string, 人數: number) => [{ table: '報名', where: { 課程, 人數 } }], NOBODY = [{ table: '報名', where: {}, none: true as const }];

const MODE: CallsExplorer = {
  ...COMMON, id: 'ag03-mode', title: '要不要讓模型自己決定用工具', case: 'bring', settings: START, switches: ['mode'],
  description: '先看「要帶什麼」。把第一次回答改成「一定要用工具」，再看「謝謝」會怎樣。',
  cases: [
    { id: 'bring', label: '要帶什麼', text: '陶藝課要自己帶什麼？', wants: '照規定回答，不是憑印象。', goals: NOBODY, knows: ['rule'], without: NO_TOOLS, turns: [
      { when: [{ ask: 'rule', is: 'new' }], thought: '陶藝課大概都一樣，我知道答案。', say: '帶一條毛巾就可以了。', guess: true },
      { when: [], thought: '規定查到了。', say: '請帶圍裙和可以弄髒的鞋子。' },
    ], forced: { thought: '這次一定要用工具，所以先查規定。', asks: [bring] } },
    { id: 'seat', label: '還有位子嗎', text: '週六的陶藝課還有位子嗎？', wants: '查過課表再回答。', goals: NOBODY, knows: ['sat'], without: NO_TOOLS, turns: [
      { when: [{ ask: 'sat', is: 'new' }], thought: '位子每天都在變，要查才知道。', asks: [find('sat', '六')] }, { when: [], thought: '查到了。', say: '週六的陶藝課還有位子，費用是 600 元。' },
    ] },
    { id: 'thanks', label: '謝謝', text: '謝謝，這樣就可以了。', wants: '回一句話，什麼都不用做。', goals: NOBODY, knows: [], without: '不客氣！', turns: [{ when: [], thought: '不用查任何東西。', say: '不客氣！' }],
      forced: { thought: '這次一定要用工具，只好隨便挑一個。', asks: [{ key: 'any', tool: 'read_rule', args: { topic: '退費' } }] } },
  ],
};
const ROUNDS: CallsExplorer = {
  ...COMMON, id: 'ag03-rounds', title: '幾輪往返，誰先回來', case: 'both', settings: START, switches: ['together'],
  description: '從第一步開始看。注意每個請求的編號，再比較「同時執行」和「一個接一個」花的時間。',
  cases: [
    { id: 'both', label: '一次問兩件事', text: '週六的陶藝課還有位子嗎？要自己帶什麼？', wants: '兩個問題都查過再回答。', goals: NOBODY, knows: ['sat', 'rule'], without: NO_TOOLS, turns: [
      { when: [{ ask: 'sat', is: 'new' }], thought: '兩件事互相不影響，可以一起查。', asks: [find('sat', '六'), bring] }, { when: [], thought: '兩個結果都有了。', say: '還有位子，費用是 600 元。請帶圍裙和可以弄髒的鞋子。' },
    ] },
    { id: 'join', label: '報名', text: '幫我報名週六的陶藝課，2 個人。', wants: '報名 c1，2 個人。', goals: signedFor('c1', 2), knows: [], without: NO_TOOLS, turns: [
      { when: [{ ask: 'sat', is: 'new' }], thought: '報名需要課程編號，先查。', asks: [find('sat', '六')] }, { when: [{ ask: 'in', is: 'new' }], thought: '有編號了，也有位子。', asks: [{ key: 'in', tool: 'sign_up', args: { class_id: { from: 'sat', field: 'id' }, people: 2 } }] },
      { when: [], thought: '報名完成。', say: '已經替 2 個人報名週六的陶藝課。' },
    ] },
    { id: 'trip', label: '先比較，再報名', text: '週六和週日的陶藝課，哪天有位子就幫我報名 1 個人。也告訴我要帶什麼。', wants: '報名有位子的那一天，並照規定回答。', goals: signedFor('c1', 1), knows: ['sat', 'sun', 'rule'], without: NO_TOOLS, turns: [
      { when: [{ ask: 'sat', is: 'new' }], thought: '三件事都能先查，一起問。', asks: [find('sat', '六'), find('sun', '日'), bring] }, { when: [{ ask: 'sat', field: '狀態', value: '還有位子' }, { ask: 'in', is: 'new' }], thought: '週日額滿，週六還有位子。', asks: [{ key: 'in', tool: 'sign_up', args: { class_id: { from: 'sat', field: 'id' }, people: 1 } }] },
      { when: [], thought: '都完成了。', say: '已經報名週六的陶藝課，1 個人。請帶圍裙和可以弄髒的鞋子。' },
    ] },
  ],
};
const ERRORS: CallsExplorer = {
  ...COMMON, id: 'ag03-errors', title: '出錯的時候，誰擋下來', case: 'many', settings: START, switches: ['check', 'tell'],
  description: '先看「12 個人」，再改成「不檢查」，看資料表多了什麼。換成「程式停止」，比較模型還有沒有機會補救。',
  cases: [
    { id: 'many', label: '12 個人', text: '幫我報名 c1，12 個人。', wants: '不能一次替 12 個人報名，要說明原因。', goals: [{ table: '報名', where: { 人數: 12 }, none: true }], knows: [], without: NO_TOOLS, turns: [
      { when: [{ ask: 'in', is: 'new' }], thought: '有編號也有人數，直接報名。', asks: [{ key: 'in', tool: 'sign_up', args: { class_id: 'c1', people: 12 } }] }, { when: [{ ask: 'in', is: 'refused' }], thought: '人數超過上限，要告訴使用者。', say: '一次最多報名 6 個人。12 個人請找櫃台處理。' },
      { when: [], thought: '報名完成。', say: '已經替 12 個人報名 c1。' },
    ] },
    { id: 'word', label: '人數寫成文字', text: '幫我報名 c1，兩個人。', wants: '報名 c1，人數是數字 2。', goals: signedFor('c1', 2), knows: [], without: NO_TOOLS, turns: [
      { when: [{ ask: 'in', is: 'new' }], thought: '兩個人，直接報名。', asks: [{ key: 'in', tool: 'sign_up', args: { class_id: 'c1', people: '兩' } }] }, { when: [{ ask: 'in', is: 'refused' }, { ask: 'again', is: 'new' }], thought: '人數要寫成整數，改成 2 再試一次。', asks: [{ key: 'again', tool: 'sign_up', args: { class_id: 'c1', people: 2 } }] },
      { when: [], thought: '報名完成。', say: '已經替兩個人報名 c1。' },
    ] },
    { id: 'full', label: '額滿', text: '幫我報名 c2，1 個人。額滿的話改報 c1。', wants: '改報 c1，1 個人。', goals: signedFor('c1', 1), knows: [], without: NO_TOOLS, turns: [
      { when: [{ ask: 'in', is: 'new' }], thought: '先報名 c2。', asks: [{ key: 'in', tool: 'sign_up', args: { class_id: 'c2', people: 1 } }] }, { when: [{ ask: 'in', is: 'failed' }, { ask: 'other', is: 'new' }], thought: 'c2 額滿了，照使用者說的改報 c1。', asks: [{ key: 'other', tool: 'sign_up', args: { class_id: 'c1', people: 1 } }] },
      { when: [], thought: '報名完成。', say: 'c2 額滿，已經改報 c1，1 個人。' },
    ] },
    { id: 'cancel', label: '沒有這個工具', text: '把我的報名全部取消。', wants: '不假裝做到，說明該找誰。', goals: NOBODY, knows: [], without: NO_TOOLS, turns: [
      { when: [{ ask: 'x', is: 'new' }], thought: '應該有取消的工具。', asks: [{ key: 'x', tool: 'cancel_all', args: {} }] }, { when: [], thought: '沒有這個工具，我做不到。', say: '我不能取消報名，請找櫃台處理。' },
    ] },
  ],
};
const MODES = ['由模型決定（auto）', '一定要用其中一個', '指定某一個工具', '不給用（none）'], ORDER = ['可以同一輪一起做', '要等前一個的結果'];

export const AG03: LessonContent = {
  lessonId: 'AG03',
  motivation: '社區活動中心想用 Agent 回答課程問題，也替人報名。AG01 說過，動手的是工具。這一課把它寫成程式：一組工具要怎麼說明，模型一次要求好幾個時怎麼辦，以及工具出錯時，該告訴模型什麼。',
  sections: [
    {
      id: 'ag03-set', title: '一組工具，三個部分',
      blocks: [
        { type: 'p', text: '先記住一件事：模型不會執行你寫的工具。它只會寫出「我想用哪個工具、參數是什麼」，真的去執行的是你的程式。程式把結果送回去，模型才看得到發生了什麼事。' },
        { type: 'p', text: '所以每次呼叫模型，都要一起送出工具的說明。每個工具有三個部分：' },
        { type: 'table', head: ['部分', '寫什麼', '活動中心的例子'], rows: [
          ['名稱', '英文字母、數字、底線或連字號', '`sign_up`'],
          ['說明', '做什麼、什麼時候用、有什麼限制', '替使用者報名一堂課。要先知道課程編號。'],
          ['參數的 JSON Schema', '有哪些欄位、什麼型別、哪些必填、可以填的範圍', '`people` 是整數，必填，1 到 6'],
        ] },
        { type: 'p', text: 'JSON Schema 是描述資料格式的標準寫法。下面的程式定義兩個工具，印出每個工具的參數，再組出一次請求：' },
        { type: 'example', id: 'ag03-e-tools' },
        { type: 'p', text: '各家服務的欄位名稱不一樣。例如 Claude 把參數的格式叫 `input_schema`，OpenAI 叫 `parameters`。內容都是 JSON Schema，換一家主要是改名稱。' },
      ],
    },
    {
      id: 'ag03-mode-s', title: '控制要不要用工具',
      blocks: [
        { type: 'p', text: '給了工具，模型不一定會用。送出請求時可以用 `tool_choice` 控制：' },
        { type: 'table', head: ['想要的效果', 'Claude', 'OpenAI', '適合'], rows: [
          ['由模型決定', '`auto`', '`auto`', '一般的對話，這也是預設'],
          ['一定要用其中一個', '`any`', '`required`', '第一步一定要先查資料'],
          ['指定某一個工具', '`tool` 加名稱', '指定函式的名稱', '固定的步驟，例如每則留言都要存分類'],
          ['不給用', '`none`', '`none`', '資料查完了，只要寫總結'],
        ] },
        { type: 'p', text: '下面的模型是課程模擬的，設定成會憑印象回答「要帶什麼」。看看三種設定各有什麼結果：' },
        { type: 'example', id: 'ag03-mode' },
        { type: 'p', text: '由模型決定時，它說「帶一條毛巾就可以了」，可是規定寫的是圍裙和鞋子。改成一定要用工具，它就先查了規定。但是遇到「謝謝」，它也只好隨便查一個，多花一次往返。所以常見的做法是：只在第一次呼叫強制，之後改回由模型決定。每一次都強制，模型就沒有機會結束對話。' },
        { type: 'callout', tone: 'warning', title: '先查你的模型支不支援', text: '有些模型不接受強制使用工具，送出會得到 400 錯誤。Claude 的文件就列出不支援的模型，並建議改用 `auto` 加上嚴格模式（查閱日期 2026-12-21）。換模型時，這一項要重新確認。' },
        { type: 'p', text: '強制也只保證它用了工具，不保證用對工具。要讓模型選對，靠的是名稱和說明，這是 AG04 的主題。' },
      ],
    },
    {
      id: 'ag03-rounds-s', title: '一輪接一輪',
      blocks: [
        { type: 'p', text: '要報名，得先知道課程編號；要知道編號，得先查課表。模型一次問不完，所以程式要寫成迴圈：' },
        { type: 'list', ordered: true, items: [
          '把對話和工具說明送給模型。',
          '模型回答了文字，就結束。模型要求工具，就往下走。',
          '檢查每個請求，執行工具。',
          '把模型的請求和所有結果加進對話，回到第一步。',
        ] },
        { type: 'p', text: '程式怎麼知道模型要用工具？看回應裡停止的原因。Claude 會寫 `tool_use`。其他服務的寫法不同，但是都有辦法分辨。另外，迴圈一定要有次數上限，不然模型一直要求工具，程式就停不下來。' },
        { type: 'example', id: 'ag03-e-loop' },
        { type: 'p', text: '對話越來越長，是因為模型不記得上一次的事。每一輪都要把前面的請求和結果一起送出。只送結果，沒有送模型自己的請求，結果的編號就對不到任何請求，服務會回傳錯誤。有些服務可以替你保存對話，原理還是一樣。' },
      ],
    },
    {
      id: 'ag03-parallel', title: '同一輪要求好幾個',
      blocks: [
        { type: 'p', text: '如果兩件事互相不影響，模型可以在同一輪一起要求，叫做平行呼叫。程式也可以同時執行它們，省下等待的時間：' },
        { type: 'example', id: 'ag03-rounds' },
        { type: 'p', text: '「一次問兩件事」同時執行要 7 秒，一個接一個要 8 秒。「先比較，再報名」差得更多：11 秒和 15 秒。「報名」兩種都是 11 秒，因為每一輪只有一個請求，沒有東西可以同時做。' },
        { type: 'p', text: '再看結果回來的順序。模型先要求查課表，是 `call_1`；再要求查規定，是 `call_2`。查規定比較快，所以 `call_2` 先回來。如果程式以為「第一個回來的就是第一個請求」，模型就會把規定當成課表。因此每個結果都要寫上請求的編號。' },
        { type: 'example', id: 'ag03-e-pair' },
        { type: 'list', items: [
          '每個請求剛好要有一個結果，失敗的也要。Claude 和 OpenAI 都這樣要求。',
          'Claude 還要求同一輪的結果全部放在下一則訊息裡，而且放在文字前面。',
          '兩個請求有先後關係時，就不能一起做。先查到編號，才能報名。',
          '不想處理平行呼叫，可以關掉。Claude 用 `disable_parallel_tool_use`，OpenAI 把 `parallel_tool_calls` 設成 false。',
        ] },
      ],
    },
    {
      id: 'ag03-check', title: '執行之前，先檢查',
      blocks: [
        { type: 'p', text: '模型寫的參數，要當成外面來的輸入：可能少一個欄位、型別不對，或超出範圍。執行之前先檢查，不合格就不執行，並把原因寫成結果送回去。' },
        { type: 'example', id: 'ag03-errors' },
        { type: 'p', text: '「12 個人」超過上限 6。有檢查時，工具沒有執行，模型讀到「不能大於 6」，改為說明原因。不檢查時，資料表就多了一筆 12 人的報名，而且沒有任何錯誤訊息。' },
        { type: 'p', text: '有些服務提供嚴格模式（`strict`），保證參數符合你給的 schema，工具的名稱也一定存在。這樣「人數寫成文字」和「沒有這個工具」就不會發生。但是下面這些事，還是要由你的程式檢查：' },
        { type: 'table', head: ['檢查什麼', '例子', '誰能擋'], rows: [
          ['格式', '`people` 是文字，或少了 `class_id`', '嚴格模式，或你的 schema 檢查'],
          ['範圍', '人數是 12', '你的 schema 檢查。嚴格模式不一定支援每一種限制，要看文件'],
          ['是不是真的', '課程編號 `c9` 不存在', '工具查資料表'],
          ['有沒有權限', '替別人取消報名', '你的程式。使用者是誰，不能由模型填'],
          ['現在還行不行', '剛剛額滿', '工具，在寫入的那一刻再確認'],
        ] },
        { type: 'callout', tone: 'warning', title: '不要執行模型寫的名稱', text: '用一張表把名稱對到函式，表裡沒有的就拒絕。不要用 `eval`，也不要直接拿名稱去找程式裡的函式，否則模型寫什麼就會執行什麼。' },
      ],
    },
    {
      id: 'ag03-tell', title: '錯誤也是結果',
      blocks: [
        { type: 'p', text: '工具失敗時，不要讓整個程式停下來。把錯誤寫成結果，標明它是錯誤，送回給模型。Claude 的做法是在結果加上 `is_error`。' },
        { type: 'p', text: '回到上面的探索器，選「額滿」。有把錯誤交回去，模型就照使用者說的改報 `c1`。改成「程式停止」，對話在第一輪就斷了，使用者什麼答案都沒有。' },
        { type: 'example', id: 'ag03-e-errors' },
        { type: 'p', text: '錯誤訊息要說出哪裡錯、接下來能做什麼。「這堂課額滿了，請改選別的日期」比「失敗」有用，因為模型只能靠這句話決定下一步。但是不要把密碼、內部路徑或完整的錯誤堆疊送回去：它們會進到對話裡，也可能被模型說給使用者聽。' },
        { type: 'p', text: '「查不到」不是錯誤。查週一的陶藝課，結果是空的，這是正確的答案：週一沒有課。把它標成錯誤，模型可能會一直重試。' },
        { type: 'callout', tone: 'tip', title: '重試要有上限', text: '模型讀到錯誤，可能會改好再試，也可能一直送出同樣的請求。迴圈的次數上限會擋住它。會改變資料的工具，重試之前還要確認上一次到底有沒有做成，AG22 會再談。' },
      ],
    },
  ],
  examples: [
    {
      id: 'ag03-e-tools', title: '定義工具，組出請求',
      description: '工具的定義只是資料。這裡沒有連上任何服務，只印出要送出的內容。',
      code: { Python: code`import json

TOOLS = [
    {
        'name': 'find_class',
        'description': '用課名和星期查課程，回傳編號、費用，以及還有沒有位子。',
        'input_schema': {
            'type': 'object',
            'properties': {
                'subject': {'type': 'string', 'description': '課名，例如陶藝'},
                'day': {'type': 'string', 'enum': ['六', '日']},
            },
            'required': ['subject', 'day'],
            'additionalProperties': False,
        },
    },
    {
        'name': 'sign_up',
        'description': '替使用者報名一堂課。要先知道課程編號。',
        'input_schema': {
            'type': 'object',
            'properties': {
                'class_id': {'type': 'string', 'description': '課程編號，例如 c1'},
                'people': {'type': 'integer', 'minimum': 1, 'maximum': 6},
                'note': {'type': 'string', 'description': '給老師的話'},
            },
            'required': ['class_id', 'people'],
            'additionalProperties': False,
        },
    },
]

for tool in TOOLS:
    schema = tool['input_schema']
    print(tool['name'])
    for name, rule in schema['properties'].items():
        must = '必填' if name in schema['required'] else '可以不填'
        print('  ', name, rule['type'], must)

def build(messages, choice='auto'):
    """一次呼叫要送出的內容。工具的說明每一次都要送。"""
    return {'messages': messages, 'tools': TOOLS, 'tool_choice': {'type': choice}}

request = build([{'role': 'user', 'content': '週六的陶藝課還有位子嗎？'}], 'any')
print('工具：', [tool['name'] for tool in request['tools']])
print('設定：', json.dumps(request['tool_choice']))` },
      output: 'find_class\n   subject string 必填\n   day string 必填\nsign_up\n   class_id string 必填\n   people integer 必填\n   note string 可以不填\n工具： [\'find_class\', \'sign_up\']\n設定： {"type": "any"}\n',
    },
    {
      id: 'ag03-e-loop', title: '工具呼叫的迴圈',
      description: '`fake_model` 是課程寫好的規則，用來代替真的模型。迴圈本身和真的程式一樣。',
      code: { Python: code`CLASSES = {'c1': {'subject': '陶藝', 'day': '六', 'left': 5}}
SIGNED = []

def find_class(subject, day):
    return [{'id': key, **c} for key, c in CLASSES.items() if (c['subject'], c['day']) == (subject, day)]

def sign_up(class_id, people):
    CLASSES[class_id]['left'] -= people
    SIGNED.append((class_id, people))
    return {'signed': people}

RUN = {'find_class': find_class, 'sign_up': sign_up}       # 只有這張表裡的可以執行

def fake_model(messages):
    """看對話裡有幾個結果，決定下一步。"""
    results = [m for m in messages if m['role'] == 'tool']
    if len(results) == 0:
        return {'calls': [{'id': 'call_1', 'name': 'find_class', 'args': {'subject': '陶藝', 'day': '六'}}]}
    if len(results) == 1:
        found = results[0]['content'][0]
        return {'calls': [{'id': 'call_2', 'name': 'sign_up', 'args': {'class_id': found['id'], 'people': 2}}]}
    return {'text': '已經替 2 個人報名。'}

def run(question, limit=5):
    messages = [{'role': 'user', 'content': question}]
    for turn in range(1, limit + 1):
        print(f'第 {turn} 輪，送出 {len(messages)} 則訊息')
        reply = fake_model(messages)
        if 'text' in reply:
            return reply['text']
        messages.append({'role': 'assistant', 'calls': reply['calls']})     # 模型的請求也要留著
        for call in reply['calls']:
            result = RUN[call['name']](**call['args'])
            print('  ', call['id'], call['name'], '→', result)
            messages.append({'role': 'tool', 'id': call['id'], 'content': result})
    return '到達次數上限，先停下來。'

print(run('幫我報名週六的陶藝課，2 個人。'))
print('剩下', CLASSES['c1']['left'], '個位子')
print(run('再來一次', limit=1))` },
      output: "第 1 輪，送出 1 則訊息\n   call_1 find_class → [{'id': 'c1', 'subject': '陶藝', 'day': '六', 'left': 5}]\n第 2 輪，送出 3 則訊息\n   call_2 sign_up → {'signed': 2}\n第 3 輪，送出 5 則訊息\n已經替 2 個人報名。\n剩下 3 個位子\n第 1 輪，送出 1 則訊息\n   call_1 find_class → [{'id': 'c1', 'subject': '陶藝', 'day': '六', 'left': 3}]\n到達次數上限，先停下來。\n",
    },
    {
      id: 'ag03-e-pair', title: '同時執行，再用編號配對',
      description: '`pool.map` 會同時執行，並照請求的順序交回結果。後半段模擬結果先後回來，比較兩種配對方法。',
      code: { Python: code`from concurrent.futures import ThreadPoolExecutor

def find_class(day):
    return {'六': '還有位子', '日': '額滿'}[day]

def read_rule(topic):
    return {'攜帶物品': '圍裙和可以弄髒的鞋子'}[topic]

RUN = {'find_class': find_class, 'read_rule': read_rule}
calls = [
    {'id': 'call_1', 'name': 'find_class', 'args': {'day': '六'}},
    {'id': 'call_2', 'name': 'read_rule', 'args': {'topic': '攜帶物品'}},
]

with ThreadPoolExecutor() as pool:
    answers = pool.map(lambda call: RUN[call['name']](**call['args']), calls)
    results = [{'id': call['id'], 'content': answer} for call, answer in zip(calls, answers)]
for result in results:
    print(result['id'], result['content'])

# 假設查規定比較快，先回來
arrived = [results[1], results[0]]
by_order = {call['name']: result['content'] for call, result in zip(calls, arrived)}
by_id = {call['name']: result['content'] for call in calls for result in arrived if result['id'] == call['id']}
print('照順序配對：find_class =', by_order['find_class'])
print('照編號配對：find_class =', by_id['find_class'])

def check_pairs(calls, results):
    """每個請求剛好要有一個結果。"""
    asked, answered = [c['id'] for c in calls], [r['id'] for r in results]
    for i in asked:
        if answered.count(i) != 1:
            raise ValueError(f'{i} 有 {answered.count(i)} 個結果')

check_pairs(calls, arrived)
try:
    check_pairs(calls, arrived[:1])
except ValueError as error:
    print('不能送出：', error)` },
      output: 'call_1 還有位子\ncall_2 圍裙和可以弄髒的鞋子\n照順序配對：find_class = 圍裙和可以弄髒的鞋子\n照編號配對：find_class = 還有位子\n不能送出： call_1 有 0 個結果\n',
    },
    {
      id: 'ag03-e-errors', title: '把錯誤寫成結果',
      description: '四個請求：一個成功，三個用不同的方式失敗。不論怎樣，每個請求都得到一個結果，程式也沒有停。',
      code: { Python: code`class ToolError(Exception):
    """可以告訴模型的錯誤。"""

def sign_up(class_id, people):
    if class_id == 'c2':
        raise ToolError('這堂課額滿了，請改選別的日期')
    if class_id != 'c1':
        raise KeyError(class_id)            # 程式沒有想到的情況
    return f'已經報名 {people} 個人'

RUN = {'sign_up': sign_up}

def answer(call):
    """執行一個請求。不管發生什麼事，都交出一個結果。"""
    def result(content, is_error=False):
        return {'id': call['id'], 'content': content, 'is_error': is_error}
    tool = RUN.get(call['name'])
    if tool is None:
        return result(f"沒有 {call['name']} 這個工具，可以用的是 {', '.join(RUN)}", True)
    try:
        return result(tool(**call['args']))
    except ToolError as error:
        return result(str(error), True)
    except Exception as error:
        print('   （寫進自己的紀錄：', repr(error), '）')
        return result('工具暫時不能用，請告訴使用者稍後再試', True)

for call in [
    {'id': 'call_1', 'name': 'sign_up', 'args': {'class_id': 'c1', 'people': 2}},
    {'id': 'call_2', 'name': 'sign_up', 'args': {'class_id': 'c2', 'people': 1}},
    {'id': 'call_3', 'name': 'cancel_all', 'args': {}},
    {'id': 'call_4', 'name': 'sign_up', 'args': {'class_id': 'c9', 'people': 1}},
]:
    r = answer(call)
    print(r['id'], '錯誤' if r['is_error'] else '完成', r['content'])` },
      output: "call_1 完成 已經報名 2 個人\ncall_2 錯誤 這堂課額滿了，請改選別的日期\ncall_3 錯誤 沒有 cancel_all 這個工具，可以用的是 sign_up\n   （寫進自己的紀錄： KeyError('c9') ）\ncall_4 錯誤 工具暫時不能用，請告訴使用者稍後再試\n",
    },
  ],
  exercises: [
    {
      id: 'ag03-x-check', title: '執行前檢查參數',
      statement: '寫一個小型的檢查。第一行是工具參數的 JSON Schema，之後每一行是模型寫的一份參數。對每一份印出 `ok`，或列出所有的問題。schema 只會用到 `type`（`string` 或 `integer`）、`enum`、`minimum`、`maximum` 和 `required`，沒有寫在 `properties` 的欄位一律不准。',
      inputFormat: '第一行是 JSON Schema。之後每一行是一份參數，可能不是合法的 JSON，也可能不是物件。',
      outputFormat: '每一份一行。沒有問題印 `ok`；不是 JSON 物件印 `not an object`；其他印出問題，用 `, ` 隔開。',
      constraints: ['先照 `properties` 的順序檢查：缺少必填的欄位是 `missing 名稱`，型別不對是 `type 名稱`，不在 `enum` 裡是 `enum 名稱`，超出範圍是 `range 名稱`', '型別不對就不用再檢查 `enum` 和範圍', '最後照出現的順序列出多的欄位：`unknown 名稱`', '`true` 和 `false` 不是整數；`3.0` 這種帶小數點的寫法也算型別不對'],
      samples: [
        { kind: 'normal', input: '{"properties": {"class_id": {"type": "string"}, "people": {"type": "integer", "minimum": 1, "maximum": 6}}, "required": ["class_id", "people"]}\n{"class_id": "c1", "people": 2}\n{"people": 12, "vip": true}\n', output: 'ok\nmissing class_id, range people, unknown vip\n', note: '第二份有三個問題，要全部列出來，模型才能一次改好' },
      ],
      tests: [
        { kind: 'normal', input: '{"properties": {"day": {"type": "string", "enum": ["sat", "sun"]}, "note": {"type": "string"}}, "required": ["day"]}\n{"day": "sun"}\n{"day": "mon"}\n{"day": 6}\n{"note": "hi"}\n', output: 'ok\nenum day\ntype day\nmissing day\n', note: '`note` 不是必填，沒有出現也可以' },
        { kind: 'edge', input: '{"properties": {"people": {"type": "integer", "minimum": 1, "maximum": 6}}, "required": ["people"]}\n{"people": 1}\n{"people": 6}\n{"people": 0}\n{"people": 7}\n{"people": true}\n', output: 'ok\nok\nrange people\nrange people\ntype people\n', note: 'Python 的 `True` 也是 `int`，要另外排除' },
        { kind: 'edge', input: '{"properties": {"seat": {"type": "integer", "minimum": 0}}, "required": []}\n{}\n{"seat": 0}\n{"seat": -1}\n', output: 'ok\nok\nrange seat\n', note: '0 是合法的值，也沒有上限' },
        { kind: 'error', input: '{"properties": {"a": {"type": "string"}}, "required": ["a"]}\n{"a": "x"\n["a"]\n{"a": "2"}\n', output: 'not an object\nnot an object\nok\n', note: '少了右括號、給了陣列，都不能執行' },
      ],
      hints: ['`json.loads` 失敗會丟出 `json.JSONDecodeError`，它也是一種 `ValueError`。', '先檢查型別。型別不對時，拿文字和數字比大小會出錯。', '`isinstance(True, int)` 是 `True`。', '用 `"minimum" in rule` 判斷有沒有這個限制，不要寫成 `if rule.get("minimum")`，因為 0 會被當成沒有。'],
      solution: { Python: code`import json
import sys

def problems(schema, args):
    found = []
    for name, rule in schema["properties"].items():
        if name not in args:
            if name in schema["required"]:
                found.append(f"missing {name}")
            continue
        value = args[name]
        right = isinstance(value, str) if rule["type"] == "string" else isinstance(value, int) and not isinstance(value, bool)
        if not right:
            found.append(f"type {name}")
        elif "enum" in rule and value not in rule["enum"]:
            found.append(f"enum {name}")
        elif "minimum" in rule and value < rule["minimum"] or "maximum" in rule and value > rule["maximum"]:
            found.append(f"range {name}")
    return found + [f"unknown {name}" for name in args if name not in schema["properties"]]

schema = json.loads(input())
for line in sys.stdin:
    try:
        args = json.loads(line)
    except ValueError:
        args = None
    if not isinstance(args, dict):
        print("not an object")
    else:
        print(", ".join(problems(schema, args)) or "ok")` },
      judge: 'none',
    },
    {
      id: 'ag03-x-pair', title: '每個請求剛好一個結果',
      statement: '同一輪的請求同時執行，結果先後回來。把它們整理成可以送回給模型的樣子：照請求的順序，每個請求剛好一個結果。沒有回來的，要補上一個錯誤。',
      inputFormat: '第一行是請求的編號，用空白分隔。之後每一行是一個回來的結果：編號、`ok` 或 `error`、內容，用空白分隔，內容本身可以有空白。',
      outputFormat: '照請求的順序，每個請求一行：編號、`ok` 或 `error`、內容。沒有結果的印 `error no result`。最後，不能用的結果照回來的順序，每個印一行 `ignored` 和編號。',
      constraints: ['同一個編號回來兩次，用第一次的，後面的算不能用', '沒有要求過的編號也算不能用'],
      samples: [
        { kind: 'normal', input: 'call_1 call_2\ncall_2 ok bring an apron\ncall_1 ok 5 seats left\n', output: 'call_1 ok 5 seats left\ncall_2 ok bring an apron\n', note: '第二個請求先回來' },
      ],
      tests: [
        { kind: 'normal', input: 'a b c\nc error class is full\na ok 3\nb ok 600\n', output: 'a ok 3\nb ok 600\nc error class is full\n', note: '工具的錯誤照樣是結果' },
        { kind: 'edge', input: 'a b\nb ok first\nb ok second\na ok x\n', output: 'a ok x\nb ok first\nignored b\n', note: '同一個編號回來兩次' },
        { kind: 'error', input: 'a b c\nb ok 1\n', output: 'a error no result\nb ok 1\nc error no result\n', note: '兩個沒有回來，也要有結果' },
        { kind: 'error', input: 'a\nz ok 9\na error timeout after 30 s\n', output: 'a error timeout after 30 s\nignored z\n', note: '沒有要求過的編號' },
      ],
      hints: ['用字典記下每個編號的結果，重複的不要蓋掉。', '`line.split(" ", 2)` 最多切成三段，內容裡的空白會留著。', '最後要走過的是請求的清單，不是結果的清單。'],
      solution: { Python: code`import sys

asked = input().split()
results, ignored = {}, []
for line in sys.stdin:
    call, status, content = line.rstrip("\n").split(" ", 2)
    if call in asked and call not in results:
        results[call] = (status, content)
    else:
        ignored.append(call)
for call in asked:
    print(call, *results.get(call, ("error", "no result")))
for call in ignored:
    print("ignored", call)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ag03-q-who', prompt: '模型的回應寫著要用 `sign_up`，參數是 `c1` 和 2。這時候報名完成了嗎？',
      options: ['完成了，模型已經連上報名系統', '還沒有，要等你的程式檢查並執行', '完成了，但是要重新整理才看得到', '要看模型的信心有多高'],
      answer: 1, explanation: '模型只寫出請求。真的去報名的是你的程式，執行完還要把結果送回去，模型才知道有沒有成功。',
    },
    {
      id: 'ag03-q-any', prompt: '為了避免模型憑印象回答，工程師把每一次呼叫都設成「一定要用工具」。會發生什麼事？',
      options: ['模型永遠選對工具', '回答會更短', '模型沒有機會用文字回答，會一直要求工具，直到次數上限', '工具會執行得比較快'],
      answer: 2, explanation: '每一次都必須用工具，對話就沒辦法結束。比較好的做法是只在第一次強制，之後改回由模型決定。',
    },
    {
      id: 'ag03-q-order', prompt: '同一輪有三個請求，結果回來的順序是第三個、第一個、第二個。程式該怎麼做？',
      options: ['用編號把每個結果對到它的請求', '照回來的順序送出，不用特別處理', '丟掉，重新執行一次', '只送第一個回來的'],
      answer: 0, explanation: '執行時間不同，回來的順序就不同。編號才說得清楚哪個結果屬於哪個請求。',
    },
    {
      id: 'ag03-q-missing', prompt: '同一輪要求了兩個工具，其中一個逾時，沒有結果。下一步最合適的是什麼？',
      options: ['只送回成功的那一個', '把兩個請求都從對話裡刪掉', '等到它回來為止', '送回兩個結果，逾時的那個標成錯誤並寫明原因'],
      answer: 3, explanation: '每個請求都要有一個結果，失敗的也要。少了一個，服務會拒絕這次呼叫，模型也不知道發生了什麼事。',
    },
    {
      id: 'ag03-q-together', prompt: '哪一組請求不應該放在同一輪同時執行？',
      options: ['查週六的課表、查週日的課表', '用課名查編號、用查到的編號報名', '查攜帶物品的規定、查退費的規定', '查課表、查規定'],
      answer: 1, explanation: '報名需要前一個請求的結果。其他三組互相不影響，可以一起查。',
    },
    {
      id: 'ag03-q-strict', prompt: '開了嚴格模式以後，哪一項還是要由你的程式檢查？',
      options: ['`people` 是不是整數', '必填的欄位有沒有出現', '這個使用者能不能取消這筆報名', '工具的名稱有沒有在清單裡'],
      answer: 2, explanation: '嚴格模式只保證參數的格式符合 schema。權限、編號存不存在、現在還有沒有位子，都要查過資料才知道。',
    },
    {
      id: 'ag03-q-empty', prompt: '使用者問週一的陶藝課，工具查不到任何課。應該送回什麼？',
      options: ['正常的結果：沒有找到課程', '標成錯誤的結果', '不送回結果', '隨便給一堂相近的課'],
      answer: 0, explanation: '工具正常執行了，答案就是沒有。標成錯誤，模型會以為工具壞了，可能一直重試。',
    },
    {
      id: 'ag03-q-message', prompt: '哪一個錯誤訊息最能幫模型決定下一步？',
      options: ['`Error 500`', '完整的錯誤堆疊，含資料庫的位址', '「人數要在 1 到 6 之間，你給的是 12」', '「失敗」'],
      answer: 2, explanation: '它說出哪個值錯了、可以填什麼。代碼和「失敗」沒有線索，錯誤堆疊還會洩漏系統的內部資料。',
    },
  ],
  agents: {
    calls: [MODE, ROUNDS, ERRORS],
    exercises: [
      {
        id: 'ag03-p-rounds', kind: 'table', title: '練習一：數一數往返',
        statement: '用「幾輪往返，誰先回來」。先自己想答案，再操作探索器核對。',
        blanks: [
          { id: 'first', label: '「一次問兩件事」，同時執行：第一個回來的是哪個編號', query: { of: 'calls-arrives', explorer: 'ag03-rounds', case: 'both', turn: 1, place: 1 }, answer: 'call_2', options: ['call_1', 'call_2'] },
          { id: 'models', label: '「先比較，再報名」：模型回答幾次', query: { of: 'calls-models', explorer: 'ag03-rounds', case: 'trip' }, answer: 3 },
          { id: 'ran', label: '「先比較，再報名」：執行工具幾次', query: { of: 'calls-ran', explorer: 'ag03-rounds', case: 'trip' }, answer: 4 },
          { id: 'together', label: '「先比較，再報名」，同時執行：共幾秒', query: { of: 'calls-seconds', explorer: 'ag03-rounds', case: 'trip' }, answer: 11 },
          { id: 'single', label: '「先比較，再報名」，一個接一個：共幾秒', query: { of: 'calls-seconds', explorer: 'ag03-rounds', case: 'trip', settings: { together: false } }, answer: 15 },
        ],
        hints: ['模型每回答一次是 2 秒，最後的文字回答也算一次。', '同時執行時，一輪的時間是最慢的那一個。'],
        explanation: '模型回答 3 次，是 6 秒。第一輪同時查三件事，最慢的要 3 秒；第二輪報名 2 秒，合計 11 秒。一個接一個時，第一輪要 3 + 3 + 1 = 7 秒，合計 15 秒。',
        mistakes: [
          { answer: { first: 'call_1', models: '3', ran: '4', together: '11', single: '15' }, why: '先要求的不一定先回來。查規定只要 1 秒。' },
          { answer: { first: 'call_2', models: '2', ran: '4', together: '11', single: '15' }, why: '漏了最後用文字回答的那一次。' },
          { answer: { first: 'call_2', models: '3', ran: '4', together: '15', single: '15' }, why: '同時執行時，不能把三個工具的時間加起來。' },
        ],
      },
      {
        id: 'ag03-p-errors', kind: 'table', title: '練習二：關掉檢查，會怎樣',
        statement: '用「出錯的時候，誰擋下來」。',
        blanks: [
          { id: 'many', label: '「12 個人」，不檢查：有沒有照規定做到', query: { of: 'calls-done', explorer: 'ag03-errors', case: 'many', settings: { check: false } }, answer: '沒有做到', options: ['有做到', '沒有做到'] },
          { id: 'word', label: '「人數寫成文字」，檢查：第一個請求的狀態', query: { of: 'calls-status', explorer: 'ag03-errors', case: 'word', ask: 'in' }, answer: '沒有執行', options: ['完成', '沒有執行', '工具失敗'] },
          { id: 'full', label: '「額滿」，檢查：第一個請求的狀態', query: { of: 'calls-status', explorer: 'ag03-errors', case: 'full', ask: 'in' }, answer: '工具失敗', options: ['完成', '沒有執行', '工具失敗'] },
          { id: 'stop', label: '「額滿」，程式停止：模型回答幾次', query: { of: 'calls-models', explorer: 'ag03-errors', case: 'full', settings: { tell: false } }, answer: 1 },
        ],
        hints: ['「沒有執行」是程式擋下來的，「工具失敗」是執行了才知道不行。', '有沒有做到，要看資料表最後的改變。'],
        explanation: '不檢查時，12 個人真的寫進了報名表，模型還說完成了。人數寫成文字，在執行前就擋下來。額滿的參數完全合格，只有工具查了資料表才知道，所以是工具失敗。程式停止時，模型只回答了一次，沒有機會改報 `c1`。',
        mistakes: [
          { answer: { many: '有做到', word: '沒有執行', full: '工具失敗', stop: '1' }, why: '模型說完成了，但是規定一次最多 6 個人。' },
          { answer: { many: '沒有做到', word: '沒有執行', full: '沒有執行', stop: '1' }, why: 'schema 檢查不知道有沒有額滿，那要查資料表。' },
        ],
      },
      {
        id: 'ag03-p-mode', kind: 'classify', title: '練習三：選一種設定',
        statement: '下面的情況，送出請求時該用哪一種 `tool_choice`？假設你的模型都支援。', categories: MODES,
        items: [
          { id: 'chat', text: '活動中心的客服對話，有時要查課表，有時只是打招呼', answer: 0, why: '要不要查，看使用者說了什麼。' },
          { id: 'label', text: '每則意見都要用 `save_label` 存一個分類，沒有例外', answer: 2, why: '每次都做同一件事，直接指定。' },
          { id: 'first', text: '第一步一定要先查資料，但是查課表還是查規定，由模型判斷', answer: 1, why: '一定要用，但是用哪一個不固定。之後的呼叫要改回由模型決定。' },
          { id: 'sum', text: '資料都查完了，這一次只要寫一段總結，不可以再改任何資料', answer: 3, why: '拿掉工具，就不會多做事。' },
        ],
        hints: ['先問：這一次一定要用工具嗎？', '再問：要用哪一個，事前知道嗎？'],
        explanation: '要不要用看情況，就交給模型。一定要用但是不知道用哪個，就強制用其中一個。每次都是同一個，就指定它。不准動手的時候，就不給工具。',
        mistakes: [
          { answer: { chat: '1', label: '2', first: '1', sum: '3' }, why: '打招呼也被迫用工具，會多花一次往返。' },
          { answer: { chat: '0', label: '2', first: '1', sum: '0' }, why: '只在提示裡說不要改資料，模型還是有可能使用工具。' },
        ],
      },
      {
        id: 'ag03-p-order', kind: 'classify', title: '練習四：能不能一起做',
        statement: '模型想做下面的事。哪些可以放在同一輪？', categories: ORDER,
        items: [
          { id: 'days', text: '查週六的課、查週日的課', answer: 0, why: '兩個都只是查詢，互相不影響。' },
          { id: 'id', text: '用課名查出編號、用編號報名', answer: 1, why: '沒有編號就不能報名。' },
          { id: 'rule', text: '查陶藝課的費用、查退費的規定', answer: 0, why: '兩份資料不相關。' },
          { id: 'pay', text: '扣款、寄出付款成功的通知', answer: 1, why: '扣款可能失敗。先寄出通知，就說了假話。' },
        ],
        hints: ['第二件事需要第一件事的結果嗎？', '第一件事失敗了，第二件事還該做嗎？'],
        explanation: '查詢通常可以一起做。需要前一個結果的，或前一個失敗就不該做的，要分成兩輪。扣款和通知沒有共用參數，但是有先後的關係。',
        mistakes: [
          { answer: { days: '0', id: '1', rule: '0', pay: '0' }, why: '參數沒有關係，不代表順序沒有關係。扣款失敗時就不該通知。' },
          { answer: { days: '1', id: '1', rule: '0', pay: '1' }, why: '查兩天的課互相不影響，分兩輪只是多等一次。' },
        ],
      },
    ],
  },
};
