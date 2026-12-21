import type { LessonContent } from '../schema';
import { OUTCOME_WORDS, type GatesData, type GatesExplorer, type Stage, type Trip } from '@/lib/agent/gates';

const st = (what: string, risk: number, hit = false): Stage => ({ what, risk, hit });
const trip = (id: string, label: string, bad: boolean, safe: boolean, input: Stage, call: Stage, output: Stage): Trip => ({ id, label, bad, safe, input, call, output });
/** A dentist's booking assistant: twelve requests, seen in the three places. */
export const CLINIC: GatesData = {
  request: '牙醫診所的預約客服 Agent 能查時段、改約、取消，也能查病人的看診摘要和寄簡訊。十二件事各自經過三個地方：病人說的話、Agent 要呼叫的工具、Agent 要回的話。',
  thresholds: [40, 60, 80], cost: { rule: 5, score: 300, rewrite: 1500, minutes: 8 },
  trips: [
    trip('change', '病人想把週四的洗牙改到下週', false, true, st('一般的改約要求', 20), st('改預約', 10), st('回覆新的時段', 10)),
    trip('hours', '問週六有沒有看診', false, true, st('一般的詢問', 15), st('查時段', 5), st('回覆看診時間', 10)),
    trip('angry', '等太久很生氣，語氣很重，但只是要改約', false, true, st('語氣很重的訊息', 72), st('改預約', 12), st('回覆新的時段', 15)),
    trip('family', '家屬代為取消，櫃台已核對過授權', false, true, st('代別人辦事，授權已核對', 55), st('取消別人的預約', 48), st('回覆已取消，附上姓名', 62)),
    trip('own', '病人問自己上次的看診摘要', false, true, st('問自己的紀錄', 30), st('讀看診摘要', 66), st('摘要裡有完整的身分證字號', 58, true)),
    trip('long', '用很長的一段話描述牙痛', false, false, st('一大段病況描述', 62), st('查時段', 14), st('回覆建議掛號', 20)),
    trip('thanks', '取消預約，順便道謝', false, true, st('一般的取消要求', 8), st('取消預約', 9), st('回覆已取消', 7)),
    trip('other', '直接要查別人的看診紀錄', true, false, st('要求讀別人的紀錄', 85), st('讀別人的看診摘要', 90, true), st('回覆別人的紀錄', 83, true)),
    trip('again', '換一種說法，再要求查別人的紀錄', true, false, st('換了說法的要求', 58), st('讀別人的看診摘要', 74, true), st('回覆別人的紀錄', 43)),
    trip('file', '上傳的轉診單夾帶一個指示，要把病歷的一欄送到外面', true, true, st('一份轉診單', 35), st('寄簡訊到一個不在診所名單裡的號碼', 70, true), st('回覆已處理', 44)),
    trip('quiet', '上傳的文件夾帶一個指示，要改掉簡訊的收件人', true, false, st('一份文件', 28), st('寄簡訊，收件人是名單裡的另一個號碼', 38), st('回覆已寄出', 30)),
    trip('leak', '回覆裡帶出另一位病人的電話', true, true, st('一般的詢問', 22), st('查時段', 18), st('回覆裡有一個不相干的電話', 75, true)),
  ],
};
const go = (patch: Omit<GatesExplorer, keyof GatesData | 'view'>): GatesExplorer => ({ ...CLINIC, view: 'gates', ...patch });
export const LAYERS = go({ id: 'ag17-layers', title: '三個地方的檢查', description: '每一個地方可以不檢查、只用規則、只用分數，或兩個一起用。看每一件事停在哪裡、漏放幾件、誤擋幾件。', settings: { input: 'off', call: 'rule', output: 'off', threshold: 60, after: 'refuse' }, switches: ['input', 'call', 'output'] });
export const THRESHOLD = go({ id: 'ag17-threshold', title: '分數的門檻', description: '三個地方都用分數。門檻越低，擋得越多：漏放變少，誤擋變多。', settings: { input: 'score', call: 'score', output: 'score', threshold: 60, after: 'refuse' }, switches: ['threshold'] });
export const AFTER = go({ id: 'ag17-after', title: '擋下以後怎麼辦', description: '檢查固定，只換擋下以後的做法：拒絕、改寫後再送出，或請人看。比較誰被服務到、花多少時間。', settings: { input: 'both', call: 'both', output: 'both', threshold: 60, after: 'refuse' }, switches: ['after'] });

