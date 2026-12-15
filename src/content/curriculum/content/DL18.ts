import type { LessonContent } from '../schema';
import type { BlockSpec } from '@/lib/ml/block';
import type { Sentence } from '@/lib/ml/sequential';

const code = String.raw;

/**
 * DL18 Transformer 架構 (python-code in the deep environment, and ml-explorer: whole blocks step by step, and the
 * self-attention explorer; DE6, docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.3). The messages of a mountain inn:
 * sorted, answered and translated. The vectors and weights are the author's, and the lesson says so.
 * tests/dl18-facts.test.ts holds the prose to the page's engine, the dl-python job runs the programs.
 */
const one = (i: number, k = 2) => [0, 1, 2, 3].map(j => i === j ? k : 0), same = (k: number) => [0, 1, 2, 3].map(i => one(i, k));
/** The i-th number in, the next one out: what comes after a word. */
const next = (k: number) => [0, 1, 2, 3].map(i => one((i + 1) % 4, k));
const ASK: Sentence = { label: '明天還有房間嗎', tokens: [{ label: '明天', vector: one(0) }, { label: '還有', vector: one(1) }, { label: '房間', vector: one(2) }, { label: '嗎', vector: one(3) }] };
const CANCEL: Sentence = { label: '取消訂房', tokens: [{ label: '取消', vector: [0, 2, 0, 1] }, { label: '訂房', vector: [0, 0, 2, 1] }, { label: '補', vector: [1, 0, 1, 0] }, { label: '補', vector: [1, 0, 1, 0] }], real: 2 };
const ENCODER: BlockSpec = {
  self: { heads: [
    { query: [[1, 0], [0, 1], [1, 0], [0, 1]], key: [[0, 1], [1, 0], [1, 0], [0, 1]], value: [[1, 0], [0, 1], [0, 0], [0, 0]] },
    { query: [[1, 1], [1, 0], [0, 1], [1, 0]], key: [[1, 0], [0, 1], [0, 1], [1, 0]], value: [[0, 0], [0, 0], [1, 0], [0, 1]] },
  ], out: same(1) },
  up: [[1, 0, 0, 1, 0, 0], [0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1], [1, 0, 0, 0, -1, 0]], down: [[0.5, 0, 0, 0], [0, 0.5, 0, 0], [0, 0, 0.5, 0], [0, 0, 0, 0.5], [0.5, 0, 0, 0], [0, 0.5, 0, 0]],
};
/** Looks at 有, 房間 and 明天 in turn, and takes from each the English word that comes next. */
const DECODER: BlockSpec = { self: { heads: [{}], out: same(0.5) }, cross: { memory: [one(2), one(0), one(1)], heads: [{ query: same(3) }], out: next(2) }, up: same(1), down: same(0.5), words: [[0, 0, 0, 2], [2, 0, 0, 0], [0, 2, 0, 0], [0, 0, 2, 0]] };
const WRITER: BlockSpec = { self: { heads: [{}], out: same(0.5) }, up: same(1), down: next(2), words: same(2) };
const SOFAR = ASK.tokens.slice(0, 3), sofar = SOFAR.map(t => t.vector), BARE: BlockSpec = { self: { heads: [{}], out: same(1) }, up: same(1), down: same(1) };
const read = (step: number, row: number, column: number) => ({ of: 'block-value' as const, tokens: sofar, block: WRITER, mask: 'causal' as const, step, row, column });
const normed = (row: number, column: number) => ({ of: 'block-value' as const, tokens: [[4, 2, 2, 0], [14, 12, 12, 10]], block: BARE, step: 1, row, column });

