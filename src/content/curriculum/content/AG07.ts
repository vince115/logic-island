import type { PlanData, PlanExplorer } from '@/lib/agent/plan';
import type { LessonContent } from '../schema';

/**
 * AG07 規劃與執行 (agent-explorer: agent-workflow, AE2 `plan`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5).
 * A request split into jobs that wait for one another; planned at once or step by step; what to do when a step fails; the list that says how far
 * it is. Fixed flows are AG11's, several agents AG15's, a person's approval AG16's, retries with waiting AG22's.
 *
 * The jobs, times, tokens and troubles are the course's own (示意資料). Where a lesson would need a model, the engine works out the plan with the
 * least time; the page says that a real model need not find it. tests/ag07-facts.test.ts holds the prose to the engine.
 *
 * Sources, read on 2026-12-16: Xu et al. 2023, "ReWOO" (arXiv 2305.18323: planning apart from the tools' results, 64% fewer tokens than ReAct on
 * average over six benchmarks, §3.2.1; little known about the surroundings makes planning ahead impractical, §4); LangChain, "Plan-and-Execute
 * Agents" (the big model is not asked after every step, the plan is looked at again at the end); Anthropic, "Effective harnesses for long-running
 * agents" (a list of features that all start as failing, marked only after a test, one at a time); Claude Agent SDK, "Track todos" (pending,
 * in_progress, completed).
 */
const SOLAR: PlanData = {
  request: '社區大樓要不要裝太陽能板？整理成一頁報告，寫出幾年可以回本。', goal: '報告',
  jobs: [
    { id: 'area', label: '查屋頂面積', gives: '屋頂面積', needs: [], seconds: 20, tokens: 120 },
    { id: 'sun', label: '查當地的日照', gives: '日照資料', needs: [], seconds: 15, tokens: 400 },
    { id: 'grant', label: '查補助規定', gives: '補助金額', needs: [], seconds: 25, tokens: 600 },
    { id: 'quote', label: '請廠商報價', gives: '報價', needs: ['屋頂面積'], seconds: 40, tokens: 300 },
    { id: 'power', label: '用日照估算一年的發電量', gives: '發電量', needs: ['屋頂面積', '日照資料'], seconds: 10, tokens: 80 },
    { id: 'tool', label: '用線上試算工具查發電量', gives: '發電量', needs: ['屋頂面積'], seconds: 35, tokens: 150 },
    { id: 'payback', label: '計算幾年回本', gives: '回本年數', needs: ['報價', '補助金額', '發電量'], seconds: 10, tokens: 60 },
    { id: 'report', label: '寫報告', gives: '報告', needs: ['回本年數'], seconds: 30, tokens: 500 },
    { id: 'photo', label: '拍屋頂的照片', gives: '屋頂照片', needs: [], seconds: 15, tokens: 90 },
  ],
  cases: [
    { id: 'smooth', label: '一切順利', trouble: [] },
    { id: 'busy', label: '補助網站忙線', trouble: [{ job: 'grant', kind: 'busy', error: '網站忙線，請稍後再試' }] },
    { id: 'gone', label: '日照資料不完整', trouble: [{ job: 'power', kind: 'gone', error: '日照資料少了三個月，不能估算一整年' }] },
    { id: 'needs', label: '廠商要看照片', trouble: [{ job: 'quote', kind: 'needs', needs: '屋頂照片', error: '請先提供屋頂照片，才能報價' }] },
    { id: 'never', label: '補助辦法還沒公布', never: true, trouble: [{ job: 'grant', kind: 'gone', error: '今年的補助辦法還沒有公布' }] },
  ],
  model: { base: 500, choose: 40, line: 20, error: 30, seconds: 4 }, settings: { way: 'plan', fail: 'stop', together: true },
};
/** The same request without the two jobs that only a trouble calls for. */
const CALM: PlanData = { ...SOLAR, jobs: SOLAR.jobs.filter(j => j.id !== 'tool' && j.id !== 'photo'), cases: SOLAR.cases.filter(c => c.id === 'smooth') };
const SLOW: PlanData = {
  request: '線上報名頁變得很慢。找出原因，把它修好。', goal: '修好的報名頁',
  jobs: [
    { id: 'look', label: '量每個頁面的時間', gives: '變慢的頁面', needs: [], seconds: 15, tokens: 300 },
    { id: 'fix', label: '修改程式並重新測試', gives: '修好的報名頁', needs: ['變慢的頁面'], seconds: 30, tokens: 200 },
    { id: 'query', label: '找出很慢的資料庫查詢', gives: '很慢的查詢', needs: ['變慢的頁面'], seconds: 20, tokens: 400 },
    { id: 'access', label: '申請資料庫的讀取權限', gives: '讀取權限', needs: [], seconds: 25, tokens: 60 },
  ],
  cases: [
    { id: 'plain', label: '和一開始想的一樣', trouble: [] },
    { id: 'layers', label: '原因藏在資料庫裡', trouble: [{ job: 'fix', kind: 'needs', needs: '很慢的查詢', error: '頁面的程式沒有問題，時間都花在等資料庫' }, { job: 'query', kind: 'needs', needs: '讀取權限', error: '沒有讀取權限' }, { job: 'access', kind: 'busy', error: '簽核系統忙線，請稍後再試' }] },
  ],
  model: { base: 500, choose: 40, line: 20, error: 30, seconds: 4 }, settings: { way: 'plan', fail: 'replan', together: true },
};
const HOTEL: PlanData = {
  request: '替研討會的來賓比較三家旅館。', goal: '比較表',
  jobs: [
    { id: 'dates', label: '查研討會的日期', gives: '日期', needs: [], seconds: 10, tokens: 50 },
    { id: 'hotels', label: '找會場附近的旅館', gives: '旅館名單', needs: [], seconds: 20, tokens: 200 },
    { id: 'price', label: '查房價', gives: '房價', needs: ['日期', '旅館名單'], seconds: 30, tokens: 150 },
    { id: 'reviews', label: '整理住客的評論', gives: '評論重點', needs: ['旅館名單'], seconds: 40, tokens: 600 },
    { id: 'walk', label: '算走到會場的時間', gives: '步行時間', needs: ['旅館名單'], seconds: 15, tokens: 60 },
    { id: 'weather', label: '查當天的天氣', gives: '天氣', needs: ['日期'], seconds: 25, tokens: 80, extra: true },
    { id: 'table', label: '做比較表', gives: '比較表', needs: ['房價', '評論重點', '步行時間'], seconds: 20, tokens: 200 },
  ],
  cases: [{ id: 'smooth', label: '一切順利', trouble: [] }], model: { base: 500, choose: 40, line: 20, error: 30, seconds: 4 }, settings: { way: 'plan', fail: 'stop', together: true },
};

