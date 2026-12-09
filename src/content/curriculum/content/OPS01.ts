import type { NetworkScene, NodeTable, ProtocolHeader } from '@/lib/network/model';
import type { LessonContent } from '../schema';

/*
 * OPS01 AI Engineering and MLOps Overview (OPS-1, network-sequence; the blueprint's pipeline-diagram drawn as network
 * scenes). Five fixed scenes of one made-up product, 海鷗書店's 「問書」 assistant: the notebook prototype that calls a
 * provider directly and stops at a 429; one request traced through the production components (API, response cache,
 * retrieval database, model gateway, provider, logging and monitoring) with its latency breakdown and token cost; the
 * gateway's fallback from a rate-limited provider to a second one, and the alert it raises; a retrained recommendation
 * model released through data checks, a model registry and a canary (MLOps); a prompt change released through an
 * evaluation set (LLMOps). Every model answer, provider, price, metric and evaluation result is fixed teaching data, not
 * real LLM inference, and the text says so. Providers are `alpha` and `beta`, models `tiny-gen-1` and `tiny-gen-mini`,
 * hosts are under `.example`, keys are obviously fake.
 *
 * Arithmetic written into the scenes (checked by hand and by the exercises' answers):
 * - request req-7f3a: input 1200 tokens (system prompt 180 + four passages of 250 + question 20), output 150;
 *   alpha's price NT$0.02 / 1000 input and NT$0.06 / 1000 output: 0.024 + 0.009 = 0.033; latency 3 (cache) + 40
 *   (retrieval) + 1750 (gateway 10 + alpha 1740) + 7 (the API itself) = 1800 ms.
 * - notebook: 12 books' introductions, 3400 input tokens, 0.068 + 0.009 = 0.077 per call; 20 calls × 1.7 s = 34 s, inside
 *   alpha's 20 requests per minute, so the 21st is refused.
 * - fallback req-8c21: alpha 429 after 120 ms, beta 2100 ms, gateway 10 ms: 2230 ms; beta's price NT$0.01 / 0.03:
 *   1180 → 0.0118, 140 → 0.0042, 0.016. Five minutes: 86 fallbacks of 1240 requests = 6.935… → 6.9 %; 5 errors → 0.4 %.
 * - prompt v4: 1380 input tokens → 0.0276 + 0.009 = 0.0366 per question, +10.9 % on 0.033 (gate 15 %); correct answers
 *   106 → 109 of 120 (5 fixed, 2 regressed), answers with a book id 87 → 116.
 * - daily: 20,000 questions × 0.033 = NT$660; with 30 % cache hits 14,000 × 0.033 = NT$462.
 */

const http = (fields: [string, string][]): ProtocolHeader => ({ layer: 'application', protocol: 'HTTP/1.1', fields: fields.map(([name, value]) => ({ name, value })) });
const app = (protocol: string, fields: [string, string][]): ProtocolHeader => ({ layer: 'application', protocol, fields: fields.map(([name, value]) => ({ name, value })) });
const post = (path: string, host: string, extra: [string, string][] = []) => http([['方法', 'POST'], ['路徑', path], ['Host', host], ['Content-Type', 'application/json'], ...extra]);
const status = (code: string, phrase: string, extra: [string, string][] = []) => http([['版本', 'HTTP/1.1'], ['狀態碼', code], ['原因片語', phrase], ...extra]);

const ALPHA = 'api.alpha.example', BETA = 'api.beta.example', GATEWAY = 'gateway.seagull.internal', SEARCH = 'search.seagull.internal';
const ALPHA_KEY = 'Bearer sk-test-0000-FAKE', BETA_KEY = 'FAKE_KEY_FOR_LESSON';
const CACHE_KEY = 'ask:v3:tiny-gen-1:5c1e09';

// ---- scene 1: the notebook prototype ---------------------------------------------------------------------------------
const notebook: NetworkScene = {
  id: 'ops01-notebook', title: '筆記本裡能跑的原型', model: 'tcp-ip',
  description: '海鷗書店的工程師小魚在 Jupyter 筆記本裡做了「問書」助理的原型：把 12 本書的介紹整段貼進提示，直接呼叫模型供應商 alpha 的 tiny-gen-1，再用一個迴圈跑 50 題測試問題。看第 1 題順利回來，第 21 題卻讓整個迴圈停下。供應商、模型、價格與回應都是虛構的教學資料，不是真實 LLM 推論的結果。',
  nodes: [
    { id: 'notebook', label: '小魚的筆記本（Jupyter）', kind: 'host', addresses: ['工程師的筆電', '金鑰寫在第 3 格'] },
    { id: 'alpha', label: '模型供應商 alpha', kind: 'server', addresses: [ALPHA, '模型 tiny-gen-1', '每把金鑰每分鐘 20 次'] },
  ],
  messages: [
    { id: 'first', from: 'notebook', to: 'alpha', label: '第 1 題：POST /v1/complete',
      note: '儲存格直接組出 alpha 規定的請求格式，把 12 本書的介紹、說明與問題全部放進 prompt，共 3400 個 token。金鑰寫死在第 3 格，筆記本一分享給同事，金鑰就跟著外流；請求也沒有設定逾時，alpha 不回應時，這一格會一直轉圈。',
      headers: [post('/v1/complete', ALPHA, [['Authorization', ALPHA_KEY]])],
      payload: '{"model": "tiny-gen-1", "prompt": "（說明＋12 本書的介紹＋問題，3400 token）", "max_tokens": 300}' },
    { id: 'first-ok', from: 'alpha', to: 'notebook', label: '200 OK（1700 ms）',
      note: '1.7 秒後收到回答，看起來很好：這就是「原型能跑」。可是這一次呼叫的花費是 3.4 × 0.02 + 0.15 × 0.06 = NT$0.077，而正式的書目有 8000 本，整份介紹根本放不進 tiny-gen-1 的上下文視窗（LLM01），原型的做法沒辦法直接放大。',
      headers: [status('200', 'OK', [['Content-Type', 'application/json']])],
      payload: '{"text": "推薦《星空散步》……", "usage": {"input_tokens": 3400, "output_tokens": 150}}' },
    { id: 'q21', from: 'notebook', to: 'alpha', label: '第 21 題：POST /v1/complete',
      note: '迴圈一題接一題送出，沒有任何間隔。前 20 題每題約 1.7 秒，共約 34 秒，都還在同一分鐘內，這一把金鑰的額度已經用完。',
      headers: [post('/v1/complete', ALPHA, [['Authorization', ALPHA_KEY]])],
      payload: '{"model": "tiny-gen-1", "prompt": "（第 21 題）", "max_tokens": 300}' },
    { id: 'q21-429', from: 'alpha', to: 'notebook', label: '429 Too Many Requests',
      note: 'alpha 拒絕請求並請它 20 秒後再試。原型的程式直接讀 `resp.json()["text"]`，錯誤回應裡沒有 text，於是丟出 KeyError，整個迴圈停在第 21 題：後面 29 題沒有跑，前 20 題的結果只印在儲存格的輸出裡，沒有存成任何紀錄。',
      headers: [status('429', 'Too Many Requests', [['Content-Type', 'application/json'], ['Retry-After', '20']])],
      payload: '{"error": "rate_limited"}',
      tables: [{ node: 'notebook', name: '測試迴圈的結果', head: ['項目', '題數'], rows: [['完成', '20'], ['失敗（KeyError）', '1'], ['沒有執行', '29']], changed: [1, 2] }] },
  ],
};

