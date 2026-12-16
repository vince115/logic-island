import { evaluateOn, type Dashboard } from '@/lib/devops/dashboard';
import { roundHalfUp } from '@/lib/devops/history';
import type { LogRecordInput, LogSet } from '@/lib/devops/logs';
import { nearestRank } from '@/lib/devops/trace-query';
import type { SpanInput, TraceSet } from '@/lib/devops/traces';
import { mulberry32 } from '@/lib/llm/prng';
import type { LessonContent } from '../schema';

/*
 * OPS13 AI 系統可觀測性 (batch 149, monitoring-dashboard: the devops-explorer's dashboards D3, logs D4 and traces D5; no
 * terminal, no Python). The made-up parcel company's question service of OPS06 and OPS11, one hour from 14:00: web →
 * assistant → retrieval → vectordb, then assistant → gateway → the model.
 *
 * One set of data. HOUR has every request of the hour, minute by minute, from a fixed seed; ASKS are 23 of them, written
 * here, which the sampled call records (24: one request was tried twice) and the four traces are made from. So a trace id's
 * version, tokens and time are the same in all three places, and the dashboards' numbers are worked out of HOUR:
 * - a model call takes 400 ms to the first token and 8 ms for each output token; the rest of a request 380–500 ms;
 * - minute 9: the first token takes 4,000 ms longer, for that minute only (a spike, not an incident);
 * - minutes 18–30: the name `helper-latest` answers with a newer version whose answers are about 2.5 times as long;
 * - minute 33: 60 requests find the provider unavailable twice (503) and fail (a blip, not an incident);
 * - minutes 41–47: some 700 requests a minute meet a limit of 320 calls a minute; the rest are refused at once (429).
 * A 503 is tried again once after 500 ms, a 429 is not. An alert-rule exercise is judged on every incident of its
 * dashboard, so the hour is shown on two: one marks the slow answers, the other the refusals.
 *
 * The attribute names are those of OpenTelemetry's semantic conventions for generative AI, read on 2026-12-16 in
 * github.com/open-telemetry/semantic-conventions-genai (docs/gen-ai, status: Development). Everything else is made up.
 * Numbers that depend on the seed are worked out where the text is put together; tests/ops13-numbers.test.ts holds the others.
 */

// ---------------------------------------------------------------------------------------------------- the hour
export const ALIAS = 'helper-latest', OLD = 'helper-2026-09', NEW = 'helper-2026-11';
const MINUTES = 60, QUOTA = 320, RETRY_AFTER = 500, REFUSED_MS = 60, UNAVAILABLE_MS = 120;
const SLOW = { from: 18, to: 31 }, LIMITED = { from: 41, to: 48 }, SPIKE = 9, BLIP = 33;
const within = (t: number, w: { from: number; to: number }) => t >= w.from && t < w.to;
const versionAt = (minute: number) => within(minute, SLOW) ? NEW : OLD;
/** How long a call that answers takes: the first token, then the rest. */
const answerMs = (minute: number, out: number) => 400 + (minute === SPIKE ? 4000 : 0) + 8 * out;

type Failure = 429 | 503;
interface Call { ms: number; input: number; out?: number; error?: Failure }
/** A request written here: when it came (seconds from 14:00), everything but its calls (ms), and its calls in order. */
interface Ask { trace: string; at: number; rest: number; calls: Call[] }
const requestMs = (a: Ask) => a.rest + a.calls.reduce((ms, c) => ms + c.ms, 0) + RETRY_AFTER * (a.calls.length - 1);
const minuteOf = (a: Ask) => Math.floor(a.at / 60);

export const T_OK = '4c1e7730a9d25b8f6e02c9b7d1403fa8', T_LONG = 'b7e41906c2d84f5a9e3370d15c8fa246';
export const T_RETRY = '92fa0c5d7be34a18c6d7015e8b42f39d', T_LIMIT = 'e03d58b2f7a6419c8d5520ce71b94f6a';
const ask = (time: string, trace: string, rest: number, input: number, out: number | 429, unavailableFirst = false): Ask => {
  const [m, s] = time.split(':').map(Number);
  const last: Call = out === 429 ? { ms: REFUSED_MS, input, error: 429 } : { ms: answerMs(m, out), input, out };
  return { trace, at: m * 60 + s, rest, calls: unavailableFirst ? [{ ms: UNAVAILABLE_MS, input, error: 503 }, last] : [last] };
};
export const ASKS: readonly Ask[] = [
  ask('2:10', '1d8b60f4c7e2493ab50c8e96f1a37d24', 410, 812, 176),
  ask('5:20', T_OK, 420, 840, 190),
  ask('8:47', '7a35c9e10f6d48b2a4e7c0913b5f8d62', 450, 903, 231),
  ask('9:31', 'c62f0a8e5b9147d3e81a6c40f27d95be', 420, 866, 205),
  ask('12:05', '30e9d7b46a1c4f85920bfe6a8d41c73f', 390, 798, 148),
  ask('15:52', 'f5084ab3d19e4c67b72d0f8ce635a91b', 440, 921, 214),
  ask('18:12', '6b92e4d08c7f415ea3d6b18f0c5729ea', 420, 874, 468),
  ask('19:40', 'a1c7f36e92d04b588fe0357bd46ac91d', 400, 829, 397),
  ask('21:08', '58d0b4ea7f2349c1960ea7d3bc184f5e', 460, 890, 521),
  ask('24:36', T_LONG, 430, 905, 612),
  ask('26:15', 'd94e6a0b37c8452f81bd50e7a69fc13c', 410, 803, 344),
  ask('28:50', '0fb7215ce8a94d3697c3e10d5a4b86f2', 450, 917, 559),
  ask('30:21', '83a6dc5f1e0b47d2ba94f7c86d20e15a', 430, 861, 431),
  ask('32:04', 'ce517b09a4f3426d8e15d2a07fb6c938', 400, 835, 187),
  ask('33:25', T_RETRY, 420, 852, 202, true),
  ask('36:18', '2a0d8fe6b4c74917a5f09c3e7d61b8a5', 390, 788, 159),
  ask('39:55', '9ef3b7a2065d4c8eb1476af9d0c35e17', 440, 930, 243),
  ask('41:09', '47c8e05da9b64f31870de2b5f6a13c9b', 410, 846, 171),
  ask('44:40', T_LIMIT, 420, 858, 429),
  ask('45:11', 'b03a9d6ef8c1475298eb4d07ca5f1e36', 430, 872, 196),
  ask('46:52', '61fe28ca5d7b40e9a38c9b06e2f4d71a', 400, 819, 429),
  ask('49:30', 'ea7406bd3c9f4158b6d20ef5a18c7b93', 420, 880, 220),
  ask('55:07', '15b9ce84f06a4d7392c7a6eb3d08f5e1', 410, 824, 182),
];
const refused = (a: Ask) => a.calls.at(-1)!.error === 429;

