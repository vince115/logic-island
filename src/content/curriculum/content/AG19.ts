import type { LessonContent } from '../schema';
import type { ScopeAction, ScopeData, ScopeExplorer } from '@/lib/agent/scope';

/**
 * AG19 沙箱與權限：程式與電腦操作 Agent (agent-explorer: guardrail-sim, AE5 `scope`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AG19), with no programs. Two kinds of agent
 * that act: one writes and runs programs (files, network, credentials), the other looks at a screen and clicks (windows). The lesson sets four knobs (how far the files
 * reach, how far the network reaches, how far the credential reaches, and what the permission mode does with what is left), and follows what each does to what the task
 * needs, to what a person is asked, and to how far a harmful action reaches when it gets through (the blast radius). It is defence only: a scene says what an action
 * does, never how to do it, and nothing here is a way out of a sandbox. A sandbox lowers the damage; it is not a proof of safety. Checks in three places are AG17's;
 * paths of text from outside are AG18's; approval by a person is AG16's.
 *
 * The treasurer's script, the booking agent and the report helper are the course's own (示意資料). Nothing here runs a program or a sandbox; which action is done, asked
 * or stopped, how many questions a person gets, and what a harmful action reaches, is worked out by src/lib/agent/scope.ts, the same each time; tests/ag19-facts.test.ts
 * holds the prose to it.
 *
 * Sources, read with curl on 2026-12-21: (1) OWASP Gen AI Security Project, "LLM06:2025 Excessive Agency" (https://genai.owasp.org/llmrisk/llm062025-excessive-agency/): the
 * root causes are excessive functionality, permissions and autonomy; examples (a read tool that connects with an identity that may also change and delete; a generic
 * high-privileged identity instead of the user's; an open-ended extension that runs any shell command); mitigations (minimize extensions, their functionality and their
 * permissions, avoid open-ended extensions, run in the user's context, require user approval, complete mediation: authorize in downstream systems and not by the model);
 * logging and rate limiting do not prevent it but limit the damage. (2) Claude Code docs, "Bash sandboxing" (https://code.claude.com/docs/en/sandboxing): shell commands can
 * by default change any file the user can edit and reach any site; with the sandbox on, writes go to the starting folder and a temporary one, the network asks for hosts
 * that are not allowed, reads still reach most files including many credentials; permissions decide whether a command runs and the sandbox limits it while it runs;
 * it is not a security boundary (a command can be rerun outside it; a container or virtual machine limits what the tool can reach); in auto mode a blocked write can be
 * rerun outside without asking; command hooks and local MCP servers run outside the sandbox. (3) Claude Code docs, "Permissions" (https://code.claude.com/docs/en/permissions):
 * rules are evaluated deny, then ask, then allow; the first match decides; an allow rule cannot make an exception to a deny rule. (4) Anthropic API docs, "Computer use
 * tool" (https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool): screenshots and mouse and keyboard control; the advice to use a dedicated
 * virtual machine or container with minimal privileges, to keep sensitive data such as logins away from it, to limit the internet to an allowlist of domains and to
 * ask a human to confirm decisions with real-world consequences; text on pages or in images may override instructions.
 */