// ---- scene 2: one request through the production components -------------------------------------------------------
const LATENCY = { node: 'api', name: '延遲分解', head: ['階段', '耗時（ms）'] };
const L_CACHE = ['快取查詢（未命中）', '3'], L_SEARCH = ['檢索', '40'], L_MODEL = ['模型（經閘道）', '1750'], L_SELF = ['API 本身（驗證、組提示、組回應）', '7'];
const USAGE: NodeTable = { node: 'gateway', name: '這次請求的用量', head: ['項目', 'token 數', '單價（NT$／千 token）', '費用（NT$）'],
  rows: [['輸入', '1200', '0.02', '0.024'], ['輸出', '150', '0.06', '0.009']], changed: [0, 1] };
const requestPath: NetworkScene = {
  id: 'ops01-request-path', title: '一次請求走過的元件', model: 'tcp-ip',
  description: '「問書」上線後，一位讀者問「有沒有適合國中生的天文入門書？」。請求依序經過問書 API、回應快取、檢索資料庫、模型閘道與模型供應商 alpha，最後寫一筆紀錄給紀錄與監控。看每個元件做了什麼、各花了多少時間、這次回答花了多少錢。模型的回答、延遲與價格都是虛構的教學資料，不是真實 LLM 推論的結果。',
  nodes: [
    { id: 'browser', label: '讀者的瀏覽器', kind: 'host', addresses: ['ask.seagull-books.example'] },
    { id: 'api', label: '問書 API', kind: 'server', addresses: ['驗證輸入、組提示、組回應'] },
    { id: 'cache', label: '回應快取', kind: 'server', addresses: ['有效期 3600 s'] },
    { id: 'search', label: '檢索資料庫', kind: 'server', addresses: [SEARCH, '索引 books-2026-12-01（8000 本書）'] },
    { id: 'gateway', label: '模型閘道', kind: 'server', addresses: [GATEWAY, '保管金鑰、配額、路由'] },
    { id: 'alpha', label: '模型供應商 alpha', kind: 'server', addresses: [ALPHA, '模型 tiny-gen-1'] },
    { id: 'obs', label: '紀錄與監控', kind: 'server', addresses: ['收集紀錄、計算指標、發出警示'] },
  ],
  messages: [
    { id: 'ask', from: 'browser', to: 'api', label: 'POST /v1/ask',
      note: '問書 API 是整個產品對外唯一的入口。它先驗證輸入（問題不可空白、最多 500 字），再給這次請求一個編號 req-7f3a；之後每個元件的紀錄都帶著這個編號，出問題時才能把同一個請求的紀錄串起來。',
      headers: [post('/v1/ask', 'ask.seagull-books.example')],
      payload: '{"question": "有沒有適合國中生的天文入門書？"}' },
    { id: 'cache-get', from: 'api', to: 'cache', label: '查快取',
      note: '同樣的問題常被問很多次，先查快取。快取鍵由提示版本 v3、模型 tiny-gen-1 與「正規化後問題」的雜湊組成：提示或模型一換，鍵就跟著變，舊的回答不會被誤用。',
      headers: [app('快取查詢（簡化）', [['指令', 'GET'], ['鍵', CACHE_KEY]])] },
    { id: 'cache-miss', from: 'cache', to: 'api', label: '未命中（3 ms）',
      note: '這個問題在一小時內沒有人問過，快取沒有答案，花了 3 ms。接下來要走完整的路徑。',
      headers: [app('快取查詢（簡化）', [['結果', '未命中'], ['耗時', '3 ms']])],
      tables: [{ ...LATENCY, rows: [L_CACHE], changed: [0] }] },
    { id: 'retrieve', from: 'api', to: 'search', label: 'POST /v1/search',
      note: '8000 本書的介紹放不進提示，所以事先把它們切成段落、建成檢索索引。API 只問「和這個問題最相近的 4 段」，這就是檢索增強生成（retrieval-augmented generation，RAG）的檢索那一半。',
      headers: [post('/v1/search', SEARCH)],
      payload: '{"index": "books-2026-12-01", "query": "適合國中生的天文入門書", "top_k": 4}' },
    { id: 'retrieved', from: 'search', to: 'api', label: '200 OK，4 段（40 ms）',
      note: '檢索花了 40 ms，回傳 4 段書籍介紹與書號。每段約 250 個 token，加上 180 個 token 的系統提示與 20 個 token 的問題，提示共 1200 個 token，比原型的 3400 個少了將近三分之二，回答還能附上書號當來源。',
      headers: [status('200', 'OK', [['Content-Type', 'application/json']])],
      payload: '{"hits": [{"book": "B-1042", "score": 0.83}, {"book": "B-0877", "score": 0.79}, {"book": "B-2310", "score": 0.71}, {"book": "B-0412", "score": 0.66}]}',
      tables: [{ ...LATENCY, rows: [L_CACHE, L_SEARCH], changed: [1] }] },
    { id: 'generate', from: 'api', to: 'gateway', label: 'POST /v1/generate',
      note: 'API 不直接呼叫供應商，而是呼叫公司自己的模型閘道，用的是閘道統一的格式。API 只說明「哪個團隊、要哪個模型、哪一版提示、最多等多久」，不知道供應商的金鑰，也不必知道 alpha 的請求長什麼樣子。',
      headers: [post('/v1/generate', GATEWAY, [['X-Request-Id', 'req-7f3a'], ['X-Team', 'qa-assistant']])],
      payload: '{"model": "tiny-gen-1", "prompt_version": "v3", "messages": ["（1200 token）"], "max_tokens": 300, "timeout_ms": 8000}' },
    { id: 'upstream', from: 'gateway', to: 'alpha', label: 'POST /v1/complete',
      note: '閘道先檢查團隊 qa-assistant 這一分鐘的配額（每分鐘 600 次，已用 412 次），再把請求翻譯成 alpha 的格式，加上只有閘道保管的金鑰送出。換供應商、換金鑰、調整配額，都只要改閘道。',
      headers: [post('/v1/complete', ALPHA, [['Authorization', ALPHA_KEY]])],
      payload: '{"model": "tiny-gen-1", "prompt": "（1200 token）", "max_tokens": 300}' },
    { id: 'upstream-ok', from: 'alpha', to: 'gateway', label: '200 OK（1740 ms）',
      note: 'alpha 花了 1740 ms 生成 150 個 token 的回答。閘道依回應裡的 usage 與 alpha 的單價記下這次的用量與費用：輸入 1.2 千 token × 0.02，輸出 0.15 千 token × 0.06。輸出 token 的單價較高，而且要一個一個生成，所以也是延遲的大宗。',
      headers: [status('200', 'OK', [['Content-Type', 'application/json']])],
      payload: '{"text": "可以先看《星空散步》（B-1042）……", "usage": {"input_tokens": 1200, "output_tokens": 150}}',
      tables: [USAGE] },
    { id: 'gen-ok', from: 'gateway', to: 'api', label: '200 OK（1750 ms）',
      note: '閘道把 alpha 的回應換回統一的格式，標明實際用了哪個供應商與模型。閘道自己花 10 ms，所以從 API 看，模型這一段是 1740 + 10 = 1750 ms。',
      headers: [status('200', 'OK', [['Content-Type', 'application/json'], ['X-Request-Id', 'req-7f3a'], ['X-Provider', 'alpha'], ['X-Model', 'tiny-gen-1']])],
      payload: '{"text": "可以先看《星空散步》（B-1042）……", "usage": {"input_tokens": 1200, "output_tokens": 150}, "cost_ntd": 0.033}',
      tables: [{ ...LATENCY, rows: [L_CACHE, L_SEARCH, L_MODEL], changed: [2] }] },
    { id: 'answer', from: 'api', to: 'browser', label: '200 OK，回答與來源',
      note: 'API 組好回應送回讀者：回答與它引用的書號。API 本身（驗證、組提示、組回應）共花 7 ms。把延遲分解表的每一列加起來，就是讀者等待的端到端延遲；模型那一列占了 97% 以上，優化 API 的程式碼幾乎沒有幫助。',
      headers: [status('200', 'OK', [['Content-Type', 'application/json'], ['X-Request-Id', 'req-7f3a'], ['X-Cache', 'MISS']])],
      payload: '{"answer": "可以先看《星空散步》（B-1042）……", "sources": ["B-1042", "B-0877"]}',
      tables: [{ ...LATENCY, rows: [L_CACHE, L_SEARCH, L_MODEL, L_SELF], changed: [3] }] },
    { id: 'cache-set', from: 'api', to: 'cache', label: '存入快取（1 小時）',
      note: '回答存進快取，有效期 3600 秒。一小時內另一位讀者問同樣的問題，只要查快取的幾毫秒，也不必再付模型的費用；但書目或提示改了，也要讓舊的回答失效。',
      headers: [app('快取查詢（簡化）', [['指令', 'SET'], ['鍵', CACHE_KEY], ['有效期', '3600 s']])] },
    { id: 'log', from: 'api', to: 'obs', label: '一筆結構化紀錄',
      note: 'API 為每個請求寫一筆 JSON 紀錄：編號、提示版本、供應商、模型、token、費用、端到端延遲、是否命中快取、狀態碼。問題本身只記雜湊，不記原文，避免把讀者的個人資料寫進紀錄。有了這些欄位，才回答得了「為什麼變慢」「錢花在哪裡」「哪一版提示答錯」。',
      headers: [app('JSON 紀錄', [['request_id', 'req-7f3a'], ['prompt_version', 'v3'], ['provider', 'alpha'], ['model', 'tiny-gen-1'], ['input_tokens', '1200'],
        ['output_tokens', '150'], ['cost_ntd', '0.033'], ['latency_ms', '1800'], ['cache', 'miss'], ['status', '200'], ['question_hash', '5c1e09']])] },
  ],
};

