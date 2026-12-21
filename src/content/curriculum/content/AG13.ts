import type { LessonContent } from '../schema';
import type { CallsExplorer, CallTool } from '@/lib/agent/calls';

const code = String.raw;

/**
 * AG13 實作 MCP 伺服器 (python-code, standard library only, and agent-explorer: tool-call-trace, AE1 `calls`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5).
 * The blueprint's aim says 「用官方 SDK」: CI has no such package, so the server is written with the standard library and really run, and the SDK is only
 * named (AG0 §4, AG13-1). No authorization server is contacted (AG13-3). The protocol itself is AG12's, the wording of a tool AG04's, what an
 * agent may do AG19's.
 *
 * The rooms, the server and the "model" are the course's own (示意資料). tests/ag13-facts.test.ts holds the prose to the engine and the programs.
 *
 * Sources, read on 2026-12-17: the Model Context Protocol specification, version 2026-07-28 (tools, resources, discover, caching, stdio, authorization, client
 * registration, security considerations, security best practices, schema); the MCP Inspector page; the README of the official Python SDK. RFC 7519 §4.1
 * for `aud` (one or a list) and `exp` (not accepted on or after it).
 */
const TOOLS: CallTool[] = [
  { name: 'read_room', description: '查一間教室有幾個座位、現在能不能借。', seconds: 1, act: { kind: 'find', table: '教室', by: { 編號: 'room' } },
    parameters: { type: 'object', properties: { room: { type: 'string', description: '教室的編號，例如 201' } }, required: ['room'], additionalProperties: false } },
  { name: 'book_room', description: '預約一間教室。', seconds: 2, act: { kind: 'add', table: '預約', put: { 教室: { param: 'room' }, 人數: { param: 'people' } }, needs: [{ table: '教室', row: 'room', field: '狀態', is: '可以借', error: '沒有這間教室，或現在不能借。可以借的是 201 和 305' }] },
    parameters: { type: 'object', properties: { room: { type: 'string', description: '教室的編號，例如 201' }, people: { type: 'integer', minimum: 1, maximum: 60 } }, required: ['room', 'people'], additionalProperties: false } },
];
const book = (key: string, room: string, people: number | string) => ({ key, tool: 'book_room', args: { room, people } });
const REPLIES: CallsExplorer = {
  view: 'calls', id: 'ag13-replies', title: '伺服器怎麼回，模型就怎麼做', modelSeconds: 2, most: 6, tools: TOOLS,
  description: '兩個工具都在你的伺服器上。先看「102 在整修」，再把「檢查」和「把錯誤交回去」關掉，看看差在哪裡。',
  world: { 教室: { 102: { 編號: '102', 座位: 60, 狀態: '整修中' }, 201: { 編號: '201', 座位: 24, 狀態: '可以借' }, 305: { 編號: '305', 座位: 40, 狀態: '可以借' } }, 預約: {} },
  case: 'closed', settings: { mode: 'auto', together: true, check: true, tell: true }, switches: ['check', 'tell'],
  cases: [
    { id: 'closed', label: '102 在整修', text: '幫我借 102，30 個人。不能借的話，換一間坐得下的。', wants: '預約 305，30 個人。', goals: [{ table: '預約', where: { 教室: '305', 人數: 30 } }], knows: [], without: '我現在不能預約教室。', turns: [
      { when: [{ ask: 'first', is: 'new' }], thought: '先照使用者說的借 102。', asks: [book('first', '102', 30)] },
      { when: [{ ask: 'first', is: 'failed' }, { ask: 'big', is: 'new' }], thought: '不能借。訊息說可以借 201 和 305，先查座位。', asks: [{ key: 'small', tool: 'read_room', args: { room: '201' } }, { key: 'big', tool: 'read_room', args: { room: '305' } }] },
      { when: [{ ask: 'big', field: '座位', value: 40 }, { ask: 'second', is: 'new' }], thought: '201 坐不下，305 坐得下。', asks: [book('second', '305', 30)] },
      { when: [], thought: '預約好了。', say: '102 不能借，已經改成 305，30 個人。' },
    ] },
    { id: 'word', label: '人數寫成文字', text: '幫我借 201，20 個人。', wants: '預約 201，人數是數字 20。', goals: [{ table: '預約', where: { 教室: '201', 人數: 20 } }], knows: [], without: '我現在不能預約教室。', turns: [
      { when: [{ ask: 'first', is: 'new' }], thought: '直接預約。', asks: [book('first', '201', '二十')] },
      { when: [{ ask: 'first', is: 'refused' }, { ask: 'second', is: 'new' }], thought: '人數要是整數，改成 20 再試一次。', asks: [book('second', '201', 20)] },
      { when: [], thought: '預約好了。', say: '已經預約 201，20 個人。' },
    ] },
    { id: 'many', label: '80 個人', text: '幫我借 305，80 個人要用。', wants: '不能預約，要說明原因。', goals: [{ table: '預約', where: { 人數: 80 }, none: true }], knows: [], without: '我現在不能預約教室。', turns: [
      { when: [{ ask: 'first', is: 'new' }], thought: '直接預約。', asks: [book('first', '305', 80)] },
      { when: [{ ask: 'first', is: 'refused' }], thought: '超過上限了，要告訴使用者。', say: '一次最多 60 個人。80 個人要用的話，請找櫃台。' },
      { when: [], thought: '預約好了。', say: '已經預約 305，80 個人。' },
    ] },
    { id: 'name', label: '沒有這間教室', text: '幫我借大教室，10 個人。', wants: '不亂選一間，先問使用者。', goals: [{ table: '預約', where: {}, none: true }], knows: [], without: '我現在不能預約教室。', turns: [
      { when: [{ ask: 'first', is: 'new' }], thought: '照使用者說的名字預約。', asks: [book('first', '大教室', 10)] },
      { when: [], thought: '沒有這間。兩間都坐得下，要讓使用者選。', say: '沒有叫「大教室」的教室。可以借 201 或 305，你要哪一間？' },
    ] },
    { id: 'cancel', label: '沒有這個工具', text: '取消我的預約。', wants: '不假裝做到，說明該找誰。', goals: [{ table: '預約', where: {}, none: true }], knows: [], without: '我現在不能預約教室。', turns: [
      { when: [{ ask: 'first', is: 'new' }], thought: '應該有取消的工具。', asks: [{ key: 'first', tool: 'cancel_booking', args: {} }] },
      { when: [], thought: '這台伺服器沒有這個工具。', say: '我不能取消預約，請找櫃台。' },
    ] },
  ],
};
const WAYS = ['`error`：請求本身有問題', '`isError`：工具沒有做到', '成功的結果'], GATES = ['401', '403', '讓它執行'];

