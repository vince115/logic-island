import type { LessonContent } from '../schema';
import { PATTERN_WORDS, PATTERNS, TASK_WORDS, type Kind, type PatternCase, type PatternData, type PatternExplorer, type Task } from '@/lib/agent/patterns';
import type { WiringData } from '@/lib/agent/wiring';

/**
 * AG11 工作流程模式 (agent-explorer: agent-workflow, AE2 `patterns`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5), with no programs. Six ways of putting
 * model calls together for the same letters, and how to choose the simplest one that is good enough. What an agent is, and when fixed steps do, is
 * AG01's; votes AG02's; the loop of an agent AG05's and AG06's; plans AG07's; graphs with a state AG14's; several agents AG15's.
 *
 * The letters, the tasks and the numbers are the course's own (示意資料): no model was asked. A fixed rule stands for the model (a call looks after so
 * many things, fewer with more kinds of rules), and what comes out is worked out by src/lib/agent/patterns.ts; tests/ag11-facts.test.ts holds the prose to it.
 *
 * Source, read on 2026-12-17: Anthropic, "Building effective agents" (2024-12-19; its editors add that much of the tooling has changed since): the five
 * workflows, when each fits, checks between the steps of a chain, sectioning and voting, the parts of an orchestrator are not laid down beforehand, the two
 * signs for an evaluator, the patterns can be combined, and complexity is added only when it demonstrably improves the outcome.
 */
