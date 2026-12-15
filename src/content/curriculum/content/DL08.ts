import type { LessonContent } from '../schema';
import type { GraphSpec } from '@/lib/ml/graph';
import type { NamedGraph } from '@/lib/ml/learn';
import type { NetSpec } from '@/lib/ml/net';
import type { Example } from '@/lib/ml/train';

const code = String.raw;

/**
 * DL08 PyTorch 入門 (python-code + graph and backprop explorers, deep environment). Tensors, then autograd against what
 * the island already worked out by hand: one reading of a buoy's thermometer (made up), DL05's robot with its nine
 * gradients, DL06's XOR network from DL06's first weights. The explorers are ENG-DL2's; no PyTorch runs in the page.
 * tests/dl08-facts.test.ts holds the programs' printed gradients against the page's engine and DL06's output, and the
 * dl-python job runs the programs (tests/python-deep.test.ts). Code for a GPU is in the prose only: nothing here runs it.
 */
/** L ＝ (w × x + b − t)²: one reading, 4 degrees above 15, of water that is 3 above. */
const reading = (w = 1.5, x = 4, b = -1, t = 3): GraphSpec => ({ nodes: [
  { id: 'w', value: w }, { id: 'x', value: x }, { id: 'b', value: b }, { id: 't', value: t },
  { id: 'wx', op: 'mul', from: ['w', 'x'] }, { id: 'z', op: 'add', from: ['wx', 'b'] }, { id: 'd', op: 'sub', from: ['z', 't'] }, { id: 'L', op: 'square', from: ['d'] },
] });
/** y ＝ a × b + a: a is used twice. */
const twice: GraphSpec = { nodes: [{ id: 'a', value: 3 }, { id: 'b', value: 2 }, { id: 'ab', op: 'mul', from: ['a', 'b'] }, { id: 'y', op: 'add', from: ['ab', 'a'] }] };
const READING: NamedGraph = { label: '一筆讀數的損失', graph: reading(), places: { w: [0, 0], x: [0, 1], b: [0, 2], t: [0, 3], wx: [1, 0.5], z: [2, 1], d: [3, 1.5], L: [4, 1.5] },
  input: { w: { min: -3, max: 3, step: 0.5 }, x: { min: -5, max: 5, step: 0.5 }, b: { min: -3, max: 3, step: 0.5 }, t: { min: -5, max: 5, step: 0.5 } } };
const TWICE: NamedGraph = { label: 'a 用了兩次', graph: twice, places: { a: [0, 0], b: [0, 1], ab: [1, 1], y: [2, 0.5] }, input: { a: { min: -5, max: 5, step: 0.5 }, b: { min: -5, max: 5, step: 0.5 } } };
/** DL05's robot: 距離 and 樓層 in, minutes out. */
const robot: NetSpec = { inputs: ['距離', '樓層'], layers: [{ weights: [[1, 1], [2, -2]], bias: [-1, 0], activation: 'relu' }, { weights: [[2, 1]], bias: [1], activation: 'identity' }] };
const trips: Example[] = [{ x: [1, 2], t: [4] }, { x: [3, 1], t: [13] }], three: Example[] = [...trips, { x: [2, 1], t: [8] }];

