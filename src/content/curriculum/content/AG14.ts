import type { LessonContent } from '../schema';
import type { GraphData, GraphExplorer, GraphNode } from '@/lib/agent/graph';
import type { WiringData } from '@/lib/agent/wiring';

const code = String.raw;

/**
 * AG14 以圖與狀態機編排 Agent (python-code, standard library only, and agent-explorer: agent-workflow, AE2 `graph`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5,
 * AG14-3). A camp orders T-shirts: read the request, ask for a quote, compare it with the budget, change to a cheaper cloth and ask again, order, send a
 * mail; after three quotes that are still too dear, somebody decides. The lesson shows steps that share a state, what a saved state is good for when the
 * program falls over, and what it is not good for: what a step did in the world is done again, unless the same key comes with it. Pausing for a person
 * is only named here (AG16 does it); several agents are AG15's; the fixed patterns are AG11's; the loop of one agent AG05's and AG06's; graphs as
 * relations between things (nodes, edges, directed, cycles) are D16's.
 *
 * Quotes, budgets, seconds and tokens are the course's own (示意資料): no model, no vendor and no shop was asked, and no program here reaches the network.
 * What each step finds out is the same each time; a real model may answer otherwise the second time. tests/ag14-facts.test.ts holds the prose to the
 * engine (src/lib/agent/graph.ts) and runs every program.
 *
 * Sources, read on 2026-12-21: LangGraph documentation: graph-api (https://docs.langchain.com/oss/python/langgraph/graph-api) (a key without a reducer is overwritten; a reducer
 * merges the update into the value; a limit on the steps of a run, whose number depends on the version, and `GraphRecursionError` when it is passed),
 * checkpointers (https://docs.langchain.com/oss/python/langgraph/checkpointers: a checkpoint at each super-step boundary; durability `exit`, `async`, `sync`; a node that was interrupted starts again from its beginning;
 * nodes after the checkpoint run again on replay, LLM calls and API requests included), use-time-travel (https://docs.langchain.com/oss/python/langgraph/use-time-travel: replay runs the nodes after the checkpoint again;
 * `update_state` does not roll the thread back, it branches and the history stays). Temporal documentation (https://docs.temporal.io/workflows): the Workflow code is
 * run again from the start and the Event History replayed; side effects belong to Activities, whose results are recorded. The number of the default
 * limit is not written in the lesson: it changes between versions.
 */
const node = (n: GraphNode): GraphNode => n;
const NODES: GraphNode[] = [
  node({ id: 'read', label: '讀需求', by: 'model', seconds: 8, tokens: 400, gives: [{ fabric: '純棉', state: '讀完需求' }], next: 'quote' }),
  node({ id: 'quote', label: '請廠商報價', by: 'tool', seconds: 20, tokens: 0, gives: [{ price: 9600, tried: '純棉 9,600' }, { price: 7600, tried: '棉麻 7,600' }, { price: 6400, tried: '再生纖維 6,400' }], next: 'compare' }),
  node({ id: 'compare', label: '比較預算', by: 'code', seconds: 1, tokens: 0, gives: [], next: { field: 'price', upTo: 'budget', yes: 'order', no: 'cheaper', most: 3, over: 'ask' } }),
  node({ id: 'cheaper', label: '換便宜的布料', by: 'model', seconds: 6, tokens: 150, gives: [{ fabric: '棉麻' }, { fabric: '再生纖維' }], next: 'quote' }),
  node({ id: 'order', label: '下訂單', by: 'tool', seconds: 8, tokens: 0, effect: '一張訂單', gives: [{ state: '已下單' }], next: 'mail' }),
  node({ id: 'mail', label: '寄確認信', by: 'tool', seconds: 3, tokens: 0, effect: '一封確認信', gives: [{ state: '已通知' }], next: 'end' }),
  node({ id: 'ask', label: '請負責人決定', by: 'code', seconds: 1, tokens: 0, gives: [{ state: '等負責人決定' }], next: 'end' }),
];
const FIELDS = [{ id: 'budget', label: '預算' }, { id: 'fabric', label: '布料' }, { id: 'price', label: '報價' }, { id: 'tried', label: '報過的價', list: true as const }, { id: 'state', label: '進度' }];
const CASES = [{ id: 'plenty', label: '預算 10,000 元', input: { budget: 10000 } }, { id: 'once', label: '預算 8,000 元', input: { budget: 8000 } }, { id: 'never', label: '預算 5,000 元', input: { budget: 5000 } }];
const GRAPH: GraphData = { request: '營隊要訂 T 恤：讀需求，請廠商報價，價錢在預算內就下訂單、寄確認信；太貴就換便宜的布料再報價，報價三次還是太貴就請負責人決定。', start: 'read', fields: FIELDS, nodes: NODES, cases: CASES };
const WALK: GraphExplorer = {
  ...GRAPH, view: 'graph', id: 'ag14-walk', title: '營隊訂 T 恤：走一遍', case: 'once', settings: { save: 'every', key: false }, switches: [],
  description: '三種預算各走一遍。看每一步寫進狀態的欄位，和比較預算以後為什麼去那裡。',
};
const CRASH: GraphExplorer = {
  ...GRAPH, view: 'graph', id: 'ag14-crash', title: '中途當掉，再恢復', case: 'once', settings: { save: 'every', key: false }, switches: ['crash', 'save', 'key'],
  description: '選一步，讓程式在它做完、還沒存檔的時候當掉。再改成不存檔，或是重做時帶同一把冪等鍵，比較在外面做的事。',
};
const BACK: GraphExplorer = {
  ...GRAPH, view: 'graph', id: 'ag14-back', title: '回到先前的存檔，改一個欄位再走', case: 'once', settings: { save: 'every', key: false }, switches: ['from'],
  changes: [{ id: 'more', label: '預算改成 9,800 元', field: 'budget', value: 9800 }, { id: 'less', label: '預算改成 5,000 元', field: 'budget', value: 5000 }],
  description: '先走完一遍，再回到某一步之後的存檔，改掉預算，從那裡再走一次。看走過的步驟、重做的步驟，和在外面做的事。',
};
/** One pass with nothing too dear, five steps, for the exercise on where to save. */
const SAVING: GraphData = {
  request: '預算夠，一次就過：讀需求、報價、整理尺寸表和訂單草稿、下訂單、寄確認信。',
  start: 'read', fields: [{ id: 'price', label: '報價' }, { id: 'state', label: '進度' }],
  nodes: [
    node({ id: 'read', label: '讀需求', by: 'model', seconds: 120, tokens: 800, gives: [{ state: '讀完需求' }], next: 'quote' }),
    node({ id: 'quote', label: '請廠商報價', by: 'tool', seconds: 90, tokens: 0, gives: [{ price: 9600 }], next: 'draft' }),
    node({ id: 'draft', label: '整理尺寸表和訂單草稿', by: 'model', seconds: 150, tokens: 900, gives: [{ state: '草稿備好' }], next: 'order' }),
    node({ id: 'order', label: '下訂單', by: 'tool', seconds: 10, tokens: 0, effect: '一張訂單', gives: [{ state: '已下單' }], next: 'mail' }),
    node({ id: 'mail', label: '寄確認信', by: 'tool', seconds: 5, tokens: 0, effect: '一封確認信', gives: [{ state: '已通知' }], next: 'end' }),
  ],
  cases: [{ id: 'smooth', label: '預算夠', input: {} }],
};
/** The flow to draw: the same trip, with the cap on the quotes. */
const WIRING: WiringData = {
  start: 'read', nodes: [
    { id: 'read', label: '讀需求', kind: 'work' }, { id: 'quote', label: '請廠商報價', kind: 'work', needs: 'read' }, { id: 'fit', label: '報價在預算內嗎？', kind: 'decide', asks: 'fit', needs: 'quote' },
    { id: 'tries', label: '已經報價三次了嗎？', kind: 'decide', asks: 'tired', after: 3, needs: 'fit' }, { id: 'cheaper', label: '換便宜的布料', kind: 'work', needs: 'tries' },
    { id: 'order', label: '下訂單', kind: 'work', needs: 'fit' }, { id: 'mail', label: '寄確認信', kind: 'work', needs: 'order' },
    { id: 'done', label: '訂好了', kind: 'end', needs: 'mail' }, { id: 'boss', label: '請負責人決定', kind: 'end', needs: 'tries' },
  ],
  cases: [
    { id: 'plenty', label: '預算夠', facts: { fit: true, tired: false }, end: 'done', visits: { read: 1, quote: 1, cheaper: 0 } },
    { id: 'never', label: '三次都太貴', facts: { fit: false, tired: false }, end: 'boss', visits: { read: 1, quote: 3, cheaper: 2 } },
  ],
};