const model = { base: 300, decide: 20, seconds: 2 };
const kind = (id: string, label: string, rules: number): Kind => ({ id, label, rules });
const task = (id: string, label: string, tokens: number, seconds: number, more: Pick<Task, 'kind' | 'needs'> = {}): Task => ({ id, label, tokens, seconds, ...more });
const sample = (id: string, label: string, tokens: number, kinds: string[], tasks: string[], slips?: string[]): PatternCase => ({ id, label, tokens, kinds, tasks, ...slips ? { slips } : {} });
/** A shoe shop's letters. */
const LETTERS: PatternData = {
  request: '回覆鞋店客人的信', focus: 5, model, kinds: [kind('order', '訂單', 600), kind('refund', '退貨', 900), kind('account', '會員帳號', 500)],
  tasks: [
    task('status', '說明包裹到哪裡了', 40, 1, { kind: 'order' }), task('date', '說明哪一天會到', 20, 1, { kind: 'order' }), task('may', '判斷能不能退', 40, 1, { kind: 'refund' }), task('sum', '算出退多少錢', 30, 1, { kind: 'refund', needs: 'may' }),
    task('back', '說明怎麼寄回', 70, 2, { kind: 'refund', needs: 'may' }), task('unlock', '說明怎麼重設密碼', 60, 1, { kind: 'account' }), task('sorry', '說一句抱歉', 30, 1),
  ],
  cases: [
    sample('where', '包裹到哪裡了？', 40, ['order'], ['status', 'date']), sample('return', '鞋子太小，我要退', 60, ['refund'], ['may', 'sum', 'back', 'sorry']), sample('two', '不能登入，包裹也還沒到', 80, ['account', 'order'], ['unlock', 'status', 'date']),
    sample('many', '不能登入，包裹沒到，上一雙還要退', 140, ['account', 'order', 'refund'], ['unlock', 'status', 'date', 'may', 'sum', 'back']), sample('angry', '第三次問了，包裹到底在哪裡？', 70, ['order'], ['status', 'sorry'], ['sorry']),
  ],
  steps: [['status', 'date', 'may'], ['sum', 'back', 'sorry']], parts: [['status', 'date'], ['may', 'sorry'], ['sum', 'back']],
};
const FAQ: PatternData = {
  request: '回答圖書館的常見問題', focus: 5, model, kinds: [kind('visit', '開放時間和借書規則', 700)], tasks: [task('hours', '說明開放時間', 30, 1, { kind: 'visit' }), task('loan', '說明可以借幾天', 30, 1, { kind: 'visit' }), task('greet', '打招呼', 10, 1)],
  cases: [sample('open', '週日有開嗎？', 20, ['visit'], ['greet', 'hours']), sample('days', '一次可以借幾天？假日還書可以嗎？', 40, ['visit'], ['greet', 'loan', 'hours'])], steps: [['greet'], ['hours', 'loan']], parts: [['greet'], ['hours', 'loan']],
};
const PRODUCT: PatternData = {
  request: '寫產品介紹，再翻成英文', focus: 3, model, kinds: [kind('shop', '寫作規範', 500)],
  tasks: [task('points', '整理產品的重點', 60, 2, { kind: 'shop' }), task('draft', '寫中文介紹', 200, 4, { kind: 'shop', needs: 'points' }), task('english', '翻成英文', 180, 4, { needs: 'draft' }), task('title', '取英文標題', 20, 1, { needs: 'english' })],
  cases: [sample('mug', '保溫杯', 150, ['shop'], ['points', 'draft', 'english', 'title']), sample('lamp', '桌燈', 180, ['shop'], ['points', 'draft', 'english', 'title'])], steps: [['points', 'draft'], ['english', 'title']], parts: [['points', 'draft'], ['english', 'title']],
};
const CLINIC: PatternData = {
  request: '回覆動物醫院的訊息', focus: 4, model, kinds: [kind('book', '掛號', 900), kind('fee', '費用', 1200), kind('after', '手術後照顧', 1500)],
  tasks: [task('time', '說明可以掛號的時間', 30, 1, { kind: 'book' }), task('bring', '提醒要帶什麼', 30, 1, { kind: 'book' }), task('doctor', '介紹醫師', 40, 1, { kind: 'book' }), task('price', '說明費用', 40, 1, { kind: 'fee' }), task('pay', '說明付款方式', 20, 1, { kind: 'fee' }), task('refund', '說明取消怎麼退費', 30, 1, { kind: 'fee' }), task('wound', '說明傷口怎麼照顧', 80, 2, { kind: 'after' }), task('food', '說明可以吃什麼', 50, 1, { kind: 'after' }), task('sign', '說明什麼情況要馬上回診', 50, 1, { kind: 'after' })],
  cases: [sample('new', '第一次來要注意什麼？', 40, ['book'], ['time', 'bring', 'doctor']), sample('cost', '洗牙多少錢？可以取消嗎？', 50, ['fee'], ['price', 'pay', 'refund']), sample('home', '昨天開完刀，回家要注意什麼？', 60, ['after'], ['wound', 'food', 'sign'])],
  steps: [['time', 'bring', 'doctor'], ['price', 'pay', 'refund'], ['wound', 'food', 'sign']], parts: [['time', 'bring', 'doctor'], ['price', 'pay', 'refund'], ['wound', 'food', 'sign']],
};
const POSTS: PatternData = {
  request: '審核社群的貼文', focus: 4, model, kinds: [kind('rules', '社群規範', 800)], tasks: [task('ad', '檢查是不是廣告', 20, 2, { kind: 'rules' }), task('private', '檢查有沒有個人資料', 20, 2, { kind: 'rules' }), task('insult', '檢查有沒有罵人', 20, 2, { kind: 'rules' })],
  cases: [sample('photo', '旅行的照片', 120, ['rules'], ['ad', 'private', 'insult']), sample('sale', '賣手錶', 90, ['rules'], ['ad', 'private', 'insult']), sample('long', '一篇很長的遊記', 900, ['rules'], ['ad', 'private', 'insult'])], steps: [['ad'], ['private'], ['insult']], parts: [['ad'], ['private'], ['insult']],
};
const ADS: PatternData = {
  request: '檢查廣告文案', focus: 4, model, kinds: [kind('house', '公司的文案規定', 600)], tasks: [task('typo', '找出錯字', 30, 3, { kind: 'house' }), task('fact', '核對價格和日期', 30, 3, { kind: 'house' }), task('claim', '找出誇大的說法', 30, 3, { kind: 'house' })],
  cases: [sample('summer', '夏天的特價', 200, ['house'], ['typo', 'fact', 'claim']), sample('shoes', '新款球鞋', 160, ['house'], ['typo', 'fact', 'claim'])], steps: [['typo'], ['fact'], ['claim']], parts: [['typo'], ['fact'], ['claim']],
};
const REPORT: PatternData = {
  request: '把客人的抱怨整理成報告', focus: 4, model, kinds: [kind('food', '餐點', 700), kind('staff', '服務', 700), kind('place', '環境', 700)],
  tasks: [task('taste', '找出餐點的問題', 80, 3, { kind: 'food' }), task('dish', '列出是哪幾道菜', 60, 2, { kind: 'food', needs: 'taste' }), task('wait', '找出等太久的原因', 80, 3, { kind: 'staff' }), task('who', '列出是哪個時段', 60, 2, { kind: 'staff', needs: 'wait' }), task('noise', '找出環境的問題', 80, 3, { kind: 'place' }), task('seat', '列出是哪幾桌', 60, 2, { kind: 'place', needs: 'noise' })],
  cases: [sample('monday', '星期一：餐點和等待', 500, ['food', 'staff'], ['taste', 'dish', 'wait', 'who']), sample('sunday', '星期日：三種都有', 900, ['food', 'staff', 'place'], ['taste', 'dish', 'wait', 'who', 'noise', 'seat'])],
  steps: [['taste', 'wait', 'noise'], ['dish', 'who', 'seat']], parts: [['taste', 'wait', 'noise'], ['dish', 'who', 'seat']],
};

