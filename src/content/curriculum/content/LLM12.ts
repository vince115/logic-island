import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM12 結構化輸出. A python-code + llm-explorer lesson (prompt-lab: the structured-output explorer of LLM-3b, docs/curriculum/
 * LLM10_APPLICATION_ENGINES.md §5 F). The request, the answers and the chances of the tokens are the course's own (示意資料); whether an answer is
 * JSON, is by the schema and is right is worked out. The model in the programs is a list of answers; nothing is sent anywhere. The programs
 * use the standard library only and were run to produce the outputs written here. tests/llm12-facts.test.ts holds the prose to the engine.
 *
 * Sources: JSON Schema 2020-12 and "Understanding JSON Schema" (a property is optional unless it is in `required`, others are allowed unless
 * `additionalProperties` is false, 3.0 is an integer), Claude docs and OpenAI docs, "Structured outputs" (a JSON mode promises JSON, not the
 * schema; an answer that is cut or declined may not fit; the keywords supported differ), Willard and Louf 2023 (arXiv 2307.09702: the tokens
 * allowed next from a finite-state machine); all read on 2026-12-16.
 */
export const LLM12: LessonContent = {
  lessonId: 'LLM12',
  motivation: '讀者用一段話建議圖書館買書，程式要把書名、作者和本數存進資料庫。模型回答得很有禮貌：「好的，這是整理好的資料：……」，程式卻停在第一個字，因為它等的是 JSON。下一次格式對了，本數卻寫成「兩本」。這一課讓模型的輸出變成程式可以放心使用的資料。',
  sections: [
    {
      id: 'llm12-three', title: '三個不同的問題',
      blocks: [
        { type: 'p', text: '人看得懂的回答，程式不一定讀得進去。把模型的輸出交給程式之前，要依序問三個問題：' },
        { type: 'table', head: ['問題', '誰來檢查', '沒通過的例子'], rows: [
          ['是合法的 JSON 嗎？', 'JSON 的讀取函式', '前面多了一句「好的」'],
          ['符合規格嗎？', '依規格檢查的程式', '年份是文字 `"2024"`，不是數字'],
          ['內容正確嗎？', '和原文比對，或由人確認', '讀者要兩本，資料寫 1'],
        ] },
        { type: 'p', text: '前兩個問題程式可以完全確定。第三個不行：格式漂亮的資料，內容仍然可能是錯的。下面五份輸出來自同一段話，一份一份看它們停在哪一個問題。' },
        { type: 'example', id: 'llm12-s-request' },
        { type: 'callout', tone: 'warning', title: '不要用剪貼的方式補救', text: '把第一個 `{` 到最後一個 `}` 之間的文字剪下來，有時候能用，但是遇到兩份資料或被切斷的輸出就會出錯，而且你不會知道。先從要求的方式改起，再照規格檢查。' },
      ],
    },
    {
      id: 'llm12-schema', title: '用 JSON Schema 寫清楚要什麼',
      blocks: [
        { type: 'p', text: 'JSON Schema 是一種寫規格的格式，它本身也是 JSON。同一份規格可以交給模型看，也可以讓程式拿來檢查，兩邊就不會說不同的話。' },
        { type: 'table', head: ['關鍵字', '意思', '購書建議的例子'], rows: [
          ['`type`', '資料的種類', '`year` 是 `integer`'],
          ['`properties`', '有哪些欄位，各自的規格', '`title`、`author`、`year`……'],
          ['`required`', '哪些欄位一定要有', '五個欄位都要有'],
          ['`enum`', '只能是列出來的值', '`urgency` 只能是「急」「一般」「不急」'],
          ['`minimum`、`maximum`', '數字的範圍', '`copies` 是 1 到 5'],
          ['`additionalProperties`', '設成 `false` 就不准有其他欄位', '多了 `count` 就不合格'],
          ['`description`', '給人和模型看的說明，不參加檢查', '「想買幾本」'],
        ] },
        { type: 'p', text: '有兩個預設值常常讓人意外。寫在 `properties` 的欄位可以不出現，要另外列進 `required` 才是必填。規格沒有提到的欄位也可以出現，要把 `additionalProperties` 設成 `false` 才會擋下。回到上面的探索器，選「第 2 份」，再改成「都不必填」和「可以」，問題就從 4 個變成 2 個。' },
        { type: 'list', items: [
          '能列出選項就用 `enum`。寫「很急」「有點急」的人和程式，都不知道要怎麼比較。',
          '單位寫在欄位名稱或說明裡，例如 `copies` 的說明寫「想買幾本」。',
          '原文可能沒有提到的欄位，要允許「沒有」。例如把種類寫成文字或 `null`，並在說明裡寫「沒提到就填 null」。硬要模型填，它就會編一個。',
          '欄位越少越好。用不到的資料，不要請模型產生。',
        ] },
      ],
    },
    {
      id: 'llm12-validate', title: '讀進來，再檢查',
      blocks: [
        { type: 'p', text: '第一步用 `json.loads` 讀。讀不進來時它會丟出 `JSONDecodeError`，裡面有出錯的位置。第二步依規格逐項檢查，把所有問題一次找出來，不要看到第一個就停，這樣重試時才能一次改完。' },
        { type: 'example', id: 'llm12-e-check' },
        { type: 'p', text: '這個檢查函式只支援這一課用到的關鍵字，而且只看一層。看到不認得的關鍵字，它會直接停下來，不會假裝檢查過。' },
        { type: 'callout', tone: 'note', title: '在專案裡用現成的套件', text: 'Python 常用 Pydantic，TypeScript 常用 Zod。你用程式寫出資料的樣子，套件負責檢查，也能產生 JSON Schema。這一課自己寫一個小的，是為了看清楚檢查做了什麼；課程沒有執行這兩個套件。' },
        { type: 'p', text: 'Python 有一個陷阱：`True` 也算是 `int`，所以 `isinstance(True, int)` 是 `True`。只用它檢查整數，`"copies": true` 會通過。範例先排除布林值。' },
      ],
    },
    {
      id: 'llm12-retry', title: '失敗了，怎麼再試一次',
      blocks: [
        { type: 'p', text: '檢查沒有通過時，可以再問一次，但是不要把同一句話原封不動再送一遍。把上一次的輸出和找到的問題一起放進下一次的請求，模型才知道要改哪裡。' },
        { type: 'example', id: 'llm12-e-retry' },
        { type: 'table', head: ['情況', '要不要重試', '為什麼'], rows: [
          ['不是 JSON、缺欄位、型別錯', '要，附上問題', '通常改得好'],
          ['輸出在上限被切斷', '要，但是先把上限調高', '同樣的上限會在同樣的地方切斷'],
          ['模型拒絕回答', '不要', '再問一次通常還是一樣，交給人處理'],
          ['原文根本沒有寫', '不要', '逼它填，只會得到編出來的資料'],
        ] },
        { type: 'p', text: '重試一定要有次數上限。每一次都要重新付費，而且使用者在等。用完次數還是不合格，就停下來交給人處理，原本的輸出也存起來，之後才找得到原因。' },
        { type: 'callout', tone: 'warning', title: '沒通過的資料不要先存再說', text: '缺了本數就自動填 1，資料庫裡就多了一筆看起來正常的錯誤。寧可標成「待確認」，也不要替讀者決定。' },
      ],
    },
    {
      id: 'llm12-ways', title: '三種要求的方式',
      blocks: [
        { type: 'p', text: '要模型照格式輸出，有三種做法，能保證的事不一樣：' },
        { type: 'table', head: ['做法', '合法的 JSON', '符合規格', '內容正確'], rows: [
          ['只在提示裡要求', '不保證', '不保證', '不保證'],
          ['JSON 模式', '保證', '不保證', '不保證'],
          ['依 schema 受限解碼', '保證', '保證', '不保證'],
        ] },
        { type: 'p', text: '表裡的「保證」有一個前提：輸出沒有被切斷，模型也沒有拒絕回答。遇到這兩種情況，後兩種做法也可能得到不完整的內容，所以程式要先看停止的原因，檢查也不能省。' },
        { type: 'p', text: '受限解碼是怎麼做到的？模型每一步都會替候選的 token 算機率。程式依照規格，找出哪些 token 接上去還有機會寫成合格的 JSON，把其他的機率改成 0，剩下的重新分配到合計 100%，然後才選。' },
        { type: 'example', id: 'llm12-f-urgency' },
        { type: 'p', text: '在第二步，模型原本最想寫「很急」，機率是 50%。它不在規格裡，所以被排除，「急」就從 30% 變成 60%。格式管得到能寫哪些字，管不到選得對不對。' },
        { type: 'p', text: '下面的程式用最簡單的方法做同一件事：先列出所有合格的完整輸出，每一步只留下「接上去之後，仍然是某一份合格輸出的開頭」的 token。真正的服務不會全部列出來，而是把規格轉換成一步一步的狀態，道理相同。' },
        { type: 'example', id: 'llm12-e-mask' },
        { type: 'callout', tone: 'note', title: '各家支援的關鍵字不同', text: '受限解碼通常只支援 JSON Schema 的一部分，例如有的不支援 `minimum`。不支援時，可能會拒絕請求，也可能只是不處理。先查官方文件，收到之後再用自己的程式照完整的規格檢查一次。' },
      ],
    },
    {
      id: 'llm12-use', title: '安全地使用這份資料',
      blocks: [
        { type: 'p', text: '通過檢查的資料，仍然是外面來的輸入。讀者可以在建議裡寫任何文字，模型可能把它原樣放進欄位。' },
        { type: 'list', ordered: true, items: [
          '先看停止的原因：被切斷或拒絕，就不要往下讀。',
          '讀成 JSON，照完整的規格檢查。',
          '用自己的資料再查一次：這本書是不是已經有了？年份合不合理？',
          '存進資料庫時用參數傳值，不要把欄位接成 SQL；顯示在網頁時當成純文字。',
          '會花錢或不能復原的動作，例如下訂單，請人確認。',
        ] },
        { type: 'p', text: '最後，用 LLM10 的做法準備一組真實的建議，記錄三個數字：有幾份是 JSON、有幾份符合規格、有幾份內容全對。只看第二個數字，會以為已經沒有問題了。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm12-e-check', title: '一次找出所有的問題',
      description: '先讀 JSON，再依規格檢查每個欄位。試著把規格的 `required` 刪掉一個欄位，看少了哪個問題。',
      code: { Python: code`import json

SCHEMA = {
    'type': 'object',
    'properties': {
        'title': {'type': 'string'},
        'year': {'type': 'integer', 'minimum': 1900, 'maximum': 2026},
        'copies': {'type': 'integer', 'minimum': 1, 'maximum': 5},
        'urgency': {'type': 'string', 'enum': ['急', '一般', '不急']},
    },
    'required': ['title', 'year', 'copies', 'urgency'],
    'additionalProperties': False,
}
KNOWN = {'type', 'enum', 'minimum', 'maximum', 'description'}

def is_type(value, name):
    if name == 'string':
        return isinstance(value, str)
    if name == 'integer':                   # True 也是 int，要先排除；3.0 算整數
        return not isinstance(value, bool) and (
            isinstance(value, int) or isinstance(value, float) and value.is_integer())
    raise ValueError('不支援的 type：' + name)

def check(data, schema):
    if not isinstance(data, dict):
        return ['整份資料要是物件']
    faults = [f'{name}：缺少這個欄位' for name in schema['required'] if name not in data]
    for name, value in data.items():
        rule = schema['properties'].get(name)
        if rule is None:
            if schema.get('additionalProperties') is False:
                faults.append(f'{name}：規格沒有這個欄位')
            continue
        if set(rule) - KNOWN:
            raise ValueError('不支援的關鍵字：' + '、'.join(sorted(set(rule) - KNOWN)))
        if not is_type(value, rule['type']):
            faults.append(f"{name}：要是 {rule['type']}")
        elif 'enum' in rule and value not in rule['enum']:
            faults.append(f"{name}：只能是 {'、'.join(rule['enum'])}")
        elif 'minimum' in rule and value < rule['minimum'] or 'maximum' in rule and value > rule['maximum']:
            faults.append(f"{name}：超出範圍")
    return faults

for text in (
    '好的，這是資料：{"title": "海邊的燈塔"}',
    '{"title": "海邊的燈塔", "year": "2024", "count": 2, "urgency": "不趕"}',
    '{"title": "海邊的燈塔", "year": 2024, "copies": true, "urgency": "不急"}',
    '{"title": "海邊的燈塔", "year": 2024, "copies": 2, "urgency": "不急"}',
):
    try:
        data = json.loads(text)
    except json.JSONDecodeError as error:
        print('不是 JSON，第', error.pos + 1, '個字就讀不下去')
        continue
    print(check(data, SCHEMA) or '符合規格')` },
      output: "不是 JSON，第 1 個字就讀不下去\n['copies：缺少這個欄位', 'year：要是 integer', 'count：規格沒有這個欄位', 'urgency：只能是 急、一般、不急']\n['copies：要是 integer']\n符合規格\n",
    },
    {
      id: 'llm12-e-retry', title: '把問題放回下一次的請求',
      description: '假的模型依序交出三份寫好的輸出。看每一次送出的訊息多了什麼，再把次數上限改成 2。',
      code: { Python: code`import json

REPLIES = [                                 # 假的模型：照順序交出這些
    '好的！{"title": "海邊的燈塔"}',
    '{"title": "海邊的燈塔", "copies": "兩本"}',
    '{"title": "海邊的燈塔", "copies": 2}',
]

def fake_model(messages, turn):
    return REPLIES[turn]

def faults_of(text):
    """回傳（資料，問題）。"""
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        return None, ['只輸出 JSON，不要加其他文字']
    if not isinstance(data, dict):
        return None, ['整份資料要是物件']
    faults = [name + '：缺少這個欄位' for name in ('title', 'copies') if name not in data]
    if 'copies' in data and type(data['copies']) is not int:
        faults.append('copies：要是整數')
    return data, faults

def extract(request, limit):
    messages = [{'role': 'user', 'content': request}]
    for turn in range(limit):
        text = fake_model(messages, turn)
        data, faults = faults_of(text)
        print(f'第 {turn + 1} 次，送出 {len(messages)} 則訊息：', '；'.join(faults) or '通過')
        if not faults:
            return data
        messages += [{'role': 'assistant', 'content': text},
                     {'role': 'user', 'content': '請修正後重新輸出。問題：' + '；'.join(faults)}]
    return None                             # 交給人處理，不要自己補資料

print('結果：', extract('請整理這份建議：想買兩本《海邊的燈塔》。', limit=3))
print('結果：', extract('請整理這份建議：想買兩本《海邊的燈塔》。', limit=2))` },
      output: "第 1 次，送出 1 則訊息： 只輸出 JSON，不要加其他文字\n第 2 次，送出 3 則訊息： copies：要是整數\n第 3 次，送出 5 則訊息： 通過\n結果： {'title': '海邊的燈塔', 'copies': 2}\n第 1 次，送出 1 則訊息： 只輸出 JSON，不要加其他文字\n第 2 次，送出 3 則訊息： copies：要是整數\n結果： None\n",
    },
    {
      id: 'llm12-e-mask', title: '每一步只留下還能合格的 token',
      description: '同一個模型、同樣的機率，都選機率最高的。比較沒有限制和有限制的輸出，再看有限制時每一步排除了什麼。',
      code: { Python: code`import json

VALID = ['{"urgency": "' + level + '"}' for level in ('急', '一般', '不急')]
CHANCES = [                                 # 每一步各個 token 的機率（示意）
    {'好的，': 0.55, '{"urgency": "': 0.35, '這本書': 0.10},
    {'很急': 0.50, '急': 0.30, '一般': 0.15, '不急': 0.05},
    {'"}': 0.80, '"，因為': 0.20},
]

def allowed(text, token):
    """接上這個 token 之後，還是某一份合格輸出的開頭嗎？"""
    return any(valid.startswith(text + token) for valid in VALID)

def write(limited):
    text = ''
    for chances in CHANCES:
        if limited:
            left = {t: p for t, p in chances.items() if allowed(text, t)}
            total = sum(left.values())
            print('  排除', [t for t in chances if t not in left], {t: f'{p / total:.2f}' for t, p in left.items()})
            chances = left
        text += max(chances, key=chances.get)
    return text

for limited in (False, True):
    print('有限制' if limited else '沒有限制')
    text = write(limited)
    try:
        json.loads(text)
        print(text, '→ 是 JSON')
    except json.JSONDecodeError:
        print(text, '→ 不是 JSON')` },
      output: "沒有限制\n好的，很急\"} → 不是 JSON\n有限制\n  排除 ['好的，', '這本書'] {'{\"urgency\": \"': '1.00'}\n  排除 ['很急'] {'急': '0.60', '一般': '0.30', '不急': '0.10'}\n  排除 ['\"，因為'] {'\"}': '1.00'}\n{\"urgency\": \"急\"} → 是 JSON\n",
    },
  ],
  exercises: [
    {
      id: 'llm12-x-check', title: '寫一個小型的檢查',
      statement: '依規格檢查幾份輸出，找出每一份的所有問題。',
      inputFormat: '第一行是規格，一個 JSON 物件，包含 `properties`、`required`、`additionalProperties`。每個欄位的規格只會用到 `type`（`string` 或 `integer`）、`enum`、`minimum`、`maximum`。接下來每一行是一份輸出。',
      outputFormat: '每一份印一行。不是 JSON，或不是物件，印 `not json object`。沒有問題印 `ok`。有問題時用空白分開：先依 `required` 的順序印缺少的欄位 `missing:名稱`，再依欄位在輸出裡的順序印 `extra:名稱`、`type:名稱`、`enum:名稱` 或 `range:名稱`。',
      constraints: ['`additionalProperties` 是 `false` 時才印 `extra`', '型別錯了，就不再檢查同一個欄位的 `enum` 和範圍', '`true`、`false` 不是整數'],
      samples: [
        { kind: 'normal', input: '{"properties": {"title": {"type": "string"}, "copies": {"type": "integer", "minimum": 1, "maximum": 5}}, "required": ["title", "copies"], "additionalProperties": false}\n{"title": "Lighthouse", "copies": 2}\n{"title": "Lighthouse", "count": 2}\nSure! {"title": "Lighthouse"}\n', output: 'ok\nmissing:copies extra:count\nnot json object\n', note: '第二份少了 copies，又多了 count' },
      ],
      tests: [
        { kind: 'normal', input: '{"properties": {"level": {"type": "string", "enum": ["low", "high"]}, "year": {"type": "integer", "minimum": 1900, "maximum": 2026}}, "required": ["level"], "additionalProperties": false}\n{"level": "mid", "year": 1800}\n{"year": "2024", "level": "low"}\n{"level": "high"}\n', output: 'enum:level range:year\ntype:year\nok\n', note: 'year 不是必填，可以不出現' },
        { kind: 'edge', input: '{"properties": {"n": {"type": "integer", "minimum": 1, "maximum": 5}}, "required": ["n"], "additionalProperties": true}\n{"n": 1}\n{"n": 5, "more": 0}\n{"n": 0}\n{"n": true}\n', output: 'ok\nok\nrange:n\ntype:n\n', note: '剛好等於上下限可以；多的欄位可以；true 不是整數' },
        { kind: 'edge', input: '{"properties": {"a": {"type": "string"}, "b": {"type": "string"}}, "required": ["b", "a"], "additionalProperties": false}\n{}\n{"b": null, "a": ""}\n', output: 'missing:b missing:a\ntype:b\n', note: '有這個欄位但是值是 null，不算缺少；空字串也是文字' },
        { kind: 'error', input: '{"properties": {"a": {"type": "string"}}, "required": [], "additionalProperties": false}\n[]\n"a"\n{"a": "x"\n{}\n', output: 'not json object\nnot json object\nnot json object\nok\n', note: '合法的 JSON 不一定是物件；第三份被切斷了' },
      ],
      hints: ['`json.loads` 失敗時會丟出 `json.JSONDecodeError`。', '先用 `isinstance(value, bool)` 排除布林值。', '把問題放進清單，最後再一次印出來。'],
      solution: { Python: code`import json
import sys

schema = json.loads(input())

def check(data):
    faults = ["missing:" + name for name in schema["required"] if name not in data]
    for name, value in data.items():
        rule = schema["properties"].get(name)
        if rule is None:
            if schema["additionalProperties"] is False:
                faults.append("extra:" + name)
            continue
        if rule["type"] == "string":
            right = isinstance(value, str)
        else:
            right = isinstance(value, int) and not isinstance(value, bool)
        if not right:
            faults.append("type:" + name)
        elif "enum" in rule and value not in rule["enum"]:
            faults.append("enum:" + name)
        elif "minimum" in rule and value < rule["minimum"] or "maximum" in rule and value > rule["maximum"]:
            faults.append("range:" + name)
    return faults

for line in sys.stdin:
    if not line.strip():
        continue
    try:
        data = json.loads(line)
    except json.JSONDecodeError:
        data = None
    if not isinstance(data, dict):
        print("not json object")
    else:
        print(*(check(data) or ["ok"]))` },
      judge: 'none',
    },
    {
      id: 'llm12-x-retry', title: '有上限的重試',
      statement: '模型依序交出幾份輸出。每一次都檢查必填的欄位，通過就停，次數用完就放棄。',
      inputFormat: '第一行是次數上限，接著是必填欄位的名稱，用空白分開。之後每一行依序是模型的一份輸出：停止的原因（`end`、`limit` 或 `refusal`），一個空白，然後是文字。份數一定足夠。',
      outputFormat: '每一次印一行：`try`、第幾次、結果。結果是 `ok`、`cut`（停在上限）、`refused`、`not json`，或 `missing` 加上缺少的欄位。`cut` 優先於其他檢查。最後一行印 `saved`，或 `human`（交給人處理）。',
      constraints: ['`refused` 之後不再重試', '輸出一定是物件或不是 JSON', '通過之後，後面的輸出不再讀'],
      samples: [
        { kind: 'normal', input: '3 title copies\nend Sure, here it is\nend {"title": "Lighthouse"}\nend {"title": "Lighthouse", "copies": 2}\n', output: 'try 1 not json\ntry 2 missing copies\ntry 3 ok\nsaved\n', note: '第三次通過' },
      ],
      tests: [
        { kind: 'normal', input: '3 title\nend {"title": "A"}\nend {"title": "B"}\nend {"title": "C"}\n', output: 'try 1 ok\nsaved\n', note: '第一次就通過，不再呼叫' },
        { kind: 'edge', input: '2 a b c\nend {"b": 1}\nend {"a": 1, "b": 1}\nend {"a": 1, "b": 1, "c": 1}\n', output: 'try 1 missing a c\ntry 2 missing c\nhuman\n', note: '第三份合格，但是次數已經用完' },
        { kind: 'edge', input: '3 a\nlimit {"a": 1}\nend {"a": 1}\nend {"a": 1}\n', output: 'try 1 cut\ntry 2 ok\nsaved\n', note: '停在上限的輸出，就算剛好讀得進來也不能相信' },
        { kind: 'error', input: '3 a\nrefusal I cannot help with that\nend {"a": 1}\nend {"a": 1}\n', output: 'try 1 refused\nhuman\n', note: '拒絕就交給人處理，不再重試' },
      ],
      hints: ['用 `line.split(" ", 1)` 把停止的原因和文字分開。', '`for ... else` 的 `else` 在沒有 `break` 時才會執行，也可以用一個變數記住有沒有通過。'],
      solution: { Python: code`import json

first = input().split()
limit, required = int(first[0]), first[1:]
saved = False
for turn in range(1, limit + 1):
    reason, text = input().split(" ", 1)
    if reason == "limit":
        print("try", turn, "cut")
        continue
    if reason == "refusal":
        print("try", turn, "refused")
        break
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        print("try", turn, "not json")
        continue
    missing = [name for name in required if name not in data]
    if missing:
        print("try", turn, "missing", *missing)
        continue
    print("try", turn, "ok")
    saved = True
    break
print("saved" if saved else "human")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm12-q-three', prompt: '輸出是 `{"copies": 1}`，規格要求 `copies` 是 1 到 5 的整數，讀者寫的是「想買三本」。這份輸出怎麼了？',
      options: ['不是合法的 JSON', '不符合規格', '符合規格，但是內容錯了', '完全正確'],
      answer: 2, explanation: '1 是合格的整數，規格檢查不出它和原文不同。內容要另外核對。',
    },
    {
      id: 'llm12-q-required', prompt: '規格的 `properties` 寫了 `author`，`required` 沒有列它。輸出少了 `author`，檢查的結果是什麼？',
      options: ['通過，因為沒有列在 `required` 的欄位可以不出現', '不通過，因為 `properties` 的欄位都是必填', '通過，而且會自動補上空字串', '不是合法的 JSON'],
      answer: 0, explanation: '`properties` 只說「如果有這個欄位，它要長什麼樣子」。必填要另外列進 `required`。',
    },
    {
      id: 'llm12-q-mode', prompt: '服務提供「JSON 模式」，說明只寫著「保證輸出是 JSON」。打開之後，可以省略哪一件事？',
      options: ['檢查必填的欄位', '核對內容', '看停止的原因', '以上都不能省略'],
      answer: 3, explanation: '它只保證格式是 JSON，沒有保證欄位。而且輸出被切斷時，連 JSON 都可能不完整。',
    },
    {
      id: 'llm12-q-enum', prompt: '希望模型把急迫程度分成三種，程式之後要依它排序。規格怎麼寫最好？',
      options: ['`type` 是 `string`，說明寫「請填急迫程度」', '`enum` 列出「急」「一般」「不急」', '不寫在規格裡，收到後再用關鍵字判斷', '`type` 是 `integer`，不加說明'],
      answer: 1, explanation: '列出選項，模型和程式才會用同樣的詞。只說是文字，就可能收到「很急」「有點趕」。',
    },
    {
      id: 'llm12-q-retry', prompt: '第一次的輸出缺少 `copies`。第二次的請求怎麼寫，最有機會改好？',
      options: ['原封不動再送一次', '只說「你錯了，再試一次」', '附上剛才的輸出，並寫明「缺少 copies 這個欄位」', '把規格拿掉，讓模型自由發揮'],
      answer: 2, explanation: '模型看不到你的檢查結果。把輸出和具體的問題一起送回去，它才知道要改哪裡。',
    },
    {
      id: 'llm12-q-cut', prompt: '輸出總是停在 `{"title": "海邊的`，停止的原因是達到上限。應該先做什麼？',
      options: ['把輸出的上限調高，再重試', '自己補上 `"}` 讓它讀得進來', '用同樣的設定重試十次', '改用溫度 0'],
      answer: 0, explanation: '同樣的上限會在差不多的地方切斷。自己補上結尾雖然讀得進來，書名和其他欄位卻不完整。',
    },
    {
      id: 'llm12-q-constrain', prompt: '受限解碼在每一步做了什麼？',
      options: ['請模型重寫，直到格式正確', '輸出完成後刪掉不合格的欄位', '檢查內容是不是事實', '排除會讓格式不合格的 token，再從剩下的裡面選'],
      answer: 3, explanation: '它在選 token 之前就把不合格的排除，所以寫完一定符合格式。它不知道哪個答案才是對的。',
    },
    {
      id: 'llm12-q-missing', prompt: '讀者的建議沒有提到出版年份，規格卻要求 `year` 一定要是整數。受限解碼最可能得到什麼？',
      options: ['程式當掉', '一個編出來的年份', '空白的欄位', '自動從網路查到的年份'],
      answer: 1, explanation: '格式逼它一定要寫一個整數，它就會寫。原文可能沒有的資料，規格要允許「沒有」，例如 `null`。',
    },
  ],
  llm: {
    structured: [
      {
        view: 'schema', id: 'llm12-s-request', title: '五份輸出，停在哪一關？',
        description: '一段讀者的建議，五份不同的輸出。先自己判斷，再看結果。選「第 2 份」，它是 JSON 模式的輸出。把必填改成「都不必填」，沒有的欄位改成「可以」，看哪些問題不見了。',
        source: '讀者的建議：想請圖書館買《海邊的燈塔》，作者是林小雨，2024 年出版。我們讀書會要一起讀，最好買兩本，不急。',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: '書名，不含書名號' }, author: { type: 'string', description: '作者' }, year: { type: 'integer', description: '出版年份', minimum: 1900, maximum: 2026 },
            copies: { type: 'integer', description: '想買幾本', minimum: 1, maximum: 5 }, urgency: { type: 'string', description: '急迫程度', enum: ['急', '一般', '不急'] },
          },
          required: ['title', 'author', 'year', 'copies', 'urgency'], additionalProperties: false,
        },
        expected: { title: '海邊的燈塔', author: '林小雨', year: 2024, copies: 2, urgency: '不急' },
        outputs: [
          { id: 'polite', label: '第 1 份', way: 'prompt', text: '好的，這是整理好的資料：\n{"title": "海邊的燈塔", "author": "林小雨", "year": 2024, "copies": 2, "urgency": "不急"}', note: '資料都對，但是前面多了一句話，程式從第一個字就讀不進來。' },
          { id: 'loose', label: '第 2 份', way: 'json', text: '{"title": "海邊的燈塔", "author": "林小雨", "year": "2024", "count": 2, "urgency": "不趕"}', note: '是 JSON，欄位卻照自己的意思寫。JSON 模式不管規格。' },
          { id: 'wrong', label: '第 3 份', way: 'constrained', text: '{"title": "海邊的燈塔", "author": "林小雨", "year": 2024, "copies": 1, "urgency": "不急"}', note: '格式完全合格，本數卻和讀者寫的不同。檢查格式的程式看不出來。' },
          { id: 'cut', label: '第 4 份', way: 'constrained', text: '{"title": "海邊的燈塔", "author": "林小雨", "year": 2024, "cop', note: '寫到一半就達到輸出的上限。受限解碼也救不了被切斷的輸出，要先看停止的原因。', broken: 'limit' },
          { id: 'right', label: '第 5 份', way: 'constrained', text: '{"title": "海邊的燈塔", "author": "林小雨", "year": 2024, "copies": 2, "urgency": "不急"}', note: '三個問題都通過，可以交給程式使用。' },
        ],
        output: 'polite',
      },
      {
        view: 'constrain', id: 'llm12-f-urgency', title: '一步一步選，哪些不能選？',
        description: '先在「打開」的情況下選到最後，看每一步排除了哪些 token。再關掉限制，選機率最高的，看會發生什麼事。',
        prompt: '讀者說：「這本書我下週的報告要用。」請回答急迫程度，只輸出 JSON。',
        schema: { type: 'object', properties: { urgency: { type: 'string', enum: ['急', '一般', '不急'] } }, required: ['urgency'], additionalProperties: false },
        start: 'open',
        states: {
          open: { chances: [{ token: '好的，', p: 0.55 }, { token: '{"urgency": "', p: 0.35 }, { token: '這本書', p: 0.1 }], next: { '{"urgency": "': 'value' } },
          value: { chances: [{ token: '很急', p: 0.5 }, { token: '急', p: 0.3 }, { token: '一般', p: 0.15 }, { token: '不急', p: 0.05 }], next: { 急: 'close', 一般: 'close', 不急: 'close' } },
          close: { chances: [{ token: '"}', p: 0.8 }, { token: '"，因為', p: 0.2 }], next: { '"}': 'done' } },
        },
      },
    ],
    exercises: [
      {
        id: 'llm12-p-faults', kind: 'table', title: '練習：數出問題',
        statement: '用「五份輸出，停在哪一關？」的第 2 份。先自己對照規格，再核對。',
        blanks: [
          { id: 'all', label: '選「照規格檢查」和「不准」時，有幾個問題', query: { of: 'schema-faults', explorer: 'llm12-s-request', output: 'loose' }, answer: 4 },
          { id: 'missing', label: '缺少哪個欄位（寫欄位名稱）', query: { of: 'schema-first', explorer: 'llm12-s-request', output: 'loose' }, answer: 'copies' },
          { id: 'open', label: '都不必填，也可以有多的欄位時，剩幾個問題', query: { of: 'schema-faults', explorer: 'llm12-s-request', output: 'loose', switches: { required: false, closed: false } }, answer: 2 },
        ],
        hints: ['欄位名稱要完全相同，`count` 不是 `copies`。', '改成「都不必填」和「可以」之後，有出現的欄位仍然要檢查型別和選項。'],
        explanation: '缺少 `copies`、多了 `count`、`year` 是文字、`urgency` 不在選項裡，共 4 個。改成「都不必填」和「可以」，前兩個就不算了。',
        mistakes: [
          { answer: { all: '3', missing: 'copies', open: '2' }, why: '`count` 換了名字，會同時造成兩個問題：少了 `copies`，也多了 `count`。' },
          { answer: { all: '4', missing: 'count', open: '2' }, why: '`count` 是多出來的。規格要的是 `copies`。' },
          { answer: { all: '4', missing: 'copies', open: '0' }, why: '這兩個設定只管欄位要不要出現。`year` 的型別和 `urgency` 的選項還是不對。' },
        ],
      },
      {
        id: 'llm12-p-limits', kind: 'table', title: '練習：格式管到哪裡',
        statement: '第一格用「五份輸出，停在哪一關？」，後兩格用「一步一步選，哪些不能選？」，先選 `{"urgency": "`，再看下一步。機率寫成小數。',
        blanks: [
          { id: 'wrong', label: '第 3 份輸出哪個欄位和原文不同（寫欄位名稱）', query: { of: 'schema-wrong', explorer: 'llm12-s-request', output: 'wrong' }, answer: 'copies' },
          { id: 'left', label: '這一步還能選哪些（用 | 分開）', query: { of: 'format-allowed', explorer: 'llm12-f-urgency', tokens: ['{"urgency": "'] }, answer: '急 | 一般 | 不急' },
          { id: 'share', label: '限制之後，選「急」的機率', query: { of: 'format-share', explorer: 'llm12-f-urgency', tokens: ['{"urgency": "'], token: '急' }, answer: 0.6, tolerance: 0.005 },
        ],
        hints: ['讀者想買幾本？', '排除「很急」之後，剩下的機率合計是 0.3 + 0.15 + 0.05。'],
        explanation: '讀者要兩本，第 3 份寫 1。「很急」不在選項裡，剩下三個合計 0.5，所以「急」是 0.3 ÷ 0.5 = 0.6。',
        mistakes: [
          { answer: { wrong: 'copies', left: '急 | 一般 | 不急', share: '0.3' }, why: '這是原本的機率。排除一個候選之後，剩下的要重新分配到合計 1。' },
          { answer: { wrong: 'copies', left: '很急 | 急 | 一般 | 不急', share: '0.6' }, why: '「很急」機率最高，但是規格的選項裡沒有它。' },
        ],
      },
    ],
  },
};
