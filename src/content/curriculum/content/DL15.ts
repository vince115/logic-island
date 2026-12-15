import type { LessonContent } from '../schema';
import type { CellSpec } from '@/lib/ml/recurrent';

const code = String.raw;

/**
 * DL15 循環神經網路：RNN、LSTM 與 GRU (python-code in the deep environment, and ml-explorer: the recurrent explorer; DE6,
 * docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.1). The radio of a cable car's control room: which message was the
 * last instruction? The days are drawn by the program, and the lesson says so. tests/dl15-facts.test.ts holds the prose
 * to the page's engine, the dl-python job runs the programs.
 */
const OPEN = { x: 0, h: 0, b: 4 }, HALF = { x: 0, h: 0, b: 0 };
const RNN: CellSpec = { kind: 'rnn', state: { x: 2, h: 0.8, b: 0 } };
const LSTM: CellSpec = { kind: 'lstm', forget: OPEN, input: { x: 8, h: 0, b: -4 }, candidate: { x: 2, h: 0, b: 0 }, output: OPEN };
const GRU: CellSpec = { kind: 'gru', update: { x: -8, h: 0, b: 4 }, reset: HALF, candidate: { x: 2, h: 1, b: 0 } };
const QUIET = { label: '一則指令，之後安靜', inputs: [1, 0, 0, 0, 0, 0, 0, 0] }, NOISY = { label: '一則指令，之後有雜音', inputs: [1, 0.2, -0.1, 0.3, 0, -0.2, 0.1, 0] };
/** The exercises' cells, for a calculator: an RNN that halves its state, and gates that are all half open. */
const HALVES: CellSpec = { kind: 'rnn', state: { x: 1, h: 0.5, b: 0 } }, HALF_LSTM: CellSpec = { kind: 'lstm', forget: HALF, input: HALF, candidate: { x: 1, h: 0, b: 0 }, output: HALF }, HALF_GRU: CellSpec = { kind: 'gru', update: HALF, reset: HALF, candidate: { x: 1, h: 0, b: 0 } };
const step = (cell: CellSpec, inputs: number[], n: number, what: 'state' | 'memory' | 'forget') => ({ of: 'recurrent-step' as const, cell, inputs, step: n, what });