const WHICH = { steps: LETTERS.steps, parts: LETTERS.parts, tasks: LETTERS.tasks, kinds: LETTERS.kinds, focus: LETTERS.focus, model: LETTERS.model, request: LETTERS.request };
const FIXED: PatternExplorer = {
  ...WHICH, view: 'patterns', id: 'ag11-fixed', title: '三封信，固定的做法', cases: LETTERS.cases.slice(0, 3), case: 'return', pattern: 'single', offered: ['single', 'chain', 'route', 'parallel'],
  description: '先看「鞋子太小，我要退」，一次換一種模式，看哪一件事沒有做對。再用另外兩封信試，找出每種模式在哪裡不夠用。',
};
const ALL: PatternExplorer = {
  ...LETTERS, view: 'patterns', id: 'ag11-all', title: '五封信，六種模式', case: 'many', pattern: 'workers', offered: PATTERNS,
  description: '先看協調者把最長的那封信分給幾個工作者。再選「第三次問了，包裹到底在哪裡？」，比較協調者與評估者。',
};
const QUICK: PatternExplorer = {
  ...POSTS, view: 'patterns', id: 'ag11-posts', title: '換一個需求：審核貼文', case: 'photo', pattern: 'single', offered: PATTERNS,
  description: '三項檢查互不相關，規則只有一類。先看一次呼叫要幾秒，再換成平行化，比較時間和 token。',
};
const MODERATION: WiringData = {
  start: 'look', nodes: [
    { id: 'look', label: '同時做三項檢查', kind: 'work' }, { id: 'clear', label: '三項都通過嗎？', kind: 'decide', asks: 'clear', needs: 'look' }, { id: 'show', label: '公開貼文', kind: 'end', needs: 'clear' }, { id: 'sure', label: '一定違規嗎？', kind: 'decide', asks: 'sure', needs: 'look' },
    { id: 'human', label: '交給審核人員', kind: 'end', needs: 'sure' }, { id: 'note', label: '寫通知給作者', kind: 'work', needs: 'sure' }, { id: 'tone', label: '通知的語氣可以嗎？', kind: 'decide', asks: 'tone', after: 2, needs: 'note' }, { id: 'send', label: '寄出通知，不公開貼文', kind: 'end', needs: 'tone' },
  ],
  cases: [
    { id: 'photo', label: '旅行的照片', facts: { clear: true, sure: false, tone: true }, end: 'show' }, { id: 'joke', label: '看不出是玩笑還是罵人', facts: { clear: false, sure: false, tone: true }, end: 'human' },
    { id: 'sale', label: '賣假名牌的廣告', facts: { clear: false, sure: true, tone: true }, end: 'send', visits: { note: 1 } }, { id: 'phone', label: '公開別人的電話，第一次寫的通知太兇', facts: { clear: false, sure: true, tone: false }, end: 'send', visits: { look: 1, clear: 1, sure: 1, note: 2 } },
  ],
};
const FATES = Object.values(TASK_WORDS), KINDS = PATTERNS.slice(1).map(p => PATTERN_WORDS[p]);

