import type { LessonContent } from '../schema';
import { characterTable } from '@/lib/llm/prompt';

const code = String.raw;

/**
 * LLM09 使用 LLM API. A python-code + llm-explorer lesson (prompt-lab: the call explorer of LLM-2c, docs/curriculum/
 * LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 C). Nothing is sent anywhere: the address is on example.com, the server is a function in the
 * program, no program waits, every key is a plain fake. The models, the prices, the field names and the answers are the course's own
 * (示意資料). The programs use the standard library only and were run to produce the outputs written here.
 * tests/llm09-facts.test.ts holds the prose to the engine.
 *
 * Sources: RFC 6585 §4 (429, Retry-After may be there), RFC 9110 §9.2.2 (a client does not repeat a request that is not idempotent by
 * itself, unless it knows that it is safe), MDN "400 Bad Request" (the same request gets the same error), "401", "503" and
 * "Retry-After" (a date or seconds), WHATWG HTML §9.2 (text/event-stream: data lines, the blank line, comments, an unfinished event).
 */
const SYSTEM = '用兩句話回答。', PROMPT = '圖書館週日開到幾點？', ANSWER = '週日開到下午五點，最後入館時間是四點半。還書箱全天開放。';

export const LLM09: LessonContent = {
  lessonId: 'LLM09',
  motivation: '圖書館的服務台要接上一個語言模型。模型不在自己的電腦裡，程式要透過網路請別人的伺服器代為計算。試用的第一天很順利，第二天卻出了四種狀況：回答少了一句、尖峰時間一直失敗、帳單比預期高，還有人把金鑰貼到公開的程式碼裡。這一課把呼叫的每一步拆開來看，讓程式遇到這些狀況時知道該怎麼辦。',
  sections: [
    {
      id: 'llm09-call', title: '一次呼叫：送出什麼，收到什麼',
      blocks: [
        { type: 'p', text: '呼叫 LLM API，就是用 HTTP 送出一個 POST 請求。標頭放金鑰，證明你是誰；內容是 JSON，寫明要用哪個模型，以及到目前為止的對話。' },
        { type: 'p', text: '對話放在 `messages` 裡，是一串訊息，每則有 `role` 和 `content`。`system` 是你訂的規則，`user` 是使用者說的話，`assistant` 是模型之前的回答。伺服器不會替你記得上一次聊了什麼，所以每次都要把需要的對話再送一次。' },
        { type: 'p', text: '換不同的上限和模型，看請求、回應、用量怎麼變。收到的回答由課程撰寫，頁面不會送出任何請求：' },
        { type: 'example', id: 'llm09-c-hours' },
        { type: 'p', text: '回應裡不只有文字，有三樣東西每次都要看：' },
        { type: 'table', head: ['欄位', '說明什麼', '不看會怎樣'], rows: [
          ['`text`', '模型寫的文字', '—'],
          ['`stop_reason`', '為什麼停下來：`end` 是寫完了，`limit` 是到了上限', '把不完整的回答當成完整的'],
          ['`usage`', '讀了幾個、寫了幾個 token', '收到帳單才知道用了多少'],
        ] },
        { type: 'p', text: '同一件事用 Python 寫。這裡的伺服器是程式裡的一個函式，會檢查請求，再傳回寫好的回應，所以不用金鑰、不連網路也能執行：' },
        { type: 'example', id: 'llm09-e-call' },
        { type: 'callout', tone: 'note', title: '各家的名稱不一樣', text: '這一課的網址、模型名稱和欄位名稱都是示範用的。每一家服務的寫法不同，有的 `system` 不放在訊息裡，有的上限欄位叫別的名字。觀念相同，實際的名稱要看你使用的服務的文件。官方 SDK 會幫你組請求、解析回應，做的事情和上面的程式一樣。' },
      ],
    },
    {
      id: 'llm09-settings', title: '上限、用量與費用',
      blocks: [
        { type: 'p', text: '請求裡最常調的是三個設定：用哪個模型、最多寫幾個 token、temperature 多少。temperature 控制選字有多隨機，LLM07 有詳細說明；查開放時間這種只有一個答案的問題，從 0 開始試。有些模型不開放調整它。' },
        { type: 'p', text: '上限設 12，回答停在「最後入」，一看就知道斷了。設 20 比較危險：文字剛好停在句號，讀起來很完整，其實少了還書箱那一句。只有 `stop_reason` 看得出差別：一個是 `limit`，一個是 `end`。被切斷時，用量只算到切斷的地方，費用也跟著變少。' },
        { type: 'p', text: '費用分成輸入和輸出兩部分，通常輸出比較貴。探索器的模型和價格都是示意的，不是任何一家的：小型模型每 100 萬個輸入 token 1 元、輸出 4 元，大型模型是 10 元和 40 元。完整回答一次，讀 17 個、寫 28 個：' },
        { type: 'table', head: ['', '算式', '一次', '一萬次'], rows: [
          ['小型', '(17 × 1 + 28 × 4) ÷ 1,000,000', '0.000129 元', '1.29 元'],
          ['大型', '(17 × 10 + 28 × 40) ÷ 1,000,000', '0.00129 元', '12.9 元'],
        ] },
        { type: 'list', items: [
          '輸出只有 28 個 token，卻占了小型模型費用的 87%。請模型簡短回答，常常比縮短提示更省。',
          '對話會越來越長。每次都要重送前面的內容，第十個問題的輸入可能是第一個的好幾倍。',
          '真正的服務還會算進角色標記等固定的 token，所以以 `usage` 為準，不要只用自己的估計。',
          '每次呼叫都記下時間、模型、用量和停止的原因。帳單變高時，才找得到是哪裡增加的。',
        ] },
        { type: 'callout', tone: 'warning', title: '「把上限調小，模型就會寫得短」', text: '上限只會切斷，模型不會因此先規劃一個短的回答。想要短，就在提示裡寫清楚，例如「用一句話回答」。上限是保險，用來避免意外寫得太長。' },
      ],
    },
    {
      id: 'llm09-stream', title: '串流：邊寫邊收',
      blocks: [
        { type: 'p', text: '長的回答可能要十幾秒。串流（streaming）讓伺服器寫好一小段就先送一小段，使用者很快就看到字開始出現。總時間沒有變短，只是不用對著空白等。最後收到的文字和用量，和一次收完整份回答是一樣的。' },
        { type: 'p', text: '常見的格式是 Server-Sent Events。內容是一行一行的文字：`data:` 開頭的是資料，空白行代表一個事件結束，冒號開頭的是註解，常用來保持連線。' },
        { type: 'example', id: 'llm09-e-stream' },
        { type: 'p', text: '第二次執行在中途斷線。畫面上已經有「週日開到」，看起來像正常的開頭，可是程式沒有收到帶著 `stop_reason` 的最後一個事件，所以知道它不完整。' },
        { type: 'list', items: [
          '網路送來的一塊，不一定剛好是一行或一個事件，也可能把一個中文字切成兩半。先存起來，湊滿一行再處理。',
          '要等整份 JSON 才能用的結果，例如要填進表格的資料，不需要串流。',
          '使用者關掉畫面時，也要中斷請求。不同的服務對中斷後的計費方式不同，要看文件。',
        ] },
      ],
    },
    {
      id: 'llm09-retry', title: '失敗時，該不該再試一次',
      blocks: [
        { type: 'p', text: '先看狀態碼。有些失敗等一下就好了，有些再送一百次也一樣。' },
        { type: 'table', head: ['狀況', '意思', '怎麼做'], rows: [
          ['400', '請求的內容有問題', '不重試。同樣的請求會得到同樣的錯誤，要修正程式'],
          ['401', '沒有有效的金鑰', '不重試。檢查金鑰'],
          ['429', '短時間內送太多，超過速率限制', '等一下再試，並放慢速度'],
          ['500、503', '伺服器出錯，或暫時無法服務', '等一下再試，次數要有上限'],
          ['逾時', '等太久沒有回應，不知道伺服器做了沒有', '可以重試，但可能重複計費，也要想清楚重做一次有沒有關係'],
        ] },
        { type: 'p', text: '這張表依 HTTP 標準與 MDN 的說明整理，查閱日期是 2026-12-16。各家服務的錯誤碼和處理方式不完全相同，例如額度用完時，有的也回 429，這時等再久都沒有用。要以你使用的服務的官方文件為準。' },
        { type: 'p', text: '等多久？固定每秒試一次，伺服器忙的時候只會更忙。常見的做法是指數退避（exponential backoff）：第一次等 1 秒，接著 2 秒、4 秒、8 秒，並設一個最長的等待時間。' },
        { type: 'p', text: '回應有時候會帶著 `Retry-After` 標頭，寫明幾秒之後，或到哪個時間點之後再試。有這個標頭時，至少要等那麼久。' },
        { type: 'example', id: 'llm09-r-library' },
        { type: 'p', text: '「尖峰時間」的第一次等了 3 秒，不是 1 秒，因為伺服器要求等 3 秒。第二次沒有要求，就照退避等 2 秒。第三次成功，一共花 6.2 秒，其中 5 秒在等待。' },
        { type: 'p', text: '「伺服器一直壞」試滿 4 次就放棄，並留下最後一個錯誤 500。放棄時要把錯誤告訴使用者，不能顯示成功，也不能顯示空白的回答。「第一次逾時」要特別小心：逾時只代表你沒有等到回應，伺服器可能已經把回答寫完了，也算了錢。再送一次成功，帳單上可能是兩次。' },
        { type: 'p', text: '再把等待方式換成「加上隨機」。如果一百支程式同時失敗，又都剛好等 1 秒，它們會在同一刻一起回來，伺服器又倒了。在 0 到該等的時間之間隨機選一個，就能把它們分開。這個隨機的部分叫 jitter。' },
        { type: 'example', id: 'llm09-e-retry' },
        { type: 'callout', tone: 'warning', title: 'POST 重送，可能做兩次', text: 'HTTP 的規則說，POST 這類請求不保證重做一次沒有影響，所以不要不加思考就自動重送。產生一段文字，重做一次最多是多付一次錢。如果這個請求還會寄信、下訂單，就可能寄兩封、訂兩份。有些服務可以在請求裡附一個不重複的編號，讓伺服器認出是同一件事。' },
        { type: 'callout', tone: 'tip', title: '先看 SDK 有沒有幫你重試', text: '很多官方 SDK 已經內建重試。如果外面再包一層，SDK 試 3 次、你的程式也試 3 次，最多會送出 9 次。留一層就好。' },
      ],
    },
    {
      id: 'llm09-key', title: '保護金鑰',
      blocks: [
        { type: 'p', text: '拿到金鑰的人，就能用你的帳號呼叫，費用由你付。所以金鑰要當成密碼看待，不寫在程式碼裡，也不放進 Git。金鑰只放在伺服器端，執行時才從環境變數，或專門保管密鑰的服務讀進來。' },
        { type: 'example', id: 'llm09-e-key' },
        { type: 'p', text: '沒有設定時馬上停下來，比拿著空白的金鑰去呼叫、再從 401 猜原因好得多。記錄裡只留最後四個字，分得出是哪一把就夠了。' },
        { type: 'list', items: [
          '金鑰不能放進網頁或手機 App。使用者打開瀏覽器的開發工具就看得到，壓縮或改名都藏不住。讓網頁呼叫你自己的伺服器，再由伺服器帶著金鑰去呼叫。',
          '你自己的伺服器也要檢查使用者是誰、一天可以用幾次，否則別人不用拿到金鑰，也能一直花你的錢。',
          '開發、測試、正式環境用不同的金鑰，並設定用量上限。出事時影響比較小。',
          '日誌不要寫下完整的標頭。錯誤訊息和畫面截圖也常常帶著金鑰。',
        ] },
        { type: 'callout', tone: 'warning', title: '金鑰外洩了，先撤銷', text: '從程式碼刪掉還不夠，Git 的歷史裡還找得到，別人也可能已經複製了。第一步是到服務的後台撤銷這把金鑰，再發一把新的換上，最後檢查這段時間的用量。' },
      ],
    },
    {
      id: 'llm09-check', title: '上線前的檢查',
      blocks: [
        { type: 'p', text: '回頭看服務台的四種狀況，現在都有對應的做法：' },
        { type: 'table', head: ['狀況', '原因', '程式要做的事'], rows: [
          ['回答少了一句', '到了輸出上限，文字剛好停在句號', '檢查 `stop_reason`，不是 `end` 就不當成完整的回答'],
          ['尖峰時間一直失敗', '429，又馬上重送', '照 `Retry-After` 和指數退避等待，次數有上限'],
          ['帳單太高', '回答太長，對話一直累積', '記錄 `usage`，要求簡短，只送需要的對話'],
          ['金鑰公開了', '寫在程式碼裡', '撤銷重發，改從環境變數讀取'],
        ] },
        { type: 'p', text: '還有一件事，程式做得再穩也保證不了：回答的內容可能是錯的。狀態碼 200 只代表呼叫成功。開放時間這類事實，要有正確的資料來源可以核對。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm09-e-call', title: '組出請求，解析回應',
      description: '用假的伺服器走完一次呼叫：組出標頭和 JSON，檢查狀態碼，再取出文字、停止的原因和用量。最後故意送出空的訊息，看錯誤長什麼樣子。',
      code: { Python: code`import json

URL = 'https://api.example.com/v1/chat'     # 虛構的網址，程式不會連上網路

def build(key, messages, max_output=200, temperature=0):
    """一次呼叫要送出的東西：標頭說明身分與格式，內容是 JSON。"""
    headers = {'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'}
    body = {'model': 'small', 'messages': messages, 'max_output_tokens': max_output, 'temperature': temperature}
    return headers, json.dumps(body, ensure_ascii=False)

def fake_server(headers, body):
    """假的伺服器：檢查請求，再回傳課程寫好的回應。"""
    if not headers.get('Authorization', '').startswith('Bearer '):
        return 401, '{"error": "missing key"}'
    if not json.loads(body).get('messages'):
        return 400, '{"error": "messages is empty"}'
    reply = {'text': '週日開到下午五點。', 'stop_reason': 'end', 'usage': {'input_tokens': 17, 'output_tokens': 9}}
    return 200, json.dumps(reply, ensure_ascii=False)

def ask(key, messages):
    status, text = fake_server(*build(key, messages))
    data = json.loads(text)
    if status != 200:
        raise RuntimeError(f'{status}: {data["error"]}')
    return data

messages = [
    {'role': 'system', 'content': '用兩句話回答。'},
    {'role': 'user', 'content': '圖書館週日開到幾點？'},
]
reply = ask('fake-key-for-lesson', messages)
print('回答：', reply['text'])
print('停止的原因：', reply['stop_reason'])
print('用量：', reply['usage']['input_tokens'], '+', reply['usage']['output_tokens'])

try:
    ask('fake-key-for-lesson', [])
except RuntimeError as error:
    print('錯誤：', error)` },
      output: '回答： 週日開到下午五點。\n停止的原因： end\n用量： 17 + 9\n錯誤： 400: messages is empty\n',
    },
    {
      id: 'llm09-e-stream', title: '讀串流的事件',
      description: '把一行一行的內容組成事件，邊收邊接上文字。第二次只給前五行，模擬連線中斷。',
      code: { Python: code`import json

# 伺服器一行一行送來的內容（課程撰寫）
LINES = [
    ': 保持連線',
    'data: {"text": "週日"}', '',
    'data: {"text": "開到"}', '',
    'data: {"text": "下午五點。"}', '',
    'data: {"stop_reason": "end", "output_tokens": 9}', '',
]

def events(lines):
    """把一行一行的內容組成事件：空白行代表一個事件結束。"""
    data = []
    for line in lines:
        if line == '':
            if data:
                yield json.loads('\n'.join(data))
            data = []
        elif line.startswith('data:'):
            data.append(line[5:].removeprefix(' '))
        # 冒號開頭的是註解，其他欄位這裡用不到

def read(lines):
    text, last = '', None
    for event in events(lines):
        if 'text' in event:
            text += event['text']
            print('  目前：', text)
        else:
            last = event
    return text, last

print('正常結束')
text, last = read(LINES)
print('  停止的原因：', last['stop_reason'])

print('中途斷線')
text, last = read(LINES[:5])
print('  沒有收到結束的事件，內容不完整' if last is None else '  完整')` },
      output: '正常結束\n  目前： 週日\n  目前： 週日開到\n  目前： 週日開到下午五點。\n  停止的原因： end\n中途斷線\n  目前： 週日\n  目前： 週日開到\n  沒有收到結束的事件，內容不完整\n',
    },
    {
      id: 'llm09-e-retry', title: '等待與重試',
      description: '三種伺服器：忙一下就好、一直壞、金鑰錯誤。程式只記下該等幾秒，沒有真的等待。真正使用時，可以把等待改成 random.uniform(0, wait)，加上隨機的部分；伺服器要求的秒數仍然是下限。',
      code: { Python: code`RETRY = {429, 500, 503}                     # 等一下再試，可能會成功

def call(server, attempts=4, base=1, cap=8):
    """呼叫到成功為止。不真的等待，只記下該等幾秒。"""
    waited = 0
    for n in range(1, attempts + 1):
        status, after = server(n)
        if status == 200:
            return f'第 {n} 次成功，共等 {waited} 秒'
        if status not in RETRY:
            return f'{status}：請求本身有問題，不重試'
        if n == attempts:
            return f'{status}：試了 {n} 次，放棄，共等 {waited} 秒'
        wait = max(min(cap, base * 2 ** (n - 1)), after)
        print(f'  第 {n} 次得到 {status}，等 {wait} 秒')
        waited += wait                      # 真正的程式在這裡 time.sleep(wait)

def server(*replies):
    """照順序回答的假伺服器；最後一個回答會一直重複。"""
    return lambda n: replies[min(n, len(replies)) - 1]

print('尖峰時間')
print(' ', call(server((429, 3), (503, 0), (200, 0))))
print('伺服器一直壞')
print(' ', call(server((500, 0))))
print('金鑰錯誤')
print(' ', call(server((401, 0))))` },
      output: '尖峰時間\n  第 1 次得到 429，等 3 秒\n  第 2 次得到 503，等 2 秒\n  第 3 次成功，共等 5 秒\n伺服器一直壞\n  第 1 次得到 500，等 1 秒\n  第 2 次得到 500，等 2 秒\n  第 3 次得到 500，等 4 秒\n  500：試了 4 次，放棄，共等 7 秒\n金鑰錯誤\n  401：請求本身有問題，不重試\n',
    },
    {
      id: 'llm09-e-key', title: '從環境變數讀金鑰',
      description: '示範時把一個字典當成環境變數傳進去，裡面是明顯的假金鑰。真正使用時不用傳，函式會讀 os.environ。',
      code: { Python: code`import os

def read_key(env=os.environ):
    """從環境變數讀金鑰；沒有就馬上停，不要拿空的金鑰去呼叫。"""
    key = env.get('LLM_API_KEY', '').strip()
    if not key:
        raise SystemExit('請先設定環境變數 LLM_API_KEY')
    return key

def masked(key):
    """記錄裡只留最後四個字，夠用來分辨是哪一把。"""
    return '****' + key[-4:] if len(key) >= 12 else '****'

key = read_key({'LLM_API_KEY': 'fake-key-for-lesson-0001'})   # 示範用的假值
print('使用的金鑰：', masked(key))

try:
    read_key({})
except SystemExit as stop:
    print('停止：', stop)` },
      output: '使用的金鑰： ****0001\n停止： 請先設定環境變數 LLM_API_KEY\n',
    },
  ],
  exercises: [
    {
      id: 'llm09-x-stream', title: '接起串流的回答',
      statement: '讀入伺服器用 Server-Sent Events 送來的內容，把文字接起來，並判斷有沒有正常結束。每個事件的資料是 JSON：有 `text` 的是一段文字，有 `stop_reason` 的是最後一個事件。',
      inputFormat: '多行文字。`data:` 開頭的是資料，後面可能有一個空白。空白行代表一個事件結束。冒號開頭的是註解。',
      outputFormat: '第一行印 `text` 和接起來的文字，沒有文字時印 `text (none)`。第二行印 `stop` 和停止的原因，沒有收到時印 `stop connection lost`。',
      constraints: ['一個事件可以有好幾行 `data:`，要用換行接起來再解析', '最後的事件如果沒有空白行結束，就不算收到'],
      samples: [
        { kind: 'normal', input: 'data: {"text": "Open"}\n\n: keep-alive\n\ndata: {"text": " until 5."}\n\ndata: {"stop_reason": "end"}\n\n', output: 'text Open until 5.\nstop end\n', note: '中間的註解只是用來保持連線' },
      ],
      tests: [
        { kind: 'normal', input: 'data:{"text": "a: b"}\n\ndata: {"stop_reason": "limit"}\n\n', output: 'text a: b\nstop limit\n', note: '`data:` 後面沒有空白也可以；文字裡的冒號要保留' },
        { kind: 'edge', input: 'data: {"text":\ndata: "two lines"}\n\ndata: {"stop_reason": "end"}\n\n', output: 'text two lines\nstop end\n', note: '同一個事件的資料分成兩行' },
        { kind: 'error', input: 'data: {"text": "Open"}\n\ndata: {"text": " until"}\n', output: 'text Open\nstop connection lost\n', note: '第二個事件沒有空白行結束，不能算' },
        { kind: 'error', input: ': hello\n\n', output: 'text (none)\nstop connection lost\n', note: '只有註解，沒有任何資料' },
      ],
      hints: ['先把 `data:` 的內容放進清單，遇到空白行才解析。', '遇到空白行時，清單可能是空的，例如註解後面的空白行。', '檔案讀完不等於遇到空白行，還沒結束的事件要丟掉。', '`line[5:].removeprefix(" ")` 只會拿掉一個空白。'],
      solution: { Python: code`import json
import sys

text, last, data = "", None, []
for line in sys.stdin:
    line = line.rstrip("\n")
    if line == "":
        if data:
            event = json.loads("\n".join(data))
            if "text" in event:
                text += event["text"]
            else:
                last = event
        data = []
    elif line.startswith("data:"):
        data.append(line[5:].removeprefix(" "))
print("text", text or "(none)")
print("stop", last["stop_reason"] if last else "connection lost")` },
      judge: 'none',
    },
    {
      id: 'llm09-x-retry', title: '決定要等幾秒',
      statement: '伺服器每一次的回答都已經記錄下來。照指數退避算出每次要等幾秒，並決定什麼時候停。第 n 次失敗後等 base × 2 的 (n − 1) 次方秒，最多 cap 秒；伺服器有要求秒數時，至少等那麼久。',
      inputFormat: '第一行是三個整數：最多試幾次、base、cap。第二行是每次的狀態碼，用空白分隔；`429:3` 表示 429，並要求等 3 秒。',
      outputFormat: '每次等待印 `wait` 和秒數。成功時印 `ok`、第幾次、總共等幾秒；不該重試時印 `refused`、狀態碼、總共等幾秒；次數用完時印 `gave up`、試了幾次、總共等幾秒。',
      constraints: ['只有 429、500、503 可以重試', '第一次呼叫也算一次', '最後一次失敗之後不用再等'],
      samples: [
        { kind: 'normal', input: '4 1 8\n429:3 503 200\n', output: 'wait 3\nwait 2\nok 3 5\n', note: '第一次本來等 1 秒，伺服器要求 3 秒' },
      ],
      tests: [
        { kind: 'normal', input: '5 1 4\n500 500 500 500 200\n', output: 'wait 1\nwait 2\nwait 4\nwait 4\nok 5 11\n', note: '第四次本來是 8 秒，但最多等 4 秒' },
        { kind: 'edge', input: '3 2 5\n500 500 500\n', output: 'wait 2\nwait 4\ngave up 3 6\n', note: '第三次失敗後就放棄，不再等' },
        { kind: 'edge', input: '1 1 8\n503:9\n', output: 'gave up 1 0\n', note: '只能試一次' },
        { kind: 'error', input: '4 1 8\n401\n', output: 'refused 401 0\n', note: '金鑰錯誤，重試沒有用' },
        { kind: 'error', input: '4 2 8\n429:1 400\n', output: 'wait 2\nrefused 400 2\n', note: '要求的 1 秒比退避的 2 秒短，等 2 秒' },
      ],
      hints: ['先處理成功和不能重試的狀態碼，再檢查次數。', '先用 cap 限制退避的秒數，再和伺服器要求的秒數取大的。', '`429:3` 可以用 `split(":")` 切開。'],
      solution: { Python: code`attempts, base, cap = (int(v) for v in input().split())
replies = [tuple(int(v) for v in word.split(":")) for word in input().split()]
waited = 0
for n, (status, *after) in enumerate(replies, 1):
    if status == 200:
        print("ok", n, waited)
        break
    if status not in (429, 500, 503):
        print("refused", status, waited)
        break
    if n == attempts:
        print("gave up", n, waited)
        break
    wait = max(min(cap, base * 2 ** (n - 1)), *after, 0)
    print("wait", wait)
    waited += wait` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm09-q-memory', prompt: '使用者先問「圖書館週日開到幾點？」，再問「那週一呢？」。第二次呼叫只送出「那週一呢？」，最可能發生什麼事？',
      options: ['伺服器自動補上前面的對話', '模型不知道在問什麼，因為前面的對話沒有一起送', '回傳 401', '費用變成兩倍'],
      answer: 1, explanation: '每次呼叫都是獨立的。需要的對話要由你的程式放進 messages 一起送。',
    },
    {
      id: 'llm09-q-stop', prompt: '回應的文字停在句號，讀起來很完整。怎麼確定模型真的寫完了？',
      options: ['看文字有沒有超過一句', '看狀態碼是不是 200', '看用量是不是偶數', '看停止的原因是不是正常結束'],
      answer: 3, explanation: '文字可能剛好在句號被切斷。狀態碼 200 只代表呼叫成功，停止的原因才說明是寫完了，還是到了上限。',
    },
    {
      id: 'llm09-q-400', prompt: '程式收到 400，最適合怎麼處理？',
      options: ['記下錯誤並停止，修正請求的內容', '等 1 秒再送同樣的請求', '換一把金鑰', '一直重試到成功'],
      answer: 0, explanation: '400 表示請求本身有問題，原封不動再送一次，會得到同樣的錯誤。',
    },
    {
      id: 'llm09-q-after', prompt: '收到 429，標頭寫著 `Retry-After: 20`。照指數退避，這次該等 4 秒。程式應該等多久？',
      options: ['4 秒', '12 秒', '20 秒以上', '不用等，換一個模型馬上再送'],
      answer: 2, explanation: '伺服器要求的時間是下限。只等 4 秒，很可能又被擋下來。',
    },
    {
      id: 'llm09-q-jitter', prompt: '為什麼等待的時間要加上隨機的部分？',
      options: ['讓模型的回答比較多樣', '讓很多程式不會在同一刻一起重試', '讓每次等待都比較長', '避免金鑰被猜到'],
      answer: 1, explanation: '同時失敗的程式如果都等一樣久，就會一起回來，又造成一次尖峰。隨機的時間能把它們分散。',
    },
    {
      id: 'llm09-q-stream', prompt: '改用串流之後，哪一件事會改變？',
      options: ['總共的 token 變少', '模型的答案變得比較正確', '不需要檢查停止的原因', '使用者比較早看到第一段文字'],
      answer: 3, explanation: '串流改變的是什麼時候送達。寫的內容一樣多，中途也可能斷線，所以更要確認有沒有收到結束的事件。',
    },
    {
      id: 'llm09-q-browser', prompt: '網頁要使用語言模型。金鑰應該放在哪裡？',
      options: ['自己的伺服器，由它代替網頁去呼叫', '網頁的 JavaScript，再把程式碼壓縮', '網頁的隱藏欄位', '網址的參數'],
      answer: 0, explanation: '送到瀏覽器的東西，使用者都看得到。金鑰留在伺服器，並由伺服器檢查是誰在用、用了多少。',
    },
    {
      id: 'llm09-q-leak', prompt: '有人把金鑰推上公開的 Git 儲存庫，五分鐘後發現了。第一件事該做什麼？',
      options: ['刪掉那一行，再推一次', '把儲存庫改成私人的', '到服務的後台撤銷這把金鑰', '等月底看帳單有沒有異常'],
      answer: 2, explanation: '金鑰可能已經被複製，歷史紀錄裡也還在。只有撤銷能讓它馬上失效，之後再換新的，並檢查用量。',
    },
  ],
  llm: {
    calls: [
      {
        view: 'call', id: 'llm09-c-hours', title: '問開放時間',
        description: '先看完整的回答，再把上限改成 20 和 12，比較文字和停止的原因。接著換模型，看一萬次的費用。為了方便數，這裡一個中文字就是一個 token。',
        table: characterTable([SYSTEM, PROMPT, ANSWER]),
        models: [{ id: 'small', label: '小型', input: 1, output: 4 }, { id: 'large', label: '大型', input: 10, output: 40 }], model: 'small',
        system: SYSTEM, prompt: PROMPT, answer: ANSWER, limits: [12, 20, 40], limit: 40,
      },
      {
        view: 'retry', id: 'llm09-r-library', title: '服務台的重試時間軸',
        description: '選一種伺服器的狀況，再改最多試幾次和等待的方式。看每次等多久、是誰決定的，以及最後有沒有成功。',
        servers: [
          { id: 'busy', label: '尖峰時間', replies: [{ status: 429, took: 100, after: 3 }, { status: 503, took: 200 }, { status: 200, took: 900 }] },
          { id: 'down', label: '伺服器一直壞', replies: [{ status: 500, took: 200 }] },
          { id: 'slow', label: '第一次逾時', replies: [{ status: 'timeout', took: 10000 }, { status: 200, took: 900 }] },
          { id: 'key', label: '金鑰錯誤', replies: [{ status: 401, took: 100 }] },
        ], server: 'busy',
        attempts: [1, 2, 4, 6], policy: { attempts: 4, wait: 'exponential', base: 1000, cap: 8000 }, seed: 7,
      },
    ],
    exercises: [
      {
        id: 'llm09-p-cost', kind: 'table', title: '練習：讀回應，算費用',
        statement: '用「問開放時間」。前兩格把上限設成 20；第三格把上限設回 40，用大型模型。',
        blanks: [
          { id: 'output', label: '上限 20：輸出幾個 token', query: { of: 'call-output', explorer: 'llm09-c-hours', limit: 20 }, answer: 20 },
          { id: 'stop', label: '上限 20：停止的原因（寫 end 或 limit）', query: { of: 'call-stop', explorer: 'llm09-c-hours', limit: 20 }, answer: 'limit' },
          { id: 'cost', label: '上限 40、大型模型：一萬次共幾元', query: { of: 'call-cost', explorer: 'llm09-c-hours', limit: 40, model: 'large', calls: 10000 }, answer: 12.9, tolerance: 0.05 },
        ],
        hints: ['文字停在句號，不代表寫完了。', '一次是 (17 × 10 + 28 × 40) ÷ 1,000,000 元。'],
        explanation: '上限 20 時剛好寫完第二個短句，停止的原因仍然是 limit，後面還有 8 個 token。大型模型一次 1,290 ÷ 1,000,000 = 0.00129 元，一萬次是 12.9 元。',
        mistakes: [
          { answer: { output: '20', stop: 'end', cost: '12.9' }, why: '句號不能當成寫完的證據，要看停止的原因。' },
          { answer: { output: '20', stop: 'limit', cost: '1.29' }, why: '這是小型模型的費用。' },
          { answer: { output: '20', stop: 'limit', cost: '18' }, why: '輸入和輸出的價格不同，不能把 45 個 token 都用輸出的價格算。' },
        ],
      },
      {
        id: 'llm09-p-wait', kind: 'table', title: '練習：重試要等多久',
        statement: '用「服務台的重試時間軸」，最多試 4 次，等待方式是指數退避。先自己算，再核對。',
        blanks: [
          { id: 'busy', label: '尖峰時間：總共等待幾秒', query: { of: 'retry-waited', explorer: 'llm09-r-library', server: 'busy' }, answer: 5, tolerance: 0.01 },
          { id: 'down', label: '伺服器一直壞：總共等待幾秒', query: { of: 'retry-waited', explorer: 'llm09-r-library', server: 'down' }, answer: 7, tolerance: 0.01 },
          { id: 'key', label: '金鑰錯誤：總共呼叫幾次', query: { of: 'retry-attempts', explorer: 'llm09-r-library', server: 'key' }, answer: 1 },
        ],
        hints: ['尖峰時間的第一次，伺服器要求等 3 秒。', '試 4 次，中間只有 3 次等待。'],
        explanation: '尖峰時間是 3 + 2 = 5 秒。伺服器一直壞是 1 + 2 + 4 = 7 秒，第四次失敗就放棄，不再等。金鑰錯誤不重試，只呼叫 1 次。',
        mistakes: [
          { answer: { busy: '3', down: '7', key: '1' }, why: '只用了 1 + 2，沒有照伺服器要求的 3 秒等。' },
          { answer: { busy: '5', down: '15', key: '1' }, why: '多等了一次 8 秒。最後一次失敗之後就放棄了。' },
          { answer: { busy: '5', down: '7', key: '4' }, why: '401 重送也不會成功，第一次就該停下來。' },
        ],
      },
    ],
  },
};
