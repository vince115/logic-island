import type { LessonContent } from '../schema';
import type { BpeTable } from '@/lib/llm/bpe';

const code = String.raw;

/**
 * LLM05 預訓練目標與資料. A python-code + llm-explorer lesson (token-explorer). Every Python example and reference solution uses
 * the standard library only and was run to produce the outputs written here.
 *
 * llm05-cat: twelve merges trained on one English sentence, so that every word is one token, and three recorded scorings
 * (示意資料, not any real model's output) whose probabilities are powers of two: the losses are whole bits and can be added by hand.
 * 2+3+1+1+1+2 = 10, 2+3+4+1+1+3 = 14 and 2+3+1+1+1+10 = 18 bits over six tokens. The same numbers are in the second Python example.
 *
 * The documents and the exam questions are written for the lesson. Sources of the statements about real models: BERT (arXiv
 * 1810.04805, §3.1 and appendix A), GPT-3 (arXiv 2005.14165, §2.2, §4, appendices A and C), Lee et al. (arXiv 2107.06499, abstract).
 */
const CAT_CORPUS = 'the cat sat on the mat the cat sat on the mat';
const CAT_TABLE: BpeTable = {
  merges: [
    ['a', 't'], ['t', 'h'], ['th', 'e'], [' ', 'the'], [' ', 'c'], [' c', 'at'],
    [' ', 's'], [' s', 'at'], [' ', 'o'], [' o', 'n'], [' ', 'm'], [' m', 'at'],
  ],
};