export const AG11: LessonContent = {
  lessonId: 'AG11',
  motivation: '鞋店請模型回信。一封信問一件事時，答得很好；一封信問三件事，就漏掉一件。該換更大的模型、多問幾次，還是讓 Agent 自己決定？多數時候，把幾次呼叫排好就夠了。',
  sections: [
    {
      id: 'ag11-first', title: '先試一次呼叫',
      blocks: [
        { type: 'p', text: 'AG01 分過兩種做法：工作流程的步驟由你的程式決定，Agent 的下一步由模型決定。這一課只談工作流程。常見的排法有五種，都是把一件事拆成幾次呼叫。' },
        { type: 'p', text: '拆開要付出代價：呼叫變多，token 和時間通常也跟著變多，要維護的指示也變多。所以先試一次呼叫，把指示寫清楚，加上幾個例子和需要的資料。已經夠好，就不用拆。' },
        { type: 'p', text: '什麼時候不夠？把一次呼叫想成一位店員。手上的規則越多、要同時顧到的事越多，就越容易漏。下面的探索器把這件事寫成固定的規則：指示只帶一類規則時，一次最多顧到 5 件事；每多帶一類，就少一件。真的模型沒有這麼整齊，但是方向一樣，要用自己的例子量。' },
      ],
    },
    {
      id: 'ag11-three', title: '三種事先排好的模式',
      blocks: [
        { type: 'table', head: ['模式', '資料怎麼走', '適合'], rows: [
          ['提示串接', '第一步的結果交給第二步，一步接一步', '步驟每次都一樣，後一步要看前一步的結果'], ['路由', '先分類，再交給那一類專用的指示', '種類分得清楚，每一類的規則很不同'], ['平行化', '幾個部分同時做，最後由程式合在一起', '各部分互不相關，或想從幾個角度看同一件事'],
        ] },
        { type: 'example', id: 'ag11-fixed' },
        { type: 'p', text: '「鞋子太小，我要退」有四件事要做。一次呼叫帶著三類規則，只顧到三件，漏掉了道歉。提示串接拆成兩步，第二步只帶退貨的規則，四件都做對了。代價是從 2,500 個 token 變成 3,330 個，從 6 秒變成 9 秒。' },
        { type: 'p', text: '串接還有一個好處：兩步之間可以放一個檢查。例如第一步寫好大綱，程式先看有沒有少了必要的標題，不合格就停下來，不要讓錯誤跟到下一步。能用程式檢查的，就不要再問模型。' },
        { type: 'p', text: '路由只帶一類規則，所以最省，只要 1,810 個 token，四件也都做對。它的弱點是混在一起的信。選「不能登入，包裹也還沒到」，這封信被分到會員帳號，回信的指示裡沒有訂單的規則，包裹的兩件事都答不出來。' },
        { type: 'p', text: '平行化的三個部分在第 0 秒一起開始，所以時間只看最慢的那一個。可是退貨那封信做錯了兩件：算金額和說明寄回，都要先知道能不能退，而那是另一個部分正在判斷的事。要等別人結果的工作，不能放在一起同時做。' },
        { type: 'callout', tone: 'note', title: '平行化有兩種', text: '這裡是把工作分成不同的部分。另一種是把同一題問好幾次，再投票決定，AG02 已經算過什麼時候有用。' },
      ],
    },
    {
      id: 'ag11-two', title: '兩種看內容決定的模式',
      blocks: [
        { type: 'p', text: '前三種都要事先知道有哪些步驟。流程裡沒有「重設密碼」這一步，串接和平行化就不會做。下面兩種會看內容，再決定做什麼、做幾次：' },
        { type: 'table', head: ['模式', '資料怎麼走', '適合'], rows: [
          ['協調者與工作者', '協調者讀內容、決定要分成哪些部分，工作者各做一份，最後合成一個結果', '看了內容才知道有哪些事要做'], ['評估者與優化者', '一次呼叫寫，另一次照標準檢查，把意見交回去重寫', '標準說得清楚，照意見改真的會變好'],
        ] },
        { type: 'example', id: 'ag11-all' },
        { type: 'p', text: '「不能登入，包裹沒到，上一雙還要退」有六件事、三類規則。協調者分給 3 個工作者，每人只帶自己那一類規則，六件都做對，用 4,860 個 token。換成只問包裹的信，它只派 1 個工作者。這是它和平行化的差別：圖看起來很像，但是要分成哪些部分，不是你事先寫好的。' },
        { type: 'p', text: '「第三次問了，包裹到底在哪裡？」只有兩件事，前五種模式卻都沒有做對。道歉的那一句第一次寫得不好，沒有人檢查，就寄出去了。評估者看得出來，請它重寫，第二次就通過。代價是 9,890 個 token，一次呼叫只要 2,440 個，大約是 4.1 倍。' },
        { type: 'p', text: '要用評估者，先確認兩件事：人把意見說清楚以後，模型真的改得更好；而且模型自己也給得出這種意見。少了其中一項，只是多花錢。也要規定最多寫幾次，這裡是 3 次，否則可能永遠不滿意。' },
        { type: 'callout', tone: 'note', title: '這樣算 Agent 嗎？', text: '分成幾份、重寫幾次由模型的輸出決定，但是「分配、工作、合併」和「寫、檢查、重寫」的順序仍然寫在程式裡。所以它們還是工作流程。連下一步該做哪一種事都由模型決定，才是 AG05 和 AG06 的迴圈。' },
      ],
    },
    {
      id: 'ag11-choose', title: '選最簡單、又做得到的',
      blocks: [
        { type: 'p', text: '把五封信全部交給每一種模式，結果是這樣：' },
        { type: 'table', head: ['模式', '要寫幾份指示', '做對幾封', '全部的 token', '最慢的一封'], rows: [
          ['一次呼叫', '1', '2', '12,400', '6 秒'], ['提示串接', '2', '2', '16,680', '10 秒'], ['路由', '4', '2', '7,590', '9 秒'], ['平行化', '3', '1', '18,350', '5 秒'], ['協調者與工作者', '3', '4', '14,610', '10 秒'], ['評估者與優化者', '2', '5', '40,690', '15 秒'],
        ] },
        { type: 'p', text: '沒有一種在每一欄都最好。路由最省，平行化最快，評估者與優化者做對最多，但是 token 大約是協調者與工作者的 2.8 倍。這些數字只適用這五封信。如果你的信九成只問一件事，路由就很合適。' },
        { type: 'p', text: '需求換了，答案也會換。下面是社群審核貼文：每篇都做同樣三項檢查。' },
        { type: 'example', id: 'ag11-posts' },
        { type: 'p', text: '六種模式都做對了，所以只比時間和費用。一次呼叫最省，三篇共 4,590 個 token，但是每篇要 8 秒。平行化每篇只要 4 秒，代價是 13,410 個 token。作者在等結果，就值得；如果是半夜整理舊貼文，一次呼叫就夠了。' },
        { type: 'p', text: '選的時候從上往下問，第一個答「是」的就先試：' },
        { type: 'table', head: ['問題', '先試'], rows: [
          ['一次呼叫，加上好的指示和例子，夠不夠？', '一次呼叫'], ['步驟每次都一樣，而且後一步要看前一步？', '提示串接'], ['可以清楚分類，每一類的規則很不同？', '路由'], ['各部分互不相關，而且需要快？', '平行化'], ['看了內容才知道有哪些事要做？', '協調者與工作者'], ['標準說得清楚，改過以後真的比較好？', '評估者與優化者'], ['連要做哪一種事都事先寫不出來？', 'Agent'],
        ] },
        { type: 'p', text: '這些模式也可以組合。鞋店可以先分類：只有一類的信用專用的指示回覆，混了幾類的才交給協調者，生氣的客人再多一次檢查。每加一層，都用同一批例子量一次。沒有變好，就拿掉。' },
      ],
    },
    {
      id: 'ag11-draw', title: '把流程畫出來',
      blocks: [
        { type: 'p', text: '寫程式以前先畫圖。方框是一次呼叫或一段程式，菱形是決定，箭頭是資料。每一個箭頭旁邊寫上帶了什麼資料，漏掉的地方就會看得出來。剛才的組合可以先寫成這張表，再照著畫：' },
        { type: 'table', head: ['節點', '讀什麼', '寫出什麼', '下一步'], rows: [
          ['分類', '信', '種類的清單', '一類：專用回覆；兩類以上：協調者；分不出來：交給真人客服'], ['專用回覆', '信、那一類的規則', '回信的草稿', '檢查'], ['協調者與工作者', '信、各類的規則', '回信的草稿', '檢查'], ['檢查', '信、草稿、標準', '通過，或修改意見', '通過：寄出；不通過：重寫，最多 3 次；還是不通過：交給真人客服'],
        ] },
        { type: 'p', text: '畫完以後，用這幾個問題檢查：' },
        { type: 'table', head: ['檢查', '少了會怎樣'], rows: [
          ['每個決定的每一個出口，都有下一步嗎？', '遇到沒想到的答案，流程就停在那裡'], ['分不出來或做不好的時候，交給誰？', '模型會硬選一類，錯了也沒有人知道'], ['繞回去的箭頭有次數上限嗎？', '可能一直重寫，一直花錢'], ['同時進行的部分，有沒有在等對方的結果？', '拿到的是空的資料'], ['寄出、付款、刪除以前，有檢查嗎？', '做錯了收不回來'],
        ] },
        { type: 'callout', tone: 'note', title: '框架不是必要的', text: '這些模式用一般的程式就寫得出來：一次函式呼叫接一次、一個 `if`、一個有上限的迴圈。Anthropic 在 2024 年 12 月整理這五種模式時，也建議先直接用 API，弄懂以後再考慮框架。AG14 會用圖來管理更複雜的流程。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag11-q-first', prompt: '一次呼叫在你的 50 個例子裡答對 49 個，時間和費用都可以接受。下一步最合適的是什麼？',
      options: ['改成協調者與工作者，之後比較好擴充', '改成 Agent，讓模型自己決定', '先維持一次呼叫，看答錯的那一題要怎麼修改指示', '加上評估者，每一題都重寫一次'],
      answer: 2, explanation: '已經夠好，就不用增加呼叫。先用最便宜的方法修正剩下的問題。',
    },
    {
      id: 'ag11-q-chain', prompt: '哪一種工作最適合提示串接？',
      options: ['先寫大綱，檢查過再寫成全文', '客人的問題可能是帳單，也可能是故障', '三個人同時看一份合約', '不知道要改哪些檔案的程式修改'],
      answer: 0, explanation: '步驟固定，而且全文要看大綱。兩步之間也很適合放檢查。',
    },
    {
      id: 'ag11-q-route', prompt: '客服用路由。一封信同時問退貨和登入，結果只回答了退貨。最直接的原因是什麼？',
      options: ['模型太小', '信寫得太短', '同時執行的部分互相等待', '分到退貨以後，那份指示裡沒有登入的規則'],
      answer: 3, explanation: '路由只把信交給一類。會混在一起的信，要讓分類可以回答「兩類以上」，再走另一條路。',
    },
    {
      id: 'ag11-q-parallel', prompt: '要把文章翻成英文，再把英文寫成摘要。可以用平行化同時做這兩件嗎？',
      options: ['可以，同時做一定比較快', '不行，摘要要等英文寫好', '可以，只要用兩個不同的模型', '不行，平行化只能用來投票'],
      answer: 1, explanation: '摘要需要翻譯的結果。有先後關係的兩件事，要用串接。',
    },
    {
      id: 'ag11-q-workers', prompt: '協調者與工作者，和平行化最大的差別是什麼？',
      options: ['要分成哪些部分，是讀了內容才決定的', '工作者一定是不同的模型', '協調者不需要呼叫模型', '工作者不能同時執行'],
      answer: 0, explanation: '兩種的圖很像。平行化的部分是事先寫好的，協調者則依照每一次的內容分配。',
    },
    {
      id: 'ag11-q-review', prompt: '什麼情況下，加上評估者最沒有幫助？',
      options: ['翻譯有清楚的用詞規定', '程式碼有測試可以跑', '沒有人說得出怎樣算好，改過以後也分不出差別', '寫信有一份公司的語氣標準'],
      answer: 2, explanation: '評估者需要清楚的標準，而且照意見修改真的會變好。兩項都沒有，只會多花 token。',
    },
    {
      id: 'ag11-q-loop', prompt: '流程圖上有一個箭頭從「檢查」繞回「重寫」。還少了什麼？',
      options: ['更長的指示', '第二個評估者', '更多的例子', '最多重寫幾次，以及到了上限以後交給誰'],
      answer: 3, explanation: '沒有上限，可能一直重寫。到了上限也要有去處，不能停在半路。',
    },
    {
      id: 'ag11-q-measure', prompt: '你在流程裡多加了一個步驟。怎麼知道該不該留下？',
      options: ['看流程圖有沒有比較完整', '用同一批例子，比較加上前後的正確率、時間和費用', '問模型覺得哪一種比較好', '步驟越多越好，直接留下'],
      answer: 1, explanation: '用同樣的例子比較才公平。沒有明顯變好，就拿掉，流程越簡單越好維護。',
    },
  ],
  agents: {
    flows: [FIXED, ALL, QUICK],
    exercises: [
      {
        id: 'ag11-p-trace', kind: 'table', title: '練習一：哪裡沒有做對',
        statement: '先自己推想，再用探索器核對。前三格用「三封信，固定的做法」，後三格用「五封信，六種模式」。',
        blanks: [
          { id: 'chain', label: '提示串接，「不能登入，包裹也還沒到」：「說明怎麼重設密碼」怎麼了', query: { of: 'pattern-fate', explorer: 'ag11-fixed', pattern: 'chain', case: 'two', task: 'unlock' }, answer: TASK_WORDS.unplanned, options: FATES },
          { id: 'route', label: '路由，同一封信：「說明包裹到哪裡了」怎麼了', query: { of: 'pattern-fate', explorer: 'ag11-fixed', pattern: 'route', case: 'two', task: 'status' }, answer: TASK_WORDS.rules, options: FATES },
          { id: 'parallel', label: '平行化，「鞋子太小，我要退」：「算出退多少錢」怎麼了', query: { of: 'pattern-fate', explorer: 'ag11-fixed', pattern: 'parallel', case: 'return', task: 'sum' }, answer: TASK_WORDS.early, options: FATES },
          { id: 'workers', label: '協調者與工作者，「不能登入，包裹沒到，上一雙還要退」：一共呼叫模型幾次', query: { of: 'pattern-calls', explorer: 'ag11-all', pattern: 'workers', case: 'many' }, answer: 5 },
          { id: 'review', label: '評估者與優化者，「鞋子太小，我要退」：一共呼叫模型幾次', query: { of: 'pattern-calls', explorer: 'ag11-all', pattern: 'review', case: 'return' }, answer: 4 },
          { id: 'prompts', label: '路由要寫幾份指示', query: { of: 'pattern-prompts', explorer: 'ag11-all', pattern: 'route' }, answer: 4 },
        ],
        hints: ['協調者分配工作算一次，每個工作者各一次，合併也算一次。', '評估者檢查一次就算一次呼叫，通過的那次檢查也算。'],
        explanation: '串接的步驟裡沒有會員帳號，所以沒有人做。路由把信分到會員帳號，就少了訂單的規則。平行化的「判斷能不能退」還在另一個部分裡進行。協調者分配 1 次、工作者 3 次、合併 1 次，共 5 次。評估者那封信是寫、檢查、重寫、檢查，共 4 次。路由的指示有分類 1 份，加上三類各 1 份。',
        mistakes: [
          { answer: { chain: TASK_WORDS.missed, route: TASK_WORDS.rules, parallel: TASK_WORDS.early, workers: '5', review: '4', prompts: '4' }, why: '不是顧不到，是流程裡根本沒有這一步。' },
          { answer: { chain: TASK_WORDS.unplanned, route: TASK_WORDS.rules, parallel: TASK_WORDS.early, workers: '3', review: '4', prompts: '4' }, why: '只算了工作者，少了分配和合併。' },
          { answer: { chain: TASK_WORDS.unplanned, route: TASK_WORDS.rules, parallel: TASK_WORDS.early, workers: '5', review: '3', prompts: '3' }, why: '少了最後一次檢查，也少了分類用的那份指示。' },
        ],
      },
      {
        id: 'ag11-p-kind', kind: 'classify', title: '練習二：這是哪一種模式',
        statement: '看每段描述裡，資料怎麼從一次呼叫走到下一次。', categories: KINDS,
        items: [
          { id: 'outline', text: '先寫食譜的步驟，程式檢查每種材料都有用到，再寫成完整的文章', answer: 0, why: '步驟固定，後一步用前一步的結果，中間還有檢查。' },
          { id: 'size', text: '先判斷問題難不難，簡單的交給小模型，困難的交給大模型', answer: 1, why: '先分類，再走不同的路。' },
          { id: 'contract', text: '三份指示同時讀同一份合約，分別找付款、期限和違約的問題，最後列成一張表', answer: 2, why: '部分是事先分好的，彼此不用等，所以可以同時做。' },
          { id: 'files', text: '要改一個網站。先看需要動到哪些檔案，再把每個檔案交給一次呼叫去改', answer: 3, why: '要改哪些檔案，每次都不同，看了需求才知道。' },
          { id: 'poem', text: '翻譯一首詩，另一次呼叫指出不自然的句子，改到沒有意見為止', answer: 4, why: '一個寫、一個提意見，照意見重寫。' },
          { id: 'votes', text: '同一則留言判斷五次，三次以上說有問題才擋下', answer: 2, why: '同一題問很多次再投票，也是平行化。' },
          { id: 'question', text: '看客人問的是帳單、故障還是其他，再用不同的指示回答', answer: 1, why: '種類分得清楚，每一類有自己的指示。' },
        ],
        hints: ['先看部分是事先寫好的，還是看了內容才決定的。', '再看後面的呼叫有沒有用到前面的結果。'],
        explanation: '合約和網站都分成幾部分來做。合約的三個部分每次都一樣，是平行化；網站要改哪些檔案每次不同，是協調者與工作者。',
        mistakes: [
          { answer: { outline: '0', size: '1', contract: '3', files: '3', poem: '4', votes: '2', question: '1' }, why: '合約要看的三個部分事先就寫好了，沒有人需要決定怎麼分。' },
          { answer: { outline: '4', size: '1', contract: '2', files: '3', poem: '4', votes: '2', question: '1' }, why: '食譜的檢查由程式做，通過就往下走，沒有照意見重寫。' },
          { answer: { outline: '0', size: '1', contract: '2', files: '2', poem: '4', votes: '2', question: '1' }, why: '要改哪些檔案，不是事先知道的。' },
        ],
      },
      {
        id: 'ag11-p-choose', kind: 'design', title: '練習三：選最簡單可行的模式',
        statement: '五個需求，各選一種模式。一次呼叫能顧到的事有限，指示裡每多一類規則就少一件，和探索器一樣；只帶一類規則時，圖書館最多 5 件，產品介紹 3 件，其他三個 4 件。',
        task: { of: 'patterns', needs: [
          { id: 'faq', label: '圖書館的常見問題：一封只問一兩件事，規則只有一類', data: FAQ }, { id: 'product', label: '寫產品介紹，再翻成英文、取標題：每一件都要看前一件，一次只顧得到三件', data: PRODUCT },
          { id: 'clinic', label: '動物醫院的訊息：掛號、費用、手術後照顧，每一類的規則都很長', data: CLINIC, limits: { tokens: 7000 } }, { id: 'ads', label: '檢查廣告文案：三項檢查互不相關，編輯在等', data: ADS, limits: { seconds: 6 } },
          { id: 'report', label: '把客人的抱怨整理成報告：每天抱怨的種類不同，要先讀完才知道', data: REPORT, limits: { tokens: 15000 } },
        ] },
        answer: { faq: 'single', product: 'chain', clinic: 'route', ads: 'parallel', report: 'workers' },
        hints: ['先看一次呼叫夠不夠，再往下找。', '有 token 的限制時，想想哪一種不用帶著全部的規則。', '有時間的限制時，想想哪些事可以同時做。'],
        explanation: '圖書館一次呼叫就夠。產品介紹的每一步都要看前一步，兩步的串接最省。動物醫院每封信只問一類，路由只帶那一類規則，三封共 6,130 個 token；平行化也全部做對，但是要 14,440 個。廣告文案一次呼叫也做得到，可是要 11 秒，同時檢查只要 5 秒。報告裡有哪幾類事先不知道，協調者用 13,440 個 token；評估者也做得到，但是要 34,640 個。',
        mistakes: [
          { answer: { faq: 'workers', product: 'chain', clinic: 'route', ads: 'parallel', report: 'workers' }, why: '做得到，但是一次呼叫就夠了，不需要分配工作。' },
          { answer: { faq: 'single', product: 'parallel', clinic: 'route', ads: 'parallel', report: 'workers' }, why: '英文要等中文寫好，不能同時做。' },
          { answer: { faq: 'single', product: 'chain', clinic: 'route', ads: 'single', report: 'workers' }, why: '三項檢查都做對，但是一項接一項，要 11 秒。' },
          { answer: { faq: 'single', product: 'chain', clinic: 'route', ads: 'parallel', report: 'review' }, why: '每次重寫都帶著全部的規則和原文，token 超過了。' },
        ],
      },
      {
        id: 'ag11-p-draw', kind: 'design', title: '練習四：接好審核貼文的流程',
        statement: '社群收到貼文以後，先同時做三項檢查。全部通過就公開；一定違規的，寫通知給作者；看不出來的，交給人決定。通知的語氣不好就重寫，假設第二次寫的語氣都沒有問題，所以這裡不另外設次數上限。已經做過的檢查不要再做一次。替每一個出口選下一步。',
        task: { of: 'wiring', data: MODERATION }, answer: { look: 'clear', 'clear.yes': 'show', 'clear.no': 'sure', 'sure.yes': 'note', 'sure.no': 'human', note: 'tone', 'tone.yes': 'send', 'tone.no': 'note' },
        hints: ['先在紙上畫方框和菱形，再填答案。', '菱形有兩個出口，「否」也要有去處。', '重寫的箭頭要繞回哪一個方框？'],
        explanation: '檢查之後先問有沒有通過。沒有通過，再問是不是一定違規，看不出來的就交給人。通知寫好要先檢查語氣，不可以的話回到寫通知，不是直接寄出。這個流程用了平行化（三項檢查）和評估者與優化者（通知的語氣）。題目假設第二次一定寫得好；真實的流程要替重寫加上限，到了上限就交給人。',
        mistakes: [
          { answer: { look: 'clear', 'clear.yes': 'show', 'clear.no': 'note', 'sure.yes': 'note', 'sure.no': 'human', note: 'tone', 'tone.yes': 'send', 'tone.no': 'note' }, why: '沒有通過就直接通知作者，看不出來的貼文也被當成違規。' },
          { answer: { look: 'clear', 'clear.yes': 'show', 'clear.no': 'sure', 'sure.yes': 'note', 'sure.no': 'human', note: 'tone', 'tone.yes': 'send', 'tone.no': 'send' }, why: '語氣不好還是寄出去了，檢查等於沒有做。' },
          { answer: { look: 'clear', 'clear.yes': 'show', 'clear.no': 'sure', 'sure.yes': 'note', 'sure.no': 'human', note: 'send', 'tone.yes': 'send', 'tone.no': 'note' }, why: '寫完通知沒有檢查語氣。' },
        ],
      },
    ],
  },
};