export const DL18: LessonContent = {
  lessonId: 'DL18',
  motivation: '山上的民宿只有一位老闆，訊息卻整天進來。有三件事他想交給模型：把訊息分成訂房、取消和詢問；幫他起草回覆；和外國客人往來時，幫他翻譯。三件事都要讀懂句子，DL17 的多頭注意力、位置編碼和遮罩都準備好了，可是只把注意力一層一層疊起來，很快就壞掉。這一課補上缺的零件，組成一個 Transformer 區塊，再看同一種區塊怎麼排成三種架構，各做一件事。',
  sections: [
    {
      id: 'dl18-why', title: '只有注意力，還缺什麼',
      blocks: [
        { type: 'p', text: '注意力做的事是混合：每個字的新向量，是其他字的 value 照權重加起來。混合完之後，沒有人對結果多想一步。而且一直混合下去，每個字都會混到差不多的東西，最後分不出誰是誰。' },
        { type: 'p', text: 'Transformer 的區塊在注意力之外，加了三樣東西：' },
        { type: 'table', head: ['零件', '做什麼', '少了它'], rows: [
          ['前饋層', '每個位置各自經過兩層全連接，中間彎一下', '只會混合，不會加工'], ['殘差連接', '把這一部分的輸入加回輸出', '疊幾層就忘了自己原本是哪個字'], ['正規化（LayerNorm）', '把每個位置的數字拉回平均 0、離散程度 1', '數字越疊越大，學習率很難選'],
        ] },
        { type: 'p', text: '前饋層對每個位置用同一組權重，位置之間完全不交流。中間那層通常是寬度的 4 倍，例如 512 變 2,048 再變回 512。所以一個區塊的分工是：注意力負責在字和字之間傳話，前饋層負責讓每個字自己想一想。' },
      ],
    },
    {
      id: 'dl18-block', title: '走一遍編碼器區塊',
      blocks: [
        { type: 'p', text: '下面是一個完整的區塊，每一步都算得出來。向量只有 4 個數字，權重是手寫的。按一個步驟，看它收到什麼、交出什麼：' },
        { type: 'example', id: 'dl18-x-encoder' },
        { type: 'p', text: '六步的形狀都是 4 × 4。進去多大，出來就多大，所以區塊可以一個接一個疊上去。看第 1 步：「明天」是（2, 0, 0, 0），平均 0.5，離散程度 0.866，變成（1.73, −0.58, −0.58, −0.58）。LayerNorm 就是 DL12 的 layer norm：每個位置只看自己的數字，不管同一批有幾句、補了幾個字。' },
        { type: 'p', text: '第 3 步把第 1 步的輸入加回來。原本的「明天」還在裡面，注意力只是在上面修改。把「殘差連接」關掉再看一次：第 3 步只剩注意力算出來的東西。' },
        { type: 'p', text: '換成「取消訂房」，遮罩選「不看補的位置」，就是 DL17 的 padding mask。遮罩只影響注意力那一步，其他步驟本來就不看別的位置。' },
        { type: 'callout', tone: 'note', title: '真正的區塊還有 dropout', text: '訓練時，每一部分的輸出在加回去之前，會先做 DL12 的 dropout，注意力的權重也會。使用時關掉，所以這裡的計算沒有它。前饋層中間的函數，這裡用 ReLU，不少模型改用 GELU，結構不變。' },
      ],
    },
    {
      id: 'dl18-order', title: '正規化放前面還是後面',
      blocks: [
        { type: 'p', text: '2017 年的論文把正規化放在相加之後：x 變成 norm(x ＋ f(x))，叫做 post-norm。後來的模型，例如 GPT-2 和 Llama，多半放在每一部分的前面：x 變成 x ＋ f(norm(x))，叫做 pre-norm。差別在捷徑上有沒有東西擋著。pre-norm 的捷徑從第一層直通最後一層，只有加法；post-norm 每一層都要經過一次正規化。' },
        { type: 'p', text: '層數多的時候，pre-norm 通常比較好練；post-norm 常要先用很小的學習率暖身。因為 pre-norm 的最後一次相加之後沒有正規化，整個模型的尾端要再補一個。在探索器把「正規化放在哪裡」切來切去，步驟會重新排列。' },
        { type: 'example', id: 'dl18-e-block' },
        { type: 'p', text: '自己寫的區塊把零件取成和 PyTorch 一樣的名字，就能直接載入它的權重。兩種順序的結果都相同。用同一組權重，換了順序答案就不同，所以載入別人的模型時，`norm_first` 一定要設對。' },
      ],
    },
    {
      id: 'dl18-residual', title: '拿掉殘差會怎樣',
      blocks: [
        { type: 'p', text: 'DL14 的捷徑讓梯度傳得回去。在 Transformer 裡，它還有另一個工作：讓每個字保住自己。隨機的 10 個字，經過剛建好、還沒訓練的區塊，量任兩個字的向量有多像，1 代表方向完全相同：' },
        { type: 'example', id: 'dl18-e-alike' },
        { type: 'p', text: '有殘差時，疊了 12 層，字和字還分得開。沒有殘差，2 層之後就剩下同一個方向：注意力把大家平均在一起，又沒有人記得原本的樣子。後面的層收到一堆一樣的向量，很難再分出誰是誰。我們另外做了一個比較，沒有放進範例：把同樣的區塊疊 6 層，學著看 8 個數字，說出倒過來的順序，各練 200 批。有殘差的幾乎全對，沒有殘差的一題都答不對。' },
      ],
    },
    {
      id: 'dl18-three', title: '三種架構',
      blocks: [
        { type: 'p', text: '同一種區塊，換掉遮罩，或多加一步，就變成不同用途的模型。先看誰看得到誰：' },
        { type: 'example', id: 'dl18-x-who' },
        { type: 'p', text: '不遮的是編碼器（encoder）：整句都在眼前，每個字都能看前後。遮住後面的是解碼器（decoder）：用在往下寫，後面的字還不存在。' },
        { type: 'table', head: ['架構', '每個字看得到', '適合', '例子'], rows: [
          ['encoder-only', '整句', '分類、標出人名、找意思相近的句子', 'BERT'], ['decoder-only', '自己和前面', '接著往下寫：對話、起草、寫程式', 'GPT、Llama'], ['encoder-decoder', '編碼器看整段輸入；解碼器看自己寫過的，加上整段輸入', '輸入和輸出是兩段不同的文字：翻譯、摘要', '2017 年的 Transformer、T5'],
        ] },
        { type: 'p', text: '第三種的解碼器區塊多一步：交叉注意力（cross-attention）。query 來自解碼器，key 和 value 來自編碼器的輸出，就是 DL16 一開始說的「寫每個字時回頭看原文」。這一步看的是已經完整的輸入，所以不需要 causal mask。' },
        { type: 'example', id: 'dl18-x-decoder' },
        { type: 'p', text: '例子是把「明天有房間」寫成 any rooms tomorrow。按「交叉注意力」，從〈開始〉看出去，1.00 的注意力在「有」；從 any 看，在「房間」；從 rooms 看，在「明天」。順序和中文不同，它自己找得到。最後一步，三個位置猜的下一個字依序是 any、rooms、tomorrow。' },
        { type: 'p', text: '民宿的三件事，正好一種架構一件：分類用 encoder-only，起草回覆用 decoder-only，翻譯用 encoder-decoder。不過大型的 decoder-only 模型也常拿來做三件事，把輸入和輸出接成一段文字就好。' },
      ],
    },
    {
      id: 'dl18-next', title: '從向量到下一個字',
      blocks: [
        { type: 'p', text: '模型的最後要說出一個字。輸出層是一個線性層，把每個位置的向量變成每個詞的分數，叫做 logits；再做 softmax，就是下一個詞的機率：' },
        { type: 'example', id: 'dl18-x-next' },
        { type: 'p', text: '三個字進去，出來是 3 × 4：每個位置都猜了一次「下一個是什麼」。看到「房間」為止，猜「嗎」的機率是 0.626。訓練時，每個位置都有答案，一句話就練了好幾題；使用時，只需要最後一個位置。選出一個字，接到後面，再算一次，就能一直往下寫。' },
        { type: 'p', text: '用這個方式解一個老問題。DL15 的循環網路把 8 個數字倒過來寫，不到八成全對。這裡把題目和答案接成一串，中間放一個記號，用 2 層的 decoder-only 模型，練習的批數還更少：' },
        { type: 'example', id: 'dl18-e-write' },
        { type: 'p', text: '寫每個數字時，它可以直接看題目裡對應的那一個，不必把整題壓成一份筆記，九成五以上整串都對。代價是每寫一個字，都要看過前面所有的字。' },
      ],
    },
    {
      id: 'dl18-size', title: '參數都在哪裡',
      blocks: [
        { type: 'p', text: '照 2017 年論文的大小，寬度 512、前饋層 2,048、疊 6 層編碼器，假設有 10,000 個詞。位置用正弦編碼，沒有參數：' },
        { type: 'table', head: ['部分', '算式', '參數'], rows: [
          ['詞嵌入', '10,000 × 512', '5,120,000'], ['一個區塊的注意力', '4 × (512 × 512 ＋ 512)', '1,050,624'], ['一個區塊的前饋層', '513 × 2,048 ＋ 2,049 × 512', '2,099,712'], ['一個區塊的兩個正規化', '2 × 2 × 512', '2,048'], ['6 個區塊', '6 × 3,152,384', '18,914,304'], ['最後的正規化', '2 × 512', '1,024'], ['輸出層（沒有偏差）', '512 × 10,000', '5,120,000'],
        ] },
        { type: 'p', text: '全部加起來是 29,155,328 個。區塊裡，前饋層占了三分之二，不是注意力。輸出層和詞嵌入的大小一樣，一個把詞變成向量，一個把向量變成詞，所以很多模型讓兩者共用同一組權重，總數就變成 24,035,328 個。看到一個模型的參數量時，先問有沒有共用、輸出層有沒有偏差，才對得起來。' },
        { type: 'example', id: 'dl18-e-size' },
        { type: 'p', text: '編碼器和解碼器的區塊差在一個交叉注意力和一個正規化。到這裡，大型語言模型的骨架你都看過了：詞嵌入、位置、疊很多層的區塊、最後的正規化和輸出層。剩下的是規模、資料和訓練的方法。' },
      ],
    },
  ],
  examples: [
    { id: 'dl18-e-block', title: '組出一個區塊', description: '零件的名字取成和 `nn.TransformerEncoderLayer` 一樣，載入它的權重，再比對兩種順序的結果。', code: { Python: code`import torch
from torch import nn

class Block(nn.Module):
    def __init__(self, wide, heads, hidden, norm_first):
        super().__init__()
        self.self_attn = nn.MultiheadAttention(wide, heads, batch_first=True)
        self.linear1, self.linear2 = nn.Linear(wide, hidden), nn.Linear(hidden, wide)
        self.norm1, self.norm2 = nn.LayerNorm(wide), nn.LayerNorm(wide)
        self.norm_first = norm_first

    def look(self, x):
        return self.self_attn(x, x, x, need_weights=False)[0]

    def feed(self, x):
        return self.linear2(torch.relu(self.linear1(x)))

    def forward(self, x):
        if self.norm_first:                               # pre-norm
            x = x + self.look(self.norm1(x))
            return x + self.feed(self.norm2(x))
        x = self.norm1(x + self.look(x))                  # post-norm
        return self.norm2(x + self.feed(x))

torch.manual_seed(0)
x = torch.randn(2, 5, 32)                                 # 2 句，每句 5 個字，寬度 32
results = {}
for norm_first in (True, False):
    theirs = nn.TransformerEncoderLayer(32, 4, 128, dropout=0.0, activation="relu", layer_norm_eps=1e-5,
                                        batch_first=True, norm_first=norm_first)
    ours = Block(32, 4, 128, norm_first)
    ours.load_state_dict(theirs.state_dict())             # 名字都一樣，直接載入
    print("norm_first", norm_first, "一樣:", torch.allclose(ours(x), theirs(x), atol=1e-5))
    results[norm_first] = ours

print("形狀:", tuple(x.shape), "->", tuple(ours(x).shape))
print("參數:", sum(p.numel() for p in ours.parameters()))
swapped = Block(32, 4, 128, True)
swapped.load_state_dict(ours.state_dict())                # 同一組權重，換順序
print("換了順序，結果一樣:", torch.allclose(swapped(x), ours(x), atol=1e-3))` }, output: 'norm_first True 一樣: True\nnorm_first False 一樣: True\n形狀: (2, 5, 32) -> (2, 5, 32)\n參數: 12704\n換了順序，結果一樣: False' },
    { id: 'dl18-e-alike', title: '有沒有殘差', description: '同樣的區塊，一組有殘差，一組沒有。看疊了幾層之後，10 個字的向量有多像。', code: { Python: code`import torch
from torch import nn

class Block(nn.Module):
    def __init__(self, wide, heads, hidden, shortcut):
        super().__init__()
        self.attend = nn.MultiheadAttention(wide, heads, batch_first=True)
        self.feed = nn.Sequential(nn.Linear(wide, hidden), nn.ReLU(), nn.Linear(hidden, wide))
        self.norm1, self.norm2 = nn.LayerNorm(wide), nn.LayerNorm(wide)
        self.shortcut = shortcut

    def forward(self, x):
        n = self.norm1(x)
        y = self.attend(n, n, n, need_weights=False)[0]
        x = x + y if self.shortcut else y
        y = self.feed(self.norm2(x))
        return x + y if self.shortcut else y

def alike(x):
    """任兩個不同的字，夾角的餘弦，取平均。"""
    unit = x / (x * x).sum(-1, keepdim=True) ** 0.5
    table = unit @ unit.transpose(-2, -1)
    count = x.shape[1]
    return ((table.sum(-1).sum(-1) - count) / (count * (count - 1))).mean().item()

def through(shortcut):
    torch.manual_seed(0)
    x, seen = torch.randn(8, 10, 32), {}
    with torch.inference_mode():
        for depth in range(1, 13):
            x = Block(32, 4, 128, shortcut)(x)
            seen[depth] = alike(x)
    return seen

kept, lost = through(True), through(False)
print("層數  有殘差低於 0.6  沒有殘差高於 0.95")
for depth in (2, 6, 12):
    print(f"{depth:3d}   {kept[depth] < 0.6}            {lost[depth] > 0.95}")` }, output: '層數  有殘差低於 0.6  沒有殘差高於 0.95\n  2   True            True\n  6   True            True\n 12   True            True' },
    { id: 'dl18-e-write', title: '迷你的 decoder-only 模型', description: '題目是 8 個數字，接一個記號，再接倒過來的答案。每個位置都練習猜下一個字；使用時一個一個往下寫。', code: { Python: code`import numpy as np
import torch
from torch import nn

DIGITS, GO, LENGTH = 6, 6, 8                             # 數字是 0 到 5；6 代表「開始寫答案」

def sine(length, wide):
    slower = 10000 ** (torch.arange(0, wide, 2) / wide)
    a = torch.arange(length)[:, None] / slower
    return torch.stack([a.sin(), a.cos()], 2).reshape(length, wide)

class Writer(nn.Module):
    def __init__(self, wide=48, layers=2):
        super().__init__()
        self.embed = nn.Embedding(DIGITS + 1, wide)
        self.blocks = nn.ModuleList([
            nn.TransformerEncoderLayer(wide, 4, 4 * wide, dropout=0.0, batch_first=True, norm_first=True)
            for _ in range(layers)])
        self.norm = nn.LayerNorm(wide)                    # pre-norm，尾端補一個
        self.out = nn.Linear(wide, DIGITS, bias=False)
        self.code = sine(2 * LENGTH, wide)

    def forward(self, tokens):
        count = tokens.shape[1]
        later = torch.ones(count, count, dtype=torch.bool).triu(1)
        x = self.embed(tokens) + self.code[:count]
        for block in self.blocks:
            x = block(x, src_mask=later)                  # 加上 causal mask，就是解碼器
        return self.out(self.norm(x))                     # 每個位置、每個數字一個分數

    def write(self, tokens):
        for _ in range(LENGTH):
            best = self(tokens)[:, -1:].argmax(2)         # 只看最後一個位置
            tokens = torch.cat([tokens, best], 1)
        return tokens

def texts(count, rng):
    x = rng.integers(0, DIGITS, (count, LENGTH))
    return torch.tensor(np.column_stack([x, np.full(count, GO), x[:, ::-1]]))

torch.manual_seed(0)
rng = np.random.default_rng(0)
model, loss_of = Writer(), nn.CrossEntropyLoss()
optimizer = torch.optim.Adam(model.parameters(), lr=0.003)
for _ in range(300):
    text = texts(64, rng)
    scores = model(text[:, :-1])[:, LENGTH:]              # 只算答案的部分
    loss = loss_of(scores.reshape(-1, DIGITS), text[:, LENGTH + 1:].reshape(-1))
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()

text = texts(500, rng)
model.eval()
with torch.inference_mode():
    wrote = model.write(text[:, :LENGTH + 1])
share = (wrote == text).all(1).float().mean().item()
print("輸入與分數的形狀:", tuple(text[:, :-1].shape), tuple(model(text[:, :-1]).shape))
print("九成五以上整串都對:", share > 0.95)` }, output: '輸入與分數的形狀: (500, 16) (500, 16, 6)\n九成五以上整串都對: True' },
    { id: 'dl18-e-size', title: '解碼器區塊與參數量', description: '解碼器多看一份編碼器的輸出，兩邊的長度可以不同。再照課文的算式核對一個小模型的參數量。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
encoder = nn.TransformerEncoderLayer(128, 8, 512, dropout=0.0, batch_first=True, norm_first=True)
decoder = nn.TransformerDecoderLayer(128, 8, 512, dropout=0.0, batch_first=True, norm_first=True)

message, reply = torch.randn(1, 7, 128), torch.randn(1, 4, 128)   # 原文 7 個字，譯文寫到第 4 個字
memory = encoder(message)
later = torch.ones(4, 4, dtype=torch.bool).triu(1)
print("編碼器:", tuple(memory.shape), "解碼器:", tuple(decoder(reply, memory, tgt_mask=later).shape))

count = lambda layer: sum(p.numel() for p in layer.parameters())
print("編碼器區塊:", count(encoder), "解碼器區塊:", count(decoder))
print("多了一個注意力和一個正規化:", count(decoder) - count(encoder) == count(encoder.self_attn) + count(encoder.norm1))

WORDS, WIDE, LAYERS = 1000, 128, 4
parts = {
    "詞嵌入": count(nn.Embedding(WORDS, WIDE)),
    "區塊": LAYERS * count(encoder),
    "最後的正規化": count(nn.LayerNorm(WIDE)),
    "輸出層": count(nn.Linear(WIDE, WORDS, bias=False)),
}
for name, number in parts.items():
    print(f"{name}: {number:,}")
print(f"不共用: {sum(parts.values()):,}")
print(f"輸出層和詞嵌入共用: {sum(parts.values()) - parts['輸出層']:,}")` }, output: '編碼器: (1, 7, 128) 解碼器: (1, 4, 128)\n編碼器區塊: 198272 解碼器區塊: 264576\n多了一個注意力和一個正規化: True\n詞嵌入: 128,000\n區塊: 793,088\n最後的正規化: 256\n輸出層: 128,000\n不共用: 1,049,344\n輸出層和詞嵌入共用: 921,344' },
  ],
  exercises: [
    {
      id: 'dl18-x-part', title: '前饋層的前後',
      statement: '算出前饋那一部分的輸出，包括正規化和殘差。前饋層是：乘 U，做 relu，再乘 D，沒有偏差。正規化沒有可學習的參數。',
      inputFormat: '四段，段落之間空一行：`pre` 或 `post`；U，每行是輸入的一個數字往哪裡去；D，每行是中間層的一個數字往哪裡去；最後每行是一個字的向量。',
      outputFormat: '每個字一行，數字印到小數第三位，用空白分隔。第一段不是 `pre` 或 `post` 時，只印 `unknown order`。',
      constraints: ['變異數用全部的個數去除，再加上 1e-5', '每個字分開算'],
      samples: [
        { kind: 'normal', input: 'pre\n\n1 0\n0 1\n\n1 0\n0 1\n\n3 1\n', output: '4.000 1.000', note: '先正規化成 (1, −1)，加工完再加回 (3, 1)' },
      ],
      tests: [
        { kind: 'normal', input: 'post\n\n1 0\n0 1\n\n1 0\n0 1\n\n3 1\n', output: '1.000 -1.000', note: '同樣的數字，正規化放在相加之後' },
        { kind: 'normal', input: 'pre\n\n1 0 2\n0 1 -1\n1 1 0\n\n1 0 0\n0 1 0\n0 0 1\n\n2 4 9\n7 1 1\n', output: '2.340 5.019 9.000\n7.707 1.000 4.536', note: '中間層是 3 個數字，兩個字互不影響' },
        { kind: 'edge', input: 'pre\n\n1 0\n0 1\n\n0 0\n0 0\n\n3 1\n-2 5\n', output: '3.000 1.000\n-2.000 5.000', note: 'D 全是 0，只剩殘差，輸出就是輸入' },
        { kind: 'error', input: 'middle\n\n1 0\n0 1\n\n1 0\n0 1\n\n3 1\n', output: 'unknown order', note: '只有兩種放法' },
      ],
      hints: [
        'pre：`x + feed(norm(x))`。post：`norm(x + feed(x))`。',
        '一列是一個字，所以平均要沿著最後一個維度：`x.mean(-1, keepdim=True)`。',
      ],
      solution: { Python: code`import sys
import torch

def table(text):
    return torch.tensor([[float(v) for v in line.split()] for line in text.strip().split("\n")], dtype=torch.float64)

order, *tables = sys.stdin.read().split("\n\n")
if order.strip() not in ("pre", "post"):
    print("unknown order")
else:
    U, D, x = (table(t) for t in tables)

    def norm(v):
        away = v - v.mean(-1, keepdim=True)
        return away / ((away * away).mean(-1, keepdim=True) + 1e-5) ** 0.5

    def feed(v):
        return torch.relu(v @ U) @ D

    y = x + feed(norm(x)) if order.strip() == "pre" else norm(x + feed(x))
    for row in y.tolist():
        print(" ".join(f"{v:.3f}" for v in row))` },
      judge: 'none',
    },
    {
      id: 'dl18-x-count', title: '模型有幾個參數',
      statement: '算出一個 decoder-only 模型的參數量。注意力和前饋層都有偏差，輸出層沒有，位置用正弦編碼，尾端有一個正規化。',
      inputFormat: '一行：寬度、前饋層的中間大小、層數、詞的個數，最後是 `tied`（輸出層和詞嵌入共用）或 `separate`。',
      outputFormat: '五行：`embedding`、`blocks`、`norm`、`output`、`total`，後面各接一個數字。共用時 output 是 0。四個數字有任何一個小於 1 時，印 `sizes must be at least 1`。',
      constraints: ['不要真的建模型，直接用算式', '一個區塊有兩個正規化'],
      samples: [
        { kind: 'normal', input: '128 512 4 1000 separate\n', output: 'embedding 128000\nblocks 793088\nnorm 256\noutput 128000\ntotal 1049344', note: '課文的小模型' },
      ],
      tests: [
        { kind: 'normal', input: '512 2048 6 10000 tied\n', output: 'embedding 5120000\nblocks 18914304\nnorm 1024\noutput 0\ntotal 24035328', note: '課文的大小，共用輸出層' },
        { kind: 'edge', input: '4 1 1 2 separate\n', output: 'embedding 8\nblocks 109\nnorm 8\noutput 8\ntotal 133', note: '很小的模型，可以手算' },
        { kind: 'error', input: '512 2048 0 10000 tied\n', output: 'sizes must be at least 1', note: '沒有任何一層' },
      ],
      hints: [
        '注意力：4 ×（寬度 × 寬度 ＋ 寬度）。',
        '前饋層：（寬度 ＋ 1）× 中間 ＋（中間 ＋ 1）× 寬度。',
        '一個正規化：2 × 寬度。',
      ],
      solution: { Python: code`*sizes, output = input().split()
wide, hidden, layers, words = (int(v) for v in sizes)
if min(wide, hidden, layers, words) < 1:
    print("sizes must be at least 1")
else:
    attention = 4 * (wide * wide + wide)
    feed = (wide + 1) * hidden + (hidden + 1) * wide
    norm = 2 * wide
    parts = {
        "embedding": words * wide,
        "blocks": layers * (attention + feed + 2 * norm),
        "norm": norm,
        "output": 0 if output == "tied" else wide * words,
    }
    for name, number in parts.items():
        print(name, number)
    print("total", sum(parts.values()))` },
      judge: 'none',
    },
    {
      id: 'dl18-x-write', title: '一個字一個字往下寫',
      statement: '模型已經把「看到某個字之後，下一個字的分數」算成一張表。從開頭的字出發，每次選分數最高的字接上去，直到選到結束的字，或寫滿上限。',
      inputFormat: '第一行是開頭的編號、結束的編號、最多再寫幾個字。接下來每行是一個字的分數，第 i 行是看到編號 i（從 0 開始）之後，各個編號的分數。',
      outputFormat: '一行，寫出來的編號（包括開頭，不包括結束），用空白分隔。第二行印 `end` 或 `limit`，說明為什麼停。開頭的編號不在表裡時，只印 `unknown start`。',
      constraints: ['同分時選編號小的', '選到結束的字就停，不要寫出來'],
      samples: [
        { kind: 'normal', input: '0 3 10\n0 2 1 0\n0 0 3 1\n1 0 0 2\n0 0 0 0\n', output: '0 1 2\nend', note: '0 之後是 1，1 之後是 2，2 之後結束' },
      ],
      tests: [
        { kind: 'normal', input: '0 2 4\n0 5 1\n5 0 1\n0 0 0\n', output: '0 1 0 1 0\nlimit', note: '兩個字互相接，永遠不結束，要靠上限' },
        { kind: 'edge', input: '1 0 5\n0 0\n3 3\n', output: '1\nend', note: '同分時選編號 0，剛好是結束' },
        { kind: 'error', input: '7 1 5\n0 1\n1 0\n', output: 'unknown start', note: '表裡只有兩個字' },
      ],
      hints: [
        '`torch.argmax` 在同分時選哪一個沒有保證，自己比較比較安全。',
        '每一步只需要最後一個字那一行的分數。',
      ],
      solution: { Python: code`import sys
import torch

first, *rows = sys.stdin.read().strip().split("\n")
start, end, most = (int(v) for v in first.split())
scores = torch.tensor([[float(v) for v in row.split()] for row in rows])
if not 0 <= start < len(scores):
    print("unknown start")
else:
    wrote, why = [start], "limit"
    for _ in range(most):
        row = scores[wrote[-1]]
        best = (row == row.max()).tolist().index(True)    # 同分時，最前面的那一個
        if best == end:
            why = "end"
            break
        wrote.append(best)
    print(*wrote)
    print(why)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl18-q-feed', prompt: '前饋層對一句話做什麼？',
      options: ['讓每個字看其他的字', '把整句平均成一個向量', '每個位置各自加工，用同一組權重，位置之間不交流', '決定哪些位置要遮住'],
      answer: 2, explanation: '字和字之間傳話是注意力的事。前饋層把每個位置的向量拉寬、彎一下、再縮回來。',
    },
    {
      id: 'dl18-q-residual', prompt: '同事疊了 6 層區塊，忘了把輸入加回去。訓練很久，每個位置的輸出都幾乎一樣。最合理的解釋是？',
      options: ['注意力一直把各個字平均在一起，又沒有保留原本的樣子', '學習率太小', '位置編碼用錯了公式', '詞的個數太少'],
      answer: 0, explanation: '殘差讓每一層只在原本的向量上修改。沒有它，疊兩層之後，各個字的向量就幾乎同一個方向。',
    },
    {
      id: 'dl18-q-norm', prompt: '下載的模型是 pre-norm，你的程式寫成 post-norm。權重全部載入成功，沒有錯誤訊息。結果會怎樣？',
      options: ['完全一樣，只是順序不同', '會報錯，說形狀不對', '只有速度變慢', '輸出不對，而且沒有任何提示'],
      answer: 3, explanation: '兩種順序的參數名稱和形狀都相同，所以載得進去，算出來卻不是原本的模型。`norm_first` 要照模型的說明設定。',
    },
    {
      id: 'dl18-q-kind', prompt: '要把客人的訊息分成「訂房」「取消」「詢問」三類，每則都是完整的一句話。最直接的架構是？',
      options: ['decoder-only，因為要輸出文字', 'encoder-only，每個字看得到整句，最後接一個分類層', 'encoder-decoder，因為有輸入也有輸出', '三種都做不到'],
      answer: 1, explanation: '輸入已經完整，不用遮後面，輸出也只是三選一。其他架構也做得到，只是多了用不到的部分。',
    },
    {
      id: 'dl18-q-cross', prompt: '翻譯模型的解碼器正在寫第 3 個字。交叉注意力的 query、key、value 各來自哪裡？',
      options: ['三個都來自已經寫好的譯文', '三個都來自原文', 'query 來自原文，key 和 value 來自譯文', 'query 來自解碼器，key 和 value 來自編碼器的輸出'],
      answer: 3, explanation: '解碼器在問「現在該看原文的哪裡」，所以 query 是它的。原文提供標籤和內容。',
    },
    {
      id: 'dl18-q-positions', prompt: 'decoder-only 模型讀進 20 個字，詞表有 5,000 個詞。輸出的分數是什麼形狀？要接著寫下一個字，用哪一部分？',
      options: ['20 × 5,000，用最後一個位置那一列', '5,000，全部都用', '20 × 20，用對角線', '20 × 5,000，把 20 列平均起來'],
      answer: 0, explanation: '每個位置都猜了自己的下一個字。前面那些位置的答案已經知道了，只有最後一列是新的。',
    },
    {
      id: 'dl18-q-count', prompt: '同一個模型，甲說有 2,900 萬個參數，乙說有 2,400 萬個，兩個人都沒有算錯。最可能的原因是？',
      options: ['甲把正弦位置編碼也算進去了', '乙忘了前饋層', '輸出層和詞嵌入共用權重，甲算了兩次，乙算一次', '甲用的批次比較大'],
      answer: 2, explanation: '差了一整張「詞的個數 × 寬度」的表。正弦編碼沒有參數，批次大小也不影響參數量。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'transformer-block', id: 'dl18-x-encoder', title: '編碼器區塊，一步一步', views: ['steps'],
        description: '從第 1 步按到第 6 步。再把殘差關掉，或把正規化換到後面，看步驟和數字怎麼變。',
        sentences: [ASK, CANCEL], block: ENCODER, masks: ['none', 'padding'], orders: ['pre', 'post'], cut: true,
      },
      {
        type: 'self-attention', id: 'dl18-x-who', title: '誰看得到誰', views: ['map'],
        description: '同一句話、同一組向量，只換遮罩。一列是「誰在看」，一欄是「看誰」。',
        sentences: [{ ...ASK, tokens: [{ label: '明天', vector: [2, 0, 1, 0] }, { label: '還有', vector: [0, 2, 1, 0] }, { label: '房間', vector: [1, 1, 2, 0] }, { label: '嗎', vector: [0, 1, 0, 2] }] }], heads: [{ label: '直接用向量' }], masks: ['none', 'causal'],
      },
      {
        type: 'transformer-block', id: 'dl18-x-decoder', title: '解碼器區塊：一邊寫，一邊看原文', views: ['steps'],
        description: '原文是「明天有房間」，譯文寫到 rooms。先按「交叉注意力」，換位置看它在看原文的哪裡，再按最後一步。',
        sentences: [{ label: '〈開始〉any rooms', tokens: [{ label: '〈開始〉', vector: one(0) }, { label: 'any', vector: one(1) }, { label: 'rooms', vector: one(2) }] }], block: DECODER, memory: ['明天', '有', '房間'], words: ['any', 'rooms', 'tomorrow', '〈結束〉'], masks: ['causal'], orders: ['pre'],
      },
      {
        type: 'transformer-block', id: 'dl18-x-next', title: 'decoder-only：猜下一個字', views: ['steps'],
        description: '沒有編碼器，也沒有交叉注意力。按最後兩步，看分數怎麼變成機率；再換位置，看每個位置各猜什麼。',
        sentences: [{ label: '明天還有房間', tokens: SOFAR }], block: WRITER, words: ['明天', '還有', '房間', '嗎'], masks: ['causal'], orders: ['pre', 'post'],
      },
    ],
    exercises: [
      {
        id: 'dl18-m-norm', kind: 'table', title: '練習一：手算 LayerNorm',
        statement: '一個位置的向量是（4, 2, 2, 0），另一個位置是（14, 12, 12, 10）。各做一次 LayerNorm，1e-5 小到可以忽略。已知 √2 ≈ 1.414。',
        blanks: [
          { id: 'first', label: '第一個位置的第 1 個數', query: normed(1, 1), answer: 1.414, tolerance: 0.005 },
          { id: 'middle', label: '第一個位置的第 2 個數', query: normed(1, 2), answer: 0, tolerance: 0.005 },
          { id: 'other', label: '第二個位置的第 1 個數', query: normed(2, 1), answer: 1.414, tolerance: 0.005 },
        ],
        hints: ['平均是 2，減掉之後是 2、0、0、−2。', '變異數是（4 ＋ 0 ＋ 0 ＋ 4）÷ 4 ＝ 2。', '第二個位置的每個數字都剛好多 10。'],
        explanation: '（4 − 2）÷ 1.414 ＝ 1.414，中間兩個是 0，最後是 −1.414。第二個位置每個數字都多 10，平均也多 10，減掉之後完全相同。LayerNorm 只留下「這個位置裡誰比較大」。',
        mistakes: [
          { answer: { first: '1', middle: '0', other: '1' }, why: '除以變異數 2 了。要除以它的平方根。' },
          { answer: { first: '-1', middle: '-1', other: '1' }, why: '方向反了，把兩個位置拿來互相比較，那是 batch norm 的做法。LayerNorm 只看同一個位置的數字。' },
        ],
      },
      {
        id: 'dl18-m-count', kind: 'table', title: '練習二：數一個區塊',
        statement: '寬度 256，前饋層中間是 1,024，注意力和前饋層都有偏差。',
        blanks: [
          { id: 'attention', label: '自注意力的參數', query: { of: 'block-count', wide: 256, hidden: 1024, what: 'attention' }, answer: 263_168 },
          { id: 'feed', label: '前饋層的參數', query: { of: 'block-count', wide: 256, hidden: 1024, what: 'feed' }, answer: 525_568 },
          { id: 'encoder', label: '一個編碼器區塊', query: { of: 'block-count', wide: 256, hidden: 1024, what: 'block' }, answer: 789_760 },
          { id: 'decoder', label: '一個有交叉注意力的解碼器區塊', query: { of: 'block-count', wide: 256, hidden: 1024, decoder: true, what: 'block' }, answer: 1_053_440 },
        ],
        hints: ['注意力：4 ×（256 × 256 ＋ 256）。', '前饋層：257 × 1,024 ＋ 1,025 × 256。', '編碼器區塊有兩個正規化，每個 2 × 256。解碼器多一個注意力、一個正規化。'],
        explanation: '263,168 ＋ 525,568 ＋ 2 × 512 ＝ 789,760。解碼器再加 263,168 ＋ 512 ＝ 1,053,440。頭數不影響任何一個數字。',
        mistakes: [
          { answer: { attention: '262144', feed: '524288', encoder: '786432', decoder: '1048576' }, why: '漏了偏差和正規化。只差一點點，卻會和 PyTorch 印出來的數字對不起來。' },
          { answer: { attention: '263168', feed: '525568', encoder: '789760', decoder: '1052928' }, why: '解碼器多出來的交叉注意力，也有自己的一個正規化。' },
        ],
      },
      {
        id: 'dl18-m-read', kind: 'table', title: '練習三：讀區塊',
        statement: '用「decoder-only：猜下一個字」，正規化放在每一部分之前。從「房間」的位置看，填到小數第二位就好。',
        blanks: [
          { id: 'look', label: '自注意力之後，加回輸入，第 3 個數', query: read(3, 3, 3), answer: 2.725, tolerance: 0.01 },
          { id: 'score', label: '「嗎」的分數', query: read(8, 3, 4), answer: 2.272, tolerance: 0.01 },
          { id: 'share', label: '下一個字是「嗎」的機率', query: read(9, 3, 4), answer: 0.626, tolerance: 0.01 },
          { id: 'before', label: '只看到「還有」為止，下一個字是「房間」的機率', query: read(9, 2, 3), answer: 0.605, tolerance: 0.01 },
        ],
        hints: ['第 3 步是「加回輸入」。', '倒數第二步是分數，最後一步是機率。', '一列是一個位置。最後一題要看「還有」那一列。'],
        explanation: '「房間」原本的第 3 個數是 2，注意力加上 0.725。分數 2.272 經過 softmax 是 0.626。「還有」那一列看不到「房間」，猜「房間」的機率是 0.605。',
        mistakes: [
          { answer: { look: '0.725', score: '2.272', share: '0.626', before: '0.605' }, why: '那是注意力自己的輸出。殘差連接還要加回原本的 2。' },
          { answer: { look: '2.725', score: '2.272', share: '0.626', before: '0.356' }, why: '最後一題看成「房間」那一列了。看到「還有」為止，要讀「還有」那一列。' },
        ],
      },
      {
        id: 'dl18-m-which', kind: 'classify', title: '練習四：選哪一種架構？',
        statement: '照每一種架構原本的設計，哪一種最直接？',
        categories: ['encoder-only', 'decoder-only', 'encoder-decoder'],
        items: [
          { id: 'dl18-c-sort', text: '把客人的訊息分成訂房、取消、詢問', answer: 0, why: '整句都看得到，輸出只是一個類別。' },
          { id: 'dl18-c-draft', text: '老闆打了開頭，模型接著把回覆寫完', answer: 1, why: '同一段文字往下寫，只看前面。' },
          { id: 'dl18-c-translate', text: '讀完一整封日文信，寫出中文版', answer: 2, why: '輸入是一段完整的文字，輸出是另一段，每寫一個字都回頭看原文。' },
          { id: 'dl18-c-names', text: '標出訊息裡的人名和日期', answer: 0, why: '每個字給一個標記，前後文都用得上。' },
          { id: 'dl18-c-code', text: '看前面幾行，補完下一行程式', answer: 1, why: '接著往下寫，後面還不存在。' },
        ],
        hints: ['要不要產生新的文字？如果要，它是接著同一段寫，還是從另一段轉換過來？'],
        explanation: '先看要不要往下寫，再看輸入和輸出是不是兩段不同的文字。實務上，大型的 decoder-only 模型也能做其他兩種，因為可以把輸入和輸出接成一段。',
        mistakes: [
          { answer: { 'dl18-c-sort': '0', 'dl18-c-draft': '1', 'dl18-c-translate': '2', 'dl18-c-names': '1', 'dl18-c-code': '1' }, why: '標出人名不用產生新的文字，而且後面的字常常是線索，例如「王先生」的「先生」。' },
        ],
      },
    ],
  },
};