export const DL15: LessonContent = {
  lessonId: 'DL15',
  motivation: '纜車控制室的無線電整天響個不停。大部分是閒聊和回報，偶爾有一則是真正的指令：「中途站停」或「中途站不停」。傍晚換班的人只想知道一件事：最後一則指令是哪一個？要回答，得從早聽到晚，記住有用的那一則，忘掉被新指令取代的舊指令，還不能被閒聊蓋過去。前面學過的網路一次看完一份固定大小的資料，沒有「記住」這回事。這一課讓網路一則一則讀，自己帶著一份筆記往下走。',
  sections: [
    {
      id: 'dl15-why', title: '先後順序也是資料',
      blocks: [
        { type: 'p', text: '文字、聲音、氣溫紀錄、無線電，都是一個接一個來的，這種資料叫做序列。把它攤平，交給 DL09 的全連接網路，會碰到兩個麻煩：今天 30 則、明天 50 則，輸入的數目不固定；而且第 3 則學到的事，用不到第 4 則上，因為每個位置有自己的權重。' },
        { type: 'p', text: 'DL13 用同一個卷積核走遍整張圖，解決了位置的問題。序列也可以照做：同一組權重，用在每一步。不過還缺一樣東西。只看得到眼前這一則，就不知道前面說過什麼，所以每一步還要收到上一步留下來的筆記。' },
      ],
    },
    {
      id: 'dl15-state', title: '隱藏狀態：帶著走的筆記',
      blocks: [
        { type: 'p', text: '循環神經網路（RNN）的筆記叫做隱藏狀態，是一小排數字，寫成 h。每讀一步，就用這一步的輸入 x 和舊的 h，算出新的 h：h′ ＝ tanh(W x ＋ U h ＋ b)。W 管輸入，U 管舊的筆記，b 是偏差。讀到第幾步，用的都是同一組 W、U、b。' },
        { type: 'p', text: '把每一步畫成一格，由左排到右，h 從一格傳到下一格，看起來就像一個很深的網路。這叫做沿時間展開。展開只是畫法，權重還是只有一份。' },
        { type: 'example', id: 'dl15-x-state' },
        { type: 'p', text: '探索器裡的筆記只有一個數字：h′ ＝ tanh(2 × x ＋ 0.8 × h)。第 1 步聽到指令，狀態跳到 0.96。之後什麼都沒有，狀態自己越來越小：0.65、0.48、0.36……到第 8 步只剩 0.14。換成「之後有雜音」，第 6 步只有 0.02，已經看不出開頭有沒有指令了。' },
        { type: 'example', id: 'dl15-e-rnn' },
        { type: 'p', text: '`nn.RNN` 給兩個結果：每一步的狀態，和最後一步的狀態。參數有 21 個，不管讀 6 步還是 50 步都一樣。把前兩步對調，最後的狀態就不同，所以它真的看得到順序。' },
      ],
    },
    {
      id: 'dl15-bptt', title: '沿著時間反向傳播',
      blocks: [
        { type: 'p', text: '訓練的方法沒有新東西：把網路沿時間展開，照 DL05 的反向傳播，從最後一步一路算回第一步，叫做沿時間反向傳播（BPTT）。同一組權重在每一步都用過，所以每一步算出來的梯度要加起來。' },
        { type: 'p', text: '麻煩在距離。梯度每往前一步，就要乘一次 (1 − h²) × u。前面是 tanh 的斜率，最多是 1；後面是 U，這裡是 0.8。連乘 40 次會剩多少？' },
        { type: 'example', id: 'dl15-x-fade' },
        { type: 'p', text: '40 步時，最後一步的輸入對結果的影響是 2，第 1 步的只有 7.34 × 10⁻⁶。每往前一步大約乘 0.8，第 1 步還多打了一次折，因為那時的狀態已經接近 1，tanh 在那裡幾乎是平的。這和 DL07、DL14 看到的梯度消失是同一件事，只是這裡的「層」是時間。' },
        { type: 'example', id: 'dl15-e-fade' },
        { type: 'p', text: '影響這麼小，網路就學不到「開頭那一則很重要」：調整權重時，遠處的例子幾乎沒有發言權。同一張表裡的 LSTM，40 步之後還有 0.108。差別在哪裡，下一節說。' },
        { type: 'callout', tone: 'note', title: '也可能反過來，越乘越大', text: 'U 比較大時，連乘的結果會爆炸，一次更新就把權重推到很遠的地方。常見的做法是梯度裁剪：算出全部梯度合起來的長度，超過上限就等比例縮小，方向不變。PyTorch 寫成 `nn.utils.clip_grad_norm_(model.parameters(), 1.0)`，放在 `backward()` 和 `step()` 中間。它治得了爆炸，治不了消失。' },
      ],
    },
    {
      id: 'dl15-gates', title: 'LSTM 與 GRU：讓網路決定記什麼、忘什麼',
      blocks: [
        { type: 'p', text: '普通的 RNN 每一步都把整份筆記重寫一次。LSTM 換一個做法：另外準備一條記憶 c，平常原封不動往下傳，要改的時候才改。改多少由「門」決定。門是 0 到 1 之間的數字，由 sigmoid 算出來，0 是全關，1 是全開。' },
        { type: 'table', head: ['部分', '怎麼算', '回答的問題'], rows: [
          ['遺忘門 f', 'sigmoid(W x ＋ U h ＋ b)', '舊的記憶留多少？'], ['輸入門 i', 'sigmoid(W x ＋ U h ＋ b)', '新的內容寫多少？'], ['候選值 g', 'tanh(W x ＋ U h ＋ b)', '新的內容是什麼？'], ['記憶 c′', 'f × c ＋ i × g', '留下的加上寫入的'], ['輸出門 o', 'sigmoid(W x ＋ U h ＋ b)', '這一步要說出多少？'], ['狀態 h′', 'o × tanh(c′)', '交給下一步和下一層'],
        ] },
        { type: 'p', text: '四個 W x ＋ U h ＋ b 各有自己的權重，所以參數是同樣大小的 RNN 的 4 倍。重點是 c′ ＝ f × c ＋ i × g：遺忘門接近 1 的時候，記憶每走一步只乘一個接近 1 的數字，梯度沿著這條路回來，也就幾乎不打折。' },
        { type: 'p', text: 'GRU 簡單一點：沒有另外的記憶，只有兩個門。更新門 z 決定舊的狀態留多少，重設門 r 決定算候選值時看多少舊的狀態。h′ ＝ z × h ＋ (1 − z) × n，留多少和寫多少加起來剛好是 1。參數是 RNN 的 3 倍。' },
        { type: 'example', id: 'dl15-x-gates' },
        { type: 'p', text: '探索器的權重是手寫的，讓門做該做的事。LSTM 聽到指令時，輸入門是 0.98，把內容寫進記憶；安靜時只有 0.02，幾乎不寫。遺忘門一直是 0.98，所以第 8 步的狀態還有 0.67。GRU 的更新門在聽到指令時是 0.02，等於換掉舊的；安靜時是 0.98，等於留著，第 8 步還有 0.89。再換成「之後有雜音」，兩個都不太受影響。' },
        { type: 'example', id: 'dl15-e-gates' },
        { type: 'callout', tone: 'warning', title: 'GRU 的更新門，有兩種相反的寫法', text: 'PyTorch 的 z 乘的是舊的狀態，z 接近 1 代表「留著」。不少教科書和論文寫成 (1 − z) × h ＋ z × n，z 接近 1 代表「換掉」。兩種都對，只是名稱相反，不能混用：上面的程式反過來寫，結果就不一樣。重設門乘在哪裡也有兩種版本，PyTorch 是先算完 U h ＋ b 再乘。' },
      ],
    },
    {
      id: 'dl15-train', title: '用 LSTM 記住最後一則指令',
      blocks: [
        { type: 'p', text: '先看清楚形狀。設了 `batch_first=True`，輸入是（序列的個數, 步數, 每步幾個數字），輸出的第一個結果是每一步的狀態，第二個是最後的 h 與 c：' },
        { type: 'example', id: 'dl15-e-shapes' },
        { type: 'p', text: '忘了 `batch_first` 不會報錯，只是把序列的個數當成步數，安靜地算出沒有意義的結果。看一眼最後的 h，形狀應該是（1, 序列的個數, 狀態的大小）。' },
        { type: 'p', text: '現在回到控制室。一天有 30 則無線電，每一則用兩個數字表示：內容是 1 或 −1，記號是 1 才是指令。大約每十則有一則是指令，答案是最後一則指令的內容。閒聊的內容也是 1 或 −1，所以光看大小分不出來：' },
        { type: 'example', id: 'dl15-e-train' },
        { type: 'p', text: '同樣練 150 批，GRU 和 LSTM 在沒看過的日子對了九成五以上，普通的 RNN 沒有，它的成績和亂猜差不了多少。這個任務需要「有記號才寫入，沒有記號就留著」，正好是門在做的事。隱藏狀態裡裝的，就是目前為止最後一則指令。' },
        { type: 'callout', tone: 'note', title: '不要記成「RNN 學不會，LSTM 才學得會」', text: '同一個任務多練幾倍，普通的 RNN 也可能學會，要看起點的運氣。換成另一個任務，只要記住開頭那一則，LSTM 用預設的起點反而練不起來：遺忘門一開始只開一半，記憶每走一步就少一半。把遺忘門的偏差調高，讓它先傾向記住，就學會了。有門比較容易學到長距離的關係，不是保證。' },
      ],
    },
    {
      id: 'dl15-seq2seq', title: '序列進、序列出：編碼器與解碼器',
      blocks: [
        { type: 'p', text: '翻譯、摘要、把語音變成文字，輸入和輸出都是序列，長度還不一樣。做法是用兩個循環網路。編碼器把輸入從頭讀到尾，只留下最後的狀態；解碼器拿這份筆記當起點，一次寫一個字，寫好的字再當作下一步的輸入。這叫做序列到序列，簡稱 seq2seq。' },
        { type: 'p', text: '例子是把一串數字倒過來寫。`nn.Embedding` 把每個數字換成 12 個可以學的數字，6 這個編號留給「開始寫」：' },
        { type: 'example', id: 'dl15-e-seq2seq' },
        { type: 'p', text: '訓練時，解碼器每一步的上一個字用正確答案，這叫 teacher forcing，學得比較快。真正使用時沒有正確答案，只能用自己剛寫的字，所以 `write` 另外寫了一個迴圈。一個字寫錯，後面可能跟著錯。' },
        { type: 'p', text: '4 個數字時，八成以上整串都對。長度加倍，練習一樣多，就不到八成了。不管輸入多長，編碼器交出來的都是同樣 48 個數字：越長的句子，要擠進同一張便條。多練、把狀態加大都有幫助，可是便條的大小總是固定的。DL16 換一個想法：寫每一個字的時候，回頭看整個輸入。' },
      ],
    },
  ],
  examples: [
    { id: 'dl15-e-rnn', title: '用迴圈寫，再和 nn.RNN 比較', description: '自己一步一步算狀態，和 `nn.RNN` 比對；換成 50 步再讀一次；最後把前兩步對調。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
rnn = nn.RNN(2, 3, batch_first=True)              # 每步 2 個數字，狀態 3 個數字
W, U, b = rnn.weight_ih_l0, rnn.weight_hh_l0, rnn.bias_ih_l0 + rnn.bias_hh_l0

def read(x):
    """一步一步讀完一個序列，回傳每一步的狀態。"""
    h, states = torch.zeros(3), []
    for step in x:
        h = torch.tanh(W @ step + U @ h + b)     # 同一組 W、U、b，用在每一步
        states.append(h)
    return torch.stack(states)

x = torch.rand(6, 2)                             # 6 步，每步 2 個數字
ours = read(x)
theirs, last = rnn(x[None])                      # 前面多一個維度：1 個序列
print("每一步的狀態:", tuple(theirs.shape))
print("最後的狀態:", tuple(last.shape))
print("和自己寫的一樣:", torch.allclose(ours, theirs[0], atol=1e-6))
print("last 就是最後一步:", torch.equal(last[0, 0], theirs[0, -1]))

print("參數:", sum(p.numel() for p in rnn.parameters()))
longer, _ = rnn(torch.rand(1, 50, 2))
print("換成 50 步也能讀:", tuple(longer.shape))

swapped = x[[1, 0, 2, 3, 4, 5]]                  # 前兩步對調
print("順序不同，最後的狀態一樣嗎:", torch.equal(read(swapped)[-1], ours[-1]))` }, output: '每一步的狀態: (1, 6, 3)\n最後的狀態: (1, 1, 3)\n和自己寫的一樣: True\nlast 就是最後一步: True\n參數: 21\n換成 50 步也能讀: (1, 50, 3)\n順序不同，最後的狀態一樣嗎: False' },
    { id: 'dl15-e-fade', title: '第一步還剩多少影響', description: '把探索器裡的權重放進 `nn.RNN` 和 `nn.LSTM`，用 `backward()` 求最後的狀態對第一個輸入的梯度。', code: { Python: code`import torch
from torch import nn

rnn = nn.RNN(1, 1, batch_first=True, dtype=torch.float64)
lstm = nn.LSTM(1, 1, batch_first=True, dtype=torch.float64)

# 權重換成探索器裡的數字，沒寫到的都是 0
for p in [*rnn.parameters(), *lstm.parameters()]:
    nn.init.zeros_(p)
with torch.no_grad():
    rnn.weight_ih_l0.copy_(torch.tensor([[2.0]]))
    rnn.weight_hh_l0.copy_(torch.tensor([[0.8]]))
    # 四列依序是：輸入門、遺忘門、候選值、輸出門
    lstm.weight_ih_l0.copy_(torch.tensor([[8.0], [0.0], [2.0], [0.0]]))
    lstm.bias_ih_l0.copy_(torch.tensor([-4.0, 4.0, 0.0, 4.0]))

def slope(layer, length):
    """第一步的輸入改變一點點，最後的狀態跟著改變幾倍？"""
    x = torch.zeros(1, length, 1, dtype=torch.float64)
    x[0, 0, 0] = 1
    x.requires_grad_()
    states, _ = layer(x)
    states[0, -1, 0].backward()
    return x.grad[0, 0, 0].item()

print("步數     RNN   LSTM")
for length in (5, 10, 20, 40):
    print(f"{length:3d} {slope(rnn, length):8.1e} {slope(lstm, length):6.3f}")` }, output: '步數     RNN   LSTM\n  5  2.1e-02  0.126\n 10  6.0e-03  0.128\n 20  6.4e-04  0.126\n 40  7.3e-06  0.108' },
    { id: 'dl15-e-gates', title: '照公式拼出 LSTM 和 GRU', description: '把權重切開，自己算每一個門，和 PyTorch 比對。GRU 的更新門故意反過來再試一次，最後數參數。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
x, h, c = torch.rand(2), torch.rand(3), torch.rand(3)    # 輸入 2 個數字，狀態 3 個數字

def parts(layer, count, x, h):
    """把權重切成 count 份，各算一次 W x ＋ b 與 U h ＋ b。"""
    from_x = layer.weight_ih_l0 @ x + layer.bias_ih_l0
    from_h = layer.weight_hh_l0 @ h + layer.bias_hh_l0
    return from_x.reshape(count, -1), from_h.reshape(count, -1)

lstm = nn.LSTM(2, 3)
a, b = parts(lstm, 4, x, h)
i, f, o = torch.sigmoid(a[0] + b[0]), torch.sigmoid(a[1] + b[1]), torch.sigmoid(a[3] + b[3])
g = torch.tanh(a[2] + b[2])
new_c = f * c + i * g
new_h = o * torch.tanh(new_c)
_, (their_h, their_c) = lstm(x[None], (h[None], c[None]))
print("LSTM 的記憶一樣:", torch.allclose(new_c, their_c[0], atol=1e-6))
print("LSTM 的狀態一樣:", torch.allclose(new_h, their_h[0], atol=1e-6))

gru = nn.GRU(2, 3)
a, b = parts(gru, 3, x, h)
r, z = torch.sigmoid(a[0] + b[0]), torch.sigmoid(a[1] + b[1])
n = torch.tanh(a[2] + r * b[2])
_, their_h = gru(x[None], h[None])
print("GRU，z 乘舊的狀態:", torch.allclose(z * h + (1 - z) * n, their_h[0], atol=1e-6))
print("GRU，z 乘候選值:", torch.allclose((1 - z) * h + z * n, their_h[0], atol=1e-6))

for name, layer in [("RNN", nn.RNN(2, 3)), ("GRU", gru), ("LSTM", lstm)]:
    print(name, sum(p.numel() for p in layer.parameters()), "個參數")` }, output: 'LSTM 的記憶一樣: True\nLSTM 的狀態一樣: True\nGRU，z 乘舊的狀態: True\nGRU，z 乘候選值: False\nRNN 21 個參數\nGRU 63 個參數\nLSTM 84 個參數' },
    { id: 'dl15-e-shapes', title: 'LSTM 的輸入和輸出', description: '印出三個輸出的形狀，再看忘了 `batch_first` 會發生什麼事。', code: { Python: code`import torch
from torch import nn

x = torch.zeros(4, 30, 2)                 # 4 個序列，每個 30 步，每步 2 個數字
lstm = nn.LSTM(2, 16, batch_first=True)
states, (h, c) = lstm(x)
print("每一步的狀態:", tuple(states.shape))
print("最後的狀態與記憶:", tuple(h.shape), tuple(c.shape))
print("取最後一步，接全連接:", tuple(nn.Linear(16, 2)(states[:, -1]).shape))

# 忘了 batch_first，4 就被當成步數，30 被當成序列的個數
wrong = nn.LSTM(2, 16)
states, (h, c) = wrong(x)
print("忘了 batch_first:", tuple(states.shape), tuple(h.shape))

try:
    lstm(torch.zeros(4, 30, 3))
except RuntimeError:
    print("每步變成 3 個數字: RuntimeError")` }, output: '每一步的狀態: (4, 30, 16)\n最後的狀態與記憶: (1, 4, 16) (1, 4, 16)\n取最後一步，接全連接: (4, 2)\n忘了 batch_first: (4, 30, 16) (1, 30, 16)\n每步變成 3 個數字: RuntimeError' },
    { id: 'dl15-e-train', title: '記住最後一則指令', description: '同一個任務、同樣的 150 批資料，訓練 RNN、GRU 與 LSTM。', code: { Python: code`import numpy as np
import torch
from torch import nn

STEPS = 30

def days(count, rng):
    """每則無線電兩個數字：內容是 1 或 -1；記號是 1 才是指令。答案是最後一則指令的內容。"""
    said = rng.choice([-1.0, 1.0], (count, STEPS))
    order = (rng.random((count, STEPS)) < 0.1).astype(float)
    order[:, 0] = 1                                          # 開工時一定有一則指令
    last = STEPS - 1 - order[:, ::-1].argmax(1)
    answer = said[np.arange(count), last] > 0
    return torch.tensor(np.stack([said, order], 2), dtype=torch.float32), torch.tensor(answer.astype(int))

class Keeper(nn.Module):
    def __init__(self, layer):
        super().__init__()
        self.layer = layer(2, 16, batch_first=True)
        self.out = nn.Linear(16, 2)

    def forward(self, x):
        states, _ = self.layer(x)
        return self.out(states[:, -1])                       # 只看最後一步的狀態

def train(layer):
    torch.manual_seed(0)
    rng = np.random.default_rng(0)
    model, loss_of = Keeper(layer), nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.02)
    for _ in range(150):
        x, y = days(64, rng)
        loss = loss_of(model(x), y)
        optimizer.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)    # 梯度太大就整個縮小
        optimizer.step()
    x, y = days(1000, rng)                                   # 沒看過的 1,000 天
    with torch.inference_mode():
        return (model(x).argmax(1) == y).float().mean().item()

right = {"RNN": train(nn.RNN), "GRU": train(nn.GRU), "LSTM": train(nn.LSTM)}
for name, share in right.items():
    print(name, "對九成五以上:", share > 0.95)` }, output: 'RNN 對九成五以上: False\nGRU 對九成五以上: True\nLSTM 對九成五以上: True' },
    { id: 'dl15-e-seq2seq', title: '把數字倒過來寫', description: '編碼器讀完一串數字，解碼器一個一個倒過來寫。先試 4 個數字，再試 8 個。', code: { Python: code`import numpy as np
import torch
from torch import nn

DIGITS, START = 6, 6                             # 數字是 0 到 5；6 代表「開始寫」

class Reverser(nn.Module):
    def __init__(self):
        super().__init__()
        self.embed = nn.Embedding(DIGITS + 1, 12)
        self.encoder = nn.GRU(12, 48, batch_first=True)
        self.decoder = nn.GRU(12, 48, batch_first=True)
        self.out = nn.Linear(48, DIGITS)

    def forward(self, x, y):
        _, summary = self.encoder(self.embed(x))             # 整個輸入只剩這 48 個數字
        start = torch.full((len(x), 1), START)
        before = torch.cat([start, y[:, :-1]], 1)            # 訓練時，上一個字給正確答案
        states, _ = self.decoder(self.embed(before), summary)
        return self.out(states)

    def write(self, x):
        _, state = self.encoder(self.embed(x))
        token, said = torch.full((len(x), 1), START), []
        for _ in range(x.shape[1]):
            states, state = self.decoder(self.embed(token), state)
            token = self.out(states).argmax(2)               # 使用時，上一個字是自己寫的
            said.append(token)
        return torch.cat(said, 1)

def share_right(length):
    torch.manual_seed(0)
    rng = np.random.default_rng(0)

    def numbers(count):
        x = rng.integers(0, DIGITS, (count, length))
        return torch.tensor(x), torch.tensor(x[:, ::-1].copy())

    model, loss_of = Reverser(), nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.01)
    for _ in range(500):
        x, y = numbers(64)
        loss = loss_of(model(x, y).reshape(-1, DIGITS), y.reshape(-1))
        optimizer.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
    x, y = numbers(500)
    with torch.inference_mode():
        return (model.write(x) == y).all(1).float().mean().item()   # 整串都對才算對

for length in (4, 8):
    share = share_right(length)
    print(length, "個數字，八成以上整串都對:", share > 0.8)` }, output: '4 個數字，八成以上整串都對: True\n8 個數字，八成以上整串都對: False' },
  ],
  exercises: [
    {
      id: 'dl15-x-rnn', title: '自己寫循環層',
      statement: '不用 `nn.RNN`，照 h′ ＝ tanh(W x ＋ U h ＋ b) 算出每一步的狀態。開始之前的狀態全是 0。',
      inputFormat: '四段，段落之間空一行：W、U、b（一行），最後是序列，每行是一步的輸入。',
      outputFormat: '每一步的狀態一行，數字印到小數第三位，用空白分隔。某一步的數字個數和 W 的欄數不同時，印 `step i has the wrong size` 並停止，i 從 1 開始。',
      constraints: ['狀態有幾個數字，由 W 的列數決定', '至少有一步'],
      samples: [
        { kind: 'normal', input: '1 0\n0 1\n\n0 0\n0 0\n\n0 0\n\n1 0.5\n-1 2\n', output: '0.762 0.462\n-0.762 0.964', note: 'U 全是 0，每一步只看自己的輸入' },
      ],
      tests: [
        { kind: 'normal', input: '1 -1\n0.5 0.5\n\n0.5 0\n0 0.5\n\n0 0.1\n\n1 0\n0 1\n1 1\n', output: '0.762 0.537\n-0.551 0.701\n-0.269 0.896', note: '三步，狀態會帶到下一步' },
        { kind: 'edge', input: '2\n\n0.8\n\n0\n\n1\n0\n0\n0\n', output: '0.964\n0.648\n0.476\n0.364', note: '探索器裡的 RNN：狀態慢慢消失' },
        { kind: 'edge', input: '1 1\n\n0\n\n0.5\n\n1 1\n1 1\n', output: '0.987\n0.987', note: '同樣的輸入、U 是 0，兩步的狀態相同' },
        { kind: 'error', input: '1 0\n\n0.5\n\n0\n\n1 2\n3\n4 5\n', output: '0.762\nstep 2 has the wrong size', note: '第 2 步少了一個數字，第 3 步不用算' },
      ],
      hints: [
        '狀態放在迴圈外面，每一步算完就蓋掉舊的。',
        '`W @ x` 是矩陣乘向量，結果的長度和 b 一樣。',
      ],
      solution: { Python: code`import sys
import torch

def table(text):
    return torch.tensor([[float(v) for v in line.split()] for line in text.strip().split("\n")])

W, U, b, steps = sys.stdin.read().split("\n\n")
W, U, b = table(W), table(U), table(b)[0]
h = torch.zeros(len(b))
for i, line in enumerate(steps.strip().split("\n"), start=1):
    x = torch.tensor([float(v) for v in line.split()])
    if len(x) != W.shape[1]:
        print(f"step {i} has the wrong size")
        break
    h = torch.tanh(W @ x + U @ h + b)
    print(" ".join(f"{v:.3f}" for v in h.tolist()))` },
      judge: 'none',
    },
    {
      id: 'dl15-x-lstm', title: '自己寫一個 LSTM 單元',
      statement: '狀態和記憶都只有一個數字。照課文的公式，算出每一步的記憶 c 與狀態 h。開始之前兩個都是 0。',
      inputFormat: '前四行依序是遺忘門、輸入門、候選值、輸出門，每行三個數字：乘輸入的、乘狀態的、偏差。第五行是輸入的序列。',
      outputFormat: '每一步一行，`c h`，印到小數第三位。沒有第五行時，印 `no steps`。',
      constraints: ['門用 sigmoid，候選值用 tanh', '四個部分都看同一個舊的狀態'],
      samples: [
        { kind: 'normal', input: '0 0 4\n8 0 -4\n2 0 0\n0 0 4\n1 0 0\n', output: '0.947 0.725\n0.930 0.717\n0.913 0.710', note: '探索器裡的 LSTM' },
      ],
      tests: [
        { kind: 'normal', input: '0 0 0\n0 0 0\n1 0 0\n0 0 0\n1 1 1 1\n', output: '0.381 0.182\n0.571 0.258\n0.666 0.291\n0.714 0.307', note: '每個門都開一半' },
        { kind: 'edge', input: '0 0 50\n0 0 50\n1 0 0\n0 0 50\n1 1 1\n', output: '0.762 0.642\n1.523 0.909\n2.285 0.979', note: '門全開，記憶一直累加，可以超過 1' },
        { kind: 'edge', input: '-8 0 4\n8 0 -4\n0 0 1\n0 0 4\n1 0 0 1\n', output: '0.748 0.622\n0.748 0.623\n0.748 0.623\n0.761 0.630', note: '輸入是 1 時忘掉舊的、寫入新的' },
        { kind: 'error', input: '0 0 4\n8 0 -4\n2 0 0\n0 0 4\n', output: 'no steps', note: '沒有輸入' },
      ],
      hints: [
        '先把三個門和候選值都算完，再更新 c 與 h。',
        'h ＝ o × tanh(c)，用的是新的 c。',
      ],
      solution: { Python: code`import sys
import torch

lines = [[float(v) for v in line.split()] for line in sys.stdin.read().split("\n") if line.strip()]
forget, take, new, show = torch.tensor(lines[:4])
h = c = torch.tensor(0.0)
if len(lines) < 5:
    print("no steps")
else:
    for x in lines[4]:
        now = torch.stack([torch.tensor(x), h, torch.tensor(1.0)])    # 最後的 1 給偏差用
        f, i, o = (torch.sigmoid(gate @ now) for gate in (forget, take, show))
        c = f * c + i * torch.tanh(new @ now)
        h = o * torch.tanh(c)
        print(f"{c.item():.3f} {h.item():.3f}")` },
      judge: 'none',
    },
    {
      id: 'dl15-x-bptt', title: '沿著時間往回算',
      statement: '一個數字的 RNN：h′ ＝ tanh(w·x ＋ u·h ＋ b)。算出最後的狀態對每一步輸入的梯度。',
      inputFormat: '第一行是 w、u、b。第二行是輸入的序列。',
      outputFormat: '一行，每一步一個數字，印到小數第四位，用空白分隔。沒有輸入時，印 `no steps`。',
      constraints: ['開始之前的狀態是 0', '可以用 `backward()` 核對，答案要自己乘出來'],
      samples: [
        { kind: 'normal', input: '2 0.8 0\n1 0 0 0 0\n', output: '0.0207 0.3670 0.7901 1.2774 1.8399', note: '探索器裡的 RNN，5 步' },
      ],
      tests: [
        { kind: 'normal', input: '1 0.5 0\n0 0 0 0\n', output: '0.1250 0.2500 0.5000 1.0000', note: '狀態都是 0，每往前一步剛好乘 0.5' },
        { kind: 'edge', input: '1 1.5 0\n0 0 0 0\n', output: '3.3750 2.2500 1.5000 1.0000', note: 'u 大於 1，梯度越往前越大' },
        { kind: 'edge', input: '3 0.9 0.2\n0.5\n', output: '0.3750', note: '只有一步' },
        { kind: 'error', input: '2 0.8 0\n\n', output: 'no steps', note: '沒有輸入' },
      ],
      hints: [
        '先往前算一次，把每一步的狀態留下來。',
        'tanh 的斜率是 1 − h²，用的是那一步算出來的狀態。',
        '從最後一步往回走：乘 (1 − h²)，這時乘 w 就是這一步輸入的梯度；再乘 u，就到了前一步。',
      ],
      solution: { Python: code`import sys
import torch

lines = sys.stdin.read().split("\n")
w, u, b = (float(v) for v in lines[0].split())
xs = [float(v) for v in lines[1].split()]
if not xs:
    print("no steps")
else:
    states, h = [], torch.tensor(0.0, dtype=torch.float64)
    for x in xs:
        h = torch.tanh(w * x + u * h + b)
        states.append(h)
    slopes, slope = [], 1.0
    for h in reversed(states):
        slope = slope * (1 - h.item() ** 2)        # 穿過這一步的 tanh
        slopes.append(slope * w)                   # 這一步的輸入
        slope = slope * u                          # 再往前一步
    print(" ".join(f"{v:.4f}" for v in reversed(slopes)))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl15-q-share', prompt: '一層 `nn.RNN(2, 3)` 原本讀 6 步的序列，現在改讀 600 步。它的參數會怎麼變？',
      options: ['變成 100 倍', '不變，每一步用的是同一組權重', '變成 10 倍', '要看有沒有設 `batch_first`'],
      answer: 1, explanation: '沿時間展開之後看起來有 600 格，權重還是只有一份。變多的是計算量，和訓練時要留下來的中間結果。',
    },
    {
      id: 'dl15-q-vanish', prompt: '用普通的 RNN 讀很長的評論，發現模型幾乎只看最後幾個字。最可能的原因是？',
      options: ['權重在每一步都不一樣', '開頭的字沒有傳進網路', 'tanh 把開頭的字變成 0', '梯度往回走時每一步都乘一個小於 1 的數字，開頭的字幾乎影響不了權重'],
      answer: 3, explanation: '開頭的字確實進了網路，只是它的影響和梯度都一路變小。可以換成 LSTM 或 GRU，或用 DL16 的注意力直接看開頭。',
    },
    {
      id: 'dl15-q-clip', prompt: '訓練 RNN 時，loss 平常慢慢下降，偶爾突然跳到很大，有時變成 `nan`。先試哪一個？',
      options: ['用 `clip_grad_norm_` 限制梯度的長度', '把序列加長', '把遺忘門關掉', '訓練時不要打亂資料的順序'],
      answer: 0, explanation: '這是梯度爆炸的樣子：連乘的數字大於 1，偶爾一次更新走得太遠。裁剪之後方向不變，只是不讓一步跨太大。把序列加長會乘更多次，更糟。',
    },
    {
      id: 'dl15-q-forget', prompt: 'LSTM 的某一步，遺忘門是 1，輸入門是 0。這一步之後會怎樣？',
      options: ['記憶變成 0', '記憶變成候選值', '記憶完全不變，狀態還是可能改變', '記憶和狀態都不變'],
      answer: 2, explanation: 'c′ ＝ 1 × c ＋ 0 × g ＝ c。狀態是 o × tanh(c′)，輸出門會隨輸入改變，所以說出來的多少可以不同。',
    },
    {
      id: 'dl15-q-gru', prompt: '你照一本書的公式 h′ ＝ (1 − z) × h ＋ z × n 寫 GRU，載入 PyTorch 訓練好的權重，結果完全不對。怎麼回事？',
      options: ['PyTorch 的 z 乘的是舊的狀態，意思和那本書相反', 'GRU 的權重不能自己讀', '書上的公式寫錯了', 'GRU 沒有更新門'],
      answer: 0, explanation: '兩種寫法都有人用，各自訓練都沒問題，混用就不對。搬權重或比對公式之前，先確認 z 接近 1 是「留著」還是「換掉」。',
    },
    {
      id: 'dl15-q-batch', prompt: '資料的形狀是 (32, 50, 8)：32 個序列，每個 50 步，每步 8 個數字。用 `nn.LSTM(8, 16)` 讀，沒有報錯，模型卻一直學不好。問題在哪裡？',
      options: ['狀態的大小必須和輸入一樣', 'LSTM 最多讀 32 步', '要先把資料攤平', '沒有設 `batch_first=True`，32 被當成步數，50 被當成序列的個數'],
      answer: 3, explanation: 'PyTorch 預設第一個維度是步數。兩種解讀的形狀都合法，所以不會報錯。印出最後的 h 就看得出來：應該是 (1, 32, 16)，它會是 (1, 50, 16)。',
    },
    {
      id: 'dl15-q-force', prompt: 'seq2seq 訓練時的 loss 很低，實際寫出來的句子卻常常前面對、後面亂。哪一個說明最合理？',
      options: ['編碼器沒有用到', '訓練時每一步的上一個字都是正確的，使用時卻是自己寫的，一錯就一路錯下去', '解碼器的步數比編碼器少', 'loss 低代表不會寫錯，一定是印錯了'],
      answer: 1, explanation: 'teacher forcing 讓訓練比較快，可是模型沒有練習過「上一個字是錯的」該怎麼辦。評估時要用真正使用的寫法，像 `write` 那樣讓它自己寫完。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'recurrent', id: 'dl15-x-state', title: '狀態怎麼往下傳', views: ['steps'],
        description: '選一步，看那一步的算式；換一個序列，看雜音怎麼影響狀態。',
        cells: [{ label: 'RNN', cell: RNN }], sequences: [QUIET, NOISY],
      },
      {
        type: 'recurrent', id: 'dl15-x-fade', title: '每一步還剩多少影響', views: ['fade'],
        description: '第 1 步是 1，之後都是 0。換序列的長度，比較三種單元的第一步。',
        cells: [{ label: 'RNN', cell: RNN }, { label: 'LSTM', cell: LSTM }, { label: 'GRU', cell: GRU }], sequences: [], fade: { first: 1, rest: 0, lengths: [40, 20, 10, 5] },
      },
      {
        type: 'recurrent', id: 'dl15-x-gates', title: '門開多少', views: ['steps'],
        description: '換成 LSTM 或 GRU，看每個門在哪一步打開。',
        cells: [{ label: 'LSTM', cell: LSTM }, { label: 'GRU', cell: GRU }], sequences: [QUIET, NOISY],
      },
    ],
    exercises: [
      {
        id: 'dl15-m-state', kind: 'table', title: '練習一：手算三步',
        statement: 'h′ ＝ tanh(x ＋ 0.5 × h)，開始時 h 是 0，輸入依序是 1、0、2。可以用計算機，答案寫到小數第二位就好。',
        blanks: [
          { id: 'one', label: '第 1 步的狀態', query: step(HALVES, [1, 0, 2], 1, 'state'), answer: 0.762, tolerance: 0.01 },
          { id: 'two', label: '第 2 步的狀態', query: step(HALVES, [1, 0, 2], 2, 'state'), answer: 0.363, tolerance: 0.01 },
          { id: 'three', label: '第 3 步的狀態', query: step(HALVES, [1, 0, 2], 3, 'state'), answer: 0.975, tolerance: 0.01 },
          { id: 'slope', label: '第 3 步的輸入改變一點點，第 3 步的狀態跟著改變幾倍', query: { of: 'recurrent-slope', cell: HALVES, inputs: [1, 0, 2], step: 3 }, answer: 0.05, tolerance: 0.01 },
        ],
        hints: ['第 2 步的輸入是 0，只剩舊的狀態：tanh(0.5 × 0.762)。', 'tanh 的斜率是 1 − h²，這裡輸入的權重是 1。'],
        explanation: 'tanh(1) ＝ 0.762。tanh(0.381) ＝ 0.363。tanh(2 ＋ 0.182) ＝ 0.975。斜率是 1 − 0.975² ＝ 0.05：狀態已經接近 1，再大的輸入也推不動多少。',
        mistakes: [
          { answer: { one: '0.762', two: '0', three: '0.964', slope: '0.071' }, why: '每一步都從 0 開始算了。第 2 步的輸入雖然是 0，舊的狀態還在，要乘 0.5 帶進來。' },
          { answer: { one: '1', two: '0.5', three: '2.25', slope: '1' }, why: '少了 tanh。加起來之後要再過一次 tanh，狀態才會留在 −1 和 1 之間。' },
        ],
      },
      {
        id: 'dl15-m-gates', kind: 'table', title: '練習二：門都開一半',
        statement: '所有的門都是 sigmoid(0)，候選值是 tanh(x)，開始時記憶與狀態都是 0，輸入是 1、0。已知 tanh(1) ＝ 0.762，tanh(0.381) ＝ 0.363。',
        blanks: [
          { id: 'gate', label: '每個門的值', query: step(HALF_LSTM, [1, 0], 1, 'forget'), answer: 0.5, tolerance: 0.001 },
          { id: 'memory', label: 'LSTM 第 1 步的記憶', query: step(HALF_LSTM, [1, 0], 1, 'memory'), answer: 0.381, tolerance: 0.005 },
          { id: 'state', label: 'LSTM 第 1 步的狀態', query: step(HALF_LSTM, [1, 0], 1, 'state'), answer: 0.182, tolerance: 0.005 },
          { id: 'later', label: 'LSTM 第 2 步的記憶', query: step(HALF_LSTM, [1, 0], 2, 'memory'), answer: 0.19, tolerance: 0.005 },
          { id: 'gru', label: 'GRU 第 1 步的狀態', query: step(HALF_GRU, [1, 0], 1, 'state'), answer: 0.381, tolerance: 0.005 },
        ],
        hints: ['記憶 ＝ 遺忘門 × 舊的記憶 ＋ 輸入門 × 候選值。', '狀態 ＝ 輸出門 × tanh(記憶)。', 'GRU 沒有輸出門：狀態 ＝ 更新門 × 舊的狀態 ＋ (1 − 更新門) × 候選值。'],
        explanation: 'sigmoid(0) ＝ 0.5。記憶是 0.5 × 0 ＋ 0.5 × 0.762 ＝ 0.381，狀態是 0.5 × tanh(0.381) ＝ 0.182。第 2 步的候選值是 tanh(0) ＝ 0，記憶剩 0.5 × 0.381 ＝ 0.19。GRU 的狀態是 0.5 × 0 ＋ 0.5 × 0.762 ＝ 0.381。',
        mistakes: [
          { answer: { gate: '0.5', memory: '0.381', state: '0.381', later: '0.19', gru: '0.381' }, why: 'LSTM 的狀態和記憶不同：記憶要先過 tanh，再乘輸出門。GRU 才沒有這一步。' },
          { answer: { gate: '0', memory: '0', state: '0', later: '0', gru: '0.762' }, why: 'sigmoid(0) 是 0.5，不是 0。門剛好開一半。' },
        ],
      },
      {
        id: 'dl15-m-who', kind: 'classify', title: '練習三：說的是誰？',
        statement: '下面的敘述最符合哪一種單元？以 PyTorch 的寫法為準。',
        categories: ['普通的 RNN', 'LSTM', 'GRU'],
        items: [
          { id: 'dl15-c-two', text: '除了狀態，還有另一條記憶往下傳', answer: 1, why: 'LSTM 有 h 和 c，`nn.LSTM` 也回傳兩個。' },
          { id: 'dl15-c-sum', text: '舊的留多少、新的寫多少，加起來一定是 1', answer: 2, why: 'z 和 1 − z。LSTM 的遺忘門和輸入門是分開的，加起來可以不是 1。' },
          { id: 'dl15-c-all', text: '每一步都把整份筆記重新算過，沒有門', answer: 0, why: 'h′ ＝ tanh(W x ＋ U h ＋ b)，沒有辦法選擇「這一步不要動」。' },
          { id: 'dl15-c-four', text: '同樣大小的狀態，參數最多', answer: 1, why: '三個門加上候選值，一共四組權重。' },
          { id: 'dl15-c-hide', text: '可以記著一件事，這一步先不說出來', answer: 1, why: '輸出門關起來時，狀態接近 0，記憶還在。' },
        ],
        hints: ['先數有幾個門：0 個、2 個、3 個。'],
        explanation: 'RNN 沒有門，GRU 有更新門和重設門，LSTM 有遺忘門、輸入門、輸出門，外加一條獨立的記憶。',
        mistakes: [
          { answer: { 'dl15-c-two': '1', 'dl15-c-sum': '1', 'dl15-c-all': '0', 'dl15-c-four': '1', 'dl15-c-hide': '1' }, why: 'LSTM 的遺忘門和輸入門各有自己的權重，可以同時接近 1，也可以同時接近 0。綁在一起的是 GRU。' },
        ],
      },
    ],
  },
};
