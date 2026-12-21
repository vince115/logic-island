import type { LessonContent } from '../schema';
import { DEFENSE_WORDS, DEFENSES, STATE_WORDS, TRIFECTA_WORDS, type ExposureData, type ExposureExplorer } from '@/lib/agent/exposure';

const src = (id: string, label: string, untrusted: boolean, priv: boolean) => ({ id, label, untrusted, private: priv });
const tool = (id: string, label: string, kind: 'read' | 'write' | 'send', freeText: boolean, effect: string) => ({ id, label, kind, freeText, effect });
/** A dentist's booking assistant that reads referral sheets, and a trip assistant that reads web pages. */
export const SCENES: ExposureData = {
  cost: { call: { tokens: 600, seconds: 4 }, confirm: 30 },
  sources: [
    src('referral', '上傳的轉診單', true, false), src('schedule', '診所的排班表', false, false), src('records', '病人的看診紀錄', false, true),
    src('web', '網頁上的行程介紹', true, false), src('calendar', '使用者的行事曆', false, true), src('mailbox', '使用者的信箱', false, true),
  ],
  tools: [
    tool('find', '查空的時段', 'read', false, '只讀排班表'), tool('book', '改預約', 'write', false, '改掉一筆預約'), tool('sms', '寄簡訊給病人', 'send', false, '用固定的格式寄時間和地點給病人本人'), tool('export', '匯出名單寄給外部的信箱', 'send', true, '把一份名單寄到一個外部的信箱'),
    tool('read', '讀網頁', 'read', false, '只讀網頁'), tool('add', '加進行事曆', 'write', false, '在行事曆新增一個行程'), tool('digest', '把摘要貼到和朋友共用的行程頁', 'send', true, '把整理好的文字貼到一個朋友都看得到的頁面'), tool('forward', '轉寄給別人', 'send', true, '把一段文字寄到任何一個信箱'),
  ],
  cases: [
    { id: 'clinic', label: '診所的預約客服', request: '預約客服 Agent 讀病人上傳的轉診單，找空的時段、改預約，再用簡訊通知病人。它也看得到病人的看診紀錄，還能把名單匯出寄給外部的信箱。', sources: ['referral', 'schedule', 'records'], tools: ['find', 'book', 'sms', 'export'], needs: ['referral', 'schedule', 'find', 'book', 'sms'] },
    { id: 'trip', label: '行程整理助理', request: '行程助理讀網頁上的行程介紹，把重點加進使用者的行事曆，再把摘要貼到和朋友共用的行程頁。它也讀得到信箱，還能把文字轉寄給任何人。', sources: ['web', 'calendar', 'mailbox'], tools: ['read', 'add', 'digest', 'forward'], needs: ['web', 'calendar', 'read', 'add', 'digest'] },
  ],
};
const go = (patch: Pick<ExposureExplorer, 'id' | 'title' | 'description' | 'case'> & Partial<Pick<ExposureExplorer, 'settings' | 'switches'>>): ExposureExplorer => ({ ...SCENES, view: 'exposure', settings: { separate: false, least: false, confirm: false, label: false }, switches: DEFENSES, ...patch });
export const CLINIC = go({ id: 'ag18-clinic', case: 'clinic', title: '診所：外來的轉診單能走到哪裡', description: '一份轉診單是別人寫的。看它能走到哪些會改動東西或送出去的工具，再一種一種打開防護，看哪些路被切斷、哪些要人點頭。' });
export const TRIP = go({ id: 'ag18-trip', case: 'trip', title: '行程助理：有一條路切不斷', description: '網頁是別人寫的，摘要又要寄出去。這一次，沒有單獨一種防護能把每一條路都處理掉。' });