// ---- scene 3: fallback in the gateway --------------------------------------------------------------------------------
const ROUTE = { node: 'gateway', name: '路由紀錄', head: ['嘗試', '供應商', '結果', '耗時（ms）'] };
const fallback: NetworkScene = {
  id: 'ops01-fallback', title: '主要供應商限流時的備援', model: 'tcp-ip',
  description: '下午的流量高峰，alpha 開始限流。閘道的路由設定是：先試 alpha 的 tiny-gen-1，失敗時改用 beta 的 tiny-gen-mini；最多嘗試 2 次，單次逾時 6 秒，整個請求的期限 8 秒。看另一個請求 req-8c21 如何在 API 不知情的情況下改走備援，監控又如何發現備援變多了。供應商、回應與指標都是虛構的教學資料。',
  nodes: [
    { id: 'api', label: '問書 API', kind: 'server' },
    { id: 'gateway', label: '模型閘道', kind: 'server', addresses: [GATEWAY, '順序：alpha → beta，最多 2 次'] },
    { id: 'alpha', label: '模型供應商 alpha', kind: 'server', addresses: [ALPHA, 'tiny-gen-1'] },
    { id: 'beta', label: '模型供應商 beta', kind: 'server', addresses: [BETA, 'tiny-gen-mini'] },
    { id: 'obs', label: '紀錄與監控', kind: 'server', addresses: ['警示規則：備援比例 > 5%（5 分鐘）'] },
  ],
  messages: [
    { id: 'generate', from: 'api', to: 'gateway', label: 'POST /v1/generate',
      note: 'API 送出的請求和上一個情境一模一樣，只有編號不同。要不要備援、改走哪一家，全部由閘道決定，API 的程式不必知道。',
      headers: [post('/v1/generate', GATEWAY, [['X-Request-Id', 'req-8c21'], ['X-Team', 'qa-assistant']])],
      payload: '{"model": "tiny-gen-1", "prompt_version": "v3", "messages": ["（1180 token）"], "max_tokens": 300, "timeout_ms": 8000}' },
    { id: 'try-alpha', from: 'gateway', to: 'alpha', label: '嘗試 1：alpha',
      note: '閘道照路由設定先試 alpha。',
      headers: [post('/v1/complete', ALPHA, [['Authorization', ALPHA_KEY]])],
      payload: '{"model": "tiny-gen-1", "prompt": "（1180 token）", "max_tokens": 300}' },
    { id: 'alpha-429', from: 'alpha', to: 'gateway', label: '429 Too Many Requests（120 ms）',
      note: 'alpha 在 120 ms 後回 429，要求 20 秒後再試。等 20 秒會超過整個請求 8 秒的期限，原地重試也只會再被拒絕一次，所以閘道把這次嘗試記為失敗，改走備援。若 alpha 是完全不回應，閘道會等到單次逾時 6 秒才放棄，剩下的 2 秒不夠再試一次，就只能回錯誤。',
      headers: [status('429', 'Too Many Requests', [['Content-Type', 'application/json'], ['Retry-After', '20']])],
      payload: '{"error": "rate_limited"}',
      tables: [{ ...ROUTE, rows: [['1', 'alpha', '429 限流', '120']], changed: [0] }] },
    { id: 'try-beta', from: 'gateway', to: 'beta', label: '嘗試 2：beta',
      note: 'beta 的格式和 alpha 不同：路徑是 /v1/chat，金鑰放在 X-Api-Key，提示要寫成 messages 陣列。閘道負責翻譯，API 不受影響。',
      headers: [post('/v1/chat', BETA, [['X-Api-Key', BETA_KEY]])],
      payload: '{"model": "tiny-gen-mini", "messages": [{"role": "user", "content": "（1180 token）"}]}' },
    { id: 'beta-ok', from: 'beta', to: 'gateway', label: '200 OK（2100 ms）',
      note: 'beta 花 2100 ms 回答，回應的形狀也不同（output.content 與 tokens.prompt／completion）。tiny-gen-mini 比較便宜（輸入每千 token NT$0.01、輸出 NT$0.03，這次 NT$0.016），但回答品質可能較差，這是備援要事先評估過的原因。',
      headers: [status('200', 'OK', [['Content-Type', 'application/json']])],
      payload: '{"output": {"content": "退貨請在收到書後 7 天內……"}, "tokens": {"prompt": 1180, "completion": 140}}',
      tables: [{ ...ROUTE, rows: [['1', 'alpha', '429 限流', '120'], ['2', 'beta', '200 成功', '2100']], changed: [1] }] },
    { id: 'gen-ok', from: 'gateway', to: 'api', label: '200 OK（2230 ms，備援）',
      note: '閘道把 beta 的回應換成統一的格式，並在標頭註明實際的供應商與「這是備援」。閘道這一段共 120 + 2100 + 10 = 2230 ms，仍在 8 秒的期限內；讀者拿到了回答，只是慢了一點。',
      headers: [status('200', 'OK', [['Content-Type', 'application/json'], ['X-Request-Id', 'req-8c21'], ['X-Provider', 'beta'], ['X-Model', 'tiny-gen-mini'], ['X-Fallback', 'true']])],
      payload: '{"text": "退貨請在收到書後 7 天內……", "usage": {"input_tokens": 1180, "output_tokens": 140}, "cost_ntd": 0.016}' },
    { id: 'log', from: 'api', to: 'obs', label: '紀錄：備援',
      note: '這筆紀錄的 fallback 是 true。監控把過去 5 分鐘的紀錄彙整成指標：1240 個請求中有 86 個走了備援，比例超過 5% 的門檻，於是發出警示給值班的人。每個請求都成功了，但「主要供應商出狀況」這件事要靠指標才看得見。',
      headers: [app('JSON 紀錄', [['request_id', 'req-8c21'], ['provider', 'beta'], ['model', 'tiny-gen-mini'], ['fallback', 'true'], ['attempts', '2'], ['cost_ntd', '0.016'], ['status', '200']])],
      tables: [{ node: 'obs', name: '過去 5 分鐘', head: ['指標', '數值', '門檻', '狀態'], rows: [
        ['請求數', '1240', '—', '—'], ['備援次數', '86', '—', '—'], ['備援比例（%）', '6.9', '5', '超過：通知值班'], ['錯誤比例（%）', '0.4', '1', '正常']], changed: [1, 2] }] },
  ],
};

