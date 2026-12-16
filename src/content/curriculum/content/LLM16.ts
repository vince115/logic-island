import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM16 文件切塊與索引. A python-code + llm-explorer lesson (rag-explorer: the chunk explorer of LLM-3d, docs/curriculum/
 * LLM10_APPLICATION_ENGINES.md §5 H): three ways to cut a document, size and overlap held against what is found, text out of HTML with its
 * headings, and an index that is brought up to date by hashes. The notice and the word list are the course's own (示意資料); sizes are in
 * characters, which the lesson says. PDF is only spoken of (§9.2). The programs use the standard library only and were run to produce the outputs
 * written here. tests/llm16-facts.test.ts holds the prose to the engine.
 */
export const LLM16: LessonContent = {
  lessonId: 'LLM16',
  motivation: '圖書館的說明書有一百頁。整份變成一個向量，什麼主題都有一點，問什麼都不太像；切得太碎，「週日只開放到」和「下午五點」又分在兩段。這一課比較三種切法，用檢索的結果決定切多大，並讓說明書改版時只重算改過的地方。',
  sections: [
    {
      id: 'llm16-why', title: '為什麼要切？',
      blocks: [
        { type: 'p', text: '檢索時，一段文字只有一個向量。一段裡講了五件事，向量就是五件事的平均，和任何一個問題都不太接近。取回來之後，整段又要放進提示，不相關的內容也要付費。' },
        { type: 'p', text: '所以要先把文件切成小段，叫做 chunk。切的時候有兩個互相拉扯的目標：' },
        { type: 'list', items: [
          '夠小：一段只講一件事，向量才清楚，提示才短。',
          '夠完整：單獨看這一段，也看得懂，答案沒有被切成兩半。',
        ] },
      ],
    },
    {
      id: 'llm16-ways', title: '三種切法',
      blocks: [
        { type: 'table', head: ['切法', '怎麼切', '優點', '缺點'], rows: [
          ['固定長度', '每 N 個字切一刀', '最簡單，任何文字都能用', '會從句子、甚至詞的中間切開'],
          ['遞迴', '先照段落切；太長再照換行、句號、逗號；小的再併起來', '盡量保留完整的句子', '不知道這段屬於哪個標題'],
          ['依標題', '照文件的標題分段，太長再遞迴地切', '一段一個主題，還能記下標題', '文件要有清楚的標題'],
        ] },
        { type: 'p', text: '用同一份公告比較三種切法。先不要改大小，只換「怎麼切」，看完整的答案還在不在：' },
        { type: 'example', id: 'llm16-a-notice' },
        { type: 'p', text: '固定長度、20 個字時，第 1 名的分數高達 0.976，內容卻停在「週日提」，答案在下一段。分數只代表「像不像」，不代表「有沒有答案」。改成遞迴，同樣是 20 個字，就取回完整的一句。' },
        { type: 'example', id: 'llm16-e-recursive' },
      ],
    },
    {
      id: 'llm16-size', title: '大小與重疊',
      blocks: [
        { type: 'p', text: '切得越大，越不會切斷答案，但是一段裡的主題也越多。用探索器的「週日幾點關門」、固定長度、沒有重疊，改變大小：' },
        { type: 'table', head: ['大小', '切成幾段', '第 1 名的分數', '取回完整的答案', '放進提示的字數'], rows: [
          ['20 字', '8', '0.976', '沒有，被切開', '20'],
          ['40 字', '4', '0.951', '有', '39'],
          ['80 字', '2', '0.747', '有', '80'],
        ] },
        { type: 'p', text: '重疊是讓後一段從前一段的尾巴開始，重複幾個字，切口上的句子就有機會完整地出現在其中一段。選「借書證不見了」、固定長度、20 個字：沒有重疊時答案被切開；重疊 10 個字，就有一段是完整的，排在第 2 名。' },
        { type: 'p', text: '重疊不是免費的。同一份公告從 8 段變成 15 段，要算的向量、要存的空間都幾乎加倍，而且取回的前幾名可能是內容差不多的段落。' },
        { type: 'callout', tone: 'note', title: '字數還是 token', text: '探索器用字數，方便你數。真正的系統多半用 token，常見的起點是幾百個 token，重疊 10% 到 20%。這只是起點，要用自己的文件和問題試。' },
      ],
    },
    {
      id: 'llm16-extract', title: '從檔案抽出文字，留下 metadata',
      blocks: [
        { type: 'p', text: '切塊之前，要先從檔案裡拿出文字。網頁裡有選單、頁尾和程式碼，這些都不該進入知識庫。標題則要留下來，它說明每一段在講什麼：' },
        { type: 'example', id: 'llm16-e-html' },
        { type: 'p', text: '「遺失時到一樓櫃台補發」這句話沒有說是什麼遺失。把標題「借書證」和它存在一起，檢索時才找得到，人看到出處時也才看得懂。其他有用的 metadata 有：檔名或網址、頁碼、更新日期、誰可以看。' },
        { type: 'p', text: 'PDF 記的是每個字在紙上的位置，不是段落，所以難得多。這一課不實作，只列出要檢查的地方：' },
        { type: 'table', head: ['PDF 的問題', '會看到什麼', '怎麼處理'], rows: [
          ['兩欄排版', '左欄和右欄的句子混在一起', '用能辨識版面的工具'],
          ['頁首與頁尾', '每一段都夾著書名和頁碼', '刪掉每一頁都重複的行'],
          ['掃描的文件', '完全沒有文字', '先做文字辨識（OCR），再抽查錯字'],
          ['表格', '數字和欄名分開了', '整張表放在同一段，並保留欄名'],
        ] },
        { type: 'callout', tone: 'tip', title: '先看抽出來的文字', text: '隨機打開二十段來讀。人都看不懂的段落，檢索不會找對，模型也不會答對。' },
      ],
    },
    {
      id: 'llm16-update', title: '文件改了，只重算改過的段落',
      blocks: [
        { type: 'p', text: '說明書改了一句話，不必全部重算。替每一段的內容算一個雜湊值：內容相同，值就相同；改了一個字，值就不同。和上次存的比較，就知道要做什麼：' },
        { type: 'example', id: 'llm16-e-sync' },
        { type: 'table', head: ['比較的結果', '要做什麼'], rows: [
          ['新的編號', '算向量，存進去'],
          ['編號相同，雜湊值不同', '重新算向量，換掉舊的'],
          ['編號相同，雜湊值相同', '什麼都不做'],
          ['上次有，這次沒有', '從索引刪除'],
        ] },
        { type: 'p', text: '最容易忘記的是刪除。沒有刪掉，助手就會繼續根據已經取消的規定回答。另外，改了切法、大小或 embedding 模型，所有段落都要重算，所以這些設定也要存進索引。' },
        { type: 'callout', tone: 'warning', title: '編號要穩定', text: '如果編號是「第幾段」，前面插入一段，後面的編號就全部改變，等於全部重算。用「檔名加標題」這類不會跟著移動的編號比較好。' },
      ],
    },
    {
      id: 'llm16-prove', title: '用檢索結果決定切法',
      blocks: [
        { type: 'p', text: '沒有一種切法永遠最好。用你的文件和問題量，再決定：' },
        { type: 'list', ordered: true, items: [
          '寫下 20 個以上真實的問題，每一題標出寫著答案的原文。標原文，不要標段落編號，因為切法一改，編號就變了。',
          '每一種設定都切一次、檢索一次，算有幾題的前 k 段含有完整的答案。',
          '分數相近時，選放進提示的字數比較少的。',
          '打開失敗的題目來看：是被切開、排名太後面，還是文件裡根本沒有？',
        ] },
        { type: 'p', text: '在探索器裡，依標題、40 個字，兩題都取回完整的答案，放進提示的也只有 26 和 31 個字。對這份標題清楚的公告，這是好選擇；換成沒有標題的逐字稿，就要重新量。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm16-e-recursive', title: '固定長度與遞迴切法',
      description: '比較兩種切法在哪裡斷開。把 `SIZE` 改成 30，看遞迴切法怎麼把短句併起來。',
      code: { Python: code`TEXT = '平日開放到晚上九點。週日提早閉館，只開放到下午五點。\n遺失借書證要補發，工本費 50 元。'
SIZE = 18

def fixed(text, size, overlap=0):
    chunks, start = [], 0
    while True:
        chunks.append(text[start:start + size])
        if start + size >= len(text):
            return chunks
        start += size - overlap

def pieces(text, size, separators=('\n', '。', '，')):
    """先用前面的分隔切；還是太長，才用下一種。"""
    if len(text) <= size:
        return [text]
    if not separators:
        return fixed(text, size)
    parts = [p + separators[0] for p in text.split(separators[0])]
    parts[-1] = parts[-1][:-1]                      # 最後一塊後面沒有分隔
    return [q for p in parts if p for q in pieces(p, size, separators[1:])]

def recursive(text, size):
    chunks = ['']
    for piece in pieces(text, size):                # 小的併在一起，直到放不下
        if len(chunks[-1] + piece) > size:
            chunks.append('')
        chunks[-1] += piece
    return [c.strip() for c in chunks]

def show(name, chunks):
    print(name)
    for chunk in chunks:
        print(' ', chunk.replace('\n', '↵'))         # ↵ 是換行

show('固定長度：', fixed(TEXT, SIZE))
show('重疊 6 個字：', fixed(TEXT, SIZE, 6))
show('遞迴：', recursive(TEXT, SIZE))` },
      output: "固定長度：\n  平日開放到晚上九點。週日提早閉館，只\n  開放到下午五點。↵遺失借書證要補發，\n  工本費 50 元。\n重疊 6 個字：\n  平日開放到晚上九點。週日提早閉館，只\n  提早閉館，只開放到下午五點。↵遺失借\n  點。↵遺失借書證要補發，工本費 50\n  工本費 50 元。\n遞迴：\n  平日開放到晚上九點。\n  週日提早閉館，只開放到下午五點。\n  遺失借書證要補發，工本費 50 元。\n",
    },
    {
      id: 'llm16-e-html', title: '從 HTML 抽出段落與標題',
      description: '選單、樣式和頁尾都沒有進來，每一段都記得自己的標題。在 `PAGE` 加一個 `<h2>`，看結果。',
      code: { Python: code`from html.parser import HTMLParser

PAGE = '''<html><head><title>借閱說明</title><style>p { color: red }</style></head><body>
<nav><a href="/">首頁</a></nav>
<h2>借書證</h2><p>遺失時到<b>一樓櫃台</b>補發。</p>
<h2>影印</h2><p>黑白一張 2&nbsp;元。</p><p>只收零錢。</p>
<footer>圖書館 版權所有</footer></body></html>'''

class Extract(HTMLParser):
    SKIP = {'style', 'script', 'nav', 'footer', 'title'}

    def __init__(self):
        super().__init__()
        self.skipping, self.tag, self.text = 0, None, ''
        self.heading, self.rows = '', []

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skipping += 1
        elif tag in ('h2', 'p'):
            self.tag, self.text = tag, ''

    def handle_data(self, data):
        if self.tag and not self.skipping:
            self.text += data                       # <b> 裡的字也屬於這一段

    def handle_endtag(self, tag):
        if tag in self.SKIP:
            self.skipping -= 1
        elif tag == self.tag:
            text = ' '.join(self.text.split())      # 多餘的空白併成一個
            if tag == 'h2':
                self.heading = text
            else:
                self.rows.append({'heading': self.heading, 'text': text, 'source': 'guide.html'})
            self.tag = None

parser = Extract()
parser.feed(PAGE)
for row in parser.rows:
    print(row)` },
      output: "{'heading': '借書證', 'text': '遺失時到一樓櫃台補發。', 'source': 'guide.html'}\n{'heading': '影印', 'text': '黑白一張 2 元。', 'source': 'guide.html'}\n{'heading': '影印', 'text': '只收零錢。', 'source': 'guide.html'}\n",
    },
    {
      id: 'llm16-e-sync', title: '用雜湊值找出改過的段落',
      description: '四段裡只有兩段要重新算向量。在 `NEW` 加回「影印」，看結果怎麼變。',
      code: { Python: code`import hashlib

def digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()[:8]

OLD = {'開放時間': '週日開放到五點。', '借書證': '工本費 50 元。', '影印': '一張 2 元。'}
NEW = {'開放時間': '週日開放到六點。', '借書證': '工本費 50 元。', '自習室': '要先預約。'}

index = {key: digest(text) for key, text in OLD.items()}    # 上次存下來的

def plan(index, documents):
    steps = []
    for key, text in documents.items():
        if key not in index:
            steps.append(('新增', key))
        elif index[key] != digest(text):
            steps.append(('更新', key))
        else:
            steps.append(('不變', key))
    steps += [('刪除', key) for key in index if key not in documents]
    return steps

steps = plan(index, NEW)
for step in steps:
    print(*step)
print('要算向量的段落：', sum(kind in ('新增', '更新') for kind, _ in steps))` },
      output: "更新 開放時間\n不變 借書證\n新增 自習室\n刪除 影印\n要算向量的段落： 2\n",
    },
  ],
  exercises: [
    {
      id: 'llm16-x-chunk', title: '切塊，並檢查答案有沒有被切開',
      statement: '用固定長度切一行文字，再找出第一個含有完整答案的段落。',
      inputFormat: '第一行是大小 size 和重疊 overlap。第二行是文字。第三行是答案的原文。',
      outputFormat: '每段印一行：段落編號（從 1 開始）、一個空白、用 `[` 和 `]` 包起來的內容。最後一行印 `found` 和第一個含有完整答案的段落編號；沒有就印 `cut`。',
      constraints: ['0 ≤ overlap < size', '下一段從上一段開頭的 size − overlap 個字之後開始', '一段已經到達文字的結尾，就不再切', '空白也算一個字，要照原樣保留'],
      samples: [
        { kind: 'normal', input: '6 2\nabcdefghijkl\nfgh\n', output: '1 [abcdef]\n2 [efghij]\n3 [ijkl]\nfound 2\n', note: '沒有重疊時，fgh 會被切開' },
      ],
      tests: [
        { kind: 'normal', input: '6 0\nabcdefghijkl\nfgh\n', output: '1 [abcdef]\n2 [ghijkl]\ncut\n', note: '剛好切完，不會多出空的一段' },
        { kind: 'normal', input: '5 1\nopen until five\nuntil\n', output: '1 [open ]\n2 [ unti]\n3 [il fi]\n4 [ive]\ncut\n', note: '段落開頭與結尾的空白都要留著' },
        { kind: 'edge', input: '50 10\nshort text\nshort\n', output: '1 [short text]\nfound 1\n', note: '文字比一段還短' },
        { kind: 'edge', input: '3 2\nabcde\ncd\n', output: '1 [abc]\n2 [bcd]\n3 [cde]\nfound 2\n', note: '每次只前進 1 個字；答案出現在兩段，印第一個' },
        { kind: 'error', input: '4 0\nabcdef\nxyz\n', output: '1 [abcd]\n2 [ef]\ncut\n', note: '文字裡根本沒有答案，也印 cut' },
      ],
      hints: ['讀文字時只去掉換行：`input()` 就是這樣，不要再用 `strip()`。', '先加入一段，再檢查 `start + size >= len(text)`。'],
      solution: { Python: code`size, overlap = map(int, input().split())
text = input()
answer = input()

start, number, found = 0, 0, 0
while True:
    number += 1
    chunk = text[start:start + size]
    print(f"{number} [{chunk}]")
    if not found and answer in chunk:
        found = number
    if start + size >= len(text):
        break
    start += size - overlap
print(f"found {found}" if found else "cut")` },
      judge: 'none',
    },
    {
      id: 'llm16-x-sync', title: '增量更新索引',
      statement: '比較舊的和新的文件，列出每一段要做什麼，以及要重新算幾個向量。',
      inputFormat: '每一行是 `old` 或 `new`、段落編號、內容，用空白分開；內容可以有空白。',
      outputFormat: '先照出現的順序處理每個 new 段落：印 `add`、`update` 或 `keep` 和編號。再照出現的順序，印出被刪除的 old 段落：`delete` 和編號。最後一行印 `embed` 和要重新算向量的段數。',
      constraints: ['連續的空白當成一個；只差空白的內容算相同', '大小寫不同，算不同的內容', '同一邊的編號不會重複', 'old 和 new 的行可能交錯出現'],
      samples: [
        { kind: 'normal', input: 'old hours open until five\nold card fee is 50\nold print 2 each\nnew hours open until six\nnew card fee is 50\nnew room book first\n', output: 'update hours\nkeep card\nadd room\ndelete print\nembed 2\n', note: '新增和更新都要算向量' },
      ],
      tests: [
        { kind: 'normal', input: 'new a one\nold a one\nnew b two\n', output: 'keep a\nadd b\nembed 1\n', note: 'old 出現在 new 的後面' },
        { kind: 'edge', input: 'old a open   until five\nnew a open until five\nold b Fee\nnew b fee\n', output: 'keep a\nupdate b\nembed 1\n', note: '只差空白是 keep，大小寫不同是 update' },
        { kind: 'edge', input: 'old a one\nold b two\n', output: 'delete a\ndelete b\nembed 0\n', note: '文件全部刪掉了' },
        { kind: 'error', input: '', output: 'embed 0\n', note: '沒有任何段落' },
      ],
      hints: ['先把所有的行讀完，分成兩個字典，再比較。', '`" ".join(words)` 可以把空白整理成一個。'],
      solution: { Python: code`import sys

sides = {"old": {}, "new": {}}
for line in sys.stdin:
    words = line.split()
    if words:
        sides[words[0]][words[1]] = " ".join(words[2:])
old, new = sides["old"], sides["new"]

embed = 0
for key, text in new.items():
    if key in old and old[key] == text:
        print("keep", key)
    else:
        print("update" if key in old else "add", key)
        embed += 1
for key in old:
    if key not in new:
        print("delete", key)
print("embed", embed)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm16-q-why', prompt: '把整份一百頁的說明書變成一個向量，最主要的問題是什麼？',
      options: ['向量會有一百倍長', '程式不能讀一百頁', '一個向量混了太多主題，和每個問題都不太像', '模型會把它背起來'],
      answer: 2, explanation: '向量的長度固定，內容越雜就越模糊。切成小段，每段才有清楚的主題。',
    },
    {
      id: 'llm16-q-score', prompt: '第 1 名的段落分數是 0.976，助手卻答不出「週日幾點關門」。最該先看什麼？',
      options: ['那一段有沒有完整的答案', '分數有沒有超過 0.99', '模型的溫度', '問題有沒有禮貌'],
      answer: 0, explanation: '高分只代表主題相近。答案可能被切開，留在沒有取回的下一段裡，所以要打開段落的原文來看。',
    },
    {
      id: 'llm16-q-overlap', prompt: '重疊從 0 改成一半，段數幾乎加倍。換來什麼？',
      options: ['每一段變短', '切口附近的句子，有機會在某一段裡是完整的', '不需要再算向量', '一定排到第 1 名'],
      answer: 1, explanation: '重疊讓切口兩邊的內容重複出現。代價是更多向量，以及內容相近的結果。',
    },
    {
      id: 'llm16-q-way', prompt: '一份 Markdown 手冊有清楚的標題，每節 100 到 300 字。最適合先試哪一種？',
      options: ['整份不切', '每 20 個字切一刀', '每個逗號都切', '依標題切，太長的再遞迴地切'],
      answer: 3, explanation: '作者已經照主題分好段了。標題還可以存成 metadata，幫助檢索與查證。',
    },
    {
      id: 'llm16-q-metadata', prompt: '段落只寫「遺失時到一樓櫃台補發」，問「借書證不見了」卻排得很後面。怎麼改善？',
      options: ['把這一段所屬的標題「借書證」一起存，也一起算向量', '刪掉這一段', '把這一段重複存十次', '把所有的逗號刪掉'],
      answer: 0, explanation: '單獨看這一段，不知道是什麼遺失。補上標題，內容才完整。',
    },
    {
      id: 'llm16-q-hash', prompt: '文件有 1,000 段，改了 3 段、刪了 2 段、加了 1 段，編號都沒有變動。要重新算幾個向量？',
      options: ['1,000', '6', '4', '3'],
      answer: 2, explanation: '改過的 3 段和新增的 1 段。刪除的 2 段只要從索引移除，不必計算。',
    },
    {
      id: 'llm16-q-delete', prompt: '舊的規定已經從網站拿掉，助手仍然照著回答。最可能忘了什麼？',
      options: ['把 k 調大', '從索引刪除那幾段', '把文件切得更小', '重新訓練模型'],
      answer: 1, explanation: '索引是另外存的一份，不會自己跟著網站改變。每次更新都要找出「上次有、這次沒有」的段落，把它們刪掉。',
    },
    {
      id: 'llm16-q-label', prompt: '要比較五種切法。測試問題的正確答案應該標什麼？',
      options: ['第幾段', '那一段的分數', '切成幾段', '寫著答案的原文'],
      answer: 3, explanation: '換了切法，段落編號就全部改變。標原文，才能用同一組問題比較每一種切法。',
    },
  ],
  llm: {
    chunkings: [
      {
        view: 'chunk', id: 'llm16-a-notice', title: '同一份公告，切法不同，找到的也不同',
        description: '先看「切出來的每一段」，再換切法、大小和重疊。有底色的是取回的那一段，看它有沒有完整的答案。',
        list: {
          dimensions: ['時間', '借還', '遺失', '空間'],
          words: {
            週日: [3, 0, 0, 0], 平日: [2, 0, 0, 0], 開放: [2, 0, 0, 1], 閉館: [2, 0, 0, 0], 關門: [2, 0, 0, 0], 幾點: [2, 0, 0, 0],
            借書證: [0, 1, 2, 0], 借書: [0, 3, 0, 0], 借期: [1, 2, 0, 0], 續借: [1, 3, 0, 0], 歸還: [0, 2, 0, 0],
            遺失: [0, 0, 3, 0], 不見: [0, 0, 3, 0], 補發: [0, 0, 3, 0], 工本費: [0, 0, 2, 0], 多少錢: [0, 0, 1, 0],
            自習室: [0, 0, 0, 3], 座位: [0, 0, 0, 2], 預約: [1, 0, 0, 2],
          },
        },
        document: `# 開放時間
平日開放到晚上九點。週日提早閉館，只開放到下午五點。

# 借書
每人最多借十本，借期兩週，可以續借一次。
逾期沒有歸還，停止借書一週。

# 借書證
遺失時請帶學生證到一樓櫃台補發，工本費 50 元，三天後領取。

# 自習室
座位要先預約，每次最多三小時。遲到十五分鐘，座位會讓給別人。`,
        questions: [
          { id: 'sunday', label: '週日幾點關門', text: '週日幾點關門？', evidence: '週日提早閉館，只開放到下午五點' },
          { id: 'card', label: '借書證不見了', text: '借書證不見了，補發多少錢？', evidence: '補發，工本費 50 元' },
        ],
        question: 'sunday', ways: ['fixed', 'recursive', 'heading'], way: 'fixed', sizes: [20, 40, 80], size: 20, overlaps: [0, 10], overlap: 0, k: 1,
      },
    ],
    exercises: [
      {
        id: 'llm16-p-size', kind: 'table', title: '練習：切大一點，送出多少字',
        statement: '用「同一份公告，切法不同，找到的也不同」的「週日幾點關門」，固定長度，沒有重疊。',
        blanks: [
          { id: 'best20', label: '20 字：第 1 名的分數', query: { of: 'chunk-best', explorer: 'llm16-a-notice', question: 'sunday', settings: { way: 'fixed', size: 20, overlap: 0 } }, answer: 0.976, tolerance: 0.001 },
          { id: 'best80', label: '80 字：第 1 名的分數', query: { of: 'chunk-best', explorer: 'llm16-a-notice', question: 'sunday', settings: { way: 'fixed', size: 80, overlap: 0 } }, answer: 0.747, tolerance: 0.001 },
          { id: 'sent80', label: '80 字：放進提示幾個字', query: { of: 'chunk-sent', explorer: 'llm16-a-notice', question: 'sunday', settings: { way: 'fixed', size: 80, overlap: 0 } }, answer: 80 },
        ],
        hints: ['三個數字都在上方的說明裡。'],
        explanation: '80 字的那一段還包含借書的規定，所以比較不像「關門」這個問題。分數低，卻有完整的答案；20 字的分數高，答案卻被切開。',
        mistakes: [{ answer: { best20: '0.747', best80: '0.976', sent80: '80' }, why: '兩個分數寫反了。段落越大，主題越雜，分數通常越低。' }],
      },
      {
        id: 'llm16-p-overlap', kind: 'table', title: '練習：重疊救回了什麼',
        statement: '用同一個探索器的「借書證不見了」，固定長度，20 字。完整的答案排第幾名？被切開就填 0。',
        blanks: [
          { id: 'none', label: '沒有重疊：第幾名', query: { of: 'chunk-rank', explorer: 'llm16-a-notice', question: 'card', settings: { way: 'fixed', size: 20, overlap: 0 } }, answer: 0 },
          { id: 'ten', label: '重疊 10 字：第幾名', query: { of: 'chunk-rank', explorer: 'llm16-a-notice', question: 'card', settings: { way: 'fixed', size: 20, overlap: 10 } }, answer: 2 },
          { id: 'count', label: '重疊 10 字：切成幾段', query: { of: 'chunk-count', explorer: 'llm16-a-notice', question: 'card', settings: { way: 'fixed', size: 20, overlap: 10 } }, answer: 15 },
        ],
        hints: ['看表格的「完整的答案」和「名次」兩欄。'],
        explanation: '重疊讓其中一段有完整的答案，但是它排第 2 名，只取 1 段還是拿不到。把 k 改成 2，或換一種切法，才真的解決。',
        mistakes: [
          { answer: { none: '1', ten: '2', count: '15' }, why: '沒有重疊時，第 1 名的段落停在「工」，沒有完整的答案。' },
          { answer: { none: '0', ten: '1', count: '15' }, why: '重疊之後，第 1 名仍然是停在「工」的那一段。完整的答案在第 2 名。' },
        ],
      },
    ],
  },
};
