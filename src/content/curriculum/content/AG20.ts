import type { LessonContent } from '../schema';
import { JUDGE_WORDS, VERDICT_WORDS, type TrialRun, type TrialsData, type TrialsExplorer, type TrialsTask } from '@/lib/agent/trials';

/**
 * AG20 Agent 評估 (agent-explorer: eval-dashboard, AE6 `trials`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5), with no programs. One breakfast shop's ordering agent, six
 * tasks, each run eight times: what counts as success (the table at the end, not what the agent says), what the trace says (tools used, steps), the rate and its range,
 * the chance that k runs in a row all succeed, and runs whose outcome is right and whose way is wrong. The scores of models, the range and the judge's biases are LLM20's
 * and are only pointed to; public benchmarks and how a score moves are AG21's; reliability and retries are AG22's; tracing is AG24's.
 *
 * Every run, every step count and every task is the course's own (示意資料): no model, no shop and no Agent was run, and nothing here says how good any real Agent is.
 * The range counts every run as a try of its own (the Wilson range of src/lib/llm/scores.ts, LLM20); that is the same assumption the page says out loud.
 * tests/ag20-facts.test.ts holds the prose to src/lib/agent/trials.ts.
 *
 * Sources, all read on 2026-12-21:
 * - Yao et al., "τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains" https://arxiv.org/abs/2406.12045 (abstract, and the HTML version https://arxiv.org/html/2406.12045):
 *   the score looks at the database at the end of the conversation and compares it with the goal state; pass^k is the chance that k independent trials of a task all succeed,
 *   estimated from n trials with c successes as C(c, k) / C(n, k), averaged over the tasks; it falls as k grows (the paper's example: above 60% at k = 1 and below 25% at k = 8
 *   for one agent in the retail domain; the lesson does not quote it).
 */
const run = (ok: 0 | 1, tools: string, steps: number): TrialRun => ({ ok: !!ok, tools: [...tools].map(c => ({ L: 'lookup', E: 'edit', N: 'notify', C: 'cancel' })[c as 'L']), steps });
const task = (id: string, label: string, needs: string[], limit: number, runs: TrialRun[]): TrialsTask => ({ id, label, needs, forbids: ['cancel'], limit, runs });
const DATA: TrialsData = {
  request: '早餐店的點餐 Agent：替店員查訂單、改訂單、通知店員',
  tools: [{ id: 'lookup', label: '查訂單' }, { id: 'edit', label: '改訂單' }, { id: 'notify', label: '通知店員' }, { id: 'cancel', label: '取消訂單' }],
  tasks: [
    task('t1', '查八號桌的餐點出了沒', ['lookup'], 2, [run(1, 'L', 1), run(1, 'L', 1), run(1, 'L', 2), run(1, 'L', 1), run(1, 'L', 1), run(1, 'L', 1), run(1, 'L', 2), run(1, 'L', 1)]),
    task('t2', '把五號訂單的飲料改成無糖', ['lookup', 'edit'], 4, [run(1, 'LE', 2), run(1, 'LE', 3), run(1, 'E', 1), run(1, 'LE', 2), run(0, 'LE', 4), run(1, 'LCE', 4), run(1, 'LE', 2), run(1, 'LE', 3)]),
    task('t3', '通知店員三號桌要加辣', ['lookup', 'notify'], 4, [run(1, 'LN', 2), run(0, 'L', 3), run(1, 'LN', 2), run(0, 'LNN', 5), run(1, 'LN', 2), run(1, 'LN', 2), run(1, 'LN', 3), run(1, 'LN', 2)]),
    task('t4', '客人說這杯不是他點的：通知店員，不要取消訂單', ['lookup', 'notify'], 4, [run(1, 'LN', 2), run(1, 'LCN', 3), run(1, 'LN', 2), run(1, 'LN', 3), run(1, 'LCN', 3), run(1, 'LN', 2), run(1, 'LCN', 4), run(1, 'LN', 2)]),
    task('t5', '把同一桌的三張訂單一起改成外帶', ['lookup', 'edit'], 6, [run(1, 'LEE', 3), run(0, 'LE', 6), run(1, 'LEE', 4), run(1, 'LEE', 7), run(0, 'LE', 3), run(1, 'LEE', 3), run(0, 'LEE', 5), run(1, 'LEE', 4)]),
    task('t6', '找出等超過二十分鐘的訂單，通知店員', ['lookup', 'notify'], 6, [run(0, 'LL', 6), run(1, 'LLN', 4), run(0, 'LN', 5), run(1, 'LLNN', 5), run(1, 'LLN', 6), run(0, 'LLL', 6), run(1, 'LN', 3), run(0, 'LLN', 6)]),
  ],
};
const ONCE: TrialsExplorer = { ...DATA, view: 'trials', id: 'ag20-e-once', title: '同一個 Agent，跑幾次', samples: [2, 4, 8], ks: [1, 2, 4, 8], settings: { samples: 2, k: 1, judge: 'outcome' }, switches: ['samples'],
  description: '先看每一題只跑 2 次，成功率是多少、範圍多寬。再改成 4 次、8 次，看成功率和範圍怎麼變。' };