export interface Minute { requests: number; failed: number; all: number[]; answered: number[]; tokens: number }
/** Every request of the hour: the ones written above, and the others from the seed. */
export const HOUR: readonly Minute[] = (() => {
  const next = mulberry32(1307), int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  return Array.from({ length: MINUTES }, (_, t) => {
    const written = ASKS.filter(a => minuteOf(a) === t), n = (within(t, LIMITED) ? 700 : 300) + int(-12, 12);
    const over = Math.max(0, n - QUOTA) - written.filter(refused).length;
    const others = Array.from({ length: n - written.length }, (_, k) => {
      const rest = int(380, 500), out = versionAt(t) === NEW ? int(300, 650) : int(120, 260), unlucky = next() * 1000 < 3;
      if (k < over) return { ms: rest + REFUSED_MS };
      if (unlucky || (t === BLIP && k < 60)) return { ms: rest + 2 * UNAVAILABLE_MS + RETRY_AFTER };
      return { ms: rest + answerMs(t, out), out };
    });
    const requests: { ms: number; out?: number }[] = [...written.map(a => ({ ms: requestMs(a), out: a.calls.at(-1)!.out })), ...others];
    const answered = requests.filter(r => r.out !== undefined);
    return { requests: n, failed: n - answered.length, all: requests.map(r => r.ms), answered: answered.map(r => r.ms), tokens: answered.reduce((sum, r) => sum + r.out!, 0) };
  });
})();

// ---------------------------------------------------------------------------------------------------- the dashboards
const SERVICE = 'support-answers（包裹客服問答）';
const P95 = HOUR.map(m => nearestRank(m.all, 95)), REQUESTS = HOUR.map(m => m.requests), TOKENS = HOUR.map(m => m.tokens);
const P50 = HOUR.map(m => nearestRank(m.all, 50)), P50_OK = HOUR.map(m => nearestRank(m.answered, 50)), ERRORS = HOUR.map(m => roundHalfUp(1000 * m.failed, m.requests));
export const speed: Dashboard = {
  service: SERVICE, minutes: MINUTES,
  series: [
    { id: 'p95', label: '回答時間 p95（全部請求）', unit: 'ms', signal: 'latency', values: P95 },
    { id: 'requests', label: '每分鐘請求數', unit: '個', signal: 'traffic', values: REQUESTS },
    { id: 'tokens', label: '每分鐘輸出 token', unit: '個', signal: 'traffic', values: TOKENS },
  ],
  incidents: [{ id: 'slow', label: '回答變慢、變長', start: SLOW.from, end: SLOW.to }],
  rules: [{ id: 'slow-now', label: 'p95 超過 3,500 ms 就立刻通知', series: 'p95', op: '>', threshold: 3500, forMinutes: 0, severity: 'warning' }],
};
export const failures: Dashboard = {
  service: SERVICE, minutes: MINUTES,
  series: [
    { id: 'errors', label: '失敗的請求比例', unit: '‰', signal: 'errors', values: ERRORS },
    { id: 'p50', label: '回答時間中位數（全部請求）', unit: 'ms', signal: 'latency', values: P50 },
    { id: 'p50-ok', label: '回答時間中位數（只算成功的請求）', unit: 'ms', signal: 'latency', values: P50_OK },
  ],
  incidents: [{ id: 'limited', label: '超過供應商的用量上限', start: LIMITED.from, end: LIMITED.to }],
  rules: [{ id: 'failing-now', label: '失敗超過 30‰ 就立刻通知', series: 'errors', op: '>', threshold: 30, forMinutes: 0, severity: 'critical' }],
};

// ---------------------------------------------------------------------------------------------------- the call records
const IN = 'gen_ai.usage.input_tokens', OUT = 'gen_ai.usage.output_tokens', ASKED = 'gen_ai.request.model', ANSWERED = 'gen_ai.response.model';
const answeredBy = (a: Ask, c: Call): Record<string, string | number> => c.error ? { 'error.type': String(c.error) } : { [ANSWERED]: versionAt(minuteOf(a)), [IN]: c.input, [OUT]: c.out! };
/** When a call started, in whole seconds from 14:00 (the model is called 30 ms before the other work is over). */
const startedAt = (a: Ask, call: number) => a.at + Math.floor((a.rest - 30 + a.calls.slice(0, call).reduce((ms, c) => ms + c.ms + RETRY_AFTER, 0)) / 1000);
export const callRecords: LogRecordInput[] = ASKS.flatMap((a, k) => a.calls.map((c, i): LogRecordInput => ({
  ts: startedAt(a, i), service: 'gateway', host: `gateway-${k % 2 + 1}`,
  ...c.error === 429 ? { level: 'error', message: 'chat failed: rate limited' } : c.error ? { level: 'warn', message: 'chat failed: unavailable, trying again' } : { level: 'info', message: 'chat completed' },
  fields: { trace_id: a.trace, prompt_version: 'v4', [ASKED]: ALIAS, ...answeredBy(a, c), duration_ms: c.ms },
})));
const callLogs: LogSet = { correlationField: 'trace_id', records: callRecords };
const outputs = (version: string) => callRecords.filter(r => r.fields![ANSWERED] === version).map(r => r.fields![OUT] as number);
const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** Five of the same calls, as a test environment whose team decided to keep its own made-up questions would have them. */
const QUESTIONS: [trace: string, question: string, phone: string][] = [
  [T_OK, '包裹還沒到，可以改寄到公司嗎？改好請寫信到 amy.lin@example.com', '0900-123-456'],
  ['30e9d7b46a1c4f85920bfe6a8d41c73f', '我用 4111 1111 1111 1111 付的運費被扣了兩次', '0900-555-010'],
  [T_LONG, '國外寄來的包裹卡在海關，要準備哪些文件？', '0900-222-333'],
  [T_RETRY, '我是林小美，包裹還沒到，司機說送過了', '0900-888-017'],
  [T_LIMIT, '可以改成明天送嗎？', '0900-777-246'],
];
export const contentRecords: LogRecordInput[] = QUESTIONS.map(([trace, question, phone]) => {
  const a = ASKS.find(x => x.trace === trace)!, i = a.calls.length - 1, c = a.calls[i];
  return { ts: startedAt(a, i), service: 'gateway', host: 'gateway-test', level: c.error ? 'error' : 'info',
    message: c.error ? 'chat failed: rate limited; reply later to ben.wu@example.com' : 'chat completed',
    fields: { trace_id: trace, ...answeredBy(a, c), question, contact_phone: phone } };
});
const contentLogs: LogSet = { correlationField: 'trace_id', records: contentRecords };
const MUST_HIDE = ['amy.lin@example.com', 'ben.wu@example.com', '4111 1111 1111 1111', '0900-123-456', '0900-555-010', '0900-222-333', '0900-888-017', '0900-777-246'];
const MUST_KEEP = [T_LONG, T_RETRY, NEW, '包裹還沒到', '卡在海關'];

