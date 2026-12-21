import type { LessonContent } from '../schema';
import type { FaultCase, FaultTool, FaultsExplorer, FaultsSettings } from '@/lib/agent/faults';

const code = String.raw;

/**
 * AG22 Agent 可靠性：重試與冪等 (python-code, standard library only, and agent-explorer: tool-call-trace, AE1 `faults`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5).
 * A cram school's office agent charges tuition by card, sends a class-cancelled text and looks up textbooks. A call fails before the tool did anything (busy,
 * or the request is wrong for good) or after it did it (the answer is lost, so the caller only sees a timeout). The lesson shows how long to wait, how often to
 * try again and how long to wait between tries (the waits of src/lib/llm/call.ts, which LLM09 teaches), why a request that is wrong is not tried again, what a
 * timeout that is too short does, an idempotency key that comes with every try (AG14 has the rules), a spare tool, a circuit breaker and a plain answer, and the
 * load of many callers that all try again. Who approves is AG16's, what it costs AG23's, tracing AG24's; the graph and its saves are AG14's.
 *
 * Tools, faults, times and tokens are the course's own (示意資料): no service and no model was called, and no program here reaches the network or sleeps (the clock
 * is made up). The same settings give the same run every time; the jitter comes from a fixed seed. tests/ag22-facts.test.ts holds the prose to the engine
 * (src/lib/agent/faults.ts) and runs every program.
 *
 * Sources, read on 2026-12-21: AWS Builder Center, "Timeouts, retries, and backoff with jitter" (https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter,
 * published 2019-12-05; the old address aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ redirects there): retries add load to a service that is already struggling,
 * retries of several layers multiply, backoff with a cap and a limit on the tries, jitter, retries are safe only where a repeat has no side effect (reads) and an idempotency token is for the rest,
 * circuit breakers can make behaviour hard to test and recovery slow, a timeout too low causes retries, based on a high percentile of the latency with some room. Stripe API reference, "Idempotent requests"
 * (https://docs.stripe.com/api/idempotent_requests): API v1 saves the status code and body of the first request with a key, the same key returns the saved response (500 included), the parameters are compared and a
 * different set is an error, a key is up to 255 characters, keys are removed after at least 24 hours, GET and DELETE need no key. Martin Fowler, "Circuit Breaker" (https://martinfowler.com/bliki/CircuitBreaker.html,
 * 2014-03-06): the breaker counts failures, opens at a threshold, rejects calls while open without calling, tries one call after a reset timeout (half-open), closes on success. The names `key_reuse` and the
 * numbers are the lesson's, not any vendor's.
 */
const TOOLS: FaultTool[] = [
  { id: 'pay', label: '刷卡收學費', effect: '一筆扣款', ms: 1200, early: 300, tokens: 90, keyed: true },
  { id: 'sms', label: '簡訊商 A', effect: '一則簡訊', ms: 800, early: 300, tokens: 60 },
  { id: 'sms2', label: '簡訊商 B（備援）', effect: '一則簡訊', ms: 1500, early: 400, tokens: 60 },
  { id: 'stock', label: '查課本庫存', ms: 600, early: 300, tokens: 120 },
];
const PARENTS = ['王媽媽', '陳爸爸', '林媽媽'], BOOKS = ['國二上冊', '國二下冊', '國三上冊'];
const COMMON = { tools: TOOLS, policy: { base: 500, cap: 4000 }, seed: 7, crowd: 40, timeouts: [1000, 2000, 5000], retries: [0, 1, 2, 3, 5], breakers: [0, 2, 3], base: 200, reply: 50, errorTokens: 40 };
const START: FaultsSettings = { timeout: 2000, retries: 1, wait: 'exponential', key: false, retry: 'temporary', backup: false, breaker: 0, degrade: false };
const kase = (c: Omit<FaultCase, 'degraded'> & { degraded?: string }): FaultCase => ({ degraded: '已記下，辦公室明天上班時再處理，並打電話通知。', ...c });
const RETRY: FaultsExplorer = {
  ...COMMON, view: 'faults', id: 'ag22-retry', title: '補習班收學費：失敗以後再試', case: 'busy', settings: START, switches: ['retries', 'wait', 'retry'],
  description: '三位家長的學費要刷卡。換一種情況，再改重試的次數、等待的方式，和哪些錯誤要再試，看每一次呼叫的紀錄。',
  cases: [
    kase({ id: 'busy', label: '閘道連續忙線', text: '刷卡閘道在第 2 次呼叫開始連續忙線 3 次（503），都還沒有扣款，之後恢復。', tool: 'pay', items: PARENTS, faults: [{ tool: 'pay', call: 2, when: 'before', kind: 'temporary', lasts: 3 }] }),
    kase({ id: 'wrong', label: '卡號少一碼', text: '陳爸爸的卡號少填一碼，閘道回 400：這個請求不管試幾次都不會成功。', tool: 'pay', items: PARENTS, faults: [{ tool: 'pay', call: 2, when: 'before', kind: 'permanent' }] }),
    kase({ id: 'read', label: '只是查庫存', text: '查課本庫存的服務在第 1 次呼叫開始連續忙線 2 次。查詢不會改變任何東西。', tool: 'stock', items: BOOKS, faults: [{ tool: 'stock', call: 1, when: 'before', kind: 'temporary', lasts: 2 }] }),
    kase({ id: 'asked', label: '對方要求等 3 秒', text: '簡訊商 A 第 1 次回 429，並要求 3 秒以後再試。', tool: 'sms', items: PARENTS, faults: [{ tool: 'sms', call: 1, when: 'before', kind: 'temporary', asks: 3 }] }),
  ],
};
const TWICE: FaultsExplorer = {
  ...COMMON, view: 'faults', id: 'ag22-twice', title: '扣款做了，回應卻沒回來', case: 'lost', settings: { ...START, retries: 2 }, switches: ['timeout', 'retries', 'key'],
  description: '同樣是逾時，可能是對方還沒做，也可能是做完了卻沒回答。改逾時的長短、重試的次數和冪等鍵，數外面做了幾次。',
  cases: [
    kase({ id: 'lost', label: '做完了，回應遺失', text: '第 2 次呼叫，閘道扣了款，回應卻在路上遺失。', tool: 'pay', items: PARENTS, faults: [{ tool: 'pay', call: 2, when: 'after', kind: 'temporary' }] }),
    kase({ id: 'slow', label: '閘道很慢', text: '第 1 次呼叫，閘道花了 3 秒才扣完款。', tool: 'pay', items: PARENTS, faults: [{ tool: 'pay', call: 1, when: 'slow', kind: 'temporary', ms: 3000 }] }),
    kase({ id: 'unkeyed', label: '簡訊商不認得鍵', text: '簡訊商 A 的第 2 次呼叫，簡訊寄出去了，回應遺失。簡訊商 A 不認得冪等鍵。', tool: 'sms', items: PARENTS, faults: [{ tool: 'sms', call: 2, when: 'after', kind: 'temporary' }] }),
  ],
};
const DOWN: FaultsExplorer = {
  ...COMMON, view: 'faults', id: 'ag22-down', title: '簡訊商掛了：備援、斷路器和降級', case: 'down', settings: { ...START, retries: 2 }, switches: ['retries', 'wait', 'backup', 'breaker', 'degrade'],
  description: '停課要寄簡訊給三位家長，可是簡訊商 A 掛了。看備援、斷路器和降級各做了什麼，以及同時有很多個呼叫者時的負擔。',
  cases: [
    kase({ id: 'down', label: '簡訊商 A 掛了', text: '簡訊商 A 從第 1 次呼叫開始一直忙線（503）。備援的簡訊商 B 正常。', tool: 'sms', backup: 'sms2', items: PARENTS, faults: [{ tool: 'sms', call: 1, when: 'before', kind: 'temporary', lasts: 30 }] }),
    kase({ id: 'both', label: 'A 和 B 都掛了', text: '簡訊商 A 和備援的簡訊商 B 都一直忙線。', tool: 'sms', backup: 'sms2', items: PARENTS, faults: [{ tool: 'sms', call: 1, when: 'before', kind: 'temporary', lasts: 30 }, { tool: 'sms2', call: 1, when: 'before', kind: 'temporary', lasts: 30 }] }),
    kase({ id: 'twice', label: 'A 寄了卻沒回應', text: '簡訊商 A 的第 1 次呼叫，簡訊寄出去了，回應卻遺失；之後 A 一直忙線。備援的簡訊商 B 正常。', tool: 'sms', backup: 'sms2', items: PARENTS, faults: [{ tool: 'sms', call: 1, when: 'after', kind: 'temporary' }, { tool: 'sms', call: 2, when: 'before', kind: 'temporary', lasts: 30 }] }),
  ],
};
const STOPS = ['呼叫成功', '重試的次數用完', '斷路器打開，不再呼叫', '遇到不能重試的錯誤，不再試'];
const SORT = ['可以直接重試', '要先想清楚才能重試', '不要重試'];

