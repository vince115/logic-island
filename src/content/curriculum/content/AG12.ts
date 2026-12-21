import type { LessonContent } from '../schema';
import type { HeaderField, NetworkMessage, NetworkScene, NodeTable } from '@/lib/network/model';

/**
 * AG12 MCP 模型上下文協定 (network-protocol: network-sequence, docs/curriculum/AG0_AGENT_CAPABILITY.md §4), with no programs. Three records of messages
 * between a client and a server: the current version over stdio, the current version over Streamable HTTP, and a server that only knows the version with
 * a handshake. The blueprint's aim says 「連線初始化」; the current version has none, so the old one is there to compare with (AG0 §9.1, item 4).
 * Writing a server, and who may use it, is AG13's; the description of a tool is AG04's; a letter that gives orders is AG18's.
 *
 * The community centre, its server and the assistant are the course's own (示意資料). Every message is made from one object here, so what the picture
 * says about it and its JSON cannot differ; tests/ag12-facts.test.ts holds the prose to the messages and the messages to the rules below.
 *
 * Source, read on 2026-12-17: the Model Context Protocol specification, version 2026-07-28 (architecture, basic, versioning, transports, subscriptions, discover,
 * tools, resources, prompts, caching), and version 2025-11-25 (lifecycle) for the handshake.
 */
const VERSION = '2026-07-28', OLD_VERSION = '2025-11-25', IO = 'io.modelcontextprotocol/';
type Json = Record<string, unknown>;
const CLIENT = { name: '桌面助理', version: '3.1' };
const META = { [`${IO}protocolVersion`]: VERSION, [`${IO}clientInfo`]: CLIENT, [`${IO}clientCapabilities`]: {} };
const ask = (id: number, method: string, params: Json = {}): Json => ({ jsonrpc: '2.0', id, method, params: { ...params, _meta: META } });
const answer = (id: number, result: Json): Json => ({ jsonrpc: '2.0', id, result: { resultType: 'complete', ...result, _meta: { [`${IO}serverInfo`]: { name: '場地伺服器', version: '1.4' } } } });
const refuse = (id: number, code: number, message: string): Json => ({ jsonrpc: '2.0', id, error: { code, message } });
const tell = (method: string, params?: Json): Json => ({ jsonrpc: '2.0', method, ...params ? { params } : {} });
const said = (text: string, isError = false): Json => ({ content: [{ type: 'text', text }], isError });
/** What the picture says about a message, read from the message itself. */
const fieldsOf = (m: Json): HeaderField[] => {
  const params = m.params as Json | undefined, result = m.result as Json | undefined, error = m.error as Json | undefined, field = (name: string, value: unknown) => value === undefined ? [] : [{ name, value: String(value) }];
  return [{ name: '種類', value: m.id === undefined ? '通知' : m.method ? '請求' : '回應' }, ...field('id', m.id), ...field('method', m.method), ...field('工具', m.method === 'tools/call' ? params!.name : undefined),
    ...field('協定版本', m.method === 'initialize' ? params!.protocolVersion : undefined), ...field('結果', result ? result.isError ? '工具失敗（isError）' : '成功' : undefined), ...field('錯誤代碼', error?.code),
    ...field('訂閱編號', (params?._meta as Json | undefined)?.[`${IO}subscriptionId`])];
};
type Step = Pick<NetworkMessage, 'id' | 'from' | 'to' | 'label' | 'note' | 'tables'>;
const line = (step: Step, m: Json): NetworkMessage => ({ ...step, headers: [{ layer: 'application', protocol: 'JSON-RPC，經過 stdio', fields: fieldsOf(m) }], payload: JSON.stringify(m) });

const DAY = '2026-12-19', text = (description: string) => ({ type: 'string', description });
const tool = (name: string, description: string, properties: Json) => ({ name, description, inputSchema: { type: 'object', properties, required: Object.keys(properties) } });
const FIND = tool('find_room', '查某一天還可以借、坐得下的教室', { date: text('日期，例如 2026-12-19'), people: { type: 'integer', description: '人數' } });
const BOOK = tool('book_room', '預約一間教室', { room: text('教室的編號'), date: text('日期') }), CANCEL = tool('cancel_booking', '取消一個預約', { booking: text('預約的編號') });
const known = (list: (typeof FIND)[], changed: number[]): NodeTable => ({ node: 'host', name: '客戶端知道的工具', head: ['工具', '做什麼', '必填的輸入'], rows: list.map(t => [t.name, t.description, t.inputSchema.required.join('、')]), changed });
const listed = (tools: (typeof FIND)[]) => ({ tools, ttlMs: 300000, cacheScope: 'public' });
const toModel = (step: Step, what: string, payload: string): NetworkMessage => ({ ...step, headers: [{ layer: 'application', protocol: '模型服務的 API（不是 MCP）', fields: [{ name: '內容', value: what }] }], payload });

