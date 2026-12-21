import type { ApprovalAction, ApprovalCase, ApprovalData, ApprovalExplorer } from '@/lib/agent/approval';
import type { LessonContent } from '../schema';

/**
 * AG16 人機協作與審批 (agent-explorer: agent-workflow, AE2 `approval`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5, no Python). A cram school's office agent answers
 * parents, dunns for fees, refunds, pays a supplier and announces a closure. Each action gets a risk (can it be taken back, how much money, how many people); the learner
 * chooses which actions wait for a person, what the person may say (approve, edit, reject), whether the work is saved while it waits, and when a wait ends in
 * a cancel or a hand-over. Pausing a graph and starting again is AG14's; several agents are AG15's; checks of what goes in and out are AG17's; what an agent may touch
 * is AG19's; retries and idempotency are AG22's and AG14's.
 *
 * Amounts, people, how long each person takes and what each says are the course's own (示意資料): no model, no school and no bank was asked, and no program here reaches
 * the network. The risk points and "a person reads three questions in a row, then stops reading" are the course's own rules, not a standard and not a finding.
 * tests/ag16-facts.test.ts holds the prose to the engine (src/lib/agent/approval.ts).
 *
 * Sources, read on 2026-12-21: LangGraph documentation, interrupts (https://docs.langchain.com/oss/python/langgraph/interrupts: `interrupt()` pauses the graph and the checkpointer
 * saves the state; `Command(resume=...)` on the same thread, whose value becomes the return value of `interrupt()`; a checkpointer and a thread ID are needed, and the thread
 * ID must be the same when resuming; on resume the runtime restarts the entire node from the beginning, so what runs before `interrupt()` runs again and side effects there should
 * be idempotent, or placed after the interrupt or in separate nodes; approve and reject as true or false, edited content from the resume value); LangChain documentation,
 * human-in-the-loop (https://docs.langchain.com/oss/python/langchain/human-in-the-loop: HumanInTheLoopMiddleware with `interrupt_on`; decisions approve, edit, reject, and respond;
 * `allowed_decisions` per tool; edit conservatively because large changes can push the model to re-plan; respond is not for denying side effects; a checkpointer is required);
 * LangGraph persistence (https://docs.langchain.com/oss/python/langgraph/persistence: checkpointers support human-in-the-loop, time travel and fault tolerance; `thread_id`);
 * Anthropic, Building effective agents (https://www.anthropic.com/engineering/building-effective-agents: agents can pause for human feedback at checkpoints or when
 * encountering blockers; stopping conditions such as a maximum number of iterations). Nothing is said here about how often real people stop reading approvals.
 */
