import type { CostData, CostExplorer } from '@/lib/agent/cost';
import type { LessonContent } from '../schema';

/**
 * AG23 Agent 成本與延遲 (agent-explorer: cost-calculator, AE `cost`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5, no Python). A travel agency's trip helper in Tainan answers
 * a question, plans a day, and plans two days and one night. Each task is a few model calls with tool calls between them. The learner sees what one task costs and how
 * long it takes (reading in, writing out, waiting for tools), then turns on a prompt cache, runs the tools at the same time, uses a small model for the easy steps, and sets a
 * limit on calls and on points. Three things have to show: the cheapest setting is not always the best (a small model gets a hard step wrong, and doing it again costs more), running
 * tools together saves time and not tokens, and a limit that is too tight stops a task halfway. What a context is and how it grows is AG08's; the stop conditions of a loop are AG06's;
 * what a team of agents costs is AG15's; the amount a person has to approve is AG16's.
 *
 * Every price, token count, speed, tool time and "which step a small model gets wrong" is the course's own (示意資料): no price list, no model and no tool was asked or called,
 * and no real model is named. The cache lifetime here is 60 seconds so that an expiry can be seen in a short task; the lifetime a service gives is another number. The rule that a small
 * model's cache cannot be used by the big one is this lesson's setting, not a finding about any service. tests/ag23-facts.test.ts holds the prose to the engine (src/lib/agent/cost.ts).
 *
 * Sources, read on 2026-12-21: Claude Docs, prompt caching (https://platform.claude.com/docs/en/build-with-claude/prompt-caching: a cache read costs 0.1 times the base input price; the
 * default lifetime is 5 minutes and is refreshed at no extra cost each time the cached content is used, measured from the start of the request that used it; a longer lifetime exists at an extra
 * cost; the whole prefix of tools, system and messages has to match exactly and a change at one level invalidates the later ones; a minimum length that can be cached differs by model; hits
 * give a better time to first token and have no effect on the output); Claude Docs, parallel tool use (https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use: by
 * default Claude may call several tools in one response, and how those calls are run, at the same time or one by one, is the developer's decision); Anthropic, Building effective agents
 * (https://www.anthropic.com/engineering/building-effective-agents: agentic systems often trade latency and cost for better task performance; routing easy and common questions to smaller,
 * cheaper models and hard ones to more capable models; agents should include stopping conditions such as a maximum number of iterations). Nothing here says what any service charges.
 */
const DATA: CostData = {
  request: '安平旅行社的行程小幫手：回答客人的問題、排一天的安平行程、排兩天一夜的行程。每一步先請模型想，需要資料時再呼叫工具，工具的結果會接在後面，下一次呼叫要把前面的內容全部再送一次。',
  model: {
    base: 2400, read: 10, write: 125, ttl: 60,
    tiers: {
      big: { label: '大模型', price: { input: 60, output: 300 }, speed: { read: 200, cached: 20, write: 20000 } },
      small: { label: '小模型', price: { input: 20, output: 100 }, speed: { read: 80, cached: 10, write: 8000 } },
    },
  },
  tools: [
    { id: 'weather', label: '查天氣預報', seconds: 2, tokens: 300, parallel: true },
    { id: 'hours', label: '查景點的營業時間', seconds: 2, tokens: 600, parallel: true },
    { id: 'route', label: '查景點之間的交通時間', seconds: 3, tokens: 800, parallel: true },
    { id: 'hotel', label: '查住宿的空房與房價', seconds: 6, tokens: 1500, parallel: true },
    { id: 'reply', label: '向民宿確認房間（等老闆回覆）', seconds: 75, tokens: 200, parallel: true },
    { id: 'sheet', label: '寫進行程表', seconds: 3, tokens: 150, parallel: false },
  ],
  cases: [
    { id: 'faq', label: '問安平老街怎麼去', request: 100, steps: [{ id: 'say', label: '回答客人', writes: 120, tools: [] }] },
    {
      id: 'day', label: '一天的安平行程', request: 200,
      steps: [
        { id: 'look', label: '查天氣、營業時間和交通', writes: 80, tools: ['weather', 'hours', 'route'] },
        { id: 'order', label: '排出參觀順序', writes: 150, tools: ['sheet'], hard: true },
        { id: 'say', label: '寫成行程給客人', writes: 400, tools: [] },
      ],
    },
    {
      id: 'trip', label: '兩天一夜、預算 6,000 元', request: 260,
      steps: [
        { id: 'look', label: '查天氣、營業時間和交通', writes: 100, tools: ['weather', 'hours', 'route'] },
        { id: 'hotel', label: '查住宿的空房與房價', writes: 80, tools: ['hotel'] },
        { id: 'pick', label: '挑一間，向民宿確認', writes: 150, tools: ['reply'], hard: true },
        { id: 'order', label: '排兩天的參觀順序', writes: 200, tools: ['sheet'], hard: true },
        { id: 'say', label: '寫成行程給客人', writes: 500, tools: [] },
      ],
    },
  ],
};
const ROUNDS = [3, 5, 8, 12], BUDGETS = [800, 1500, 2500, 4000];
const START = { cache: false, pick: 'big', tools: 'parallel', check: true, rounds: 12, budget: 4000 } as const;
const BILL: CostExplorer = {
  ...DATA, view: 'cost', id: 'ag23-e-bill', title: '一件任務花在哪裡', case: 'trip', settings: START, switches: ['tools'], rounds: ROUNDS, budgets: BUDGETS,
  description: '選一件任務，一次呼叫一次呼叫地看：讀進去多少 token、寫出來多少、花幾點，還有等了幾秒。再把同一步的工具換成「一個一個執行」，比較時間和費用。',
};
const SAVE: CostExplorer = {
  ...DATA, view: 'cost', id: 'ag23-e-save', title: '提示快取與模型分級', case: 'day', settings: START, switches: ['cache', 'pick', 'check'], rounds: ROUNDS, budgets: BUDGETS,
  description: '一次改一個設定：開提示快取、簡單的步驟用小模型、答案出來以後要不要核對。三件任務都看，看花多少點、花多久、答案對不對。',
};
const LIMIT: CostExplorer = {
  ...DATA, view: 'cost', id: 'ag23-e-limit', title: '回合與預算上限', case: 'trip', settings: START, switches: ['pick', 'limits'], rounds: ROUNDS, budgets: BUDGETS,
  description: '把回合上限和預算上限調小，看任務停在哪一步、已經花了多少。再換成全用小模型，看重做的呼叫怎麼把額度用完。',
};