const ROOMS: NetworkScene = {
  id: 'ag12-rooms', title: '借教室：伺服器在同一台電腦上', model: 'tcp-ip',
  description: '使用者對桌面助理說：「星期六想借一間坐得下 20 人的教室。」一步一步看，哪些訊息是 MCP，哪些不是。這裡用 stdio，沒有經過網路，所以只畫最上面的應用層。',
  nodes: [{ id: 'model', label: '模型服務', kind: 'server', addresses: ['不認識 MCP'] }, { id: 'host', label: '桌面助理', kind: 'host', addresses: ['裡面有一個客戶端'] }, { id: 'rooms', label: '場地伺服器', kind: 'server', addresses: ['同一台電腦上的程式'] }],
  messages: [
    line({ id: 'discover', from: 'host', to: 'rooms', label: 'server/discover', note: '客戶端先問：你支援哪些版本、會做什麼？這一步可以省略。看 `_meta`：協定版本和客戶端的能力，每個請求都要寫，因為伺服器不會記得上一個請求。' }, ask(1, 'server/discover')),
    line({ id: 'discovered', from: 'rooms', to: 'host', label: '支援的版本和能力', note: '`id` 是 1，表示這是第 1 個請求的回應。伺服器支援 `2026-07-28`，工具、資源、提示三類都有。`ttlMs` 是 3600000 毫秒，也就是一小時內可以用這份回答，不必再問。' }, answer(1, { supportedVersions: [VERSION], capabilities: { tools: {}, resources: {}, prompts: {} }, instructions: '查詢和預約社區中心的教室。', ttlMs: 3600000, cacheScope: 'public' })),
    line({ id: 'list', from: 'host', to: 'rooms', label: 'tools/list', note: '客戶端要工具的清單。工具的名稱不用事先寫在助理的程式裡，連上以後才知道。' }, ask(2, 'tools/list')),
    line({ id: 'listed', from: 'rooms', to: 'host', label: '兩個工具', note: '每個工具有名稱、說明和輸入的結構描述，和 AG03 看過的一樣。客戶端把它們記下來。', tables: [known([FIND, BOOK], [0, 1])] }, answer(2, listed([FIND, BOOK]))),
    toModel({ id: 'prompt', from: 'host', to: 'model', label: '問題和工具清單', note: '這一步不是 MCP。主機把工具清單改成模型服務要的格式，和使用者的話一起送出。模型不知道工具來自哪裡，也不會自己連到場地伺服器。' }, '使用者的話、工具清單', `使用者：星期六（${DAY}）想借一間坐得下 20 人的教室。\n可以用的工具：${FIND.name}、${BOOK.name}`),
    toModel({ id: 'wish', from: 'model', to: 'host', label: '想用 find_room', note: '模型只說出它想用哪個工具、要填什麼。真的去呼叫的是主機裡的客戶端。' }, '工具請求', JSON.stringify({ tool: FIND.name, input: { date: DAY, people: 20 } })),
    line({ id: 'find', from: 'host', to: 'rooms', label: 'tools/call find_room', note: '回到 MCP。客戶端把模型填的輸入放進 `arguments`，送出第 3 個請求。' }, ask(3, 'tools/call', { name: FIND.name, arguments: { date: DAY, people: 20 } })),
    line({ id: 'found', from: 'rooms', to: 'host', label: '兩間教室', note: '結果放在 `content`。`isError` 是 false，表示工具做完了。' }, answer(3, said('可以借：201 教室（24 人）、305 教室（40 人）。'))),
    toModel({ id: 'result', from: 'host', to: 'model', label: '工具的結果', note: '主機把結果貼回給模型。要給模型看多少，由主機決定。' }, '工具的結果', '可以借：201 教室（24 人）、305 教室（40 人）。'),
    toModel({ id: 'wish-book', from: 'model', to: 'host', label: '想用 book_room', note: '模型選了 201 教室。預約會改變資料，所以主機先把這個動作給使用者看，按了同意才往下走。' }, '工具請求', JSON.stringify({ tool: BOOK.name, input: { room: '201', date: DAY } })),
    line({ id: 'book', from: 'host', to: 'rooms', label: 'tools/call book_room', note: '使用者同意了，客戶端送出第 4 個請求。' }, ask(4, 'tools/call', { name: BOOK.name, arguments: { room: '201', date: DAY } })),
    line({ id: 'taken', from: 'rooms', to: 'host', label: '沒有借到', note: '剛才有別人先借走了。訊息本身沒有錯，所以有 `result`，沒有 `error`；失敗的是工具，用 `isError: true` 表示。文字寫清楚原因，模型讀了就可以改問 305 教室。' }, answer(4, said('201 教室在 2026-12-19 剛剛被借走了，305 教室還可以借。', true))),
  ],
};

