import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import { mulberry32 } from '@/lib/llm/prng';
import { gaussian, roundTo } from '@/lib/ml/strict';

const code = String.raw;

/**
 * DL06 從零實作多層感知器 (python-code + training explorer, science environment). DL05's four steps in NumPy, without a
 * deep-learning library: XOR first, then 300 made-up phone positions on two bent trails. The explorer trains in the page
 * (src/lib/ml/train.ts) on positions of its own, so its numbers differ from the programs'; tests/dl06-facts.test.ts
 * recomputes the explorer's, tests/python-science.test.ts runs the programs and compares NumPy's training with the page's.
 */
const lamp: MlDataset = {
  id: 'dl06-lamp', title: '兩個開關的樓梯燈', note: '每一列是一種開關的組合；',
  columns: [{ id: 'up', label: '樓上開關', type: 'number' }, { id: 'down', label: '樓下開關', type: 'number' }, { id: 'lamp', label: '燈', type: 'category', values: ['暗', '亮'] }],
  rows: [[0, 0, '暗'], [0, 1, '亮'], [1, 0, '亮'], [1, 1, '暗']],
};
/** Two bent trails side by side, every other row on the other one, and a phone that is 0.12 km off. */
const positions = (count: number, seed: number) => {
  const u = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => { const hill = i % 2, s = 2 * u() - 1; return [roundTo(s + hill + 0.12 * gaussian(u), 2), roundTo((hill ? s * s - 0.5 : 1 - s * s) + 0.12 * gaussian(u), 2), hill ? '山腰步道' : '海岸步道']; });
};
const trails: MlDataset = {
  id: 'dl06-trails', title: '120 筆手機定位', note: '每一列是一位健行者的位置，以及他實際走的步道；',
  columns: [{ id: 'east', label: '往東', type: 'number', unit: '公里', decimals: 2 }, { id: 'north', label: '往北', type: 'number', unit: '公里', decimals: 2 }, { id: 'trail', label: '步道', type: 'category', values: ['海岸步道', '山腰步道'] }],
  rows: positions(120, 4),
};