export const DL08: LessonContent = {
  lessonId: 'DL08',
  motivation: '港灣裡有三支浮標量水溫，每支溫度計都有一點不準，要先校正才能比較。校正只要兩個數字：乘多少、加多少。DL06 已經會找這種數字，可是 `backward` 要自己推、自己寫，網路多一層就要重寫一次，寫錯了還不會當掉。PyTorch 接手的就是這件事：你只寫前向和損失，它把每一步記下來，自己往回走。這一課先認識 PyTorch 的陣列，再讓它算 DL05 和 DL06 手算過的梯度，確認兩邊真的一樣。',
  sections: [
    {
      id: 'dl08-tensor', title: 'tensor：PyTorch 的陣列',
      blocks: [
        { type: 'p', text: 'tensor（張量）就是多維陣列，用起來和 NumPy 很像。每個 tensor 有三個性質要會看：`shape` 是形狀，`dtype` 是每個數字用什麼格式存，`device` 是放在哪裡計算。下面是三支浮標各量四次的水溫，以及每支浮標的校正值：' },
        { type: 'example', id: 'dl08-e-tensor' },
        { type: 'p', text: '讀數是 (3, 4)，校正值是 (3, 1)。形狀不同也能相加，是因為廣播，規則和 ML02 的 NumPy 一樣：從最後一個軸往前對，大小相同，或其中一個是 1，就可以配。校正值的 1 被當成 4 份，每支浮標的四次讀數都加上同一個數字。' },
        { type: 'p', text: '如果校正值寫成 (3,)，最後一個軸是 3 對 4，PyTorch 直接報錯。會報錯還算幸運：假如剛好是三支浮標、各量三次，(3, 3) 加 (3,) 不會報錯，卻會把校正值加到「第幾次」上，而不是「哪一支浮標」上。所以相加之前先看形狀，要一列一個數字，就寫成 `offset.reshape(-1, 1)`。' },
        { type: 'table', head: ['想做的事', 'NumPy', 'PyTorch'], rows: [
          ['建立', '`np.array([1.0, 2.0])`', '`torch.tensor([1.0, 2.0])`'], ['全部是 0', '`np.zeros((2, 3))`', '`torch.zeros(2, 3)`'], ['沿著一個軸平均', '`x.mean(axis=1)`', '`x.mean(dim=1)`'], ['保留那個軸', '`keepdims=True`', '`keepdim=True`'], ['矩陣乘法', '`a @ b`', '`a @ b`'], ['只有一個數字，取出來', '`x.item()`', '`x.item()`'],
        ] },
      ],
    },
    {
      id: 'dl08-numpy', title: '和 NumPy 互相轉換',
      blocks: [
        { type: 'p', text: '資料常常先用 NumPy 或 pandas 整理好，再交給 PyTorch。有兩種轉法：`torch.from_numpy` 和原來的陣列共用同一塊記憶體，很快，但改了一邊，另一邊也會變；`torch.tensor` 會複製一份，從此互不相干。' },
        { type: 'example', id: 'dl08-e-numpy' },
        { type: 'p', text: '第一行就看得到差別：把 NumPy 陣列的第一格改成 99，共用的 tensor 跟著變，複製的沒有變。' },
        { type: 'p', text: '第二個要注意的是 dtype。小數在 NumPy 預設是 float64（大約 16 位有效數字），在 PyTorch 預設是 float32（大約 7 位）。float32 只占一半的記憶體，GPU 算起來也快得多，訓練網路通常夠用。混著用時，相乘 `*` 會自動換成比較精細的 float64，矩陣乘法 `@` 卻會報錯。最簡單的做法是一開始就統一：`x.float()` 轉成 float32，`x.double()` 轉成 float64。' },
        { type: 'callout', tone: 'note', title: '要比對數字時，用 float64', text: '0.1 存成 float32 是 0.10000000149，小數第九位就不對了。這不是錯誤，是格式的極限。平常訓練用 float32 就好；要做 DL05 的差分檢查、或和手算的結果比到小數第八位，就改用 float64。' },
      ],
    },
    {
      id: 'dl08-autograd', title: 'autograd：一邊算，一邊記下計算圖',
      blocks: [
        { type: 'p', text: '先只看一筆讀數。把溫度都減掉 15 度，數字比較小：浮標說 4，標準溫度計說 3。校正的式子是 z ＝ w × x + b，損失是（z − t）的平方。現在 w 是 1.5、b 是 −1，所以 z ＝ 5，損失是 4。用 DL04 的方法往回走一次：' },
        { type: 'example', id: 'dl08-x-reading' },
        { type: 'p', text: '損失對 w 的梯度是 16，對 b 是 4。在 PyTorch 裡，這張圖不用自己畫。把 w 和 b 標上 `requires_grad=True`，意思是「我要這個數字的梯度」。從它們算出來的每個結果，都會記住自己是怎麼來的。最後呼叫 `loss.backward()`，PyTorch 就照著紀錄往回走，把答案放進 `w.grad` 和 `b.grad`：' },
        { type: 'example', id: 'dl08-e-autograd' },
        { type: 'p', text: '兩個梯度都和手算的一樣。`grad_fn` 就是紀錄的一環：損失是由一次「平方」得到的，所以叫 PowBackward0。x 和 t 是資料，不打算調整，沒有標記，所以 `x.grad` 是 None。上面的探索器說 x 的梯度是 6，數學上沒有錯，只是 PyTorch 不會去算沒有人要的東西。' },
        { type: 'p', text: '中間的 z 也有梯度，但用完就丟，才不會占記憶體。想看的話，在 `backward` 之前先呼叫 `z.retain_grad()`。' },
        { type: 'callout', tone: 'note', title: 'backward 從一個數字出發', text: '`loss.backward()` 的起點必須是單一個數字，因為梯度問的是「這個數字會變多少」。損失有很多列時，先取平均或加總，再呼叫 `backward`。' },
      ],
    },
    {
      id: 'dl08-accumulate', title: '.grad 是加上去，不是換掉',
      blocks: [
        { type: 'p', text: 'DL04 說過：一個數字用了兩次，就有兩條路，兩份梯度要加起來。在下面的圖裡，y ＝ a × b + a，a 從乘法那條路收到 2，從加法那條路收到 1，一共是 3：' },
        { type: 'example', id: 'dl08-x-twice' },
        { type: 'p', text: '為了做到這件事，PyTorch 的每一份梯度都是「加進」`.grad`。可是它不知道你什麼時候開始新的一輪，所以連續呼叫三次 `backward`，三次的梯度會全部疊在一起：' },
        { type: 'example', id: 'dl08-e-accumulate' },
        { type: 'p', text: '正確的梯度一直是 16，`w.grad` 卻變成 16、32、48。訓練時忘了清掉，等於每一步都把以前所有的梯度再走一次，損失會亂跳，程式卻不會報錯。清掉的方法是 `w.grad = None`；PyTorch 的最佳化器有 `zero_grad()`，做的是同一件事。' },
        { type: 'p', text: '最後一行是另一個常見的錯誤。`backward` 走完，計算圖的紀錄就釋放了，同一張圖不能再走一次。每一輪都要重新做一次前向，得到一張新的圖。' },
      ],
    },
    {
      id: 'dl08-robot', title: '機器人的 9 個梯度，對答案',
      blocks: [
        { type: 'p', text: '現在拿真正的網路來試。DL05 的取書機器人有 9 個參數，兩趟的平均損失是 2.5，我們一層一層手算過每個梯度。先在頁面上重看一次：按「走 1 步」，表格的「梯度」那一欄就是這 9 個平均梯度。' },
        { type: 'example', id: 'dl08-x-robot' },
        { type: 'p', text: '再用 PyTorch 寫一次。前向只有兩行，`backward` 一行。下半段是 DL05 的規則，放在 `torch.no_grad()` 裡當作對照：' },
        { type: 'example', id: 'dl08-e-robot' },
        { type: 'table', head: ['參數', '手算與 PyTorch 都是'], rows: [['第 1 層之 1：距離、樓層、偏差', '−10、0、−2'], ['第 1 層之 2：距離、樓層、偏差', '−6、−2、−2'], ['輸出：來自之 1、來自之 2、偏差', '−4、−8、−1']] },
        { type: 'p', text: '9 個全部相同。這裡的 W1 和 DL06 一樣，一欄是一個神經元，所以印出來的第一列是「距離」，依序接到兩個神經元。多加一層時，手算的部分要重推，PyTorch 的部分只要前向多寫一行。資料多一列也一樣，再試一次三趟的：' },
        { type: 'example', id: 'dl08-x-three' },
      ],
    },
    {
      id: 'dl08-train', title: 'torch.no_grad：更新時不要記',
      blocks: [
        { type: 'p', text: '有了梯度，更新是 `w -= rate * w.grad`。直接這樣寫會報錯：w 標了 `requires_grad`，PyTorch 以為這也是前向的一部分，想把它記進計算圖，可是原地改掉一個正在被記錄的起點，圖就亂了。更新不是模型的計算，不需要梯度，所以放進 `with torch.no_grad():`，裡面的計算都不記錄。' },
        { type: 'p', text: '下面把 DL06 的樓梯燈網路改寫成 PyTorch。資料、一開始的權重、學習率都和 DL06 相同，只有手寫的 `backward` 不見了：' },
        { type: 'example', id: 'dl08-e-xor' },
        { type: 'p', text: '七個損失和四個機率，和 DL06 印出來的一模一樣。四個步驟也一樣：前向、損失、反向、更新，只多了一個「清掉梯度」。`binary_cross_entropy_with_logits` 就是 DL06 從分數直接算的交叉熵，`logits` 指的是還沒經過 sigmoid 的分數。' },
        { type: 'table', head: ['這一段在做什麼', '要不要記錄'], rows: [['訓練的前向與損失', '要，不然沒有梯度'], ['更新權重', '不要，用 `torch.no_grad()`'], ['用驗證資料算損失、實際使用模型', '不要：省時間，也省記憶體'], ['把結果交給 NumPy 或畫圖', '先用 `x.detach()` 切斷，再呼叫 `.numpy()`']] },
      ],
    },
    {
      id: 'dl08-device', title: '搬到 GPU',
      blocks: [
        { type: 'p', text: 'GPU 有幾千個小核心，適合同時做大量一樣的乘法和加法，大網路常常快很多倍。在 PyTorch 裡，換地方算只要把 tensor 搬過去：`x = x.to("cuda")`。`cuda` 是 NVIDIA 的 GPU，Apple 晶片的 Mac 用 `mps`。常見的寫法是先問有沒有，再決定：`device = "cuda" if torch.cuda.is_available() else "cpu"`，之後資料和權重都用 `.to(device)`。' },
        { type: 'table', head: ['規則', '忘了會怎樣'], rows: [
          ['一起計算的 tensor 要在同一個地方', '一個在 GPU、一個在 CPU，會報錯'], ['`.to()` 回傳新的 tensor，要存起來：`x = x.to(device)`', '只寫 `x.to(device)`，x 還留在原處'], ['先把權重搬過去，再標 `requires_grad`', '搬過去的是計算的結果，不是起點，`.grad` 會是 None'], ['要給 NumPy，先搬回來：`x.detach().cpu().numpy()`', 'NumPy 只看得到 CPU 的記憶體，會報錯'],
        ] },
        { type: 'p', text: '小網路不一定要用 GPU。把資料搬過去、再把結果搬回來都要時間，像樓梯燈這種只有 4 列資料的網路，在 CPU 上通常反而比較快。' },
        { type: 'callout', tone: 'note', title: '這一節的程式沒有自動測試', text: '這一課的 Python 範例都在 CPU 上實際執行過，輸出經過核對。自動測試的機器沒有 GPU，所以這一節提到的 `cuda` 與 `mps` 只有說明，沒有執行過。不同 GPU 的最後幾位小數也可能和 CPU 不一樣。' },
      ],
    },
  ],
  examples: [
    { id: 'dl08-e-tensor', title: '三支浮標，各加一個校正值', description: '看 tensor 的形狀、dtype 與 device，用廣播校正，再故意給錯形狀。', code: { Python: code`import torch

raw = torch.tensor([[18.0, 19.5, 21.0, 20.5],
                    [17.5, 19.0, 20.0, 19.5],
                    [18.5, 20.0, 22.0, 21.0]])   # 3 buoys, 4 readings
offset = torch.tensor([[0.5], [-0.5], [1.0]])    # one for each buoy

print("raw   ", tuple(raw.shape), raw.dtype, raw.device)
print("offset", tuple(offset.shape))
fixed = raw + offset                             # (3, 1) stretches to (3, 4)
print(fixed)
print("mean of each buoy", fixed.mean(dim=1).tolist())

try:
    raw + torch.tensor([0.5, -0.5, 1.0])         # (3,) against (3, 4)
except RuntimeError:
    print("(3, 4) + (3,): RuntimeError")` }, output: 'raw    (3, 4) torch.float32 cpu\noffset (3, 1)\ntensor([[18.5000, 20.0000, 21.5000, 21.0000],\n        [17.0000, 18.5000, 19.5000, 19.0000],\n        [19.5000, 21.0000, 23.0000, 22.0000]])\nmean of each buoy [20.25, 18.5, 21.375]\n(3, 4) + (3,): RuntimeError' },
    { id: 'dl08-e-numpy', title: '共用、複製與 dtype', description: '改動 NumPy 陣列，看哪一個 tensor 跟著變；再看 float32 與 float64 混用的結果。', code: { Python: code`import numpy as np
import torch

readings = np.array([18.0, 19.5, 21.0])
shared = torch.from_numpy(readings)       # the same memory
copied = torch.tensor(readings)           # a copy
readings[0] = 99.0
print("shared", shared.tolist(), shared.dtype)
print("copied", copied.tolist(), copied.dtype)

weight = torch.tensor([1.0, 2.0, 3.0])    # float32, PyTorch's own choice
print("float64 * float32 is", (copied * weight).dtype)
try:
    copied @ weight
except RuntimeError:
    print("float64 @ float32: RuntimeError")
print("both float32:", (copied.float() @ weight).item())

for kind in [torch.float32, torch.float64]:
    print(f"0.1 as {kind}: {torch.tensor(0.1, dtype=kind).item():.12g}")
print("back to NumPy:", type(shared.numpy()).__name__)` }, output: 'shared [99.0, 19.5, 21.0] torch.float64\ncopied [18.0, 19.5, 21.0] torch.float64\nfloat64 * float32 is torch.float64\nfloat64 @ float32: RuntimeError\nboth float32: 120.0\n0.1 as torch.float32: 0.10000000149\n0.1 as torch.float64: 0.1\nback to NumPy: ndarray' },
    { id: 'dl08-e-autograd', title: '一筆讀數：autograd 對手算', description: '只寫前向與損失，呼叫一次 `backward`，再和手算的梯度放在一起看。', code: { Python: code`import torch

x, t = torch.tensor(4.0), torch.tensor(3.0)    # data: no gradient wanted
w = torch.tensor(1.5, requires_grad=True)
b = torch.tensor(-1.0, requires_grad=True)

z = w * x + b
z.retain_grad()                                # keep this one as well
loss = (z - t) ** 2
print("loss", loss.item(), "made by", loss.grad_fn.name())

loss.backward()
print("w.grad", w.grad.item(), "by hand", 2 * (5.0 - 3.0) * 4.0)
print("b.grad", b.grad.item(), "by hand", 2 * (5.0 - 3.0))
print("z.grad", z.grad.item())
print("x.grad", x.grad)` }, output: 'loss 4.0 made by PowBackward0\nw.grad 16.0 by hand 16.0\nb.grad 4.0 by hand 4.0\nz.grad 4.0\nx.grad None' },
    { id: 'dl08-e-accumulate', title: '忘了清掉梯度', description: '同一個損失連續反向三次，再清掉重來；最後對同一張圖反向兩次。', code: { Python: code`import torch

w = torch.tensor(1.5, requires_grad=True)

def loss():
    return (w * 4.0 - 1.0 - 3.0) ** 2          # the same reading, b = -1

for turn in [1, 2, 3]:
    loss().backward()                          # a new graph every time
    print(f"turn {turn}: w.grad = {w.grad.item()}")

w.grad = None
loss().backward()
print("cleared first:", w.grad.item())

once = loss()
once.backward()
try:
    once.backward()
except RuntimeError:
    print("the same graph twice: RuntimeError")` }, output: 'turn 1: w.grad = 16.0\nturn 2: w.grad = 32.0\nturn 3: w.grad = 48.0\ncleared first: 16.0\nthe same graph twice: RuntimeError' },
    { id: 'dl08-e-robot', title: '取書機器人：9 個梯度', description: '用 PyTorch 算 DL05 的網路，再用手寫的規則算一次，逐一比較。', code: { Python: code`import torch

X = torch.tensor([[1.0, 2.0], [3.0, 1.0]])     # distance, floor
t = torch.tensor([[4.0], [13.0]])              # minutes
W1 = torch.tensor([[1.0, 2.0], [1.0, -2.0]], requires_grad=True)
b1 = torch.tensor([[-1.0, 0.0]], requires_grad=True)
W2 = torch.tensor([[2.0], [1.0]], requires_grad=True)
b2 = torch.tensor([[1.0]], requires_grad=True)

h = torch.relu(X @ W1 + b1)
out = h @ W2 + b2
loss = ((out - t) ** 2).mean()
loss.backward()
print("out", out.tolist(), "loss", loss.item())

with torch.no_grad():                          # DL05's rules, by hand
    d2 = 2 * (out - t) / len(X)
    d1 = (d2 @ W2.T) * (h > 0)
    by_hand = {"W1": X.T @ d1, "b1": d1.sum(dim=0, keepdim=True),
               "W2": h.T @ d2, "b2": d2.sum(dim=0, keepdim=True)}

for name, weight in [("W1", W1), ("b1", b1), ("W2", W2), ("b2", b2)]:
    print(name, weight.grad.tolist(), torch.equal(weight.grad, by_hand[name]))` }, output: 'out [[5.0], [11.0]] loss 2.5\nW1 [[-10.0, -6.0], [0.0, -2.0]] True\nb1 [[-2.0, -2.0]] True\nW2 [[-4.0], [-8.0]] True\nb2 [[-1.0]] True' },
    { id: 'dl08-e-xor', title: 'DL06 的樓梯燈，不用自己寫 backward', description: '從 DL06 的起始權重出發，同樣的學習率，訓練 1,000 步。', code: { Python: code`import numpy as np
import torch

X = torch.tensor([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=torch.float64)
t = torch.tensor([[0], [1], [1], [0]], dtype=torch.float64)

rng = np.random.default_rng(1)                 # the first weights of DL06
W1 = torch.from_numpy(rng.uniform(-1, 1, (2, 4))).requires_grad_()
W2 = torch.from_numpy(rng.uniform(-1, 1, (4, 1))).requires_grad_()
b1 = torch.zeros(1, 4, dtype=torch.float64, requires_grad=True)
b2 = torch.zeros(1, 1, dtype=torch.float64, requires_grad=True)
cross_entropy = torch.nn.functional.binary_cross_entropy_with_logits

for step in range(1001):
    z = torch.tanh(X @ W1 + b1) @ W2 + b2      # 1. forward
    loss = cross_entropy(z, t)                 # 2. loss
    if step in [0, 10, 50, 100, 200, 500, 1000]:
        print(f"step {step:4}: loss {loss.item():.4f}")
    loss.backward()                            # 3. backward
    with torch.no_grad():                      # 4. update, not recorded
        for weight in [W1, b1, W2, b2]:
            weight -= 0.5 * weight.grad
            weight.grad = None                 # ready for the next step

p = torch.sigmoid(z.detach()).ravel()
print("p =", p.numpy().round(3).tolist())` }, output: 'step    0: loss 0.7268\nstep   10: loss 0.6915\nstep   50: loss 0.6154\nstep  100: loss 0.2883\nstep  200: loss 0.0495\nstep  500: loss 0.0116\nstep 1000: loss 0.0049\np = [0.001, 0.995, 0.993, 0.007]' },
  ],
  exercises: [
    {
      id: 'dl08-x-offset', title: '每支浮標加自己的校正值',
      statement: '讀入每支浮標的校正值與讀數，用廣播把校正值加到同一支浮標的所有讀數上，印出每支浮標校正後的平均，以及全部讀數的平均。不要寫迴圈來相加。',
      inputFormat: '第一行是浮標數 R 與每支的讀數個數 C。第二行是校正值，每支浮標一個。接著 R 行，每行 C 個讀數。數字以空白分隔。',
      outputFormat: '每支浮標一行 `編號: 平均`，編號從 1 開始；最後一行 `all 全部的平均`。都印到小數第三位，結果是 0 時印 `0.000`。校正值的個數不等於 R 時，只印 `need R offsets, got K`，R 與 K 換成實際的數字。',
      constraints: ['1 ≤ R、C ≤ 100', '使用 float64'],
      samples: [
        { kind: 'normal', input: '3 4\n0.5 -0.5 1\n18 19.5 21 20.5\n17.5 19 20 19.5\n18.5 20 22 21\n', output: '1: 20.250\n2: 18.500\n3: 21.375\nall 20.042', note: '課文裡的三支浮標' },
      ],
      tests: [
        { kind: 'normal', input: '2 3\n-1 2\n4 5 9\n-3 0 1\n', output: '1: 5.000\n2: 1.333\nall 3.167', note: '讀數可以是負的' },
        { kind: 'edge', input: '2 2\n10 0\n1 2\n3 4\n', output: '1: 11.500\n2: 3.500\nall 7.500', note: '兩支浮標、各兩次：校正值寫成 (2,) 不會報錯，卻加到錯的軸，得到 6.500 與 8.500' },
        { kind: 'edge', input: '1 3\n-2\n1 2 3\n', output: '1: 0.000\nall 0.000', note: '只有一支浮標，平均剛好是 0' },
        { kind: 'error', input: '3 2\n1 2\n1 1\n2 2\n3 3\n', output: 'need 3 offsets, got 2', note: '三支浮標，卻只有兩個校正值' },
      ],
      hints: [
        '讀數是 (R, C)，校正值要變成 (R, 1) 才會一列加一個：`offset.reshape(-1, 1)`。',
        '沿著讀數的方向平均是 `mean(dim=1)`。印數值用 `f"{value:z.3f}"`，`z` 讓 `-0.000` 印成 `0.000`。',
        '常見錯誤（測資會抓到）：R 和 C 相等時，忘了 reshape 也不會報錯，答案卻是錯的。',
      ],
      solution: { Python: code`import sys
import torch

lines = [[float(v) for v in line.split()] for line in sys.stdin if line.strip()]
rows = int(lines[0][0])
offset = torch.tensor(lines[1], dtype=torch.float64)

if len(offset) != rows:
    print(f"need {rows} offsets, got {len(offset)}")
else:
    raw = torch.tensor(lines[2:], dtype=torch.float64)
    fixed = raw + offset.reshape(-1, 1)       # (R, C) + (R, 1)
    for i, mean in enumerate(fixed.mean(dim=1).tolist(), start=1):
        print(f"{i}: {mean:z.3f}")
    print(f"all {fixed.mean().item():z.3f}")` },
      judge: 'none',
    },
    {
      id: 'dl08-x-slopes', title: '讓 autograd 算梯度',
      statement: '校正的式子是 w × x + b，損失是所有資料的平均平方誤差。讀入 w、b 與資料，用 autograd 算出損失對 w 與 b 的梯度。先自己手算第一筆測資，再讓程式對答案。',
      inputFormat: '第一行是 w 與 b。之後每行一筆資料：讀數 x 與正確的溫度 t。',
      outputFormat: '三行：`loss`、`dw`、`db`，後面各接一個數字，印到小數第四位，結果是 0 時印 `0.0000`。沒有任何資料時只印 `no data`。',
      constraints: ['0 到 1000 筆資料', '使用 float64'],
      samples: [
        { kind: 'normal', input: '1.5 -1\n4 3\n', output: 'loss 4.0000\ndw 16.0000\ndb 4.0000', note: '課文裡的那一筆讀數' },
      ],
      tests: [
        { kind: 'normal', input: '1.5 -1\n4 3\n2 3\n', output: 'loss 2.5000\ndw 6.0000\ndb 1.0000', note: '兩筆意見相反，取平均。只加總會得到 12 和 2' },
        { kind: 'normal', input: '0 0\n100 1\n200 2\n', output: 'loss 2.5000\ndw -500.0000\ndb -3.0000', note: 'x 很大，w 的梯度也跟著很大' },
        { kind: 'edge', input: '1 1\n1 2\n3 4\n', output: 'loss 0.0000\ndw 0.0000\ndb 0.0000', note: '已經完全準了，梯度都是 0' },
        { kind: 'error', input: '1 0\n', output: 'no data', note: '沒有資料，平均沒有意義' },
      ],
      hints: [
        '只有 w 和 b 需要 `requires_grad=True`，x 和 t 是資料。',
        '先寫 `loss = ((w * x + b - t) ** 2).mean()`，再呼叫 `loss.backward()`，答案在 `w.grad` 和 `b.grad`。',
        '常見錯誤（測資會抓到）：用 `sum()` 而不是 `mean()`；沒有資料時取平均會得到 nan。',
      ],
      solution: { Python: code`import sys
import torch

lines = [[float(v) for v in line.split()] for line in sys.stdin if line.strip()]
w, b = (torch.tensor(v, dtype=torch.float64, requires_grad=True) for v in lines[0])

if len(lines) == 1:
    print("no data")
else:
    x, t = torch.tensor(lines[1:], dtype=torch.float64).T
    loss = ((w * x + b - t) ** 2).mean()
    loss.backward()                           # 往回走的部分交給 PyTorch
    for name, value in [("loss", loss), ("dw", w.grad), ("db", b.grad)]:
        print(f"{name} {value.item():z.4f}")` },
      judge: 'none',
    },
    {
      id: 'dl08-x-fit', title: '校正一支溫度計',
      statement: '從 w ＝ 0、b ＝ 0 開始，用梯度下降找出最好的校正：w × x + b 要接近 t，損失是平均平方誤差。每一步用全部的資料，印出訓練前後的損失，以及最後的 w 與 b。',
      inputFormat: '第一行是學習率與步數。之後每行一筆資料：讀數 x 與正確的溫度 t，至少一筆。',
      outputFormat: '第一行 `loss 訓練前 -> 訓練後`，第二行 `w`，第三行 `b`，數字都印到小數第四位，結果是 0 時印 `0.0000`。學習率太大，最後的損失變成 inf 或 nan 時，只印 `diverged`。',
      constraints: ['1 到 100 筆資料，步數 0 到 2000', '使用 float64'],
      samples: [
        { kind: 'normal', input: '0.1 1\n1 2\n', output: 'loss 4.0000 -> 1.4400\nw 0.4000\nb 0.4000', note: '一筆資料走一步，可以手算' },
      ],
      tests: [
        { kind: 'normal', input: '0.05 500\n1 3\n2 5\n4 9\n', output: 'loss 38.3333 -> 0.0000\nw 2.0000\nb 1.0000', note: '三筆剛好在 2x + 1 上，會走到那裡' },
        { kind: 'normal', input: '0.02 20\n-2 -1\n0 1.5\n3 3\n5 6.5\n', output: 'loss 13.6250 -> 0.5316\nw 1.0607\nb 0.5702', note: '只走 20 步，還在半路上。忘了清掉梯度會差很多' },
        { kind: 'edge', input: '0.1 0\n2 3\n', output: 'loss 9.0000 -> 9.0000\nw 0.0000\nb 0.0000', note: '0 步，什麼都不變' },
        { kind: 'edge', input: '0.1 50\n0 4\n0 2\n', output: 'loss 10.0000 -> 1.0000\nw 0.0000\nb 3.0000', note: 'x 全是 0，w 收不到梯度，b 走向平均 3' },
        { kind: 'error', input: '1 300\n100 50\n200 100\n', output: 'diverged', note: 'x 有幾百，學習率 1 太大，每一步都衝得更遠，直到超出 float64 的範圍' },
      ],
      hints: [
        '迴圈裡四件事：算損失、`backward`、在 `torch.no_grad()` 裡更新、把 `.grad` 清掉。',
        '訓練後的損失要在最後一次更新之後再算一次。',
        '常見錯誤（測資會抓到）：忘了清掉梯度；更新寫在 `no_grad` 外面會報錯；寫成 `w = w - rate * w.grad`，w 變成新的 tensor，下一步的 `w.grad` 就是 None。',
      ],
      solution: { Python: code`import math
import sys
import torch

lines = [[float(v) for v in line.split()] for line in sys.stdin if line.strip()]
rate, steps = lines[0][0], int(lines[0][1])
x, t = torch.tensor(lines[1:], dtype=torch.float64).T
w = torch.zeros((), dtype=torch.float64, requires_grad=True)
b = torch.zeros((), dtype=torch.float64, requires_grad=True)

def loss():
    return ((w * x + b - t) ** 2).mean()

before = loss().item()
for _ in range(steps):
    loss().backward()
    with torch.no_grad():                     # 更新不記進計算圖
        for weight in [w, b]:
            weight -= rate * weight.grad
            weight.grad = None                # 不清掉就會一直累加
after = loss().item()
if not math.isfinite(after):
    print("diverged")
else:
    print(f"loss {before:z.4f} -> {after:z.4f}")
    print(f"w {w.item():z.4f}")
    print(f"b {b.item():z.4f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl08-q-shape', prompt: '`a` 的形狀是 (5, 3)，想讓每一列各加上自己的一個數字，這 5 個數字該是什麼形狀？',
      options: ['(5,)', '(3,)', '(5, 1)', '(1, 5)'],
      answer: 2, explanation: '從最後一個軸往前對：3 配 1，5 配 5，每一列用同一個數字。(5,) 和 (1, 5) 的最後一個軸是 5，配不上 3，會報錯；(3,) 配得上，卻是每一欄加一個數字。',
    },
    {
      id: 'dl08-q-shared', prompt: '`a` 是 NumPy 陣列，`s = torch.from_numpy(a)`。之後執行 `a[0] = 7`，`s[0]` 是多少？',
      options: ['7，因為它們共用記憶體', '原來的值，因為轉換時複製了一份', '會報錯，轉換後不能再改 a', '0'],
      answer: 0, explanation: '`from_numpy` 不複製資料，改一邊另一邊也會變。想要互不影響，用 `torch.tensor(a)`。',
    },
    {
      id: 'dl08-q-none', prompt: '呼叫 `loss.backward()` 之後，`x.grad` 是 None，x 是輸入資料。最可能的原因是什麼？',
      options: ['損失剛好是 0', '梯度剛好是 0', '學習率還沒設定', 'x 沒有標 `requires_grad=True`，這很正常'],
      answer: 3, explanation: 'None 是「沒有算」，和「算出來是 0」不同。資料不需要調整，本來就不用梯度。如果是權重的 `.grad` 變成 None，才要檢查是不是忘了標記。',
    },
    {
      id: 'dl08-q-twice', prompt: '某個權重的正確梯度是 5。訓練迴圈忘了清掉梯度，假設每一步的正確梯度都還是 5，第 4 步更新時用的 `w.grad` 是多少？',
      options: ['5', '20', '625', '0'],
      answer: 1, explanation: '每次 `backward` 都把新的梯度加進 `.grad`，四次就是 5 + 5 + 5 + 5 ＝ 20。步伐愈來愈大，訓練會衝過頭。',
    },
    {
      id: 'dl08-q-nograd', prompt: '下面哪一段「不應該」放進 `torch.no_grad()`？',
      options: ['更新權重', '訓練時的前向與損失', '用驗證資料算準確率', '網站上線後，用模型回答使用者'],
      answer: 1, explanation: '訓練的前向如果不記錄，就沒有計算圖，`backward` 會報錯。其他三件事都不需要梯度，關掉記錄比較快，也省記憶體。',
    },
    {
      id: 'dl08-q-dtype', prompt: '從 NumPy 轉來的資料是 float64，權重是 float32，`X @ W` 報錯。最適合的修正是？',
      options: ['把 `@` 改成 `*`', '把 X 的形狀轉置', '訓練前用 `X = X.float()` 統一成 float32', '把權重的 `requires_grad` 拿掉'],
      answer: 2, explanation: '矩陣乘法要求兩邊 dtype 相同。`*` 是逐格相乘，意思完全不同，不能拿來代替。訓練通常用 float32，所以轉資料。',
    },
    {
      id: 'dl08-q-device', prompt: '程式裡寫了 `x.to("cuda")`，下一行 `x @ W` 卻說兩個 tensor 在不同的地方，而 W 確實已經在 GPU 上。問題在哪裡？',
      options: ['`.to()` 回傳新的 tensor，沒有存回 x', 'x 要先變成 NumPy', 'GPU 不支援矩陣乘法', '要先呼叫 `backward`'],
      answer: 0, explanation: '`.to()` 不會改變原來的 x，要寫 `x = x.to("cuda")`。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      { type: 'graph', id: 'dl08-x-reading', title: '一筆讀數：前向一趟，往回一趟', views: ['backward', 'values', 'check'], graphs: [READING], description: '一次走一條線，走到底就得到 w 與 b 的梯度。PyTorch 記下的就是這張圖。' },
      { type: 'graph', id: 'dl08-x-twice', title: '兩條路，兩份梯度加起來', views: ['backward'], graphs: [TWICE], description: '看 a 先後收到兩份梯度，第二份是加上去的。' },
      { type: 'backprop', id: 'dl08-x-robot', title: '取書機器人的 9 個平均梯度', views: ['update', 'passes', 'check'], net: robot, loss: 'squared', rows: trips, rates: [0.01], description: '按「走 1 步」，「梯度」那一欄就是 PyTorch 會放進 .grad 的數字。' },
      { type: 'backprop', id: 'dl08-x-three', title: '多了一趟：三趟的平均', views: ['update', 'passes'], net: robot, loss: 'squared', rows: three, rates: [0.01], description: '第三趟距離 2、樓層 1，花了 8 分鐘。練習二會用到。' },
    ],
    exercises: [
      {
        id: 'dl08-m-hand', kind: 'table', title: '練習一：先手算，再猜 .grad',
        statement: '換一筆讀數：w ＝ 2、x ＝ 3、b ＝ 1、t ＝ 5，損失是（w × x + b − t）的平方。呼叫 `backward` 之後，下面的梯度各是多少？可以在「一筆讀數」的探索器裡改數字來檢查。',
        blanks: [
          { id: 'l', label: '損失', query: { of: 'graph-value', graph: reading(2, 3, 1, 5), node: 'L' }, answer: 4 },
          { id: 'z', label: 'z.grad（先呼叫過 retain_grad）', query: { of: 'graph-slope', graph: reading(2, 3, 1, 5), node: 'z' }, answer: 4 },
          { id: 'w', label: 'w.grad', query: { of: 'graph-slope', graph: reading(2, 3, 1, 5), node: 'w' }, answer: 12 },
          { id: 'b', label: 'b.grad', query: { of: 'graph-slope', graph: reading(2, 3, 1, 5), node: 'b' }, answer: 4 },
        ],
        hints: ['z ＝ 2 × 3 + 1 ＝ 7，比正確答案多 2。', '平方的局部梯度是 2 ×（z − t）；到 w 還要再乘 x。'],
        explanation: 'z − t ＝ 2，損失是 4，z 的梯度是 2 × 2 ＝ 4。加法把它原封不動送給 b，到 w 要乘上 x：4 × 3 ＝ 12。',
        mistakes: [
          { answer: { l: '4', z: '4', w: '4', b: '4' }, why: 'w 經過乘法，梯度要再乘上 x ＝ 3。' },
          { answer: { l: '4', z: '2', w: '6', b: '2' }, why: '平方的斜率是 2 ×（z − t），不要漏掉 2。' },
        ],
      },
      {
        id: 'dl08-m-three', kind: 'table', title: '練習二：三趟的平均梯度',
        statement: '在自己的電腦上，把機器人範例的 X 加上一列 `[2.0, 1.0]`，t 加上一列 `[8.0]`，再執行一次。沒有安裝 PyTorch 的話，用上面「多了一趟」的探索器，按「走 1 步」，讀出「梯度」那一欄。（誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'd', label: '第 1 層之 1，來自距離：梯度', query: { of: 'weight-slope', net: robot, loss: 'squared', rows: three, layer: 1, neuron: 1, input: 1 }, answer: -9.3333, tolerance: 0.001 },
          { id: 'f', label: '第 1 層之 1，來自樓層：梯度', query: { of: 'weight-slope', net: robot, loss: 'squared', rows: three, layer: 1, neuron: 1, input: 2 }, answer: -1.3333, tolerance: 0.001 },
          { id: 'o', label: '輸出，來自第 1 層之 2：梯度', query: { of: 'weight-slope', net: robot, loss: 'squared', rows: three, layer: 2, neuron: 1, input: 2 }, answer: -6.6667, tolerance: 0.001 },
        ],
        hints: ['程式裡 `len(X)` 會自動變成 3，不用改別的地方。', 'W1 印出來的第一列是距離，第一欄是第 1 層之 1。'],
        explanation: '前兩趟的總和是 −20、0、−16，第三趟再加 −8、−4、−4，除以 3，得到 −9.3333、−1.3333、−6.6667。',
        mistakes: [
          { answer: { d: '-28', f: '-4', o: '-20' }, why: '這是加總。損失取了平均，梯度也要除以 3。' },
          { answer: { d: '-14', f: '-2', o: '-10' }, why: '資料變成三列了，要除以 3，不是 2。' },
        ],
      },
      {
        id: 'dl08-m-where', kind: 'classify', title: '練習三：要不要記錄？',
        statement: '下面每一個東西或動作，在 PyTorch 裡該怎麼處理？',
        categories: ['標上 requires_grad', '放進 torch.no_grad()', '兩個都不用'],
        items: [
          { id: 'dl08-c-weights', text: '要訓練的權重 W1', answer: 0, why: '它是要調整的數字，需要梯度。' },
          { id: 'dl08-c-bias', text: '要訓練的偏差 b2', answer: 0, why: '偏差也是參數。' },
          { id: 'dl08-c-data', text: '建立訓練資料 X', answer: 2, why: '資料不調整，預設就沒有梯度，不用特別處理。' },
          { id: 'dl08-c-update', text: '執行 `W1 -= rate * W1.grad`', answer: 1, why: '更新不是模型的計算；不關掉記錄會報錯。' },
          { id: 'dl08-c-valid', text: '每一輪結束，用驗證資料算損失', answer: 1, why: '只是看成績，不會呼叫 `backward`，記下來只是浪費記憶體。' },
          { id: 'dl08-c-forward', text: '訓練時算 `z = h @ W2 + b2`', answer: 2, why: '就是要讓它被記錄，照常寫就好；W2 已經標過了。' },
        ],
        hints: ['先問：這個數字要不要被調整？', '再問：這段計算之後會不會呼叫 `backward`？'],
        explanation: '要調整的參數才標 `requires_grad`。不會往回走的計算才放進 `no_grad`。資料和訓練的前向都照常寫。',
        mistakes: [
          { answer: { 'dl08-c-weights': '0', 'dl08-c-bias': '0', 'dl08-c-data': '0', 'dl08-c-update': '1', 'dl08-c-valid': '1', 'dl08-c-forward': '2' }, why: '訓練資料不用梯度。標了也不會報錯，只是多算、多占記憶體。' },
          { answer: { 'dl08-c-weights': '0', 'dl08-c-bias': '0', 'dl08-c-data': '2', 'dl08-c-update': '1', 'dl08-c-valid': '1', 'dl08-c-forward': '1' }, why: '訓練的前向不能關掉記錄，不然 `backward` 沒有圖可以走。' },
        ],
      },
    ],
  },
};
