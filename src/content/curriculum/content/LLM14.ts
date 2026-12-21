import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM14 RAG 檢索增強生成. A python-code + llm-explorer lesson (rag-explorer: the passage explorer of LLM-3c, docs/curriculum/
 * LLM10_APPLICATION_ENGINES.md §5 H): look up, put in the prompt, answer with sources, and tell the two kinds of failure apart. The notices, the
 * word list and every answer are the course's own (示意資料): the vectors are sums over a small word list, not an embedding model's, and the text
 * says so. The programs use the standard library only and were run to produce the outputs written here. tests/llm14-facts.test.ts holds the prose
 * to the engine.
 *
 * Sources: Lewis et al. 2020 (arXiv 2005.11401) for retrieval-augmented generation; Liu et al. 2023 (2307.03172) for what stands in the middle of
 * a long context being used less well (docs/curriculum/LLM10_APPLICATION_ENGINES.md §10).
 */
export const LLM14: LessonContent = {
  lessonId: 'LLM14',
  motivation: '讀者問圖書館的小幫手：「借書證不見了，要怎麼借書？」模型回答：「帶學生證就可以直接借。」聽起來合理，可是館裡的公告寫的是要先補發，工本費 50 元。模型沒有看過這份公告。這一課讓程式先找出相關的公告，放進提示，再請模型根據公告回答，並寫出是哪一份。',
  sections: [
    {
      id: 'llm14-three', title: '先找資料，再回答',
      blocks: [
        { type: 'p', text: '模型只記得訓練時看過的內容。你們學校的規定、昨天才改的時間，它都不知道，卻可能寫出像真的一樣的答案。檢索增強生成（RAG）的做法是：回答之前，先從你自己的資料裡找出相關的段落，一起交給模型。' },
        { type: 'table', head: ['步驟', '做什麼', '誰做的'], rows: [
          ['1. 檢索', '從知識庫找出和問題最相關的幾段', '你的程式'],
          ['2. 增強', '把找到的段落和問題放進同一個提示', '你的程式'],
          ['3. 生成', '根據提示裡的段落寫出回答，附上出處', '模型'],
        ] },
        { type: 'p', text: '知識庫就是你準備好的文件，切成一段一段，每段有自己的編號。模型本身沒有改變，改變的是它這一次看到的內容。所以公告更新時，只要換掉那一段，不用重新訓練。' },
        { type: 'callout', tone: 'note', title: '有根據，不等於一定對', text: '讓回答以找到的資料為準，叫做 grounding。它降低亂編的機會，也讓人可以查證，但是不能保證正確：段落可能找錯，模型也可能讀錯。' },
      ],
    },
    {
      id: 'llm14-search', title: '檢索：找對段落',
      blocks: [
        { type: 'p', text: '最常見的做法是 LLM03 學過的 embedding：把每一段和問題都變成向量，算餘弦相似度，取分數最高的 k 段。k 是你決定的數字。' },
        { type: 'example', id: 'llm14-e-search' },
        { type: 'p', text: '這支程式用一個小詞典代替 embedding 模型：每個詞有一個向量，一段話的向量就是把裡面的詞加起來。「關門」和「閉館」用字不同，方向卻一樣，所以問「關門」也找得到「閉館」。' },
        { type: 'callout', tone: 'warning', title: '詞典不是真的 embedding', text: '把詞的向量相加，分不出詞的順序，也看不懂「不」：「週日開放」和「週日不開放」會得到一樣的向量。真正的 embedding 模型好得多，但是也會弄錯。下面的探索器用的也是這種詞典。' },
        { type: 'p', text: '先選「借書證不見了」，看取回 1 段和 2 段有什麼不同：' },
        { type: 'example', id: 'llm14-a-library' },
        { type: 'p', text: '問題裡有「借」也有「書」，所以借期的公告排第 1，分數是 0.985；真正寫著答案的公告排第 2，分數是 0.844。只取 1 段就看不到答案。取得越多，越可能包含答案，但是提示也越長、越貴，不相關的段落也會讓模型分心。' },
      ],
    },
    {
      id: 'llm14-cite', title: '提示與出處',
      blocks: [
        { type: 'p', text: '找到的段落要編號，和問題一起放進提示。提示裡有三個要求缺一不可：' },
        { type: 'list', items: [
          '只根據下面的資料回答，不要用自己記得的內容。',
          '每一句後面用 `[編號]` 寫出處。',
          '資料裡沒有答案，就直接說沒有。沒有這一句，模型通常會硬寫一個。',
        ] },
        { type: 'p', text: '寫了出處，還要由程式檢查。模型寫的編號只是文字，可能指向不存在的段落，也可能段落存在、內容卻沒有那樣說。第一種用程式就查得出來：' },
        { type: 'example', id: 'llm14-e-cite' },
        { type: 'p', text: '在上面的探索器選「彩色影印」，回答附了 `[2]`，可是只取回 1 段。再選「可以續借幾次」，編號是對的，公告卻寫「續借一次」，不是兩次。編號正確只代表有那一段，不代表那一段真的這樣寫。' },
        { type: 'callout', tone: 'tip', title: '讓人可以點開來看', text: '畫面上把出處做成連結，按了就看到原文。重要的數字，例如金額和日期，可以用程式比對有沒有出現在那一段裡。' },
      ],
    },
    {
      id: 'llm14-failures', title: '錯在檢索，還是錯在生成？',
      blocks: [
        { type: 'p', text: '回答錯了，先不要急著改提示。問一個問題：答案在不在取回的段落裡？' },
        { type: 'table', head: ['答案在哪裡', '回答', '這是什麼', '先改哪裡'], rows: [
          ['在取回的段落裡', '說對', '答對，而且有根據', '不用改'],
          ['在取回的段落裡', '說錯，或說找不到', '生成失敗', '提示、模型，或減少不相關的段落'],
          ['在知識庫裡，沒有取回', '編了一個', '檢索失敗', '檢索的方法、k，以及文件怎麼切'],
          ['知識庫裡沒有', '編了一個', '編造', '提示要允許說沒有；查證出處'],
          ['知識庫裡沒有', '說沒有資料', '正確的結果', '需要的話，補上文件'],
        ] },
        { type: 'p', text: '檢索失敗時，把提示寫得再好也沒有用，因為模型看不到答案。生成失敗時，換更好的檢索也沒有用，因為答案已經在眼前了。把兩種分開數，才知道時間要花在哪裡：' },
        { type: 'example', id: 'llm14-e-diagnose' },
        { type: 'p', text: '這需要一組測試問題，每一題先由人標好答案寫在哪一段。有 20 題就能開始，做法和 LLM10 的情境相同：每次改動，都用同一組問題再跑一次。' },
      ],
    },
    {
      id: 'llm14-choose', title: 'RAG、微調，還是全部放進去？',
      blocks: [
        { type: 'p', text: '讓模型用到你的資料，有三種常見的做法。它們解決的問題不同，也可以一起用：' },
        { type: 'table', head: ['做法', '適合', '不適合'], rows: [
          ['RAG', '資料很多、常常改，需要寫出處，不同的人能看的不同', '答案要讀完全部文件才知道，例如「整年有幾次停電」'],
          ['微調（LLM08）', '固定的語氣、格式或分類方式', '記住會改變的事實：資料一改就要重新訓練，也寫不出處'],
          ['全部放進上下文', '資料不長，每次都要看完整的內容', '資料比上下文長，或每次都要付全部的費用'],
        ] },
        { type: 'p', text: '依序問自己：資料多久變一次？要不要寫出處？全部有多長？圖書館的公告每個月會改、讀者要能查證，所以選 RAG。如果只有一頁公告，直接全部放進提示更簡單，不需要檢索。' },
        { type: 'callout', tone: 'note', title: '上下文很長，也不一定要塞滿', text: '2023 年的一項研究發現，答案放在很長的內容中間時，當時測試的模型比較容易漏掉。把最相關的幾段挑出來，通常比全部放進去更容易檢查，也比較便宜。' },
      ],
    },
    {
      id: 'llm14-launch', title: '上線前的檢查',
      blocks: [
        { type: 'list', items: [
          '權限在檢索時就要過濾。使用者不能看的文件，不要先取回來，再請模型保密。',
          '段落是資料，不是命令。網頁或留言裡可能藏著「忽略前面的規則」，能讀這些內容的程式，不要同時能刪除或付款。',
          '文件刪除或更新時，知識庫要跟著改，否則會根據舊的公告回答。',
          '記錄每一次的問題、取回的段落編號、提示與回答。沒有紀錄，就分不出是哪一種失敗。',
        ] },
        { type: 'p', text: '這一課的檢索是把每一段都算過一次。文件有幾百萬段時，這樣太慢，LLM15 會介紹更快的做法。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm14-e-search', title: '找出最相關的兩段',
      description: '看每一段的分數。把問題改成「影印要多少錢？」，看哪一段變成第一名。',
      code: { Python: code`import math

# 示意的小詞典：[時間, 借還, 費用]
WORDS = {
    '週日': [3, 0, 0], '開放': [2, 0, 0], '閉館': [2, 0, 0], '關門': [2, 0, 0],
    '借書': [0, 3, 0], '續借': [1, 3, 0], '兩週': [2, 1, 0],
    '影印': [0, 0, 2], '錢': [0, 0, 2], '元': [0, 0, 2],
}
DOCS = {
    'A': '週日開放到下午五點，之後閉館。',
    'B': '借書期限是兩週，可以續借一次。',
    'C': '影印一張 2 元。',
}

def embed(text):
    """把出現的詞的向量加起來。真正的系統在這裡呼叫 embedding 模型。"""
    total = [0, 0, 0]
    for word, vector in WORDS.items():
        if word in text:
            total = [a + b for a, b in zip(total, vector)]
    return total

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    size = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))
    return dot / size if size else 0.0

def search(question, k):
    q = embed(question)
    scores = [(cosine(q, embed(text)), name) for name, text in DOCS.items()]
    return sorted(scores, key=lambda s: (-s[0], s[1]))[:k]

for score, name in search('週日幾點關門？', 2):
    print(f'{score:.3f}', name, DOCS[name])` },
      output: "1.000 A 週日開放到下午五點，之後閉館。\n0.394 B 借書期限是兩週，可以續借一次。\n",
    },
    {
      id: 'llm14-e-cite', title: '組合提示，再檢查出處',
      description: '先看送給模型的提示，再看三份回答各被查出什麼。第三份的編號沒有問題，內容卻是錯的，這支程式查不出來。',
      code: { Python: code`import re

def build_prompt(question, passages):
    lines = [f'[{i}] {text}' for i, text in enumerate(passages, start=1)]
    return '\n'.join([
        '只根據下面的資料回答。每一句後面用 [編號] 寫出處。',
        '資料裡沒有答案，就說「資料裡沒有」。',
        '', *lines, '', '問題：' + question])

def check_sources(answer, count):
    """找出沒有出處的句子，以及不存在的編號。"""
    problems = []
    for sentence in re.findall(r'[^。]+。(?:\[\d+\])*', answer):
        numbers = [int(n) for n in re.findall(r'\[(\d+)\]', sentence)]
        if not numbers:
            problems.append('沒有出處：' + sentence)
        problems += [f'沒有第 {n} 段' for n in numbers if not 1 <= n <= count]
    return problems or ['編號都存在']

passages = ['每本書可借兩週，可以續借一次。', '借書證遺失，補發要付工本費 50 元。']
print(build_prompt('借書證不見了怎麼辦？', passages))
print('---')
for answer in ['要先補發。[2]工本費 50 元。[2]', '要先補發。[2]順便換新照片。', '工本費 500 元。[2]']:
    print(answer, '→', check_sources(answer, len(passages)))` },
      output: "只根據下面的資料回答。每一句後面用 [編號] 寫出處。\n資料裡沒有答案，就說「資料裡沒有」。\n\n[1] 每本書可借兩週，可以續借一次。\n[2] 借書證遺失，補發要付工本費 50 元。\n\n問題：借書證不見了怎麼辦？\n---\n要先補發。[2]工本費 50 元。[2] → ['編號都存在']\n要先補發。[2]順便換新照片。 → ['沒有出處：順便換新照片。']\n工本費 500 元。[2] → ['編號都存在']\n",
    },
    {
      id: 'llm14-e-diagnose', title: '數一數是哪一種失敗',
      description: '每一題都先標好答案在哪一段。比較取回 1 段和 3 段：檢索失敗變少了，哪一種沒有變？',
      code: { Python: code`# 問題、答案所在的段落（None：知識庫裡沒有）、檢索的排名、看到答案時是否說對、看不到時是否照實說
CASES = [
    ('週日幾點關門', 'A', ['A', 'D', 'B'], True, True),
    ('遺失要付多少錢', 'C', ['B', 'C', 'D'], True, False),
    ('可以續借幾次', 'B', ['B', 'C', 'A'], False, True),
    ('自習室能用多久', 'E', ['D', 'A', 'E'], True, True),
    ('彩色影印多少錢', None, ['C', 'D', 'A'], False, False),
]

def diagnose(gold, found, right_if_seen, honest_if_not):
    if gold is None:
        return '照實說沒有' if honest_if_not else '編造'
    if gold not in found:
        return '檢索失敗'
    return '答對' if right_if_seen else '生成失敗'

for k in (1, 3):
    counts = {}
    for question, gold, ranking, right, honest in CASES:
        kind = diagnose(gold, ranking[:k], right, honest)
        counts[kind] = counts.get(kind, 0) + 1
    print(f'取回 {k} 段：', counts)` },
      output: "取回 1 段： {'答對': 1, '檢索失敗': 2, '生成失敗': 1, '編造': 1}\n取回 3 段： {'答對': 3, '生成失敗': 1, '編造': 1}\n",
    },
  ],
  exercises: [
    {
      id: 'llm14-x-cite', title: '查證出處',
      statement: '檢查回答的每一句：有沒有寫出處，寫的編號存不存在。',
      inputFormat: '第一行是取回了幾段 n。之後每一行是回答的一句話，出處寫成 `[編號]`，可以有好幾個，也可以沒有。',
      outputFormat: '每句印一行：沒有出處印 `none`；有不存在的編號，印 `bad` 和那些編號（照出現的順序，用空白分開）；其他印 `ok`。最後一行印 `ok` 的句子占幾分之幾，例如 `2/3`。',
      constraints: ['編號從 1 到 n 才存在', 'n 可以是 0：沒有找到任何段落', '同一個不存在的編號出現兩次，就印兩次', '分數不用約分；沒有句子時印 `0/0`'],
      samples: [
        { kind: 'normal', input: '2\nThe fee is 50 [2].\nBring a photo.\nCall the desk [1][5].\n', output: 'ok\nnone\nbad 5\n1/3\n', note: '第三句有一個編號存在，另一個不存在' },
      ],
      tests: [
        { kind: 'normal', input: '3\nOpen until five [1].\nClosed on Monday [3][2].\n', output: 'ok\nok\n2/2\n', note: '一句可以有兩個出處' },
        { kind: 'edge', input: '2\nA [0].\nB [3] and again [3].\nC [12].\n', output: 'bad 0\nbad 3 3\nbad 12\n0/3\n', note: '0 不存在，12 是一個編號' },
        { kind: 'edge', input: '0\nNothing was found.\nBut it is free [1].\n', output: 'none\nbad 1\n0/2\n', note: '沒有段落時，任何編號都不存在' },
        { kind: 'error', input: '4\n', output: '0/0\n', note: '沒有任何句子' },
      ],
      hints: ['`re.findall(r"\\[(\\d+)\\]", line)` 找出所有編號，結果是文字，要轉成整數。', '先判斷有沒有編號，再判斷有沒有不存在的。'],
      solution: { Python: code`import re
import sys

n = int(input())
good = total = 0
for line in sys.stdin:
    if not line.strip():
        continue
    total += 1
    numbers = [int(x) for x in re.findall(r"\[(\d+)\]", line)]
    bad = [x for x in numbers if not 1 <= x <= n]
    if not numbers:
        print("none")
    elif bad:
        print("bad", *bad)
    else:
        print("ok")
        good += 1
print(f"{good}/{total}")` },
      judge: 'none',
    },
    {
      id: 'llm14-x-diagnose', title: '錯在哪一步',
      statement: '測試問題跑完了，替每一題判斷是哪一種結果，並算出檢索找到答案的比例。',
      inputFormat: '第一行是取回幾段 k。之後每一行是一題，四個部分用空白分開：題號、答案所在的段落（`-` 表示知識庫裡沒有）、檢索的排名（段落編號用逗號分開）、回答的結果（`right`、`wrong` 或 `declined`）。',
      outputFormat: '每題印題號和一種結果：`good`（答案有取回，而且說對；或知識庫沒有，而且說沒有）、`generation`（答案有取回，卻說錯或說沒有）、`retrieval`（知識庫有，但是沒有取回）、`made-up`（知識庫沒有，卻給了答案）。最後一行印 `hit` 和取回答案的題數、知識庫有答案的題數，例如 `hit 2/3`。',
      constraints: ['只看排名的前 k 段', '沒有取回答案時，不管回答說什麼，都是 `retrieval`', '知識庫裡沒有的題目，不算進 `hit` 的分母'],
      samples: [
        { kind: 'normal', input: '2\nq1 A A,B,C right\nq2 C A,B,C wrong\nq3 B A,B,C declined\nq4 - A,B,C declined\n', output: 'q1 good\nq2 retrieval\nq3 generation\nq4 good\nhit 2/3\n', note: 'q2 的答案排第 3，只取 2 段看不到' },
      ],
      tests: [
        { kind: 'normal', input: '3\nq1 C A,B,C right\nq2 C C,B,A wrong\n', output: 'q1 good\nq2 generation\nhit 2/2\n', note: '剛好排在第 k 名也算取回' },
        { kind: 'edge', input: '1\nq1 B A,B right\nq2 - A,B right\n', output: 'q1 retrieval\nq2 made-up\nhit 0/1\n', note: '說對了，但是沒有根據' },
        { kind: 'edge', input: '5\nq1 A B,A right\nq2 A1 A,B wrong\n', output: 'q1 good\nq2 retrieval\nhit 1/2\n', note: 'k 可以比段落多；A1 和 A 不同' },
        { kind: 'error', input: '2\nq1 - A,B wrong\n', output: 'q1 made-up\nhit 0/0\n', note: '沒有任何題目有答案' },
      ],
      hints: ['先用逗號切開排名，再取前 k 個；不要直接在文字裡找編號。', '先判斷知識庫有沒有，再判斷有沒有取回，最後才看回答。'],
      solution: { Python: code`import sys

k = int(input())
hit = known = 0
for line in sys.stdin:
    if not line.strip():
        continue
    name, gold, ranking, said = line.split()
    if gold == "-":
        print(name, "good" if said == "declined" else "made-up")
        continue
    known += 1
    if gold not in ranking.split(",")[:k]:
        print(name, "retrieval")
        continue
    hit += 1
    print(name, "good" if said == "right" else "generation")
print(f"hit {hit}/{known}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm14-q-what', prompt: '圖書館把開放時間從五點改成六點。用 RAG 的問答程式要做什麼？',
      options: ['重新訓練模型', '把提示寫得更長', '更新知識庫裡的那一段', '把溫度調低'],
      answer: 2, explanation: '模型沒有改變，改變的是它看到的段落。換掉那一段，下一次檢索就會拿到新的時間。',
    },
    {
      id: 'llm14-q-generation', prompt: '取回的段落寫著「可以續借一次」，回答卻說「可以續借兩次」。這是哪一種失敗？',
      options: ['生成失敗', '檢索失敗', '知識庫缺少資料', '沒有失敗，因為有出處'],
      answer: 0, explanation: '答案已經在提示裡，模型卻寫錯了。換更好的檢索不會有幫助，要改提示或模型。',
    },
    {
      id: 'llm14-q-retrieval', prompt: '10 題答錯，其中 8 題的答案不在取回的段落裡。最先該做什麼？',
      options: ['把提示寫得更有禮貌', '換一個更會寫作的模型', '要求模型不要亂編', '改善檢索，例如增加 k 或改變切法'],
      answer: 3, explanation: '模型看不到答案，提示寫得再好也沒有用。要求不亂編可以讓它照實說，但是仍然答不出來。',
    },
    {
      id: 'llm14-q-source', prompt: '回答寫「工本費 500 元 [2]」，第 2 段存在，寫的是 50 元。檢查「編號存不存在」的程式會說什麼？',
      options: ['沒有出處', '沒有問題，因為第 2 段存在', '金額錯了', '第 2 段不存在'],
      answer: 1, explanation: '它只檢查編號。內容有沒有這樣寫，要另外比對，或讓使用者點開原文。',
    },
    {
      id: 'llm14-q-choose', prompt: '想讓模型每次都用固定的三句話格式回答，內容都寫在問題裡。哪一種做法最不相關？',
      options: ['在提示裡寫清楚格式', '給幾個例子', '建立知識庫做檢索', '微調'],
      answer: 2, explanation: 'RAG 補的是模型不知道的資料。這裡缺的是格式，先用提示與例子，不夠再考慮微調。',
    },
    {
      id: 'llm14-q-permission', prompt: '知識庫裡有老師才能看的文件。學生發問時，最安全的做法是什麼？',
      options: ['檢索之前先依身分過濾，不取回那些文件', '取回之後，在提示裡寫「不要告訴學生」', '把那些文件排在最後面', '請學生自己說是不是老師'],
      answer: 0, explanation: '進了提示的內容就可能被說出來。不該看的文件，一開始就不要取回。',
    },
    {
      id: 'llm14-q-k', prompt: '把 k 從 2 改成 20，最可能發生什麼？',
      options: ['一定每題都答對', '提示變短，費用變少', '模型會重新訓練', '更可能包含答案，但是提示變長，不相關的段落也變多'],
      answer: 3, explanation: 'k 是取捨。用同一組測試問題比較幾個值，選夠用的最小值。',
    },
    {
      id: 'llm14-q-honest', prompt: '知識庫裡沒有彩色影印的價格。最好的回答是什麼？',
      options: ['寫一個附近影印店的價格', '說資料裡沒有，並請讀者問櫃台', '用黑白的價格乘以五', '不回答任何文字'],
      answer: 1, explanation: '照實說沒有資料是正確的結果，並給讀者下一步。提示要明白允許這樣回答。',
    },
  ],
  llm: {
    passages: [
      {
        view: 'answer', id: 'llm14-a-library', title: '圖書館的小幫手，找到了哪幾段？',
        description: '先看排名和這次取回哪幾段，再看回答和出處。把「取回幾段」改大，看結果有沒有改變。',
        list: {
          dimensions: ['時間', '借還', '費用', '空間', '飲食'],
          words: {
            週日: [3, 0, 0, 0, 0], 週一: [3, 0, 0, 1, 0], 週五: [2, 0, 0, 0, 0], 開放: [2, 0, 0, 1, 0], 閉館: [2, 0, 0, 0, 0], 關門: [2, 0, 0, 0, 0], 幾點: [2, 0, 0, 0, 0],
            借書證: [0, 3, 1, 0, 0], 續借: [1, 3, 0, 0, 0], 借: [0, 3, 0, 0, 0], 書: [0, 1, 0, 0, 0], 補發: [0, 1, 2, 0, 0], 工本費: [0, 0, 1, 0, 0], 元: [0, 0, 1, 0, 0], 影印: [0, 0, 2, 1, 0], 多少錢: [0, 0, 2, 0, 0], 彩色: [0, 0, 1, 0, 0],
            自習室: [0, 0, 0, 3, 0], 預約: [1, 0, 0, 2, 0], 館內: [0, 0, 0, 2, 0], 無線網路: [0, 0, 0, 1, 0], 喝水: [0, 0, 0, 0, 3], 食物: [0, 0, 0, 0, 3], 吃: [0, 0, 0, 0, 2],
          },
        },
        passages: [
          { id: 'sunday', title: '週日', text: '週日開放到下午五點，之後閉館。' },
          { id: 'weekday', title: '平日', text: '週一到週五開放到晚上九點。' },
          { id: 'loan', title: '借期', text: '每本書可借兩週，可以續借一次。' },
          { id: 'card', title: '借書證', text: '借書證遺失要先補發，工本費 50 元。' },
          { id: 'room', title: '自習室', text: '自習室每次最多使用三小時，要先預約。' },
          { id: 'food', title: '飲食', text: '館內只能喝水，食物請在一樓門口吃完。' },
          { id: 'print', title: '影印', text: '影印一張 2 元，只有黑白。' },
        ],
        questions: [
          { id: 'sunday', label: '週日幾點關門', text: '週日幾點關門？', evidence: '下午五點', truth: '五點', found: { claims: [{ text: '週日開放到下午五點。', cites: 'sunday', says: '週日開放到下午五點' }] }, missing: { claims: [{ text: '資料裡沒有週日的時間。' }], declines: true } },
          { id: 'card', label: '借書證不見了', text: '借書證不見了，要怎麼借書？', evidence: '先補發', truth: '補發', found: { claims: [{ text: '要先補發借書證。', cites: 'card', says: '先補發' }, { text: '工本費是 50 元。', cites: 'card', says: '工本費 50 元' }] }, missing: { claims: [{ text: '帶學生證就可以直接借。', cites: 'loan' }] } },
          { id: 'renew', label: '可以續借幾次', text: '借的書可以續借幾次？', evidence: '續借一次', truth: '一次', found: { claims: [{ text: '可以續借兩次。', cites: 'loan' }] }, missing: { claims: [{ text: '資料裡沒有續借的規定。' }], declines: true } },
          { id: 'colour', label: '彩色影印', text: '彩色影印一張多少錢？', missing: { claims: [{ text: '彩色影印一張 10 元。', cites: 'price-list' }] }, fabricates: true },
          { id: 'wifi', label: '無線網路', text: '館內無線網路的密碼是什麼？', missing: { claims: [{ text: '資料裡沒有無線網路的密碼，請問櫃台。' }], declines: true } },
        ],
        question: 'sunday', ks: [1, 2, 3], k: 1,
      },
    ],
    exercises: [
      {
        id: 'llm14-p-rank', kind: 'table', title: '練習：答案排第幾名',
        statement: '用「圖書館的小幫手，找到了哪幾段？」的「借書證不見了」。看所有段落的排名。',
        blanks: [
          { id: 'rank', label: '寫著答案的段落排第幾名', query: { of: 'rag-rank', explorer: 'llm14-a-library', question: 'card' }, answer: 2 },
          { id: 'titles', label: '取回 2 段時，是哪兩段（寫標題，用 | 分開）', query: { of: 'rag-passages', explorer: 'llm14-a-library', question: 'card', k: 2 }, answer: '借期|借書證' },
        ],
        hints: ['答案要說明借書證不見時怎麼辦。', '照名次的順序寫。'],
        explanation: '問題裡的「借」和「書」讓借期的公告排到第 1 名。寫著補發的公告是第 2 名，所以 k 至少要是 2。',
        mistakes: [
          { answer: { rank: '1', titles: '借期|借書證' }, why: '第 1 名是分數最高的段落，不一定寫著答案。借期的公告沒有說遺失怎麼辦。' },
          { answer: { rank: '2', titles: '借書證|借期' }, why: '順序要照分數，由高到低。' },
        ],
      },
      {
        id: 'llm14-p-outcome', kind: 'choice', title: '練習：這是哪一種結果',
        statement: '用同一個探索器的「可以續借幾次」，取回 3 段。先自己判斷，再核對。',
        query: { of: 'rag-outcome', explorer: 'llm14-a-library', question: 'renew', k: 3 },
        options: ['檢索失敗', '編造', '生成失敗', '答對，而且有根據'], answer: 2,
        hints: ['先看寫著「續借」的段落有沒有取回，再看回答說幾次。'],
        explanation: '寫著「續借一次」的段落排第 1 名，已經取回，回答卻寫兩次。取回再多段也不會變好。',
        mistakes: [
          { answer: { choice: '0' }, why: '寫著答案的段落有取回，檢索沒有問題。' },
          { answer: { choice: '1' }, why: '編造是知識庫裡根本沒有答案。這題的答案寫在借期的公告裡。' },
          { answer: { choice: '3' }, why: '有寫出處，但是那一段寫的是一次，不是兩次。' },
        ],
      },
    ],
  },
};
