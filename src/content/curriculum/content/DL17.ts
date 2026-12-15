import type { LessonContent } from '../schema';
import type { Head } from '@/lib/ml/attend';
import type { Sentence } from '@/lib/ml/sequential';

const code = String.raw;

/**
 * DL17 多頭注意力與位置編碼 (python-code in the deep environment, and ml-explorer: the self-attention explorer with every
 * head side by side and the sine positions; DE6, docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.2). Reports to an
 * animal rescue team: who chases whom? The vectors and weights are the author's, and the lesson says so.
 * tests/dl17-facts.test.ts holds the prose to the page's engine, the dl-python job runs the programs.
 */
/** The last two numbers of a vector: an animal, an action. The first two are left to the positions. */
const PLAIN = [0, 0, 0, 0], ANIMAL = [0, 0, 2, 0], ACTION = [0, 0, 0, 2];
const REPORT: Sentence = { label: '巷口有黑狗追白貓', tokens: [{ label: '巷口', vector: PLAIN }, { label: '有', vector: PLAIN }, { label: '黑狗', vector: ANIMAL }, { label: '追', vector: ACTION }, { label: '白貓', vector: ANIMAL }] };
/** The query is the token's own code turned back by one place (cos 1 and sin 1, ten times), so it fits the code before it best. */
const BEFORE: Head = { query: [[5.4, 8.4], [-8.4, 5.4], [0, 0], [0, 0]], key: [[1, 0], [0, 1], [0, 0], [0, 0]], value: [[0, 0], [0, 0], [1, 0], [0, 1]] };
const ANIMALS: Head = { query: [[0, 0], [0, 0], [0, 0], [1.5, 0]], key: [[0, 0], [0, 0], [1.5, 0], [0, 0]], value: [[0, 0], [0, 0], [1, 0], [0, 1]] };
const OUT = [[0.5, 0, 0.5, 0], [0, 0.5, 0, 0.5], [0.5, 0, -0.5, 0], [0, 0.5, 0, -0.5]];
/** DL16's dog and cat, with the same numbers. */
const DOG = { label: '狗', vector: [2, 0, 0, 1] }, CAT = { label: '貓', vector: [1, 0, 0, 2] }, CHASE = { label: '追', vector: [1, 0, 2, 0] };
const PAD = { label: '補', vector: [1, 1, 1, 1] };
const heads = (wide: number, count: number, length: number, what: 'head-width' | 'scores' | 'weights' | 'parameters') => ({ of: 'heads-count' as const, wide, heads: count, length, what });
const place = (p: number, column: number) => ({ of: 'position-code' as const, place: p, wide: 4, column });

