import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM17 混合檢索與重排序. A python-code + llm-explorer lesson (rag-explorer: the hybrid explorer of LLM-3d, docs/curriculum/
 * LLM10_APPLICATION_ENGINES.md §5 H): BM25 beside vectors, the two put together by rank (RRF), a reranker over the first few, and a question
 * put again so that it can be looked up. The notices, the word list and the reranker's scores are the course's own (示意資料); BM25 and RRF are
 * worked out on the page. The programs use the standard library only and were run to produce the outputs written here.
 * tests/llm17-facts.test.ts holds the prose to the engine.
 *
 * Sources: Cormack, Clarke and Büttcher, SIGIR 2009, for RRF and its constant 60; the Elasticsearch documentation for BM25's k1 = 1.2 and
 * b = 0.75 (docs/curriculum/LLM10_APPLICATION_ENGINES.md §10).
 */
export const LLM17: LessonContent = {
  lessonId: 'LLM17',
  motivation: '印表機螢幕出現 E-502，老師問助手怎麼辦，向量檢索卻給了 E-205 的說明：兩份都在講印表機，向量幾乎一樣。改用關鍵字，E-502 馬上找到，可是問「螢幕黑黑的」又什麼都沒有。這一課讓兩種檢索一起工作，再加上一道重新排序。',
  sections: [
    {
      id: 'llm17-two', title: '兩種檢索，各有看不到的地方',
      blocks: [
        { type: 'table', head: ['', '關鍵字檢索', '向量檢索'], rows: [
          ['比什麼', '有沒有相同的詞', '意思像不像'],
          ['擅長', '代碼、型號、人名、少見的專有名詞', '換句話說、同義詞、口語'],
          ['看不到', '意思相同、用詞不同的段落', '只差一個代碼的兩段'],
        ] },
        { type: 'p', text: '先選「E-502」，再選「螢幕黑黑的」，各用「關鍵字」和「向量」排一次：' },
        { type: 'example', id: 'llm17-a-desk' },
        { type: 'p', text: '問 E-502 時，關鍵字把正確的段落排在第 1 名；向量排在第 2 名，因為詞典沒有這個代碼，兩份印表機的說明看起來差不多。問「螢幕黑黑的」時反過來：公告寫的是「投影機沒有畫面」，沒有一個詞相同，關鍵字找不到任何一段，向量卻排在第 1 名。' },
      ],
    },
    {
      id: 'llm17-bm25', title: 'BM25：哪些詞比較重要',
      blocks: [
        { type: 'p', text: '只數「有幾個詞相同」不夠好。BM25 是最常用的關鍵字分數，它多考慮了三件事：' },
        { type: 'list', items: [
          '少見的詞比較重要。只有一段寫到 E-502，這個詞就很有用；很多段都有「沒有」，用處就不大。',
          '同一個詞出現很多次，分數會增加，但是越加越少。由 `k1` 控制，常用 1.2。',
          '長的段落容易剛好出現某個詞，所以要打折。由 `b` 控制，常用 0.75。',
        ] },
        { type: 'example', id: 'llm17-e-bm25' },
        { type: 'callout', tone: 'note', title: '中文要先切成詞', text: '英文用空白就能分出詞，中文不行。探索器用詞典裡最長的詞來切，不在詞典裡的字會被略過。真正的系統要選一個中文斷詞工具，並把型號、人名加進詞典。' },
      ],
    },
    {
      id: 'llm17-rrf', title: 'RRF：用名次合併',
      blocks: [
        { type: 'p', text: '兩種分數不能直接相加：BM25 可以是 2.571，餘弦相似度最多是 1。倒數排名融合（RRF）不看分數，只看名次。每一份排名裡的第 r 名，得到 1 ÷ (60 + r)；兩份都有就相加，沒有找到就是 0。' },
        { type: 'p', text: '「E-502」的正確段落在關鍵字是第 1 名、向量是第 2 名：1 ÷ 61 + 1 ÷ 62 = 0.0325。E-205 是第 3 名和第 1 名：1 ÷ 63 + 1 ÷ 61 = 0.0323。兩邊都不錯的段落，贏過只有一邊很好的段落。' },
        { type: 'example', id: 'llm17-e-rrf' },
        { type: 'p', text: '60 這個數字讓前幾名的差距不會太大，原本的論文用它，很多系統也沿用。它不是關鍵的設定，通常先不用改。' },
      ],
    },
    {
      id: 'llm17-rerank', title: '重排序：請更仔細的模型再看一次',
      blocks: [
        { type: 'p', text: '問「投影機播影片沒有聲音」，正確的是「喇叭沒有聲音」。可是關鍵字和向量都把「投影機沒有畫面」排在第 1 名，因為它也有投影機、也寫了沒有。融合兩份同樣的錯誤，結果還是錯的。' },
        { type: 'table', head: ['', '向量檢索的模型', '重排序的模型（cross-encoder）'], rows: [
          ['怎麼看', '問題和段落各自變成向量，再比較', '問題和段落放在一起讀，給一個分數'],
          ['事先算好', '段落的向量可以先算好', '不行，每一個問題都要重新讀'],
          ['適合', '從幾百萬段裡挑出幾十段', '把幾十段排得更準'],
        ] },
        { type: 'p', text: '所以兩種要接力：先用便宜的方法取回幾十段，再請重排序的模型只看這幾十段。探索器選「重排序」，正確的段落就升到第 1 名。' },
        { type: 'callout', tone: 'warning', title: '重排序救不回沒有取回的段落', text: '它只能排它看到的段落。探索器只交給它前 3 段；選「它又不能用了」，正確的段落融合之後排第 4 名，重排序完全沒有看到。前一步要多取一些。' },
      ],
    },
    {
      id: 'llm17-rewrite', title: '改寫問題',
      blocks: [
        { type: 'p', text: '「密碼對了，它還是沒有反應。」這是聊天聊到一半的問題。「它」是哪一台？檢索看不到前面的對話，只看到「密碼」，於是找到「忘記密碼」。' },
        { type: 'p', text: '改寫是在檢索之前，先請模型根據對話，把問題寫成單獨看也懂的一句：「筆電登入後，投影機沒有畫面」。在探索器選「它又不能用了」，再切換成「改寫後的問題」，四種排法都把正確的段落排在第 1 名。' },
        { type: 'list', items: [
          '改寫可能改錯意思，所以回答時仍然用原本的問題，並把兩個版本都記錄下來。',
          '代碼、型號和數字要原樣保留。',
          '問題已經很清楚時，不用改寫；每多一次模型呼叫，就多一次等待。',
        ] },
      ],
    },
    {
      id: 'llm17-measure', title: '組合起來，而且每加一步都要量',
      blocks: [
        { type: 'p', text: '四個問題，看正確的段落各排第幾名。最後一欄是名次倒數的平均（MRR）：第 1 名得 1，第 2 名得 1/2，沒有找到得 0。' },
        { type: 'table', head: ['做法', 'E-502', '螢幕黑黑的', '播影片沒有聲音', '它又不能用了', 'MRR'], rows: [
          ['關鍵字（BM25）', '1', '沒有找到', '2', '3', '0.458'],
          ['向量', '2', '1', '2', '沒有找到', '0.500'],
          ['融合（RRF）', '1', '1', '2', '4', '0.688'],
          ['重排序', '1', '1', '1', '沒有找到', '0.750'],
          ['改寫，再重排序', '1', '1', '1', '1', '1.000'],
        ] },
        { type: 'p', text: '四題是課程挑過的，用來看每一步補上什麼，不能說這個順序永遠最好。自己的系統要用幾十個真實的問題量，並記下每一步多花的時間與費用。' },
        { type: 'example', id: 'llm17-e-pipeline' },
        { type: 'callout', tone: 'tip', title: '從簡單的開始', text: '先做 BM25 加向量，再用 RRF 合併，通常就有很大的進步。量過之後，前幾名還是常常排錯，再加重排序；使用者常常接著上一句問，再加改寫。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm17-e-bm25', title: '自己寫 BM25',
      description: '文件已經先切成詞。看「沒有」和「E-502」各值多少，再把 `B` 改成 0，看長的段落分數怎麼變。',
      code: { Python: code`import math

K1, B = 1.2, 0.75
DOCS = {
    '缺紙': ['印表機', 'E-205', '紙匣', '沒有', '紙'],
    '後蓋': ['印表機', 'E-502', '後蓋', '沒有', '關好', '打開', '再', '關上'],
    '聲音': ['喇叭', '沒有', '聲音', '音量', '調大'],
}
average = sum(len(words) for words in DOCS.values()) / len(DOCS)

def weight(word):
    """少見的詞比較重要。"""
    n = sum(word in words for words in DOCS.values())
    return math.log(1 + (len(DOCS) - n + 0.5) / (n + 0.5))

def bm25(query, words):
    score = 0.0
    for word in set(query):
        tf = words.count(word)
        length = 1 - B + B * len(words) / average
        score += weight(word) * tf * (K1 + 1) / (tf + K1 * length)
    return score

for word in ['沒有', '印表機', 'E-502']:
    print(word, f'{weight(word):.3f}')
query = ['印表機', '沒有', 'E-502']
for name in sorted(DOCS, key=lambda name: -bm25(query, DOCS[name])):
    print(name, f'{bm25(query, DOCS[name]):.3f}')` },
      output: "沒有 0.134\n印表機 0.470\nE-502 0.981\n後蓋 1.394\n缺紙 0.648\n聲音 0.143\n",
    },
    {
      id: 'llm17-e-rrf', title: '用 RRF 合併兩份排名',
      description: '「B」在兩份裡都是第 2 名，合併後變成第 1 名。把 `K` 改成 1，看第 1 名的影響力怎麼變大。',
      code: { Python: code`K = 60

def rrf(*rankings):
    scores = {}
    for ranking in rankings:
        for rank, name in enumerate(ranking, start=1):
            scores[name] = scores.get(name, 0) + 1 / (K + rank)
    # 分數相同時，照名稱排，每次的結果才會一樣
    return sorted(scores.items(), key=lambda item: (-item[1], item[0]))

by_words = ['A', 'B', 'C']
by_vectors = ['D', 'B', 'E', 'F', 'A']
for name, score in rrf(by_words, by_vectors):
    print(name, f'{score:.4f}')` },
      output: "B 0.0323\nA 0.0318\nD 0.0164\nC 0.0159\nE 0.0159\nF 0.0156\n",
    },
    {
      id: 'llm17-e-pipeline', title: '每加一步，量一次',
      description: '用 MRR 比較融合與重排序。把 `candidates` 從 3 改成 2，看哪一題救不回來。',
      code: { Python: code`# 每一題：融合後的順序、重排序模型給的分數、正確的段落（示意資料）
CASES = [
    (['後蓋', '缺紙', '卡紙', '密碼'], {'後蓋': 0.98, '缺紙': 0.21, '卡紙': 0.12, '密碼': 0.01}, '後蓋'),
    (['畫面', '聲音', '後蓋', '卡紙'], {'畫面': 0.34, '聲音': 0.91, '後蓋': 0.02, '卡紙': 0.01}, '聲音'),
    (['密碼', '後蓋', '筆電', '畫面'], {'密碼': 0.22, '後蓋': 0.05, '筆電': 0.88, '畫面': 0.31}, '筆電'),
]

def rerank(order, scores, candidates):
    seen = sorted(order[:candidates], key=lambda name: -scores[name])
    return seen + order[candidates:]                # 沒看到的留在後面

def mrr(orders, answers):
    return sum(1 / (order.index(answer) + 1) for order, answer in zip(orders, answers)) / len(answers)

answers = [answer for _, _, answer in CASES]
print('融合：', round(mrr([order for order, _, _ in CASES], answers), 3))
for candidates in (2, 3):
    orders = [rerank(order, scores, candidates) for order, scores, _ in CASES]
    print(f'重排序前 {candidates} 段：', round(mrr(orders, answers), 3), [order[0] for order in orders])` },
      output: "融合： 0.611\n重排序前 2 段： 0.778 ['後蓋', '聲音', '密碼']\n重排序前 3 段： 1.0 ['後蓋', '聲音', '筆電']\n",
    },
  ],
  exercises: [
    {
      id: 'llm17-x-rrf', title: '倒數排名融合',
      statement: '把幾份排名用 RRF 合併，印出前 n 名。',
      inputFormat: '第一行是 K 和 n。之後每一行是一份排名：段落名稱由第 1 名開始，用空白分開。空白的一行表示這個方法什麼都沒有找到。',
      outputFormat: '印出前 n 名，每行是名稱、分數（小數 5 位）和它出現在幾份排名裡，用空白分開。',
      constraints: ['分數是每一份排名裡 1 ÷ (K + 名次) 的總和', '分數四捨五入到小數 9 位再比較；相同時，照名稱的字母順序', '段落總數不到 n 時，全部印出來', '同一份排名裡，名稱不會重複'],
      samples: [
        { kind: 'normal', input: '60 3\na b c\nd b e f a\n', output: 'b 0.03226 2\na 0.03178 2\nd 0.01639 1\n', note: 'b 兩次都是第 2 名' },
      ],
      tests: [
        { kind: 'normal', input: '1 2\na b c\nd b e f a\n', output: 'a 0.66667 2\nb 0.66667 2\n', note: 'K 很小時，第 1 名的影響力變大；同分照字母順序' },
        { kind: 'edge', input: '60 5\n\nx y\n', output: 'x 0.01639 1\ny 0.01613 1\n', note: '第一份什麼都沒有找到；總數不到 5' },
        { kind: 'edge', input: '60 2\np q\nq p\n', output: 'p 0.03252 2\nq 0.03252 2\n', note: '名次互換，分數相同' },
        { kind: 'error', input: '60 3\n\n', output: '', note: '完全沒有結果，什麼都不印' },
      ],
      hints: ['`enumerate(names, start=1)` 直接給出名次。', '排序的 key 可以是 `(-round(score, 9), name)`。'],
      solution: { Python: code`import sys

k, n = map(int, input().split())
scores, counts = {}, {}
for line in sys.stdin:
    for rank, name in enumerate(line.split(), start=1):
        scores[name] = scores.get(name, 0) + 1 / (k + rank)
        counts[name] = counts.get(name, 0) + 1
order = sorted(scores, key=lambda name: (-round(scores[name], 9), name))
for name in order[:n]:
    print(name, f"{scores[name]:.5f}", counts[name])` },
      judge: 'none',
    },
    {
      id: 'llm17-x-mrr', title: '比較兩種檢索',
      statement: '同一組問題用兩種做法各檢索一次，算出 hit@k 與 MRR，並列出變差的題目。',
      inputFormat: '第一行是 k。之後每一行是一題，四個部分用空白分開：題號、正確的段落、甲的排名、乙的排名。排名用逗號分開，`-` 表示什麼都沒有找到。',
      outputFormat: '第一行印 `hit` 和甲、乙各有幾題在前 k 名找到。第二行印 `mrr` 和甲、乙的 MRR（小數 3 位）。第三行印 `worse` 和乙比甲差的題號，照輸入的順序；沒有就印 `worse none`。',
      constraints: ['名次的倒數：第 1 名是 1，第 2 名是 1/2，沒有找到是 0', 'MRR 用完整的排名算，不只看前 k 名', '名次的倒數變小，就算變差', '沒有題目時，印 `hit 0 0`、`mrr 0.000 0.000`、`worse none`'],
      samples: [
        { kind: 'normal', input: '1\nq1 a a,b b,a\nq2 c d,c c,d\nq3 e - f,g,e\n', output: 'hit 1 1\nmrr 0.500 0.611\nworse q1\n', note: 'hit@1 相同，MRR 才看得出差別' },
      ],
      tests: [
        { kind: 'normal', input: '3\nq1 a a,b b,a\nq2 c d,c c,d\nq3 e - f,g,e\n', output: 'hit 2 3\nmrr 0.500 0.611\nworse q1\n', note: 'k 變大，hit 改變，MRR 不變' },
        { kind: 'edge', input: '2\nq1 a a -\nq2 b c,d,b c,d,b\n', output: 'hit 1 0\nmrr 0.667 0.167\nworse q1\n', note: '從第 1 名變成沒有找到；第 3 名不在前 2 名' },
        { kind: 'edge', input: '5\nq1 a1 a,a1 a1\n', output: 'hit 1 1\nmrr 0.500 1.000\nworse none\n', note: 'a 和 a1 是不同的段落' },
        { kind: 'error', input: '3\n', output: 'hit 0 0\nmrr 0.000 0.000\nworse none\n', note: '沒有任何題目' },
      ],
      hints: ['先用逗號切成清單，再找位置；直接在文字裡找，會把 a1 當成 a。', '寫一個函式，輸入排名和答案，回傳名次；沒有找到回傳 0。'],
      solution: { Python: code`import sys

def rank_of(answer, ranking):
    names = ranking.split(",")
    return names.index(answer) + 1 if answer in names else 0

k = int(input())
hits, sums, worse, count = [0, 0], [0.0, 0.0], [], 0
for line in sys.stdin:
    if not line.strip():
        continue
    name, answer, *rankings = line.split()
    ranks = [rank_of(answer, r) for r in rankings]
    values = [1 / r if r else 0.0 for r in ranks]
    for side in (0, 1):
        hits[side] += 0 < ranks[side] <= k
        sums[side] += values[side]
    if values[1] < values[0]:
        worse.append(name)
    count += 1
print("hit", *hits)
print("mrr", *(f"{s / count if count else 0:.3f}" for s in sums))
print("worse", *(worse or ["none"]))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm17-q-code', prompt: '使用者常常直接貼上錯誤代碼，向量檢索卻給了別的代碼的說明。最該加上什麼？',
      options: ['更高的溫度', '關鍵字檢索', '更長的回答', '更多維的向量'],
      answer: 1, explanation: '代碼只差一個數字，意思的向量幾乎一樣。關鍵字檢索比的是字有沒有相同，剛好補上。',
    },
    {
      id: 'llm17-q-idf', prompt: '問「印表機 沒有 E-502」。BM25 裡哪一個詞的影響最大？',
      options: ['沒有，因為很多段都有', '印表機，因為排在最前面', '三個詞一樣大', 'E-502，因為只有很少的段落有'],
      answer: 3, explanation: '越少見的詞，越能分出哪一段才是要找的，所以權重越大。到處都有的詞，幾乎沒有幫助。',
    },
    {
      id: 'llm17-q-scale', prompt: '為什麼 RRF 用名次，而不是把兩種分數相加？',
      options: ['兩種分數的範圍不同，直接相加會被數字大的那一種決定', '名次比較容易印出來', '分數是秘密', '相加的速度太慢'],
      answer: 0, explanation: 'BM25 可以超過 2，餘弦相似度最多是 1。名次在每一份排名裡的意思相同，才能合併。',
    },
    {
      id: 'llm17-q-both', prompt: '甲段落只在一份排名裡，是第 1 名；乙段落在兩份裡都是第 3 名。RRF（K = 60）誰比較高？',
      options: ['甲，因為是第 1 名', '一樣高', '乙，因為 2 ÷ 63 大於 1 ÷ 61', '要看原本的分數'],
      answer: 2, explanation: '乙是 1 ÷ 63 + 1 ÷ 63，大約 0.0317；甲是 1 ÷ 61，大約 0.0164。兩種方法都同意的段落會往前。',
    },
    {
      id: 'llm17-q-all', prompt: '為什麼不直接用重排序的模型，從一百萬段裡找？',
      options: ['它只能讀英文', '它每次都要把問題和每一段一起讀，一百萬次太慢也太貴', '它的分數不能比較大小', '它一定比向量檢索不準'],
      answer: 1, explanation: '向量可以先算好，重排序不行。所以先用便宜的方法挑出幾十段，再交給它。',
    },
    {
      id: 'llm17-q-missing', prompt: '正確的段落融合後排第 40 名，重排序只看前 20 段。結果會怎樣？',
      options: ['重排序會把它升到第 1 名', '重排序會自動多看 20 段', '它會排第 20 名', '它沒有被看到，所以救不回來'],
      answer: 3, explanation: '重排序只能改變它看到的段落的順序。要多交給它一些，或先改善前面的檢索。',
    },
    {
      id: 'llm17-q-rewrite', prompt: '使用者先問「投影機怎麼開？」，接著問「那怎麼關？」。檢索第二句之前最該做什麼？',
      options: ['只搜尋「關」', '把 k 改成 100', '改寫成「投影機怎麼關？」', '請使用者重新登入'],
      answer: 2, explanation: '單獨看第二句，不知道要關什麼。先根據對話補上主題，檢索才有線索。',
    },
    {
      id: 'llm17-q-cost', prompt: '加上重排序後，MRR 從 0.90 變成 0.91，等待時間變成兩倍。最合理的做法是什麼？',
      options: ['先看錯的題目和使用者能不能接受等待，再決定值不值得', '一定要加，因為分數比較高', '一定不要加', '把 MRR 改成別的指標，讓差距變大'],
      answer: 0, explanation: '進步很小，可能只是少數幾題的差別。把代價和好處放在一起看，不要只看一個數字。',
    },
  ],
  llm: {
    hybrids: [
      {
        view: 'hybrid', id: 'llm17-a-desk', title: '設備服務台：四種排法',
        description: '選一個問題，換「照哪一種排」，看寫著答案的那一段排第幾名。有底色的是取回的那一段。',
        list: {
          dimensions: ['列印', '影像', '聲音', '帳號', '借用'],
          words: {
            印表機: [3, 0, 0, 0, 0], 卡紙: [3, 0, 0, 0, 0], 紙匣: [3, 0, 0, 0, 0], 補紙: [3, 0, 0, 0, 0], 後蓋: [2, 1, 0, 0, 0], 電源: [1, 1, 2, 0, 0],
            投影機: [0, 3, 1, 0, 0], 畫面: [0, 3, 0, 0, 0], 螢幕: [0, 3, 0, 0, 0], 黑黑的: [0, 3, 0, 0, 0], 訊號線: [0, 2, 1, 0, 0], 影片: [0, 2, 1, 0, 0],
            喇叭: [0, 0, 3, 0, 0], 聲音: [0, 0, 3, 0, 0], 音量: [0, 0, 3, 0, 0], 靜音: [0, 0, 3, 0, 0],
            密碼: [0, 0, 0, 3, 0], 登入: [0, 0, 0, 3, 0], 學生證: [0, 0, 0, 1, 1], 筆電: [0, 1, 0, 0, 2], 借用: [0, 0, 0, 0, 3], 歸還: [0, 0, 0, 0, 3],
          },
        },
        terms: ['E-502', 'E-205', '沒有', '按', '先'],
        passages: [
          { id: 'e205', title: '印表機 E-205', text: '紙匣空了，補紙後按「繼續」。' },
          { id: 'e502', title: '印表機 E-502', text: '後蓋沒有關好，打開再關上。' },
          { id: 'jam', title: '卡紙', text: '先關掉印表機的電源，再把紙慢慢拉出來。' },
          { id: 'screen', title: '投影機沒有畫面', text: '檢查訊號線，再按「來源」換一個輸入。' },
          { id: 'sound', title: '喇叭沒有聲音', text: '先看是不是靜音，再把音量調大。' },
          { id: 'password', title: '忘記密碼', text: '帶學生證到資訊組重設，不能請同學代辦。' },
          { id: 'laptop', title: '借用筆電', text: '帶學生證到資訊組登記，當天歸還。' },
        ],
        questions: [
          { id: 'code', label: 'E-502', text: '印表機顯示 E-502', answer: 'e502', scores: { e502: 0.98, e205: 0.21, jam: 0.12 } },
          { id: 'dark', label: '螢幕黑黑的', text: '上課要用的螢幕黑黑的', answer: 'screen', scores: { screen: 0.93, e502: 0.05, jam: 0.02 } },
          { id: 'film', label: '播影片沒有聲音', text: '投影機播影片沒有聲音', answer: 'sound', scores: { sound: 0.91, screen: 0.34, e502: 0.02 } },
          { id: 'it', label: '它又不能用了', text: '密碼對了，它還是沒有反應', answer: 'screen', scores: { password: 0.62, laptop: 0.31, e502: 0.11 },
            rewritten: { text: '筆電登入後，投影機沒有畫面', scores: { screen: 0.95, laptop: 0.28, e502: 0.04 } } },
        ],
        question: 'code', way: 'vector', candidates: 3, k: 1,
      },
    ],
    exercises: [
      {
        id: 'llm17-p-rrf', kind: 'table', title: '練習：自己算一次 RRF',
        statement: '用「設備服務台：四種排法」的「播影片沒有聲音」，看「喇叭沒有聲音」這一段。先記下兩種名次，再用公式算，最後和表格核對。',
        blanks: [
          { id: 'words', label: '關鍵字：第幾名', query: { of: 'hybrid-rank', explorer: 'llm17-a-desk', question: 'film', way: 'bm25' }, answer: 2 },
          { id: 'vectors', label: '向量：第幾名', query: { of: 'hybrid-rank', explorer: 'llm17-a-desk', question: 'film', way: 'vector' }, answer: 2 },
          { id: 'score', label: 'RRF 的分數（小數第 4 位）', query: { of: 'hybrid-score', explorer: 'llm17-a-desk', question: 'film', way: 'rrf', passage: 'sound' }, answer: 0.0323, tolerance: 0.0001 },
        ],
        hints: ['名次要切換「照哪一種排」來看。', '每一份加上 1 ÷ (60 + 名次)。'],
        explanation: '兩份都是第 2 名，所以是 1 ÷ 62 + 1 ÷ 62 = 0.0323。「投影機沒有畫面」兩份都是第 1 名，得到 0.0328，融合之後仍然是它第一。',
        mistakes: [{ answer: { words: '2', vectors: '2', score: '0.0161' }, why: '只算了一份排名。兩份都有找到，要把兩個 1 ÷ 62 相加。' }],
      },
      {
        id: 'llm17-p-rewrite', kind: 'table', title: '練習：改寫救回了什麼',
        statement: '用同一個探索器的「它又不能用了」。寫著答案的段落排第幾名？沒有找到就填 0。',
        blanks: [
          { id: 'fused', label: '原本的問題，融合（RRF）', query: { of: 'hybrid-rank', explorer: 'llm17-a-desk', question: 'it', way: 'rrf' }, answer: 4 },
          { id: 'again', label: '原本的問題，重排序', query: { of: 'hybrid-rank', explorer: 'llm17-a-desk', question: 'it', way: 'rerank' }, answer: 0 },
          { id: 'rewritten', label: '改寫後的問題，重排序', query: { of: 'hybrid-rank', explorer: 'llm17-a-desk', question: 'it', way: 'rerank', rewritten: true }, answer: 1 },
        ],
        hints: ['重排序只看得到融合後的前 3 段。'],
        explanation: '融合後排第 4 名，沒有交給重排序，所以後面再準也沒有用。改寫後的問題說出了「投影機」和「畫面」，一開始就找到了。',
        mistakes: [{ answer: { fused: '4', again: '4', rewritten: '1' }, why: '重排序只拿到前 3 段。第 4 名沒有交給它，所以不在重排序的結果裡，要填 0。' }],
      },
    ],
  },
};