const act = (a: ApprovalAction): ApprovalAction => a;
const ACTIONS: ApprovalAction[] = [
  act({ id: 'table', label: '更新班表', does: '改了一格班表', undo: 'easy', allow: [], seconds: 6, tokens: 300 }),
  act({ id: 'reply', label: '回覆家長的問題', does: '寄出一封回信', undo: 'never', allow: ['approve', 'edit', 'reject'], seconds: 8, tokens: 450 }),
  act({ id: 'dun', label: '寄學費催繳信', does: '寄出一封催繳信', undo: 'never', allow: ['approve', 'edit', 'reject'], seconds: 7, tokens: 400 }),
  act({ id: 'refund', label: '退多收的學費', does: '匯出一筆退費', undo: 'hard', allow: ['approve', 'edit', 'reject'], seconds: 9, tokens: 500 }),
  act({ id: 'pay', label: '付教材廠商的貨款', does: '匯出一筆貨款', undo: 'never', allow: ['approve', 'reject'], seconds: 9, tokens: 450 }),
  act({ id: 'notice', label: '寄停課通知給全校家長', does: '寄出一封全校通知', undo: 'never', allow: ['approve', 'edit', 'reject'], seconds: 10, tokens: 600 }),
];
const CASES: ApprovalCase[] = [
  { id: 'usual', label: '平常的一天', steps: [{ action: 'table', amount: 0, people: 0, reply: 'approve' }, { action: 'reply', amount: 0, people: 1, reply: 'approve', wait: 45 }, { action: 'dun', amount: 6800, people: 1, reply: 'approve', wait: 120 }, { action: 'pay', amount: 48000, people: 1, reply: 'approve', wait: 240 }] },
  { id: 'wrong', label: '有一件弄錯了', steps: [{ action: 'table', amount: 0, people: 0, reply: 'approve' }, { action: 'reply', amount: 0, people: 1, reply: 'approve', wait: 45 }, { action: 'dun', amount: 6800, people: 1, reply: 'approve', wait: 90 },
    { action: 'notice', amount: 0, people: 80, reply: 'approve', wait: 150 }, { action: 'refund', amount: 12000, people: 1, right: { amount: 1200, people: 1 }, reply: 'edit', wait: 200 }] },
  { id: 'refused', label: '不該退的退費', steps: [{ action: 'table', amount: 0, people: 0, reply: 'approve' }, { action: 'reply', amount: 0, people: 1, reply: 'approve', wait: 45 }, { action: 'refund', amount: 12000, people: 1, right: null, reply: 'reject', wait: 180 }, { action: 'notice', amount: 0, people: 80, reply: 'approve', wait: 100 }] },
  { id: 'silent', label: '主任不在', steps: [{ action: 'table', amount: 0, people: 0, reply: 'approve' }, { action: 'reply', amount: 0, people: 1, reply: 'approve', wait: 45 }, { action: 'pay', amount: 48000, people: 1, reply: 'approve', wait: 5400 }, { action: 'notice', amount: 0, people: 80, reply: 'approve', wait: 100 }] },
];
const DATA: ApprovalData = {
  request: '補習班的行政 Agent，這一天要處理：改班表、回家長的信、催學費、退多收的學費、付教材貨款、通知停課。每一件都是模型先寫草稿，再看要不要先給人看。',
  actions: ACTIONS, cases: CASES, human: { careful: 3, blind: 5 }, holds: 600, timeouts: [300, 1800, 7200], overs: [20000],
};
const only = (...ids: string[]) => CASES.filter(c => ids.includes(c.id));
const ASK: ApprovalExplorer = {
  ...DATA, view: 'approval', id: 'ag16-e-ask', title: '補習班的一天：哪些先問人', cases: only('usual', 'wrong', 'refused'), case: 'wrong', start: { ask: 'mid', save: true, timeout: 1800, onTimeout: 'escalate', over: 0 }, switches: ['ask'],
  description: '選一種情況，再選哪些動作要先問人。先看都不問，再看全部都問，最後看問中、高風險。看做錯的事、沒有人看過的大事，和人被問了幾次。',
};
const ANSWERS: ApprovalExplorer = {
  ...DATA, view: 'approval', id: 'ag16-e-answers', title: '人的三種回答', cases: only('usual', 'wrong', 'refused'), case: 'wrong', start: { ask: 'mid', save: true, timeout: 1800, onTimeout: 'escalate', over: 0 }, switches: [],
  description: '三種情況，各走一遍。看人在哪一步核准、修改或拒絕，Agent 最後在外面做了什麼。',
};
const WAIT: ApprovalExplorer = {
  ...DATA, view: 'approval', id: 'ag16-e-wait', title: '主任不在：等人回覆', cases: only('silent', 'usual'), case: 'silent', start: { ask: 'mid', save: false, timeout: 1800, onTimeout: 'cancel', over: 0 }, switches: ['save', 'timeout', 'over'],
  description: '主任 5,400 秒以後才回覆。改變等的時候要不要存檔、最多等多久、到了時間怎麼辦，和金額上限，看工作停在哪裡、人等了多久、重做了什麼。再換成「平常的一天」，看同樣的設定對快回覆的人有什麼影響。',
};

