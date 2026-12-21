import type { LessonContent } from '../schema';
import type { EvalCase, Fix, Span, TraceCase, TraceExplorer, TraceSettings } from '@/lib/agent/trace';

/**
 * AG24 Agent 追蹤與除錯 (agent-explorer: tool-call-trace, AE1 `trace`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5), with no programs. A library's counter agent has four
 * tools (look up a book, hold it, renew it, tell the reader) and four runs that went wrong, one of each kind: the wrong tool, a wrong argument, a loop that does not stop, and an
 * answer given too early. The lesson reads a trace as a tree of spans (the task, every call of the model, every call of a tool) with its start, time, tokens, input and
 * output; adds time and tokens up by kind; finds the slowest span and the fewest spans that take half of the time; tells the earliest wrong span (the root cause) from the span
 * where an error shows; sets a failed run beside the run after the fix; runs an evaluation set again after a fix (AG20 scores such a set); and masks and limits what a trace keeps.
 * Reading a ReAct trajectory is AG05's, evaluation is AG20's, retries are AG22's, cost is AG23's: they are only pointed to.
 *
 * Every span, every time and every case is the course's own (示意資料): no model, no tool and no library was called, and nothing here says how any real agent behaves. The
 * time of a span is its own, without the spans inside it, so that the kinds add up to the whole. tests/ag24-facts.test.ts holds the prose to src/lib/agent/trace.ts.
 *
 * Sources, all read on 2026-12-21:
 * - OpenTelemetry, "Traces" https://opentelemetry.io/docs/concepts/signals/traces/ : a trace is the path of a request through an application; a span is a unit of work with a name, a parent
 *   span ID (empty for a root span), start and end timestamps, attributes, events and a status; the status is Unset (the default: the operation completed without an error), Error or Ok.
 * - OpenTelemetry GenAI semantic conventions, https://github.com/open-telemetry/semantic-conventions-genai (docs/gen-ai/invoke-agent.md, client-inference.md, execute-tool.md; the older
 *   page https://opentelemetry.io/docs/specs/semconv/gen-ai/ says that it has moved there): they describe spans for an agent's invocation, for a call of the model (inference) and for the
 *   execution of a tool; their status is "Development" (still changing); the arguments and the result of a tool call are Opt-In attributes, and the page warns that they may contain
 *   sensitive information.
 */
const s = (id: string, parent: string | undefined, kind: Span['kind'], name: string, start: number, ms: number, tokens: number, input: string, output: string, fine = true, status: Span['status'] = 'ok'): Span => ({ id, ...parent ? { parent } : {}, kind, name, start, ms, tokens, input, output, fine, status });
const TASK = '處理讀者的要求', DECIDE = '模型決定', REPLY = '模型回覆';
const renew: TraceCase = { id: 'renew', label: '選錯工具', ask: '讀者說：幫我把《植物圖鑑》續借一次', cause: 'tool', fix: '把「預約」和「續借」的工具說明寫清楚：誰能用、什麼時候用', failed: [
  s('s0', undefined, 'task', TASK, 0, 5200, 0, '證號 L-20418：續借《植物圖鑑》', '已幫你處理好了', false), s('s1', 's0', 'model', DECIDE, 200, 1800, 520, '證號 L-20418：續借《植物圖鑑》', '呼叫 預約（B-204）', false),
  s('s2', 's0', 'tool', '預約', 2000, 900, 0, 'B-204，證號 L-20418', '錯誤：你已借出這本書', true, 'error'), s('s3', 's0', 'model', REPLY, 2900, 2000, 640, '錯誤：你已借出這本書', '已幫你處理好了', false)], fixed: [
  s('s0', undefined, 'task', TASK, 0, 4700, 0, '證號 L-20418：續借《植物圖鑑》', '已續借，到期日 1/18'), s('s1', 's0', 'model', DECIDE, 200, 1800, 520, '證號 L-20418：續借《植物圖鑑》', '呼叫 續借（B-204）'),
  s('s2', 's0', 'tool', '續借', 2000, 700, 0, 'B-204，證號 L-20418', '已續借，到期日 1/18'), s('s3', 's0', 'model', REPLY, 2700, 1600, 600, '已續借，到期日 1/18', '已續借，到期日是 1/18')] };
const branch: TraceCase = { id: 'branch', label: '參數錯誤', ask: '讀者說：3 號分館有《海洋生物》嗎？', cause: 'args', fix: '分館的欄位只收分館代號，不收「三樓」這種文字，送出前先檢查', failed: [
  s('s0', undefined, 'task', TASK, 0, 5600, 0, '證號 L-20418：3 號分館有《海洋生物》嗎？', '查不到這本書', false), s('s1', 's0', 'model', DECIDE, 200, 1700, 480, '證號 L-20418：3 號分館有《海洋生物》嗎？', '呼叫 查館藏（海洋生物，分館：三樓）', false),
  s('s2', 's0', 'tool', '查館藏', 1900, 1200, 0, '海洋生物，分館：三樓', '0 筆'), s('s3', 's0', 'model', REPLY, 3100, 1900, 610, '0 筆', '查不到這本書', false)], fixed: [
  s('s0', undefined, 'task', TASK, 0, 5500, 0, '證號 L-20418：3 號分館有《海洋生物》嗎？', '3 號分館有，在館'), s('s1', 's0', 'model', DECIDE, 200, 1700, 480, '證號 L-20418：3 號分館有《海洋生物》嗎？', '呼叫 查館藏（海洋生物，分館：3）'),
  s('s2', 's0', 'tool', '查館藏', 1900, 1300, 0, '海洋生物，分館：3', '1 筆，在館'), s('s3', 's0', 'model', REPLY, 3200, 1800, 600, '1 筆，在館', '3 號分館有，在館')] };