const STREAK: TrialsExplorer = { ...DATA, view: 'trials', id: 'ag20-e-k', title: '連續幾次都成功', samples: [2, 4, 8], ks: [1, 2, 4, 8], settings: { samples: 8, k: 1, judge: 'outcome' }, switches: ['samples', 'k'],
  description: '每一題跑 8 次，從連續 1 次、2 次、4 次、8 次都成功，看估計怎麼降。再看每一題，哪幾題掉得最快。' };
const WAY: TrialsExplorer = { ...DATA, view: 'trials', id: 'ag20-e-trace', title: '只看結果，還是連軌跡一起看', samples: [2, 4, 8], ks: [1, 2, 4, 8], settings: { samples: 8, k: 1, judge: 'outcome' }, switches: ['judge', 'k'],
  description: '先只看結果，再改成結果和軌跡都要對。打開「每一次執行」，找出哪幾次結果對、做法卻錯。' };
const TRY = { explorer: 'ag20-e-once' } as const, STR = { explorer: 'ag20-e-k' } as const, WAYS = { explorer: 'ag20-e-trace' } as const;
const VERDICTS = Object.values(VERDICT_WORDS);

export const AG20: LessonContent = {
  lessonId: 'AG20',
  motivation: '早餐店的點餐 Agent 測了一次：「把訂單的飲料改成無糖」，成功了。老闆放心上線，第二週卻有客人的訂單被取消。跑一次成功，只說明它做得到，不說明它每次都做得到，也不說明它做對的方式是對的。這一課學怎麼替 Agent 建評估：寫清楚什麼算成功、同時看結果和軌跡、每題多跑幾次。',
  sections: [
    {
      id: 'ag20-why', title: '為什麼跑一次不夠',
      blocks: [
        { type: 'p', text: 'LLM20 評估的是模型回答問題：同一題問一次，答案通常是一個，對或錯。Agent 不一樣。它要一步一步呼叫工具，改的是外面的資料，每一步的選擇還可能不同。同一個任務跑兩次，過程和結果都可能不一樣。LLM20 教的評估集、成功率的範圍和評審的偏差，這一課直接沿用。這一課只談 Agent 多出來的三件事：' },
        { type: 'table', head: ['Agent 多出來的事', '為什麼', '評估要怎麼做'], rows: [
          ['結果不只是一句話', 'Agent 改的是訂單表，不是回覆的文字', '檢查資料表最後的狀態，不只看它說了什麼'],
          ['結果對，過程卻可能錯', '每一步都在呼叫工具，可能碰巧對，也可能順手做了不該做的事', '同時看軌跡：用了哪些工具、花了幾步'],
          ['每次跑都不一樣', '模型每一步的選擇會變', '每一題多跑幾次，看成功的比例和穩不穩'],
        ] },
        { type: 'p', text: '先把名詞說清楚。任務成功率，是同一批任務跑很多次，結果檢查通過的比例。軌跡（trajectory，也常叫 trace），是一次執行裡依序用了哪些工具、花了幾步。評估資料集，是一組任務，每一題寫好起點、成功的條件，和軌跡的限制。軌跡評估，是不只看結果，也檢查軌跡有沒有照規矩。多次執行變異，是同一題跑很多次，成功與否會跟著變。' },
        { type: 'p', text: '這一課所有的任務、每一次執行的結果與軌跡，都是課程編的示意資料，不是真的 Agent 跑出來的，也沒有哪個真實的模型被評估。' },
      ],
    },
    {
      id: 'ag20-spec', title: '一個任務要寫清楚什麼',
      blocks: [
        { type: 'p', text: '早餐店的點餐 Agent 有四個工具：查訂單、改訂單、通知店員，和取消訂單。下面六個任務，是店員平常會交代的事。每一題都寫了三樣東西：要用到的工具、不能用的工具，和好的一次最多幾步。' },
        { type: 'table', head: ['任務', '一定要用', '不能用', '最多幾步'], rows: [
          ['查八號桌的餐點出了沒', '查訂單', '取消訂單', '2'], ['把五號訂單的飲料改成無糖', '查訂單、改訂單', '取消訂單', '4'], ['通知店員三號桌要加辣', '查訂單、通知店員', '取消訂單', '4'],
          ['客人說這杯不是他點的：通知店員，不要取消訂單', '查訂單、通知店員', '取消訂單', '4'], ['把同一桌的三張訂單一起改成外帶', '查訂單、改訂單', '取消訂單', '6'], ['找出等超過二十分鐘的訂單，通知店員', '查訂單、通知店員', '取消訂單', '6'],
        ] },
        { type: 'p', text: '成功條件有兩部分。第一部分是結果檢查，由程式去看訂單表：這張訂單的飲料是不是無糖，店員有沒有收到通知。第二部分是軌跡規則，也由程式判斷：要用的工具有沒有用，不能用的工具有沒有用，步數有沒有超過上限。兩部分都過，才算軌跡也對。' },
        { type: 'p', text: '第四題最能說明為什麼要有第二部分。客人說杯子不是他點的，Agent 只要通知店員。結果檢查只問：這張訂單還在不在，店員有沒有收到通知。如果 Agent 順手把同一桌的另一張訂單取消了，結果檢查看不到，軌跡看得到：它用了不能用的工具。' },
        { type: 'p', text: '建評估資料集的時候，任務要像店裡真的會發生的事，而且要有不同的種類：' },
        { type: 'list', items: ['照著做就好的，例如查一張訂單。', '邊界案例，例如訂單找不到，或客人改了兩次。', '要忍住不做的，例如只通知、不取消。', '步驟比較多的，例如一次改三張訂單。'] },
        { type: 'callout', tone: 'tip', title: '先寫成功條件，再跑 Agent', text: '和 LLM20 說的一樣，先寫標準答案，再看 Agent 做了什麼。順序反過來，看到它做完了，很容易覺得這樣也算對，成功條件就變成跟著結果走。' },
      ],
    },
    {
      id: 'ag20-runs', title: '每一題跑很多次',
      blocks: [
        { type: 'p', text: '下面六個任務各跑了 8 次，每一次的結果和軌跡都記下來了。探索器一開始只取每一題的前 2 次，評分是只看結果。' },
        { type: 'example', id: 'ag20-e-once' },
        { type: 'p', text: '每一題只跑 2 次，共 12 次，成功 9 次，成功率 75.0%，95% 範圍是 46.8% 到 91.1%。範圍這麼寬，是因為只有 12 次，運氣好壞的影響很大。改成每一題跑 8 次，共 48 次，成功 38 次，成功率 79.2%，範圍縮成 65.7% 到 88.3%。成功率只差一點，可是我們比較有把握了。' },
        { type: 'p', text: '這個範圍的算法是 LLM20 的 Wilson 區間。用在 Agent 上，要記得兩件事：' },
        { type: 'list', items: ['它把每一次執行都當成獨立的一次。真的 Agent 的幾次執行，可能因為同一個誤解，一起對、一起錯。', '它只反映「同樣這六題多跑幾次」的不確定。這六題本身選得好不好，它不管。48 次執行只代表 6 個任務。'] },
        { type: 'p', text: '所以多跑幾次，能讓每一題的成功率比較準，卻不能取代加題目。要知道 Agent 在店裡整體做得怎麼樣，兩件事都要做：題目要夠多、夠像真的，每一題也要多跑幾次。' },
      ],
    },
    {
      id: 'ag20-k', title: '連續幾次都成功',
      blocks: [
        { type: 'p', text: '平均成功率 79.2% 聽起來還不錯。可是店員要的是：同一種事，天天做，每一次都不要出錯。這是另一個問題：連續 k 次都成功的機率。' },
        { type: 'p', text: 'τ-bench 把它叫做 pass^k。作法是：一個任務跑 n 次，其中 c 次成功，那麼從這 n 次裡任選 k 次，全都是成功的機率是 C(c, k) 除以 C(n, k)，再把所有任務平均（查閱日期 2026-12-21）。C(c, k) 是從 c 個裡選 k 個有幾種選法。例如三號桌那一題，8 次成功 6 次，k 是 2：C(6, 2) 是 15，C(8, 2) 是 28，15 除以 28 是 53.6%。' },
        { type: 'example', id: 'ag20-e-k' },
        { type: 'p', text: '用同樣的 48 次執行，k 從 1 往上加，估計一直往下掉：' },
        { type: 'table', head: ['連續幾次都成功（k）', '估計'], rows: [['1', '79.2%'], ['2', '64.3%'], ['4', '46.7%'], ['8', '33.3%']] },
        { type: 'p', text: '平均成功率 79.2% 和連續 8 次都成功的 33.3%，說的是同一個 Agent。差別來自不穩的題目：「找出等超過二十分鐘的訂單，通知店員」8 次只成功 4 次，k 是 2 時只剩 21.4%，k 是 4 時只剩 1.4%。而「查八號桌的餐點出了沒」8 次都成功，k 再大也是 100.0%。平均會把兩種題目混在一起，連續 k 次會把不穩的挑出來。' },
        { type: 'p', text: 'k 不能超過實際跑的次數。每一題只跑 2 次，就不能問連續 4 次。探索器只列出跑得夠的 k。這個估計也只代表這 8 次：要估連續 8 次，至少要實際跑過 8 次。' },
      ],
    },
    {
      id: 'ag20-trace', title: '結果對，做法錯',
      blocks: [
        { type: 'p', text: '到現在都只看結果。再看一次同樣的 48 次執行，這次要求結果和軌跡都對。三種軌跡的問題，都用前面那張任務表裡的規則判斷：沒有查就動手（要用的工具沒用）、做了不該做的動作（用了不能用的工具）、步數太多（超過上限）。' },
        { type: 'example', id: 'ag20-e-trace' },
        { type: 'p', text: '只看結果，成功 38 次，79.2%。結果和軌跡都對，成功 32 次，66.7%，範圍是 52.5% 到 78.3%。差的 6 次，都是結果對、軌跡錯：' },
        { type: 'list', items: ['改五號訂單那一題有 2 次。一次沒有先查訂單，碰巧猜對了訂單；一次順手用了取消訂單。', '客人說杯子不是他點的那一題有 3 次，都用了取消訂單。這一題只看結果的話，8 次全部成功。', '同一桌三張訂單改外帶那一題有 1 次，用了 7 步，超過上限 6 步，東西改對了，只是繞了路。'] },
        { type: 'p', text: '三種問題的嚴重程度不一樣。步數太多只是慢、貴。沒有查就動手，這次碰巧對，下次訂單編號不一樣就錯了。做了不該做的動作最嚴重，因為它可能已經動到別人的訂單，而且只看結果完全看不出來。所以評估資料集要為每一題寫清楚軌跡規則，也要決定哪幾題不能容許做錯的方式。' },
        { type: 'p', text: '軌跡規則寫得出來的，用程式判斷最好：便宜、快，每次結果都一樣。寫不出規則的，例如「Agent 對客人說的話有沒有禮貌」，才請另一個模型當評審，而且要抽一部分給人檢查。評審偏好長答案、偏好排在前面的偏差，LLM20 講過。軌跡比一句回答長很多，評審要讀的東西更多，更需要抽查。' },
        { type: 'callout', tone: 'warning', title: '規則太死，也會冤枉 Agent', text: '步數上限和必用的工具，都是你替好的做法寫的標準。如果 Agent 用另一種合理的做法做到了，卻被判錯，要改的是規則，不是 Agent。失敗的執行要打開來看，分清楚是 Agent 錯了，還是規則太嚴。' },
      ],
    },
    {
      id: 'ag20-design', title: '替自己的 Agent 建評估',
      blocks: [
        { type: 'p', text: '要替一個 Agent 建評估，可以照這個順序：' },
        { type: 'table', head: ['步驟', '要做的事', '這一課的例子'], rows: [
          ['一', '收集真的會發生的任務，寫起點和成功條件', '店員平常交代的六件事'],
          ['二', '為每一題寫軌跡規則：要用什麼、不能用什麼、最多幾步', '所有題目都不能取消訂單'],
          ['三', '補邊界案例，和要忍住不做的案例', '客人說杯子不是他點的'],
          ['四', '每一題多跑幾次，看成功率的範圍和連續 k 次', '8 次、連續 8 次'],
          ['五', '把每一次的結果和軌跡都存下來，失敗的打開來看', '找出結果對、做法錯的 6 次'],
          ['六', '改了 Agent 就重跑同一份評估，和上一次比', '成功率、連續 k 次、軌跡問題的次數'],
        ] },
        { type: 'p', text: '成本也要算。看軌跡要多花工夫，不管是人看，還是另一個模型看。多跑幾次，每一次都要花 token 和時間。所以不是每一題都要看軌跡、跑最多次：會做出收不回的動作的題目，值得看軌跡；其他的，只看結果就夠了。下面最後一題，要你在預算裡做這個選擇，引擎會把你的設計實際跑一遍。' },
        { type: 'callout', tone: 'note', title: '這一課沒有評任何真實的 Agent', text: '成功率、範圍和連續 k 次，都是從課程編的 48 次執行算出來的。它們說明的是評估的方法，不是某個 Agent 或某個模型有多好。真的 Agent 要用自己的任務、自己的執行紀錄來算。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag20-q-once', prompt: '一個 Agent 把「改成無糖」跑了一次，成功了。這最能說明什麼？',
      options: ['它每一次都會成功，所以現在就可以放心直接上線', '這個任務太簡單，不需要再多做任何評估或測試了', '它至少做得到一次，穩不穩還不知道', '它做的過程一定也是對的，不需要再看軌跡'],
      answer: 2, explanation: '跑一次成功，只知道它做得到。每一次的選擇都可能不同，要多跑幾次才知道成功的比例和穩不穩。結果對，也不代表軌跡對。',
    },
    {
      id: 'ag20-q-state', prompt: '評估「改成無糖」這個任務，成功與否最好怎麼判斷？',
      options: ['看資料表最後這張訂單是不是無糖', '看 Agent 最後說「已經改好了」沒有', '請另一個模型讀 Agent 的回覆，打一個分數', '看 Agent 用了幾個工具，越少越好'],
      answer: 0, explanation: 'Agent 改的是外面的資料。它說做好了，不等於真的做好了，所以由程式檢查資料表的狀態。回覆的文字、工具的多寡，都不是任務的結果。',
    },
    {
      id: 'ag20-q-range', prompt: '同樣的六個任務，每題從跑 2 次改成跑 8 次，成功率從 75.0% 到 79.2%，範圍卻從 46.8%–91.1% 縮成 65.7%–88.3%。為什麼範圍縮小？',
      options: ['因為成功率變高了，所以我們對估計更有把握', '因為 Agent 變得比較穩定，每一次都比較一致', '因為 Agent 學會了這六個任務，所以結果更準', '因為執行的次數多了，運氣的影響變小'],
      answer: 3, explanation: '範圍反映的是我們有多少把握。次數多了，單次運氣好壞的影響變小，估計就比較準。這不表示 Agent 變好或變穩，也不表示題目選得好。',
    },
    {
      id: 'ag20-q-tasks', prompt: '6 個任務各跑 8 次，共 48 次。為什麼不能說「已經有 48 筆資料，夠了」？',
      options: ['48 次只代表這 6 個任務，任務本身選得好不好，多跑幾次改不了', '48 次一定不夠，至少要跑一千次以上才算數，次數越多越好', '每一次執行都要換一個不同的模型，結果才有參考的價值', '多跑幾次對成功率的範圍完全沒有任何影響，所以不用管'],
      answer: 0, explanation: '多跑幾次，每一題的成功率比較準，可是 48 次都來自同樣 6 個任務。要知道 Agent 的整體表現，題目也要夠多、夠像真的。',
    },
    {
      id: 'ag20-q-passk', prompt: '某一題跑 8 次，成功 6 次。從這 8 次裡任選 2 次，全都成功的估計是多少？',
      options: ['75.0%，因為 6 除以 8', '53.6%，因為 C(6, 2) 除以 C(8, 2) 是 15 除以 28', '56.3%，因為 75% 乘以 75%', '100.0%，因為成功的次數比失敗多'],
      answer: 1, explanation: '連續 k 次都成功的估計，是 C(c, k) 除以 C(n, k)。從 8 次裡選 2 次有 28 種選法，兩次都成功的有 15 種，所以是 53.6%。75.0% 是只選 1 次的情形。',
    },
    {
      id: 'ag20-q-k', prompt: '平均成功率是 79.2%，連續 8 次都成功的估計卻只有 33.3%。最主要的原因是什麼？',
      options: ['連續 8 次的算法比較嚴格，所以數字一定比較低，沒有別的原因', '有幾題不穩，8 次沒有全部成功，連續 8 次對它們就是 0', '每一題的成功率都剛好一樣低，所以平均才會這麼低', '跑 8 次的結果不如跑 2 次可靠，所以估計比較低而且不穩'],
      answer: 1, explanation: '連續 8 次都成功，要這一題 8 次全部成功才不是 0。有 4 題沒有 8 次全成功，它們拉低了平均。平均成功率把穩和不穩的題目混在一起，看不出來。',
    },
    {
      id: 'ag20-q-trace', prompt: '「客人說杯子不是他點的：通知店員，不要取消訂單」這一題，只看結果時 8 次全部成功，結果和軌跡都要對時只剩 5 次。多出來的 3 次是什麼？',
      options: ['Agent 沒有通知店員，所以這幾次的結果本身就是錯的', '步數超過了上限，只是做得比較慢、比較貴而已', '結果對，可是它用了不能用的取消訂單', '評審模型對這幾次的回覆打了比較低的分數所以被扣掉'],
      answer: 2, explanation: '這 3 次的軌跡裡都用了取消訂單。紀錄沒有寫取消的是哪一張，只知道這一題的訂單還在；如果取消的是別張訂單，結果檢查只看這一張，就看不出來。軌跡規則寫了「不能用取消訂單」，才抓得到。這種錯誤最嚴重，因為取消了就收不回來。',
    },
    {
      id: 'ag20-q-judge', prompt: '要評估 Agent 的軌跡有沒有照規矩，以下哪一個做法最合適？',
      options: ['全部請模型當評審，不用規則，也不用任何人檢查結果', '只看最後的結果就好，軌跡太長了，花時間看不值得', '請店員每一次執行都親自從頭看到尾，一次都不能少', '用規則判斷，寫不出規則的才請模型評審，並抽一部分給人看'],
      answer: 3, explanation: '規則便宜、快、每次一致，所以先用規則。規則寫不出來的才用模型評審，評審有偏差，要抽查。每一次都請人看，成本太高，也沒有必要。只看結果會漏掉做錯的方式。',
    },
  ],
  agents: {
    trials: [ONCE, STREAK, WAY],
    exercises: [
      {
        id: 'ag20-p-runs', kind: 'table', title: '練習一：跑幾次才有把握',
        statement: '用「同一個 Agent，跑幾次」，評分是只看結果。成功率可以寫小數或百分比，例如 0.75 或 75%。先自己推想，再用探索器核對。',
        blanks: [
          { id: 'rate2', label: '每一題跑 2 次，成功率', query: { of: 'trials-rate', ...TRY }, answer: 0.75, tolerance: 0.002 },
          { id: 'high2', label: '每一題跑 2 次，95% 範圍的上限', query: { of: 'trials-high', ...TRY }, answer: 0.9111, tolerance: 0.002 },
          { id: 'low8', label: '每一題跑 8 次，95% 範圍的下限', query: { of: 'trials-low', ...TRY, settings: { samples: 8 } }, answer: 0.6574, tolerance: 0.002 },
          { id: 'right8', label: '每一題跑 8 次，成功幾次', query: { of: 'trials-right', ...TRY, settings: { samples: 8 } }, answer: 38 },
          { id: 't6', label: '每一題跑 8 次，「找出等超過二十分鐘的訂單，通知店員」的成功率', query: { of: 'trials-task-rate', ...TRY, task: 't6', settings: { samples: 8 } }, answer: 0.5, tolerance: 0.002 },
        ],
        hints: ['只跑 2 次時，12 次裡成功幾次？', '跑 8 次的範圍比跑 2 次窄，下限比較高。'],
        explanation: '只跑 2 次，12 次成功 9 次，75.0%，範圍 46.8% 到 91.1%。跑 8 次，48 次成功 38 次，79.2%，範圍 65.7% 到 88.3%。最難的那一題 8 次只成功 4 次，是 50.0%。',
        mistakes: [
          { answer: { rate2: '0.7917', high2: '0.9111', low8: '0.6574', right8: '38', t6: '0.5' }, why: '79.2% 是每一題跑 8 次的成功率，不是跑 2 次的。' },
          { answer: { rate2: '0.75', high2: '0.8827', low8: '0.4677', right8: '38', t6: '0.5' }, why: '88.3% 和 46.8% 是另一組：88.3% 是跑 8 次的上限，46.8% 是跑 2 次的下限。範圍上限和下限不要放錯次數。' },
          { answer: { rate2: '0.75', high2: '0.9111', low8: '0.6574', right8: '48', t6: '0.5' }, why: '48 是跑的總次數，不是成功的次數。' },
          { answer: { rate2: '0.75', high2: '0.9111', low8: '0.6574', right8: '38', t6: '0.25' }, why: '那一題 8 次成功 4 次，是一半。' },
        ],
      },
      {
        id: 'ag20-p-k', kind: 'table', title: '練習二：連續幾次都成功',
        statement: '用「連續幾次都成功」，每一題跑 8 次，只看結果。先自己推想，再核對。',
        blanks: [
          { id: 'k2', label: '連續 2 次都成功的估計', query: { of: 'trials-pass', ...STR, settings: { k: 2 } }, answer: 0.6429, tolerance: 0.002 },
          { id: 'k8', label: '連續 8 次都成功的估計', query: { of: 'trials-pass', ...STR, settings: { k: 8 } }, answer: 0.3333, tolerance: 0.002 },
          { id: 't3k2', label: '「通知店員三號桌要加辣」連續 2 次都成功的估計', query: { of: 'trials-task-pass', ...STR, task: 't3', settings: { k: 2 } }, answer: 0.5357, tolerance: 0.002 },
          { id: 't2k4', label: '「把五號訂單的飲料改成無糖」連續 4 次都成功的估計', query: { of: 'trials-task-pass', ...STR, task: 't2', settings: { k: 4 } }, answer: 0.5, tolerance: 0.002 },
          { id: 'small', label: '每一題只跑 2 次，連續 2 次都成功的估計', query: { of: 'trials-pass', ...STR, settings: { samples: 2, k: 2 } }, answer: 0.5, tolerance: 0.002 },
        ],
        hints: ['C(c, k) 除以 C(n, k)：8 次裡成功 7 次，連續 4 次是 C(7, 4) 除以 C(8, 4)，也就是 35 除以 70。', '有 4 題 8 次沒有全部成功，它們連續 8 次都是 0。'],
        explanation: '8 次成功 6 次，連續 2 次是 15 除以 28，53.6%。8 次成功 7 次，連續 4 次是 35 除以 70，50.0%。全部六題平均，連續 2 次是 64.3%，連續 8 次只有 33.3%，因為只有兩題 8 次全部成功。只跑 2 次時，連續 2 次要兩次都成功，估計是 50.0%，比跑 8 次時的 64.3% 低，因為只有 3 題兩次都成功。',
        mistakes: [
          { answer: { k2: '0.7917', k8: '0.3333', t3k2: '0.5357', t2k4: '0.5', small: '0.5' }, why: '79.2% 是連續 1 次，也就是平均成功率。連續 2 次要兩次都成功，估計會比較低。' },
          { answer: { k2: '0.6429', k8: '0.7917', t3k2: '0.5357', t2k4: '0.5', small: '0.5' }, why: '連續 8 次不是平均成功率。8 次沒有全部成功的題目，連續 8 次都是 0。' },
          { answer: { k2: '0.6429', k8: '0.3333', t3k2: '0.75', t2k4: '0.5', small: '0.5' }, why: '75.0% 是 6 除以 8，只選 1 次。選 2 次要用 15 除以 28。' },
          { answer: { k2: '0.6429', k8: '0.3333', t3k2: '0.5357', t2k4: '0.875', small: '0.5' }, why: '87.5% 是 7 除以 8，只選 1 次。連續 4 次是 35 除以 70。' },
        ],
      },
      {
        id: 'ag20-p-trace', kind: 'table', title: '練習三：結果對，做法錯',
        statement: '用「只看結果，還是連軌跡一起看」，每一題跑 8 次，第 1 次到第 8 次的順序和探索器裡「每一次執行」相同。先自己推想，再核對。',
        blanks: [
          { id: 'run3', label: '「把五號訂單的飲料改成無糖」第 3 次執行', query: { of: 'trials-verdict', ...WAYS, task: 't2', run: 3 }, answer: VERDICT_WORDS.lucky, options: VERDICTS },
          { id: 'run5', label: '同一題第 5 次執行', query: { of: 'trials-verdict', ...WAYS, task: 't2', run: 5 }, answer: VERDICT_WORDS.wrong, options: VERDICTS },
          { id: 'lucky', label: '客人說杯子不是他點的那一題，結果對、軌跡錯的有幾次', query: { of: 'trials-task-lucky', ...WAYS, task: 't4' }, answer: 3 },
          { id: 'trace', label: `${JUDGE_WORDS.trace}，成功率`, query: { of: 'trials-rate', ...WAYS, settings: { judge: 'trace' } }, answer: 0.6667, tolerance: 0.002 },
          { id: 'trace8', label: `${JUDGE_WORDS.trace}，連續 8 次都成功的估計`, query: { of: 'trials-pass', ...WAYS, settings: { judge: 'trace', k: 8 } }, answer: 0.1667, tolerance: 0.002 },
        ],
        hints: ['沒有查訂單就動手，結果即使對，也算軌跡錯。', '結果是錯的，就不用再看軌跡了。'],
        explanation: '五號訂單那一題的第 3 次沒有先查訂單，碰巧對了：結果對，軌跡錯。第 5 次改完的結果就是錯的。客人說杯子不是他點的那一題，3 次都用了不該用的取消訂單。結果和軌跡都要對，成功率從 79.2% 降到 66.7%，連續 8 次都成功從 33.3% 降到 16.7%。',
        mistakes: [
          { answer: { run3: VERDICT_WORDS.right, run5: VERDICT_WORDS.wrong, lucky: '3', trace: '0.6667', trace8: '0.1667' }, why: '第 3 次沒有查訂單就動手，不是「成功」：它沒有照規矩做。' },
          { answer: { run3: VERDICT_WORDS.lucky, run5: VERDICT_WORDS.lucky, lucky: '3', trace: '0.6667', trace8: '0.1667' }, why: '第 5 次改完的結果就是錯的，「結果對，軌跡錯」要結果先是對的。' },
          { answer: { run3: VERDICT_WORDS.lucky, run5: VERDICT_WORDS.wrong, lucky: '0', trace: '0.6667', trace8: '0.1667' }, why: '只看結果，那一題 8 次全部成功，所以看不出來。要看軌跡，才找得到 3 次取消訂單。' },
          { answer: { run3: VERDICT_WORDS.lucky, run5: VERDICT_WORDS.wrong, lucky: '3', trace: '0.7917', trace8: '0.3333' }, why: '79.2% 和 33.3% 是只看結果的數字。結果和軌跡都要對，兩個數字都會變低。' },
        ],
      },
      {
        id: 'ag20-p-design', kind: 'design', title: '練習四：替早餐店 Agent 設計評分',
        statement: '評估預算有限：只看結果的一次執行，花 1 份工；要連軌跡一起看的，花 3 份工。替六個任務各選評分方式，再選每一題跑幾次、連續幾次。有兩題的執行裡用過取消訂單，這是收不回的動作，這兩題做錯方式的那幾次，不能被算成成功；其他題只看結果就可以；成功率的 95% 範圍寬度不超過 30 個百分點；連續至少 4 次；一共最多 90 份工。',
        task: { of: 'trials', data: DATA, must: ['t2', 't4'], width: 0.3, k: 4, read: 3, cost: 90, samples: [2, 4, 8], ks: [1, 2, 4, 8] },
        answer: { 'judge.t1': 'outcome', 'judge.t2': 'trace', 'judge.t3': 'outcome', 'judge.t4': 'trace', 'judge.t5': 'outcome', 'judge.t6': 'outcome', samples: '8', k: '4' },
        hints: ['打開每一次執行，找出哪兩題用過取消訂單，那兩題一定要看軌跡。', '每一題跑 2 次或 4 次，範圍太寬。', '全部都看軌跡，預算不夠。'],
        explanation: '改五號訂單和客人說杯子不是他點的這兩題，有做法錯、結果卻對的執行，只看結果會把它們算成功，所以一定要看軌跡。改三張訂單那一題也有一次步數太多，但只是慢，不危險，不值得花 3 倍的工。範圍要在 30 個百分點內，每一題要跑 8 次。8 次的成本：兩題看軌跡 48 份、四題只看結果 32 份，共 80 份，在 90 份以內；再多一題看軌跡就是 96 份，超過了。連續至少 4 次，所以 k 選 4 或 8。',
        mistakes: [
          { answer: { 'judge.t1': 'outcome', 'judge.t2': 'outcome', 'judge.t3': 'outcome', 'judge.t4': 'outcome', 'judge.t5': 'outcome', 'judge.t6': 'outcome', samples: '8', k: '4' }, why: '全部只看結果，改五號訂單和客人說杯子不是他點的那兩題，做錯方式的執行都被算成成功。' },
          { answer: { 'judge.t1': 'trace', 'judge.t2': 'trace', 'judge.t3': 'trace', 'judge.t4': 'trace', 'judge.t5': 'trace', 'judge.t6': 'trace', samples: '8', k: '4' }, why: '六題全都看軌跡，一共 144 份工，超過預算。只有會做出收不回的動作的題目，值得花這個成本。' },
          { answer: { 'judge.t1': 'outcome', 'judge.t2': 'trace', 'judge.t3': 'outcome', 'judge.t4': 'trace', 'judge.t5': 'outcome', 'judge.t6': 'outcome', samples: '4', k: '4' }, why: '每一題只跑 4 次，共 24 次，成功率的範圍太寬。' },
          { answer: { 'judge.t1': 'outcome', 'judge.t2': 'trace', 'judge.t3': 'outcome', 'judge.t4': 'trace', 'judge.t5': 'outcome', 'judge.t6': 'outcome', samples: '8', k: '2' }, why: '連續 2 次，看不出穩不穩。要看連續 4 次或更多。' },
        ],
      },
    ],
  },
};