export const DL17: LessonContent = {
  lessonId: 'DL17',
  motivation: '動物救援隊每天收到上百則簡訊：「巷口有黑狗追白貓」。值班的人要派車去救被追的那一隻。DL16 的自注意力讀得到每個字，卻分不出「狗追貓」和「貓追狗」，派錯車就白跑一趟。而且一個「追」字，要同時知道兩件事：這句話裡有哪些動物，還有誰在它前面。一組權重只能問一個問題。這一課讓注意力同時問好幾個問題，也讓它看得到順序，最後再管好它不該看的地方。',
  sections: [
    {
      id: 'dl17-heads', title: '一個頭問一個問題',
      blocks: [
        { type: 'p', text: 'DL16 的注意力每個字只有一組權重，加起來是 1。看了這個字，就得少看另一個字。想同時問「哪些是動物」和「前一個字是誰」，兩個問題會互相搶份量。' },
        { type: 'p', text: '多頭注意力的做法很直接：準備好幾組 query、key、value 的權重矩陣，每一組叫做一個頭。每個頭各自算完整的注意力，有自己的熱圖，最後把各個頭的輸出接在一起，再乘一個輸出矩陣混合。' },
        { type: 'example', id: 'dl17-x-heads' },
        { type: 'p', text: '先看「找動物」這個頭的「追」那一列：「黑狗」和「白貓」各 0.50，兩隻都找到了。再看「看前一個字」：每一格都是 0.2，像是什麼都沒學會。它的問題是「誰在我前面」，可是向量裡沒有位置，答不出來。' },
        { type: 'p', text: '把「位置編碼」換成「加上」。「看前一個字」的大數字馬上排成一條斜線：「追」有 0.93 的注意力在「黑狗」，也就是追的那一隻。第一個字前面沒有字，只好看自己。兩個頭的答案接在一起，後面的層才有辦法知道誰在追誰。' },
        { type: 'callout', tone: 'note', title: '頭的分工不是人指定的', text: '這裡的權重是手寫的，讓兩個頭各做一件看得懂的事。真正的模型從亂數開始學，有些頭看得出在做什麼，例如看前一個字；很多頭看不出來，有些拿掉也沒什麼影響。' },
      ],
    },
    {
      id: 'dl17-shapes', title: '切開、各自算、再接回來',
      blocks: [
        { type: 'p', text: '頭變多，計算不會跟著變多，因為每個頭只拿到一部分的數字。寬度是 512、8 個頭，每個頭的 query 就只有 512 ÷ 8 ＝ 64 個數字。所以寬度一定要能被頭數整除。' },
        { type: 'table', head: ['步驟', '形狀', '意思'], rows: [
          ['輸入', '(B, T, 512)', 'B 句，每句 T 個字，每個字 512 個數字'], ['乘權重矩陣', '(B, T, 512)', 'query、key、value 各做一次'], ['切成 8 個頭', '(B, T, 8, 64)', '每個字的 512 個數字切成 8 段'],
          ['把頭換到前面', '(B, 8, T, 64)', '每個頭拿到一整句'], ['分數與權重', '(B, 8, T, T)', '每個頭一張熱圖'], ['每個頭的輸出', '(B, 8, T, 64)', '混合 value'], ['換回來、接起來', '(B, T, 512)', '和輸入的形狀一樣'],
        ] },
        { type: 'p', text: '程式裡用 `reshape` 切開，用 `transpose` 把頭換到前面。順序不能省：直接 `reshape` 成（B, 8, T, 64）形狀也對，數字卻分給了錯的字，而且不會報錯。' },
        { type: 'example', id: 'dl17-e-heads' },
        { type: 'p', text: '四個權重矩陣（query、key、value、輸出）都是 64 × 64，加上偏差，一共 16,640 個參數。1 個頭、4 個頭都一樣。頭數改變的是「怎麼切」，不是「有多少」。' },
      ],
    },
    {
      id: 'dl17-position', title: '告訴它第幾個：正弦位置編碼',
      blocks: [
        { type: 'p', text: '自注意力看不到順序，最直接的補救是把位置變成向量，加進每個字的向量裡。可以直接加 0、1、2、3 嗎？句子一長，數字會大到蓋過字的意思。2017 年的 Transformer 用一排快慢不同的正弦波：' },
        { type: 'p', text: '第 p 個位置（從 0 開始）的編碼，每兩個數字一組。第一組是 sin(p) 和 cos(p)，轉得最快；後面每一組的 p 都先除以更大的數，最慢的接近 10,000。就像時鐘：秒針分得出相鄰的兩秒，時針分得出早上和下午，合起來看，每個時刻都不一樣。' },
        { type: 'example', id: 'dl17-x-order' },
        { type: 'p', text: '這是 DL16 的「狗追貓」。在「位置編碼」這個檢視，看編碼的內積：相隔一個字都是 1.54，相隔兩個字都是 0.584，不管在句子的哪裡。所以模型容易學會「前一個」「前兩個」這種相對的關係。' },
        { type: 'p', text: '再切到「算一個位置」，從「追」看出去。不加位置時，「狗追貓」和「貓追狗」的輸出完全一樣；加上之後就不同了。編碼的數字都在 −1 和 1 之間，不會因為句子長就變大。' },
      ],
    },
    {
      id: 'dl17-three', title: '三種做法：正弦、可學習、RoPE',
      blocks: [
        { type: 'table', head: ['做法', '怎麼放進去', '好處', '要留意'], rows: [
          ['正弦位置編碼', '用公式算，加到字的向量', '沒有參數，再長的位置都算得出來', '算得出來，不代表模型在沒練過的長度也表現好'],
          ['可學習的位置編碼', '每個位置一排參數，加到字的向量', '由資料決定，BERT 和 GPT-2 用這種', '長度的上限是固定的，超過就沒有編碼可用'],
          ['RoPE（旋轉位置編碼）', '不加到向量，改成依位置旋轉 query 和 key', '分數只看相隔幾個字，不看絕對位置', '每一層都要轉一次，value 不轉'],
        ] },
        { type: 'p', text: 'RoPE 的想法是：把 query 每兩個數字看成平面上的一支箭頭，在第 p 個位置就轉 p 個單位的角度，key 也照做。內積只看兩支箭頭的夾角，一起多轉一圈，夾角不變。所以位置 2 看位置 5，和位置 102 看位置 105，分數完全相同。許多現在的大型語言模型用的是它，例如 Llama。' },
        { type: 'example', id: 'dl17-e-position' },
        { type: 'p', text: '可學習的表只有 50 排，問第 50 個位置（從 0 數）就出錯。正弦可以算，RoPE 也可以。接下來兩行確認 RoPE 的內積只和距離有關：兩個位置都往後移 100，分數不變；最後一行只移一個，分數就變了。' },
      ],
    },
    {
      id: 'dl17-masks', title: '不該看的地方：兩種遮罩',
      blocks: [
        { type: 'p', text: '一次處理好幾則簡訊，長短不一，要補到一樣長才能排成一個張量。補上去的位置沒有意思，不該分到注意力。做法是 padding mask：在 softmax 之前，把那些分數換成 −∞。e 的 −∞ 次方是 0，權重就剛好是 0，其他的仍然加起來是 1。' },
        { type: 'p', text: '第二種是 causal mask。如果要訓練模型「看前面的字，猜下一個字」，就不能讓它偷看後面，否則等於把答案給它。所以每個位置只能看自己和前面的位置，熱圖的右上半邊全部遮住。' },
        { type: 'example', id: 'dl17-x-masks' },
        { type: 'p', text: '選「白貓不見了」，先不遮：「白貓」有 0.37 的注意力給了兩個「補」。換成「不看補的位置」，這 0.37 就還給了真正的字。再換成「只看自己和前面」：第一個字只能看自己，權重是 1。' },
        { type: 'example', id: 'dl17-e-masks' },
        { type: 'p', text: '程式用「改了不該看的地方，結果有沒有變」來檢查遮罩。這比印出熱圖可靠：改掉最後一個字，前面的輸出一個數字都不該動。' },
        { type: 'callout', tone: 'warning', title: 'True 的意思，兩個函式剛好相反', text: '`nn.MultiheadAttention` 的遮罩，True 代表「不准看」；`F.scaled_dot_product_attention` 的遮罩，True 代表「可以看」。放反了不會報錯，模型反而只看不該看的地方。' },
        { type: 'callout', tone: 'warning', title: '一整列都被遮住時', text: '自己寫的 softmax 會變成 0 ÷ 0，得到 nan；`nn.MultiheadAttention` 的預設也一樣，nan 再傳到整個模型。PyTorch 2.15 的 `F.scaled_dot_product_attention` 則把這一列的權重全部當成 0：沒有 nan，也沒有錯誤訊息，更難發現。兩種都不是想要的結果，空的句子要先拿掉。' },
      ],
    },
    {
      id: 'dl17-train', title: '誰在追誰',
      blocks: [
        { type: 'p', text: '回到救援隊。程式造出簡訊：隨機的地點字，接著「動物、追、動物」，問在追的是哪一種動物。兩個模型完全相同，只差有沒有加位置編碼：' },
        { type: 'example', id: 'dl17-e-train' },
        { type: 'p', text: '沒有位置的模型看得到兩隻動物，卻不知道誰在前面，只能二選一，對一半左右，練再久也一樣。加上位置編碼，幾乎全對。它多拿到的只有「第幾個」這件事。' },
        { type: 'p', text: '注意力、多頭、位置和遮罩都有了。還缺的是怎麼疊成很多層還練得動：DL18 會加上殘差連接、正規化和前饋層，組成一個 Transformer 區塊。' },
      ],
    },
  ],
  examples: [
    { id: 'dl17-e-heads', title: '自己寫多頭注意力', description: '用 `nn.MultiheadAttention` 的權重，自己切頭、算、接回來，和它的結果比對。再故意少寫 `transpose`，最後數參數。', code: { Python: code`import math
import torch
from torch import nn

torch.manual_seed(0)
B, T, C, H = 2, 5, 64, 4                                 # 2 句，每句 5 個字，寬度 64，4 個頭
x = torch.randn(B, T, C)
many = nn.MultiheadAttention(C, H, batch_first=True)
theirs, shares = many(x, x, x, average_attn_weights=False)

def split(t):
    """(B, T, C) 切成 (B, H, T, C/H)：先切開每個字的數字，再把頭換到前面。"""
    return t.reshape(B, T, H, C // H).transpose(1, 2)

def attend(cut):
    weight, bias = many.in_proj_weight, many.in_proj_bias
    q, k, v = (cut(x @ weight[i * C:(i + 1) * C].T + bias[i * C:(i + 1) * C]) for i in range(3))
    scores = q @ k.transpose(-2, -1) / math.sqrt(C // H)
    out = scores.softmax(-1) @ v                          # (B, H, T, C/H)
    return many.out_proj(out.transpose(1, 2).reshape(B, T, C))

print("query 切開之後:", tuple(split(x).shape))
print("每個頭一張熱圖:", tuple(shares.shape))
print("輸出:", tuple(theirs.shape))
print("和自己寫的一樣:", torch.allclose(attend(split), theirs, atol=1e-5))
print("少了 transpose:", torch.allclose(attend(lambda t: t.reshape(B, H, T, C // H)), theirs, atol=1e-5))

for heads in (1, 4, 8):
    layer = nn.MultiheadAttention(C, heads, batch_first=True)
    print(heads, "個頭:", sum(p.numel() for p in layer.parameters()), "個參數")` }, output: 'query 切開之後: (2, 4, 5, 16)\n每個頭一張熱圖: (2, 4, 5, 5)\n輸出: (2, 5, 64)\n和自己寫的一樣: True\n少了 transpose: False\n1 個頭: 16640 個參數\n4 個頭: 16640 個參數\n8 個頭: 16640 個參數' },
    { id: 'dl17-e-position', title: '正弦、可學習、RoPE', description: '印出正弦編碼的位置 1 到 3；問一個超出範圍的位置；最後旋轉 query 和 key，看分數和位置的關係。', code: { Python: code`import torch
from torch import nn

def angles(places, wide):
    """每個位置、每一組數字要轉多少：第一組最快，後面越來越慢。"""
    slower = 10000 ** (torch.arange(0, wide, 2, dtype=torch.float64) / wide)
    return places[:, None] / slower

def sine(places, wide):
    a = angles(places, wide)
    return torch.stack([a.sin(), a.cos()], 2).reshape(len(places), wide)

for p, row in enumerate(sine(torch.arange(1, 4), 4).tolist(), start=1):
    print("位置", p, " ".join(f"{v:6.3f}" for v in row))

learned = nn.Embedding(50, 4)                            # 50 個位置，各 4 個可以學的數字
try:
    learned(torch.tensor([50]))
except IndexError:
    print("可學習的表，問位置 50: IndexError")
print("正弦，位置 50:", tuple(sine(torch.tensor([50]), 4).shape))

def turn(x, place):
    """RoPE：每兩個數字當成一支箭頭，依位置旋轉。"""
    a = angles(torch.tensor([place]), len(x))[0]
    first, second = x[0::2], x[1::2]
    return torch.stack([first * a.cos() - second * a.sin(), first * a.sin() + second * a.cos()], 1).reshape(-1)

query = torch.tensor([1.0, 0.5, -0.3, 2.0], dtype=torch.float64)
key = torch.tensor([0.2, 1.0, 1.5, 0.4], dtype=torch.float64)
score = lambda p, q: (turn(query, p) @ turn(key, q)).item()
print(f"位置 2 看 5:     {score(2, 5):.4f}")
print(f"位置 102 看 105: {score(102, 105):.4f}")
print("相隔不同，分數不同:", abs(score(2, 5) - score(2, 6)) > 0.01)` }, output: '位置 1  0.841  0.540  0.010  1.000\n位置 2  0.909 -0.416  0.020  1.000\n位置 3  0.141 -0.990  0.030  1.000\n可學習的表，問位置 50: IndexError\n正弦，位置 50: (1, 4)\n位置 2 看 5:     -0.3766\n位置 102 看 105: -0.3766\n相隔不同，分數不同: True' },
    { id: 'dl17-e-masks', title: '遮罩有沒有用', description: '改掉不該看的字，看輸出有沒有變。', code: { Python: code`import torch
import torch.nn.functional as F
from torch import nn

torch.manual_seed(0)
many = nn.MultiheadAttention(16, 4, batch_first=True)
x = torch.randn(2, 5, 16)                                # 2 句，補到 5 個字

# causal mask：右上半邊是 True，代表不准看後面
later = torch.ones(5, 5, dtype=torch.bool).triu(1)
print(later.int()[:3].tolist())
changed = x.clone()
changed[:, 4] += 10 * torch.randn(16)                    # 只改最後一個字
with_mask = [many(v, v, v, attn_mask=later)[0] for v in (x, changed)]
without = [many(v, v, v)[0] for v in (x, changed)]
print("有遮罩，前 4 個字不變:", torch.allclose(with_mask[0][:, :4], with_mask[1][:, :4], atol=1e-5))
print("沒有遮罩，前 4 個字不變:", torch.allclose(without[0][:, :4], without[1][:, :4], atol=1e-5))

# padding mask：第二句只有 3 個字
lengths = torch.tensor([5, 3])
padding = torch.arange(5) >= lengths[:, None]
print(padding.int().tolist())
_, shares = many(x, x, x, key_padding_mask=padding)
print("給補的位置的權重剛好是 0:", (shares[1, :, 3:] == 0).all().item())
print("每列加起來還是 1:", torch.allclose(shares.sum(-1), torch.ones(2, 5), atol=1e-5))

# 兩個函式的 True 意思相反
q = torch.randn(1, 5, 16)
first = F.scaled_dot_product_attention(q, q, q, attn_mask=~later)[0, 0]
print("True 是可以看，第一個字只看自己:", torch.allclose(first, q[0, 0], atol=1e-5))

# 整句都是補的
empty = torch.ones(1, 5, dtype=torch.bool)
print("整列都遮住:", many(x[:1], x[:1], x[:1], key_padding_mask=empty)[0].isnan().all().item(), "，全是 nan")` }, output: '[[0, 1, 1, 1, 1], [0, 0, 1, 1, 1], [0, 0, 0, 1, 1]]\n有遮罩，前 4 個字不變: True\n沒有遮罩，前 4 個字不變: False\n[[0, 0, 0, 0, 0], [0, 0, 0, 1, 1]]\n給補的位置的權重剛好是 0: True\n每列加起來還是 1: True\nTrue 是可以看，第一個字只看自己: True\n整列都遮住: True ，全是 nan' },
    { id: 'dl17-e-train', title: '有沒有位置，差在哪裡', description: '同一個模型訓練兩次，只差有沒有加正弦位置編碼。', code: { Python: code`import numpy as np
import torch
from torch import nn

ANIMALS, CHASE, PLACES = 6, 6, 7                         # 編號 0–5 是動物，6 是「追」，7–10 是地點

def reports(count, rng):
    """地點、地點、動物、追、動物。答案是前面那一隻。"""
    where = rng.integers(PLACES, PLACES + 4, (count, 2))
    first = rng.integers(0, ANIMALS, count)
    second = (first + rng.integers(1, ANIMALS, count)) % ANIMALS   # 兩隻不同
    words = np.column_stack([where, first, np.full(count, CHASE), second])
    return torch.tensor(words), torch.tensor(first)

def sine(length, wide):
    slower = 10000 ** (torch.arange(0, wide, 2) / wide)
    a = torch.arange(length)[:, None] / slower
    return torch.stack([a.sin(), a.cos()], 2).reshape(length, wide)

class Reader(nn.Module):
    def __init__(self, placed):
        super().__init__()
        self.embed = nn.Embedding(11, 32)
        self.many = nn.MultiheadAttention(32, 4, batch_first=True)
        self.out = nn.Linear(32, ANIMALS)
        self.code = sine(5, 32) if placed else torch.zeros(5, 32)

    def forward(self, words):
        x = self.embed(words) + self.code
        y, _ = self.many(x, x, x)
        return self.out(y[:, 3])                          # 從「追」的位置回答

def train(placed):
    torch.manual_seed(0)
    rng = np.random.default_rng(0)
    model, loss_of = Reader(placed), nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.01)
    for _ in range(300):
        words, first = reports(64, rng)
        loss = loss_of(model(words), first)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    words, first = reports(1000, rng)                     # 沒看過的 1,000 則
    with torch.inference_mode():
        return (model(words).argmax(1) == first).float().mean().item()

without, placed = train(False), train(True)
print("沒有位置，超過六成:", without > 0.6)
print("加上位置，超過九成五:", placed > 0.95)` }, output: '沒有位置，超過六成: False\n加上位置，超過九成五: True' },
  ],
  exercises: [
    {
      id: 'dl17-x-split', title: '切頭、各自算、接回來',
      statement: '每個字的向量直接當作 query、key 和 value。切成 h 個頭，每個頭各自做縮放點積自注意力，再把各頭的輸出接回來。',
      inputFormat: '第一行是頭數 h 和遮罩（`none` 或 `causal`）。接下來每行是一個字的向量。',
      outputFormat: '每個字一行，數字印到小數第三位，用空白分隔。向量的長度不能被 h 整除時，只印 `cannot split W into h heads`，W 是向量的長度。',
      constraints: ['分數要除以 √(W ÷ h)，不是 √W', '`causal` 時，每個字只看自己和前面'],
      samples: [
        { kind: 'normal', input: '2 none\n1 3 2 1\n3 1 2 1\n', output: '1.112 2.888 2.000 1.000\n2.888 1.112 2.000 1.000', note: '第 2 個頭裡，兩個字完全一樣' },
      ],
      tests: [
        { kind: 'normal', input: '1 none\n1 3 2 1\n3 1 2 1\n', output: '1.238 2.762 2.000 1.000\n2.762 1.238 2.000 1.000', note: '同樣的字，只用一個頭' },
        { kind: 'normal', input: '2 causal\n1 3 2 1\n3 1 2 1\n2 2 1 4\n', output: '1.000 3.000 2.000 1.000\n2.888 1.112 2.000 1.000\n2.000 2.000 1.001 3.997', note: '第一個字只看得到自己，輸出就是自己' },
        { kind: 'edge', input: '4 none\n1 2 3 4\n', output: '1.000 2.000 3.000 4.000', note: '只有一個字' },
        { kind: 'error', input: '3 none\n1 3 2 1\n3 1 2 1\n', output: 'cannot split 4 into 3 heads', note: '4 不能被 3 整除' },
      ],
      hints: [
        '`x.reshape(T, h, W // h).transpose(0, 1)` 的形狀是（h, T, W ÷ h）。',
        '遮罩在 softmax 之前：`scores.masked_fill(later, -math.inf)`。',
        '接回來時，先 `transpose(0, 1)`，再 `reshape(T, W)`。',
      ],
      solution: { Python: code`import math
import sys
import torch

first, *rows = sys.stdin.read().strip().split("\n")
h, mask = int(first.split()[0]), first.split()[1]
x = torch.tensor([[float(v) for v in row.split()] for row in rows], dtype=torch.float64)
T, W = x.shape
if W % h:
    print(f"cannot split {W} into {h} heads")
else:
    parts = x.reshape(T, h, W // h).transpose(0, 1)
    scores = parts @ parts.transpose(1, 2) / math.sqrt(W // h)
    if mask == "causal":
        scores = scores.masked_fill(torch.ones(T, T, dtype=torch.bool).triu(1), -math.inf)
    out = (scores.softmax(-1) @ parts).transpose(0, 1).reshape(T, W)
    for row in out.tolist():
        print(" ".join(f"{v:.3f}" for v in row))` },
      judge: 'none',
    },
    {
      id: 'dl17-x-sine', title: '正弦位置編碼',
      statement: '算出正弦位置編碼。第 p 個位置（從 0 開始）、第 i 組（從 0 開始）的兩個數字，是 p ÷ 10000^(2i ÷ W) 的 sin 和 cos。',
      inputFormat: '第一行是寬度 W。第二行是要算的位置，用空白分隔。',
      outputFormat: '每個位置一行，W 個數字，印到小數第三位。W 是奇數時，印 `the width must be even`。',
      constraints: ['每一組先 sin 再 cos', '角度的單位是弧度'],
      samples: [
        { kind: 'normal', input: '4\n1 2 3\n', output: '0.841 0.540 0.010 1.000\n0.909 -0.416 0.020 1.000\n0.141 -0.990 0.030 1.000', note: '第一組變化快，第二組變化慢' },
      ],
      tests: [
        { kind: 'normal', input: '6\n3 10\n', output: '0.141 -0.990 0.139 0.990 0.006 1.000\n-0.544 -0.839 0.448 0.894 0.022 1.000', note: '三組，一組比一組慢' },
        { kind: 'edge', input: '2\n5000\n', output: '-0.988 0.155', note: '很遠的位置也算得出來，還是在 −1 和 1 之間' },
        { kind: 'error', input: '5\n0 1\n', output: 'the width must be even', note: '湊不成一組一組' },
      ],
      hints: [
        '第 i 組的除數是 10000 的 (2i ÷ W) 次方，第 0 組除以 1。',
        '`torch.stack([a.sin(), a.cos()], 2).reshape(len(p), W)` 會讓 sin 和 cos 交錯。',
      ],
      solution: { Python: code`import sys
import torch

lines = sys.stdin.read().strip().split("\n")
W = int(lines[0])
if W % 2:
    print("the width must be even")
else:
    p = torch.tensor([float(v) for v in lines[1].split()], dtype=torch.float64)
    slower = 10000 ** (torch.arange(0, W, 2, dtype=torch.float64) / W)
    a = p[:, None] / slower
    for row in torch.stack([a.sin(), a.cos()], 2).reshape(len(p), W).tolist():
        print(" ".join(f"{v:.3f}" for v in row))` },
      judge: 'none',
    },
    {
      id: 'dl17-x-mask', title: '把兩種遮罩合起來',
      statement: '一批句子補到一樣長，還要一個字一個字往下猜。對每一句，印出每個位置可以看哪些位置：不能看後面，也不能看補的位置。',
      inputFormat: '一行，每一句的長度，用空白分隔。',
      outputFormat: '每一句先印 `sentence i`，接著每個位置一行：1 是可以看，0 是不准看，用空白分隔。補的位置那幾列也要印。有一句的長度是 0 時，只印 `sentence i is empty`，i 是第一個空的句子。',
      constraints: ['補到最長的那一句', '句子從 1 開始編號'],
      samples: [
        { kind: 'normal', input: '3 2\n', output: 'sentence 1\n1 0 0\n1 1 0\n1 1 1\nsentence 2\n1 0 0\n1 1 0\n1 1 0', note: '第二句的最後一列是補的位置' },
      ],
      tests: [
        { kind: 'normal', input: '2 4\n', output: 'sentence 1\n1 0 0 0\n1 1 0 0\n1 1 0 0\n1 1 0 0\nsentence 2\n1 0 0 0\n1 1 0 0\n1 1 1 0\n1 1 1 1', note: '長的在後面' },
        { kind: 'edge', input: '1\n', output: 'sentence 1\n1', note: '只有一個字' },
        { kind: 'error', input: '3 0 2\n', output: 'sentence 2 is empty', note: '整句都是補的，softmax 會得到 nan' },
      ],
      hints: [
        '`torch.ones(T, T, dtype=torch.bool).tril()` 是「自己和前面」。',
        '`torch.arange(T) < length` 是「不是補的」，和上面的方陣做 `&`，每一列都會套用。',
      ],
      solution: { Python: code`import sys
import torch

lengths = [int(v) for v in sys.stdin.read().split()]
if 0 in lengths:
    print(f"sentence {lengths.index(0) + 1} is empty")
else:
    T = max(lengths)
    earlier = torch.ones(T, T, dtype=torch.bool).tril()
    for i, length in enumerate(lengths, start=1):
        print("sentence", i)
        for row in (earlier & (torch.arange(T) < length)).int().tolist():
            print(*row)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl17-q-heads', prompt: '寬度 256 的注意力，從 4 個頭改成 8 個頭，寬度不變。參數量會怎樣？',
      options: ['變成 2 倍', '不變，每個頭分到的數字少一半', '變成一半', '變成 4 倍'],
      answer: 1, explanation: 'query、key、value 和輸出的矩陣都還是 256 × 256。頭數只決定怎麼切：每個頭從 64 個數字變成 32 個。',
    },
    {
      id: 'dl17-q-transpose', prompt: '(B, T, C) 切頭時，同事直接寫 `x.reshape(B, H, T, C // H)`，程式沒有報錯，準確率卻很差。問題在哪裡？',
      options: ['C 不能被 H 整除', '少除以 √d', '形狀不對，廣播把它補齊了', '形狀對，但每個頭拿到的數字來自不同的字，混在一起了'],
      answer: 3, explanation: 'reshape 只是照順序重新分段。要先切成 (B, T, H, C/H)，再用 transpose 把頭換到前面，每個頭才會拿到每個字的同一段。',
    },
    {
      id: 'dl17-q-learned', prompt: '模型用可學習的位置編碼，最多 1,024 個位置。現在要讀 3,000 個字的文章，會發生什麼事？',
      options: ['第 1,024 個位置之後沒有編碼可以查，要先截短或切段', '照樣能讀，只是比較慢', '自動改用正弦編碼', '前 1,024 個字會被忘掉'],
      answer: 0, explanation: '那是一張 1,024 排的表，超出範圍就查不到。正弦和 RoPE 用算的，沒有這個限制，但模型在沒練過的長度表現仍可能變差。',
    },
    {
      id: 'dl17-q-rope', prompt: '用 RoPE 時，位置 10 的 query 對位置 7 的 key，分數是 1.8。同樣兩個字移到位置 210 和 207，其他都不變。分數是多少？',
      options: ['變大，因為轉得更多', '變成 0', '還是 1.8', '要看句子多長'],
      answer: 2, explanation: '兩邊多轉了一樣的角度，夾角不變，內積就不變。RoPE 的分數只看相隔幾個字。',
    },
    {
      id: 'dl17-q-causal', prompt: '訓練「看前面猜下一個字」的模型，忘了放 causal mask。訓練時幾乎全對，真正使用時卻亂寫。為什麼？',
      options: ['學習率太大', '訓練時它直接看到後面的答案，使用時後面還沒有字', '位置編碼沒有加', '補的位置太多'],
      answer: 1, explanation: '每個位置要猜的就是下一個字。看得到後面，抄就好了，不用學。這是一種資料洩漏。',
    },
    {
      id: 'dl17-q-softmax', prompt: '有人把 padding mask 放在 softmax 之後：先算完權重，再把補的位置改成 0。有什麼問題？',
      options: ['沒有問題，結果一樣', '會得到 nan', '補的位置仍然有權重', '剩下的權重加起來小於 1，輸出會跟著補了幾個字而變小'],
      answer: 3, explanation: '補的位置已經分走了一部分。在 softmax 之前換成 −∞，剩下的才會重新分配成 1。',
    },
    {
      id: 'dl17-q-true', prompt: '你把 `nn.MultiheadAttention` 用的 causal mask（右上半邊是 True）直接交給 `F.scaled_dot_product_attention`。會怎樣？',
      options: ['每個位置只看得到後面，最後一個位置整列都被遮住', '結果一樣', '會報錯，說形狀不對', '遮罩被忽略'],
      answer: 0, explanation: '後者的 True 是「可以看」。意思反過來，就變成只看後面；最後一個位置後面沒有字，這個函式把它的權重全部當成 0，輸出也是 0。沒有 nan，也沒有錯誤訊息，所以很難發現。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'self-attention', id: 'dl17-x-heads', title: '兩個頭，兩個問題', views: ['heads', 'one'],
        description: '每個向量的前兩個數字留給位置，後兩個是「是動物」和「是動作」，都是手寫的。先看不加位置的樣子，再加上。',
        sentences: [REPORT], heads: [{ label: '看前一個字', ...BEFORE }, { label: '找動物', ...ANIMALS }], masks: ['none'], out: OUT, positions: true,
      },
      {
        type: 'self-attention', id: 'dl17-x-order', title: '狗追貓，貓追狗', views: ['positions', 'one'],
        description: '先看編碼長什麼樣子。再到「算一個位置」，從「追」看出去，換一句，比較加位置前後的輸出。',
        sentences: [{ label: '狗追貓', tokens: [DOG, CHASE, CAT] }, { label: '貓追狗', tokens: [CAT, CHASE, DOG] }], heads: [{ label: '直接用向量' }], masks: ['none'], positions: true,
      },
      {
        type: 'self-attention', id: 'dl17-x-masks', title: '遮住不該看的', views: ['map', 'one'],
        description: '第二句只有三個字，後面補了兩個。換遮罩，看每一列的權重怎麼重新分配。',
        sentences: [{ label: '白貓不見了', tokens: [{ label: '白貓', vector: [2, 0, 0, 0] }, { label: '不見', vector: [0, 2, 0, 0] }, { label: '了', vector: [0, 0, 1, 0] }, PAD, PAD], real: 3 }, { label: '黑狗在公園追松鼠', tokens: [{ label: '黑狗', vector: [2, 0, 0, 0] }, { label: '在', vector: [0, 0, 1, 0] }, { label: '公園', vector: [0, 0, 1, 1] }, { label: '追', vector: [0, 2, 0, 0] }, { label: '松鼠', vector: [2, 0, 0, 0] }] }],
        heads: [{ label: '直接用向量' }], masks: ['none', 'padding', 'causal'],
      },
    ],
    exercises: [
      {
        id: 'dl17-m-count', kind: 'table', title: '練習一：數一數',
        statement: '多頭注意力的寬度是 768，12 個頭，四個權重矩陣都有偏差。一句話有 200 個字。',
        blanks: [
          { id: 'each', label: '每個頭的 query 有幾個數字', query: heads(768, 12, 200, 'head-width'), answer: 64 },
          { id: 'scores', label: '所有的頭加起來，要算幾個分數', query: heads(768, 12, 200, 'scores'), answer: 480_000 },
          { id: 'parameters', label: '全部有幾個參數', query: heads(768, 12, 200, 'parameters'), answer: 2_362_368 },
        ],
        hints: ['768 ÷ 12。', '每個頭都有一張 200 × 200 的表。', '一個矩陣是 768 × 768，再加 768 個偏差，一共四個。'],
        explanation: '每個頭 768 ÷ 12 ＝ 64 個數字。分數是 12 × 200 × 200 ＝ 480,000 個。參數是 4 ×（768 × 768 ＋ 768）＝ 2,362,368 個，和有幾個頭、句子多長都無關。',
        mistakes: [
          { answer: { each: '768', scores: '480000', parameters: '28348416' }, why: '以為每個頭都有完整的 768 個數字，參數也就多算了 12 倍。多頭是把寬度切開，不是複製。' },
          { answer: { each: '64', scores: '40000', parameters: '2359296' }, why: '分數忘了乘 12 個頭，參數漏了偏差。' },
        ],
      },
      {
        id: 'dl17-m-sine', kind: 'table', title: '練習二：手算位置編碼',
        statement: '寬度是 4 的正弦位置編碼。第一組的角度是 p，第二組的角度是 p ÷ 100。位置從 0 開始，用計算機算，角度的單位是弧度，填到小數第三位。',
        blanks: [
          { id: 'zero', label: '位置 0 的第 2 個數', query: place(0, 2), answer: 1, tolerance: 0.0005 },
          { id: 'sin', label: '位置 2 的第 1 個數', query: place(2, 1), answer: 0.909, tolerance: 0.001 },
          { id: 'cos', label: '位置 2 的第 2 個數', query: place(2, 2), answer: -0.416, tolerance: 0.001 },
          { id: 'slow', label: '位置 2 的第 3 個數', query: place(2, 3), answer: 0.02, tolerance: 0.0005 },
        ],
        hints: ['每一組先 sin 再 cos。', '計算機要切到弧度（RAD）。', '第 3 個數是 sin(2 ÷ 100)。'],
        explanation: 'cos(0) ＝ 1。位置 2 的第一組是 sin(2) ＝ 0.909、cos(2) ＝ −0.416。第二組慢 100 倍，sin(0.02) ＝ 0.020，和位置 0 的 0 只差一點點。',
        mistakes: [
          { answer: { zero: '1', sin: '0.035', cos: '0.999', slow: '0' }, why: '計算機用的是角度，不是弧度。' },
          { answer: { zero: '0.54', sin: '0.141', cos: '-0.99', slow: '0.03' }, why: '位置從 1 開始數了。第一個字是位置 0。' },
        ],
      },
      {
        id: 'dl17-m-which', kind: 'classify', title: '練習三：該用哪一種遮罩？',
        statement: '下面的情況，最需要的是哪一種？',
        categories: ['padding mask', 'causal mask', '不用遮罩'],
        items: [
          { id: 'dl17-c-next', text: '訓練模型看前面的字，猜下一個字', answer: 1, why: '不遮住後面，答案就直接露出來了。' },
          { id: 'dl17-c-batch', text: '一批長短不一的簡訊，判斷每則是不是求救', answer: 0, why: '整句都讀得到沒關係，只有補的位置不能看。' },
          { id: 'dl17-c-one', text: '一次只讀一則簡訊，判斷是不是求救', answer: 2, why: '沒有補的位置，也沒有要猜的下一個字。' },
          { id: 'dl17-c-patch', text: '每張圖都切成 196 塊，判斷是狗還是貓', answer: 2, why: '每張圖的塊數一樣，不用補。' },
          { id: 'dl17-c-image', text: '每則簡訊都剛好 20 個字，練習接著往下寫', answer: 1, why: '長度相同就不用補，但仍然不能偷看後面。' },
        ],
        hints: ['先問：有沒有補的位置？再問：要猜的東西會不會被看到？'],
        explanation: 'padding mask 擋的是沒有意義的位置，causal mask 擋的是還不該知道的答案。長短不一又要往下寫時，兩種要一起用。',
        mistakes: [
          { answer: { 'dl17-c-next': '1', 'dl17-c-batch': '1', 'dl17-c-one': '1', 'dl17-c-patch': '2', 'dl17-c-image': '1' }, why: '判斷整句的意思時，後面的字可以看，也應該看。causal mask 只用在要往下猜的任務。' },
        ],
      },
    ],
  },
};