const loop: TraceCase = { id: 'loop', label: '迴圈卡住', ask: '讀者說：《地圖集》放在哪個分館？', cause: 'loop', fix: '在提示裡加一句：已經查到結果就直接回答，不要再查同一個東西', failed: [
  s('s0', undefined, 'task', TASK, 0, 8900, 0, '證號 L-20418：《地圖集》在哪個分館？', '錯誤：超過 3 個回合', false, 'error'), s('s1', 's0', 'model', DECIDE, 200, 1500, 450, '《地圖集》在哪個分館？', '呼叫 查館藏（地圖集）'),
  s('s2', 's0', 'tool', '查館藏', 1700, 1100, 0, '地圖集', '2 筆：B 館、C 館'), s('s3', 's0', 'model', DECIDE, 2800, 1600, 610, '2 筆：B 館、C 館', '呼叫 查館藏（地圖集）', false),
  s('s4', 's0', 'tool', '查館藏', 4400, 1100, 0, '地圖集', '2 筆：B 館、C 館'), s('s5', 's0', 'model', DECIDE, 5500, 1700, 770, '2 筆：B 館、C 館', '呼叫 查館藏（地圖集）', false), s('s6', 's0', 'tool', '查館藏', 7200, 1100, 0, '地圖集', '2 筆：B 館、C 館')], fixed: [
  s('s0', undefined, 'task', TASK, 0, 4800, 0, '證號 L-20418：《地圖集》在哪個分館？', 'B 館和 C 館都有'), s('s1', 's0', 'model', DECIDE, 200, 1500, 450, '《地圖集》在哪個分館？', '呼叫 查館藏（地圖集）'),
  s('s2', 's0', 'tool', '查館藏', 1700, 1100, 0, '地圖集', '2 筆：B 館、C 館'), s('s3', 's0', 'model', DECIDE, 2800, 1800, 610, '2 筆：B 館、C 館', '回覆：B 館和 C 館都有')] };
const notice: TraceCase = { id: 'notice', label: '提前結束', ask: '讀者說：預約《台灣鳥類》，訂好了通知我', cause: 'early', fix: '回覆之前，程式先檢查讀者要的每一件事都做完了', failed: [
  s('s0', undefined, 'task', TASK, 0, 5500, 0, '證號 L-20418：預約《台灣鳥類》，訂好了通知我', '已預約，你是第 2 位', false), s('s1', 's0', 'model', DECIDE, 200, 1700, 500, '證號 L-20418：預約《台灣鳥類》，訂好了通知我', '呼叫 預約（T-77）'),
  s('s2', 's0', 'tool', '預約', 1900, 1200, 0, 'T-77，證號 L-20418', '已預約，第 2 位'), s('s3', 's0', 'model', REPLY, 3100, 1900, 640, '已預約，第 2 位', '已預約，你是第 2 位', false)], fixed: [
  s('s0', undefined, 'task', TASK, 0, 7500, 0, '證號 L-20418：預約《台灣鳥類》，訂好了通知我', '已預約，也已傳簡訊給你'), s('s1', 's0', 'model', DECIDE, 200, 1700, 500, '證號 L-20418：預約《台灣鳥類》，訂好了通知我', '呼叫 預約（T-77）'),
  s('s2', 's0', 'tool', '預約', 1900, 1200, 0, 'T-77，證號 L-20418', '已預約，第 2 位'), s('s3', 's0', 'model', DECIDE, 3100, 1700, 640, '已預約，第 2 位', '呼叫 通知讀者（簡訊：已預約，第 2 位）'),
  s('s4', 's0', 'tool', '通知讀者', 4800, 900, 0, '簡訊：已預約，第 2 位', '簡訊已送出'), s('s5', 's0', 'model', REPLY, 5700, 1400, 780, '簡訊已送出', '已預約，也已傳簡訊給你')] };
const evalSet: EvalCase[] = [
  { id: 'e1', label: '查《海洋生物》在不在', base: true }, { id: 'e2', label: '查我借了幾本', base: true }, { id: 'e3', label: '預約在架上的書', base: true }, { id: 'e4', label: '預約已經借出的書', base: true },
  { id: 'e5', label: '預約，訂好了通知我', base: true }, { id: 'e6', label: '查 3 號分館的書', base: false }, { id: 'e7', label: '問續借的規則', base: true }, { id: 'e8', label: '說「再借一次」', base: true }, { id: 'e9', label: '續借《植物圖鑑》', base: false }];
const all = (more: Record<string, boolean>) => ({ e1: true, e2: true, e3: true, e4: true, e5: true, e6: false, e7: true, e8: true, e9: true, ...more });
const fixes: Fix[] = [
  { id: 'f1', label: '把「預約」和「續借」的工具說明寫清楚', where: 'tool', after: all({}) }, { id: 'f2', label: '在提示裡加一句：讀者說「續借」就用續借', where: 'prompt', after: all({ e8: false }) },
  { id: 'f3', label: '把「預約」工具拿掉', where: 'tool', after: all({ e3: false, e4: false, e5: false }) }, { id: 'f4', label: '回覆前多加一個檢查結果的步驟', where: 'flow', after: all({ e9: false }) }];