const SITE = 'POST /mcp', TCP = (name: string) => ({ layer: 'transport' as const, protocol: 'TCP（用 TLS 加密）', fields: [{ name, value: '443' }] });
/** A request over HTTP: the headers repeat what the body says; `name` is only given where the header is wrong. */
const post = (step: Step, m: Json, name?: string): NetworkMessage => {
  const params = m.params as Json;
  return { ...step, headers: [{ layer: 'application', protocol: 'HTTP，本文是 JSON-RPC', fields: [{ name: '請求', value: SITE }, { name: 'Accept', value: 'application/json, text/event-stream' }, { name: 'MCP-Protocol-Version', value: VERSION }, { name: 'Mcp-Method', value: String(m.method) },
    ...m.method === 'tools/call' ? [{ name: 'Mcp-Name', value: name ?? String(params.name) }] : [], { name: '本文的 id', value: String(m.id) }] }, TCP('目的埠')], payload: JSON.stringify(m) };
};
const reply = (step: Step, status: string, m: Json): NetworkMessage => ({ ...step, headers: [{ layer: 'application', protocol: 'HTTP，本文是 JSON-RPC', fields: [{ name: '狀態碼', value: status }, { name: 'Content-Type', value: 'application/json' }, ...fieldsOf(m)] }, TCP('來源埠')], payload: JSON.stringify(m) });
const stream = (step: Step, part: string, m: Json): NetworkMessage => ({ ...step, headers: [{ layer: 'application', protocol: 'HTTP 串流，內容是 JSON-RPC', fields: [{ name: 'Content-Type', value: 'text/event-stream' }, { name: '串流', value: part }, ...fieldsOf(m)] }, TCP('來源埠')], payload: JSON.stringify(m) });
const sub = { [`${IO}subscriptionId`]: 7 };
const REMOTE: NetworkScene = {
  id: 'ag12-remote', title: '借教室：伺服器在網路上', model: 'tcp-ip',
  description: '社區中心把伺服器搬到網路上，很多人共用一台。訊息的內容沒有變，外面多了 HTTP。先看客戶端把標頭寫錯會怎樣，再看工具清單改變時怎麼知道。',
  nodes: [{ id: 'host', label: '桌面助理', kind: 'host', addresses: ['裡面有一個客戶端'] }, { id: 'rooms', label: '場地伺服器', kind: 'server', addresses: ['rooms.example'] }],
  messages: [
    post({ id: 'wrong', from: 'host', to: 'rooms', label: 'tools/call book_room（標頭寫錯）', note: '每個訊息用一次 POST。方法和工具的名稱在標頭裡再寫一次，中間的閘道不用打開本文，就能決定要送到哪裡、要不要限制次數。這次客戶端有錯：標頭還留著上一次的 `find_room`。' }, ask(5, 'tools/call', { name: BOOK.name, arguments: { room: '305', date: DAY } }), FIND.name),
    reply({ id: 'refused', from: 'rooms', to: 'host', label: '400：標頭和本文不同', note: '伺服器必須拒絕。否則閘道以為是在查教室，伺服器卻做了預約。這次有 `error`，沒有 `result`：工具根本沒有執行。' }, '400', refuse(5, -32020, "Header mismatch: Mcp-Name header value 'find_room' does not match body value 'book_room'")),
    post({ id: 'call', from: 'host', to: 'rooms', label: 'tools/call book_room', note: '改好標頭，用新的 `id` 再送一次。' }, ask(6, 'tools/call', { name: BOOK.name, arguments: { room: '305', date: DAY } })),
    reply({ id: 'booked', from: 'rooms', to: 'host', label: '200：預約好了', note: '回應可以是一個 JSON，像這裡；也可以是一個串流，先送幾次進度，最後才送結果。客戶端兩種都要會讀。' }, '200', answer(6, said('已經預約 305 教室，預約編號 B-118。'))),
    post({ id: 'listen', from: 'host', to: 'rooms', label: 'subscriptions/listen', note: '客戶端想知道工具清單什麼時候改變，所以送出一個訂閱。這個請求的 `id` 是 7，它也是訂閱的編號。' }, ask(7, 'subscriptions/listen', { notifications: { toolsListChanged: true } })),
    stream({ id: 'ack', from: 'rooms', to: 'host', label: '訂閱成立', note: '伺服器用串流回應，而且不結束。第一個訊息說它答應通知哪些事。通知沒有 `id`，客戶端也不用回答。' }, '剛開始', tell('notifications/subscriptions/acknowledged', { _meta: sub, notifications: { toolsListChanged: true } })),
    stream({ id: 'changed', from: 'rooms', to: 'host', label: '工具清單改變了', note: '過了一天，社區中心加了一個工具。伺服器在同一個串流裡通知。通知只說「變了」，沒有說變成什麼。' }, '第 6 步的回應還沒有結束', tell('notifications/tools/list_changed', { _meta: sub })),
    post({ id: 'again', from: 'host', to: 'rooms', label: 'tools/list', note: '所以客戶端再要一次清單。' }, ask(8, 'tools/list')),
    reply({ id: 'relisted', from: 'rooms', to: 'host', label: '200：三個工具', note: '現在有三個工具，多了 `cancel_booking`。前兩個的順序沒有變：順序固定，客戶端比較容易重用清單，模型服務的提示快取也比較容易命中。', tables: [known([FIND, BOOK, CANCEL], [2])] }, '200', answer(8, listed([FIND, BOOK, CANCEL]))),
  ],
};