export const LLM05: LessonContent = {
  lessonId: 'LLM05',
  motivation: 'LLM04 的模型從一堆文字學會猜下一個字，可是「一堆文字」從哪裡來、要怎麼出題，沒有細說。預訓練不需要人工寫答案：把文字本身藏起一部分，藏起來的就是答案。藏法不同，訓練出來的模型擅長的事也不同。有了題目，還要有分數，交叉熵與困惑度就是這個分數。最後是資料：網路上抓來的文字有大量重複、廣告與雜訊，甚至混進了考試題目，讓模型看起來比實際厲害。這一課用小小的句子把四件事都做一遍：出題、計分、清理資料，以及檢查考題有沒有外洩。',
  sections: [
    {
      id: 'llm05-objectives', title: '兩種出題方式：猜下一個，或猜被蓋住的',
      blocks: [
        { type: 'p', text: '預訓練（pretraining）是模型學的第一個階段：讀大量文字，不針對任何一項工作。題目與答案都來自文字本身，所以不需要人工標註，這種做法叫自監督學習。最常見的出題方式有兩種。' },
        { type: 'p', text: '因果語言模型（causal LM）從左邊讀到右邊，每個位置都猜下一個 token。答案就是同一串 token 往後錯開一格。遮罩語言模型（masked LM）則蓋住其中幾個 token，讓模型看整個句子，猜被蓋住的是什麼。' },
        { type: 'example', id: 'llm05-e-objectives' },
        { type: 'p', text: '同一句話，因果語言模型得到 7 題，遮罩語言模型只有 2 題。沒有被蓋住的字，答案就擺在眼前，猜對了也學不到東西，所以不計分。' },
        { type: 'table', head: ['', '因果語言模型', '遮罩語言模型'], rows: [
          ['看得到什麼', '只有前面的 token（因果遮罩）', '前後都看得到，除了被蓋住的位置'],
          ['哪些位置計分', '每一個位置', '只有選中的位置'],
          ['適合做什麼', '逐字生成：聊天、寫作、寫程式', '理解整段文字：分類、抽取、搜尋用的向量'],
          ['代表', 'GPT 類', 'BERT 類'],
        ] },
        { type: 'p', text: '選多少位置來蓋也是設計的一部分。原版 BERT 隨機選 15% 的 token 當題目；選中的位置有 80% 換成 [MASK]、10% 換成隨機的 token、10% 保持原樣。後面兩種是為了不讓模型只在看到 [MASK] 時才認真，因為實際使用時文字裡沒有 [MASK]。' },
        { type: 'callout', tone: 'warning', title: '「遮罩語言模型看得比較多，所以比較會寫文章」', text: '不對。它練習的是前後都有字的填空。寫文章時後面還沒有字，正好是它沒練習過的情況。因果語言模型看得比較少，但它每一步練習的事就是生成時要做的事。' },
      ],
    },
    {
      id: 'llm05-score', title: '計分：交叉熵與困惑度',
      blocks: [
        { type: 'p', text: '模型在每個位置給出一整排機率，計分只看一個數：它給正確答案的機率 p。損失是 −log₂ p，單位是位元：p = 1/2 是 1 位元，1/4 是 2 位元，1/8 是 3 位元。p 越小，代表越意外，損失越大。' },
        { type: 'list', ordered: true, items: [
          '每個 token 算出 −log₂ p。',
          '全部加起來，除以計分的 token 數，就是交叉熵（cross-entropy）。',
          '困惑度（perplexity）= 2 的「交叉熵」次方。',
        ] },
        { type: 'p', text: '困惑度可以讀成「平均每一步像在幾個一樣可能的選項裡猜」。每次都在 8 個選項裡亂猜，交叉熵是 3 位元，困惑度正好是 8。兩個數字都是越低越好。' },
        { type: 'p', text: '探索器把每個單字切成一個 token。展開「每個 token 的機率、交叉熵與困惑度」，有三句話的計分表。機率是課程寫的示意資料，都是 1/2、1/4、1/8 這類數字，方便你用心算核對。' },
        { type: 'example', id: 'llm05-cat' },
        { type: 'p', text: '第一句的損失是 2 + 3 + 1 + 1 + 1 + 2 = 10 位元，平均 1.667 位元，困惑度 3.175。第三句前五個 token 和第一句一樣，只有最後一個從 1/4 變成 1/1024，也就是 10 位元：平均就升到 3 位元，困惑度變成 8。一個非常意外的 token 就能明顯拉高平均。' },
        { type: 'example', id: 'llm05-e-score' },
        { type: 'p', text: '程式的最後兩行是比較困惑度時最常見的陷阱。同一句話的總損失一樣是 12 位元，切成 4 個 token 的困惑度是 8，切成 6 個 token 是 4。模型沒有變好，只是分母變大了。所以斷詞器不同的模型，不能直接比較每個 token 的困惑度，要換成每個字元或每個位元組的平均。' },
        { type: 'table', head: ['容易混淆的地方', '說明'], rows: [
          ['位元與 nat', '用 log₂ 的單位是位元，用自然對數的單位是 nat。1 位元約 0.693 nat。困惑度分別是 2 的次方與 e 的次方，算出來相同'],
          ['平均機率', '不能先把機率平均再取 log。要先取 log 再平均'],
          ['遮罩語言模型的損失', '只算被蓋住的位置，而且前後都看得到，不能和因果語言模型的困惑度互相比較'],
          ['用哪些文字計分', '要用沒有拿來訓練的文字。訓練過的文字分數好，可能只是背起來了'],
        ] },
      ],
    },
    {
      id: 'llm05-clean', title: '清理、過濾與去重',
      blocks: [
        { type: 'p', text: '預訓練語料常常來自網頁，同一段公告會出現在幾百個網站，也有只剩選單或廣告的頁面。常見的處理順序是：' },
        { type: 'list', ordered: true, items: [
          '整理：統一編碼與全形半形，去掉多餘的空白與網頁標籤。',
          '過濾：去掉太短、一直重複同一個詞、語言不對，或含有個人資料的內容。',
          '完全相同的去重：整理之後一模一樣的，只留一份。',
          '幾乎相同的去重：只差標點或幾個字的，也只留一份。',
        ] },
        { type: 'p', text: '為什麼要去重？重複的文字等於多讀了好幾次，模型會把它背下來，而不是學到規律；同樣的運算量也能讀到比較多不同的內容。2021 年一篇研究去重的論文發現，常用的資料集裡有許多幾乎相同的文件；去重之後，模型原封不動吐出訓練文字的情形約減少為十分之一，驗證集和訓練資料重疊的問題也變小。' },
        { type: 'p', text: '幾乎相同要怎麼判斷？把每份文件切成連續 3 個字元的片段，比較兩個集合：共同的片段數 ÷ 全部不同的片段數，叫 Jaccard 相似度。完全相同是 1，沒有共同片段是 0。' },
        { type: 'example', id: 'llm05-e-clean' },
        { type: 'p', text: '8 份最後剩 4 份。逗號變成半形，是 NFKC 整理的結果。兩句海龜只差一個標點，重疊 0.88，去掉一份。可是兩句火山說的是同一件事，重疊只有 0.17，兩份都留下：片段比對看的是字面，不是意思。把門檻降到 0.17 也不行，會誤刪許多只是剛好用了相同詞語的文件。' },
        { type: 'p', text: '程式拿每一份和留下的每一份比較，文件一多就太慢。真正的語料有上億份文件，會先用雜湊（例如 MinHash）把可能相似的放在一起，只比較同一組裡的。' },
        { type: 'callout', tone: 'note', title: '過濾的規則也會造成偏差', text: '每一條過濾規則都在決定模型看得到誰的文字。例如「太短就不要」會去掉許多對話與詩，用英文網頁訓練的品質分類器可能把其他語言的好文章當成雜訊。規則訂好之後，要抽樣看被丟掉的是什麼。' },
      ],
    },
    {
      id: 'llm05-contamination', title: '資料污染：考題已經在課本裡',
      blocks: [
        { type: 'p', text: '要知道模型學得好不好，會用它沒看過的題目來考。如果題目已經出現在訓練資料裡，就叫資料污染（data contamination）。模型可能只是背過答案，分數會比真正的能力高。網路語料特別容易這樣，因為公開的測驗題本來就放在網路上。' },
        { type: 'p', text: '檢查的方法和去重很像：把每一題切成連續 8 個字元的片段，看有多少比例在訓練資料裡出現過。超過一半就當成看過，另外算一次分數。' },
        { type: 'example', id: 'llm05-e-contamination' },
        { type: 'p', text: '六題答對四題，67%。去掉看過的兩題，剩下四題答對兩題，50%。兩個分數都要報告，並說明怎麼判斷、去掉了幾題。' },
        { type: 'p', text: '但檢查還是漏了一題。「台灣最高的山叫什麼名字？」的重疊是 0%，訓練資料裡卻有「台灣最高的山是玉山」。換一種說法，片段就對不上。所以找不到重疊，只能說「沒有找到字面相同的」，不能說「沒有污染」。翻譯成別的語言、換了人名或數字的題目也一樣抓不到。' },
        { type: 'p', text: '真實的例子：GPT-3 的論文說明，作者在訓練前試著移除和測驗題重疊的文件，但程式有錯，有些重疊沒有移除，而重新訓練太貴。他們的做法是另外分析重疊對各項分數的影響，並把可疑的結果標示出來。' },
        { type: 'table', head: ['做法', '能解決什麼', '解決不了什麼'], rows: [
          ['訓練前移除和考題重疊的文件', '字面相同的題目', '改寫過、翻譯過的題目'],
          ['評估時分開報告看過與沒看過的題目', '讓讀的人知道分數可能偏高', '漏掉的污染'],
          ['用訓練資料截止之後才寫的新題目', '訓練時不可能看過', '題目公開之後，下一個模型就可能看過'],
          ['不公開的題庫', '外人無法把它放進訓練資料', '別人無法核對題目的品質'],
        ] },
        { type: 'callout', tone: 'warning', title: '「去掉看過的題目之後分數沒有變，所以沒有污染」', text: '不一定。檢查抓不到改寫過的題目，而且剩下的題目可能剛好比較簡單。分數沒有變是好消息，但不是證明。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm05-e-objectives', title: '同一句話的兩種題目',
      description: '把一句話做成因果語言模型與遮罩語言模型的題目：看得到什麼、答案是什麼、哪些位置計分。被蓋住的位置在這裡直接指定，真正的訓練會隨機選。',
      code: { Python: code`# 同一句話，做出兩種訓練題目
tokens = ['小明', '在', '公園', '裡', '放', '風箏', '。']

def causal(tokens):
    """答案就是往後錯開一格的同一串 token，每個位置都計分。"""
    ids = ['<s>'] + tokens
    return list(zip(ids[:-1], ids[1:]))

def masked(tokens, chosen):
    """選中的位置換成 [MASK]，只有這些位置計分；None 是不計分。"""
    shown = ['[MASK]' if i in chosen else t for i, t in enumerate(tokens)]
    labels = [t if i in chosen else None for i, t in enumerate(tokens)]
    return shown, labels

pairs = causal(tokens)
print('因果語言模型')
for i, (last, answer) in enumerate(pairs):
    print(f'  看到第 {i} 個（{last}）為止，猜 {answer}')

shown, labels = masked(tokens, {2, 5})
print('遮罩語言模型')
print('  看到', ' '.join(shown))
for i, answer in enumerate(labels):
    if answer is not None:
        print(f'  看整句，猜第 {i} 個：{answer}')

print('計分的位置：', len(pairs), '個和', sum(t is not None for t in labels), '個')` },
      output: '因果語言模型\n  看到第 0 個（<s>）為止，猜 小明\n  看到第 1 個（小明）為止，猜 在\n  看到第 2 個（在）為止，猜 公園\n  看到第 3 個（公園）為止，猜 裡\n  看到第 4 個（裡）為止，猜 放\n  看到第 5 個（放）為止，猜 風箏\n  看到第 6 個（風箏）為止，猜 。\n遮罩語言模型\n  看到 小明 在 [MASK] 裡 放 [MASK] 。\n  看整句，猜第 2 個：公園\n  看整句，猜第 5 個：風箏\n計分的位置： 7 個和 2 個',
    },
    {
      id: 'llm05-e-score', title: '交叉熵與困惑度',
      description: '用探索器計分表裡的機率（示意資料）算交叉熵與困惑度，再看同樣的總損失分給不同個數的 token 會怎樣。',
      code: { Python: code`import math

def cross_entropy(probs):
    """每個 token 平均要多少位元：-log2(p) 的平均。"""
    return sum(-math.log2(p) for p in probs) / len(probs)

def perplexity(probs):
    return 2 ** cross_entropy(probs)

texts = {
    '順的句子': [1/4, 1/8, 1/2, 1/2, 1/2, 1/4],
    '換了順序': [1/4, 1/8, 1/16, 1/2, 1/2, 1/8],
    '最後一個很意外': [1/4, 1/8, 1/2, 1/2, 1/2, 1/1024],
    '每次都在 8 個裡亂猜': [1/8] * 6,
}
for name, probs in texts.items():
    print(f'{name}：交叉熵 {cross_entropy(probs):.3f} 位元，困惑度 {perplexity(probs):.3f}')

# 同一句話的總位元數相同，只是切成不同個數的 token
for n in [4, 6]:
    print(f'12 位元分給 {n} 個 token：困惑度 {2 ** (12 / n):.0f}')` },
      output: '順的句子：交叉熵 1.667 位元，困惑度 3.175\n換了順序：交叉熵 2.333 位元，困惑度 5.040\n最後一個很意外：交叉熵 3.000 位元，困惑度 8.000\n每次都在 8 個裡亂猜：交叉熵 3.000 位元，困惑度 8.000\n12 位元分給 4 個 token：困惑度 8\n12 位元分給 6 個 token：困惑度 4',
    },
    {
      id: 'llm05-e-clean', title: '整理、過濾與去重',
      description: '8 份短文件（課程撰寫）依序整理、去掉完全相同的、過濾，再用 3 個字元的片段去掉幾乎相同的，印出每一步剩幾份。',
      code: { Python: code`import unicodedata

raw = [
    '海龜在沙灘上產卵，每年夏天都會回來。',
    '  海龜在沙灘上產卵，每年夏天都會回來。 ',
    '海龜在沙灘上產卵，每年夏天都會回來！',
    '特價　特價　特價　特價　特價　快來買',
    '火山噴發時，岩漿會沿著裂縫流出地面。',
    '好',
    '火山噴發的時候，岩漿順著裂縫流到地面上。',
    '蜜蜂用舞蹈告訴同伴花在哪個方向。',
]

def clean(text):
    """全形與半形統一（NFKC），連續的空白變成一個。"""
    return ' '.join(unicodedata.normalize('NFKC', text).split())

def good(text):
    """太短，或同一個詞占了一半以上，就不要。"""
    words = text.split()
    most = max(words.count(w) for w in words)
    return len(text) >= 8 and (len(words) < 4 or most / len(words) <= 0.5)

def pieces(text, n=3):
    return {text[i:i + n] for i in range(len(text) - n + 1)}

def overlap(a, b):
    x, y = pieces(a), pieces(b)
    return len(x & y) / len(x | y)

docs = [clean(t) for t in raw]
print('整理之後', len(docs), '份')
docs = list(dict.fromkeys(docs))  # 保留第一次出現的，順序不變
print('去掉完全相同的，剩', len(docs), '份')
docs = [t for t in docs if good(t)]
print('過濾之後，剩', len(docs), '份')
kept = []
for t in docs:
    score, like = max(((overlap(t, k), k) for k in kept), default=(0, ''))
    if score >= 0.6:
        print(f'  不留「{t}」，重疊 {score:.2f}')
    else:
        print(f'  留下「{t}」，最高的重疊 {score:.2f}')
        kept.append(t)
print('去掉幾乎相同的，剩', len(kept), '份')` },
      output: '整理之後 8 份\n去掉完全相同的，剩 7 份\n過濾之後，剩 5 份\n  留下「海龜在沙灘上產卵,每年夏天都會回來。」，最高的重疊 0.00\n  不留「海龜在沙灘上產卵,每年夏天都會回來!」，重疊 0.88\n  留下「火山噴發時,岩漿會沿著裂縫流出地面。」，最高的重疊 0.00\n  留下「火山噴發的時候,岩漿順著裂縫流到地面上。」，最高的重疊 0.17\n  留下「蜜蜂用舞蹈告訴同伴花在哪個方向。」，最高的重疊 0.00\n去掉幾乎相同的，剩 4 份',
    },
    {
      id: 'llm05-e-contamination', title: '找出訓練資料裡的考題',
      description: '三份訓練文件與六題考題都是課程撰寫的示意資料，答對與否也是。計算每一題有多少片段出現在訓練資料裡，比較去掉之前與之後的分數。',
      code: { Python: code`def pieces(text, n=8):
    return {text[i:i + n] for i in range(len(text) - n + 1)}

train = [
    '考古題：光合作用主要在植物的哪個構造進行？答案是葉綠體。',
    '考古題：聲音在空氣、水和鋼鐵中，哪一種傳得最快？答案是鋼鐵。',
    '地理筆記：台灣最高的山是玉山，標高 3,952 公尺。',
]
exam = [  # (題目, 模型有沒有答對)：示意資料
    ('光合作用主要在植物的哪個構造進行？', True),
    ('聲音在空氣、水和鋼鐵中，哪一種傳得最快？', True),
    ('台灣最高的山叫什麼名字？', True),
    ('為什麼夏天的白天比冬天的長？', True),
    ('把冰塊放進溫水裡，水溫會怎麼變化？', False),
    ('一公斤的鐵和一公斤的棉花，哪個比較重？', False),
]
seen = set().union(*(pieces(t) for t in train))

def share(question):
    """題目的片段有多少比例出現在訓練資料裡。"""
    p = pieces(question)
    return len(p & seen) / len(p)

def score(rows):
    right = sum(ok for _, ok in rows)
    return f'{right}/{len(rows)} = {right / len(rows):.0%}'

for q, ok in exam:
    print(f'{share(q):4.0%}  {"答對" if ok else "答錯"}  {q}')
clean = [(q, ok) for q, ok in exam if share(q) < 0.5]
print('全部的題目：', score(exam))
print('去掉看過的：', score(clean))` },
      output: '100%  答對  光合作用主要在植物的哪個構造進行？\n100%  答對  聲音在空氣、水和鋼鐵中，哪一種傳得最快？\n  0%  答對  台灣最高的山叫什麼名字？\n  0%  答對  為什麼夏天的白天比冬天的長？\n  0%  答錯  把冰塊放進溫水裡，水溫會怎麼變化？\n  0%  答錯  一公斤的鐵和一公斤的棉花，哪個比較重？\n全部的題目： 4/6 = 67%\n去掉看過的： 2/4 = 50%',
    },
  ],
  exercises: [
    {
      id: 'llm05-x-dedupe', title: '去掉幾乎相同的文件',
      statement: '依序處理每一份文件，決定要不要留下。先整理：用 `unicodedata.normalize("NFKC", …)`，再把連續的空白變成一個、去掉頭尾的空白。接著：(1) 整理後比 n 個字元短，印 `short`，不留下。(2) 依編號順序和每一份已經留下的文件比較：文字完全相同，印 `same as j`，不留下；否則把兩份各切成連續 n 個字元的片段集合，共同的片段數 c、全部不同的片段數 u，如果 c/u 達到門檻（大於或等於 T%），印 `near j (c/u)`，不留下。遇到第一份符合的就停止比較。(3) 都不符合，印 `keep`，留下。',
      inputFormat: '第一行三個整數：片段長度 n、門檻 T（百分比）與文件數 M。接著 M 行，每行一份文件。結尾的空行會被忽略。',
      outputFormat: '每份文件印一行 `編號: 結果`，編號從 1 開始，分數不約分；最後印 `kept:` 與留下的編號，以空白分隔，一份都沒有時印 `kept: none`。第一行不是三個整數、n 不在 1–20、T 不在 1–100、M 不在 1–50、行數和 M 不符，或有一份文件是空白時，只印 `invalid input`。',
      constraints: ['1 ≤ n ≤ 20，1 ≤ T ≤ 100，1 ≤ M ≤ 50', '門檻用整數比較：c × 100 ≥ T × u', '只和留下來的文件比較'],
      samples: [
        { kind: 'normal', input: '3 60 5\n海龜在沙灘上產卵，每年夏天都會回來。\n  海龜在沙灘上產卵，每年夏天都會回來。\n海龜在沙灘上產卵，每年夏天都會回來！\n蜜蜂用舞蹈告訴同伴花在哪個方向。\n好\n', output: '1: keep\n2: same as 1\n3: near 1 (15/17)\n4: keep\n5: short\nkept: 1 4\n', note: '課文的句子：第 2 份整理後和第 1 份相同，第 3 份只差最後的標點，第 5 份比 3 個字元還短' },
        { kind: 'edge', input: '2 50 3\nabcd\nabce\nabcf\n', output: '1: keep\n2: near 1 (2/4)\n3: near 1 (2/4)\nkept: 1\n', note: '重疊剛好 2/4 = 50%，達到門檻就算幾乎相同' },
      ],
      tests: [
        { kind: 'normal', input: '3 80 4\nthe cat sat on the mat\nthe cat sat on a mat\nthe cat sat on the mat today\na dog ran in the park\n', output: '1: keep\n2: keep\n3: keep\n4: keep\nkept: 1 2 3 4\n', note: '門檻 80%：只多幾個字元的第 3 份也沒有達到，四份都留下' },
        { kind: 'normal', input: '3 70 4\nthe cat sat on the mat\nthe cat sat on a mat\nthe cat sat on the mat today\na dog ran in the park\n', output: '1: keep\n2: near 1 (14/20)\n3: near 1 (17/22)\n4: keep\nkept: 1 4\n', note: '同樣的文件，門檻降到 70%' },
        { kind: 'normal', input: '1 100 4\nabc\ncab\nabd\naabbcc\n', output: '1: keep\n2: near 1 (3/3)\n3: keep\n4: near 1 (3/3)\nkept: 1 3\n', note: '片段長度 1：只看用了哪些字元，順序與次數都不算，不同的文字也可能 100% 重疊' },
        { kind: 'edge', input: '2 60 3\nabcdef\nabcdxy\nabxycd\n', output: '1: keep\n2: keep\n3: keep\nkept: 1 2 3\n', note: '有共同的片段，但都沒有達到 60%：三份都留下' },
        { kind: 'edge', input: '2 40 4\nabcdef\nabcdxy\ncdxyzw\nabcdef\n', output: '1: keep\n2: near 1 (3/7)\n3: keep\n4: same as 1\nkept: 1 3\n', note: '第 2 份沒有留下，所以第 3 份不會因為像第 2 份而被去掉' },
        { kind: 'edge', input: '5 50 3\nabcd\nabcde\nabcd\n', output: '1: short\n2: keep\n3: short\nkept: 2\n', note: '比片段長度短的文件一律是 short，不和別人比較' },
        { kind: 'edge', input: '3 1 2\nＡＢＣ　１２３\nABC 123\n', output: '1: keep\n2: same as 1\nkept: 1\n', note: '全形與半形經過 NFKC 之後相同' },
        { kind: 'edge', input: '4 90 1\n只有一份文件\n', output: '1: keep\nkept: 1\n', note: '只有一份' },
        { kind: 'edge', input: '20 50 2\n短\n也短\n', output: '1: short\n2: short\nkept: none\n', note: '全部都太短：kept 是 none' },
        { kind: 'error', input: '0 50 1\nabc\n', output: 'invalid input\n', note: '片段長度必須是 1–20' },
        { kind: 'error', input: '3 101 1\nabc\n', output: 'invalid input\n', note: '門檻必須是 1–100' },
        { kind: 'error', input: '3 50 3\nabc\nabcd\n', output: 'invalid input\n', note: '宣告 3 份，只給 2 份' },
        { kind: 'error', input: '3 50 2\nabc\n   \nabcd\n', output: 'invalid input\n', note: '文件那一行不能是空白' },
        { kind: 'error', input: '3 50\nabc\n', output: 'invalid input\n', note: '第一行少一個數' },
      ],
      hints: [
        '`" ".join(text.split())` 會把連續的空白變成一個，並去掉頭尾的空白。',
        '片段的集合可以寫成 `{text[i:i + n] for i in range(len(text) - n + 1)}`。',
        '留下文件時，把編號、文字與片段集合一起存起來，之後就不用重算。',
        '常見錯誤（測資會抓到）：和沒有留下的文件比較、只和前一份比較、門檻寫成大於、把重疊 100% 當成文字完全相同。',
      ],
      solution: { Python: code`import sys
import unicodedata

def clean(text):
    return ' '.join(unicodedata.normalize('NFKC', text).split())

def pieces(text, n):
    return {text[i:i + n] for i in range(len(text) - n + 1)}

def whole(token, low, high):
    """low 到 high 之間的整數；不是就回傳 None。"""
    return int(token) if token.isascii() and token.isdigit() and low <= int(token) <= high else None

def parse(lines):
    while lines and not lines[-1].strip():
        lines.pop()  # 忽略結尾的空行
    head = lines[0].split() if lines else []
    if len(head) != 3:
        return None
    n, percent, m = whole(head[0], 1, 20), whole(head[1], 1, 100), whole(head[2], 1, 50)
    docs = [clean(line) for line in lines[1:]]
    if None in (n, percent, m) or len(docs) != m or '' in docs:
        return None
    return n, percent, docs

def dedupe(n, percent, docs):
    kept = []  # (編號, 文字, 片段)
    for i, text in enumerate(docs, 1):
        if len(text) < n:
            print(f'{i}: short')
            continue
        mine, verdict = pieces(text, n), 'keep'
        for j, other, theirs in kept:
            if text == other:
                verdict = f'same as {j}'
                break
            common, union = len(mine & theirs), len(mine | theirs)
            if common * 100 >= percent * union:  # 用整數比較，不受浮點數影響
                verdict = f'near {j} ({common}/{union})'
                break
        print(f'{i}: {verdict}')
        if verdict == 'keep':
            kept.append((i, text, mine))
    print('kept:', *([i for i, _, _ in kept] or ['none']))

parsed = parse(sys.stdin.read().replace('\r', '').split('\n'))
if parsed is None:
    print('invalid input')
else:
    dedupe(*parsed)` },
      judge: 'none',
    },
    {
      id: 'llm05-x-contamination', title: '去掉看過的題目再算分數',
      statement: '有 A 份訓練文件與 B 題考題，每題都記錄了模型有沒有答對。把每份訓練文件切成連續 n 個字元的片段，全部放進一個集合。每一題也切成片段集合，共 u 個，其中 c 個在訓練資料的集合裡。c/u 達到門檻（大於或等於 T%）就是看過的題目 `seen`，否則是 `new`。比 n 個字元短的題目沒有片段，算 `new`，印 `0/0`。最後印出全部題目的分數，以及只算 `new` 的分數。片段不能跨過兩份文件的交界。',
      inputFormat: '第一行四個整數：片段長度 n、門檻 T（百分比）、訓練文件數 A 與題數 B。接著 A 行，每行一份訓練文件；再 B 行，每行是 `1`（答對）或 `0`（答錯）、一個空白，以及題目。文件與題目頭尾的空白會去掉。結尾的空行會被忽略。',
      outputFormat: '每題印一行 `編號: c/u 結果`，分數不約分。再印 `all: 答對數/題數` 與 `new: 答對數/題數`；沒有 `new` 的題目時印 `new: none`。第一行不是四個整數、n 不在 1–20、T 不在 1–100、A 或 B 不在 1–30、行數不符、答對與否不是 0 或 1，或題目是空白時，只印 `invalid input`。',
      constraints: ['1 ≤ n ≤ 20，1 ≤ T ≤ 100，1 ≤ A、B ≤ 30', '片段是集合：同一題裡重複的片段只算一次', '門檻用整數比較：c × 100 ≥ T × u'],
      samples: [
        { kind: 'normal', input: '4 50 2 4\n考古題：光合作用在哪裡進行？答案是葉綠體。\n地理筆記：台灣最高的山是玉山。\n1 光合作用在哪裡進行？\n1 台灣第一高峰叫什麼？\n0 冰塊放進溫水會怎麼樣？\n1 夏天的白天為什麼比較長？\n', output: '1: 7/7 seen\n2: 0/7 new\n3: 0/8 new\n4: 0/9 new\nall: 3/4\nnew: 2/3\n', note: '第 1 題整題出現過；第 2 題的答案其實也在訓練資料裡，只是換了說法，所以抓不到' },
        { kind: 'edge', input: '2 50 1 2\nabcd\n1 abxy\n0 abcz\n', output: '1: 1/3 new\n2: 2/3 seen\nall: 1/2\nnew: 1/1\n', note: '1/3 沒有達到 50%，2/3 達到' },
      ],
      tests: [
        { kind: 'normal', input: '3 100 2 3\nabcdef\nuvwxyz\n1 bcde\n1 efuv\n0 wxyz\n', output: '1: 2/2 seen\n2: 0/2 new\n3: 2/2 seen\nall: 2/3\nnew: 1/1\n', note: 'efuv 的前後兩半各在一份文件裡，兩份文件之間不能接起來找' },
        { kind: 'normal', input: '3 30 1 3\nthe cat sat on the mat\n1 a cat sat here\n0 my dog ran away\n1 on the mat\n', output: '1: 6/11 seen\n2: 0/13 new\n3: 8/8 seen\nall: 2/3\nnew: 0/1\n', note: '英文也用字元片段' },
        { kind: 'edge', input: '2 50 1 1\nababab\n1 ababababab\n', output: '1: 2/2 seen\nall: 1/1\nnew: none\n', note: '片段是集合：重複的只算一次' },
        { kind: 'edge', input: '5 50 1 2\nabcdefgh\n1 abc\n0 abcdefg\n', output: '1: 0/0 new\n2: 3/3 seen\nall: 1/2\nnew: 1/1\n', note: '太短的題目沒有任何片段，算 new' },
        { kind: 'edge', input: '2 100 1 2\nabcdef\n1 abc\n1 def\n', output: '1: 2/2 seen\n2: 2/2 seen\nall: 2/2\nnew: none\n', note: '每一題都看過：沒有剩下的題目，印 none' },
        { kind: 'edge', input: '2 1 1 2\nabcdef\n0 xyz\n1 uvw\n', output: '1: 0/2 new\n2: 0/2 new\nall: 1/2\nnew: 1/2\n', note: '門檻 1%，但一個片段都沒有出現，仍然是 new' },
        { kind: 'error', input: '2 50 1 1\nabc\n2 abc\n', output: 'invalid input\n', note: '答對與否只能是 0 或 1' },
        { kind: 'error', input: '2 50 1 2\nabc\n1 abc\n', output: 'invalid input\n', note: '宣告 2 題，只給 1 題' },
        { kind: 'error', input: '2 50 0 1\n1 abc\n', output: 'invalid input\n', note: '至少要有 1 份訓練文件' },
        { kind: 'error', input: '2 50 1 1\nabc\n1\n', output: 'invalid input\n', note: '題目不能是空的' },
      ],
      hints: [
        '訓練文件一份一份切，用 `|=` 併進同一個集合；先把文件接成一長串再切，會多出不存在的片段。',
        '`line.partition(" ")` 可以把答對與否和題目分開。',
        '題目太短時 u 是 0，0 × 100 ≥ T × 0 會成立，所以要先檢查有沒有片段。',
      ],
      solution: { Python: code`import sys

def pieces(text, n):
    return {text[i:i + n] for i in range(len(text) - n + 1)}

def whole(token, low, high):
    """low 到 high 之間的整數；不是就回傳 None。"""
    return int(token) if token.isascii() and token.isdigit() and low <= int(token) <= high else None

def parse(lines):
    while lines and not lines[-1].strip():
        lines.pop()  # 忽略結尾的空行
    head = lines[0].split() if lines else []
    if len(head) != 4:
        return None
    n, percent = whole(head[0], 1, 20), whole(head[1], 1, 100)
    a, b = whole(head[2], 1, 30), whole(head[3], 1, 30)
    if None in (n, percent, a, b) or len(lines) != 1 + a + b:
        return None
    exam = []
    for line in lines[1 + a:]:
        mark, space, question = line.partition(' ')
        if mark not in ('0', '1') or not question.strip():
            return None
        exam.append((question.strip(), int(mark)))
    return n, percent, [t.strip() for t in lines[1:1 + a]], exam

def report(name, marks):
    print(f'{name}: {sum(marks)}/{len(marks)}' if marks else f'{name}: none')

parsed = parse(sys.stdin.read().replace('\r', '').split('\n'))
if parsed is None:
    print('invalid input')
else:
    n, percent, train, exam = parsed
    seen = set()
    for text in train:
        seen |= pieces(text, n)  # 一份一份切，不會跨過兩份文件的交界
    clean = []
    for i, (question, mark) in enumerate(exam, 1):
        mine = pieces(question, n)
        common = len(mine & seen)
        seen_before = bool(mine) and common * 100 >= percent * len(mine)
        print(f'{i}: {common}/{len(mine)} {"seen" if seen_before else "new"}')
        if not seen_before:
            clean.append(mark)
    report('all', [mark for _, mark in exam])
    report('new', clean)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm05-q-labels', prompt: '訓練因果語言模型時，一段文字的正確答案從哪裡來？',
      options: ['由人工替每個句子寫下答案', '由另一個比較大的模型產生', '就是同一段文字往後錯開一格', '隨機蓋住 15% 的 token'],
      answer: 2, explanation: '每個位置要猜的就是下一個 token，答案已經在文字裡，不需要人工標註，也不需要另一個模型。隨機蓋住一部分是遮罩語言模型的做法。',
    },
    {
      id: 'llm05-q-masked', prompt: '遮罩語言模型為什麼只在被蓋住的位置計分？',
      options: ['其他位置的答案就在輸入裡，猜對了也學不到東西', '其他位置的機率一定是 0', '為了讓困惑度可以和 GPT 類的模型比較', '因為模型看不到其他位置'],
      answer: 0, explanation: '沒有被蓋住的 token 直接看得到，抄過來就是答案。那些位置的機率不會是 0；模型看得到它們，這正是遮罩語言模型的特點；兩種模型的題目不同，損失不能互相比較。',
    },
    {
      id: 'llm05-q-perplexity', prompt: '一個模型在某段文字上的困惑度是 16。下列哪一個說法正確？',
      options: ['它平均每 16 個 token 猜錯一個', '它的交叉熵是 16 位元', '它給正確答案的機率平均是 16%', '平均每一步的不確定程度，像在 16 個一樣可能的選項裡猜'],
      answer: 3, explanation: '困惑度 16 對應的交叉熵是 log₂ 16 = 4 位元，像在 16 個一樣可能的選項裡猜。它不是答錯的比例，也不是平均機率。',
    },
    {
      id: 'llm05-q-tokenizer', prompt: '模型 A 的困惑度是 20，模型 B 是 12，測的是同一篇文章，但兩個模型的斷詞器不同。可以說 B 比較好嗎？',
      options: ['可以，困惑度越低越好', '還不行：token 切得越細，同樣的總損失除以越多個，困惑度就越低，要換成每個字元的平均再比', '可以，因為文章相同', '不行，因為困惑度越高越好'],
      answer: 1, explanation: '困惑度是每個 token 的平均。斷詞器不同，token 數就不同，分母不一樣。換成每個字元或每個位元組的平均，分母才相同。',
    },
    {
      id: 'llm05-q-outlier', prompt: '一句話有 6 個 token，其中 5 個的損失都是 1 位元，最後一個是 13 位元。交叉熵是多少？',
      options: ['1 位元，因為大部分都是 1', '13 位元，取最大的', '3 位元', '18 位元'],
      answer: 2, explanation: '(5 × 1 + 13) ÷ 6 = 3 位元。18 是總和，還沒有除以 token 數。交叉熵是平均，所以一個很意外的 token 會明顯拉高它。',
    },
    {
      id: 'llm05-q-dedupe', prompt: '兩份文件意思相同，但用字差很多。用字元片段的 Jaccard 相似度去重，最可能的結果是什麼？',
      options: ['兩份都留下，因為共同的片段很少', '去掉其中一份，因為意思相同', '兩份都去掉', '相似度是 1，因為主題相同'],
      answer: 0, explanation: '片段比對只看字面。課文的兩句火山意思相近，重疊只有 0.17。要抓到意思相同的文件，得用別的方法，例如比較 embedding。',
    },
    {
      id: 'llm05-q-contamination', prompt: '下列哪一種情況最可能是資料污染？',
      options: ['訓練資料裡有錯字', '測驗題與答案出現在訓練用的網頁裡', '模型在測驗時用了比較高的 temperature', '訓練資料的語言種類很多'],
      answer: 1, explanation: '資料污染是指評估用的題目已經出現在訓練資料裡，分數可能來自背誦。錯字是品質問題，temperature 是生成設定，語言種類多不會讓考題外洩。',
    },
    {
      id: 'llm05-q-report', prompt: '檢查發現 100 題測驗題中有 20 題在訓練資料裡出現過。怎麼報告比較恰當？',
      options: ['只報告 100 題的分數，因為題數比較多', '把那 20 題都算答錯', '不報告，因為測驗已經沒有用了', '同時報告全部題目與去掉那 20 題的分數，並說明檢查的方法與限制'],
      answer: 3, explanation: '兩個分數都列出來，讀的人才能判斷影響多大；也要說明檢查只抓得到字面相同的題目。把看過的題目算答錯沒有根據，其餘 80 題仍然有參考價值。',
    },
  ],
  llm: {
    tokenizers: [
      {
        id: 'llm05-cat', title: '每個 token 的分數',
        description: '用一句英文訓練出 12 條合併規則，所以每個單字剛好是一個 token（示意資料）。展開「每個 token 的機率、交叉熵與困惑度」看三句話的計分表，自己把損失加起來核對。',
        table: CAT_TABLE, text: 'the cat sat on the mat', presets: ['the mat sat on the cat', 'the cat sat on the cat'],
        training: { corpus: CAT_CORPUS },
        scoring: [
          { id: 'plain', label: '順的句子', text: 'the cat sat on the mat', probabilities: [0.25, 0.125, 0.5, 0.5, 0.5, 0.25] },
          { id: 'swapped', label: '換了順序', text: 'the mat sat on the cat', probabilities: [0.25, 0.125, 0.0625, 0.5, 0.5, 0.125] },
          { id: 'surprise', label: '最後一個很意外', text: 'the cat sat on the cat', probabilities: [0.25, 0.125, 0.5, 0.5, 0.5, 0.0009765625] },
        ],
      },
    ],
    exercises: [
      {
        id: 'llm05-x-swapped', kind: 'number', title: '算出交叉熵',
        statement: '模型給「換了順序」這句 `the mat sat on the cat` 的 6 個 token 的機率依序是 1/4、1/8、1/16、1/2、1/2、1/8（示意資料）。先自己算出交叉熵是幾位元（四捨五入到小數第 3 位），再展開計分表核對。',
        blank: { id: 'entropy', label: '交叉熵（位元）', query: { of: 'cross-entropy', explorer: 'llm05-cat', scoring: 'swapped', base: 2 }, answer: 2.333, tolerance: 0.01 },
        hints: ['1/4 是 2 的 −2 次方，所以損失是 2 位元。', '六個損失加起來，再除以 6。'],
        explanation: '損失依序是 2、3、4、1、1、3，共 14 位元；14 ÷ 6 = 2.333 位元。',
        mistakes: [
          { answer: { value: '14' }, why: '只加總，忘了除以 token 數' },
          { answer: { value: '2.8' }, why: '除以 5：第一個 token 也要計分' },
          { answer: { value: '5.040' }, why: '這是困惑度，不是交叉熵' },
        ],
      },
      {
        id: 'llm05-x-surprise', kind: 'table', title: '一個很意外的 token',
        statement: '「最後一個很意外」這句的前五個機率是 1/4、1/8、1/2、1/2、1/2，最後一個是 1/1024（示意資料）。算出整句的交叉熵（位元）與困惑度。',
        blanks: [
          { id: 'entropy', label: '交叉熵（位元）', query: { of: 'cross-entropy', explorer: 'llm05-cat', scoring: 'surprise', base: 2 }, answer: 3, tolerance: 0.001 },
          { id: 'perplexity', label: '困惑度', query: { of: 'perplexity', explorer: 'llm05-cat', scoring: 'surprise' }, answer: 8, tolerance: 0.01 },
        ],
        hints: ['1024 是 2 的 10 次方。', '困惑度是 2 的「交叉熵」次方。'],
        explanation: '2 + 3 + 1 + 1 + 1 + 10 = 18 位元，18 ÷ 6 = 3 位元，困惑度是 2³ = 8。其他五個 token 都很順，一個 10 位元的損失就讓困惑度從 3.175 變成 8。',
        mistakes: [
          { answer: { entropy: '18', perplexity: '8' }, why: '交叉熵填了總和，沒有除以 6' },
          { answer: { entropy: '3', perplexity: '6' }, why: '把 2 的 3 次方算成 2 × 3' },
          { answer: { entropy: '3', perplexity: '20.086' }, why: '單位是位元，卻用 e 的 3 次方' },
        ],
      },
      {
        id: 'llm05-x-units', kind: 'table', title: '位元與 nat',
        statement: '「順的句子」的總損失是 10 位元，有 6 個 token（示意資料）。填出交叉熵的位元數、換成 nat 的值（1 位元約 0.6931 nat），以及困惑度，都四捨五入到小數第 3 位。',
        blanks: [
          { id: 'bits', label: '交叉熵（位元）', query: { of: 'cross-entropy', explorer: 'llm05-cat', scoring: 'plain', base: 2 }, answer: 1.667, tolerance: 0.01 },
          { id: 'nats', label: '交叉熵（nat）', query: { of: 'cross-entropy', explorer: 'llm05-cat', scoring: 'plain', base: 'e' }, answer: 1.155, tolerance: 0.01 },
          { id: 'perplexity', label: '困惑度', query: { of: 'perplexity', explorer: 'llm05-cat', scoring: 'plain' }, answer: 3.175, tolerance: 0.02 },
        ],
        hints: ['先算 10 ÷ 6。', '位元換成 nat 是乘以 0.6931。', '2 的 1.667 次方和 e 的 1.155 次方是同一個數。'],
        explanation: '10 ÷ 6 = 1.667 位元；1.667 × 0.6931 = 1.155 nat；2 的 1.667 次方 = e 的 1.155 次方 = 3.175。單位換了，困惑度不變。',
        mistakes: [
          { answer: { bits: '1.667', nats: '2.404', perplexity: '3.175' }, why: '換算方向相反：除以了 0.6931' },
          { answer: { bits: '1.667', nats: '1.155', perplexity: '5.294' }, why: '用 e 的 1.667 次方：底數要和單位一致' },
        ],
      },
    ],
  },
};