export const AG14: LessonContent = {
  lessonId: 'AG14',
  motivation: '訂一批 T 恤，要讀需求、問報價、比預算、換布料、下訂單、寄信，其中任何一步都可能讓程式當掉。流程畫成圖、每一步之後存下狀態，當掉就能接著做；可是接著做的時候，已經下過的訂單不會自己消失。這一課看怎麼把流程編排好，和怎麼讓重做不出事。',
  sections: [
    {
      id: 'ag14-why', title: '為什麼把流程畫成圖',
      blocks: [
        { type: 'p', text: '前面的 Agent 是一個迴圈（AG05、AG06）：模型想下一步，程式執行，結果放回對話，再問模型一次。好處是彈性大。壞處是下一步每次都由模型決定，你很難事先保證它一定先報價、再下訂單。AG11 把固定的部分拆出來看過；這一課把整個流程畫成一張圖，而且讓程式記得走到哪裡。' },
        { type: 'p', text: '圖有三樣東西：' },
        { type: 'list', items: [
          '節點（node）：一個步驟。可以是一次模型呼叫、一個工具，或一段普通的程式。',
          '邊（edge）：做完以後去哪一個節點。可以固定，也可以看狀態決定，後者叫條件轉移（conditional edge）。',
          '共享狀態（shared state）：所有節點讀寫的同一份資料。節點之間不直接傳結果，而是寫進狀態，下一個節點再從狀態裡讀。',
        ] },
        { type: 'p', text: 'D16 教過節點、邊、有向圖和環，這裡用的是同樣的東西，只是用途不同：D16 的圖描述事物之間的關係，這裡的圖描述一個流程怎麼走。邊有方向，也可以繞回前面的節點，繞回去就是循環。這一課的流程任何時候只停在一個節點上，下一步由狀態決定，所以這樣的圖也叫狀態圖，或狀態機（state machine）。' },
        { type: 'table', head: ['想知道的事', '單一 Agent 迴圈', '圖'], rows: [
          ['下一步誰決定', '模型，每一輪都決定', '邊事先寫好，只有需要判斷的地方才問模型'], ['走到哪裡了', '要從對話紀錄去推', '每一步都有名字，狀態裡有目前的內容'],
          ['繞圈子', '靠輪數上限擋住', '每個循環各有次數上限，和到了上限以後的去處'], ['當掉以後', '通常整個重來', '每步之後存狀態，從最後一個存檔接著做'], ['遇到沒想到的情況', '模型可以臨機應變', '圖上沒有畫的路，就沒有路'],
        ] },
        { type: 'p', text: '這就是圖比較好控制的地方：流程的形狀由你決定，模型只在節點裡做判斷。代價是彈性變小，所以兩種方法各有適合的情況，最後一節再比較。' },
        { type: 'callout', tone: 'warning', title: '圖不是越大越好', text: '圖把流程固定下來，也把彈性拿走了。AG11 的原則在這裡一樣適用：一次呼叫就做得好的事，不要畫成圖。要畫圖，是因為流程長、要分支、可能要重做，或要在中途停下來。' },
      ],
    },
    {
      id: 'ag14-state', title: '營隊訂 T 恤：狀態怎麼流動',
      blocks: [
        { type: 'p', text: '這一課的例子是營隊訂 T 恤。流程是：讀需求，請廠商報價，比較預算；太貴就換便宜的布料再報價；價錢夠了就下訂單，再寄確認信。報價三次還是太貴，就請負責人決定。廠商三次的報價是 9,600、7,600 和 6,400 元，預算有 10,000、8,000 和 5,000 元三種。這些都是課程寫好的示意資料，沒有真的問廠商，頁面也沒有呼叫模型。' },
        { type: 'p', text: '五個欄位組成共享狀態。每個節點只寫它改的欄位：' },
        { type: 'table', head: ['欄位', '怎麼合併', '誰寫'], rows: [
          ['預算', '覆蓋', '一開始就給定'], ['布料', '覆蓋', '讀需求、換便宜的布料'], ['報價', '覆蓋', '請廠商報價'], ['報過的價', '接在清單後面', '請廠商報價'], ['進度', '覆蓋', '讀需求、下訂單、寄確認信、請負責人決定'],
        ] },
        { type: 'example', id: 'ag14-walk' },
        { type: 'p', text: '先看「預算 8,000 元」。第一次報價 9,600 元，超過預算，所以去換布料；第二次報價 7,600 元，在預算內，就下訂單、寄信。一共 8 步，67 秒，550 個 token。預算 10,000 元的那一次，第一次報價就夠，只要 5 步。' },
        { type: 'p', text: '看「報過的價」這一欄：第二次報價以後，它是「純棉 9,600、棉麻 7,600」，第一次的沒有被蓋掉。這一欄是清單，新的值接在後面。其他欄位是新值蓋掉舊值，例如報價最後只剩 7,600。「怎麼把更新併進狀態」的規則，叫合併規則（reducer）。' },
        { type: 'p', text: '下面是最小的圖執行器。節點是函式，收到狀態，只回它要改的欄位；邊是一張表，也可以是一個看狀態決定的函式；執行器一次走一個節點。' },
        { type: 'example', id: 'ag14-e-graph' },
        { type: 'p', text: '執行器用字典的 `update` 併狀態，也就是每個欄位都是新值蓋掉舊值。所以報價節點要自己把舊的清單帶著，再加上新的一筆。節點這樣寫很容易漏，也不能讓兩個節點各給一筆。比較好的做法是把規則放在欄位上，節點只說「我又報了一個價」：' },
        { type: 'example', id: 'ag14-e-reducer' },
        { type: 'p', text: 'LangGraph 的做法一樣：沒有 reducer 的欄位，新的值會覆寫舊的；有 reducer 的欄位，由它把更新和現在的值合起來（查閱日期 2026-12-21）。一個欄位用哪一種規則，是設計圖的時候就要決定的事。報過的價要全部留著，所以接在後面；報價只在乎最新的，覆蓋就好。' },
      ],
    },
    {
      id: 'ag14-edges', title: '條件轉移與循環：要有出口',
      blocks: [
        { type: 'p', text: '「比較預算」這一步沒有改任何欄位，只決定下一步：報價不超過預算，就下訂單；超過，就換便宜的布料，再回去報價。回去報價，就形成一個循環。' },
        { type: 'p', text: '循環一定要有出口。這張圖有兩個：價錢夠了，或報價已經三次。三種預算走完的結果：' },
        { type: 'table', head: ['預算', '步數', '報價幾次', '結局'], rows: [['預算 10,000 元', '5', '1', '下訂單、寄確認信'], ['預算 8,000 元', '8', '2', '下訂單、寄確認信'], ['預算 5,000 元', '10', '3', '請負責人決定']] },
        { type: 'p', text: '預算 5,000 元時，三次報價 9,600、7,600、6,400 都超過，第三次比較以後，不再換布料，而是走到「請負責人決定」。出口不只是停下來，還要有去處，讓人知道接下來找誰。' },
        { type: 'p', text: '如果沒有次數上限呢？範例的最後一段，讓廠商一直只報 9,600 元，又沒有上限：圖永遠繞不出來，只靠執行器的總步數上限 20 才停下來。LangGraph 也有這樣的總步數上限，預設值隨版本不同，超過會丟出 `GraphRecursionError`（查閱日期 2026-12-21）。這道上限是最後一道保險，只能讓程式停下來，不會告訴你該找誰。你自己畫的次數上限，才有明確的去處。AG11 的評估者與優化者也是同樣的道理。' },
        { type: 'callout', tone: 'note', title: '圖也可以停下來等人', text: '流程走到「請負責人決定」就停了，狀態還在。等人回覆以後，可以從這裡接著走。要在哪些步驟設審核點、人可以核准還是修改，是 AG16 的內容。' },
      ],
    },
    {
      id: 'ag14-checkpoint', title: '檢查點：當掉以後從哪裡接著做',
      blocks: [
        { type: 'p', text: '真實的流程可能跑好幾分鐘。中間程式可能被重新啟動，機器也可能斷線。沒有存檔，只能從頭來。每一步之後把狀態存起來，叫檢查點（checkpoint）；有了它，當掉以後讀回最後一個存檔，就能接著做。流程能這樣做，叫持久執行（durable execution）。' },
        { type: 'p', text: 'LangGraph 在每一個 super-step 的邊界建立檢查點（查閱日期 2026-12-21）。super-step 是圖的一輪執行；這一課的圖每一輪只有一個節點，所以一輪就是一步。真正寫進儲存裝置的時間，由 durability 決定：' },
        { type: 'table', head: ['durability', '什麼時候寫', '中途當掉的時候'], rows: [
          ['`exit`', '圖結束的時候（成功、出錯或中斷）', '中途的狀態沒有存，救不回來'], ['`async`', '下一步執行的同時', '有小機率沒寫到'], ['`sync`', '下一步開始以前', '最穩，每一步要多等寫完的時間'],
        ] },
        { type: 'example', id: 'ag14-crash' },
        { type: 'p', text: '預算 8,000 元，選「第 5 步」：第二次報價做完、還沒存檔，程式就當掉。每一步之後都存，所以讀回第 4 步之後的存檔，第二次報價再做一次，共 9 步，比原來多 1 步，多花 20 秒，一共 87 秒。如果改成不存檔，就得從頭來：共 13 步，122 秒，token 也從 550 個變成 1,100 個。' },
        { type: 'p', text: '恢復的時候，被打斷的那一步會從它的開頭再做一次，沒有「做到一半」的存檔。LangGraph 的說明也是這樣：被中斷的節點會從它的開頭重新開始（查閱日期 2026-12-21）。真的框架比這裡細：同一輪裡已經做完的節點，結果會先記下來，恢復時不必再做。這一課的圖每輪只有一個節點，所以不需要這一層。' },
        { type: 'p', text: '存檔本身也要小心。如果直接寫在存檔上，寫到一半當掉，存檔就壞了，反而比沒有更糟。做法是先寫完整的暫存檔，再用「取代」換上去，取代是一個動作，不會換到一半：' },
        { type: 'example', id: 'ag14-e-checkpoint' },
        { type: 'p', text: '每一步都存最安全，可是存檔要花時間，也要地方放。比較實際的問題是：最多存幾次，才能讓重做的時間在你能接受的範圍內？這是練習四。' },
      ],
    },
    {
      id: 'ag14-twice', title: '重做，外面的事就做兩次',
      blocks: [
        { type: 'p', text: '存檔存的是狀態，不是外面的世界。第 7 步「下訂單」做完，廠商已經收到訂單。這時當掉，存檔還停在第 6 步。恢復以後，「下訂單」再做一次，廠商就收到第二張。回到探索器，選「第 7 步」：每一步都存、不帶鍵，訂單 2 張，比該有的多 1 張。選「第 8 步」，換成確認信寄了兩封。' },
        { type: 'p', text: '解法是冪等鍵（idempotency key）：同一件事帶同一把鍵，對方看到這把鍵以前處理過，就不再做一次。把探索器切到「重做時帶同一把鍵」，第 7 步當掉以後，第二次「下訂單」會顯示對方認得這把鍵，訂單剩 1 張。鍵有三個規矩：' },
        { type: 'list', items: [
          '同一件事，同一把鍵：由營隊和步驟決定，例如 `camp-order`。不是每次嘗試才產生一把新的。',
          '鍵在第一次做以前就決定好。重新啟動以後，要還能拿到同一把。',
          '對方的系統要認得鍵。你這邊帶了，對方不處理，就沒有用。',
        ] },
        { type: 'example', id: 'ag14-e-twice' },
        { type: 'p', text: '輸出的第二行是常見的錯誤：每次重做都產生新的鍵，對方看到的是兩個不同的鍵，就收了兩張。' },
        { type: 'p', text: 'Temporal 的 workflow 也是同一個想法：恢復時，把 workflow 的程式從頭再跑一遍，用記下來的事件歷史重播；碰到外面世界的事放在 Activity 裡，Activity 做完的結果會記下來，重播時直接取用（查閱日期 2026-12-21）。不管用哪一個框架，只要重做會碰到有副作用的步驟，就要先想：做兩次會怎樣？' },
      ],
    },
    {
      id: 'ag14-replay', title: '回到先前的存檔，改一個欄位再走',
      blocks: [
        { type: 'p', text: '檢查點不只用來救當掉，也可以拿來試別的做法：回到某個存檔，改一個欄位，從那裡再走一次。這叫重播（replay）；改了欄位再走，也叫分支（fork）。LangGraph 的說明是：重播時，檢查點之前的節點不會再做，檢查點之後的節點會再執行一次，包括模型呼叫和 API 請求。更新狀態不會把原來的執行倒回去，而是從那個點長出一條新的分支，原來的歷史還在（查閱日期 2026-12-21）。' },
        { type: 'example', id: 'ag14-back' },
        { type: 'p', text: '預算 8,000 元走完一遍以後，回到「第 2 步之後」（第一次報價 9,600 元做完），把預算改成 9,800 元。比較預算時，9,600 元已經在預算內，所以不換布料，直接下訂單、寄信。新的這一段重做了 3 步，布料還是純棉，報過的價只有一筆。' },
        { type: 'p', text: '改成 5,000 元就不一樣：三次報價都超過，走到「請負責人決定」。可是看「在外面做的事」：第一次走完的時候，訂單和確認信已經送出去了，它們還在。新的分支說要請人決定，外面卻已經有一張訂單。' },
        { type: 'p', text: '再看另一個陷阱：回到「第 6 步之後」，也就是比較預算已經做完的存檔，這時不管預算改成多少，都會直接下訂單，因為比較已經做過了。想改變比較的結果，要回到比較以前的存檔。' },
        { type: 'callout', tone: 'warning', title: '回到存檔不是復原', text: '回到先前的存檔，只是讓程式的狀態回去，外面做過的事不會收回。原本的訂單和確認信還在，重播時還會再送一次。想試別的做法，要先確定重播的範圍不會碰到有副作用的步驟，或是帶上同一把冪等鍵。' },
      ],
    },
    {
      id: 'ag14-choose', title: '什麼時候用圖，什麼時候不用',
      blocks: [
        { type: 'table', head: ['情況', '比較合適'], rows: [
          ['步驟大致固定，有幾個分支，一次呼叫做不完', '圖，或 AG11 的固定模式'], ['要在中途停下來等人，或要在當掉以後接著做', '圖加檢查點'],
          ['要記錄走過哪些步驟，事後說明為什麼', '圖'], ['每次要做什麼，事先寫不出來', '單一 Agent 迴圈，加上輪數上限'], ['一次呼叫就夠', '一次呼叫，不用圖'],
        ] },
        { type: 'p', text: '兩者也可以合起來：圖的某個節點裡面跑一個小的 Agent 迴圈，讓模型自己選工具；外面用圖管次序、上限和存檔。AG15 會談多個 Agent 之間的交接。SA12 比較過架構風格的取捨，原則一樣：先問你最在乎什麼，是彈性、可控制，還是出錯以後能不能接著做。' },
        { type: 'p', text: '畫完一張圖，用這四個問題檢查：' },
        { type: 'list', ordered: true, items: [
          '每個循環有沒有次數上限，到了上限以後去哪裡？',
          '每個欄位用哪一種合併規則？新值要蓋掉，還是接在後面？',
          '哪些步驟會在外面做事？它們做兩次會怎樣，有沒有帶鍵？',
          '存檔放在哪幾步之後？最壞的情況下，要重做多久？',
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ag14-e-graph', title: '最小的圖執行器', description: '節點是函式，邊是表或函式。三種預算各走一遍，最後一段拿掉次數上限，看執行器的總步數上限怎麼擋住。報價是課程寫好的示意資料。', code: { Python: code`BUDGETS = {'預算夠': 10000, '換一次': 8000, '三次都太貴': 5000}
QUOTES = [9600, 7600, 6400]                      # 廠商三次的報價（示意資料）
FABRICS = ['純棉', '棉麻', '再生纖維']

def read(state):
    return {'fabric': FABRICS[0]}

def quote(state):
    n = len(state['tried'])                      # 已經報過幾次
    return {'price': QUOTES[n], 'tried': state['tried'] + [f"{state['fabric']} {QUOTES[n]}"]}

def compare(state):
    return {}                                    # 只看狀態，不改任何欄位

def cheaper(state):
    return {'fabric': FABRICS[len(state['tried'])]}

def order(state):
    return {'state': '已下單'}

def mail(state):
    return {'state': '已通知'}

def ask(state):
    return {'state': '等負責人決定'}

def after_compare(state):
    if state['price'] <= state['budget']:
        return 'order'
    return 'ask' if len(state['tried']) >= 3 else 'cheaper'

NODES = {'read': read, 'quote': quote, 'compare': compare, 'cheaper': cheaper, 'order': order, 'mail': mail, 'ask': ask}
EDGES = {'read': 'quote', 'quote': 'compare', 'compare': after_compare, 'cheaper': 'quote', 'order': 'mail', 'mail': 'end', 'ask': 'end'}

def run(nodes, edges, state, start='read', limit=20):
    """一次走一個節點：做完把更新併進狀態，再問邊下一步去哪裡。"""
    at, path = start, []
    while at != 'end':
        if len(path) >= limit:
            raise RuntimeError(f'超過 {limit} 步，停下來')
        path.append(at)
        state = dict(state)
        state.update(nodes[at](state))           # 節點只回它改的欄位，新值蓋掉舊值
        edge = edges[at]
        at = edge(state) if callable(edge) else edge
    return state, path

for name, budget in BUDGETS.items():
    state, path = run(NODES, EDGES, {'budget': budget, 'tried': []})
    print(f"{name}：{' '.join(path)}")
    print(f"  {state['state']}，報過 {len(state['tried'])} 次，最後的報價 {state['price']}")

# 廠商一直只報 9,600，而太貴就換，沒有次數上限：永遠停不下來
STUCK = {**NODES, 'quote': lambda state: {'price': 9600}, 'cheaper': lambda state: {}}
NO_CAP = {**EDGES, 'compare': lambda state: 'order' if state['price'] <= state['budget'] else 'cheaper'}
try:
    run(STUCK, NO_CAP, {'budget': 5000, 'tried': []})
except RuntimeError as error:
    print('沒有上限：', error)` }, output: "預算夠：read quote compare order mail\n  已通知，報過 1 次，最後的報價 9600\n換一次：read quote compare cheaper quote compare order mail\n  已通知，報過 2 次，最後的報價 7600\n三次都太貴：read quote compare cheaper quote compare cheaper quote compare ask\n  等負責人決定，報過 3 次，最後的報價 6400\n沒有上限： 超過 20 步，停下來\n" },
    { id: 'ag14-e-reducer', title: '欄位的合併規則', description: '同樣兩個節點的更新，沒有規則和有規則各併一次。規則是一個接收「現在的值」和「新的值」的函式。', code: { Python: code`def add(old, new):
    return old + new                              # 清單接在後面，數字加起來

def biggest(old, new):
    return max(old, new)

def merge(state, update, reducers):
    """有合併規則的欄位照規則併；沒有的，新值直接蓋掉舊值。"""
    out = dict(state)
    for key, value in update.items():
        if key in reducers and key in state:
            out[key] = reducers[key](state[key], value)
        else:
            out[key] = value
    return out

# 兩個節點先後給的更新（示意資料）
UPDATES = [
    {'price': 9600, 'tried': ['純棉 9600'], 'tokens': 400},
    {'price': 7600, 'tried': ['棉麻 7600'], 'tokens': 150},
]

def fold(reducers, updates):
    state = {}
    for update in updates:
        state = merge(state, update, reducers)
    return state

print('沒有合併規則 →', fold({}, UPDATES))
print('tried 和 tokens 有規則 →', fold({'tried': add, 'tokens': add}, UPDATES))
# 規則由設計圖的人決定：這裡 highest 只留報過的最高價
print('highest 用 max →', fold({'highest': biggest}, [{'highest': 9600}, {'highest': 7600}, {'highest': 8800}]))` }, output: "沒有合併規則 → {'price': 7600, 'tried': ['棉麻 7600'], 'tokens': 150}\ntried 和 tokens 有規則 → {'price': 7600, 'tried': ['純棉 9600', '棉麻 7600'], 'tokens': 550}\nhighest 用 max → {'highest': 9600}\n" },
    { id: 'ag14-e-checkpoint', title: '用暫存檔和取代寫入存檔', description: '用標準函式庫的暫時資料夾，不會留下檔案。先寫暫存檔再取代；暫存檔寫到一半當掉，存檔還是完整的。對照直接覆寫。', code: { Python: code`import json
import os
import tempfile

def save(path, record):
    """先寫完整的暫存檔，再一次換上去：任何時刻，path 不是舊的完整檔，就是新的完整檔。"""
    temp = path + '.tmp'
    with open(temp, 'w', encoding='utf-8') as file:
        json.dump(record, file, ensure_ascii=False)
        file.flush()
        os.fsync(file.fileno())                  # 確定內容真的寫到磁碟
    os.replace(temp, path)                       # 取代是一個動作，不會換到一半

def load(path):
    if not os.path.exists(path):
        return {'done': 0, 'state': {}}          # 沒有存檔：從頭開始
    with open(path, encoding='utf-8') as file:
        return json.load(file)

with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, 'checkpoint.json')
    print('沒有存檔 →', load(path))
    save(path, {'done': 2, 'state': {'price': 9600}})
    print('存了兩步 →', load(path))

    # 第三步存檔時當掉：暫存檔只寫了一半，還沒有取代
    with open(path + '.tmp', 'w', encoding='utf-8') as file:
        file.write('{"done": 3, "sta')
    print('當掉以後 →', load(path))

    # 直接寫在存檔上的話，同樣寫到一半當掉
    with open(path, 'w', encoding='utf-8') as file:
        file.write('{"done": 3, "sta')
    try:
        load(path)
    except json.JSONDecodeError:
        print('直接覆寫 → 存檔讀不回來')` }, output: "沒有存檔 → {'done': 0, 'state': {}}\n存了兩步 → {'done': 2, 'state': {'price': 9600}}\n當掉以後 → {'done': 2, 'state': {'price': 9600}}\n直接覆寫 → 存檔讀不回來\n" },
    { id: 'ag14-e-twice', title: '當掉以後，訂了兩次，或只訂一次', description: '同一段流程在「下訂單」做完、還沒存檔時當掉，再恢復。廠商的系統是程式裡的一個物件，沒有連到任何地方。比較不帶鍵、每次換鍵、同一把鍵。', code: { Python: code`STEPS = ['quote', 'order', 'mail']

class Crash(Exception):
    pass

class Shop:
    """廠商的系統：每收到一張訂單就記一筆。有帶鍵的，同一把鍵只收一次。"""
    def __init__(self):
        self.orders, self.mails, self.keys = [], [], set()

    def do(self, what, key=None):
        if key is not None and (what, key) in self.keys:
            return '對方認得這把鍵，沒有再做'
        self.keys.add((what, key))
        (self.orders if what == 'order' else self.mails).append(key)
        return '做了'

def key_for(step, how, attempt):
    if how == 'fixed':
        return 'camp-' + step                    # 同一件事，永遠同一把
    if how == 'new':
        return f'camp-{attempt}-' + step         # 每次重做都不一樣，等於沒有
    return None

def run(shop, saved, use_key, crash_after=None, attempt=1):
    """從存檔的下一步開始做。每步做完才存檔；crash_after 那一步做完、還沒存檔就當掉。"""
    for number in range(saved['done'], len(STEPS)):
        step = STEPS[number]
        if step != 'quote':
            shop.do(step, key_for(step, use_key, attempt))
        if step == crash_after:
            raise Crash(step)
        saved['done'] = number + 1               # 存檔（這裡用字典代替檔案）

def story(use_key):
    shop, saved = Shop(), {'done': 0}
    try:
        run(shop, saved, use_key, crash_after='order')
    except Crash:
        pass                                     # 程式重新啟動，讀回存檔，再跑一次
    run(shop, saved, use_key, attempt=2)
    return f"訂單 {len(shop.orders)} 張，確認信 {len(shop.mails)} 封"

print('不帶鍵：', story(None))
print('每次重做都換新的鍵：', story('new'))
print('同一把鍵：', story('fixed'))` }, output: "不帶鍵： 訂單 2 張，確認信 1 封\n每次重做都換新的鍵： 訂單 2 張，確認信 1 封\n同一把鍵： 訂單 1 張，確認信 1 封\n" },
  ],
  exercises: [
    {
      id: 'ag14-x-reduce', title: "寫欄位的合併規則",
      statement: "圖的狀態從空的開始。每個節點給一個更新（一個 JSON 物件），要依合併規則併進狀態。規則有四種：`replace` 新值蓋掉舊值；`append` 狀態裡是清單，新值（不管是什麼）整個當成一個元素接在後面；`sum` 加起來；`max` 留較大的。沒有寫規則的欄位用 `replace`。欄位第一次出現時，`append` 變成只有這一個元素的清單，其他規則直接放進去。印出最後的狀態。",
      inputFormat: "第一行是 JSON 物件，欄位名稱對到規則。之後每一行是一個更新（JSON 物件），可能有空白行，要跳過。規則名稱一定是上面四種之一。",
      outputFormat: "最後的狀態，用 `json.dumps(state, ensure_ascii=False, sort_keys=True)` 印成一行。`sum` 和 `max` 的新值如果不是數字（`true` 和 `false` 不算數字），印 `error 欄位名稱` 就結束，不印狀態。",
      constraints: ["數字都是整數", "更新最多 100 行", "`sum` 和 `max` 的值，第一次出現時也要檢查是不是數字"],
      samples: [
        { kind: 'normal', input: "{\"tried\": \"append\", \"tokens\": \"sum\", \"highest\": \"max\"}\n{\"price\": 9600, \"tried\": \"純棉 9,600\", \"tokens\": 400, \"highest\": 9600}\n{\"price\": 7600, \"tried\": \"棉麻 7,600\", \"tokens\": 150, \"highest\": 7600}\n", output: "{\"highest\": 9600, \"price\": 7600, \"tokens\": 550, \"tried\": [\"純棉 9,600\", \"棉麻 7,600\"]}\n", note: "`price` 沒有規則，被後一次蓋掉；`tried` 兩筆都在" },
      ],
      tests: [
        { kind: 'normal', input: "{\"tried\": \"append\", \"tokens\": \"sum\"}\n{\"tried\": \"a\", \"tokens\": 5}\n{\"tried\": \"b\", \"state\": \"x\"}\n{\"tokens\": 7, \"state\": \"y\"}\n", output: "{\"state\": \"y\", \"tokens\": 12, \"tried\": [\"a\", \"b\"]}\n", note: "`tokens` 加起來是 12；`state` 只留 `y`" },
        { kind: 'edge', input: "{\"tried\": \"append\"}\n", output: "{}\n", note: "沒有任何更新，狀態是空的" },
        { kind: 'edge', input: "{\"tried\": \"append\"}\n{\"tried\": [\"a\", \"b\"], \"price\": 1}\n\n{\"tried\": \"c\", \"price\": 2}\n", output: "{\"price\": 2, \"tried\": [[\"a\", \"b\"], \"c\"]}\n", note: "清單也是一個元素；空白行要跳過" },
        { kind: 'edge', input: "{\"score\": \"max\", \"total\": \"sum\"}\n{\"score\": -3, \"total\": 0}\n{\"score\": -5, \"total\": 0}\n", output: "{\"score\": -3, \"total\": 0}\n", note: "負數和 0 也是數字；`max` 留 -3" },
        { kind: 'error', input: "{\"tokens\": \"sum\"}\n{\"tokens\": 100}\n{\"tokens\": \"150\"}\n{\"tokens\": 50}\n", output: "error tokens\n", note: "文字不是數字，印出錯誤就結束" },
        { kind: 'error', input: "{\"highest\": \"max\"}\n{\"highest\": true}\n", output: "error highest\n", note: "`true` 不算數字，第一次出現也要檢查" },
      ],
      hints: ["`isinstance(value, (int, float))` 對 `True` 也是真的，要另外排除 `bool`。", "先檢查，通過了再改狀態。", "用 `sys.exit()` 可以在中途結束程式。"],
      solution: { Python: code`import json
import sys

rules = json.loads(sys.stdin.readline())
state = {}

def number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)

def merge(key, value):
    rule = rules.get(key, 'replace')
    if rule in ('sum', 'max') and not number(value):
        return False
    if key not in state or rule == 'replace':
        state[key] = [value] if rule == 'append' else value
    elif rule == 'append':
        state[key].append(value)
    elif rule == 'sum':
        state[key] += value
    else:
        state[key] = max(state[key], value)
    return True

for line in sys.stdin:
    if not line.strip():
        continue
    for key, value in json.loads(line).items():
        if not merge(key, value):
            print(f'error {key}')
            sys.exit()
print(json.dumps(state, ensure_ascii=False, sort_keys=True))` },
      judge: 'none',
    },
    {
      id: 'ag14-x-resume', title: "算重做了幾步",
      statement: "一個流程由幾個步驟依序執行。每個步驟做完，如果它在「存檔清單」裡，就存一次檔。程式可能在某一步做完、還沒存檔的時候當掉，重新啟動後從最後一個存檔的下一步接著做；沒有存檔，就從第 1 步。這個流程最多只當掉一次。有些步驟會在外面做事（例如下訂單）；帶冪等鍵的話，同一個步驟第二次做，外面不會再多做一次。算出一共執行了幾次步驟，以及每個會在外面做事的步驟，在外面做了幾次。",
      inputFormat: "共五行。第 1 行：步驟的名稱，用空白分開，依序執行。第 2 行：會在外面做事的步驟，用空白分開；沒有就寫 `-`。第 3 行：做完要存檔的步驟；沒有就寫 `-`。第 4 行：`key` 表示有帶冪等鍵，`nokey` 表示沒有。第 5 行：當掉的位置，從 1 算起，是「第幾步做完、還沒存檔的時候當掉」；0 表示不會當掉。",
      outputFormat: "第一行印 `ran` 加上步驟一共執行的次數（重做的也算）。之後每個會在外面做事的步驟一行，依第 2 行的順序，印步驟名稱和它在外面做的次數。當掉的位置如果不在 0 到步驟總數之間，只印 `error crash`。",
      constraints: ["步驟名稱不重複", "步驟最多 20 個", "當掉發生在那一步做完以後、存檔以前，所以那一步即使在存檔清單裡，這一次也沒有存"],
      samples: [
        { kind: 'normal', input: "read quote draft order mail\norder mail\nread quote\nkey\n4\n", output: "ran 7\norder 1\nmail 1\n", note: "第 4 步當掉，讀回第 2 步之後的存檔，做第 3、4、5 步，共 7 次。有鍵，外面都只做一次" },
      ],
      tests: [
        { kind: 'normal', input: "read quote draft order mail\norder mail\nread quote\nnokey\n4\n", output: "ran 7\norder 2\nmail 1\n", note: "同樣的流程，沒有鍵，「order」在外面做了兩次" },
        { kind: 'edge', input: "read quote\n-\n-\nkey\n0\n", output: "ran 2\n", note: "不會當掉，也沒有在外面做事的步驟" },
        { kind: 'edge', input: "read quote draft order mail\norder mail\n-\nnokey\n5\n", output: "ran 10\norder 2\nmail 2\n", note: "沒有存檔，當掉以後從頭來，每個步驟都再做一次" },
        { kind: 'edge', input: "a b c\nb\na\nnokey\n1\n", output: "ran 4\nb 1\n", note: "第 1 步在存檔清單裡，可是它當掉的這一次沒有存成，所以從頭來" },
        { kind: 'error', input: "a b c\n-\n-\nkey\n4\n", output: "error crash\n", note: "只有三步，沒有第 4 步" },
        { kind: 'error', input: "a b c\n-\n-\nkey\n-1\n", output: "error crash\n", note: "當掉的位置不能是負數" },
      ],
      hints: ["當掉以後，用「最後一次存檔」記住從哪一步接著做。", "當掉的那一步，這一次不會存檔。", "外面做事的次數：有鍵而且已經做過，就不再加。"],
      solution: { Python: code`import sys

steps = input().split()
effects = input().split()
saved = input().split()
use_key = input().strip() == 'key'
crash = int(input())
if effects == ['-']:
    effects = []
if saved == ['-']:
    saved = []
if not 0 <= crash <= len(steps):
    print('error crash')
    sys.exit()

times = {step: 0 for step in effects}
ran, at, checkpoint = 0, 0, 0
while at < len(steps):
    step = steps[at]
    ran += 1
    if step in times and not (use_key and times[step] > 0):
        times[step] += 1
    at += 1
    if at == crash:
        crash = 0
        at = checkpoint
        continue
    if step in saved:
        checkpoint = at
print('ran', ran)
for step in effects:
    print(step, times[step])` },
      judge: 'none',
    },
  ],
  quiz: [
    { id: 'ag14-q-merge', prompt: '兩個節點先後各給一次 `tried`。`tried` 沒有合併規則，最後狀態裡的 `tried` 是什麼？', code: { language: 'Python', text: "state = {}\nfor update in [{'tried': ['純棉 9600']}, {'tried': ['棉麻 7600']}]:\n    state.update(update)" },
      options: ['兩次給的都在，照先後順序排在同一個清單裡', '只剩後一次給的 `[\'棉麻 7600\']`', '程式出錯，因為有兩個節點在寫同一個欄位', '只剩前一次給的 `[\'純棉 9600\']`，後面的被擋掉'],
      answer: 1, explanation: '沒有合併規則，新值直接蓋掉舊值。想兩筆都留，要在這個欄位上設「接在後面」的規則。' },
    { id: 'ag14-q-cap', prompt: '「太貴就換布料再報價」是一個循環。哪一個設計最能避免它永遠繞下去？', options: ['希望廠商總有一天報出夠低的價，所以讓它一直問下去，不設任何限制', '把「換便宜的布料」那個節點整個刪掉，這樣流程就不會再繞回報價', '每一輪都把狀態清空，讓程式不記得自己已經問過幾次價錢', '記下報價次數，第三次還太貴就走向「請負責人決定」'],
      answer: 3, explanation: '循環要有次數上限，到了上限還要有去處。清空狀態只會讓它忘記問過幾次，更停不下來。' },
    { id: 'ag14-q-durability', prompt: '你要讓每一步做完，都先寫進儲存裝置，下一步才開始。LangGraph 的 durability 該選哪一個？', options: ['`exit`', '`async`', '`sync`', '把檢查點關掉，不用設任何值'],
      answer: 2, explanation: '`sync` 在下一步開始以前先寫好，最穩，但每步要等。`async` 和下一步同時寫，當掉時有小機率沒寫到；`exit` 到結束才寫，中途當掉就救不回來。' },
    { id: 'ag14-q-twice', prompt: '「下訂單」做完、還沒存檔，程式當掉。恢復以後，這一步沒有帶冪等鍵。廠商那邊會怎樣？', options: ['可能收到兩張訂單，因為這一步會再做一次', '一定只有一張，因為存檔已經記得下過訂單，不會再做', '確認信不會寄，因為流程恢復以後要從頭開始走一遍', '廠商的系統會自己發現兩張訂單重複，所以不必做任何事'],
      answer: 0, explanation: '存檔還停在「下訂單」之前，所以這一步重做。沒有鍵，廠商看不出是同一張，就會收到第二張。' },
    { id: 'ag14-q-key', prompt: '哪一種冪等鍵能擋住重複的訂單？', options: ['每次嘗試時，由程式新產生的一個隨機編號，永遠不重複', '當時的時間，精確到毫秒，所以每一張訂單都不一樣', '由營隊和步驟決定、每次都一樣的 `camp-order`', '現在是第幾次嘗試，第一次用 1，第二次用 2，以此類推'],
      answer: 2, explanation: '鍵要讓「同一件事」永遠是同一把。隨機編號、時間和嘗試次數每次重做都不同，對方只會當成新的訂單。' },
    { id: 'ag14-q-replay', prompt: '回到「報價之後」的存檔，改掉預算，再重播。依 LangGraph 的說明，存檔之後的節點會怎樣？', options: ['再執行一次，模型呼叫和 API 請求也會再做', '直接用上次留下的結果，不再呼叫模型或任何 API', '先把外面已經做過的事收回，再把這些節點執行一遍', '只重播工具的部分，模型的部分直接用存檔裡的結果'],
      answer: 0, explanation: '重播會把檢查點之後的節點再執行，外面做過的事也不會收回。所以重播有副作用的步驟，要先想好會不會做兩次。' },
    { id: 'ag14-q-choose', prompt: '哪一種工作最適合用單一 Agent 迴圈，而不是畫成圖？', options: ['固定六個步驟，順序不能變，也不能少做任何一步', '要在寄出以前停下來，等主管看過以後再接著走', '要記下每一步，之後向客戶說明整個處理的過程', '每次的需求都不同，事先寫不出會要哪些步驟'],
      answer: 3, explanation: '圖要事先畫好路。每次要做的事都不同，路畫不出來，就交給迴圈讓模型決定，並加上輪數上限。其他三項都是圖的長處。' },
    { id: 'ag14-q-temporal', prompt: 'Temporal 的 workflow 在當掉以後恢復，大致怎麼做？', options: ['把當時整個記憶體的內容原封不動還原，再從當掉的那一行接著往下跑', '從頭重跑 workflow 的程式，照記下的事件歷史重播，做過的 Activity 直接取用結果', '只重跑最後一個 Activity，前面的步驟一律不管它，也不看歷史', '把整個流程當成沒發生過，連歷史也清掉，再從第一步重新開始'],
      answer: 1, explanation: 'Temporal 不還原記憶體，而是重跑程式、重播歷史。外面世界的事放在 Activity，結果記下來，重播時不再做。想法和檢查點相同。' },
  ],
  agents: {
    flows: [WALK, CRASH, BACK],
    exercises: [
      {
        id: 'ag14-p-walk', kind: 'table', title: '練習一：照圖走一遍',
        statement: '用「營隊訂 T 恤：走一遍」。先自己想，再看探索器。',
        blanks: [
          { id: 'steps', label: '預算 8,000 元：一共走幾步', query: { of: 'graph-steps', explorer: 'ag14-walk', case: 'once' }, answer: 8 },
          { id: 'price', label: '預算 8,000 元：第 3 步（比較預算）做完，狀態裡的報價是多少', query: { of: 'graph-value', explorer: 'ag14-walk', case: 'once', field: 'price', step: 3 }, answer: 9600 },
          { id: 'tried', label: '預算 8,000 元：走完以後，報過的價是', query: { of: 'graph-value', explorer: 'ag14-walk', case: 'once', field: 'tried' }, answer: '純棉 9,600、棉麻 7,600', options: ['純棉 9,600', '棉麻 7,600', '純棉 9,600、棉麻 7,600', '純棉 9,600、棉麻 7,600、再生纖維 6,400'] },
          { id: 'quotes', label: '預算 5,000 元：請廠商報價幾次', query: { of: 'graph-times', explorer: 'ag14-walk', case: 'never', node: 'quote' }, answer: 3 },
          { id: 'end', label: '預算 5,000 元：最後一步是', query: { of: 'graph-end', explorer: 'ag14-walk', case: 'never' }, answer: '請負責人決定', options: ['比較預算', '下訂單', '寄確認信', '請負責人決定'] },
          { id: 'seconds', label: '預算 10,000 元：一共花幾秒', query: { of: 'graph-seconds', explorer: 'ag14-walk', case: 'plenty' }, answer: 40 },
        ],
        hints: ['每次報價之後都有一步比較預算，也要算進步數。', '「報過的價」是清單，新的接在後面，舊的還在。', '預算 5,000 元時，第三次比較以後不再換布料。'],
        explanation: '預算 8,000 元：讀需求、報價、比較、換布料、報價、比較、下訂單、寄信，共 8 步。第 3 步做完時，只報過一次價，是 9,600 元。報價欄位被蓋掉，但「報過的價」是清單，兩筆都在。預算 5,000 元要報價 3 次，第三次比較以後走到「請負責人決定」。預算 10,000 元共 5 步，40 秒。',
        mistakes: [
          { answer: { steps: '6', price: '9600', tried: '純棉 9,600、棉麻 7,600', quotes: '3', end: '請負責人決定', seconds: '40' }, why: '少算了比較預算的兩步。每次報價之後都有一步比較。' },
          { answer: { steps: '8', price: '7600', tried: '純棉 9,600、棉麻 7,600', quotes: '3', end: '請負責人決定', seconds: '40' }, why: '第 3 步還沒有第二次報價，狀態裡的報價是第一次的 9,600 元。' },
          { answer: { steps: '8', price: '9600', tried: '棉麻 7,600', quotes: '2', end: '寄確認信', seconds: '40' }, why: '「報過的價」是清單，新的接在後面，不會蓋掉舊的。三次都太貴時，也不會下訂單。' },
        ],
      },
      {
        id: 'ag14-p-crash', kind: 'table', title: '練習二：當掉，和回到存檔',
        statement: '用「中途當掉，再恢復」和「回到先前的存檔，改一個欄位再走」。除非題目另外說明，都是預算 8,000 元、每一步之後都存、不帶冪等鍵。',
        blanks: [
          { id: 'order', label: '第 7 步「下訂單」做完當掉：訂單比該有的多幾張', query: { of: 'graph-doubled', explorer: 'ag14-crash', case: 'once', settings: { crash: 7 } }, answer: 1 },
          { id: 'key', label: '同樣第 7 步當掉，但重做時帶同一把鍵：多幾張', query: { of: 'graph-doubled', explorer: 'ag14-crash', case: 'once', settings: { crash: 7, key: true } }, answer: 0 },
          { id: 'seconds', label: '第 5 步（第二次報價）做完當掉：全部一共花幾秒', query: { of: 'graph-seconds', explorer: 'ag14-crash', case: 'once', settings: { crash: 5 } }, answer: 87 },
          { id: 'none', label: '第 5 步當掉，而且完全沒有存檔：一共走幾步', query: { of: 'graph-steps', explorer: 'ag14-crash', case: 'once', settings: { crash: 5, save: 'none' } }, answer: 13 },
          { id: 'both', label: '完全沒有存檔，第 8 步當掉：外面多做了幾件事', query: { of: 'graph-doubled', explorer: 'ag14-crash', case: 'once', settings: { crash: 8, save: 'none' } }, answer: 2 },
          { id: 'back', label: '回到第 2 步之後，預算改成 9,800 元：最後的報價是', query: { of: 'graph-value', explorer: 'ag14-back', case: 'once', field: 'price', settings: { from: 2, change: 'more' } }, answer: 9600 },
          { id: 'six', label: '回到第 6 步之後（比較預算做完），不改任何欄位：外面多做了幾件事', query: { of: 'graph-doubled', explorer: 'ag14-back', case: 'once', settings: { from: 6 } }, answer: 2 },
        ],
        hints: ['當掉的那一步做完了、還沒存檔，恢復以後會再做一次。', '有鍵的話，對方認得，不會再做一次。', '回到存檔，後面的步驟全部再做一次。'],
        explanation: '第 7 步是「下訂單」，做完才當掉，重做就多一張；帶同一把鍵，對方認得，沒有多。第 5 步當掉，重做第二次報價的 20 秒，67 加 20 是 87 秒。完全沒有存檔，要從頭走：8 步加上重做的 5 步，共 13 步。第 8 步當掉而且沒存檔，訂單和確認信都再做一次，多 2 件。回到第 2 步之後改成 9,800 元，9,600 元的報價就在預算內。回到第 6 步之後，下訂單和寄信再做一次，外面多了 2 件事。',
        mistakes: [
          { answer: { order: '0', key: '0', seconds: '87', none: '13', both: '2', back: '9600', six: '2' }, why: '「下訂單」做完才當掉，存檔停在第 6 步，這一步會再做一次，多一張訂單。' },
          { answer: { order: '1', key: '1', seconds: '87', none: '13', both: '2', back: '9600', six: '2' }, why: '帶了同一把鍵，對方認得，就不會再做一次。' },
          { answer: { order: '1', key: '0', seconds: '67', none: '8', both: '2', back: '7600', six: '0' }, why: '重做要多花時間，也多走一步。回到存檔再走，後面的步驟會再做一次，不是原來的結果。' },
        ],
      },
      {
        id: 'ag14-p-draw', kind: 'design', title: '練習三：接好訂 T 恤的流程',
        statement: '把訂 T 恤的流程接起來：讀需求，報價，比較預算。夠了就下訂單、寄確認信，然後結束。太貴就看是不是已經報價三次：還沒有，就換便宜的布料，再回去報價；已經三次，就請負責人決定。替每一個出口選下一步。',
        task: { of: 'wiring', data: WIRING }, answer: { read: 'quote', quote: 'fit', 'fit.yes': 'order', 'fit.no': 'tries', 'tries.yes': 'boss', 'tries.no': 'cheaper', cheaper: 'quote', order: 'mail', mail: 'done' },
        hints: ['先在紙上畫方框和菱形，再填答案。', '換了布料，要讓廠商再報價，比較的才是新的價錢。', '需求只要讀一次，已經做過的步驟不要重做。', '每個出口都要有去處，循環要有出口。'],
        explanation: '報價之後先比預算。夠了就下訂單、寄信。不夠，再問是不是已經報價三次：是，請負責人決定；不是，換布料，回到報價。「回到報價」這一條線讓報價次數會增加，第三次一定走到出口。',
        mistakes: [
          { answer: { read: 'quote', quote: 'fit', 'fit.yes': 'order', 'fit.no': 'cheaper', 'tries.yes': 'boss', 'tries.no': 'cheaper', cheaper: 'quote', order: 'mail', mail: 'done' }, why: '太貴就直接換布料，沒有數次數，三次都太貴時會一直繞下去。' },
          { answer: { read: 'quote', quote: 'fit', 'fit.yes': 'order', 'fit.no': 'tries', 'tries.yes': 'boss', 'tries.no': 'quote', cheaper: 'quote', order: 'mail', mail: 'done' }, why: '沒有換布料就再報價，廠商會報同樣的價。' },
          { answer: { read: 'quote', quote: 'fit', 'fit.yes': 'order', 'fit.no': 'tries', 'tries.yes': 'done', 'tries.no': 'cheaper', cheaper: 'quote', order: 'mail', mail: 'done' }, why: '三次都太貴，卻當成訂好了，沒有請負責人決定。' },
          { answer: { read: 'quote', quote: 'fit', 'fit.yes': 'order', 'fit.no': 'tries', 'tries.yes': 'boss', 'tries.no': 'cheaper', cheaper: 'fit', order: 'mail', mail: 'done' }, why: '換了布料沒有重新報價，比較的還是舊的價錢，報價次數也沒有增加。' },
        ],
      },
      {
        id: 'ag14-p-save', kind: 'design', title: '練習四：在哪裡存檔',
        statement: '預算夠的那一趟有五步：讀需求 120 秒、請廠商報價 90 秒、整理尺寸表和訂單草稿 150 秒、下訂單 10 秒、寄確認信 5 秒。決定每一步之後要不要存檔，以及下訂單和寄確認信要不要帶冪等鍵。條件：最多存 2 次；不管在哪一步當掉，最多重做 170 秒；下訂單和寄確認信都不能做兩次。',
        task: { of: 'saving', data: SAVING, case: 'smooth', saves: 2, seconds: 170 },
        answer: { 'save.read': 'yes', 'save.quote': 'yes', 'save.draft': 'no', 'save.order': 'no', 'save.mail': 'no', 'key.order': 'yes', 'key.mail': 'yes' },
        hints: ['整理草稿要 150 秒，它前面和後面的步驟加起來，不能超過 170 秒。', '讀需求和報價加起來 210 秒，所以不能都沒存。', '有副作用的步驟，不是存了檔就安全，還是會在存檔之前當掉。'],
        explanation: '讀需求和報價存檔以後，最長的一段是整理草稿、下訂單、寄信：150 加 10 加 5，是 165 秒，沒超過 170 秒。兩個有副作用的步驟都在這一段裡，當掉會重做，所以都要帶鍵。如果存讀需求和整理草稿，報價加整理草稿要 240 秒；每一步都存，會存 5 次，超過 2 次。',
        mistakes: [
          { answer: { 'save.read': 'yes', 'save.quote': 'yes', 'save.draft': 'yes', 'save.order': 'yes', 'save.mail': 'yes', 'key.order': 'yes', 'key.mail': 'yes' }, why: '每一步都存，一共存 5 次，超過 2 次。' },
          { answer: { 'save.read': 'yes', 'save.quote': 'yes', 'save.draft': 'no', 'save.order': 'no', 'save.mail': 'no', 'key.order': 'no', 'key.mail': 'no' }, why: '存檔省不了鍵。當掉在「下訂單」之後、還沒存檔，訂單會再做一次。' },
          { answer: { 'save.read': 'yes', 'save.quote': 'no', 'save.draft': 'yes', 'save.order': 'no', 'save.mail': 'no', 'key.order': 'yes', 'key.mail': 'yes' }, why: '報價和整理草稿之間沒有存檔，在草稿做完當掉要重做 240 秒，超過 170 秒。' },
          { answer: { 'save.read': 'no', 'save.quote': 'no', 'save.draft': 'no', 'save.order': 'no', 'save.mail': 'no', 'key.order': 'yes', 'key.mail': 'yes' }, why: '完全不存檔，有鍵不會重複下單，可是重做要從頭來，超過 170 秒。' },
        ],
      },
    ],
  },
};
