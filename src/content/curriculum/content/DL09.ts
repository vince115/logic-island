import type { LessonContent } from '../schema';
import { mulberry32 } from '@/lib/llm/prng';
import type { MlDataset } from '@/lib/ml/data';
import { roundTo } from '@/lib/ml/strict';
import { shapeOfRows } from '@/lib/ml/learn';
import { drawNet } from '@/lib/ml/train';

const code = String.raw;

/**
 * DL09 PyTorch 模型與訓練迴圈 (python-code + training explorers, deep environment). nn.Module, the five lines of the loop,
 * train and eval, a validation set and the state_dict, on a made-up pottery: a piece stays whole when the heat and the time
 * of its firing make up for each other. The page trains its own small network on 120 pieces, some kept back for validation
 * (DE4's `held`, docs/curriculum/DL4A_TRAINING_LOOP_OPTIMIZERS.md); the programs draw other pieces by the same rule.
 * tests/dl09-facts.test.ts holds the prose to the page's engine, the dl-python job runs the programs.
 */
/** Both gauges are off by up to 0.4: near the edge some pieces are told wrong. */
const firings = (count: number, seed: number) => {
  const u = mulberry32(seed);
  return Array.from({ length: count }, () => { const heat = 4 * u() - 2, time = 4 * u() - 2; return [roundTo(heat + 0.4 * (2 * u() - 1), 2), roundTo(time + 0.4 * (2 * u() - 1), 2), Math.abs(heat + time) < 1.1 ? '完好' : '裂開']; });
};
const kiln: MlDataset = {
  id: 'dl09-kiln', title: '120 件陶器', note: '每一列是一件陶器：窯溫與燒的時間比標準多或少多少，以及出窯時的樣子；',
  columns: [{ id: 'heat', label: '溫度差', type: 'number', unit: '10°C', decimals: 2 }, { id: 'time', label: '時間差', type: 'number', unit: '小時', decimals: 2 }, { id: 'piece', label: '出窯', type: 'category', values: ['裂開', '完好'] }],
  rows: firings(120, 4),
};
const from = { dataset: 'dl09-kiln', columns: ['heat', 'time'] as [string, string], target: 'piece' }, few = { rows: 90, seed: 1 };
const FEW = { ...from, hidden: [16], activation: 'tanh' as const, init: 'xavier' as const, weightSeed: 1, held: few, spec: { rate: 0.3, batch: 10, epochs: 600, seed: 1 } };
const wide = drawNet(shapeOfRows(['a', 'b', 'c', 'd'], [8], 'tanh'), 'zero', 1), deep = drawNet(shapeOfRows(['a', 'b', 'c'], [8, 4], 'tanh'), 'zero', 1);

