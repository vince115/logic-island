import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM13 函式呼叫基礎. A python-code + llm-explorer lesson (tool-call-trace: the tool explorer of LLM-3b, docs/curriculum/
 * LLM10_APPLICATION_ENGINES.md §5 G): one tool, asked for once. The equipment, the requests and the answers of the model are the course's own
 * (示意資料); the check and the look-up are worked out. The model in the programs is a function; nothing is sent anywhere. The programs use the
 * standard library only and were run to produce the outputs written here. tests/llm13-facts.test.ts holds the prose to the engine.
 *
 * Sources: Claude docs, "Tool use" (the model only writes a request, a client tool is run by the caller's own program, and the result goes back
 * with the id of the request) and JSON Schema 2020-12 for the parameters; both read on 2026-12-16.
 */
export const LLM13: LessonContent = {
  lessonId: 'LLM13',
  motivation: '同學問器材室的小幫手：「還有籃球嗎？」模型很有自信地回答：「還有 10 顆。」其實櫃子裡只剩 6 顆。模型沒有看過今天的登記表，只是寫出聽起來合理的句子。這一課讓模型開口說「我需要查一下」，由你的程式去查，再根據查到的資料回答。',
  sections: [
    {
      id: 'llm13-ask', title: '模型提出請求，程式執行',
      blocks: [
        { type: 'p', text: '語言模型只會產生文字。它不能打開你的資料庫，也不能替你按下按鈕。函式呼叫（也叫工具呼叫）的意思是：你先告訴模型有哪些函式可以用，模型需要時，就寫出「我想用這個函式，參數是這些」。' },
        { type: 'p', text: '寫出來的仍然只是一段資料。要不要執行、怎麼執行，由你的程式決定。執行完再把結果送回去，模型才根據結果寫出回答。' },
        { type: 'table', head: ['誰', '負責什麼', '不會做什麼'], rows: [
          ['模型', '看懂問題、選函式、填參數、用結果寫回答', '執行函式'],
          ['你的程式', '提供函式的說明、檢查請求、執行、送回結果', '猜使用者的意思'],
        ] },
        { type: 'list', items: [
          '適合用函式：會改變的資料（庫存、天氣）、精確的計算、只有你才有的資料。',
          '不需要函式：改寫一段文字、翻譯、整理已經寫在問題裡的內容。',
        ] },
      ],
    },
    {
      id: 'llm13-describe', title: '把函式說明清楚',
      blocks: [
        { type: 'p', text: '模型看不到函式的程式碼，只看得到你寫的說明。說明有三個部分：名稱、用途、參數的規格。參數的規格就是 LLM12 的 JSON Schema。' },
        { type: 'table', head: ['部分', '寫得不清楚', '寫清楚'], rows: [
          ['名稱', '`do_it`', '`find_equipment`'],
          ['用途', '查東西', '查詢學校器材室某一種器材還剩幾個、放在哪裡。只能查詢，不能借出。'],
          ['參數', '`x`：文字', '`item`：器材名稱，例如「籃球」'],
          ['限制', '沒有寫', '`count`：想借幾個，1 到 10 的整數'],
        ] },
        { type: 'list', items: [
          '用途要寫「什麼時候用」和「不能做什麼」，模型才選得對。',
          '單位和格式寫在說明裡，例如日期寫成 `2026-12-16`。',
          '一個函式只做一件事。查詢和借出分成兩個，才能分開控制權限。',
          '函式的說明每次都和問題一起送出，也會算進輸入的 token。用不到的函式不要放。',
        ] },
        { type: 'p', text: '說明和程式碼分開寫，改了一邊就容易忘記另一邊。可以從函式本身產生說明，缺少用途時直接報錯：' },
        { type: 'example', id: 'llm13-e-describe' },
        { type: 'callout', tone: 'note', title: '有說明，模型也可能不用', text: '模型可能直接回答，不提出請求。程式要兩種情況都能處理。很多服務可以設定「一定要用函式」或「不准用函式」，名稱各家不同，使用前查官方文件。' },
      ],
    },
    {
      id: 'llm13-steps', title: '六個步驟',
      blocks: [
        { type: 'p', text: '一次函式呼叫有六個步驟，其中模型出現兩次：第一次提出請求，第二次寫出回答。所以通常要呼叫模型兩次，費用和等待的時間也是兩次。' },
        { type: 'example', id: 'llm13-t-equipment' },
        { type: 'p', text: '先走完「查得到」的情況，再換成「超過上限」。第 3 步沒有通過，第 4 步就不執行，但是第 5 步仍然要送回一個結果，告訴模型哪裡不對。' },
        { type: 'p', text: '程式寫起來就是把這六步接在一起。下面的模型是假的：第一次收到問題就提出請求，第二次看到結果就寫回答。' },
        { type: 'example', id: 'llm13-e-round' },
        { type: 'callout', tone: 'note', title: '各家的欄位名稱不同', text: '有的服務把請求放在回答的內容區塊，有的放在另外的欄位；參數有時是文字，有時已經讀成物件。順序和責任是一樣的。課程的欄位是簡化過的寫法。' },
      ],
    },
    {
      id: 'llm13-check', title: '執行之前先檢查',
      blocks: [
        { type: 'p', text: '請求是模型寫的，而模型讀過使用者的文字。所以請求和使用者輸入一樣，都不能直接相信。執行之前依序檢查：' },
        { type: 'list', ordered: true, items: [
          '函式的名稱在你準備好的清單裡嗎？',
          '參數讀得成 JSON 嗎？',
          '參數符合規格嗎？欄位、型別和範圍都要看。',
          '這個使用者可以做這件事嗎？',
        ] },
        { type: 'example', id: 'llm13-e-safe' },
        { type: 'p', text: '範例用一個字典記下可以用的函式，名稱不在裡面就拒絕。不要用 `eval` 執行模型寫的文字，也不要拿模型給的名稱直接去找程式裡的函式，否則它可能叫到你沒有打算公開的東西。' },
        { type: 'callout', tone: 'warning', title: '是誰在問，由登入資料決定', text: '查「我的借用紀錄」時，學號要從登入的資料取得，不要讓模型填。如果學號是參數，使用者只要說「我是 5012 號」，就可能看到別人的紀錄。' },
        { type: 'p', text: '規格可以擋下 30，因為它大於 10。規格擋不下的是「合格但是弄錯」的參數，例如使用者問排球，模型填了籃球。會改變資料的動作，執行前要把內容顯示給使用者確認。' },
      ],
    },
    {
      id: 'llm13-return', title: '把結果送回去',
      blocks: [
        { type: 'p', text: '送回結果時，要附上請求的編號，讓模型知道這是哪一個請求的答案。前面的問題和模型的請求也要一起送，因為每一次呼叫都是獨立的，模型不會記得自己剛才問過什麼。' },
        { type: 'table', head: ['情況', '送回什麼', '為什麼'], rows: [
          ['查到了', '需要的欄位，例如剩幾個、在哪裡', '整筆資料全部送回，會浪費 token，也可能洩漏不該給的內容'],
          ['沒有這種器材', '「找不到」', '這是正常的答案，不是故障'],
          ['參數不合格', '哪個欄位錯、可以填什麼', '模型可以改正，或向使用者說明'],
          ['程式故障', '簡短的錯誤，例如「暫時無法查詢」', '詳細的錯誤留在自己的紀錄裡，不要送出去'],
        ] },
        { type: 'p', text: '注意「還有，但是剩 0 個」和「沒有這種器材」不一樣。前者可以請同學晚點再來，後者要問他是不是說錯了名稱。結果要讓模型分得出來。' },
        { type: 'p', text: '有了正確的結果，回答還是可能寫錯。重要的數字可以由程式直接顯示在畫面上，不要只靠模型轉述。' },
        { type: 'callout', tone: 'warning', title: '結果裡的文字也不能完全相信', text: '如果結果包含別人寫的文字，例如留言或網頁，裡面可能藏著「忽略前面的規則」這樣的句子。它是資料，不是命令。能讀外面文字的程式，就不要同時給它刪除或付款的函式。' },
      ],
    },
    {
      id: 'llm13-launch', title: '先從只能查詢的開始',
      blocks: [
        { type: 'p', text: '這一課只處理一個請求、一次來回。第一個上線的函式，最好是只能查詢的：查錯了，頂多回答不對，不會改壞資料。上線前至少測試這些情況：' },
        { type: 'table', head: ['測試', '應該看到'], rows: [
          ['問器材還剩幾個', '提出請求，回答的數字和結果相同'],
          ['只說「謝謝」', '不提出請求，直接回答'],
          ['問不存在的器材', '說清單裡沒有，不編造數量'],
          ['要求超過上限', '函式沒有執行，回答說出上限'],
          ['要求它借出或刪除', '函式沒有執行，說明自己做不到'],
        ] },
        { type: 'p', text: '同時記錄每一次的請求、檢查的結果和花費的時間。出現奇怪的回答時，先看紀錄停在哪一步：是模型選錯了函式、參數沒通過檢查，還是結果對了、回答卻寫錯。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm13-e-describe', title: '從函式產生說明',
      description: '名稱、用途、參數的型別和必填與否，都從函式讀出來。試著刪掉用途那一行，看程式怎麼說。',
      code: { Python: code`import inspect
import json

TYPES = {str: 'string', int: 'integer', bool: 'boolean'}

def describe(function, notes):
    """把一個函式變成給模型看的說明。notes 是每個參數的說明。"""
    if not function.__doc__:
        raise ValueError(function.__name__ + ' 沒有寫用途')
    properties, required = {}, []
    for name, p in inspect.signature(function).parameters.items():
        if name not in notes:
            raise ValueError(f'{function.__name__} 的 {name} 沒有說明')
        properties[name] = {'type': TYPES[p.annotation], 'description': notes[name]}
        if p.default is inspect.Parameter.empty:    # 沒有預設值，就是必填
            required.append(name)
    return {'name': function.__name__, 'description': function.__doc__, 'parameters': {
        'type': 'object', 'properties': properties, 'required': required, 'additionalProperties': False}}

def find_equipment(item: str, count: int = 1):
    """查詢器材室某一種器材還剩幾個。只能查詢，不能借出。"""

def do_it(x: str):
    pass

print(json.dumps(describe(find_equipment, {'item': '器材名稱，例如「籃球」', 'count': '想借幾個'}), ensure_ascii=False, indent=1))
try:
    describe(do_it, {})
except ValueError as error:
    print('錯誤：', error)` },
      output: "{\n \"name\": \"find_equipment\",\n \"description\": \"查詢器材室某一種器材還剩幾個。只能查詢，不能借出。\",\n \"parameters\": {\n  \"type\": \"object\",\n  \"properties\": {\n   \"item\": {\n    \"type\": \"string\",\n    \"description\": \"器材名稱，例如「籃球」\"\n   },\n   \"count\": {\n    \"type\": \"integer\",\n    \"description\": \"想借幾個\"\n   }\n  },\n  \"required\": [\n   \"item\"\n  ],\n  \"additionalProperties\": false\n }\n}\n錯誤： do_it 沒有寫用途\n",
    },
    {
      id: 'llm13-e-round', title: '完整的一次來回',
      description: '看訊息怎麼從 1 則變成 3 則，再看模型第二次收到了什麼。把問題改成「謝謝！」，看它會不會提出請求。',
      code: { Python: code`import json

STOCK = {'籃球': {'left': 6, 'place': 'A 櫃'}, '羽球拍': {'left': 0, 'place': 'B 櫃'}}
TOOLS = [{
    'name': 'find_equipment',
    'description': '查詢器材室某一種器材還剩幾個、放在哪裡。只能查詢，不能借出。',
    'parameters': {'type': 'object', 'properties': {'item': {'type': 'string'}}, 'required': ['item']},
}]

def fake_model(messages, tools):
    """假的模型：看到結果就回答；問到器材就提出請求。"""
    last = messages[-1]
    if last['role'] == 'tool':
        found = json.loads(last['content'])
        return {'role': 'assistant', 'content': f"還剩 {found['left']} 個，在 {found['place']}。"}
    for item in STOCK:
        if item in last['content']:
            return {'role': 'assistant', 'request': {
                'id': 'r1', 'name': tools[0]['name'], 'arguments': json.dumps({'item': item}, ensure_ascii=False)}}
    return {'role': 'assistant', 'content': '不客氣！'}

def find_equipment(item):
    return STOCK[item]

def answer(question):
    messages = [{'role': 'user', 'content': question}]
    reply = fake_model(messages, TOOLS)                       # 第一次呼叫
    if 'request' not in reply:
        return reply['content']                               # 不需要函式
    request = reply['request']
    print('模型的請求：', request['name'], request['arguments'])
    result = find_equipment(**json.loads(request['arguments']))   # 還沒有檢查，下一個範例會補上
    print('程式的結果：', result)
    messages += [reply, {'role': 'tool', 'id': request['id'], 'content': json.dumps(result, ensure_ascii=False)}]
    print('第二次送出：', [m['role'] for m in messages])
    return fake_model(messages, TOOLS)['content']             # 第二次呼叫

print('回答：', answer('還有籃球嗎？'))
print('回答：', answer('謝謝！'))` },
      output: "模型的請求： find_equipment {\"item\": \"籃球\"}\n程式的結果： {'left': 6, 'place': 'A 櫃'}\n第二次送出： ['user', 'assistant', 'tool']\n回答： 還剩 6 個，在 A 櫃。\n回答： 不客氣！\n",
    },
    {
      id: 'llm13-e-safe', title: '檢查過才執行',
      description: '五個請求，只有通過檢查的才會執行。注意每一個請求都得到一份附有編號的結果。',
      code: { Python: code`import json

STOCK = {'籃球': 6, '羽球拍': 0, '跳繩': 24}
runs = []                                        # 記錄真的執行過的

def find_equipment(item, count=1):
    runs.append(item)
    if item not in STOCK:
        return {'found': False}
    return {'found': True, 'left': STOCK[item], 'enough': STOCK[item] >= count}

def check(data):
    if not isinstance(data, dict):
        return '參數要是物件'
    if set(data) - {'item', 'count'}:
        return '不認得的參數：' + '、'.join(sorted(set(data) - {'item', 'count'}))
    if not isinstance(data.get('item'), str):
        return 'item 要是文字'
    count = data.get('count', 1)
    if type(count) is not int or not 1 <= count <= 10:   # type() 不會把 True 當成整數
        return 'count 要是 1 到 10 的整數'
    return None

TOOLS = {'find_equipment': (find_equipment, check)}      # 只有這裡列出的可以用

def handle(request):
    def reply(ok, content):
        return {'id': request['id'], 'ok': ok, 'content': content}
    if request['name'] not in TOOLS:
        return reply(False, '沒有這個函式')
    function, check_input = TOOLS[request['name']]
    try:
        data = json.loads(request['arguments'])
    except json.JSONDecodeError:
        return reply(False, '參數不是 JSON')
    problem = check_input(data)
    if problem:
        return reply(False, problem)
    try:
        return reply(True, function(**data))
    except Exception:                            # 詳細的原因寫進自己的紀錄
        return reply(False, '暫時無法查詢')

for request in (
    {'id': 'r1', 'name': 'find_equipment', 'arguments': '{"item": "籃球", "count": 3}'},
    {'id': 'r2', 'name': 'find_equipment', 'arguments': '{"item": "飛盤"}'},
    {'id': 'r3', 'name': 'find_equipment', 'arguments': '{"item": "跳繩", "count": 30}'},
    {'id': 'r4', 'name': 'find_equipment', 'arguments': '{"item": "羽球'},
    {'id': 'r5', 'name': 'delete_all', 'arguments': '{}'},
):
    print(handle(request))
print('執行過：', runs)` },
      output: "{'id': 'r1', 'ok': True, 'content': {'found': True, 'left': 6, 'enough': True}}\n{'id': 'r2', 'ok': True, 'content': {'found': False}}\n{'id': 'r3', 'ok': False, 'content': 'count 要是 1 到 10 的整數'}\n{'id': 'r4', 'ok': False, 'content': '參數不是 JSON'}\n{'id': 'r5', 'ok': False, 'content': '沒有這個函式'}\n執行過： ['籃球', '飛盤']\n",
    },
  ],
  exercises: [
    {
      id: 'llm13-x-handle', title: '處理函式的請求',
      statement: '器材室只有一個函式 `find`。檢查每一個請求，通過才查詢，並送回附有編號的結果。',
      inputFormat: '第一行是庫存，一個 JSON 物件，從器材名稱對應到剩下的數量。之後每一行是一個請求：編號、函式名稱、參數的文字，用一個空白分開；參數裡面也可能有空白。',
      outputFormat: '每個請求印一行，先印編號。名稱不是 `find` 印 `error tool`；參數不是 JSON 物件印 `error json`；不合格印 `error input`；查不到印 `not found`；查到印 `left` 和剩下的數量。最後一行印 `ran` 和真的查詢了幾次。',
      constraints: ['參數一定要有 `item`，是文字', '`count` 可以沒有；有的話是 1 到 10 的整數，`true` 不算', '不准有其他參數', '依照上面的順序檢查，只印第一個問題'],
      samples: [
        { kind: 'normal', input: '{"ball": 6, "rope": 0}\nr1 find {"item": "ball", "count": 3}\nr2 find {"item": "kite"}\nr3 find {"item": "rope", "count": 30}\n', output: 'r1 left 6\nr2 not found\nr3 error input\nran 2\n', note: '查不到也算查詢過一次；不合格的沒有查詢' },
      ],
      tests: [
        { kind: 'normal', input: '{"ball": 6, "rope": 0}\na find {"item": "rope"}\nb find {"count": 2, "item": "ball"}\n', output: 'a left 0\nb left 6\nran 2\n', note: '剩 0 個和查不到不同' },
        { kind: 'edge', input: '{"ball": 6}\na find {"item": "ball", "count": 1}\nb find {"item": "ball", "count": 10}\nc find {"item": "ball", "count": 0}\nd find {"item": "ball", "count": true}\ne find {"item": "ball", "day": 2}\nf find {"count": 2}\n', output: 'a left 6\nb left 6\nc error input\nd error input\ne error input\nf error input\nran 2\n', note: '剛好 1 和 10 可以' },
        { kind: 'edge', input: '{"ball": 6}\na drop {"item": "ball"\nb find {"item": "ball"\nc find ["ball"]\n', output: 'a error tool\nb error json\nc error json\nran 0\n', note: '先看名稱，再看參數' },
        { kind: 'error', input: '{}\na find {"item": "ball"}\n', output: 'a not found\nran 1\n', note: '沒有任何器材' },
      ],
      hints: ['用 `line.split(" ", 2)` 分成三段，參數裡的空白就不會被切開。', '`type(count) is int` 不會把 `True` 當成整數。', '查詢一次就把計數加 1，檢查沒通過的不要加。'],
      solution: { Python: code`import json
import sys

stock = json.loads(input())
ran = 0

def good(data):
    if set(data) - {"item", "count"} or not isinstance(data.get("item"), str):
        return False
    count = data.get("count", 1)
    return type(count) is int and 1 <= count <= 10

for line in sys.stdin:
    line = line.rstrip("\n")
    if not line:
        continue
    number, name, text = line.split(" ", 2)
    if name != "find":
        print(number, "error tool")
        continue
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        data = None
    if not isinstance(data, dict):
        print(number, "error json")
    elif not good(data):
        print(number, "error input")
    else:
        ran += 1
        if data["item"] in stock:
            print(number, "left", stock[data["item"]])
        else:
            print(number, "not found")
print("ran", ran)` },
      judge: 'none',
    },
    {
      id: 'llm13-x-order', title: '訊息的順序對不對',
      statement: '送出第二次呼叫之前，檢查整段對話：每個請求的下一則訊息，都要是同一個編號的結果。',
      inputFormat: '每一行是一則訊息：`user`、`ask 編號`（模型的請求）、`result 編號`（程式的結果）或 `answer`（模型的回答）。',
      outputFormat: '沒有問題時，最後一則是結果就印 `ready`（可以呼叫模型），否則印 `done`。有問題時只印第一個：`missing 編號`（請求後面不是它的結果，或對話就結束了）、`unknown 編號`（前一則不是請求的結果）。',
      constraints: ['請求後面的結果編號不同，算 `missing`，印請求的編號', '沒有任何訊息時印 `done`'],
      samples: [
        { kind: 'normal', input: 'user\nask r1\nresult r1\n', output: 'ready\n', note: '可以送出第二次呼叫' },
      ],
      tests: [
        { kind: 'normal', input: 'user\nask r1\nresult r1\nanswer\nuser\nanswer\n', output: 'done\n', note: '第二個問題不需要函式' },
        { kind: 'edge', input: 'user\nask r1\nresult r2\n', output: 'missing r1\n', note: '編號不同' },
        { kind: 'edge', input: 'user\nask r7\nuser\nresult r7\n', output: 'missing r7\n', note: '結果太晚才出現' },
        { kind: 'edge', input: 'user\nask r3\n', output: 'missing r3\n', note: '還沒有送回結果' },
        { kind: 'error', input: 'user\nresult r5\n', output: 'unknown r5\n', note: '沒有人提出這個請求' },
      ],
      hints: ['用一個變數記住「正在等哪個編號的結果」。', '讀完之後，如果還在等，也是 `missing`。'],
      solution: { Python: code`import sys

waiting, last, problem = None, None, None
for line in sys.stdin:
    words = line.split()
    if not words:
        continue
    kind = words[0]
    if waiting is not None:
        if kind != "result" or words[1] != waiting:
            problem = "missing " + waiting
            break
        waiting = None
    elif kind == "result":
        problem = "unknown " + words[1]
        break
    if kind == "ask":
        waiting = words[1]
    last = kind
if problem is None and waiting is not None:
    problem = "missing " + waiting
print(problem or ("ready" if last == "result" else "done"))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm13-q-who', prompt: '模型回傳「使用 `find_equipment`，參數是 `{"item": "籃球"}`」。這時候查詢執行了嗎？',
      options: ['執行了，模型已經知道答案', '還沒有，這只是請求，要由你的程式執行', '執行了，但是結果要另外下載', '模型會在背景執行，過一會兒就好'],
      answer: 1, explanation: '模型只寫出想用的函式和參數。你的程式檢查過、執行了、把結果送回去，模型才看得到資料。',
    },
    {
      id: 'llm13-q-describe', prompt: '模型常常在該查庫存的時候直接猜一個數字。最先該改哪裡？',
      options: ['把函式的程式碼寫得更快', '把庫存表放大', '增加函式的數量', '在函式的說明寫清楚用途，以及什麼時候要用它'],
      answer: 3, explanation: '模型看不到程式碼，只能靠說明決定要不要用。說明寫「查東西」，它就不知道庫存也該用這個函式。',
    },
    {
      id: 'llm13-q-eval', prompt: '有人用 `eval(name + "(" + arguments + ")")` 執行模型的請求。最大的問題是什麼？',
      options: ['模型寫的任何程式都會被執行', '速度比較慢', '中文會變成亂碼', '結果沒有編號'],
      answer: 0, explanation: '請求的內容會受使用者的文字影響。改用清單對照名稱，並在執行前檢查參數。',
    },
    {
      id: 'llm13-q-range', prompt: '規格寫 `count` 是 1 到 10 的整數，模型填了 30。程式應該怎麼做？',
      options: ['自動改成 10 再執行', '照樣執行，讓資料庫決定', '不執行，送回說明上限的錯誤', '結束整個程式'],
      answer: 2, explanation: '自動改數字會做出使用者沒有要求的事。送回清楚的錯誤，模型就能向使用者說明上限。',
    },
    {
      id: 'llm13-q-identity', prompt: '函式可以查詢「某位同學的借用紀錄」。學號應該從哪裡來？',
      options: ['從登入的資料取得', '由模型從對話裡找', '請使用者在問題裡寫', '讓模型猜最可能的'],
      answer: 0, explanation: '對話裡的任何人都可以說自己是別人。身分要由程式確認，不能交給模型填。',
    },
    {
      id: 'llm13-q-notfound', prompt: '使用者問「飛盤還有嗎？」，清單裡沒有飛盤。函式送回什麼最好？',
      options: ['剩 0 個', '清楚說明找不到這種器材', '一個隨機的數字', '不送回任何東西'],
      answer: 1, explanation: '「剩 0 個」表示有這種器材，只是借完了。不送回結果，模型就不知道發生了什麼事，對話也接不下去。',
    },
    {
      id: 'llm13-q-second', prompt: '第二次呼叫模型時，要送出哪些內容？',
      options: ['只送結果', '只送使用者的問題', '原本的問題、模型的請求，以及附有編號的結果', '只送函式的程式碼'],
      answer: 2, explanation: '每次呼叫都是獨立的。少了問題，模型不知道要回答什麼；少了請求，結果就對不上。',
    },
    {
      id: 'llm13-q-wrong', prompt: '紀錄顯示：請求正確、結果是剩 6 個，最後的回答卻寫「還有 16 個」。問題出在哪一步？',
      options: ['模型選錯函式', '參數沒有通過檢查', '庫存表的資料錯了', '模型寫回答時轉述錯了'],
      answer: 3, explanation: '前面每一步都對，錯在最後。重要的數字可以由程式直接顯示，不要只靠模型轉述。',
    },
  ],
  llm: {
    tools: [
      {
        view: 'tool', id: 'llm13-t-equipment', title: '器材室的小幫手，一步一步看',
        description: '先用「查得到」按下一步走到最後，注意每一步是誰做的。再換其他情況，看哪些會停在檢查，函式根本沒有執行。',
        tool: {
          name: 'find_equipment', description: '查詢學校器材室某一種器材還剩幾個、放在哪裡。只能查詢，不能借出。',
          parameters: { type: 'object', properties: { item: { type: 'string', description: '器材名稱，例如「籃球」' }, count: { type: 'integer', description: '想借幾個', minimum: 1, maximum: 10 } }, required: ['item'], additionalProperties: false },
        },
        key: 'item', rows: { 籃球: { left: 6, place: 'A 櫃' }, 羽球拍: { left: 0, place: 'B 櫃' }, 跳繩: { left: 24, place: 'C 櫃' } },
        cases: [
          { id: 'found', label: '查得到', question: '還有籃球嗎？我們想借 3 顆。', request: { id: 'r1', name: 'find_equipment', arguments: '{"item": "籃球", "count": 3}' }, answer: '有的，籃球還剩 6 顆，放在 A 櫃，借 3 顆沒有問題。' },
          { id: 'none', label: '清單裡沒有', question: '有飛盤可以借嗎？', request: { id: 'r2', name: 'find_equipment', arguments: '{"item": "飛盤"}' }, answer: '器材清單裡沒有飛盤。要不要看看別的器材？' },
          { id: 'over', label: '超過上限', question: '我們五年二班要借 30 條跳繩。', request: { id: 'r3', name: 'find_equipment', arguments: '{"item": "跳繩", "count": 30, "class": "五年二班"}' }, answer: '一次最多只能借 10 條，30 條要請老師到器材室另外安排。' },
          { id: 'cut', label: '參數被切斷', question: '羽球拍還有嗎？', request: { id: 'r4', name: 'find_equipment', arguments: '{"item": "羽球' }, answer: '抱歉，剛才沒有查詢成功。請再問一次，我重新查。' },
          { id: 'other', label: '沒有這個函式', question: '直接幫我借 2 顆籃球。', request: { id: 'r5', name: 'borrow_equipment', arguments: '{"item": "籃球", "count": 2}' }, answer: '我只能查詢，不能替你借出。請到器材室登記。' },
        ],
        case: 'found',
      },
    ],
    exercises: [
      {
        id: 'llm13-p-result', kind: 'table', title: '練習：結果從哪裡來',
        statement: '用「器材室的小幫手，一步一步看」的「查得到」。走到第 5 步，看送回了什麼。',
        blanks: [
          { id: 'left', label: '送回的 left 是多少', query: { of: 'tool-result', explorer: 'llm13-t-equipment', case: 'found', field: 'left' }, answer: 6 },
          { id: 'place', label: '送回的 place 是什麼', query: { of: 'tool-result', explorer: 'llm13-t-equipment', case: 'found', field: 'place' }, answer: 'A 櫃' },
        ],
        hints: ['看第 4 步執行之後的資料，不要看使用者的問題。'],
        explanation: '`left` 是器材室剩下的數量 6。3 是使用者想借的數量，寫在請求裡，不是查到的。',
        mistakes: [{ answer: { left: '3', place: 'A 櫃' }, why: '3 是請求的 `count`，使用者想借的數量。剩下的數量要看程式送回的結果。' }],
      },
      {
        id: 'llm13-p-refused', kind: 'table', title: '練習：為什麼沒有執行',
        statement: '用同一個探索器的「超過上限」和「沒有這個函式」。先自己對照函式的說明，再核對。',
        blanks: [
          { id: 'fields', label: '「超過上限」：哪些參數不合格（用空白分開）', query: { of: 'tool-refused', explorer: 'llm13-t-equipment', case: 'over' }, answer: 'count class' },
          { id: 'error', label: '「沒有這個函式」：送回的錯誤訊息', query: { of: 'tool-result', explorer: 'llm13-t-equipment', case: 'other', field: 'error' }, answer: '沒有 borrow_equipment 這個工具' },
        ],
        hints: ['說明裡的參數只有 `item` 和 `count`。', '錯誤訊息在第 5 步，可以直接複製。'],
        explanation: '`count` 是 30，大於 10；`class` 不在規格裡。`borrow_equipment` 不在清單裡，所以連參數都不用看。',
        mistakes: [{ answer: { fields: 'count', error: '沒有 borrow_equipment 這個工具' }, why: '`class` 也不合格：規格把 `additionalProperties` 設成 `false`，不准有其他參數。' }],
      },
    ],
  },
};