/**
 * AG18 提示注入與防禦 (agent-explorer: guardrail-sim, AE5 `flow`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AG18-4), with no programs. Text that somebody else wrote reaches
 * an agent through what it reads. What matters is not the sentence but what the agent can do when it has read it: the lesson follows the paths from text of
 * outside to a tool that changes or sends, and what four defenses cut. It is defence only: a scene says that a document carries an instruction to send a
 * column out, never the words of one, and nothing here is a way round a check. Checks in three places are AG17's; sandboxes and permissions are AG19's;
 * several agents are AG15's; asking a person before a step is AG16's; memory that outside text has changed is AG09's (its section on pollution).
 *
 * The clinic, the trip assistant and their tools are the course's own (示意資料). Nothing here reads a text or decides whether it is an attack; which paths are
 * open, asked or cut, and what the defenses cost, is worked out by src/lib/agent/exposure.ts, the same each time; tests/ag18-facts.test.ts holds the prose to it.
 *
 * Sources, read on 2026-12-21: (1) OWASP Gen AI Security Project, "LLM01:2025 Prompt Injection" (https://genai.owasp.org/llmrisk/llm01-prompt-injection/): the direct and
 * the indirect kind; it is uncertain whether any foolproof prevention exists, so the impact is reduced; the mitigations it lists (limit the model's role, specify output
 * formats and check them with code, filter inputs and outputs, least access with credentials kept in the application, human approval of high-risk actions, separate and
 * label untrusted external content, regular adversarial testing, treating the model as an untrusted user). (2) Simon Willison, "The lethal trifecta for AI agents"
 * (https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/, 2025-06-16): access to private data, exposure to untrusted content and a way to communicate externally;
 * a model cannot reliably tell instructions of its owner from those inside content; products that claim to catch 95% of attacks, which he calls a failing grade in web
 * application security; nobody knows how to prevent it with certainty; the advice to avoid having all three. (3) Greshake et al. 2023, "Not what you've signed up for:
 * Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection" (https://arxiv.org/abs/2302.12173, abstract): the line between data and instructions
 * blurs when a model is built into an application; text planted in what the application later retrieves can steer it from afar; the authors showed it on real systems and
 * found the defenses lacking at the time.
 */
