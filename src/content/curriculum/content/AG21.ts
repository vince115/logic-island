import type { LessonContent } from '../schema';
import { BENCH_WORDS, type BenchExplorer, type BenchTask, type Pass } from '@/lib/agent/benchmark';

/**
 * AG21 Agent 基準測試 (agent-explorer: eval-dashboard, AE6 `benchmark`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5), with no programs. A dental clinic's booking assistant,
 * two systems, one list of 36 tasks in two environments: how a score moves when the tasks that may have been seen are left out, when the grading is lenient, and when only one
 * environment is looked at; whether a gap is more than luck; and a small benchmark put together for the clinic. The three public benchmarks are only said to measure what they
 * measure, how they grade and what limits follow; there is no table of scores and no ranking of any model. Contamination of a language-model test is LLM20's, the range of a
 * score and the sign test are LLM20's, trials and pass^k are AG20's, reliability is AG22's.
 *
 * The 36 tasks, the two systems and every result are the course's own (示意資料): no system was run and nothing here says how any real Agent scores. The rule "a result is 0, 1 (the
 * last reply is right, the table is not) or 2" and "the chance of a split at least this uneven" (the sign test of src/lib/llm/scores.ts) are what tests/ag21-facts.test.ts holds the
 * prose to, through src/lib/agent/benchmark.ts.
 *
 * Sources, all read on 2026-12-21:
 * - Jimenez et al., "SWE-bench: Can Language Models Resolve Real-World GitHub Issues?" https://arxiv.org/abs/2310.06770 (abstract, and the HTML version https://arxiv.org/html/2310.06770):
 *   2,294 task instances from real GitHub issues and their pull requests in 12 popular Python repositories; the model is given the issue text and a snapshot of the code (usually
 *   reduced to retrieved files) and writes a patch; a patch counts only if every test that failed before the reference fix and passes after it now passes (fail-to-pass), and every test
 *   that already passed still does (pass-to-pass); the headline figure is the share of tasks resolved.
 * - Yao et al., "τ-bench" https://arxiv.org/abs/2406.12045 (abstract, and https://arxiv.org/html/2406.12045): simulated multi-turn conversations with a user played by a language
 *   model; domain tools (APIs) and a policy to follow; the score compares the database at the end with an annotated goal state; pass^k for reliability across trials.
 * - Zhou et al., "WebArena: A Realistic Web Environment for Building Autonomous Agents" https://arxiv.org/abs/2307.13854 (abstract): a reproducible set of working websites in four
 *   domains (online shopping, social forum, collaborative software development, content management), with tools such as a map and knowledge sources such as manuals; tasks are
 *   judged by whether they are done correctly in function, not by how the steps are worded.
 */
/** group, seen, system 甲, system 乙: 0 fails, 1 passes only on the last reply, 2 passes either way. */
const ROWS = ['0122', '0120', '0121', '0110', '0121', '0122', '0122', '0120', '0121', '0021', '0021', '0021', '0022', '0000', '0020', '0001', '0020', '0020', '1120', '1122', '1122', '1011', '1012', '1002', '1011', '1000', '1010', '1012', '1012', '1021', '1010', '1012', '1012', '1002', '1002', '1011'];
const TASKS: BenchTask[] = ROWS.map((r, i) => ({ id: `T${String(i + 1).padStart(2, '0')}`, group: r[0] === '0' ? 'clean' : 'messy', seen: r[1] === '1', a: Number(r[2]) as Pass, b: Number(r[3]) as Pass }));
const DATA = {
  request: '牙醫診所的預約助理，能查時段、改預約、取消預約。系統甲和系統乙都做了同一份 36 題的測驗，每一題要把預約表改到對。',
  groups: [{ id: 'clean', label: '乾淨的測試預約表' }, { id: 'messy', label: '真實的預約表（有重複的病患、改過好幾次的時段）' }],
  systems: [{ id: 'a', label: '系統甲' }, { id: 'b', label: '系統乙' }], tasks: TASKS,
} as const satisfies Pick<BenchExplorer, 'request' | 'groups' | 'systems' | 'tasks'>;
const SEEN: BenchExplorer = { ...DATA, view: 'benchmark', id: 'ag21-e-seen', title: '拿掉可能被看過的題目', settings: { unseen: false, scoring: 'strict', group: 'all' }, switches: ['unseen'],
  description: '先看 36 題全部算的分數，再按「拿掉」，看兩個系統的分數怎麼變，差距還在不在。' };