export const DL06: LessonContent = {
  lessonId: 'DL06',
  motivation: '山上有兩條彎彎的步道，海岸步道往上拱，山腰步道往下凹，兩條的頭尾互相扣在一起。有人在山裡打電話求助，救難隊只拿得到一個不太準的手機定位，要先猜他在哪一條步道上。用一條直線怎麼切都會切錯一些人。DL05 已經算得出每個權重的梯度，現在把它寫成程式。不用任何深度學習套件，只用 NumPy：四個步驟，大約三十行，就能訓練出一個會畫彎曲分界的網路。寫過一次，以後用 PyTorch 時，你會知道它在背後做了什麼。',
  sections: [
    {
      id: 'dl06-forward', title: '一整批資料，一次算完',
      blocks: [
        { type: 'p', text: '先用 DL01 的樓梯燈練習：兩個開關、四種組合，只有一個開關打開時燈才亮（XOR）。網路是一層輸入、一層隱藏層、一層輸出，這種一層一層全部相連的網路叫多層感知器（multilayer perceptron，MLP）。DL01 的前向傳播一次算一列，這裡把四列疊成矩陣 X，一列是一筆資料，用一次矩陣乘法全部算完。不寫迴圈、整批一起算，叫向量化，程式短，也快得多。寫程式最常錯的是形狀，所以先把每個矩陣的形狀列出來：' },
        { type: 'table', head: ['名稱', '形狀', '意思'], rows: [
          ['X', '(4, 2)', '4 列資料，每列 2 個輸入'], ['W1', '(2, 4)', '2 個輸入，連到 4 個隱藏神經元'], ['b1', '(1, 4)', '每個隱藏神經元一個偏差，廣播到每一列'], ['h', '(4, 4)', '4 列資料，各有 4 個隱藏輸出'], ['W2', '(4, 1)', '4 個隱藏神經元，連到 1 個輸出'], ['p', '(4, 1)', '每列一個機率'],
        ] },
        { type: 'p', text: '規則是：前一個矩陣的欄數，要等於後一個矩陣的列數。(4, 2) @ (2, 4) 得到 (4, 4)，中間的 2 對上了就消掉。批次有幾列都可以，W1 不用改。' },
        { type: 'example', id: 'dl06-e-forward' },
        { type: 'p', text: '還沒訓練，四個機率都在 0.5 附近亂猜，損失 0.7268，比丟銅板的 0.6931 還差一點。DL02 的交叉熵是對機率取對數，這裡改成直接從分數 z 計算：`np.logaddexp(0, z) - t * z`。兩者數學上相等，但分數很大時，機率會被四捨五入成 1，取 log(1 − p) 就變成負無限大；從分數算就不會。' },
        { type: 'callout', tone: 'note', title: 'W 的方向和 DL01 相反', text: 'DL01 一次算一筆，把輸入寫成直的，用 W x，W 的一列是一個神經元。這裡一列是一筆資料，用 X @ W，W 的一欄才是一個神經元，兩個 W 剛好轉了 90 度（轉置）。兩種寫法都常見，讀別人的程式時先看形狀。' },
      ],
    },
    {
      id: 'dl06-backward', title: '往回走，只要四行',
      blocks: [
        { type: 'p', text: 'DL05 的規則照抄成矩陣：輸出層的訊號是機率減答案；往回乘上 W2 的轉置，再逐格乘上 tanh 的斜率 1 − h²；每個權重的梯度，是傳進來的數字乘上訊號，對整批取平均。對照形狀，`h.T @ d2` 是 (4, 4) @ (4, 1)，得到 (4, 1)，和 W2 一樣大。梯度的形狀一定和權重相同，這是最快的檢查。' },
        { type: 'p', text: '形狀對了，數字還是可能錯，所以再做一次梯度檢查。下面的程式把 17 個參數一個一個往兩邊移 0.00001，量出差分，和 `backward` 的答案比：' },
        { type: 'example', id: 'dl06-e-backward' },
        { type: 'p', text: '四組都吻合到小數第八位以下。檢查通過，這個 `backward` 就可以放心用了。以後改了激活函數或加了一層，再檢查一次。' },
      ],
    },
    {
      id: 'dl06-xor', title: '四個步驟，放進迴圈',
      blocks: [
        { type: 'p', text: '前向、損失、反向、更新，重複 1,000 次，就是訓練。有兩個小地方容易寫錯：要先算完 `d1` 再更新 W2，因為 `d1` 要用舊的 W2；以及更新要用減的。' },
        { type: 'example', id: 'dl06-e-xor' },
        { type: 'p', text: '前 50 步幾乎沒有進步，接著損失很快掉下來，1,000 步後是 0.0049，四個機率都很接近答案。這個「先平後降」的樣子，就是 DL03 說的平緩地帶。' },
        { type: 'p', text: '下半段換 20 個種子重做。20 個網路不用一個一個訓練：每個權重前面多一個軸，一個種子一層，同一行程式一次更新全部。`X @ W1` 會自動對每一層做一次，`h.swapaxes(1, 2)` 則是每一層各自轉置，不能再用 `.T`，因為 `.T` 會把三個軸整個倒過來。結果和一個一個訓練完全相同，只是快很多。一個隱藏神經元從來沒有成功；兩個理論上就夠了（DL01 手調過），卻只有 12 次成功；四個以上幾乎每次都行。神經元多一點，起點比較不會全部落在不好的地方。所以實務上常用比「剛好夠」還大的網路。在頁面上換隱藏層與種子試試看：' },
        { type: 'example', id: 'dl06-x-lamp' },
        { type: 'table', head: ['隱藏層（種子 1，1,000 輪）', '平均損失', '四列裡對了'], rows: [['沒有隱藏層', '0.6931', '3'], ['2 個', '0.3498', '2'], ['4 個', '0.0038', '4']] },
        { type: 'p', text: '沒有隱藏層時，損失停在 0.6931，等於每列都說 50%；「對了 3 列」只是四個機率都貼著 0.5，剛好落在哪一邊，換一個種子就可能變成 1 列。看損失比看對幾列可靠。' },
      ],
    },
    {
      id: 'dl06-batch', title: '小批次：兩條步道',
      blocks: [
        { type: 'p', text: '回到救難隊的問題：300 筆定位，200 筆拿來訓練，100 筆留著測試。200 筆全部看過一遍，叫一輪（epoch）。每一輪先打亂順序，切成 10 批，一批 20 筆，每批更新一次。每批都是一次矩陣乘法，完全不用寫「對每一列」的迴圈。程式包成一個類別，`sizes` 填幾層都可以：' },
        { type: 'example', id: 'dl06-e-trails' },
        { type: 'p', text: '第 1 輪結束，測試資料就對了 85%；接著在 0.205 附近停了很久，像是學完了；到 100 輪才又開始降，200 輪時對了 99%。在 50 輪時看到曲線是平的就喊停，會錯過後面的進步。' },
        { type: 'p', text: '那一段平的時候，網路的決策邊界（兩種答案的分界）其實還是一條幾乎直的線。下面是另外 120 筆定位，按「開始訓練」，看底色的邊界什麼時候彎過來：' },
        { type: 'example', id: 'dl06-x-trails' },
        { type: 'table', head: ['設定（8 個隱藏神經元，200 輪）', '一共更新', '最後的平均損失', '120 列裡對了'], rows: [
          ['一批 20 列，學習率 0.5', '1,200 次', '0.0363', '120'], ['一批 120 列，學習率 0.5', '200 次', '0.2012', '110'], ['一批 20 列，學習率 0.1', '1,200 次', '0.2003', '110'], ['一批 1 列，學習率 2', '24,000 次', '0.9303，而且一直亂跳', '111'],
        ] },
        { type: 'p', text: '看過的資料一樣多，全部一起算的更新次數太少，還停在直線那一段；學習率 0.1 也一樣，只是走得慢。一批 1 列配上學習率 2，每一步都被單獨一筆資料拉走，最高跳到 7.63。批次、學習率、輪數要一起看，不能只調一個。' },
      ],
    },
    {
      id: 'dl06-curve', title: '看懂損失曲線',
      blocks: [
        { type: 'p', text: '訓練時最該看的就是損失曲線：橫軸是看過幾輪，縱軸是損失。把訓練與驗證的損失畫在一起，大部分的問題都看得出來：' },
        { type: 'table', head: ['曲線的樣子', '最可能的原因', '先試什麼'], rows: [
          ['一路往上，或變成 NaN', '學習率太大', '縮小十倍'], ['很平滑，但降得很慢', '學習率太小，或輪數不夠', '放大學習率，或多練幾輪'], ['平了一陣子，又往下掉', '經過平緩地帶', '不要急著停'], ['上上下下，整體沒有變低', '批次太小，配上太大的學習率', '縮小學習率，或加大批次'], ['訓練一直降，驗證開始升', '過擬合（ML06）', '提早停止、更多資料、DL12 的正規化'], ['從第一步就停在一個數字', '起點不好、梯度是 0，或資料有錯', '檢查初始化（DL07）與標籤'],
        ] },
        { type: 'p', text: '縱軸常用對數刻度，因為損失從 0.7 降到 0.07、再降到 0.007 是一樣大的進步，用一般刻度，後半段會貼在底部看不出來。頁面上的曲線用的就是對數刻度。' },
        { type: 'callout', tone: 'note', title: '在自己的電腦上畫圖', text: '本課的程式只印文字。在自己的電腦裝了 matplotlib 之後，把每一輪的損失存進串列，用 `plt.plot(losses)` 畫線，`plt.yscale("log")` 換成對數刻度，`plt.show()` 顯示。要比較訓練與驗證，就畫兩條線並加上圖例。' },
        { type: 'callout', tone: 'note', title: '這三十行和 PyTorch 的關係', text: 'PyTorch 做的是同樣的四件事，只是 `backward` 不用自己寫，還可以在 GPU 上跑。DL08 會把這個網路改寫一次。在那之前，下一課先處理一個一直被跳過的問題：一開始的權重為什麼要隨機，又該多大？' },
      ],
    },
  ],
  examples: [
    { id: 'dl06-e-forward', title: '四列資料，一次算完', description: 'XOR 的四列排成矩陣，走一次前向傳播，印出每個矩陣的形狀、四個機率與損失。', code: { Python: code`import numpy as np

X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
t = np.array([[0], [1], [1], [0]], dtype=float)  # the lamp

rng = np.random.default_rng(1)
W1 = rng.uniform(-1, 1, (2, 4))    # 2 inputs -> 4 neurons
b1 = np.zeros((1, 4))
W2 = rng.uniform(-1, 1, (4, 1))    # 4 neurons -> 1 answer
b2 = np.zeros((1, 1))

z1 = X @ W1 + b1                   # sums of the hidden layer
h = np.tanh(z1)
z2 = h @ W2 + b2                   # the score
p = 1 / (1 + np.exp(-z2))          # the probability
loss = (np.logaddexp(0, z2) - t * z2).mean()

for name, value in [("X", X), ("W1", W1), ("b1", b1), ("h", h),
                    ("W2", W2), ("p", p)]:
    print(f"{name:2} {value.shape}")
print("p =", p.ravel().round(3).tolist())
print(f"loss {loss:.4f}, a coin flip {np.log(2):.4f}")` }, output: 'X  (4, 2)\nW1 (2, 4)\nb1 (1, 4)\nh  (4, 4)\nW2 (4, 1)\np  (4, 1)\np = [0.5, 0.595, 0.283, 0.351]\nloss 0.7268, a coin flip 0.6931' },
    { id: 'dl06-e-backward', title: '往回走，再用差分檢查', description: '`forward`、`loss`、`backward` 三個函式，以及對每一個權重與偏差做的梯度檢查。', code: { Python: code`import numpy as np

X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
t = np.array([[0], [1], [1], [0]], dtype=float)
rng = np.random.default_rng(1)
net = {"W1": rng.uniform(-1, 1, (2, 4)), "b1": np.zeros((1, 4)),
       "W2": rng.uniform(-1, 1, (4, 1)), "b2": np.zeros((1, 1))}

def forward(net, X):
    h = np.tanh(X @ net["W1"] + net["b1"])
    return h, h @ net["W2"] + net["b2"]

def loss(net, X, t):
    z = forward(net, X)[1]
    return (np.logaddexp(0, z) - t * z).mean()

def backward(net, X, t):
    h, z = forward(net, X)
    n = len(X)
    d2 = 1 / (1 + np.exp(-z)) - t              # probability - answer
    d1 = (d2 @ net["W2"].T) * (1 - h ** 2)     # times the slope of tanh
    return {"W2": h.T @ d2 / n, "b2": d2.mean(axis=0, keepdims=True),
            "W1": X.T @ d1 / n, "b1": d1.mean(axis=0, keepdims=True)}

grads = backward(net, X, t)
small = 1e-5
for name, value in net.items():
    measured = np.zeros_like(value)
    for at in np.ndindex(value.shape):
        kept = value[at]
        value[at] = kept + small
        up = loss(net, X, t)
        value[at] = kept - small
        down = loss(net, X, t)
        value[at] = kept
        measured[at] = (up - down) / (2 * small)
    gap = np.abs(grads[name] - measured).max()
    print(f"{name} {str(value.shape):7} largest gap below 1e-8: {gap < 1e-8}")
print("gradient of W2:", grads["W2"].ravel().round(4).tolist())` }, output: 'W1 (2, 4)  largest gap below 1e-8: True\nb1 (1, 4)  largest gap below 1e-8: True\nW2 (4, 1)  largest gap below 1e-8: True\nb2 (1, 1)  largest gap below 1e-8: True\ngradient of W2: [0.0024, -0.0575, 0.0465, -0.0561]' },
    { id: 'dl06-e-xor', title: '把四個步驟放進迴圈', description: '訓練 XOR 1,000 步，再用 20 個種子比較隱藏層的大小。', code: { Python: code`import numpy as np

X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
t = np.array([[0], [1], [1], [0]], dtype=float)

def start(hidden, seed):
    rng = np.random.default_rng(seed)
    return rng.uniform(-1, 1, (2, hidden)), rng.uniform(-1, 1, (hidden, 1))

def train(hidden, rate, steps, seeds):
    # one network per seed, stacked: the first axis says which seed
    W1, W2 = (np.stack(w) for w in zip(*[start(hidden, s) for s in seeds]))
    b1, b2 = np.zeros((len(seeds), 1, hidden)), np.zeros((len(seeds), 1, 1))
    losses = []
    for _ in range(steps + 1):
        # 1. forward
        h = np.tanh(X @ W1 + b1)
        z = h @ W2 + b2
        p = 1 / (1 + np.exp(-z))
        # 2. loss, one for each seed
        losses.append((np.logaddexp(0, z) - t * z).mean(axis=(1, 2)))
        # 3. backward: every gradient before any update
        d2 = p - t
        d1 = (d2 @ W2.swapaxes(1, 2)) * (1 - h ** 2)
        # 4. update, in place
        W2 -= rate * h.swapaxes(1, 2) @ d2 / 4
        b2 -= rate * d2.mean(axis=1, keepdims=True)
        W1 -= rate * X.T @ d1 / 4
        b1 -= rate * d1.mean(axis=1, keepdims=True)
    return np.array(losses), p

losses, p = train(hidden=4, rate=0.5, steps=1000, seeds=[1])
for step in [0, 10, 50, 100, 200, 500, 1000]:
    print(f"step {step:4}: loss {losses[step, 0]:.4f}")
print("p =", p[0].ravel().round(3).tolist())

print("hidden  solved out of 20 seeds")
for hidden in [1, 2, 3, 4, 8]:
    p = train(hidden, 0.5, 2000, range(20))[1]
    solved = ((p > 0.5) == t).all(axis=(1, 2)).sum()
    print(f"{hidden:6}  {solved}")` }, output: 'step    0: loss 0.7268\nstep   10: loss 0.6915\nstep   50: loss 0.6154\nstep  100: loss 0.2883\nstep  200: loss 0.0495\nstep  500: loss 0.0116\nstep 1000: loss 0.0049\np = [0.001, 0.995, 0.993, 0.007]\nhidden  solved out of 20 seeds\n     1  0\n     2  12\n     3  19\n     4  20\n     8  20' },
    { id: 'dl06-e-trails', title: '小批次訓練，邊練邊看測試資料', description: '300 筆手機定位，200 筆訓練、100 筆測試，一批 20 筆。每一列後面的 `#` 是訓練損失的長條圖。', code: { Python: code`import numpy as np

rng = np.random.default_rng(7)
n = 300
t = rng.integers(0, 2, (n, 1)).astype(float)       # 0 = shore, 1 = hill
s = rng.uniform(-1, 1, (n, 1))
X = np.hstack([s + t, np.where(t == 1, s ** 2 - 0.5, 1 - s ** 2)])
X += rng.normal(0, 0.12, X.shape)                  # the phone is not exact
X_train, t_train, X_test, t_test = X[:200], t[:200], X[200:], t[200:]

class MLP:
    def __init__(self, sizes, rng):
        self.W = [rng.uniform(-1, 1, (a, b)) * np.sqrt(6 / (a + b))
                  for a, b in zip(sizes, sizes[1:])]
        self.b = [np.zeros((1, b)) for b in sizes[1:]]

    def forward(self, X):
        self.kept = [X]                            # for the way back
        for W, b in zip(self.W[:-1], self.b[:-1]):
            self.kept.append(np.tanh(self.kept[-1] @ W + b))
        return self.kept[-1] @ self.W[-1] + self.b[-1]

    def step(self, X, t, rate):
        z = self.forward(X)
        d = (1 / (1 + np.exp(-z)) - t) / len(X)    # the mean, once
        grads = []
        for i in reversed(range(len(self.W))):
            grads.append((self.kept[i].T @ d, d.sum(axis=0, keepdims=True)))
            d = (d @ self.W[i].T) * (1 - self.kept[i] ** 2)
        for i, (gW, gb) in enumerate(reversed(grads)):
            self.W[i] -= rate * gW
            self.b[i] -= rate * gb

def loss(z, t):
    return (np.logaddexp(0, z) - t * z).mean()

def right(z, t):
    return ((z > 0) == t).mean()

net = MLP([2, 8, 1], rng)
print("epoch  train   test  test right")
for epoch in range(201):
    if epoch in [0, 1, 5, 20, 50, 100, 200]:
        a, b = net.forward(X_train), net.forward(X_test)
        bar = "#" * round(40 * loss(a, t_train))
        print(f"{epoch:5} {loss(a, t_train):6.3f} {loss(b, t_test):6.3f}"
              f" {right(b, t_test):6.0%}  {bar}")
    order = rng.permutation(200)                   # a new order
    for at in range(0, 200, 20):
        rows = order[at:at + 20]
        net.step(X_train[rows], t_train[rows], rate=0.5)` }, output: 'epoch  train   test  test right\n    0  0.720  0.725    56%  #############################\n    1  0.291  0.300    85%  ############\n    5  0.216  0.205    93%  #########\n   20  0.205  0.180    94%  ########\n   50  0.205  0.181    93%  ########\n  100  0.146  0.122    96%  ######\n  200  0.030  0.017    99%  #' },
  ],
  exercises: [
    {
      id: 'dl06-x-loss', title: '從分數直接算交叉熵',
      statement: '讀入每一列的分數 `score`（sigmoid 之前的數字）與答案 `target`（0 或 1），印出平均的交叉熵，以及答對幾列。分數大於 0 就說 1，否則說 0。分數可能很大，損失不能變成 inf 或 nan。',
      inputFormat: '第一行是欄名 `score,target`，之後每行一列。',
      outputFormat: '第一行 `loss` 與平均損失，印到小數第四位；第二行 `right 答對列數/總列數`。沒有任何資料時只印 `no data`。',
      constraints: ['0 到 1000 列，沒有空格', '分數的絕對值不超過 10000'],
      samples: [
        { kind: 'normal', input: 'score,target\n2,1\n-1,0\n0.5,0\n3,1\n', output: 'loss 0.3657\nright 3/4', note: '分數 0.5 大於 0，說成 1，答錯' },
      ],
      tests: [
        { kind: 'normal', input: 'score,target\n-4,1\n1.5,1\n-2.5,0\n', output: 'loss 1.4328\nright 2/3', note: '很有把握地答錯的那一列，占了大部分的損失' },
        { kind: 'edge', input: 'score,target\n1000,1\n-1000,0\n800,0\n', output: 'loss 266.6667\nright 2/3', note: '分數很大：先算機率再取對數會得到 inf，直接從分數算就不會' },
        { kind: 'edge', input: 'score,target\n0,1\n0,0\n', output: 'loss 0.6931\nright 1/2', note: '分數剛好是 0，算說成 0；損失是 ln 2' },
        { kind: 'error', input: 'score,target\n', output: 'no data', note: '只有欄名，沒有資料' },
      ],
      hints: [
        '損失是 log(1 + e^z) − t × z，`np.logaddexp(0, z)` 就是 log(1 + e^z)，而且不會溢位。',
        '先檢查有沒有資料，空的陣列取平均會得到 nan。',
        '常見錯誤（測資會抓到）：先用 sigmoid 算機率再取 log，分數 800、答案 0 時得到 inf；把分數 0 說成 1。',
      ],
      solution: { Python: code`import sys
import numpy as np
import pandas as pd

data = pd.read_csv(sys.stdin)
z, t = data["score"].to_numpy(float), data["target"].to_numpy(float)

if len(z) == 0:
    print("no data")
else:
    # log(1 + e^z) - t*z，不先算機率，分數再大也不會溢位
    loss = (np.logaddexp(0, z) - t * z).mean()
    right = ((z > 0) == (t == 1)).sum()
    print(f"loss {loss:.4f}")
    print(f"right {right}/{len(z)}")` },
      judge: 'none',
    },
    {
      id: 'dl06-x-step', title: '走一步',
      statement: '網路有 2 個輸入、一層用 tanh 的隱藏層、1 個用 sigmoid 的輸出，損失是平均交叉熵。讀入目前的權重與一批資料，做一次梯度下降，印出新的權重，以及更新前後的損失。所有的梯度都要用更新前的權重計算。',
      inputFormat: '第一行是學習率與隱藏神經元的數量 k。第二、三行是 W1 的兩列，各 k 個數字；第四行是 b1；第五行是 W2 的 k 個數字；第六行是 b2。之後每行一筆資料：兩個輸入與答案（0 或 1）。數字都以空白分隔。',
      outputFormat: '依序印 `W1`、`b1`、`W2`、`b2` 四行，後面接所有的數字（W1 先印第一列），都印到小數第四位，結果是 0 時印 `0.0000`，不印 `-0.0000`。第五行印 `loss 更新前 -> 更新後`，也是四位小數。',
      constraints: ['1 ≤ k ≤ 8，資料 1 到 200 列', '學習率 0 到 10'],
      samples: [
        { kind: 'normal', input: '0.5 2\n1 -1\n1 1\n0 0.5\n1 -1\n0\n0 0 0\n0 1 1\n1 0 1\n1 1 0\n', output: 'W1 1.0064 -0.9611 1.0226 1.0491\nb1 -0.0138 0.5648\nW2 0.9976 -1.0108\nb2 -0.0308\nloss 0.6223 -> 0.6051', note: 'XOR 的四列，兩個隱藏神經元' },
      ],
      tests: [
        { kind: 'normal', input: '0.1 3\n0.5 -0.2 0.8\n-0.4 0.9 0.1\n0.1 0 -0.3\n1.5 -0.7 0.2\n-0.5\n1.2 -0.6 1\n-0.4 2 0\n', output: 'W1 0.5111 -0.2058 0.8023 -0.4114 0.9034 0.0975\nb1 0.1049 -0.0045 -0.2991\nW2 1.5119 -0.7120 0.2081\nb2 -0.4926\nloss 0.1823 -> 0.1748', note: '三個隱藏神經元、兩列資料' },
        { kind: 'edge', input: '1 1\n0\n0\n0\n0\n0\n3 -2 1\n', output: 'W1 0.0000 0.0000\nb1 0.0000\nW2 0.0000\nb2 0.5000\nloss 0.6931 -> 0.4741', note: '全部是 0：隱藏層的訊號要乘上 W2，也是 0，只有輸出層的偏差會動' },
        { kind: 'edge', input: '0 2\n1 -1\n1 1\n0 0.5\n1 -1\n0\n1 0 1\n', output: 'W1 1.0000 -1.0000 1.0000 1.0000\nb1 0.0000 0.5000\nW2 1.0000 -1.0000\nb2 0.0000\nloss 0.2578 -> 0.2578', note: '學習率是 0，什麼都不變' },
        { kind: 'error', input: '2 2\n0 0\n0 0\n0 0\n0 0\n0\n0 1 1\n1 0 1\n1 1 0\n', output: 'W1 0.0000 0.0000 0.0000 0.0000\nb1 0.0000 0.0000\nW2 0.0000 0.0000\nb2 0.3333\nloss 0.6931 -> 0.6514', note: '學習率不小，權重卻全部停在 0：全零的起點學不會任何形狀' },
      ],
      hints: [
        '訊號：`d2 = (p - t) / n`，`d1 = (d2 @ W2.T) * (1 - h ** 2)`。先除以列數，後面就不用再除。',
        '偏差的梯度是訊號沿著列加起來：`d1.sum(axis=0)`。',
        '印數值用 `f"{value:z.4f}"`：`z` 讓 `-0.0000` 印成 `0.0000`。',
        '常見錯誤（測資會抓到）：先更新 W2，再用新的 W2 算 d1；忘了取平均；漏乘 tanh 的斜率。',
      ],
      solution: { Python: code`import sys
import numpy as np

lines = [[float(v) for v in line.split()] for line in sys.stdin if line.strip()]
rate, hidden = lines[0][0], int(lines[0][1])
W1 = np.array(lines[1:3])                 # 兩個輸入，一個輸入一列
b1 = np.array([lines[3]])
W2 = np.array(lines[4]).reshape(hidden, 1)
b2 = np.array([lines[5]])
rows = np.array(lines[6:])
X, t = rows[:, :2], rows[:, 2:]

def forward():
    h = np.tanh(X @ W1 + b1)
    z = h @ W2 + b2
    return h, z, (np.logaddexp(0, z) - t * z).mean()

h, z, before = forward()
d2 = (1 / (1 + np.exp(-z)) - t) / len(X)  # 平均只除一次
d1 = (d2 @ W2.T) * (1 - h ** 2)           # 用還沒更新的 W2
W2 = W2 - rate * h.T @ d2
b2 = b2 - rate * d2.sum(axis=0)
W1 = W1 - rate * X.T @ d1
b1 = b1 - rate * d1.sum(axis=0)

def show(name, values):
    print(name, *[f"{v:z.4f}" for v in np.ravel(values)])

show("W1", W1)
show("b1", b1)
show("W2", W2)
show("b2", b2)
print(f"loss {before:.4f} -> {forward()[2]:.4f}")` },
      judge: 'none',
    },
    {
      id: 'dl06-x-curve', title: '用文字畫損失曲線',
      statement: '讀入每一輪的損失，用 `#` 畫成橫的長條圖，並找出損失最低的一輪。最大的損失畫滿指定的寬度，其他的依比例縮短，不滿一格的不畫。',
      inputFormat: '第一行是寬度（整數）。之後每行一個損失，從第 0 輪開始；可能出現 `nan` 或 `inf`。',
      outputFormat: '每一輪印一行：輪數、損失（小數第三位）、`#` 組成的長條，以空白分隔；長條是空的就只印前兩個。比例以所有有限的損失裡最大的為準。遇到 nan 或 inf，印 `diverged at epoch 輪數` 就停止。全部都正常時，最後印 `best epoch 輪數`，一樣低時選最早的。',
      constraints: ['寬度 1 到 60', '1 到 1000 輪，損失不會是負的'],
      samples: [
        { kind: 'normal', input: '8\n0.8\n0.4\n0.2\n0.25\n', output: '0 0.800 ########\n1 0.400 ####\n2 0.200 ##\n3 0.250 ##\nbest epoch 2', note: '最低的是第 2 輪，之後又變高' },
      ],
      tests: [
        { kind: 'normal', input: '30\n0.693\n0.69\n0.4\n0.05\n0.006\n', output: '0 0.693 ##############################\n1 0.690 #############################\n2 0.400 #################\n3 0.050 ##\n4 0.006\nbest epoch 4', note: '先平後降；最後一個太短，畫不出 #' },
        { kind: 'edge', input: '10\n0.5\n0.5\n0.5\n', output: '0 0.500 ##########\n1 0.500 ##########\n2 0.500 ##########\nbest epoch 0', note: '一樣低時，選最早的一輪' },
        { kind: 'edge', input: '10\n0\n', output: '0 0.000\nbest epoch 0', note: '最大值是 0，不能拿來除' },
        { kind: 'error', input: '16\n0.75\n1.5\n12\nnan\n', output: '0 0.750 #\n1 1.500 ##\n2 12.000 ################\ndiverged at epoch 3', note: '損失變成 nan，印出發散的那一輪就停' },
        { kind: 'error', input: '8\ninf\n0.5\n', output: 'diverged at epoch 0', note: '第一輪就不是有限的數' },
      ],
      hints: [
        '`float("nan")` 讀得進來；用 `math.isfinite(v)` 判斷。',
        '長度是 `int(width * loss / largest)`，先確認 largest 不是 0。',
        '常見錯誤（測資會抓到）：找最大值時把 nan、inf 也算進去；行尾多印一個空白；一樣低時選到比較晚的。',
      ],
      solution: { Python: code`import math
import sys

width, *losses = [float(line) for line in sys.stdin if line.strip()]
finite = [v for v in losses if math.isfinite(v)]
largest = max(finite, default=0)
best = None
for epoch, loss in enumerate(losses):
    if not math.isfinite(loss):
        print(f"diverged at epoch {epoch}")
        break
    size = int(width * loss / largest) if largest else 0
    print(f"{epoch} {loss:.3f} {'#' * size}".rstrip())
    if best is None or loss < losses[best]:
        best = epoch                     # 一樣低時留下比較早的
else:
    print(f"best epoch {best}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl06-q-shape', prompt: '一批 32 列資料，每列 10 個特徵，隱藏層 64 個神經元，寫成 `X @ W1`。W1 的形狀是？',
      options: ['(32, 64)', '(64, 10)', '(10, 64)', '(32, 10)'],
      answer: 2, explanation: 'X 是 (32, 10)，要得到 (32, 64)，中間的 10 要對上，所以 W1 是 (10, 64)。批次的 32 不會出現在權重裡，換了批次大小，權重不用改。',
    },
    {
      id: 'dl06-q-order', prompt: '有人先寫 `W2 -= rate * g2`，下一行才算 `d1 = (d2 @ W2.T) * (1 - h ** 2)`。會發生什麼事？',
      options: ['d1 用到的是更新後的 W2，第一層的梯度就不對了', '沒有差別，因為順序不影響結果', '程式會因為形狀不合而當掉', '損失會變成 NaN'],
      answer: 0, explanation: '反向傳播要用前向時的那組權重。先更新再算，形狀完全相同，不會報錯，損失通常也還會降，只是方向偏了一點。這種錯只有梯度檢查或仔細對照才看得出來。',
    },
    {
      id: 'dl06-q-mean', prompt: '把批次從 20 列改成 40 列，梯度忘了除以列數，只有加總。最可能看到什麼？',
      options: ['什麼都不會變', '每一步變成兩倍大，像是學習率變成兩倍', '損失一定變低', '權重的形狀會不合'],
      answer: 1, explanation: '加總會隨列數變大，等於偷偷放大了學習率。取平均之後，步伐的大小和批次無關，換批次時比較容易比較。',
    },
    {
      id: 'dl06-q-logits', prompt: '為什麼損失要從分數 z 直接算，而不是先算機率 p，再算 −log(1 − p)？',
      options: ['因為分數是整數，比較快', '因為機率不能取對數', '因為這樣損失會比較小', '因為 z 很大時 p 會被捨入成 1，log(0) 就變成負無限大'],
      answer: 3, explanation: '64 位元的小數在 z 大約到 37 時，p 就剛好變成 1，於是 −log(1 − p) 變成無限大。從 z 算的式子數學上相等，卻不會經過那個會爆掉的數字。PyTorch 的 `BCEWithLogitsLoss` 也是這個道理。',
    },
    {
      id: 'dl06-q-xor', prompt: '兩個隱藏神經元就能表示 XOR，為什麼 20 次只成功 12 次？',
      options: ['因為梯度算錯了', '因為 XOR 有時候無解', '能表示和學得到是兩回事：有些起點會被帶到損失不再下降的地方', '因為資料只有四列'],
      answer: 2, explanation: '「存在一組好的權重」不保證梯度下降從任何起點都走得到。多幾個神經元，就多幾個機會有人從好的地方開始。',
    },
    {
      id: 'dl06-q-plateau', prompt: '訓練到第 50 輪，損失從第 10 輪起就平平的。下面哪一個做法最能判斷該不該停？',
      options: ['馬上停，平了就是學完了', '再多練一段時間，同時看驗證損失有沒有變化', '把測試集加進來一起訓練', '把損失的單位換掉'],
      answer: 1, explanation: '步道的例子在 0.205 附近停了好幾十輪，後來又降到 0.030。平緩地帶和學完了，光看一小段分不出來。測試集要留到最後，不能拿來訓練。',
    },
    {
      id: 'dl06-q-shuffle', prompt: '資料檔裡前 100 筆全是海岸步道，後 100 筆全是山腰步道。每一輪都不打亂，直接照順序切成小批次，會怎樣？',
      options: ['整批都是同一類，權重一下被拉向這邊、一下被拉向那邊', '訓練會比較快，因為比較整齊', '結果完全一樣', '形狀會不合'],
      answer: 0, explanation: '小批次的梯度要能代表整體。整批都是海岸步道時，最省事的改法是「通通說海岸」，下一批又反過來。每一輪開始前打亂，才不會這樣。',
    },
  ],
  ml: {
    datasets: [lamp, trails],
    explorers: [
      {
        type: 'training', id: 'dl06-x-lamp', title: '在頁面上訓練樓梯燈', views: ['train', 'table'], dataset: 'dl06-lamp', columns: ['up', 'down'], target: 'lamp',
        description: '隱藏層用 tanh，每一輪更新一次。換隱藏層的大小與種子，看損失停在哪裡、平面怎麼被切開。',
        choices: { hidden: [[4], [2], []], activations: ['tanh'], inits: ['xavier'], rates: [0.5, 0.1], batches: [4], epochs: 1000, seed: 1 },
      },
      {
        type: 'training', id: 'dl06-x-trails', title: '這個人在哪一條步道上？', views: ['train', 'table'], dataset: 'dl06-trails', columns: ['east', 'north'], target: 'trail',
        description: '隱藏層用 tanh，把 120 筆定位看過 200 輪。換學習率與批次大小，比較損失曲線與分界。',
        choices: { hidden: [[8], [2], []], activations: ['tanh'], inits: ['xavier'], rates: [0.5, 0.1, 2], batches: [20, 120, 1], epochs: 200, seed: 1 },
      },
    ],
    exercises: [
      {
        id: 'dl06-m-train', kind: 'table', title: '換三種設定，讀出結果',
        statement: '用「這個人在哪一條步道上？」，種子維持 1，每次只改題目說的設定，其他用預設值，按「開始訓練」等它練完。（損失誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'two', label: '隱藏層 2 個：平均損失', query: { of: 'trained', dataset: 'dl06-trails', columns: ['east', 'north'], target: 'trail', hidden: [2], activation: 'tanh', init: 'xavier', weightSeed: 1, spec: { rate: 0.5, batch: 20, epochs: 200, seed: 1 }, what: 'loss' }, answer: 0.1735, tolerance: 0.001 },
          { id: 'twoRight', label: '隱藏層 2 個：對了幾列', query: { of: 'trained', dataset: 'dl06-trails', columns: ['east', 'north'], target: 'trail', hidden: [2], activation: 'tanh', init: 'xavier', weightSeed: 1, spec: { rate: 0.5, batch: 20, epochs: 200, seed: 1 }, what: 'right' }, answer: 111 },
          { id: 'fast', label: '學習率 2：平均損失', query: { of: 'trained', dataset: 'dl06-trails', columns: ['east', 'north'], target: 'trail', hidden: [8], activation: 'tanh', init: 'xavier', weightSeed: 1, spec: { rate: 2, batch: 20, epochs: 200, seed: 1 }, what: 'loss' }, answer: 0.0027, tolerance: 0.001 },
          { id: 'none', label: '沒有隱藏層：對了幾列', query: { of: 'trained', dataset: 'dl06-trails', columns: ['east', 'north'], target: 'trail', hidden: [], activation: 'tanh', init: 'xavier', weightSeed: 1, spec: { rate: 0.5, batch: 20, epochs: 200, seed: 1 }, what: 'right' }, answer: 111 },
        ],
        hints: ['改任何一個設定都會從頭開始。改完一個、讀完之後，按「恢復預設設定」再改下一個。', '損失很小時會寫成「2.68 × 10⁻³」，也就是 0.00268。'],
        explanation: '沒有隱藏層，分界只能是直線，最多對 111 列；2 個隱藏神經元彎得不夠，也是 111 列。8 個神經元配學習率 2，在這一題剛好，損失降到 0.0027。同樣的學習率 2，配上一批 1 列就亂跳了。',
        mistakes: [
          { answer: { two: '0.1735', twoRight: '111', fast: '0.0363', none: '111' }, why: '第三格的學習率還是 0.5，要換成 2。' },
          { answer: { two: '0.1735', twoRight: '111', fast: '2.68', none: '111' }, why: '漏看了「× 10⁻³」：2.68 × 10⁻³ ＝ 0.00268。' },
        ],
      },
      {
        id: 'dl06-m-curves', kind: 'classify', title: '讀曲線，先做什麼？',
        statement: '下面是六次訓練的描述。最先該做的是哪一件事？',
        categories: ['改學習率或批次', '繼續練，先不要動', '停下來，處理資料或過擬合'],
        items: [
          { id: 'dl06-c-nan', text: '損失 0.7、3、55、nan', answer: 0, why: '發散了，先把學習率縮小。' },
          { id: 'dl06-c-slow', text: '損失每一輪都降一點點，訓練與驗證一起降，時間還很多', answer: 1, why: '還在進步，而且沒有過擬合。' },
          { id: 'dl06-c-over', text: '訓練損失 0.02 還在降，驗證損失從 0.20 升到 0.45', answer: 2, why: '開始背訓練資料了，回到驗證損失最低的那一輪。' },
          { id: 'dl06-c-jump', text: '一批 1 列，損失在 0.3 與 6 之間亂跳了一百輪', answer: 0, why: '步伐太大，又只聽一筆資料的。' },
          { id: 'dl06-c-flat', text: '第 5 到 15 輪平平的，第 16 輪起又開始降', answer: 1, why: '剛離開平緩地帶，讓它繼續。' },
          { id: 'dl06-c-label', text: '損失一直是 0.693，抽幾筆來看，發現標籤是隨機填的', answer: 2, why: '標籤和輸入沒有關係，怎麼練都只能說 50%。' },
        ],
        hints: ['先看訓練損失的方向，再看驗證損失有沒有跟著。', '兩種情況是步伐的問題，兩種還在進步，兩種再練也沒有用。'],
        explanation: '發散與亂跳，是步伐的問題；還在降就繼續；驗證變差或標籤有錯，再練只會更糟。',
        mistakes: [
          { answer: { 'dl06-c-nan': '0', 'dl06-c-slow': '0', 'dl06-c-over': '1', 'dl06-c-jump': '0', 'dl06-c-flat': '1', 'dl06-c-label': '2' }, why: '只看了訓練損失。驗證損失已經一路上升，再練會更糟。' },
          { answer: { 'dl06-c-nan': '1', 'dl06-c-slow': '1', 'dl06-c-over': '2', 'dl06-c-jump': '1', 'dl06-c-flat': '1', 'dl06-c-label': '0' }, why: '已經是 nan 或亂跳了一百輪，再等也不會好；標籤是亂填的，改學習率沒有用。' },
        ],
      },
    ],
  },
};
