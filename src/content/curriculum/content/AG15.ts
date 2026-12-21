import type { LessonContent } from '../schema';
import { ARCH_WORDS, CHECKED_WORDS, FATE_WORDS, type TeamData, type TeamExplorer } from '@/lib/agent/team';

/**
 * AG15 多 Agent 系統 (agent-explorer: multi-agent-board, AE2 `team`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5), with no programs. One piece of
 * research done by one agent, by a lead with helpers, by a hand-over from agent to agent, and by a group; what each costs in tokens and seconds, what
 * reaches the report, and how a wrong source or a thin brief goes on from one agent to the next. Fixed flows are AG11's, graphs with a state AG14's,
 * the context of one agent AG08's; when a person has to approve is AG16's.
 *
 * The research (an electric scooter for a commuter in Taichung), the pages, the jobs and every number are the course's own (示意資料): no model was
 * asked and no source of the scooter is real. A fixed rule stands for each agent, and what comes out is worked out by src/lib/agent/team.ts;
 * tests/ag15-facts.test.ts holds the prose to it. The window of 12,000 tokens is far smaller than a real one, so that the effect can be seen.
 *
 * Sources, all read on 2026-12-21:
 * - Anthropic, "How we built our multi-agent research system" https://www.anthropic.com/engineering/multi-agent-research-system : a Claude Opus 4
 *   lead with Claude Sonnet 4 helpers did 90.2% better than a single Claude Opus 4 on their own research evaluation; agents use about 4 times the
 *   tokens of a chat, multi-agent systems about 15 times; what suits it (breadth-first work, parallel, more than one context holds, worth the cost) and
 *   what does not (a shared context, many dependencies, most coding); a helper needs an objective, an output format, guidance on tools and sources, and
 *   clear boundaries, or it repeats or leaves gaps (the semiconductor shortage example); resume from where it failed rather than start again.
 * - Cognition, "Don't Build Multi-Agents" (posted 2025-06-12) https://cognition.com/blog/dont-build-multi-agents : share context, and share full traces,
 *   not just messages; actions carry implicit decisions, and conflicting decisions carry bad results (the Flappy Bird example).
 * - OpenAI Agents SDK, "Handoffs" https://openai.github.io/openai-agents-python/handoffs/ : a handoff is shown to the model as a tool (such as
 *   `transfer_to_refund_agent`); the agent that takes over sees the whole conversation so far unless an input filter changes it; for structured input to a
 *   specialist without handing the conversation over, the page points to an agent used as a tool.
 * - Cemri et al., "Why Do Multi-Agent LLM Systems Fail?" https://arxiv.org/abs/2503.13657 (abstract; v1 2025-03-17, v3 2025-10-26): over 1,600 annotated
 *   traces from 7 frameworks; 14 failure modes in 3 groups: system design, inter-agent misalignment, task verification.
 */
const DATA: TeamData = {
  request: '替在台中通勤的小玲研究：要不要把機車換成電動機車，寫成一份報告',
  model: { base: 1200, full: 240, one: 25, request: 80, report: 400, pick: 30, check: 120, seconds: 3, window: 12000, more: 60 },
  tasks: [
    { id: 'price', label: '車價與補助', reads: 3200, seconds: 25, writes: 220 },
    { id: 'charge', label: '住處附近的充電與換電', reads: 2600, seconds: 20, writes: 180 },
    { id: 'cost', label: '每年的使用費用', reads: 2400, seconds: 20, writes: 200, needs: 'price' },
    { id: 'warranty', label: '電池保固與保險', reads: 3400, seconds: 25, writes: 200, gap: '電池保固的年限和里程' },
  ],
  overlaps: [{ a: 'charge', b: 'cost', reads: 900, seconds: 8 }],
  cases: [
    { id: 'small', label: '只問一款車的補助與保固', tasks: ['price', 'warranty'], size: 5 },
    { id: 'whole', label: '四個問題，每個都要讀很多頁', tasks: ['price', 'charge', 'cost', 'warranty'] },
    { id: 'old', label: '四個問題，補助公告是去年的', tasks: ['price', 'charge', 'cost', 'warranty'], stale: 'price' },
  ],
};
const ARCH: TeamExplorer = {
  ...DATA, view: 'team', id: 'ag15-team-arch', title: '同一份研究，四種做法', case: 'whole', settings: { arch: 'single', brief: 'full', format: 'fixed', check: false }, switches: ['arch'],
  description: '先看「四個問題，每個都要讀很多頁」，一種一種換架構，比較 token、時間和哪些事實傳到報告。再換成「只問一款車的補助與保固」。',
};
const BRIEF: TeamExplorer = {
  ...DATA, view: 'team', id: 'ag15-team-brief', title: '任務說明和結果格式', case: 'whole', settings: { arch: 'team', brief: 'full', format: 'fixed', check: false }, switches: ['arch', 'brief', 'format'],
  description: '把任務說明改成只寫一句，看哪幾件事沒有做對，還有多了幾份重複讀的頁面。再改結果格式，看交接時上下文怎麼變。',
};
const ERROR: TeamExplorer = {
  ...DATA, view: 'team', id: 'ag15-team-error', title: '一個錯誤傳到哪裡', case: 'old', settings: { arch: 'team', brief: 'full', format: 'fixed', check: false }, switches: ['arch', 'format', 'check'],
  description: '補助公告是去年的。先看沒有查核時哪幾件事是錯的，再加上查核步驟。最後把結果格式改成自由寫，看查核還有沒有用。',
};
const FATES = Object.values(FATE_WORDS), CHECKS = Object.values(CHECKED_WORDS);
const WAYS = Object.values(ARCH_WORDS);
const TRY = { explorer: 'ag15-team-arch' } as const;