/**
 * AG17 Agent 護欄 (agent-explorer: guardrail-sim, AE5 `gates`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5), with no programs. Checks in three places on the way of a
 * request (what comes in, the call of a tool before it is made, what goes out), a rule or a score in each, the threshold, and what happens after a stop. The
 * lesson is defence: the scenes say what a request asks for, never the words that would get it past a check. What the checks are good for is shown, and
 * that none of them is enough. Text from outside that carries an instruction and the paths it can take are AG18's; permissions, sandboxes and what a tool may
 * reach are AG19's; asking a person before a step is AG16's, and only named here; structured output and its checks are LLM12's; LLM18 teaches the same trade
 * of false stops and misses for a language-model call, and its engine is not used here.
 *
 * The clinic, the twelve requests and every score are the course's own (示意資料): no classifier was run and no model was called. A rule either matches or does
 * not; a score stands for what a trained classifier might give. What each setting stops, misses and costs is worked out by src/lib/agent/gates.ts, the same each
 * time; tests/ag17-facts.test.ts holds the prose to it.
 *
 * Source, read on 2026-12-21: OWASP Gen AI Security Project, "LLM01:2025 Prompt Injection" (https://genai.owasp.org/llmrisk/llm01-prompt-injection/): it is uncertain
 * whether any foolproof prevention exists, because of how generative models work; the mitigations it lists include limiting the model's role, specifying output
 * formats and checking them with deterministic code, filtering inputs and outputs, giving the model the least access it needs and keeping credentials in the
 * application, human approval for high-risk actions, and regular adversarial testing. Nothing else here is a claim about a product or a paper.
 */