export const AG23: LessonContent = {
  lessonId: 'AG23',
  motivation: 'Agent 做一件事要呼叫好幾次模型，每一次都要把前面的內容重送一遍，工具還要等。一件事花幾點、等幾秒，客人和老闆都會在意。這一課用安平旅行社的行程小幫手，看一次任務的費用和時間花在哪裡，再試提示快取、同時呼叫工具、模型分級，和回合與預算上限，看哪一個真的省，哪一個看起來省、卻讓答案變錯或變貴。',
  sections: [
    {
      id: 'ag23-bill', title: '一件任務花在哪裡',
      blocks: [
        { type: 'p', text: '安平旅行社請一個行程小幫手回答客人。客人說：「兩天一夜，預算 6,000 元，幫我排。」小幫手要先查天氣、營業時間和交通，再查住宿，挑一間向民宿確認，排順序，最後寫成行程。這五步，每一步都要呼叫一次模型。' },
        { type: 'p', text: '先看錢。模型服務按 token 計費，讀進去的和寫出來的分開算，這叫 token 計費。token 是模型處理文字的單位，LLM01 說過。每一次呼叫，前面的內容都要再送一次，所以讀進去的 token 會越來越多。為什麼越來越多，AG08 講過，這裡只看它花多少。' },
        { type: 'p', text: '這一課所有的價格、token 數和時間，都是課程編的示意資料，單位叫「點」，不是任何一家服務的價格，也沒有真實的模型。' },
        { type: 'example', id: 'ag23-e-bill' },
        { type: 'table', head: ['第幾次呼叫', '讀進去', '寫出來', '費用'], rows: [
          ['1 查天氣、營業時間和交通', '2,660', '100', '190 點'],
          ['2 查住宿的空房與房價', '4,460', '80', '292 點'],
          ['3 挑一間，向民宿確認', '6,040', '150', '407 點'],
          ['4 排兩天的參觀順序', '6,390', '200', '443 點'],
          ['5 寫成行程給客人', '6,740', '500', '554 點'],
          ['合計', '26,290', '1,030', '1,886 點'],
        ] },
        { type: 'p', text: '全部讀進去 26,290 個 token，只寫出 1,030 個。大模型的價格是讀進去每 1,000 個 60 點、寫出來每 1,000 個 300 點，所以讀的花 1,577 點，寫的花 309 點。寫出來的單價高，但讀得太多，讀的還是占了大部分。' },
        { type: 'p', text: '再看時間。一次任務的時間是延遲，由三個部分組成，這是延遲組成：讀進去要花時間，寫出來要花時間，還有等工具回覆的時間。三個部分各看一次：' },
        { type: 'table', head: ['延遲組成', '秒數', '花在哪裡'], rows: [
          ['讀進去', '5.2 秒', '26,290 個 token 讀完'],
          ['寫出來', '20.6 秒', '1,030 個 token 一個一個寫'],
          ['等工具', '87.0 秒', '其中向民宿確認就等了 75 秒'],
          ['合計', '112.8 秒', '五次呼叫接起來的時間'],
        ] },
        { type: 'p', text: '這一件任務，等工具占了 87 秒。模型讀和寫一共 25.8 秒，再快一倍，約省 13 秒，等工具的 87 秒一秒也沒少。所以要省時間，先看時間花在哪一段，不要先換模型。' },
      ],
    },
    {
      id: 'ag23-parallel', title: '同時呼叫工具：省時間，不省 token',
      blocks: [
        { type: 'p', text: '「查天氣、營業時間和交通」這一步要用三個工具，彼此不用等對方的結果。Claude 預設可以在一次回應裡要求好幾個工具，文件寫的是：這些呼叫要同時跑還是一個一個跑，由開發者決定（查閱日期 2026-12-21）。' },
        { type: 'p', text: '同時跑，這一步只要等最慢的那一個，是 3 秒。一個一個跑，要把 2、2、3 秒加起來，是 7 秒。' },
        { type: 'table', head: ['任務', '同時執行', '一個一個執行', '讀進去／寫出來', '費用'], rows: [
          ['一天的安平行程', '20.9 秒', '24.9 秒', '11,660／630', '889 點'],
          ['兩天一夜', '112.8 秒', '116.8 秒', '26,290／1,030', '1,886 點'],
        ] },
        { type: 'p', text: '兩種跑法，讀進去、寫出來的 token 和費用完全一樣，只有時間不同。同時跑只是把等待疊在一起，沒有少送任何一個字，所以省時間，不省 token。' },
        { type: 'list', ordered: false, items: [
          '兩天一夜只省了 4 秒，因為最久的是向民宿確認的 75 秒，那一步只有這一個工具，沒有別的可以和它同時跑。',
          '「寫進行程表」不能和別的工具同時跑，兩個一起寫同一張表，會互相蓋掉。這種工具要一個一個來。',
          '工具之間有先後關係時也不能同時：後一個要用前一個的結果，就得等。',
        ] },
      ],
    },
    {
      id: 'ag23-cache', title: '提示快取：命中便宜，寫入貴一點',
      blocks: [
        { type: 'p', text: '每次呼叫都重送一樣的開頭，模型就要重新讀一遍。提示快取（prompt caching）是讓服務把讀過的開頭存起來，下次開頭一模一樣，就直接接著用。LLM11 講過條件和排法，這一課只算它值不值得。' },
        { type: 'p', text: '官方文件寫的做法（查閱日期 2026-12-21）：命中的部分只收一般讀進去價格的 0.1 倍；預設保存 5 分鐘，每次用到會重新計時；前面的工具、system 和訊息要完全相同，改一個地方，後面都不命中；命中的第一個字也出來得比較快；對寫出來的內容沒有影響。第一次存進去，要另外多付一點。' },
        { type: 'p', text: '這一課的設定：命中收 10%，第一次寫入收 125%，保存 60 秒。60 秒是為了在短短一件任務裡看得到過期，不是任何一家的數字。每件任務開始時，快取都是空的。' },
        { type: 'example', id: 'ag23-e-save' },
        { type: 'table', head: ['快取', '問路（1 次呼叫）', '一天行程', '兩天一夜'], rows: [
          ['關', '186 點', '889 點', '1,886 點'],
          ['開', '224 點', '582 點', '1,349 點'],
        ] },
        { type: 'p', text: '問路只呼叫一次，寫進去的開頭沒有機會再用，白白多付 38 點。一天行程有三次呼叫，後面兩次都命中，省了 307 點。快取要有下一次呼叫才划算。' },
        { type: 'p', text: '還有保存的時間。兩天一夜的第 3 次呼叫要等民宿 75 秒，下一次呼叫開始時，快取已經過了 60 秒，一個 token 也沒命中，6,390 個又寫入一次，這一次要 539 點，不開快取只要 443 點。真實服務的保存時間比較長，但等得夠久就會遇到同樣的事，所以長時間的等待要想一想快取還在不在。' },
      ],
    },
    {
      id: 'ag23-tiers', title: '模型分級：簡單的給小模型',
      blocks: [
        { type: 'p', text: '大模型比較貴也比較慢，小模型便宜又快，可是難的步驟比較容易做錯。模型分級就是照步驟的難度分工：簡單的給小模型，難的留給大模型。Anthropic 的《Building effective agents》也提到這種路由的做法（查閱日期 2026-12-21）。' },
        { type: 'p', text: '這一課的資料裡，小模型在「排出參觀順序」、「挑一間，向民宿確認」和「排兩天的參觀順序」這三種難的步驟會出錯，其他步驟都對。出錯的時候，模型自己不知道，要靠程式在答案出來以後核對，核對到錯的，就從第一個錯的步驟開始，改用大模型重做，後面的步驟也要重做。' },
        { type: 'table', head: ['做法', '一天行程', '兩天一夜'], rows: [
          ['每一步都用大模型', '889 點，答案正確', '1,886 點，答案正確'],
          ['簡單的步驟用小模型，難的用大模型', '502 點，答案正確', '1,195 點，答案正確'],
          ['每一步都用小模型，不核對', '297 點，答案是錯的', '629 點，答案是錯的'],
          ['每一步都用小模型，核對、重做', '1,006 點（5 次呼叫）', '2,033 點（8 次呼叫）'],
        ] },
        { type: 'p', text: '最便宜的是第三列，可是答案是錯的，客人拿到錯的行程，一點都不省。第四列答案對了，卻比全用大模型更貴：小模型先做了一遍，錯了又用大模型整段重做，兩次的錢都要付。兩天一夜也慢很多，196.1 秒，全用大模型是 112.8 秒。' },
        { type: 'p', text: '只讓小模型做簡單的步驟（第二列），省下的最多，又不用重做。另外，這一課設定小模型寫進去的快取，大模型用不到。所以分級加上快取，一天行程是 544 點，比不開快取的 502 點還多：小模型寫了快取，換大模型後接不上，又寫一份。各家服務怎麼處理，要查它的文件。' },
      ],
    },
    {
      id: 'ag23-limits', title: '回合與預算上限：設太緊，任務會停在半路',
      blocks: [
        { type: 'p', text: '前面都是在省。可是 Agent 也可能一直做下去，所以要替每件任務設上限：最多呼叫幾次模型，最多花幾點。Anthropic 的文章說，Agent 應該有停止的條件，例如最多幾回（查閱日期 2026-12-21）。預算上限就是其中一種。上限怎麼擋、SDK 的預設值是什麼，AG06 講過，這裡看的是設錯了會怎樣。' },
        { type: 'p', text: '這一課的規則是：每次呼叫前先檢查，先看回合數，再看已花的加上這一次要花的，會不會超過預算。超過就不呼叫，任務停在那一步。重做的呼叫也算。' },
        { type: 'example', id: 'ag23-e-limit' },
        { type: 'table', head: ['設定（兩天一夜）', '結果'], rows: [
          ['全用大模型，最多 3 次呼叫', '停在「排兩天的參觀順序」，已花 889 點，沒有行程'],
          ['全用大模型，預算 1,500 點', '停在「寫成行程給客人」，已花 1,332 點，沒有行程'],
          ['全用小模型（核對），最多 5 次呼叫', '停在重做的「挑一間，向民宿確認」，已花 629 點，手上的答案是錯的'],
          ['全用大模型，最多 5 次、預算 2,500 點', '做完，花 1,886 點'],
        ] },
        { type: 'p', text: '停下來不等於省錢。預算 1,500 點的那一列，任務做了四步，花了 1,332 點，客人什麼都沒拿到。上限不是越小越好，太小會把已經花掉的錢變成白花。' },
        { type: 'p', text: '設的時候，先量正常做完要幾次、花幾點，再留一點空間。這件任務全用大模型要 5 次、1,886 點；如果允許小模型出錯後重做，最多要 8 次、2,033 點。回合上限設 5，重做就沒有空間；預算設 1,500，全用大模型連正常的都做不完；換成簡單的步驟用小模型，花得比較少，同樣的預算可能就夠。所以上限要配合設定來訂。上限要比正常多，但不要多到沒有作用。' },
      ],
    },
    {
      id: 'ag23-choose', title: '怎麼取捨',
      blocks: [
        { type: 'p', text: '三件任務各做一次，把全部的費用加起來，再看最慢的一件要幾秒，才看得出哪種設定值得。每一種都用同樣的上限，答案不對的也列出來：' },
        { type: 'table', head: ['設定', '三件任務共花', '最慢的一件', '答案都對嗎'], rows: [
          ['全用大模型，不開快取', '2,961 點', '112.8 秒', '都對'],
          ['全用大模型，開快取', '2,155 點', '110.4 秒', '都對'],
          ['簡單的用小模型，不開快取', '1,759 點', '103.0 秒', '都對'],
          ['簡單的用小模型，開快取', '2,010 點', '102.8 秒', '都對'],
          ['全用小模型，核對、重做', '3,101 點', '196.1 秒', '都對'],
          ['全用小模型，不核對', '988 點', '97.3 秒', '只有 1 件對'],
        ] },
        { type: 'p', text: '最省的是「簡單的用小模型，不開快取」，花 1,759 點。最便宜的是最後一列，卻有兩件是錯的。開快取對這三件任務加起來，用大模型時有省，配合小模型反而多花。每個設定都要用你自己的任務試，不要照別人的結論。' },
        { type: 'p', text: '這個取捨，Anthropic 的文章也寫了：Agent 常常用延遲和費用，換比較好的結果，所以要找夠用的最簡單做法，需要的時候才加複雜度（查閱日期 2026-12-21）。下面的練習，請你替三件任務選一組設定，要全做完、答案對，總費用和最慢的時間都不超過。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    { id: 'ag23-q-bill', prompt: '兩天一夜的任務，費用 1,886 點。這些點大部分花在哪裡？', options: ['寫出來的 token，因為寫出來的單價最高', '工具的執行，因為每次呼叫工具都要另外付一筆費用給對方', '讀進去的 token，因為每次呼叫都要把前面的內容重送', '模型的思考時間，因為思考越久越貴'],
      answer: 2, explanation: '讀進去 26,290 個 token，花 1,577 點；寫出來 1,030 個，花 309 點。寫出來單價高，但量少很多。這一課的工具不另外收費。' },
    { id: 'ag23-q-parallel', prompt: '兩個互不相干的工具，從一個一個執行改成同時執行，會有什麼變化？', options: ['等待時間縮短，token 和費用不變', '費用降低，因為兩個工具共用一次呼叫', '費用升高，因為同時跑要多付錢', '時間和費用都不變，因為模型要看完兩個結果才繼續'],
      answer: 0, explanation: '同時跑，一步只要等最慢的那一個，所以時間縮短。送給模型的 token 沒有少，費用不變。一天行程從 24.9 秒變 20.9 秒，都是 889 點。' },
    { id: 'ag23-q-faq', prompt: '客人只問一句「安平老街怎麼去」，模型呼叫一次就回答。開提示快取會怎樣？', options: ['費用更低，因為快取命中的價格一定比一般的便宜很多', '時間縮短，因為快取會讓模型只讀前面的一半，所以一定比較快', '費用多一點，因為存進去要多付，卻沒有下一次可以用', '不會有變化，因為只有一次呼叫快取沒有作用'],
      answer: 2, explanation: '第一次存進去收 125%，沒有下一次呼叫命中，就是多付。問路從 186 點變 224 點。快取要有後面的呼叫才划算。' },
    { id: 'ag23-q-expire', prompt: '兩天一夜開了快取，向民宿確認等了 75 秒，下一次呼叫會怎樣？', options: ['照樣命中，因為前面送出的內容完全沒有改變，所以快取會一直留著', '過期了，要重新寫入，比不開快取還貴', '只會命中一半，因為前面的內容有一部分比較短，沒有超過最短長度', '任務停下來，因為快取過期是錯誤'],
      answer: 1, explanation: '這一課的快取保存 60 秒，從上一次用到的呼叫開始算。等了 75 秒，過期了，6,390 個 token 重新寫入，這一次 539 點，不開快取是 443 點。' },
    { id: 'ag23-q-wrong', prompt: '全部的步驟都用小模型，答案出來以後也不核對。為什麼它最便宜、卻不是好選擇？', options: ['因為小模型比較慢，客人要等的時間會比大模型更久', '因為小模型的單價其實比大模型高，所以反而更花錢', '因為小模型不能用工具', '難的步驟會做錯，而且沒有人發現，客人拿到錯的行程'],
      answer: 3, explanation: '一天行程只花 297 點，但「排出參觀順序」是錯的。錯的答案沒有價值，省下的錢沒有意義。' },
    { id: 'ag23-q-redo', prompt: '全用小模型並核對，一天行程花 1,006 點，全用大模型是 889 點。為什麼小模型反而更貴？', options: ['小模型先做一遍，從錯的步驟起又用大模型重做，兩次都付', '核對的時候，程式要另外付一筆固定的費用給模型服務', '小模型的單價其實比大模型高，只是看不出來而已', '重做的時候，所有的快取都不能再使用，所以每一步又要重新寫入'],
      answer: 0, explanation: '小模型做完三步（297 點），核對發現「排出參觀順序」錯了，從那一步起用大模型重做兩步（308 加 401 點），合計 1,006 點。' },
    { id: 'ag23-q-rounds', prompt: '兩天一夜全用大模型，回合上限設 3 次。結果會怎樣？', options: ['做完，只是因為少了幾次呼叫，所以比較慢', '做完，而且因為少了幾次呼叫，會省一些錢', '全部取消，因為任務沒有做完，所以一點錢都不收', '停在第 4 步前，已花 889 點，客人沒拿到行程'],
      answer: 3, explanation: '前 3 次呼叫花了 889 點，第 4 次要呼叫時已經到了上限，任務停下，沒有最後的行程。上限太緊，花掉的錢就白花了。' },
    { id: 'ag23-q-budget', prompt: '替兩天一夜的任務設預算上限，哪一個想法比較合理？', options: ['愈小愈好，這樣一定不會超支', '比正常做完的最高花費再多一點，也要想到重做', '設得很大，因為上限只是形式', '剛好等於全用大模型的 1,886 點，一點都不多留'],
      answer: 1, explanation: '正常做完要 1,886 點，允許小模型重做最多 2,033 點，所以預算要比這個多一點。太小任務會停在半路，太大就沒有作用，剛好等於正常值，也沒有空間給重做。' },
  ],
  agents: {
    costs: [BILL, SAVE, LIMIT],
    exercises: [
      {
        id: 'ag23-p-read', kind: 'table', title: '練習一：看懂一次任務的帳單',
        statement: '用「一件任務花在哪裡」。除非題目另外說明，都是它一開始的設定（全用大模型、同時執行）。',
        blanks: [
          { id: 'input', label: '「兩天一夜」：五次呼叫一共讀進去幾個 token', query: { of: 'cost-input', explorer: 'ag23-e-bill', case: 'trip' }, answer: 26290 },
          { id: 'cost', label: '「兩天一夜」：一共花幾點', query: { of: 'cost-cost', explorer: 'ag23-e-bill', case: 'trip' }, answer: 1886 },
          { id: 'last', label: '「兩天一夜」：第 5 次呼叫讀進去幾個 token', query: { of: 'cost-call-input', explorer: 'ag23-e-bill', case: 'trip', call: 5 }, answer: 6740 },
          { id: 'wait', label: '「兩天一夜」：等工具一共等幾秒', query: { of: 'cost-wait', explorer: 'ag23-e-bill', case: 'trip' }, answer: 87 },
          { id: 'serial', label: '「一天的安平行程」，工具改成一個一個執行：全部要幾秒', query: { of: 'cost-seconds', explorer: 'ag23-e-bill', case: 'day', settings: { tools: 'serial' } }, answer: 24.9, tolerance: 0.05 },
          { id: 'same', label: '同樣的設定（一個一個執行）：一共花幾點', query: { of: 'cost-cost', explorer: 'ag23-e-bill', case: 'day', settings: { tools: 'serial' } }, answer: 889 },
          { id: 'write', label: '「問安平老街怎麼去」：寫出幾個 token', query: { of: 'cost-output', explorer: 'ag23-e-bill', case: 'faq' }, answer: 120 },
        ],
        hints: ['每一次呼叫要把前面的內容全部讀一遍，所以讀進去的 token 會越來越多。', '同時跑和一個一個跑，只有時間不一樣，token 和費用一樣。', '等工具的時間，是每一步裡最久的那個（同時）或全部加起來（一個一個）。'],
        explanation: '五次呼叫讀進去 2,660、4,460、6,040、6,390、6,740，加起來 26,290，共 1,886 點。第 5 次讀進去的是 6,740。等工具是 3、6、75、3 秒，共 87 秒。一天行程一個一個跑，第一步要等 7 秒不是 3 秒，所以 24.9 秒；token 一樣，費用一樣，是 889 點。問路寫出 120 個 token。',
        mistakes: [
          { answer: { input: '1030', cost: '309', last: '500', wait: '75', serial: '20.9', same: '1006', write: '100' }, why: '1,030 是寫出來的 token，不是讀進去的。第 5 次讀進去的是前面全部的內容再加上工具的結果，不是它自己寫的 500。一個一個跑比較慢，不會是 20.9 秒，費用也不會因為跑法改變。' },
          { answer: { input: '26290', cost: '1886', last: '6740', wait: '87', serial: '24.9', same: '1006', write: '120' }, why: '費用是 889 點，不是 1,006 點。1,006 點是全用小模型並核對重做的費用，和跑法無關。' },
          { answer: { input: '26290', cost: '1886', last: '6740', wait: '87', serial: '20.9', same: '889', write: '120' }, why: '20.9 秒是同時執行。工具改成一個一個執行，第一步要等 2、2、3 秒加起來，共 7 秒，所以全部是 24.9 秒。' },
        ],
      },
      {
        id: 'ag23-p-cost', kind: 'table', title: '練習二：快取與模型分級，值不值得',
        statement: '用「提示快取與模型分級」。除非題目另外說明，都是它一開始的設定（全用大模型、不開快取、核對）。',
        blanks: [
          { id: 'faq', label: '「問安平老街怎麼去」，開提示快取：一共花幾點', query: { of: 'cost-cost', explorer: 'ag23-e-save', case: 'faq', settings: { cache: true } }, answer: 224 },
          { id: 'trip', label: '「兩天一夜」，開提示快取：一共花幾點', query: { of: 'cost-cost', explorer: 'ag23-e-save', case: 'trip', settings: { cache: true } }, answer: 1349 },
          { id: 'hit', label: '同樣的設定：第 4 次呼叫命中幾個 token', query: { of: 'cost-call-cached', explorer: 'ag23-e-save', case: 'trip', call: 4, settings: { cache: true } }, answer: 0 },
          { id: 'mixed', label: '「一天的安平行程」，簡單的步驟用小模型：一共花幾點', query: { of: 'cost-cost', explorer: 'ag23-e-save', case: 'day', settings: { pick: 'mixed' } }, answer: 502 },
          { id: 'small', label: '「一天的安平行程」，全用小模型、不核對：結果是', query: { of: 'cost-end', explorer: 'ag23-e-save', case: 'day', settings: { pick: 'small', check: false } }, answer: '做完，但答案是錯的', options: ['做完，答案正確', '做完，但答案是錯的', '到了回合上限，沒做完', '到了預算上限，沒做完'] },
          { id: 'redo', label: '「一天的安平行程」，全用小模型、核對重做：一共呼叫幾次', query: { of: 'cost-calls', explorer: 'ag23-e-save', case: 'day', settings: { pick: 'small' } }, answer: 5 },
          { id: 'slow', label: '「兩天一夜」，全用小模型、核對重做：全部要幾秒', query: { of: 'cost-seconds', explorer: 'ag23-e-save', case: 'trip', settings: { pick: 'small' } }, answer: 196.1, tolerance: 0.05 },
        ],
        hints: ['只呼叫一次的任務，快取沒有下一次可以用。', '快取保存的時間有限，等工具等太久就過期了。', '小模型錯了以後，從第一個錯的步驟起，後面的步驟都要用大模型重做。'],
        explanation: '問路開快取，第一次寫入多收，是 224 點，比不開的 186 點多。兩天一夜開快取，是 1,349 點。第 4 次呼叫前等了 75 秒，快取已經過期，命中 0 個，又寫入一次。簡單步驟用小模型，一天行程是 502 點。全用小模型不核對，是做完但答案錯。核對的話，「排出參觀順序」錯了，那一步和後面的一步要重做，共 5 次呼叫。兩天一夜小模型加重做要 196.1 秒，比全用大模型的 112.8 秒慢很多。',
        mistakes: [
          { answer: { faq: '186', trip: '1349', hit: '4460', mixed: '297', small: '做完，答案正確', redo: '3', slow: '97.3' }, why: '問路只呼叫一次，開快取要多付寫入的錢，不會比 186 點便宜。第 4 次呼叫前等了 75 秒，快取已過期，沒有命中。全用小模型不核對，難的步驟會做錯。核對重做要 5 次，不是 3 次。' },
          { answer: { faq: '224', trip: '1886', hit: '0', mixed: '502', small: '做完，但答案是錯的', redo: '5', slow: '112.8' }, why: '兩天一夜開快取以後是 1,349 點，不是 1,886 點。小模型加核對重做要 196.1 秒，不是全用大模型的 112.8 秒，因為做了兩遍。' },
          { answer: { faq: '224', trip: '1349', hit: '0', mixed: '889', small: '做完，但答案是錯的', redo: '3', slow: '196.1' }, why: '簡單的步驟用小模型是 502 點，889 點是全用大模型。核對重做的一天行程要 5 次呼叫：小模型 3 次，加上重做的 2 次。' },
        ],
      },
      {
        id: 'ag23-p-set', kind: 'design', title: '練習三：替三件任務選一組設定',
        statement: '三件任務（問路、一天行程、兩天一夜）都用同一組設定。條件：三件都要做完而且答案正確；全部加起來最多花 2,000 點；最慢的一件最多 105 秒。每一件任務最多呼叫幾次、最多花幾點，也要自己選。',
        task: { of: 'cost', data: DATA, rounds: [3, 5, 8], budgets: [800, 1500, 2500], cost: 2000, seconds: 105 },
        answer: { cache: 'no', pick: 'mixed', tools: 'parallel', check: 'yes', rounds: '5', budget: '1500' },
        hints: ['全用大模型不開快取，三件共 2,961 點，太貴。', '開快取不一定省：看看簡單的用小模型時，開了快取是更多還是更少。', '最慢的是兩天一夜，等民宿要 75 秒。看看一個一個跑和同時跑差幾秒。', '兩天一夜至少要呼叫 5 次，也要花 1,195 點以上。'],
        explanation: '簡單的步驟用小模型，不開快取，同時執行：三件共 1,759 點、最慢 103.0 秒，都做完而且答案正確。核對可以開，也可以不開，這一組設定小模型不會做錯難的步驟。回合上限要 5 次以上，預算要 1,500 點以上。不是只有這一組：選 8 次、2,500 點也可以。開快取反而變成 2,010 點，超過 2,000；一個一個跑最慢 107.0 秒，超過 105 秒；全用大模型最少也要 2,155 點。',
        mistakes: [
          { answer: { cache: 'no', pick: 'big', tools: 'parallel', check: 'yes', rounds: '5', budget: '1500' }, why: '全用大模型，三件共 2,961 點，超過 2,000 點；兩天一夜要 1,886 點，預算 1,500 點也不夠，會停在最後一步。' },
          { answer: { cache: 'yes', pick: 'mixed', tools: 'parallel', check: 'yes', rounds: '5', budget: '1500' }, why: '開快取，簡單的用小模型，三件共 2,010 點，超過 2,000 點。換模型接不上快取，寫了又寫。' },
          { answer: { cache: 'no', pick: 'small', tools: 'parallel', check: 'no', rounds: '5', budget: '1500' }, why: '全用小模型又不核對，一天行程和兩天一夜的答案是錯的。' },
          { answer: { cache: 'no', pick: 'small', tools: 'parallel', check: 'yes', rounds: '8', budget: '2500' }, why: '全用小模型加核對，答案對了，卻要共 3,101 點，最慢 196.1 秒，兩個都超過。' },
          { answer: { cache: 'no', pick: 'mixed', tools: 'serial', check: 'yes', rounds: '5', budget: '1500' }, why: '工具一個一個執行，兩天一夜最慢要 107.0 秒，超過 105 秒。' },
          { answer: { cache: 'no', pick: 'mixed', tools: 'parallel', check: 'yes', rounds: '3', budget: '1500' }, why: '回合上限只有 3 次，一天行程和兩天一夜都會停在半路。' },
          { answer: { cache: 'no', pick: 'mixed', tools: 'parallel', check: 'yes', rounds: '5', budget: '800' }, why: '預算只有 800 點，兩天一夜要 1,195 點，會停在半路。' },
        ],
      },
      {
        id: 'ag23-p-sort', kind: 'classify', title: '練習四：這個做法，省了什麼',
        statement: '替下面每個做法選一種結果。',
        categories: ['省時間，不省 token', '省費用', '看起來省，其實更貴或答案會錯'],
        items: [
          { id: 'parallel', text: '「查天氣、營業時間和交通」三個工具同時查', answer: 0, why: '時間從 7 秒變 3 秒，送給模型的 token 一樣多。' },
          { id: 'mixed', text: '簡單的步驟用小模型，難的步驟用大模型', answer: 1, why: '一天行程從 889 點變 502 點，答案一樣正確。' },
          { id: 'cache-long', text: '「兩天一夜」全用大模型，開提示快取', answer: 1, why: '多次呼叫的開頭一樣，命中便宜，這一課裡兩天一夜在全用大模型時，從 1,886 點變 1,349 點。' },
          { id: 'cache-faq', text: '只問一句、呼叫一次的問路也開提示快取', answer: 2, why: '寫入多付，又沒有下一次呼叫可以命中，從 186 點變 224 點。' },
          { id: 'small-nocheck', text: '每一步都用小模型，也不核對', answer: 2, why: '一天行程只要 297 點，但排順序的步驟是錯的，答案沒有用。' },
          { id: 'small-check', text: '每一步都用小模型，錯了再用大模型重做', answer: 2, why: '一天行程要 1,006 點，比全用大模型的 889 點還貴，也比較慢。' },
        ],
        hints: ['看它改變的是時間、費用，還是答案。', '重做的呼叫也要付錢。', '只呼叫一次的任務，快取沒有下一次可以用。'],
        explanation: '同時呼叫工具只省時間。簡單步驟用小模型、長任務開快取是真的省費用。問路也開快取、全用小模型不核對、全用小模型再重做，都是看起來省，實際上更貴或答案是錯的。',
        mistakes: [
          { answer: { parallel: '1', mixed: '1', 'cache-long': '1', 'cache-faq': '1', 'small-nocheck': '1', 'small-check': '1' }, why: '全都當成省費用。同時呼叫不減少 token，問路開快取多付 38 點，全用小模型的做法不是答案錯，就是更貴。' },
          { answer: { parallel: '0', mixed: '0', 'cache-long': '0', 'cache-faq': '0', 'small-nocheck': '0', 'small-check': '0' }, why: '全都當成只省時間。換成小模型和開快取，改變的是費用；全用小模型的兩種做法還有答案錯和重做的問題。' },
          { answer: { parallel: '0', mixed: '1', 'cache-long': '1', 'cache-faq': '1', 'small-nocheck': '2', 'small-check': '1' }, why: '全用小模型再重做，一天行程是 1,006 點，比全用大模型的 889 點還貴。問路開快取是 224 點，比不開的 186 點貴。' },
        ],
      },
    ],
  },
};
