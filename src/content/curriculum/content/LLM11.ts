import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM11 上下文與對話管理. A python-code + llm-explorer lesson (token-explorer: the context explorer of LLM-3a, docs/curriculum/
 * LLM10_APPLICATION_ENGINES.md §5 E). The conversation, its summaries, the sizes and the multiples of the cache are the course's own
 * (示意資料), and a character is one token. The model in the programs is a function; nothing is sent anywhere. The programs use the standard
 * library only and were run to produce the outputs written here. tests/llm11-facts.test.ts holds the prose to the engine.
 *
 * Sources: Liu et al. 2023 (arXiv 2307.03172: the models of that study used what stood in the middle of a long input less well than what stood
 * at its beginning or end), Claude docs and OpenAI docs, "Prompt caching" (only an identical beginning is read from the cache; what is written
 * and read is priced apart, and the shortest length and the time it is kept differ by service and model); all read on 2026-12-16.
 */
export const LLM11: LessonContent = {
  lessonId: 'LLM11',
  motivation: '圖書館的活動助理陪老師規劃讀書會，聊到第八輪，老師問：「點心要避開什麼？」助理推薦了花生糖。可是老師第一句話就說過，有位同學對花生過敏。模型沒有壞掉，是程式為了省空間，把第一輪刪掉了。這一課讓你決定每次要送哪些內容：放得下、費用算得出來，而且重要的事不會不見。',
  sections: [
    {
      id: 'llm11-state', title: '對話是你的程式在記',
      blocks: [
        { type: 'p', text: '呼叫語言模型時，每一次都是獨立的。模型不會記得上一次聊過什麼，它看得到的只有這次送去的 `messages`。聊天能夠接續，是因為你的程式把前面的對話存起來，每次再全部送一遍。' },
        { type: 'p', text: '所以每一輪要做四件事：把新問題加到最後、送出、收到回答、把回答也存起來。少了最後一步，下一輪的模型就不知道自己說過什麼。' },
        { type: 'example', id: 'llm11-e-memory' },
        { type: 'list', items: [
          '呼叫成功之後才存。如果先存了問題，呼叫卻失敗，重試時問題就會出現兩次。',
          '每個使用者、每段對話都要分開存。共用同一個清單，就會把別人說的話送出去。',
          '有些服務可以替你保存對話，你只要送一個編號。送進模型的內容還是一樣多，下面的計算仍然適用。',
        ] },
      ],
    },
    {
      id: 'llm11-budget', title: 'token 預算',
      blocks: [
        { type: 'p', text: '模型一次能處理的 token 有上限，輸入和輸出要一起算，這叫上下文長度。所以要先替回答留位置，剩下的才能放輸入：' },
        { type: 'table', head: ['項目', '例子', '會不會變多'], rows: [
          ['上下文的上限', '200', '固定，由模型決定'],
          ['留給回答', '40', '固定，由你決定'],
          ['規則（system）', '17', '固定'],
          ['這次的問題', '22', '每次不同'],
          ['歷史最多能用', '200 − 40 − 17 − 22 = 121', '歷史一直變長，這個空間不會'],
        ] },
        { type: 'p', text: '為了方便數，這一課把一個字當成一個 token，上限也設得很小。真正的模型要用它的斷詞器來數，或看回應裡的用量；上限通常大得多，但是算法一樣。' },
        { type: 'p', text: '下面的對話有 8 輪。先選「全部重送」，一輪一輪往前，看用量怎麼增加：' },
        { type: 'example', id: 'llm11-c-party' },
        { type: 'p', text: '上限 200 時，前 4 輪都放得下。第 5 輪要送 167 個，超過可以送的 160 個，呼叫就會失敗。' },
        { type: 'p', text: '把上限改成 400，8 輪都放得下，但是費用也要注意。整段對話從頭到尾只有 294 個字，8 次呼叫卻一共送出 1,227 個輸入 token，大約是 4 倍。因為第一輪的內容，後面每一次都要再送一遍。' },
        { type: 'callout', tone: 'warning', title: '「上限很大，全部送就好」', text: '放得下不代表適合。送得越多，費用越高，等待也越久。研究也發現，當時測試的模型比較會用開頭和結尾的資訊，放在很長的內容中間時，表現會變差。' },
      ],
    },
    {
      id: 'llm11-strategies', title: '放不下時，丟掉什麼',
      blocks: [
        { type: 'p', text: '放不下就一定要丟掉一些東西。常見的做法有三種，差別在丟掉的是什麼：' },
        { type: 'list', items: [
          '截斷：從最舊的開始丟，留下放得下的最近幾輪。',
          '摘要：把舊的幾輪換成一小段重點，最近的保留原文。',
          '檢索：最近的保留原文，再從舊的裡面找出和這次問題有關的。',
        ] },
        { type: 'p', text: '回到上面的探索器，把上限設成 200，走到第 8 輪。老師問了兩件事：鑰匙是幾號、點心要避開什麼。答案分別在第 3 輪和第 1 輪。三種做法都放得下，看得到的卻不一樣：' },
        { type: 'table', head: ['做法', '送出', '舊的內容', '鑰匙 B12', '花生過敏'], rows: [
          ['截斷', '138', '第 5、6、7 輪', '看不到', '看不到'],
          ['摘要', '146', '摘要和第 6、7 輪', '看不到', '看得到'],
          ['檢索', '135', '第 3、6、7 輪', '看得到', '看不到'],
        ] },
        { type: 'list', items: [
          '截斷只看新舊，不看重不重要。過敏是第一句話說的，所以最先不見。',
          '摘要寫了過敏，但是沒有寫鑰匙的號碼。摘要最容易漏掉號碼、日期和名字這些細節，而且漏掉之後就找不回來。',
          '這裡的檢索是找共同的兩個字。問題和第 3 輪都有「教室」和「鑰匙」，所以找得到；「點心要避開什麼」和「對花生過敏」沒有共同的字，就找不到。',
        ] },
        { type: 'p', text: '用 LLM03 的句子 embedding 找意思相近的句子，可以改善最後一點，但仍然可能漏掉。沒有一種做法保證不會忘記。' },
        { type: 'callout', tone: 'warning', title: '模型不會告訴你它忘了', text: '重要的事沒有送進去，模型通常不會說「我看不到前面的對話」，而是直接推薦花生糖。回答看起來很正常，所以要由程式確認該送的都送了。' },
      ],
    },
    {
      id: 'llm11-pin', title: '重要的事另外記下來',
      blocks: [
        { type: 'p', text: '過敏、預算、已經決定的日期，這些事不管聊多久都不能忘。比較可靠的做法，是不要讓它們和閒聊放在一起。另外存成一份筆記，每次都送，再用剩下的空間放歷史。' },
        { type: 'table', head: ['內容', '怎麼處理'], rows: [
          ['規則、不能忘的條件', '另外記成筆記，每次都送'],
          ['最近幾輪', '保留原文，因為「那個」「剛才說的」常指這裡'],
          ['比較舊的討論', '換成摘要，原文存在自己的資料庫'],
          ['號碼、日期、金額', '存成欄位，需要時由程式查，不靠模型記'],
        ] },
        { type: 'p', text: '下面的程式先扣掉每次都要送的部分，再從最新的一輪往回放，放不下就停：' },
        { type: 'example', id: 'llm11-e-trim' },
        { type: 'list', items: [
          '問題和回答要一起留或一起丟。只留回答，模型會看到沒有人問的答案。',
          '放不下一輪就停，不要跳過它去放更舊的，否則對話中間會少一段，前後接不起來。',
          '連筆記和問題都放不下時，要停下來告訴使用者，不能默默刪掉問題的一部分。',
          '做摘要也是一次呼叫，要花錢，也可能寫錯。寫錯的摘要會一直留在後面的每一輪。',
        ] },
      ],
    },
    {
      id: 'llm11-cache', title: '快取：相同的開頭不用重算',
      blocks: [
        { type: 'p', text: '每次都重送同樣的規則和歷史，模型就要把它們重新讀一遍。prompt caching 讓服務把讀過的部分存一段時間，下次送來的提示如果開頭相同，就直接接著用。命中的部分比較便宜，第一個字也比較快出現。寫出回答的速度和費用沒有改變。' },
        { type: 'p', text: '條件很嚴格：要從第一個 token 開始完全相同。遇到第一個不同的地方，後面就全部重新計算，就算後面的內容一模一樣。' },
        { type: 'example', id: 'llm11-k-rules' },
        { type: 'p', text: '把「現在的時間」放在最前面，每次的第一個部分都不一樣，所以一個也沒有命中。只是把它移到最後面，第 2 次就命中 1,240 個。' },
        { type: 'table', head: ['排法', '6 次一共送出', '費用等於幾個 token'], rows: [
          ['會變的放最前面', '9,960', '12,450'],
          ['會變的放最後面', '9,960', '3,480'],
          ['放最後面，只留最近幾輪', '9,000', '4,074'],
        ] },
        { type: 'p', text: '第一種比不用快取還貴，因為這裡假設寫入算 1.25 倍，寫了卻從來沒有用到。' },
        { type: 'p', text: '第三種更值得想一想：送出的比較少，費用卻比第二種高。每一輪都丟掉最舊的一輪，歷史的開頭就一直改變，只剩規則能命中。比較好的做法是一次丟掉一大段，接著好幾輪都不動，讓開頭有機會重複使用。' },
        { type: 'list', items: [
          '不變的放前面：規則、說明、例子。會變的放後面：時間、使用者的資料、這次的問題。',
          '改一個字就算不同。把清單的順序固定，也不要在規則裡放每次不同的編號。',
          '保留的時間有限。隔很久才問下一句，就要重新寫入。',
        ] },
        { type: 'callout', tone: 'note', title: '倍率是示意的', text: '寫入要不要加價、讀取便宜多少、多長才能快取、保留多久，每一家服務和每個模型都不同，也會改變。有的自動處理，有的要在請求裡標出來。上線前查官方文件，再用回應裡的用量確認真的有命中。' },
        { type: 'example', id: 'llm11-e-cache' },
      ],
    },
    {
      id: 'llm11-check', title: '上線前的檢查',
      blocks: [
        { type: 'p', text: '把這一課的做法合起來，活動助理每一輪這樣組出提示：' },
        { type: 'list', ordered: true, items: [
          '先放不會變的規則。',
          '再放筆記：過敏、日期、人數。它很少改變。',
          '接著是摘要和最近幾輪，空間不夠時一次丟一大段。',
          '最後放現在的時間和這次的問題。',
          '送出前算一次 token，超過預算就不送。',
        ] },
        { type: 'table', head: ['要測試的事', '怎麼測'], rows: [
          ['很長的對話不會失敗', '自動聊 100 輪，每次都檢查沒有超過預算'],
          ['重要的事沒有忘', '第 1 輪說條件，隔很多輪再問，看送出的內容裡有沒有它'],
          ['快取真的有用', '看用量裡命中的 token，不要只看設定'],
          ['不同人的對話沒有混在一起', '兩個使用者同時聊天，檢查彼此送出的內容'],
        ] },
        { type: 'p', text: '第二項檢查的是送出的內容，不是模型的回答。有送進去，模型還是可能沒用到；沒有送進去，就一定答不出來。先確定前面這一步，再用 LLM10 的情境檢查回答。' },
        { type: 'callout', tone: 'tip', title: '讓使用者可以重新開始', text: '話題換了，舊的歷史只會佔空間、干擾回答。給使用者一個「開始新對話」的按鈕。對話裡也可能有個人資料，要訂好保存多久，並讓使用者可以刪除。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm11-e-memory', title: '記住對話的是程式',
      description: '假的模型只會從這一次收到的訊息裡找答案。同樣的問題，有送歷史和沒有送歷史，回答不一樣。',
      code: { Python: code`def fake_model(messages):
    """假的模型：只看得到這一次收到的訊息。"""
    if '叫什麼' not in messages[-1]['content']:
        return '你好，需要什麼幫忙？'
    for m in messages[:-1]:
        if m['role'] == 'user' and m['content'].startswith('我叫'):
            return '你叫' + m['content'][2:]
    return '你還沒有告訴我名字。'

class Chat:
    def __init__(self, system):
        self.messages = [{'role': 'system', 'content': system}]

    def ask(self, text):
        request = self.messages + [{'role': 'user', 'content': text}]
        answer = fake_model(request)        # 失敗時會在這裡停下來，歷史不變
        self.messages = request + [{'role': 'assistant', 'content': answer}]
        return answer

chat = Chat('你是圖書館的活動助理。')
print('第 1 輪：', chat.ask('我叫小安。'))
print('第 2 輪：', chat.ask('我叫什麼名字？'))
print('存了幾則：', len(chat.messages))

alone = [{'role': 'user', 'content': '我叫什麼名字？'}]
print('沒有送歷史：', fake_model(alone))` },
      output: '第 1 輪： 你好，需要什麼幫忙？\n第 2 輪： 你叫小安。\n存了幾則： 5\n沒有送歷史： 你還沒有告訴我名字。\n',
    },
    {
      id: 'llm11-e-trim', title: '筆記每次都送，歷史放得下才送',
      description: '先扣掉留給回答的空間、規則、筆記和問題，再從最新的一輪往回放。把上限改小，看先不見的是哪幾輪。',
      code: { Python: code`SYSTEM = '你是活動助理，回答要簡短。'
NOTES = '不能忘：有同學對花生過敏。'
TURNS = [
    ('先訂日期，下週五可以嗎？', '可以，下午兩點到四點有空。'),
    ('那就訂教室。', '訂好了，是二樓的小教室。'),
    ('一共十二個人，書怎麼選？', '分成三組，每組讀同一本。'),
    ('海報要寫什麼？', '寫日期、時間和地點。'),
]
QUESTION = '點心要避開什麼？'

def trim(turns, limit, reserve):
    """留下放得下的最近幾輪；問題和回答一起留或一起丟。"""
    room = limit - reserve - sum(len(t) for t in (SYSTEM, NOTES, QUESTION))
    if room < 0:
        raise ValueError('連問題都放不下')
    kept = []
    for user, answer in reversed(turns):
        size = len(user) + len(answer)
        if size > room:
            break                           # 不跳過，對話中間才不會少一段
        kept.insert(0, (user, answer))
        room -= size
    return kept, room

for limit in (160, 120, 60, 40):
    try:
        kept, room = trim(TURNS, limit, reserve=20)
        print(f'上限 {limit}：留下最近 {len(kept)} 輪，還剩 {room} 個 token')
    except ValueError as error:
        print(f'上限 {limit}：{error}')` },
      output: '上限 160：留下最近 4 輪，還剩 22 個 token\n上限 120：留下最近 3 輪，還剩 7 個 token\n上限 60：留下最近 0 輪，還剩 6 個 token\n上限 40：連問題都放不下\n',
    },
    {
      id: 'llm11-e-cache', title: '算出相同的開頭有多長',
      description: '比較前後兩次的提示，從第一則開始數，遇到不同就停。只改變時間放的位置，命中的長度就差很多。',
      code: { Python: code`RULES = '你是圖書館的活動助理。' + '（這裡有很長的規則）' * 20

def hit(before, now):
    """從頭開始，和上一次完全相同的部分有幾個 token。"""
    count = 0
    for old, new in zip(before, now):
        if old != new:
            break                           # 後面就算一樣也不能用
        count += len(new)
    return count

def time_first(time, history, question):
    return [f'現在是 {time}。', RULES, *history, question]

def time_last(time, history, question):
    return [RULES, *history, question, f'現在是 {time}。']

first, second = '可以訂教室嗎？', '那週六呢？'
answer = '可以，二樓有空。'
for name, build in (('時間放前面', time_first), ('時間放後面', time_last)):
    before = build('10:01', [], first)
    now = build('10:02', [first, answer], second)
    total = sum(len(part) for part in now)
    print(f'{name}：送出 {total} 個，命中 {hit(before, now)} 個')` },
      output: '時間放前面：送出 241 個，命中 0 個\n時間放後面：送出 241 個，命中 218 個\n',
    },
  ],
  exercises: [
    {
      id: 'llm11-x-trim', title: '留下最近幾輪',
      statement: '算出這次要送哪幾輪。從最新的一輪往回放，放不下就停，不能跳過。',
      inputFormat: '第一行是四個整數：上下文的上限、留給回答的、規則的、這次問題的 token 數。第二行是以前每一輪的 token 數，從最舊的開始；沒有歷史時是空行。',
      outputFormat: '第一行印 `kept` 和留下的輪數編號（從 1 開始，由舊到新），一輪都沒有時印 `kept none`。第二行印 `input` 和送出的 token 數。連規則和問題都放不下時，只印 `too long`。',
      constraints: ['輸入不能超過「上限 − 留給回答的」，剛好相等可以', '遇到放不下的一輪就停'],
      samples: [
        { kind: 'normal', input: '200 40 17 22\n44 30 33 31 36 33 30\n', output: 'kept 5 6 7\ninput 138\n', note: '和探索器第 8 輪的截斷相同；歷史最多能用 121 個' },
      ],
      tests: [
        { kind: 'normal', input: '400 40 17 22\n44 30 33\n', output: 'kept 1 2 3\ninput 146\n', note: '全部放得下' },
        { kind: 'edge', input: '100 20 10 10\n10 25 35\n', output: 'kept 2 3\ninput 80\n', note: '剛好用完' },
        { kind: 'edge', input: '100 20 10 10\n5 70 20\n', output: 'kept 3\ninput 40\n', note: '第 2 輪放不下就停，不能跳去放第 1 輪' },
        { kind: 'edge', input: '50 20 10 10\n\n', output: 'kept none\ninput 20\n', note: '第一次提問，沒有歷史' },
        { kind: 'error', input: '50 20 20 11\n5 5\n', output: 'too long\n', note: '規則和問題就超過了' },
      ],
      hints: ['先算歷史能用多少：上限 − 回答 − 規則 − 問題。', '用 `reversed` 從最後一輪往回看。', '第二行可能是空的，`input().split()` 會得到空的清單。'],
      solution: { Python: code`limit, reserve, system, question = (int(v) for v in input().split())
turns = [int(v) for v in input().split()]
room = limit - reserve - system - question
if room < 0:
    print("too long")
else:
    kept, used = [], system + question
    for number, size in reversed(list(enumerate(turns, 1))):
        if size > room:
            break
        kept.insert(0, number)
        room -= size
        used += size
    print("kept", *(kept or ["none"]))
    print("input", used)` },
      judge: 'none',
    },
    {
      id: 'llm11-x-cache', title: '每一次命中多少',
      statement: '依序讀入每一次呼叫的提示，算出它和上一次相比，從頭開始有多少 token 相同。',
      inputFormat: '每行是一次呼叫，由幾個部分組成，用空白分隔。每個部分寫成 `名稱:token 數`，名稱相同代表內容相同。',
      outputFormat: '每次印一行 `hit` 和命中的數量、`new` 和重新計算的數量。最後一行印 `total` 和命中的總數。',
      constraints: ['第一次沒有東西可以命中', '只和前一次比', '遇到第一個不同的部分就停'],
      samples: [
        { kind: 'normal', input: 'rules:1200 q1:40 t1:20\nrules:1200 q1:40 a1:120 q2:40 t2:20\n', output: 'hit 0 new 1260\nhit 1240 new 180\ntotal 1240\n', note: '時間放在最後面' },
      ],
      tests: [
        { kind: 'normal', input: 't1:20 rules:1200 q1:40\nt2:20 rules:1200 q1:40\n', output: 'hit 0 new 1260\nhit 0 new 1260\ntotal 0\n', note: '第一個部分不同，後面相同也沒有用' },
        { kind: 'edge', input: 'rules:100 q1:10\nrules:100 q1:10\nrules:100\n', output: 'hit 0 new 110\nhit 110 new 0\nhit 100 new 0\ntotal 210\n', note: '完全相同，以及比上一次短' },
        { kind: 'edge', input: 'rules:100 q1:10 a1:30 q2:10\nrules:100 q2:10 a2:30 q3:10\nrules:100 q2:10 a2:30 q3:10 a3:5\n', output: 'hit 0 new 150\nhit 100 new 50\nhit 150 new 5\ntotal 250\n', note: '丟掉最舊的一輪之後，只剩規則相同' },
        { kind: 'error', input: 'rules:100\n', output: 'hit 0 new 100\ntotal 0\n', note: '只有一次呼叫' },
      ],
      hints: ['把上一次的部分存起來，第一次時是空的清單。', '`zip` 會在比較短的那一個結束時停下來。', '`part.split(":")` 的第二段是 token 數。'],
      solution: { Python: code`import sys

before, total = [], 0
for line in sys.stdin:
    now = line.split()
    if not now:
        continue
    size = sum(int(part.split(":")[1]) for part in now)
    hit = 0
    for old, new in zip(before, now):
        if old != new:
            break
        hit += int(new.split(":")[1])
    print("hit", hit, "new", size - hit)
    total += hit
    before = now
print("total", total)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm11-q-memory', prompt: '聊天程式每次只送出使用者最新的一句話。使用者問「那個可以改時間嗎？」，模型為什麼答不好？',
      options: ['模型的上下文太短', '問題沒有寫在 system', '前面的對話沒有一起送，模型不知道「那個」是什麼', '快取過期了'],
      answer: 2, explanation: '每次呼叫都是獨立的，模型只看得到這次的 messages。要由程式把需要的歷史一起送出去。',
    },
    {
      id: 'llm11-q-reserve', prompt: '上下文的上限是 1,000 個 token，輸入已經用了 990 個。最可能發生什麼事？',
      options: ['幾乎沒有空間寫回答，請求可能失敗，或回答被切斷', '模型會自動刪掉舊的對話', '回答不受影響，因為輸出另外計算', '費用變成零'],
      answer: 0, explanation: '輸入和輸出共用同一個上限。要先替回答留空間，再決定歷史能放多少。',
    },
    {
      id: 'llm11-q-growth', prompt: '每一輪的長度差不多，而且每次都重送全部的歷史。聊得越久，每一次的輸入費用會怎樣？',
      options: ['每一次都一樣', '越來越少', '只有第一次要付錢', '越來越多，因為前面每一輪都要再送一次'],
      answer: 3, explanation: '第 10 輪要送出前 9 輪的內容。整段對話的費用，會比對話本身的長度增加得更快。',
    },
    {
      id: 'llm11-q-truncate', prompt: '使用者在第一句話說自己不吃肉，聊了很久之後，助理推薦了牛肉麵。程式用的是截斷。最好的修正是什麼？',
      options: ['把 temperature 調成 0', '把不吃肉記成筆記，每次都送', '請使用者每次都再說一遍', '改成從最新的開始丟'],
      answer: 1, explanation: '截斷只看新舊，最早說的條件最先不見。不能忘的事要另外記，不能和一般的歷史一起被丟掉。',
    },
    {
      id: 'llm11-q-summary', prompt: '用摘要取代舊的對話，最需要注意哪一件事？',
      options: ['號碼、日期這些細節可能沒有寫進去，之後就找不回來', '摘要一定比原文長', '摘要之後不能再問問題', '摘要不會用到 token'],
      answer: 0, explanation: '摘要會捨棄細節，也可能寫錯。重要的欄位另外存，原文也留在自己的資料庫。',
    },
    {
      id: 'llm11-q-search', prompt: '檢索用「共同的字」來找舊的對話。使用者問「午餐要注意什麼？」，卻沒有找到「我對蝦子過敏」。原因是什麼？',
      options: ['那一輪太新了', '檢索只能找助理說的話', '兩句話沒有共同的字，程式不知道它們有關', '過敏是個人資料，會自動略過'],
      answer: 2, explanation: '只比對字，找不到意思相關但用詞不同的句子。可以改用 embedding，或把這種條件記成筆記。',
    },
    {
      id: 'llm11-q-prefix', prompt: '規則有 2,000 個 token，每次都一樣。程式在規則前面加了一行「請求編號：」，每次的號碼都不同。快取會怎樣？',
      options: ['只有那一行不能命中', '後面的規則也不能命中，因為開頭就不同了', '完全不受影響', '規則會命中兩次'],
      answer: 1, explanation: '只有從頭開始完全相同的部分才算。把編號移到最後面，或根本不要放進提示。',
    },
    {
      id: 'llm11-q-window', prompt: '為了省錢，程式每一輪都剛好丟掉最舊的一輪。用量報表卻顯示命中變少了。為什麼？',
      options: ['丟掉的內容還留在快取裡', '輸出變長了', '模型換了版本', '歷史的開頭每次都改變，後面的內容要重新計算'],
      answer: 3, explanation: '少了最舊的一輪，規則後面的內容就全部和上次不同。一次丟掉一大段，接著幾輪不動，比較容易命中。',
    },
  ],
  llm: {
    contexts: [
      {
        view: 'history', id: 'llm11-c-party', title: '聊到第八輪，還記得第一輪嗎？',
        description: '先選「全部重送」走到第 5 輪，看它在哪裡放不下。再走到第 8 輪，換三種做法，比較花生過敏和鑰匙號碼還在不在。',
        system: '你是圖書館的活動助理，回答要簡短。',
        turns: [
          { user: '我想幫班上辦一場讀書會，有一位同學對花生過敏。', answer: '好的，我記下來了。要先訂日期，還是先選書？' },
          { user: '先訂日期，下週五下午可以嗎？', answer: '可以。下週五下午兩點到四點有空。' },
          { user: '那就訂教室。', answer: '訂好了，是二樓的小教室，鑰匙是 B12 號，到櫃台領。' },
          { user: '一共十二個人，書要怎麼選？', answer: '分成三組，每組讀同一本，書比較好借。' },
          { user: '有適合小學五年級的書嗎？', answer: '可以選短篇故事集，一次讀一篇，二十分鐘就能讀完。' },
          { user: '讀完之後要做什麼活動？', answer: '請每組選一個角色，用一分鐘說他為什麼這樣做。' },
          { user: '海報要寫哪些資訊？', answer: '寫日期、時間、地點，再加一句邀請同學的話。' },
          { user: '最後確認：教室的鑰匙是幾號？點心要避開什麼？', answer: '鑰匙是 B12 號，點心要避開花生。' },
        ],
        facts: [{ text: '花生', label: '有同學對花生過敏', turn: 1 }, { text: 'B12', label: '鑰匙是 B12 號', turn: 3 }],
        summaries: [
          { upTo: 3, text: '讀書會在下週五下午兩點，二樓小教室已訂好。有同學對花生過敏。' },
          { upTo: 5, text: '讀書會在下週五下午兩點，二樓小教室已訂好，十二人分三組，讀短篇故事集。有同學對花生過敏。' },
        ],
        recent: 2, limits: [200, 280, 400], limit: 200, reserve: 40, strategy: 'all',
      },
      {
        view: 'cache', id: 'llm11-k-rules', title: '提示的順序決定能省多少',
        description: '同樣的規則、同樣的對話，只改變排列的順序。先看第 2 次呼叫哪些部分命中，再比較 6 次合計的費用。',
        stable: { label: '規則與館藏說明', tokens: 1200 }, changing: { label: '現在的時間', tokens: 20 },
        turns: Array.from({ length: 6 }, () => ({ user: 40, answer: 120 })), window: 2, write: 1.25, read: 0.1, order: 'front',
      },
    ],
    exercises: [
      {
        id: 'llm11-p-budget', kind: 'table', title: '練習：算出用量',
        statement: '用「聊到第八輪，還記得第一輪嗎？」，選「全部重送」，上限 200。',
        blanks: [
          { id: 'input', label: '第 4 輪送出幾個 token', query: { of: 'context-input', explorer: 'llm11-c-party', turn: 4, strategy: 'all' }, answer: 137 },
          { id: 'total', label: '前 4 輪一共送出幾個 token', query: { of: 'context-total', explorer: 'llm11-c-party', turn: 4, strategy: 'all' }, answer: 349 },
          { id: 'over', label: '從第幾輪開始放不下', query: { of: 'context-over', explorer: 'llm11-c-party' }, answer: 5 },
        ],
        hints: ['第 4 輪要送規則、前 3 輪的問題和回答，再加上這次的問題。', '可以送的是 200 − 40 = 160 個，不是 200 個。'],
        explanation: '第 4 輪是 17 + 44 + 30 + 33 + 13 = 137。前 4 輪是 40 + 75 + 97 + 137 = 349。第 5 輪要 167 個，超過 160 個。',
        mistakes: [
          { answer: { input: '137', total: '137', over: '5' }, why: '第 4 輪的 137 只是那一次。前面三次也都送過，也都要付費。' },
          { answer: { input: '137', total: '349', over: '6' }, why: '忘了留給回答的 40 個。第 5 輪的 167 個雖然不到 200，已經沒有足夠的空間寫回答。' },
        ],
      },
      {
        id: 'llm11-p-lost', kind: 'table', title: '練習：誰忘了什麼',
        statement: '用同一個探索器，上限 200，走到第 8 輪。後兩格寫「花生」或「B12」；兩個都有就都寫，用空白分開。',
        blanks: [
          { id: 'kept', label: '截斷：用原文送出哪幾輪（寫編號，用空白分開）', query: { of: 'context-kept', explorer: 'llm11-c-party', turn: 8, strategy: 'truncate' }, answer: '5 6 7' },
          { id: 'summary', label: '摘要：模型看得到哪個答案', query: { of: 'context-facts', explorer: 'llm11-c-party', turn: 8, strategy: 'summary' }, answer: '花生' },
          { id: 'search', label: '檢索：模型看得到哪個答案', query: { of: 'context-facts', explorer: 'llm11-c-party', turn: 8, strategy: 'search' }, answer: 'B12' },
        ],
        hints: ['截斷從第 7 輪往回放，歷史最多 121 個 token。', '讀一遍摘要，找找看有沒有鑰匙的號碼。'],
        explanation: '截斷留下 36 + 33 + 30 = 99 個，再加第 4 輪的 31 個就超過 121。摘要寫了過敏，沒有寫號碼。檢索靠「教室」和「鑰匙」找到第 3 輪。',
        mistakes: [
          { answer: { kept: '3 6 7', summary: '花生', search: 'B12' }, why: '這是檢索留下的。截斷只看新舊，不會跳回去找第 3 輪。' },
          { answer: { kept: '5 6 7', summary: '花生 B12', search: 'B12' }, why: '摘要寫了教室已訂好，但是沒有寫鑰匙的號碼。' },
        ],
      },
      {
        id: 'llm11-p-cache', kind: 'table', title: '練習：哪些會命中',
        statement: '用「提示的順序決定能省多少」。先自己算，再核對。',
        blanks: [
          { id: 'front', label: '會變的放最前面：第 3 次命中幾個', query: { of: 'cache-hit', explorer: 'llm11-k-rules', order: 'front', turn: 3 }, answer: 0 },
          { id: 'end', label: '會變的放最後面：第 3 次命中幾個', query: { of: 'cache-hit', explorer: 'llm11-k-rules', order: 'end', turn: 3 }, answer: 1400 },
          { id: 'window', label: '只留最近幾輪：第 4 次命中幾個', query: { of: 'cache-hit', explorer: 'llm11-k-rules', order: 'window', turn: 4 }, answer: 1200 },
        ],
        hints: ['和上一次的提示從頭比，遇到不同就停。', '只留最近 2 輪時，第 4 次已經沒有第 1 輪了。'],
        explanation: '第 3 次和第 2 次相同的開頭是規則 1,200、第 1 輪 160、第 2 輪的問題 40，共 1,400。第 4 次丟掉第 1 輪，規則後面馬上就不同，只剩 1,200。',
        mistakes: [
          { answer: { front: '1200', end: '1400', window: '1200' }, why: '規則雖然一樣，但是它前面的時間已經不同，後面都不能用。' },
          { answer: { front: '0', end: '1400', window: '1400' }, why: '丟掉第 1 輪之後，規則後面接的是第 2 輪，和上一次不同。' },
        ],
      },
    ],
  },
};