export const DL09: LessonContent = {
  lessonId: 'DL09',
  motivation: '陶藝教室的窯燒一次要十幾個小時，開窯才知道作品有沒有裂。老師發現溫度低一點、多燒一會兒也行，兩個剛好互補就沒事，可是溫度計和計時都不太準。能不能在開窯之前先猜？DL08 的網路要自己宣告每個權重、自己更新、自己清梯度，換個大小就要改好幾行。這一課把權重收進模型、把更新交給最佳化器，寫出完整的訓練迴圈，用沒看過的作品檢查它，最後把練好的模型存起來。',
  sections: [
    {
      id: 'dl09-module', title: 'nn.Module：權重收在模型裡',
      blocks: [
        { type: 'p', text: '`nn.Module` 是 PyTorch 所有模型的共同基礎。自己的模型要寫兩個函式：`__init__` 說明有哪些層，`forward` 說明資料怎麼走過去。`nn.Linear(2, 8)` 就是一層全部相連的神經元：2 個輸入、8 個輸出，權重和偏差都幫你建好，也已經標上 `requires_grad`。' },
        { type: 'example', id: 'dl09-e-module' },
        { type: 'p', text: '幾件事要會看。`super().__init__()` 一定要先寫，不然 PyTorch 沒有地方登記裡面的層，設定第一層時就會報錯。呼叫模型時寫 `model(x)`，不要直接寫 `model.forward(x)`。`nn.Linear` 的權重形狀是（輸出, 輸入），所以是 (8, 2)，和 DL01 一樣一列是一個神經元，和 DL08 的 W1 剛好轉置。' },
        { type: 'p', text: '33 個參數這樣來：第一層 2 × 8 個權重加 8 個偏差，第二層 8 × 1 個權重加 1 個偏差。`model.parameters()` 會把它們全部列出來，等一下直接交給最佳化器。如果 `forward` 只是一層接一層，可以改用 `nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 1))`，不用自己寫類別，名字會變成 `0.weight`、`0.bias`、`2.weight`、`2.bias`；1 是 `nn.Tanh`，沒有參數。' },
        { type: 'callout', tone: 'note', title: '一開始的權重', text: '`nn.Linear` 會自己抽起始權重，範圍隨輸入個數變小，和 DL07 說的是同一個道理。先呼叫 `torch.manual_seed(0)`，每次執行才會抽到一樣的。' },
      ],
    },
    {
      id: 'dl09-loop', title: '訓練迴圈就是這五行',
      blocks: [
        { type: 'p', text: '先在頁面上訓練一次。每個點是一件陶器，橫軸是溫度比標準高或低多少，直軸是時間多燒或少燒多少。完好的在中間斜斜的一條帶子裡，一條直線切不出來，所以需要隱藏層。按「開始訓練」，再把隱藏層改成 2 個或沒有隱藏層比較看看：' },
        { type: 'example', id: 'dl09-x-first' },
        { type: 'p', text: '隱藏層 8 個時，120 件裡對了 108 件。剩下的多半在帶子的邊緣：溫度計和計時都有誤差，同樣的讀數，有的完好、有的裂開。PyTorch 的程式用同樣的規則另外抽了 120 件，所以損失和頁面不同；對的件數剛好也是 108，只是巧合：' },
        { type: 'example', id: 'dl09-e-loop' },
        { type: 'p', text: '迴圈裡的五行，以後每個模型都一樣：前向、損失、清梯度、反向、更新。`optimizer.step()` 取代了 DL08 的 `weight -= rate * weight.grad`，也自己關掉了紀錄，不必寫 `no_grad`。33 個參數也好，3,300 萬個也好，這一行都不用改。`zero_grad` 放在 `backward` 之前的任何地方都可以，重點是每次反向之前，上一批的梯度已經清掉。' },
        { type: 'table', head: ['損失函數物件', '什麼時候用', '模型的輸出與答案'], rows: [
          ['`nn.BCEWithLogitsLoss()`', '二選一', '每列一個分數；答案是 0.0 或 1.0，形狀要和分數一樣，例如都是 (120, 1)'],
          ['`nn.CrossEntropyLoss()`', '很多類選一個', '每列、每類一個分數，形狀 (列數, 類別數)；答案是類別的編號，整數，形狀 (列數,)'],
          ['`nn.MSELoss()`', '預測數字', '兩邊形狀要一樣；不一樣時只給警告，然後照廣播的規則硬算'],
        ] },
        { type: 'p', text: '前兩個都直接吃分數（logits），裡面已經包含 sigmoid 或 softmax，模型最後不要再加一次。分數大於 0，就等於機率大於 0.5，所以算對了幾件時，直接看 `score > 0`。' },
      ],
    },
    {
      id: 'dl09-forget', title: '少寫一行，不一定會報錯',
      blocks: [
        { type: 'p', text: '這五行少了哪一行，程式都照樣跑完。下面故意各漏掉一行，比較損失：' },
        { type: 'example', id: 'dl09-e-forget' },
        { type: 'table', head: ['漏掉', '看到什麼', '原因'], rows: [
          ['`backward`', '損失完全不動', '沒有梯度，`step` 沒有東西可以用'],
          ['`step`', '損失完全不動', '梯度算了，卻沒有更新'],
          ['`zero_grad`', '這一次損失還降得比較快；學習率一大就失控', '每一步都用從頭累加到現在的梯度，步伐愈來愈不受控制'],
        ] },
        { type: 'p', text: '前兩種很好認：損失一個數字都沒變。漏掉 `zero_grad` 才麻煩。這個例子的學習率 0.5 剛好不大，累加的梯度讓它衝得比較快，看起來反而更好。把學習率改成 8，五行都有的版本還撐得住，漏掉的版本最後比一開始還糟。換一份資料、換一個學習率，結果就不一樣，所以不能靠「損失有在降」來判斷迴圈寫對了。' },
      ],
    },
    {
      id: 'dl09-valid', title: '留一些沒看過的資料：驗證集',
      blocks: [
        { type: 'p', text: '訓練損失只說明模型有多會回答看過的題目。要知道它會不會處理新的作品，就得留一部分資料不拿來訓練，這一部分叫驗證集。下面的網路只從 80 件學，另外 40 件（空心的點）只用來檢查。' },
        { type: 'example', id: 'dl09-x-held' },
        { type: 'p', text: '到第 300 輪，訓練損失是 0.134，還在往下；驗證損失最低是第 90 輪的 0.275，之後慢慢升回 0.319。模型開始記住那 80 件的誤差，而那些誤差對新的作品沒有幫助。這就是過度擬合，ML06 的多項式也遇過。' },
        { type: 'p', text: '訓練資料愈少、網路愈大，愈容易發生。下面只給 30 件訓練，用 16 個隱藏神經元，其他 90 件當驗證：' },
        { type: 'example', id: 'dl09-x-few' },
        { type: 'p', text: '訓練的 30 件最後全對，損失只剩 0.011，看起來很完美。90 件驗證資料卻只對了 68 件，驗證損失從第 102 輪的 0.438 一路升到 0.883，是最低時的兩倍。只看訓練損失，完全看不出來。' },
        { type: 'callout', tone: 'note', title: '驗證集也會用舊', text: '你會看著驗證損失挑輪數、挑大小，挑久了，等於也在配合它。正式比較模型時，還要另外留一份從頭到尾沒看過的測試集，只在最後用一次，規則和 ML04 一樣。' },
      ],
    },
    {
      id: 'dl09-modes', title: 'train()、eval() 與不記錄',
      blocks: [
        { type: 'p', text: '有些層在訓練和使用時的行為不同。例如 `nn.Dropout(0.5)` 訓練時會隨機關掉一半的神經元，真正使用時則全部打開。模型怎麼知道現在是哪一種？要你告訴它：`model.train()` 切到訓練模式，`model.eval()` 切到評估模式。新建立的模型是訓練模式。' },
        { type: 'example', id: 'dl09-e-modes' },
        { type: 'p', text: '訓練模式下，同一筆資料問兩次，答案不同；評估模式下相同。注意第四行：`eval()` 沒有關掉梯度的紀錄。那是另一個開關，要用 `torch.no_grad()`，或是更省的 `torch.inference_mode()`，它產生的結果之後不能再拿去反向。驗證時兩個都要：' },
        { type: 'table', head: ['', '改變什麼', '忘了會怎樣'], rows: [
          ['`model.eval()`', 'dropout 這類的層改用評估的算法', '驗證的數字忽高忽低，或平白變差'],
          ['`torch.inference_mode()`', '不記錄計算圖', '答案一樣，但是比較慢，也比較占記憶體'],
          ['驗證完回到 `model.train()`', '恢復訓練的算法', '第二輪起，dropout 就一直關著'],
        ] },
        { type: 'p', text: '燒窯的網路沒有 dropout，兩種模式的答案一樣。還是要養成習慣每次都寫：之後換了模型，迴圈不用改。' },
      ],
    },
    {
      id: 'dl09-save', title: '把權重存起來：state_dict',
      blocks: [
        { type: 'p', text: '`model.state_dict()` 是一個字典，名字對到權重。存檔時存它，不要存整個模型：整個模型的檔案綁住程式碼的位置，而且 `torch.load` 預設只肯讀權重，因為讀整個物件等於執行檔案裡的程式，來路不明的檔案很危險。要用時，先用程式建一個同樣大小的模型，再把權重放進去。' },
        { type: 'example', id: 'dl09-e-save' },
        { type: 'p', text: '讀回來之後，兩個模型的答案完全相同。放進 16 個隱藏神經元的模型就報錯，因為形狀對不上。檔案裡只有數字，沒有「幾層、用 tanh 還是 ReLU」，這些要靠你的程式記得。' },
        { type: 'p', text: '最後兩行是一個安靜的陷阱。`state_dict()` 給的是和模型共用的記憶體，不是複製品，DL08 的 `from_numpy` 也是這樣。想在記憶體裡留住「目前最好的權重」，每個都要 `clone()`，不然它會跟著訓練一起變，最後留下的只是最後一輪。' },
        { type: 'callout', tone: 'note', title: '想中斷之後接著練', text: '只存模型不夠，最佳化器也可能有自己的狀態。把 `{"model": model.state_dict(), "optimizer": optimizer.state_dict(), "epoch": epoch}` 一起存，回來時兩個都用 `load_state_dict` 放回去。' },
      ],
    },
    {
      id: 'dl09-full', title: '放在一起',
      blocks: [
        { type: 'p', text: '這是完整的版本：30 件訓練、90 件驗證、一批 10 件。每一輪訓練完就驗證，驗證損失創新低就把權重留下來，最後換回最好的那一組。' },
        { type: 'example', id: 'dl09-e-full' },
        { type: 'p', text: '訓練損失一路降到 0.122，驗證損失卻在第 142 輪之後回升。最後一輪的模型在 90 件裡對了 78 件；換回第 142 輪的權重，對 81 件，損失也從 0.524 回到 0.275。多練的 458 輪不但沒有幫助，還變差了一點。' },
        { type: 'p', text: '最好的輪數是照著驗證集挑的，所以 81 件這個成績會稍微偏樂觀。換一個種子，起始權重和每一批的順序都會變，最好的輪數也會不同。重要的是做法，不是 142 這個數字。' },
      ],
    },
  ],
  examples: [
    { id: 'dl09-e-module', title: '一個有隱藏層的模型', description: '用類別定義模型，印出它的結構、每個參數的名字與形狀，以及參數的總數。', code: { Python: code`import torch
from torch import nn

class KilnNet(nn.Module):
    def __init__(self, hidden):
        super().__init__()
        self.hidden = nn.Linear(2, hidden)       # 2 inputs -> hidden neurons
        self.out = nn.Linear(hidden, 1)          # hidden neurons -> 1 score

    def forward(self, x):
        return self.out(torch.tanh(self.hidden(x)))

torch.manual_seed(0)
model = KilnNet(8)
print(model)
for name, weight in model.named_parameters():
    print(f"{name:13} {str(tuple(weight.shape)):7} {weight.requires_grad}")
print("parameters:", sum(weight.numel() for weight in model.parameters()))
print("5 pieces in, scores out:", tuple(model(torch.zeros(5, 2)).shape))` }, output: 'KilnNet(\n  (hidden): Linear(in_features=2, out_features=8, bias=True)\n  (out): Linear(in_features=8, out_features=1, bias=True)\n)\nhidden.weight (8, 2)  True\nhidden.bias   (8,)    True\nout.weight    (1, 8)  True\nout.bias      (1,)    True\nparameters: 33\n5 pieces in, scores out: (5, 1)' },
    { id: 'dl09-e-loop', title: '用完整的五行訓練', description: '120 件陶器一次算完，訓練 300 輪，每 50 輪看一次損失與對了幾件。', code: { Python: code`import numpy as np
import torch
from torch import nn

rng = np.random.default_rng(4)
true = rng.uniform(-2, 2, (120, 2))              # heat and time, off the recipe
whole = np.abs(true.sum(axis=1)) < 1.1           # one makes up for the other
seen = true + rng.uniform(-0.4, 0.4, (120, 2))   # the gauges are not exact
X = torch.tensor(seen, dtype=torch.float32)
t = torch.tensor(whole, dtype=torch.float32).reshape(-1, 1)

torch.manual_seed(0)
model = nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 1))
loss_of = nn.BCEWithLogitsLoss()
optimizer = torch.optim.SGD(model.parameters(), lr=0.5)

for epoch in range(301):
    score = model(X)                             # 1. forward
    loss = loss_of(score, t)                     # 2. loss
    if epoch % 50 == 0:
        right = ((score > 0) == (t == 1)).sum().item()
        print(f"epoch {epoch:3}: loss {loss.item():.3f}, {right} of {len(X)} right")
    optimizer.zero_grad()                        # 3. clear the old gradients
    loss.backward()                              # 4. backward
    optimizer.step()                             # 5. update every weight` }, output: 'epoch   0: loss 0.682, 61 of 120 right\nepoch  50: loss 0.427, 105 of 120 right\nepoch 100: loss 0.291, 108 of 120 right\nepoch 150: loss 0.258, 108 of 120 right\nepoch 200: loss 0.245, 108 of 120 right\nepoch 250: loss 0.236, 108 of 120 right\nepoch 300: loss 0.230, 108 of 120 right' },
    { id: 'dl09-e-forget', title: '故意漏掉一行', description: '從同樣的起始權重出發，各漏掉一行，比較開始與最後的損失；再把學習率改成 8。', code: { Python: code`import numpy as np
import torch
from torch import nn

rng = np.random.default_rng(4)
true = rng.uniform(-2, 2, (120, 2))              # heat and time, off the recipe
whole = np.abs(true.sum(axis=1)) < 1.1           # one makes up for the other
seen = true + rng.uniform(-0.4, 0.4, (120, 2))   # the gauges are not exact
X = torch.tensor(seen, dtype=torch.float32)
t = torch.tensor(whole, dtype=torch.float32).reshape(-1, 1)

def train(rate=0.5, zero_grad=True, backward=True, step=True):
    torch.manual_seed(0)
    model = nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 1))
    loss_of = nn.BCEWithLogitsLoss()
    optimizer = torch.optim.SGD(model.parameters(), lr=rate)
    losses = []
    for epoch in range(301):
        loss = loss_of(model(X), t)
        losses.append(loss.item())
        if zero_grad:
            optimizer.zero_grad()
        if backward:
            loss.backward()
        if step:
            optimizer.step()
    return losses

for name, left_out in [("all five lines", {}), ("no zero_grad", {"zero_grad": False}),
                       ("no backward", {"backward": False}), ("no step", {"step": False})]:
    losses = train(**left_out)
    print(f"{name:14}  loss {losses[0]:.3f} -> {losses[-1]:.3f}")

for name, left_out in [("all five lines", {}), ("no zero_grad", {"zero_grad": False})]:
    losses = train(rate=8, **left_out)
    print(f"rate 8, {name:14}  worse than at the start? {losses[-1] > losses[0]}")` }, output: 'all five lines  loss 0.682 -> 0.230\nno zero_grad    loss 0.682 -> 0.148\nno backward     loss 0.682 -> 0.682\nno step         loss 0.682 -> 0.682\nrate 8, all five lines  worse than at the start? False\nrate 8, no zero_grad    worse than at the start? True' },
    { id: 'dl09-e-modes', title: '兩個不同的開關', description: '有 dropout 的模型，在訓練與評估模式下各問兩次同樣的問題，再看有沒有被記錄。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
model = nn.Sequential(nn.Linear(2, 100), nn.Tanh(), nn.Dropout(0.5), nn.Linear(100, 1))
x = torch.tensor([[0.5, -0.2]])

print("a new model is in training mode:", model.training)
print("train(): the same answer twice?", torch.equal(model(x), model(x)))

model.eval()
print("eval():  the same answer twice?", torch.equal(model(x), model(x)))
print("eval():  still recorded for backward?", model(x).requires_grad)
with torch.inference_mode():
    print("inference_mode(): recorded?", model(x).requires_grad)

model.train()
print("back in training mode:", model.training, model[2].training)` }, output: 'a new model is in training mode: True\ntrain(): the same answer twice? False\neval():  the same answer twice? True\neval():  still recorded for backward? True\ninference_mode(): recorded? False\nback in training mode: True True' },
    { id: 'dl09-e-save', title: '存檔、讀回與複製', description: '把權重存成檔案，讀進另一個模型；放進大小不同的模型；再看 `state_dict()` 會不會跟著變。', code: { Python: code`from pathlib import Path
from tempfile import TemporaryDirectory
import torch
from torch import nn

def new_model(hidden=8):
    return nn.Sequential(nn.Linear(2, hidden), nn.Tanh(), nn.Linear(hidden, 1))

torch.manual_seed(0)
model, x = new_model(), torch.tensor([[0.5, -0.2]])
print("in the state_dict:", list(model.state_dict()))

with TemporaryDirectory() as folder:             # your own program: a file you keep
    path = Path(folder) / "kiln.pt"
    torch.save(model.state_dict(), path)
    other = new_model()                          # other first weights
    print("before loading, the same answer?", torch.equal(model(x), other(x)))
    other.load_state_dict(torch.load(path))
    print("after loading, the same answer? ", torch.equal(model(x), other(x)))
    try:
        new_model(hidden=16).load_state_dict(torch.load(path))
    except RuntimeError:
        print("into a wider model: RuntimeError")

linked = model.state_dict()                      # the same memory as the model
copied = {name: value.clone() for name, value in linked.items()}
with torch.no_grad():
    model[2].bias += 1                           # as if training went on
print("state_dict() moved along?", torch.equal(linked["2.bias"], model[2].bias))
print("the clone moved along?   ", torch.equal(copied["2.bias"], model[2].bias))` }, output: 'in the state_dict: [\'0.weight\', \'0.bias\', \'2.weight\', \'2.bias\']\nbefore loading, the same answer? False\nafter loading, the same answer?  True\ninto a wider model: RuntimeError\nstate_dict() moved along? True\nthe clone moved along?    False' },
    { id: 'dl09-e-full', title: '訓練、驗證、留下最好的', description: '只用 30 件訓練，每一輪都驗證，最後換回驗證損失最低的權重。', code: { Python: code`import numpy as np
import torch
from torch import nn

rng = np.random.default_rng(4)
true = rng.uniform(-2, 2, (120, 2))              # heat and time, off the recipe
whole = np.abs(true.sum(axis=1)) < 1.1           # one makes up for the other
seen = true + rng.uniform(-0.4, 0.4, (120, 2))   # the gauges are not exact
X = torch.tensor(seen, dtype=torch.float32)
t = torch.tensor(whole, dtype=torch.float32).reshape(-1, 1)
X_train, t_train, X_valid, t_valid = X[:30], t[:30], X[30:], t[30:]
loss_of = nn.BCEWithLogitsLoss()

def evaluate(model, X, t):
    model.eval()
    with torch.inference_mode():
        score = model(X)
        return loss_of(score, t).item(), ((score > 0) == (t == 1)).sum().item()

torch.manual_seed(0)
model = nn.Sequential(nn.Linear(2, 16), nn.Tanh(), nn.Linear(16, 1))
optimizer = torch.optim.SGD(model.parameters(), lr=0.3)
best = {"epoch": 0, "loss": float("inf")}

for epoch in range(1, 601):
    model.train()
    for rows in torch.randperm(30).split(10):    # a new order, 10 rows at a time
        loss = loss_of(model(X_train[rows]), t_train[rows])
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    valid, right = evaluate(model, X_valid, t_valid)
    if valid < best["loss"]:
        best = {"epoch": epoch, "loss": valid,
                "weights": {name: value.clone() for name, value in model.state_dict().items()}}
    if epoch in [1, 20, 50, 100, 200, 400, 600]:
        print(f"epoch {epoch:3}: train {evaluate(model, X_train, t_train)[0]:.3f}, valid {valid:.3f}, {right} of 90 right")

print(f"last epoch: {right} of 90 right")
model.load_state_dict(best["weights"])
print(f"best epoch {best['epoch']}: valid {best['loss']:.3f}, {evaluate(model, X_valid, t_valid)[1]} of 90 right")` }, output: 'epoch   1: train 0.674, valid 0.674, 47 of 90 right\nepoch  20: train 0.529, valid 0.516, 74 of 90 right\nepoch  50: train 0.372, valid 0.333, 81 of 90 right\nepoch 100: train 0.310, valid 0.282, 81 of 90 right\nepoch 200: train 0.212, valid 0.296, 81 of 90 right\nepoch 400: train 0.141, valid 0.426, 81 of 90 right\nepoch 600: train 0.122, valid 0.524, 78 of 90 right\nlast epoch: 78 of 90 right\nbest epoch 142: valid 0.275, 81 of 90 right' },
  ],
  exercises: [
    {
      id: 'dl09-x-count', title: '照大小建立模型',
      statement: '讀入每一層的大小，用 `nn.Linear` 與 `nn.ReLU` 建立模型，印出每個參數的名字與形狀，最後印出參數總數。兩個 `nn.Linear` 之間放一個 ReLU，最後一層後面不放。',
      inputFormat: '一行整數：輸入的個數、每個隱藏層的大小、輸出的個數。',
      outputFormat: '每個參數一行：名字與形狀的每個數字，用空白分隔，順序和 `named_parameters()` 相同；最後一行 `total 總數`。少於兩個數字時，只印 `need at least 2 sizes`。',
      constraints: ['每一層 1 到 256', '最多 8 個數字', '用 `nn.Sequential`，名字才會是 `0.weight` 這種樣子'],
      samples: [
        { kind: 'normal', input: '2 8 1\n', output: '0.weight 8 2\n0.bias 8\n2.weight 1 8\n2.bias 1\ntotal 33', note: '課文裡的燒窯模型' },
      ],
      tests: [
        { kind: 'normal', input: '4 16 16 3\n', output: '0.weight 16 4\n0.bias 16\n2.weight 16 16\n2.bias 16\n4.weight 3 16\n4.bias 3\ntotal 403', note: '兩個隱藏層、三個輸出。編號跳過 ReLU，所以是 0、2、4' },
        { kind: 'edge', input: '3 1\n', output: '0.weight 1 3\n0.bias 1\ntotal 4', note: '沒有隱藏層，也就沒有 ReLU' },
        { kind: 'edge', input: '1 1 1\n', output: '0.weight 1 1\n0.bias 1\n2.weight 1 1\n2.bias 1\ntotal 4', note: '最小的隱藏層' },
        { kind: 'error', input: '5\n', output: 'need at least 2 sizes', note: '只有一個數字，建不出任何一層' },
      ],
      hints: [
        '`zip(sizes, sizes[1:])` 會給出每一層的輸入與輸出個數。',
        '先把層放進一個 list，再用 `nn.Sequential(*layers)` 建模型。`weight.numel()` 是一個參數有幾個數字。',
        '常見錯誤（測資會抓到）：最後多放了一個 ReLU 不會改變參數，可是分數再也不會是負的；忘了算偏差，總數會太小。',
      ],
      solution: { Python: code`import sys
from torch import nn

sizes = [int(v) for v in sys.stdin.read().split()]
if len(sizes) < 2:
    print("need at least 2 sizes")
else:
    layers = []
    for before, after in zip(sizes, sizes[1:]):
        layers += [nn.Linear(before, after), nn.ReLU()]
    model = nn.Sequential(*layers[:-1])          # 輸出層後面不加 ReLU
    for name, weight in model.named_parameters():
        print(name, *weight.shape)
    print("total", sum(weight.numel() for weight in model.parameters()))` },
      judge: 'none',
    },
    {
      id: 'dl09-x-evaluate', title: '分批驗證',
      statement: '驗證資料太大時，也要分批算。已知一層 `nn.Linear` 的權重，分批算出所有資料的平均損失（二選一的交叉熵）與答對的列數。分數大於 0 才算猜 1。',
      inputFormat: '第一行是一批幾列。第二行是權重，每個輸入一個，最後一個數字是偏差。之後每行一筆資料：每個輸入的值，最後是答案 0 或 1。',
      outputFormat: '第一行 `loss` 與平均損失，印到小數第四位；第二行 `right 答對 of 總數`。沒有資料時只印 `no data`。',
      constraints: ['最後一批可能比較小', '使用 float64', '用 `model.eval()` 與 `torch.inference_mode()`'],
      samples: [
        { kind: 'normal', input: '2\n1 -1 0\n2 0 1\n0 1 1\n3 1 0\n', output: 'loss 1.1890\nright 1 of 3', note: '三列分成 2 + 1。把兩批的平均再平均，會得到 1.4235' },
      ],
      tests: [
        { kind: 'normal', input: '3\n2 0\n1 1\n-1 0\n0.5 0\n-2 1\n', output: 'loss 1.3963\nright 2 of 4', note: '一個輸入，四列分成 3 + 1' },
        { kind: 'edge', input: '10\n0 0\n1 1\n2 0\n', output: 'loss 0.6931\nright 1 of 2', note: '一批比資料還大；分數都剛好是 0，要猜 0，損失是 ln 2' },
        { kind: 'edge', input: '1\n1 0\n100 1\n-100 1\n', output: 'loss 50.0000\nright 1 of 2', note: '分數很極端。先算機率再取對數，會得到 inf' },
        { kind: 'error', input: '4\n1 2 3\n', output: 'no data', note: '沒有任何資料' },
      ],
      hints: [
        '`X.split(size)` 會切成一批一批，最後一批可以比較小。',
        '用 `nn.BCEWithLogitsLoss(reduction="sum")` 先加總，全部算完再除以總列數。',
        '在 `torch.no_grad()` 裡用 `model.weight.copy_(...)`，把讀到的權重放進模型。',
        '常見錯誤（測資會抓到）：把每一批的平均再取平均，最後那一小批的每一列就占了太多分量。',
      ],
      solution: { Python: code`import sys
import torch
from torch import nn

lines = [[float(v) for v in line.split()] for line in sys.stdin if line.strip()]
size, weights, rows = int(lines[0][0]), lines[1], lines[2:]
if not rows:
    print("no data")
else:
    data = torch.tensor(rows, dtype=torch.float64)
    X, t = data[:, :-1], data[:, -1:]
    model = nn.Linear(X.shape[1], 1, dtype=torch.float64)
    with torch.no_grad():
        model.weight.copy_(torch.tensor([weights[:-1]], dtype=torch.float64))
        model.bias.copy_(torch.tensor(weights[-1:], dtype=torch.float64))
    loss_of = nn.BCEWithLogitsLoss(reduction="sum")     # 先加總，最後才除以列數

    model.eval()
    total = right = 0
    with torch.inference_mode():
        for X_part, t_part in zip(X.split(size), t.split(size)):
            score = model(X_part)
            total += loss_of(score, t_part).item()
            right += ((score > 0) == (t_part == 1)).sum().item()
    print(f"loss {total / len(X):.4f}")
    print(f"right {right} of {len(X)}")` },
      judge: 'none',
    },
    {
      id: 'dl09-x-best', title: '留下驗證最好的權重',
      statement: '模型是一層 `nn.Linear(1, 1)`，從 w ＝ 0、b ＝ 0 開始，用平均平方誤差與 SGD 訓練，每一輪用全部的訓練資料更新一次。每一輪之後算驗證損失，最後換回驗證損失最低的權重。還沒訓練時是第 0 輪，也算在內；一樣低時留下比較早的。',
      inputFormat: '第一行是學習率、輪數與訓練資料的筆數 N。之後每行一筆 x 與 t：前 N 筆是訓練資料，其餘是驗證資料，兩邊都至少一筆。',
      outputFormat: '三行：`best epoch 輪數: 驗證損失`、`last epoch 輪數: 驗證損失`、`w 數值 b 數值`。最後一行是換回之後的權重。小數都印到第四位，結果是 0 時印 `0.0000`。',
      constraints: ['輪數 0 到 1000', '使用 float64'],
      errorPolicy: '題目保證格式正確，訓練與驗證資料都至少一筆；只需要處理 0 輪的情形。',
      samples: [
        { kind: 'normal', input: '0.1 1 1\n1 2\n2 2\n', output: 'best epoch 1: 0.6400\nlast epoch 1: 0.6400\nw 0.4000 b 0.4000', note: '走一步，可以手算：w 和 b 都變成 0.4' },
      ],
      tests: [
        { kind: 'normal', input: '0.1 60 2\n1 1\n2 4\n1 1.5\n2 3\n', output: 'best epoch 2: 0.0549\nlast epoch 60: 0.2663\nw 1.2000 b 0.6300', note: '訓練資料比較陡，練到後來，驗證反而變差' },
        { kind: 'normal', input: '0.1 30 2\n0 1\n1 3\n2 5\n3 7\n', output: 'best epoch 30: 0.3670\nlast epoch 30: 0.3670\nw 1.6890 b 1.1920', note: '兩邊都在 2x + 1 上，愈練愈好，最後一輪最好' },
        { kind: 'edge', input: '0.1 5 1\n1 1\n1 -1\n', output: 'best epoch 0: 1.0000\nlast epoch 5: 3.6950\nw 0.0000 b 0.0000', note: '訓練和驗證說的相反，還沒練的最好' },
        { kind: 'edge', input: '0.1 0 1\n1 2\n3 1\n', output: 'best epoch 0: 1.0000\nlast epoch 0: 1.0000\nw 0.0000 b 0.0000', note: '0 輪，最好和最後是同一個' },
      ],
      hints: [
        '進入迴圈之前先驗證一次，當作第 0 輪。',
        '只有「比目前最低的更低」才換，不要用 `<=`。',
        '常見錯誤（測資會抓到）：`best = model.state_dict()` 沒有複製，換回來的其實是最後一輪的權重。每個值都要 `clone()`。',
      ],
      solution: { Python: code`import sys
import torch
from torch import nn

lines = [[float(v) for v in line.split()] for line in sys.stdin if line.strip()]
rate, epochs, count = lines[0][0], int(lines[0][1]), int(lines[0][2])
data = torch.tensor(lines[1:], dtype=torch.float64)
x, t = data[:, :1], data[:, 1:]
x_train, t_train, x_valid, t_valid = x[:count], t[:count], x[count:], t[count:]

model = nn.Linear(1, 1, dtype=torch.float64)
nn.init.zeros_(model.weight)
nn.init.zeros_(model.bias)
loss_of = nn.MSELoss()
optimizer = torch.optim.SGD(model.parameters(), lr=rate)

def validate():
    model.eval()
    with torch.inference_mode():
        return loss_of(model(x_valid), t_valid).item()

def copy():
    return {name: value.clone() for name, value in model.state_dict().items()}

best, best_epoch, weights = validate(), 0, copy()
for epoch in range(1, epochs + 1):
    model.train()
    loss = loss_of(model(x_train), t_train)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()
    now = validate()
    if now < best:                                # 一樣好時，留下比較早的
        best, best_epoch, weights = now, epoch, copy()

last = validate()
model.load_state_dict(weights)
print(f"best epoch {best_epoch}: {best:.4f}")
print(f"last epoch {epochs}: {last:.4f}")
print(f"w {model.weight.item():z.4f} b {model.bias.item():z.4f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl09-q-shape', prompt: '`nn.Linear(5, 3)` 的權重是什麼形狀？一共有幾個參數？',
      options: ['(5, 3)，15 個', '(3, 5)，18 個', '(3, 5)，15 個', '(5, 3)，20 個'],
      answer: 1, explanation: '形狀是（輸出, 輸入），一列是一個輸出神經元。權重 3 × 5 ＝ 15 個，再加 3 個偏差，一共 18 個。',
    },
    {
      id: 'dl09-q-still', prompt: '訓練了 100 輪，損失從頭到尾一模一樣，連小數最後一位都沒變。最先該檢查什麼？',
      options: ['學習率是不是有點小', '資料是不是太少', '隱藏層是不是不夠大', '`backward` 和 `step` 是不是漏了一個'],
      answer: 3, explanation: '學習率小，損失還是會動一點點。完全不動，代表權重根本沒有更新：不是沒有梯度，就是沒有呼叫 `step`。',
    },
    {
      id: 'dl09-q-softmax', prompt: '分成三類的模型，用 `nn.CrossEntropyLoss()` 訓練。模型的最後一層該怎麼寫？',
      options: ['`nn.Linear(n, 3)`，後面不加東西', '`nn.Linear(n, 3)` 加 softmax', '`nn.Linear(n, 1)` 加 sigmoid', '`nn.Linear(n, 1)`，輸出 0、1、2'],
      answer: 0, explanation: '`CrossEntropyLoss` 吃的是分數，裡面已經有 softmax。再加一次不會報錯，但是分數都被壓在 0 和 1 之間，會學得又慢又差。',
    },
    {
      id: 'dl09-q-eval', prompt: '同事說：「驗證前我呼叫了 `model.eval()`，所以不會記錄計算圖，也不占記憶體。」對嗎？',
      options: ['對，`eval()` 就是關掉梯度', '對，但是只有在 GPU 上才這樣', '不對，`eval()` 只改變 dropout 這類層的行為，不記錄要另外用 `inference_mode` 或 `no_grad`', '不對，要把 `requires_grad` 全部改成 False 才能驗證'],
      answer: 2, explanation: '兩個是不同的開關。`eval()` 改的是怎麼算，`inference_mode` 改的是記不記錄。驗證時兩個都要。',
    },
    {
      id: 'dl09-q-curves', prompt: '訓練損失一直下降，驗證損失從第 40 輪起持續上升。最合理的做法是？',
      options: ['再練久一點，驗證損失總會降下來', '用第 40 輪附近的權重，並考慮多找一些資料或把網路變小', '把驗證資料加進訓練資料，再看驗證損失', '把學習率調大十倍'],
      answer: 1, explanation: '模型開始記住訓練資料的誤差了。驗證資料一旦加進訓練，驗證損失會很好看，卻不再能告訴你新資料的表現。',
    },
    {
      id: 'dl09-q-clone', prompt: '每次驗證創新低，就執行 `best = model.state_dict()`。訓練結束後 `model.load_state_dict(best)`，會得到什麼？',
      options: ['驗證最好那一輪的權重', '一開始的權重', '會報錯，因為 `best` 不是檔案', '最後一輪的權重，因為 `best` 和模型共用記憶體'],
      answer: 3, explanation: '`state_dict()` 沒有複製。訓練繼續更新權重，`best` 也跟著變。要寫 `{name: value.clone() for name, value in model.state_dict().items()}`。',
    },
    {
      id: 'dl09-q-load', prompt: '同事傳來 `model.pt`，裡面是 `state_dict`。你還需要什麼才能使用這個模型？',
      options: ['他的訓練資料', '建立同樣大小與結構的模型的程式', '他用的最佳化器', '什麼都不用，`torch.load` 會直接給你模型'],
      answer: 1, explanation: '`state_dict` 只有名字和數字。幾層、每層多大、中間用什麼激活函數，都要靠程式碼。最佳化器只有要接著訓練時才需要。',
    },
  ],
  ml: {
    datasets: [kiln],
    explorers: [
      {
        type: 'training', id: 'dl09-x-first', title: '120 件全部拿來訓練', views: ['train', 'table'], ...from,
        description: '隱藏層用 tanh，把 120 件陶器看過 300 輪。換隱藏層的大小，看平面怎麼被切開。',
        choices: { hidden: [[8], [2], []], activations: ['tanh'], inits: ['xavier'], rates: [0.3, 0.1], batches: [20, 120], epochs: 300, seed: 1 },
      },
      {
        type: 'training', id: 'dl09-x-held', title: '80 件訓練，40 件驗證', views: ['train', 'weights', 'table'], ...from, held: { rows: 40, seed: 1 },
        description: '空心的點是驗證資料，網路從來沒有用它們更新。比較兩條損失曲線什麼時候分開。',
        choices: { hidden: [[8], [2], []], activations: ['tanh'], inits: ['xavier'], rates: [0.3, 0.1], batches: [20, 80], epochs: 300, seed: 1 },
      },
      {
        type: 'training', id: 'dl09-x-few', title: '只有 30 件可以訓練', views: ['train', 'table'], ...from, held: few,
        description: '資料少、網路大，看訓練損失和驗證損失差多遠。練習一會用到。',
        choices: { hidden: [[16], [8], [2]], activations: ['tanh'], inits: ['xavier'], rates: [0.3, 0.1], batches: [10, 30], epochs: 600, seed: 1 },
      },
    ],
    exercises: [
      {
        id: 'dl09-m-few', kind: 'table', title: '練習一：該停在哪一輪？',
        statement: '用「只有 30 件可以訓練」的探索器，把隱藏層改成 8 個，其他維持預設，按「開始訓練」，等它跑完 600 輪，再讀出下面的數字。（損失的誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'best', label: '驗證損失最低的是第幾輪', query: { of: 'trained', ...FEW, hidden: [8], what: 'held-best' }, answer: 131 },
          { id: 'loss', label: '第 600 輪的驗證損失', query: { of: 'trained', ...FEW, hidden: [8], what: 'held-loss' }, answer: 0.846, tolerance: 0.001 },
          { id: 'train', label: '第 600 輪，訓練的 30 件對了幾件', query: { of: 'trained', ...FEW, hidden: [8], what: 'right' }, answer: 30 },
          { id: 'valid', label: '第 600 輪，驗證的 90 件對了幾件', query: { of: 'trained', ...FEW, hidden: [8], what: 'held-right' }, answer: 66 },
        ],
        hints: ['四個數字都在曲線上方那一句話裡。', '「對了幾件」有兩個，先看清楚是訓練資料還是驗證資料。'],
        explanation: '訓練的 30 件全對，驗證只對 66 件，大約七成三。最好的是第 131 輪，之後又練了 469 輪，驗證損失從 0.467 升到 0.846。把網路從 16 個縮成 8 個，還是一樣會過度擬合：30 件資料對它來說仍然太少。',
        mistakes: [
          { answer: { best: '600', loss: '0.846', train: '30', valid: '66' }, why: '第 600 輪是最後一輪，不是驗證損失最低的那一輪。' },
          { answer: { best: '131', loss: '0.012', train: '30', valid: '66' }, why: '0.012 是訓練資料的損失。要看的是驗證資料。' },
        ],
      },
      {
        id: 'dl09-m-params', kind: 'table', title: '練習二：數一數參數',
        statement: '不要執行程式，先算出下面兩個模型各有幾個參數（權重加偏差）。中間的激活函數沒有參數。',
        blanks: [
          { id: 'wide', label: 'Linear(4, 8)、Linear(8, 1)', query: { of: 'work', net: wide, what: 'parameters' }, answer: 49 },
          { id: 'deep', label: 'Linear(3, 8)、Linear(8, 4)、Linear(4, 1)', query: { of: 'work', net: deep, what: 'parameters' }, answer: 73 },
        ],
        hints: ['一層的參數是 輸入 × 輸出 + 輸出，後面那個「輸出」是偏差。', '第二個模型有三層，分開算再相加。'],
        explanation: '第一個：4 × 8 + 8 ＝ 40，8 × 1 + 1 ＝ 9，一共 49。第二個：3 × 8 + 8 ＝ 32，8 × 4 + 4 ＝ 36，4 × 1 + 1 ＝ 5，一共 73。同樣的算法，頁面上那個 2 個輸入、16 個隱藏神經元的網路有 65 個參數，卻只有 30 件資料可以學，難怪記得住。',
        mistakes: [
          { answer: { wide: '40', deep: '60' }, why: '只算了權重，漏掉每個神經元的偏差。' },
          { answer: { wide: '40', deep: '68' }, why: '漏掉最後一層了，輸出層也有權重和偏差。' },
        ],
      },
      {
        id: 'dl09-m-where', kind: 'classify', title: '練習三：這一行放在哪裡？',
        statement: '寫一個每一輪都驗證的訓練迴圈。下面每一行該出現在哪裡？',
        categories: ['訓練的部分', '驗證的部分', '兩邊都要'],
        items: [
          { id: 'dl09-c-train', text: '`model.train()`', answer: 0, why: '上一輪的驗證把模型切到評估模式，訓練前要切回來。' },
          { id: 'dl09-c-eval', text: '`model.eval()`', answer: 1, why: '驗證時要用真正使用時的算法。' },
          { id: 'dl09-c-loss', text: '`loss = loss_of(model(X), t)`', answer: 2, why: '訓練要用損失來反向，驗證要看損失有多大。' },
          { id: 'dl09-c-zero', text: '`optimizer.zero_grad()`', answer: 0, why: '只有會呼叫 `backward` 的地方才需要清梯度。' },
          { id: 'dl09-c-inference', text: '`with torch.inference_mode():`', answer: 1, why: '驗證不會反向，不用記錄。放在訓練裡，`backward` 會報錯。' },
          { id: 'dl09-c-step', text: '`optimizer.step()`', answer: 0, why: '用驗證資料更新，它就不再是沒看過的資料了。' },
        ],
        hints: ['先問：這一行會不會改變權重，或是為了改變權重做準備？', '前向和損失，訓練與驗證都要算。'],
        explanation: '會改變權重的只能在訓練的部分。驗證的部分只看不改：切到評估模式、不記錄、算損失。',
        mistakes: [
          { answer: { 'dl09-c-train': '0', 'dl09-c-eval': '1', 'dl09-c-loss': '0', 'dl09-c-zero': '0', 'dl09-c-inference': '1', 'dl09-c-step': '0' }, why: '驗證也要算損失，不然沒有東西可以看。' },
          { answer: { 'dl09-c-train': '0', 'dl09-c-eval': '1', 'dl09-c-loss': '2', 'dl09-c-zero': '0', 'dl09-c-inference': '1', 'dl09-c-step': '2' }, why: '驗證時呼叫 `step` 會改變權重，驗證資料就被學進去了。' },
        ],
      },
    ],
  },
};