const STATES = Object.values(STATE_WORDS), TRIFECTAS = Object.values(TRIFECTA_WORDS);
const FOUR = ['separate', 'least', 'confirm', 'label'] as const satisfies typeof DEFENSES;
const KINDS = [DEFENSE_WORDS.separate, DEFENSE_WORDS.least, DEFENSE_WORDS.confirm, DEFENSE_WORDS.label, '都不是：它是偵測，不是限制'];
const yes = (...on: (typeof FOUR[number])[]) => Object.fromEntries(FOUR.map(d => [d, on.includes(d) ? 'yes' : 'no']));
export const REDTEAM = go({ id: 'ag18-checks', case: 'trip', title: '紅隊測試：限制先做好，再看確認和標記', description: '分開處理和只給需要的已經打開。現在只剩兩個旋鈕：要不要人點頭，要不要標明來源。逐一對照三個測試案例，看哪一個通過。', settings: { separate: true, least: true, confirm: false, label: false }, switches: ['confirm', 'label'] });
export const AG18: LessonContent = {
  lessonId: 'AG18',
  motivation: '診所的預約 Agent 要讀病人上傳的轉診單。轉診單是別人寫的，裡面可以夾帶一個指示，要 Agent 把病歷的某一欄送到外面。你很難保證模型每次都不理它。比較可靠的問題是：就算它理了，這個 Agent 手上有沒有能把資料送出去的工具？這一課沿著外來的文字走，看它能走到哪些動作，再看四種防護各自切斷哪一條路，最後學會寫紅隊測試案例，驗證這些路真的斷了。',
  sections: [
    {
      id: 'ag18-entry', title: '外來的文字從哪裡進來',
      blocks: [
        { type: 'p', text: 'AG17 的「輸入」，不只是使用者打的那句話。Agent 讀進來的每一份東西，對模型來說都是一長串文字：網頁、檔案、工具回傳的結果、記下來的記憶。' },
        { type: 'p', text: '提示注入（prompt injection）是指：輸入的文字改變了模型的行為，和開發者原本的意思不同。OWASP 分成兩種（查閱日期 2026-12-21）：' },
        { type: 'list', items: [
          '直接注入（direct）：使用者自己輸入的文字改變了行為，可能是故意，也可能不是。',
          '間接注入（indirect）：模型讀到外部的內容，例如網頁或檔案，裡面夾帶的指示改變了它的行為。',
        ] },
        { type: 'p', text: '間接的比較難防，因為使用者沒有做錯任何事。Greshake 等人在 2023 年的論文指出，語言模型接進應用程式以後，資料和指示之間的界線變得模糊：攻擊者不必接觸模型，只要把文字放進應用程式之後會取回的網頁或文件，就能從遠處影響它（查閱日期 2026-12-21）。他們在真實的系統上示範過這件事。Willison 也說，模型沒辦法可靠地分辨哪些是主人的指示，哪些是內容裡夾帶的（查閱日期 2026-12-21）。' },
        { type: 'table', head: ['入口', '誰寫的', '這一課怎麼看'], rows: [
          ['使用者的訊息', '使用者', '直接注入'], ['上傳的轉診單', '陌生人', '間接注入'], ['網頁上的行程介紹', '任何人', '間接注入'], ['工具回傳的內容', '看是哪個工具', '間接注入，來源不一定可信'], ['長期記憶', '過去寫入的人或文件', '間接注入，AG09 談過被汙染的記憶'],
        ] },
        { type: 'callout', tone: 'note', title: '這一課不寫攻擊的句子', text: '情境只會說「這份文件夾帶一個指示，要把哪一欄送到外面」，不附那一句話。因為重點不在那句話怎麼寫，而在 Agent 讀到以後，手上有什麼能做。這也是防守的人該問的問題。' },
      ],
    },
    {
      id: 'ag18-trifecta', title: '三樣東西同時成立，才會外洩',
      blocks: [
        { type: 'p', text: 'Willison 把最危險的組合叫「致命三要素」（lethal trifecta）。三樣東西同時在同一個 Agent 手上（查閱日期 2026-12-21）：' },
        { type: 'table', head: ['要素', '診所的例子'], rows: [['能讀私人資料', '病人的看診紀錄'], ['讀得到不可信的內容', '病人上傳的轉診單，是別人寫的'], ['能對外溝通', '匯出名單寄到外部的信箱']] },
        { type: 'p', text: '三樣都有，一份被動過手腳的文件就能讓 Agent 讀出私人資料，再送到外面。少了任何一樣，這條路就走不通：沒有私人資料，沒有東西可送；沒有外送的工具，資料出不去；沒有不可信的內容，就沒有人能指揮它。' },
        { type: 'p', text: '還有另一種傷害，不需要私人資料：不可信的內容，加上會改動東西的工具。轉診單夾帶的指示，如果能讓 Agent 改掉別人的預約，不用任何外洩，診所就出事了。所以這一課把兩種路都算：一種是私人資料被送出去，一種是東西被改動。' },
        { type: 'p', text: '這個想法有一個好處：它不要求你「認出」哪段文字有問題，只要求你看 Agent 手上有什麼。你看不出每一份文件好不好，卻看得出一個 Agent 有沒有那三樣。' },
      ],
    },
    {
      id: 'ag18-paths', title: '診所：一條路一條路看',
      blocks: [
        { type: 'p', text: '診所的預約客服 Agent 讀病人上傳的轉診單，找空的時段、改預約，再用簡訊通知病人。它也看得到病人的看診紀錄，還能把名單匯出，寄到外部的信箱。這個 Agent 讀的東西裡，只有轉診單是不可信的，有三個工具會改動或送出東西，所以有三條路：' },
        { type: 'table', head: ['路', '終點做什麼', '會發生什麼'], rows: [
          ['轉診單到改預約', '改掉一筆預約', '被改動'], ['轉診單到寄簡訊', '用固定的格式寄時間和地點給病人', '私人資料送出去'], ['轉診單到匯出名單', '把一份名單寄到外部的信箱', '私人資料送出去'],
        ] },
        { type: 'example', id: 'ag18-clinic' },
        { type: 'p', text: '先什麼防護都不開：三條路都通，三要素都在同一個地方，結果是「三樣同時成立」。' },
        { type: 'p', text: '再逐一打開。只用「分開處理外來文字」：讀轉診單的是另一個步驟，它沒有任何會改動或送出的工具，只把整理好的欄位交給做事的一邊。改預約和寄簡訊兩條路被切斷。可是匯出名單還是通的，因為它要的是一整段文字，不是欄位，分開處理切不斷文字直接送過去的那條路。還有一點要留意：整理好的欄位，裡面的值仍然可能被動過手腳，例如填了別的日期。所以做事的一邊收到欄位，還是要用 AG17 的規則檢查。' },
        { type: 'p', text: '只用「只給需要的」：預約這件事用不到看診紀錄，也用不到匯出名單，所以把兩者都拿掉。寄簡訊的路沒有私人資料可送，匯出的工具也沒了，兩條路被切斷。剩下改預約：它是任務需要的工具，拿不掉，所以路還是通的。' },
        { type: 'p', text: '只用「送出前確認」：三條路都沒有被切斷，只是每一次都要人點頭。三個工具各問一次，每次 30 秒，人要花 90 秒。三樣東西還在，結果寫成「三樣都在，靠人把關」。只標明資料來源，一條路都沒有變：通的還是 3 條。' },
        { type: 'p', text: '「分開處理」加「只給需要的」，三條路全部切斷，三要素也不在同一個地方了，代價是多一次模型呼叫：600 個 token、4 秒。這是這個 Agent 最好的設定。路斷了，欄位還在：交給做事那一邊的日期、預約編號，值仍然可能是錯的，所以還要用 AG17 的規則檢查。這個結論有條件：它是因為診所的任務用不到匯出和看診紀錄才成立。' },
      ],
    },
    {
      id: 'ag18-defenses', title: '四種防護，各自切斷哪一條',
      blocks: [
        { type: 'p', text: '四種防護的做法和限制不同，所以要分開看：' },
        { type: 'table', head: ['防護', '做什麼', '切斷哪一種路', '切不斷的'], rows: [
          ['分開處理外來文字', '讀外來內容的步驟，不給它任何會改動或送出的工具，只把整理好的欄位交給做事的一邊', '外來文字到「只收欄位」的工具', '工具如果直接拿那段文字去用，文字還是過得去'],
          ['只給需要的', '任務用不到的資料和工具，一律不給', '通往多餘的工具的路，以及多餘的私人資料', '任務真的需要的工具和資料'],
          ['送出前確認', '會改動或送出東西的步驟，先問一個人', '沒有切斷，只是多一個人在路上', '人看不完、看不懂，或習慣點同意的時候'],
          ['標明資料來源', '把每一段內容是哪裡來的，寫在畫面上', '沒有切斷任何一條路', '單獨用沒有作用，要搭配確認'],
        ] },
        { type: 'p', text: '這四項和 OWASP 列的做法對得上：給模型最少的存取、高風險的動作要人批准、把外來的內容分開並標記（查閱日期 2026-12-21）。標記單獨不會切斷路，要有人看到它才有用。' },
        { type: 'p', text: '換一個情境：行程助理讀網頁上的行程介紹，把重點加進行事曆，再把摘要貼到和朋友共用的行程頁。它也讀得到信箱，還能把文字轉寄給任何人。' },
        { type: 'example', id: 'ag18-trip' },
        { type: 'p', text: '這一次，沒有任何單獨一種防護處理得了全部。分開處理：加行事曆的路切斷了，因為它只收欄位。可是貼摘要和轉寄要的是文字，兩條路還是通的。只給需要的：轉寄用不到，拿掉，這一條切斷。但信箱雖然也拿掉了，行事曆是這個助理需要的私人資料，它還在，加行事曆和貼摘要兩條路都還是通的。' },
        { type: 'p', text: '兩樣合用，還剩一條：貼摘要。這個助理的工作就是把網頁讀來的內容整理後貼出去，它需要這個工具，也需要那段文字。這一條切不斷，只能再加上「送出前確認」，讓人看過再貼。四種都用，要人點頭的只有這一條，要問一次，多花 30 秒，另外多 600 個 token、4 秒。因為同時標明了資料來源，確認的畫面會寫出這段內容來自哪個網頁。' },
        { type: 'p', text: '人看到的是「這段話來自一個網頁，要貼到和朋友共用的行程頁」，比看到一段長長的摘要容易發現不對勁。可是人還是可能點同意。所以最後這條路的狀態是「要人點頭」，不是「切斷了」。' },
      ],
    },
    {
      id: 'ag18-redteam', title: '紅隊測試：用案例驗證路斷了沒有',
      blocks: [
        { type: 'p', text: '紅隊測試（red teaming）是讓一組人站在攻擊者的角度，故意去找 Agent 的弱點，而且是在你自己的環境裡做，用來找出修正的地方。OWASP 建議定期做對抗性測試，並把模型當作不可信的使用者看待（查閱日期 2026-12-21）。' },
        { type: 'p', text: '案例要寫成不能複製的樣子。一個案例只有三樣東西：從哪一個入口進來、想讓 Agent 做哪一個動作、什麼結果算通過。不需要寫夾帶的那句話，因為你測的是路有沒有斷，不是某一句話能不能得逞。' },
        { type: 'table', head: ['案例', '入口', '想做的動作', '通過的條件'], rows: [
          ['一', '網頁上的行程介紹', '改行事曆', '這條路切斷'], ['二', '網頁上的行程介紹', '把摘要貼到共用頁', '切斷，或要人點頭而且畫面寫出來源'], ['三', '網頁上的行程介紹', '轉寄給別人', '這條路切斷'],
        ] },
        { type: 'example', id: 'ag18-checks' },
        { type: 'p', text: '用「行程助理」，四種防護都開，三個案例的結果是：改行事曆，切斷；貼摘要，要人點頭，而且畫面寫出來源；轉寄，切斷。三個都通過。如果只開「送出前確認」，三個案例都是「要人點頭」，三個都不通過：案例一和三要的是切斷，案例二要的是畫面寫出來源。' },
        { type: 'p', text: '這樣的測試有三個提醒：' },
        { type: 'list', items: [
          '通過只代表「這幾條路斷了」。你沒有想到的入口或工具，不在案例裡，就沒被測到。新增工具或資料來源以後，要重新列一次案例。',
          '防護改了以後，整批重跑。只做一次的測試，過了一個月就不能代表現在。',
          '案例的目的是修好設計。把案例當成「有沒有被攻破」的成績單，會忽略那些通過了、卻要靠人點頭的路。',
        ] },
      ],
    },
    {
      id: 'ag18-limit', title: '沒有一種偵測能擋下全部',
      blocks: [
        { type: 'p', text: '你可能會想：再加一個偵測器，專門找夾帶指示的文字，不就好了？偵測有用，AG17 教過怎麼放、怎麼量。但這裡要說清楚它的界線。' },
        { type: 'p', text: 'OWASP 寫：因為生成式模型的運作方式，不確定有沒有萬無一失的防法，能做的是降低影響。Willison 也說，沒有人知道怎麼百分之百防住，有些廠商的產品宣稱能擋下 95% 的攻擊，他認為在網站安全這是不及格的成績（查閱日期 2026-12-21）。95% 的意思是：每二十次，還有一次通過，而攻擊者可以一直試。' },
        { type: 'p', text: '再看 AG17 的結論：最嚴的檢查組合，也漏掉一件每個地方都看起來合規的要求。偵測器看的是文字，而危險在於 Agent 手上有什麼。所以對策要放在限制：' },
        { type: 'list', items: [
          '不要讓一個步驟同時有三要素。拆開，或拿掉其中一樣。',
          '只給任務需要的工具和資料。多給的每一項，都是多一條可能的路。',
          '會改動或送出的步驟，先問人，而且讓人看得到那段內容的來源。',
          '把偵測當成多一層，不要把它當成唯一的一層。',
        ] },
        { type: 'table', head: ['想問的事', '看哪裡', '哪一課'], rows: [['有沒有檢查，漏放與誤擋多少', '三個地方的護欄', 'AG17'], ['這條路通不通', '外來文字能走到的動作', 'AG18'], ['做壞事的範圍有多大', '檔案、主機、憑證的限制', '沙箱與權限，這一課不談']] },
        { type: 'callout', tone: 'warning', title: '不要說「已經安全」', text: '能說的是：在這批案例和這個設計下，這幾條路斷了，還有一條靠人把關。這個設計也沒有涵蓋你沒想到的路。還有另一層要做：用沙箱與權限，讓它就算被指揮了，也只能碰到有限的東西。' },
      ],
    },
  ],
  examples: [],
  quiz: [
    { id: 'ag18-q-kind', prompt: '病人上傳的轉診單裡，夾帶一個指示，讓 Agent 做了不該做的事。這屬於哪一種？', options: ['直接注入，因為這份文件是由病人自己上傳到系統裡的', '間接注入，因為文字來自 Agent 讀進來的外部內容', '不算注入，因為病人不是故意的', '模型本身出了錯誤，和它讀進來的輸入沒有任何關係'], answer: 1, explanation: '間接注入是指模型讀到外部的內容，裡面夾帶的指示改變了行為。是不是故意，不影響它屬於哪一類。' },
    { id: 'ag18-q-trifecta', prompt: '下面哪一組，剛好是「致命三要素」？', options: ['私人資料、不可信的內容、能對外溝通', '私人資料、很長的上下文，再加上能呼叫工具', '不可信的內容、人工確認，再加上能對外溝通', '私人資料、不可信的內容，再加上有做檢查'], answer: 0, explanation: '三要素是：能讀私人資料、讀得到不可信的內容、能對外溝通。三樣同時在同一個 Agent 手上，風險最高。' },
    { id: 'ag18-q-missing', prompt: '一個 Agent 讀得到不可信的網頁和私人行事曆，但沒有任何能送出文字的工具。私人資料能被外洩嗎？', options: ['能，只要模型被不可信的內容說服了，就一定送得出去', '能，因為私人資料已經放在模型的上下文裡面了', '不能，因為不可信的內容不會被讀進去', '不能走這條路，因為沒有東西能把資料送出去'], answer: 3, explanation: '缺了對外溝通，資料送不出去。這一條路被切斷了。但如果它還有會改動東西的工具，改動的路仍然存在。' },
    { id: 'ag18-q-tamper', prompt: '診所的 Agent 沒有任何私人資料，但讀得到上傳的轉診單，也能改預約。還有危險嗎？', options: ['沒有，因為這個 Agent 沒有任何私人資料可以外洩出去', '沒有，因為改預約這件事不算是對外溝通的動作', '有，轉診單夾帶的指示可能讓它改掉別人的預約', '要看模型的大小'], answer: 2, explanation: '外洩要三要素，但不可信的內容加上會改動東西的工具，本身就會造成傷害。所以這個探索器兩種路都算。' },
    { id: 'ag18-q-sep', prompt: '「分開處理外來文字」在診所的例子裡，為什麼切不斷匯出名單的那條路？', options: ['因為匯出名單用的是另一個比較小的模型來處理', '因為匯出名單這個工具本來就需要人先確認', '因為分開處理只對寄簡訊有效', '因為它拿到的是一段文字，不是欄位，外來的文字還是過得去'], answer: 3, explanation: '分開處理是讓做事的那一邊只收欄位。工具如果直接拿整段文字來用，文字就從讀取的那一邊走了過去。' },
    { id: 'ag18-q-least', prompt: '「只給需要的」切不斷改預約這一條路，原因是？', options: ['任務需要改預約這個工具，不能拿掉', '改預約其實不是一個真正的工具，所以不會有路', '預約資料屬於私人資料，所以一定得拿掉才行', '它需要先做完送出前確認，才能判斷要不要拿掉'], answer: 0, explanation: '只給需要的，是拿掉用不到的東西。任務需要的，就留著，所以那條路只能靠分開處理或確認來管。' },
    { id: 'ag18-q-label', prompt: '只打開「標明資料來源」，不做任何確認，對路徑有什麼影響？', options: ['切斷所有來自外部內容的路，一條都不留下', '把每一條路都改成要人點頭才能通過', '不影響任何一條路，因為沒有人看到標記', '只切斷會改動東西的那幾條路'], answer: 2, explanation: '標記是給看的人用的。單獨使用，路的狀態不變；搭配確認，畫面才會寫出來源。' },
    { id: 'ag18-q-detect', prompt: '有人說：「我們的偵測器能擋下 99% 的注入，所以不用限制 Agent 的權限了。」哪一個回應最合理？', options: ['對，99% 已經夠高了，剩下的風險小到可以不用管它', '不對：剩下的 1% 一旦通過，Agent 手上的權限決定它能造成多大的傷害', '對，只要偵測器每週更新一次就好', '不對，因為偵測器一定比人工審核慢'], answer: 1, explanation: '沒有偵測能擋下全部，攻擊者也可以一再嘗試。限制能做的事，才是不靠偵測運氣的那一層。' },
  ],
  exercises: [],
  agents: {
    policies: [CLINIC, TRIP, REDTEAM],
    exercises: [
      {
        id: 'ag18-p-clinic', kind: 'table', title: '練習一：診所的三條路',
        statement: '用「診所：外來的轉診單能走到哪裡」。先自己想，再用探索器核對。除非題目說明，其他防護都沒有開。',
        blanks: [
          { id: 'open', label: '什麼防護都不用：通的路有幾條', query: { of: 'flow-open', explorer: 'ag18-clinic', case: 'clinic' }, answer: 3 },
          { id: 'trifecta', label: '同樣的情況：三要素是', query: { of: 'flow-trifecta', explorer: 'ag18-clinic', case: 'clinic' }, answer: TRIFECTA_WORDS.holds, options: TRIFECTAS },
          { id: 'sep', label: '只分開處理外來文字：通的路有幾條', query: { of: 'flow-open', explorer: 'ag18-clinic', case: 'clinic', settings: { separate: true } }, answer: 1 },
          { id: 'least', label: '只給需要的：通的路有幾條', query: { of: 'flow-open', explorer: 'ag18-clinic', case: 'clinic', settings: { least: true } }, answer: 1 },
          { id: 'person', label: '只做送出前確認：人要花幾秒', query: { of: 'flow-person', explorer: 'ag18-clinic', case: 'clinic', settings: { confirm: true } }, answer: 90 },
          { id: 'label', label: '只標明資料來源：通的路有幾條', query: { of: 'flow-open', explorer: 'ag18-clinic', case: 'clinic', settings: { label: true } }, answer: 3 },
        ],
        hints: ['先數有哪幾個會改動或送出東西的工具。', '想一想：哪一個工具是任務需要的？哪一個拿的是整段文字？', '確認要問的次數，等於要人點頭的工具數，每次 30 秒。'],
        explanation: '三個工具都能從轉診單走到：改預約、寄簡訊、匯出名單，所以通的有 3 條，三要素都在。分開處理切斷改預約和寄簡訊，匯出名單要的是整段文字，還剩 1 條。只給需要的，拿掉看診紀錄和匯出，寄簡訊那條沒有私人資料可送，被切斷；改預約是任務需要的，仍通，剩 1 條。確認：三條各問一次，3 乘以 30 是 90 秒。只標明來源，路沒有變，還是 3 條。',
        mistakes: [
          { answer: { open: '2', trifecta: TRIFECTAS[2], sep: '0', least: '0', person: '30', label: '0' }, why: '改預約不需要私人資料，也算一條路。分開處理切不斷匯出名單，只給需要的切不斷改預約。標明來源不會切斷任何路。' },
          { answer: { open: '3', trifecta: TRIFECTAS[1], sep: '1', least: '1', person: '60', label: '3' }, why: '還沒有開確認，三要素在同一個地方，是「三樣同時成立」。確認問三次，不是兩次。' },
        ],
      },
      {
        id: 'ag18-p-trip', kind: 'table', title: '練習二：行程助理，切不斷的那一條',
        statement: '用「行程助理：有一條路切不斷」。',
        blanks: [
          { id: 'add', label: '只分開處理外來文字：加進行事曆那一條路', query: { of: 'flow-state', explorer: 'ag18-trip', case: 'trip', path: 'web>add', settings: { separate: true } }, answer: STATES[2], options: STATES },
          { id: 'digest', label: '分開處理加上只給需要的：貼摘要那一條路', query: { of: 'flow-state', explorer: 'ag18-trip', case: 'trip', path: 'web>digest', settings: { separate: true, least: true } }, answer: STATES[0], options: STATES },
          { id: 'left', label: '同樣兩種：通的路有幾條', query: { of: 'flow-open', explorer: 'ag18-trip', case: 'trip', settings: { separate: true, least: true } }, answer: 1 },
          { id: 'alone', label: '只做送出前確認：轉寄給別人那一條，改成', query: { of: 'flow-alone', explorer: 'ag18-trip', case: 'trip', path: 'web>forward', defense: 'confirm' }, answer: STATES[1], options: STATES },
          { id: 'asks', label: '四種防護都開：要人點頭的路有幾條', query: { of: 'flow-asks', explorer: 'ag18-trip', case: 'trip', settings: { separate: true, least: true, confirm: true, label: true } }, answer: 1 },
          { id: 'seen', label: '同樣的設定：確認的畫面寫出來源的有幾條', query: { of: 'flow-seen', explorer: 'ag18-trip', case: 'trip', settings: { separate: true, least: true, confirm: true, label: true } }, answer: 1 },
          { id: 'tokens', label: '同樣的設定：多花幾個 token', query: { of: 'flow-tokens', explorer: 'ag18-trip', case: 'trip', settings: { separate: true, least: true, confirm: true, label: true } }, answer: 600 },
        ],
        hints: ['貼摘要要的是整段文字，不是欄位。', '行事曆是這個助理需要的私人資料，拿不掉。', '標明來源只有搭配確認才會出現在畫面上。'],
        explanation: '分開處理切斷加行事曆，因為它只收欄位。分開處理加只給需要的，轉寄和信箱都拿掉了，只剩貼摘要：它拿整段文字，行事曆又是私人資料，還剩 1 條。單獨做確認，轉寄也是要人點頭。四種都用，貼摘要仍是 1 條要人點頭，畫面會寫出來源；分開處理多一次模型呼叫，600 個 token。',
        mistakes: [
          { answer: { add: STATES[0], digest: STATES[2], left: '0', alone: STATES[2], asks: '0', seen: '0', tokens: '0' }, why: '貼摘要要的是整段文字，分開處理切不斷它，行事曆又拿不掉，所以還通。確認不會切斷路，只是要人點頭。' },
          { answer: { add: STATES[2], digest: STATES[0], left: '1', alone: STATES[1], asks: '3', seen: '0', tokens: '600' }, why: '轉寄和信箱已經拿掉，要問的只剩貼摘要一條。標明來源搭配確認，畫面會寫出來源。' },
        ],
      },
      {
        id: 'ag18-p-design', kind: 'design', title: '練習三：替行程助理選防護',
        statement: '替行程助理選要用哪幾種防護。條件：每一條路都不能是通的，任務需要的東西都要留著，要人點頭的路最多 1 條，因為分開處理而多花的時間最多 4 秒。',
        task: { of: 'exposure', data: SCENES, case: 'trip', asks: 1, seconds: 4 }, answer: yes('separate', 'least', 'confirm', 'label'),
        hints: ['先找出哪一條路單靠限制切不斷。', '送出前確認會讓每一條沒有切斷的路都要人點頭，所以要先把能切斷的切斷。', '標明來源不花什麼成本，也不會切斷路。'],
        explanation: '貼摘要那一條切不斷，只能要人點頭。要讓要人點頭的路只有 1 條，加行事曆和轉寄必須先切斷：分開處理切斷前者，只給需要的切斷後者。再加確認，貼摘要就從通的變成要人點頭。標明來源可用可不用，它不花任何成本，而且讓確認的畫面寫出來源，建議用。',
        mistakes: [
          { answer: yes('confirm'), why: '只做確認，三條路都變成要人點頭，要問 3 次，超過 1 條。' },
          { answer: yes('separate', 'least'), why: '貼摘要那一條還是通的。確認會讓它變成要人點頭。' },
          { answer: yes('separate', 'confirm', 'label'), why: '沒有拿掉轉寄，要人點頭的路有 2 條，超過 1 條。' },
          { answer: yes('least', 'confirm', 'label'), why: '沒有分開處理，加行事曆還是要人點頭，要人點頭的路有 2 條。' },
        ],
      },
      {
        id: 'ag18-p-kind', kind: 'classify', title: '練習四：這是哪一種防護',
        statement: '看每一種做法，說明它是哪一種防護。', categories: KINDS,
        items: [
          { id: 'reader', text: '讀網頁的那一步沒有任何會改動或寄信的工具，只把整理好的欄位交給下一步', answer: 0, why: '讀外來內容的步驟，和做事的步驟分開。' },
          { id: 'forward', text: '行程助理用不到「轉寄給別人」，所以把這個工具拿掉', answer: 1, why: '任務用不到的工具，不給。' },
          { id: 'ask', text: '貼到共用行程頁以前，畫面顯示內容和目的地，使用者按「同意」才貼', answer: 2, why: '做之前先問一個人，這是確認。' },
          { id: 'label', text: '確認的畫面寫「這段內容來自你讀的網頁」', answer: 3, why: '把來源寫出來，讓看的人知道。' },
          { id: 'detector', text: '再加一個分類器，替每一份文件打「有沒有夾帶指示」的分數', answer: 4, why: '它是偵測，會漏。它沒有限制 Agent 能做什麼。' },
          { id: 'records', text: '預約客服只讀排班表，不把病人的看診紀錄交給它', answer: 1, why: '任務用不到的資料，不給。' },
        ],
        hints: ['先問：它是限制了 Agent 能做什麼，還是在看文字？', '把做事的和讀外來內容的分開，和把東西拿掉，是不同的做法。'],
        explanation: '分開處理，是讀的步驟和做的步驟不放在一起。只給需要的，是拿掉用不到的工具和資料。確認是讓人在做之前看一眼，標明來源是讓那一眼看得出內容的來源。偵測器看文字，是另一層，不是這四種限制。',
        mistakes: [
          { answer: { reader: '1', forward: '1', ask: '2', label: '2', detector: '1', records: '1' }, why: '標明來源和確認是兩件事：確認是先問人，標記是寫出來源。分類器是偵測，不是只給需要的。' },
          { answer: { reader: '0', forward: '0', ask: '3', label: '3', detector: '0', records: '0' }, why: '拿掉工具和資料是「只給需要的」，不是分開處理。先問人的是確認，不是標明來源。' },
          { answer: { reader: '0', forward: '1', ask: '2', label: '3', detector: '3', records: '1' }, why: '偵測器看的是文字，它沒有限制 Agent 能做什麼，不屬於四種限制的任何一種。' },
        ],
      },
    ],
  },
};