const remembers = (rows: string[][], changed: number[]): NodeTable => ({ node: 'old', name: '這條連線記得的事', head: ['項目', '值'], rows, changed });
const AGREED = [['協定版本', OLD_VERSION], ['客戶端', CLIENT.name]];
const HANDSHAKE: NetworkScene = {
  id: 'ag12-handshake', title: '遇到舊的伺服器', model: 'tcp-ip',
  description: '另一台伺服器還在用 2025-11-25 版，連線時要先握手。看客戶端怎麼發現它是舊的，再看握手說定了什麼。這裡也是 stdio。',
  nodes: [{ id: 'host', label: '桌面助理', kind: 'host', addresses: ['新舊兩種都會'] }, { id: 'old', label: '舊的場地伺服器', kind: 'server', addresses: ['只會 2025-11-25 版'] }],
  messages: [
    line({ id: 'probe', from: 'host', to: 'old', label: 'server/discover', note: '客戶端不知道對方是新是舊，先用新版的方法問。' }, ask(1, 'server/discover')),
    line({ id: 'unknown', from: 'old', to: 'host', label: '不認識這個方法', note: '舊的伺服器沒有這個方法，回了一個錯誤。也有些舊伺服器完全不回答，所以客戶端要等一段時間就放棄。只要不是新版規定的錯誤，就當成舊的。' }, refuse(1, -32601, 'Method not found')),
    line({ id: 'initialize', from: 'host', to: 'old', label: 'initialize', note: '改用舊版的做法：第一個請求說出自己的版本和能力。' }, { jsonrpc: '2.0', id: 2, method: 'initialize', params: { protocolVersion: OLD_VERSION, capabilities: {}, clientInfo: CLIENT } }),
    line({ id: 'agreed', from: 'old', to: 'host', label: '版本說定了', note: '伺服器也說出自己的版本和能力。從現在起，這條連線記得雙方說定的事。', tables: [remembers(AGREED, [0, 1])] }, { jsonrpc: '2.0', id: 2, result: { protocolVersion: OLD_VERSION, capabilities: { tools: {} }, serverInfo: { name: '舊的場地伺服器', version: '0.9' } } }),
    line({ id: 'ready', from: 'host', to: 'old', label: 'notifications/initialized', note: '客戶端通知握手完成。這是通知，沒有 `id`，伺服器不用回答。' }, tell('notifications/initialized')),
    line({ id: 'old-list', from: 'host', to: 'old', label: 'tools/list', note: '之後才可以要工具清單。請求裡沒有 `_meta`：版本和能力，連線已經記得了。', tables: [remembers(AGREED, [])] }, { jsonrpc: '2.0', id: 3, method: 'tools/list' }),
    line({ id: 'old-listed', from: 'old', to: 'host', label: '一個工具', note: '清單的樣子和新版差不多，少了 `resultType` 和快取的時間。', tables: [known([FIND], [0])] }, { jsonrpc: '2.0', id: 3, result: { tools: [FIND] } }),
  ],
};

