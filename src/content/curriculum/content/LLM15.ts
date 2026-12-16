import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM15 向量檢索. A python-code + llm-explorer lesson (embedding-space: the vector-space explorer of LLM-0 and the graph walk of LLM-3c,
 * docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H): top-k by cosine, looking at all against walking a graph of neighbours, metadata, and
 * recall@k. The book vectors and the points are the course's own (示意資料); the points were picked so that the difference between the widths can
 * be seen, which the lesson says. Cost is the number of distances, never seconds. The walk is one layer, not the whole of HNSW. The programs use
 * the standard library only and were run to produce the outputs written here. tests/llm15-facts.test.ts holds the prose to the engine.
 *
 * Source: Malkov and Yashunin 2016 (arXiv 1603.09320) for HNSW (docs/curriculum/LLM10_APPLICATION_ENGINES.md §10).
 */
export const LLM15: LessonContent = {
  lessonId: 'LLM15',
  motivation: '圖書館把 100 萬段書籍簡介變成向量，讀者每問一次，程式就和 100 萬個向量各比一次。答案是對的，可是等太久。有一種做法只看其中一小部分，就能找到幾乎一樣的結果。「幾乎」是多少？這一課教你找得快，也教你量出漏掉了多少。',
  sections: [
    {
      id: 'llm15-index', title: '先把資料整理成索引',
      blocks: [
        { type: 'p', text: 'LLM14 每次發問都重新算每一段的向量。資料不變時，向量也不會變，所以先算好存起來，發問時只算問題的向量。存好的這一份就是索引，每一筆有四樣東西：' },
        { type: 'table', head: ['內容', '例子', '用途'], rows: [
          ['編號', '`b17`', '更新、刪除、寫出處'],
          ['向量', '`[0.12, -0.40, …]`', '比較相似度'],
          ['原文', '「太空人在月球上種菜的故事」', '放進提示'],
          ['metadata', '類別、年份、誰可以看', '過濾'],
        ] },
        { type: 'list', items: [
          '問題和文件要用同一個 embedding 模型。不同模型的向量，數字不能互相比較。',
          '換了模型，全部的文件都要重新算一次。把模型的名稱和版本一起存下來。',
          '向量很占空間。100 萬筆、每筆 768 維、每個數字 4 bytes，就要 3.07 GB。',
        ] },
      ],
    },
    {
      id: 'llm15-topk', title: 'top-k：全部算一次',
      blocks: [
        { type: 'p', text: '最直接的做法是暴力搜尋：問題和每一筆都算一次相似度，留下最高的 k 筆。結果一定正確，因為沒有漏掉任何一筆。' },
        { type: 'example', id: 'llm15-s-books' },
        { type: 'p', text: '用 Python 寫時有一個常見的技巧：存進索引之前，先把每個向量除以自己的長度。長度都變成 1 之後，內積就等於餘弦相似度，每次發問少算很多。' },
        { type: 'example', id: 'llm15-e-topk' },
        { type: 'callout', tone: 'note', title: '最高分，不等於真的相關', text: '搜尋一定會給你 k 筆，就算資料裡根本沒有相關的內容。可以設一個最低分數，但是分數的範圍每個模型不同，要用自己的問題試出來。' },
      ],
    },
    {
      id: 'llm15-graph', title: '走鄰近圖：只看一部分',
      blocks: [
        { type: 'p', text: '資料很多時，可以先把每一筆和它附近的幾筆連起來，變成一張鄰近圖。找的時候從一個起點出發，看看鄰居裡誰離問題比較近，就走過去，一直走到附近沒有更近的為止。' },
        { type: 'example', id: 'llm15-g-walk' },
        { type: 'p', text: '選「查詢 1」、記住 3 個，走 4 步就停了，只算了 8 次，卻漏掉 P34，拿到比較遠的 P6。它停在附近看起來最好的地方，不知道再繞過去還有更近的。改成記住 6 個，多走幾步，3 個就都找到了。' },
        { type: 'p', text: '這種「可能漏掉一點，但是快很多」的做法叫做近似最近鄰（ANN）。最常用的 HNSW 就是鄰近圖，而且有很多層：上面的層點很少、一步跳得很遠，先很快走到附近；最底下的層有全部的點，再仔細找。探索器只有最底下那一層。' },
        { type: 'table', head: ['HNSW 的設定', '意思', '調大的結果'], rows: [
          ['`M`', '每個點連幾個鄰居', '比較不會漏掉，索引變大'],
          ['`efConstruction`', '建索引時記住幾個候選', '圖比較好，建得比較久'],
          ['`efSearch`', '搜尋時記住幾個候選', '比較不會漏掉，搜尋變慢'],
        ] },
        { type: 'p', text: '探索器的「記住幾個候選」就是 `efSearch`。它不用重建索引就能改，所以通常最先調它。' },
      ],
    },
    {
      id: 'llm15-recall', title: 'recall@k：漏掉多少',
      blocks: [
        { type: 'p', text: '用暴力搜尋的結果當標準答案。真正最近的 k 筆裡，近似搜尋找到了幾筆，除以 k，就是 recall@k。多試幾個問題再平均：' },
        { type: 'table', head: ['記住幾個', '平均 recall@3', '平均算幾次距離'], rows: [
          ['3', '67%', '10.8'],
          ['6', '92%', '15.8'],
          ['12', '100%', '20.5'],
          ['全部都算', '100%', '40.0'],
        ] },
        { type: 'p', text: '下面用 Python 走同一張圖，數字和探索器相同。這些點是課程挑過的，讓差別看得清楚。你的資料會有不同的數字，一定要自己量。' },
        { type: 'example', id: 'llm15-e-graph' },
        { type: 'callout', tone: 'warning', title: '有兩種 recall，不要混在一起', text: '這裡比的是「和暴力搜尋一不一樣」，只能看出索引漏了多少。另一種比的是「人標出來的相關段落找到了幾段」，才看得出 embedding 和切法好不好。前一種是 100%，後一種仍然可能很差。' },
        { type: 'p', text: '課程比的是算了幾次距離，因為每一台電腦都會得到相同的數字。在自己的系統上，還要量真正的時間，並看最慢的那 5% 要等多久，不要只看平均。' },
      ],
    },
    {
      id: 'llm15-filter', title: 'metadata：先過濾，還是先搜尋？',
      blocks: [
        { type: 'p', text: '讀者常常有條件，例如「只要 2020 年以後的童書」。條件存在 metadata 裡。過濾和搜尋的順序會改變結果：' },
        { type: 'example', id: 'llm15-e-filter' },
        { type: 'table', head: ['順序', '優點', '要小心'], rows: [
          ['先過濾，再搜尋', '一定拿得到 k 筆（只要符合的有那麼多）', '符合的很少時，鄰近圖會斷掉，要改用暴力搜尋'],
          ['先搜尋，再過濾', '不用改索引', '可能不足 k 筆，甚至一筆都沒有'],
        ] },
        { type: 'p', text: '誰可以看哪份文件，也是 metadata。這種條件要在搜尋時就套用，不能等取回之後才處理。' },
        { type: 'p', text: '向量資料庫把這些事情包在一起：存向量和 metadata、建索引、過濾、更新和刪除。已經在用 PostgreSQL 的話，可以加裝 pgvector；FAISS 則是只負責搜尋的函式庫，原文和 metadata 要自己存。' },
      ],
    },
    {
      id: 'llm15-choose', title: '什麼時候需要 ANN？',
      blocks: [
        { type: 'p', text: '先從暴力搜尋開始。它不會漏掉、不用調設定，刪除一筆也很簡單。幾千到幾萬筆時，通常已經夠快。等到真的量到太慢，再換成 ANN：' },
        { type: 'list', ordered: true, items: [
          '準備一組真實的問題，用暴力搜尋算出標準答案，存起來。',
          '建立 ANN 索引，量 recall@k 和花費的時間。',
          '調 `efSearch`，找到夠準又夠快的最小值。',
          '資料增加很多，或換了 embedding 模型，就重新量一次。',
        ] },
        { type: 'callout', tone: 'tip', title: '保留暴力搜尋的程式', text: '它是標準答案的來源。之後每一次調整，都要靠它才知道漏掉了多少。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm15-e-topk', title: '先正規化，再用內積找 top-k',
      description: '向量只有 3 維，方便看。把問題的向量改成 `[0, 1, 1]`，看排名怎麼變。',
      code: { Python: code`import heapq
import math

BOOKS = {
    '月球種菜日記': [3, 4, 0],
    '火箭怎麼飛': [5, 1, 0],
    '陽台小菜園': [0, 6, 1],
    '章魚的九個腦': [1, 1, 7],
}

def unit(v):
    """長度變成 1，方向不變。"""
    size = math.sqrt(sum(x * x for x in v))
    return [x / size for x in v]

index = {name: unit(v) for name, v in BOOKS.items()}     # 只做一次

def top_k(question, k):
    q = unit(question)
    scores = ((sum(a * b for a, b in zip(q, v)), name) for name, v in index.items())
    return heapq.nlargest(k, scores)                     # 不用把全部排序

for score, name in top_k([1, 1, 0], 2):
    print(f'{score:.3f}', name)
print('每次發問算幾次：', len(index))` },
      output: "0.990 月球種菜日記\n0.832 火箭怎麼飛\n每次發問算幾次： 4\n",
    },
    {
      id: 'llm15-e-graph', title: '走一張鄰近圖，量 recall@3',
      description: '和探索器同樣的 40 個點、4 個查詢。把 `WIDTHS` 加上 20，看 recall 還會不會增加。',
      code: { Python: code`POINTS = [(5, 47), (22, 44), (53, 89), (12, 27), (54, 13), (20, 32), (58, 39), (79, 42), (49, 77), (10, 14),
          (64, 68), (91, 79), (72, 73), (8, 60), (9, 90), (81, 81), (21, 57), (92, 66), (91, 30), (60, 29),
          (14, 76), (30, 81), (95, 10), (42, 50), (51, 24), (19, 94), (55, 70), (67, 57), (35, 7), (70, 90),
          (70, 44), (84, 22), (29, 91), (33, 56), (45, 67), (85, 5), (34, 69), (81, 64), (29, 38), (68, 16)]
QUERIES = [(29, 44), (26, 63), (58, 44), (44, 40)]
LINKS, K, WIDTHS = 2, 3, (3, 6, 12)

def distance(a, b):
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2

def exact(q, k):
    return sorted(range(len(POINTS)), key=lambda i: distance(POINTS[i], q))[:k]

graph = {i: set() for i in range(len(POINTS))}
for i, p in enumerate(POINTS):
    for j in exact(p, LINKS + 1)[1:]:             # 第一個是自己
        graph[i].add(j)
        graph[j].add(i)

def walk(q, width):
    seen = {0}                                    # 算過距離的點
    best = waiting = [(distance(POINTS[0], q), 0)]
    while waiting:
        here, waiting = waiting[0], waiting[1:]
        if len(best) >= width and here[0] > best[-1][0]:
            break                                 # 剩下的都比手上的遠
        new = [(distance(POINTS[j], q), j) for j in graph[here[1]] - seen]
        seen |= {j for _, j in new}
        waiting = sorted(waiting + new)
        best = sorted(best + new)[:width]
    return [i for _, i in best[:K]], len(seen)

for width in WIDTHS:
    recalls, counts = [], []
    for q in QUERIES:
        found, count = walk(q, width)
        recalls.append(len(set(found) & set(exact(q, K))) / K)
        counts.append(count)
    print(f'記住 {width:2} 個：recall@{K} = {sum(recalls) / len(QUERIES):.3f}，平均算 {sum(counts) / len(QUERIES)} 次')
print('全部都算：', len(POINTS), '次')` },
      output: "記住  3 個：recall@3 = 0.667，平均算 10.75 次\n記住  6 個：recall@3 = 0.917，平均算 15.75 次\n記住 12 個：recall@3 = 1.000，平均算 20.5 次\n全部都算： 40 次\n",
    },
    {
      id: 'llm15-e-filter', title: '過濾的順序',
      description: '同樣要 2 本童書。先搜尋再過濾時，前 2 名裡只有 1 本是童書。把 `k` 改成 3 再看。',
      code: { Python: code`# 已經照相似度由高到低排好：(書名, metadata)
RANKED = [
    ('火箭工程導論', {'kind': '成人', 'year': 2021}),
    ('月球種菜日記', {'kind': '童書', 'year': 2022}),
    ('太空站的一天', {'kind': '童書', 'year': 2015}),
    ('行星的秘密', {'kind': '童書', 'year': 2023}),
]

def match(meta, kind, since):
    return meta['kind'] == kind and meta['year'] >= since

def filter_first(k, **want):
    return [name for name, meta in RANKED if match(meta, **want)][:k]

def search_first(k, **want):
    return [name for name, meta in RANKED[:k] if match(meta, **want)]

want = {'kind': '童書', 'since': 2020}
print('先過濾：', filter_first(2, **want))
print('先搜尋：', search_first(2, **want))` },
      output: "先過濾： ['月球種菜日記', '行星的秘密']\n先搜尋： ['月球種菜日記']\n",
    },
  ],
  exercises: [
    {
      id: 'llm15-x-topk', title: '過濾之後的 top-k',
      statement: '在一個類別裡，找出和問題餘弦相似度最高的 k 筆。',
      inputFormat: '第一行是 k 和類別，用空白分開；類別是 `*` 時不過濾。第二行是問題的向量，整數用空白分開。之後每一行是一筆資料：編號、類別、向量。',
      outputFormat: '每筆印一行：編號和相似度（小數 3 位），由高到低。最後一行印 `compared` 和算了幾次相似度。',
      constraints: ['先過濾，再計算；不符合的不算', '相似度先四捨五入到小數第 6 位再比較；相同時，先出現的排前面', '符合的不到 k 筆時，全部印出來', '任何一個向量全部是 0 時，相似度是 0'],
      samples: [
        { kind: 'normal', input: '2 kids\n1 1 0\na kids 3 4 0\nb adult 1 1 0\nc kids 5 1 0\nd kids 0 0 2\n', output: 'a 0.990\nc 0.832\ncompared 3\n', note: 'b 的分數最高，但是類別不對' },
      ],
      tests: [
        { kind: 'normal', input: '1 *\n0 2\na x 1 0\nb y 1 3\n', output: 'b 0.949\ncompared 2\n', note: '不過濾' },
        { kind: 'edge', input: '3 x\n1 0\na x 2 0\nb x 5 0\nc y 1 0\n', output: 'a 1.000\nb 1.000\ncompared 2\n', note: '方向相同就同分；符合的只有 2 筆' },
        { kind: 'edge', input: '2 *\n1 0\na x -1 0\nb x 0 0\nc x 0 4\n', output: 'b 0.000\nc 0.000\ncompared 3\n', note: '相反方向是負的；全部是 0 的算 0' },
        { kind: 'error', input: '2 toys\n1 1\na x 1 1\n', output: 'compared 0\n', note: '沒有符合的資料' },
      ],
      hints: ['`sorted` 會保持同分的原本順序，用 `key=lambda r: -r[1]` 就好。', '長度是 0 時先處理，才不會除以 0。'],
      solution: { Python: code`import math
import sys

k, kind = input().split()
k = int(k)
q = [int(x) for x in input().split()]

def cosine(a, b):
    size = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))
    return round(sum(x * y for x, y in zip(a, b)) / size, 6) if size else 0.0

rows = []
for line in sys.stdin:
    words = line.split()
    if not words or (kind != "*" and words[1] != kind):
        continue
    rows.append((words[0], cosine(q, [int(x) for x in words[2:]])))
for name, score in sorted(rows, key=lambda r: -r[1])[:k]:
    print(name, f"{score:.3f}")
print("compared", len(rows))` },
      judge: 'none',
    },
    {
      id: 'llm15-x-recall', title: '算出 recall@k',
      statement: '比較近似搜尋和暴力搜尋的結果，算出每個問題的 recall@k 與平均。',
      inputFormat: '第一行是 k。之後每一行是一個問題，用 `|` 分成兩邊：左邊是暴力搜尋的編號，右邊是近似搜尋的編號，都由近到遠，用空白分開。',
      outputFormat: '每個問題印找到幾個和 k，例如 `2/3`；有漏掉的，後面接 `miss` 和漏掉的編號（照左邊的順序）。最後一行印 `recall` 和平均（小數 3 位）。',
      constraints: ['兩邊都只看前 k 個', '右邊可能不到 k 個', '順序不同沒有關係，只看有沒有找到', '左邊一定至少有 k 個；沒有問題時印 `recall 0.000`'],
      samples: [
        { kind: 'normal', input: '3\n7 2 9 4|7 9 5\n1 8 3|3 8 1\n', output: '2/3 miss 2\n3/3\nrecall 0.833\n', note: '第二題的順序不同，仍然是 3/3' },
      ],
      tests: [
        { kind: 'normal', input: '1\n5 6|6 5\n5 6|5 6\n', output: '0/1 miss 5\n1/1\nrecall 0.500\n', note: '只看前 1 個' },
        { kind: 'edge', input: '2\n4 1 3|4 3 1\n10 1|1\n', output: '1/2 miss 1\n1/2 miss 10\nrecall 0.500\n', note: '排在 k 之後的不算；右邊只有 1 個' },
        { kind: 'edge', input: '2\n3 4|\n', output: '0/2 miss 3 4\nrecall 0.000\n', note: '什麼都沒有找到' },
        { kind: 'error', input: '5\n', output: 'recall 0.000\n', note: '沒有任何問題' },
      ],
      hints: ['先用 `|` 切開，再各自用 `split()`；右邊可以是空的。', '右邊先取前 k 個再變成集合，順序才不會弄錯。'],
      solution: { Python: code`import sys

k = int(input())
total = count = 0
for line in sys.stdin:
    if "|" not in line:
        continue
    exact, found = (side.split()[:k] for side in line.split("|"))
    miss = [x for x in exact if x not in set(found)]
    hit = k - len(miss)
    print(f"{hit}/{k}", *(["miss"] + miss if miss else []))
    total += hit
    count += 1
print(f"recall {total / (k * count) if count else 0:.3f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm15-q-model', prompt: '文件用甲模型算向量，問題改用比較新的乙模型。結果會怎樣？',
      options: ['更準，因為乙比較新', '排名沒有意義，文件要用乙重新算過', '只有分數變小，排名不變', '程式一定會報錯'],
      answer: 1, explanation: '兩個模型的向量不在同一個空間，數字不能比較。維度剛好相同時，程式甚至不會報錯。',
    },
    {
      id: 'llm15-q-unit', prompt: '存進索引之前，為什麼先把每個向量的長度變成 1？',
      options: ['讓向量占的空間變成一半', '讓每個向量都相同', '讓搜尋不會漏掉', '之後只算內積，就等於餘弦相似度'],
      answer: 3, explanation: '餘弦相似度是內積除以兩個長度。長度都是 1 時，除法可以省略。',
    },
    {
      id: 'llm15-q-ann', prompt: '近似最近鄰索引用什麼換來速度？',
      options: ['可能漏掉一些真正最近的結果', '向量的維度變少', '一定要用顯示卡', '每次發問都重建索引'],
      answer: 0, explanation: '它只看一部分的點，所以快，也所以可能漏掉。漏掉多少要用 recall@k 量出來。',
    },
    {
      id: 'llm15-q-recall', prompt: '暴力搜尋的前 4 名是 a、b、c、d，近似搜尋給了 b、a、e、d。recall@4 是多少？',
      options: ['50%', '100%', '75%', '25%'],
      answer: 2, explanation: '找到 a、b、d，漏掉 c，是 3 ÷ 4。順序不同不影響 recall。',
    },
    {
      id: 'llm15-q-ef', prompt: 'recall@10 只有 80%，又不想重建索引。最先試什麼？',
      options: ['調大 `efSearch`', '調大 `M`', '調大 `efConstruction`', '減少文件'],
      answer: 0, explanation: '`efSearch` 是搜尋時記住的候選數，可以直接改。另外兩個是建索引時用的，改了要重建。',
    },
    {
      id: 'llm15-q-filter', prompt: '要 5 本童書。程式先取最相似的 5 本，再去掉不是童書的。可能發生什麼？',
      options: ['拿到超過 5 本', '拿到的不到 5 本，甚至一本都沒有', '拿到的順序會相反', '永遠剛好 5 本'],
      answer: 1, explanation: '前 5 名裡可能大多不是童書。先過濾再搜尋，或多取一些再過濾。',
    },
    {
      id: 'llm15-q-two', prompt: '索引的 recall@5 和暴力搜尋相比是 100%，讀者卻說找到的書不相關。最可能的原因是什麼？',
      options: ['索引漏掉太多', '`efSearch` 太小', 'embedding 或文件的切法不適合，暴力搜尋的結果本來就不好', 'recall 算錯了，不可能是 100%'],
      answer: 2, explanation: '這種 recall 只比較「和暴力搜尋一不一樣」。標準答案本身不好，索引再準也沒有用。',
    },
    {
      id: 'llm15-q-small', prompt: '學校的公告有 300 段，現在用暴力搜尋，幾乎不用等。要不要換成 HNSW？',
      options: ['要，HNSW 一定比較準', '要，暴力搜尋會漏掉', '要，不然不能用 metadata', '先不用：暴力搜尋正確、簡單，也夠快'],
      answer: 3, explanation: 'ANN 解決的是資料太多、太慢的問題。沒有這個問題時，它只會多出設定和漏掉的可能。',
    },
  ],
  llm: {
    embeddings: [
      {
        id: 'llm15-s-books', title: '六本書的簡介，找最相近的',
        description: '六段簡介和兩個問題的向量（示意資料，4 維）。選一個問題，前 3 名就是 top-3。再看散布圖，有沒有看起來近、分數卻不高的？',
        space: {
          kind: 'document', dimensions: ['太空', '植物', '海洋', '冒險'],
          items: [
            { id: 'moon', text: '太空人在月球上種菜', vector: [0.7, 0.6, 0.0, 0.3] },
            { id: 'rocket', text: '火箭怎麼飛上天', vector: [0.9, 0.0, 0.0, 0.2] },
            { id: 'garden', text: '在陽台種出小菜園', vector: [0.0, 0.9, 0.0, 0.1] },
            { id: 'octopus', text: '章魚的九個腦', vector: [0.0, 0.0, 0.9, 0.1] },
            { id: 'ship', text: '少年水手的航海日記', vector: [0.0, 0.1, 0.6, 0.8] },
            { id: 'forest', text: '迷路在會發光的森林', vector: [0.1, 0.6, 0.0, 0.7] },
          ],
          queries: [
            { id: 'q-plant', text: '外太空可以種植物嗎', vector: [0.6, 0.7, 0.0, 0.0] },
            { id: 'q-sea', text: '海上的冒險故事', vector: [0.0, 0.0, 0.7, 0.6] },
          ],
        },
      },
    ],
    graphs: [
      {
        view: 'nearest', id: 'llm15-g-walk', title: '在鄰近圖上走到最近的 3 個點',
        description: '按「下一步」走到最後，看它停在哪裡。再把「記住幾個候選」改大，重走一次，比較找到幾個、算了幾次。',
        points: [
          [5, 47], [22, 44], [53, 89], [12, 27], [54, 13], [20, 32], [58, 39], [79, 42], [49, 77], [10, 14],
          [64, 68], [91, 79], [72, 73], [8, 60], [9, 90], [81, 81], [21, 57], [92, 66], [91, 30], [60, 29],
          [14, 76], [30, 81], [95, 10], [42, 50], [51, 24], [19, 94], [55, 70], [67, 57], [35, 7], [70, 90],
          [70, 44], [84, 22], [29, 91], [33, 56], [45, 67], [85, 5], [34, 69], [81, 64], [29, 38], [68, 16],
        ].map(([x, y], i) => ({ id: `P${i + 1}`, x, y })),
        links: 2, entry: 'P1',
        queries: [{ id: 'q1', label: '查詢 1', x: 29, y: 44 }, { id: 'q2', label: '查詢 2', x: 26, y: 63 }, { id: 'q3', label: '查詢 3', x: 58, y: 44 }, { id: 'q4', label: '查詢 4', x: 44, y: 40 }],
        query: 'q1', k: 3, widths: [3, 6, 12], width: 3,
      },
    ],
    exercises: [
      {
        id: 'llm15-p-top', kind: 'field', title: '練習：最相近的兩本',
        statement: '用「六本書的簡介，找最相近的」，選「海上的冒險故事」，相似度選「餘弦相似度」。',
        blank: { id: 'value', label: '前 2 名的簡介，照名次，用 | 分開', query: { of: 'nearest', explorer: 'llm15-s-books', item: 'q-sea', k: 2 }, answer: '少年水手的航海日記|章魚的九個腦' },
        hints: ['看表格的名次，不要看散布圖的距離。'],
        explanation: '問題同時有海洋和冒險。航海日記兩項都有，章魚只有海洋，所以排第二。',
        mistakes: [{ answer: { value: '章魚的九個腦|少年水手的航海日記' }, why: '章魚的「海洋」數字最大，但是幾乎沒有「冒險」，方向和問題差得比較多。' }],
      },
      {
        id: 'llm15-p-walk', kind: 'table', title: '練習：記住 3 個和 6 個',
        statement: '用「在鄰近圖上走到最近的 3 個點」的「查詢 1」。兩種設定都走到最後一步，再填。',
        blanks: [
          { id: 'found3', label: '記住 3 個：找到哪 3 個點（由近到遠，用空白分開）', query: { of: 'walk-found', explorer: 'llm15-g-walk', query: 'q1', width: 3 }, answer: 'P39 P2 P6' },
          { id: 'recall3', label: '記住 3 個：recall@3（四捨五入到小數第 2 位，或寫百分比）', query: { of: 'walk-recall', explorer: 'llm15-g-walk', query: 'q1', width: 3 }, answer: 0.67, tolerance: 0.01 },
          { id: 'count6', label: '記住 6 個：算了幾次距離', query: { of: 'walk-count', explorer: 'llm15-g-walk', query: 'q1', width: 6 }, answer: 11 },
        ],
        hints: ['最後一步才會出現 recall 和全部都算的答案。', '找到 2 個、要 3 個，就是 2 ÷ 3。'],
        explanation: '真正最近的是 P39、P2、P34。記住 3 個時拿到 P6，漏掉 P34，recall 是 2 ÷ 3。記住 6 個時多算 3 次，就全部找到。',
        mistakes: [
          { answer: { found3: 'P39 P2 P34', recall3: '0.67', count6: '11' }, why: '這是全部都算的答案。記住 3 個時，走到最後拿到的是 P6。' },
          { answer: { found3: 'P39 P2 P6', recall3: '1', count6: '11' }, why: '拿到 3 個點，但是其中 P6 不是真正最近的 3 個之一。' },
        ],
      },
    ],
  },
};