export const AG15: LessonContent = {
  lessonId: 'AG15',
  motivation: '小玲想知道換電動機車划不划算，請 Agent 查四件事。一個 Agent 全部自己讀，讀到後面就忘了前面；分給好幾個 Agent 同時查，又可能各查各的，錯了也沒人發現。什麼時候拆、怎麼拆，要用數字來判斷。',
  sections: [
    {
      id: 'ag15-why', title: '一個人做不完，就找幫手',
      blocks: [
        { type: 'p', text: '小玲住在台中，每天騎機車通勤，想知道換成電動機車划不划算。她請 Agent 寫一份研究報告，要查四件事：車價與補助、住處附近的充電與換電、每年的使用費用，還有電池保固與保險。每件事都要讀好幾頁網頁。這一課的車款、補助和金額，全是課程編的示意資料，不是真的行情。' },
        { type: 'p', text: '一個 Agent 全部自己做，會遇到兩個麻煩。第一，讀過的網頁都留在上下文裡，每次請求都要再送一遍。AG08 看過，這是上下文越做越長的主因。第二，它一次只能做一件事。' },
        { type: 'p', text: '多 Agent 系統，就是用不只一個 Agent 完成同一件事。先認識四種常見的做法，和幾個名詞：' },
        { type: 'table', head: ['架構', '誰決定下一步', '每個 Agent 看到什麼', '可以同時做嗎'], rows: [
          ['單一 Agent', '它自己', '自己讀過、寫過的全部', '不行，一件做完才做下一件'], ['協調者加子 Agent', '協調者把工作分出去，子 Agent 各自做完交回', '協調者看到每份交回的結果；子 Agent 只看到自己的任務說明和讀到的頁面；要等前一件的工作，還會拿到前一件的筆記', '可以，沒有先後關係的同時做'],
          ['交接', '做完的這一位，決定交給誰', '下一位拿到前一位交過來的東西，交多少由你決定', '不行，一位做完才換下一位'], ['群組協作', '大家在同一串對話裡輪流發言，由程式或一個管理者選下一位', '每個人都看到整串對話', '不行，一次一個人發言'],
        ] },
        { type: 'p', text: '協調者是負責拆工作、交代任務、最後合成報告的那個 Agent。子 Agent 是它派出去的幫手，各做一件事。每個子 Agent 有自己的上下文，讀過的頁面不會留在別人的上下文裡，這叫上下文隔離。交接是把整件事轉給另一個 Agent 接手，常見的原因是下一位有不同的專長或工具。' },
        { type: 'p', text: 'AG11 把「協調者與工作者」當成工作流程的一種模式來看。這一課要看的是：用在研究任務上，它省了什麼、多花了什麼、哪裡容易出錯。' },
      ],
    },
    {
      id: 'ag15-compare', title: '同一份研究，四種做法',
      blocks: [
        { type: 'p', text: '下面的探索器把小玲的研究交給四種架構。每個 Agent 怎麼做，由課程寫好的規則算出來，沒有呼叫任何模型。規則很簡單：每次呼叫要把指示和讀到的內容都送進去；放不下的時候，最舊的先被擠掉。這裡的上限是 12,000 個 token，比真的模型小很多，才看得出擠掉的樣子。' },
        { type: 'example', id: 'ag15-team-arch' },
        { type: 'p', text: '先看「四個問題，每個都要讀很多頁」。單一 Agent 一個一個讀，每次請求都帶著前面讀過的所有頁面。做到第四件，上下文放不下，最舊的「車價與補助」被擠掉，報告少了這一件。四件事只對三件，用了 32,920 個 token，花 102 秒。表裡「最長的一次請求」是擠掉以後真正送出去的長度，所以不會超過 12,000。' },
        { type: 'p', text: '協調者加子 Agent 呼叫 6 次：1 次分配、4 位子 Agent 各 1 次、1 次合成。四件全對，用了 23,100 個 token，只要 57 秒。省 token，是因為每位子 Agent 只帶自己讀的頁面，最長的一次請求只有 4,840 個。省時間，是因為車價、充電和保固三件同時做。「每年的使用費用」要用到車價的結果，所以等車價做完才開始。' },
        { type: 'table', head: ['架構', '四件事對幾件', 'token', '秒', '最長的一次請求'], rows: [
          ['單一 Agent', '3', '32,920', '102', '10,060'], ['協調者加子 Agent', '4', '23,100', '57', '4,840'], ['交接', '4', '19,870', '102', '5,440'], ['群組協作', '3', '57,540', '114', '10,300'],
        ] },
        { type: 'p', text: '交接做對四件，只用 19,870 個 token，比協調者還省。它的做法是一位做完，只把整理好的筆記交給下一位，所以每一位的上下文都短。代價是一位做完才換下一位，時間和單一 Agent 一樣，102 秒。' },
        { type: 'p', text: '群組協作最貴，57,540 個 token。每個人都看到整串對話，包括別人讀的頁面，所以上下文和單一 Agent 一樣一路變長。每一輪還要多一次呼叫，決定下一位誰發言。它也一樣擠掉了「車價與補助」。' },
        { type: 'p', text: '換成「只問一款車的補助與保固」，頁面很少。單一 Agent 只要 4,090 個 token、10 秒，兩件都對。協調者要 7,490 個 token、11 秒。多出來的是協調者分配和合成的兩次呼叫，加上每位子 Agent 各自帶一份指示。頁面少的時候，這些固定的成本比省下來的還多，單一 Agent 比較划算。' },
        { type: 'callout', tone: 'note', title: '不要直接套別人的倍數', text: 'Anthropic 寫過他們的多 Agent 研究系統：Claude Opus 4 當協調者、Claude Sonnet 4 當子 Agent，在他們自己的研究評測上，比單一 Claude Opus 4 高 90.2%。他們也量到，Agent 用的 token 約是一般對話的 4 倍，多 Agent 系統約 15 倍（查閱日期 2026-12-21）。這是他們那個系統、那些任務的量測。拆開以後比單一 Agent 省或不省，要看上下文有多長、固定的成本有多大，要用自己的任務量。' },
      ],
    },
    {
      id: 'ag15-brief', title: '任務說明與結果格式',
      blocks: [
        { type: 'p', text: '協調者交給子 Agent 的任務說明，是子 Agent 知道的全部。Anthropic 整理他們的經驗：每個子 Agent 至少要有目標、要交回的格式、可以用的工具與資料來源，還有做到哪裡為止。說明太短，子 Agent 會重複彼此的工作，或留下空缺。他們的例子是「研究半導體短缺」：一位去查 2021 年的汽車晶片危機，另外兩位卻都在查 2025 年的供應鏈，查了一樣的東西。' },
        { type: 'example', id: 'ag15-team-brief' },
        { type: 'p', text: '把四位子 Agent 的任務說明從寫完整，改成每人只寫一句。協調者少寫了很多字，4 件事同時開始，只要 37 秒，用了 22,060 個 token，比原來省 1,040 個 token 和 20 秒。可是四件事只對兩件。' },
        { type: 'list', items: ['「每年的使用費用」要用車價，但是沒有人告訴它要等，它沒等到結果就自己猜。', '「電池保固與保險」只查了大概，漏了電池保固的年限和里程，因為說明裡沒有提。', '「每年的使用費用」多讀了一份「充電費」的頁面，那是「住處附近的充電與換電」已經讀過的。重複讀了 1 份。'] },
        { type: 'p', text: '省下來的 token 和時間，是用錯誤換的。而且報告看起來一樣完整，沒有人會看出少了什麼。' },
        { type: 'p', text: '再看結果格式。固定格式是規定每件事交回哪些欄位，例如事實、來源、日期。自由寫是讓子 Agent 自己寫一段話。自由寫通常比較長，這裡設成長 60%。協調者加子 Agent 做同一份研究，token 從 23,100 變成 24,192，差別不大。' },
        { type: 'p', text: '格式對交接的影響更大。OpenAI Agents SDK 的文件說明，交接在模型看來是一個工具，像 `transfer_to_refund_agent`；接手的 Agent 預設會看到整段對話，除非用 input filter 改掉（查閱日期 2026-12-21）。在這個探索器的示意規則裡，交接架構的「固定格式」設定成只交筆記，「自由寫」設定成整段對話都交；這是交接才有的設定，和上一段的子 Agent 不同。整段交過去，上下文一路變長，最長的一次請求有 10,448 個 token，token 從 19,870 變成 34,730，「車價與補助」又被擠掉了。' },
        { type: 'callout', tone: 'tip', title: '交代清楚，比多加幾個 Agent 有用', text: '任務說明寫目標、格式、來源和界線；有先後關係的工作寫明誰要等誰；容易漏的細節直接寫出來。這幾行幾十個 token，比查錯後重做便宜很多。' },
      ],
    },
    {
      id: 'ag15-error', title: '一個錯誤，傳到哪裡',
      blocks: [
        { type: 'p', text: '再換一種情況：「車價與補助」讀到的是去年的補助公告，補助金額是舊的。' },
        { type: 'example', id: 'ag15-team-error' },
        { type: 'p', text: '沒有查核的時候，協調者加子 Agent 四件事只對兩件。「車價與補助」用了舊資料。「每年的使用費用」用了那份車價來算，結果也錯了。兩件錯的是同一個源頭，一個錯誤沿著「誰用了誰的結果」傳了下去。換成交接，也是一樣的結果。' },
        { type: 'p', text: '多 Agent 比較難發現這種錯。每位子 Agent 只看到自己那一份，協調者拿到的是整理過的筆記，不是原始的網頁，沒有人把兩邊對起來看。' },
        { type: 'p', text: '加一個查核步驟：多呼叫一次，讀報告和每一份筆記，對照來源和日期，發現不對的就重做，再合成一次報告。結果四件全對，代價是 37,300 個 token、114 秒、10 次呼叫，原來是 23,100 個、57 秒、6 次。多了 14,200 個 token 和 57 秒。如果沒有錯，查核照樣要花：「四個問題，每個都要讀很多頁」加查核，從 23,100 變成 25,700，多 2,600 個 token，多 3 秒。' },
        { type: 'p', text: '查核要有東西可以對。把結果格式改成自由寫，筆記裡沒有固定的來源和日期欄，查核照樣做、照樣花 token（27,272 個），卻什麼都沒發現，四件事仍然只對兩件。所以固定的結果格式，除了短，還讓查核有東西可以比對。' },
        { type: 'p', text: 'Cemri 等人 2025 年的研究，標註了 7 種多 Agent 框架共 1,600 多筆執行紀錄，整理出 14 種失敗，分成三類：系統設計的問題、Agent 之間的不一致，和任務驗證的問題（查閱日期 2026-12-21）。這一課的例子是自己編的，不是從那份研究來的，不過任務說明沒寫清楚、沒有檢查結果，都可以放進這三類去想。' },
        { type: 'callout', tone: 'warning', title: '出錯以後要能接著做', text: 'Anthropic 提到，長時間的多 Agent 工作從頭再來太貴，所以他們從出錯的地方接著做，並設定檢查點。AG14 的檢查點就是做這件事，記得有副作用的步驟重做時不能重複。' },
      ],
    },
    {
      id: 'ag15-when', title: '什麼時候拆，什麼時候不拆',
      blocks: [
        { type: 'p', text: 'Anthropic 的整理是：適合拆的工作，要從很多方向找資料，資料多到一個上下文放不下，各部分可以同時做，而且任務的價值夠高，值得多花 token。不適合的，是需要大家共用同一份上下文，或各部分互相依賴很多的工作。他們舉的例子是寫程式：多數寫程式的工作，真正可以平行的部分比研究少（查閱日期 2026-12-21）。' },
        { type: 'p', text: 'Cognition 的文章〈Don\'t Build Multi-Agents〉（2025 年 6 月 12 日，查閱日期 2026-12-21）提出兩個原則：共用完整的上下文，不只是訊息；每個動作都帶著隱含的決定，決定互相衝突，結果就不好。他們的例子是把一個 Flappy Bird 小遊戲拆成兩份工作，背景和小鳥各做各的。背景做得像超級瑪利歐，小鳥的樣子和動作也都不像，最後還要有人把兩份對起來。' },
        { type: 'p', text: '兩篇的立場不同，問的是同一件事：各部分是不是真的可以分開。找資料的各部分，大多可以分開。互相配合的決定，就不行。可以照這張表一題一題問：' },
        { type: 'table', head: ['問題', '答「是」就考慮'], rows: [
          ['一個 Agent 做得完，上下文也放得下嗎？', '維持單一 Agent'], ['要讀的資料多到會把前面的擠掉嗎？', '拆開，讓每個 Agent 的上下文短'], ['各部分沒有先後關係，而且你在等結果嗎？', '協調者加子 Agent，讓它們同時做'],
          ['一個接一個、步驟固定，或下一位有不同的工具？', '交接，只交整理好的筆記'], ['每個決定都要看到所有人的內容、反覆修正嗎？', '群組協作，但先算一次成本'], ['做錯了會一路傳下去、而且收不回來嗎？', '加查核步驟；不可逆的動作要有人核准，那是 AG16 的主題'],
        ] },
        { type: 'p', text: '和 AG11 說的一樣：先試最簡單的，用同一批例子量，沒有明顯變好就拿掉。多 Agent 是加了一層成本與風險，要量得出好處才值得。' },
      ],
    },
    {
      id: 'ag15-design', title: '設計一份分工',
      blocks: [
        { type: 'p', text: '要替一個研究任務設計分工，可以照這個順序：' },
        { type: 'table', head: ['步驟', '要做的事', '這一課的例子'], rows: [
          ['一', '先用單一 Agent 做一次，量 token、時間和哪些事沒做對', '資料多時，最舊的一件被擠掉；資料少時，單一 Agent 最省'], ['二', '把工作拆開，寫出誰要等誰', '每年的費用要等車價'], ['三', '每位子 Agent 的任務說明寫完整：目標、格式、來源、界線，容易漏的細節直接寫', '把電池保固的年限和里程寫進去'],
          ['四', '結果用固定格式，至少有事實、來源、日期', '查核才有東西可以對'], ['五', '加查核步驟，發現不對的重做', '舊的補助公告'], ['六', '全部再量一次，和單一 Agent 比。沒有划算就改回去', '看最後三個數字：對幾件、token、秒'],
        ] },
        { type: 'p', text: '下面的練習用這個順序。最後一題請你替三種研究範圍各選一種架構，再決定任務說明、結果格式和查核。引擎會把三種範圍各跑一遍，做得到就通過，不必和參考解答一樣。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag15-q-split', prompt: '研究任務有四個問題，每個都要讀很多頁，彼此大多互不相關。拆給好幾位子 Agent，為什麼常比一個 Agent 全部自己做好？',
      options: ['子 Agent 用的模型一定比單一 Agent 大，所以比較聰明', '每位子 Agent 的上下文只有自己的頁面，沒有先後關係的可以同時做', '子 Agent 不需要任務說明，自己就知道要做什麼', '子 Agent 讀的頁面總數比較少，所以比較快'],
      answer: 1, explanation: '單一 Agent 每次請求都要把前面讀過的頁面再送一遍，上下文越來越長；子 Agent 各自只帶自己的頁面，互不相關的又可以同時做，所以通常比較省，也比較快。',
    },
    {
      id: 'ag15-q-small', prompt: '只要查一款車的兩件事，網頁都很短。哪一種做法最合適？',
      options: ['用協調者加三位子 Agent，每一件事各派一位來查', '用群組協作，讓大家一起討論要查什麼，再分頭去找', '單一 Agent，分配和合成的固定成本比省下的多', '先交接給三位 Agent，最後再交回來整理成報告'],
      answer: 2, explanation: '頁面少的時候，單一 Agent 的上下文本來就短。拆開要多花協調者的兩次呼叫和每位子 Agent 的指示，不一定省，反而可能更貴。',
    },
    {
      id: 'ag15-q-brief', prompt: '協調者只對子 Agent 說「去查充電的事」，沒有寫格式、來源和界線。最可能發生什麼？',
      options: ['重複查同樣的頁面，或漏掉沒人提到的細節', '子 Agent 會自己補上完整的輸出格式和資料來源', '協調者的上下文因此變得更長，也更容易出錯', '子 Agent 一定更快，而且結果也一樣正確'],
      answer: 0, explanation: '子 Agent 只知道任務說明裡有的東西。沒寫的界線，它會自己猜，所以可能和別的子 Agent 做重複的事，沒寫的細節也可能漏掉。快，是省了字，不代表對。',
    },
    {
      id: 'ag15-q-handoff', prompt: '交接的時候，把前一位 Agent 的整段對話，連同它讀過的網頁一起交給下一位。結果會怎樣？',
      options: ['下一位的上下文最短，因為前一位已經替它讀過所有的頁面了', '下一位可以和前一位同時開始做，所以整件事更快做完', '交接以後各位的結果都經過確認，就不會再出錯了', '上下文一路變長，和單一 Agent 一樣，沒有省下什麼'],
      answer: 3, explanation: '交接本身不會讓上下文變短。整段對話都交過去，下一位每次請求都要帶著所有讀過的頁面。只交整理好的筆記，才會比較短。',
    },
    {
      id: 'ag15-q-error', prompt: '車價用了去年的舊公告，沒有查核，「每年的使用費用」又拿那份車價來算。報告裡哪幾件事是錯的？',
      options: ['只有車價，因為舊資料只出現在那一件事', '兩件：車價，和用了車價來算的每年的使用費用', '四件全部都錯，因為協調者合成的時候全弄亂了', '都是對的，因為每位子 Agent 都是各自獨立做的'],
      answer: 1, explanation: '錯誤沿著「誰用了誰的結果」傳下去。用到舊車價的每年費用也跟著錯；沒有用到的充電與保固不受影響。各自獨立，不代表不會用到別人的結果。',
    },
    {
      id: 'ag15-q-format', prompt: '為什麼查核步驟要搭配固定的結果格式？',
      options: ['格式固定，模型就不會再寫出錯的內容', '自由寫的筆記比較短，所以查核比較省 token', '查核只看最後的報告，不需要再看每一份筆記', '固定格式有來源和日期欄，查核才有東西可以對'],
      answer: 3, explanation: '查核要把報告和筆記裡的來源、日期拿出來對。自由寫的筆記沒有固定的欄位，查核照樣花 token，卻看不出舊資料。固定格式不保證不出錯，也不比較短。',
    },
    {
      id: 'ag15-q-cost', prompt: 'Anthropic 寫到，他們的多 Agent 研究系統用的 token 約是一般對話的 15 倍。這個數字對你自己的任務代表什麼？',
      options: ['只是他們那個系統的量測，要用自己的任務量', '只要改成多 Agent，token 就會變成原來的 15 倍', '你的系統也一定會是 15 倍，所以根本不值得做', '單一 Agent 永遠比多 Agent 省，不用再比較了'],
      answer: 0, explanation: '倍數取決於任務、上下文長度和架構。課程的示意資料裡，資料多的時候協調者還比單一 Agent 省，資料少的時候卻比較貴。所以要用自己的任務量，不能直接套。',
    },
    {
      id: 'ag15-q-when', prompt: '哪一種工作最不適合拆給各自獨立的子 Agent？',
      options: ['從四個網站各找一款車的資料，再放在一起比較', '比較三家保險的條款，每一家分開讀，最後再合併', '幾個部分要一起改同一份程式，每個決定都影響別人', '把很多網頁各自整理成摘要，最後合成一份報告'],
      answer: 2, explanation: '各部分要互相配合、決定會互相影響的工作，子 Agent 看不到彼此的決定，容易做出互相衝突的東西。找資料、各自摘要這類可以分開的工作，才適合拆。',
    },
  ],
  agents: {
    teams: [ARCH, BRIEF, ERROR],
    exercises: [
      {
        id: 'ag15-p-compare', kind: 'table', title: '練習一：四種做法的數字',
        statement: '用「同一份研究，四種做法」。「四個問題」是指範圍選「四個問題，每個都要讀很多頁」。先自己推想，再用探索器核對。',
        blanks: [
          { id: 'single', label: '單一 Agent，四個問題：「車價與補助」怎麼了', query: { of: 'team-fate', ...TRY, case: 'whole', task: 'price', settings: { arch: 'single' } }, answer: FATE_WORDS.lost, options: FATES },
          { id: 'team', label: '協調者加子 Agent，四個問題：一共幾秒', query: { of: 'team-seconds', ...TRY, case: 'whole', settings: { arch: 'team' } }, answer: 57 },
          { id: 'handoff', label: '交接（只交筆記），四個問題：一共幾個 token', query: { of: 'team-tokens', ...TRY, case: 'whole', settings: { arch: 'handoff' } }, answer: 19870 },
          { id: 'group', label: '群組協作，四個問題：呼叫幾次', query: { of: 'team-calls', ...TRY, case: 'whole', settings: { arch: 'group' } }, answer: 8 },
          { id: 'small', label: '單一 Agent，只問一款車的補助與保固：一共幾個 token', query: { of: 'team-tokens', ...TRY, case: 'small', settings: { arch: 'single' } }, answer: 4090 },
        ],
        hints: ['群組協作每位發言以前，都要多一次呼叫選下一位。', '交接只交筆記時，每位的上下文都是自己讀的頁面加上前面的筆記。'],
        explanation: '單一 Agent 的上下文放不下四個問題，最舊的「車價與補助」被擠掉。協調者的車價、充電、保固同時做，費用要等車價，共 57 秒。交接最省 token，19,870 個，但一位做完才換下一位。群組協作的 4 次發言各多一次選人，共 8 次呼叫。資料很少時，單一 Agent 只要 4,090 個 token。',
        mistakes: [
          { answer: { single: FATE_WORDS.right, team: '57', handoff: '19870', group: '8', small: '4090' }, why: '單一 Agent 放得下嗎？它的上下文比 12,000 個 token 的上限長。' },
          { answer: { single: FATE_WORDS.lost, team: '102', handoff: '19870', group: '8', small: '4090' }, why: '102 秒是一件接一件做的時間。協調者讓三件同時做。' },
          { answer: { single: FATE_WORDS.lost, team: '57', handoff: '19870', group: '4', small: '4090' }, why: '只算了發言，漏了每次發言前選人的那一次呼叫。' },
          { answer: { single: FATE_WORDS.lost, team: '57', handoff: '23100', group: '8', small: '7490' }, why: '23,100 和 7,490 是協調者的 token，不是交接和單一 Agent 的。' },
        ],
      },
      {
        id: 'ag15-p-brief', kind: 'table', title: '練習二：說明太短，錯誤也傳下去',
        statement: '用「任務說明和結果格式」和「一個錯誤傳到哪裡」，架構都選協調者加子 Agent。先自己推想，再核對。',
        blanks: [
          { id: 'early', label: '任務說明只寫一句，四個問題：「每年的使用費用」怎麼了', query: { of: 'team-fate', explorer: 'ag15-team-brief', case: 'whole', task: 'cost', settings: { arch: 'team', brief: 'one' } }, answer: FATE_WORDS.early, options: FATES },
          { id: 'thin', label: '同一個設定：「電池保固與保險」怎麼了', query: { of: 'team-fate', explorer: 'ag15-team-brief', case: 'whole', task: 'warranty', settings: { arch: 'team', brief: 'one' } }, answer: FATE_WORDS.thin, options: FATES },
          { id: 'repeated', label: '同一個設定：重複讀了幾份頁面', query: { of: 'team-repeated', explorer: 'ag15-team-brief', case: 'whole', settings: { arch: 'team', brief: 'one' } }, answer: 1 },
          { id: 'passed', label: '補助公告是去年的，沒有查核：「每年的使用費用」怎麼了', query: { of: 'team-fate', explorer: 'ag15-team-error', case: 'old', task: 'cost' }, answer: FATE_WORDS.passed, options: FATES },
          { id: 'tokens', label: '同一個情況，加上查核（固定格式）：一共幾個 token', query: { of: 'team-tokens', explorer: 'ag15-team-error', case: 'old', settings: { check: true } }, answer: 37300 },
          { id: 'blind', label: '同一個情況，加上查核，但結果格式是自由寫：查核的結果', query: { of: 'team-checked', explorer: 'ag15-team-error', case: 'old', settings: { check: true, format: 'free' } }, answer: CHECKED_WORDS.blind, options: CHECKS },
        ],
        hints: ['沒有人告訴它要等車價，它會怎麼做？', '查核要有欄位可以比對。'],
        explanation: '任務說明只有一句，四位同時開始：「每年的使用費用」沒等車價就自己猜，「電池保固與保險」漏了年限和里程，「每年的使用費用」又把充電費的頁面讀了第二次，重複 1 份。舊的補助公告讓車價錯，用了它的每年費用也跟著錯。查核加上固定格式，發現後重做，共 37,300 個 token。自由寫的筆記沒有東西可以比對，查核了也看不出來。',
        mistakes: [
          { answer: { early: FATE_WORDS.thin, thin: FATE_WORDS.early, repeated: '1', passed: FATE_WORDS.passed, tokens: '37300', blind: CHECKED_WORDS.blind }, why: '「沒有等到結果」和「漏了細節」弄反了。沒有先後的順序，是每年費用在猜；沒寫的年限和里程，是保固在漏。' },
          { answer: { early: FATE_WORDS.early, thin: FATE_WORDS.thin, repeated: '1', passed: FATE_WORDS.stale, tokens: '37300', blind: CHECKED_WORDS.blind }, why: '「每年的使用費用」自己讀的來源沒有問題，錯的是它用了車價的結果。' },
          { answer: { early: FATE_WORDS.early, thin: FATE_WORDS.thin, repeated: '1', passed: FATE_WORDS.passed, tokens: '37300', blind: CHECKED_WORDS.caught }, why: '自由寫的筆記沒有來源和日期的欄位，查核照樣花 token，但是找不出問題。' },
          { answer: { early: FATE_WORDS.early, thin: FATE_WORDS.thin, repeated: '0', passed: FATE_WORDS.passed, tokens: '25700', blind: CHECKED_WORDS.blind }, why: '重複讀的頁面有 1 份。25,700 是沒有出錯、查核也沒發現問題時的 token。' },
        ],
      },
      {
        id: 'ag15-p-design', kind: 'design', title: '練習三：替三種研究範圍分工',
        statement: '小玲的研究有三種範圍。替每一種選一種架構；任務說明、結果格式和查核步驟三種範圍共用。每一種範圍都要把四件（或兩件）事實正確地寫進報告，token 和秒數也不能超過限制。',
        task: { of: 'team', data: DATA, limits: [{ case: 'small', tokens: 7000, seconds: 70 }, { case: 'whole', tokens: 27000, seconds: 80 }, { case: 'old', tokens: 40000, seconds: 120 }] },
        answer: { 'arch.small': 'single', 'arch.whole': 'team', 'arch.old': 'team', brief: 'full', format: 'fixed', check: 'yes' },
        hints: ['先看「補助公告是去年的」，沒有查核時有幾件事是錯的。', '只有一種架構，能在 80 秒內做完四個問題，而且四件都對。', '只問一款車的補助與保固時，先看固定成本。'],
        explanation: '第三種範圍的補助公告是舊的，一定要有查核，而查核要固定格式才比對得出來，所以三種範圍共用「有查核、固定格式」。任務說明寫一句，協調者的幾位子 Agent 會沒等結果、漏細節，所以要寫完整。四個問題要在 80 秒內，只有協調者加子 Agent 做得到：單一 Agent 和群組協作會擠掉車價，交接要 105 秒。只問一款車時，單一 Agent 或交接都夠，協調者多了固定成本，超過 7,000 個 token。',
        mistakes: [
          { answer: { 'arch.small': 'team', 'arch.whole': 'team', 'arch.old': 'team', brief: 'full', format: 'fixed', check: 'yes' }, why: '資料很少的範圍用協調者，固定的成本讓 token 超過限制。' },
          { answer: { 'arch.small': 'single', 'arch.whole': 'single', 'arch.old': 'team', brief: 'full', format: 'fixed', check: 'yes' }, why: '四個問題的上下文放不下，單一 Agent 把車價擠掉了，加了查核重做還要多花時間和 token。' },
          { answer: { 'arch.small': 'single', 'arch.whole': 'team', 'arch.old': 'team', brief: 'full', format: 'fixed', check: 'no' }, why: '沒有查核，舊的補助公告讓兩件事都錯了。' },
          { answer: { 'arch.small': 'single', 'arch.whole': 'team', 'arch.old': 'team', brief: 'one', format: 'fixed', check: 'yes' }, why: '任務說明只寫一句，子 Agent 會沒等結果、漏掉細節，查核雖然找得到，但重做讓 token 和秒數都超過了。' },
          { answer: { 'arch.small': 'single', 'arch.whole': 'team', 'arch.old': 'team', brief: 'full', format: 'free', check: 'yes' }, why: '結果自由寫，查核沒有欄位可以比對，舊資料沒被發現。' },
        ],
      },
      {
        id: 'ag15-p-split', kind: 'classify', title: '練習四：拆，還是不拆',
        statement: '看每一件事，選最合適的做法。',
        categories: WAYS,
        items: [
          { id: 'short', text: '只要查一台車的售價，網頁很短', answer: 0, why: '頁面很少，拆開的固定成本比省下的多。' },
          { id: 'insurers', text: '比較五家保險公司的條款，每家的條款都很長、互不相關，使用者在等結果', answer: 1, why: '各家分開同時讀，每位的上下文短。' },
          { id: 'desk', text: '客服先由接待 Agent 判斷是帳單還是故障，再轉給有帳單工具或故障工具的 Agent，由它接手這段對話', answer: 2, why: '下一位有不同的工具，要接手整件事，是交接。' },
          { id: 'plan', text: '三位專長不同的 Agent 討論一份活動企畫，輪流發言、互相修正', answer: 3, why: '每位都要看到所有人說的話，反覆修正，是群組協作。' },
          { id: 'translate', text: '把一份兩頁的通知改成英文', answer: 0, why: '一件很短的事，一個 Agent 就夠。' },
          { id: 'counties', text: '十個縣市的活動資料各自查，最後合成一張表', answer: 1, why: '各縣市互不相關，可以同時查，最後由協調者合成。' },
          { id: 'notes', text: '一位先整理會議的重點，下一位用重點寫公告，再下一位排版，一位做完才換下一位', answer: 2, why: '前後相接，每一位只拿到整理過的重點，是交接。' },
          { id: 'code', text: '幾個部分要一起改同一個程式，每個決定都會影響別人', answer: 0, why: '各部分要互相配合，拆開會做出互相衝突的決定，先用一個 Agent。' },
        ],
        hints: ['先問各部分是不是可以分開、可以同時做。', '再問下一位是不是要接手整件事。'],
        explanation: '資料少、或各部分要互相配合的，用單一 Agent。各部分互不相關、可以同時做的，用協調者加子 Agent。一位做完交給下一位，或轉給有不同工具的，是交接。大家要看到所有人的內容、反覆修正的，是群組協作，但成本最高。',
        mistakes: [
          { answer: { short: '1', insurers: '1', desk: '2', plan: '3', translate: '0', counties: '1', notes: '2', code: '0' }, why: '一台車、很短的網頁，拆開反而多花固定成本。' },
          { answer: { short: '0', insurers: '1', desk: '3', plan: '3', translate: '0', counties: '1', notes: '2', code: '0' }, why: '客服轉給另一位專長的 Agent，不是大家輪流討論。' },
          { answer: { short: '0', insurers: '1', desk: '2', plan: '3', translate: '0', counties: '1', notes: '2', code: '1' }, why: '要一起改同一個程式，各部分的決定會互相影響，分給彼此看不到的子 Agent 容易衝突。' },
          { answer: { short: '0', insurers: '0', desk: '2', plan: '3', translate: '0', counties: '1', notes: '2', code: '0' }, why: '五家的條款很長又互不相關，單一 Agent 的上下文會擠不下，而且慢。' },
        ],
      },
    ],
  },
};