// ---- scene 4: an MLOps release (retraining) ----------------------------------------------------------------------
const MODELS = { node: 'registry', name: '模型版本', head: ['版本', '訓練資料', 'recall@10（離線）', '狀態'] };
const mlopsRelease: NetworkScene = {
  id: 'ops01-mlops-release', title: 'MLOps：重新訓練的推薦模型上線', model: 'tcp-ip',
  description: '海鷗書店首頁的「猜你喜歡」由自己訓練的推薦模型 recsys 產生，每週用最新的訂單重新訓練。這條管線的主角是資料與訓練出來的模型：看一份資料快照如何經過檢查、訓練、登錄，再以金絲雀發布的方式上線。資料筆數與指標都是虛構的教學資料。',
  nodes: [
    { id: 'warehouse', label: '資料倉儲', kind: 'server', addresses: ['訂單與瀏覽紀錄'] },
    { id: 'trainer', label: '訓練工作', kind: 'server', addresses: ['每週一 02:00 執行'] },
    { id: 'registry', label: '模型登錄', kind: 'server', addresses: ['版本、指標、資料與程式的來源'] },
    { id: 'modelsrv', label: '模型伺服器', kind: 'server', addresses: ['自架，提供 /v1/recommend'] },
    { id: 'obs', label: '監控', kind: 'server', addresses: ['線上指標與資料漂移'] },
  ],
  messages: [
    { id: 'snapshot', from: 'warehouse', to: 'trainer', label: '資料快照 orders-2026-W48',
      note: '訓練工作讀的是一份固定的快照，不是「現在的資料表」，同一個快照才能重現同一個模型。讀進來之前先檢查資料：欄位是否齊全、缺值比例是否低於門檻。資料壞了卻照樣訓練，壞的是模型，程式不會報錯。',
      headers: [app('資料管線', [['快照', 'orders-2026-W48'], ['筆數', '1284300'], ['缺值比例', '0.2%（門檻 1%）'], ['資料檢查', '通過']])] },
    { id: 'register', from: 'trainer', to: 'registry', label: '登錄 recsys v18',
      note: '訓練完成後，模型連同它的來源一起登錄：用哪一份資料、哪一個程式版本、離線指標是多少。v18 在保留的測試資料上 recall@10 是 0.312，比上線中的 v17（0.305）好，成為候選版本。',
      headers: [app('模型登錄', [['模型', 'recsys'], ['版本', 'v18'], ['訓練資料', 'orders-2026-W48'], ['程式版本', 'a1b2c3d'], ['recall@10', '0.312']])],
      tables: [{ ...MODELS, rows: [['v17', 'orders-2026-W47', '0.305', '上線中'], ['v18', 'orders-2026-W48', '0.312', '候選']], changed: [1] }] },
    { id: 'canary', from: 'registry', to: 'modelsrv', label: '金絲雀發布 v18（10%）',
      note: '離線指標好不代表線上也好，所以先讓 10% 的流量使用 v18，其餘仍用 v17。模型檔與它的版本號一起部署，有問題時把流量切回 v17 就能回滾。',
      headers: [app('部署', [['模型', 'recsys'], ['版本', 'v18'], ['流量比例', '10%'], ['回滾版本', 'v17']])],
      tables: [{ ...MODELS, rows: [['v17', 'orders-2026-W47', '0.305', '上線中（90%）'], ['v18', 'orders-2026-W48', '0.312', '金絲雀（10%）']], changed: [0, 1] }] },
    { id: 'online', from: 'modelsrv', to: 'obs', label: '線上指標（3 天）',
      note: '三天後比較兩組讀者：v18 的點擊率 4.3%，v17 是 4.1%，輸入特徵的分布和訓練資料相比沒有明顯漂移（PSI 0.04，低於 0.1）。這時才把 v18 推到 100%。幾個月後如果讀者的口味變了，同一個模型的點擊率會慢慢下滑，程式卻一行都沒改，這就是資料漂移，要靠監控發現並重新訓練。',
      headers: [app('監控指標', [['點擊率 v17', '4.1%'], ['點擊率 v18', '4.3%'], ['特徵漂移 PSI', '0.04（門檻 0.1）']])] },
  ],
};

// ---- scene 5: an LLMOps release (a prompt change) ----------------------------------------------------------------
const PROMPTS = { node: 'registry', name: '提示版本', head: ['版本', '答對（/120）', '附書號（/120）', '每題成本（NT$）', 'p95 延遲（s）', '狀態'] };
const P_V3 = ['v3', '106', '87', '0.033', '2.4', '上線中'];
const llmopsRelease: NetworkScene = {
  id: 'ops01-llmops-release', title: 'LLMOps：改寫的提示上線', model: 'tcp-ip',
  description: '問書的模型不是自己訓練的，而是向 alpha 租用的 tiny-gen-1。產品經理希望每個回答都附上書號，小魚把提示從 v3 改成 v4：程式一行都沒改，但回答的行為整個變了。看提示如何像程式一樣進版本控管、經過評估集的門檻，再逐步發布。評估結果是虛構的教學資料，不是真實 LLM 推論的結果。',
  nodes: [
    { id: 'laptop', label: '小魚的筆電', kind: 'host' },
    { id: 'registry', label: '提示登錄', kind: 'server', addresses: ['提示的版本與評估紀錄'] },
    { id: 'eval', label: '評估服務', kind: 'server', addresses: ['評估集 qa-eval-120（120 題）'] },
    { id: 'api', label: '問書 API', kind: 'server' },
  ],
  messages: [
    { id: 'submit', from: 'laptop', to: 'registry', label: '提交提示 v4',
      note: '提示不是寫死在程式裡的字串，而是有版本號、有作者、有變更說明的設定，和程式一樣要經過審查才能合併。',
      headers: [app('提示登錄', [['提示', 'ask-books'], ['版本', 'v4'], ['變更', '每個回答都要附上書號'], ['作者', '小魚']])] },
    { id: 'run-eval', from: 'registry', to: 'eval', label: '執行評估 qa-eval-120',
      note: '評估集是 120 個固定的問題，每題有人工寫好的參考答案與該引用的書號。v3 與 v4 用同一個模型、同一組問題、temperature 0 各跑一次，差異才能歸因於提示。評估本身也要呼叫模型、也要花錢，所以同樣經過閘道並計入評估團隊的配額。',
      headers: [app('評估工作', [['評估集', 'qa-eval-120'], ['比較', 'v3 與 v4'], ['模型', 'alpha/tiny-gen-1'], ['temperature', '0']])] },
    { id: 'eval-result', from: 'eval', to: 'registry', label: '評估結果：通過門檻',
      note: 'v4 的提示多了 180 個 token 的引用說明，平均輸入變成 1380 個 token。門檻是：答對題數不少於 v3，每題成本增加不超過 15%。v4 答對 109 題（v3 是 106 題；有 5 題變對、2 題變錯），附書號的回答從 87 題變成 116 題，成本增加約 10.9%，通過。變錯的 2 題仍要有人看過原因才發布。',
      headers: [app('評估工作', [['答對', 'v3 106、v4 109'], ['新答對', '5'], ['退步', '2'], ['成本增幅', '10.9%（門檻 15%）'], ['結論', '通過']])],
      tables: [{ ...PROMPTS, rows: [P_V3, ['v4', '109', '116', '0.0366', '2.6', '通過評估']], changed: [1] }] },
    { id: 'rollout', from: 'registry', to: 'api', label: '逐步發布 v4（10%）',
      note: 'v4 先給 10% 的請求使用，觀察線上的錯誤、延遲、成本與讀者的回饋。快取鍵帶著提示版本，所以 v4 的請求不會拿到 v3 存下的舊回答。如果 alpha 哪天更新了 tiny-gen-1，即使提示沒改，也要重新跑一次評估集。',
      headers: [app('部署', [['提示', 'ask-books'], ['版本', 'v4'], ['流量比例', '10%'], ['回滾版本', 'v3']])],
      tables: [{ ...PROMPTS, rows: [[...P_V3.slice(0, 5), '上線中（90%）'], ['v4', '109', '116', '0.0366', '2.6', '逐步發布（10%）']], changed: [0, 1] }] },
  ],
};