// ---------------------------------------------------------------------------------------------------- the traces
const spansOf = (a: Ask, prefix: string): SpanInput[] => {
  const id = (n: number) => `${prefix}${n.toString(16).padStart(12, '0')}`, failed = a.calls.at(-1)!.error, start = a.rest - 30;
  const status = failed ? { status: 'error' as const } : {};
  const span = (n: number, parent: number | undefined, service: string, name: string, from: number, to: number, extra: Partial<SpanInput> = {}): SpanInput =>
    ({ id: id(n), ...parent === undefined ? {} : { parent: id(parent) }, service, name, start: from, duration: to - from, ...extra });
  let at = start;
  const calls = a.calls.map((c, i) => {
    const s = span(6 + i, 5, 'gateway', `chat ${ALIAS}`, at, at + c.ms, { kind: 'client', ...c.error ? { status: 'error' as const } : {}, attributes: { 'gen_ai.operation.name': 'chat', [ASKED]: ALIAS, ...answeredBy(a, c) } });
    at += c.ms + RETRY_AFTER;
    return s;
  });
  const end = at - RETRY_AFTER;
  return [
    span(1, undefined, 'web', 'POST /ask', 0, end + 30, { kind: 'server', ...status, attributes: { 'http.route': '/ask', 'http.response.status_code': failed ?? 200 } }),
    span(2, 1, 'assistant', 'answer question', 10, end + 20, { kind: 'server', ...status, attributes: { prompt_version: 'v4' } }),
    span(3, 2, 'retrieval', 'search', 30, start - 30, { kind: 'server', attributes: { chunks: 5 } }),
    span(4, 3, 'vectordb', 'query shipping_docs', 90, start - 50, { kind: 'client', attributes: { top_k: 5 } }),
    span(5, 2, 'gateway', 'POST /v1/chat', start - 10, end + 5, { kind: 'server', ...status }),
    ...calls,
  ];
};
const TRACED: [trace: string, prefix: string][] = [[T_OK, 'a1a1'], [T_LONG, 'b2b2'], [T_RETRY, 'c3c3'], [T_LIMIT, 'd4d4']];
const askOf = (trace: string) => ASKS.find(a => a.trace === trace)!;
export const askTraces: TraceSet = {
  traces: TRACED.map(([trace, prefix]) => ({ id: trace, spans: spansOf(askOf(trace), prefix) })),
  exemplars: TRACED.map(([trace]) => ({ series: 'p95', minute: minuteOf(askOf(trace)), trace })),
};

// ---------------------------------------------------------------------------------------------------- numbers for the text
const n0 = (x: number) => x.toLocaleString('en-US');
/** Milliseconds as seconds, one decimal, and a ratio the same way (half up). */
const sec = (ms: number) => `${(roundHalfUp(ms, 100) / 10).toFixed(1)} 秒`, times = (a: number, b: number) => (roundHalfUp(10 * a, b) / 10).toFixed(1);
const mean = (xs: readonly number[]) => roundHalfUp(total(xs), xs.length);
const usual = (xs: readonly number[]) => xs.filter((_, t) => t !== SPIKE && t !== BLIP && !within(t, SLOW) && !within(t, LIMITED));
const during = (xs: readonly number[], w: { from: number; to: number }) => xs.slice(w.from, w.to);
const newOut = outputs(NEW), oldOut = outputs(OLD), longMs = requestMs(askOf(T_LONG)), longCall = askOf(T_LONG).calls[0];
const slowNow = evaluateOn(speed, speed.rules![0]), failingNow = evaluateOn(failures, failures.rules![0]);
const ALL_REQUESTS = total(REQUESTS);