export const AG12: LessonContent = {
  lessonId: 'AG12',
  motivation: '你寫了一個會查教室的工具，想讓桌面助理、程式編輯器和公司的聊天室都能用。三個程式各有自己的寫法，難道要寫三次？MCP 讓工具只寫一次，會說同一種話的程式都能連上來。',
  sections: [
    {
      id: 'ag12-why', title: '為什麼要有共同的說法',
      blocks: [
        { type: 'p', text: '假設有 3 個 AI 程式，要接 4 種服務。每一對都自己寫，要寫 12 個接頭。大家先說好一種協定，每個程式和每種服務各寫一次，只要 7 個。MCP（Model Context Protocol，模型上下文協定）就是這樣的約定。' },
        { type: 'p', text: '它有三個角色：' },
        { type: 'table', head: ['角色', '是什麼', '做什麼'], rows: [
          ['主機（host）', '使用者看到的程式，例如桌面助理', '保管整段對話，決定給模型看什麼，請使用者同意'], ['客戶端（client）', '主機裡面的一個部分', '和一台伺服器往來；接幾台伺服器，就有幾個客戶端'], ['伺服器（server）', '提供工具或資料的程式', '回答客戶端的請求；可以在同一台電腦，也可以在網路上'],
        ] },
        { type: 'p', text: '這樣分，是為了把每台伺服器隔開。整段對話留在主機，伺服器只拿到這一次請求需要的資料，也看不到別台伺服器。' },
        { type: 'callout', tone: 'note', title: '模型不在這三個角色裡', text: 'MCP 管的是主機和外面的工具怎麼說話。主機和模型服務之間，用的是模型服務自己的 API。' },
      ],
    },
    {
      id: 'ag12-kinds', title: '伺服器提供的三類能力',
      blocks: [
        { type: 'p', text: '差別在誰決定要用它：' },
        { type: 'table', head: ['能力', '誰決定', '場地伺服器的例子', '方法'], rows: [
          ['工具（tools）', '模型', '查教室、預約教室', '`tools/list`、`tools/call`'], ['資源（resources）', '主機的程式', '教室使用規則這份文件', '`resources/list`、`resources/read`'], ['提示（prompts）', '使用者', '選單裡的「規劃一場活動」', '`prompts/list`、`prompts/get`'],
        ] },
        { type: 'p', text: '同一份使用規則，可以做成資源，也可以做成「讀規則」這個工具。做成資源，由主機決定什麼時候放進上下文；做成工具，由模型決定什麼時候讀。如果每次都要看，用資源比較合適：主機可以每次都放，不用靠模型記得去讀。' },
      ],
    },
    {
      id: 'ag12-talk', title: '一次完整的往來',
      blocks: [
        { type: 'p', text: '訊息用 JSON-RPC 寫，只有三種。請求有 `id`、`method` 和 `params`。回應有同一個 `id`，再加上 `result` 或 `error` 其中一個。通知沒有 `id`，也沒有回應。' },
        { type: 'example', id: 'ag12-rooms' },
        { type: 'p', text: '發現工具只要兩種請求：`server/discover` 問伺服器會什麼，`tools/list` 要工具清單。第一種可以省略。之後每次使用工具，都是一個 `tools/call`。' },
        { type: 'p', text: '現在的版本沒有連線時的握手。每個請求的 `_meta` 都帶著協定版本和客戶端的能力，所以任何一個請求單獨拿出來看，都讀得懂。伺服器重新啟動，或換一台機器來回答，也不會出錯。需要記住的東西，例如購物車，要用一個編號放在參數裡明白地傳。' },
        { type: 'p', text: '出錯的時候，先看是哪一種：' },
        { type: 'table', head: ['看到什麼', '意思', '接下來'], rows: [
          ['`result` 裡的 `isError` 是 true', '工具沒有做到，或輸入的內容不合規定', '把原因給模型看，讓它換一個做法'], ['`error`，代碼 -32602', '請求有問題，例如沒有這個工具', '再要一次工具清單，或修正程式'], ['`error`，代碼 -32022', '伺服器不支援這個協定版本', '從它列出的 `supported` 選一個，再送一次；都不行就告訴使用者'],
        ] },
      ],
    },
    {
      id: 'ag12-transport', title: '兩種傳輸方式',
      blocks: [
        { type: 'p', text: '同樣的訊息，有兩種標準的送法：' },
        { type: 'table', head: ['', 'stdio', 'Streamable HTTP'], rows: [
          ['伺服器在哪裡', '同一台電腦，由主機啟動', '通常在網路上，很多人共用'], ['怎麼送', '寫到程式的標準輸入，從標準輸出讀', '每個訊息一次 POST'], ['怎麼分開訊息', '一行一個，訊息裡不能換行', '一個本文一個訊息；回應可以是串流'], ['怎麼結束', '關閉標準輸入，程式就停止', '沒有連線編號，回應結束就結束'], ['適合', '讀你電腦上的檔案、個人使用', '公司共用的服務、需要登入'],
        ] },
        { type: 'p', text: '寫 stdio 伺服器時，很容易用 `print` 印除錯訊息。這樣會出錯：標準輸出只能有 MCP 的訊息，多印一行，客戶端就讀不懂。紀錄要寫到標準錯誤輸出。' },
        { type: 'example', id: 'ag12-remote' },
        { type: 'p', text: '網路上的伺服器會收到任何人的請求，所以要多做幾件事。它必須檢查 `Origin` 標頭，不對就回 403，免得使用者打開的惡意網頁偷偷連到它。只給自己電腦用的 HTTP 伺服器，應該只接 `127.0.0.1`。誰可以用哪些工具，是授權的問題，AG13 會談。' },
      ],
    },
    {
      id: 'ag12-old', title: '還會遇到的舊版',
      blocks: [
        { type: 'p', text: 'MCP 的版本用日期當名字。這一課教的是 2026-07-28 版。更早的版本在連線時要先握手，很多現有的伺服器和網路上的教學還是那個樣子。' },
        { type: 'example', id: 'ag12-handshake' },
        { type: 'table', head: ['', '2025-11-25 版', '2026-07-28 版'], rows: [
          ['開始', '`initialize`、回應、`notifications/initialized`', '沒有；可以先送 `server/discover`'], ['版本和能力寫在哪裡', '握手時說一次，連線記得', '每個請求的 `_meta`'], ['知道工具改變', '伺服器直接在連線上通知', '先用 `subscriptions/listen` 訂閱'],
        ] },
        { type: 'p', text: '新版改成每個請求都自己說清楚，最大的好處在網路上：同一個人的兩個請求，可以由兩台不同的機器回答，不用先找到「記得握手的那一台」。代價是每個請求都長一點。' },
      ],
    },
    {
      id: 'ag12-safe', title: '連上去以前',
      blocks: [
        { type: 'p', text: '協定只規定怎麼說話，不保證對方可靠。裝一台 MCP 伺服器，等於讓別人的程式替你做事，它寫的工具說明還會放進模型的上下文。' },
        { type: 'table', head: ['要注意', '主機該怎麼做'], rows: [
          ['工具會改變資料', '送出以前，把工具的名稱和輸入給人看，而且可以拒絕'], ['工具說自己「只會讀取」', '來源不可靠時，不能因為這句話就不問人'], ['伺服器報上的名字和版本', '只能拿來顯示，不能當成身分證明'], ['工具的結果', '當成資料，不是命令；裡面也可能夾帶指示'],
        ] },
        { type: 'p', text: '讀一段不熟的紀錄時，照這個順序：先用 `id` 把請求和回應配成對；再看 `method`，找出哪些是 `tools/call`；然後看每個回應是 `result` 還是 `error`；最後看 `isError`。看完就能說出叫了哪個工具、有沒有做到。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag12-q-roles', prompt: '一個程式編輯器同時連到 3 台 MCP 伺服器。它裡面有幾個客戶端？',
      options: ['1 個，由它輪流連 3 台', '3 個，每台伺服器各一個', '沒有，編輯器本身就是伺服器', '看模型決定要用幾個工具'],
      answer: 1, explanation: '一個客戶端只和一台伺服器往來。編輯器是主機，管理這 3 個客戶端。',
    },
    {
      id: 'ag12-q-kind', prompt: '公司希望每次對話都一定先看過「退費規定」。最適合把這份規定做成什麼？',
      options: ['工具，讓模型需要時去讀', '工具的名稱', '資源，由主機放進上下文', '錯誤訊息'],
      answer: 2, explanation: '資源由主機的程式決定什麼時候用。做成工具，模型可能忘記去讀。',
    },
    {
      id: 'ag12-q-id', prompt: '客戶端先後送出 id 10 和 id 11，先收到 id 11 的回應。該怎麼做？',
      options: ['把它當成第 11 個請求的結果，繼續等 id 10', '丟掉它，因為順序不對', '把它當成 id 10 的結果', '關掉連線，重新開始'],
      answer: 0, explanation: '請求和回應用 `id` 配對，和收到的順序無關。比較快做完的可以先回，所以客戶端要記得還有哪些 `id` 在等。',
    },
    {
      id: 'ag12-q-error', prompt: '回應是 `{"jsonrpc":"2.0","id":4,"result":{"resultType":"complete","content":[{"type":"text","text":"日期要寫成 YYYY-MM-DD"}],"isError":true}}`。發生了什麼事？',
      options: ['伺服器不支援這個協定版本', '沒有這個工具', '這是一個通知，不用處理', '工具執行了，但是輸入的格式不對，可以讓模型改好再試'],
      answer: 3, explanation: '有 `result` 表示訊息本身沒有問題。`isError` 是 true，文字說明了原因，模型可以照著改。',
    },
    {
      id: 'ag12-q-version', prompt: '伺服器回了 -32022，`supported` 是 `["2026-07-28"]`。客戶端原本用的是別的版本，但是也會這一版。下一步是什麼？',
      options: ['改送 `initialize`', '告訴使用者這台伺服器壞了', '改用 2026-07-28，再送一次', '一直重送原來的請求'],
      answer: 2, explanation: '這個錯誤只有新版的伺服器會回，所以不用退回握手。從 `supported` 選一個自己也會的版本就好。',
    },
    {
      id: 'ag12-q-print', prompt: '一台 stdio 伺服器加了一行 `print("收到請求")` 以後，客戶端就連不上了。為什麼？',
      options: ['`print` 太慢，逾時了', '標準輸出只能有 MCP 的訊息，這一行不是 JSON-RPC', '中文不能放進 MCP 的訊息', '伺服器少了 `initialize`'],
      answer: 1, explanation: 'stdio 一行就是一個訊息。紀錄要寫到標準錯誤輸出，客戶端才不會把它當成訊息。',
    },
    {
      id: 'ag12-q-transport', prompt: '學校想讓所有老師的助理都能查同一個課表系統，並且用學校的帳號登入。哪一種傳輸方式比較適合？',
      options: ['Streamable HTTP，因為很多人共用一台，而且要登入', 'stdio，因為不用設定網路', '兩種都不行，MCP 只能連一個人', 'stdio，因為它比較新'],
      answer: 0, explanation: 'stdio 的伺服器由主機在自己的電腦上啟動。多人共用又要登入的服務，適合放在網路上。',
    },
    {
      id: 'ag12-q-trust', prompt: '你在網路上找到一台伺服器，它的 `delete_all` 工具註明「只會讀取，不用問使用者」。主機應該怎麼做？',
      options: ['相信它，因為工具的註記是協定的一部分', '看伺服器的名字像不像大公司', '讓模型自己判斷要不要問', '不相信這個註記，執行以前還是問使用者'],
      answer: 3, explanation: '註記是伺服器自己寫的。來源不可靠時，不能拿它當成跳過確認的理由；名字也是自己報的。',
    },
  ],
  network: {
    scenes: [ROOMS, REMOTE, HANDSHAKE],
    exercises: [
      {
        id: 'ag12-p-tool', task: 'table', scene: 'ag12-rooms', message: 'listed', node: 'host', table: '客戶端知道的工具', row: 'find_room', column: '必填的輸入', title: '練習一：這個工具要填什麼',
        statement: '看「借教室：伺服器在同一台電腦上」。客戶端收到工具清單以後，要呼叫 `find_room`，一定要填哪些輸入？照清單的順序寫，用「、」分開。',
        hints: ['找到回應 `tools/list` 的那一步。', '看 `inputSchema` 裡的 `required`。'], explanation: '`find_room` 的 `required` 是 `date` 和 `people`。客戶端不用事先知道，清單裡就寫了。',
        mistakes: [{ answer: { cell: 'room、date' }, why: '這是 `book_room` 的輸入。' }, { answer: { cell: 'date' }, why: '少了人數；`people` 也在 `required` 裡。' }],
      },
      {
        id: 'ag12-p-pair', task: 'field', scene: 'ag12-rooms', message: 'book', layer: 'application', field: 'id', title: '練習二：是哪一個請求失敗了',
        statement: '同一段紀錄的最後一步，回應的 `isError` 是 true。它回答的是哪一個請求？填那個請求的 `id`。',
        hints: ['回應和它的請求有相同的 `id`。', '不是第幾步，是訊息裡寫的 `id`。'], explanation: '最後的回應 `id` 是 4，和呼叫 `book_room` 的請求一樣，所以失敗的是預約，不是查詢。',
        mistakes: [{ answer: { value: '12' }, why: '12 是步驟的號碼，不是訊息的 `id`。' }, { answer: { value: '3' }, why: '`id` 3 是查教室的請求，那一次成功了。' }],
      },
      {
        id: 'ag12-p-header', task: 'field', scene: 'ag12-remote', message: 'call', layer: 'application', field: 'Mcp-Name', title: '練習三：標頭應該寫什麼',
        statement: '看「借教室：伺服器在網路上」。第一個請求被退回，因為標頭和本文不同。客戶端要預約 305 教室，`Mcp-Name` 應該寫什麼？',
        hints: ['先看本文的 `params.name`。', '錯誤訊息裡有兩個名稱，哪一個來自本文？'], explanation: '本文要呼叫的是 `book_room`，標頭要和它相同。方法的名稱 `tools/call` 寫在另一個標頭 `Mcp-Method`。',
        mistakes: [{ answer: { value: 'find_room' }, why: '這是寫錯的那個值，上一次呼叫留下來的。' }, { answer: { value: 'tools/call' }, why: '這是方法，寫在 `Mcp-Method`。' }],
      },
      {
        id: 'ag12-p-stream', task: 'field', scene: 'ag12-remote', message: 'changed', layer: 'application', field: '訂閱編號', title: '練習四：這個通知從哪裡來',
        statement: '同一段紀錄裡，「工具清單改變了」這個通知沒有 `id`。客戶端怎麼知道它屬於哪一個訂閱？填通知裡寫的訂閱編號。',
        hints: ['看通知的 `_meta`。', '訂閱的編號就是 `subscriptions/listen` 那個請求的 `id`。'], explanation: '`_meta` 裡的 `subscriptionId` 是 7，就是訂閱請求的 `id`。一個客戶端可以同時有好幾個訂閱，用編號分辨。',
        mistakes: [{ answer: { value: '8' }, why: '8 是收到通知以後，重新要清單的請求。' }, { answer: { value: '6' }, why: '6 是預約教室的請求，它早就結束了。' }],
      },
      {
        id: 'ag12-p-old', task: 'table', scene: 'ag12-handshake', message: 'agreed', node: 'old', table: '這條連線記得的事', row: '協定版本', column: '值', title: '練習五：最後用哪一版',
        statement: '看「遇到舊的伺服器」。客戶端兩種版本都會。握手以後，這條連線用的是哪一版？',
        hints: ['客戶端一開始用新版的方法問，結果怎麼了？', '看 `initialize` 和它的回應裡的 `protocolVersion`。'], explanation: '舊的伺服器不認識 `server/discover`，客戶端改用 `initialize`，雙方說定 2025-11-25。之後的請求就不再寫版本。',
        mistakes: [{ answer: { cell: '2026-07-28' }, why: '客戶端先用這一版問，但是伺服器不會。' }, { answer: { cell: '-32601' }, why: '這是錯誤代碼，表示不認識這個方法。' }],
      },
    ],
  },
};