const PLAN: PlanExplorer = {
  ...CALM, view: 'plan', id: 'ag07-plan', title: '一份計畫怎麼執行', case: 'smooth', switches: ['way', 'together'],
  description: '先從頭一步一步看計畫怎麼完成。再把「互不相關的步驟」改成一件一件做，比較時間。最後改成「一步一步決定」，比較問模型的次數和 token。',
};
const FAIL: PlanExplorer = {
  ...SOLAR, view: 'plan', id: 'ag07-fail', title: '有一步失敗了', case: 'busy', switches: ['way', 'fail'],
  description: '同一個要求，除了一切順利，還會出四種意外。每一種都試試「停下來」「再試」「重新規劃」，看哪一種救得回來，又多花了多少。',
};
const UNKNOWN: PlanExplorer = {
  ...SLOW, view: 'plan', id: 'ag07-unknown', title: '計畫趕不上變化', case: 'layers', switches: ['way'],
  description: '原因藏了好幾層，每做一步才知道下一步缺什麼。數一數第一份計畫有幾件事，最後又做了幾件。',
};
const ANSWERS = ['再試一次', '重新規劃', '停下來問人'], ENDS = ['完成了', '有一步失敗，程式停下來', '沒有別的辦法，模型說明做不到'];

export const AG07: LessonContent = {
  lessonId: 'AG07',
  motivation: '你請 Agent 研究「大樓要不要裝太陽能板」。它查了日照，算了發電量，寫到一半才發現還沒有報價，又回頭去問廠商。事情不難，只是沒有先想好順序。這一課讓 Agent 先寫計畫：拆成小任務，排好誰要等誰；有一步失敗時，知道該再試、改計畫，還是老實說做不到。',
  sections: [
    {
      id: 'ag07-split', title: '先把大任務拆開',
      blocks: [
        { type: 'p', text: '「要不要裝太陽能板」太大了，沒有一個工具可以直接回答。要拆成一件一件做得完的事。每一件都寫清楚兩個問題：開始以前需要什麼？做完會得到什麼？' },
        { type: 'table', head: ['子任務', '需要', '得到'], rows: SOLAR.jobs.filter(j => j.id !== 'tool' && j.id !== 'photo').map(j => [j.label, j.needs.join('、') || '沒有', j.gives]) },
        { type: 'p', text: '怎樣算拆得好？可以用三個問題檢查：' },
        { type: 'list', items: ['做完看得出來嗎？「了解補助」看不出來，「查出補助金額」就可以。', '會不會太大？一件事要用很多工具、很多輪，就再拆。', '會不會太小？「打開網頁」「往下捲」分成兩件，只會讓清單變長。'] },
        { type: 'p', text: '從最後往前想，比較不會漏掉。報告要寫幾年回本；算回本要報價、補助和發電量；算發電量又要屋頂面積和日照。一路推回去，需要的事就都在清單上，不需要的也不會混進來。' },
      ],
    },
    {
      id: 'ag07-order', title: '誰要等誰',
      blocks: [
        { type: 'p', text: '有了「需要」和「得到」，順序就決定了：一件事要等它需要的東西都有了才能開始。這叫依賴關係。互相沒有依賴的事，可以同時做。' },
        { type: 'example', id: 'ag07-plan' },
        { type: 'p', text: '前三件事都不需要等，所以一起開始，最慢的是 25 秒。接著是報價和發電量，再來才是回本和報告。每一批都等最慢的做完，才開始下一批。加上模型寫計畫的 4 秒，全部做完要 109 秒。如果一件一件做，要 154 秒。' },
        { type: 'p', text: '同時做也不能無限加快。報價要等屋頂面積，回本要等報價，報告又要等回本，這一串怎麼排都省不掉。想再快一點，就要縮短每一批裡最慢的那一件；同一批裡比較快的，縮短了也沒有用。' },
        { type: 'callout', tone: 'note', title: '排順序有固定的做法', text: '把每件事當成點，依賴當成箭頭，就是一張圖。D16 介紹過這種圖。對它做拓樸排序，可以排出順序，也能發現繞成一圈的計畫：甲等乙、乙等甲，永遠開始不了。這種檢查交給程式，不用問模型。' },
        { type: 'p', text: '還要注意一種看不見的依賴：兩件事改同一個檔案，或用同一個帳號登入。它們沒有誰要等誰，同時做卻會互相蓋掉。這種情況也要排成先後。' },
      ],
    },
    {
      id: 'ag07-compare', title: '先規劃，還是走一步看一步',
      blocks: [
        { type: 'p', text: '在上面的探索器改成「一步一步決定」，也就是 AG05 的做法。結果一樣完成了，但是花費不同：' },
        { type: 'table', head: ['做法', '問模型', 'token', '時間'], rows: [['先寫好整份計畫，同時做', '1 次', '640', '109 秒'], ['一步一步決定', '8 次', '13,740', '182 秒']] },
        { type: 'p', text: '差別在模型讀了什麼。一步一步決定，每一次都要把前面的結果重讀一遍，讀到第 8 次已經是 2,840 個 token。先規劃的話，模型只在開頭讀一次，之後由程式照著做。表中的 token 只算決定步驟的模型，不算寫報告這類工作本身用掉的。' },
        { type: 'p', text: '研究也看到同樣的方向。ReWOO（2023）讓模型先寫好全部的步驟，再一次執行工具。和 ReAct 相比，在六個公開測驗上平均少用 64% 的 token。不過這是當時的模型和題目，你的任務省多少，要自己量。' },
        { type: 'table', head: ['', '先規劃', '一步一步'], rows: [
          ['適合', '步驟大致想得到，例如固定格式的研究報告', '下一步要看上一步的結果，例如找出錯誤的原因'],
          ['好處', '省 token，可以同時做，人可以先看過計畫', '馬上用到新資訊，走錯很快就能轉彎'],
          ['壞處', '計畫可能一開始就錯，而且會照著錯下去', '容易只看眼前，忘了還有別的事要做'],
        ] },
        { type: 'p', text: '先規劃還有一個不明顯的壞處：沒有失敗，不代表計畫還合理。假如查出來屋頂只有 5 平方公尺，後面的報價和回本都沒有意義了，可是每一步都「成功」。所以重要的結果出來以後，要安排一個檢查點，讓模型看一眼：還要照原計畫走嗎？' },
        { type: 'p', text: '實際上常常混著用：先寫計畫，每一個子任務裡面再一步一步做；做完一段，回頭看計畫要不要改。' },
      ],
    },
    {
      id: 'ag07-replan', title: '有一步失敗，怎麼辦',
      blocks: [
        { type: 'p', text: '計畫碰到真實世界，一定會有意外。下面是同一個要求，一切順利和四種意外：' },
        { type: 'example', id: 'ag07-fail' },
        { type: 'table', head: ['狀況', '再試一次', '重新規劃'], rows: [
          ['補助網站忙線', '有用，多做 1 次就好', '也有用，但是多問 1 次模型，多花 1,290 個 token'],
          ['日照資料不完整', '沒用，資料還是不完整', '改用線上試算工具'],
          ['廠商要看照片', '沒用，還是沒有照片', '加上「拍照」這一步，再請廠商報價'],
          ['補助辦法還沒公布', '沒用', '沒有別的辦法，說明做不到'],
        ] },
        { type: 'p', text: '所以先看錯誤說了什麼。暫時的問題，程式自己再試一次最便宜，不用問模型。換一個方法才過得去的，才需要重新規劃。' },
        { type: 'p', text: '重新規劃時，要把三樣東西交給模型：原本的目標、已經得到的結果、失敗的原因。少了結果，它會把做完的事再做一次；少了原因，它很可能寫出一模一樣的計畫。' },
        { type: 'p', text: '「日照資料不完整」時，之前查的日照最後沒有用到，這 15 秒白花了。改計畫常常會有這種浪費。要是某一步很貴，又有可能失敗，可以先做一個小小的確認，再開始花大錢的步驟。' },
        { type: 'callout', tone: 'warning', title: '做不到，也是一種結果', text: '「補助辦法還沒公布」沒有替代的方法。好的 Agent 會說：其他資料都查好了，缺補助金額，公布以後才能算。不好的 Agent 會自己猜一個數字，把報告寫完。重新規劃也要有次數上限，超過就交給人，做法和 AG06 的停止條件一樣。' },
      ],
    },
    {
      id: 'ag07-discover', title: '事先不知道的事很多時',
      blocks: [
        { type: 'p', text: '有些任務，一開始根本寫不出像樣的計畫。找出網站變慢的原因就是這樣：' },
        { type: 'example', id: 'ag07-unknown' },
        { type: 'p', text: '第一份計畫只有 2 件事：量時間、修程式。修的時候才發現在等資料庫，查資料庫又發現沒有權限，申請權限又遇到忙線。最後規劃了 4 次，動手 7 次。' },
        { type: 'p', text: '先規劃仍然比較省：3,540 個 token，一步一步決定是 9,170 個。但差距從二十幾倍縮小到不到三倍。計畫每次都只撐一步，就和一步一步決定差不多了。ReWOO 的作者也提到，對環境知道得太少時，想靠事先規劃走完全程並不實際。' },
        { type: 'p', text: '這種任務，第一份計畫可以只寫「先弄清楚狀況」的幾步。等知道得夠多，再寫後面的。' },
      ],
    },
    {
      id: 'ag07-todo', title: '用待辦清單追蹤進度',
      blocks: [
        { type: 'p', text: '計畫寫好以後，不要丟掉。把它變成待辦清單，每一步都更新狀態。探索器裡的清單有四種狀態：還沒做、完成、失敗、不用做了。' },
        { type: 'p', text: '清單有三個用處。模型讀到它，會記得還有哪些事；人看到它，知道做到哪裡；程式當掉以後，可以從還沒做的地方接下去。Claude Agent SDK 的待辦也是類似的想法，狀態是 `pending`、`in_progress`、`completed`（查閱日期 2026-12-16）。' },
        { type: 'p', text: '最容易出錯的是「完成」。模型可能做了一半就打勾，也可能看到清單上很多勾，就以為全部做完了。Anthropic 介紹過一個做法，用在要跑很久的程式開發：' },
        { type: 'list', items: ['一開始就列出所有要做的功能，全部標成「還沒通過」。', '一次只做一項。', '真的測試過，才能改成「通過」。', '做事的 Agent 只能改狀態，不能把項目刪掉或改寫。'] },
        { type: 'p', text: '第三點和 AG06 的完成判斷是同一件事：看證據，不看說法。查出補助金額，就要有金額和來源；寫好報告，就要有檔案。' },
        { type: 'callout', tone: 'note', title: '小任務不需要清單', text: '只有一兩步的事，直接做就好。寫計畫、更新清單也要花 token 和時間。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag07-q-split', prompt: '下面哪一個最適合當成計畫裡的一個子任務？',
      options: ['了解旅遊市場', '找出三家離會場 1 公里內、有空房的旅館', '打開瀏覽器', '完成整份旅遊報告'],
      answer: 1, explanation: '它說清楚要得到什麼，做完也看得出來。第一個太模糊，第三個太小，第四個就是整個任務。',
    },
    {
      id: 'ag07-q-chain', prompt: '甲要 30 秒；乙要等甲，10 秒；丙不用等，20 秒；丁要等乙和丙，5 秒。可以同時做時，最快幾秒完成？',
      options: ['65 秒', '35 秒', '30 秒', '45 秒'],
      answer: 3, explanation: '甲、乙、丁一個等一個：30 ＋ 10 ＋ 5 ＝ 45 秒。丙在這段時間裡就做完了，不會拖慢。',
    },
    {
      id: 'ag07-q-token', prompt: '同樣七個步驟，為什麼一步一步決定會用掉比較多 token？',
      options: ['每次決定，都要把前面的結果重讀一遍', '它會多做不需要的步驟', '工具的結果比較長', '它用的模型比較大'],
      answer: 0, explanation: '步驟和工具的結果都一樣。差別在模型被問了 8 次，而且每次要讀的都比上一次多。',
    },
    {
      id: 'ag07-q-busy', prompt: '查匯率的服務回應「忙線，請稍後再試」。最合理的第一步是什麼？',
      options: ['請模型重寫整份計畫', '告訴使用者做不到', '用去年的匯率', '程式等一下，再試同一步'],
      answer: 3, explanation: '這是暫時的問題，計畫本身沒有錯。程式自己再試最便宜，試了幾次還是不行，再考慮別的方法。',
    },
    {
      id: 'ag07-q-give', prompt: '請模型重新規劃時，只告訴它「計畫失敗了，請重寫」。最可能發生什麼事？',
      options: ['寫出更短的計畫', '馬上找到原因', '寫出差不多的計畫，又把做完的事重做一次', '模型會自己去查紀錄'],
      answer: 2, explanation: '它不知道哪一步失敗、為什麼，也不知道哪些結果已經有了。要把目標、結果和原因都交給它。',
    },
    {
      id: 'ag07-q-react', prompt: '哪一個任務最不適合一開始就寫好全部步驟？',
      options: ['程式偶爾會當掉，要找出原因', '每週一把五個門市的銷售數字整理成表格', '把十份問卷翻譯成英文', '按照範本寫活動通知'],
      answer: 0, explanation: '每查一步，才知道下一步要查哪裡。其他三個的步驟每次都差不多。',
    },
    {
      id: 'ag07-q-done', prompt: '待辦清單上的「補助金額」被打勾了，報告裡卻沒有數字。怎麼改最能避免這種情況？',
      options: ['請模型更仔細', '讓清單變短', '打勾時要附上查到的金額和來源，由程式檢查有沒有', '把清單藏起來，不給模型看'],
      answer: 2, explanation: '完成要有證據。程式檢查得到的證據，比模型說「做完了」可靠。',
    },
    {
      id: 'ag07-q-stale', prompt: '計畫的每一步都成功了，最後的報告卻沒有用。查出屋頂太小以後，Agent 還是照計畫請廠商報價。缺少的是什麼？',
      options: ['更多的重試', '重要結果出來以後，檢查計畫還合不合理', '把步驟拆得更小', '讓更多步驟同時進行'],
      answer: 1, explanation: '沒有失敗，所以不會觸發重新規劃。要在重要的結果後面安排檢查點，讓模型決定要不要改。',
    },
  ],
  agents: {
    flows: [PLAN, FAIL, UNKNOWN],
    exercises: [
      {
        id: 'ag07-p-read', kind: 'table', title: '練習一：讀懂執行的經過',
        statement: '前兩格用「一份計畫怎麼執行」，其他用「有一步失敗了」（先寫好整份計畫）。',
        blanks: [
          { id: 'alone', label: '一件一件做，一共幾秒', query: { of: 'plan-seconds', explorer: 'ag07-plan', case: 'smooth', settings: { together: false } }, answer: 154 },
          { id: 'models', label: '一步一步決定，問模型幾次', query: { of: 'plan-models', explorer: 'ag07-plan', case: 'smooth', settings: { way: 'steps' } }, answer: 8 },
          { id: 'tries', label: '「補助網站忙線」，失敗時再試：動手幾次', query: { of: 'plan-tries', explorer: 'ag07-fail', case: 'busy', settings: { fail: 'retry' } }, answer: 8 },
          { id: 'second', label: '「廠商要看照片」，重新規劃：第二份計畫有幾件事', query: { of: 'plan-length', explorer: 'ag07-fail', case: 'needs', settings: { fail: 'replan' }, event: 4 }, answer: 4 },
          { id: 'sun', label: '「日照資料不完整」，失敗時再試：結束的原因', query: { of: 'plan-end', explorer: 'ag07-fail', case: 'gone', settings: { fail: 'retry' } }, answer: '有一步失敗，程式停下來', options: ENDS },
          { id: 'never', label: '「補助辦法還沒公布」，重新規劃：結束的原因', query: { of: 'plan-end', explorer: 'ag07-fail', case: 'never', settings: { fail: 'replan' } }, answer: '沒有別的辦法，模型說明做不到', options: ENDS },
        ],
        hints: ['動手的次數，失敗的也算。', '看「經過」的表格，找到「重新規劃」那一列，數一數它列出幾件事。'],
        explanation: '一步一步決定時，7 件事各問一次，最後再問一次確認做完，所以是 8 次。「廠商要看照片」的第二份計畫有拍照、報價、回本、報告，共 4 件；已經做完的不用再排。',
        mistakes: [
          { answer: { alone: '154', models: '7', tries: '8', second: '4', sun: ENDS[1], never: ENDS[2] }, why: '做完以後，模型還要再被問一次，才會說做完了。' },
          { answer: { alone: '154', models: '8', tries: '7', second: '4', sun: ENDS[1], never: ENDS[2] }, why: '失敗的那一次也動手了。' },
          { answer: { alone: '154', models: '8', tries: '8', second: '8', sun: ENDS[1], never: ENDS[2] }, why: '重新規劃只列出還沒做的事，不是全部重來。' },
        ],
      },
      {
        id: 'ag07-p-order', kind: 'design', title: '練習二：替旅館比較排計畫',
        statement: HOTEL.request + '決定每一件事排在第幾批。有一件事和比較表無關，不要做。',
        task: { of: 'schedule', data: HOTEL, batches: 4, seconds: 100 }, answer: { dates: '1', hotels: '1', price: '2', reviews: '2', walk: '2', weather: '0', table: '3' },
        hints: ['從比較表往前推：它需要哪三樣東西？', '一批的時間，是裡面最慢的那一件。'],
        explanation: '第 1 批查日期和旅館（20 秒），第 2 批查房價、評論和步行時間（40 秒），第 3 批做比較表（20 秒），一共 80 秒。別的排法也可能在 100 秒以內，例如把不互相等的事分成兩批，只是比較慢。天氣沒有人用到。',
        mistakes: [
          { answer: { dates: '1', hotels: '1', price: '1', reviews: '2', walk: '2', weather: '0', table: '3' }, why: '查房價的時候，日期和旅館名單都還沒有。' },
          { answer: { dates: '1', hotels: '1', price: '2', reviews: '3', walk: '2', weather: '0', table: '4' }, why: '每一步都做得到，但是評論不用等房價，分成兩批太慢。' },
          { answer: { dates: '1', hotels: '1', price: '2', reviews: '2', walk: '2', weather: '2', table: '3' }, why: '查天氣做得到，但是比較表不需要它。' },
        ],
      },
      {
        id: 'ag07-p-fail', kind: 'classify', title: '練習三：失敗以後的第一步',
        statement: '計畫執行到一半，有一步失敗了。第一步該怎麼做？', categories: ANSWERS,
        items: [
          { id: 'busy', text: '地圖服務回應：目前使用的人太多，請稍後再試', answer: 0, why: '暫時的問題，計畫沒有錯。' },
          { id: 'moved', text: '要讀的網頁已經刪除，但是同樣的資料在年報裡也有', answer: 1, why: '再試也不會出現。換成讀年報這一步。' },
          { id: 'sign', text: '合約需要經理簽名才能繼續', answer: 2, why: '簽名是人的決定，Agent 不能替他做。' },
          { id: 'cut', text: '下載檔案時，網路斷了一下', answer: 0, why: '網路恢復以後，同一步就會成功。' },
          { id: 'first', text: '系統說要先建立專案，才能上傳檔案；Agent 有建立專案的工具', answer: 1, why: '缺少一個前面的步驟，而且自己補得上。' },
          { id: 'money', text: '預算 5,000 元，查到最便宜的方案是 8,000 元', answer: 2, why: '要加預算還是改需求，只有使用者能決定。' },
        ],
        hints: ['先問：什麼都不改，再做一次會不會成功？', '再問：換一個方法，是 Agent 可以自己決定的嗎？'],
        explanation: '暫時的問題再試一次。換一個方法或補一個步驟就過得去的，重新規劃。需要別人的同意，或要改變原本的要求，就停下來問。',
        mistakes: [
          { answer: { busy: '1', moved: '1', sign: '2', cut: '0', first: '1', money: '2' }, why: '忙線不用改計畫。先讓程式再試，比較便宜。' },
          { answer: { busy: '0', moved: '1', sign: '2', cut: '0', first: '1', money: '1' }, why: 'Agent 不能自己決定超出預算，或放棄使用者要的東西。' },
        ],
      },
      {
        id: 'ag07-p-policy', kind: 'design', title: '練習四：替研究助理選做法',
        statement: '同樣的五種狀況（一切順利加上四種意外），選出一組設定。可以先在探索器裡試。',
        task: { of: 'plan', data: SOLAR, done: ['smooth', 'busy', 'gone', 'needs'], tokens: 12000, seconds: 600 }, answer: { way: 'replan', together: 'yes' },
        hints: ['哪些狀況，再試幾次都沒有用？', '先找出做得到的做法，再看 token 和時間。'],
        explanation: '日照資料不完整和廠商要看照片，都要改計畫才過得去，所以不能只靠再試。一步一步決定也做得到，但是五種狀況合計要 67,120 個 token。重新規劃加上同時做，合計 9,820 個 token、571 秒。',
        mistakes: [
          { answer: { way: 'retry', together: 'yes' }, why: '再試只救得了忙線。' },
          { answer: { way: 'steps', together: 'yes' }, why: '每一種都做得到，但是每一步都要重讀全部的結果。' },
          { answer: { way: 'replan', together: 'no' }, why: '做得到，但是本來可以同時做的事也在排隊。' },
        ],
      },
    ],
  },
};