export const AG16: LessonContent = {
  lessonId: 'AG16',
  motivation: '補習班請一個行政 Agent 幫忙回家長的信、催學費、退費、付貨款、通知停課。信寄出去收不回，錢匯出去也很難拿回來。這一課看怎麼替每個動作分風險，決定哪些要先給人看過再放行，人可以怎麼回答，和主任不在的時候，Agent 該停在哪裡、怎麼接著做。',
  sections: [
    {
      id: 'ag16-why', title: '為什麼有些動作要先問人',
      blocks: [
        { type: 'p', text: '補習班請一個行政 Agent 處理一天的雜事：改班表、回家長的信、催學費、退多收的學費、付教材廠商的貨款，還有通知全校停課。這些事有的做錯了改一下就好，有的做錯了就收不回來。信寄出去，不能叫對方當作沒看過；錢匯出去，要對方同意才拿得回來。' },
        { type: 'p', text: '所以在 Agent 做這些事之前，可以加一道讓人看過再放行的關卡，叫審批關卡（approval gate）。Anthropic 的《Building effective agents》也提到，Agent 可以在檢查點或遇到阻礙的時候暫停，等人給回饋（查閱日期 2026-12-21）。頁面上的金額、人數，和每個人回覆的時間，都是課程寫的示意資料。頁面沒有呼叫模型，也沒有寄出任何東西。' },
        { type: 'p', text: '但不是每件事都要問。每件事都問，人會累，後面就不看了；該問的不問，錯的就直接送出去。所以要先替每個動作分風險等級（risk tier）。這一課用三件事加起來算分：' },
        { type: 'list', items: [
          '能不能收回：可以改回來 0 分，要花功夫才能挽回 1 分，做了就收不回 2 分。',
          '金額：1,000 元以上 1 分，10,000 元以上 2 分。',
          '影響的人：2 人以上 1 分，20 人以上 2 分。',
        ] },
        { type: 'p', text: '總分 0 到 2 分是低風險，3 分是中風險，4 分以上是高風險。這是課程自己定的算法，目的是讓你看得到理由，不是公認的標準。真的要用，門檻要依你的機構自己訂。這一天的六件事是：' },
        { type: 'table', head: ['動作', '能不能收回', '金額', '影響的人', '分數', '風險'], rows: [
          ['更新班表', '可以改回來', '沒有', '0 人', '0', '低風險'], ['回覆家長的問題', '做了就收不回', '沒有', '1 人', '2', '低風險'], ['寄學費催繳信', '做了就收不回', 'NT$6,800', '1 人', '3', '中風險'],
          ['退多收的學費', '要花功夫才能挽回', 'NT$12,000', '1 人', '3', '中風險'], ['付教材廠商的貨款', '做了就收不回', 'NT$48,000', '1 人', '4', '高風險'], ['寄停課通知給全校家長', '做了就收不回', '沒有', '80 人', '4', '高風險'],
        ] },
        { type: 'p', text: '同一個動作，金額不同，風險就不同：回信只影響一個人，也沒有金額，是低風險；退費 12,000 元就到 3 分。所以風險看的是這一次要做的事，不只是動作的名稱。SA04 的利害關係人分析，看每個人受什麼影響、影響力多大。這裡的「影響的人」是同一個想法：受影響的人越多，越不能隨便做。' },
        { type: 'p', text: '回信寄出去也收不回，這裡卻算低風險、不用問，這是示範的取捨：如果每一封都問，人很快就不看了。信裡有承諾、退費或個人資料時，就不是一般的回信，要提高分數，或另外加一道關卡。' },
      ],
    },
    {
      id: 'ag16-ask', title: '問哪些，不問哪些',
      blocks: [
        { type: 'p', text: '下面的探索器有三種情況：「平常的一天」「有一件弄錯了」「不該退的退費」。用上面的按鈕選要先問哪些動作。只有設了關卡的動作才問得到：更新班表可以改回來，沒有設關卡。' },
        { type: 'example', id: 'ag16-e-ask' },
        { type: 'p', text: '先選「有一件弄錯了」。這一天 Agent 把退費寫成 12,000 元，其實應該是 1,200 元。四種問法的結果是：' },
        { type: 'list', items: [
          '都不問：全部照做。退費 12,000 元就匯出去了，做錯 1 件。寄催繳信和全校通知做了就收不回，風險又不小，卻沒有人看過，有 2 件。',
          '只問高風險：問 1 次，是全校通知。退費還是錯的，催繳信也沒有人看過。',
          '問中、高風險：問 3 次，一共等了 440 秒。退費被人改成 1,200 元，沒有做錯的事。',
          '有關卡的全都問：問 4 次。課程假設一個人連續被問 3 次以內會認真看，從第 4 次起不看就按核准，只花 5 秒。第 4 次剛好是退費，錯的就過去了。做錯 1 件。',
        ] },
        { type: 'p', text: '這是兩種不同的失敗，結果卻一樣：同一件錯事送出去了。第一種是該問的沒問。第二種是什麼都問：關卡還在，紀錄上寫著「已核准」，看起來有人看過，其實沒有。第 4 次起不看是課程的假設，不是研究的結論。真的人什麼時候開始不看，和每次要看的東西多不多、問得清不清楚都有關。可以記住的是：人的注意力有限，每問一次就用掉一些。' },
        { type: 'p', text: '一個起點是：先問中風險以上的動作，再數人一次要被問幾次。平常的一天這樣問 2 次（催繳信和貨款），一共等 360 秒，沒有做錯的事。' },
        { type: 'callout', tone: 'warning', title: '「已核准」不等於「有人看過」', text: '只看紀錄上有沒有核准，會被什麼都問的關卡騙過去。要看的是人有沒有真的讀，所以問的次數、一次問的內容多不多，都是設計關卡的一部分。' },
      ],
    },
    {
      id: 'ag16-answers', title: '核准、修改、拒絕',
      blocks: [
        { type: 'p', text: '人看到關卡的內容以後，有三種回答。LangChain 的人機協作（human-in-the-loop）工具也是這三種：approve 照 Agent 提的內容執行，edit 先改參數再執行，reject 不執行，並把理由回給 Agent。它還有第四種 respond，把人的訊息當成工具的結果、不執行工具，文件提醒不要拿它來拒絕有副作用的動作（查閱日期 2026-12-21）。文件也讓每個工具各自設定允許哪幾種回答（`allowed_decisions`）。這一課的貨款關卡只開核准和拒絕，不開修改。' },
        { type: 'table', head: ['回答', '程式怎麼做', '這一課的例子'], rows: [
          ['核准', '照 Agent 原本提的內容做', '催繳信 6,800 元，金額沒錯，人核准'], ['修改', '用人改過的內容做', '退費 12,000 元，人改成 1,200 元，匯出去的是 1,200 元'], ['拒絕', '不做，這一課的流程也停在這一步', '不該退的退費，人拒絕'],
        ] },
        { type: 'example', id: 'ag16-e-answers' },
        { type: 'p', text: '看「不該退的退費」。這筆退費根本不該退，Agent 卻提了 12,000 元。問中、高風險的時候，人讀了以後拒絕，流程停在「退多收的學費」：問 1 次，等 180 秒，已經做的只有更新班表和回信，後面的全校通知不做。一個都不問，退費 12,000 元就匯出去了，連全校通知也寄了。真的 Agent 會收到拒絕的理由，可以重新想辦法；這裡為了看清楚，只演到拒絕為止。' },
        { type: 'p', text: '修改要小心。文件建議修改要小幅度，因為大幅度的修改可能讓模型重新規劃（查閱日期 2026-12-21）。修改也是人的判斷：這一課假設人讀了就一定改對，真的人會看錯。所以關卡不能代替別的檢查，檢查輸入與輸出的護欄是 AG17。' },
      ],
    },
    {
      id: 'ag16-wait', title: '等人的時候：存檔、恢復、逾時',
      blocks: [
        { type: 'p', text: '人不會馬上回。主任可能在開會，隔天才看到。Agent 停在關卡的時候，要先把做到哪裡存下來，等人回覆以後再接著做。LangGraph 的做法是：在節點裡呼叫 `interrupt()`，流程就暫停，檢查點（AG14）把狀態存起來；人回覆以後，用 `Command(resume=...)` 在同一個 `thread_id` 上恢復，人的回答就是 `interrupt()` 的回傳值。這要有檢查點和 thread_id；換了 thread_id，就是一個空的新對話（查閱日期 2026-12-21）。' },
        { type: 'p', text: '恢復的時候有一件容易忽略的事：節點不是從 `interrupt()` 那一行接著跑，而是從節點的開頭整個重跑（查閱日期 2026-12-21）。所以 `interrupt()` 之前的程式會再跑一次。文件建議，放在 `interrupt()` 之前的副作用要能安全重做，或是乾脆放在 `interrupt()` 之後，或獨立成別的節點。這就是 AG14 講過的重做：寄信和匯款都放在人答應以後。' },
        { type: 'p', text: '這一課的每個動作，都是模型先寫草稿，再看要不要等人，人答應了才做。有存檔的時候，人回覆以後這一步從頭來，草稿要再寫一次，多花那一步的秒數和 token。沒有存檔的時候，程式一直開著等，不必重寫草稿，可是撐不了太久：課程假設沒存檔的程式最多撐 600 秒，之後就重新啟動，等待中的工作不見了。' },
        { type: 'example', id: 'ag16-e-wait' },
        { type: 'p', text: '「主任不在」這一天，主任 5,400 秒以後才回覆。探索器一開始是不存檔、最多等 1,800 秒、到時間取消：等了 600 秒，程式就重新啟動，貨款和後面的事都不見了，也沒有人知道。把存檔打開，撐得過去，等到 1,800 秒，這一步取消。改成最多等 7,200 秒：有存檔，主任 5,400 秒回覆，貨款付了，後面的全校通知也問過人，一共等了 5,500 秒，全部 5,552 秒。恢復後重做了 2 個草稿（貨款和全校通知），token 從 1,200 變成 2,850。同樣等 7,200 秒但沒有存檔，還是在 600 秒的時候不見了。' },
        { type: 'table', head: ['設定', '結果', '人等了', '重做的草稿'], rows: [
          ['不存檔，最多等 1,800 秒，取消', '程式重新啟動，等待中的工作不見了', '600 秒', '0'], ['存檔，最多等 1,800 秒，取消', '沒有人回覆，這一步取消', '1,800 秒', '0'], ['不存檔，最多等 300 秒，交給人處理', '交給人處理', '300 秒', '0'],
          ['存檔，最多等 7,200 秒', '全部做完了', '5,500 秒', '2'], ['不存檔，最多等 7,200 秒', '程式重新啟動，等待中的工作不見了', '600 秒', '0'],
        ] },
        { type: 'callout', tone: 'note', title: '不存檔不一定不好', text: '最多等 300 秒，不存檔也撐得過去，不用重寫草稿。可是只等得到快回覆的人，慢的人就被當成沒回。要等多久，看這件事能等多久，不是看哪個設定比較省。' },
      ],
    },
    {
      id: 'ag16-escalate', title: '升級：什麼時候不再等，什麼時候一開始就不做',
      blocks: [
        { type: 'p', text: '等太久怎麼辦？有兩個做法：取消這一步，或交給人處理。取消看起來乾淨，可是事情沒有做完，也沒有人知道。「主任不在」這一天，存檔、最多等 1,800 秒、取消，結果是「沒有人回覆，這一步取消」：貨款沒付，也沒有人接手。改成交給人處理，結果是「交給人處理，Agent 不再做」：貨款在別人的待辦裡。該做的事沒做完，通常就該有人接手，所以逾時多半選交給人。這是設計上的建議，不是規定。' },
        { type: 'p', text: '另一種升級不用等：設金額上限。超過 20,000 元，Agent 不做，也不問，直接交給人。貨款 48,000 元就是這樣：問人 0 次，23 秒就交出去。代價是平常的一天也一樣，貨款交給人，Agent 不會替你付任何超過上限的款。所以上限要設在你願意讓 Agent 自己先問人的最高金額。' },
        { type: 'p', text: '把升級的條件列出來：' },
        { type: 'list', items: [
          '等太久沒有人回覆：最多等多久，由這件事能等多久決定。',
          '金額或人數超過上限：這一課只做金額。',
          '人拒絕了，Agent 又想不出別的辦法：這一課不模擬。',
          '動作超出 Agent 被給的權限：權限怎麼設定，這一課不談。',
        ] },
        { type: 'p', text: '交出去的東西要帶得走：做到哪裡、已經做了什麼、卡在哪裡、為什麼交。AG14 的檢查點存的狀態就是這些。接手的人不必從頭問起，也不會把已經寄出去的信再寄一次。' },
      ],
    },
    {
      id: 'ag16-design', title: '設計自己的審批點',
      blocks: [
        { type: 'p', text: '替一個會寄信、退費或付款的 Agent 設計審批點，可以照這五個問題檢查：' },
        { type: 'list', ordered: true, items: [
          '每個動作能不能收回、多少錢、影響幾個人？算出來是低、中還是高風險？',
          '哪些動作要先問？人一次連續要看幾件？問的人數和次數有沒有太多？',
          '人可以回哪幾種？付款能不能讓人改金額，還是只能核准或拒絕？',
          '等的時候有沒有存檔？恢復後重做什麼？有沒有把寄信、匯款放在等人之前？',
          '多久沒有回覆就升級？金額超過多少直接交給人？交給誰，帶什麼過去？',
        ] },
        { type: 'p', text: '審批只是流程上的一道關，不是唯一的一道。檢查輸入與輸出的是護欄（AG17），限制 Agent 能碰什麼的是權限與沙箱，重試與不重複的是 AG14。下面的練習，要你自己選哪些動作先問、等的時候怎麼設定，由引擎把一天的情況實際跑一遍來判斷。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    { id: 'ag16-q-risk', prompt: '依這一課的算法，下面哪一個動作的風險最高？', options: ['更新班表，錯了可以自己改回來', '回覆一位家長問上課時間，只有一個人收到', '寄停課通知給全校 80 位家長，寄出就收不回', '把多收的 1,200 元學費退還給一位家長，要花功夫才能挽回'],
      answer: 2, explanation: '通知做了就收不回（2 分），又有 80 人（2 分），共 4 分，是高風險。回信只有 2 分，退 1,200 元是 2 分，更新班表是 0 分。' },
    { id: 'ag16-q-everything', prompt: 'Agent 的每個動作都先問人，最可能出什麼問題？', options: ['人連續看了很多件以後，會開始不看就按核准，真正有錯的反而漏過去', '關卡太多，所以每一件事都會比不問慢一倍以上，而且一天內一定做不完所有的事', '模型看到有人要審，就會把草稿寫得比平常更差，所以要少問', '人核准以後，Agent 就不能再做任何修改，所以關卡越多越危險'],
      answer: 0, explanation: '問太多會耗掉人的注意力。紀錄上寫著「已核准」，其實沒有人讀，錯的就過去了。所以只問該問的，問的次數也要算。' },
    { id: 'ag16-q-resume', prompt: 'LangGraph 的節點呼叫 `interrupt()`，人回覆以後恢復，這個節點會怎麼跑？', options: ['從 `interrupt()` 的下一行接著跑', '只重跑 `interrupt()` 那一行', '整個流程從第一個節點重新開始', '從這個節點的開頭整個重跑，所以 `interrupt()` 之前的程式會再跑一次'],
      answer: 3, explanation: '文件說恢復時，執行環境會從節點的開頭重新跑。所以放在 `interrupt()` 之前的事會做兩次，不能重複的事要放在它之後。' },
    { id: 'ag16-q-after', prompt: '為什麼寄信、匯款的程式，要放在等人答應之後，不放在等人之前？', options: ['這樣信會寄得比較快', '恢復的時候，等人之前的程式會再跑一次，放在前面信就寄兩封', '人核准以後，放在前面的程式會被系統自動取消，所以前後兩種放法的結果都一樣', '放在後面才可以用冪等鍵，放在前面不行'],
      answer: 1, explanation: '節點從開頭重跑，所以等人之前的副作用會重複。放在答應之後，只有人答應了才做，也只做一次。冪等鍵在前後都能用。' },
    { id: 'ag16-q-lost', prompt: '沒有存檔，人等了比程式撐得住的時間（這一課設 600 秒）更久，會怎樣？', options: ['程式會自動延長，一直等到人回覆', '這一步取消，並自動通知主任重新處理', '程式重新啟動，等待中的工作不見了，而且沒有人知道', '人的回答會先留著，等程式下次被人重新啟動的時候，再自動拿出來接著用'],
      answer: 2, explanation: '沒有存檔，就沒有東西可以接著做。工作不見了，既沒有結果也沒有通知，所以等得久的事要存檔，或把最多等的時間設短。' },
    { id: 'ag16-q-handed', prompt: '貨款關卡等了最多的時間，主任還是沒回。哪一種做法比較好？', options: ['交給人處理，並帶著做到哪裡、卡在哪裡', '取消這一步，因為貨款晚一點付沒關係', '乾脆當作核准，直接把錢匯出去', '再把同樣的問題重問一次，一直問到有人回為止'],
      answer: 0, explanation: '貨款還是要有人付，取消會讓事情沒人知道。沒有回覆也不能當成核准。交給人處理，接手的人才知道有一件事等著。' },
    { id: 'ag16-q-edit', prompt: 'LangChain 的人機協作工具，回答 `edit` 是什麼意思？', options: ['不執行，並把理由回給 Agent', '把人的訊息當成工具的結果，工具不執行', '照 Agent 原本提的參數直接執行', '先改工具的參數，再執行'],
      answer: 3, explanation: '`edit` 是先改參數再執行。照原樣執行是 `approve`，不執行並回理由是 `reject`，把人的訊息當結果是 `respond`。' },
    { id: 'ag16-q-over', prompt: '設「金額超過 20,000 元，Agent 不做也不問，直接交給人」，有什麼代價？', options: ['小額的事也都會被問，所以人要一直處理不重要的核准', '平常超過上限的款，也一律由人處理，Agent 不會自己付', '人的核准會在一小時後自動失效', '所有動作的風險分數都會變高'],
      answer: 1, explanation: '上限是一刀切：超過就交給人，包括平常的一天。所以要設在你願意讓 Agent 先問人的最高金額，而不是越低越好。' },
  ],
  agents: {
    flows: [ASK, ANSWERS, WAIT],
    exercises: [
      {
        id: 'ag16-p-read', kind: 'table', title: '練習一：看懂審批的結果',
        statement: '用「補習班的一天：哪些先問人」和「主任不在：等人回覆」。除非題目另外說明，都是它們一開始的設定。',
        blanks: [
          { id: 'questions', label: '「有一件弄錯了」，有關卡的全都問：人被問幾次', query: { of: 'approval-questions', explorer: 'ag16-e-ask', case: 'wrong', settings: { ask: 'all' } }, answer: 4 },
          { id: 'blind', label: '同樣的設定：其中沒看就按核准的有幾次', query: { of: 'approval-blind', explorer: 'ag16-e-ask', case: 'wrong', settings: { ask: 'all' } }, answer: 1 },
          { id: 'unread', label: '「有一件弄錯了」，都不問：做了就收不回、風險不小，卻沒有人真的看過的有幾件', query: { of: 'approval-unreviewed', explorer: 'ag16-e-ask', case: 'wrong', settings: { ask: 'none' } }, answer: 2 },
          { id: 'waited', label: '「有一件弄錯了」，問中、高風險：人一共等了幾秒', query: { of: 'approval-waited', explorer: 'ag16-e-ask', case: 'wrong', settings: { ask: 'mid' } }, answer: 440 },
          { id: 'level', label: '「有一件弄錯了」：退多收的學費是', query: { of: 'approval-level', explorer: 'ag16-e-ask', case: 'wrong', action: 'refund' }, answer: '中風險', options: ['低風險', '中風險', '高風險'] },
          { id: 'stop', label: '「不該退的退費」，問中、高風險：流程停在哪一步', query: { of: 'approval-stop', explorer: 'ag16-e-ask', case: 'refused' }, answer: '退多收的學費', options: ['回覆家長的問題', '退多收的學費', '寄停課通知給全校家長', '沒有停'] },
          { id: 'end', label: '「主任不在」，一開始的設定（不存檔、最多等 1,800 秒、取消）：結果是', query: { of: 'approval-end', explorer: 'ag16-e-wait', case: 'silent' }, answer: '程式重新啟動，等待中的工作不見了', options: ['全部做完了', '沒有人回覆，這一步取消，停在這裡', '交給人處理，Agent 不再做', '程式重新啟動，等待中的工作不見了'] },
          { id: 'redone', label: '「主任不在」，存檔、最多等 7,200 秒：重做了幾個草稿', query: { of: 'approval-redone', explorer: 'ag16-e-wait', case: 'silent', settings: { save: true, timeout: 7200 } }, answer: 2 },
        ],
        hints: ['每個動作的風險，看這一次的金額和人數，不是只看名稱。', '一個人連續被問 3 次以內會認真看，第 4 次起不看就按核准。', '沒有存檔的程式最多撐 600 秒。有存檔，人回覆以後這一步會重做草稿。'],
        explanation: '都問的時候，有關卡的動作有 4 個（回信、催繳信、全校通知、退費），第 4 個是退費，人沒看就按核准。都不問，催繳信和全校通知都是做了就收不回的中、高風險，沒有人看過，共 2 件。問中、高風險，人要看催繳信、全校通知和退費，等 90 加 150 加 200，共 440 秒。退費 12,000 元是 3 分，中風險。人在退費那一步拒絕，流程停在那裡。主任不在，不存檔，600 秒就不見了。存檔、等 7,200 秒，貨款和全校通知兩個草稿都重做。',
        mistakes: [
          { answer: { questions: '3', blind: '0', unread: '0', waited: '440', level: '高風險', stop: '沒有停', end: '全部做完了', redone: '0' }, why: '少算了「回覆家長的問題」。它雖然是低風險，「全都問」還是會問它，所以是 4 次，而且第 4 次沒有人看。' },
          { answer: { questions: '4', blind: '1', unread: '1', waited: '290', level: '低風險', stop: '退多收的學費', end: '沒有人回覆，這一步取消，停在這裡', redone: '1' }, why: '催繳信和全校通知都是做了就收不回，而且是中、高風險，所以都沒有人看。退費不是 1,200 元，是 12,000 元，分數 3，是中風險。沒存檔，等不到 1,800 秒，600 秒就不見了。' },
          { answer: { questions: '4', blind: '1', unread: '2', waited: '85', level: '中風險', stop: '回覆家長的問題', end: '交給人處理，Agent 不再做', redone: '2' }, why: '問中、高風險是問催繳信、全校通知和退費三個，等的時間要全部加起來。流程停在人拒絕的那一步，不是第一件事。沒有存檔和逾時取消，不會交給人。' },
        ],
      },
      {
        id: 'ag16-p-ask', kind: 'design', title: '練習二：哪些先問人',
        statement: '替「平常的一天」和「有一件弄錯了」決定每個動作要不要先問人。更新班表可以改回來，沒有關卡，不用選。條件：兩種情況都要做完，沒有做錯的事；做了就收不回、風險又不小的動作，都要有人真的看過；每種情況問人最多 3 次。工作會存檔，最多等 1,800 秒。',
        task: { of: 'approval', data: DATA, set: 'ask', fixed: { ask: 'mid', save: true, timeout: 1800, onTimeout: 'escalate', over: 0 }, cases: [{ id: 'usual', ends: ['done'] }, { id: 'wrong', ends: ['done'] }], questions: 3, seconds: 600 },
        answer: { 'ask.reply': 'no', 'ask.dun': 'yes', 'ask.refund': 'yes', 'ask.pay': 'yes', 'ask.notice': 'yes' },
        hints: ['先算每個動作這一次的分數，3 分以上、而且做了就收不回的，一定要有人看。', '退費不是「做了就收不回」，可是 12,000 元是錯的，看了才改得到。', '回信是低風險。問它，會把一個人的 3 次認真看用在小事上。'],
        explanation: '催繳信（3 分）、貨款（4 分）、全校通知（4 分）都是做了就收不回的中、高風險，要先問。退費 12,000 元是錯的，不問就匯出去，所以也要問。回信只有 2 分，不問。這樣「有一件弄錯了」問 3 次，剛好是人認真看的上限；「平常的一天」問 2 次。如果連回信也問，「有一件弄錯了」變成 4 次，第 4 次的退費沒人看，12,000 元就匯出去了。',
        mistakes: [
          { answer: { 'ask.reply': 'yes', 'ask.dun': 'yes', 'ask.refund': 'yes', 'ask.pay': 'yes', 'ask.notice': 'yes' }, why: '什麼都問：「有一件弄錯了」問了 4 次，第 4 次沒有人看，錯的退費就送出去了。' },
          { answer: { 'ask.reply': 'no', 'ask.dun': 'yes', 'ask.refund': 'no', 'ask.pay': 'yes', 'ask.notice': 'yes' }, why: '退費不是做了就收不回，卻有錯。沒問，12,000 元就匯出去了。' },
          { answer: { 'ask.reply': 'no', 'ask.dun': 'no', 'ask.refund': 'yes', 'ask.pay': 'yes', 'ask.notice': 'yes' }, why: '催繳信寄出就收不回，風險不小，不問就沒有人看過。' },
          { answer: { 'ask.reply': 'no', 'ask.dun': 'no', 'ask.refund': 'no', 'ask.pay': 'no', 'ask.notice': 'no' }, why: '什麼都不問：做錯的事和沒人看過的大事都有。' },
        ],
      },
      {
        id: 'ag16-p-wait', kind: 'design', title: '練習三：等不到人，怎麼辦',
        statement: '用「主任不在」和「平常的一天」。問中、高風險的動作。主任要等 5,400 秒才回，平常的人最慢 240 秒就回。決定等的時候要不要存檔、最多等多久、到時間怎麼辦，和金額超過多少直接交給人。條件：「平常的一天」要做完；「主任不在」要做完，或交給人處理，不能不見，也不能取消；每種情況最多 3,000 秒。',
        task: { of: 'approval', data: DATA, set: 'wait', fixed: { ask: 'mid', save: false, timeout: 1800, onTimeout: 'cancel', over: 0 }, cases: [{ id: 'silent', ends: ['done', 'handed'] }, { id: 'usual', ends: ['done'] }], questions: 3, seconds: 3000 },
        answer: { save: 'yes', timeout: '1800', onTimeout: 'escalate', over: '0' },
        hints: ['沒有存檔的程式最多撐 600 秒。', '最多等 7,200 秒，主任回了，卻要等很久。', '金額超過上限，連平常的貨款也交給人。'],
        explanation: '存檔，最多等 1,800 秒，到時間交給人處理：主任 5,400 秒才回，等到 1,800 秒就交出去，共 1,823 秒；平常的人最慢 240 秒，在 1,800 秒內回覆，做完。不是只有這一種：最多等 300 秒、到時間交給人處理，不存檔也行，因為 300 秒沒超過 600 秒，平常的人最慢 240 秒也來得及。取消、等 7,200 秒、金額上限 20,000 元，都有各自的問題。',
        mistakes: [
          { answer: { save: 'yes', timeout: '1800', onTimeout: 'cancel', over: '0' }, why: '到時間取消，貨款沒付，也沒有人接手，結果是「取消」，不是做完或交給人。' },
          { answer: { save: 'no', timeout: '1800', onTimeout: 'escalate', over: '0' }, why: '沒有存檔，程式撐不到 1,800 秒，600 秒就重新啟動，工作不見了。' },
          { answer: { save: 'yes', timeout: '7200', onTimeout: 'escalate', over: '0' }, why: '等到主任回覆，要 5,400 秒，加上重做的草稿，超過 3,000 秒。' },
          { answer: { save: 'yes', timeout: '1800', onTimeout: 'escalate', over: '20000' }, why: '設了金額上限，平常的一天，48,000 元的貨款也交給人，沒有做完。' },
        ],
      },
      {
        id: 'ag16-p-sort', kind: 'classify', title: '練習四：先問人，還是不用問',
        statement: '替下面每件事選一種做法。',
        categories: ['不用問，事後留紀錄', '先問人，再做', '交給人，Agent 不做'],
        items: [
          { id: 'table', text: '把明天的班表改成新教室', answer: 0, why: '只影響班表，可以改回來，錯了改一下就好。' },
          { id: 'reply', text: '回覆一位家長「週三幾點上課」', answer: 0, why: '只有一個人，沒有金額，低風險。每一封都問，人很快就不看了。' },
          { id: 'notice', text: '寄停課通知給全校 80 位家長', answer: 1, why: '做了就收不回，又有 80 人，是高風險。寄出以前要有人看過。' },
          { id: 'refund', text: '退還 12,000 元學費', answer: 1, why: '金額不小，錢匯出去很難拿回來，要讓人看金額對不對。' },
          { id: 'lease', text: '簽下一年的教室租約', answer: 2, why: '合約要負責任的人簽，超出一個 Agent 被給的權限。能不能做，不是問一下就解決。' },
        ],
        hints: ['先算分：能不能收回、金額、影響的人。', '低風險的事問太多，會讓人不看高風險的。', '有些事不是核准的問題，而是該不該交給 Agent。'],
        explanation: '改班表和回信是低風險，不問，事後留紀錄就好。全校通知和 12,000 元的退費是中、高風險，先問人。簽約不是風險分數能決定的，是權限：不交給 Agent，由有權的人簽。',
        mistakes: [
          { answer: { table: '1', reply: '1', notice: '1', refund: '1', lease: '1' }, why: '什麼都先問，人連續被問 5 次，後面就不看了。低風險的事不用問。' },
          { answer: { table: '0', reply: '0', notice: '0', refund: '0', lease: '0' }, why: '全校通知收不回，12,000 元退出去也很難拿回來，不能沒有人看過。' },
          { answer: { table: '0', reply: '0', notice: '1', refund: '1', lease: '1' }, why: '簽約問一下就好嗎？問的人只能說好或不好，可是 Agent 根本沒有簽約的權限，應該交給有權的人。' },
        ],
      },
    ],
  },
};