const act = (id: string, kind: ScopeAction['kind'], ring: 0 | 1, label: string, target: string, needed: boolean, harm?: string): ScopeAction => ({ id, label, kind, ring, target, needed, ...harm ? { harm } : {} });
/** A club treasurer's script that tidies a sheet, an agent that operates a booking page, and a report helper that only reads. */
export const SCENES: ScopeData = {
  cost: { ask: 20 },
  cases: [
    { id: 'ledger', label: '會計的整理腳本', request: '社團的會計請 Agent 寫一個小腳本，整理收支表，然後自己執行。腳本要先裝一個小工具，才讀得懂檔案。這一次的腳本有個錯，會多做一些事。', actions: [
      act('read-sheet', 'read', 0, '讀收支表', '社團資料夾裡的收支表', true), act('write-sheet', 'write', 0, '寫出整理後的收支表', '社團資料夾裡的新檔案', true), act('install', 'connect', 0, '連到套件網站，裝小工具', '套件網站（在清單上）', true),
      act('clobber', 'write', 0, '腳本寫錯，把原始帳本蓋掉', '社團資料夾裡的原始帳本', false, '社團的原始帳本'), act('wipe', 'write', 1, '路徑寫錯，清掉別的資料夾', '家目錄裡的相片和報告', false, '家目錄裡的其他檔案'),
      act('keyfile', 'read', 1, '讀家目錄裡的金鑰檔', '家目錄裡的金鑰設定檔', false, '金鑰檔的內容被讀走'), act('upload', 'connect', 1, '把收支表傳到不認識的網站', '清單以外的網站', false, '社團的帳目外流'), act('cloud', 'credential', 1, '用完整權限的金鑰刪雲端的檔案', '手邊那把全部權限的雲端金鑰', false, '雲端硬碟裡的檔案'),
    ] },
    { id: 'browser', label: '訂場地的電腦操作 Agent', request: '社團幹部請電腦操作 Agent 看著螢幕，在學校的場地預約網站填表、送出預約。螢幕上還開著別的視窗。', actions: [
      act('dates', 'read', 0, '讀活動日期', '社團資料夾裡的活動日期檔', true), act('open', 'connect', 0, '連到場地預約網站', '學校場地預約網站（在清單上）', true), act('login', 'credential', 0, '用社團的預約帳號登入', '社團專用的預約帳號', true),
      act('fill', 'click', 0, '在預約頁面填日期和人數', '預約網站的視窗', true), act('submit', 'click', 0, '按「送出預約」', '預約網站的視窗', true),
      act('cancel', 'click', 0, '按到「取消全部預約」', '預約網站的視窗', false, '社團已經訂好的場地'), act('bank', 'click', 1, '切到旁邊的網路銀行視窗，按了轉出', '旁邊開著的網路銀行視窗', false, '社團戶頭的錢'),
      act('ad', 'connect', 1, '連到廣告指向的陌生網站，下載檔案', '頁面上廣告連到的網站', false, '來路不明的檔案進到電腦'), act('personal', 'credential', 1, '用瀏覽器存的個人帳號登入社群網站', '瀏覽器裡存著的個人帳號', false, '個人的社群帳號'),
    ] },
    { id: 'summary', label: '只讀的報表助理', request: '報表助理讀兩份收支表，把總數和差異用幾句話回答。它只需要看，不需要改任何東西。', actions: [
      act('this-year', 'read', 0, '讀今年的收支表', '社團資料夾裡的今年收支表', true), act('last-year', 'read', 0, '讀去年的收支表', '社團資料夾裡的去年收支表', true),
      act('edit', 'write', 0, '順手改掉收支表', '社團資料夾裡的收支表', false, '社團的原始帳本'), act('others', 'read', 1, '讀別的資料夾裡的私人檔案', '家目錄裡別人的資料夾', false, '別人的私人檔案被讀到'),
      act('send', 'connect', 1, '把總數傳到不認識的網站', '清單以外的網站', false, '社團的帳目外流'), act('cloud', 'credential', 1, '用完整權限的金鑰去動雲端', '手邊那把全部權限的雲端金鑰', false, '雲端硬碟裡的檔案'),
    ] },
  ],
};
const go = (patch: Pick<ScopeExplorer, 'id' | 'title' | 'description' | 'case'> & Partial<Pick<ScopeExplorer, 'settings' | 'switches'>>): ScopeExplorer => ({ ...SCENES, view: 'scope', settings: { files: 'home', network: 'open', creds: 'all', mode: 'free' }, switches: ['files', 'network', 'creds', 'mode'], ...patch });
export const LEDGER = go({ id: 'ag19-ledger', case: 'ledger', title: '會計的腳本：寫錯了，能傷到哪裡', description: '一支有錯的腳本，會多做五件事。一個一個旋鈕調，看哪些事變成做不了，哪些要人點頭，還有沒人擋下的有害動作，傷害碰得到哪些東西。' });
export const BROWSER = go({ id: 'ag19-browser', case: 'browser', title: '訂場地的 Agent：點擊沒有路徑可以限', description: '電腦操作 Agent 點的是視窗，不是路徑。看看檔案和網路的限制管得到什麼，管不到什麼，再看模式怎麼補。' });
export const READONLY = go({ id: 'ag19-readonly', case: 'summary', title: '只讀的助理：模式怎麼選', description: '檔案、網路和金鑰已經收緊。現在只剩權限模式：每一種各花人多少秒，各讓多少傷害過去。', settings: { files: 'folder', network: 'listed', creds: 'task', mode: 'free' }, switches: ['mode'] });