export const OPS13: LessonContent = {
  lessonId: 'OPS13',
  motivation: `包裹客服的問答服務上線了，健康檢查一直是綠的。下午兩點到三點之間，卻有客人說「今天回答好久」，另一位說「一直叫我稍後再試」，月底的帳單也比預期高。回頭看，那一小時沒有任何人部署過東西，伺服器的 CPU 也很閒。本課用那一小時的資料，學會一個 AI 服務要留下哪些紀錄，才能回答：慢在哪一段、貴在哪裡、是誰變了，以及什麼時候該叫醒人。`,
  sections: [
    {
      id: 'ops13-s-why', title: '服務活著，不代表它還好',
      blocks: [
        { type: 'p', text: '「以 API 提供 AI 服務」（OPS02）的健康檢查回答一個問題：這個程式還能不能接請求。它不知道回答花了幾秒、用了多少 token，也不知道今天是哪一版模型在回答。要從外面看懂系統裡面發生什麼事，靠的是它留下來的資料，這叫可觀測性（observability）；這些資料統稱遙測資料（telemetry）。' },
        { type: 'p', text: '一般服務該看的，AI 服務一樣要看：延遲、流量、錯誤。但有幾件事不一樣，會改變你要記什麼：' },
        { type: 'table', head: ['AI 服務不一樣的地方', '所以要記下'], rows: [
          ['回答越長，花的時間越久', '每次呼叫輸出多少 token，不是只有總時間'],
          ['費用跟著 token 走，每次呼叫都不同', '輸入與輸出的 token 分開記'],
          ['模型可能在你沒有部署的時候改變', '實際回答的模型版本，以及提示的版本'],
          ['狀態碼 200 只代表有回答，不代表答得對', '品質要另外評估，延遲與錯誤率看不出來'],
          ['問題與回答裡常有個人資料', '先決定哪些內容不記'],
        ] },
        { type: 'p', text: '第四項本課不處理：怎麼發現問題的種類變了、回答變差了，是下一課「資料漂移與品質監控」（OPS14）的內容。本課先做到看得出變慢、變貴和失敗。' },
        { type: 'p', text: '先認識這個服務。網站收到問題，交給助理程式；助理先從向量資料庫找出相關的說明，這一步叫檢索；再把說明和問題一起，經過閘道交給模型。閘道是應用程式和模型供應商之間的一層（OPS03）。' },
        { type: 'callout', tone: 'note', title: '本課的資料', text: `公司、服務與模型名稱都是虛構的，所有數字都是示意資料。那一小時共有 ${n0(ALL_REQUESTS)} 個請求，由固定的規則產生；儀表板、呼叫紀錄與追蹤都取自同一批請求，所以同一個 trace_id 在呼叫紀錄與追蹤裡的版本、token 與時間都相同，也都算進了儀表板的那一分鐘。沒有真的呼叫任何模型。` },
      ],
    },
    {
      id: 'ops13-s-three', title: '同一次問答，三種資料',
      blocks: [
        { type: 'p', text: '遙測資料有三種。指標（metric）是每隔一段時間算一次的數字，例如每分鐘的請求數。日誌（log）是每件事寫一筆的紀錄。分散式追蹤（distributed tracing）把一個請求經過的每一段工作排在同一條時間軸上，每一段叫一個 span。「可觀測性：指標、日誌與追蹤」（KUB13）有完整的說明，本課只用到下面這些。' },
        { type: 'p', text: `以 14:05:20 的一次問答為例，它在三種資料裡長這樣：` },
        { type: 'table', head: ['資料', '這次問答留下什麼', '適合回答', '不適合'], rows: [
          ['指標', `只是第 5 分鐘 ${n0(REQUESTS[5])} 個請求裡的一個；那一分鐘的 p95 是 ${n0(P95[5])} ms`, '有沒有變慢、從什麼時候開始、總共多少', '某一位客人的某一次'],
          ['日誌', `一筆呼叫紀錄：模型 \`${OLD}\`、輸出 ${askOf(T_OK).calls[0].out} 個 token、${n0(askOf(T_OK).calls[0].ms)} ms`, '依版本、錯誤種類分組比較', '時間花在哪一段'],
          ['追蹤', `從收到問題到回答共 ${n0(requestMs(askOf(T_OK)))} ms，分成 6 個 span`, '這一次慢在哪裡', '整體的比例'],
        ] },
        { type: 'p', text: 'p95 是把這一分鐘的請求從快到慢排好，排在第 95% 那一個花的時間：95% 的人等得比它短或一樣。用它而不用平均，是因為少數特別慢的請求會被平均蓋掉。' },
        { type: 'p', text: '三種資料靠同一個編號連起來。網站收到問題時產生一個 `trace_id`，一路傳給檢索、閘道，每一筆日誌也記下它。看到指標變了，就找一個當時的 `trace_id`；有了編號，就能打開它的追蹤，也能找到它的日誌。' },
      ],
    },
    {
      id: 'ops13-s-fields', title: '每次呼叫模型，要記下哪些欄位',
      blocks: [
        { type: 'p', text: '所有的模型呼叫都經過閘道（OPS03），所以在閘道記最省事：每呼叫一次模型寫一筆，失敗的也要寫。' },
        { type: 'table', head: ['欄位', '意思', '少了它，就查不出'], rows: [
          ['`trace_id`', '屬於哪一次問答', '紀錄和追蹤對不起來'],
          [`\`${ASKED}\``, '你要求的模型名稱', '設定檔寫了什麼'],
          [`\`${ANSWERED}\``, '實際回答的模型版本', '供應商有沒有換掉模型'],
          ['`prompt_version`', '提示的版本（自己取的名稱）', '是不是改提示造成的'],
          [`\`${IN}\``, '輸入的 token', '提示或檢索的內容有沒有變長'],
          [`\`${OUT}\``, '輸出的 token', '回答有沒有變長、變貴'],
          ['`duration_ms`', '這次呼叫花的時間（自己取的名稱）', '慢的是模型還是別段'],
          ['`error.type`', '失敗的種類，成功時不寫', '該重試、該等，還是該改程式'],
        ] },
        { type: 'p', text: '`gen_ai` 開頭的名稱與 `error.type` 來自 OpenTelemetry。它是一套收集遙測資料的開放標準，其中的「語意慣例」規定同一件事用同一個名稱，換監控工具時通常不必重改程式。' },
        { type: 'p', text: `下面是從 ${n0(ALL_REQUESTS)} 個請求裡抽樣的 ${ASKS.length} 個，共 ${callRecords.length} 筆呼叫紀錄（其中一個請求呼叫了兩次）。先把「分組依據」換成「欄位 ${ANSWERED}」，比較兩個版本的筆數與輸出 token 的加總。` },
        { type: 'example', id: 'ops13-calls' },
        { type: 'callout', tone: 'warning', title: '抽樣的加總，不是整小時的總量', text: `這 ${callRecords.length} 筆的輸出 token 加起來是 ${n0(total(newOut) + total(oldOut))} 個，儀表板上光是第 5 分鐘就有 ${n0(TOKENS[5])} 個。抽樣的紀錄適合拿來比較，例如「新版平均一次輸出多少」；要知道總共用了多少，就要看由全部請求算出來的指標。` },
      ],
    },
    {
      id: 'ops13-s-slow', title: '沒有人部署，卻變慢又變貴',
      blocks: [
        { type: 'p', text: '先看第一張儀表板：回答時間、請求數與輸出 token。底色標出的是後來確認的事故期間。' },
        { type: 'example', id: 'ops13-speed' },
        { type: 'p', text: `第 ${SLOW.from - 1} 分鐘的 p95 是 ${sec(P95[SLOW.from - 1])}，第 ${SLOW.from} 分鐘變成 ${sec(P95[SLOW.from])}，一直到第 ${SLOW.to - 1} 分鐘。這段時間的請求數和平常差不多，所以不是人變多了。輸出 token 則從每分鐘平均 ${n0(mean(usual(TOKENS)))} 個變成 ${n0(mean(during(TOKENS, SLOW)))} 個，約 ${times(mean(during(TOKENS, SLOW)), mean(usual(TOKENS)))} 倍。同樣多的問題，回答變長了。` },
        { type: 'p', text: `為什麼？回到上面的呼叫紀錄，要求的模型從頭到尾都是 \`${ALIAS}\`，提示也一直是 v4，但實際回答的版本變了：` },
        { type: 'table', head: ['實際回答的版本', '抽樣裡成功的呼叫', '平均一次輸出'], rows: [
          [`\`${OLD}\``, `${oldOut.length} 次`, `${mean(oldOut)} 個 token`],
          [`\`${NEW}\``, `${newOut.length} 次`, `${mean(newOut)} 個 token`],
        ] },
        { type: 'p', text: `\`${ALIAS}\` 是別名，供應商可以隨時把它指到新的版本。「AI 系統的 CI／CD」（OPS11）說過要把版本寫死，這裡看到的就是沒寫死的結果：你的儲存庫沒有任何 commit，服務卻換了一個模型。第 ${SLOW.to} 分鐘供應商把別名指回舊版，數字才回來；團隊事後把設定改成 \`${OLD}\`，免得再發生。如果紀錄只有「要求的模型」，這件事很難查出來。` },
        { type: 'p', text: `第 ${SPIKE} 分鐘也有一個尖峰，p95 到了 ${sec(P95[SPIKE])}，但輸出 token 沒有變多。它只持續一分鐘：供應商剛好慢了一下。兩件事在延遲的圖上看起來都是「變慢」，token 的圖才把它們分開。` },
      ],
    },
    {
      id: 'ops13-s-trace', title: '時間花在哪一段',
      blocks: [
        { type: 'p', text: '知道回答變慢之後，還要知道慢的是哪一段：檢索、向量資料庫，還是模型？打開追蹤就看得到。這裡有 4 次問答的追蹤，都在上面的呼叫紀錄裡。選一個追蹤，再點瀑布圖裡的 span，圖的下方會列出它的屬性。' },
        { type: 'p', text: '畫面上會用到兩個詞。關鍵路徑是決定總時間的那一串工作：要讓整個請求變快，就得讓這一串裡的某一段變快。在這一串裡，自己花最多時間的服務就是瓶頸；它等其他服務的那幾段不算在它身上。' },
        { type: 'example', id: 'ops13-traces' },
        { type: 'p', text: `先看 14:05:20 的 \`${T_OK.slice(0, 8)}…\`：檢索在前半秒完成，其餘的時間幾乎都在 \`chat ${ALIAS}\` 這個 span。它的種類是「用戶端」，意思是閘道在等別人回應。供應商的機器裡發生什麼事，你的追蹤看不到，時間就全部算在等它的這個 span 上；所以模型版本與 token 要寫在它的屬性裡，才有線索。` },
        { type: 'p', text: `再看 14:33:25 的 \`${T_RETRY.slice(0, 8)}…\`。同一個請求呼叫了兩次模型：第一次很快就失敗，閘道等 0.5 秒再試，第二次才成功。客人只覺得慢了一點，但呼叫紀錄裡有兩筆，其中一筆是失敗。所以「失敗的呼叫」和「失敗的請求」要分開算：前者告訴你供應商穩不穩，後者才是客人的感受。本課的儀表板算的是請求。` },
        { type: 'callout', tone: 'tip', title: '追蹤不用每一個都留', text: '追蹤的資料量大，通常只保留一部分：失敗的與特別慢的全部留，其餘抽一小部分。取樣的做法，以及哪些值不能放進指標的標籤，KUB13 都說明過。探索器下方也有同一套工具，但這裡只有 4 個追蹤，抽 10% 可能一個都不留；要比較取樣的效果，請用 KUB13 的 500 個追蹤。' },
      ],
    },
    {
      id: 'ops13-s-faster', title: '變快了，其實是一半以上在失敗',
      blocks: [
        { type: 'p', text: `第 ${LIMITED.from} 分鐘，颱風讓一批包裹延誤，大家同時來問。請求從每分鐘約 300 個變成約 700 個，但向供應商買的用量上限是每分鐘 ${QUOTA} 次呼叫，超過的馬上被退回，狀態碼是 429。第二張儀表板是同一個小時，換成看失敗。失敗的比例用 ‰ 表示，也就是千分之幾：100‰ 等於 10%。` },
        { type: 'example', id: 'ops13-failures' },
        { type: 'p', text: `注意中間那張圖。平常的中位數約 ${sec(mean(usual(P50)))}，第 ${LIMITED.from} 到 ${LIMITED.to - 1} 分鐘卻降到約 ${sec(mean(during(P50, LIMITED)))}。只看這張圖，會以為服務變快了。` },
        { type: 'p', text: `實際上那幾分鐘平均有 ${n0(mean(during(ERRORS, LIMITED)))}‰ 的請求失敗，超過一半。被退回的請求不用等模型回答，大約半秒就結束；中位數是排在正中間的那一個，一半以上都是失敗時，它就落在失敗的請求上。再看第三張圖，只算成功的請求，中位數還是約 ${sec(mean(during(P50_OK, LIMITED)))}，和平常一樣。` },
        { type: 'p', text: `p95 也會騙人，只是方式不同：同樣這幾分鐘，它平均是 ${sec(mean(during(P95, LIMITED)))}，平常是 ${sec(mean(usual(P95)))}，幾乎沒有動。光看 p95，這場事故像沒有發生過。` },
        { type: 'list', ordered: false, items: [
          '延遲要和失敗比例放在一起看，不能只看其中一個。',
          '算延遲時，成功與失敗的請求分開算。',
          '延遲突然變好，也值得查一下。',
        ] },
        { type: 'p', text: '知道是 429 之後，做法也不同。馬上重試只會讓更多呼叫被退回；要重試，就要等夠久，回應有附 `Retry-After` 就照它等（OPS02），而且限制次數。本課的閘道選擇只重試 503，不重試 429。大家一直同時來問的時候，光是等也不夠，還要提高上限、排隊、換到備援的供應商，或對常見的問題使用快取。' },
      ],
    },
    {
      id: 'ops13-s-alert', title: '什麼時候該叫醒人',
      blocks: [
        { type: 'p', text: '告警規則有三個部分：看哪一個指標、超過多少、持續多久才通知。指標選錯，事故發生時它可能動也不動。門檻和持續時間都會影響兩件事：門檻太接近平常的值、持續時間太短，短暫的尖峰也會通知；門檻離平常太遠、持續時間太長，就會太晚，甚至整場沒有通知。' },
        { type: 'table', head: ['', '太敏感', '太遲鈍'], rows: [
          ['常見的寫法', '門檻貼近平常的值，或一超過就通知', '門檻太高，或要持續很久才通知'],
          ['結果', '半夜被一分鐘的尖峰叫醒，幾次之後大家就不看通知了', '事故過了一半才知道，或整場都沒有通知'],
          ['怎麼發現', '通知很多，多半不用處理', '客人比告警更早告訴你'],
        ] },
        { type: 'p', text: `兩張儀表板一開始的規則都偏敏感。「p95 超過 3,500 ms 就立刻通知」在這一小時會通知 ${slowNow.notifications} 次，其中 ${slowNow.falseAlerts} 次是第 ${SPIKE} 分鐘那個自己恢復的尖峰；「失敗超過 30‰ 就立刻通知」也通知 ${failingNow.notifications} 次，其中 ${failingNow.falseAlerts} 次是第 ${BLIP} 分鐘：供應商約一分鐘不穩，約兩成的請求失敗，然後自己恢復。請在探索器裡改門檻與持續時間，看看結果怎麼變。` },
        { type: 'p', text: '叫醒人的告警，應該看客人感覺得到的事：變慢、失敗。輸出 token 變多、模型版本改變這類線索，比較適合放在儀表板上，或發一則不急的通知，上班時再看。這樣半夜的每一次通知都值得起床，查原因時線索也都在。' },
        { type: 'callout', tone: 'note', title: '門檻要用自己的資料決定', text: '本課的 3,500 ms 與 30‰ 只適合這一小時的資料。先看自己的服務平常在哪裡、事故時到哪裡，門檻放在兩者之間；資料累積之後再調整。如果團隊已經訂了服務水準目標（KUB14），就從目標推回來。' },
      ],
    },
    {
      id: 'ops13-s-content', title: '要不要記下問題與回答',
      blocks: [
        { type: 'p', text: '預設不要記。客人的問題裡會有姓名、電話、地址，甚至卡號；一旦寫進日誌，就會被複製到備份、被很多人查到，也很難逐筆刪除。OpenTelemetry 的慣例也是預設不記錄內容。前面所有的問題，包括變慢、變貴、換版本與超過上限，都沒有用到問題的內容就查出來了。' },
        { type: 'p', text: '有時候團隊還是會決定要記，例如要找出哪一類問題答不好。那是一個要先討論、寫下理由的決定，而且至少要做到：只記一小部分、限制誰能看、訂出保存多久，並在寫進去之前先遮蔽。' },
        { type: 'example', id: 'ops13-content' },
        { type: 'p', text: `遮蔽規則有兩種：\`field\` 把整個欄位換成 \`***\`，\`pattern\` 只換掉符合固定樣子的部分，例如電子郵件。請找一下 \`${T_RETRY.slice(0, 8)}…\` 那一筆：問題裡有姓名（這裡是編的），沒有任何樣式認得出來。地址也一樣。遮蔽能減少外洩，不能保證乾淨，這就是預設不記的理由。` },
        { type: 'callout', tone: 'note', title: '資料來源', text: '欄位名稱與「預設不記錄內容」依據 OpenTelemetry 的生成式 AI 語意慣例（open-telemetry/semantic-conventions-genai 儲存庫的 docs/gen-ai，查閱日期 2026-12-16）。這份慣例的狀態是 Development，名稱之後可能會改，使用前請再查一次。本課只列出一部分欄位；`prompt_version` 與 `duration_ms` 是本課自己取的名稱。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ops13-q-total', prompt: '老闆問：「昨天下午兩點到三點，總共輸出了多少 token？」手上有抽樣的呼叫紀錄、幾個追蹤，以及每分鐘的指標。應該看哪一個？',
      options: ['把抽樣的呼叫紀錄裡每一筆的輸出 token 全部加起來', '每分鐘輸出 token 的指標，加總 60 分鐘', '最慢的那個追蹤裡，模型那一段的屬性', '健康檢查在那一小時的回應次數'],
      answer: 1, explanation: '指標是由全部請求算出來的，加起來就是總量。抽樣的紀錄只有一小部分，加總會少很多，它適合拿來比較；一個追蹤只代表一次問答；健康檢查只說明服務能不能接請求，和 token 無關。',
    },
    {
      id: 'ops13-q-version', prompt: '設定檔寫的模型是 `helper-latest`。為什麼紀錄裡還要有「實際回答的模型版本」？',
      options: ['因為別名比較短，寫進日誌可以省下空間', '因為供應商規定每次呼叫都要回報實際的版本', '因為有了它，就不必再記提示的版本', '因為別名可能在你沒部署時指到新的版本'],
      answer: 3, explanation: '別名指向哪一版由供應商決定，只記要求的名稱，換了版本也看不出來。這和省空間無關，也不是規定；提示的版本仍然要記，因為改提示一樣會讓回答變長或變差，兩個都有，才分得出是誰造成的。',
    },
    {
      id: 'ops13-q-faster', prompt: '用量超過上限的那幾分鐘，全部請求的回答時間中位數從兩秒多降到約半秒。最合理的解釋是什麼？',
      options: ['一半以上的請求很快就失敗，拉低了中位數', '請求變多之後，供應商那邊的快取開始發揮作用', '供應商替流量大的客戶換了更快的機器', '客人問的問題變短，所以回答也跟著變短'],
      answer: 0, explanation: '被退回的請求不必等模型回答，很快就結束；失敗超過一半時，排在正中間的就是失敗的請求。只算成功的請求，中位數和平常一樣，所以模型沒有變快，回答也沒有變短。其他三個說法都沒有解釋，超過上限的那些請求到哪裡去了。',
    },
    {
      id: 'ops13-q-noisy', prompt: '「p95 超過 3,500 ms 就立刻通知」常常半夜響，值班的人起床時已經恢復了。最先該試的修改是什麼？',
      options: ['把門檻提高到歷史上出現過的最大值，就不會再響', '改成只在上班時間才發出通知', '加上持續時間，連續幾分鐘都超過才通知', '把這條規則刪掉，等客人反應再處理'],
      answer: 2, explanation: '很快就自己恢復，代表多半是短暫的尖峰，要求持續幾分鐘就能濾掉，真正的事故仍然抓得到。門檻拉到最大值，比較慢但持續很久的事故就永遠不會觸發；只在白天通知與刪掉規則，都會漏掉晚上真正的事故。',
    },
    {
      id: 'ops13-q-client', prompt: '追蹤顯示，6 秒的回答裡有 5 秒多在閘道的 `chat helper-latest` 這個 span，種類是「用戶端」。下一步最該看什麼？',
      options: ['閘道主機的 CPU，因為時間算在閘道身上', '這個 span 的屬性：版本與輸出的 token', '向量資料庫的索引，因為檢索通常最慢', '把這個 span 從追蹤裡移除，讓瀑布圖看起來比較清楚'],
      answer: 1, explanation: '用戶端 span 的時間是在等別人回應，不是閘道自己在忙，所以看它的 CPU 沒有幫助。供應商內部看不到，線索只有寫在屬性裡的版本與 token：token 變多，時間自然變長。除了模型，其餘各段加起來不到一秒，所以不會是檢索；移除 span 只是看不到問題。',
    },
    {
      id: 'ops13-q-content', prompt: '新服務要上線，有人建議把每個問題與回答都完整寫進日誌，「以後一定用得到」。比較好的做法是什麼？',
      options: ['照做，但把日誌放在只有內部網路連得到的地方', '照做，再加上遮蔽電子郵件的規則就夠了', '只記回答、不記問題，因為模型的回答裡不會有個人資料', '預設不記內容，先記版本、token、時間與錯誤'],
      answer: 3, explanation: '變慢、變貴、換版本與失敗，靠欄位就查得出來，不需要內容。內部網路裡仍然有很多人看得到；只遮電子郵件，電話、姓名與地址都還在；回答常常會重複客人說過的資料，並不比較安全。真的需要時，再另外決定記哪一小部分、誰能看、保存多久。',
    },
    {
      id: 'ops13-q-retry', prompt: '閘道把失敗的呼叫重試一次後成功了，客人拿到了回答。這次問答應該怎麼算？',
      options: ['算一次失敗的請求，因為中間曾經有一次呼叫出錯', '完全不用記，因為最後成功了', '請求算成功，失敗的那次呼叫另外記一筆', '算兩個請求，一個成功、一個失敗'],
      answer: 2, explanation: '客人只問了一次，也拿到了回答，所以請求是成功的；但失敗的呼叫要留下紀錄，才看得出供應商越來越不穩，也才知道多花的時間從哪裡來。算成失敗的請求會誇大客人的感受；完全不記，等到重試也救不回來時才會發現；請求從頭到尾只有一個。',
    },
    {
      id: 'ops13-q-cost', prompt: '請求數和平常一樣，錯誤率也沒變，每分鐘的輸出 token 卻變成兩倍多。最先該查什麼？',
      options: ['依模型版本與提示版本分組，比較平均一次輸出多少', '先增加機器，因為 token 變多代表流量變大', '先確認健康檢查是否正常，再決定要不要重新啟動服務', '先關掉日誌，因為寫日誌也會消耗 token'],
      answer: 0, explanation: '請求數沒變，所以是每次的回答變長了，常見的原因是模型或提示換了版本，分組比較就能確認。加機器不會讓回答變短；健康檢查看不到 token；寫日誌不會呼叫模型，也不消耗 token。',
    },
  ],
  devops: {
    dashboards: [
      {
        id: 'ops13-speed', title: '第一張儀表板：變慢與變貴',
        description: `問答服務 14:00 起的 60 分鐘，由全部 ${n0(ALL_REQUESTS)} 個請求算出（示意資料，第 0 分鐘是 14:00）。底色只標出「變慢」這一件事；一開始的規則是「p95 超過 3,500 ms 就立刻通知」。`,
        dashboard: speed,
      },
      {
        id: 'ops13-failures', title: '第二張儀表板：失敗',
        description: '同一個服務、同一個小時、同一批請求（示意資料），換成看失敗的比例，以及兩種算法的回答時間中位數。底色只標出「超過用量上限」這一件事；一開始的規則是「失敗超過 30‰ 就立刻通知」。',
        dashboard: failures,
      },
    ],
    logs: [
      {
        id: 'ops13-calls', title: `模型呼叫紀錄（抽樣 ${callRecords.length} 筆）`,
        description: `從那一小時的 ${n0(ALL_REQUESTS)} 個請求裡抽樣 ${ASKS.length} 個，列出它們的 ${callRecords.length} 筆模型呼叫（示意資料，時間從 14:00:00 起算）。這是抽樣，加總不等於儀表板的總量。問題與回答的內容沒有記錄。`,
        logs: callLogs, sums: [{ field: OUT, label: '輸出 token' }],
      },
      {
        id: 'ops13-content', title: `決定要記下問題之後（測試環境，${contentRecords.length} 筆）`,
        description: `假設團隊決定在測試環境記下問題，先用自己編的問題送了 ${contentRecords.length} 次，試試看遮蔽規則夠不夠。紀錄多了 \`question\` 與 \`contact_phone\` 兩個欄位（示意資料，姓名、電話、信箱與卡號都是假的）。為了好對照，編號、時間、版本與 token 沿用上面的紀錄，其他欄位省略。一開始的規則只有 \`field contact_phone\`。`,
        logs: contentLogs, masking: ['field contact_phone'], checks: { mustHide: MUST_HIDE, mustKeep: MUST_KEEP },
      },
    ],
    traces: [
      {
        id: 'ops13-traces', title: '四次問答的追蹤（抽樣）',
        description: '從呼叫紀錄裡挑出的 4 次問答（示意資料）：一次正常、一次回答特別長、一次重試後成功、一次因為超過用量上限而失敗。這裡的 p50、p95 只算這 4 次，不是整小時的數字。連結到呼叫紀錄與第一張儀表板。',
        traces: askTraces, links: { logs: 'ops13-calls', dashboard: 'ops13-speed' },
      },
    ],
    exercises: [
      {
        id: 'ops13-x-tokens', kind: 'table', title: '新版的模型多用了多少 token',
        statement: `用「模型呼叫紀錄（抽樣 ${callRecords.length} 筆）」回答：新版 \`${NEW}\` 第一次回答是什麼時間？在這些抽樣的紀錄裡，新版與舊版 \`${OLD}\` 的輸出 token 各加總多少？輸出最多的一次是幾個 token？`,
        blanks: [
          { id: 'first', label: '新版第一次回答的時間（分:秒）', query: { task: 'logs', logs: 'ops13-calls', metric: 'first-ts', filter: { fields: [{ name: ANSWERED, value: NEW }] } } },
          { id: 'new', label: '新版的輸出 token 加總', query: { task: 'logs', logs: 'ops13-calls', metric: 'sum', field: OUT, filter: { fields: [{ name: ANSWERED, value: NEW }] } } },
          { id: 'old', label: '舊版的輸出 token 加總', query: { task: 'logs', logs: 'ops13-calls', metric: 'sum', field: OUT, filter: { fields: [{ name: ANSWERED, value: OLD }] } } },
          { id: 'max', label: '輸出最多的一次（token）', query: { task: 'logs', logs: 'ops13-calls', metric: 'max', field: OUT } },
        ],
        hints: [`分組依據選「欄位 ${ANSWERED}」，表格最後一欄就是加總。`, `篩選欄位 ${ANSWERED}，值填 ${NEW}，第一筆就是它第一次出現的時間。`, `再用 ${OUT} > 500 縮小範圍，看最大的是哪一筆。`],
        explanation: `新版在 18:12 第一次出現，${newOut.length} 次呼叫共輸出 ${n0(total(newOut))} 個 token；舊版有 ${oldOut.length} 次成功的呼叫，共 ${n0(total(oldOut))} 個。在這些抽樣裡，新版的次數只有一半，token 卻比較多。最多的一次是 ${longCall.out} 個。失敗的呼叫沒有模型版本，也沒有輸出 token，所以不在這兩組裡。記得這是抽樣：它說明新版的回答比較長，不能當作整小時用掉的總量，各抽到幾次也不代表整小時的比例。`,
        mistakes: [
          { answer: { first: '18:00', new: String(total(newOut)), old: String(total(oldOut)), max: String(longCall.out) }, why: '填了儀表板上事故開始的那一分鐘；抽樣的紀錄裡，新版第一次出現是 18:12' },
          { answer: { first: '18:12', new: String(total(newOut)), old: String(total(newOut) + total(oldOut)), max: String(longCall.out) }, why: '舊版那一格沒有篩選，加的是兩個版本的總和' },
          { answer: { first: '18:12', new: String(newOut.length), old: String(oldOut.length), max: String(longCall.out) }, why: '填了筆數；題目問的是輸出 token 的加總，在分組表的最後一欄' },
        ],
      },
      {
        id: 'ops13-x-slowest', kind: 'table', title: '四次裡最慢的一次，慢在哪裡',
        statement: '在「四次問答的追蹤」裡找出時間最長的一次（trace id 可以只填前 8 碼）。它的瓶頸是哪個服務？這個服務在關鍵路徑上花了幾毫秒？那次模型呼叫輸出了幾個 token？',
        blanks: [
          { id: 'trace', label: '最慢的 trace id', query: { task: 'trace', traces: 'ops13-traces', metric: 'slowest' } },
          { id: 'service', label: '瓶頸的服務（照畫面上的英文名稱）', query: { task: 'trace', traces: 'ops13-traces', trace: T_LONG, metric: 'bottleneck' } },
          { id: 'ms', label: '瓶頸在關鍵路徑上的時間（ms）', query: { task: 'trace', traces: 'ops13-traces', trace: T_LONG, metric: 'bottleneck-time' } },
          { id: 'tokens', label: '那次模型呼叫的輸出 token', query: { task: 'logs', logs: 'ops13-calls', metric: 'max', field: OUT, filter: { fields: [{ name: 'trace_id', value: T_LONG }] } } },
        ],
        hints: ['選單裡每個追蹤後面都寫了總共花多久。', '瀑布圖上方的說明列出各服務在關鍵路徑上的時間，最長的就是瓶頸。', `點一下 chat ${ALIAS} 這個 span，看它的屬性。`],
        explanation: `最慢的是 ${T_LONG.slice(0, 8)}…，共 ${n0(longMs)} ms。瓶頸是閘道（\`gateway\`），在關鍵路徑上花了 ${n0(longCall.ms + 15)} ms，其中 ${n0(longCall.ms)} ms 在等模型回答，另外 15 ms 是閘道自己的處理。屬性寫著版本 ${NEW}、輸出 ${longCall.out} 個 token：回答長，所以慢。檢索與向量資料庫加起來不到半秒，改善它們幾乎沒有用。`,
        mistakes: [
          { answer: { trace: T_RETRY.slice(0, 8), service: 'gateway', ms: String(longCall.ms + 15), tokens: String(longCall.out) }, why: '挑了重試過的那一次；重試讓它慢了一點，但還是比回答特別長的那次快' },
          { answer: { trace: T_LONG.slice(0, 8), service: 'web', ms: String(longMs), tokens: String(longCall.out) }, why: '選了最外層的 span；它的時間包含底下所有的工作，瓶頸要看關鍵路徑上自己花的時間' },
          { answer: { trace: T_LONG.slice(0, 8), service: 'gateway', ms: String(longCall.ms), tokens: String(longCall.out) }, why: '只填了模型那一個 span 的時間；閘道還有自己處理的 15 ms' },
        ],
      },
      {
        id: 'ops13-x-latency', kind: 'alert-rule', title: '變慢的時候才通知',
        statement: '用第一張儀表板寫一條告警：「變慢」的事故開始後 5 分鐘內要通知，而且不能有任何誤報。第 9 分鐘那個一分鐘的尖峰不算事故。',
        plan: { dashboard: 'ops13-speed', constraints: { detectWithin: 5, maxFalseAlerts: 0 }, reference: { series: 'p95', op: '>', threshold: 4000, forMinutes: 2 } },
        hints: ['先看 p95 平常最高到多少、事故期間最低是多少，門檻放在兩者之間。', '第 9 分鐘比事故期間還高，所以只調門檻擋不掉它。', '持續時間太短會誤報，太長就超過 5 分鐘。'],
        explanation: `平常的 p95 最高 ${n0(Math.max(...usual(P95)))} ms，事故期間最低 ${n0(Math.min(...during(P95, SLOW)))} ms，門檻放在中間都可以。第 ${SPIKE} 分鐘是 ${n0(P95[SPIKE])} ms，比事故還高，只能靠持續時間濾掉：「超過 4,000 ms，持續 2 分鐘」會在第 20 分鐘通知，延遲 2 分鐘。看每分鐘輸出 token 也通得過，因為這次變慢就是回答變長；但要叫醒人的告警，看客人感覺得到的延遲比較穩當，別的原因造成的變慢也抓得到。`,
        mistakes: [
          { answer: { series: 'p95', op: '>', threshold: '3500', agg: 'none', window: '', for: '0' }, why: '太敏感：一超過就通知，第 9 分鐘的尖峰會誤報一次' },
          { answer: { series: 'p95', op: '>', threshold: '3500', agg: 'none', window: '', for: '10' }, why: '太遲鈍：要持續 10 分鐘才通知，事故開始 10 分鐘後才知道' },
          { answer: { series: 'p95', op: '>', threshold: '6500', agg: 'none', window: '', for: '0' }, why: '為了避開平常的波動把門檻拉太高：真正的事故整場沒有通知，反而只有第 9 分鐘的尖峰會響' },
        ],
      },
      {
        id: 'ops13-x-errors', kind: 'alert-rule', title: '失敗的時候才通知',
        statement: '用第二張儀表板寫一條告警：「超過用量上限」的事故開始後 3 分鐘內要通知，而且不能有任何誤報。第 33 分鐘供應商只不穩了一分鐘，不算事故。',
        plan: { dashboard: 'ops13-failures', constraints: { detectWithin: 3, maxFalseAlerts: 0 }, reference: { series: 'errors', op: '>', threshold: 50, forMinutes: 2 } },
        hints: ['哪一個指標在事故時明顯變大？', '這場事故只有 7 分鐘，持續時間設太長就整場錯過。', '第 33 分鐘的失敗比例也很高，但只有一分鐘。'],
        explanation: `失敗的比例平常最高 ${n0(Math.max(...usual(ERRORS)))}‰，第 ${BLIP} 分鐘有 ${n0(ERRORS[BLIP])}‰，事故期間在 ${n0(Math.min(...during(ERRORS, LIMITED)))}‰ 以上。「超過 50‰，持續 2 分鐘」讓第 ${BLIP} 分鐘停在等待中，並在第 43 分鐘通知。「全部請求的中位數小於 1,000 ms」在這一小時也通得過，但它要一半以上的請求失敗才會動；失敗三成時，它什麼都不會說。「失敗超過 300‰ 就立刻通知」也通得過，因為第 ${BLIP} 分鐘只有 ${n0(ERRORS[BLIP])}‰；代價類似：失敗兩三成的事故，它不會通知。`,
        mistakes: [
          { answer: { series: 'errors', op: '>', threshold: '30', agg: 'none', window: '', for: '0' }, why: '太敏感：第 33 分鐘供應商不穩，一分鐘就恢復，也會通知一次' },
          { answer: { series: 'errors', op: '>', threshold: '30', agg: 'none', window: '', for: '8' }, why: '太遲鈍：事故只有 7 分鐘，要求持續 8 分鐘就整場沒有通知' },
          { answer: { series: 'p50-ok', op: '>', threshold: '3000', agg: 'none', window: '', for: '2' }, why: '只看成功請求的回答時間：超過上限的那幾分鐘它很正常，因為失敗的請求不在裡面；反而在第 18 分鐘起回答變長的時候響了一次' },
        ],
      },
      {
        id: 'ops13-x-redact', kind: 'redact', title: '決定要記之後，先遮掉個人資料',
        statement: `預設是不記問題的內容。這一題假設團隊已經決定在測試環境記下問題，請替「決定要記下問題之後」寫遮蔽規則（一行一條）：電話、電子郵件與卡號在任何地方都不能再出現；\`trace_id\`、模型版本，以及問題裡說明狀況的文字（例如「包裹還沒到」）要留著。`,
        redact: { logs: 'ops13-content', mustHide: MUST_HIDE, mustKeep: MUST_KEEP, reference: ['field contact_phone', 'pattern email', 'pattern card'] },
        hints: ['電話只出現在自己的欄位裡，可以整欄遮掉。', '電子郵件除了在問題裡，也出現在一筆失敗的訊息裡。', '把整個 question 遮掉，就等於沒有記。'],
        explanation: '`field contact_phone` 遮掉電話的欄位，`pattern email` 遮掉問題與失敗訊息裡的信箱，`pattern card` 遮掉問題裡的卡號，問題的其他文字都還在。做完之後再看一次：有一筆的問題裡還有姓名，沒有規則抓得到。所以遮蔽是決定要記之後的最後一道防線，不是可以放心全部記下來的理由；最安全的做法仍然是預設不記。',
        mistakes: [
          { answer: { rules: 'field contact_phone\nfield question' }, why: '把整個問題遮掉，就和沒有記一樣；失敗訊息裡的信箱反而還在' },
          { answer: { rules: 'pattern email\npattern digits' }, why: '`pattern digits` 遮掉所有連續四位以上的數字：電話只少了前四碼，`trace_id` 與版本名稱卻被破壞，紀錄連不回追蹤了' },
          { answer: { rules: 'pattern email\npattern card' }, why: '漏了電話：沒有專門認電話的樣式，要用欄位規則遮' },
        ],
      },
    ],
  },
};