/** OPS01 AI Engineering and MLOps Overview. Network-protocol lesson (OPS-1), the AI engineering island's first. */
export const OPS01: LessonContent = {
  lessonId: 'OPS01',
  motivation: '在筆記本裡呼叫一次模型、看到漂亮的回答，只要十分鐘；讓上萬名使用者每天放心使用，卻還差很多：金鑰不能外流、供應商限流時不能整個停擺、每個月的帳單要算得出來、改了提示要知道有沒有變差、出問題時要查得到原因。本課跟著一家虛構書店的「問書」助理，從能跑的原型出發，畫出上線需要的元件，追蹤一次請求經過它們的路徑，比較傳統軟體維運、MLOps 與 LLMOps，認識參與的角色，最後用延遲、成本、失敗處理、評估與可觀測性五個面向，檢查「原型能跑」與「可以上線」之間還差什麼。',
  sections: [
    {
      id: 'prototype', title: '從能跑的原型出發',
      blocks: [
        { type: 'p', text: '大多數 AI 產品都從一個原型（prototype）開始：一份 Jupyter 筆記本、幾行呼叫模型的程式、十幾個測試問題。原型的任務是回答「這件事值得做嗎」，所以它應該快、應該便宜，不必處理每一種失敗。問題在於原型成功之後，很容易把它直接當成產品。下面的情境是海鷗書店的工程師小魚做的「問書」原型：讀者問書的問題，助理根據書店的書目回答。' },
        { type: 'p', text: '本課所有的供應商（alpha、beta）、模型（tiny-gen-1、tiny-gen-mini）、價格、延遲與回答都是虛構的教學資料，不是真實 LLM 推論的結果；數字選得好算，是為了讓你能自己驗算。' },
        { type: 'example', id: 'ops01-notebook' },
        { type: 'p', text: '這個原型「能跑」：問題送出去，回答回來，品質看起來不錯。但逐步看下來，它至少有五個問題：金鑰寫死在筆記本裡；沒有設定逾時；遇到 429 沒有處理，整批測試停在第 21 題；12 本書的介紹整段塞進提示，放大到 8000 本根本放不下，每次呼叫也要 NT$0.077；所有結果只印在儲存格裡，沒有任何紀錄可以回頭查。這些都不是模型的問題，而是工程的問題，本課接下來逐一處理。' },
        { type: 'callout', tone: 'warning', title: '「在筆記本裡試了 20 題都對，可以上線了」', text: '20 個自己挑的問題只能證明「做得到」，不能證明「做得好」或「撐得住」。上線後的問題來自真實的讀者，問法更雜、流量更大，供應商也會限流、變慢或更新模型。判斷能不能上線，要看固定的評估集、壓力下的延遲與錯誤、每月的成本估算，以及出事時查得到原因的紀錄，而不是幾次成功的示範。' },
      ],
    },
    {
      id: 'lifecycle', title: 'AI 系統的生命週期：原型、上線、維運，再回到改進',
      blocks: [
        { type: 'p', text: 'SA01 的系統開發生命週期（SDLC）把工作分成規劃、分析、設計、實作、測試、部署與維護。AI 系統也走這些階段，但有一個關鍵差異：程式不改，系統的行為也會變。資料會變、讀者的問法會變、租用的模型會被供應商更新，所以「上線」不是終點，而是一個持續評估、持續改進的迴圈的起點。' },
        { type: 'table', head: ['階段', '要回答的問題', '典型的產出', '在問書的例子'], rows: [
          ['原型（探索）', '這件事做得到嗎？值得做嗎？', '筆記本、幾個示範問題', '小魚的筆記本，20 題看起來不錯'],
          ['開發', '怎麼做得穩定、可量測？', 'API、檢索索引、評估集、提示的版本', '問書 API、books 索引、qa-eval-120、提示 v3'],
          ['上線', '怎麼安全地交給使用者？', '部署、金鑰與配額、逐步發布、回滾方式', '閘道保管金鑰，先給 10% 的流量'],
          ['維運', '現在運作得好嗎？出事了嗎？', '紀錄、指標、警示、事件處理', '備援比例超過 5% 時通知值班'],
          ['改進', '哪裡該變好？改了之後有沒有變差？', '新的資料、新版提示或模型，再跑一次評估', '提示 v4 通過評估後逐步發布'],
        ] },
        { type: 'p', text: '「改進」的產出又回到「開發」與「上線」，形成迴圈：監控發現問題（例如備援變多、回答品質下滑、成本超出預算），團隊調整資料、提示、模型或路由，以評估集確認沒有變差，再逐步發布。每次繞一圈，都要留下紀錄：哪一版、用哪份資料、評估結果是多少，出問題時才知道要回到哪一版。' },
      ],
    },
    {
      id: 'components', title: '上線需要的元件地圖',
      blocks: [
        { type: 'p', text: '把原型的五個問題一一解決，自然會長出幾個元件。下表列出一個以租用模型回答問題的 AI 產品，上線時最常見的元件；自己訓練模型的產品，會把「模型供應商」換成自架的模型伺服器（model server），其他元件大致相同。' },
        { type: 'table', head: ['元件', '負責什麼', '沒有它會怎樣'], rows: [
          ['API 服務', '對外唯一的入口：驗證輸入、給每個請求編號、組提示、組回應', '前端直接呼叫供應商，金鑰只能放在前端，任何人都拿得到'],
          ['模型閘道（model gateway）', '保管金鑰、統一各家供應商的格式、配額、逾時、重試與備援路由、記錄用量與費用', '每個服務各自處理各家的格式與錯誤，換供應商要改所有程式'],
          ['模型供應商或模型伺服器', '真正執行模型推論，依 token 計費或佔用自己的 GPU', '（這是產品的核心，不會沒有；問題是只有一家時沒有退路）'],
          ['檢索資料庫（retrieval database）', '把自己的資料切段、建索引，依問題找出最相關的幾段放進提示', '只能把資料整份塞進提示：放不下、貴，而且回答沒有來源'],
          ['快取（cache）', '同樣的請求直接回傳之前的結果，省下延遲與費用', '熱門問題每次都重新付費、重新等待'],
          ['紀錄與監控（logging and monitoring）', '每個請求一筆結構化紀錄；彙整成延遲、錯誤、成本、備援等指標並發出警示', '出事時不知道哪一個請求、哪一版提示、哪一家供應商出了問題'],
        ] },
        { type: 'p', text: '畫元件圖時，可以照這個順序：先畫使用者與對外的 API；沿著一個請求往後畫它依序呼叫的元件（快取、檢索、閘道、供應商）；再畫「旁邊」的元件：紀錄與監控接收每個元件的紀錄，評估服務與提示登錄則屬於發布流程，不在請求的路徑上。最後在每條箭頭旁寫下它的延遲與失敗時的處理方式，這張圖就能拿來討論上線的風險。' },
      ],
    },
    {
      id: 'request-path', title: '追蹤一次請求：時間與錢花在哪裡',
      blocks: [
        { type: 'p', text: '下面的情境是上線後的問書處理一個問題的完整路徑。逐步播放時，注意兩張表：問書 API 的「延遲分解」每經過一個元件就多一列；模型閘道的「這次請求的用量」記下 token 與費用。' },
        { type: 'example', id: 'ops01-request-path' },
        { type: 'p', text: '把延遲分解的四列加起來：3 + 40 + 1750 + 7 = 1800 ms，就是讀者等待的時間，也是紀錄裡的 latency_ms。其中模型占了 1750 ms，所以想讓讀者覺得快，主要的手段是縮短輸出（max_tokens、要求精簡）、用串流（streaming）讓第一段文字先出現（OPS02 會實作），或讓常見問題命中快取，而不是優化 API 本身的 7 ms。' },
        { type: 'p', text: '費用也一樣可以算：輸入 1200 token × NT$0.02／千 = 0.024，輸出 150 token × NT$0.06／千 = 0.009，合計 NT$0.033。看起來很少，但乘上流量就不一樣了：每天 20,000 個問題是 NT$660；如果有 30% 命中快取（命中時不呼叫模型），只有 14,000 次要付費，每天 NT$462。原型的做法每次 NT$0.077，同樣的流量每天要 NT$1,540。上線前就要算出這個數字，並由閘道依團隊設定配額，避免某個程式錯誤在一夜之間燒掉整個月的預算。' },
        { type: 'callout', tone: 'warning', title: '快取鍵只用問題本身', text: '如果快取鍵只是問題的雜湊，提示改版或換模型之後，一小時內同樣的問題仍會拿到舊版本的回答，而且紀錄上看不出來。快取鍵要包含所有會影響回答的東西：提示版本、模型、檢索索引的版本。另外，回答因人而異時（例如包含讀者自己的訂單），就不能讓不同的使用者共用同一個快取結果。' },
      ],
    },
    {
      id: 'failure', title: '失敗處理：逾時、限流與備援',
      blocks: [
        { type: 'p', text: '模型供應商是外部的服務，一定會出狀況：限流（429）、變慢、回 5xx、整個中斷。原型遇到一次 429 就整批停下；上線的系統則要事先決定每一種失敗怎麼處理。這些規則集中寫在閘道裡，下面的情境是 alpha 限流時，閘道如何改走 beta。' },
        { type: 'example', id: 'ops01-fallback' },
        { type: 'list', items: [
          '逾時（timeout）：每次嘗試有自己的逾時（6 秒），整個請求還有一個期限（8 秒）。沒有逾時，一個不回應的供應商會讓所有請求一起卡住。',
          '有上限的重試：最多嘗試 2 次。429 帶著 Retry-After 時，原地立刻重試只會再被拒絕；換一家供應商才有意義。',
          '依序備援（fallback）：alpha 失敗改走 beta。備援的模型要事先用同一份評估集評估過，知道它比較差多少。',
          '降級訊息：兩家都失敗或期限到了，回一個清楚的錯誤（例如 503 與「請稍後再試」），而不是讓讀者無限等待。',
          '讓失敗看得見：每個請求都成功了，但備援比例從平常的不到 1% 升到 6.9%，監控因此發出警示，值班的人才知道 alpha 出了狀況。',
        ] },
        { type: 'callout', tone: 'warning', title: '「失敗就重試，多試幾次總會成功」', text: '沒有上限的重試在供應商過載時最危險：每個請求都重試三次，送到供應商的流量就變成四倍，讓它更難恢復，使用者也等得更久，這叫重試風暴（retry storm）。重試要有次數上限、要在期限內、要有遞增的等待間隔，而且只重試可能自己恢復的錯誤；400 或 422 這種請求本身有錯的回應，重試幾次都一樣。' },
      ],
    },
    {
      id: 'three-ops', title: '傳統軟體維運、MLOps 與 LLMOps',
      blocks: [
        { type: 'p', text: '傳統的軟體維運（DevOps）管理的是程式碼與設定：同樣的程式、同樣的輸入，輸出就一樣，測試通過就能放心發布。AI 系統多了會變動、又不完全可預測的部分。MLOps（machine learning operations）處理「自己用資料訓練模型」的系統，主角是資料與訓練出來的模型；LLMOps 處理「以大型語言模型為核心」的應用，模型多半是租來的，主角變成提示、評估與供應商。下面兩個情境是同一家書店的兩種發布。' },
        { type: 'example', id: 'ops01-mlops-release' },
        { type: 'example', id: 'ops01-llmops-release' },
        { type: 'table', head: ['', '傳統軟體維運', 'MLOps（以訓練與資料為中心）', 'LLMOps（以提示、評估與供應商為中心）'], rows: [
          ['會變的東西', '程式碼與設定', '再加上資料與訓練出來的模型', '再加上提示、檢索資料與供應商的模型版本'],
          ['版本控管', 'Git 的 commit', '再加上資料快照與模型登錄', '再加上提示登錄與評估集'],
          ['發布前怎麼測', '單元與整合測試，輸出是確定的', '在保留的測試資料上算離線指標，再以金絲雀比較線上指標', '固定評估集比較新舊版本，加上人工檢查退步的題目'],
          ['上線後怎麼壞', '程式錯誤、資源不足', '資料漂移：程式沒改，準確度卻慢慢下降', '供應商更新模型、限流或中斷，提示被使用者繞過，回答出現幻覺'],
          ['主要的成本', '伺服器與頻寬', '訓練與推論用的運算（GPU）', '每次呼叫的 token 費用，隨流量與提示長度成長'],
          ['要監控什麼', '延遲、錯誤率、資源用量', '再加上預測的分布、特徵漂移、線上業務指標', '再加上 token 用量、成本、備援比例、回答品質的抽樣'],
        ] },
        { type: 'p', text: '三者不是互相取代，而是一層疊一層：LLMOps 的系統仍然需要 CI、部署與監控這些傳統做法；用了自己訓練的模型（例如推薦或分類）時，也同時需要 MLOps。實務上一個產品常常三種都有：問書的 API 用傳統的方式部署，首頁推薦用 MLOps 每週重新訓練，問答助理則用 LLMOps 管理提示與供應商。' },
        { type: 'callout', tone: 'note', title: '評估集就是 AI 系統的測試', text: '傳統的測試可以寫 `assert add(2, 3) == 5`；模型的輸出不是每次都一樣，也沒有唯一的正確寫法，所以改成「一組固定的問題 ＋ 判斷對錯的標準 ＋ 上線門檻」。評估集要涵蓋真實讀者的問法，並把上線後發現的錯誤持續加進去，就像把修過的 bug 寫成回歸測試。' },
      ],
    },
    {
      id: 'roles', title: '角色：資料、模型、平台、產品與維運',
      blocks: [
        { type: 'p', text: '把原型變成產品，不是一個人能做完的。職稱各公司不同，小團隊裡一個人常身兼數職，但下面五種責任一定要有人負責；SA01 談過的利害關係人，在 AI 產品裡多了這幾種專門的角色。' },
        { type: 'table', head: ['角色', '負責什麼', '在問書的例子'], rows: [
          ['資料（資料工程師）', '資料管線、資料品質檢查、檢索索引的更新、個人資料的處理', '每晚把新書加進 books 索引，檢查缺值比例'],
          ['模型（ML 工程師、資料科學家）', '訓練或選擇模型、設計提示、建立評估集與上線門檻', '寫提示 v4、維護 qa-eval-120、評估 tiny-gen-mini 能不能當備援'],
          ['平台（平台工程師）', '模型閘道、部署、金鑰、配額、模型伺服器與 GPU', '在閘道設定 alpha → beta 的路由與每個團隊的配額'],
          ['產品（產品經理）', '要解決的問題、成功的指標、可接受的錯誤、使用者回饋與隱私的要求', '決定「回答要附書號」，定義答對的標準'],
          ['維運（SRE、值班工程師）', '服務水準目標、監控與警示、事件處理、回滾', '收到備援比例的警示，確認 alpha 的狀況並通知相關的人'],
        ] },
        { type: 'p', text: '責任的界線要事先講清楚。例如提示 v4 讓成本增加了 10.9%：門檻（15%）由產品與平台一起決定，評估由模型的角色執行，發布後的成本曲線由維運監看。沒有人負責的地方，往往就是上線後第一個出事的地方。' },
      ],
    },
    {
      id: 'gap', title: '從「能跑」到「可以上線」：五個面向的檢查',
      blocks: [
        { type: 'p', text: '把前面的情境整理成一張檢查表。每個面向都要能回答一個具體的問題，而且答案要有數字或紀錄作證，不是「應該沒問題」。' },
        { type: 'table', head: ['面向', '原型的樣子', '上線需要', '本課情境中的證據'], rows: [
          ['延遲', '在筆記本裡量過一次 1.7 秒', '端到端的延遲預算、p95 而不只是平均、每段的逾時、串流', '1800 ms 中模型占 1750 ms；閘道單次逾時 6 秒、期限 8 秒'],
          ['成本', '沒有算', '每次請求的成本 × 預估流量、快取、每個團隊的配額', '每次 NT$0.033，每天 20,000 題約 NT$660，快取 30% 降到 NT$462'],
          ['失敗處理', '第 21 題遇到 429 整批停下', '逾時、有上限的重試、備援、清楚的錯誤訊息', 'alpha 回 429，閘道改走 beta，2230 ms 內回答'],
          ['評估', '看了 20 題覺得不錯', '固定評估集、上線門檻、退步題目的人工檢查、逐步發布', 'qa-eval-120：v4 答對 109 題、成本 +10.9%，先發布 10%'],
          ['可觀測性', '結果只印在儲存格裡', '每個請求的結構化紀錄、指標、警示、請求編號', 'req-7f3a 的紀錄；備援比例 6.9% 觸發警示'],
        ] },
        { type: 'p', text: '還有兩件事不屬於上面任何一欄，卻一定要在上線前處理：安全，金鑰只放在閘道、可以輪替與撤銷，前端與筆記本裡都不能有；隱私，紀錄裡只放問題的雜湊而不是原文，讀者的個人資料不送給不需要它的元件。後面的課程會逐一實作這些元件：OPS02 用 Python 寫出 API 的推論端點與健康檢查，OPS03 寫出模型閘道的配額與備援，OPS04 把服務打包成容器。' },
        { type: 'callout', tone: 'tip', title: '用這張表檢查你自己的原型', text: '拿你做過的任何一個 AI 原型，逐欄回答：一次請求要多久、p95 呢？每月要花多少錢？供應商限流時會怎樣？改了提示怎麼知道有沒有變差？昨天下午某個使用者說答案很怪，你查得到那一次請求嗎？答不出來的那一欄，就是上線前要補的工作。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    { id: 'q-prototype', prompt: '小魚的原型在筆記本裡跑了 20 題，回答看起來都不錯。下列哪一項最能說明它還不能上線？',
      options: ['回答的字數不夠多，讀者可能不滿意', '筆記本用的是 Python，正式環境沒辦法執行', '遇到 429 整批停下，金鑰也寫死在筆記本裡', '它呼叫的是外部供應商，不是自己訓練的模型'], answer: 2,
      explanation: '第 3 個選項指出的是上線後一定會遇到的工程問題：限流時沒有處理，金鑰會跟著筆記本外流（此外它也沒有留下任何紀錄）。字數多寡是產品設計，與能不能上線無關；Python 完全可以在正式環境執行（OPS02 就用它寫服務）；租用外部模型是很常見的上線方式，只是需要閘道與備援。' },
    { id: 'q-llmops-release', prompt: '問書把提示從 v3 改成 v4，程式一行都沒改。依 LLMOps 的做法，發布前最需要做的是什麼？',
      options: ['重新訓練 tiny-gen-1 的權重，讓它學會新的提示', '用固定的評估集比較 v3 與 v4 的正確率、成本與延遲', '只要既有的單元測試通過就可以發布，因為程式沒變', '把 temperature 調高，讓回答更多樣，再直接全量發布'], answer: 1,
      explanation: '提示改變了系統的行為，所以要用同一組問題比較新舊版本，確認沒有變差、成本在門檻內。tiny-gen-1 是向 alpha 租用的，問書無法也不需要重新訓練它；單元測試只檢查程式，抓不到回答品質的退步；調高 temperature 只會讓結果更難比較，全量發布也失去逐步觀察的機會。' },
    { id: 'q-drift', prompt: '海鷗書店的推薦模型三個月沒有改過程式，點擊率卻一週比一週低。最可能的原因是什麼？',
      options: ['模型伺服器的 CPU 規格太低，算錯了結果', '提示的版本太舊，需要改寫成新的提示', '供應商 alpha 的金鑰已經過期，請求被拒絕', '讀者的口味與新書改變，資料分布偏離了訓練資料'], answer: 3,
      explanation: '程式沒變、效果卻慢慢下降，是資料漂移的典型症狀：線上的資料和訓練時的資料愈來愈不像，要靠監控發現並用新的資料重新訓練（MLOps）。CPU 慢只會讓回應變慢，不會算錯；推薦模型是自己訓練的，沒有提示；它也不經過 alpha，金鑰過期會讓請求直接失敗，而不是點擊率逐漸下降。' },
    { id: 'q-cache-key', prompt: '如果問書的快取鍵只用問題的雜湊，沒有包含提示版本。提示 v4 發布後，會發生什麼事？',
      options: ['一小時內，同樣的問題仍會拿到 v3 產生的舊回答', '快取的命中率立刻變成 0，所有請求都要重新呼叫模型', '閘道發現版本不一致，拒絕所有帶 v4 的請求', '每次請求的費用加倍，因為兩個版本都要計費'], answer: 0,
      explanation: '鍵沒有版本，v4 的請求會查到 v3 存下、還沒過期（3600 秒）的回答，讀者看不到「附書號」的新行為，紀錄上也看不出來。命中率不會變成 0，問題正好相反：舊答案還在被命中；閘道不檢查快取鍵；命中快取根本不呼叫模型，不會重複計費。' },
    { id: 'q-daily-cost', prompt: '問書每次呼叫模型平均 NT$0.033，每天 20,000 個問題，其中 30% 命中快取（命中時不呼叫模型）。每天的模型費用約是多少？',
      options: ['NT$660', 'NT$462', 'NT$198', 'NT$0.0231'], answer: 1,
      explanation: '要付費的是沒有命中的 70%：20,000 × 0.7 = 14,000 次，14,000 × 0.033 = NT$462。NT$660 是沒有快取時的費用；NT$198 是 6,000 次命中「省下」的金額，不是要付的錢；NT$0.0231 是把 0.033 乘以 0.7，只算了一次請求，忘了乘上流量。' },
    { id: 'q-gateway-key', prompt: '問書把供應商的金鑰放在模型閘道，而不是 API 的程式碼或前端。最主要的理由是什麼？',
      options: ['閘道的機器比較快，用金鑰呼叫供應商時延遲也比較低', '供應商依金鑰所在的位置計價，放在閘道比較便宜', '供應商的使用條款規定金鑰只能放在名為閘道的服務', '只有一處保管、可以輪替與撤銷，其他元件都碰不到'], answer: 3,
      explanation: '集中在閘道，金鑰只有一個地方要保護，外流時只改一處就能撤銷與更換，前端與各服務（以及原型的筆記本）都看不到它。金鑰放在哪裡不影響延遲，也不影響供應商的計價；「閘道」是本課描述的架構角色，不是供應商的規定。' },
    { id: 'q-on-call', prompt: '凌晨兩點，「備援比例超過 5%」的警示響起。依本課的角色分工，誰應該先處理？',
      options: ['產品經理，因為成功指標由他定義', '資料工程師，因為檢索索引由他更新', '值班的維運工程師（SRE）', '維護評估集的 ML 工程師'], answer: 2,
      explanation: '警示與事件處理屬於維運：值班的人先確認影響範圍（例如 alpha 是否中斷）、必要時調整路由，再通知相關的人。產品經理定義指標但不處理即時事件；備援比例和檢索索引無關；評估集用在發布前，不是處理線上事件的工具。' },
    { id: 'q-retry', prompt: '閘道的設定改成「alpha 逾時就立刻重試 alpha，不限次數」。alpha 已經過載時，最可能發生什麼？',
      options: ['流量被放大，alpha 更難恢復，讀者也等得更久', 'alpha 會因為重試而優先處理這些請求，很快恢復', '每次重試都會自動改用 beta，所以不會有任何影響', '重試的請求不計費，所以只是多花一點時間而已'], answer: 0,
      explanation: '每個請求都反覆重試，等於把送往過載服務的流量乘了好幾倍，這就是重試風暴：alpha 更難恢復，讀者等得更久，而且重試的請求同樣會計費。供應商不會優先處理重試；這個設定只重試 alpha，根本不會改走 beta。正確的做法是有次數上限、有期限、有遞增的等待，並改走備援。' },
    { id: 'q-lifecycle', prompt: '和一般軟體的開發生命週期相比，AI 系統的生命週期最需要強調哪一點？',
      options: ['不需要測試階段，因為模型的輸出本來就不固定', '資料、提示或模型一變，行為就變，要持續評估', '上線之後就不能再修改，所以發布前要一次做到完美', '原型完成時就等於完成，之後只需要支付供應商的費用'], answer: 1,
      explanation: '資料會漂移、提示會改版、租用的模型會被供應商更新，所以上線是持續「監控、改進、評估、再發布」迴圈的起點。輸出不固定反而更需要測試，只是改用評估集；AI 系統上線後一直在改，靠的是逐步發布與回滾；原型只證明做得到，離上線還有本課列出的五個面向。' },
  ],
  network: {
    scenes: [notebook, requestPath, fallback, mlopsRelease, llmopsRelease],
    exercises: [
      { id: 'ops01-ex-latency', task: 'field', scene: 'ops01-request-path', message: 'log', layer: 'application', field: 'latency_ms', title: '讀者等了多久',
        statement: '在「一次請求走過的元件」情境中，問書 API 把讀者等待的端到端延遲寫進紀錄的 latency_ms。請根據回應送出時「延遲分解」表的每一列，算出這個值（毫秒，只填數字）。',
        hints: ['播放到「200 OK，回答與來源」這一步，看問書 API 的延遲分解表。', '端到端延遲是讀者從送出問題到收到回答的時間：每一段都要算，包括 API 自己花的時間。'],
        explanation: '3（快取）＋ 40（檢索）＋ 1750（模型，含閘道的 10 ms）＋ 7（API 本身）＝ 1800 ms。模型占了 97% 以上，所以縮短延遲要從模型的輸出長度、串流與快取下手。',
        mistakes: [
          { answer: { value: '1750' }, why: '只算了模型這一段：讀者還要等快取查詢、檢索與 API 本身的處理。' },
          { answer: { value: '1740' }, why: '用了 alpha 自己的生成時間：從 API 看，模型這一段還要加上閘道的 10 ms，而且其他三段也要算進去。' },
          { answer: { value: '1793' }, why: '漏了「API 本身」的 7 ms：驗證、組提示與組回應雖然短，也是讀者等待的一部分。' },
        ] },
      { id: 'ops01-ex-cost', task: 'field', scene: 'ops01-request-path', message: 'log', layer: 'application', field: 'cost_ntd', title: '這次回答花了多少錢',
        statement: '在「一次請求走過的元件」情境中，模型閘道依 token 數與 alpha 的單價記下這次的用量。輸入每千 token NT$0.02、輸出每千 token NT$0.06。請算出這次請求的總費用，也就是紀錄裡的 cost_ntd（新台幣，只填數字）。',
        hints: ['看 alpha 回應之後模型閘道的「這次請求的用量」表：輸入與輸出的 token 數不同，單價也不同。', '單價是每「千」 token，先把 token 數除以 1000 再乘以單價，最後兩列相加。'],
        explanation: '輸入 1200 ÷ 1000 × 0.02 = 0.024，輸出 150 ÷ 1000 × 0.06 = 0.009，合計 NT$0.033。每天 20,000 題就是 NT$660，這是上線前要先算出的數字。',
        mistakes: [
          { answer: { value: '33' }, why: '忘了單價是每「千」 token：1200 × 0.02 + 150 × 0.06 = 33，要再除以 1000。' },
          { answer: { value: '0.075' }, why: '把輸入與輸出的單價對調了：輸出 token 比較貴（0.06），輸入比較便宜（0.02）。' },
          { answer: { value: '0.024' }, why: '只算了輸入的費用：生成的 150 個輸出 token 也要計費，而且單價更高。' },
        ] },
      { id: 'ops01-ex-fallback-rate', task: 'table', scene: 'ops01-fallback', message: 'log', node: 'obs', table: '過去 5 分鐘', row: '備援比例（%）', column: '數值', title: '備援比例',
        statement: '在「主要供應商限流時的備援」情境中，監控彙整了過去 5 分鐘的紀錄：共 1240 個請求，其中 86 個走了備援。備援比例是多少百分比？請四捨五入到小數第 1 位，只填數字（例如 12.3）。',
        hints: ['比例 = 備援次數 ÷ 請求數，再乘以 100 換成百分比。', '86 ÷ 1240 約是 0.069，換成百分比後四捨五入到小數第 1 位。'],
        explanation: '86 ÷ 1240 = 0.06935…，乘以 100 是 6.935%，四捨五入為 6.9%，超過 5% 的門檻，所以監控發出警示。每個請求其實都成功了，主要供應商出狀況是靠這個指標才看見的。',
        mistakes: [
          { answer: { cell: '0.069' }, why: '算出的是比例，還沒有乘以 100 換成百分比。' },
          { answer: { cell: '93.1' }, why: '算成了沒有走備援的比例（1154 ÷ 1240）：題目問的是走了備援的請求。' },
          { answer: { cell: '7' }, why: '四捨五入到整數了：題目要求小數第 1 位，6.935 應寫成 6.9。' },
        ] },
      { id: 'ops01-ex-prompt-cost', task: 'table', scene: 'ops01-llmops-release', message: 'eval-result', node: 'registry', table: '提示版本', row: 'v4', column: '每題成本（NT$）', title: '提示 v4 的每題成本',
        statement: '在「LLMOps：改寫的提示上線」情境中，提示 v4 多了引用說明，平均輸入從 1200 增加到 1380 個 token，平均輸出仍是 150 個 token。以 alpha 的單價（輸入每千 token NT$0.02、輸出每千 token NT$0.06），v4 的每題成本是多少新台幣？只填數字。',
        hints: ['成本 = 輸入 token ÷ 1000 × 0.02 + 輸出 token ÷ 1000 × 0.06。', '輸出沒有變，只有輸入的那一項變大。'],
        explanation: '1380 ÷ 1000 × 0.02 = 0.0276，加上輸出的 0.009，每題 NT$0.0366，比 v3 的 0.033 多了約 10.9%，在 15% 的門檻內。提示變長是 LLMOps 裡最常被忽略的成本來源：每一個請求都要多付這 180 個 token。',
        mistakes: [
          { answer: { cell: '0.033' }, why: '沿用了 v3 的成本：v4 的提示變長，每個請求的輸入 token 都增加了。' },
          { answer: { cell: '36.6' }, why: '忘了單價是每「千」 token，要把 token 數先除以 1000。' },
          { answer: { cell: '0.0036' }, why: '只算了增加的 180 個 token 的費用：題目問的是 v4 每題的總成本。' },
        ] },
    ],
  },
};
