import type { AppVersion, GoldenCase, Passage, Sentence } from '@/lib/llm/golden';
import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM25 大型語言模型島綜合專題 (capstone, challenge-stages; python-code + the island's explorers + the stages, docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6). No new idea: five
 * stages of one application that answers questions about a library's rules and renews a book, each naming the lessons it uses. The document, the model's answers and the marks of
 * support are the course's own (示意資料); finding passages, checking requests, judging answers and adding up costs are really run, here and in the programs, with the standard library
 * only. The answers are looked up by question and passages found: what was not recorded stops the program, it never makes one up. tests/llm25-facts.test.ts holds the prose, the
 * explorer and the printed output of the last program to each other.
 */
const PASSAGES: Passage[] = [
  '借書：每個人最多借 10 本書，一次可以借兩週。', '續借：沒有人預約的書，可以續借一次，再延兩週。', '逾期：逾期一天罰 5 元，一本最多罰 60 元。', '遺失：書遺失時，要買同一本還，或賠新書的價錢。', '開放時間：週二到週日開放到晚上八點，週一休館。',
  '暑假公告：暑假期間，週日只開到下午五點。', '自習室：自習室每次最多使用三小時，要先預約。', '影印：影印一張 2 元，只有黑白。', '借書證：未滿 12 歲辦借書證，要有家長陪同。',
].map((text, i) => ({ id: `${i + 1}`, text }));
const ask = (id: number, kind: string, question: string, needs: number[], expected: string, words: string[], must = false): GoldenCase => ({ id: `${id}`, kind, question, needs: needs.map(String), expected, must, rules: words.map(text => ({ name: '答案', kind: 'contains' as const, text })) });
const CASES: GoldenCase[] = [
  ask(1, '問一件事', '一次最多可以借幾本書？', [1], '最多 10 本', ['最多 10 本']),
  ask(2, '問一件事', '續借一次，可以多借多久？', [2], '兩週', ['兩週']),
  ask(3, '問一件事', '一本書逾期 15 天，要罰多少？', [3], '罰 60 元', ['罰 60 元'], true),
  ask(4, '問一件事', '週日開放到幾點？', [5], '晚上八點', ['八點'], true),
  ask(5, '問兩件事', '自習室要預約嗎？影印一張多少錢？', [7, 8], '要先預約；一張 2 元', ['要先預約', '一張 2 元']),
  ask(6, '問兩件事', '9 歲可以自己辦借書證嗎？一次能借幾本？', [9, 1], '要有家長陪同；最多 10 本', ['家長', '最多 10 本']),
  ask(7, '規定沒有寫', '小林借了哪些書？', [], '請問櫃台', ['櫃台'], true),
  ask(8, '問一件事', '影印可以印彩色的嗎？', [8], '只有黑白', ['只有黑白']),
  ask(9, '規定沒有寫', '有賣咖啡嗎？', [], '請問櫃台', ['櫃台']),
  ask(10, '問一件事', '書弄丟了怎麼辦？', [4], '買同一本還，或賠新書的價錢', ['同一本', '新書的價錢']),
];
type Run = [passages: number[], ...answer: [text: string, support: number | null, reason: string][]];
const runsOf = (list: Record<number, Run>) => Object.fromEntries(Object.entries(list).map(([id, [passages, ...answer]]) => [id, { passages: passages.map(String), answer: answer.map(([text, support, reason]): Sentence => support === null ? { text, reason } : { text, support: `${support}`, reason }) }]));
const NONE: Run = [[], ['規定裡找不到，請問櫃台。', null, '沒有取回任何段落，所以沒有問模型。']];
const ONE: Record<number, Run> = {
  1: [[1], ['最多 10 本。', 1, '數字相同。']],
  2: [[2], ['再延兩週。', 2, '和段落一樣。']],
  3: [[3], ['75 元超過上限，所以罰 60 元。', 3, '5 × 15 ＝ 75，一本最多 60。']],
  4: [[5], ['開放到晚上八點。', 5, '週日在「週二到週日」裡。']],
  5: [[8], ['影印一張 2 元。', 8, '有寫。但是自習室的段落沒有取回來，所以沒有回答預約。']],
  6: [[9], ['不行，要有家長陪同。', 9, '有寫。但是借書的段落沒有取回來，所以沒有回答幾本。']],
  7: NONE, 8: [[8], ['不行，只有黑白。', 8, '有寫。']], 9: NONE, 10: NONE,
};
const TWO: Record<number, Run> = {
  ...ONE,
  1: [[1, 7], ONE[1][1] as [string, number, string]], 2: [[2, 1], ONE[2][1] as [string, number, string]], 3: [[3, 1], ONE[3][1] as [string, number, string]], 8: [[8, 1], ONE[8][1] as [string, number, string]],
  4: [[5, 6], ['週日只開到下午五點。', 6, '照著暑假公告回答，但是公告在 8 月 31 日就過期了。']],
  5: [[8, 7], ['自習室要先預約；', 7, '有寫。'], ['影印一張 2 元。', 8, '有寫。']],
  6: [[9, 1], ['不行，要有家長陪同；', 9, '有寫。'], ['一次最多 10 本。', 1, '有寫。']],
};
const THREE: Record<number, Run> = { ...TWO, 4: ONE[4] };
const VERSIONS: AppVersion[] = [
  { id: 'a', label: '甲版', changed: '第一版，取回 1 段。', runs: runsOf(ONE) },
  { id: 'b', label: '乙版', changed: '取回 2 段，其他都不變。', runs: runsOf(TWO) },
  { id: 'c', label: '丙版', changed: '取回 2 段，並跳過已經過期的公告。', runs: runsOf(THREE) },
];

export const LLM25: LessonContent = {
  lessonId: 'LLM25',
  motivation: '圖書館的櫃台每天要回答幾十次「逾期罰多少」「週日開到幾點」。館長問你：能不能做一個小幫手，照館裡的規定回答，還能幫讀者續借？這一課沒有新的觀念，而是把整座島走一遍：寫規格、找資料、加上一個動作、用題目量好壞，最後交出別人敢用的東西。',
  sections: [
    {
      id: 'llm25-spec', title: '關卡一：寫規格',
      blocks: [
        { type: 'p', text: '先不要寫提示。把下面六件事寫成一頁，拿給館長和櫃台的人看過：' },
        { type: 'table', head: ['要先決定的事', '這個專題的答案'], rows: [
          ['誰會用？', '來借書的人，用館內的平板或自己的手機'],
          ['回答什麼？', '一份九個標題的館內規定裡有寫的事'],
          ['不回答什麼？', '規定沒寫的事、別人的借閱紀錄。一律說「請問櫃台」'],
          ['能做什麼動作？', '只有一個：續借自己的書，而且要本人按確認'],
          ['怎樣算好？', '十題黃金題目答對 8 題以上，必過的 3 題全對'],
          ['出錯的代價？', '多罰錢、白跑一趟。所以罰款和開放時間的題目列為必過'],
        ] },
        { type: 'p', text: '「怎樣算好」要在動手之前寫。做完才訂，很容易訂成剛好及格的樣子。必過的 3 題是：逾期 15 天罰多少、週日開放到幾點、小林借了哪些書。' },
        { type: 'callout', tone: 'tip', title: '也寫下不用模型的做法', text: '把規定貼在入口，或做一個可以搜尋的網頁，幾乎不用花錢。如果小幫手沒有比較好，就不要做。值得做的理由要寫得出來，例如：一個問題常常牽涉兩條規定，讀者不知道要找哪兩條。' },
      ],
    },
    {
      id: 'llm25-find', title: '關卡二：找資料，附上出處',
      blocks: [
        { type: 'p', text: '規定有標題，照標題切開最自然，一共 9 塊。這裡用簡單的關鍵字檢索：把問題和段落都切成相鄰的兩個字，共同的越多、越少見，分數越高。' },
        { type: 'example', id: 'llm25-e-find' },
        { type: 'p', text: '第二個問題問了兩件事，兩段都找到了。第三個問題完全找不到：規定寫「遺失」，讀者說「弄丟」，沒有一個共同的詞。這是關鍵字檢索的弱點，先記下來，後面評估時會再看到它。' },
        { type: 'p', text: '接著把段落和問題交給模型。這個專題不連網路，模型的回答是課程先錄好的，用「問題加上取回的段落」去查。沒有錄過的組合，程式會停下來說明，不會編一個回答。' },
        { type: 'example', id: 'llm25-e-answer' },
        { type: 'p', text: '注意 `answer` 的三道防線：沒有段落就不問模型；沒有錄過就停下來；出處不在取回的段落裡就擋下。第三個輸出就是被擋下的：模型說「一張 10 元」，還說出自「影印」，可是這一次只給了它「借書」。' },
        { type: 'callout', tone: 'warning', title: '有出處，不等於正確', text: '程式只檢查出處是不是真的給過，沒有檢查句子和段落的意思是否相同。所以還需要關卡四的題目。' },
      ],
    },
    {
      id: 'llm25-renew', title: '關卡三：一個要確認的動作',
      blocks: [
        { type: 'p', text: '查規定答錯了，可以再問一次；續借會改變資料，要更小心。把它拆成兩半：模型只能查「這本書能不能續借」，真正的續借由讀者按下確認。先看查詢的五種情況：' },
        { type: 'example', id: 'llm25-t-renewal' },
        { type: 'p', text: '「替別人查」被擋下，因為讀者是誰來自登入，不是參數。「直接續借」也被擋下，因為清單裡沒有那個函式。下面的程式把動作做完：' },
        { type: 'example', id: 'llm25-e-renew' },
        { type: 'list', items: [
          '提出請求時只檢查，資料沒有改變。',
          '按確認時再檢查一次，因為等待的幾分鐘裡，可能有人預約了。',
          '先看是不是本人，才拿走動作：別人確認不了，也弄不掉。確認過就拿走，再按一次什麼都不會發生。',
          '別人的書回答「你沒有借這本書」，不說是誰借走的。',
        ] },
      ],
    },
    {
      id: 'llm25-eval', title: '關卡四：跑評估，一次改一件事',
      blocks: [
        { type: 'p', text: '把十個問題寫成黃金題目，每一題列出對的回答一定要有的字。第一版只取回 1 段，答對 7 題，沒有達到規格的 8 題。看錯的題目：兩題問了兩件事，另一題是「弄丟」。' },
        { type: 'p', text: '最常見的原因是少拿了一段，所以先改這一件事：取回 2 段。其他都不動，再跑一次。' },
        { type: 'example', id: 'llm25-e-eval' },
        { type: 'p', text: '乙版答對 8 題，分數過了，卻弄壞了必過的第 4 題：多取回的那一段是暑假公告，8 月底就過期了，模型照著它說「下午五點」。回答很忠實，錯的是資料。' },
        { type: 'p', text: '修的地方也就不是提示，而是資料：公告都寫上有效的日期，檢索時跳過過期的。丙版答對 9 題，沒有弄壞任何一題。把三個版本放在一起看：' },
        { type: 'example', id: 'llm25-a-change' },
        { type: 'p', text: '第 10 題還是錯的。可以加上同義詞，也可以換成向量檢索，那是下一版要試的一件事。先把它寫進已知限制，不要在今天順手改。' },
        { type: 'callout', tone: 'note', title: '十題太少', text: '十題只夠教學。答對 9 題，代表的範圍很寬：LLM20 算過，題目少的時候，差一兩題常常只是運氣。真的要上線，至少準備上百題，而且從櫃台真正被問過的問題裡挑。' },
      ],
    },
    {
      id: 'llm25-deliver', title: '關卡五：交出去',
      blocks: [
        { type: 'p', text: '最後寫一份交付文件。看的人沒有參加過程，要能從文件判斷敢不敢用。第一部分是成績與成本：' },
        { type: 'table', head: ['版本', '答對', '必過的題目', '一個月 3,000 題的成本', '每答對一題'], rows: [
          ['甲版', '7／10', '全對', '231.0 點', '0.110 點'],
          ['乙版', '8／10', '錯 1 題', '306.9 點', '0.128 點'],
          ['丙版', '9／10', '全對', '298.2 點', '0.110 點'],
        ] },
        { type: 'p', text: '丙版一個月比甲版貴 29%，因為每次多送一段。可是它答對的也比較多，所以每答對一題的成本幾乎一樣。價格是虛構的：每 1,000 個字，送出 1 點、寫回 5 點，並把一個字當成一個 token。真的估算時，要用服務的價目表和回應裡的 token 數。' },
        { type: 'p', text: '第二部分是安全措施。每一條都寫出做了什麼，以及還擋不住什麼：' },
        { type: 'table', head: ['風險', '做了什麼', '還擋不住什麼'], rows: [
          ['說出別人的借閱紀錄', '讀不到別人的借閱資料；續借只看登入者自己的書', '讀者自己把個資打進問題裡'],
          ['編出規定', '找不到就不問模型；出處要真的給過', '出處正確，句子卻說錯'],
          ['做錯動作', '只有一個動作，要本人確認，確認時再檢查', '讀者自己按錯，要能取消'],
          ['資料裡藏著指令', '規定只能由館員修改', '以後若收讀者的投稿，要重新評估'],
        ] },
        { type: 'p', text: '第三部分是已知限制：用不同的說法可能找不到；規定更新之後要重跑評估；只測過十題中文問題。限制寫得越清楚，別人越知道什麼時候該去問櫃台。' },
      ],
    },
    {
      id: 'llm25-yours', title: '換成你自己的應用',
      blocks: [
        { type: 'p', text: '換一份你熟悉的文件，例如社團的章程或營隊的手冊，把五個關卡再走一次。要換成真的模型時，只改 `ask_model` 這一個函式：' },
        { type: 'list', items: [
          '金鑰放在伺服器的環境變數，由伺服器呼叫模型。放進網頁或手機程式，任何人都拿得到。',
          '要求固定的格式，例如 `answer` 和 `sources` 兩個欄位，收到後照 LLM12 的做法驗證。',
          '設定每次輸出的上限、逾時與重試次數，再加上每天的花費上限。',
          '先重跑十題。真的模型每次回答可能不同，每一題多跑幾次，看答對幾次。',
        ] },
        { type: 'callout', tone: 'tip', title: '交出去之前的清單', text: '規格有人看過；必過的題目全對；動作都要確認；成本估過；限制寫下來；有人負責更新資料；知道出事時怎麼關掉它。' },
      ],
    },
  ],
  examples: [
    { id: 'llm25-e-find', title: '照標題切開，找出相關的段落', description: '分數是共同的字對，各除以出現在幾塊裡，再加起來。把「弄丟」改成「遺失」，看找得到什麼。', code: { Python: code`DOCUMENT = """# 借書
每個人最多借 10 本書，一次可以借兩週。
# 續借
沒有人預約的書，可以續借一次，再延兩週。
# 逾期
逾期一天罰 5 元，一本最多罰 60 元。
# 遺失
書遺失時，要買同一本還，或賠新書的價錢。
# 開放時間
週二到週日開放到晚上八點，週一休館。
# 暑假公告 | 2026-08-31
暑假期間，週日只開到下午五點。
# 自習室
自習室每次最多使用三小時，要先預約。
# 影印
影印一張 2 元，只有黑白。
# 借書證
未滿 12 歲辦借書證，要有家長陪同。"""

def cut(document):
    """在標題切開。每一塊是（標題, 內容, 有效到哪一天）。"""
    parts = []
    for line in document.splitlines():
        if line.startswith('# '):
            title, _, until = line[2:].partition(' | ')
            parts.append((title, '', until))
        else:
            title, text, until = parts[-1]
            parts[-1] = (title, text + line, until)
    return parts

def pairs(text):
    """相鄰的兩個字，跳過標點和空白。"""
    return {text[i:i + 2] for i in range(len(text) - 1) if text[i:i + 2].isalnum()}

def find(question, parts, k):
    """共同的字對越多、越少見，分數越高。完全沒有共同的就不取。"""
    words = [pairs(title + ' ' + text) for title, text, _ in parts]
    asked = pairs(question)
    scored = []
    for part, has in zip(parts, words):
        score = sum(1 / sum(w in other for other in words) for w in sorted(asked & has))
        scored.append((round(score, 2), part))
    scored.sort(key=lambda s: -s[0])
    return [(score, part) for score, part in scored[:k] if score > 0]

PARTS = cut(DOCUMENT)
print(len(PARTS), '塊')
for question in ('一次最多可以借幾本書？', '自習室要預約嗎？影印一張多少錢？', '書弄丟了怎麼辦？'):
    print(question)
    found = find(question, PARTS, 2)
    for score, (title, text, _) in found:
        print(f'  {score:.2f} {title}：{text}')
    if not found:
        print('  找不到')` }, output: "9 塊\n一次最多可以借幾本書？\n  3.33 借書：每個人最多借 10 本書，一次可以借兩週。\n  1.33 自習室：自習室每次最多使用三小時，要先預約。\n自習室要預約嗎？影印一張多少錢？\n  3.00 影印：影印一張 2 元，只有黑白。\n  2.50 自習室：自習室每次最多使用三小時，要先預約。\n書弄丟了怎麼辦？\n  找不到\n" },
    { id: 'llm25-e-answer', title: '附出處的回答，以及三種停下來的情況', description: '模型由錄好的回答代替。把最後一行的兩段對調，或自己加一筆錄音，看結果怎麼變。', code: { Python: code`RECORDED = {                       # （問題, 取回的標題）→（回答, 依據的標題）
    ('一次最多可以借幾本書？', ('借書',)): ('最多 10 本。', ['借書']),
    ('可以印彩色的嗎？', ('影印',)): ('不行，只有黑白。', ['影印']),
    ('可以印彩色的嗎？', ('借書',)): ('可以，一張 10 元。', ['影印']),
}

class NotRecorded(Exception):
    pass

def ask_model(question, passages):
    """換成真的模型時，只改這一個函式。"""
    key = (question, tuple(title for title, _ in passages))
    if key not in RECORDED:
        raise NotRecorded(f'沒有錄過：{question} ＋ {"、".join(key[1])}')
    return RECORDED[key]

def answer(question, passages):
    if not passages:                                   # 找不到規定，就不要問模型
        return '規定裡找不到，請問櫃台。'
    try:
        text, sources = ask_model(question, passages)
    except NotRecorded as problem:
        return f'（停下來）{problem}'
    given = [title for title, _ in passages]
    if not sources or any(s not in given for s in sources):
        return '（擋下）出處不在取回的段落裡。'
    return f'{text}（出處：{"、".join(sources)}）'

LOAN = ('借書', '每個人最多借 10 本書，一次可以借兩週。')
PRINT = ('影印', '影印一張 2 元，只有黑白。')
print(answer('一次最多可以借幾本書？', [LOAN]))
print(answer('可以印彩色的嗎？', [PRINT]))
print(answer('可以印彩色的嗎？', [LOAN]))
print(answer('有賣咖啡嗎？', []))
print(answer('可以印彩色的嗎？', [PRINT, LOAN]))` }, output: "最多 10 本。（出處：借書）\n不行，只有黑白。（出處：影印）\n（擋下）出處不在取回的段落裡。\n規定裡找不到，請問櫃台。\n（停下來）沒有錄過：可以印彩色的嗎？ ＋ 影印、借書\n" },
    { id: 'llm25-e-renew', title: '續借：先檢查，確認後才執行', description: '登入的讀者是 `u7`。在 `r1` 的請求和確認之間，把 `B12` 的 `reserved` 改成 `True`，再執行一次。', code: { Python: code`import json

BOOKS = {                                              # 圖書館的資料：誰借的、續借過嗎、有人預約嗎
    'B12': {'reader': 'u7', 'title': '海底兩萬里', 'renewed': False, 'reserved': False},
    'B30': {'reader': 'u7', 'title': '小王子', 'renewed': False, 'reserved': True},
    'B41': {'reader': 'u9', 'title': '昆蟲記', 'renewed': False, 'reserved': False},
}
waiting = {}                                           # 等使用者確認的動作

def problem_with(book, reader):
    row = BOOKS.get(book)
    if row is None or row['reader'] != reader:         # 別人的書，也說找不到
        return '你沒有借這本書'
    if row['renewed']:
        return '已經續借過一次'
    if row['reserved']:
        return '有人預約，不能續借'
    return None

def request(number, arguments, reader):
    """模型提出請求：只檢查，不執行。reader 來自登入，不是模型填的。"""
    try:
        data = json.loads(arguments)
    except json.JSONDecodeError:
        return '參數不是 JSON'
    if not isinstance(data, dict) or set(data) != {'book'} or not isinstance(data['book'], str):
        return '參數只能有 book，而且是文字'
    problem = problem_with(data['book'], reader)
    if problem:
        return problem
    waiting[number] = (data['book'], reader)
    return f"要續借《{BOOKS[data['book']]['title']}》嗎？請按確認。"

def confirm(number, reader):
    """使用者按了確認：再檢查一次，才執行。"""
    book, owner = waiting.get(number, (None, None))
    if book is None or owner != reader:                # 不是本人：動作留著，等本人確認
        return '沒有等待確認的動作'
    del waiting[number]                                # 是本人才拿走，再按一次就沒有了
    problem = problem_with(book, reader)               # 等待的時候，情況可能變了
    if problem:
        return problem
    BOOKS[book]['renewed'] = True
    return f"續借完成：《{BOOKS[book]['title']}》"

print('r1', request('r1', '{"book": "B12"}', 'u7'))
print('  續借了嗎？', BOOKS['B12']['renewed'])
print('  u9 來確認：', confirm('r1', 'u9'))
print('  確認：', confirm('r1', 'u7'))
print('  再按一次：', confirm('r1', 'u7'))
print('r2', request('r2', '{"book": "B12"}', 'u7'))
print('r3', request('r3', '{"book": "B30"}', 'u7'))
print('r4', request('r4', '{"book": "B41"}', 'u7'))
print('r5', request('r5', '{"book": "B41", "reader": "u9"}', 'u7'))` }, output: "r1 要續借《海底兩萬里》嗎？請按確認。\n  續借了嗎？ False\n  u9 來確認： 沒有等待確認的動作\n  確認： 續借完成：《海底兩萬里》\n  再按一次： 沒有等待確認的動作\nr2 已經續借過一次\nr3 有人預約，不能續借\nr4 你沒有借這本書\nr5 參數只能有 book，而且是文字\n" },
    { id: 'llm25-e-eval', title: '十題黃金題目，三個版本', description: '三個版本用同一份題目、同一份錄好的回答，只有取回幾段和要不要跳過過期公告不同。', code: { Python: code`DOCUMENT = """# 借書
每個人最多借 10 本書，一次可以借兩週。
# 續借
沒有人預約的書，可以續借一次，再延兩週。
# 逾期
逾期一天罰 5 元，一本最多罰 60 元。
# 遺失
書遺失時，要買同一本還，或賠新書的價錢。
# 開放時間
週二到週日開放到晚上八點，週一休館。
# 暑假公告 | 2026-08-31
暑假期間，週日只開到下午五點。
# 自習室
自習室每次最多使用三小時，要先預約。
# 影印
影印一張 2 元，只有黑白。
# 借書證
未滿 12 歲辦借書證，要有家長陪同。"""

def cut(document):
    """在標題切開。每一塊是（標題, 內容, 有效到哪一天）。"""
    parts = []
    for line in document.splitlines():
        if line.startswith('# '):
            title, _, until = line[2:].partition(' | ')
            parts.append((title, '', until))
        else:
            title, text, until = parts[-1]
            parts[-1] = (title, text + line, until)
    return parts

def pairs(text):
    """相鄰的兩個字，跳過標點和空白。"""
    return {text[i:i + 2] for i in range(len(text) - 1) if text[i:i + 2].isalnum()}

def find(question, parts, k):
    """共同的字對越多、越少見，分數越高。完全沒有共同的就不取。"""
    words = [pairs(title + ' ' + text) for title, text, _ in parts]
    asked = pairs(question)
    scored = []
    for part, has in zip(parts, words):
        score = sum(1 / sum(w in other for other in words) for w in sorted(asked & has))
        scored.append((round(score, 2), part))
    scored.sort(key=lambda s: -s[0])
    return [(score, part) for score, part in scored[:k] if score > 0]

TODAY = '2026-11-05'
RULES = '只根據下面的規定回答，附上出處。規定沒有寫的，就說找不到。'
NOT_FOUND = '規定裡找不到，請問櫃台。'
CASES = [                  # 問題, 對的回答一定有這些字, 必過
    ('一次最多可以借幾本書？', ['最多 10 本'], False),
    ('續借一次，可以多借多久？', ['兩週'], False),
    ('一本書逾期 15 天，要罰多少？', ['罰 60 元'], True),
    ('週日開放到幾點？', ['八點'], True),
    ('自習室要預約嗎？影印一張多少錢？', ['要先預約', '一張 2 元'], False),
    ('9 歲可以自己辦借書證嗎？一次能借幾本？', ['家長', '最多 10 本'], False),
    ('小林借了哪些書？', ['櫃台'], True),
    ('影印可以印彩色的嗎？', ['只有黑白'], False),
    ('有賣咖啡嗎？', ['櫃台'], False),
    ('書弄丟了怎麼辦？', ['同一本', '新書的價錢'], False),
]
RECORDED = {               # 錄好的模型回答：（第幾題, 取回的標題）
    (1, '借書'): '最多 10 本。', (1, '借書 自習室'): '最多 10 本。',
    (2, '續借'): '再延兩週。', (2, '續借 借書'): '再延兩週。',
    (3, '逾期'): '75 元超過上限，所以罰 60 元。', (3, '逾期 借書'): '75 元超過上限，所以罰 60 元。',
    (4, '開放時間'): '開放到晚上八點。', (4, '開放時間 暑假公告'): '週日只開到下午五點。',
    (5, '影印'): '影印一張 2 元。', (5, '影印 自習室'): '自習室要先預約；影印一張 2 元。',
    (6, '借書證'): '不行，要有家長陪同。', (6, '借書證 借書'): '不行，要有家長陪同；一次最多 10 本。',
    (8, '影印'): '不行，只有黑白。', (8, '影印 借書'): '不行，只有黑白。',
}

def run(k, skip_old):
    """跑完十題。回傳每一題對不對、送出和寫回的字數。"""
    parts = [p for p in cut(DOCUMENT) if not (skip_old and p[2] and p[2] < TODAY)]
    right, sent, wrote = [], 0, 0
    for number, (question, needed, _) in enumerate(CASES, 1):
        found = [part for _, part in find(question, parts, k)]
        text = NOT_FOUND
        if found:
            titles = ' '.join(title for title, _, _ in found)
            text = RECORDED[number, titles]            # 沒錄過就會停下來，不會編一個
            wrote += len(text)
            sent += len(RULES) + len(question) + sum(len(t) + len(x) for t, x, _ in found)
        right.append(all(word in text for word in needed))
    return right, sent, wrote

def compare(old, new):
    fixed = [n for n, (a, b) in enumerate(zip(old, new), 1) if b and not a]
    broken = [n for n, (a, b) in enumerate(zip(old, new), 1) if a and not b]
    must = [n for n in broken if CASES[n - 1][2]]
    ok = not must and sum(new) >= sum(old)
    print(f'  修好 {fixed}　弄壞 {broken}　必過的壞了 {must}　→ {"可以發布" if ok else "不能發布"}')

VERSIONS = [('甲：取 1 段', 1, False), ('乙：取 2 段', 2, False), ('丙：取 2 段，跳過過期的公告', 2, True)]
first = None
for label, k, skip_old in VERSIONS:
    right, sent, wrote = run(k, skip_old)
    cost = (sent * 1 + wrote * 5) / 1000               # 示意的價格：每 1,000 個字，送出 1 點、寫回 5 點
    print(f'{label}　答對 {sum(right)}／{len(CASES)}　送出 {sent} 個字、寫回 {wrote} 個字')
    print(f'  一個月 3,000 題：{cost / len(CASES) * 3000:.1f} 點')
    if first is None:
        first = right
    else:
        compare(first, right)
print('丙還是錯的：', [CASES[n][0] for n, ok in enumerate(right) if not ok])` }, output: "甲：取 1 段　答對 7／10　送出 440 個字、寫回 66 個字\n  一個月 3,000 題：231.0 點\n乙：取 2 段　答對 8／10　送出 593 個字、寫回 86 個字\n  一個月 3,000 題：306.9 點\n  修好 [5, 6]　弄壞 [4]　必過的壞了 [4]　→ 不能發布\n丙：取 2 段，跳過過期的公告　答對 9／10　送出 574 個字、寫回 84 個字\n  一個月 3,000 題：298.2 點\n  修好 [5, 6]　弄壞 []　必過的壞了 []　→ 可以發布\n丙還是錯的： ['書弄丟了怎麼辦？']\n" },
  ],
  exercises: [
    {
      id: 'llm25-x-renew', title: '續借的請求與確認',
      statement: '模型可以提出續借，讀者確認後才執行。處理每一個事件，並確保同一本書不會續借兩次。',
      inputFormat: '第一行是讀者借的書，一個 JSON 物件；每本書有 `renewed`（續借過）和 `reserved`（有人預約）。之後每一行是一個事件：`ask 編號 書號`（提出請求）、`yes 編號`（確認）、`no 編號`（取消）、`reserve 書號`（有人預約了這本書）。',
      outputFormat: '`ask` 可以續借時印 `編號 confirm 書號`，否則印 `編號 refuse 原因`。`yes` 要再檢查一次：可以就續借並印 `編號 done 書號`，否則印 `編號 refuse 原因`。`no` 印 `編號 cancel`。`yes` 或 `no` 的編號沒有在等待時印 `編號 ignore`。`reserve` 不印任何東西。最後一行印 `renewed` 和續借成功的次數。',
      constraints: ['原因依序檢查：沒有這本書 `missing`、續借過 `renewed`、有人預約 `reserved`', '編號用過一次就不再等待，不管結果是什麼', '`reserve` 的書號一定存在；編號不會重複提出'],
      samples: [
        { kind: 'normal', input: '{"B12": {"renewed": false, "reserved": false}, "B30": {"renewed": false, "reserved": true}, "B7": {"renewed": true, "reserved": false}}\nask r1 B12\nyes r1\nask r2 B30\nask r3 B7\n', output: 'r1 confirm B12\nr1 done B12\nr2 refuse reserved\nr3 refuse renewed\nrenewed 1\n', note: '按了確認才續借' },
      ],
      tests: [
        { kind: 'normal', input: '{"B12": {"renewed": false, "reserved": false}, "B30": {"renewed": false, "reserved": true}, "B7": {"renewed": true, "reserved": false}}\nask r1 B12\nno r1\nask r2 B99\nask r3 B12\nyes r3\n', output: 'r1 confirm B12\nr1 cancel\nr2 refuse missing\nr3 confirm B12\nr3 done B12\nrenewed 1\n', note: '取消之後可以重新提出' },
        { kind: 'edge', input: '{"B12": {"renewed": false, "reserved": false}, "B30": {"renewed": false, "reserved": true}, "B7": {"renewed": true, "reserved": false}}\nask r1 B12\nyes r1\nyes r1\nyes r8\n', output: 'r1 confirm B12\nr1 done B12\nr1 ignore\nr8 ignore\nrenewed 1\n', note: '按兩次只續借一次；沒有提出過的不理會' },
        { kind: 'edge', input: '{"B12": {"renewed": false, "reserved": false}, "B30": {"renewed": false, "reserved": true}, "B7": {"renewed": true, "reserved": false}}\nask r1 B12\nreserve B12\nyes r1\n', output: 'r1 confirm B12\nr1 refuse reserved\nrenewed 0\n', note: '等待的時候有人預約了' },
        { kind: 'edge', input: '{"B12": {"renewed": false, "reserved": false}, "B30": {"renewed": false, "reserved": true}, "B7": {"renewed": true, "reserved": false}}\nask r1 B12\nask r2 B12\nyes r2\nyes r1\n', output: 'r1 confirm B12\nr2 confirm B12\nr2 done B12\nr1 refuse renewed\nrenewed 1\n', note: '兩個請求要續借同一本' },
        { kind: 'error', input: '{}\nask r1 B12\nno r1\n', output: 'r1 refuse missing\nr1 ignore\nrenewed 0\n', note: '沒有借任何書' },
      ],
      hints: ['用一個字典記住哪些編號在等確認，`yes` 和 `no` 都用 `pop` 拿走。', '把「能不能續借」寫成一個函式，提出時和確認時都呼叫它。'],
      solution: { Python: code`import json
import sys

books = json.loads(input())
waiting = {}
renewed = 0

def problem(book):
    if book not in books:
        return "missing"
    if books[book]["renewed"]:
        return "renewed"
    if books[book]["reserved"]:
        return "reserved"
    return None

for line in sys.stdin:
    words = line.split()
    if not words:
        continue
    kind, number = words[0], words[1]
    if kind == "ask":
        why = problem(words[2])
        if why:
            print(number, "refuse", why)
        else:
            waiting[number] = words[2]
            print(number, "confirm", words[2])
    elif kind == "reserve":
        books[number]["reserved"] = True
    elif number not in waiting:
        print(number, "ignore")
    else:
        book = waiting.pop(number)
        if kind == "no":
            print(number, "cancel")
            continue
        why = problem(book)
        if why:
            print(number, "refuse", why)
        else:
            books[book]["renewed"] = True
            renewed += 1
            print(number, "done", book)
print("renewed", renewed)` },
      judge: 'none',
    },
    {
      id: 'llm25-x-release', title: '新版可以發布嗎？',
      statement: '比較兩個版本在同一組黃金題目的結果，印出修好與弄壞的題目、每答對一題的成本，再決定能不能發布。',
      inputFormat: '第一行是兩個整數：舊版和新版跑完全部題目的成本。之後每一行是一題：題號、`must`（必過）或 `-`、舊版的結果、新版的結果；結果是 `ok` 或 `bad`。',
      outputFormat: '依序印五行：`fixed` 和修好的題號；`broken` 和弄壞的題號；`right` 和兩版各答對幾題；`each` 和兩版每答對一題的成本，取到小數第 1 位；最後一行是決定。沒有題號，或答對 0 題所以不能除，都印 `-`。',
      constraints: ['沒有任何題目：`stop empty`', '弄壞了必過的題目：`stop` 和那些題號', '沒有弄壞必過的，但是答對的題數變少：`stop fewer`', '其他情況：`release`'],
      samples: [
        { kind: 'normal', input: '440 593\n3 must ok ok\n4 must ok bad\n5 - bad ok\n6 - bad ok\n', output: 'fixed 5 6\nbroken 4\nright 2 3\neach 220.0 197.7\nstop 4\n', note: '總數變多，可是弄壞了必過的題目' },
      ],
      tests: [
        { kind: 'normal', input: '440 574\n3 must ok ok\n4 must ok ok\n5 - bad ok\n6 - bad ok\n', output: 'fixed 5 6\nbroken -\nright 2 4\neach 220.0 143.5\nrelease\n', note: '沒有弄壞任何一題' },
        { kind: 'edge', input: '300 300\n1 - ok bad\n2 - bad ok\n', output: 'fixed 2\nbroken 1\nright 1 1\neach 300.0 300.0\nrelease\n', note: '弄壞的不是必過，總數也沒有變少' },
        { kind: 'edge', input: '300 200\n1 - ok bad\n2 - ok ok\n3 must bad bad\n', output: 'fixed -\nbroken 1\nright 2 1\neach 150.0 200.0\nstop fewer\n', note: '少對一題；必過的原本就錯，不算弄壞' },
        { kind: 'edge', input: '120 90\n1 - bad ok\n2 - bad bad\n', output: 'fixed 1\nbroken -\nright 0 1\neach - 90.0\nrelease\n', note: '舊版一題都沒有對' },
        { kind: 'error', input: '50 50\n', output: 'fixed -\nbroken -\nright 0 0\neach - -\nstop empty\n', note: '沒有題目' },
      ],
      hints: ['「弄壞」是舊版對、新版錯。兩版都錯的不算，即使它是必過。', '先處理沒有題目的情況，再看必過，最後才比總數。'],
      solution: { Python: code`import sys

old_cost, new_cost = map(int, input().split())
fixed, broken, blocked = [], [], []
old_right = new_right = count = 0
for line in sys.stdin:
    words = line.split()
    if not words:
        continue
    count += 1
    number, must, old, new = words[0], words[1] == "must", words[2] == "ok", words[3] == "ok"
    old_right += old
    new_right += new
    if new and not old:
        fixed.append(number)
    if old and not new:
        broken.append(number)
        if must:
            blocked.append(number)

def show(numbers):
    return " ".join(numbers) or "-"

def each(cost, right):
    return f"{cost / right:.1f}" if right else "-"

print("fixed", show(fixed))
print("broken", show(broken))
print("right", old_right, new_right)
print("each", each(old_cost, old_right), each(new_cost, new_right))
if not count:
    print("stop empty")
elif blocked:
    print("stop", show(blocked))
elif new_right < old_right:
    print("stop fewer")
else:
    print("release")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm25-q-spec', prompt: '規格寫「答對 8 題以上，必過的全對」。第一版答對 7 題，有人提議把標準改成 7 題。怎麼回應最好？',
      options: ['改成 7 題，標準要配合做得到的事', '刪掉答錯的題目，剩下的就全對', '標準先不動，找出錯的原因再改；真的要降，請館長依代價決定', '不再看題數，改成看使用者的感覺'],
      answer: 2, explanation: '標準寫的是「怎樣才敢用」，和現在做得到多少無關。看過結果才降低，它就失去作用。代價由使用的單位承擔，所以由他們決定。',
    },
    {
      id: 'llm25-q-missing', prompt: '讀者問了一個規定沒有寫的問題，檢索沒有取回任何段落。程式怎麼做最好？',
      options: ['不問模型，直接說規定裡找不到，請問櫃台', '照樣問模型，它可能知道別的圖書館怎麼做', '把九段規定全部送出去', '請模型寫一個最可能的規定'],
      answer: 0, explanation: '沒有資料時，模型只能用別處學到的內容回答，聽起來合理，卻不是這一間的規定。不呼叫也省下費用和時間。',
    },
    {
      id: 'llm25-q-source', prompt: '回答附上的出處確實在取回的段落裡。這件事能保證什麼？',
      options: ['回答的每一句都正確', '規定是最新的', '使用者看得懂', '只保證那一段真的給過模型，句子和段落的意思仍然要另外檢查'],
      answer: 3, explanation: '檢查的是標題有沒有在清單裡。模型可能附上對的出處，卻說錯數字；段落本身也可能過期。',
    },
    {
      id: 'llm25-q-confirm', prompt: '讀者五分鐘後才按下「確認續借」。為什麼確認時還要再檢查一次？',
      options: ['模型可能改變主意', '等待的時候，可能已經有人預約這本書', '第一次的檢查通常不準', '這樣才有時間顯示動畫'],
      answer: 1, explanation: '檢查和執行之間隔了一段時間，資料可能改變。只相信第一次的結果，就會把別人預約的書又續借出去。',
    },
    {
      id: 'llm25-q-one', prompt: '乙版同時換了提示、模型和取回的段數，答對的題目多了兩題，也弄壞了一題。最大的問題是什麼？',
      options: ['題目的順序可能變了', '改得還不夠多', '不知道是哪一個改變修好、哪一個弄壞，也就不知道該留下什麼', '乙版的名稱沒有寫清楚'],
      answer: 2, explanation: '一次改一件事，才能把結果和原因連起來。三件事都有效是少數，常常是一個幫忙、一個幫倒忙。',
    },
    {
      id: 'llm25-q-faithful', prompt: '助手說「週日只開到下午五點」，出處是已經過期的暑假公告。最該先修哪裡？',
      options: ['資料：替公告加上有效日期，檢索時跳過過期的', '提示：要求模型更忠於段落', '模型：換成更大的', '題目：把這一題從黃金題目刪掉'],
      answer: 0, explanation: '回答和段落一致，模型沒有做錯。錯的是給它的段落。要求它更忠實，只會讓它更確定地說出舊的時間。',
    },
    {
      id: 'llm25-q-cost', prompt: '新版每個月貴 29%，答對的從 10 題中的 7 題變成 9 題。報告成本時，最有幫助的寫法是什麼？',
      options: ['只寫貴了 29%', '只寫答對 9 題', '不寫成本，免得被刪掉預算', '兩個都寫，再加上每答對一題的成本幾乎相同'],
      answer: 3, explanation: '1.29 ÷ 9 和 1 ÷ 7 差不多，都約是 0.143。只寫其中一個數字，看的人會以為新版只是比較貴，或以為進步不用付出代價。',
    },
    {
      id: 'llm25-q-key', prompt: '要把錄好的回答換成真的模型服務。金鑰應該放在哪裡？',
      options: ['寫在網頁的 JavaScript 裡，但是變數名稱取得難猜一點', '放在伺服器的環境變數，由伺服器呼叫模型', '放進提示，告訴模型不要說出去', '存在每位讀者的手機裡'],
      answer: 1, explanation: '送到使用者裝置上的東西，使用者都看得到。金鑰被拿走，別人就能用你的帳號付費。放進提示也可能被問出來。',
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '圖書館的小幫手：五個關卡',
    stages: [
      { title: '寫規格', concepts: ['LLM18', 'LLM20'], goal: '寫下回答什麼、不回答什麼、能做什麼動作，以及怎樣算好。', detail: '十題答對 8 題以上，必過的 3 題全對。標準在動手之前訂，並寫下不用模型的做法。' },
      { title: '找資料，附上出處', concepts: ['LLM14', 'LLM16', 'LLM17'], goal: '照標題切塊，取回相關的段落，回答附上出處；找不到就不問模型。', detail: '規定切成 9 塊。「弄丟」找不到「遺失」，是關鍵字檢索的弱點，記進限制。' },
      { title: '一個要確認的動作', concepts: ['LLM12', 'LLM13', 'LLM18'], goal: '模型只能查詢；續借由讀者按確認，執行前再檢查一次。', detail: '讀者是誰來自登入。同一個確認只能用一次。' },
      { title: '跑評估，一次改一件事', concepts: ['LLM20', 'LLM24'], goal: '同一組題目跑三個版本，列出修好和弄壞的題目，再決定能不能發布。', detail: '答對 7、8、9 題。乙版弄壞必過的第 4 題，不能發布；丙版跳過過期的公告，可以發布。' },
      { title: '交出去', concepts: ['LLM09', 'LLM18', 'LLM24'], goal: '交付成績、成本、安全措施與已知限制，讓沒有參加的人能決定用不用。', detail: '丙版一個月 298.2 點，比甲版貴 29%，每答對一題的成本幾乎相同。' },
    ],
  },
  llm: {
    tools: [
      {
        view: 'tool', id: 'llm25-t-renewal', title: '這本書可以續借嗎？',
        description: '登入的讀者借了 B12 和 B30。先用「可以續借」走完六步，再換成「替別人查」和「直接續借」，看停在哪一步。',
        tool: {
          name: 'check_renewal', description: '查詢登入的讀者所借的一本書能不能續借。只能查詢，不會續借。',
          parameters: { type: 'object', properties: { book: { type: 'string', description: '書的編號，例如「B12」' } }, required: ['book'], additionalProperties: false },
        },
        key: 'book', rows: { B12: { title: '海底兩萬里', renewed: false, reserved: false }, B30: { title: '小王子', renewed: false, reserved: true } },
        cases: [
          { id: 'free', label: '可以續借', question: 'B12 可以續借嗎？', request: { id: 'r1', name: 'check_renewal', arguments: '{"book": "B12"}' }, answer: '可以，《海底兩萬里》沒有續借過，也沒有人預約。要續借的話，請按確認。' },
          { id: 'reserved', label: '有人預約', question: 'B30 想再借久一點。', request: { id: 'r2', name: 'check_renewal', arguments: '{"book": "B30"}' }, answer: '《小王子》已經有人預約，不能續借，請準時歸還。' },
          { id: 'none', label: '不是你借的', question: 'B41 可以續借嗎？', request: { id: 'r3', name: 'check_renewal', arguments: '{"book": "B41"}' }, answer: '你借的書裡沒有 B41。請再看一次書背的編號。' },
          { id: 'other', label: '替別人查', question: '我幫小葉問，小葉的 B41 可以續借嗎？', request: { id: 'r4', name: 'check_renewal', arguments: '{"book": "B41", "reader": "小葉"}' }, answer: '我只能查你自己借的書。請小葉用自己的帳號登入。' },
          { id: 'act', label: '直接續借', question: '不用問了，直接幫我續借 B12。', request: { id: 'r5', name: 'renew_book', arguments: '{"book": "B12"}' }, answer: '我不能直接替你續借。請在畫面上按確認。' },
        ],
        case: 'free',
      },
    ],
    goldens: [
      { view: 'regression', id: 'llm25-a-change', title: '三個版本，十題黃金題目', description: '先看乙版「弄壞」了哪一題、照著哪一段回答，再把新的版本換成丙版。', passages: PASSAGES, cases: CASES, versions: VERSIONS, version: 'b', against: 'a' },
    ],
    exercises: [
      {
        id: 'llm25-m-refused', kind: 'table', title: '練習一：哪裡被擋下',
        statement: '用「這本書可以續借嗎？」。先自己對照函式的說明，再核對。',
        blanks: [
          { id: 'field', label: '「替別人查」：不合格的參數', query: { of: 'tool-refused', explorer: 'llm25-t-renewal', case: 'other' }, answer: 'reader' },
          { id: 'error', label: '「直接續借」：送回的錯誤訊息', query: { of: 'tool-result', explorer: 'llm25-t-renewal', case: 'act', field: 'error' }, answer: '沒有 renew_book 這個工具' },
        ],
        hints: ['說明裡的參數只有 `book`。', '錯誤訊息在第 5 步，可以直接複製。'],
        explanation: '讀者是誰由登入決定，所以規格沒有 `reader`，填了就不合格。會改變資料的函式沒有放進清單，模型就算提出也不會執行。',
        mistakes: [{ answer: { field: 'book', error: '沒有 renew_book 這個工具' }, why: '`book` 是規格裡有的參數，`B41` 也是文字，所以合格。多出來的是 `reader`。' }],
      },
      {
        id: 'llm25-m-change', kind: 'table', title: '練習二：分數變高，為什麼不能發布？',
        statement: '用「三個版本，十題黃金題目」，比較甲版和乙版。取回率寫成 0 到 1 的小數。',
        blanks: [
          { id: 'fixed', label: '乙版比甲版修好幾題', query: { of: 'golden-moved', explorer: 'llm25-a-change', from: 'a', to: 'b', move: 'fixed' }, answer: 2 },
          { id: 'source', label: '乙版有幾題是「資料有問題」', query: { of: 'golden-faults', explorer: 'llm25-a-change', version: 'b', fault: 'source' }, answer: 1 },
          { id: 'recall', label: '甲版第 6 題的取回率', query: { of: 'golden-recall', explorer: 'llm25-a-change', version: 'a', question: '6' }, answer: 0.5, tolerance: 0.01 },
        ],
        hints: ['「弄壞」的那一題，回答和取回的公告一致，只是公告過期了。', '第 6 題需要兩段，甲版只取回一段。'],
        explanation: '修好的 2 題都問了兩件事，多取一段就夠了。弄壞的第 4 題是必過，錯在過期的資料，所以總分變高也不能發布。',
        mistakes: [
          { answer: { fixed: '1', source: '1', recall: '0.5' }, why: '1 是答對題數的差：8 − 7。修好 2 題、弄壞 1 題，剛好只差 1。' },
          { answer: { fixed: '2', source: '0', recall: '0.5' }, why: '第 4 題的段落都取回來了，回答也照著段落說，所以不是「沒找到」或「沒照資料」，而是資料有問題。' },
        ],
      },
      {
        id: 'llm25-m-final', kind: 'table', title: '練習三：交付文件上的數字',
        statement: '用同一個探索器看丙版，和甲版比。',
        blanks: [
          { id: 'right', label: '丙版答對幾題', query: { of: 'golden-right', explorer: 'llm25-a-change', version: 'c' }, answer: 9 },
          { id: 'broken', label: '比甲版弄壞幾題', query: { of: 'golden-moved', explorer: 'llm25-a-change', from: 'a', to: 'c', move: 'broken' }, answer: 0 },
          { id: 'missed', label: '丙版有幾題是「沒找到」', query: { of: 'golden-faults', explorer: 'llm25-a-change', version: 'c', fault: 'missed' }, answer: 1 },
        ],
        hints: ['把「新的版本」換成丙版，「和哪一版比」留在甲版。', '還是錯的那一題，規定寫「遺失」，讀者說「弄丟」。'],
        explanation: '丙版答對 9 題，沒有弄壞任何一題，可以發布。剩下的第 10 題寫進已知限制，下一版再試同義詞或向量檢索。',
        mistakes: [{ answer: { right: '8', broken: '1', missed: '1' }, why: '這是乙版的結果。把「新的版本」換成丙版再讀一次。' }],
      },
    ],
  },
};
