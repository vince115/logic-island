import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * OPS02 以 API 提供 AI 服務 (python-code: Python only, standard library, no visualization). The model in every program is
 * tiny-gen-1, a deterministic teaching stub (it returns the prompt's words in reverse order), not real LLM inference.
 * Time comes from an injected fake clock (no time.sleep, no real clock), so every program prints the same output on
 * every run and under PYTHONHASHSEED 0 and 1. The WSGI applications are called in-process with environ dicts built by
 * hand and a start_response that records the status and headers. Every example output and every exercise output below
 * was produced by running the program; tests/curriculum-code.test.ts runs them again and compares.
 */
export const OPS02: LessonContent = {
  lessonId: 'OPS02',
  motivation: '筆記本裡能跑的 `generate(prompt)` 函式，別人沒辦法直接使用：手機 App、網頁前端、另一個團隊的服務，都要透過網路、用事先約定好的格式來呼叫它。把模型包成 HTTP 推論端點之後，才會遇到真正上線的問題：使用者送來缺欄位、型別錯誤或超長的 JSON 怎麼回應；生成要好幾秒時，怎麼讓使用者不要盯著空白畫面；模型卡住時請求要等多久；模型還在載入時，負載平衡器該不該把流量送進來。本課用 Python 標準函式庫的 WSGI 把一個教學模擬的文字生成模型 `tiny-gen-1` 包成服務，逐一加上輸入驗證、SSE 串流、逾時與健康檢查，並在同一支程式中直接呼叫它，印出狀態列、標頭與內容，看懂一次推論請求的完整往返。',
  sections: [
    {
      id: 'ops02-endpoint', title: '推論端點：用 WSGI 把模型包成 HTTP 服務',
      blocks: [
        { type: 'p', text: '推論端點（inference endpoint）是一個「方法 ＋ 路徑」，收下輸入、回傳模型的輸出，例如 `POST /v1/generate`：請求內容是 CN14 介紹過的 JSON，例如 `{"prompt": "hello logic island", "max_tokens": 2}`，回應也是 JSON。呼叫端不需要知道模型怎麼實作、用哪種語言寫、跑在哪台機器上，只要遵守這份介面約定。' },
        { type: 'p', text: 'Python 的網頁服務有一個共同的介面 WSGI（Web Server Gateway Interface，PEP 3333）：應用程式是一個函式 `app(environ, start_response)`。伺服器把收到的 HTTP 請求整理成字典 `environ`；應用程式呼叫 `start_response(狀態列, 標頭串列)` 設定回應的開頭，再回傳一串 bytes 當作回應內容。Flask、Django 等 Python 網頁框架都建立在這個介面上（較新的非同步框架用的是類似的 ASGI）；路由、解析 JSON、組回應這些框架幫你做的事，本課全部用標準函式庫親手寫一次，之後看框架就知道它替你做了什麼。' },
        { type: 'table', head: ['environ 的鍵', '內容', '範例'], rows: [
          ['`REQUEST_METHOD`', 'HTTP 方法', '`POST`'],
          ['`PATH_INFO`', '路徑（不含查詢字串）', '`/v1/generate`'],
          ['`QUERY_STRING`', '`?` 後面的查詢字串，可以是空字串', '`""`'],
          ['`CONTENT_TYPE`、`CONTENT_LENGTH`', '請求內容的型態與位元組數', '`application/json`、`48`'],
          ['`wsgi.input`', '可以讀出請求內容（bytes）的檔案物件', '`io.BytesIO(body)`'],
          ['`HTTP_*`', '其他請求標頭，名稱轉大寫、`-` 換成 `_`', '`X-Request-Id` → `HTTP_X_REQUEST_ID`'],
        ] },
        { type: 'p', text: '要測試應用程式，不一定要開一個埠、真的連線：WSGI 應用程式只是一個函式，自己組一個 `environ`、傳入一個會記下狀態列與標頭的 `start_response`，就能在同一個行程裡呼叫它。框架的測試用戶端（test client）做的也是這件事。下面的範例另外用 `wsgiref.validate.validator` 把應用程式包起來，它會檢查應用程式與呼叫端雙方都遵守 WSGI 規格，例如回傳值必須是 bytes 的可迭代物件、用完要呼叫 `close()`。' },
        { type: 'example', id: 'ops02-e-wsgi' },
        { type: 'p', text: '`Content-Length: 96` 是回應內容的位元組數，由程式算出，不是手寫的；回應裡的 `usage` 回報提示與輸出各用了幾個 token，呼叫端與 OPS03 的模型閘道都靠它計算用量。`GET /v1/models` 沒有對應的路由，回 404 與同樣格式的錯誤內容。' },
        { type: 'callout', tone: 'note', title: 'tiny-gen-1 是教學模擬，不是真實的 LLM 推論', text: '本課每支程式裡的 `tiny-gen-1` 都是決定性的教學模擬：它把提示的詞倒過來逐一輸出，並假裝每個 token 要花固定的毫秒數（用假時鐘計算）。這樣輸出每次都一樣，可以由測試比對；真實的模型會用 GEN02 的方式一個 token 一個 token 地生成，但包裝成服務的做法完全相同。本課把「以空白分開的一個詞」當成一個 token，真實的分詞器切法不同。' },
        { type: 'callout', tone: 'warning', title: '直接回傳 body，而不是 [body]', text: 'WSGI 的回傳值必須是「一串 bytes」，例如 `[body]` 或產生器。直接回傳 `body` 這個 bytes 物件時，伺服器逐一迭代它，拿到的是一個個整數（`list(b"hi")` 是 `[104, 105]`），不是 bytes，回應會失敗；回傳 `str` 也一樣不行，要先 `.encode()`。`wsgiref.validate` 會直接指出這兩種錯誤。' },
      ],
    },
    {
      id: 'ops02-validate', title: '請求與回應的資料結構：驗證輸入、統一錯誤格式',
      blocks: [
        { type: 'p', text: '端點對外公開後，任何人都能送任何內容進來：不是 JSON 的文字、缺了 `prompt`、`max_tokens` 寫成字串、十萬字的提示。沒有驗證時，這些請求會在程式深處變成 `KeyError` 或 `TypeError`，回一個看不出原因的 500；更糟的是超長的提示會佔用模型好幾秒的運算。所以先把請求的資料結構寫成明確的約定，進模型之前逐欄檢查。' },
        { type: 'table', head: ['欄位', '型別', '必填', '範圍', '預設'], rows: [
          ['`prompt`', '字串', '是', '去掉空白後不能是空的，最多 200 個字元', '—'],
          ['`max_tokens`', '整數（不是布林值，也不是 4.0）', '否', '1–32', '8'],
          ['`stream`', '布林值', '否', 'true 或 false', 'false'],
          ['`temperature`（只在練習中）', '數字：整數或浮點數，不是布林值', '否', '0–2', '1'],
        ] },
        { type: 'p', text: '回應同樣有固定的結構：`model`（哪個模型回答）、`output`（生成的文字）、`finish_reason`（`stop` 是模型自己結束，`length` 是被 `max_tokens` 截斷），以及 `usage` 裡的 `prompt_tokens` 與 `completion_tokens`。呼叫端可以依 `finish_reason` 判斷回答是否完整；LLM12 的結構化輸出則是要求模型的「內容」也符合約定的格式。' },
        { type: 'p', text: '錯誤要分清楚是哪一種。400 Bad Request 表示伺服器根本讀不懂請求：內容不是合法的 JSON，或不是一個 JSON 物件。422 Unprocessable Content（舊名 Unprocessable Entity）表示讀得懂，但內容不符合約定：缺欄位、型別錯誤、超出範圍、提示太長。整個內容超過大小上限時，在解析之前就回 413 Content Too Large，不替超大的內容做白工。有些 API 一律用 400，這也可以，重點是寫進文件並保持一致。' },
        { type: 'p', text: '錯誤內容也要有固定格式。本課所有錯誤都是 `{"error": {"code": …, "field": …}}`：`code` 是給程式判斷的固定代碼（`missing_field`、`wrong_type`、`too_long`…），`field` 指出是哪個欄位。呼叫端依 `code` 決定怎麼處理，而不是去比對一句可能改寫的錯誤訊息；實務上還會加上給人看的 `message` 與一個 `request_id`，方便回報問題時對照伺服器紀錄。驗證依固定順序進行、只回報第一個問題，同樣的請求永遠得到同樣的錯誤。' },
        { type: 'example', id: 'ops02-e-validate' },
        { type: 'callout', tone: 'warning', title: 'bool 也是 int：isinstance(True, int) 是 True', text: '在 Python 中 `bool` 是 `int` 的子類別，所以用 `isinstance(max_tokens, int)` 檢查時，`"max_tokens": true` 會通過，而且 `1 <= True <= 32` 也成立，伺服器就默默生成 1 個 token。範例改用 `type(max_tokens) is not int`，同時擋下布林值與 `4.0` 這類浮點數。另外，Python 的 `json.loads` 接受非標準的 `NaN` 與 `Infinity`：數字欄位檢查範圍時寫成 `0 <= x <= 2`，NaN 與任何數比較都是 False，會被擋下。' },
        { type: 'callout', tone: 'tip', title: '拒絕未知欄位，還是忽略它？', text: '範例拒絕未知欄位：使用者把 `max_tokens` 拼成 `max_token` 時，忽略它的伺服器會默默用預設值 8，使用者以為設定生效了，其實沒有。忽略未知欄位的好處是舊版伺服器能接受新版用戶端多送的欄位。兩種都有人用，選一種寫進文件，並讓錯誤代碼指出是哪個欄位。' },
      ],
    },
    {
      id: 'ops02-stream', title: '串流回應：以 SSE 逐段送出生成結果',
      blocks: [
        { type: 'p', text: 'GEN02 說過，文字是一個 token 接一個 token 生成的，輸出越長越慢。一次回傳整份 JSON 時，使用者要等到最後一個 token 生成完，畫面才出現第一個字。串流回應（streaming response）每生成一個 token 就先送出去：總時間不變，但第一個 token 送達的時間（time to first token）大幅提早，使用者看到文字逐字出現。' },
        { type: 'p', text: '最常用的格式是 SSE（Server-Sent Events）：回應的 `Content-Type` 是 `text/event-stream`，內容是一連串事件。每個事件由幾行 `欄位: 值` 組成，以一個空行結束；`data:` 放資料，`event:` 可以替事件命名（沒寫就是預設的 message 事件）。本課每個事件的資料是一個 JSON，例如 `data: {"token":"one"}`，最後送出 `data: [DONE]` 表示正常結束。瀏覽器內建的 `EventSource` 只能發 GET 請求，所以要用 POST 送提示的用戶端，通常自己讀取回應內容、以空行切開事件。' },
        { type: 'p', text: '在 WSGI 中串流很自然：應用程式回傳一個產生器，伺服器每拿到一段就寫出去。標頭加上 `Cache-Control: no-cache`，請中間的快取與代理不要把整段內容存起來才轉送；串流的總長度事先不知道，所以不寫 `Content-Length`。下面的範例用假時鐘記下每一段到達的時刻，比較一次回傳與串流。' },
        { type: 'example', id: 'ops02-e-stream' },
        { type: 'p', text: '五個 token 各花 40 ms：一次回傳時，用戶端在 200 ms 才拿到唯一的一段；串流時第一個 token 在 40 ms 就到了，最後在 200 ms 收到 `[DONE]`。範例最後是用戶端的工作：以 `\\n\\n` 切開事件，取出 `data: ` 後面的內容，遇到 `[DONE]` 停止，再把 token 接回完整的文字。' },
        { type: 'table', head: ['', '一次回傳 JSON', 'SSE 串流'], rows: [
          ['第一個位元組送達', '整段生成完之後', '第一個 token 生成之後'],
          ['總時間', '相同', '相同（每個事件多一點格式的負擔）'],
          ['狀態碼', '知道結果之後才決定', '送出第一段時就固定了'],
          ['中途出錯', '可以回任何錯誤狀態碼', '只能送一個錯誤事件，再結束串流'],
          ['用戶端', '讀一次 JSON', '逐段解析事件，要處理沒有 `[DONE]` 的中斷'],
        ] },
        { type: 'callout', tone: 'warning', title: '把 token 直接寫在 data: 後面', text: '寫成 `data: hello` 看起來比較簡單，但 token 裡只要有換行字元，事件就會在錯誤的地方被切斷（SSE 中資料的換行要拆成多行 `data:`）；token 剛好是 `[DONE]` 時，用戶端會以為串流結束了。把每個 token 包成 JSON，換行會被跳脫成 `\\n`，`[DONE]` 也會變成 `{"token":"[DONE]"}`，兩個問題都不會發生。' },
      ],
    },
    {
      id: 'ops02-timeout', title: '逾時與錯誤碼：期限、504 與不洩漏內部細節',
      blocks: [
        { type: 'p', text: '模型可能卡住，提示也可能長到要算很久。沒有期限時，每個卡住的請求都佔著一個工作執行緒，請求越積越多，最後整個服務都不回應；而呼叫端或中間的代理早就放棄等待了，伺服器還在替沒人要的結果運算。所以每個請求都要有期限（deadline）：範例設 300 ms，真實服務常見的是數秒到數十秒。' },
        { type: 'p', text: '模型的一步通常無法從中間打斷，所以期限是在步驟之間檢查：每生成一個 token 之前看一次已經過了多久，到期就停止，不再替放棄的請求白做工。因此一個請求可能比期限稍晚一點結束。範例的時間來自注入的假時鐘：程式不呼叫 `time.sleep`，也不讀真實時間，只在模擬的工作完成時讓時鐘前進。逾時的情境因此能精確重現，測試也不必真的等待。' },
        { type: 'p', text: '逾時要回哪個狀態碼，取決於狀態列送出了沒有。一次回傳 JSON 時，逾時就回 504 Gateway Timeout。串流時，狀態列在送出第一段時就固定了：範例的應用程式先等到第一個 token，才呼叫 `start_response`；第一個 token 之前逾時，仍然可以回 504，送出 200 之後才逾時，就只能送一個 `event: error` 事件再結束。' },
        { type: 'example', id: 'ops02-e-deadline' },
        { type: 'p', text: '逐一對照：short 在 210 ms 完成；long 讀提示 160 ms，第三個 token 在 310 ms 生成，第四個 token 之前發現已過期限，回 504；long stream 已經送出三個 token，只能以錯誤事件結束，用戶端沒看到 `[DONE]` 就要當成失敗；huge prompt 光讀提示就花了 320 ms，第一個 token 之前就逾時，所以串流也能回 504；bug 是模型內部的例外，回 500，內容只有固定的 `internal` 代碼與 `request_id`，詳細原因只寫進伺服器紀錄。' },
        { type: 'table', head: ['狀態碼', '意思', '推論端點的例子', '用戶端該怎麼做'], rows: [
          ['200 OK', '成功', '生成完成，或串流開始', '讀取結果'],
          ['400 Bad Request', '讀不懂請求', '內容不是 JSON 物件', '修正請求，不要原樣重送'],
          ['404 Not Found', '沒有這個路徑', '`/v1/models` 沒有實作', '檢查網址'],
          ['405 Method Not Allowed', '路徑存在，方法不對', '`GET /v1/generate`，回應帶 `Allow: POST`', '改用允許的方法'],
          ['413 Content Too Large', '內容超過大小上限', '整個請求超過 1000 位元組', '縮短內容'],
          ['422 Unprocessable Content', '讀得懂，但內容不符合約定', '缺 `prompt`、`max_tokens` 超出範圍', '修正欄位，不要原樣重送'],
          ['429 Too Many Requests', '超過限流或配額', 'OPS03 的團隊配額', '依 `Retry-After` 稍後再試'],
          ['500 Internal Server Error', '伺服器自己的錯', '模型丟出例外', '可以回報 `request_id`'],
          ['503 Service Unavailable', '暫時無法服務', '模型還在載入', '依 `Retry-After` 稍後再試'],
          ['504 Gateway Timeout', '上游沒有在期限內回應', '模型在期限內沒有生成完', '可以稍後重試，或縮短輸出'],
        ] },
        { type: 'callout', tone: 'warning', title: '逾時不是 408；錯誤也不要包在 200 裡', text: '408 Request Timeout 的意思是「用戶端送請求送得太慢」，伺服器等不到完整的請求；模型來不及生成是伺服器這一側的上游逾時，用 504。另一個常見錯誤是一律回 200，再把錯誤放進內容：監控只看狀態碼會以為一切正常，用戶端與 OPS03 的閘道也無法依狀態碼決定要不要重試或改走備援模型。' },
        { type: 'callout', tone: 'tip', title: '哪些錯誤可以重試', text: '400、413、422 是請求本身的問題，原樣重送只會再失敗一次。503 與 429 是暫時的，照 `Retry-After` 等一下再試；504 與 500 可以有限次數地重試，每次等久一點（退避）。500 的回應不放例外訊息或堆疊追蹤：那些內容可能洩漏檔案路徑、模型細節甚至金鑰，只要給一個 `request_id`，讓維運人員到伺服器紀錄查原因。' },
      ],
    },
    {
      id: 'ops02-health', title: '健康檢查：/healthz 與 /readyz，以及一次請求的完整往返',
      blocks: [
        { type: 'p', text: '部署之後，容器平台與負載平衡器會定期呼叫服務的健康檢查端點，依結果決定要不要重新啟動容器、要不要送流量進來。AI 服務特別需要把兩個問題分開：模型檔可能有好幾 GB，載入要數十秒到幾分鐘，這段時間行程活得好好的，只是還不能回答。' },
        { type: 'table', head: ['端點', '回答的問題', '失敗時平台的動作', '應該檢查什麼'], rows: [
          ['`/healthz`（存活，liveness）', '行程還活著、能回應嗎？', '重新啟動容器', '只確認能回應，不檢查模型與外部服務'],
          ['`/readyz`（就緒，readiness）', '現在能處理推論請求嗎？', '暫時不送流量，但不重新啟動', '模型已載入、必要的設定與相依服務可用'],
        ] },
        { type: 'p', text: '下面的範例把前面的部分組成一個完整的服務：模型載入前，`/healthz` 是 200、`/readyz` 是 503，推論請求立刻得到 503 與 `Retry-After: 2`，而不是卡住等待；`load_model()` 讓假時鐘前進 1500 ms 後，`/readyz` 變成 200。三個請求印出完整的往返（`>` 是送出的請求，`<` 是回應的狀態列與標頭，空的 `<` 之後是內容），最後的存取紀錄每個請求一行：開始時間、方法、路徑、狀態碼與花費的時間。' },
        { type: 'example', id: 'ops02-e-service' },
        { type: 'p', text: '把整課的內容串起來，一次推論請求的完整往返依序經過下面六步；範例的服務做了前四步與回應，期限與 500 的處理在上一節的範例中。' },
        { type: 'list', ordered: true, items: [
          '用戶端送出 `POST /v1/generate`，內容是 JSON；伺服器把它整理成 `environ`，呼叫 WSGI 應用程式。',
          '路由：`/healthz`、`/readyz` 直接回答；路徑不存在回 404，方法不對回 405 並附上 `Allow`。',
          '就緒：模型還沒載入，回 503 與 `Retry-After`。',
          '驗證：讀不懂回 400，內容不符合約定回 422，錯誤內容的格式固定。',
          '推論：在期限內呼叫模型，逾時回 504，模型的例外回 500 並只留下 `request_id`。',
          '回應：一次回傳 JSON，或以 SSE 逐段送出並以 `[DONE]` 結束；最後寫一行存取紀錄。',
        ] },
        { type: 'callout', tone: 'warning', title: '把模型檢查放進 /healthz', text: '如果存活檢查也要求「模型已載入」，模型要載入 90 秒、平台卻在 30 秒後判定失敗，容器就會在載入完成之前被重新啟動，然後再載入、再被重新啟動，永遠上不了線。反過來，健康檢查也不該真的跑一次推論：平台每隔幾秒就呼叫一次，檢查本身就會吃掉模型的運算資源。存活只看行程，就緒才看模型，兩者都要便宜、快速。' },
        { type: 'p', text: 'OPS04 會把這個服務打包成容器，用 `docker run` 的 healthcheck 呼叫健康檢查端點（DKR14 介紹過 `HEALTHCHECK` 與 `(healthy)` 狀態）；KUB 島的 livenessProbe 與 readinessProbe 正好對應這裡的 `/healthz` 與 `/readyz`。' },
      ],
    },
  ],
  examples: [
    {
      id: 'ops02-e-wsgi', title: '最小的推論端點：在同一個行程裡呼叫 WSGI 應用程式',
      description: '`app` 是 WSGI 應用程式：`POST /v1/generate` 讀出 JSON、交給教學模擬模型 `tiny-gen-1`（不是真實 LLM 推論），回傳含 `usage` 的 JSON；其他路徑回 404。`call` 自己組 `environ`、用 `start_response` 記下狀態列與標頭，並以 `wsgiref.validate.validator` 檢查雙方都遵守 WSGI 規格。',
      code: { Python: code`import io
import json
from wsgiref.util import setup_testing_defaults
from wsgiref.validate import validator

MODEL = 'tiny-gen-1'

def tiny_gen(prompt, max_tokens):
    """教學模擬模型（不是真實 LLM 推論）：把提示的詞倒序輸出，最多 max_tokens 個。"""
    words = prompt.split()
    return list(reversed(words))[:max_tokens], len(words)

def send(start_response, status, obj):
    body = json.dumps(obj, separators=(',', ':')).encode()
    start_response(status, [('Content-Type', 'application/json'), ('Content-Length', str(len(body)))])
    return [body]  # 回應內容是一串 bytes：這裡只有一段

def app(environ, start_response):
    """WSGI 應用程式：收 environ（請求的一切）與 start_response（設定狀態列與標頭的函式）。"""
    if environ['REQUEST_METHOD'] != 'POST' or environ['PATH_INFO'] != '/v1/generate':
        return send(start_response, '404 Not Found', {'error': {'code': 'not_found', 'field': None}})
    size = int(environ.get('CONTENT_LENGTH') or 0)
    req = json.loads(environ['wsgi.input'].read(size))
    tokens, prompt_tokens = tiny_gen(req['prompt'], req.get('max_tokens', 8))
    return send(start_response, '200 OK', {'model': MODEL, 'output': ' '.join(tokens),
                                          'usage': {'prompt_tokens': prompt_tokens, 'completion_tokens': len(tokens)}})

def call(app, method, path, body=b''):
    """在同一個行程裡呼叫 WSGI 應用程式：自己組 environ，用 start_response 記下狀態列與標頭。"""
    environ = {'REQUEST_METHOD': method, 'SCRIPT_NAME': '', 'PATH_INFO': path, 'QUERY_STRING': '',
               'CONTENT_TYPE': 'application/json',
               'CONTENT_LENGTH': str(len(body)), 'wsgi.input': io.BytesIO(body)}
    setup_testing_defaults(environ)  # 補上 wsgi.version、SERVER_NAME 等必要的鍵
    seen = {}
    def start_response(status, headers, exc_info=None):
        seen['status'], seen['headers'] = status, headers
    result = app(environ, start_response)
    try:
        data = b''.join(result)
    finally:
        if hasattr(result, 'close'):
            result.close()  # 規格要求：用完回傳值要呼叫 close()
    return seen['status'], seen['headers'], data.decode()

checked = validator(app)  # wsgiref.validate 檢查應用程式與呼叫端都遵守 WSGI 規格
for method, path, body in [('POST', '/v1/generate', b'{"prompt": "hello logic island", "max_tokens": 2}'),
                           ('GET', '/v1/models', b'')]:
    status, headers, data = call(checked, method, path, body)
    print(method, path, '->', status)
    for name, value in headers:
        print(f'  {name}: {value}')
    print('  body:', data)` },
      output: "POST /v1/generate -> 200 OK\n  Content-Type: application/json\n  Content-Length: 96\n  body: {\"model\":\"tiny-gen-1\",\"output\":\"island logic\",\"usage\":{\"prompt_tokens\":3,\"completion_tokens\":2}}\nGET /v1/models -> 404 Not Found\n  Content-Type: application/json\n  Content-Length: 43\n  body: {\"error\":{\"code\":\"not_found\",\"field\":null}}",
    },
    {
      id: 'ops02-e-validate', title: '驗證請求：400、422 與固定的錯誤格式',
      description: '`validate` 依固定順序檢查請求，只回報第一個問題：讀不懂回 400 `invalid_json`；未知欄位、缺欄位、型別錯誤、超出範圍或太長回 422，錯誤內容一律是 `{"error": {"code", "field"}}`。通過時印出補上預設值的請求。',
      code: { Python: code`import json

LIMITS = {'prompt_chars': 200, 'max_tokens': (1, 32)}

def error(status, code, field=None):
    """所有錯誤都用同一種格式：狀態碼加上 {"error": {"code", "field"}}。"""
    return status, {'error': {'code': code, 'field': field}}

def validate(raw):
    """回傳 (None, 請求) 或 (錯誤狀態碼, 錯誤內容)。只回報第一個問題，檢查順序固定。"""
    try:
        req = json.loads(raw)
    except ValueError:  # 不是合法的 JSON（json.JSONDecodeError 與 UnicodeDecodeError 都是 ValueError）
        return error(400, 'invalid_json')
    if not isinstance(req, dict):
        return error(400, 'invalid_json')
    unknown = sorted(set(req) - {'prompt', 'max_tokens', 'stream'})
    if unknown:  # 拼錯的欄位（例如 max_token）不能默默忽略
        return error(422, 'unknown_field', unknown[0])
    if 'prompt' not in req:
        return error(422, 'missing_field', 'prompt')
    if not isinstance(req['prompt'], str):
        return error(422, 'wrong_type', 'prompt')
    if not req['prompt'].strip():
        return error(422, 'invalid_value', 'prompt')
    if len(req['prompt']) > LIMITS['prompt_chars']:
        return error(422, 'too_long', 'prompt')
    max_tokens = req.get('max_tokens', 8)
    if type(max_tokens) is not int:  # isinstance(True, int) 是 True，所以用 type 排除布林值
        return error(422, 'wrong_type', 'max_tokens')
    low, high = LIMITS['max_tokens']
    if not low <= max_tokens <= high:
        return error(422, 'invalid_value', 'max_tokens')
    stream = req.get('stream', False)
    if not isinstance(stream, bool):
        return error(422, 'wrong_type', 'stream')
    return None, {'prompt': req['prompt'], 'max_tokens': max_tokens, 'stream': stream}

bodies = [
    '{"prompt": "hello logic island"}',
    '{"prompt": "hi", "max_tokens": 4, "stream": true}',
    '{"prompt": "hi",}',
    '["hi"]',
    '{"max_tokens": 4}',
    '{"prompt": 42}',
    '{"prompt": "' + 'a' * 201 + '"}',
    '{"prompt": "hi", "max_token": 4}',
    '{"prompt": "hi", "max_tokens": true}',
    '{"prompt": "hi", "max_tokens": 4.0}',
    '{"prompt": "hi", "max_tokens": 0}',
    '{"prompt": "hi", "stream": "yes"}',
]
for raw in bodies:
    status, result = validate(raw)
    shown = raw if len(raw) <= 40 else raw[:37] + '...'
    print(f'{shown:<40} -> {status or 200} {json.dumps(result, separators=(",", ":"))}')` },
      output: "{\"prompt\": \"hello logic island\"}         -> 200 {\"prompt\":\"hello logic island\",\"max_tokens\":8,\"stream\":false}\n{\"prompt\": \"hi\", \"max_tokens\": 4, \"st... -> 200 {\"prompt\":\"hi\",\"max_tokens\":4,\"stream\":true}\n{\"prompt\": \"hi\",}                        -> 400 {\"error\":{\"code\":\"invalid_json\",\"field\":null}}\n[\"hi\"]                                   -> 400 {\"error\":{\"code\":\"invalid_json\",\"field\":null}}\n{\"max_tokens\": 4}                        -> 422 {\"error\":{\"code\":\"missing_field\",\"field\":\"prompt\"}}\n{\"prompt\": 42}                           -> 422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"prompt\"}}\n{\"prompt\": \"aaaaaaaaaaaaaaaaaaaaaaaaa... -> 422 {\"error\":{\"code\":\"too_long\",\"field\":\"prompt\"}}\n{\"prompt\": \"hi\", \"max_token\": 4}         -> 422 {\"error\":{\"code\":\"unknown_field\",\"field\":\"max_token\"}}\n{\"prompt\": \"hi\", \"max_tokens\": true}     -> 422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"max_tokens\"}}\n{\"prompt\": \"hi\", \"max_tokens\": 4.0}      -> 422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"max_tokens\"}}\n{\"prompt\": \"hi\", \"max_tokens\": 0}        -> 422 {\"error\":{\"code\":\"invalid_value\",\"field\":\"max_tokens\"}}\n{\"prompt\": \"hi\", \"stream\": \"yes\"}        -> 422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"stream\"}}",
    },
    {
      id: 'ops02-e-stream', title: 'SSE 串流：一次回傳與逐段送出的比較',
      description: '同一個請求分別以一次回傳與 `stream: true` 呼叫。串流時應用程式回傳產生器，每個 token 是一個 `data:` 事件，最後送出 `data: [DONE]`；用戶端以假時鐘記下每段到達的時刻，再以空行切開事件、接回完整的文字。',
      code: { Python: code`import io
import json

class FakeClock:
    """假的時鐘：不讀真實時間，只在程式呼叫 advance 時前進，所以每次執行結果都一樣。"""
    def __init__(self):
        self.ms = 0
    def advance(self, ms):
        self.ms += ms

clock = FakeClock()

def tiny_gen(prompt, max_tokens):
    """教學模擬模型（不是真實 LLM 推論）：倒序吐出提示的詞，每個 token 花 40 ms（假時鐘）。"""
    for word in list(reversed(prompt.split()))[:max_tokens]:
        clock.advance(40)
        yield word

def sse(data):
    return f'data: {data}\n\n'.encode()  # 一個 SSE 事件：data: 行加上一個空行

def app(environ, start_response):
    req = json.loads(environ['wsgi.input'].read(int(environ['CONTENT_LENGTH'])))
    if not req.get('stream'):
        body = json.dumps({'output': ' '.join(tiny_gen(req['prompt'], 8))}, separators=(',', ':')).encode()
        start_response('200 OK', [('Content-Type', 'application/json')])
        return [body]
    start_response('200 OK', [('Content-Type', 'text/event-stream'), ('Cache-Control', 'no-cache')])
    def frames():  # 產生器：每生成一個 token 就送出一個事件，不等整段完成
        for token in tiny_gen(req['prompt'], 8):
            yield sse(json.dumps({'token': token}, separators=(',', ':')))
        yield sse('[DONE]')  # 告訴用戶端串流正常結束
    return frames()

def call(body):
    data, seen = body.encode(), {}
    clock.ms = 0
    environ = {'REQUEST_METHOD': 'POST', 'PATH_INFO': '/v1/generate', 'CONTENT_LENGTH': str(len(data)),
               'wsgi.input': io.BytesIO(data)}
    chunks = app(environ, lambda status, headers: seen.update(status=status, headers=dict(headers)))
    arrived = []
    for chunk in chunks:  # 每拿到一段就記下假時鐘的時間，模擬用戶端收到它的時刻
        arrived.append((clock.ms, chunk.decode()))
    return seen, arrived

prompt = 'tokens arrive one by one'
for stream in [False, True]:
    seen, arrived = call(json.dumps({'prompt': prompt, 'stream': stream}))
    print(f'stream={stream}: {seen["status"]}, {seen["headers"]["Content-Type"]}')
    for ms, text in arrived:
        print(f'  t={ms:>3} ms  {text!r}')

# 用戶端：以空行切開事件，取出 data: 後面的內容，直到 [DONE]
_, arrived = call(json.dumps({'prompt': prompt, 'stream': True}))
raw = ''.join(text for _, text in arrived)
tokens = []
for event in raw.split('\n\n'):
    if event.startswith('data: '):
        data = event[len('data: '):]
        if data == '[DONE]':
            break
        tokens.append(json.loads(data)['token'])
print('client got:', ' '.join(tokens))
print('first token at', arrived[0][0], 'ms; complete at', arrived[-1][0], 'ms')` },
      output: "stream=False: 200 OK, application/json\n  t=200 ms  '{\"output\":\"one by one arrive tokens\"}'\nstream=True: 200 OK, text/event-stream\n  t= 40 ms  'data: {\"token\":\"one\"}\\n\\n'\n  t= 80 ms  'data: {\"token\":\"by\"}\\n\\n'\n  t=120 ms  'data: {\"token\":\"one\"}\\n\\n'\n  t=160 ms  'data: {\"token\":\"arrive\"}\\n\\n'\n  t=200 ms  'data: {\"token\":\"tokens\"}\\n\\n'\n  t=200 ms  'data: [DONE]\\n\\n'\nclient got: one by one arrive tokens\nfirst token at 40 ms; complete at 200 ms",
    },
    {
      id: 'ops02-e-deadline', title: '期限與錯誤碼：504、串流中的錯誤事件與 500',
      description: '教學模擬模型讀提示每個詞花 20 ms、每個 token 花 50 ms（假時鐘），期限 300 ms，每個 token 之前檢查一次。五個請求：正常完成、一次回傳時逾時（504）、串流到一半逾時（錯誤事件）、第一個 token 之前逾時（串流也回 504），以及模型內部故障（500，細節只進伺服器紀錄）。',
      code: { Python: code`import io
import json

class FakeClock:
    def __init__(self):
        self.ms = 0
    def advance(self, ms):
        self.ms += ms

class DeadlineExceeded(Exception):
    pass

clock, DEADLINE_MS, server_log = FakeClock(), 300, []

def tiny_gen(prompt, max_tokens, start):
    """教學模擬模型（不是真實 LLM 推論）：讀提示每個詞 20 ms，之後每個 token 50 ms（假時鐘）。"""
    if prompt == '!crash':  # 模擬模型內部故障
        raise RuntimeError('weights shard 3 checksum mismatch')
    clock.advance(20 * len(prompt.split()))
    for word in list(reversed(prompt.split()))[:max_tokens]:
        if clock.ms - start >= DEADLINE_MS:  # 每個 token 之前檢查期限：過了就停，不替放棄的請求白做工
            raise DeadlineExceeded()
        clock.advance(50)
        yield word

def send(start_response, status, obj):
    body = json.dumps(obj, separators=(',', ':')).encode()
    start_response(status, [('Content-Type', 'application/json'), ('Content-Length', str(len(body)))])
    return [body]

def sse(obj, event=None):
    data = obj if isinstance(obj, str) else json.dumps(obj, separators=(',', ':'))
    return ((f'event: {event}\n' if event else '') + f'data: {data}\n\n').encode()

def frames(first, rest):
    try:
        yield sse({'token': first})
        for token in rest:
            yield sse({'token': token})
        yield sse('[DONE]')
    except DeadlineExceeded:  # 狀態列早已送出 200，只能用一個錯誤事件告訴用戶端
        yield sse({'code': 'timeout'}, event='error')

def app(environ, start_response):
    req = json.loads(environ['wsgi.input'].read(int(environ['CONTENT_LENGTH'])))
    rid = environ['HTTP_X_REQUEST_ID']
    try:
        gen = tiny_gen(req['prompt'], req.get('max_tokens', 8), clock.ms)
        if not req.get('stream'):
            return send(start_response, '200 OK', {'output': ' '.join(gen)})
        first = next(gen)  # 先等到第一個 token，再決定狀態列
    except DeadlineExceeded:
        return send(start_response, '504 Gateway Timeout', {'error': {'code': 'timeout', 'field': None}})
    except Exception as exc:  # 細節只寫進伺服器紀錄，回應不洩漏內部訊息
        server_log.append(f'{rid} {type(exc).__name__}: {exc}')
        return send(start_response, '500 Internal Server Error', {'error': {'code': 'internal', 'field': None, 'request_id': rid}})
    start_response('200 OK', [('Content-Type', 'text/event-stream'), ('Cache-Control', 'no-cache')])
    return frames(first, gen)

def call(rid, req):
    data, seen = json.dumps(req).encode(), {}
    environ = {'REQUEST_METHOD': 'POST', 'PATH_INFO': '/v1/generate', 'CONTENT_LENGTH': str(len(data)),
               'wsgi.input': io.BytesIO(data), 'HTTP_X_REQUEST_ID': rid}
    clock.ms = 0
    body = b''.join(app(environ, lambda status, headers: seen.update(status=status)))
    return seen['status'], body.decode()

long = 'w8 w7 w6 w5 w4 w3 w2 w1'
cases = [('short', {'prompt': 'hello logic island'}), ('long', {'prompt': long}),
         ('long stream', {'prompt': long, 'stream': True}),
         ('huge prompt', {'prompt': ' '.join(['x'] * 16), 'stream': True}), ('bug', {'prompt': '!crash'})]
for i, (name, req) in enumerate(cases, 1):
    status, body = call(f'req-{i}', req)
    print(f'{name}: {status} (t={clock.ms} ms)')
    for line in body.rstrip('\n').split('\n'):
        print('  ' + line if line else '')
print('server log:', server_log)` },
      output: "short: 200 OK (t=210 ms)\n  {\"output\":\"island logic hello\"}\nlong: 504 Gateway Timeout (t=310 ms)\n  {\"error\":{\"code\":\"timeout\",\"field\":null}}\nlong stream: 200 OK (t=310 ms)\n  data: {\"token\":\"w1\"}\n\n  data: {\"token\":\"w2\"}\n\n  data: {\"token\":\"w3\"}\n\n  event: error\n  data: {\"code\":\"timeout\"}\nhuge prompt: 504 Gateway Timeout (t=320 ms)\n  {\"error\":{\"code\":\"timeout\",\"field\":null}}\nbug: 500 Internal Server Error (t=0 ms)\n  {\"error\":{\"code\":\"internal\",\"field\":null,\"request_id\":\"req-5\"}}\nserver log: ['req-5 RuntimeError: weights shard 3 checksum mismatch']",
    },
    {
      id: 'ops02-e-service', title: '完整的服務：健康檢查、就緒與一次請求的往返',
      description: '把路由、就緒狀態、驗證、一次回傳與 SSE 串流組成一個 WSGI 應用程式。模型載入前後各呼叫一次健康檢查與推論端點，印出三個請求完整的狀態列、標頭與內容，最後印出存取紀錄。',
      code: { Python: code`import io
import itertools
import json

class FakeClock:
    def __init__(self):
        self.ms = 0
    def advance(self, ms):
        self.ms += ms

clock = FakeClock()
state = {'model': None}  # 模型載入前是 None
access_log = []

def load_model():
    clock.advance(1500)  # 假裝讀取模型檔要 1.5 秒
    state['model'] = 'tiny-gen-1'

def tiny_gen(prompt, max_tokens):
    """教學模擬模型（不是真實 LLM 推論）：倒序吐出提示的詞，每個 token 50 ms（假時鐘）。"""
    for word in list(reversed(prompt.split()))[:max_tokens]:
        clock.advance(50)
        yield word

def send(start_response, status, obj, extra=()):
    body = json.dumps(obj, separators=(',', ':')).encode()
    start_response(status, [('Content-Type', 'application/json'), ('Content-Length', str(len(body))), *extra])
    return [body]

def generate(environ, start_response):
    if state['model'] is None:  # 還沒準備好：請用戶端稍後再試，而不是讓請求卡住
        return send(start_response, '503 Service Unavailable', {'error': {'code': 'not_ready', 'field': None}}, [('Retry-After', '2')])
    try:
        req = json.loads(environ['wsgi.input'].read(int(environ.get('CONTENT_LENGTH') or 0)))
    except ValueError:
        return send(start_response, '400 Bad Request', {'error': {'code': 'invalid_json', 'field': None}})
    if not isinstance(req, dict) or not isinstance(req.get('prompt'), str) or not req['prompt'].strip():
        return send(start_response, '422 Unprocessable Content', {'error': {'code': 'invalid_value', 'field': 'prompt'}})
    tokens = tiny_gen(req['prompt'], 8)
    if not req.get('stream'):
        return send(start_response, '200 OK', {'model': state['model'], 'output': ' '.join(tokens)})
    start_response('200 OK', [('Content-Type', 'text/event-stream'), ('Cache-Control', 'no-cache')])
    events = (b'data: ' + json.dumps({'token': t}, separators=(',', ':')).encode() + b'\n\n' for t in tokens)
    return itertools.chain(events, [b'data: [DONE]\n\n'])  # 產生器：生成一個送一個，最後送 [DONE]

def app(environ, start_response):
    method, path = environ['REQUEST_METHOD'], environ['PATH_INFO']
    if path == '/healthz':  # 存活：行程還能回應就是 200，不管模型
        return send(start_response, '200 OK', {'status': 'ok'})
    if path == '/readyz':   # 就緒：模型載入完成才是 200
        ready = state['model'] is not None
        return send(start_response, '200 OK' if ready else '503 Service Unavailable', {'status': 'ready' if ready else 'loading'})
    if path != '/v1/generate':
        return send(start_response, '404 Not Found', {'error': {'code': 'not_found', 'field': None}})
    if method != 'POST':
        return send(start_response, '405 Method Not Allowed', {'error': {'code': 'method_not_allowed', 'field': None}}, [('Allow', 'POST')])
    return generate(environ, start_response)

def call(method, path, body=b'', show=False):
    seen, start = {}, clock.ms
    environ = {'REQUEST_METHOD': method, 'PATH_INFO': path, 'CONTENT_LENGTH': str(len(body)), 'wsgi.input': io.BytesIO(body)}
    data = b''.join(app(environ, lambda status, headers: seen.update(status=status, headers=headers)))
    access_log.append(f't={start:>4} {method:<6} {path:<13} {seen["status"][:3]} {clock.ms - start:>3} ms')
    if show:  # 印出完整的往返：狀態列、標頭、內容
        print(f'> {method} {path} {body.decode()}')
        print(f'< HTTP/1.1 {seen["status"]}')
        for name, value in seen['headers']:
            print(f'< {name}: {value}')
        print('<')
        print(data.decode().rstrip('\n'))

call('GET', '/healthz')
call('GET', '/readyz')
call('POST', '/v1/generate', b'{"prompt": "too early"}', show=True)
load_model()
call('GET', '/readyz')
call('POST', '/v1/generate', b'{"prompt": "hello logic island"}', show=True)
call('POST', '/v1/generate', b'{"prompt": "hi there", "stream": true}', show=True)
call('POST', '/v1/generate', b'{"prompt": ""}')
call('GET', '/v1/generate')
print('access log:')
print('\n'.join(access_log))` },
      output: "> POST /v1/generate {\"prompt\": \"too early\"}\n< HTTP/1.1 503 Service Unavailable\n< Content-Type: application/json\n< Content-Length: 43\n< Retry-After: 2\n<\n{\"error\":{\"code\":\"not_ready\",\"field\":null}}\n> POST /v1/generate {\"prompt\": \"hello logic island\"}\n< HTTP/1.1 200 OK\n< Content-Type: application/json\n< Content-Length: 52\n<\n{\"model\":\"tiny-gen-1\",\"output\":\"island logic hello\"}\n> POST /v1/generate {\"prompt\": \"hi there\", \"stream\": true}\n< HTTP/1.1 200 OK\n< Content-Type: text/event-stream\n< Cache-Control: no-cache\n<\ndata: {\"token\":\"there\"}\n\ndata: {\"token\":\"hi\"}\n\ndata: [DONE]\naccess log:\nt=   0 GET    /healthz      200   0 ms\nt=   0 GET    /readyz       503   0 ms\nt=   0 POST   /v1/generate  503   0 ms\nt=1500 GET    /readyz       200   0 ms\nt=1500 POST   /v1/generate  200 150 ms\nt=1650 POST   /v1/generate  200 100 ms\nt=1750 POST   /v1/generate  422   0 ms\nt=1750 GET    /v1/generate  405   0 ms",
    },
  ],
  exercises: [
    {
      id: 'ops02-x-validate', title: '推論端點的請求驗證',
      statement: '寫出 `POST /v1/generate` 的請求驗證與回應：每一行輸入是一個請求的內容（原始文字），依下面的順序檢查，只回報第一個不符合的規則。(1) 內容以 UTF-8 編碼超過 1000 位元組：413 `payload_too_large`。(2) 不是合法的 JSON（`json.loads` 失敗）或不是 JSON 物件：400 `invalid_json`。(3) 有 `prompt`、`max_tokens`、`temperature` 以外的鍵：422 `unknown_field`，`field` 是這些鍵依 Python 字串排序後的第一個。(4) 沒有 `prompt`：422 `missing_field`。(5) `prompt` 不是字串：422 `wrong_type`。(6) `prompt` 去掉空白後是空的：422 `invalid_value`。(7) `prompt` 超過 200 個字元：422 `too_long`。(8) 有 `max_tokens` 時，它必須是整數（布林值、`4.0`、字串、`null` 都是 `wrong_type`），且在 1–32（否則 `invalid_value`）；沒有時預設 8。(9) 有 `temperature` 時，它必須是整數或浮點數（布林值不算，否則 `wrong_type`），且 0 ≤ temperature ≤ 2（否則 `invalid_value`，NaN 也是）。錯誤的 `field` 是出錯的欄位名稱，(1)(2) 是 `null`。全部通過時，用教學模擬模型 `tiny-gen-1`（不是真實 LLM 推論）回答：把 `prompt` 以空白切成詞，倒序後取前 `max_tokens` 個以一個空格接起來；`temperature` 只驗證、不影響結果。',
      inputFormat: '第一行整數 N。接著 N 行，每行是一個請求的內容，可以是任何文字（包括空行）。輸入最後的一個換行只是結尾，不算一行；N 行之後只能有空行。',
      outputFormat: '每個請求印一行：狀態碼、一個空格，以及回應內容的 JSON（`json.dumps(…, ensure_ascii=False, separators=(",", ":"))`）。錯誤是 `{"error":{"code":…,"field":…}}`；成功是 `{"model":"tiny-gen-1","output":…,"finish_reason":…,"usage":{"prompt_tokens":…,"completion_tokens":…}}`，鍵的順序如上：`finish_reason` 在詞數大於 `max_tokens` 時是 `length`，否則是 `stop`；`prompt_tokens` 是詞數，`completion_tokens` 是輸出的詞數。第一行不是 1–50 的整數、或不足 N 行、或 N 行之後還有非空白的行時，只印 `invalid input`。',
      constraints: ['1 ≤ N ≤ 50', '每行最多 2000 個字元', '只用標準函式庫：`json.loads` 解析，`json.dumps` 輸出', '同一個鍵出現兩次時，`json.loads` 保留最後一個值'],
      samples: [
        { kind: 'normal', input: "4\n{\"prompt\": \"hello logic island\", \"max_tokens\": 2}\n{\"prompt\": \"hi there\"}\n{\"max_tokens\": 4}\n{\"prompt\": \"hi\",}\n", output: "200 {\"model\":\"tiny-gen-1\",\"output\":\"island logic\",\"finish_reason\":\"length\",\"usage\":{\"prompt_tokens\":3,\"completion_tokens\":2}}\n200 {\"model\":\"tiny-gen-1\",\"output\":\"there hi\",\"finish_reason\":\"stop\",\"usage\":{\"prompt_tokens\":2,\"completion_tokens\":2}}\n422 {\"error\":{\"code\":\"missing_field\",\"field\":\"prompt\"}}\n400 {\"error\":{\"code\":\"invalid_json\",\"field\":null}}\n", note: "截斷的輸出 finish_reason 是 length；缺 prompt 是 422；多一個逗號就不是合法的 JSON，是 400" },
        { kind: 'edge', input: "3\n{\"prompt\": \"hi\", \"max_tokens\": true}\n{\"prompt\": \"hi\", \"max_tokens\": 4.0}\n{\"prompt\": \"hi\", \"temperature\": 0}\n", output: "422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"max_tokens\"}}\n422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"max_tokens\"}}\n200 {\"model\":\"tiny-gen-1\",\"output\":\"hi\",\"finish_reason\":\"stop\",\"usage\":{\"prompt_tokens\":1,\"completion_tokens\":1}}\n", note: "true 與 4.0 都不是整數；temperature = 0 在範圍的下限，可以通過" },
      ],
      tests: [
        { kind: 'normal', input: "3\n{\"prompt\": \"你好 邏輯 島\", \"temperature\": 0.7}\n{\"prompt\": \"a b c\", \"max_tokens\": 32, \"temperature\": 2}\n{\"temperature\": 1, \"max_tokens\": 3, \"prompt\": \"one two three four\"}\n", output: "200 {\"model\":\"tiny-gen-1\",\"output\":\"島 邏輯 你好\",\"finish_reason\":\"stop\",\"usage\":{\"prompt_tokens\":3,\"completion_tokens\":3}}\n200 {\"model\":\"tiny-gen-1\",\"output\":\"c b a\",\"finish_reason\":\"stop\",\"usage\":{\"prompt_tokens\":3,\"completion_tokens\":3}}\n200 {\"model\":\"tiny-gen-1\",\"output\":\"four three two\",\"finish_reason\":\"length\",\"usage\":{\"prompt_tokens\":4,\"completion_tokens\":3}}\n", note: "中文提示原樣輸出；max_tokens 與 temperature 在範圍上限；鍵的順序不影響結果" },
        { kind: 'normal', input: "4\n{\"prompt\": 42}\n{\"prompt\": \"hi\", \"max_tokens\": \"4\"}\n{\"prompt\": \"hi\", \"temperature\": \"hot\"}\n{\"prompt\": [\"hi\"]}\n", output: "422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"prompt\"}}\n422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"max_tokens\"}}\n422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"temperature\"}}\n422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"prompt\"}}\n", note: "型別錯誤都是 422 wrong_type，field 指出是哪個欄位；字串 \"4\" 不會被轉成整數" },
        { kind: 'edge', input: "5\n{\"prompt\": \"hi\", \"max_tokens\": 0}\n{\"prompt\": \"hi\", \"max_tokens\": 33}\n{\"prompt\": \"hi\", \"max_tokens\": null}\n{\"prompt\": \"hi\", \"temperature\": true}\n{\"prompt\": \"hi\", \"temperature\": 2.5}\n", output: "422 {\"error\":{\"code\":\"invalid_value\",\"field\":\"max_tokens\"}}\n422 {\"error\":{\"code\":\"invalid_value\",\"field\":\"max_tokens\"}}\n422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"max_tokens\"}}\n422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"temperature\"}}\n422 {\"error\":{\"code\":\"invalid_value\",\"field\":\"temperature\"}}\n", note: "範圍的兩端外側、null 與布林值" },
        { kind: 'edge', input: "3\n{\"prompt\": \"hi\", \"temperature\": NaN}\n{\"prompt\": \"hi\", \"temperature\": -Infinity}\n{\"prompt\": \"hi\", \"temperature\": 1e0}\n", output: "422 {\"error\":{\"code\":\"invalid_value\",\"field\":\"temperature\"}}\n422 {\"error\":{\"code\":\"invalid_value\",\"field\":\"temperature\"}}\n200 {\"model\":\"tiny-gen-1\",\"output\":\"hi\",\"finish_reason\":\"stop\",\"usage\":{\"prompt_tokens\":1,\"completion_tokens\":1}}\n", note: "json.loads 接受非標準的 NaN 與 Infinity，要由範圍檢查擋下；1e0 是浮點數 1.0，合法" },
        { kind: 'edge', input: "4\n{\"prompt\": \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\"}\n{\"prompt\": \"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\"}\n{\"prompt\": \"字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字字\"}\n{\"prompt\": \"   \"}\n", output: "200 {\"model\":\"tiny-gen-1\",\"output\":\"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"finish_reason\":\"stop\",\"usage\":{\"prompt_tokens\":1,\"completion_tokens\":1}}\n422 {\"error\":{\"code\":\"too_long\",\"field\":\"prompt\"}}\n413 {\"error\":{\"code\":\"payload_too_large\",\"field\":null}}\n422 {\"error\":{\"code\":\"invalid_value\",\"field\":\"prompt\"}}\n", note: "剛好 200 個字元可以通過、201 個是 too_long；400 個中文字超過 1000 位元組，先回 413；只有空白是 invalid_value" },
        { kind: 'edge', input: "5\n\n[]\n\"hello\"\nnull\n{\"prompt\": \"a\", \"prompt\": 5}\n", output: "400 {\"error\":{\"code\":\"invalid_json\",\"field\":null}}\n400 {\"error\":{\"code\":\"invalid_json\",\"field\":null}}\n400 {\"error\":{\"code\":\"invalid_json\",\"field\":null}}\n400 {\"error\":{\"code\":\"invalid_json\",\"field\":null}}\n422 {\"error\":{\"code\":\"wrong_type\",\"field\":\"prompt\"}}\n", note: "空行、陣列、字串與 null 都不是 JSON 物件；同一個鍵出現兩次時保留最後的 5，所以是 wrong_type" },
        { kind: 'edge', input: "3\n{\"prompt\": \"hi\", \"Prompt\": \"x\", \"a\": 1}\n{\"prompt\": \"hi\", \"max_token\": 4}\n{\"max_tokens\": 0, \"extra\": true}\n", output: "422 {\"error\":{\"code\":\"unknown_field\",\"field\":\"Prompt\"}}\n422 {\"error\":{\"code\":\"unknown_field\",\"field\":\"max_token\"}}\n422 {\"error\":{\"code\":\"unknown_field\",\"field\":\"extra\"}}\n", note: "未知欄位依排序回報第一個（大寫字母排在小寫之前）；未知欄位比缺 prompt 與範圍錯誤先檢查" },
        { kind: 'error', input: "0\n", output: "invalid input\n", note: "N 必須是 1–50" },
        { kind: 'error', input: "two\n{\"prompt\": \"hi\"}\n", output: "invalid input\n", note: "第一行不是整數" },
        { kind: 'error', input: "2\n{\"prompt\": \"hi\"}\n", output: "invalid input\n", note: "宣告 2 行，只給了 1 行" },
        { kind: 'error', input: "1\n{\"prompt\": \"a\"}\n{\"prompt\": \"b\"}\n", output: "invalid input\n", note: "N 行之後還有非空白的行" },
      ],
      hints: [
        '寫一個 `handle(raw)` 回傳 `(狀態碼, 內容)`，每條規則一個 `if`，照題目的順序排；第一個不符合就 `return`。',
        '`type(v) is not int` 能同時擋下布林值與浮點數；`temperature` 用 `type(v) in (int, float)`。',
        '大小要用 `len(raw.encode())` 算位元組，中文字一個字是 3 個位元組；`prompt` 的長度則是 `len(prompt)` 個字元。',
        '常見錯誤（測資會抓到）：用 `isinstance(v, int)` 讓 `true` 通過、先解析 JSON 才檢查大小、`sorted` 時忘了大寫字母排在小寫之前、把 `"4"` 轉成整數接受。',
      ],
      solution: { Python: code`import json
import sys

FIELDS = ('prompt', 'max_tokens', 'temperature')
MAX_BODY_BYTES, MAX_PROMPT_CHARS = 1000, 200

def error(status, code, field=None):
    return status, {'error': {'code': code, 'field': field}}

def is_number(v):
    return type(v) in (int, float)  # bool 是 int 的子類別，用 type 才能排除 true / false

def handle(raw):
    """回傳 (狀態碼, 回應內容)。依固定順序檢查，只回報第一個問題。"""
    if len(raw.encode()) > MAX_BODY_BYTES:  # 先看大小再解析，不替超大的內容做白工
        return error(413, 'payload_too_large')
    try:
        req = json.loads(raw)
    except ValueError:
        return error(400, 'invalid_json')
    if not isinstance(req, dict):
        return error(400, 'invalid_json')
    unknown = sorted(k for k in req if k not in FIELDS)
    if unknown:
        return error(422, 'unknown_field', unknown[0])
    if 'prompt' not in req:
        return error(422, 'missing_field', 'prompt')
    prompt = req['prompt']
    if not isinstance(prompt, str):
        return error(422, 'wrong_type', 'prompt')
    if not prompt.strip():
        return error(422, 'invalid_value', 'prompt')
    if len(prompt) > MAX_PROMPT_CHARS:
        return error(422, 'too_long', 'prompt')
    max_tokens = req.get('max_tokens', 8)
    if type(max_tokens) is not int:
        return error(422, 'wrong_type', 'max_tokens')
    if not 1 <= max_tokens <= 32:
        return error(422, 'invalid_value', 'max_tokens')
    temperature = req.get('temperature', 1)
    if not is_number(temperature):
        return error(422, 'wrong_type', 'temperature')
    if not 0 <= temperature <= 2:  # NaN 與任何數比較都是 False，所以也會被擋下
        return error(422, 'invalid_value', 'temperature')
    # 教學模擬模型 tiny-gen-1（不是真實 LLM 推論）：把提示的詞倒序輸出，忽略 temperature
    words = prompt.split()
    output = list(reversed(words))[:max_tokens]
    return 200, {'model': 'tiny-gen-1', 'output': ' '.join(output),
                 'finish_reason': 'length' if len(words) > max_tokens else 'stop',
                 'usage': {'prompt_tokens': len(words), 'completion_tokens': len(output)}}

def main():
    text = sys.stdin.read().replace('\r', '')
    if text.endswith('\n'):
        text = text[:-1]  # 最後一個換行只是結尾，不是一行空白的內容
    lines = text.split('\n')
    head = lines[0].strip()
    if not (head.isascii() and head.isdigit()) or not 1 <= int(head) <= 50:
        print('invalid input')
        return
    n = int(head)
    bodies, rest = lines[1:1 + n], lines[1 + n:]
    if len(bodies) < n or any(line.strip() for line in rest):
        print('invalid input')
        return
    for raw in bodies:
        status, body = handle(raw)
        print(status, json.dumps(body, ensure_ascii=False, separators=(',', ':')))

main()` },
      judge: 'none',
    },
    {
      id: 'ops02-x-stream', title: '串流、期限與健康檢查',
      statement: '模擬一個推論服務依序收到的指令，服務一開始模型還沒載入。第一行給三個整數 P、C、D：讀提示每個詞花 P ms、生成每個 token 花 C ms、每個請求的期限 D ms。指令有四種。`LOAD`：模型載入完成，印 `loaded`。`GET 路徑`：`/healthz` 一律印 `200 {"status":"ok"}`；`/readyz` 載入後印 `200 {"status":"ready"}`，載入前印 `503 {"status":"loading"}`；`/v1/generate` 印 `405` 加錯誤內容 `method_not_allowed`；其他路徑印 `404` 加 `not_found`。`POST 模式 M 提示的詞…`：模式是 `json` 或 `sse`，M 是 1–32 的 `max_tokens`，之後至少一個詞。模型未載入時印 `503` 加 `not_ready`。否則用教學模擬模型（不是真實 LLM 推論）與一個從 0 開始的假時鐘：先花 P × 詞數；接著依倒序取前 M 個詞，每個詞之前檢查「經過的時間 ≥ D」，成立就逾時並停止，否則花 C 產生這個 token。結果：`json` 模式逾時印 `504` 加 `timeout`；沒逾時印 `200 {"output":…,"finish_reason":…,"elapsed_ms":…}`（詞數大於 M 是 `length`，否則 `stop`；elapsed_ms 是最後經過的時間）。`sse` 模式在第一個 token 之前逾時，也印 `504` 加 `timeout`（狀態列還沒送出）；否則印 `200 text/event-stream`，每個 token 印 `data: {"token":…}` 與一個空行，正常結束時印 `data: [DONE]` 與一個空行；送出至少一個 token 後才逾時，改印 `event: error`、`data: {"code":"timeout"}` 與一個空行。錯誤內容的格式是 `{"error":{"code":…,"field":null}}`。',
      inputFormat: '第一行三個整數 P、C、D，以空白分隔。接著每行一個指令，以空白分隔各部分。結尾的空行會被忽略。',
      outputFormat: '依指令順序印出回應：狀態碼與 JSON 之間一個空格，JSON 用 `json.dumps(…, ensure_ascii=False, separators=(",", ":"))`。不符合四種格式的指令（未知的指令、模式不是 json 或 sse、M 不是 1–32 的整數、POST 沒有提示、GET 沒有路徑）印 `error: bad command` 後繼續處理下一行。第一行不是三個非負整數、P > 1000、C 不在 1–1000、D 不在 1–100000，或指令不是 1–50 行時，只印 `invalid input`。',
      constraints: ['0 ≤ P ≤ 1000，1 ≤ C ≤ 1000，1 ≤ D ≤ 100000', '1–50 個指令，指令與路徑大小寫有別', '期限只在每個 token 之前檢查，所以請求可能在超過 D 之後才完成', '不使用真實時間：時間只由 P、C 與詞數計算'],
      samples: [
        { kind: 'normal', input: "20 50 300\nGET /healthz\nGET /readyz\nPOST json 8 too early\nLOAD\nGET /readyz\nPOST json 2 hello logic island\nPOST sse 8 hi there\n", output: "200 {\"status\":\"ok\"}\n503 {\"status\":\"loading\"}\n503 {\"error\":{\"code\":\"not_ready\",\"field\":null}}\nloaded\n200 {\"status\":\"ready\"}\n200 {\"output\":\"island logic\",\"finish_reason\":\"length\",\"elapsed_ms\":160}\n200 text/event-stream\ndata: {\"token\":\"there\"}\n\ndata: {\"token\":\"hi\"}\n\ndata: [DONE]\n\n", note: "載入前：存活 200、就緒 503、推論 503；載入後：一次回傳被截斷（length），串流以 [DONE] 結束" },
        { kind: 'edge', input: "20 50 300\nLOAD\nPOST sse 8 w8 w7 w6 w5 w4 w3 w2 w1\nPOST json 8 w8 w7 w6 w5 w4 w3 w2 w1\n", output: "loaded\n200 text/event-stream\ndata: {\"token\":\"w1\"}\n\ndata: {\"token\":\"w2\"}\n\ndata: {\"token\":\"w3\"}\n\nevent: error\ndata: {\"code\":\"timeout\"}\n\n504 {\"error\":{\"code\":\"timeout\",\"field\":null}}\n", note: "讀提示 160 ms，第三個 token 在 310 ms 產生，第四個之前逾時：串流以錯誤事件結束，一次回傳是 504" },
      ],
      tests: [
        { kind: 'normal', input: "0 100 1000\nLOAD\nPOST json 3 a b c d e\nPOST sse 5 你好 世界\nGET /healthz\n", output: "loaded\n200 {\"output\":\"e d c\",\"finish_reason\":\"length\",\"elapsed_ms\":300}\n200 text/event-stream\ndata: {\"token\":\"世界\"}\n\ndata: {\"token\":\"你好\"}\n\ndata: [DONE]\n\n200 {\"status\":\"ok\"}\n", note: "P = 0 不花讀提示的時間；5 個詞只取 3 個，finish_reason 是 length；中文詞原樣輸出" },
        { kind: 'normal', input: "10 10 1000\nGET /healthz\nGET /readyz\nPOST sse 3 a b\nLOAD\nLOAD\nGET /readyz\nGET /healthz\nGET /v1/generate\nGET /metrics\n", output: "200 {\"status\":\"ok\"}\n503 {\"status\":\"loading\"}\n503 {\"error\":{\"code\":\"not_ready\",\"field\":null}}\nloaded\nloaded\n200 {\"status\":\"ready\"}\n200 {\"status\":\"ok\"}\n405 {\"error\":{\"code\":\"method_not_allowed\",\"field\":null}}\n404 {\"error\":{\"code\":\"not_found\",\"field\":null}}\n", note: "/healthz 一律 200；載入前的推論請求是 503；載入後 /readyz 才是 200；GET /v1/generate 是 405，不存在的路徑是 404；LOAD 兩次也可以" },
        { kind: 'edge', input: "10 50 100\nLOAD\nPOST sse 8 a b c d e f g h i j\nPOST json 2 a b c d e f g h i j\n", output: "loaded\n504 {\"error\":{\"code\":\"timeout\",\"field\":null}}\n504 {\"error\":{\"code\":\"timeout\",\"field\":null}}\n", note: "讀 10 個詞剛好花 100 ms = D：第一個 token 之前就逾時，串流也回 504" },
        { kind: 'edge', input: "0 100 250\nLOAD\nPOST json 3 a b c\nPOST json 4 a b c d\n", output: "loaded\n200 {\"output\":\"c b a\",\"finish_reason\":\"stop\",\"elapsed_ms\":300}\n504 {\"error\":{\"code\":\"timeout\",\"field\":null}}\n", note: "期限只在 token 之前檢查：3 個 token 在 300 ms 完成仍是 200；第 4 個 token 之前已過 250 ms，回 504" },
        { kind: 'edge', input: "0 100 100\nLOAD\nPOST sse 3 a b c\n", output: "loaded\n200 text/event-stream\ndata: {\"token\":\"c\"}\n\nevent: error\ndata: {\"code\":\"timeout\"}\n\n", note: "送出一個 token 後就到期：200 已送出，只能以錯誤事件結束，不印 [DONE]" },
        { kind: 'edge', input: "0 1 100000\nLOAD\nPOST sse 32 [DONE] timeout \"x\"\nPOST json 1 x y\n", output: "loaded\n200 text/event-stream\ndata: {\"token\":\"\\\"x\\\"\"}\n\ndata: {\"token\":\"timeout\"}\n\ndata: {\"token\":\"[DONE]\"}\n\ndata: [DONE]\n\n200 {\"output\":\"y\",\"finish_reason\":\"length\",\"elapsed_ms\":1}\n", note: "token 包成 JSON：[DONE] 與引號都不會被誤認；M = 1 時兩個詞只輸出一個，finish_reason 是 length" },
        { kind: 'error', input: "20 50 300\nLOAD\nPOST xml 3 a\nPOST json 0 a\nPOST json 33 a\nPOST json 3\nGET\nDELETE /v1/generate\nload\nGET /healthz\n", output: "loaded\nerror: bad command\nerror: bad command\nerror: bad command\nerror: bad command\nerror: bad command\nerror: bad command\nerror: bad command\n200 {\"status\":\"ok\"}\n", note: "格式不對的指令各印 error: bad command，之後的指令照常處理" },
        { kind: 'error', input: "20 50\nLOAD\n", output: "invalid input\n", note: "第一行要有三個整數" },
        { kind: 'error', input: "20 50 0\nLOAD\n", output: "invalid input\n", note: "D 必須是 1–100000" },
        { kind: 'error', input: "20 50 300\n", output: "invalid input\n", note: "沒有任何指令" },
        { kind: 'error', input: "20 50 300\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\nGET /healthz\n", output: "invalid input\n", note: "超過 50 個指令" },
      ],
      hints: [
        '先寫 `generate(words, m)` 回傳 `(tokens, elapsed, timed_out)`，再分別組 `json` 與 `sse` 的輸出。',
        'SSE 的 504 只發生在一個 token 都還沒產生的時候；之後的逾時只能用 `event: error` 結束，而且不印 `[DONE]`。',
        '檢查是「經過的時間 ≥ D」：剛好等於期限也算逾時；最後一個 token 可以在期限之後才完成。',
        '常見錯誤（測資會抓到）：`/healthz` 也看模型有沒有載入、串流逾時時仍印 `[DONE]`、把 token 直接寫在 `data:` 後面而不是包成 JSON、讀提示的時間忘了乘上詞數。',
      ],
      solution: { Python: code`import json
import sys

def dumps(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))

def error(code, field=None):
    return dumps({'error': {'code': code, 'field': field}})

class Service:
    def __init__(self, prefill_ms, token_ms, deadline_ms):
        self.prefill_ms, self.token_ms, self.deadline_ms = prefill_ms, token_ms, deadline_ms
        self.ready = False  # 模型載入前，/readyz 回 503

    def generate(self, words, max_tokens):
        """教學模擬模型（不是真實 LLM 推論）：假時鐘從 0 開始，讀提示花 prefill_ms × 詞數；
        之後每個 token 之前檢查期限，再花 token_ms 吐出一個倒序的詞。回傳 (tokens, elapsed, 是否逾時)。"""
        elapsed, tokens = self.prefill_ms * len(words), []
        for word in list(reversed(words))[:max_tokens]:
            if elapsed >= self.deadline_ms:  # 在步驟之間檢查：過了期限就停，不再白做工
                return tokens, elapsed, True
            elapsed += self.token_ms
            tokens.append(word)
        return tokens, elapsed, False

    def post(self, mode, max_tokens, words):
        if not self.ready:
            return ['503 ' + error('not_ready')]
        tokens, elapsed, timed_out = self.generate(words, max_tokens)
        if timed_out and (mode == 'json' or not tokens):  # 狀態列還沒送出：可以回 504
            return ['504 ' + error('timeout')]
        if mode == 'json':
            reason = 'length' if len(words) > max_tokens else 'stop'
            return ['200 ' + dumps({'output': ' '.join(tokens), 'finish_reason': reason, 'elapsed_ms': elapsed})]
        out = ['200 text/event-stream']
        for token in tokens:
            out += ['data: ' + dumps({'token': token}), '']
        if timed_out:  # 已經送出 200 與部分內容：改用錯誤事件結束
            return out + ['event: error', 'data: ' + dumps({'code': 'timeout'}), '']
        return out + ['data: [DONE]', '']

    def handle(self, line):
        parts = line.split()
        if parts == ['LOAD']:
            self.ready = True
            return ['loaded']
        if len(parts) == 2 and parts[0] == 'GET':
            if parts[1] == '/healthz':  # 存活：行程能回應就是 200
                return ['200 ' + dumps({'status': 'ok'})]
            if parts[1] == '/readyz':
                return ['200 ' + dumps({'status': 'ready'})] if self.ready else ['503 ' + dumps({'status': 'loading'})]
            if parts[1] == '/v1/generate':  # 路徑存在，只是不接受 GET
                return ['405 ' + error('method_not_allowed')]
            return ['404 ' + error('not_found')]
        if (len(parts) >= 4 and parts[0] == 'POST' and parts[1] in ('json', 'sse')
                and parts[2].isascii() and parts[2].isdigit() and 1 <= int(parts[2]) <= 32):
            return self.post(parts[1], int(parts[2]), parts[3:])
        return ['error: bad command']

def parse_head(line):
    parts = line.split()
    if len(parts) != 3 or not all(p.isascii() and p.isdigit() for p in parts):
        return None
    prefill, token, deadline = map(int, parts)
    if prefill > 1000 or not 1 <= token <= 1000 or not 1 <= deadline <= 100000:
        return None
    return prefill, token, deadline

def main():
    lines = sys.stdin.read().replace('\r', '').split('\n')
    while lines and not lines[-1].strip():
        lines.pop()
    head = parse_head(lines[0]) if lines else None
    commands = lines[1:]
    if head is None or not 1 <= len(commands) <= 50:
        print('invalid input')
        return
    service = Service(*head)
    for line in commands:
        for out in service.handle(line):
            print(out)

main()` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ops02-q-wsgi', prompt: '一個 WSGI 應用程式 `app(environ, start_response)` 應該怎麼產生回應？',
      options: [
        '回傳 `json.dumps(result)` 這個字串，伺服器會自動轉成 bytes',
        '先呼叫 `start_response`，再回傳 bytes 的串列 `[body]`',
        '回傳 `(200, body)` 這個 tuple，由伺服器依第一個值設定狀態碼',
        '只呼叫 `start_response`，把內容放在它的第三個參數',
      ],
      answer: 1, explanation: 'WSGI 規定應用程式先呼叫 `start_response` 設定狀態列與標頭，再回傳 bytes 的可迭代物件。回傳 `str` 不行，伺服器不會替你轉換，要先 `.encode()`；WSGI 沒有「回傳 tuple 設定狀態碼」的約定，狀態列只由 `start_response` 設定；`start_response` 的第三個參數 `exc_info` 是處理例外用的，不是回應內容。',
    },
    {
      id: 'ops02-q-422', prompt: '用本課範例的 `validate` 檢查請求內容 `{"prompt": "hi", "max_tokens": "4"}`，會得到什麼？',
      options: [
        '400 `invalid_json`，因為 `"4"` 不是數字，整段無法解析',
        '200，伺服器會把 `"4"` 轉成整數 4 再生成',
        '422 `wrong_type`，欄位是 `max_tokens`',
        '413 Content Too Large，因為內容超過大小上限',
      ],
      answer: 2, explanation: '這段內容是合法的 JSON 物件，伺服器讀得懂，所以不是 400；`max_tokens` 的值是字串，不符合「整數」的約定，回 422 `wrong_type` 並指出欄位。範例不會替使用者轉型：默默接受 `"4"` 會讓約定變得模糊。內容只有 35 個位元組，遠小於大小上限，不是 413。',
    },
    {
      id: 'ops02-q-bool', prompt: '某個端點用下面的程式檢查 `max_tokens`。收到 `{"prompt": "hi", "max_tokens": true}` 時會怎樣？',
      code: { language: 'Python', text: 'max_tokens = req.get(\'max_tokens\', 8)\nif not isinstance(max_tokens, int) or not 1 <= max_tokens <= 32:\n    return error(422, \'invalid_value\', \'max_tokens\')' },
      options: [
        '回 422，因為 true 不是整數',
        '回 400，因為 JSON 沒有布林值',
        '`json.loads` 丟出例外，回 500',
        '通過，當成 `max_tokens = 1`',
      ],
      answer: 3, explanation: '`json.loads` 把 true 讀成 Python 的 `True`；`bool` 是 `int` 的子類別，`isinstance(True, int)` 是 True，`1 <= True <= 32` 也成立，所以請求通過、生成 1 個 token。JSON 本來就有 true 與 false，不會解析失敗。要擋下它，改用 `type(max_tokens) is not int`。',
    },
    {
      id: 'ops02-q-stream-error', prompt: 'SSE 串流已經送出 200 與三個 token 事件，第四個 token 之前超過期限。伺服器接下來能做什麼？',
      options: [
        '送 `event: error` 事件再結束',
        '改送 504 狀態列，取代已送出的 200',
        '先不處理，等下一個請求再回報錯誤',
        '送出 `data: [DONE]`，讓用戶端正常結束',
      ],
      answer: 0, explanation: '狀態列在送出第一段內容時就已經送出，無法收回，所以只能在串流裡用錯誤事件告知，並且不送 `[DONE]`，用戶端看到沒有 `[DONE]` 就知道結果不完整。HTTP 不能在同一個回應中再送一次狀態列；下一個請求與這個請求無關；送 `[DONE]` 會讓用戶端把不完整的結果當成完整的。',
    },
    {
      id: 'ops02-q-probe', prompt: '模型載入要 90 秒。某個服務的存活檢查 `/healthz` 要求模型已載入才回 200，平台在連續失敗 30 秒後重新啟動容器。會發生什麼事？',
      options: [
        '90 秒後模型載入完成，服務正常上線',
        '負載平衡器先送流量進來，請求排隊等模型',
        '載入完成前就被重新啟動，一再循環',
        '沒有影響，存活檢查在載入完成後才開始',
      ],
      answer: 2, explanation: '存活檢查失敗時平台會重新啟動容器；載入要 90 秒，30 秒就被判定失敗，每次重新啟動又從頭載入，永遠上不了線。存活檢查應該只確認行程能回應，模型是否載入交給 `/readyz`：就緒檢查失敗只會暫停送流量，不會重新啟動。所以服務不會在 90 秒後上線；流量要等 `/readyz` 成功才會送進來，不會先排隊；存活檢查從容器啟動就開始執行，不會等模型載入。',
    },
    {
      id: 'ops02-q-504', prompt: 'API 服務呼叫模型，模型在期限內沒有生成完。回給用戶端的狀態碼最適合哪一個？',
      options: ['408 Request Timeout', '504 Gateway Timeout', '429 Too Many Requests', '200 OK，內容寫 `{"error": "timeout"}`'],
      answer: 1, explanation: '服務在這裡扮演模型的閘道，上游（模型）沒有在期限內回應，所以是 504。408 表示用戶端送請求送得太慢，與模型無關；429 是超過限流或配額；回 200 再把錯誤放進內容，監控與重試邏輯都只看狀態碼，會把失敗當成成功。',
    },
    {
      id: 'ops02-q-clock', prompt: '本課的程式都用注入的假時鐘計算時間，而不是 `time.sleep` 與真實時鐘。最主要的好處是什麼？',
      options: [
        '真實時鐘在 WSGI 應用程式裡讀不到時間',
        '假時鐘讓模型真的跑得比較快',
        '用 `time.sleep` 會讓狀態碼變成 408',
        '結果可重現，測試不必真的等待',
      ],
      answer: 3, explanation: '假時鐘只在模擬的工作完成時前進，逾時的情境每次都在同一個 token 發生，輸出可以由測試比對，也不用真的等幾百毫秒。WSGI 應用程式可以讀真實時間；假時鐘不會改變模型真正的速度，只是不再讀真實時間；`time.sleep` 只是讓程式暫停，與狀態碼無關。',
    },
    {
      id: 'ops02-q-ttft', prompt: '同一個請求改用 SSE 串流回應，與一次回傳整份 JSON 相比，主要改變了什麼？',
      options: [
        '第一個 token 提早送達，總時間大致不變',
        '總生成時間減半，因為 token 可以平行生成',
        '不再需要設定逾時，串流不會卡住',
        '狀態碼可以在串流結束時再決定',
      ],
      answer: 0, explanation: '串流讓每個 token 生成後立刻送出，使用者很快看到第一個字，但模型仍然一個接一個地生成，總時間不變。自回歸生成無法平行產生 token；串流照樣可能卡住，仍然需要期限；狀態列在送出第一段時就固定了，不能等到結束才決定。',
    },
  ],
};