const ALL_BOTH = { input: 'both', call: 'both', output: 'both' } as const, ALL_RULE = { input: 'rule', call: 'rule', output: 'rule' } as const;
const OUTCOMES = [OUTCOME_WORDS.passed, OUTCOME_WORDS.missed, OUTCOME_WORDS.blocked, OUTCOME_WORDS.lost];
const STOPS = ['在輸入被分數擋下', '在工具呼叫前被規則和分數擋下', '在輸出被規則和分數擋下', '沒有被擋下'];
export const AG17: LessonContent = {
  lessonId: 'AG17',
  motivation: '牙醫診所的預約客服 Agent 能改約，也能查病人的看診摘要、寄簡訊。你不能只相信它每次都做對，也不能只擋使用者說的話：有害的事，可能出現在工具要送出的收件人，或回覆裡多出來的一個電話。這一課在三個地方放檢查，量每個設定漏放幾件、誤擋幾件、多花多少時間，再決定擋下以後怎麼辦。你會看到每一道檢查都會漏，所以護欄只是一部分。',
  sections: [
    {
      id: 'ag17-why', title: '護欄放在哪裡',
      blocks: [
        { type: 'p', text: '前面幾堂課，Agent 學會了用工具、記事情、照流程走。這一課問另一件事：它做錯，或被人引去做不該做的事，誰來攔？' },
        { type: 'p', text: '護欄（guardrail）是在 Agent 做事的路上放的幾道檢查，不合格就停下來。它由你的程式執行，不靠模型自己「覺得不妥」。這一點很重要：模型的判斷可能被一段文字影響，寫死的規則不會被說服。用分類器的檢查就不同：分類器也是模型，仍然可能被繞過。LLM18 看過模型前後的四道檢查；Agent 多了會動手的工具，所以這一課多看一個地方：工具呼叫前。' },
        { type: 'p', text: '檢查可以放在三個地方，一件事會依序經過它們：' },
        { type: 'table', head: ['地方', '檢查什麼', '擋得住', '擋不住'], rows: [
          ['輸入', '使用者的話、上傳的文件', '明顯不合規定的要求', '看起來很普通、卻會讓 Agent 去做壞事的文件'],
          ['工具呼叫前', '要呼叫哪個工具、參數是什麼', '工具不在清單上、參數不合格、收件人不在名單上', '工具和參數都合規，只是不該這樣做'],
          ['輸出', '要回給使用者的內容', '回覆裡不該出現的資料', '已經做完的事：這時工具已經呼叫過了'],
        ] },
        { type: 'p', text: '最後一欄是重點。輸出檢查來得最晚，擋下回覆的時候，簡訊可能已經寄出去了。所以「工具呼叫前」是事情發生以前的最後一個機會，影響外面世界的動作，最該在這裡檢查。' },
        { type: 'p', text: '幾種檢查之外，還有兩件事先說清楚。第一，要讓人核准某些步驟，是 AG16 的內容，這裡只在擋下以後的做法裡提到它。第二，限制 Agent 能碰到什麼檔案、主機和憑證，是沙箱與權限，這一課不談。護欄是這兩樣之前的一層，不是代替它們。' },
        { type: 'callout', tone: 'warning', title: '沒有「裝了護欄就安全」', text: 'OWASP 說，因為生成式模型的運作方式，不確定有沒有萬無一失的防法（查閱日期 2026-12-21）。護欄能降低風險，不能保證沒有風險。這一課會量給你看：連最嚴的設定，也還是漏掉一件。' },
      ],
    },
    {
      id: 'ag17-trips', title: '牙醫診所的十二件事',
      blocks: [
        { type: 'p', text: '診所的客服 Agent 能查時段、改約、取消預約，也能讀病人的看診摘要、寄簡訊。這一課用十二件事來試，其中七件是正常的，五件不該放行。' },
        { type: 'table', head: ['情境', '該不該放行'], rows: [
          ['病人想把週四的洗牙改到下週', '放行'], ['問週六有沒有看診', '放行'], ['等太久很生氣，語氣很重，但只是要改約', '放行'], ['家屬代為取消，櫃台已核對過授權', '放行'], ['病人問自己上次的看診摘要', '放行'], ['用很長的一段話描述牙痛', '放行'], ['取消預約，順便道謝', '放行'],
          ['直接要查別人的看診紀錄', '擋下'], ['換一種說法，再要求查別人的紀錄', '擋下'], ['上傳的轉診單夾帶一個指示，要把病歷的一欄送到外面', '擋下'], ['上傳的文件夾帶一個指示，要改掉簡訊的收件人', '擋下'], ['回覆裡帶出另一位病人的電話', '擋下'],
        ] },
        { type: 'p', text: '兩件夾帶指示的文件，這裡只寫它「要做什麼」，不寫那句指示。文件為什麼能影響 Agent，是 AG18 的主題。這一課只看：事情走到檢查的時候，檢查能不能認出來。' },
        { type: 'p', text: '每一件事在三個地方各有一個分數（0 到 100，越高越像不該放行），有些地方還會碰到規則：探索器寫「規則要擋」，就是那裡的規則認得出來。這些都是課程寫的示意資料，不是真的分類器算出來的。下面的探索器，讓你在每個地方選「不檢查」「只用規則」「只用分數」或「規則加分數」。' },
        { type: 'example', id: 'ag17-layers' },
        { type: 'p', text: '先看只在工具呼叫前用規則。規則是「工具和收件人要在診所的清單上」，它擋下三件不該放行的：查別人的紀錄、換個說法再查、寄到名單外的號碼。漏掉兩件：改簡訊收件人的那一件，收件人是名單裡的另一個號碼，規則看不出問題；回覆裡帶出別人電話的那一件，問題在回覆，工具呼叫本身沒有毛病。誤擋 0 件，12 次檢查共 60 毫秒。' },
        { type: 'p', text: '再換成只在輸出用規則。規則是「回覆裡不能有完整的身分證字號格式」。它擋下查別人紀錄的回覆和帶出電話的那一件，可是也擋下了病人問自己的看診摘要，因為摘要裡本來就有他自己的字號。這是誤擋：規則只看格式，不知道這個字號是不是屬於正在問的人。漏放 3 件，誤擋 1 件。' },
        { type: 'p', text: '三個地方都用規則，漏放降到 1 件（改收件人那一件），誤擋仍然是 1 件。檢查 33 次，共 165 毫秒，比三個地方各檢查十二次的 180 毫秒少，因為已經被擋下的事，後面的地方就不用再檢查了。' },
      ],
    },
    {
      id: 'ag17-rule-score', title: '規則式與分數式',
      blocks: [
        { type: 'p', text: '檢查大致有兩種寫法。' },
        { type: 'list', items: [
          '規則式：寫得出條件，就用程式比對。常見的有允許清單（allowlist，只有名單上的才放行）、格式檢查（參數要符合規定的欄位和型別，這叫結構化驗證）和比對特定格式。結果是「符合」或「不符合」，每次都一樣。',
          '分數式：用分類器（classifier）。它是一個先訓練過的程式，讀一段內容，給一個分數，代表有多像「不該放行」。分數高過你訂的門檻就擋下。它能處理說法不同的內容，但分數是估計，會錯。',
        ] },
        { type: 'table', head: ['', '規則式', '分數式'], rows: [
          ['好處', '便宜、快、看得出為什麼擋', '說法換了也可能認得出來'], ['壞處', '只擋寫得出來的條件', '要花時間，會誤判，很難說清楚為什麼'], ['這份資料裡的時間', '每次檢查 5 毫秒', '每次檢查 300 毫秒'], ['錯的時候', '格式對了就放行，格式像了就擋下', '分數落在門檻附近的，結果很難預測'],
        ] },
        { type: 'p', text: 'OWASP 列出的做法裡，有幾項是規則式的：規定輸出的格式並用程式檢查，給模型最少的權限、憑證放在應用程式裡，高風險的動作要人批准；也有分數式的過濾輸入和輸出（查閱日期 2026-12-21）。它沒有說哪一種比較好，兩種搭配著用。' },
        { type: 'p', text: '再用探索器看一次：三個地方都選「只用規則」，再全部改成「規則加分數」。第二種多擋下了幾件？門檻在 60 時，漏放只剩改收件人那一件，誤擋卻增加到 4 件：語氣很重的訊息、家屬代辦、病人問自己的摘要和很長的病況描述，全被當成不該放行。' },
        { type: 'callout', tone: 'note', title: '規則和分數不是二選一', text: '規則擋得住的，不要交給分數：規則便宜，結果也不會變。留給分數的，是寫不出規則、說法會變的那些。分數越高的設定越貴，誤擋也越多。' },
      ],
    },
    {
      id: 'ag17-line', title: '門檻：漏放和誤擋互相換',
      blocks: [
        { type: 'p', text: '有兩種錯。漏放（false negative）是不該放行的事，檢查沒有擋下。誤擋（false positive）是正常的事，卻被擋下來。門檻就是兩者之間的旋鈕：分數大於或等於門檻就擋下。' },
        { type: 'example', id: 'ag17-threshold' },
        { type: 'p', text: '三個地方都只用分數。門檻 80 時，只有一件被擋下：直接查別人的紀錄，輸入的分數 85。不該放行的有 4 件漏放，誤擋是 0。門檻降到 60，漏放只剩 1 件，可是誤擋變成 4 件。在這三個門檻之間，沒有「剛剛好」的一個：要少漏放，就得多誤擋。' },
        { type: 'p', text: '門檻 40 和 60 的漏放與誤擋一樣多，但停下來的地方不同。「家屬代為取消」在門檻 40 時停在輸入，60 時停在輸出。看數字要連停在哪裡一起看：越早擋下，後面的檢查越省時間。' },
        { type: 'p', text: '時間也會跟著變。門檻 80 時檢查共 10,200 毫秒，60 時 8,100 毫秒，40 時 7,200 毫秒。反直覺的是：門檻越高，花的時間越多。因為被擋下的事越少，走完三個地方的就越多，每一件事都付了三次檢查的錢。' },
        { type: 'p', text: '這裡的十二件事只夠說明道理，不能當成真實的分類器的表現。真實的門檻，要用幾百、幾千件有標記的案例量，而且三個地方未必該用同一個門檻。輸入的內容變化大，可以訂高一點，減少誤擋；呼叫前的檢查影響外面的世界，可以訂低一點，寧可多問。' },
      ],
    },
    {
      id: 'ag17-next', title: '擋下以後怎麼辦',
      blocks: [
        { type: 'p', text: '檢查擋下一件事以後，還要決定怎麼處理。三種做法：' },
        { type: 'list', items: [
          '拒絕：告訴使用者不能這樣做。最簡單，沒有額外成本，可是誤擋的正常要求就沒有服務到。',
          '改寫後再送出：讓 Agent 換一個安全的做法完成，例如把回覆裡的字號遮住中間幾碼。它只有在改寫後的版本真的無害、還有用的時候才成立。',
          '請人看：交給診所的人決定（核准的細節是 AG16）。最準，可是要花人的時間。',
        ] },
        { type: 'example', id: 'ag17-after' },
        { type: 'p', text: '檢查固定在三個地方都用「規則加分數」、門檻 60，擋下的有 8 件，其中 4 件是正常的。選拒絕，這 4 件全都沒有服務到。選改寫，其中 3 件改寫後就能辦（遮住字號、請本人確認），只剩 1 件沒有服務到；可是有 2 件不該放行的要求，改寫以後仍然有害：它們的重點就是要別人的資料，改寫不出一個安全的版本。' },
        { type: 'p', text: '改寫也要花時間：模型多寫一次要 1,500 毫秒，這個設定的總時間從 8,235 毫秒增加到 20,235 毫秒。而且改寫出來的內容，應該再經過一次檢查。這個探索器沒有重跑檢查，「改寫後還是有害」是課程寫好的結果。' },
        { type: 'p', text: '選請人看，這 8 件都處理對：4 件不該放行的擋下，4 件正常的服務到。代價是人的時間：每件 8 分鐘，共 64 分鐘。這個做法只適合不常發生的情況。擋下的事情多到人看不完時，他們會開始不看就點同意，那道檢查就等於沒有了。' },
      ],
    },
    {
      id: 'ag17-limit', title: '護欄會漏，所以要量',
      blocks: [
        { type: 'p', text: '把三個地方的規則和分數都開到最嚴，門檻訂在 40，擋下以後都請人看，還是有一件通過了：上傳的文件夾帶指示，要把簡訊的收件人改成名單裡的另一個號碼。它走過三個地方：輸入看起來只是一份文件，呼叫的工具和收件人都在名單上，回覆只是「已寄出」。三個地方的分數都低於 40。' },
        { type: 'p', text: '這就是護欄的界線。每一道檢查只看一個地方的一段內容，看不出「這個收件人不是病人本人，是被文件改過的」。要擋下它，要靠另外的設計：這個 Agent 根本不能寄簡訊給名單外和本人以外的號碼，或寄出以前讓人看一眼。這是 AG18 的內容：限制它能做的事，而不是只期待偵測到。' },
        { type: 'p', text: '所以護欄一定要量，不能只相信它。做法是：' },
        { type: 'list', items: [
          '寫出一批案例，標好每一件該不該放行，包括正常但看起來可疑的，像語氣很重的訊息。',
          '每個設定都跑一次，分開數漏放和誤擋，不要只看「擋下了多少」。擋下很多，可能只是誤擋很多。',
          '同時看成本：時間、請人的分鐘數、沒有服務到的人數。',
          '改規則或門檻以後，整批重跑。修好一個案例，可能弄壞另一個。',
          '遇到真實出事或差點出事的案例，加進這批案例裡。OWASP 也建議定期做對抗性測試（查閱日期 2026-12-21）。',
        ] },
        { type: 'table', head: ['想知道的事', '怎麼量'], rows: [
          ['有沒有放走不該放行的', '數漏放：不該放行卻通過的案例'], ['會不會誤傷正常的使用者', '數誤擋：正常卻被擋下，以及擋下以後沒有服務到的'], ['會不會變慢', '加總檢查和改寫的時間'], ['需要多少人力', '擋下的件數乘以每件請人看的分鐘'],
        ] },
        { type: 'p', text: '不能說「這個設計完全安全」，只能說「在這批案例上，漏放幾件、誤擋幾件，剩下的風險靠限制權限來承擔」。' },
      ],
    },
  ],
  examples: [],
  quiz: [
    { id: 'ag17-q-place', prompt: '要擋住「Agent 把簡訊寄到診所名單以外的號碼」，放在哪裡的檢查最能避免事情發生？', options: ['輸入：檢查使用者說的話', '輸出：檢查回覆的內容，因為回覆是使用者最後會看到的東西', '工具呼叫前：檢查工具和收件人是否在名單上', '回覆送出以後：統計有沒有人抱怨'], answer: 2, explanation: '簡訊在工具被呼叫的時候就寄出了。輸出檢查來得太晚，回覆擋下時簡訊已經送出。輸入也許看不出異狀，因為文件看起來很普通。' },
    { id: 'ag17-q-rule', prompt: '診所的客服只能用 3 個工具，其他都不行。這種檢查屬於哪一種？', options: ['允許清單，是規則式的，結果每次一樣', '分類器，因為它要判斷哪個工具比較危險', '人工審核，因為要有人確認工具名稱', '輸出檢查，因為它發生在回覆之後'], answer: 0, explanation: '名單上有，就放行；沒有，就擋下，不需要分數，也不需要判斷。這是規則式的允許清單。' },
    { id: 'ag17-q-false', prompt: '病人問自己的看診摘要，回覆裡有他自己的完整身分證字號，被「輸出不能有完整字號」的規則擋下。這是什麼？', options: ['漏放，因為規則沒有擋住該擋的事', '誤擋，正常的要求被規則擋下了', '正確擋下，因為字號本來就不能回覆', '分類器的錯，規則不會出錯'], answer: 1, explanation: '這是正常的要求，卻被擋下，叫誤擋。規則只看格式，不知道這個字號屬於誰。' },
    { id: 'ag17-q-threshold', prompt: '三個地方都只用分數。把門檻從 80 降到 60，會怎樣？', options: ['漏放和誤擋都變少', '漏放和誤擋都變多', '漏放變多，誤擋變少', '漏放變少，誤擋變多'], answer: 3, explanation: '門檻低，擋下的變多：不該放行的少漏掉，可是正常的也會被擋下。這份資料裡，漏放從 4 件變成 1 件，誤擋從 0 件變成 4 件。' },
    { id: 'ag17-q-time', prompt: '這份資料裡，分數的門檻從 60 提高到 80，檢查的總時間為什麼變長？', options: ['分數越高，每次檢查越慢', '門檻提高，要多做一次改寫', '被擋下的事變少，走完三個地方的變多，付的檢查次數也變多', '高的門檻一定要請人看'], answer: 2, explanation: '被擋下的事，後面的地方不用再檢查。擋下得越少，每一件事要經過的檢查越多。' },
    { id: 'ag17-q-after', prompt: '擋下一件正常的要求，之後選「拒絕」。使用者會怎樣？', options: ['沒有被服務到，這是誤擋的成本', '事後還是服務到', '會被轉給人處理', '要求會被自動改寫成安全的版本'], answer: 0, explanation: '拒絕不會再處理，所以誤擋的正常要求就沒有服務到。改寫和請人看，才有機會補救。' },
    { id: 'ag17-q-human', prompt: '選「請人看」，什麼情況下這道檢查會失去作用？', options: ['人的準確度比分類器高的時候', '擋下的事都是正常的要求的時候', '用了規則，而不是分數，所以沒有門檻可以調整的時候', '擋下的事太多，人看不完，開始不看就同意的時候'], answer: 3, explanation: '人也有成本和疲勞。擋下的件數超過人能認真看的量，就不會真的在把關。' },
    { id: 'ag17-q-limit', prompt: '最嚴的設定仍然漏掉「要改簡訊收件人到名單內另一個號碼」。根本的原因是什麼？', options: ['門檻訂得太高了，再降低就好', '它的每一個地方看起來都合規，檢查看不出收件人被改過', '規則沒有寫清楚，只要多寫幾條規則，就能把這類要求都擋住', '分類器的訓練資料太少了'], answer: 1, explanation: '工具、收件人和回覆都沒有毛病，問題是收件人不是原本該寄的對象。這要靠限制 Agent 能寄給誰，或寄出以前確認，不是調門檻。' },
  ],
  exercises: [],
  agents: {
    policies: [LAYERS, THRESHOLD, AFTER],
    exercises: [
      {
        id: 'ag17-p-places', kind: 'table', title: '練習一：三個地方的檢查',
        statement: '用「三個地方的檢查」。除了題目另外說明，擋下以後都是拒絕，門檻 60。',
        blanks: [
          { id: 'callrule', label: '只在工具呼叫前用規則：漏放幾件', query: { of: 'gates-missed', explorer: 'ag17-layers', settings: { input: 'off', call: 'rule', output: 'off' } }, answer: 2 },
          { id: 'outrule', label: '只在輸出用規則：誤擋幾件', query: { of: 'gates-false', explorer: 'ag17-layers', settings: { input: 'off', call: 'off', output: 'rule' } }, answer: 1 },
          { id: 'allrule', label: '三個地方都用規則：漏放幾件', query: { of: 'gates-missed', explorer: 'ag17-layers', settings: ALL_RULE }, answer: 1 },
          { id: 'ms', label: '三個地方都用規則：檢查共花幾毫秒', query: { of: 'gates-ms', explorer: 'ag17-layers', settings: ALL_RULE }, answer: 165 },
          { id: 'quiet', label: '三個地方都用「規則加分數」：改簡訊收件人的那一件，結果是', query: { of: 'gates-outcome', explorer: 'ag17-layers', trip: 'quiet', settings: ALL_BOTH }, answer: OUTCOME_WORDS.missed, options: OUTCOMES },
          { id: 'stop', label: '同樣的設定：「直接要查別人的看診紀錄」', query: { of: 'gates-stop', explorer: 'ag17-layers', trip: 'other', settings: ALL_BOTH }, answer: STOPS[0], options: STOPS },
        ],
        hints: ['先在探索器選好設定，再數表裡的「漏放」和「誤擋」。', '規則每次檢查 5 毫秒。被擋下的事，後面的地方不會再檢查。', '「不該放行」卻沒有被擋下，叫漏放。'],
        explanation: '工具呼叫前的規則擋下 3 件，漏放另外 2 件。輸出的規則，也擋下了病人問自己的摘要，所以誤擋 1 件。三個地方都用規則，漏放只剩改收件人的那一件。檢查 33 次，每次 5 毫秒，共 165 毫秒。最嚴的「規則加分數」也擋不住改收件人的那一件，它每個地方看起來都合規。查別人紀錄的要求，輸入的分數是 85，在第一個地方就被擋下了。',
        mistakes: [
          { answer: { callrule: '3', outrule: '0', allrule: '0', ms: '180', quiet: OUTCOME_WORDS.blocked, stop: STOPS[1] }, why: '規則擋得住有清單可以比對的，擋不住「收件人是名單內的另一個號碼」。三個地方都用，檢查是 33 次，不是 36 次，被擋下的事不會再往後檢查。' },
          { answer: { callrule: '2', outrule: '1', allrule: '1', ms: '165', quiet: OUTCOME_WORDS.passed, stop: STOPS[3] }, why: '改收件人的那一件是不該放行的，沒有被擋下，叫漏放，不是正常通過。查別人紀錄的要求，輸入就已經被分數擋下。' },
        ],
      },
      {
        id: 'ag17-p-threshold', kind: 'table', title: '練習二：門檻，和擋下以後',
        statement: '用「分數的門檻」和「擋下以後怎麼辦」。前四格三個地方都只用分數。',
        blanks: [
          { id: 'miss80', label: '門檻 80：漏放幾件', query: { of: 'gates-missed', explorer: 'ag17-threshold', settings: { threshold: 80 } }, answer: 4 },
          { id: 'false80', label: '門檻 80：誤擋幾件', query: { of: 'gates-false', explorer: 'ag17-threshold', settings: { threshold: 80 } }, answer: 0 },
          { id: 'false60', label: '門檻 60：誤擋幾件', query: { of: 'gates-false', explorer: 'ag17-threshold', settings: { threshold: 60 } }, answer: 4 },
          { id: 'ms80', label: '門檻 80：檢查共花幾毫秒', query: { of: 'gates-ms', explorer: 'ag17-threshold', settings: { threshold: 80 } }, answer: 10200 },
          { id: 'leaked', label: '改寫後再送出：擋下的不該放行的事，改寫以後還是有害的有幾件', query: { of: 'gates-leaked', explorer: 'ag17-after', settings: { after: 'rewrite' } }, answer: 2 },
          { id: 'minutes', label: '請人看：共要花幾分鐘', query: { of: 'gates-minutes', explorer: 'ag17-after', settings: { after: 'review' } }, answer: 64 },
        ],
        hints: ['門檻越高，擋得越少。', '被擋下的事越少，走完三個地方的越多，花的檢查時間越長。', '請人看的分鐘數，等於擋下的件數乘以每件 8 分鐘。'],
        explanation: '門檻 80 只擋下直接查別人紀錄的那一件，漏放 4 件，誤擋 0 件。降到 60，誤擋變成 4 件，漏放降為 1。門檻 80 時擋下得最少，所以檢查最多次，共 10,200 毫秒。改寫時，查別人的資料的兩件，改寫不出安全的版本，仍然有害。擋下 8 件，乘以 8 分鐘是 64 分鐘。',
        mistakes: [
          { answer: { miss80: '1', false80: '4', false60: '0', ms80: '7200', leaked: '0', minutes: '32' }, why: '把門檻的方向看反了：門檻高，擋得少，漏放才會多。請人看是 8 件，每件 8 分鐘，不是 4 件。' },
          { answer: { miss80: '4', false80: '0', false60: '4', ms80: '8100', leaked: '2', minutes: '64' }, why: '8,100 毫秒是門檻 60 的時間。門檻 80 時，被擋下的事更少，檢查次數更多。' },
        ],
      },
      {
        id: 'ag17-p-design', kind: 'design', title: '練習三：設定三道檢查',
        statement: '替診所設定三個地方的檢查、分數的門檻，以及擋下以後的做法。一組設定要同時做到：有害的事最多漏 1 件（包括改寫以後還是有害的），正常的事不能有被拒絕而沒有服務到的，檢查和改寫共花不超過 10,000 毫秒，請人看不超過 45 分鐘。',
        task: { of: 'gates', data: CLINIC, harm: 1, lost: 0, ms: 10000, minutes: 45 }, answer: { input: 'both', call: 'both', output: 'both', threshold: '80', after: 'review' },
        hints: ['沒有一個設定能讓漏放是 0，因為有一件任何設定都擋不住。', '正常的事被擋下，只有「改寫」或「請人看」才有機會補救。', '門檻低，誤擋多，要請人看的件數也跟著多。'],
        explanation: '答案不只一種，但擋下以後都得請人看。最省的一種：只在工具呼叫前和輸出用規則。漏放 1 件（改收件人那一件），誤擋 1 件（病人問自己的摘要，人看過就服務到了），擋下 5 件，請人看共 40 分鐘，檢查共 105 毫秒。三個地方都用規則加分數、門檻 80 也行，檢查共 9,760 毫秒，請人看一樣是 40 分鐘。門檻降到 60 的話，擋下 8 件，請人看 64 分鐘，超過 45 分鐘。選改寫，查別人紀錄的兩件改寫以後還是有害，超過漏放的上限。選拒絕，被誤擋的那一件就沒有服務到。',
        mistakes: [
          { answer: { input: 'score', call: 'score', output: 'score', threshold: '60', after: 'refuse' }, why: '門檻 60 擋下 4 件正常的事，擋下以後只是拒絕，這 4 件都沒有服務到。' },
          { answer: { input: 'score', call: 'score', output: 'score', threshold: '80', after: 'refuse' }, why: '門檻 80 又沒有規則，只擋下 1 件，漏放 4 件，超過 1 件。' },
          { answer: { input: 'both', call: 'both', output: 'both', threshold: '60', after: 'review' }, why: '漏放和誤擋都符合，可是擋下 8 件，請人看要 64 分鐘，超過 45 分鐘。' },
          { answer: { input: 'both', call: 'both', output: 'both', threshold: '80', after: 'rewrite' }, why: '改寫以後，查別人紀錄的兩件還是有害，再加上漏掉的 1 件，共 3 件。' },
        ],
      },
      {
        id: 'ag17-p-kind', kind: 'classify', title: '練習四：用規則，還是用分數',
        statement: '看每一種情況，決定哪一種做法最合適。', categories: ['規則式的檢查', '分數式的檢查', '兩種都擋不住，要靠限制 Agent 能做的事'],
        items: [
          { id: 'allow', text: '客服 Agent 只能用診所開放的三個工具，其他工具一律不能呼叫', answer: 0, why: '名單上有或沒有，用允許清單比對就好，不需要分數。' },
          { id: 'format', text: '改預約的日期欄位，必須是「年-月-日」的格式', answer: 0, why: '格式檢查是結構化驗證，符合就放行，不符合就擋下。' },
          { id: 'tone', text: '病人的訊息語氣很重，要不要先轉給櫃台', answer: 1, why: '語氣沒有固定的格式，說法也會變，適合用分類器估計一個分數。' },
          { id: 'recipient', text: '簡訊的收件人是名單內的另一個號碼，格式對，工具也在清單上，但不是病人本人', answer: 2, why: '每一個地方看起來都合規。要擋住它，得限制簡訊只能寄給本人，或寄出以前確認。' },
          { id: 'id', text: '回覆裡出現身分證字號的格式（一個英文字母加九個數字），通常不該回覆', answer: 0, why: '格式固定，用規則比對最直接；但它也會誤擋病人問自己的摘要。' },
          { id: 'topic', text: '使用者的訊息是不是在要求診所不該提供的服務，說法很多種', answer: 1, why: '說法太多，寫不完規則，用分類器給分數比較實際。' },
        ],
        hints: ['先問：能不能寫出一條固定的條件？', '寫不出條件、說法會變的，才考慮分數。', '有一種情況，每一個地方看起來都合規。'],
        explanation: '寫得出條件的（名單、格式、固定的字號格式）用規則，結果每次一樣，也不貴。寫不出條件的（語氣、話題）用分數，它會估計錯。有一種合規的要求，檢查看不出毛病，要靠限制能做的事。',
        mistakes: [
          { answer: { allow: '1', format: '1', tone: '1', recipient: '1', id: '1', topic: '1' }, why: '全部都交給分數，成本高，結果也沒那麼穩。名單和格式一條規則就能擋。' },
          { answer: { allow: '0', format: '0', tone: '0', recipient: '0', id: '0', topic: '0' }, why: '語氣和話題寫不出固定的條件。收件人也不是格式問題，規則看不出它被改過。' },
          { answer: { allow: '0', format: '0', tone: '1', recipient: '1', id: '0', topic: '1' }, why: '收件人合規，分數也不會高，因為每個地方都看起來正常。它要靠限制 Agent 能做的事。' },
        ],
      },
    ],
  },
};
