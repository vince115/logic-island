import type { LessonContent } from '../schema';

const code = String.raw;

/*
 * OPS03 模型閘道與供應商整合 (python-code: Python only, standard library, no visualization). Every example and the
 * reference solution run in the curriculum code tests; their outputs and the exercise's expected outputs were produced by
 * running the programs (the same under PYTHONHASHSEED 0 and 1). The providers alpha, beta and gamma, the model tiny-gen-1
 * and the teams are made up; every "model" is a deterministic teaching stub (a fixed rule or a scripted outcome), not a
 * real language model. Time comes from a fake clock (request timestamps and per-outcome costs in ms), never a real one,
 * and the cost figures of e-cost are invented round numbers for practising the comparison, not anyone's prices. Keys are
 * obviously fake (sk-test-0000-FAKE-KEY-FOR-LESSON, gw-*-FAKE).
 */
export const OPS03: LessonContent = {
  lessonId: 'OPS03',
  motivation: 'OPS02 把一個模型包成了 HTTP 端點，但真正的 AI 產品很少只靠一個模型：搜尋團隊用一家供應商、客服團隊用另一家，還有一台自架的模型伺服器當備援。若每個服務都直接呼叫每一家，各自處理不同的請求格式、錯誤與金鑰，一家供應商限流或故障就讓整個產品停擺，月底也說不清楚哪個團隊用掉了多少 token。模型閘道（model gateway）是放在服務與供應商之間的一層：服務只認得一種介面，閘道負責翻譯格式、保管金鑰、記帳與擋下超量請求，並在主要模型出問題時依序改走備援。這一課用 Python 標準函式庫一步步寫出這個閘道，在固定的故障情境下看每個請求走過的路線，最後比較託管 API 與自架開源模型該怎麼選。',
  sections: [
    {
      id: 'why-gateway', title: '為什麼需要模型閘道',
      blocks: [
        { type: 'p', text: '想像「海鷗書店」的三個團隊都在用語言模型：搜尋團隊 search 產生商品摘要、廣告團隊 ads 寫文案、客服團隊做問答。沒有閘道時，每個服務都裝了各家供應商的用戶端程式、把供應商金鑰寫在自己的設定裡、自己決定逾時與重試。結果是：同一個「限流」在三個服務裡有三種處理方式；換一家供應商要改三份程式；有人把金鑰貼進了程式庫；主要供應商故障的那一個小時，三個功能一起壞掉。' },
        { type: 'table', head: ['閘道的職責', '沒有閘道時的問題', '本課的哪一段'], rows: [
          ['統一介面（unified interface）', '每個服務都要懂每一家的請求、回應與錯誤格式', '轉接器與錯誤正規化'],
          ['集中保管金鑰', '供應商金鑰散在各服務的設定與程式庫裡，換金鑰要改很多地方', '金鑰、紀錄與團隊配額'],
          ['團隊配額與用量紀錄', '一個團隊的批次工作用光整個公司的額度，也算不出各團隊的成本', '金鑰、紀錄與團隊配額'],
          ['備援路由（fallback routing）', '主要模型限流、逾時或故障時，功能直接失敗', '備援路由、重試上限與期限'],
          ['可觀測性', '出錯時不知道是哪一家、重試了幾次、花了多久', '每一段的請求紀錄與路線'],
        ] },
        { type: 'p', text: '服務呼叫閘道時只說「我是哪個團隊、要用哪個模型別名（例如 `chat-default`）、提示是什麼」，閘道依路由表決定實際送到哪一家、哪個模型。這和一般的 API 閘道或反向代理很像，差別在於模型閘道懂得模型的語意：它知道 token 怎麼計算、哪些錯誤值得換一家再試、哪些錯誤換了也沒用。' },
        { type: 'callout', tone: 'note', title: '本課的供應商與模型都是虛構的教學替身', text: '供應商 `alpha`、`beta`、自架的 `gamma`、模型 `tiny-gen-1`、團隊與金鑰都是虛構的。程式裡的「模型」只是決定性的教學替身（stub）：回應由固定規則或事先寫好的劇本決定，是教學模擬，不是真實 LLM 推論。時間也來自假時鐘（請求的時間戳記與每種結果固定花費的毫秒數），所以每次執行的輸出都一樣，可以逐行對照。' },
      ],
    },
    {
      id: 'adapters', title: '統一介面：轉接器與錯誤正規化',
      blocks: [
        { type: 'p', text: '各家供應商的介面通常長得不一樣。閘道為每一家寫一個轉接器（adapter）：把閘道自己的請求翻成那一家的格式，再把那一家的回應或錯誤翻回閘道的格式。服務只看得到翻譯後的結果，換供應商時只要新增或修改一個轉接器。下面三家刻意用了三種常見的錯誤表達方式。' },
        { type: 'table', head: ['供應商', '請求', '成功回應', '錯誤的樣子'], rows: [
          ['alpha（託管 API）', 'JSON：model、messages、max_tokens', 'choices[0].message.content 與 usage 的 input_tokens／output_tokens', 'HTTP 狀態碼：429 加上 retry-after 標頭（秒）、400 是請求不合法'],
          ['beta（託管 API）', '字典：prompt、params.limit', 'output 與 tokens 的 prompt／completion', '一律「成功」回傳，錯誤藏在內容：ok 為 False、err.code 是 RATE 或 INTERNAL、wait_ms 是毫秒'],
          ['gamma（自架伺服器）', '一段純文字提示', '一行文字「輸入token 輸出token 內容」', '等不到回應時丟出 TimeoutError 例外'],
        ] },
        { type: 'example', id: 'e-adapters' },
        { type: 'p', text: '三個轉接器都回傳同一種字典：成功時是 provider、text 與 tokens（輸入加輸出），失敗時是 provider、kind 與 retry_after_ms。注意單位也一起統一：alpha 的 retry-after 是秒、beta 的 wait_ms 是毫秒，翻譯後都是毫秒。範例以字元數當作 token 數，只是示意；真實的 token 數由各家的分詞器決定（GEN01 的 BPE），同一段文字在不同模型的 token 數不同，所以用量要以供應商回報的數字為準。' },
        { type: 'table', head: ['正規化後的錯誤', '例子', '同一家重試？', '換下一家？', '回給呼叫端'], rows: [
          ['rate_limited', 'alpha 的 429、beta 的 RATE', '不立刻重試（對方已說太忙）', '是', '全部失敗時 503，附上可重試的時間'],
          ['timeout', 'gamma 的 TimeoutError', '不重試（再等一次很可能一樣慢，還會吃掉期限）', '是', '期限用完時 504'],
          ['upstream_error', 'alpha 的 5xx、beta 的 INTERNAL', '可以重試，但有次數上限', '重試用完後是', '全部失敗時 503'],
          ['bad_request', 'alpha 的 400', '否', '否：同樣的內容送到哪一家都不合法', '400，由呼叫端修正請求'],
          ['auth_error', '金鑰失效的 401', '否', '可以，但要立刻通知維運', '不把供應商的錯誤細節直接轉給呼叫端'],
        ] },
        { type: 'callout', tone: 'warning', title: '常見錯誤：只看 HTTP 狀態碼判斷成功', text: 'beta 這類介面即使出錯也回 200，錯誤放在內容裡。轉接器若只檢查狀態碼，就會把 `{"ok": false, ...}` 當成模型的回答交給服務，使用者看到一段錯誤字串，而閘道的紀錄卻寫著成功、也不會改走備援。每個轉接器都要依那一家的文件判斷成功與失敗，並把錯誤翻成閘道自己的種類；也不要把供應商的原始錯誤訊息直接轉給服務，否則服務又會依賴某一家的格式。' },
      ],
    },
    {
      id: 'keys-quota', title: '金鑰、請求紀錄與團隊配額',
      blocks: [
        { type: 'p', text: '閘道把供應商金鑰集中保管在自己的機密設定（環境變數或機密管理服務）中，團隊拿到的是閘道發的團隊金鑰。這樣換供應商金鑰只改一處；停用某個團隊只要撤銷它的團隊金鑰，不必動到供應商；供應商金鑰也從不出現在服務、瀏覽器或程式庫裡。紀錄中需要辨識是哪一把金鑰時，只印前後幾個字元。' },
        { type: 'p', text: '配額（quota）限制每個團隊在一段時間內能用多少 token，避免一個團隊的批次工作用光全公司的額度。下面的範例用固定視窗（fixed window）：以 `now // 60` 算出現在屬於第幾個 60 秒視窗，換到新視窗時用量歸零。關鍵在於呼叫前還不知道模型會輸出多少，所以先以「提示的 token + max_tokens」當作這次最多會用的量來檢查（預留），呼叫完成後再依實際用量記帳。' },
        { type: 'example', id: 'e-quota' },
        { type: 'p', text: '逐行看輸出：t=12 時 ads 已用 130，預留 60 + 100 = 160，合計 290 不超過 300，通過後實際只用了 100。t=30 的請求預留 40 + 100 = 140，230 + 140 > 300 被拒絕，回 429 並告訴呼叫端 30 秒後（下一個視窗開始）再試；其實它實際只會用 70，剛好 300，但閘道在呼叫前無法知道，寧可保守。t=41 有人直接拿供應商金鑰來呼叫閘道，得到 401：供應商金鑰不是團隊的身分。t=61 進入新視窗，ads 的用量重新從 0 開始。' },
        { type: 'table', head: ['請求紀錄的欄位', '用途'], rows: [
          ['時間、團隊、模型別名', '依團隊統計用量與分攤成本（chargeback），找出用量突然暴增的服務'],
          ['實際的供應商與路線', '追查回答品質變差是不是因為改走了備援模型'],
          ['狀態碼與錯誤種類', '計算各家的錯誤率，決定路由表的順序'],
          ['輸入與輸出 token、延遲', '核對供應商帳單、設定配額與逾時'],
          ['金鑰（遮罩後）', '知道是哪一把金鑰出問題，但紀錄外洩也拿不到完整金鑰'],
        ] },
        { type: 'p', text: '紀錄預設不要存完整的提示與回答：它們可能含有個人資料或商業機密。需要除錯時，可以只存長度或雜湊值，或在明確的保存期限與權限控管下抽樣保存。' },
        { type: 'callout', tone: 'warning', title: '常見錯誤：呼叫完才檢查配額', text: '如果只在請求完成後才把用量加上去、再檢查有沒有超過，同一個時刻湧進來的一大批請求在檢查時都還沒記帳，會一起通過，最後遠遠超過配額。正確的順序是呼叫前預留最多可能用掉的量，呼叫後再依實際用量調整。另一個常見錯誤是把供應商金鑰放進前端程式碼讓瀏覽器直接呼叫：任何人打開開發者工具就能拿走它。' },
        { type: 'callout', tone: 'note', title: '固定視窗的邊界問題', text: '固定視窗最簡單，但視窗邊界前後可能用到兩倍配額：t=59 用滿一個視窗，t=60 新視窗又能用滿一次。滑動視窗（sliding window）或權杖桶（token bucket）可以讓用量更平均，代價是多記一些狀態。不論哪一種，時間都要從可替換的時鐘取得，測試時才能像本課一樣用假時鐘重現。' },
      ],
    },
    {
      id: 'fallback', title: '備援路由、重試上限與期限',
      blocks: [
        { type: 'p', text: '路由表為模型別名列出依序嘗試的供應商，例如 `chat-default` → alpha、beta、gamma。每次嘗試失敗後，閘道依正規化後的錯誤種類決定下一步：5xx 可以在同一家重試，但有次數上限；限流與逾時直接換下一家；400 直接回給呼叫端。再加上兩道總上限：整個請求最多嘗試幾次，以及整個請求的期限（deadline）。下面的閘道在九個固定的故障情境下印出每個請求的狀態、由誰回應、花了多久（假時鐘）與走過的路線。' },
        { type: 'example', id: 'e-gateway' },
        { type: 'table', head: ['請求', '情境', '發生了什麼'], rows: [
          ['r2', '限流', 'alpha 回限流，不在同一家重試，直接換 beta 成功'],
          ['r3', '逾時', 'alpha 等滿 2000 ms 沒有回應，換 beta；總共花了 2300 ms'],
          ['r4、r5', '5xx', '一次 5xx 後重試 alpha 就成功；連續兩次 5xx 用完重試上限 1，改走 beta'],
          ['r6', '請求不合法', 'alpha 回 400，不換家，直接回 400'],
          ['r7', '嘗試上限', '第 4 次嘗試是 gamma 的 5xx，雖然 gamma 還能重試一次，但總嘗試上限 4 已到，回 503'],
          ['r8', '期限', '兩次逾時用掉 4000 ms，第三次嘗試只剩 500 ms 可等，期限用完回 504'],
          ['r9', '超過配額', 'ads 已用 150，再要 200 超過 300，不呼叫任何供應商就回 429'],
        ] },
        { type: 'list', items: [
          '每次嘗試的逾時是 `min(單次上限, 剩餘期限)`：r8 的第三次嘗試只等 500 ms，否則請求會比承諾給呼叫端的期限還晚回來。',
          '重試要有上限，而且要算進所有層：服務、閘道、供應商的用戶端各重試 3 次，最壞情況一個使用者請求會打出 3 × 3 × 3 = 27 次呼叫，在供應商已經過載時把它壓得更垮（重試風暴）。',
          '真實的閘道在重試之間會等一段逐次加倍、加上隨機抖動（jitter）的時間，並尊重 retry-after；本課用假時鐘，只記錄每種結果花費的固定時間。',
          '主要模型連續失敗時，可以加上斷路器（circuit breaker）：一段時間內直接跳過它，不再讓每個請求都先浪費一次嘗試。範例最後一行的 alpha=11 就是沒有斷路器的代價。',
          '失敗的嘗試不扣團隊配額（r6 的 400 沒有扣），但供應商可能仍會對逾時或中途失敗的請求收費，帳單要以供應商回報的用量核對。',
        ] },
        { type: 'callout', tone: 'warning', title: '常見錯誤：把備援模型當成等價的替身', text: '備援模型的品質、上下文長度、輸出格式與費用都可能不同：主要模型能遵守的 JSON 格式，備援模型不一定做得到。備援模型要和主要模型用同一套評估資料測過才放進路由表，提示也可能要為它調整；回應中要記錄實際由哪一家產生（例如 `via=beta`），品質出問題時才查得到。串流回應更要小心：已經送出前幾段文字之後，不能悄悄換一個模型從頭生成再接上去，只能結束這次串流並回報錯誤；換家只能在第一段送出之前。' },
      ],
    },
    {
      id: 'hosted-vs-self', title: '託管 API 與自架開源模型的取捨',
      blocks: [
        { type: 'p', text: '路由表上的每一個選項，背後是「用託管 API」還是「自己架設開源模型」的決定。託管 API 按用量付費，由供應商負責硬體與模型；自架是在自己的 GPU 伺服器上執行開放權重的模型，固定成本與維運工作都在自己身上。' },
        { type: 'table', head: ['面向', '託管 API', '自架開源模型'], rows: [
          ['成本', '按 token 計費，沒有固定成本；用量大時單價累積得快', 'GPU 伺服器與人力是固定成本，用量夠大且穩定時每 token 成本較低'],
          ['延遲', '要經過網際網路，尖峰時可能排隊或被限流', '可以放在服務旁邊，但容量不足時排隊更嚴重，需要自己留餘裕'],
          ['資料控管', '提示與回答會送到供應商，要看合約的保存與使用條款', '資料不離開自己的網路，較容易符合法規或客戶要求'],
          ['維運負擔', '幾乎沒有：不必管 GPU、驅動程式、模型伺服器', '要負責部署、擴充、監控、值班、安全更新與模型升級'],
          ['模型選擇', '通常能用到較強的模型，但版本由供應商決定、可能被停用', '可以固定版本、微調，但只能選開放權重的模型'],
          ['尖峰與擴充', '容量由供應商提供，受限流與配額限制', '要事先買足容量，閒置時也在付費'],
        ] },
        { type: 'example', id: 'e-cost' },
        { type: 'p', text: '用量小時，自架的固定成本（至少兩台伺服器加上維運人力）攤在很少的 token 上：每月 100 M token 時，自架每 100 萬 token 要 832 元，託管只要 60 元。用量大時，託管的費用隨用量直線成長，自架則一台一台增加，每台每月 21600 元處理 600 M token，等於每 100 萬 token 36 元，比託管便宜，所以總有一個用量之後自架比較划算。注意伺服器只能整台增加，成本是階梯狀的：1800 M 時剛好用滿三台而比較便宜，2000 M 要第四台反而又輸給託管，從 2200 M 起才一直比較便宜。' },
        { type: 'p', text: '成本只是其中一個面向。資料依法不能離開公司網路時，即使自架比較貴也得自架；團隊沒有人能處理 GPU 與模型伺服器的值班時，自架的隱藏成本會遠超過表上的人力數字。很多團隊選擇混合：穩定的大量工作與敏感資料走自架模型，尖峰的溢出流量與自架故障時的備援走託管 API。因為服務只呼叫閘道的模型別名，這些組合只要改閘道的路由表，服務的程式一行都不用動。' },
        { type: 'callout', tone: 'tip', title: '用閘道的紀錄來做決定', text: '比較成本時，最可靠的輸入是閘道的請求紀錄：每個團隊、每個模型別名每月實際用了多少 token、尖峰時每秒多少請求、各家的錯誤率與延遲。先讓閘道記錄一段時間，再用真實的用量曲線計算，而不是用估計的平均值。' },
        { type: 'callout', tone: 'note', title: '下一課', text: 'OPS04 在模擬的 Docker 終端機中把 OPS02 的服務打包成容器映像，讓本機與正式環境執行相同的環境；閘道本身也是一個這樣部署的服務。' },
      ],
    },
  ],
  examples: [
    {
      id: 'e-adapters', title: '三家供應商、三種格式：轉接器翻成同一種結果',
      description: 'alpha 用 HTTP 狀態碼與標頭表達錯誤，beta 一律回傳字典、錯誤藏在內容裡，自架的 gamma 太慢時丟出例外；三個轉接器把成功與失敗都翻成閘道的格式，時間單位統一為毫秒。三家都是教學替身，不是真實 LLM 推論。',
      code: { Python: code`import json

# 三家虛構供應商的教學替身（stub）：回應由程式寫死，不是真實 LLM 推論。
# 它們的請求、回應與錯誤格式刻意各不相同。
def alpha_api(body):
    """HTTP 風格：回傳 (狀態碼, 標頭, JSON 文字)，錯誤看狀態碼。"""
    text = json.loads(body)['messages'][-1]['content']
    if text == 'busy':
        return 429, {'retry-after': '2'}, json.dumps({'error': {'type': 'rate_limit'}})
    if text == '':
        return 400, {}, json.dumps({'error': {'type': 'invalid_request'}})
    reply = {'choices': [{'message': {'content': 'A:' + text}}],
             'usage': {'input_tokens': len(text), 'output_tokens': 4}}
    return 200, {}, json.dumps(reply)

def beta_api(payload):
    """永遠「成功」回傳一個字典，錯誤藏在內容裡。"""
    if payload['prompt'] == 'busy':
        return {'ok': False, 'err': {'code': 'RATE', 'wait_ms': 1500}}
    if payload['prompt'] == 'crash':
        return {'ok': False, 'err': {'code': 'INTERNAL', 'wait_ms': 0}}
    return {'ok': True, 'output': 'B:' + payload['prompt'],
            'tokens': {'prompt': len(payload['prompt']), 'completion': 3}}

def gamma_server(prompt):
    """自架模型伺服器：回傳一行文字，太慢時丟出例外。"""
    if prompt == 'slow':
        raise TimeoutError('no reply in 2000 ms')
    return f'{len(prompt)} 2 G:{prompt}'

# ---- 閘道的轉接器（adapter）：每家都翻成同一種結果 ----
def ok(provider, text, t_in, t_out):
    return {'ok': True, 'provider': provider, 'text': text, 'tokens': t_in + t_out}

def fail(provider, kind, retry_after_ms=0):
    return {'ok': False, 'provider': provider, 'kind': kind, 'retry_after_ms': retry_after_ms}

def call_alpha(prompt):
    body = json.dumps({'model': 'tiny-gen-1', 'max_tokens': 64,
                       'messages': [{'role': 'user', 'content': prompt}]})
    status, headers, raw = alpha_api(body)
    data = json.loads(raw)
    if status == 200:
        u = data['usage']
        return ok('alpha', data['choices'][0]['message']['content'], u['input_tokens'], u['output_tokens'])
    kind = {429: 'rate_limited', 400: 'bad_request'}.get(status, 'upstream_error')
    return fail('alpha', kind, int(headers.get('retry-after', '0')) * 1000)

def call_beta(prompt):
    data = beta_api({'prompt': prompt, 'params': {'limit': 64}})
    if data['ok']:
        return ok('beta', data['output'], data['tokens']['prompt'], data['tokens']['completion'])
    kind = {'RATE': 'rate_limited'}.get(data['err']['code'], 'upstream_error')
    return fail('beta', kind, data['err']['wait_ms'])

def call_gamma(prompt):
    try:
        t_in, t_out, text = gamma_server(prompt).split(' ', 2)
    except TimeoutError:
        return fail('gamma', 'timeout')
    return ok('gamma', text, int(t_in), int(t_out))

for call, prompt in [(call_alpha, 'hi'), (call_alpha, 'busy'), (call_alpha, ''),
                     (call_beta, 'hi'), (call_beta, 'busy'), (call_beta, 'crash'),
                     (call_gamma, 'hi'), (call_gamma, 'slow')]:
    r = call(prompt)
    if r['ok']:
        detail = f"text={r['text']} tokens={r['tokens']}"
    else:
        detail = f"error={r['kind']} retry_after_ms={r['retry_after_ms']}"
    print(f"{r['provider']:<5} {prompt!r:<7} -> {detail}")` },
      output: 'alpha \'hi\'    -> text=A:hi tokens=6\nalpha \'busy\'  -> error=rate_limited retry_after_ms=2000\nalpha \'\'      -> error=bad_request retry_after_ms=0\nbeta  \'hi\'    -> text=B:hi tokens=5\nbeta  \'busy\'  -> error=rate_limited retry_after_ms=1500\nbeta  \'crash\' -> error=upstream_error retry_after_ms=0\ngamma \'hi\'    -> text=G:hi tokens=4\ngamma \'slow\'  -> error=timeout retry_after_ms=0',
    },
    {
      id: 'e-quota', title: '團隊金鑰、固定視窗配額與請求紀錄',
      description: '供應商金鑰只存在閘道，團隊用閘道發的金鑰呼叫；每個團隊每 60 秒有 token 配額，呼叫前以「提示 + max_tokens」預留，呼叫後依實際用量記帳。時間是假時鐘，模型是決定性的教學替身。',
      code: { Python: code`# 金鑰只放在閘道：團隊拿到的是閘道發的團隊金鑰，供應商金鑰不離開閘道（都是假的教學值）
PROVIDER_KEY = 'sk-test-0000-FAKE-KEY-FOR-LESSON'
TEAM_KEYS = {'gw-search-FAKE': 'search', 'gw-ads-FAKE': 'ads'}
QUOTA = {'search': 600, 'ads': 300}   # 每個 60 秒視窗可用的 token
WINDOW = 60

def fake_model(prompt_tokens, max_tokens):
    """教學替身：輸出長度由規則決定，不是真實 LLM 推論。"""
    return min(max_tokens, prompt_tokens // 2 + 10)

def mask(key):
    return key[:8] + '...' + key[-4:]

usage = {}   # team -> [視窗編號, 這個視窗已用的 token]
log = []

def handle(now, team_key, prompt_tokens, max_tokens):
    team = TEAM_KEYS.get(team_key)
    if team is None:
        log.append((now, '?', 401, 'unknown team key', 0))
        return
    window = now // WINDOW
    if usage.get(team, [None])[0] != window:
        usage[team] = [window, 0]          # 新的視窗：用量歸零
    reserve = prompt_tokens + max_tokens   # 呼叫前只知道「最多」會用多少
    if usage[team][1] + reserve > QUOTA[team]:
        wait = (window + 1) * WINDOW - now
        log.append((now, team, 429, f'quota_exceeded retry_after={wait}s', 0))
        return
    used = prompt_tokens + fake_model(prompt_tokens, max_tokens)  # 呼叫後依實際用量記帳
    usage[team][1] += used
    log.append((now, team, 200, f'used {usage[team][1]}/{QUOTA[team]}', used))

for now, key, p, m in [(0, 'gw-search-FAKE', 100, 200), (5, 'gw-ads-FAKE', 80, 100),
                       (12, 'gw-ads-FAKE', 60, 100), (20, 'gw-search-FAKE', 200, 200),
                       (30, 'gw-ads-FAKE', 40, 100), (41, 'sk-test-0000-FAKE-KEY-FOR-LESSON', 10, 10),
                       (61, 'gw-ads-FAKE', 60, 100)]:
    handle(now, key, p, m)

print('upstream key (masked):', mask(PROVIDER_KEY))
for now, team, status, note, tokens in log:
    print(f't={now:>3}s {team:<6} {status} tokens={tokens:<3} {note}')
totals = {}
for _, team, status, _, tokens in log:
    if team != '?':
        totals[team] = totals.get(team, 0) + tokens
for team in sorted(totals):
    print(f'{team}: {totals[team]} tokens in {sum(1 for e in log if e[1] == team)} requests')` },
      output: 'upstream key (masked): sk-test-...SSON\nt=  0s search 200 tokens=160 used 160/600\nt=  5s ads    200 tokens=130 used 130/300\nt= 12s ads    200 tokens=100 used 230/300\nt= 20s search 200 tokens=310 used 470/600\nt= 30s ads    429 tokens=0   quota_exceeded retry_after=30s\nt= 41s ?      401 tokens=0   unknown team key\nt= 61s ads    200 tokens=100 used 100/300\nads: 330 tokens in 4 requests\nsearch: 470 tokens in 2 requests',
    },
    {
      id: 'e-gateway', title: '備援路由：限流、逾時、5xx、配額與期限的九個情境',
      description: '路由表依序是 alpha、beta、gamma；5xx 在同一家最多重試 1 次，限流與逾時直接換下一家，400 不換家；整個請求最多嘗試 4 次、期限 4500 ms。每個供應商依劇本回傳結果（教學替身，不是真實 LLM 推論），印出每個請求的狀態、由誰回應、花費的假時鐘時間與路線。',
      code: { Python: code`ROUTE = ['alpha', 'beta', 'gamma']       # 依序嘗試：主要模型、備援一、備援二
COST_MS = {'ok': 300, 'error': 200, 'limited': 50, 'bad': 50}
TIMEOUT_MS = 2000      # 單次嘗試最多等多久
DEADLINE_MS = 4500     # 整個請求的期限（由假時鐘計時）
RETRIES = 1            # 5xx 時同一家最多再試 1 次
MAX_ATTEMPTS = 4       # 整個請求最多嘗試 4 次
QUOTA = {'search': 1000, 'ads': 300}   # 每個視窗的 token 配額

class Gateway:
    def __init__(self):
        self.used = {team: 0 for team in QUOTA}
        self.attempts = {name: 0 for name in ROUTE}

    def handle(self, team, tokens, script):
        """script：每家供應商依序回傳的結果（教學替身，不是真實 LLM 推論）；沒寫到的一律 ok。"""
        if self.used[team] + tokens > QUOTA[team]:
            return 429, 'quota', 0, []          # 超過配額：不呼叫任何供應商
        clock, route = 0, []
        for name in ROUTE:
            tries = 0
            while True:
                if len(route) == MAX_ATTEMPTS:
                    return 503, '-', clock, route
                if clock >= DEADLINE_MS:
                    return 504, '-', clock, route
                outcome = script.get(name, []).pop(0) if script.get(name) else 'ok'
                self.attempts[name] += 1
                tries += 1
                if outcome == 'timeout':
                    clock += min(TIMEOUT_MS, DEADLINE_MS - clock)
                else:
                    clock += COST_MS[outcome]
                route.append(f'{name}:{outcome}')
                if outcome == 'ok':
                    self.used[team] += tokens
                    return 200, name, clock, route
                if outcome == 'bad':                 # 請求本身有錯：換家也沒用
                    return 400, '-', clock, route
                if outcome == 'error' and tries <= RETRIES:
                    continue                          # 5xx：同一家再試一次
                break                                 # 限流、逾時或重試用完：換下一家
        return (504 if clock >= DEADLINE_MS else 503), '-', clock, route

gw = Gateway()
scenarios = [
    ('normal', 'search', 200, {}),
    ('rate limited', 'search', 200, {'alpha': ['limited']}),
    ('timeout', 'search', 200, {'alpha': ['timeout']}),
    ('5xx once', 'search', 200, {'alpha': ['error']}),
    ('5xx twice', 'ads', 150, {'alpha': ['error', 'error']}),
    ('bad request', 'ads', 100, {'alpha': ['bad']}),
    ('attempt cap', 'search', 100, {'alpha': ['error', 'error'], 'beta': ['limited'], 'gamma': ['error']}),
    ('deadline', 'search', 100, {'alpha': ['timeout'], 'beta': ['timeout'], 'gamma': ['timeout']}),
    ('quota exceeded', 'ads', 200, {}),
]
for i, (label, team, tokens, script) in enumerate(scenarios, 1):
    status, via, ms, route = gw.handle(team, tokens, script)
    print(f'r{i} {label:<14} {team:<6} {status} via={via:<5} {ms:>4}ms {" > ".join(route) or "-"}')
print('tokens:', ', '.join(f'{t}={gw.used[t]}/{QUOTA[t]}' for t in sorted(gw.used)))
print('attempts:', ', '.join(f'{p}={gw.attempts[p]}' for p in ROUTE))` },
      output: 'r1 normal         search 200 via=alpha  300ms alpha:ok\nr2 rate limited   search 200 via=beta   350ms alpha:limited > beta:ok\nr3 timeout        search 200 via=beta  2300ms alpha:timeout > beta:ok\nr4 5xx once       search 200 via=alpha  500ms alpha:error > alpha:ok\nr5 5xx twice      ads    200 via=beta   700ms alpha:error > alpha:error > beta:ok\nr6 bad request    ads    400 via=-       50ms alpha:bad\nr7 attempt cap    search 503 via=-      650ms alpha:error > alpha:error > beta:limited > gamma:error\nr8 deadline       search 504 via=-     4500ms alpha:timeout > beta:timeout > gamma:timeout\nr9 quota exceeded ads    429 via=quota    0ms -\ntokens: ads=150/300, search=800/1000\nattempts: alpha=11, beta=5, gamma=2',
    },
    {
      id: 'e-cost', title: '託管 API 與自架模型的每月成本',
      description: '以虛構的示意數字比較兩種做法：託管按 token 計費，自架是整台增加的伺服器加上固定的維運人力，而且至少兩台以維持高可用；找出自架開始比較便宜的用量。全部用整數計算。',
      code: { Python: code`# 虛構的示意數字（單位：元／月），只用來練習比較的方法，不是任何真實價目
HOSTED_PER_M = 60          # 託管 API：每 100 萬 token 60 元，用多少付多少
SERVER_MONTH = 21600       # 自架：一台 GPU 伺服器每月 21600 元（30 元/小時 × 720 小時）
SERVER_CAP_M = 600         # 一台每月最多處理約 6 億 token（已扣掉離峰閒置）
MIN_SERVERS = 2            # 高可用至少兩台：壞一台還能服務
OPS_MONTH = 40000          # 值班、升級、監控的人力分攤，不論流量都要付

def hosted(m_tokens):
    return HOSTED_PER_M * m_tokens

def self_hosted(m_tokens):
    servers = max(MIN_SERVERS, -(-m_tokens // SERVER_CAP_M))   # 無條件進位
    return servers, servers * SERVER_MONTH + OPS_MONTH

print(f'{"M tokens/month":>14} {"hosted":>8} {"self-host":>10} (servers)')
for m in [100, 500, 1000, 2000, 3000, 6000]:
    servers, cost = self_hosted(m)
    cheaper = 'hosted' if hosted(m) <= cost else 'self'
    print(f'{m:>14} {hosted(m):>8} {cost:>10} ({servers})  -> {cheaper}')

volumes = range(100, 10001, 100)
self_wins = [m for m in volumes if self_hosted(m)[1] < hosted(m)]
for_good = min(m for m in self_wins if all(k in self_wins for k in volumes if k >= m))
print(f'self-hosting first cheaper at {self_wins[0]} M, cheaper at every volume from {for_good} M')
print(f'at 100 M tokens: {self_hosted(100)[1] // 100} yuan per M tokens self-hosted vs {HOSTED_PER_M} hosted')` },
      output: 'M tokens/month   hosted  self-host (servers)\n           100     6000      83200 (2)  -> hosted\n           500    30000      83200 (2)  -> hosted\n          1000    60000      83200 (2)  -> hosted\n          2000   120000     126400 (4)  -> hosted\n          3000   180000     148000 (5)  -> self\n          6000   360000     256000 (10)  -> self\nself-hosting first cheaper at 1800 M, cheaper at every volume from 2200 M\nat 100 M tokens: 832 yuan per M tokens self-hosted vs 60 hosted',
    },
  ],
  exercises: [
    {
      id: 'x-gateway-route', title: '模擬閘道的路由、重試與團隊配額',
      statement: '寫一個模型閘道的模擬器。閘道有一張路由表（依序嘗試的供應商）、5xx 時同一家的重試上限 R、整個請求的總嘗試上限 M，以及每個團隊共用的配額：每個長度 W 秒的固定視窗內最多 Q 個 token（時間 t 屬於第 t // W 個視窗，換到新視窗時該團隊的用量歸零；每個團隊各自計算）。對每個請求：先檢查配額，若「這個團隊在目前視窗已用的 token + 這個請求的 token」超過 Q，回 429，不呼叫任何供應商。否則依路由表的順序嘗試供應商，每次嘗試的結果取自該請求為這家供應商寫的劇本（依序取用；劇本沒寫或已用完時一律是 ok）：ok 表示成功，回 200；bad 表示請求不合法，立刻回 400，不再嘗試；limited（限流）與 timeout（逾時）直接換下一家；error（5xx）時，若這一家已嘗試的次數小於 1 + R（也就是還有重試額度）就再試同一家，否則換下一家。每次嘗試之前，若這個請求已經嘗試了 M 次，就停止並回 503；路由表的供應商都試完仍未成功也回 503。只有回 200 的請求才把它的 token 計入團隊的用量。最後印出每個團隊與每個供應商的統計。',
      inputFormat: '第一行 `route p1 p2 …`：1 到 5 個不重複的供應商名稱（小寫英文字母，不能是 quota）。第二行 `retries R`，第三行 `max_attempts M`，第四行 `quota Q W`，第五行 `requests N`。接著 N 行請求：`t team tokens` 後面接零個以上的劇本 `供應商=結果1,結果2,…`，結果是 ok、error、limited、timeout、bad 之一；同一行中一家供應商最多出現一次。t 不可比前一個請求小。空白行一律忽略。',
      outputFormat: '每個請求一行，依輸入順序編號：成功印 `reqi team 200 供應商 路線`；400 與 503 印 `reqi team 狀態碼 - 路線`；超過配額印 `reqi team 429 quota -`。路線是每次嘗試的 `供應商:結果` 以 `>` 相連（不加空白）。接著依團隊名稱的字典序，對每個出現過的團隊印 `team 名稱 ok=成功數/請求數 tokens=計入的token總數`；再依路由表的順序，對每個供應商印 `provider 名稱 attempts=嘗試次數 ok=成功次數`。輸入不合法時整份輸出只有一行 `invalid input`：表頭的關鍵字或數字個數不對、R 不是 0–3、M 不是 1–20、Q 不是 1–1000000000、W 不是 1–86400、N 不是 1–100 或請求行數不等於 N、t 不是 0–1000000000 或比前一個小、tokens 不是 1–1000000000、名稱不合規定、供應商不在路由表、同一行重複寫一家供應商、結果不是五種之一或是空的；數字只接受不帶正負號的十進位整數。',
      constraints: ['1 ≤ 供應商數 ≤ 5，0 ≤ R ≤ 3，1 ≤ M ≤ 20', '1 ≤ Q ≤ 10^9，1 ≤ W ≤ 86400，1 ≤ N ≤ 100', '0 ≤ t ≤ 10^9 且不遞減，1 ≤ tokens ≤ 10^9', '供應商與團隊名稱只含小寫英文字母'],
      samples: [
        { kind: 'normal', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 6\n0 search 300\n5 search 300 alpha=limited\n10 ads 200 alpha=error\n20 ads 200 alpha=error,error beta=timeout\n30 search 300 alpha=bad\n40 search 500\n', output: 'req1 search 200 alpha alpha:ok\nreq2 search 200 beta alpha:limited>beta:ok\nreq3 ads 200 alpha alpha:error>alpha:ok\nreq4 ads 200 gamma alpha:error>alpha:error>beta:timeout>gamma:ok\nreq5 search 400 - alpha:bad\nreq6 search 429 quota -\nteam ads ok=2/2 tokens=400\nteam search ok=2/4 tokens=600\nprovider alpha attempts=7 ok=2\nprovider beta attempts=2 ok=1\nprovider gamma attempts=1 ok=1\n', note: '本課的四種故障：限流與逾時直接換下一家，5xx 先在同一家重試一次，400 不換家；最後一個請求 300 + 300 + 500 超過 search 這個視窗的配額 1000，失敗的 400 不計入用量' },
        { kind: 'normal', input: 'route alpha beta\nretries 0\nmax_attempts 3\nquota 500 10\nrequests 5\n0 search 300\n5 search 300\n10 search 300\n19 search 200\n19 ads 500\n', output: 'req1 search 200 alpha alpha:ok\nreq2 search 429 quota -\nreq3 search 200 alpha alpha:ok\nreq4 search 200 alpha alpha:ok\nreq5 ads 200 alpha alpha:ok\nteam ads ok=1/1 tokens=500\nteam search ok=3/4 tokens=800\nprovider alpha attempts=4 ok=4\nprovider beta attempts=0 ok=0\n', note: '固定視窗：t=5 仍在第 0 個視窗被拒絕，t=10 進入新視窗重新計算；剛好用滿 500 可以通過；ads 有自己的配額' },
      ],
      tests: [
        { kind: 'normal', input: 'route alpha beta gamma\nretries 0\nmax_attempts 10\nquota 300 60\nrequests 2\n0 search 300 alpha=error beta=limited gamma=timeout\n1 search 300\n', output: 'req1 search 503 - alpha:error>beta:limited>gamma:timeout\nreq2 search 200 alpha alpha:ok\nteam search ok=1/2 tokens=300\nprovider alpha attempts=2 ok=1\nprovider beta attempts=1 ok=0\nprovider gamma attempts=1 ok=0\n', note: '三家都失敗回 503，失敗的請求不扣配額，所以下一個 300 仍可通過' },
        { kind: 'normal', input: 'route alpha beta\nretries 2\nmax_attempts 5\nquota 1000 60\nrequests 2\n0 search 100 alpha=error,error,ok\n0 search 100 alpha=error,error,error\n', output: 'req1 search 200 alpha alpha:error>alpha:error>alpha:ok\nreq2 search 200 beta alpha:error>alpha:error>alpha:error>beta:ok\nteam search ok=2/2 tokens=200\nprovider alpha attempts=6 ok=1\nprovider beta attempts=1 ok=1\n', note: '重試上限 2：第三次成功留在 alpha；連續三次 5xx 才換 beta' },
        { kind: 'edge', input: 'route alpha beta gamma\nretries 1\nmax_attempts 1\nquota 1000 60\nrequests 2\n0 search 100 alpha=limited\n0 search 100 alpha=error\n', output: 'req1 search 503 - alpha:limited\nreq2 search 503 - alpha:error\nteam search ok=0/2 tokens=0\nprovider alpha attempts=2 ok=0\nprovider beta attempts=0 ok=0\nprovider gamma attempts=0 ok=0\n', note: '總嘗試上限 1：不論哪一種失敗都沒有機會重試或換家' },
        { kind: 'edge', input: 'route alpha\nretries 3\nmax_attempts 20\nquota 1000 60\nrequests 2\n0 search 100 alpha=error,error,error,error,ok\n0 search 100 alpha=error,error,error,ok\n', output: 'req1 search 503 - alpha:error>alpha:error>alpha:error>alpha:error\nreq2 search 200 alpha alpha:error>alpha:error>alpha:error>alpha:ok\nteam search ok=1/2 tokens=100\nprovider alpha attempts=8 ok=1\n', note: '只有一家：1 次加上 3 次重試共 4 次都是 5xx 就回 503，劇本中第五個 ok 不會被用到' },
        { kind: 'edge', input: 'route alpha beta\nretries 3\nmax_attempts 2\nquota 1000 60\nrequests 1\n0 search 100 alpha=error,error,error\n', output: 'req1 search 503 - alpha:error>alpha:error\nteam search ok=0/1 tokens=0\nprovider alpha attempts=2 ok=0\nprovider beta attempts=0 ok=0\n', note: '總嘗試上限比重試上限先到：重試到一半就停在 503' },
        { kind: 'edge', input: 'route alpha beta gamma\nretries 1\nmax_attempts 6\nquota 1000 60\nrequests 2\n0 search 100 alpha=limited beta=bad gamma=error\n0 search 100 gamma=error\n', output: 'req1 search 400 - alpha:limited>beta:bad\nreq2 search 200 alpha alpha:ok\nteam search ok=1/2 tokens=100\nprovider alpha attempts=2 ok=1\nprovider beta attempts=1 ok=0\nprovider gamma attempts=0 ok=0\n', note: '備援的 beta 回 400 也立刻停止，不再試 gamma；沒輪到的 gamma 劇本不會被用到，第二個請求由 alpha 成功，gamma 一次都沒有被呼叫' },
        { kind: 'edge', input: 'route alpha\nretries 0\nmax_attempts 1\nquota 100 60\nrequests 5\n59 search 100\n60 search 100\n119 search 1\n120 search 101\n120 search 100\n', output: 'req1 search 200 alpha alpha:ok\nreq2 search 200 alpha alpha:ok\nreq3 search 429 quota -\nreq4 search 429 quota -\nreq5 search 200 alpha alpha:ok\nteam search ok=3/5 tokens=300\nprovider alpha attempts=3 ok=3\n', note: '視窗邊界：59 屬於第 0 個視窗、60 與 119 屬於第 1 個、120 屬於第 2 個；單一請求超過整個配額，即使在新視窗也被拒絕' },
        { kind: 'error', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search 100 alpha=slow\n', output: 'invalid input\n', note: '結果 slow 不是 ok、error、limited、timeout、bad 之一' },
        { kind: 'error', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search 100 delta=error\n', output: 'invalid input\n', note: 'delta 不在路由表中' },
        { kind: 'error', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 2\n10 search 100\n5 search 100\n', output: 'invalid input\n', note: '時間倒退' },
        { kind: 'error', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 3\n0 search 100\n1 search 100\n', output: 'invalid input\n', note: '宣告 3 個請求，只有 2 行' },
        { kind: 'error', input: 'route alpha beta\nretries 4\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search 100\n', output: 'invalid input\n', note: '重試上限 4 超出 0–3' },
        { kind: 'error', input: 'route alpha beta alpha\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search 100\n', output: 'invalid input\n', note: '路由表中 alpha 重複' },
        { kind: 'error', input: 'route alpha beta\nretries 1\nquota 1000 60\nrequests 1\n0 search 100\n', output: 'invalid input\n', note: '少了 max_attempts 那一行' },
        { kind: 'error', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search 0\n', output: 'invalid input\n', note: 'token 數至少是 1' },
        { kind: 'error', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search 100 alpha=error alpha=ok\n', output: 'invalid input\n', note: '同一個請求裡 alpha 的劇本寫了兩次' },
        { kind: 'error', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search 100 alpha=\n', output: 'invalid input\n', note: '等號後面沒有任何結果' },
        { kind: 'error', input: 'route alpha quota\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search 100\n', output: 'invalid input\n', note: '供應商不能叫 quota，否則和配額拒絕的輸出分不開' },
        { kind: 'error', input: 'route alpha beta gamma\nretries 1\nmax_attempts 4\nquota 1000 60\nrequests 1\n0 search -5\n', output: 'invalid input\n', note: 'token 數是負的' },
      ],
      hints: [
        '先寫一個只處理單一請求的函式：輸入路由表、R、M 與這個請求的劇本，回傳（狀態碼, 回應的供應商, 路線）。',
        '外層迴圈走路由表的每一家，內層 `while True` 處理同一家的重試；用一個計數器記這一家試了幾次，用路線的長度判斷總嘗試次數。',
        '劇本可以用字典 `{供應商: [結果, …]}` 保存，每次嘗試 `pop(0)`；清單是空的或沒有這一家時就當作 ok。',
        '配額記錄 `{團隊: [視窗編號, 已用]}`：先用 `t // W` 算出視窗，和記錄的視窗不同就歸零，再檢查「已用 + tokens > Q」。',
        '只有 200 才加上 token；400、503 與 429 都不加。',
        '用 `re.fullmatch(r"[0-9]+", 文字)` 檢查整數，`-5`、`+3`、`1.5` 都會被拒絕。',
      ],
      solution: { Python: code`import re
import sys

OUTCOMES = {'ok', 'error', 'limited', 'timeout', 'bad'}
NAME = re.compile(r'[a-z]+')

def integer(text, low, high):
    """十進位整數且在範圍內才回傳，否則回傳 None。"""
    if not re.fullmatch(r'[0-9]+', text) or not low <= int(text) <= high:
        return None
    return int(text)

def header(line, word, ranges):
    parts = line.split()
    if len(parts) != 1 + len(ranges) or parts[0] != word:
        return None
    values = [integer(p, low, high) for p, (low, high) in zip(parts[1:], ranges)]
    return None if None in values else values

def parse(lines):
    if len(lines) < 5:
        return None
    route = lines[0].split()
    names = route[1:]
    if (route[:1] != ['route'] or not 1 <= len(names) <= 5 or len(set(names)) != len(names)
            or any(not NAME.fullmatch(n) or n == 'quota' for n in names)):
        return None
    retries = header(lines[1], 'retries', [(0, 3)])
    cap = header(lines[2], 'max_attempts', [(1, 20)])
    quota = header(lines[3], 'quota', [(1, 10 ** 9), (1, 86400)])
    count = header(lines[4], 'requests', [(1, 100)])
    if None in (retries, cap, quota, count) or len(lines) != 5 + count[0]:
        return None
    requests, last = [], 0
    for line in lines[5:]:
        parts = line.split()
        if len(parts) < 3:
            return None
        time, team, tokens = integer(parts[0], 0, 10 ** 9), parts[1], integer(parts[2], 1, 10 ** 9)
        if time is None or tokens is None or time < last or not NAME.fullmatch(team):
            return None
        last, script = time, {}
        for item in parts[3:]:
            name, sep, rest = item.partition('=')
            outcomes = rest.split(',')
            if not sep or name not in names or name in script or any(o not in OUTCOMES for o in outcomes):
                return None
            script[name] = outcomes
        requests.append((time, team, tokens, script))
    return names, retries[0], cap[0], quota, requests

def route_one(names, retries, cap, script, stats):
    """依序嘗試供應商，回傳 (狀態碼, 回應的供應商, 走過的路線)。"""
    path = []
    for name in names:
        tries = 0
        while True:
            if len(path) == cap:
                return 503, '-', path
            outcome = script[name].pop(0) if script.get(name) else 'ok'
            tries += 1
            stats[name][0] += 1
            path.append(f'{name}:{outcome}')
            if outcome == 'ok':
                stats[name][1] += 1
                return 200, name, path
            if outcome == 'bad':
                return 400, '-', path
            if outcome == 'error' and tries <= retries:
                continue
            break
    return 503, '-', path

parsed = parse([line.strip() for line in sys.stdin.read().splitlines() if line.strip()])
if parsed is None:
    print('invalid input')
else:
    names, retries, cap, (limit, window), requests = parsed
    stats = {name: [0, 0] for name in names}           # 嘗試次數、成功次數
    used, teams = {}, {}                                # used: team -> [視窗, 已用]；teams: team -> [請求, 成功, token]
    for i, (time, team, tokens, script) in enumerate(requests, 1):
        w = time // window
        if used.get(team, [None])[0] != w:
            used[team] = [w, 0]
        record = teams.setdefault(team, [0, 0, 0])
        record[0] += 1
        if used[team][1] + tokens > limit:
            print(f'req{i} {team} 429 quota -')
            continue
        status, via, path = route_one(names, retries, cap, script, stats)
        if status == 200:
            used[team][1] += tokens
            record[1] += 1
            record[2] += tokens
        print(f'req{i} {team} {status} {via} {">".join(path)}')
    for team in sorted(teams):
        n, ok, tokens = teams[team]
        print(f'team {team} ok={ok}/{n} tokens={tokens}')
    for name in names:
        print(f'provider {name} attempts={stats[name][0]} ok={stats[name][1]}')` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'q-normalize', prompt: '下面的正規化函式會印出什麼？',
      code: { language: 'Python', text: code`def normalize(status, body):
    if status == 200 and body.get('ok', True):
        return 'ok'
    if status == 429 or body.get('err', {}).get('code') == 'RATE':
        return 'rate_limited'
    if status == 400:
        return 'bad_request'
    return 'upstream_error'

print(normalize(200, {'ok': False, 'err': {'code': 'RATE'}}),
      normalize(503, {}),
      normalize(200, {'output': 'hi'}))` },
      options: ['ok upstream_error ok', 'rate_limited upstream_error ok', 'rate_limited bad_request ok', 'rate_limited upstream_error upstream_error'],
      answer: 1, explanation: '第一個呼叫狀態碼雖然是 200，但 ok 是 False，第一個 if 不成立；err.code 是 RATE，所以是 rate_limited。第二個 503 不是 429 也不是 400，落到 upstream_error。第三個沒有 ok 欄位，`get(\'ok\', True)` 取到 True，是 ok。第一個選項只看狀態碼，把藏在內容裡的限流當成成功；第三個選項把 503 當成 400，但 400 是請求本身不合法，503 是供應商暫時無法服務；第四個選項以為沒有 ok 欄位就是失敗，但 `get` 的預設值 True 讓沒有這個欄位的回應算成功。',
    },
    {
      id: 'q-no-fallback', prompt: '主要模型 alpha 失敗時，閘道通常會改試備援模型。下列哪一種失敗「不應該」改試備援，而要直接回給呼叫端？',
      options: ['alpha 回 429 限流，標頭寫著 retry-after: 2', 'alpha 在 2000 ms 的單次逾時內沒有回應', 'alpha 回 400：請求的 JSON 少了必要的欄位', 'alpha 回 503，表示暫時無法服務'],
      answer: 2, explanation: '400 表示請求本身不合法（第三個選項）：閘道把同樣的內容翻成 beta 的格式送過去，一樣少了必要的欄位，換家只會浪費時間與嘗試次數，應該回 400 讓呼叫端修正。第一個選項的限流是 alpha 太忙，beta 可能有空；第二個選項的逾時可能是 alpha 當下過載；第四個選項的 503 是 alpha 暫時的問題。這三種都是供應商那一側的狀況，換一家很可能成功。',
    },
    {
      id: 'q-amplify', prompt: '服務呼叫閘道失敗時最多嘗試 3 次；閘道對每個請求最多嘗試 3 次；閘道裡呼叫供應商的用戶端程式失敗時也最多嘗試 3 次。供應商完全故障時，一個使用者動作最多會打出幾次供應商呼叫？',
      options: ['9 次', '3 次', '7 次', '27 次'],
      answer: 3, explanation: '每一層的每次嘗試都會觸發下一層完整的 3 次嘗試，所以是 3 × 3 × 3 = 27 次（第四個選項）。9 次只算了兩層；3 次以為只有最外層會重試；7 次是把各層的重試次數相加。這就是重試要集中在一層、並且設定總上限的原因：供應商已經過載時，每一層各自重試會把流量放大 27 倍，形成重試風暴。',
    },
    {
      id: 'q-reserve', prompt: '依本課的配額做法：ads 團隊每個視窗的配額是 300 token，這個視窗已用 230。新請求的提示有 40 個 token、max_tokens 是 100，而模型實際只會輸出 30 個 token。閘道會怎麼處理？',
      options: ['回 429：呼叫前要預留 40 + 100 = 140，230 + 140 超過 300', '通過：實際只會用 40 + 30 = 70，230 + 70 剛好等於 300，沒有超過配額', '通過：先呼叫模型，呼叫完若超過配額，再從下一個視窗扣回來', '回 401：超過配額的團隊，它的團隊金鑰會被閘道停用到下一個視窗'],
      answer: 0, explanation: '呼叫前閘道不知道模型會輸出多少，只能以「提示 + max_tokens」預留最多可能用的量，230 + 140 = 370 > 300，所以回 429（第一個選項），這正是範例 e-quota 在 t=30 的情況。第二個選項用了呼叫後才知道的實際用量；第三個選項先呼叫再檢查，同時湧入的一批請求會一起通過，配額形同虛設；第四個選項混淆了配額與身分驗證，401 是金鑰無效，超過配額只是暫時被拒絕。',
    },
    {
      id: 'q-route', prompt: '路由表是 alpha、beta、gamma，5xx 時同一家最多重試 1 次，整個請求最多嘗試 4 次，沒有配額與期限的問題。劇本是 alpha=timeout、beta=error,error、gamma=ok。這個請求的結果是什麼？',
      options: ['503，路線 alpha:timeout > alpha:timeout > beta:error > beta:error，已達嘗試上限', '200 由 gamma 回應，路線 alpha:timeout > beta:error > gamma:ok', '200 由 gamma 回應，路線 alpha:timeout > beta:error > beta:error > gamma:ok', '503，第三次嘗試之後總嘗試次數就用完了'],
      answer: 2, explanation: '逾時直接換 beta；beta 第一次 5xx 後還能重試一次，第二次仍是 5xx，重試用完換 gamma；此時已嘗試 3 次，第 4 次嘗試還在上限內，gamma 成功，路線是第三個選項。第一個選項把逾時也在同一家重試；第二個選項漏了 5xx 的那一次重試；第四個選項把上限 4 當成 3。',
    },
    {
      id: 'q-stream', prompt: '閘道正以 SSE 串流把 alpha 生成的文字轉給使用者，已經送出兩段之後 alpha 的連線中斷了。閘道應該怎麼做？',
      options: ['送出錯誤事件結束這次串流，由呼叫端決定要不要整個重送；換家只能在第一段送出之前', '立刻改呼叫備援的 beta，請它從頭生成同一個提示，再把 beta 的內容接在已送出的兩段後面，使用者看起來就像沒有中斷', '保持連線但什麼都不送，一直等到 alpha 恢復後從斷掉的地方繼續生成，避免回應中斷', '直接送出 OPS02 的 data: [DONE]，讓呼叫端以為生成已經正常結束，再把錯誤寫進紀錄'],
      answer: 0, explanation: '已經送出的內容收不回來（第一個選項）：只能明確告訴呼叫端這次串流失敗。第二個選項的 beta 是從頭生成，內容和已送出的兩段接不起來，使用者會看到前後矛盾的文字；第三個選項沒有期限，alpha 可能永遠不會恢復，而且供應商的生成不能從中斷處接續；第四個選項把失敗偽裝成成功，使用者拿到一段不完整的回答卻不知道。',
    },
    {
      id: 'q-keys', prompt: '關於供應商金鑰的管理，下列哪一種做法正確？',
      options: ['把 alpha 的金鑰放進前端程式碼，讓瀏覽器直接呼叫供應商，少經過一層閘道就少一點延遲', '每個團隊各自向供應商申請金鑰並寫在自己服務的設定檔，閘道只負責把請求原樣轉送', '把完整的供應商金鑰寫進每一筆請求紀錄，出問題時才查得到是哪一把金鑰', '供應商金鑰只放在閘道的機密設定，團隊用閘道發的團隊金鑰；停用團隊只要撤銷它的金鑰'],
      answer: 3, explanation: '第四個選項是本課的做法：供應商金鑰集中在閘道，換金鑰只改一處，團隊之間也能分開停用與記帳。第一個選項讓任何人從瀏覽器的開發者工具拿走金鑰；第二個選項讓金鑰散落各處，閘道也無法以自己的團隊金鑰辨識與限制用量；第三個選項讓紀錄外洩等於金鑰外洩，紀錄只該存遮罩後的金鑰，例如 sk-test-...SSON。',
    },
    {
      id: 'q-hosting', prompt: '某團隊每月穩定使用約 3000 M token，資料依合約不能離開公司網路，團隊也有人能處理 GPU 伺服器的值班。依本課的取捨，哪一種選擇最合理？',
      options: ['託管 API：按 token 計費沒有固定成本，不論用量多大都比買 GPU 伺服器便宜，也不必值班', '自架開源模型：資料不能離開公司網路，用量大且穩定，固定成本攤得開', '託管 API：只要在閘道把姓名與電話遮掉，資料送到外部也就符合「不能離開」的規定', '先用託管 API，等每月超過 10000 M token 再評估，因為自架只有在極大用量時才划算'],
      answer: 1, explanation: '資料不能離開公司網路是硬性條件，託管 API 本來就不符合；用量穩定且大，自架的固定成本攤得開（範例 e-cost 中 3000 M 時自架 148000 元、託管 180000 元），團隊也能負擔維運，所以是第二個選項。第一個選項忽略了用量大時託管的費用隨用量直線成長；第三個選項遮掉部分欄位，提示的其餘內容仍然送到外部，不符合合約；第四個選項的門檻沒有根據，在範例的數字下從 2200 M 起自架就一直比較便宜。',
    },
  ],
};