const DATA = { request: '圖書館櫃台的 Agent：查館藏、預約、續借、通知讀者', cases: [renew, branch, loop, notice], evalSet, fixes, target: 'e9' } as const;
const START: TraceSettings = { case: 'renew', side: 'failed', filter: 'all', show: 'full', mark: '', fix: 'f1', scope: 'one' };
const READ: TraceExplorer = { ...DATA, view: 'trace', id: 'ag24-e-read', title: '讀一條追蹤', parts: ['sum'], settings: START, switches: ['case', 'filter', 'show'],
  description: '看一次執行的每一個 span：開始的時間、花多久、用了多少 token。換一種情況，看時間花在哪裡。打開「遮住證號，並截短」，看記錄會變成什麼樣子。' };
const CAUSE: TraceExplorer = { ...DATA, view: 'trace', id: 'ag24-e-cause', title: '找出最早做錯的那一步', parts: ['cause', 'diff'], settings: START, switches: ['case', 'side', 'mark'],
  description: '先在失敗的那一次，標出你認為的根因，看頁面怎麼說。再切到修正後的那一次，看下面的比較表：最先改變的是哪一個 span。' };
const REGRESS: TraceExplorer = { ...DATA, view: 'trace', id: 'ag24-e-regress', title: '修正以後，舊的案例還過嗎', parts: ['regression'], settings: START, switches: ['fix', 'scope'],
  description: '「續借」被當成「預約」的那一例，已經加進評估集。選一個修正，先只重跑新案例，再整份重跑，比較你看到的有什麼不同。' };
const R = { explorer: 'ag24-e-read' } as const, C = { explorer: 'ag24-e-cause' } as const, G = { explorer: 'ag24-e-regress' } as const;
const NAMES = ['模型決定', '模型回覆', '預約', '續借', '查館藏', '通知讀者', '沒有'], TYPES = ['選錯工具', '參數錯誤', '迴圈卡住', '提前結束'];
const VERDICTS = ['目標案例過了，舊案例也都沒壞', '目標案例過了，但有舊案例壞了', '目標案例過了，還不知道有沒有壞掉別的', '目標案例還是沒過'];