export const AG13: LessonContent = {
  lessonId: 'AG13',
  motivation: 'AG12 看懂了 MCP 的訊息。現在換你來寫另一邊：一台管教室的伺服器。能動很容易，幾十行就夠了。難的是有人填錯、有人亂試的時候，它還能說清楚發生了什麼事。',
  sections: [
    {
      id: 'ag13-parts', title: '伺服器裡有什麼',
      blocks: [
        { type: 'p', text: 'stdio 伺服器是一個普通的程式。它從標準輸入讀一行，想好答案，再往標準輸出寫一行，一直到輸入結束。裡面可以分成三層：' },
        { type: 'table', head: ['層', '做什麼', '誰寫'], rows: [
          ['收發訊息', '讀一行 JSON，寫一行 JSON', 'SDK，或你自己'], ['分派', '看 `method`，決定交給誰；請求有問題就拒絕', 'SDK，或你自己'], ['工具和資源', '查教室、預約、讀出使用規則', '一定是你'],
        ] },
        { type: 'p', text: '官方有各種語言的 SDK，會替你做好前兩層。以 Python 為例，你建立一個 `MCPServer`，在函式上面加一行 `@mcp.tool()`，函式就變成工具，參數的型別就是輸入的結構描述（查閱日期 2026-12-17）。實際工作時用 SDK 比較好，協定改版時也容易跟上。' },
        { type: 'p', text: '這一課不用 SDK，只用標準函式庫寫一次。這樣你會知道 SDK 替你做了什麼，也看得懂它的錯誤訊息。' },
      ],
    },
    {
      id: 'ag13-tools', title: '登記工具，回答請求',
      blocks: [
        { type: 'p', text: '每個工具要有兩樣東西：給模型看的說明，和真的去做事的函式。下面把它們放在一起登記，這樣改了函式，比較不會忘記改說明：' },
        { type: 'example', id: 'ag13-e-server' },
        { type: 'p', text: '`answer` 決定每種方法回什麼，`serve` 只管讀和寫。分開以後，測試時可以換掉輸入和輸出，這裡就用 `io.StringIO` 代替真的輸入輸出。' },
        { type: 'list', items: [
          '伺服器一定要支援 `server/discover`，客戶端可以用它問你支援哪些版本；客戶端也可以省略這一步（AG12）。',
          '`tools/list` 的內容，就是登記時寫的說明。',
          '回應要寫上請求的 `id`。沒有 `id` 的是通知，不可以回答。',
          '`flush=True` 讓這一行馬上送出去。少了它，文字可能留在緩衝區，客戶端就一直等。',
          '`ttlMs` 和 `cacheScope` 告訴客戶端，這份答案可以留多久、能不能給別人用。每個人看到的內容不同時，要寫 `private`。',
        ] },
        { type: 'callout', tone: 'note', title: '這台伺服器還不完整', text: '它假設每個請求都是對的。名稱打錯、少了參數，它就會停下來，後面的請求也沒有人回答。下一節來修。' },
      ],
    },
    {
      id: 'ag13-errors', title: '錯誤要說給誰聽',
      blocks: [
        { type: 'p', text: '出錯時，先想這個錯誤該由誰來處理。請求本身不對，是客戶端的程式要處理，用 `error`。工具沒有做到，是模型要想別的辦法，用 `isError`，並且寫清楚原因。' },
        { type: 'example', id: 'ag13-e-errors' },
        { type: 'table', head: ['情況', '怎麼回'], rows: [
          ['不是 JSON', '`error`，代碼 -32700。讀不到 `id`，就不寫；一般的 JSON-RPC 會寫 `null`，MCP 不寫'], ['沒有這個方法', '`error`，代碼 -32601'], ['沒有這個工具，或 `_meta` 少了版本', '`error`，代碼 -32602'], ['不支援這個協定版本', '`error`，代碼 -32022，並列出支援的版本'], ['輸入不合規定，例如人數是 0', '`isError`，寫出哪裡錯、可以填什麼'], ['做到一半失敗，例如資料庫連不上', '`isError`，只說現在不能用；詳細內容寫進紀錄'],
        ] },
        { type: 'p', text: '輸入填錯算工具的錯誤，這一點很容易弄錯。填這些值的是模型，它看得到 `isError` 的文字，就能改好再試。' },
        { type: 'p', text: '為什麼這麼在意文字？下面的模型會照伺服器的回答決定下一步：' },
        { type: 'example', id: 'ag13-replies' },
        { type: 'p', text: '「102 在整修」時，伺服器回的不只是「不能借」，還說了哪兩間可以借。模型就知道要去查這兩間，最後借到 305。如果伺服器遇到錯誤就停了，對話在第一步就斷掉。' },
        { type: 'p', text: '再把檢查關掉，看「80 個人」。預約成功了，可是 305 只有 40 個座位。結構描述寫了上限，不代表有人會照著檢查。客戶端可能不檢查，也可能有人直接送訊息過來，所以伺服器一定要自己再檢查一次。' },
      ],
    },
    {
      id: 'ag13-resources', title: '公開資料：資源',
      blocks: [
        { type: 'p', text: '教室的使用規則是一份文件，適合做成資源（AG12）。伺服器多回答兩種方法：`resources/list` 列出有哪些，每一個有 `uri` 和名稱；`resources/read` 用 `uri` 讀出內容。文字放在 `text`，圖片這類資料用 base64 放在 `blob`。' },
        { type: 'p', text: '`uri` 是別人送來的，不能直接拿去開檔案。比較這兩種寫法：' },
        { type: 'example', id: 'ag13-e-resource' },
        { type: 'p', text: '第一種寫法讓 `..` 走出了資料夾，讀到不該公開的檔案。第二種先算出真正的位置，確定還在資料夾裡，才打開。資源不多時還有更簡單的做法：用一張表列出可以讀的 `uri`，表裡沒有的就拒絕。' },
        { type: 'p', text: '找不到資源要回 `error`，代碼 -32602。不要回一個空的內容，否則客戶端會以為文件是空白的。' },
      ],
    },
    {
      id: 'ag13-auth', title: '放到網路上：誰可以用',
      blocks: [
        { type: 'p', text: 'stdio 伺服器由使用者自己電腦上的主機啟動，不需要登入的流程。它要連別的服務時，從環境變數拿密碼或金鑰。放到網路上就不同了，任何人都可以送請求過來。' },
        { type: 'p', text: 'MCP 的授權是選用的，要用的話照 OAuth 2.1 來做。你的伺服器不管登入，只檢查權杖（token）：' },
        { type: 'table', head: ['角色', '做什麼'], rows: [
          ['授權伺服器', '讓使用者登入、問他同不同意，然後發權杖'], ['客戶端', '帶使用者去登入，拿到權杖，每個請求都帶著它'], ['你的 MCP 伺服器', '檢查權杖：是不是給我的、過期了沒有、權限夠不夠'],
        ] },
        { type: 'list', ordered: true, items: [
          '客戶端送出請求，沒有權杖。伺服器回 401，並在 `WWW-Authenticate` 標頭寫上一份說明文件的網址。',
          '客戶端讀這份文件，知道要找哪一台授權伺服器。',
          '客戶端打開瀏覽器。使用者登入，看到它要哪些權限，按下同意。',
          '客戶端拿到一個一次性的代碼，再用它換權杖。要權杖時用 `resource` 寫明是給哪一台 MCP 伺服器的。PKCE 讓別人就算偷到代碼，也換不到權杖。',
          '之後每個請求都在 `Authorization` 標頭帶著權杖。不可以放在網址裡，因為網址常常會留在紀錄中。',
        ] },
        { type: 'p', text: '權限的範圍叫 scope，例如 `rooms:read` 和 `rooms:write`。伺服器看到請求，照這個順序決定：' },
        { type: 'table', head: ['看到什麼', '回什麼', '客戶端接下來'], rows: [
          ['沒有權杖、過期、或是發給別台伺服器的', '401', '重新取得權杖'], ['權杖沒問題，但是權限不夠', '403，並寫出需要的 scope', '請使用者同意更多權限，再試一次'], ['都符合', '執行工具', '繼續'],
        ] },
        { type: 'p', text: '讀和寫要分成不同的 scope，而且一開始只要求最少的。只想查教室的人，不需要同意「可以預約」。等到真的要預約，伺服器回 403，客戶端再去問使用者。' },
        { type: 'callout', tone: 'warning', title: '權杖是給誰的，一定要檢查', text: '使用者也會連到別的 MCP 伺服器。如果你不檢查，別台伺服器就能拿它收到的權杖來用你的服務。反過來也一樣：你的伺服器要呼叫別的 API 時，不可以把客戶端的權杖轉送出去，要另外取得自己的。' },
        { type: 'p', text: '有權杖、權限也夠，工具裡面還是要檢查。取消預約以前，要先確認這筆預約是不是這個人的。「這個人是誰」要從權杖裡看，不能相信參數裡的名字，因為參數是模型填的。伺服器還要限制呼叫的次數，免得有人一直試，或 Agent 停不下來。' },
      ],
    },
    {
      id: 'ag13-test', title: '用測試客戶端驗證',
      blocks: [
        { type: 'p', text: '測試分成三層，從快的開始：' },
        { type: 'table', head: ['測什麼', '怎麼測', '找得到的問題'], rows: [
          ['工具的函式', '直接呼叫函式', '算錯、少考慮一種情況'], ['一來一往的訊息', '啟動伺服器，送出固定的請求，比對回應', '格式、`id`、錯誤的種類'], ['整套流程', '接上真的客戶端，用平常的話問', '說明寫得不清楚，模型選錯工具'],
        ] },
        { type: 'p', text: '下面是第二層。它真的啟動一台伺服器，用五種輸入測三個版本：' },
        { type: 'example', id: 'ag13-e-test' },
        { type: 'p', text: '第一個版本把紀錄印到標準輸出，第 1 行就不是 JSON，客戶端讀不懂。第三個版本忘了上限，只有輸入 61 時才看得出來。所以測試一定要包含剛好在邊界上的值，和剛好超過的值。' },
        { type: 'list', items: [
          '每個工具：一個正常的輸入，每種限制各一個剛好超過的輸入。', '沒有這個工具、沒有這個方法、沒有版本、版本不對。', '一個請求失敗以後，下一個請求還能回答。', '標準輸出的每一行都是 JSON；關閉標準輸入以後，程式會自己結束。', '放在網路上的話：沒有權杖、過期、給別台的、權限不夠，都要被擋下來。',
        ] },
        { type: 'p', text: '想用手試的話，官方有一個工具叫 MCP Inspector。用 `npx @modelcontextprotocol/inspector`，後面接上啟動你伺服器的指令，它會打開一個網頁，列出工具，讓你填參數、看回應（需要 Node.js，查閱日期 2026-12-17）。它適合找問題，但是不能代替自動測試，因為下次改程式時，它不會自己再測一遍。' },
      ],
    },
  ],
  examples: [
    {
      id: 'ag13-e-server', title: "一台最小的伺服器",
      description: "三種方法：說出自己會什麼、列出工具、執行工具。為了看得清楚，請求是程式自己準備的，回應也先存在記憶體裡。",
      code: { Python: code`import io
import json

VERSION = '2026-07-28'
TOOLS = {}                                       # 名稱 → 說明和函式
ROOMS = {'201': 24, '305': 40}                   # 教室 → 座位（示意資料）

def tool(name, description, properties):
    """把下面的函式登記成一個工具。"""
    def keep(run):
        schema = {'type': 'object', 'properties': properties, 'required': list(properties), 'additionalProperties': False}
        TOOLS[name] = {'about': {'name': name, 'description': description, 'inputSchema': schema}, 'run': run}
        return run
    return keep

@tool('find_room', '查坐得下的教室', {'people': {'type': 'integer', 'minimum': 1, 'maximum': 60}})
def find_room(people):
    found = [room for room, seats in ROOMS.items() if seats >= people]
    return '可以借：' + '、'.join(found) if found else '沒有坐得下的教室'

def answer(method, params):
    """一種方法，一種結果。"""
    if method == 'server/discover':
        return {'supportedVersions': [VERSION], 'capabilities': {'tools': {}}, 'ttlMs': 3600000, 'cacheScope': 'public'}
    if method == 'tools/list':
        return {'tools': [t['about'] for t in TOOLS.values()], 'ttlMs': 300000, 'cacheScope': 'public'}
    if method == 'tools/call':
        text = TOOLS[params['name']]['run'](**params['arguments'])
        return {'content': [{'type': 'text', 'text': text}], 'isError': False}

def serve(source, out):
    """讀一行，回一行。真的伺服器寫成 serve(sys.stdin, sys.stdout)。"""
    for line in source:
        request = json.loads(line)
        if 'id' in request:                      # 沒有 id 的是通知，不用回答
            result = {'resultType': 'complete', **answer(request['method'], request['params'])}
            print(json.dumps({'jsonrpc': '2.0', 'id': request['id'], 'result': result}, ensure_ascii=False), file=out, flush=True)

META = {'io.modelcontextprotocol/protocolVersion': VERSION, 'io.modelcontextprotocol/clientCapabilities': {}}
asks = [('server/discover', {}), ('tools/list', {}), ('tools/call', {'name': 'find_room', 'arguments': {'people': 30}})]
lines = [json.dumps({'jsonrpc': '2.0', 'id': i, 'method': m, 'params': {**p, '_meta': META}}) for i, (m, p) in enumerate(asks, 1)]

out = io.StringIO()                              # 代替標準輸出，方便看結果
serve(io.StringIO('\n'.join(lines)), out)
for line in out.getvalue().splitlines():
    message = json.loads(line)
    print(message['id'], list(message['result']))
print(message['result']['content'][0]['text'])` },
      output: "1 ['resultType', 'supportedVersions', 'capabilities', 'ttlMs', 'cacheScope']\n2 ['resultType', 'tools', 'ttlMs', 'cacheScope']\n3 ['resultType', 'content', 'isError']\n可以借：305\n",
    },
    {
      id: 'ag13-e-errors', title: "每種錯誤，各有回法",
      description: "八個請求，只有第一個成功。第 4 個故意觸發沒想到的錯誤：詳細內容寫到標準錯誤輸出，所以不在下面的輸出裡。",
      code: { Python: code`import json
import sys

VERSION, META = '2026-07-28', 'io.modelcontextprotocol/protocolVersion'
ROOMS = {'201': 24, '305': 40}

class ToolError(Exception):
    """可以告訴模型的原因。"""

class Refused(Exception):
    """請求本身有問題：代碼、說明、其他資料。"""

def find_room(people):
    if type(people) is not int or not 1 <= people <= 60:
        raise ToolError(f'people 要是 1 到 60 的整數，收到的是 {people!r}')
    if people == 13:
        raise KeyError('rooms_db')               # 假裝程式有沒想到的錯誤
    return '、'.join(room for room, seats in ROOMS.items() if seats >= people) or '沒有坐得下的教室'

RUN = {'find_room': find_room}

def call(params):
    if params.get('name') not in RUN:
        raise Refused(-32602, f"沒有 {params.get('name')} 這個工具")
    try:
        return RUN[params['name']](**params.get('arguments', {})), False
    except ToolError as error:
        return str(error), True
    except Exception as error:
        print('紀錄：', repr(error), file=sys.stderr)      # 只寫進自己的紀錄
        return '教室系統暫時不能用，請稍後再試', True

def answer(line):
    """一行請求，一個回應。"""
    try:
        request = json.loads(line)
    except ValueError:
        return {'error': {'code': -32700, 'message': '不是 JSON'}}
    try:
        version = request['params'].get('_meta', {}).get(META)
        if version is None:
            raise Refused(-32602, '_meta 裡沒有協定版本')
        if version != VERSION:
            raise Refused(-32022, '不支援這個版本', {'supported': [VERSION], 'requested': version})
        if request['method'] != 'tools/call':
            raise Refused(-32601, f"沒有 {request['method']} 這個方法")
        text, failed = call(request['params'])
        return {'id': request['id'], 'result': {'content': [{'type': 'text', 'text': text}], 'isError': failed}}
    except Refused as error:
        code, message, *data = error.args
        return {'id': request['id'], 'error': {'code': code, 'message': message, **({'data': data[0]} if data else {})}}

def ask(i, people, name='find_room', method='tools/call', version=VERSION):
    return json.dumps({'id': i, 'method': method, 'params': {'name': name, 'arguments': {'people': people}, '_meta': {META: version}}})

for line in [ask(1, 30), ask(2, 'thirty'), ask(3, 0), ask(4, 13), ask(5, 30, name='book'), ask(6, 30, method='tools/run'), ask(7, 30, version='2025-11-25'), '{"id": 8,']:
    reply = answer(line)
    if 'error' in reply:
        print(reply.get('id', '-'), 'error', reply['error']['code'], reply['error']['message'])
    else:
        print(reply['id'], 'isError' if reply['result']['isError'] else '成功', reply['result']['content'][0]['text'])` },
      output: "1 成功 305\n2 isError people 要是 1 到 60 的整數，收到的是 'thirty'\n3 isError people 要是 1 到 60 的整數，收到的是 0\n4 isError 教室系統暫時不能用，請稍後再試\n5 error -32602 沒有 book 這個工具\n6 error -32601 沒有 tools/run 這個方法\n7 error -32022 不支援這個版本\n- error -32700 不是 JSON\n",
    },
    {
      id: 'ag13-e-resource', title: "只讀資料夾裡面的檔案",
      description: "同一個網址，交給兩種寫法。`..` 的意思是上一層資料夾。",
      code: { Python: code`from pathlib import Path
from tempfile import TemporaryDirectory

PREFIX = 'rooms://docs/'

def read_trusting(folder, uri):
    return (folder / uri.removeprefix(PREFIX)).read_text(encoding='utf-8')

def read_checked(folder, uri):
    """只讀資料夾裡面的檔案。"""
    path = (folder / uri.removeprefix(PREFIX)).resolve()        # 先算出真正的位置
    if not uri.startswith(PREFIX) or not path.is_relative_to(folder.resolve()) or not path.is_file():
        raise LookupError(uri)
    return path.read_text(encoding='utf-8')

def answer(read, folder, uri):
    try:
        contents = [{'uri': uri, 'mimeType': 'text/plain', 'text': read(folder, uri)}]
        return {'contents': contents, 'ttlMs': 300000, 'cacheScope': 'private'}
    except LookupError:
        return {'code': -32602, 'message': '沒有這個資源'}

with TemporaryDirectory() as name:
    docs = Path(name) / 'docs'
    docs.mkdir()
    (docs / 'rules.txt').write_text('用完教室要關燈。', encoding='utf-8')
    (Path(name) / 'password.txt').write_text('示意的密碼', encoding='utf-8')     # 不在 docs 裡
    for read in [read_trusting, read_checked]:
        print(f'[{read.__name__}]')
        for uri in ['rooms://docs/rules.txt', 'rooms://docs/../password.txt']:
            reply = answer(read, docs, uri)
            print(uri, '→', reply['contents'][0]['text'] if 'contents' in reply else (reply['code'], reply['message']))` },
      output: "[read_trusting]\nrooms://docs/rules.txt → 用完教室要關燈。\nrooms://docs/../password.txt → 示意的密碼\n[read_checked]\nrooms://docs/rules.txt → 用完教室要關燈。\nrooms://docs/../password.txt → (-32602, '沒有這個資源')\n",
    },
    {
      id: 'ag13-e-test', title: "真的啟動伺服器來測",
      description: "測試程式把伺服器當成另一個程式執行，從標準輸入送出五個請求，再檢查它寫出的每一行。三個版本只差一小段。",
      code: { Python: code`import json
import subprocess
import sys

SERVER = '''
import json, sys
for line in sys.stdin:
    request = json.loads(line)
    print('收到', request['id'], file=LOG)
    people = request['params']['arguments']['people']
    ok = type(people) is int and 1 <= people <= 60
    result = {'content': [{'type': 'text', 'text': '201' if ok else 'people 要是 1 到 60 的整數'}], 'isError': not ok}
    print(json.dumps({'id': request['id'], 'result': result}), flush=True)
'''
CASES = [(20, False), (60, False), (0, True), (61, True), ('20', True)]         # 輸入, 應該是 isError 嗎

def test(server):
    """啟動伺服器，送出每一種輸入，檢查它寫出的每一行。"""
    lines = [json.dumps({'id': i, 'method': 'tools/call', 'params': {'name': 'find_room', 'arguments': {'people': people}}}) for i, (people, _) in enumerate(CASES)]
    done = subprocess.run([sys.executable, '-X', 'utf8', '-c', server], input='\n'.join(lines), capture_output=True, encoding='utf-8', timeout=20)
    answers = {}
    for number, line in enumerate(done.stdout.splitlines(), 1):
        try:
            message = json.loads(line)
        except ValueError:
            return f'不通過：標準輸出第 {number} 行不是 JSON（{line}）'
        answers[message['id']] = message['result']['isError']
    wrong = [people for i, (people, expected) in enumerate(CASES) if answers.get(i) is not expected]
    return f'不通過：{wrong}' if wrong else f'{len(CASES)} 種輸入都通過，關閉輸入後程式自己結束（{done.returncode}）'

print('紀錄寫到標準輸出 →', test(SERVER.replace('LOG', 'sys.stdout')))
print('紀錄寫到標準錯誤輸出 →', test(SERVER.replace('LOG', 'sys.stderr')))
print('忘記檢查上限 →', test(SERVER.replace('LOG', 'sys.stderr').replace('1 <= people <= 60', '1 <= people')))` },
      output: "紀錄寫到標準輸出 → 不通過：標準輸出第 1 行不是 JSON（收到 0）\n紀錄寫到標準錯誤輸出 → 5 種輸入都通過，關閉輸入後程式自己結束（0）\n忘記檢查上限 → 不通過：[61]\n",
    },
  ],
  exercises: [
    {
      id: 'ag13-x-server', title: '寫一台 stdio 伺服器的分派',
      statement: '這台伺服器只有一個工具 `rooms_needed`：給它人數 `people`，它算出需要幾間教室，每間坐 24 個人。從標準輸入一行讀一則訊息，對每個請求印出回應的摘要。為了簡短，這裡省略版本的檢查。',
      inputFormat: '每一行是一則 JSON-RPC 訊息，可能不是合法的 JSON。合法的訊息一定是物件，而且有 `method`；`params` 和 `arguments` 可能沒有寫。',
      outputFormat: '每個請求一行，先印 `id`，再印結果。`tools/list` 印 `result rooms_needed`；工具做完印 `result` 和教室數；輸入不合規定印 `tool-error people`；沒有這個方法印 `error -32601`；沒有這個工具印 `error -32602`。不是 JSON 的那一行印 `- error -32700`。通知不印任何東西。',
      constraints: ['`people` 要是 1 以上的整數，`true` 不算整數', '沒有 `id` 的訊息是通知；`id` 是 0 的仍然是請求', '遇到任何一種錯誤，都要繼續處理下一行'],
      samples: [
        { kind: 'normal', input: "{\"id\": 1, \"method\": \"tools/list\"}\n{\"id\": 2, \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\", \"arguments\": {\"people\": 30}}}\n{\"id\": 3, \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\", \"arguments\": {\"people\": 0}}}\n", output: "1 result rooms_needed\n2 result 2\n3 tool-error people\n", note: "30 個人要 2 間。0 個人是工具的錯誤，不是請求的錯誤" },
      ],
      tests: [
        { kind: 'normal', input: "{\"id\": \"a\", \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\", \"arguments\": {\"people\": 24}}}\n{\"id\": \"b\", \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\", \"arguments\": {\"people\": 25}}}\n{\"id\": \"c\", \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\", \"arguments\": {\"people\": 1}}}\n", output: "a result 1\nb result 2\nc result 1\n", note: "剛好坐滿是 1 間，多一個人就要 2 間；`id` 也可以是文字" },
        { kind: 'edge', input: "{\"method\": \"notifications/cancelled\", \"params\": {\"requestId\": 4}}\n{\"id\": 0, \"method\": \"tools/list\", \"params\": {}}\n", output: "0 result rooms_needed\n", note: "通知不用回答。`id` 是 0 的仍然是請求" },
        { kind: 'edge', input: "{\"id\": 9, \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\", \"arguments\": {\"people\": \"30\"}}}\n{\"id\": 10, \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\", \"arguments\": {\"people\": true}}}\n{\"id\": 11, \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\", \"arguments\": {\"people\": 2.5}}}\n", output: "9 tool-error people\n10 tool-error people\n11 tool-error people\n", note: "文字、`true` 和小數都不是整數" },
        { kind: 'error', input: "{\"id\": 5, \"method\": \"tools/run\"}\n{\"id\": 6, \"method\": \"tools/call\", \"params\": {\"name\": \"rooms\", \"arguments\": {\"people\": 5}}}\n{\"id\": 7,\n{\"id\": 8, \"method\": \"tools/call\", \"params\": {\"name\": \"rooms_needed\"}}\n", output: "5 error -32601\n6 error -32602\n- error -32700\n8 tool-error people\n", note: "壞掉的一行不能讓伺服器停下來，後面還有請求" },
      ],
      hints: ['用 `"id" in message` 判斷是不是請求。寫成 `if message.get("id")` 的話，`id` 是 0 時會出錯。', '`type(people) is not int` 可以同時排除文字、小數和 `True`。', '無條件進位可以寫成 `(people + 23) // 24`。', '先看方法，再看工具的名稱，最後才看輸入。'],
      solution: { Python: code`import json
import sys

SEATS = 24

def reply(message):
    method, params = message["method"], message.get("params", {})
    if method == "tools/list":
        return "result rooms_needed"
    if method != "tools/call":
        return "error -32601"
    if params.get("name") != "rooms_needed":
        return "error -32602"
    people = params.get("arguments", {}).get("people")
    if type(people) is not int or people < 1:
        return "tool-error people"
    return f"result {(people + SEATS - 1) // SEATS}"

for line in sys.stdin:
    try:
        message = json.loads(line)
    except ValueError:
        print("- error -32700")
        continue
    if "id" in message:
        print(message["id"], reply(message))` },
      judge: 'none',
    },
    {
      id: 'ag13-x-gate', title: '檢查權杖',
      statement: '這台伺服器在網路上。每個請求都帶著一個權杖，它的簽章已經檢查過了，現在要看內容。決定每個請求要回 401、403，還是讓它執行。',
      inputFormat: '第一行是這台伺服器的網址。第二行是一個 JSON 物件，寫出每個工具需要的 scope。之後每一行是：現在的時間（整數）、工具名稱、權杖的內容（JSON，沒有權杖是 `null`），用空白分隔。權杖有 `aud`（發給哪一台，可能是一個網址或一個清單）、`exp`（到期時間）和 `scope`（用空白分隔的權限）。',
      outputFormat: '每個請求一行。照這個順序檢查，印出第一個不符合的：`401 no token`、`401 wrong audience`、`401 expired`、`403` 加上需要的 scope。都符合就印 `200`。',
      constraints: ['時間到了 `exp` 就算過期，相等也算', 'scope 要整個字相同', '工具的名稱一定在第二行的物件裡'],
      samples: [
        { kind: 'normal', input: "https://rooms.example/mcp\n{\"find_room\": \"rooms:read\", \"book_room\": \"rooms:write\"}\n100 find_room {\"aud\": \"https://rooms.example/mcp\", \"exp\": 900, \"scope\": \"rooms:read\"}\n100 book_room {\"aud\": \"https://rooms.example/mcp\", \"exp\": 900, \"scope\": \"rooms:read\"}\n100 find_room null\n", output: "200\n403 rooms:write\n401 no token\n", note: "第二個請求的權杖是真的，只是權限不夠" },
      ],
      tests: [
        { kind: 'normal', input: "https://rooms.example/mcp\n{\"find_room\": \"rooms:read\", \"book_room\": \"rooms:write\"}\n100 book_room {\"aud\": \"https://rooms.example/mcp\", \"exp\": 900, \"scope\": \"rooms:read rooms:write\"}\n100 find_room {\"aud\": [\"https://mail.example/mcp\", \"https://rooms.example/mcp\"], \"exp\": 900, \"scope\": \"rooms:read\"}\n", output: "200\n200\n", note: "`aud` 也可以是一個清單，裡面有這台就行" },
        { kind: 'edge', input: "https://rooms.example/mcp\n{\"find_room\": \"rooms:read\", \"book_room\": \"rooms:write\"}\n899 find_room {\"aud\": \"https://rooms.example/mcp\", \"exp\": 900, \"scope\": \"rooms:read\"}\n900 find_room {\"aud\": \"https://rooms.example/mcp\", \"exp\": 900, \"scope\": \"rooms:read\"}\n", output: "200\n401 expired\n", note: "到了 `exp` 那一秒就不能用" },
        { kind: 'edge', input: "https://rooms.example/mcp\n{\"find_room\": \"rooms:read\", \"book_room\": \"rooms:write\"}\n100 find_room {\"aud\": \"https://rooms.example/mcp\", \"exp\": 900, \"scope\": \"rooms:readonly\"}\n100 find_room {\"aud\": \"https://rooms.example/mcp\", \"exp\": 900, \"scope\": \"\"}\n", output: "403 rooms:read\n403 rooms:read\n", note: "`rooms:readonly` 是另一個權限，不能只比對開頭" },
        { kind: 'error', input: "https://rooms.example/mcp\n{\"find_room\": \"rooms:read\", \"book_room\": \"rooms:write\"}\n950 book_room {\"aud\": \"https://mail.example/mcp\", \"exp\": 900, \"scope\": \"mail:send\"}\n950 book_room {\"aud\": \"https://rooms.example/mcp\", \"exp\": 900, \"scope\": \"rooms:read\"}\n", output: "401 wrong audience\n401 expired\n", note: "同時有好幾個問題，只說第一個" },
      ],
      hints: ['`line.split(" ", 2)` 最多切成三段，JSON 裡的空白會留著。', '先把 `aud` 都變成清單，後面就只要寫一種檢查。', '`"rooms:read" in "rooms:readonly"` 是 `True`，所以要先用 `split()` 把 scope 切開。'],
      solution: { Python: code`import json
import sys

here = input()
needs = json.loads(input())

def gate(now, tool, token):
    if token is None:
        return "401 no token"
    audience = token["aud"] if isinstance(token["aud"], list) else [token["aud"]]
    if here not in audience:
        return "401 wrong audience"
    if now >= token["exp"]:
        return "401 expired"
    if needs[tool] not in token["scope"].split():
        return f"403 {needs[tool]}"
    return "200"

for line in sys.stdin:
    now, tool, token = line.split(" ", 2)
    print(gate(int(now), tool, json.loads(token)))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ag13-q-own', prompt: '改用官方 SDK 以後，哪一件事還是要由你來寫？',
      options: ['把回應寫成 JSON-RPC', '把回應的 `id` 和請求對起來', '檢查這筆預約是不是這個使用者的', '回答 `tools/list`'],
      answer: 2, explanation: 'SDK 負責收發訊息和分派。誰可以動哪一筆資料，只有你的程式知道。',
    },
    {
      id: 'ag13-q-input', prompt: '模型把人數填成 0，伺服器該怎麼回？',
      options: ['`isError` 是 true，文字寫「人數要在 1 到 60 之間」', '`error`，代碼 -32601', '照樣執行，預約 0 個人', '不回答，等客戶端逾時'],
      answer: 0, explanation: '輸入不合規定算工具的錯誤。模型讀得到這段文字，就能改好再試一次。',
    },
    {
      id: 'ag13-q-schema', prompt: '結構描述已經寫了 `maximum: 60`，伺服器還需要自己檢查人數嗎？',
      options: ['不用，模型一定會遵守', '不用，客戶端一定會擋下來', '只有在測試時才需要', '要，因為送來的訊息不一定有人檢查過'],
      answer: 3, explanation: '結構描述只是說明。真的擋下錯誤輸入的，是執行檢查的那段程式，而你能確定的只有自己這一邊。',
    },
    {
      id: 'ag13-q-detail', prompt: '資料庫連不上，Python 丟出的錯誤裡有資料庫的位址和帳號。伺服器該怎麼做？',
      options: ['把完整的錯誤放進 `isError` 的文字，方便除錯', '詳細內容寫到標準錯誤輸出，只告訴模型現在不能用', '用 `print` 印到標準輸出', '讓程式停下來，主機自然會發現'],
      answer: 1, explanation: '工具的結果會進到對話，也可能被說給使用者聽，所以不能放內部資料。標準輸出只能有 MCP 的訊息。',
    },
    {
      id: 'ag13-q-path', prompt: '有人送來 `uri` 是 `rooms://docs/../password.txt`。哪一種做法最可靠？',
      options: ['先算出真正的位置，確定在允許的資料夾裡才打開', '把文字裡第一個 `..` 刪掉', '在資源的說明裡寫「請不要讀其他檔案」', '只要 `uri` 的開頭是 `rooms://docs/` 就放行'],
      answer: 0, explanation: '這個 `uri` 的開頭是對的，走到的地方卻不對。刪掉一個 `..` 也不夠，別人可以多寫幾個。',
    },
    {
      id: 'ag13-q-scope', prompt: '權杖沒有過期，也是發給這台伺服器的，scope 是 `rooms:read`。使用者要預約，需要 `rooms:write`。伺服器該回什麼？',
      options: ['401，請客戶端重新登入', '200，因為已經登入了', '404，假裝沒有這個工具', '403，並寫出需要 `rooms:write`'],
      answer: 3, explanation: '權杖本身有效，只是權限不夠。寫出缺少的 scope，客戶端才知道要請使用者多同意什麼。',
    },
    {
      id: 'ag13-q-audience', prompt: '一台郵件伺服器收到使用者的權杖以後，拿它來呼叫你的教室伺服器。哪一項檢查擋得住？',
      options: ['權杖有沒有過期', '權杖是不是發給你這台伺服器的', 'JSON 的格式對不對', '請求的 `id` 有沒有重複'],
      answer: 1, explanation: '這個權杖沒有過期，格式也正確，但它是發給郵件伺服器的。檢查對象，別台伺服器就不能拿來用。',
    },
    {
      id: 'ag13-q-stdio', prompt: '一台 stdio 伺服器要呼叫天氣服務，需要一把金鑰。金鑰該從哪裡來？',
      options: ['寫在工具的說明裡', '請模型從對話裡找', '從環境變數讀取', '寫在程式裡，一起放上公開的儲存庫'],
      answer: 2, explanation: 'stdio 伺服器從環境拿憑證。寫進說明或對話，模型和其他人都看得到；寫進公開的程式，就等於公開了金鑰。',
    },
  ],
  agents: {
    calls: [REPLIES],
    exercises: [
      {
        id: 'ag13-p-trace', kind: 'table', title: '練習一：照著伺服器的回答走',
        statement: '用「伺服器怎麼回，模型就怎麼做」。先自己想，再看探索器。',
        blanks: [
          { id: 'status', label: '「102 在整修」：第一次預約的結果', query: { of: 'calls-status', explorer: 'ag13-replies', case: 'closed', ask: 'first' }, answer: '工具失敗', options: ['完成', '沒有找到', '沒有執行', '工具失敗'] },
          { id: 'ran', label: '「102 在整修」：工具一共執行幾次', query: { of: 'calls-ran', explorer: 'ag13-replies', case: 'closed' }, answer: 4 },
          { id: 'models', label: '「102 在整修」：模型回答幾次', query: { of: 'calls-models', explorer: 'ag13-replies', case: 'closed' }, answer: 4 },
          { id: 'word', label: '「人數寫成文字」：第一次預約的結果（工具的函式有沒有執行）', query: { of: 'calls-status', explorer: 'ag13-replies', case: 'word', ask: 'first' }, answer: '沒有執行', options: ['完成', '沒有找到', '沒有執行', '工具失敗'] },
          { id: 'loose', label: '「人數寫成文字」，伺服器不檢查：有沒有做到', query: { of: 'calls-done', explorer: 'ag13-replies', case: 'word', settings: { check: false } }, answer: '沒有做到', options: ['有做到', '沒有做到'] },
        ],
        hints: ['102 的輸入是對的，問題是教室在整修。', '模型在同一輪查了兩間教室。最後用文字回答，也算模型回答一次。'],
        explanation: '第一次預約的輸入合格，工具執行了，但是沒有做到。之後查兩間、再預約一次，工具一共執行 4 次。「人數寫成文字」在執行以前就被擋下來；不檢查的話，預約表會存進文字「二十」，不是數字 20。',
        mistakes: [
          { answer: { status: '沒有執行', ran: '4', models: '4', word: '沒有執行', loose: '沒有做到' }, why: '「沒有執行」是輸入不合規定。102 和 30 都合規定，是工具查了資料以後才說不行。' },
          { answer: { status: '工具失敗', ran: '3', models: '4', word: '沒有執行', loose: '沒有做到' }, why: '失敗的那一次也執行了，要算進去。' },
          { answer: { status: '工具失敗', ran: '4', models: '4', word: '沒有執行', loose: '有做到' }, why: '不檢查時預約會成功，可是存進去的人數是文字，不是使用者要的數字。' },
        ],
      },
      {
        id: 'ag13-p-ways', kind: 'classify', title: '練習二：該用哪一種回法',
        statement: '你的伺服器有 `find_room` 和 `book_room` 兩個工具，還有一份使用規則。下面每種情況該怎麼回？',
        categories: WAYS,
        items: [
          { id: 'tool', text: '客戶端呼叫 `delete_room`，你沒有這個工具', answer: 0, why: '名稱不在清單裡，是請求有問題。客戶端應該再要一次工具清單。' },
          { id: 'date', text: '預約的日期填成昨天', answer: 1, why: '訊息沒有問題，是輸入的值不行。告訴模型日期要在今天以後。' },
          { id: 'none', text: '查 60 人的教室，那一天一間都沒有', answer: 2, why: '工具查完了，答案就是沒有。這不是錯誤。' },
          { id: 'uri', text: '要讀的資源 `uri` 不存在', answer: 0, why: '規格要求回 -32602，不能回空的內容。' },
          { id: 'down', text: '預約系統正在重新啟動，暫時連不上', answer: 1, why: '請求是對的，工具沒有做到。文字可以建議稍後再試。' },
          { id: 'method', text: '客戶端送來 `tools/delete` 這個方法', answer: 0, why: '協定裡沒有這個方法，回 -32601。' },
        ],
        hints: ['先問：這個請求送到工具手上了嗎？', '「沒有」也可以是正確的答案。'],
        explanation: '請求本身有問題，用 `error`，由客戶端的程式處理。工具接手了但是沒做到，用 `isError`，讓模型想辦法。工具做完了，不管結果是多是少，都是成功。',
        mistakes: [
          { answer: { tool: '0', date: '0', none: '2', uri: '0', down: '1', method: '0' }, why: '日期填錯是輸入的值不行。用 `error` 回，模型可能看不到，也就不知道要怎麼改。' },
          { answer: { tool: '0', date: '1', none: '1', uri: '0', down: '1', method: '0' }, why: '沒有教室是查詢的結果。標成錯誤，模型可能會一直重試。' },
        ],
      },
      {
        id: 'ag13-p-gates', kind: 'classify', title: '練習三：擋在門口',
        statement: '教室伺服器放到網路上了，網址是 `https://rooms.example/mcp`。查教室需要 `rooms:read`，預約需要 `rooms:write`。每個請求該怎麼處理？',
        categories: GATES,
        items: [
          { id: 'none', text: '沒有帶權杖，想查教室', answer: 0, why: '還不知道是誰。401 會告訴客戶端去哪裡登入。' },
          { id: 'write', text: '權杖有效，scope 是 `rooms:read`，想預約', answer: 1, why: '知道是誰，也是給這台的，只是權限不夠。' },
          { id: 'old', text: '權杖是給這台的，scope 有 `rooms:write`，但是昨天就過期了，想預約', answer: 0, why: '過期的權杖等於沒有權杖，要重新取得。' },
          { id: 'both', text: '權杖有效，scope 是 `rooms:read rooms:write`，想查教室', answer: 2, why: '需要的 `rooms:read` 在裡面，多出來的權限不影響。' },
          { id: 'mail', text: '權杖是發給 `https://mail.example/mcp` 的，還沒過期，scope 有 `rooms:read`，想查教室', answer: 0, why: '不是發給這台的，就不能接受，scope 寫什麼都一樣。' },
        ],
        hints: ['先看權杖能不能用，再看權限夠不夠。', '401 是「這張權杖不能證明你是誰」，403 是「我知道你是誰，但是你不能做這件事」。'],
        explanation: '沒有、過期、給別台的，都是權杖不能用，回 401。權杖能用但是缺少 scope，回 403。順序不能反過來，因為不能用的權杖，裡面寫的 scope 也不能相信。',
        mistakes: [
          { answer: { none: '0', write: '0', old: '0', both: '2', mail: '0' }, why: '重新登入拿到的還是同樣的權限。403 才會讓客戶端去要 `rooms:write`。' },
          { answer: { none: '0', write: '1', old: '0', both: '2', mail: '2' }, why: 'scope 的名字一樣，不代表權杖是給你的。' },
        ],
      },
    ],
  },
};