export const AG22: LessonContent = {
  lessonId: 'AG22',
  motivation: '補習班的辦公室請 Agent 刷卡收學費、寄停課簡訊。刷卡閘道偶爾忙線，有時扣了款，回應卻沒回來。Agent 該重試嗎？重試太少，學費收不到；重試太多，家長被扣兩次款，簡訊商也被敲得更慘。這一課看失敗有哪幾種、等多久再試、冪等鍵怎麼避免重複，還有備援、斷路器和降級各做什麼。',
  sections: [
    {
      id: 'ag22-why', title: '工具會怎麼失敗',
      blocks: [
        { type: 'p', text: '補習班的辦公室有一個 Agent，要替三位家長做三件事：刷卡收下學期的學費、寄停課簡訊，和查課本庫存。每件事都是呼叫一個工具。工具和網路都不是永遠可靠，所以每一次呼叫都可能失敗。這一課要看失敗以後，程式怎麼做，才不會漏做，也不會多做。' },
        { type: 'p', text: '先分清楚工具做的事，有沒有改變外面的世界。刷卡會扣款，寄簡訊會讓家長的手機響，做了就收不回來，這叫副作用（side effect）。查庫存只是讀，不管做幾次，外面都沒有改變。這一課用的四個工具：' },
        { type: 'table', head: ['工具', '做的事', '外面會改變嗎', '認得冪等鍵嗎（第 4 節說明）'], rows: [
          ['刷卡收學費', '扣一筆款', '會：一筆扣款', '認得'], ['簡訊商 A', '寄一則簡訊', '會：一則簡訊', '不認得'], ['簡訊商 B（備援）', '同樣寄簡訊', '會：一則簡訊', '不認得'], ['查課本庫存', '讀取', '不會', '不需要'],
        ] },
        { type: 'p', text: '工具、故障發生在第幾次呼叫、花的時間和 token，都是課程寫好的示意資料。頁面沒有真的呼叫任何服務，也沒有呼叫模型。' },
        { type: 'p', text: '失敗有三種，差別在兩件事：對方有沒有已經把事情做了，和再試有沒有可能成功。' },
        { type: 'table', head: ['種類', '對方做了嗎', '呼叫的人看到什麼', '再試會怎樣'], rows: [
          ['做之前就失敗，暫時的', '沒有做', '503，暫時忙線', '等一下再試，可能成功'], ['做之前就失敗，永久的', '沒有做', '400，請求本身有誤', '不管試幾次，結果都一樣'], ['做完才失敗，暫時的', '已經做了', '逾時，沒有收到回答', '再試一次，事情就做了第二次'],
        ] },
        { type: 'p', text: '第三種最麻煩。呼叫的人只看到「逾時」（timeout，等不到回答就放棄），和第一種看起來一模一樣。逾時只代表沒有等到回答，不代表對方沒做。LLM09 的狀態碼表已經提醒過這一點，AG03 也說過工具出錯要把錯誤交回去。這一課接著問下一個問題：會改變外面的事的工具，逾時以後該不該再送一次？' },
        { type: 'callout', tone: 'tip', title: '故障注入', text: '想知道程式遇到失敗會怎樣，不能等失敗自己發生。做法是故意讓某一次呼叫失敗，這叫故障注入（fault injection）。後面的探索器都是這樣做的：每一種情況都寫明「哪個工具的第幾次呼叫」失敗，是做之前還是做完才失敗，是暫時的還是永久的。最後一節說怎麼用在你自己的 Agent 上。' },
        { type: 'p', text: '還有一個問題：誰來重試？模型讀到錯誤，可能改好再試，也可能一直送出一模一樣的請求（AG03）。比較穩的做法是把重試寫在程式裡：程式記得這是同一件事，帶同一把鍵，次數用完就停，模型只拿到最後的結果。也要避免疊兩層。官方 SDK 常常內建重試（LLM09），你的程式再包一層，次數就相乘。AWS 的文章也說，好幾層各自重試，次數會一層一層乘上去（查閱日期 2026-12-21）。' },
      ],
    },
    {
      id: 'ag22-s-retry', title: '重試、退避和抖動',
      blocks: [
        { type: 'p', text: '先看最單純的情況：對方暫時忙線。三位家長的學費要依序刷卡，刷卡閘道從第 2 次呼叫起連續忙線 3 次，之後恢復。注意故障算的是「第幾次呼叫」，不是哪一位家長：第 2、3、4 次呼叫都失敗，不管它們是替誰刷的。' },
        { type: 'example', id: 'ag22-retry' },
        { type: 'p', text: '預設只再試 1 次。陳爸爸的第 2、3 次呼叫都失敗，次數用完，他的學費沒收成。林媽媽的呼叫剛好是第 4 次，也遇到忙線，再試一次（第 5 次）才成功。一共呼叫 5 次，花 4.3 秒，三件只做成 2 件。把「失敗以後最多再試幾次」改成 3 次：呼叫 6 次，共 8 秒，三件都完成。' },
        { type: 'p', text: '等多久再試？第一次失敗後等 0.5 秒，之後每次加倍，最長 4 秒。這叫指數退避（exponential backoff）。再試 3 次時，陳爸爸前三次失敗以後，分別等 0.5、1、2 秒，共 3.5 秒，第 4 次呼叫才成功。改成「每次等一樣久」，三次都只等 0.5 秒，整個流程就少 2 秒，是 6 秒。' },
        { type: 'p', text: '為什麼不一直用最短的等待？對方忙線，常常是因為同時太多人在用它。你每隔一下就敲一次門，只會讓它更忙。AWS Builders’ Library 的文章（2019-12-05 發表，查閱日期 2026-12-21）說，重試會替已經吃力的服務增加負擔，讓它更難恢復；它建議退避、設重試的上限，也建議整個系統只選一個地方重試。' },
        { type: 'p', text: '還有一個問題：很多呼叫者同時失敗，又都等同樣久，就會在同一刻一起回來。每個探索器的畫面最後一行，都假設同時有 40 個一模一樣的呼叫者。選「閘道連續忙線」，再試 3 次、指數退避：同一個 0.1 秒內有 40 次重試，全擠在一起。換成抖動（jitter，指數退避之後，再在 0 到那個時間之間隨機取一個值）：同樣的設定，同一個 0.1 秒內最多只有 11 次。AWS 的文章也建議加抖動。抖動是隨機的，可能抽到很短：這一頁的種子，第一次只抽到 5 毫秒。這一頁的種子是固定的，所以每次打開都一樣。' },
        { type: 'p', text: '對方有時會直接說要等多久。選「對方要求等 3 秒」：簡訊商 A 第 1 次回 429（太忙），並要求 3 秒以後再試。照退避只會等 0.5 秒，可是對方要求的更久，就等對方要求的 3 秒，整個流程花 5.7 秒。這是 LLM09 的規則：有 `Retry-After`，至少要等那麼久。' },
        { type: 'p', text: '下面的程式用同樣的算法。時鐘是假的：不真的睡覺，只記下該等幾秒。' },
        { type: 'example', id: 'ag22-e-retry' },
        { type: 'p', text: '前兩行：忙線兩次再成功，等 0.5 和 1.0 秒；一直忙線，試 4 次放棄，等 0.5、1.0、2.0 秒，最後一次失敗以後不必再等。第 3 行是下面要講的永久錯誤。第 4 行對方要求等 3 秒，就等 3 秒。' },
        { type: 'p', text: '再看「卡號少一碼」。閘道回 400，請求本身有誤。這一種不管試幾次、等多久，結果都一樣。預設只重試暫時的錯誤（忙線、逾時），所以陳爸爸只呼叫 1 次就停下來，原因是「遇到不能重試的錯誤，不再試」，其他兩位家長照常完成：共呼叫 3 次，2.7 秒。把「哪些錯誤要再試」改成「每一種都試」，再試 2 次：呼叫 5 次，4.8 秒，結果一模一樣，只多了 2 次呼叫和 2 次錯誤訊息，token 從 470 個變成 550 個。程式最後一行「卡號有誤，每一種都試」就是這樣白白多試了 3 次。' },
        { type: 'p', text: '查詢庫存不一樣。選「只是查庫存」，再試 3 次：呼叫 5 次，3.9 秒，三本都查到，外面改變 0 次。讀取再試最壞只是慢一點，所以安全。寫入的工具就要小心，下一節說。' },
        { type: 'list', items: [
          '只重試可能會好的錯誤：忙線、逾時、對方要求稍後再試。400 這類請求有誤的，不重試。',
          '次數有上限，等待越來越久，最好再加抖動。',
          '重試只放在一個地方，不要每一層都試。',
        ] },
      ],
    },
    {
      id: 'ag22-timeout', title: '逾時：做了，還是沒做？',
      blocks: [
        { type: 'p', text: '現在換一種失敗：閘道把款扣了，回應卻在路上遺失。呼叫的人等了 2 秒什麼都沒收到，只能當作逾時。從外面看，這和「閘道忙線、沒做」一模一樣。' },
        { type: 'example', id: 'ag22-twice' },
        { type: 'p', text: '選「做完了，回應遺失」。第 2 次呼叫，閘道替陳爸爸扣了款，程式等 2 秒逾時，再試，閘道不知道這是同一件事，又扣一次。三位家長的學費，外面扣了 4 次，多出 1 次。程式一共呼叫 4 次，花 6.1 秒，畫面上三件都完成了，錢卻是錯的。' },
        { type: 'p', text: '那就不要重試？把「失敗以後最多再試幾次」改成「不重試」：陳爸爸那一件回報失敗，外面其實已經扣了款。做完 2 件，外面扣款 3 次，另有 1 件「外面做了，卻回報沒做成」。使用者很可能再按一次，又多扣一次。所以重試和不重試都有風險，要靠冪等鍵解決（下一節）。' },
        { type: 'p', text: '逾時要設多久？選「閘道很慢」：這一次閘道要 3 秒才扣完款，逾時是 2 秒。程式在 2 秒放棄，閘道卻還是做完了，重試以後扣了 2 次，共 4 次。把逾時改成 5 秒：只呼叫 3 次，5.4 秒，扣款剛好 3 次。逾時太長也有代價：回到「做完了，回應遺失」，逾時 5 秒時，遺失的那一次要等滿 5 秒，整個流程變成 9.1 秒，扣款還是 4 次。' },
        { type: 'p', text: '設太短更糟。閘道正常要 1.2 秒，逾時設成 1 秒，每一次呼叫都會逾時，閘道卻每一次都做完了。選「做完了，回應遺失」，逾時改成 1 秒，再試 2 次：呼叫 9 次，13.5 秒，一件都沒完成，外面卻扣了 9 次款，其中 6 次是重複的。AWS 的文章也提醒，逾時設太低會引來更多重試，加重對方的負擔；它建議參考對方回應時間的高百分位數，再多留一點餘裕（查閱日期 2026-12-21）。' },
        { type: 'p', text: 'TCP 也是這樣設計。CN09 看過這個例子：送出的 SYN 沒有得到回應，等 1 秒再重送，之後每次加倍。TCP 在傳輸層，只管資料有沒有送到；扣款有沒有做兩次，是應用程式要自己管的事。' },
        { type: 'p', text: '還有一個辦法：重試以前先查。「陳爸爸的學費，剛才扣成功了嗎？」（AG03 說過這裡會再談。）查到已經扣了，就不再扣。可是這需要多一個查詢工具，查詢本身也會失敗，查完和再送之間，狀況也可能變。比較穩的做法是下一節的冪等鍵。' },
      ],
    },
    {
      id: 'ag22-key', title: '冪等鍵：同一件事只做一次',
      blocks: [
        { type: 'p', text: '冪等（idempotent）的意思是同一件事做一次和做很多次，結果一樣。讀取天生如此；扣款不是。冪等鍵（idempotency key）是呼叫的人替「這一件事」取的一個字串，每次重送都帶同一個。對方記得這個字串，看到第二次，就不再做，把第一次的回答再說一次。AG14 的 T 恤訂單用過它，也說了三條規矩：同一件事用同一把；第一次做以前就決定好；對方的系統要認得。' },
        { type: 'p', text: '回到上面的探索器，選「做完了，回應遺失」，把「重送的時候」改成「帶同一把冪等鍵」。第 3 次呼叫是重送，閘道認得這把鍵，只花 0.3 秒，就把第一次的結果再說一次，沒有再扣款：外面扣款 3 次，剛剛好，整個流程 5.2 秒，比沒帶鍵的 6.1 秒還快。' },
        { type: 'p', text: '再選「簡訊商不認得鍵」：簡訊商 A 不認得冪等鍵，程式帶了也沒用，陳爸爸還是收到兩則簡訊，外面共寄了 4 則。鍵只有一半在你這邊，另一半在對方。所以要先看服務有沒有支援。' },
        { type: 'p', text: '下面的程式，閘道會記下每一把鍵和它第一次的內容：' },
        { type: 'example', id: 'ag22-e-key' },
        { type: 'p', text: '這段程式一次只處理一個請求，所以先查有沒有這把鍵、扣款以後再記，沒有問題。真的閘道會同時收到兩個帶同一把鍵的請求：兩個都查不到，兩個都扣款。所以要先把鍵保留下來再扣款，用資料庫的唯一約束或原子操作，讓第二個請求保留失敗。' },
        { type: 'p', text: '前兩行都扣了 2 筆：沒有帶鍵，或者每次重送都換新的鍵，閘道都當成兩件事。第三行同一把鍵，只扣 1 筆，第二次拿到的是第一次的結果（編號還是 1）。第四行同一把鍵卻改了金額，閘道拒絕，不扣款，因為這已經不是同一件事。' },
        { type: 'p', text: 'Stripe 的文件可以當真實的例子（查閱日期 2026-12-21）。API v1 會記下用某把鍵的第一個請求的狀態碼和回應，之後同一把鍵的重送，就回傳記下來的回應，連 500 也一樣；它還會比對參數，鍵一樣、參數不同，就回傳錯誤。鍵最長 255 個字元，不要拿電子郵件這類個人資料當鍵。API v1 的鍵至少 24 小時以後才會被移除，移除以後再用，就當成新的請求。GET 和 DELETE 本來就是冪等的，不必帶鍵。每家服務的規定不同；程式裡的 `key_reuse` 是這一課自己取的名字，不是 Stripe 的。要用哪一家，就看哪一家的文件。' },
        { type: 'callout', tone: 'warning', title: '鍵要從「這一件事」算出來', text: '用嘗試的次數、時間或亂數當鍵，每次重送都不一樣，對方只會當成新的請求。程式裡「每次換新的鍵」那一行就是這樣，仍然扣了 2 筆。鍵要由這一件事決定，例如這一張學費帳單的編號。不要用姓名或電話這類個人資料。' },
        { type: 'p', text: '重複如果已經發生了，只能補償（compensation）：做一件相反的事，例如把多扣的那一筆退款。DB14 的 `ROLLBACK` 可以把同一個資料庫裡的幾個修改一起放棄，可是刷卡閘道和簡訊商是不同的系統，沒有共同的 `ROLLBACK`。有些事也補不回來：簡訊寄出去，收不回來。所以能不重複，就不要靠補償。' },
      ],
    },
    {
      id: 'ag22-s-down', title: '備援、斷路器和降級',
      blocks: [
        { type: 'p', text: '再來是整個服務掛掉。停課要寄簡訊給三位家長，簡訊商 A 從第 1 次呼叫起一直忙線，備援的簡訊商 B 正常。' },
        { type: 'example', id: 'ag22-down' },
        { type: 'p', text: '預設再試 2 次，沒有備援：每位家長 3 次呼叫，中間等 0.5 和 1 秒，三位共 9 次呼叫，7.2 秒，一則都沒寄成。把再試次數調到 5 次，變成 18 次呼叫，要 39.9 秒，結果一樣，全部失敗。對方已經掛了，多試只是多等，也替它添負擔。' },
        { type: 'p', text: '打開「改用備援工具」：每位家長還是先在 A 試滿 3 次，才改用 B。共 12 次呼叫，11.7 秒，三則都寄成，每位家長剛好一則。' },
        { type: 'p', text: 'A 明明掛了，為什麼每一位家長都要先在 A 試滿 3 次？第一位已經知道它掛了。斷路器（circuit breaker）就是處理這件事：連續失敗到一個次數，就先不再呼叫那個工具。Martin Fowler 的說明（2014-03-06 發表，查閱日期 2026-12-21）是：斷路器把呼叫包起來，數失敗的次數；到了門檻就「打開」，打開以後，呼叫直接被拒絕，不會真的去打那個服務；過了一段時間，放一個試探的呼叫過去，成功就關閉，失敗就重新計時。' },
        { type: 'p', text: '把斷路器設成「連續失敗 3 次就不再呼叫」，並且開備援：第一位家長在 A 失敗 3 次，斷路器打開，第二、三位家長直接用 B。共 6 次呼叫（A 3 次，B 3 次），6.9 秒。設成 2 次：5 次呼叫，5.6 秒，A 只被打了 2 次。這一頁的斷路器只在一次工作裡計算，真的系統常讓很多個請求共用一個。' },
        { type: 'example', id: 'ag22-e-breaker' },
        { type: 'p', text: '程式用假的時鐘。第 0、5 秒失敗，第 10 秒是連續第 3 次失敗，斷路器打開。第 15、20、25 秒直接略過，不呼叫。第 30 秒，離打開已經 20 秒，轉成半開，放一次呼叫過去，還是失敗，又打開。第 50 秒再試探，這時服務已經恢復，成功，斷路器關閉，第 55 秒照常呼叫。呼叫 6 次，略過 6 次。' },
        { type: 'p', text: '斷路器不是越多越好。AWS 的文章提醒，斷路器常被推薦，可是會讓系統的行為更難測試，也可能讓恢復變慢，它比較傾向在本地限制重試（查閱日期 2026-12-21）。要不要用，看你的系統有多少個呼叫者共用同一個服務。' },
        { type: 'p', text: '很多呼叫者同時遇到這件事，差別更大。簡訊商 A 掛了，同時有 40 個一模一樣的呼叫者，再試 5 次、沒有斷路器：打給 A 的呼叫共 720 次。開備援，加上「連續失敗 3 次」的斷路器：只有 120 次。' },
        { type: 'p', text: '備援也不是白吃的午餐。選「A 寄了卻沒回應」：A 把簡訊寄出去了，回應卻遺失，之後 A 一直忙線。程式改用 B，王媽媽就收到兩則簡訊，一則來自 A，一則來自 B。外面共寄了 4 則，應該是 3 則。B 不知道 A 做過什麼，冪等鍵在不同的服務之間沒有用。' },
        { type: 'p', text: '最後是降級（degrade）。選「A 和 B 都掛了」：備援也失敗。打開「降級」，程式照實回答「已記下，辦公室明天上班時再處理，並打電話通知」，而不是報錯，也不是假裝寄成功。降級的結果是「降級」，不是「完成」：做成的件數還是 0。降級的回答一定要誠實，事情也要真的有人接手。' },
      ],
    },
    {
      id: 'ag22-test', title: '用故障注入檢查你的 Agent',
      blocks: [
        { type: 'p', text: '把前面的設定放在一起，看每一個保護什麼，也要付出什麼：' },
        { type: 'table', head: ['設定', '保護什麼', '代價或風險'], rows: [
          ['逾時', '不會永遠等下去', '太短，正常的呼叫也失敗；太長，卡很久'], ['重試與退避', '暫時的失敗', '對方已經很忙，重試會加重；寫入的工具會重複'], ['只重試暫時的錯誤', '不白費力氣', '程式要分得出錯誤的種類'],
          ['冪等鍵', '逾時以後重送，不會重複', '對方要認得；鍵要由這一件事算出來'], ['備援', '主要工具掛了，還是做得完', '兩個服務之間沒有共同的鍵，可能重複'], ['斷路器', '不再敲一個壞掉的服務', '要設門檻和恢復的時間，可能擋掉已經恢復的服務'],
          ['降級', '使用者得到誠實的答案', '事情沒做完，要有人接手'],
        ] },
        { type: 'p', text: '怎麼知道設得對不對？故意讓它失敗。對每個會改變外面的工具，列出幾種故障：第幾次呼叫失敗、做之前還是做完才失敗、暫時還是永久，然後各跑一遍，看這幾個數字：' },
        { type: 'list', items: [
          '做成幾件，應該幾件。',
          '外面做了幾次，應該幾次；多做的是重複。',
          '外面做了，卻回報沒做成的有幾件。',
          '呼叫了幾次，花了多少秒、多少 token。',
        ] },
        { type: 'p', text: '最重要的是「外面做了幾次」要和該做的次數一樣，不多也不少。畫面顯示完成，不代表外面是對的，所以兩個探索器都把這一行放在最前面。換你的 Agent，也要這樣檢查：' },
        { type: 'list', ordered: true, items: [
          '這個工具是讀，還是寫？做兩次會怎樣？',
          '它認得冪等鍵嗎？鍵是由這一件事算出來的嗎？',
          '哪些錯誤再試也沒用？程式分得出來嗎？',
          '重試放在哪一層？是不是只有一層？',
          '對方掛了，我的 Agent 最多等多久、打幾次？最後告訴使用者什麼？',
        ] },
        { type: 'callout', tone: 'note', title: '這一課沒有談的', text: '花多少錢和時間是 AG23（Agent 成本與延遲）的內容，把每一次呼叫記下來再追查原因是 AG24（Agent 追蹤與除錯），在中間請人核准是 AG16（人機協作與審批）。下面兩題程式練習，一題算一件工作的重送與結果，一題寫斷路器。' },
      ],
    },
  ],
  examples: [
    { id: 'ag22-e-retry', title: '重試與等待時間（假的時鐘）', description: '指數退避：第一次等 0.5 秒，每次加倍，最長 4 秒；對方要求等得更久，就等對方要求的。時鐘是假的，不真的睡覺。最後一段，連請求本身有誤也一直重試。', code: { Python: code`BASE, CAP = 0.5, 4.0
RETRYABLE = {429, 500, 503, 'timeout'}          # 暫時的：等一下可能就好了

def wait_for(n, asked=0):
    """第 n 次失敗以後等幾秒：指數退避，最長 CAP；對方要求等得更久，就等對方要求的。"""
    return max(min(CAP, BASE * 2 ** (n - 1)), asked)

def call_with_retry(replies, retries, only_temporary=True):
    """replies：對方依序的回應 (狀態, 要求等幾秒)，用完就一直重複最後一個。假的時鐘：不真的睡覺，只記下等了多久。"""
    waits = []
    for n in range(1, retries + 2):
        status, asked = replies[min(n, len(replies)) - 1]
        if status == 200:
            return '成功', n, waits
        if only_temporary and status not in RETRYABLE:
            return f'不重試，{status}', n, waits
        if n > retries:
            return '放棄', n, waits
        waits.append(wait_for(n, asked))

SCENES = {
    '忙線兩次': [(503, 0), (503, 0), (200, 0)],
    '一直忙線': [(503, 0)],
    '卡號有誤': [(400, 0)],
    '要求等 3 秒': [(429, 3), (200, 0)],
}
for name, replies in SCENES.items():
    result, tries, waits = call_with_retry(replies, retries=3)
    print(f'{name}：{result}，試了 {tries} 次，等 {waits} 秒')

# 每一種錯誤都重試：400 不會因為多試幾次就變好，只是白等
result, tries, waits = call_with_retry(SCENES['卡號有誤'], retries=3, only_temporary=False)
print(f'卡號有誤，每一種都試：{result}，試了 {tries} 次，等 {waits} 秒')` }, output: "忙線兩次：成功，試了 3 次，等 [0.5, 1.0] 秒\n一直忙線：放棄，試了 4 次，等 [0.5, 1.0, 2.0] 秒\n卡號有誤：不重試，400，試了 1 次，等 [] 秒\n要求等 3 秒：成功，試了 2 次，等 [3] 秒\n卡號有誤，每一種都試：放棄，試了 4 次，等 [0.5, 1.0, 2.0] 秒\n" },
    { id: 'ag22-e-key', title: '冪等鍵：同一件事只扣一次', description: '閘道是程式裡的一個物件，沒有連到任何地方。第一次呼叫的回答遺失，用戶端再送一次。比較不帶鍵、每次換新的鍵、同一把鍵，和同一把鍵卻改了內容。', code: { Python: code`class Gateway:
    """刷卡閘道（示意）：記下每一筆扣款。帶鍵的請求，同一把鍵只扣一次，並記住第一次的回答。"""
    def __init__(self):
        self.charges, self.saved = [], {}

    def charge(self, card, amount, key=None):
        if key is not None and key in self.saved:
            first, answer = self.saved[key]
            if first != (card, amount):
                return {'error': 'key_reuse'}         # 同一把鍵卻換了內容：拒絕，不扣款
            return answer                             # 同一件事：回第一次的答案，不再扣款
        self.charges.append((card, amount))
        answer = {'ok': True, 'charge_no': len(self.charges)}
        if key is not None:
            self.saved[key] = ((card, amount), answer)
        return answer

def pay_with_one_retry(gateway, key_for_try):
    """第一次的回答在路上遺失，用戶端只看到逾時，所以再送一次。key_for_try(n)：第 n 次用哪一把鍵。"""
    gateway.charge('4000-xxxx', 18000, key_for_try(1))   # 對方扣了款，回答沒有收到
    return gateway.charge('4000-xxxx', 18000, key_for_try(2))

g = Gateway()
pay_with_one_retry(g, lambda n: None)
print('不帶鍵：扣款', len(g.charges), '筆')

g = Gateway()
pay_with_one_retry(g, lambda n: f'try-{n}')
print('每次換新的鍵：扣款', len(g.charges), '筆')

g = Gateway()
answer = pay_with_one_retry(g, lambda n: 'bill-20260207')
print('同一把鍵：扣款', len(g.charges), '筆，第二次拿到', answer)

g = Gateway()
g.charge('4000-xxxx', 18000, 'bill-20260207')
print(f"同一把鍵，卻改了金額：{g.charge('4000-xxxx', 20000, 'bill-20260207')}，扣款 {len(g.charges)} 筆")` }, output: "不帶鍵：扣款 2 筆\n每次換新的鍵：扣款 2 筆\n同一把鍵：扣款 1 筆，第二次拿到 {'ok': True, 'charge_no': 1}\n同一把鍵，卻改了金額：{'error': 'key_reuse'}，扣款 1 筆\n" },
    { id: 'ag22-e-breaker', title: '斷路器：關閉、打開、半開', description: '連續失敗 3 次就打開；打開後 20 秒，放一次試探的呼叫過去。時間用一個假的時鐘，每 5 秒有一件要寄；簡訊商在第 42 秒恢復。', code: { Python: code`class Breaker:
    """斷路器：連續失敗 threshold 次就打開，打開以後不呼叫；過了 reset_after 秒，放一次試探的呼叫過去。"""
    def __init__(self, threshold, reset_after):
        self.threshold, self.reset_after = threshold, reset_after
        self.failures, self.opened_at, self.state = 0, None, '關閉'

    def allow(self, now):
        if self.state == '打開' and now - self.opened_at >= self.reset_after:
            self.state = '半開'                       # 等夠久了：只讓這一次過去
        return self.state != '打開'

    def record(self, ok, now):
        if ok:
            self.failures, self.state = 0, '關閉'
        else:
            self.failures += 1
            if self.state == '半開' or self.failures >= self.threshold:
                self.state, self.opened_at = '打開', now

RECOVERS_AT = 42                                       # 簡訊商在第 42 秒恢復（示意）
breaker, sent, skipped = Breaker(threshold=3, reset_after=20), 0, 0
for now in range(0, 60, 5):                            # 假的時鐘：每 5 秒有一件要寄
    if not breaker.allow(now):
        skipped += 1
        print(f't={now:>2} 斷路器打開，不呼叫')
        continue
    sent += 1
    ok = now >= RECOVERS_AT
    breaker.record(ok, now)
    print(f't={now:>2} 呼叫，{"成功" if ok else "失敗"}，斷路器：{breaker.state}')
print(f'呼叫 {sent} 次，略過 {skipped} 次')` }, output: "t= 0 呼叫，失敗，斷路器：關閉\nt= 5 呼叫，失敗，斷路器：關閉\nt=10 呼叫，失敗，斷路器：打開\nt=15 斷路器打開，不呼叫\nt=20 斷路器打開，不呼叫\nt=25 斷路器打開，不呼叫\nt=30 呼叫，失敗，斷路器：打開\nt=35 斷路器打開，不呼叫\nt=40 斷路器打開，不呼叫\nt=45 斷路器打開，不呼叫\nt=50 呼叫，成功，斷路器：關閉\nt=55 呼叫，成功，斷路器：關閉\n呼叫 6 次，略過 6 次\n" },
  ],
  exercises: [
    {
      id: 'ag22-x-retry', title: '算一件工作的重送',
      statement: '要替一位家長扣一筆款。對方依序給的回應是：`ok`（做了，答覆成功）、`busy`（忙線，什麼都沒做）、`lost`（做了，答覆在路上遺失，只看到逾時）、`bad`（請求有誤，沒做，而且從這一次起，再送還是 `bad`）。程式最多試「再試次數 + 1」次，遇到 `ok` 就停。模式 `temporary` 只重試 `busy` 和 `lost`，遇到 `bad` 不再試；模式 `all` 連 `bad` 也再試，直到次數用完。有帶鍵時，對方做過一次以後，同一件事再來，只回答、不再做。算出呼叫幾次、外面做了幾次，和最後的結果。',
      inputFormat: '共三行。第 1 行：`key` 表示每次重送都帶同一把冪等鍵，而且對方認得；`nokey` 表示沒有。第 2 行：再試次數（整數，從 0 起），和模式 `temporary` 或 `all`，用空白分開。第 3 行：對方依序的回應，用空白分開；用完以後，一直重複最後一個。',
      outputFormat: '三行：`calls` 加呼叫次數，`done` 加外面做了幾次，`result` 加 `ok` 或 `failed`。如果結果是 `failed`，外面卻已經做了至少一次，再印一行 `lost`。輸入不合規定（第 1 行不是 `key` 或 `nokey`、再試次數不是整數或小於 0、模式或回應不認得），只印 `error input`。',
      constraints: ['再試次數最多 8', '回應最多 10 個', '`lost` 是做了，所以外面的次數要加 1，除非有鍵而且已經做過'],
      samples: [{"kind": "normal", "input": "nokey\n2 temporary\nlost ok\n", "output": "calls 2\ndone 2\nresult ok\n", "note": "沒有鍵：第一次已經扣了款（逾時），重送又扣一次"}],
      tests: [{"kind": "normal", "input": "key\n2 temporary\nlost ok\n", "output": "calls 2\ndone 1\nresult ok\n", "note": "有鍵：第二次對方認得，不再扣款"}, {"kind": "normal", "input": "nokey\n2 temporary\nbusy ok\n", "output": "calls 2\ndone 1\nresult ok\n", "note": "忙線是做之前失敗，重送只扣一次"}, {"kind": "edge", "input": "nokey\n0 temporary\nlost\n", "output": "calls 1\ndone 1\nresult failed\nlost\n", "note": "不重試，扣了款卻回報失敗，多印一行 `lost`"}, {"kind": "edge", "input": "nokey\n3 temporary\nbusy\n", "output": "calls 4\ndone 0\nresult failed\n", "note": "回應用完以後一直重複最後一個：試滿 4 次，一次都沒做"}, {"kind": "edge", "input": "nokey\n3 temporary\nbad ok\n", "output": "calls 1\ndone 0\nresult failed\n", "note": "`bad` 只試暫時的錯誤：不重試"}, {"kind": "edge", "input": "nokey\n3 all\nbad ok\n", "output": "calls 4\ndone 0\nresult failed\n", "note": "每一種錯誤都試：`bad` 以後每次都是 `bad`，白試 4 次"}, {"kind": "error", "input": "nokey\n-1 all\nok\n", "output": "error input\n", "note": "重試次數不能是負數"}, {"kind": "error", "input": "key\n1 all\nboom\n", "output": "error input\n", "note": "不認得的回應"}],
      hints: ['先把第 n 次呼叫的回應找出來：超過清單長度就用最後一個，但 `bad` 一旦出現，以後都是 `bad`。', '`ok` 和 `lost` 都是對方做了；有鍵而且已經做過，就不再加。', '`bad` 在 `temporary` 模式下，直接結束，不再試。'],
      solution: { Python: code`import sys

lines = sys.stdin.read().split('\n')
try:
    use_key = {'key': True, 'nokey': False}[lines[0].strip()]
    count, mode = lines[1].split()
    retries, replies = int(count), lines[2].split()
    if retries < 0 or mode not in ('temporary', 'all') or not replies or any(r not in ('ok', 'busy', 'lost', 'bad') for r in replies):
        raise ValueError
except (KeyError, ValueError, IndexError):
    print('error input')
    sys.exit()

calls, done, result, refused = 0, 0, 'failed', False
for n in range(1, retries + 2):
    reply = replies[min(n, len(replies)) - 1]
    refused = refused or reply == 'bad'              # 請求本身有誤：再送還是同樣的錯
    if refused:
        reply = 'bad'
    calls += 1
    if reply in ('ok', 'lost') and not (use_key and done > 0):
        done += 1                                    # 對方做了；有鍵而且做過，就只回答，不再做
    if reply == 'ok':
        result = 'ok'
        break
    if reply == 'bad' and mode == 'temporary':
        break
print('calls', calls)
print('done', done)
print('result', result)
if result == 'failed' and done:
    print('lost')` },
      judge: 'none',
    },
    {
      id: 'ag22-x-breaker', title: '寫一個斷路器',
      statement: '有 `n` 件請求要依序送給同一個服務。服務的結果依序是 `ok` 或 `fail`，只有真的送出去的請求才用掉一個結果，用完以後都當作 `ok`。連續 `threshold` 次 `fail`，斷路器就打開，之後的請求都不送，印 `skip`。為了簡單，打開以後不會再關閉。每一件請求印一行，最後印送出幾件、略過幾件。',
      inputFormat: '共三行。第 1 行：門檻 `threshold`（整數，至少 1）。第 2 行：請求的件數 `n`（整數，從 0 起）。第 3 行：服務依序給的結果，`ok` 或 `fail`，用空白分開，可以是空白行。',
      outputFormat: '每一件請求一行：`r` 加編號，空白，再加 `ok`、`fail` 或 `skip`。最後一行：`sent` 加送出的件數，`skipped` 加略過的件數。門檻小於 1，只印 `error threshold`；結果不是 `ok` 或 `fail`，或件數是負數，只印 `error outcome`；其他讀不懂的輸入，只印 `error input`。',
      constraints: ['件數最多 100', '`ok` 會讓連續失敗的次數歸零'],
      samples: [{"kind": "normal", "input": "2\n3\nfail fail fail\n", "output": "r1 fail\nr2 fail\nr3 skip\nsent 2 skipped 1\n", "note": "連續失敗 2 次就打開，第 3 件不呼叫"}],
      tests: [{"kind": "normal", "input": "3\n8\nfail fail fail ok\n", "output": "r1 fail\nr2 fail\nr3 fail\nr4 skip\nr5 skip\nr6 skip\nr7 skip\nr8 skip\nsent 3 skipped 5\n", "note": "打開以後，後面的成功也輪不到"}, {"kind": "normal", "input": "2\n5\nfail ok fail ok fail\n", "output": "r1 fail\nr2 ok\nr3 fail\nr4 ok\nr5 fail\nsent 5 skipped 0\n", "note": "失敗沒有連續，斷路器一直沒打開"}, {"kind": "edge", "input": "1\n4\nfail\n", "output": "r1 fail\nr2 skip\nr3 skip\nr4 skip\nsent 1 skipped 3\n", "note": "門檻是 1：失敗一次就打開"}, {"kind": "edge", "input": "3\n0\n\n", "output": "sent 0 skipped 0\n", "note": "沒有任何請求"}, {"kind": "edge", "input": "3\n4\n\n", "output": "r1 ok\nr2 ok\nr3 ok\nr4 ok\nsent 4 skipped 0\n", "note": "沒有寫結果，全部當成 `ok`"}, {"kind": "error", "input": "0\n3\nok\n", "output": "error threshold\n", "note": "門檻要從 1 開始"}, {"kind": "error", "input": "2\n3\nfail boom\n", "output": "error outcome\n", "note": "不認得的結果"}],
      hints: ['用一個變數記連續失敗的次數，`ok` 就歸零。', '斷路器打開以後，只增加略過的件數，不再用掉服務的結果。', '服務的結果不夠用，就當作 `ok`。'],
      solution: { Python: code`import sys

lines = sys.stdin.read().split('\n')
try:
    threshold, total = int(lines[0]), int(lines[1])
    outcomes = lines[2].split() if len(lines) > 2 else []
except (ValueError, IndexError):
    print('error input')
    sys.exit()
if threshold < 1:
    print('error threshold')
    sys.exit()
if total < 0 or any(o not in ('ok', 'fail') for o in outcomes):
    print('error outcome')
    sys.exit()

streak, is_open, sent, skipped = 0, False, 0, 0
for i in range(1, total + 1):
    if is_open:
        skipped += 1
        print(f'r{i} skip')
        continue
    outcome = outcomes[sent] if sent < len(outcomes) else 'ok'
    sent += 1
    if outcome == 'ok':
        streak = 0
    else:
        streak += 1
        if streak >= threshold:
            is_open = True
    print(f'r{i} {outcome}')
print(f'sent {sent} skipped {skipped}')` },
      judge: 'none',
    },
  ],
  quiz: [
    { id: 'ag22-q-timeout', prompt: '刷卡閘道 2 秒沒有回應，程式收到逾時。下面哪一件事可以確定？', options: ['閘道一定沒有扣款', '閘道一定已經扣款', '只知道沒有等到回答，閘道做了沒有還不知道', '閘道已經當機，不會再處理'],
      answer: 2, explanation: '逾時只代表沒有等到回答。閘道可能還沒做，也可能做完了，回應在路上遺失。所以會改變外面的事的工具，重送以前要想清楚。' },
    { id: 'ag22-q-jitter', prompt: '一百個呼叫者同時遇到忙線，都用「第一次等 0.5 秒，之後加倍」。加上抖動的主要用處是什麼？', options: ['把它們再試的時間分散開，不會在同一刻一起回來', '讓每個呼叫者都比原來等得更久，給對方更多時間去恢復', '讓對方知道這是同一件事，不再做第二次', '讓 400 錯誤變成可以重試的錯誤'],
      answer: 0, explanation: '指數退避只讓每個人越等越久，一百個人的節奏還是一樣，會一起回來。抖動在 0 到退避時間之間隨機取一個值，把它們分開。冪等鍵才是讓對方認得同一件事。' },
    { id: 'ag22-q-cap', prompt: '下面的函式，第 5 次失敗以後要等幾秒？', code: { language: 'Python', text: "BASE, CAP = 0.5, 4.0\n\ndef wait_for(n):\n    return min(CAP, BASE * 2 ** (n - 1))\n\nprint(wait_for(5))" },
      options: ['0.5 秒', '2.5 秒', '8 秒', '4 秒'],
      answer: 3, explanation: '`0.5` 乘上 2 的 4 次方是 8，但是最長只等 `CAP`，也就是 4 秒。沒有上限的退避，會越等越久。' },
    { id: 'ag22-q-key', prompt: '下面哪一種冪等鍵，能擋住重複扣款？', options: ['每次重送時，程式新產生的隨機編號', '由這一筆學費決定、每次重送都一樣的字串', '重送當時的時間，精確到毫秒', '現在是第幾次嘗試，第 1 次是 1，第 2 次是 2'],
      answer: 1, explanation: '鍵要讓「同一件事」永遠是同一把。隨機編號、時間和嘗試次數，每次重送都不一樣，對方只會當成新的請求。' },
    { id: 'ag22-q-nokey', prompt: '簡訊商 A 不認得冪等鍵。第 2 次呼叫逾時，其實簡訊已經寄出去了。程式帶同一把鍵再送一次，會怎樣？', options: ['一定只寄一則，因為鍵已經帶了', '簡訊商 A 會拒絕，並回 400', '陳爸爸可能收到兩則簡訊', '簡訊商 B 會自動接手，並取消第一則'],
      answer: 2, explanation: '鍵要對方認得才有用。簡訊商 A 不認得，就把它當成一個新的請求，再寄一則。這時要靠別的辦法，例如重試以前先查，或接受偶爾重複。' },
    { id: 'ag22-q-breaker', prompt: '斷路器設成「連續失敗 3 次就打開」。打開以後，下一件請求會怎樣？', options: ['不呼叫那個服務，直接走備援或降級', '排隊等它恢復，恢復以後一起送出', '還是照樣呼叫，只是每次都多等一會兒，看對方恢復了沒有', '把失敗的次數歸零，再呼叫一次'],
      answer: 0, explanation: '斷路器打開，就是先不打那個服務，讓呼叫馬上失敗，不浪費時間，也不替它添負擔。過一段時間，才放一次試探的呼叫過去。' },
    { id: 'ag22-q-spare', prompt: '簡訊商 A 把簡訊寄出去了，回應卻遺失，之後 A 一直忙線，程式改用備援的簡訊商 B。可能出現什麼問題？', options: ['不會有問題，B 只是把 A 沒做完的事接著做完，結果剛好是三則', 'B 會告訴 A 取消第一則', '家長一則簡訊都收不到', '同一位家長可能收到兩則'],
      answer: 3, explanation: 'B 不知道 A 已經寄過，冪等鍵在不同的服務之間也沒有用，所以那位家長會收到兩則。備援讓工作做得完，卻不保證不重複。' },
    { id: 'ag22-q-short', prompt: '閘道正常要 1.2 秒，逾時卻設成 1 秒，又沒有冪等鍵。再試 2 次，會怎樣？', options: ['每次都逾時，而且閘道什麼都沒做', '每次都逾時，閘道卻每一次都扣了款，重送就重複扣', '只有第一次逾時，之後的都會成功', '閘道會自動把逾時延長到 1.2 秒，所以每次都能成功，沒有問題'],
      answer: 1, explanation: '逾時是呼叫的人自己設的，閘道並不知道。每次 1.2 秒才做完，每次都被判逾時，重送又重複扣款。逾時要參考對方正常的回應時間，再多留一點餘裕。' },
  ],
  agents: {
    faults: [RETRY, TWICE, DOWN],
    exercises: [
      {
        id: 'ag22-p-retry', kind: 'table', title: '練習一：重試要試幾次、等多久',
        statement: '用「補習班收學費：失敗以後再試」。先自己想，再看探索器。',
        blanks: [
          { id: 'calls', label: '閘道連續忙線，最多再試 3 次：一共呼叫幾次', query: { of: 'faults-calls', explorer: 'ag22-retry', case: 'busy', settings: { retries: 3 } }, answer: 6 },
          { id: 'seconds', label: '同樣的設定：整個流程花幾秒', query: { of: 'faults-seconds', explorer: 'ag22-retry', case: 'busy', settings: { retries: 3 } }, answer: 8 },
          { id: 'fixed', label: '改成每次等一樣久：整個流程花幾秒', query: { of: 'faults-seconds', explorer: 'ag22-retry', case: 'busy', settings: { retries: 3, wait: 'fixed' } }, answer: 6 },
          { id: 'wrong', label: '卡號少一碼，用預設的設定：一共呼叫幾次', query: { of: 'faults-calls', explorer: 'ag22-retry', case: 'wrong' }, answer: 3 },
          { id: 'all', label: '卡號少一碼，每一種錯誤都試、最多再試 2 次：一共呼叫幾次', query: { of: 'faults-calls', explorer: 'ag22-retry', case: 'wrong', settings: { retries: 2, retry: 'all' } }, answer: 5 },
          { id: 'read', label: '查庫存，最多再試 3 次：外面改變幾次', query: { of: 'faults-world', explorer: 'ag22-retry', case: 'read', settings: { retries: 3 } }, answer: 0 },
          { id: 'wait', label: '簡訊商 A 要求等 3 秒：第 1 次失敗以後，程式等幾秒', query: { of: 'faults-wait', explorer: 'ag22-retry', case: 'asked', call: 1 }, answer: 3 },
        ],
        hints: ['第一次呼叫也算一次，所以再試 3 次最多呼叫 4 次，陳爸爸之後還有林媽媽的呼叫。', '指數退避第一次等 0.5 秒，之後每次加倍；「每次等一樣久」就一直是 0.5 秒。', '請求有誤，預設不重試；改成每一種都試，只是多試幾次，結果不會變。', '對方要求的等待時間，比自己算的長，就聽對方的。'],
        explanation: '再試 3 次：陳爸爸的第 2、3、4 次呼叫都失敗，第 5 次成功，加上王媽媽和林媽媽各 1 次，共 6 次。等待 0.5、1、2 秒共 3.5 秒；加上每次呼叫的時間，共 8 秒。每次等一樣久，三次共 1.5 秒，少 2 秒，是 6 秒。卡號少一碼，預設只呼叫陳爸爸 1 次，加上另外兩位，共 3 次；每一種都試、再試 2 次，陳爸爸呼叫 3 次，共 5 次。查詢不會改變外面，所以是 0。對方要求 3 秒，比退避的 0.5 秒長，就等 3 秒。',
        mistakes: [
          { answer: { calls: '5', seconds: '8', fixed: '6', wrong: '3', all: '5', read: '0', wait: '3' }, why: '漏算了一次呼叫。再試 3 次的意思是，第一次之後最多再試 3 次，陳爸爸最多呼叫 4 次，加上另外兩位各 1 次。' },
          { answer: { calls: '6', seconds: '8', fixed: '8', wrong: '3', all: '3', read: '0', wait: '0.5' }, why: '三個地方錯了：每次等一樣久，等待時間比指數退避短，是 6 秒；卡號少一碼但每一種錯誤都試，陳爸爸要呼叫 3 次，加上另外兩位共 5 次；對方要求 3 秒時，要等對方要求的，不是自己算的 0.5 秒。' },
          { answer: { calls: '6', seconds: '8', fixed: '6', wrong: '1', all: '5', read: '3', wait: '3' }, why: '卡號少一碼只讓陳爸爸停下來，另外兩位家長照常呼叫，共 3 次。查詢不會改變外面，所以是 0，不是 3。' },
        ],
      },
      {
        id: 'ag22-p-twice', kind: 'table', title: '練習二：扣款做了，回應卻沒回來',
        statement: '用「扣款做了，回應卻沒回來」。除非題目另外說明，都是逾時 2 秒、最多再試 2 次、不帶冪等鍵。',
        blanks: [
          { id: 'world', label: '「做完了，回應遺失」：外面扣款幾次', query: { of: 'faults-world', explorer: 'ag22-twice', case: 'lost' }, answer: 4 },
          { id: 'doubled', label: '其中重複的有幾次', query: { of: 'faults-doubled', explorer: 'ag22-twice', case: 'lost' }, answer: 1 },
          { id: 'key', label: '帶同一把冪等鍵：外面扣款幾次', query: { of: 'faults-world', explorer: 'ag22-twice', case: 'lost', settings: { key: true } }, answer: 3 },
          { id: 'zero', label: '不重試：外面做了，卻回報沒做成的有幾件', query: { of: 'faults-lost', explorer: 'ag22-twice', case: 'lost', settings: { retries: 0 } }, answer: 1 },
          { id: 'short', label: '逾時改成 1 秒：外面扣款幾次', query: { of: 'faults-world', explorer: 'ag22-twice', case: 'lost', settings: { timeout: 1000 } }, answer: 9 },
          { id: 'slow', label: '「閘道很慢」，逾時改成 5 秒：外面扣款幾次', query: { of: 'faults-world', explorer: 'ag22-twice', case: 'slow', settings: { timeout: 5000 } }, answer: 3 },
          { id: 'unkeyed', label: '「簡訊商不認得鍵」，帶了同一把鍵：外面寄了幾則簡訊', query: { of: 'faults-world', explorer: 'ag22-twice', case: 'unkeyed', settings: { key: true } }, answer: 4 },
        ],
        hints: ['逾時以後重送，對方如果不知道是同一件事，就會再做一次。', '有鍵，而且對方認得，重送只拿到第一次的結果。', '逾時太短，正常的呼叫也被當成逾時，每一次都做完了，卻每一次都重送。', '簡訊商 A 不認得鍵，帶了也沒用。'],
        explanation: '第 2 次呼叫扣了款卻逾時，重送又扣一次，三位家長共扣 4 次，重複 1 次。帶鍵，閘道認得，重送只拿到第一次的結果，是 3 次。不重試，陳爸爸那一件回報失敗，外面卻已經扣了款，有 1 件。逾時 1 秒，閘道正常要 1.2 秒，三位家長各呼叫 3 次都逾時，每次都做完了，共 9 次。閘道很慢，逾時 5 秒，3 秒就扣完，不用重送，是 3 次。簡訊商 A 不認得鍵，仍然是 4 則。',
        mistakes: [
          { answer: { world: '3', doubled: '0', key: '3', zero: '0', short: '3', slow: '3', unkeyed: '3' }, why: '三位家長就扣三次，是沒有算重送。逾時以後重送，對方做了第二次。' },
          { answer: { world: '4', doubled: '1', key: '4', zero: '1', short: '9', slow: '4', unkeyed: '4' }, why: '帶了對方認得的鍵，重送只拿到第一次的結果，不會再扣，是 3 次；逾時 5 秒，閘道 3 秒就扣完，不會逾時，也就不會重送，是 3 次。' },
          { answer: { world: '4', doubled: '1', key: '3', zero: '0', short: '3', slow: '3', unkeyed: '3' }, why: '不重試，不代表外面沒有做：第 2 次呼叫已經扣了款，回報失敗的那一件，其實有做。逾時 1 秒，每次都逾時，每次都做完；簡訊商 A 不認得鍵，仍然會多寄一則。' },
        ],
      },
      {
        id: 'ag22-p-down', kind: 'table', title: '練習三：簡訊商掛了',
        statement: '用「簡訊商掛了：備援、斷路器和降級」。除非題目另外說明，都是再試 2 次、指數退避。',
        blanks: [
          { id: 'calls', label: '「簡訊商 A 掛了」，再試 5 次，沒有備援：一共呼叫幾次', query: { of: 'faults-calls', explorer: 'ag22-down', case: 'down', settings: { retries: 5 } }, answer: 18 },
          { id: 'seconds', label: '同樣的設定：一共花幾秒', query: { of: 'faults-seconds', explorer: 'ag22-down', case: 'down', settings: { retries: 5 } }, answer: 39.9, tolerance: 0.05 },
          { id: 'breaker', label: '開備援，斷路器連續失敗 3 次：一共呼叫幾次（A 和 B 都算）', query: { of: 'faults-calls', explorer: 'ag22-down', case: 'down', settings: { backup: true, breaker: 3 } }, answer: 6 },
          { id: 'stop', label: '同樣的設定：第 2 位家長，為什麼不再呼叫 A', query: { of: 'faults-stop', explorer: 'ag22-down', case: 'down', item: 2, settings: { backup: true, breaker: 3 } }, answer: '斷路器打開，不再呼叫', options: STOPS },
          { id: 'crowd', label: '40 個呼叫者同時，再試 5 次、開備援、斷路器 3 次：打給 A 的呼叫共幾次', query: { of: 'faults-crowd-calls', explorer: 'ag22-down', case: 'down', settings: { retries: 5, backup: true, breaker: 3 } }, answer: 120 },
          { id: 'peak', label: '40 個呼叫者同時，指數退避加抖動、再試 3 次：同一個 0.1 秒內最多幾次重試', query: { of: 'faults-crowd-peak', explorer: 'ag22-down', case: 'down', settings: { retries: 3, wait: 'jitter' } }, answer: 11 },
          { id: 'twice', label: '「A 寄了卻沒回應」，開備援：外面寄了幾則簡訊', query: { of: 'faults-world', explorer: 'ag22-down', case: 'twice', settings: { backup: true } }, answer: 4 },
        ],
        hints: ['每位家長，再試 5 次最多呼叫 6 次，共三位。', '斷路器打開以後，第 2、3 位家長不再呼叫 A，直接用備援。', '40 個呼叫者，每個都有 3 次打給 A 的呼叫。', '備援不知道 A 已經寄過。'],
        explanation: '再試 5 次，每位家長 6 次，共 18 次，等待 0.5、1、2、4、4 秒（共 11.5 秒），三位共 34.5 秒，加上 18 次的呼叫 5.4 秒，是 39.9 秒。開備援加斷路器：第一位家長在 A 失敗 3 次（斷路器打開），再呼叫 B 1 次；第二、三位直接呼叫 B，共 6 次，第 2 位的原因是斷路器打開。40 個呼叫者各有 3 次打給 A，共 120 次。加了抖動，重試分散開，同一個 0.1 秒內最多 11 次。A 寄出去了，備援又寄一則，共 4 則。',
        mistakes: [
          { answer: { calls: '15', seconds: '39.9', breaker: '6', stop: '斷路器打開，不再呼叫', crowd: '120', peak: '11', twice: '4' }, why: '再試 5 次，每位家長最多呼叫 6 次，三位共 18 次，不是 15 次。' },
          { answer: { calls: '18', seconds: '39.9', breaker: '12', stop: '重試的次數用完', crowd: '720', peak: '40', twice: '3' }, why: '開了斷路器，後面的家長不再試 A。備援不知道 A 寄過，會多寄一則，是 4 則。抖動讓重試分散，不會全擠在同一個 0.1 秒。' },
          { answer: { calls: '18', seconds: '34.5', breaker: '6', stop: '呼叫成功', crowd: '120', peak: '11', twice: '4' }, why: '39.9 秒要把每次呼叫花的時間也算進去，不只是等待的 34.5 秒。第 2 位家長沒有呼叫 A，原因是斷路器打開，不是呼叫成功。' },
        ],
      },
      {
        id: 'ag22-p-sort', kind: 'classify', title: '練習四：該不該再試一次',
        statement: '把每一種情況分到三類：可以直接重試、要先想清楚才能重試、不要重試。「可以直接重試」包括等一下再試的。',
        categories: SORT,
        items: [
          { id: 'i1', text: '查課本庫存，回 503，暫時忙線', answer: 0, why: '查詢只讀取，外面不會改變，重試最壞只是慢一點。' },
          { id: 'i2', text: '刷卡扣款逾時，沒有帶冪等鍵', answer: 1, why: '可能已經扣了款。沒有鍵，重送會再扣一次，要先查，或加上鍵。' },
          { id: 'i3', text: '刷卡扣款逾時，帶了同一把冪等鍵，閘道認得鍵', answer: 0, why: '閘道認得鍵，重送只會拿到第一次的結果，不會再扣款。' },
          { id: 'i4', text: '刷卡回 400，卡號少一碼', answer: 2, why: '請求本身有誤，同樣的請求會得到同樣的錯，要先修正卡號。' },
          { id: 'i5', text: '簡訊商 A 回 429，要求 3 秒以後再試', answer: 0, why: '對方說了等多久。等夠了再試，這次還沒有寄，不會重複。' },
          { id: 'i6', text: '簡訊逾時，簡訊商 A 不認得冪等鍵', answer: 1, why: '簡訊可能已經寄出。帶鍵也沒有用，重送可能寄兩則，要先想辦法確認，或接受偶爾重複。' },
          { id: 'i7', text: '回 401，金鑰已經過期', answer: 2, why: '金鑰錯了，試幾次都一樣，要先換金鑰。' },
        ],
        hints: ['先問：這個工具是讀還是寫？', '逾時：對方可能已經做了。', '請求有誤或沒有權限：同樣的請求，同樣的錯。'],
        explanation: '讀取可以重試；寫入的重試要靠鍵，而且對方要認得；有誤的請求和沒有權限，重試沒有用。對方要求等一下的，等了再試。',
        mistakes: [
          { answer: { i1: '0', i2: '0', i3: '0', i4: '0', i5: '0', i6: '0', i7: '0' }, why: '全部都可以直接重試。逾時而且沒有鍵的寫入，可能重複；請求有誤和金鑰錯誤，重試沒有用。' },
          { answer: { i1: '0', i2: '0', i3: '1', i4: '2', i5: '0', i6: '1', i7: '2' }, why: '沒有帶鍵的扣款逾時，不能直接重試，要先想清楚；帶了對方認得的鍵，才可以直接重試。' },
          { answer: { i1: '1', i2: '1', i3: '1', i4: '2', i5: '1', i6: '1', i7: '2' }, why: '只讀取的查詢，和對方要求稍等再試的，可以直接重試。重試要不要先想，看它會不會改變外面。' },
        ],
      },
    ],
  },
};