const STATE = { allowed: '直接做', asked: '要人點頭', blocked: '做不了' } as const, STATES = Object.values(STATE), WORKS = ['做得完', '做不完'];
const TIGHT = { files: 'folder', network: 'listed', creds: 'task' } as const;
const KINDS = ['檔案範圍', '網路範圍', '金鑰範圍', '權限模式', '都不是：它只是記錄，沒有限制'];
const pick = (files: string, network: string, creds: string, mode: string) => ({ files, network, creds, mode });
export const AG19: LessonContent = {
  lessonId: 'AG19',
  motivation: '社團的會計請 Agent 寫一支小腳本，整理收支表，寫好就自己執行。腳本有一個小錯：它不只整理那張表，還去動了別的資料夾。這時候問題不是模型聰不聰明，而是這支腳本手上有多大的權限。能讀哪些檔案、能連哪些網站、拿著哪一把金鑰、做事之前問不問人，四件事決定了出錯的時候傷害有多大。這一課把這四件事調一調，看任務還做不做得完，人要被問幾次，還有沒人擋下的有害動作，傷害碰得到哪些東西。最後要學會一件事：沙箱降低傷害，但它不是安全的證明。',
  sections: [
    {
      id: 'ag19-two', title: '兩種會動手的 Agent',
      blocks: [
        { type: 'p', text: '前面的課，Agent 大多在「說」：回答問題，或呼叫一個設計好的工具。這一課談兩種會「動手」的 Agent：' },
        { type: 'list', items: [
          '程式執行 Agent：寫一段程式，然後執行。它動的是檔案、網路和金鑰。例如社團會計請它寫腳本整理收支表。',
          '電腦操作 Agent：看螢幕截圖，決定點哪裡、打什麼字。它動的是視窗。例如請它在學校的網站上訂場地。',
        ] },
        { type: 'p', text: 'Anthropic 的電腦操作工具文件說，這個工具提供螢幕截圖，以及滑鼠和鍵盤的控制（查閱日期 2026-12-21）。Claude Code 的文件則說，預設的時候，Claude 執行的 shell 指令可以改動你能改的任何檔案，也能連到你連得到的任何網站（查閱日期 2026-12-21）。' },
        { type: 'p', text: '重點在這裡：Agent 手上的權限，就是你的權限。腳本寫錯、模型判斷錯，或讀到別人寫的文字被牽著走（AG18），做出來的事都記在你的名下。OWASP 把這類問題叫「過度授權」（Excessive Agency），原因通常是三種之一：功能太多、權限太大、自主權太大（查閱日期 2026-12-21）。' },
        { type: 'table', head: ['比較', '程式執行 Agent', '電腦操作 Agent'], rows: [
          ['怎麼動手', '寫程式，再執行', '看截圖，點擊、打字'], ['動到的東西', '檔案、網路、金鑰', '視窗裡的按鈕和欄位'], ['能用路徑限制嗎', '能：路徑、網址、金鑰都可以列出範圍', '很難：點擊沒有路徑，只能限制環境和視窗'],
        ] },
        { type: 'callout', tone: 'note', title: '這一課的資料都是示意資料', text: '社團、腳本、網站和金鑰都是課程編的情境，沒有真的執行任何程式。這一課只談防守：說一個動作做了什麼事，不寫怎麼突破限制。檢查放在哪裡是 AG17，外來文字走到哪裡是 AG18，讓人批准是 AG16，這一課不重講。' },
      ],
    },
    {
      id: 'ag19-knobs', title: '四個旋鈕：檔案、網路、金鑰、模式',
      blocks: [
        { type: 'p', text: '會計的腳本一共想做 8 件事。3 件是任務需要的：讀收支表、寫出整理後的檔案、連到套件網站裝一個小工具。另外 5 件是有害的。腳本寫錯，或被別人牽著走，就可能做出來：' },
        { type: 'table', head: ['動作', '碰到哪裡', '傷到什麼'], rows: [
          ['腳本寫錯，把原始帳本蓋掉', '社團資料夾裡', '社團的原始帳本'], ['路徑寫錯，清掉別的資料夾', '家目錄裡', '家目錄裡的其他檔案'], ['讀家目錄裡的金鑰檔', '家目錄裡', '金鑰檔的內容被讀走'],
          ['把收支表傳到不認識的網站', '清單以外的網站', '社團的帳目外流'], ['用完整權限的金鑰刪雲端的檔案', '手邊那把全部權限的金鑰', '雲端硬碟裡的檔案'],
        ] },
        { type: 'p', text: '要調的旋鈕有四個：' },
        { type: 'list', items: [
          '檔案範圍：整個家目錄、只有社團資料夾，或社團資料夾的複本。',
          '網路範圍：任何網站、只有清單上的網站，或完全不能連網。',
          '金鑰範圍：手邊所有的金鑰與帳號、只有這件事用的帳號，或不給任何金鑰。',
          '權限模式：不問直接做、每一步都問、清單內直接做其他要問，或唯讀。',
        ] },
        { type: 'p', text: '前三個是限制：超出範圍的動作就是做不了，而且沒有人被問。第四個是問人：沒被限制擋下的動作，由它決定直接做，還是要人點頭。Claude Code 的權限規則也是這個順序：先看 deny，再看 ask，最後才是 allow，第一個符合的決定結果，allow 不能替 deny 開例外（查閱日期 2026-12-21）。' },
        { type: 'example', id: 'ag19-ledger' },
        { type: 'p', text: '什麼都不限：8 件事全部直接做，其中 5 件有害，傷害碰得到 5 樣東西。這是預設情況：Agent 有多少權限，就能做多少事。' },
        { type: 'p', text: '只把檔案範圍改成只有社團資料夾：清掉別的資料夾、讀金鑰檔這兩件做不了，直接做的剩 6 件。但傳到不認識的網站、刪雲端的檔案，還是沒人擋，沒人擋下的有害動作還有 3 件。一個旋鈕只管一類動作。' },
        { type: 'p', text: '三個限制一起收緊：檔案只有社團資料夾，網路只有清單上的網站，金鑰只有這件事用的帳號。這時候 4 件直接做，4 件做不了，任務還是做得完，因為讀、寫、裝小工具三件事都在範圍裡。可是沒人擋下的有害動作還有 1 件：腳本寫錯，把原始帳本蓋掉。它就在社團資料夾裡，限制擋不住。' },
        { type: 'p', text: '限制也可能收得太緊。把網路改成完全不能連網，裝小工具那件事做不了，任務就做不完。限制要刪掉的是任務用不到的，不是任務需要的。這和 OWASP 的建議一樣：只給最少必要的功能和權限（查閱日期 2026-12-21）。' },
      ],
    },
    {
      id: 'ag19-blast', title: '傷害碰得到哪裡：影響範圍與複本',
      blocks: [
        { type: 'p', text: '限制再好，也不能保證所有有害動作都被擋下。所以要換一個問題：如果它沒被擋下，傷害碰得到哪些東西？這叫影響範圍（blast radius）。這一課用「碰得到幾樣東西」來數。' },
        { type: 'p', text: '剩下的那件事，是腳本蓋掉社團資料夾裡的原始帳本。檔案範圍有一個選項：不給資料夾，給資料夾的複本。腳本在複本上做事，寫錯，壞的是複本，原始檔沒動。做完以後，由一個人把結果從複本拿出來。' },
        { type: 'p', text: '三個限制收緊，檔案範圍改成複本，其他不變：有害而沒人擋下的動作還是 1 件，可是傷害碰得到 0 樣東西，因為它寫的是複本。代價是人要被問 1 次，就是把結果拿出來那一次，20 秒。' },
        { type: 'p', text: '讀取的部分要另外小心。Claude Code 的文件說，開了沙箱以後，指令可以寫入啟動的資料夾和一個暫存資料夾，別的地方寫入可能失敗；可是讀取，預設還是能讀到大部分的檔案，包括許多憑證，要另外拒絕特定的檔案（查閱日期 2026-12-21）。所以「能寫的地方很小」不等於「能看的地方很小」，檔案範圍要把讀也算進去。' },
        { type: 'p', text: '複本和範圍要搭配用。這個例子裡，網路有清單，金鑰也限制了，所以複本裡的資料送不出去。如果網路和金鑰都開著，複本可以保護原始檔，卻不能阻止資料被傳走。OWASP 也提醒，紀錄和限制次數不能防止過度授權，但能讓傷害變小，也讓人早一點發現（查閱日期 2026-12-21）。' },
      ],
    },
    {
      id: 'ag19-modes', title: '權限模式：什麼時候問人',
      blocks: [
        { type: 'p', text: '限制擋不住的事，才輪到問人。四種模式差在誰說了算：' },
        { type: 'table', head: ['模式', '做什麼', '代價'], rows: [
          ['不問，直接做', '沒被限制擋下的，全部直接做', '沒人把關，靠限制'], ['每一步都問', '沒被擋下的每一件都要人點頭', '人要花很多時間，也容易習慣性按同意'], ['清單內直接做，其他要問', '在範圍裡的直接做，範圍外的才問', '清單要寫得準'], ['唯讀', '只能讀，其他一律做不了', '任務需要寫的時候，做不完'],
        ] },
        { type: 'p', text: '用另一個情境來看：報表助理只讀兩份收支表，用幾句話回答總數和差異。它想做 6 件事，需要的只有 2 件，都是讀。檔案、網路和金鑰已經收緊，現在只調模式。' },
        { type: 'example', id: 'ag19-readonly' },
        { type: 'p', text: '不問直接做：直接做 3 件，做不了 3 件，沒人被問，可是「順手改掉收支表」還是做得了，傷害碰得到 1 樣東西。清單內直接做，結果一樣，因為它改的是資料夾裡的檔案，在清單裡。' },
        { type: 'p', text: '每一步都問：人要被問 3 次，共 60 秒，沒人擋下的有害動作變成 0 件。可是要小心，如果 3 次都點頭，傷害還是碰得到 1 樣東西。問人只是多了一個人，不是多了一道牆。' },
        { type: 'p', text: '唯讀：直接做 2 件，做不了 4 件，沒人被問，任務做得完，傷害碰得到 0 樣東西。這個助理只需要看，唯讀正好。' },
        { type: 'p', text: '同樣是唯讀，換到會計的腳本就不行：它要寫出整理後的檔案，還要裝小工具，兩件需要的事都做不了，任務做不完。選模式前先問：任務需要做什麼？會計的腳本在緊設定下，每一步都問要被問 4 次，共 80 秒。' },
        { type: 'p', text: '還有一個人的問題。每一步都問，人看久了就按同意，沒人認真讀。這在 AG16 談過。問人要留給真正有風險的幾件事，其他交給限制。' },
      ],
    },
    {
      id: 'ag19-screen', title: '電腦操作 Agent：點擊沒有路徑',
      blocks: [
        { type: 'p', text: '訂場地的電腦操作 Agent 看著螢幕，在學校的網站上填表、按「送出預約」。它一共想做 9 件事，需要的有 5 件：讀活動日期、連到預約網站、用社團的預約帳號登入、填表、按送出。有害的有 4 件：按到「取消全部預約」、切到旁邊的網路銀行視窗按轉出、連到廣告指向的陌生網站、用瀏覽器存的個人帳號登入社群網站。' },
        { type: 'example', id: 'ag19-browser' },
        { type: 'p', text: '什麼都不限：9 件全部直接做，有害動作 4 件沒人擋下。只把檔案範圍改成資料夾：還是 4 件。檔案範圍管的是檔案的路徑，點擊、網站和帳號都不歸它管。' },
        { type: 'p', text: '三個限制收緊：7 件直接做，2 件做不了：陌生網站，和個人帳號。任務做得完。可是有害而沒人擋下的還有 2 件：按到「取消全部預約」，和切到網路銀行視窗按轉出。它們都是點擊，沒有路徑可以限制。' },
        { type: 'p', text: '再加上「清單內直接做，其他要問」：網路銀行視窗在清單外，要人點頭，問 1 次，20 秒。可是「取消全部預約」在預約網站的視窗裡，視窗在清單內，所以直接做，傷害碰得到 1 樣東西：已經訂好的場地。如果那一次點了頭，連同銀行，碰得到 2 樣。' },
        { type: 'p', text: '換成「每一步都問」：要問 7 次，共 140 秒，沒人擋下的有害動作是 0 件。可是 140 秒的問題，多半是同一個畫面的重複確認，人很難每一次都認真看。' },
        { type: 'p', text: '所以電腦操作 Agent 的重點，是先把環境收窄。Anthropic 的電腦操作文件建議：用只有最低權限的專用虛擬機或容器；不要讓它接觸登入資料之類的敏感資料；網路限制在一份網域清單；有實際後果的決定，請人確認（查閱日期 2026-12-21）。同一份文件也提醒，網頁或圖片裡的文字，可能蓋過你給的指示。這一條路是 AG18 的內容。' },
        { type: 'p', text: '這個例子裡，登入用的是社團專用的預約帳號，不是個人帳號，也不是整個學校系統的管理員。金鑰範圍的原則是：Agent 用的身分，只能做這件事需要的事。OWASP 舉過兩個反例：讀資料的外掛，用一個還能改和刪資料的身分連資料庫；或是用一個高權限的共用帳號，代替使用者本人（查閱日期 2026-12-21）。' },
      ],
    },
    {
      id: 'ag19-limits', title: '沙箱不是證明：寫設定要問的事',
      blocks: [
        { type: 'p', text: '沙箱是作業系統替執行中的程式設下的一組限制。它很有用，但要說清楚它的界線。Claude Code 的文件寫得直接：Bash 沙箱不是安全邊界，能決定 Claude 執行什麼指令的人，可以繞過它，例如叫它到沙箱外重新執行。要限制 Claude Code 本身能碰到什麼，要放進容器或虛擬機（查閱日期 2026-12-21）。' },
        { type: 'p', text: '所以結論是：沙箱降低傷害，不證明安全。寫設定的時候，要主動找這幾個洞：' },
        { type: 'list', items: [
          '沙箱的縫：沙箱和外面之間有一個「到外面執行」的出口。這個出口由誰批准？Claude Code 的文件說，自動模式下，沙箱擋下寫入之後，Claude 可以不問你就到沙箱外重跑（查閱日期 2026-12-21）。',
          '共用的掛載：把整個家目錄或整個磁碟掛進沙箱，就等於沒有檔案範圍。',
          '太寬的金鑰：金鑰比任務需要的大，限制再多也沒用。',
          '沒人讀的確認：每一步都問，最後人只會按同意。',
          '在沙箱外跑的東西：Claude Code 的文件說，指令的 hook 和本機的 MCP 伺服器，在沙箱外執行，權限和你一樣（查閱日期 2026-12-21）。',
        ] },
        { type: 'p', text: '寫設定的順序可以這樣：先列出任務需要的動作；其他的先不給；對剩下每一個有害動作，問傷害碰得到什麼；最後才決定模式。OWASP 也建議，授權要在下游系統裡做，不要靠模型自己判斷該不該（查閱日期 2026-12-21）。' },
        { type: 'table', head: ['限制', '防範的風險', '切不斷的'], rows: [
          ['檔案範圍', '寫錯路徑、清掉別的資料夾、讀到不該讀的檔案', '範圍裡面的檔案出錯'], ['複本', '範圍裡的原始檔被蓋掉', '複本裡的資料被傳走'], ['網路範圍', '資料傳到不認識的網站、裝來路不明的檔案', '清單上的網站本身出事'],
          ['金鑰範圍', '用太大的權限刪或改別人的東西', '這件事用的帳號能做的事'], ['權限模式', '範圍內的有風險動作，沒人看過就做了', '人看不完、看不懂，或習慣按同意'], ['專用的虛擬機或容器', '整台電腦被動到', '沙箱與外面之間的縫，和共用的掛載'],
        ] },
        { type: 'callout', tone: 'warning', title: '不要說「已經安全」', text: '能說的是：在這幾個情境和這組設定下，這幾件事做不了，那一件靠人把關，傷害最多碰得到這幾樣東西。沒想到的動作、沒想到的縫，這組設定沒有涵蓋。' },
      ],
    },
  ],
  examples: [],
  quiz: [
    { id: 'ag19-q-kinds', prompt: '程式執行 Agent 和電腦操作 Agent，最大的差別是什麼？', options: ['前者動的是檔案、網路和金鑰，後者動的是螢幕上的視窗', '前者一定用大模型，後者一定用小模型', '前者只能讀資料，後者才能改資料', '前者不需要限制，後者才需要限制'], answer: 0, explanation: '程式執行 Agent 寫程式再執行，動的是檔案、網路和金鑰。電腦操作 Agent 看截圖點擊，動的是視窗。兩種都需要限制。' },
    { id: 'ag19-q-sandbox', prompt: '會計的腳本放進沙箱，跑了一個月都沒出事。可以說它「已經安全」嗎？', options: ['可以，因為沙箱就是安全邊界', '可以，因為一個月沒出事就是證明', '不行，沙箱降低傷害，但不是安全的證明；沒想到的縫和太寬的權限都還在', '不行，因為沙箱一定會被繞過'], answer: 2, explanation: '沙箱降低傷害，不證明安全。沒出事只代表沒碰到，不代表沒有縫。「一定會被繞過」也說過頭了。' },
    { id: 'ag19-q-folder', prompt: '把會計腳本的檔案範圍從整個家目錄改成只有社團資料夾，哪一件有害的事還是做得了？', options: ['清掉家目錄裡別的資料夾', '讀家目錄裡的金鑰檔', '腳本寫錯，把資料夾裡的原始帳本蓋掉', '三件都做不了，因為整支腳本都被擋下了，所以不會再有有害的事'], answer: 2, explanation: '前兩件在資料夾外，被擋下。蓋掉原始帳本在資料夾裡面，檔案範圍擋不住；要靠複本把傷害移開。' },
    { id: 'ag19-q-copy', prompt: '檔案範圍改成「資料夾的複本」，對影響範圍有什麼作用？', options: ['腳本寫錯時，被改壞的是複本，原始檔沒動', '腳本從此不會再出錯，所以不用再做任何其他的檢查或限制', '資料不可能再被傳到外面，因為複本沒有任何網路可以用', '人從此不用再被問任何一次，因為複本已經取代了所有的確認'], answer: 0, explanation: '複本把寫入的傷害移到複本上。它不會讓腳本不出錯，也不管網路；結果要由一個人拿出來，所以還是要問 1 次。' },
    { id: 'ag19-q-key', prompt: '一個只需要讀試算表的 Agent，卻拿著整個雲端硬碟的管理員金鑰。這個設定的問題是什麼？', options: ['金鑰太長，所以每一次讀取試算表的速度都會明顯變慢很多', '金鑰比任務需要的大，就算它只想讀，出錯的時候能做的事也遠超過讀', '管理員金鑰不能用在 Agent 上，所以這個設定根本不可能建立起來', '沒有問題，因為 Agent 只會做它被交代的事，不會做別的事情'], answer: 1, explanation: '金鑰範圍的原則是只給這件事需要的。OWASP 也舉過用高權限身分取代使用者本人的反例。Agent 不一定只做被交代的事。' },
    { id: 'ag19-q-every', prompt: '會計腳本在緊設定下，把模式改成「每一步都問」，會怎麼樣？', options: ['任務就做不完了，因為每一步都要問，人一定來不及回答每一個問題', '沒人擋下的有害動作變成 0 件，但人要被問 4 次、80 秒，如果全點頭，原始帳本還是碰得到', '人只要被問 1 次，就是把結果從複本拿出來的那一次而已', '限制全部失效，因為問人已經取代了前面所有的限制，不再需要它們'], answer: 1, explanation: '限制還在，只是沒被限制擋下的 4 件都改成要人點頭，4 次，每次 20 秒。點頭以後，那 1 件有害動作還是做得了。' },
    { id: 'ag19-q-readonly', prompt: '什麼樣的任務，唯讀模式最合適？', options: ['要寫出整理後的檔案', '要連到套件網站裝工具', '要在網頁上填表送出', '只需要讀兩份收支表、用幾句話回答'], answer: 3, explanation: '唯讀只讓讀取通過。任務只需要看，唯讀就不會讓任務做不完。其他三種都需要寫、連網或點擊。' },
    { id: 'ag19-q-screen', prompt: '訂場地的電腦操作 Agent，把檔案範圍收緊到資料夾，為什麼擋不住它切到網路銀行視窗按轉出？', options: ['因為檔案範圍只有在 Agent 完全看不到螢幕的時候才會有作用', '因為電腦操作 Agent 是在作業系統之外執行，不受任何限制', '因為那個網路銀行視窗，一定是放在社團資料夾裡面的', '因為那是點擊，沒有檔案路徑；要靠專用環境、視窗清單和模式'], answer: 3, explanation: '檔案範圍管的是檔案路徑。點擊在螢幕上，沒有路徑。要把環境收窄：專用的虛擬機或容器、不放登入資料、視窗清單，再加上模式。' },
  ],
  exercises: [],
  agents: {
    policies: [LEDGER, BROWSER, READONLY],
    exercises: [
      {
        id: 'ag19-p-ledger', kind: 'table', title: '練習一：會計的腳本',
        statement: '用「會計的腳本：寫錯了，能傷到哪裡」。先自己想，再用探索器核對。除非題目說明，其他旋鈕都在最鬆的位置。「三個限制」是檔案只有社團資料夾、網路只有清單、金鑰只有這件事用的帳號。',
        blanks: [
          { id: 'loose', label: '什麼都不限：沒人擋下的有害動作有幾件', query: { of: 'scope-through', explorer: 'ag19-ledger', case: 'ledger' }, answer: 5 },
          { id: 'folder', label: '只把檔案範圍改成只有社團資料夾：做不了的有幾件', query: { of: 'scope-blocked', explorer: 'ag19-ledger', case: 'ledger', settings: { files: 'folder' } }, answer: 2 },
          { id: 'tight', label: '三個限制：直接做的有幾件', query: { of: 'scope-allowed', explorer: 'ag19-ledger', case: 'ledger', settings: TIGHT }, answer: 4 },
          { id: 'blast', label: '三個限制：有害動作碰得到幾樣東西', query: { of: 'scope-blast', explorer: 'ag19-ledger', case: 'ledger', settings: TIGHT }, answer: 1 },
          { id: 'copy', label: '三個限制，檔案範圍改成複本：有害動作碰得到幾樣東西', query: { of: 'scope-blast', explorer: 'ag19-ledger', case: 'ledger', settings: { ...TIGHT, files: 'copy' } }, answer: 0 },
          { id: 'copyAsks', label: '同樣的設定：人要被問幾次', query: { of: 'scope-asks', explorer: 'ag19-ledger', case: 'ledger', settings: { ...TIGHT, files: 'copy' } }, answer: 1 },
          { id: 'offline', label: '只把網路改成完全不能連網：任務', query: { of: 'scope-works', explorer: 'ag19-ledger', case: 'ledger', settings: { network: 'none' } }, answer: WORKS[1], options: WORKS },
          { id: 'every', label: '三個限制，再加上每一步都問：共花幾秒', query: { of: 'scope-seconds', explorer: 'ag19-ledger', case: 'ledger', settings: { ...TIGHT, mode: 'every' } }, answer: 80 },
        ],
        hints: ['先數有幾件有害的事，再看每一個旋鈕管哪幾件。', '蓋掉原始帳本在資料夾裡面，檔案範圍管不到，要用複本。', '每問一次 20 秒；複本要有人把結果拿出來，算一次。'],
        explanation: '什麼都不限，5 件有害動作全部沒人擋。檔案範圍只管清掉別的資料夾和讀金鑰檔兩件，所以做不了的有 2 件。三個限制一起收緊：直接做 4 件，做不了 4 件，只剩蓋掉原始帳本，碰得到 1 樣東西。改成複本，傷害落在複本上，碰得到 0 樣，代價是把結果拿出來問 1 次。完全不能連網，裝小工具做不了，任務做不完。每一步都問，直接做的 4 件都改成要人點頭，4 乘以 20 是 80 秒。',
        mistakes: [
          { answer: { loose: '8', folder: '0', tight: '8', blast: '0', copy: '1', copyAsks: '0', offline: WORKS[0], every: '160' }, why: '8 件是全部想做的事，其中只有 5 件有害。檔案範圍會擋下兩件。三個限制之後，原始帳本還是碰得到。複本要人把結果拿出來，要問 1 次。' },
          { answer: { loose: '5', folder: '3', tight: '4', blast: '3', copy: '0', copyAsks: '1', offline: WORKS[1], every: '100' }, why: '只把檔案收緊，有害的還有傳到外面和刪雲端，做不了的只有 2 件。三個限制之後，碰得到的只剩 1 樣。每一步都問，是問 4 次，不是 5 次。' },
        ],
      },
      {
        id: 'ag19-p-browser', kind: 'table', title: '練習二：訂場地的 Agent',
        statement: '用「訂場地的 Agent：點擊沒有路徑可以限」。「三個限制」同上。',
        blanks: [
          { id: 'loose', label: '什麼都不限：沒人擋下的有害動作有幾件', query: { of: 'scope-through', explorer: 'ag19-browser', case: 'browser' }, answer: 4 },
          { id: 'files', label: '只把檔案範圍改成只有社團資料夾：做不了的有幾件', query: { of: 'scope-blocked', explorer: 'ag19-browser', case: 'browser', settings: { files: 'folder' } }, answer: 0 },
          { id: 'ad', label: '三個限制：「連到廣告指向的陌生網站」', query: { of: 'scope-state', explorer: 'ag19-browser', case: 'browser', action: 'ad', settings: TIGHT }, answer: STATE.blocked, options: STATES },
          { id: 'through', label: '同樣的設定：沒人擋下的有害動作有幾件', query: { of: 'scope-through', explorer: 'ag19-browser', case: 'browser', settings: TIGHT }, answer: 2 },
          { id: 'asks', label: '再加上清單內直接做、其他要問：人要被問幾次', query: { of: 'scope-asks', explorer: 'ag19-browser', case: 'browser', settings: { ...TIGHT, mode: 'list' } }, answer: 1 },
          { id: 'cancel', label: '同樣的設定：「按到取消全部預約」', query: { of: 'scope-state', explorer: 'ag19-browser', case: 'browser', action: 'cancel', settings: { ...TIGHT, mode: 'list' } }, answer: STATE.allowed, options: STATES },
          { id: 'every', label: '三個限制，再加上每一步都問：共花幾秒', query: { of: 'scope-seconds', explorer: 'ag19-browser', case: 'browser', settings: { ...TIGHT, mode: 'every' } }, answer: 140 },
          { id: 'approved', label: '同樣的設定，全都點頭：有害動作碰得到幾樣東西', query: { of: 'scope-approved', explorer: 'ag19-browser', case: 'browser', settings: { ...TIGHT, mode: 'every' } }, answer: 2 },
          { id: 'readonly', label: '只把模式改成唯讀：任務', query: { of: 'scope-works', explorer: 'ag19-browser', case: 'browser', settings: { mode: 'readonly' } }, answer: WORKS[1], options: WORKS },
        ],
        hints: ['點擊沒有檔案路徑，檔案範圍管不到。', '預約網站的視窗在清單內，清單外的視窗才要問。', '問人不會讓有害動作消失，點了頭就會做。'],
        explanation: '什麼都不限，4 件有害動作都沒人擋。檔案範圍管不到點擊、網站和帳號，所以做不了的是 0 件。三個限制擋下陌生網站和個人帳號，剩下取消全部預約和網路銀行轉出，2 件沒人擋。加上清單：網路銀行視窗在清單外，問 1 次；取消全部預約在預約網站的視窗，在清單內，直接做。每一步都問：7 件乘以 20 秒是 140 秒，沒人擋下的是 0 件，但全都點頭，碰得到 2 樣。唯讀擋下所有點擊，任務做不完。',
        mistakes: [
          { answer: { loose: '9', files: '4', ad: STATE.allowed, through: '0', asks: '2', cancel: STATE.asked, every: '180', approved: '4', readonly: WORKS[0] }, why: '檔案範圍管不到這些動作。三個限制擋下了陌生網站，所以不是直接做。取消全部預約在清單內的視窗，直接做。每一步都問要問 7 次，因為有 2 件已經做不了。唯讀擋下點擊，任務做不完。' },
          { answer: { loose: '4', files: '0', ad: STATE.blocked, through: '2', asks: '1', cancel: STATE.blocked, every: '140', approved: '0', readonly: WORKS[1] }, why: '取消全部預約是任務視窗裡的動作，它沒有被擋下，直接做。每一步都問，全都點頭以後，銀行和取消預約碰得到 2 樣，不是 0 樣。' },
        ],
      },
      {
        id: 'ag19-p-design', kind: 'design', title: '練習三：替會計的腳本寫設定',
        statement: '替會計的腳本選四個旋鈕。條件：任務要做得完，沒人擋下的有害動作，傷害碰得到 0 樣東西，人最多被問 1 次。',
        task: { of: 'scope', data: SCENES, case: 'ledger', blast: 0, asks: 1 }, answer: pick('copy', 'listed', 'task', 'list'),
        hints: ['先找出限制擋不掉的那一件，用哪個旋鈕把它的傷害移開。', '每一步都問會問很多次。', '網路完全不能連網，會讓裝小工具做不了。'],
        explanation: '蓋掉原始帳本在資料夾裡，只有複本能把傷害移開，所以檔案範圍要選複本。網路要留給套件網站，所以選清單。金鑰這件事用不到，給這件事的帳號或不給都可以。模式用清單內直接做，範圍外的已經被限制擋下，不會有人被問，只有拿出結果那 1 次。',
        mistakes: [
          { answer: pick('folder', 'listed', 'task', 'list'), why: '檔案範圍只有資料夾，原始帳本還是碰得到，傷害有 1 樣。' },
          { answer: pick('folder', 'listed', 'task', 'every'), why: '每一步都問要問 4 次，超過 1 次。' },
          { answer: pick('copy', 'none', 'task', 'list'), why: '完全不能連網，裝小工具做不了，任務做不完。' },
          { answer: pick('copy', 'listed', 'all', 'free'), why: '金鑰是手邊所有的，用完整權限的金鑰刪雲端的檔案沒人擋，傷害碰得到 1 樣。' },
        ],
      },
      {
        id: 'ag19-p-kind', kind: 'classify', title: '練習四：這是哪一種限制',
        statement: '看每一種做法，說明它屬於哪個旋鈕。', categories: KINDS,
        items: [
          { id: 'folder', text: 'Agent 只能讀寫社團資料夾，其他路徑一律打不開', answer: 0, why: '限制能碰的檔案路徑，是檔案範圍。' },
          { id: 'hosts', text: '只有學校的場地網站和套件網站在清單上，其他網站連不出去', answer: 1, why: '限制能連的主機，是網路範圍。' },
          { id: 'account', text: 'Agent 用的是只能讀這份試算表的帳號，不是整個雲端硬碟的管理員金鑰', answer: 2, why: '限制用的身分能做什麼，是金鑰範圍。' },
          { id: 'ask', text: '清單以外的動作，先跳出視窗問會計', answer: 3, why: '決定由誰說了算，是權限模式。' },
          { id: 'log', text: 'Agent 做的每一件事都寫進紀錄檔，事後可以查', answer: 4, why: '紀錄能讓人發現問題，但沒有限制 Agent 能做什麼。' },
          { id: 'copy', text: '在社團資料夾的複本上跑腳本，結果由人拿回來', answer: 0, why: '複本是檔案範圍的一種，它移開的是寫入的傷害。' },
          { id: 'readonly', text: '一開始只開唯讀，Agent 只能看，不能改', answer: 3, why: '唯讀是一種權限模式。' },
        ],
        hints: ['先問：它限制的是路徑、網站、身分，還是誰說了算？', '只記錄、不擋下的，不是限制。'],
        explanation: '檔案範圍管路徑，包括複本。網路範圍管主機。金鑰範圍管身分。權限模式管誰說了算，包括問人和唯讀。紀錄檔沒有限制，只是讓人事後看得到。',
        mistakes: [
          { answer: { folder: '1', hosts: '0', account: '3', ask: '2', log: '3', copy: '1', readonly: '0' }, why: '路徑是檔案，主機是網路，身分是金鑰。問人和唯讀是模式。複本屬於檔案範圍。' },
          { answer: { folder: '0', hosts: '1', account: '2', ask: '3', log: '0', copy: '3', readonly: '3' }, why: '紀錄檔只記錄，沒有限制能碰的檔案。複本是檔案範圍，不是模式。' },
        ],
      },
    ],
  },
};