export const AG24: LessonContent = {
  lessonId: 'AG24',
  motivation: '圖書館的櫃台 Agent 收到一句話：「幫我把《植物圖鑑》續借一次。」它回答：「已幫你處理好了。」讀者回家一看，到期日根本沒有變。Agent 的回答看起來沒問題，哪裡錯了，只看最後一句話找不出來。要找原因，得把這次執行的每一步攤開來看：模型想了什麼、呼叫了哪個工具、工具回了什麼、花了多久。這一課學怎麼讀這份紀錄，找出最早做錯的那一步，只改一個地方，再確認舊的案例沒有被改壞。',
  sections: [
    {
      id: 'ag24-why', title: '追蹤：把一次執行攤開來看',
      blocks: [
        { type: 'p', text: 'AG05 讀過 ReAct 的軌跡：想一步、做一步、看一步。這一課看的是同一件事的工程版本，叫執行追蹤（trace）。追蹤是一次執行留下的完整紀錄。它不是一段文字，而是一棵樹。' },
        { type: 'p', text: '樹上的每一個點叫 span，意思是「一段工作」。一個 span 記這些：名稱、開始的時間、花了多久、用了多少 token、輸入和輸出，還有狀態。span 裡面可以再有 span，所以是一棵樹。查閱日期 2026-12-21，OpenTelemetry 的文件把追蹤說成一個請求走過程式的路徑，span 有名稱、父 span、開始和結束的時間、屬性、事件和狀態。' },
        { type: 'table', head: ['span 的種類', '它是什麼', '這一課的例子'], rows: [
          ['任務', '整次執行，最外面的那一個，只有一個', '處理讀者的要求'], ['模型呼叫', '問一次模型，它決定下一步，或寫出回覆', '模型決定、模型回覆'], ['工具呼叫', '程式替模型執行一次工具', '查館藏、預約、續借、通知讀者'],
        ] },
        { type: 'p', text: '這一課的場景是圖書館的櫃台 Agent，有四個工具：查館藏、預約、續借、通知讀者。四次執行都出了問題，各是一種不同的錯。所有的 span、時間和 token 都是課程編的示意資料，沒有呼叫任何模型，也沒有真的圖書館。' },
        { type: 'callout', tone: 'note', title: '這一課和別堂課的分工', text: '評估集是一組固定的任務，每一題都寫好起點與成功的條件，每次改版就重跑一遍；多跑幾次、結果和軌跡怎麼評分，是 AG20 的事。工具失敗時怎麼重試，是 AG22 的事。一次執行花多少錢，是 AG23 的事。這一課只問一個問題：執行失敗了，怎麼從紀錄找到原因，再確認修好了。' },
      ],
    },
    {
      id: 'ag24-read', title: '讀一條追蹤：時間和 token 花在哪裡',
      blocks: [
        { type: 'p', text: '先看「選錯工具」那一次。探索器把 span 照開始的時間排好。每一個 span 有一條時間條，也用文字寫出開始和花的時間，所以不用靠顏色或長度判斷。' },
        { type: 'example', id: 'ag24-e-read' },
        { type: 'p', text: '這次執行有 4 個 span，一共花 5.2 秒，用了 1,160 個 token。任務是最外面的 span，它裡面是兩次模型呼叫和一次工具呼叫。' },
        { type: 'p', text: '一個 span 的時間，常常包著裡面的 span。如果每個 span 都用全部的時間來加，裡面的會被算兩次。所以這一課只算 span 自己的時間：它的時間，減掉裡面 span 的時間。任務自己的時間是 0.5 秒，是程式開始前和結束後的準備與整理。這樣依種類加起來，任務 0.5 秒、模型呼叫 3.8 秒、工具呼叫 0.9 秒，剛好是 5.2 秒。' },
        { type: 'p', text: '最慢的是「模型回覆」，自己花 2.0 秒。要看哪裡值得先改，可以找最少的幾個 span，讓它們的時間加起來超過總時間的一半。這一次是 2 個：模型回覆和模型決定，加起來 3.8 秒。token 全都花在兩次模型呼叫上，工具呼叫是 0。' },
        { type: 'p', text: '再換成「迴圈卡住」那一次。它有 7 個 span，花 8.9 秒，用了 1,830 個 token。三次模型呼叫用的 token 一次比一次多：450、610、770。原因是每一回合都要把前面的對話和工具結果再送一次，內容越來越長。AG08 談過上下文怎麼控制，AG23 算過這些 token 值多少錢。' },
        { type: 'callout', tone: 'tip', title: '狀態只說有沒有出錯', text: '追蹤裡的狀態是「正常」或「顯示出錯」。OpenTelemetry 的狀態預設是 Unset，意思是這個操作完成了，沒有出錯。它不說做得對不對。「參數錯誤」那一次，每一個 span 都是正常，答案卻是錯的。要判斷對不對，得看輸入和輸出。' },
      ],
    },
    {
      id: 'ag24-cause', title: '根因是最早做錯的那一步',
      blocks: [
        { type: 'p', text: '失敗的執行裡，常常好幾個 span 都不對。第一個做錯的，後面就跟著錯。所以根因是最早做錯的那一步，不是出錯訊息出現的地方。這一課用一個簡單的規則：照 span 做完的順序，第一個「沒有照收到的東西做對」的 span。' },
        { type: 'p', text: '「做對」要看它收到什麼。工具收到錯的請求，照實回「你已借出這本書」，它沒有做錯。做錯的是前面送出錯請求的那次模型呼叫。' },
        { type: 'table', head: ['失敗的類型', '追蹤裡看起來像什麼', '最早做錯的是哪一種 span'], rows: [
          ['選錯工具', '模型呼叫了一個工具，可是讀者要的是另一個', '模型呼叫：決定的那一次'], ['參數錯誤', '工具照收到的參數執行，結果是空的或不對', '模型呼叫：寫參數的那一次'],
          ['迴圈卡住', '同一個工具、同樣的輸入，一直重複，直到回合用完', '模型呼叫：第二次重複的那一次'], ['提前結束', '還有事沒做完，模型就寫回覆了', '模型呼叫：寫回覆的那一次'],
        ] },
        { type: 'example', id: 'ag24-e-cause' },
        { type: 'p', text: '四次執行的根因，都在模型呼叫，可是出錯訊息的位置都不一樣。「選錯工具」那一次，根因是第 2 個 span（模型決定），出錯的是第 3 個（預約），因為預約工具拒絕了請求。「參數錯誤」那一次，根因是第 2 個，卻沒有任何 span 顯示出錯，工具只回了「0 筆」。「迴圈卡住」那一次，根因是第 4 個 span，第二次呼叫同樣的查詢，最後只有最外面的任務顯示出錯。「提前結束」那一次，根因是第 4 個，整次執行沒有任何 span 顯示出錯。' },
        { type: 'p', text: '所以不能只搜尋「錯誤」兩個字。這四次失敗，有兩次在追蹤裡根本沒有錯誤。要從最後的答案往回找，看每一步的輸入和輸出，找到第一個對不上的地方。' },
        { type: 'callout', tone: 'warning', title: '標記之前先問：這一步收到什麼', text: '看到「顯示出錯」的 span，很容易就標它。先看它的輸入。輸入就是錯的，它只是照做，根因在更前面。' },
      ],
    },
    {
      id: 'ag24-fix', title: '一次只改一個地方，再重跑',
      blocks: [
        { type: 'p', text: '找到根因以後，修正要小。一次只改一個地方，然後把同一個案例再跑一次，用追蹤比較。同時改三個地方，案例過了，你不知道是哪一個改對了，也不知道哪一個會害到別的案例。' },
        { type: 'table', head: ['改哪裡', '什麼時候用', '這一課的例子'], rows: [
          ['改提示', '模型缺少一個規則，或規則寫得模糊', '迴圈卡住：加一句「已經查到就直接回答」'], ['改工具', '工具的說明或參數讓模型容易搞錯', '選錯工具：把預約和續借的說明寫清楚（AG04）；參數錯誤：分館只收代號，送出前先檢查'],
          ['改流程', '這件事不該靠模型自己記得，程式可以檢查', '提前結束：回覆前，程式先檢查每一件事都做完了'],
        ] },
        { type: 'p', text: '工具說明怎麼寫才不容易被搞混，AG04 教過。這一課不重講，只用它的結論：預約和續借的說明要各自寫清楚誰能用、什麼時候用。' },
        { type: 'p', text: '修正後的追蹤，要和失敗的那一次比。探索器用 span 的編號把兩次對起來：名稱、輸入、輸出或狀態不一樣，就算改變。再回到上一節的探索器，切到修正後的那一次，看下面的比較表。' },
        { type: 'p', text: '最先改變的 span，應該就是你找到的根因。如果最先改變的是更後面的，表示你修的不是根因。看看四個修正：「選錯工具」的 4 個 span 都改變了，「迴圈卡住」只有 2 個改變、2 個沒變，後面 3 個 span 不再出現，總時間從 8.9 秒少到 4.8 秒，少了 4.1 秒，token 少了 770 個。' },
        { type: 'p', text: '修正也可能讓執行變貴。「提前結束」的修正多了一次工具呼叫和一次模型呼叫，總時間多了 2.0 秒，token 多了 780 個。這是為了把事情做完付的代價。要不要付，AG23 教過怎麼算。' },
      ],
    },
    {
      id: 'ag24-regress', title: '加進評估集，再把舊的全部重跑',
      blocks: [
        { type: 'p', text: '案例修好了，還沒完。這個失敗的案例，要加進評估集（一組每次改版都要重跑的固定任務；AG20 用這樣的一組任務評過早餐店的 Agent）。以後每次改 Agent，它都會被重跑，不會再悄悄壞掉。修正本身也要被檢查：舊的案例有沒有因為這次修正壞掉。這叫回歸測試。' },
        { type: 'p', text: '圖書館的評估集有 8 個舊案例，7 個過，1 個不過（查 3 號分館的書）。把「續借被當成預約」加進去，變成 9 個案例，7 個過。下面有四個修正可以選。' },
        { type: 'example', id: 'ag24-e-regress' },
        { type: 'p', text: '先只重跑新的案例，四個修正的結果是：「寫清楚說明」「加一句」「拿掉預約」都過了，「多加檢查步驟」沒過。三個過了的，看起來都可以。再改成整份重跑，結果就不一樣：' },
        { type: 'list', items: ['寫清楚工具說明：修好 1 個，沒有壞掉的，9 個案例有 8 個過。可以收下。', '提示加一句：修好 1 個，壞掉 1 個。壞掉的是說「再借一次」的那個案例，它不再被當成續借。9 個案例有 7 個過。', '把預約工具拿掉：修好 1 個，壞掉 3 個，三個都是預約的案例。9 個案例只有 5 個過。', '多加檢查步驟：新案例還是沒過。9 個案例有 7 個過，和修正前一樣。'] },
        { type: 'p', text: '只重跑新的案例，看不到壞掉的舊案例。這是回歸測試最常被省掉的地方：「我改的那個案例過了」，不等於「我沒有改壞別的」。' },
        { type: 'callout', tone: 'tip', title: '壞掉的舊案例，不能拿掉', text: '修正讓舊案例壞掉的時候，不要把那個案例從評估集拿掉。它在告訴你，這個修正的副作用。要改修正，或是另外處理那個案例。' },
      ],
    },
    {
      id: 'ag24-private', title: '追蹤裡有個資：遮住，並限制',
      blocks: [
        { type: 'p', text: '追蹤會記下輸入和輸出，裡面就會有讀者的資料。這一課的四次失敗執行，一共 19 個 span，其中 9 個的輸入或輸出有讀者證號。證號只是其中一種，真實的追蹤還可能有姓名、電話和讀者問的內容。' },
        { type: 'p', text: '查閱日期 2026-12-21，OpenTelemetry 的 GenAI 約定把一次 Agent 執行、一次模型呼叫和一次工具執行，各自定義成 span。工具的參數和結果，在約定裡是選擇性記錄（Opt-In）的屬性，文件並警告它們可能含有敏感資訊。這份約定的狀態是 Development，內容還在改，用之前要再確認。' },
        { type: 'p', text: '所以追蹤要像其他有個資的紀錄一樣處理：' },
        { type: 'list', items: ['遮住：證號、姓名、電話這些，寫進追蹤之前就遮住。探索器的「遮住證號，並截短」把 L-20418 變成 L-xxxxx。', '限制長度：輸入和輸出只留前面一小段。這一課的設定是 24 個字，太長的就截斷。', '只記需要的：沒有要用來除錯的欄位，就不記。', '限制保存多久，和誰能看：追蹤是為了除錯，不是為了一直留著。'] },
        { type: 'p', text: '遮住以後，除錯照樣做得下去。用這一課的四個案例試試：打開第一個探索器的「遮住證號，並截短」，找最早做錯的那一步，只需要看工具名稱、書號和結果，不需要看證號。' },
        { type: 'callout', tone: 'note', title: '這一課沒有追蹤任何真實的 Agent', text: '時間、token 和失敗的案例，都是課程編的。它們說明的是怎麼讀追蹤、怎麼找根因，不是某個模型或某個框架實際會怎麼出錯。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag24-q-root', prompt: '讀者要續借，Agent 卻呼叫了「預約」，預約工具回了「你已借出這本書」。根因是哪一個 span？',
      options: ['預約工具，因為出錯訊息出現在那裡', '最後的模型回覆，因為它說已經處理好了', '前面決定呼叫預約的那次模型呼叫', '整個任務，因為它是最外面的 span'],
      answer: 2, explanation: '預約工具收到的請求本來就不對，它照實回了錯誤。最後的回覆是後面的結果。最早做錯的，是前面選了預約的那次模型呼叫。',
    },
    {
      id: 'ag24-q-self', prompt: '一個 span 自己的時間，在這一課裡是怎麼算的？',
      options: ['它的時間，減掉裡面的 span 的時間', '它開始的時間，加上它用的 token 數', '它裡面所有 span 的時間加起來', '它結束的時間，減掉整個任務開始的時間'],
      answer: 0, explanation: '裡面的 span 的時間，已經算在它們自己身上。扣掉以後，每個 span 的時間只算一次，所以依種類加起來剛好等於總時間。',
    },
    {
      id: 'ag24-q-tokens', prompt: '「迴圈卡住」那一次，三次模型呼叫用的 token 是 450、610、770，一次比一次多。最主要的原因是什麼？',
      options: ['模型越用越累，所以每一次寫得越來越長', '工具越查越慢，所以 token 也就跟著越來越多', '三次呼叫用的是越來越大的模型，每個 token 比較貴', '每一回合都要把前面的對話和工具結果再送一次'],
      answer: 3, explanation: '模型不記得上一回合，程式每次都把前面的內容再送一次，所以輸入越來越長。同樣的查詢重複，越重複越貴。',
    },
    {
      id: 'ag24-q-ok', prompt: '「參數錯誤」那一次，每一個 span 的狀態都是「正常」，答案卻是錯的。這說明什麼？',
      options: ['追蹤壞掉了，所以應該重新再跑一次', '狀態只說有沒有出錯，不說做得對不對，要看輸入和輸出', '工具其實有出錯，只是追蹤沒有記下來而已', '只要狀態正常，答案就一定是對的'],
      answer: 1, explanation: '工具收到「分館：三樓」，照實回了「0 筆」，這不算出錯。錯在前面寫參數的那次模型呼叫，要比對輸入和輸出才看得出來。',
    },
    {
      id: 'ag24-q-diff', prompt: '「迴圈卡住」修正以後，和失敗的那一次比，最先改變的是哪一個 span？',
      options: ['第 1 個，任務，因為它的狀態從出錯變成正常', '第 2 個，第一次模型呼叫，因為它先呼叫了查館藏', '第 3 個，第一次查館藏，因為它回的結果不一樣', '第 4 個，第二次模型呼叫，它不再重複同一個查詢'],
      answer: 3, explanation: '第 2、3 個 span 修正前後一模一樣。第 4 個開始，模型直接回覆，不再重複查。最先改變的，就是根因那一步。第 1 個 span（任務）的狀態雖然也變了，可是它包住整次執行，最後才結束，它的狀態是結果，不是起點。',
    },
    {
      id: 'ag24-q-rerun', prompt: '你改了提示，失敗的案例過了。接下來最該做什麼？',
      options: ['把整份評估集重跑，看舊的案例有沒有壞掉', '馬上上線，因為失敗的案例已經過了', '再多改幾個地方，一起試看看效果', '把壞掉的舊案例拿掉，這樣通過率就不會下降'],
      answer: 0, explanation: '案例過了，只說明這個案例好了。舊案例有沒有被改壞，只有重跑才知道。壞掉的案例也不能拿掉，它是在提醒副作用。',
    },
    {
      id: 'ag24-q-prompt', prompt: '提示加一句「讀者說續借就用續借」，整份重跑：修好 1 個，壞掉 1 個。接下來怎麼辦最合適？',
      options: ['收下修正，因為修好的和壞掉的一樣多', '把壞掉的「再借一次」從評估集拿掉', '先不收下，看壞掉的「再借一次」要怎麼處理，再重跑一次', '再多加十句規則，讓所有案例都不會壞'],
      answer: 2, explanation: '「再借一次」本來是對的，修正讓它壞了，這是倒退。改修正，或另外處理這個案例，再整份重跑。一次加很多規則，又回到了不知道是誰害的。',
    },
    {
      id: 'ag24-q-private', prompt: '追蹤裡有讀者證號。下面哪一個做法最合適？',
      options: ['全部照實記，除錯的時候才方便，永遠保留', '寫進去之前遮住證號、限制長度，並限制保存多久', '完全不記輸入和輸出，這樣追蹤就沒有用了', '追蹤放在大家都能看的地方，大家才能一起除錯'],
      answer: 1, explanation: '遮住、截短、只記需要的欄位，再限制保存多久和誰能看。除錯多半只需要工具、書號和結果，不需要證號。完全不記，就沒有東西可以追。',
    },
  ],
  agents: {
    traces: [READ, CAUSE, REGRESS],
    exercises: [
      {
        id: 'ag24-p-read', kind: 'table', title: '練習一：讀「迴圈卡住」的追蹤',
        statement: '用「讀一條追蹤」，切到「迴圈卡住」。時間用毫秒，span 自己的時間不含裡面的 span。先自己推想，再用探索器核對。',
        blanks: [
          { id: 'spans', label: '共有幾個 span', query: { of: 'trace-spans', ...R, case: 'loop' }, answer: 7 },
          { id: 'ms', label: '全部花幾毫秒', query: { of: 'trace-ms', ...R, case: 'loop' }, answer: 8900 },
          { id: 'tool', label: '工具呼叫自己的時間加起來幾毫秒', query: { of: 'trace-kind-ms', ...R, case: 'loop', kind: 'tool' }, answer: 3300 },
          { id: 'tokens', label: '模型呼叫共用了幾個 token', query: { of: 'trace-kind-tokens', ...R, case: 'loop', kind: 'model' }, answer: 1830 },
          { id: 'slow', label: '自己的時間最長的 span，花幾毫秒', query: { of: 'trace-slowest-ms', ...R, case: 'loop' }, answer: 1700 },
          { id: 'half', label: '最少幾個 span，自己的時間加起來超過總時間的一半', query: { of: 'trace-critical', ...R, case: 'loop' }, answer: 3 },
        ],
        hints: ['任務自己的時間，是它的時間減掉裡面 6 個 span 的時間。', '三次查館藏，每次 1.1 秒。', '一半是 4,450 毫秒，從最慢的往下加。'],
        explanation: '共 7 個 span，全部 8,900 毫秒。三次查館藏各 1,100 毫秒，工具呼叫是 3,300 毫秒；三次模型呼叫是 1,500、1,600、1,700 毫秒，token 是 450 + 610 + 770 = 1,830。最慢的是第三次模型呼叫，1,700 毫秒。總時間的一半是 4,450，1,700 + 1,600 = 3,300 還不夠，再加 1,500 是 4,800，所以要 3 個。',
        mistakes: [
          { answer: { spans: '6', ms: '8900', tool: '3300', tokens: '1830', slow: '1700', half: '3' }, why: '任務自己也是一個 span，7 個，不是 6 個。' },
          { answer: { spans: '7', ms: '8900', tool: '8100', tokens: '1830', slow: '1700', half: '3' }, why: '8,100 是六個子 span 的時間加起來，裡面包括三次模型呼叫。工具呼叫只有三次查館藏，3,300 毫秒。' },
          { answer: { spans: '7', ms: '8900', tool: '3300', tokens: '450', slow: '1700', half: '3' }, why: '450 只是第一次模型呼叫。要把三次都加起來。' },
          { answer: { spans: '7', ms: '8900', tool: '3300', tokens: '1830', slow: '1700', half: '2' }, why: '只加 2 個，是 3,300，還不到一半（4,450）。' },
        ],
      },
      {
        id: 'ag24-p-cause', kind: 'table', title: '練習二：根因在哪裡，錯誤又在哪裡',
        statement: '用「找出最早做錯的那一步」。第幾個，是照開始的時間排好的順序，從 1 開始數，和探索器的清單相同。沒有 span 顯示出錯，就選「沒有」。',
        blanks: [
          { id: 'renew', label: '「選錯工具」：最早做錯的是第幾個 span', query: { of: 'trace-cause-at', ...C, case: 'renew' }, answer: 2 },
          { id: 'renewErr', label: '「選錯工具」：顯示出錯的 span 是', query: { of: 'trace-error-at', ...C, case: 'renew' }, answer: '預約', options: NAMES },
          { id: 'branchErr', label: '「參數錯誤」：顯示出錯的 span 是', query: { of: 'trace-error-at', ...C, case: 'branch' }, answer: '沒有', options: NAMES },
          { id: 'loopCause', label: '「迴圈卡住」：最早做錯的是第幾個 span', query: { of: 'trace-cause-at', ...C, case: 'loop' }, answer: 4 },
          { id: 'loopWrong', label: '「迴圈卡住」：做得不對的 span 有幾個', query: { of: 'trace-wrong', ...C, case: 'loop' }, answer: 3 },
          { id: 'saved', label: '「迴圈卡住」：修正後比失敗那次少花幾毫秒', query: { of: 'trace-diff-saved', ...C, case: 'loop' }, answer: 4100 },
        ],
        hints: ['最早做錯的 span，是它收到的東西沒問題、做出來的不對的那一個。', '工具只是照收到的做，它沒有做錯。', '失敗的那次 8,900 毫秒，修正後 4,800 毫秒。'],
        explanation: '「選錯工具」的根因是第 2 個（模型決定），出錯的是第 3 個（預約）。「參數錯誤」沒有任何 span 顯示出錯。「迴圈卡住」的根因是第 4 個，第二次模型呼叫；做得不對的有 3 個：第 4 個、第 6 個，和最外面的任務。修正後 4,800 毫秒，少了 4,100 毫秒。',
        mistakes: [
          { answer: { renew: '3', renewErr: '預約', branchErr: '沒有', loopCause: '4', loopWrong: '3', saved: '4100' }, why: '第 3 個是預約工具。它顯示出錯，可是它照收到的請求做，沒有做錯。根因在更前面。' },
          { answer: { renew: '2', renewErr: '模型決定', branchErr: '沒有', loopCause: '4', loopWrong: '3', saved: '4100' }, why: '顯示出錯的是預約工具，不是模型決定。模型決定是根因，可是它的狀態是正常。' },
          { answer: { renew: '2', renewErr: '預約', branchErr: '查館藏', loopCause: '4', loopWrong: '3', saved: '4100' }, why: '查館藏回了 0 筆，狀態是正常。這一例每一個 span 的狀態都是正常。' },
          { answer: { renew: '2', renewErr: '預約', branchErr: '沒有', loopCause: '2', loopWrong: '3', saved: '4100' }, why: '第 2 個是第一次查館藏的決定，它是對的。第一次查沒有問題，第二次重複同樣的查詢才是錯的。' },
          { answer: { renew: '2', renewErr: '預約', branchErr: '沒有', loopCause: '4', loopWrong: '3', saved: '8900' }, why: '8,900 是失敗那次的總時間。少花的，是它減掉修正後的 4,800。' },
        ],
      },
      {
        id: 'ag24-p-type', kind: 'classify', title: '練習三：這是哪一種失敗',
        statement: '下面六段，是追蹤裡看到的情況。依最早做錯的那一步，分到四種失敗類型。',
        categories: TYPES,
        items: [
          { id: 'a', text: '讀者要查 2 號分館，模型呼叫查館藏時，把分館寫成「二樓」，工具回 0 筆。', answer: 1, why: '工具收到的參數不對，是參數錯誤。' },
          { id: 'b', text: '讀者要通知，模型呼叫了預約，沒有呼叫通知讀者，工具回「已預約」。', answer: 0, why: '讀者要的是通知，模型選了預約，是選錯工具。' },
          { id: 'c', text: '同樣的查館藏、同樣的輸入，連續出現 3 次，最後任務因為回合用完而出錯。', answer: 2, why: '重複同一個呼叫沒有進展，是迴圈卡住。' },
          { id: 'd', text: '讀者要「續借並通知」，模型續借以後馬上回覆「已續借」，沒有再呼叫通知。', answer: 3, why: '還有一件事沒做，模型就結束了，是提前結束。' },
          { id: 'e', text: '模型呼叫續借時，把書號寫成另一本書的書號，工具回「已續借」。', answer: 1, why: '工具選對了，寫給它的書號不對，是參數錯誤。' },
          { id: 'f', text: '讀者要查書的位置，模型呼叫了通知讀者，工具回「簡訊已送出」。', answer: 0, why: '要的是查館藏，呼叫了通知讀者，是選錯工具。' },
        ],
        hints: ['看模型呼叫的哪一個地方錯：選哪個工具、寫什麼參數、要不要再呼叫、什麼時候停。', '工具的名稱對，內容不對，是參數。工具的名稱就不對，是選錯工具。'],
        explanation: '四種類型，分別對應模型的四個決定：選哪個工具、給它什麼參數、要不要再呼叫、什麼時候停。參數錯誤和選錯工具最容易混：看工具選得對不對，再看給它的東西對不對。',
        mistakes: [
          { answer: { a: '0', b: '0', c: '2', d: '3', e: '1', f: '0' }, why: '查 2 號分館時，工具選對了，是查館藏。錯的是給它的分館，是參數錯誤。' },
          { answer: { a: '1', b: '0', c: '3', d: '3', e: '1', f: '0' }, why: '同一個呼叫重複 3 次，它不是提前結束，是結束不了。' },
          { answer: { a: '1', b: '0', c: '2', d: '2', e: '1', f: '0' }, why: '續借以後馬上回覆，是還有事沒做完就停了，不是重複。' },
        ],
      },
      {
        id: 'ag24-p-regress', kind: 'table', title: '練習四：選哪個修正',
        statement: '用「修正以後，舊的案例還過嗎」。「過了幾個」是 9 個案例裡，修正後過的。先自己推想，再用探索器核對。',
        blanks: [
          { id: 'pass1', label: '「寫清楚工具說明」：9 個案例過了幾個', query: { of: 'trace-passed', ...G, fix: 'f1' }, answer: 8 },
          { id: 'broke2', label: '「提示加一句」：壞掉幾個舊案例', query: { of: 'trace-broken', ...G, fix: 'f2' }, answer: 1 },
          { id: 'broke3', label: '「把預約工具拿掉」：壞掉幾個舊案例', query: { of: 'trace-broken', ...G, fix: 'f3' }, answer: 3 },
          { id: 'one2', label: '「提示加一句」，只重跑新案例：頁面說', query: { of: 'trace-verdict', ...G, fix: 'f2', scope: 'one' }, answer: VERDICTS[2], options: VERDICTS },
          { id: 'all2', label: '「提示加一句」，整份重跑：頁面說', query: { of: 'trace-verdict', ...G, fix: 'f2', scope: 'all' }, answer: VERDICTS[1], options: VERDICTS },
          { id: 'f4', label: '「回覆前多加檢查步驟」，整份重跑：頁面說', query: { of: 'trace-verdict', ...G, fix: 'f4', scope: 'all' }, answer: VERDICTS[3], options: VERDICTS },
        ],
        hints: ['壞掉的，是原來過、修正後不過的。', '只重跑新案例，看不到舊案例。', '最後要收下的修正，是目標案例過了，舊案例也都沒壞的那一個。'],
        explanation: '「寫清楚工具說明」修好 1 個、沒有壞，9 個過了 8 個，是可以收下的。「提示加一句」壞掉 1 個（再借一次），只重跑新案例看不到。「把預約拿掉」壞掉 3 個預約的案例。「多加檢查步驟」新案例還是沒過。',
        mistakes: [
          { answer: { pass1: '9', broke2: '1', broke3: '3', one2: VERDICTS[2], all2: VERDICTS[1], f4: VERDICTS[3] }, why: '「查 3 號分館的書」原來就不過，這個修正沒有動到它，所以是 8 個，不是 9 個。' },
          { answer: { pass1: '8', broke2: '1', broke3: '1', one2: VERDICTS[2], all2: VERDICTS[1], f4: VERDICTS[3] }, why: '拿掉預約，壞掉的是 3 個預約的案例：預約在架上的書、預約已經借出的書、預約並通知。' },
          { answer: { pass1: '8', broke2: '1', broke3: '3', one2: VERDICTS[0], all2: VERDICTS[1], f4: VERDICTS[3] }, why: '只重跑新案例，看不到舊案例，頁面不能說「舊案例也都沒壞」，只能說還不知道。' },
          { answer: { pass1: '8', broke2: '1', broke3: '3', one2: VERDICTS[2], all2: VERDICTS[0], f4: VERDICTS[3] }, why: '整份重跑，看得到「說再借一次」壞掉了，不能說都沒壞。' },
          { answer: { pass1: '8', broke2: '1', broke3: '3', one2: VERDICTS[2], all2: VERDICTS[1], f4: VERDICTS[0] }, why: '新案例還是沒過，不能說目標案例過了。' },
        ],
      },
    ],
  },
};
