import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * GEN08 CLIP 與圖文對齊. An llm-explorer (embedding-space) lesson with Python in the science environment (NumPy, pandas).
 * Every vector is written by hand for the lesson: 示意資料, not a real model's, and the pictures are words about a
 * picture. The same numbers are in the first explorer and the first Python example (tests/gen08-facts.test.ts compares
 * them). Vision Transformers (DL18) are not published yet, so the image encoder is explained in one sentence.
 */
const DIMENSIONS = ['貓', '狗', '車', '麵', '戶外'];
const pictures = [
  { id: 'cat', text: '窗邊睡覺的貓', vector: [0.8, 0.2, 0, 0, 0] },
  { id: 'dog', text: '草地上奔跑的狗', vector: [0.2, 0.8, 0.1, 0, 0.6] },
  { id: 'bus', text: '雨中的公車', vector: [0, 0, 0.8, 0, 0.5] },
  { id: 'noodles', text: '夜市的湯麵', vector: [0, 0, 0.1, 0.8, 0.3] },
  { id: 'note', text: '貼著「公車」紙條的貓', vector: [0.5, 0.1, 0.8, 0, 0.1] },
  { id: 'tower', text: '路邊的大樓', vector: [0, 0, 0.3, 0, 0.8] },
];

export const GEN08: LessonContent = {
  lessonId: 'GEN08',
  motivation: '在手機相簿輸入「海邊的狗」，就跳出好幾年前的照片，可是你從來沒有替照片寫過說明。以前要做到這件事，得先請人標記每一張圖，而且只能找標記過的類別。CLIP 換了一個想法：讓圖片和文字變成同一個空間裡的箭頭，意思相近的就指向同一個方向。本課用餘弦相似度做出不用訓練的分類器，也會看到它在哪些地方會很有把握地答錯。',
  sections: [
    {
      id: 'gen08-space', title: '共享嵌入空間：圖片和文字放在一起比',
      blocks: [
        { type: 'p', text: 'LLM03 把句子變成向量，用餘弦相似度比較兩句話像不像。圖片也可以變成向量。麻煩的是，如果兩邊各用自己的模型，圖片的第 1 個數字和文字的第 1 個數字意思不同，拿來比較沒有意義。' },
        { type: 'p', text: 'CLIP 有兩個編碼器。圖像編碼器把一張圖變成一個向量，可以是卷積網路，也可以是把圖切成小塊再處理的 Transformer。文字編碼器把一句話變成一個向量。兩個向量一樣長，而且是一起訓練的，所以能放進同一個共享嵌入空間（shared embedding space）。圖片可以直接和文字比。' },
        { type: 'p', text: '下面是課程自己編寫的小空間，只有 5 個數字，圖片也只用文字描述代替。選一張圖片，看哪一句話和它最接近：' },
        { type: 'example', id: 'gen08-labels' },
        { type: 'p', text: '「窗邊睡覺的貓」和「一張貓的照片」的餘弦相似度是 0.992，和公車是 0。先不要急著相信它，最後兩張圖等一下會說明。' },
        { type: 'callout', tone: 'note', title: '真正的向量長什麼樣子', text: '真正的 CLIP 向量有幾百個數字，每一個都沒有名字，本課的「貓」「戶外」只是為了看得懂。真正的圖文配對，餘弦相似度也常常只有 0.2 到 0.4，因為圖片和文字的向量各自聚成一群。所以看的是誰比較高，不是有沒有接近 1。' },
      ],
    },
    {
      id: 'gen08-contrastive', title: '對比學習：配對的拉近，其他的推遠',
      blocks: [
        { type: 'p', text: '要怎麼讓兩個編碼器說同一種話？網路上有大量「圖片加一句說明」，不必再請人標記。最早的 CLIP 用了大約 4 億組。對比學習（contrastive learning）一次拿一批，例如 3 組圖文，算出每張圖和每句話的相似度，排成一張表：' },
        { type: 'table', head: ['餘弦相似度', '文字 1', '文字 2', '文字 3'], rows: [['圖片 1', '0.99', '0.47', '0.12'], ['圖片 2', '0.22', '0.99', '0.12'], ['圖片 3', '0.02', '0.21', '0.97']] },
        { type: 'p', text: '對角線是原本就配在一起的，要愈高愈好；其他格是隨便湊的，要愈低愈好。這等於兩種選擇題：每一橫列問「這張圖是哪一句話？」，每一直行問「這句話是哪一張圖？」。把相似度乘上一個倍數，用 softmax 變成機率，再算交叉熵，兩個方向取平均，就是對比損失。' },
        { type: 'example', id: 'gen08-e-loss' },
        { type: 'p', text: '配對正確時損失是 0.002。把文字往後挪一格，全部配錯，損失變成 7.988。如果編碼器偷懶，把所有東西都變成同一個向量，損失是 1.099，也就是 3 選 1 亂猜。所以只拉近不推遠是不夠的，需要同一批裡的其他配對當作錯誤答案。' },
        { type: 'p', text: '下面從亂數開始，讓 6 組圖文自己學會靠攏。為了簡單，這裡直接移動向量，沒有真的編碼器：' },
        { type: 'example', id: 'gen08-e-train' },
        { type: 'p', text: '一開始 6 張圖只猜對 2 張，10 步之後全對。自己那一對的相似度從 −0.04 升到 0.79，別人的維持在負的。一批愈大，錯誤答案愈多，題目愈難，通常學得愈好，所以真正的訓練一批有幾千到幾萬組。' },
      ],
    },
    {
      id: 'gen08-zero', title: '零樣本分類：用句子當標籤',
      blocks: [
        { type: 'p', text: '一般的圖像分類器要先決定類別，再收集每一類的圖來訓練。有了共享空間，只要把類別寫成句子就好，這叫零樣本分類（zero-shot classification）：' },
        { type: 'list', ordered: true, items: ['把每個類別寫成一句話，例如「一張貓的照片」，用文字編碼器變成向量。', '把圖片用圖像編碼器變成向量。', '算圖片和每句話的餘弦相似度。', '最高的那一句就是答案。想加一個類別，再寫一句話就行。'] },
        { type: 'p', text: '下面用事先算好的向量，一次分完 6 張圖，數字和上面的探索器相同：' },
        { type: 'example', id: 'gen08-e-zero' },
        { type: 'p', text: '為什麼寫「一張貓的照片」，而不是只寫「貓」？因為訓練時看到的是完整的說明文字，句子愈像訓練資料，向量愈準。字有兩種意思時更重要，例如「蘋果」可以是水果，也可以是公司，多寫幾個字就分得開。實際使用時，常常用好幾種句型，再把向量平均。' },
      ],
    },
    {
      id: 'gen08-wrong', title: '最高分不代表答對',
      blocks: [
        { type: 'p', text: '看剛才結果的最後兩行。第一張是貓，身上貼著寫了「公車」的紙條，結果被分成公車，相似度 0.829，貓只有 0.538。這是真的會發生的事：CLIP 從網路學到，圖裡的字常常和說明文字有關，所以會跟著字走，而不看東西本身。' },
        { type: 'p', text: '第二張是大樓，四個標籤都不對，它還是選了公車。餘弦只有 0.629，換成機率卻是 98%。原因是 softmax 只在給定的標籤之間分配，全部加起來一定是 100%。它說的是「這四個裡面最像公車」，不是「98% 是公車」。' },
        { type: 'table', head: ['圖片', '最高的標籤', '餘弦相似度', '機率（倍數 10）'], rows: [['窗邊睡覺的貓', '貓', '0.992', '99%'], ['貼著「公車」紙條的貓', '公車', '0.829', '94%'], ['路邊的大樓', '公車', '0.629', '98%']] },
        { type: 'p', text: '所以要另外設一個門檻：最高的相似度不夠高，就說「不確定」，交給人看。門檻要用自己的圖片試出來，不能照抄別人的，因為換一個模型，數字的範圍就變了。' },
        { type: 'callout', tone: 'warning', title: '它也不太會數數和讀句子', text: '「紅球在藍盒子上」和「藍球在紅盒子上」用的字幾乎一樣，這類模型常常分不出來。數量、位置和「沒有」也是弱點。下一節會看到「沒有」的例子。' },
      ],
    },
    {
      id: 'gen08-search', title: '反過來用：用一句話找圖',
      blocks: [
        { type: 'p', text: '共享空間是雙向的。把相簿裡每張圖的向量先算好存起來，搜尋時只要算一次文字的向量，再排序。這和 LLM03 的語意搜尋是同一件事，只是文件換成圖片：' },
        { type: 'example', id: 'gen08-photos' },
        { type: 'p', text: '選「沒有貓的房間」，第一名竟然是「窗邊睡覺的貓」，相似度 0.995。這份資料是我們自己寫的，但它示範了真實的毛病：說明文字很少會寫圖裡沒有什麼，所以模型看到「貓」這個字，就往貓的方向去。' },
      ],
    },
    {
      id: 'gen08-text-encoder', title: '文字編碼器：文字生成圖像的入口',
      blocks: [
        { type: 'p', text: '擴散模型只會去雜訊，聽不懂話。要讓它照著句子畫，得先把句子變成數字，這就是文字編碼器的工作。CLIP 的文字編碼器看過大量圖片說明，它的向量帶有「這句話看起來像什麼」的資訊，所以很多圖像模型直接拿來用。' },
        { type: 'p', text: '這時用的通常不是整句一個向量，而是每個 token 一個向量，讓模型在每一步去雜訊時，都能回頭查看句子裡的每個字。生成時整個過程文字編碼器都不再改變，它聽不懂的，後面就畫不出來。' },
        { type: 'list', items: ['長度有限：最早的 CLIP 一次最多讀 77 個 token，超過的部分會被切掉，寫再多也沒有用。', '讀不準關係：誰在誰上面、誰是什麼顏色，容易搞混，畫出來就張冠李戴。', '語言有偏重：訓練的說明以英文為主時，其他語言的效果就比較差。'] },
        { type: 'p', text: '因此有些新的模型改用語言模型當文字編碼器，或兩種一起用，對長句子和位置關係的理解會好一些，代價是更多記憶體。' },
      ],
    },
    {
      id: 'gen08-bias', title: '偏誤：從網路學來的，不只有貓和狗',
      blocks: [
        { type: 'p', text: '對比學習不需要人工標記，也就沒有人逐一檢查它學了什麼。網路上的圖文怎麼配，它就怎麼學，常見的偏誤有三種：' },
        { type: 'list', items: ['代表不均：某些地方、膚色、語言的圖片很少，這些圖就比較常答錯。', '刻板印象：如果說明文字老是把某個職業和某種人配在一起，向量也會靠在一起。搜尋那個職業，結果就幾乎都是同一種人。', '標籤的影響：類別是使用者寫的。清單裡只要放進帶有貶意的詞，就一定有圖會被分過去。'] },
        { type: 'p', text: '要發現這類問題，不能只看整體的正確率。下面這組假想的結果，整體答對 80%，看起來不錯，分開看才知道乙組全部答錯：' },
        { type: 'table', head: ['假想的測試', '答對', '正確率'], rows: [['甲組', '8／8', '100%'], ['乙組', '0／2', '0%'], ['整體', '8／10', '80%']] },
        { type: 'p', text: '所以上線之前，要把測試圖片分組，各算各的正確率，再看差距有多大。組別的人數也要一起看，只有兩張圖的組，數字本來就不可靠。要不要用在會影響人的決定上，例如篩選履歷或辨認身分，不是改一改提示詞就能解決的，應該先問該不該用。' },
        { type: 'callout', tone: 'tip', title: '用之前的檢查表', text: '用自己的圖片測過嗎？有沒有分組看？有「以上皆非」的處理嗎？圖裡有字的時候會怎樣？四題都有答案，再決定要不要自動處理。' },
      ],
    },
  ],
  examples: [
    { id: 'gen08-e-loss', title: '對比損失：橫著選，直著也選', description: '3 組圖文。比較配對正確、全部配錯，以及所有向量都相同的三種損失。', code: { Python: code`import numpy as np

def unit(v):
    return v / np.linalg.norm(v, axis=1, keepdims=True)

def loss(images, texts, scale=10):
    s = scale * unit(images) @ unit(texts).T
    right = np.diag(s)                               # each image with its own text
    by_row = np.logaddexp.reduce(s, axis=1) - right  # image looks for its text
    by_col = np.logaddexp.reduce(s, axis=0) - right  # text looks for its image
    return (by_row.mean() + by_col.mean()) / 2

images = np.array([[0.8, 0.2, 0], [0.1, 0.9, 0.1], [0, 0.2, 0.9]])
texts = np.array([[0.9, 0.1, 0], [0.2, 0.8, 0], [0.1, 0, 0.8]])

print("cosine")
print((unit(images) @ unit(texts).T).round(2))
print(f"right pairs    {loss(images, texts):.3f}")
print(f"texts shifted  {loss(images, np.roll(texts, 1, axis=0)):.3f}")
print(f"all the same   {loss(np.ones((3, 3)), np.ones((3, 3))):.3f}"
      f"  (log 3 = {np.log(3):.3f})")` }, output: 'cosine\n[[0.99 0.47 0.12]\n [0.22 0.99 0.12]\n [0.02 0.21 0.97]]\nright pairs    0.002\ntexts shifted  7.988\nall the same   1.099  (log 3 = 1.099)' },
    { id: 'gen08-e-train', title: '讓 6 組圖文自己靠攏', description: '從亂數向量開始，每一步把配對的拉近、其他的推遠，再把長度調回 1。', code: { Python: code`import numpy as np

rng = np.random.default_rng(1)
pairs, size, scale = 6, 4, 10

def unit(v):
    return v / np.linalg.norm(v, axis=1, keepdims=True)

def softmax(s, axis):
    e = np.exp(s - s.max(axis=axis, keepdims=True))
    return e / e.sum(axis=axis, keepdims=True)

images = unit(rng.normal(size=(pairs, size)))   # random places to start
texts = unit(rng.normal(size=(pairs, size)))

for step in range(201):
    cosine = images @ texts.T
    if step in (0, 10, 50, 200):
        right = (cosine.argmax(axis=1) == np.arange(pairs)).sum()
        own = np.diag(cosine).mean()
        other = (cosine.sum() - np.trace(cosine)) / (pairs * (pairs - 1))
        print(f"step {step:3}: {right}/{pairs} right, "
              f"own pair {own:+.2f}, others {other:+.2f}")
    s = scale * cosine
    pull = (softmax(s, 1) + softmax(s, 0)) / 2 - np.eye(pairs)
    images, texts = (unit(images - 0.1 * pull @ texts),
                     unit(texts - 0.1 * pull.T @ images))` }, output: 'step   0: 2/6 right, own pair -0.04, others -0.17\nstep  10: 6/6 right, own pair +0.54, others -0.22\nstep  50: 6/6 right, own pair +0.69, others -0.22\nstep 200: 6/6 right, own pair +0.79, others -0.21' },
    { id: 'gen08-e-zero', title: '6 張圖、4 個標籤，一次分完', description: '向量和課文的探索器相同。每一行是圖片、選中的標籤、餘弦相似度，以及放大 10 倍再做 softmax 的機率。', code: { Python: code`import numpy as np

labels = ["cat", "dog", "bus", "noodles"]
texts = np.array([[0.9, 0.3, 0, 0, 0.1], [0.3, 0.9, 0, 0, 0.2],
                  [0, 0, 0.9, 0, 0.3], [0, 0, 0, 0.9, 0.1]])
names = ["cat by the window", "dog on the grass", "bus in the rain",
         "noodles at night", "cat with a note", "office tower"]
images = np.array([[0.8, 0.2, 0, 0, 0], [0.2, 0.8, 0.1, 0, 0.6],
                   [0, 0, 0.8, 0, 0.5], [0, 0, 0.1, 0.8, 0.3],
                   [0.5, 0.1, 0.8, 0, 0.1], [0, 0, 0.3, 0, 0.8]])

def unit(v):
    return v / np.linalg.norm(v, axis=1, keepdims=True)

cosine = unit(images) @ unit(texts).T      # 6 images x 4 texts
scores = 10 * cosine                       # the scale sharpens the shares
shares = np.exp(scores - scores.max(axis=1, keepdims=True))
shares /= shares.sum(axis=1, keepdims=True)

for name, c, p in zip(names, cosine, shares):
    best = c.argmax()
    print(f"{name:18} -> {labels[best]:8} cos {c[best]:.3f}  share {p[best]:.0%}")` }, output: 'cat by the window  -> cat      cos 0.992  share 99%\ndog on the grass   -> dog      cos 0.906  share 98%\nbus in the rain    -> bus      cos 0.972  share 100%\nnoodles at night   -> noodles  cos 0.963  share 100%\ncat with a note    -> bus      cos 0.829  share 94%\noffice tower       -> bus      cos 0.629  share 98%' },
  ],
  exercises: [
    {
      id: 'gen08-x-zero', title: '會說「不確定」的零樣本分類',
      statement: '讀入幾個標籤與幾張圖片的向量。用餘弦相似度替每張圖片找出最像的標籤；如果最高的相似度比門檻低，就印 `unsure`。',
      inputFormat: '第一行是標籤數、圖片數與門檻。接著每行一個名稱和它的向量，先是標籤，再是圖片。',
      outputFormat: '每張圖片一行：名稱、標籤（或 `unsure`），以及最高的餘弦相似度，印到小數第三位。圖片的向量全是 0 時，印名稱和 `none`。沒有圖片時只印 `no images`。',
      constraints: ['標籤 1 到 100 個，圖片 0 到 1000 張', '名稱沒有空格；標籤的向量不會全是 0', '同分時選排在前面的標籤；剛好等於門檻算有把握'],
      samples: [
        { kind: 'normal', input: '3 2 0.7\ncat 0.9 0.3 0.1\ndog 0.3 0.9 0.2\nbus 0 0.1 0.9\np1 0.8 0.2 0\np2 0.1 0.2 0.8\n', output: 'p1 cat 0.992\np2 bus 0.984', note: '兩張圖都很有把握' },
      ],
      tests: [
        { kind: 'normal', input: '2 3 0.8\ncat 1 0\nbus 0 4\na 3 1\nb 1 1\nc 1 3\n', output: 'a cat 0.949\nb unsure 0.707\nc bus 0.949', note: 'bus 的向量比較長；用內積的話，三張都會變成 bus。b 和兩邊一樣像，又沒有到門檻' },
        { kind: 'edge', input: '2 2 0.5\nred 1 0\nblue 1 0\nx 2 0\ny 0 1\n', output: 'x red 1.000\ny unsure 0.000', note: '兩個標籤同分，取前面的；y 和兩個都垂直' },
        { kind: 'edge', input: '2 2 0.2\nred 1 0\nblue 0 1\nblank 0 0\nz 1 2\n', output: 'blank none\nz blue 0.894', note: '全是 0 的向量沒有方向' },
        { kind: 'error', input: '2 0 0.5\nred 1 0\nblue 0 1\n', output: 'no images', note: '沒有圖片' },
      ],
      hints: [
        '餘弦相似度 ＝ 內積 ÷（兩個長度相乘）。`np.linalg.norm(v, axis=1)` 一次算出每一列的長度。',
        '`argmax()` 遇到同分會回傳最前面的位置。',
        '常見錯誤（測資會抓到）：直接比內積，比較長的標籤就會一直贏；沒有先檢查長度是 0 的圖片，得到 nan。',
      ],
      solution: { Python: code`import sys
import numpy as np

first, *rows = sys.stdin.read().splitlines()
n_labels, n_images, limit = first.split()
n_labels, n_images, limit = int(n_labels), int(n_images), float(limit)

names = [row.split()[0] for row in rows]
vectors = np.array([[float(v) for v in row.split()[1:]] for row in rows])
lengths = np.linalg.norm(vectors, axis=1)

if n_images == 0:
    print("no images")
for i in range(n_labels, n_labels + n_images):
    if lengths[i] == 0:                     # 沒有方向，不能比較
        print(names[i], "none")
        continue
    # 文字的長度各不相同，一定要除掉
    cosine = vectors[:n_labels] @ vectors[i] / (lengths[:n_labels] * lengths[i])
    best = cosine.argmax()                  # 同分時取最前面的
    label = names[best] if cosine[best] >= limit else "unsure"
    print(names[i], label, f"{cosine[best]:.3f}")` },
      judge: 'none',
    },
    {
      id: 'gen08-x-groups', title: '分組看正確率',
      statement: '讀入每張測試圖片所屬的組別、正確標籤與模型的答案，算出每一組的正確率、整體的正確率，以及最好和最差的組差多少。',
      inputFormat: '第一行是欄名 `group,label,guess`，之後每行一張圖片。',
      outputFormat: '每一組一行，依名稱由小到大：`組名 正確率 of 張數`。接著是 `overall` 與整體正確率，最後是 `gap`、差幾個百分點與 `points`。百分比都印到小數第一位。沒有資料時只印 `no data`。',
      constraints: ['0 到 10000 張圖片，沒有空格，也沒有缺值', '標籤可能是數字，一律當成文字比較'],
      samples: [
        { kind: 'normal', input: 'group,label,guess\nday,bus,bus\nday,cat,cat\nday,dog,dog\nday,bus,cat\nnight,bus,bus\nnight,cat,dog\n', output: 'day 75.0% of 4\nnight 50.0% of 2\noverall 66.7%\ngap 25.0 points', note: '白天對 3/4，晚上對 1/2' },
      ],
      tests: [
        { kind: 'normal', input: 'group,label,guess\na,x,x\na,x,x\na,x,x\na,x,x\na,x,x\na,x,x\na,x,x\na,x,x\nb,x,y\nb,x,y\n', output: 'a 100.0% of 8\nb 0.0% of 2\noverall 80.0%\ngap 100.0 points', note: '整體 80% 看起來不錯，但 b 組全錯' },
        { kind: 'edge', input: 'group,label,guess\nonly,x,x\nonly,y,x\n', output: 'only 50.0% of 2\noverall 50.0%\ngap 0.0 points', note: '只有一組，差距是 0' },
        { kind: 'edge', input: 'group,label,guess\nb,1,1\na,2,1\nb,3,3\na,4,4\na,5,6\n', output: 'a 33.3% of 3\nb 100.0% of 2\noverall 60.0%\ngap 66.7 points', note: '輸出依群組名稱排序，不是出現的順序；標籤是數字也當成文字' },
        { kind: 'error', input: 'group,label,guess\n', output: 'no data', note: '只有欄名' },
      ],
      hints: [
        '先做一欄「答對了沒有」，布林值的平均就是正確率。',
        '`groupby("group")["right"].mean()` 會依組名排好。',
        '常見錯誤（測資會抓到）：把各組的正確率再平均，當作整體。每組的張數不同，兩者不會一樣。',
      ],
      solution: { Python: code`import sys
import pandas as pd

data = pd.read_csv(sys.stdin, dtype=str, keep_default_na=False)

if data.empty:
    print("no data")
else:
    data["right"] = data["label"] == data["guess"]
    rates = data.groupby("group")["right"].mean()      # 依群組名稱排序
    counts = data.groupby("group").size()
    for group, rate in rates.items():
        print(f"{group} {rate:.1%} of {counts[group]}")
    print(f"overall {data['right'].mean():.1%}")
    print(f"gap {100 * (rates.max() - rates.min()):.1f} points")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'gen08-q-shared', prompt: '為什麼 CLIP 的圖片向量可以直接和文字向量比較？',
      options: ['因為圖片會先被翻譯成文字', '因為兩種向量的長度都一樣長', '因為兩個編碼器一起訓練，讓配對的圖文指向相近的方向', '因為每一個數字都有人取好名字'],
      answer: 2, explanation: '一樣長只是能計算，有沒有意義要靠訓練。一起用配對的圖文訓練，兩邊的方向才代表同樣的意思。',
    },
    {
      id: 'gen08-q-negative', prompt: '訓練時只把配對的圖文拉近，不推開其他的，會發生什麼事？',
      options: ['所有圖片和文字都擠到同一個方向，什麼都分不出來', '訓練會快一倍，結果相同', '只有文字編碼器會學到東西', '相似度會全部變成負的'],
      answer: 0, explanation: '全部變成同一個向量，每一對的相似度都是 1，就滿足「拉近」了。要有錯誤的配對當對照，才逼得它分辨。',
    },
    {
      id: 'gen08-q-add', prompt: '零樣本分類器原本有貓、狗兩類，現在想加上「兔子」。要做什麼？',
      options: ['收集兔子的圖，重新訓練', '加一句「一張兔子的照片」，算出它的向量', '把圖像編碼器換成更大的', '把門檻調低'],
      answer: 1, explanation: '類別就是句子。文字編碼器算出新的向量後，直接加進比較的清單。',
    },
    {
      id: 'gen08-q-softmax', prompt: '四個標籤中，模型說「公車 98%」。這張圖其實是大樓。怎麼解讀才對？',
      options: ['模型有 98% 的機會看到公車', '餘弦相似度是 0.98', '圖裡一定有公車，只是很小', '在這四個標籤裡它最像公車；四個都不對時，機率還是會加到 100%'],
      answer: 3, explanation: 'softmax 只在給定的選項之間分配。要看原本的餘弦相似度夠不夠高，並且保留「不確定」這個答案。',
    },
    {
      id: 'gen08-q-long', prompt: '提示詞寫了 200 個 token，圖像模型卻完全沒有理會後半段。用的是最早的 CLIP 文字編碼器，最可能的原因是？',
      options: ['一次最多只讀 77 個 token，後面被切掉了', '步數不夠', '種子選得不好', '後半段的字太常見'],
      answer: 0, explanation: '文字編碼器沒讀到的內容，後面的模型就無從知道。把重要的寫在前面，或改用能讀長文字的模型。',
    },
    {
      id: 'gen08-q-bias', prompt: '相簿搜尋的整體正確率是 92%。上線前最該再確認什麼？',
      options: ['換一個種子再算一次', '把門檻調到 0', '把測試圖片分組，看每一組的正確率和張數', '只留下答對的圖片'],
      answer: 2, explanation: '人數少的組就算全錯，整體數字也幾乎不動。分組看，才知道是誰一直得到錯的結果。',
    },
  ],
  llm: {
    embeddings: [
      {
        id: 'gen08-labels', title: '六張圖片，四個標籤',
        description: '示意資料，5 維，圖片用文字描述代替。選一張圖片，表格就是零樣本分類的排名。記得看最後兩張。',
        space: {
          kind: 'document', media: { items: '文字', queries: '圖片' }, dimensions: DIMENSIONS,
          items: [
            { id: 'a-cat', text: '一張貓的照片', vector: [0.9, 0.3, 0, 0, 0.1] },
            { id: 'a-dog', text: '一張狗的照片', vector: [0.3, 0.9, 0, 0, 0.2] },
            { id: 'a-bus', text: '一張公車的照片', vector: [0, 0, 0.9, 0, 0.3] },
            { id: 'a-noodles', text: '一張湯麵的照片', vector: [0, 0, 0, 0.9, 0.1] },
          ],
          queries: pictures,
        },
      },
      {
        id: 'gen08-photos', title: '用一句話找相簿裡的圖片',
        description: '同樣的六張圖片（示意資料），這次由文字來找。選一句話，看排名。',
        space: {
          kind: 'document', media: { items: '圖片', queries: '文字' }, dimensions: DIMENSIONS, items: pictures,
          queries: [
            { id: 'outside', text: '在戶外玩的狗', vector: [0.1, 0.7, 0, 0, 0.7] },
            { id: 'dinner', text: '熱騰騰的晚餐', vector: [0, 0, 0, 0.9, 0] },
            { id: 'without', text: '沒有貓的房間', vector: [0.7, 0.1, 0, 0, 0] },
            { id: 'morning', text: '等公車的早晨', vector: [0, 0, 0.8, 0, 0.4] },
          ],
        },
      },
    ],
    exercises: [
      {
        id: 'gen08-m-note', kind: 'table', title: '貼了紙條的貓，差多少？',
        statement: '在「六張圖片，四個標籤」選「貼著「公車」紙條的貓」，讀出它和兩句話的餘弦相似度，再讀「路邊的大樓」和公車的。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'bus', label: '貼紙條的貓和「一張公車的照片」', query: { of: 'cosine', explorer: 'gen08-labels', a: 'note', b: 'a-bus' }, answer: 0.829, tolerance: 0.002 },
          { id: 'cat', label: '貼紙條的貓和「一張貓的照片」', query: { of: 'cosine', explorer: 'gen08-labels', a: 'note', b: 'a-cat' }, answer: 0.538, tolerance: 0.002 },
          { id: 'tower', label: '大樓和「一張公車的照片」', query: { of: 'cosine', explorer: 'gen08-labels', a: 'tower', b: 'a-bus' }, answer: 0.629, tolerance: 0.002 },
        ],
        hints: ['相似度要選「餘弦相似度」，不是內積。', '先在「比較對象」選圖片，再看表格的每一列。'],
        explanation: '紙條讓這張圖往「車」的方向偏，公車 0.829 贏過貓 0.538。大樓沒有對應的標籤，最高也只有 0.629。如果門檻設在 0.7，大樓會變成「不確定」，但貼紙條的貓還是答錯。門檻擋得住沒看過的東西，擋不住被字騙的情況。',
        mistakes: [
          { answer: { bus: '0.75', cat: '0.49', tower: '0.51' }, why: '讀到的是內積。把相似度切回餘弦相似度。' },
          { answer: { bus: '0.538', cat: '0.829', tower: '0.629' }, why: '前兩格對調了。分數比較高的是公車。' },
        ],
      },
      {
        id: 'gen08-m-without', kind: 'choice', title: '沒有貓的房間',
        statement: '在「用一句話找相簿裡的圖片」選「沒有貓的房間」。哪一張圖片排第一？',
        query: { of: 'nearest', explorer: 'gen08-photos', item: 'without' },
        options: ['路邊的大樓', '窗邊睡覺的貓', '夜市的湯麵', '雨中的公車'], answer: 1,
        hints: ['先猜一次，再看表格的第一名。', '看看這句話在哪一維最大。'],
        explanation: '相似度是 0.995。文字向量裡「貓」那一維最大，「沒有」幾乎沒有留下痕跡。要排除某樣東西，應該用篩選或另外的條件，不要指望句子裡的「沒有」。',
        mistakes: [
          { answer: { choice: '0' }, why: '照句子的意思，這張圖確實沒有貓，但模型比的是向量的方向，它和這句話的相似度是 0。' },
          { answer: { choice: '3' }, why: '公車和這句話沒有共同的維度，相似度是 0。' },
        ],
      },
      {
        id: 'gen08-m-top', kind: 'field', title: '等公車的早晨，前三名',
        statement: '在同一個探索器選「等公車的早晨」，由高到低寫出前 3 張圖片，用 | 分開。',
        blank: { id: 'top', label: '前三名圖片（用 | 分開）', query: { of: 'nearest', explorer: 'gen08-photos', item: 'morning', k: 3 }, answer: '雨中的公車|貼著「公車」紙條的貓|路邊的大樓' },
        hints: ['照抄表格裡的文字，包含引號。', '第二名不是公車，想想為什麼。'],
        explanation: '依序是 0.995、0.797、0.733。第二名是貼了紙條的貓：分類時會騙過模型的字，搜尋時一樣會。',
        mistakes: [
          { answer: { value: '雨中的公車|路邊的大樓|貼著「公車」紙條的貓' }, why: '第二、三名對調了：0.797 比 0.733 高。' },
          { answer: { value: '雨中的公車' }, why: '只寫了第一名，題目要前三名。' },
        ],
      },
    ],
  },
};