const GRADING: BenchExplorer = { ...DATA, view: 'benchmark', id: 'ag21-e-grading', title: '同樣的結果，換一種評分', settings: { unseen: false, scoring: 'strict', group: 'all' }, switches: ['scoring'],
  description: '把評分從嚴格換成寬鬆，看分數升多少，名次動不動。再看「每一組」，找出哪一組升得最多。' };
const ENV: BenchExplorer = { ...DATA, view: 'benchmark', id: 'ag21-e-env', title: '乾淨的環境，和真實的環境', settings: { unseen: true, scoring: 'strict', group: 'all' }, switches: ['group', 'unseen', 'scoring'],
  description: '一組一組看。誰在乾淨的預約表上贏，誰在真實的預約表上贏？再換評分方式，看結論變不變。' };
const SEEN_ = { explorer: 'ag21-e-seen' } as const, GRADE = { explorer: 'ag21-e-grading' } as const, ENVS = { explorer: 'ag21-e-env' } as const;
const SAYS = Object.values(BENCH_WORDS);

export const AG21: LessonContent = {
  lessonId: 'AG21',
  motivation: '牙醫診所想選一個預約助理，看到排行榜上系統甲的分數比系統乙高，就想直接選甲。可是那份題目也許早就公開，評分也許只看最後一句回覆，測試的預約表也比診所的乾淨很多。這一課學怎麼讀一份基準測試的分數：它量什麼、哪裡會被高估、兩個系統的差距是不是運氣，再替自己的場景湊一份小型基準。',
  sections: [
    {
      id: 'ag21-what', title: '基準測試量什麼',
      blocks: [
        { type: 'p', text: '基準測試（benchmark）是一份大家共用的題目，加上固定的評分方式。不同的 Agent 做同一份題目，分數就能放在一起比。AG20 是替自己的 Agent 建評估，這一課看別人建好的基準，和你可以怎麼用它。' },
        { type: 'p', text: '三個常被提到的公開基準，量的是不同的事。下面只說它們量什麼、怎麼評分、有什麼限制，不列任何模型的排行或分數：' },
        { type: 'table', head: ['基準', '量什麼', '題目與環境', '怎麼評分'], rows: [
          ['SWE-bench', '程式修復任務：Agent 能不能修好真實軟體裡的問題', '2,294 個任務，來自 12 個常用 Python 專案的真實 GitHub 議題和它們的修正；給模型議題的文字和程式碼', '把 Agent 寫的修改放進程式碼，執行測試：修好以後該通過的測試要通過，原本通過的也要繼續通過'],
          ['τ-bench', '工具使用、和使用者對話、遵守領域規定', '使用者由語言模型扮演；每個領域有工具和規定', '對話結束時，比對資料庫的狀態和標註好的目標狀態；也看多次執行是否穩定（pass^k）'],
          ['WebArena', '網頁操作任務：在網站上完成日常工作', '可重現的網站環境：網路購物、論壇、共同開發軟體、內容管理，另有地圖等工具', '看工作有沒有真的做對（功能上完成），不看步驟怎麼寫'],
        ] },
        { type: 'p', text: '以上三項都根據論文摘要與 arXiv 網頁，查閱日期 2026-12-21。基準的細節會再改版，要引用時請看最新的版本。' },
        { type: 'p', text: '從這些設計，可以推出幾件事。這是這一課的推論，不是論文的結論：SWE-bench 的任務都來自公開的 Python 專案，所以它說的是這一類工作的表現，不能直接當成你的資料庫系統的表現。τ-bench 的使用者由模型扮演，對話不會完全像真人。WebArena 的網站是固定的一份，真實的網站會改版。每一個基準都量到某一件事，沒有哪一個量到全部。' },
        { type: 'p', text: '所以公開基準適合用來縮小候選名單，自建的任務評估才適合下最後的決定。這和 LLM20 說的順序一樣。下面用一家診所的小例子，把「分數會怎麼動」一項一項看清楚。這些資料都是課程編的示意資料，不是任何真實系統的成績。' },
      ],
    },
    {
      id: 'ag21-seen', title: '題目被看過',
      blocks: [
        { type: 'p', text: '診所拿到一份 36 題的測驗，每題都是「把預約表改到對」。有 12 題的題目和答案，在公開的範例題裡出現過，系統可能學過。這叫資料汙染（contamination）。LLM20 用小學數學題看過它：題目換了數字，分數就掉。Agent 的任務也有同樣的風險：公開的題目、公開的修正，都可能被收進訓練資料。這只是風險，不是說哪一個真的看過。' },
        { type: 'example', id: 'ag21-e-seen' },
        { type: 'p', text: '36 題全部算，嚴格評分：系統甲過 19 題，52.8%；系統乙過 14 題，38.9%。甲多 5 題，看起來甲比較好。' },
        { type: 'p', text: '按「拿掉」，剩下 24 題。甲掉到 8 題，33.3%；乙是 9 題，37.5%。名次反過來了，乙還多 1 題。甲在那 12 題可能被看過的題目上，得分特別多。' },
        { type: 'p', text: '再用 LLM20 的方法看差距是不是運氣：只看一個系統過、另一個沒過的題目。36 題全部算，只有甲過的有 13 題，只有乙過的有 8 題，光靠運氣就這麼不平均的機會是 38.3%，一點也不稀奇。所以那 5 題的差距，不能說是甲比較強。' },
        { type: 'callout', tone: 'warning', title: '看過，不一定就是作弊', text: '題目被看過，是資料裡的風險，不一定是誰有意為之。你能做的，是留一批新寫的題目，或者拿掉可能被看過的題目，再算一次。如果拿掉以後分數大降，這個分數量到的可能是記憶；也可能只是那些題目比較容易。要分辨，得用新寫的題目再測一次。' },
      ],
    },
    {
      id: 'ag21-grading', title: '評分方式',
      blocks: [
        { type: 'p', text: '同樣的 36 題，同樣的結果，換一種評分方式，分數也會變。預約助理做完一題，有兩個地方可以看：它最後回覆的那一句話，和預約表最後的狀態。' },
        { type: 'table', head: ['評分方式', '怎麼判斷', '會漏掉什麼'], rows: [
          ['嚴格', '預約表最後的狀態要對', '過程有沒有照規矩（AG20 的軌跡）；而且每一題都要有人先寫好檢查'],
          ['寬鬆', '最後一句回覆對，就算過', '它說「已經改好了」，預約表卻沒有改對'],
        ] },
        { type: 'example', id: 'ag21-e-grading' },
        { type: 'p', text: '改成寬鬆，甲從 19 題變成 30 題，83.3%；乙從 14 題變成 25 題，69.4%。兩個系統各多了 11 題，都是回覆對、預約表卻沒改對。兩邊的分數都升了大約 30 個百分點，卻沒有一個系統真的變好。這正是 τ-bench 比對資料庫狀態的原因：說出來的話，不等於做到了。' },
        { type: 'p', text: '寬鬆評分的影響不一定平均。看「每一組」：在真實的預約表那一組，18 題裡甲有 10 題只靠回覆算過，乙只有 4 題。在這一組，嚴格評分是甲 4 題、乙 10 題，寬鬆評分卻變成兩邊都是 14 題，打平。評分方式換了，連誰贏都看不出來了。' },
        { type: 'p', text: '所以看到一個分數，除了問題目，也要問：它怎麼判斷對錯？看的是回覆、資料的狀態，還是整個過程？' },
      ],
    },
    {
      id: 'ag21-env', title: '環境不同，結論也會不同',
      blocks: [
        { type: 'p', text: '36 題分成兩組，每組 18 題。第一組在乾淨的測試預約表上做，第二組在真實的預約表上做：裡面有重複的病患，有改過好幾次的時段。公開基準通常是前一種，環境整理過，才能重現。' },
        { type: 'example', id: 'ag21-e-env' },
        { type: 'p', text: '嚴格評分，乾淨的測試預約表：甲過 15 題，83.3%；乙只過 4 題，22.2%。只有甲過的有 11 題，只有乙過的是 0 題，光靠運氣的機會只有 0.1%。在這份基準上，甲贏得很清楚。' },
        { type: 'p', text: '換到真實的預約表，把可能被看過的題目也拿掉，剩 15 題：甲只過 1 題，6.7%；乙過 8 題，53.3%。只有甲過的有 1 題，只有乙過的有 8 題，光靠運氣的機會是 3.9%，低於 5%。不過這個切法，是看過好幾種之後才挑出來的，看得越多種，越容易碰巧遇到一個低於 5% 的，所以只能當線索，要用新的題目再確認。診所的預約表是真實的，這一組比第一組更接近診所的情況，贏的是乙。' },
        { type: 'p', text: '這裡有兩件事要分開。第一，差距不是運氣，不等於這個系統比較好。乾淨那一組的 0.1%，贏的是甲，可是那一組裡有 9 題可能被看過。第二，一份基準的名次，只在跟它一樣的環境才成立。環境不同，名次可能整個反過來。' },
        { type: 'list', items: ['題目和你的工作像不像？', '它是哪一種環境，乾淨的，還是和你的一樣亂？', '題目是不是公開很久了？', '怎麼評分？', '差距是不是只比運氣大一點？'] },
      ],
    },
    {
      id: 'ag21-own', title: '替自己的場景湊一份小型基準',
      blocks: [
        { type: 'p', text: '公開基準看過以後，診所還是要自己決定。可以用一份小型的自訂基準：題目是診所真的會遇到的，評分看預約表，沒有被看過。做法：' },
        { type: 'table', head: ['步驟', '要做的事', '這一課的例子'], rows: [
          ['一', '從真實的紀錄收集題目，每一題寫好預約表應該變成什麼樣子', '真實的預約表那 18 題'],
          ['二', '評分看預約表最後的狀態，不只看回覆', '嚴格評分'],
          ['三', '不要讓題目出現在任何公開的地方，也不要拿它調 Agent', '拿掉可能被看過的 3 題'],
          ['四', '題數夠多，才分得出差距是不是運氣', '15 題'],
          ['五', '定期補新題目，舊的題目用過幾次就留作參考', '分數升降時，先看是不是題目外流'],
        ] },
        { type: 'p', text: '和公開基準比，自建基準便宜、貼近你的工作、不容易外流。它也有限制：題目少，換一批題目分數就會動，也沒辦法和別人的系統比。兩種都要用，各自回答不同的問題。' },
        { type: 'p', text: '最後一題請你從 36 題裡，湊出診所用的基準：選要不要留可能被看過的題目、用哪一種評分、題目從哪一組來。引擎會把你選的題目實際算一遍，看有沒有被看過的題目、有沒有靠回覆算過的題目、題數夠不夠、兩個系統分不分得開。' },
        { type: 'callout', tone: 'warning', title: '先定規則，再看結果', text: '題目要不要留、怎麼評分、從哪裡來，都要在看到分數以前決定，理由只能是「像不像我的工作」。看了結果，再挑一組讓差距變明顯、或讓自己喜歡的系統贏的題目，算出來的機會就不能相信了。這份練習的資料你已經看過，所以只能用來練方法；真的要下結論，得用新的題目再測一次。' },
        { type: 'callout', tone: 'note', title: '資料是示意的，方法是真的', text: '這一課的 36 題和兩個系統，都是課程寫的，不是真實系統的成績。可以帶走的是方法：拿掉可能被看過的題目、比對最後的狀態、分環境看、看差距是不是運氣。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag21-q-what', prompt: 'τ-bench 怎麼判斷一次對話有沒有成功？',
      options: ['看 Agent 的最後一句回覆有沒有向使用者道歉', '比對對話結束時資料庫的狀態和標註好的目標狀態', '請使用者在對話結束後打一個一到五分的滿意度', '數 Agent 一共呼叫了幾次工具，次數越少越好'],
      answer: 1, explanation: 'τ-bench 看的是資料庫最後的狀態有沒有和目標一致，而不是對話的文字。這樣 Agent 說「已經處理好了」，卻沒有真的改資料，就會被看出來。',
    },
    {
      id: 'ag21-q-swe', prompt: 'SWE-bench 的題目是什麼，怎麼判斷一個修改成不成功？',
      options: ['真實專案的程式問題，用專案的測試判斷，原本通過的也要繼續通過', '題目是 Agent 自己出的，再由另一個模型當評審，判斷這個修改好不好看、合不合理', '題目是網站上的日常工作，看網頁的畫面和標準答案是不是長得一模一樣才算過', '題目是小學數學，每一題都只比對最後算出來的那一個數字對不對，其他不看'],
      answer: 0, explanation: 'SWE-bench 的任務來自 12 個常用 Python 專案的 GitHub 議題。判斷用專案本身的測試，包括修好以後該通過的，和原本就通過、不能被弄壞的。',
    },
    {
      id: 'ag21-q-web', prompt: 'WebArena 屬於哪一類任務，評分看什麼？',
      options: ['程式修復任務，看專案原本的測試有沒有全部通過', '資料庫查詢任務，看每一次查詢到底花了多少時間', '網頁操作任務，看工作在功能上有沒有真的做對', '對話任務，看 Agent 說話的語氣是不是夠有禮貌'],
      answer: 2, explanation: 'WebArena 是在可重現的網站上做日常工作，例如購物、論壇、共同開發軟體和內容管理。評分看工作有沒有真的完成，不看每一步怎麼寫。',
    },
    {
      id: 'ag21-q-seen', prompt: '系統甲在 36 題的分數是 52.8%。拿掉 12 題可能被看過的題目後，只剩 33.3%。最合理的解讀是什麼？',
      options: ['這 24 題比較簡單，所以甲對這些題目比較不熟悉，才會掉分', '拿掉題目就改變了整份測驗的難度，所以前後兩個分數完全不能拿來比較', '評分方式一定在中途從嚴格換成了寬鬆，所以分數才會跟著掉下來', '甲原本的分數有一部分可能來自那 12 題，不全是能力'],
      answer: 3, explanation: '同一個系統，只拿掉可能被看過的題目，分數就大降，表示原來的分數有一部分可能來自記憶。這不證明誰作弊，但這份分數不能直接代表能力。',
    },
    {
      id: 'ag21-q-luck', prompt: '36 題全部算，甲多過 5 題。只有甲過的有 13 題，只有乙過的有 8 題。為什麼不能說「甲比較強」？',
      options: ['因為 5 題太少，一定要差 10 題以上才算真的比較強，這是固定的規定', '因為只有乙過的那幾題比較難，所以乙其實比較強，兩邊是一樣的', '只看一邊過、一邊沒過的題目，這樣不平均光靠運氣就有 38.3% 的機會', '因為兩個系統的分數範圍完全沒有重疊，所以看不出有任何差距'],
      answer: 2, explanation: '兩個都過或都沒過的題目分不出高下，只有「一邊過、一邊沒過」的才有資訊。13 比 8 的不平均，光靠運氣就有 38.3% 的機會出現，所以不能下結論。範圍其實是有重疊的。',
    },
    {
      id: 'ag21-q-grade', prompt: '預約助理最後回覆「已改好了」，預約表卻沒有改對。寬鬆評分和嚴格評分會怎麼判？',
      options: ['兩種都算對，因為它已經說做好了', '兩種都算錯，因為預約表沒改對', '寬鬆算錯，嚴格算對', '寬鬆算對，嚴格算錯'],
      answer: 3, explanation: '寬鬆評分只看最後一句回覆，所以算對。嚴格評分看預約表最後的狀態，所以算錯。這類題目在寬鬆評分下會讓分數虛高，所以 Agent 的評估要比對外面資料的狀態。',
    },
    {
      id: 'ag21-q-env', prompt: '甲在乾淨的測試預約表上贏很多，診所的預約表卻亂得多。該怎麼用這個分數？',
      options: ['當成參考，再用診所自己的預約表做小型基準來比', '直接選乙，因為乾淨的環境不可能有任何參考價值，所以不用看', '兩個都不選，因為基準測試完全沒有用，應該全部重新做起', '直接選甲，因為在基準上贏了很多，代表在哪裡都會比較強'],
      answer: 0, explanation: '基準的名次只在和它一樣的環境成立。公開基準可以幫忙縮小名單，最後的決定要用自己的環境和題目。這一課的例子裡，在真實預約表那一組，贏的是乙。',
    },
    {
      id: 'ag21-q-own', prompt: '替診所湊自訂基準時，下面哪一組選擇最合適？',
      options: ['留著可能被看過的題目，寬鬆評分，把全部 36 題都拿來用', '拿掉可能被看過的題目，嚴格評分，題目只用診所真實預約表那一組', '留著可能被看過的題目，嚴格評分，題目只用乾淨的測試預約表那一組', '拿掉可能被看過的題目，寬鬆評分，題目只用乾淨的測試預約表那一組'],
      answer: 1, explanation: '題目要像診所的工作，所以用真實預約表那一組；不能有被看過的題目，免得分數虛高；要看預約表最後的狀態，所以用嚴格評分。剩下 15 題，兩個系統也分得出差距。',
    },
  ],
  agents: {
    benchmarks: [SEEN, GRADING, ENV],
    exercises: [
      {
        id: 'ag21-p-seen', kind: 'table', title: '練習一：拿掉可能被看過的題目',
        statement: '用「拿掉可能被看過的題目」，評分是嚴格。分數可以寫小數或百分比，例如 0.5 或 50%。先自己推想，再用探索器核對。',
        blanks: [
          { id: 'seen', label: '36 題裡，可能被看過的有幾題', query: { of: 'bench-seen', ...SEEN_ }, answer: 12 },
          { id: 'a-all', label: '36 題全部算，系統甲的分數', query: { of: 'bench-score', ...SEEN_, system: 'a' }, answer: 0.5278, tolerance: 0.002 },
          { id: 'a-unseen', label: '拿掉以後，系統甲的分數', query: { of: 'bench-score', ...SEEN_, system: 'a', settings: { unseen: true } }, answer: 0.3333, tolerance: 0.002 },
          { id: 'b-unseen', label: '拿掉以後，系統乙的分數', query: { of: 'bench-score', ...SEEN_, system: 'b', settings: { unseen: true } }, answer: 0.375, tolerance: 0.002 },
          { id: 'verdict', label: '拿掉以後，兩個系統的差距', query: { of: 'bench-verdict', ...SEEN_, settings: { unseen: true } }, answer: BENCH_WORDS.luck, options: SAYS },
        ],
        hints: ['可能被看過的題目，要先從 36 題裡拿掉，再算分母。', '分母是剩下的題數，不是 36。'],
        explanation: '36 題裡有 12 題可能被看過。全部算，甲過 19 題，52.8%。拿掉那 12 題，剩 24 題，甲過 8 題，33.3%，乙過 9 題，37.5%。只有甲過的 7 題對只有乙過的 8 題，光靠運氣就有 100.0% 的機會，所以分不出差距是不是運氣。',
        mistakes: [
          { answer: { seen: '12', 'a-all': '0.5278', 'a-unseen': '0.5278', 'b-unseen': '0.375', verdict: BENCH_WORDS.luck }, why: '拿掉題目以後，甲過的題數和分母都要重算。52.8% 是 36 題全部算的分數。' },
          { answer: { seen: '12', 'a-all': '0.5278', 'a-unseen': '0.3333', 'b-unseen': '0.3889', verdict: BENCH_WORDS.luck }, why: '38.9% 是乙在 36 題全部算的分數。拿掉以後，乙是 9 題，除以 24。' },
          { answer: { seen: '12', 'a-all': '0.5278', 'a-unseen': '0.3333', 'b-unseen': '0.375', verdict: BENCH_WORDS.apart }, why: '甲 8 題、乙 9 題，只差 1 題，只有一邊過的是 7 題比 8 題，看不出不是運氣。' },
          { answer: { seen: '36', 'a-all': '0.5278', 'a-unseen': '0.3333', 'b-unseen': '0.375', verdict: BENCH_WORDS.luck }, why: '36 是全部的題數。可能被看過的是其中的 12 題。' },
        ],
      },
      {
        id: 'ag21-p-env', kind: 'table', title: '練習二：評分方式和環境',
        statement: '用「同樣的結果，換一種評分」和「乾淨的環境，和真實的環境」。先自己推想，再核對。',
        blanks: [
          { id: 'lenient', label: '36 題全部算，寬鬆評分，系統甲的分數', query: { of: 'bench-score', ...GRADE, system: 'a', settings: { scoring: 'lenient' } }, answer: 0.8333, tolerance: 0.002 },
          { id: 'only', label: '真實的預約表那一組，系統甲有幾題只靠最後一句回覆算過', query: { of: 'bench-lenient', ...ENVS, system: 'a', settings: { group: 'messy' } }, answer: 10 },
          { id: 'tie', label: '真實的預約表那一組，寬鬆評分，系統乙過幾題', query: { of: 'bench-right', ...ENVS, system: 'b', settings: { group: 'messy', unseen: false, scoring: 'lenient' } }, answer: 14 },
          { id: 'clean', label: '乾淨的測試預約表，嚴格評分，系統乙的分數', query: { of: 'bench-score', ...ENVS, system: 'b', settings: { group: 'clean', unseen: false } }, answer: 0.2222, tolerance: 0.002 },
          { id: 'chance', label: '真實的預約表，拿掉可能被看過的題目，嚴格評分，光靠運氣出現這樣不平均的機會', query: { of: 'bench-chance', ...ENVS, settings: { group: 'messy' } }, answer: 0.0391, tolerance: 0.002 },
        ],
        hints: ['寬鬆評分的題數，要把「只靠回覆算過」的也加進去。', '只有一邊過的題目：一邊 1 題，另一邊 8 題。'],
        explanation: '寬鬆評分，甲從 19 題變成 30 題，83.3%。真實的預約表那一組，18 題裡甲有 10 題只靠回覆算過；寬鬆評分下，乙也是 14 題。乾淨的預約表上，乙只過 22.2%。真實預約表、拿掉可能被看過的題目，只有甲過的 1 題，只有乙過的 8 題，光靠運氣的機會是 3.9%。',
        mistakes: [
          { answer: { lenient: '0.5278', only: '10', tie: '14', clean: '0.2222', chance: '0.0391' }, why: '52.8% 是嚴格評分的分數。寬鬆評分會多算「只靠回覆」的題目。' },
          { answer: { lenient: '0.8333', only: '4', tie: '14', clean: '0.2222', chance: '0.0391' }, why: '4 題是乙那一組只靠回覆算過的題數，甲是 10 題。' },
          { answer: { lenient: '0.8333', only: '10', tie: '10', clean: '0.2222', chance: '0.0391' }, why: '10 題是乙在嚴格評分的題數。寬鬆評分的題數，要把只靠回覆算過的 4 題也加進去。' },
          { answer: { lenient: '0.8333', only: '10', tie: '14', clean: '0.5556', chance: '0.0391' }, why: '55.6% 是乙在真實預約表那一組的分數，不是乾淨的那一組。' },
        ],
      },
      {
        id: 'ag21-p-design', kind: 'design', title: '練習三：替診所湊一份基準',
        statement: '診所的預約表是真實的那種。從 36 題湊出一份自己的基準：選要不要留可能被看過的題目、評分方式、題目從哪一組來。不能有可能被看過的題目，也不能有只靠最後一句回覆就算過的題目；題目要來自真實的預約表，至少 12 題；還要分得出兩個系統的差距不是運氣（最後這一條只是為了讓練習能判定對錯；真的做基準，要先決定題目和評分，不能看結果倒過來選）。',
        task: { of: 'benchmark', data: { ...DATA }, need: 'messy', most: 12 },
        answer: { unseen: 'yes', scoring: 'strict', group: 'messy' },
        hints: ['可能被看過的題目，拿掉；評分要看預約表。', '題目要和診所的預約表一樣亂。', '拿掉以後，那一組還剩 15 題。'],
        explanation: '診所的預約表是真實的，所以題目要來自那一組。拿掉可能被看過的 3 題，剩 15 題，超過 12 題。評分要看預約表的狀態，所以選嚴格：寬鬆評分會讓只靠回覆的題目算過。這樣只有甲過的 1 題，只有乙過的 8 題，光靠運氣的機會是 3.9%，分得出差距。選這一組的理由是它像診所的工作，不是因為它的差距比較明顯。',
        mistakes: [
          { answer: { unseen: 'no', scoring: 'strict', group: 'messy' }, why: '留著可能被看過的題目，那一組有 3 題，分數會比真實的高。' },
          { answer: { unseen: 'yes', scoring: 'lenient', group: 'messy' }, why: '寬鬆評分，有題目只靠最後一句回覆就算過，預約表其實沒改對。' },
          { answer: { unseen: 'yes', scoring: 'strict', group: 'all' }, why: '全部的題目包括乾淨預約表的，和診所的預約表不一樣。' },
          { answer: { unseen: 'yes', scoring: 'strict', group: 'clean' }, why: '乾淨的測試預約表不是診所的環境，而且只剩 9 題，少於 12 題。' },
        ],
      },
      {
        id: 'ag21-p-ask', kind: 'classify', title: '練習四：看到這個說法，先問什麼',
        statement: '下面每一個說法，都有一個該先問的問題。選出最合適的。',
        categories: ['題目是不是被看過？', '評分方式是什麼？', '環境和我的一樣嗎？', '差距是不是只是運氣？'],
        items: [
          { id: 'public', text: '系統甲在一份公開很久的題庫上分數特別高，而這份題庫的範例到處都找得到', answer: 0, why: '公開很久的題目，可能被收進訓練資料，先問題目是不是被看過。' },
          { id: 'reply', text: '評分只看 Agent 最後有沒有說「已預約」，不看預約表', answer: 1, why: '只看最後一句回覆，沒有看資料表的狀態，這是評分方式的問題。' },
          { id: 'tidy', text: '系統甲在整理好的測試環境贏很多，到了真實的資料就輸了', answer: 2, why: '環境不同，名次也可能不同，要問環境和自己的一樣不一樣。' },
          { id: 'ten', text: '只有十題，一個系統答對六題，另一個答對五題', answer: 3, why: '題目少，差一題很可能只是運氣。' },
          { id: 'leak', text: '題目是三個月前公開的，後來新出的系統分數特別高', answer: 0, why: '新系統可能學過公開的題目，先問題目是不是被看過。' },
          { id: 'loose', text: '換成只比對最後一句話，兩個系統的分數都多了三成', answer: 1, why: '分數升了，系統沒有變，變的是評分方式。' },
          { id: 'mess', text: '診所的預約表有重複的病患，測試用的預約表沒有', answer: 2, why: '測試環境和診所不一樣，基準的名次不一定適用。' },
          { id: 'close', text: '兩個系統只有一邊過的題目，一邊是四題，另一邊是三題', answer: 3, why: '四比三的分配，光靠運氣就很常見，不能下結論。' },
        ],
        hints: ['先想：這個說法說的是題目、評分、環境，還是題數？'],
        explanation: '公開很久的題目，要問有沒有被看過。只看最後一句回覆，是評分方式。測試環境和自己的不一樣，要問環境。題目很少、差距很小，要問是不是運氣。',
        mistakes: [
          { answer: { public: '2', reply: '1', tidy: '2', ten: '3', leak: '0', loose: '1', mess: '2', close: '3' }, why: '公開很久的題庫，先問題目是不是被看過，不是環境。' },
          { answer: { public: '0', reply: '0', tidy: '2', ten: '3', leak: '0', loose: '1', mess: '2', close: '3' }, why: '只看最後一句回覆，問的是怎麼評分，不是題目有沒有被看過。' },
          { answer: { public: '0', reply: '1', tidy: '1', ten: '3', leak: '0', loose: '1', mess: '2', close: '3' }, why: '在乾淨環境贏、在真實資料輸，是環境不同，不是評分。' },
          { answer: { public: '0', reply: '1', tidy: '2', ten: '1', leak: '0', loose: '1', mess: '2', close: '3' }, why: '十題、差一題，要問的是差距是不是運氣。' },
        ],
      },
    ],
  },
};
