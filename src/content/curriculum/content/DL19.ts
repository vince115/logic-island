import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { LearnQuery, TransferExplorer } from '@/lib/ml/learn';
import { mulberry32 } from '@/lib/llm/prng';
import { roundTo } from '@/lib/ml/strict';

const code = String.raw;

/**
 * DL19 遷移學習與微調 (python-code in the deep environment, and ml-explorer: the transfer explorer, ENG-DL7,
 * docs/curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md §2.1). An orchid house: what a network has learned about an old
 * variety, used on a new one with 20 labelled days. The tables are drawn from a rule, and the lesson says so.
 * tests/dl19-facts.test.ts holds the prose to the page's engine, the dl-python job runs the programs.
 */
/** A day: warmer or cooler, damper or drier than usual, both from −2 to 2, and whether all is well by `well`. */
const days = (id: string, title: string, note: string, seed: number, well: (warm: number, damp: number) => boolean): MlDataset => {
  const u = mulberry32(seed);
  return {
    id, title, note,
    columns: [{ id: 'warm', label: '溫度差', type: 'number', unit: '× 4 °C', decimals: 2 }, { id: 'damp', label: '濕度差', type: 'number', unit: '× 10%', decimals: 2 }, { id: 'state', label: '狀況', type: 'category', values: ['要處理', '正常'] }],
    rows: Array.from({ length: 200 }, () => { const warm = roundTo(4 * u() - 2, 2), damp = roundTo(4 * u() - 2, 2); return [warm, damp, well(warm, damp) ? '正常' : '要處理']; }),
  };
};
const around = (warm: number, damp: number) => (a: number, b: number) => (a - warm) * (a - warm) + (b - damp) * (b - damp) < 1.2;
const OLD = days('dl19-old', '老品種的 200 天', '每一列是一天：溫度與濕度比平常高或低多少，以及花的狀況；', 19, around(0, 0));
const NEW = days('dl19-new', '新品種的 200 天', '欄位和老品種相同，新品種喜歡暖一點、乾一點；', 192, around(0.5, -0.5));
const DEW = days('dl19-dew', '清晨葉面的 200 天', '欄位和老品種相同，但問的是葉子上有沒有結露，有就要處理；', 192, (warm, damp) => warm > damp);

const from = { dataset: OLD.id, columns: ['warm', 'damp'] as [string, string], target: 'state', held: { rows: 160, seed: 1 } };
const spec: TransferExplorer['spec'] = { hidden: [8, 8], activation: 'tanh', before: { rate: 0.3, batch: 20, epochs: 150 }, rate: 0.1, epochs: 300, seed: 2 };
type Asked = Extract<LearnQuery, { of: 'transfer' }>;
const asked = { of: 'transfer' as const, ...from, task: NEW.id, size: 20, spec: { ...spec, tuneRate: 0.1 } };
const right = (way: Asked['way'], what: Asked['what'] = 'held-right'): Asked => ({ ...asked, way, what });
/** Counting parameters needs no training to speak of. */
const learns = (way: Asked['way']): Asked => ({ ...asked, way, what: 'learns', spec: { ...asked.spec, before: { ...spec.before, epochs: 1 }, epochs: 1 } });

export const DL19: LessonContent = {
  lessonId: 'DL19',
  motivation: '山坡上的蘭花溫室養了一個老品種十幾年，累積了很多紀錄：哪一天的溫度和濕度讓花出狀況，哪一天沒事。用這些紀錄練好的網路，每天早上都會提醒要不要處理。今年溫室引進一個新品種，喜歡暖一點、乾一點的環境，有標註的紀錄卻只有 20 天。從零開始練，20 天太少。可是老品種和新品種畢竟都是蘭花，以前學到的東西，能不能搬過來用？',
  sections: [
    {
      id: 'dl19-why', title: '不必每次都從零開始',
      blocks: [
        { type: 'p', text: '目前為止，每個網路都從隨機的權重開始練。可是很多任務很像：認得貓狗的網路，前面幾層學到的是邊緣、紋理和形狀，換成認花也用得到。把在一個任務上學到的權重，拿到另一個任務當起點，叫做遷移學習。' },
        { type: 'p', text: '先練好的那個網路叫做預訓練模型。它分成兩部分：前面負責把輸入變成特徵，叫做骨幹；最後一層把特徵變成答案，叫做分類頭。骨幹通常用大量資料練成，新任務只需要少量資料，把它調整過來。' },
        { type: 'table', head: ['做法', '骨幹', '分類頭', '什麼在學'], rows: [
          ['直接沿用', '舊的', '舊的', '什麼都不學'], ['從零開始', '隨機', '隨機', '全部'], ['凍結骨幹', '舊的，不更新', '隨機', '只有分類頭'], ['全部微調', '舊的，當起點', '隨機', '全部'],
        ] },
        { type: 'p', text: '凍結骨幹又叫特徵擷取：把舊網路當成一個固定的工具，只借用它算出來的特徵。微調則是讓舊的權重跟著新資料繼續改。「直接沿用」只有在新任務的類別和舊任務完全相同時才做得到。' },
      ],
    },
    {
      id: 'dl19-four', title: '四種做法，用同樣的 20 天',
      blocks: [
        { type: 'p', text: '下面的網路有兩個隱藏層，各 8 個神經元，加上一個輸出。按「開始訓練」，它會先用老品種的 200 天練好骨幹，再用新品種的 20 天分別試三種做法。另外 160 天不參加訓練，只用來比較。' },
        { type: 'example', id: 'dl19-x-four' },
        { type: 'p', text: '先看最上面一列。160 天裡有 129 天屬於「要處理」，所以不看輸入、每天都說「要處理」，就對了 129 天。這是及格線，少於它的做法還不如不做。從零開始只對 127 天，20 天的資料真的不夠。' },
        { type: 'p', text: '舊網路一個字都沒改，就對了 141 天，因為兩個品種要的環境本來就有一大塊重疊。只重練分類頭是 143 天，全部微調是 150 天。換 16 個不同的起點再比，微調每一次都勝過另外三種。' },
        { type: 'callout', tone: 'warning', title: '要把「直接沿用」一起列出來', text: '如果只報告「從零開始 127，微調 150」，看起來 23 天都是微調的功勞。其實舊網路不用練就有 141，微調多出來的是 9 天。比較遷移學習時，及格線和直接沿用都要寫。' },
        { type: 'p', text: '這些紀錄是照規則產生的：正常的日子是平面上的一個圓，新品種的圓往右下移了一點。真實的資料不會這麼整齊。就連照同樣的規則另外產生一批，結果也會變：我們試過一批，凍結骨幹 16 次裡只有 2 次勝過從零開始，微調則是 15 次。哪一種比較好，要用自己的資料量。' },
      ],
    },
    {
      id: 'dl19-head', title: '在 PyTorch 裡搬權重、換分類頭',
      blocks: [
        { type: 'p', text: '溫室的相機還有另一個工作：讀花盆上的記號。以前的記號有 4 種，新的有 3 種，所以分類頭的大小不同，舊的權重不能整份載入。做法是挑出骨幹的部分，用 `strict=False` 載入，再確認沒載入的剛好是分類頭：' },
        { type: 'example', id: 'dl19-e-head' },
        { type: 'p', text: '`strict=False` 會放過名稱對不上的權重，包括你打錯字的那些。所以一定要看它回傳的兩份清單：沒有載入的應該只有分類頭，多出來的應該是空的。大小不同的權重，不管 `strict` 設成什麼都會報錯。' },
        { type: 'callout', tone: 'note', title: '實務上的預訓練模型', text: '圖片常用 `torchvision` 提供的模型，例如 `resnet18(weights=ResNet18_Weights.DEFAULT)`，權重會從網路下載，再把最後的 `model.fc` 換成新的 `nn.Linear`。輸入要照那份權重當初的方式處理：同樣的大小、同樣的平均與標準差，`weights.transforms()` 會給你整套步驟。這一課沒有下載外部權重，程式裡的骨幹都是自己練的。' },
      ],
    },
    {
      id: 'dl19-freeze', title: '凍結骨幹',
      blocks: [
        { type: 'p', text: '`requires_grad_(False)` 讓 PyTorch 不替那些權重算梯度，最佳化器也就不會動它們。既然骨幹不變，同一張圖的特徵也不會變，可以只算一次存起來，之後只練分類頭：' },
        { type: 'example', id: 'dl19-e-cache' },
        { type: 'p', text: '結果一樣，骨幹從算 50 次變成 1 次。骨幹越大，省得越多。有一個條件：特徵真的不會變。每次都隨機移動圖片的資料擴增，就不能用存好的特徵。' },
        { type: 'p', text: '骨幹裡如果有 batch norm，還要多小心一件事。DL12 說過，它在訓練時會記錄移動平均，推論時拿來用。移動平均不是用梯度更新的，所以 `requires_grad_(False)` 管不到它：' },
        { type: 'example', id: 'dl19-e-norm' },
        { type: 'p', text: '只是往前算了一次，同一筆資料的特徵就變了，骨幹沒有真的凍住。要讓它不動，骨幹得留在 `eval()`。每一輪開頭常會呼叫 `model.train()`，它會把骨幹一起切回訓練模式，所以後面要再接一行 `backbone.eval()`。' },
      ],
    },
    {
      id: 'dl19-tune', title: '微調：學習率與逐層解凍',
      blocks: [
        { type: 'p', text: '微調時舊的權重是很好的起點，一步跨太大，就會把它毀掉。下面可以換微調的學習率，看表格裡「骨幹移動了多遠」：' },
        { type: 'example', id: 'dl19-x-rate' },
        { type: 'p', text: '學習率 0.1 時，骨幹移動了 1.6，對 150 天。換成 10，骨幹移動了 26.12，只對 120 天，比從零開始還少，也低於及格線。16 個起點裡，這樣的微調只有 2 次勝過從零開始。' },
        { type: 'p', text: '0.02 和 2 都對 147 天，和 0.1 差不多。所以在這個小例子上，學習率不必特別小，只是不能太大。大型的預訓練模型通常比較敏感，常見的做法是從比平常小十倍左右的學習率開始試，再用驗證資料決定。' },
        { type: 'p', text: '越前面的層學到的東西越通用，越不需要改。所以常讓分類頭用較大的學習率，越往前越小。也可以逐層解凍：先只練分類頭，等它穩定了，再讓後面的層加入，最後才是最前面的層：' },
        { type: 'example', id: 'dl19-e-layers' },
        { type: 'p', text: '先練分類頭有一個理由：它一開始是隨機的，錯得很多，這時傳回骨幹的梯度沒有什麼參考價值。每次解凍都換一個新的最佳化器，因為參數分組變了。' },
        { type: 'callout', tone: 'note', title: '微調之後，舊任務會變差', text: '老品種的 200 天，原本的網路對 194 天，微調之後的網路只對 174 天。它沒有「多學會」一個品種，而是從一個品種移到另一個。兩個都要用的話，把舊的權重另外存一份。' },
      ],
    },
    {
      id: 'dl19-far', title: '兩個任務不像的時候',
      blocks: [
        { type: 'p', text: '遷移學習靠的是兩個任務有共同點。溫室還有另一個問題：清晨的葉子會不會結露？輸入也是溫度和濕度，答案卻是另一回事。偏暖、偏乾就不會結露，分界是一條斜線，不是圓。換成這個任務試試看：' },
        { type: 'example', id: 'dl19-x-far' },
        { type: 'p', text: '這次從零開始對了 149 天，凍結骨幹 135 天，全部微調 140 天。直接沿用只有 93 天，但及格線是 83，這裡的及格線本來就低。換 16 個起點，微調只贏了從零開始 1 次，凍結一次都沒贏。' },
        { type: 'p', text: '舊的骨幹已經把力氣花在分辨圓的裡外，斜線卻是從零開始也很快學會的東西。舊資料和新資料差得越遠，叫做領域差距越大，遷移的好處就越少，甚至變成壞處。把學的天數換成 40 天，情況還是一樣。' },
        { type: 'p', text: '這也不是定律。照同樣的規則另外產生兩批資料，一批裡微調也只贏 1 次，另一批卻贏了 13 次。像不像只能讓你先猜，還是要把從零開始一起跑過才知道。' },
        { type: 'p', text: '那麼什麼時候值得用？大致看兩件事：新任務和舊任務像不像，新任務的資料多不多。像又少，最值得；資料很多時，從零開始也練得起來，遷移主要是省時間。下面的表只是試驗的順序，不是答案：' },
        { type: 'table', head: ['', '新資料很少', '新資料很多'], rows: [
          ['任務很像', '先試凍結骨幹，再試微調後面幾層', '全部微調'], ['任務不太像', '只借用前面幾層，也要和從零開始比', '全部微調或從零開始，兩種都試'],
        ] },
      ],
    },
    {
      id: 'dl19-measure', title: '用圖片再試一次，公平地比',
      blocks: [
        { type: 'p', text: '回到花盆上的記號。先用 800 張橫線、直線、斜線、反斜線練一個小 CNN，再讓它學加號、叉號、方框，每種只給 4 張。加號就是橫線加直線，舊的骨幹應該幫得上忙：' },
        { type: 'example', id: 'dl19-e-few' },
        { type: 'p', text: '程式比的是六個起點的平均。只有 12 張圖的時候，抽到哪 12 張、起始權重是什麼，影響都很大，只跑一次可能剛好看到相反的結果。比較的時候，三種做法用同樣的 12 張、練同樣多步，也用同樣沒看過的 300 張來打分數。' },
        { type: 'p', text: '還有一個容易忽略的地方：挑學習率、挑解凍幾層，都要看驗證資料。試的組合一多，驗證分數就會偏高，所以最後要留一份從頭到尾沒用過的測試資料，只看一次。' },
      ],
    },
  ],
  examples: [
    { id: 'dl19-e-head', title: '只搬骨幹，分類頭重新開始', description: '整份載入會失敗，挑出骨幹再載入，然後凍結，數一數剩下多少參數在學。', code: { Python: code`import torch
from torch import nn

class Reader(nn.Module):
    def __init__(self, kinds):
        super().__init__()
        self.backbone = nn.Sequential(
            nn.Conv2d(1, 8, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(8, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
            nn.Flatten())
        self.head = nn.Linear(16 * 3 * 3, kinds)         # 12 × 12 的圖，池化兩次剩 3 × 3

    def forward(self, x):
        return self.head(self.backbone(x))

torch.manual_seed(0)
old = Reader(4)                                          # 假設它已經學會 4 種記號
saved = old.state_dict()

new = Reader(3)                                          # 新任務只有 3 種
try:
    new.load_state_dict(saved)
except RuntimeError:
    print("整份載入: RuntimeError，分類頭的大小不同")

backbone = {name: value for name, value in saved.items() if not name.startswith("head.")}
missing, unexpected = new.load_state_dict(backbone, strict=False)
print("沒有載入的:", missing)
print("多出來的:", unexpected)
print("骨幹和舊的一樣:", all(torch.equal(new.state_dict()[n], v) for n, v in backbone.items()))

for p in new.backbone.parameters():
    p.requires_grad_(False)                              # 凍結：不算梯度，也不更新
learns = sum(p.numel() for p in new.parameters() if p.requires_grad)
print(f"會學的參數: {learns}，全部: {sum(p.numel() for p in new.parameters())}")

old.head = nn.Linear(old.head.in_features, 3)            # 另一種寫法：直接換掉分類頭
print("換頭之後的輸出:", tuple(old(torch.zeros(5, 1, 12, 12)).shape))` }, output: '整份載入: RuntimeError，分類頭的大小不同\n沒有載入的: [\'head.weight\', \'head.bias\']\n多出來的: []\n骨幹和舊的一樣: True\n會學的參數: 435，全部: 1683\n換頭之後的輸出: (5, 3)' },
    { id: 'dl19-e-cache', title: '骨幹不變，特徵算一次就夠', description: '用 `register_forward_hook` 數骨幹算了幾次，比較兩種寫法練出來的分類頭。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
backbone = nn.Sequential(nn.Linear(6, 16), nn.Tanh(), nn.Linear(16, 8), nn.Tanh())
for p in backbone.parameters():
    p.requires_grad_(False)
x, y = torch.randn(40, 6), torch.arange(40) % 3

def new_head():
    torch.manual_seed(1)                                 # 兩種做法用同一個起點
    return nn.Linear(8, 3)

def train(head, features_of):
    optimizer = torch.optim.SGD(head.parameters(), lr=0.5)
    for _ in range(50):
        loss = nn.functional.cross_entropy(head(features_of()), y)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    return head

calls = 0
def count(module, inputs, output):
    global calls
    calls += 1

backbone.register_forward_hook(count)
every = train(new_head(), lambda: backbone(x))           # 每一步都從圖片重新算
print("每次重算，骨幹算了", calls, "次")

calls = 0
features = backbone(x)                                   # 先算好，存起來
once = train(new_head(), lambda: features)
print("先算好特徵，骨幹算了", calls, "次")
print("練出來的分類頭一樣:", torch.allclose(every.weight, once.weight, atol=1e-6))` }, output: '每次重算，骨幹算了 50 次\n先算好特徵，骨幹算了 1 次\n練出來的分類頭一樣: True' },
    { id: 'dl19-e-norm', title: '凍結的骨幹為什麼還在變', description: '凍結之後往前算一次，看 batch norm 的權重、移動平均，以及同一筆資料的特徵有沒有改變。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
backbone = nn.Sequential(nn.Linear(3, 4), nn.BatchNorm1d(4), nn.ReLU())
model = nn.Sequential(backbone, nn.Linear(4, 2))
for p in backbone.parameters():
    p.requires_grad_(False)

norm = backbone[1]
x = torch.randn(32, 3) + 5                               # 新任務的輸入偏大
one = torch.ones(1, 3)

def feature():
    """用推論的方式，看同一筆資料的特徵。"""
    was = backbone.training
    backbone.eval()
    out = backbone(one)
    backbone.train(was)
    return out

def same(a, b):
    return torch.equal(a, b)

model.train()
weight, average, before = norm.weight.clone(), norm.running_mean.clone(), feature()
model(x)                                                 # 只是往前算一次，沒有更新
print("train()：權重一樣:", same(norm.weight, weight))
print("train()：移動平均一樣:", same(norm.running_mean, average))
print("同一筆資料的特徵一樣:", same(feature(), before))

model.train()
backbone.eval()                                          # 骨幹留在推論的算法
average, before = norm.running_mean.clone(), feature()
model(x)
print("backbone.eval()：移動平均一樣:", same(norm.running_mean, average))
print("同一筆資料的特徵一樣:", same(feature(), before))

model.train()                                            # 下一輪又呼叫一次
print("model.train() 之後，骨幹又回到訓練模式:", backbone.training)` }, output: 'train()：權重一樣: True\ntrain()：移動平均一樣: False\n同一筆資料的特徵一樣: False\nbackbone.eval()：移動平均一樣: True\n同一筆資料的特徵一樣: True\nmodel.train() 之後，骨幹又回到訓練模式: True' },
    { id: 'dl19-e-layers', title: '逐層解凍，每層用自己的學習率', description: '分三個階段，一次多放一層進來，看有多少參數在學、哪些層動過。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
model = nn.ModuleDict({
    "front": nn.Linear(6, 16), "back": nn.Linear(16, 16), "head": nn.Linear(16, 3)})

def forward(x):
    for name in ("front", "back"):
        x = torch.tanh(model[name](x))
    return model["head"](x)

x, y = torch.randn(60, 6), torch.arange(60) % 3
start = {name: layer.weight.clone() for name, layer in model.items()}

def stage(rates, steps=20):
    """只讓 rates 裡的層學，每一層有自己的學習率。"""
    for name, layer in model.items():
        for p in layer.parameters():
            p.requires_grad_(name in rates)
    optimizer = torch.optim.SGD([
        {"params": model[name].parameters(), "lr": rate} for name, rate in rates.items()])
    for _ in range(steps):
        loss = nn.functional.cross_entropy(forward(x), y)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    moved = [name for name, layer in model.items() if not torch.equal(layer.weight, start[name])]
    learns = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"會學的參數 {learns:3d}，動過的層: {' '.join(moved)}")

stage({"head": 0.1})
stage({"head": 0.1, "back": 0.01})
stage({"head": 0.1, "back": 0.01, "front": 0.001})` }, output: '會學的參數  51，動過的層: head\n會學的參數 323，動過的層: back head\n會學的參數 435，動過的層: front back head' },
    { id: 'dl19-e-few', title: '每種 4 張圖，從零開始還是遷移', description: '自己畫記號當資料，練好舊的骨幹，再用 12 張新圖比較三種做法。', code: { Python: code`import numpy as np
import torch
from torch import nn

SIZE = 12

def draw(kind, rng):
    """畫一個記號，位置和大小隨機，再加雜訊。0 到 3 是舊的記號，4 到 6 是新的。"""
    s = int(rng.integers(5, 8))
    g, i, m = np.zeros((s, s)), np.arange(s), s // 2
    if kind in (0, 4): g[m] = 1                          # 橫線
    if kind in (1, 4): g[:, m] = 1                       # 直線，兩個都有是加號
    if kind in (2, 5): g[i, i] = 1                       # 斜線
    if kind in (3, 5): g[i, s - 1 - i] = 1               # 反斜線，兩個都有是叉號
    if kind == 6: g[[0, -1]] = g[:, [0, -1]] = 1         # 方框
    image = rng.normal(0, 0.3, (SIZE, SIZE))
    r, c = rng.integers(0, SIZE - s + 1, 2)
    image[r:r + s, c:c + s] += g
    return image

def pictures(kinds, count, rng):
    y = np.arange(count) % len(kinds)
    x = np.stack([draw(kinds[k], rng) for k in y])[:, None]
    return torch.tensor(x, dtype=torch.float32), torch.tensor(y)

def make_backbone():
    return nn.Sequential(
        nn.Conv2d(1, 8, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
        nn.Conv2d(8, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2), nn.Flatten())

def fit(model, parameters, x, y, steps, rate, rng):
    optimizer = torch.optim.Adam(parameters, lr=rate)
    for _ in range(steps):
        rows = torch.tensor(rng.permutation(len(x))[:32])
        loss = nn.functional.cross_entropy(model(x[rows]), y[rows])
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()

OLD, NEW = [0, 1, 2, 3], [4, 5, 6]
score = {"從零開始": [], "凍結骨幹": [], "全部微調": []}
for seed in range(6):
    torch.manual_seed(seed)
    rng = np.random.default_rng(seed)
    trained = nn.Sequential(make_backbone(), nn.Linear(144, 4))
    fit(trained, trained.parameters(), *pictures(OLD, 800, rng), 300, 0.005, rng)

    x, y = pictures(NEW, 12, rng)                        # 新的記號，每種只有 4 張
    seen_x, seen_y = pictures(NEW, 300, rng)             # 沒看過的 300 張
    for name in score:
        model = nn.Sequential(make_backbone(), nn.Linear(144, 3))
        if name != "從零開始":
            model[0].load_state_dict(trained[0].state_dict())
        learns = model[1].parameters() if name == "凍結骨幹" else model.parameters()
        fit(model, learns, x, y, 100, 0.003, rng)
        with torch.inference_mode():
            score[name].append((model(seen_x).argmax(1) == seen_y).float().mean().item())

mean = {name: sum(all_of) / len(all_of) for name, all_of in score.items()}
print("六個起點的平均，比從零開始好嗎？")
for name in ("凍結骨幹", "全部微調"):
    print(f"{name}:", mean[name] > mean["從零開始"])` }, output: '六個起點的平均，比從零開始好嗎？\n凍結骨幹: True\n全部微調: True' },
  ],
  exercises: [
    {
      id: 'dl19-x-load', title: '哪些權重搬得過去',
      statement: '給你舊模型與新模型的權重名稱和形狀。名稱相同、形狀也相同的可以載入，其他的要重新開始。',
      inputFormat: '兩段，中間空一行：先是舊模型，再是新模型。每行一個權重：名稱，然後是每個維度的大小。',
      outputFormat: '新模型的每個權重一行，`名稱 load` 或 `名稱 start over`，照輸入的順序。舊模型裡有、新模型沒有的名稱，列成一行 `left behind: …`，沒有就不印。最後一行是 `載入的數字個數 of 新模型的數字個數`；一個都沒載入時，印 `nothing to transfer`。',
      constraints: ['形狀要完全相同，個數相同還不夠', '名稱不會重複'],
      samples: [
        { kind: 'normal', input: 'conv.weight 8 1 3 3\nconv.bias 8\nhead.weight 4 144\nhead.bias 4\n\nconv.weight 8 1 3 3\nconv.bias 8\nhead.weight 3 144\nhead.bias 3\n', output: 'conv.weight load\nconv.bias load\nhead.weight start over\nhead.bias start over\n80 of 515', note: '分類頭從 4 類變成 3 類' },
      ],
      tests: [
        { kind: 'normal', input: 'a.weight 4 4\nold.weight 2 4\n\na.weight 4 4\nnew.weight 3 4\n', output: 'a.weight load\nnew.weight start over\nleft behind: old.weight\n16 of 28', note: '分類頭改了名字：舊的留下，新的重新開始' },
        { kind: 'edge', input: 'a.weight 4 4\na.bias 4\n\na.weight 4 4\na.bias 4\n', output: 'a.weight load\na.bias load\n20 of 20', note: '兩個模型相同，全部載入' },
        { kind: 'edge', input: 'a.weight 2 3\nb.weight 5 5\n\na.weight 3 2\nb.weight 5 5\n', output: 'a.weight start over\nb.weight load\n25 of 31', note: '都是 6 個數字，形狀卻不同' },
        { kind: 'error', input: 'a.weight 2 3\n\na.weight 3 2\n', output: 'a.weight start over\nnothing to transfer', note: '沒有一個搬得過去' },
      ],
      hints: [
        '兩份都讀成字典，鍵是名稱，值是 `torch.zeros(…)`，就可以直接比 `.shape`。',
        '`numel()` 給出一個 tensor 有幾個數字。',
      ],
      solution: { Python: code`import sys
import torch

def read(block):
    """每行是名稱和形狀，回傳同樣形狀的 tensor。"""
    rows = [line.split() for line in block.strip().split("\n")]
    return {name: torch.zeros(*(int(n) for n in size)) for name, *size in rows}

old, new = (read(block) for block in sys.stdin.read().split("\n\n"))
loaded = 0
for name, value in new.items():
    if name in old and old[name].shape == value.shape:
        print(name, "load")
        loaded += value.numel()
    else:
        print(name, "start over")
left = [name for name in old if name not in new]
if left:
    print("left behind:", *left)
print(f"{loaded} of {sum(v.numel() for v in new.values())}" if loaded else "nothing to transfer")` },
      judge: 'none',
    },
    {
      id: 'dl19-x-rates', title: '每一層的學習率',
      statement: '一個全連接網路，前面幾層凍結。沒凍結的層裡，最後一層用基本的學習率，每往前一層就乘一次倍率。列出每一層的參數量與學習率。',
      inputFormat: '第一行是每層的大小，例如 `4 16 16 3` 有三層權重。第二行是前面凍結幾層。第三行是基本的學習率與倍率。',
      outputFormat: '每層一行：第幾層（從 1 開始）、參數量、學習率（小數第六位）或 `frozen`。最後一行 `trains n`，n 是會學的參數總數。全部凍結時只印 `nothing left to train`。',
      constraints: ['每一層都有偏差', '用 `torch.optim.SGD` 的參數分組設定學習率，再從 `param_groups` 讀出來'],
      samples: [
        { kind: 'normal', input: '4 16 16 3\n0\n0.01 0.1\n', output: '1 80 0.000100\n2 272 0.001000\n3 51 0.010000\ntrains 403', note: '都不凍結，每往前一層小十倍' },
      ],
      tests: [
        { kind: 'normal', input: '2 8 8 1\n2\n0.1 0.5\n', output: '1 24 frozen\n2 72 frozen\n3 9 0.100000\ntrains 9', note: '這一課探索器的網路，只練分類頭' },
        { kind: 'edge', input: '4 16 16 3\n1\n0.01 1\n', output: '1 80 frozen\n2 272 0.010000\n3 51 0.010000\ntrains 323', note: '倍率是 1，沒凍結的層學習率相同' },
        { kind: 'edge', input: '5 2\n0\n0.3 0.5\n', output: '1 12 0.300000\ntrains 12', note: '只有一層' },
        { kind: 'error', input: '4 8 2\n2\n0.1 0.5\n', output: 'nothing left to train', note: '全部凍結，沒有東西可以練' },
      ],
      hints: [
        '參數量是 輸入 × 輸出 ＋ 輸出。',
        '第 i 層（從 0 數）後面還有 `層數 - 1 - i` 層，倍率就乘幾次。',
      ],
      solution: { Python: code`import sys
import torch
from torch import nn

lines = sys.stdin.read().split("\n")
sizes = [int(n) for n in lines[0].split()]
frozen = int(lines[1])
base, factor = (float(v) for v in lines[2].split())

layers = [nn.Linear(a, b) for a, b in zip(sizes, sizes[1:])]
groups = []
for i, layer in enumerate(layers):
    if i < frozen:
        layer.requires_grad_(False)
    else:
        rate = base * factor ** (len(layers) - 1 - i)    # 最後一層用 base，越前面越小
        groups.append({"params": layer.parameters(), "lr": rate})

if not groups:
    print("nothing left to train")
else:
    optimizer = torch.optim.SGD(groups)
    rates = iter(group["lr"] for group in optimizer.param_groups)
    for i, layer in enumerate(layers, start=1):
        count = sum(p.numel() for p in layer.parameters())
        print(i, count, f"{next(rates):.6f}" if layer.weight.requires_grad else "frozen")
    print("trains", sum(p.numel() for layer in layers for p in layer.parameters() if p.requires_grad))` },
      judge: 'none',
    },
    {
      id: 'dl19-x-head', title: '只練分類頭',
      statement: '骨幹是一層 ReLU：特徵 ＝ relu(x Wᵀ ＋ b)，權重固定。從全部是 0 的分類頭開始，用整份資料做幾步梯度下降，損失用 `BCEWithLogitsLoss`。',
      inputFormat: '四段，段落之間空一行：步數與學習率；W，每行是一個特徵的權重；b，一行；最後是資料，每行是輸入，最後一個數字是答案 0 或 1。',
      outputFormat: '四行：`w` 與分類頭的權重、`c` 與偏差、`loss` 與練完之後的損失，都印到小數第四位；最後是 `right 對的列數/全部列數`，分數大於 0 說成 1。資料只有一種答案時，只印 `needs both classes`。',
      constraints: ['特徵只要算一次', '用 64 位元的浮點數'],
      samples: [
        { kind: 'normal', input: '1 1\n\n1 0\n0 1\n\n0 0\n\n2 1 1\n1 3 0\n1 1 1\n', output: 'w 0.3333 -0.1667\nc 0.1667\nloss 0.5493\nright 3/3', note: '走一步' },
      ],
      tests: [
        { kind: 'normal', input: '200 0.5\n\n1 1\n1 -1\n\n0 -1\n\n2 0 1\n1 2 0\n0.5 0.5 0\n3 1 1\n', output: 'w 0.0056 5.8347\nc -2.7192\nloss 0.0536\nright 4/4', note: '走 200 步，兩類分得很開' },
        { kind: 'edge', input: '3 0.5\n\n1 0\n0 1\n-1 -1\n\n0 0 3\n\n2 1 1\n1 2 0\n1.5 0.5 1\n0.5 1 0\n', output: 'w 0.3434 -0.2794 -0.0919\nc -0.0093\nloss 0.5600\nright 4/4', note: '三個特徵，第三個在兩列上剛好是 0' },
        { kind: 'error', input: '5 0.5\n\n1 0\n0 1\n\n0 0\n\n1 2 1\n2 1 1\n', output: 'needs both classes', note: '只有一種答案' },
      ],
      hints: [
        '`x @ W.T + b` 一次算完所有的列。',
        '分類頭的 w 和 c 設 `requires_grad=True`，W 和 b 不用。',
      ],
      solution: { Python: code`import sys
import torch

def table(block):
    return torch.tensor([[float(v) for v in line.split()] for line in block.strip().split("\n")],
                        dtype=torch.float64)

first, W, b, rows = sys.stdin.read().split("\n\n")
steps, rate = int(first.split()[0]), float(first.split()[1])
W, b, rows = table(W), table(b)[0], table(rows)
x, t = rows[:, :-1], rows[:, -1]

if len(set(t.tolist())) < 2:
    print("needs both classes")
else:
    features = torch.relu(x @ W.T + b)                   # 骨幹不變，特徵只要算一次
    w = torch.zeros(len(W), dtype=torch.float64, requires_grad=True)
    c = torch.zeros(1, dtype=torch.float64, requires_grad=True)
    optimizer = torch.optim.SGD([w, c], lr=rate)
    loss_of = torch.nn.BCEWithLogitsLoss()
    for _ in range(steps):
        optimizer.zero_grad()
        loss_of(features @ w + c, t).backward()
        optimizer.step()
    with torch.no_grad():
        score = features @ w + c
        print("w", *[f"{v:.4f}" for v in w.tolist()])
        print(f"c {c.item():.4f}")
        print(f"loss {loss_of(score, t).item():.4f}")
        print(f"right {int(((score > 0) == (t == 1)).sum())}/{len(t)}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl19-q-head', prompt: '預訓練模型原本分 1,000 類，你的任務只有 5 類。第一步該怎麼做？',
      options: ['把 5 類補成 1,000 類', '把骨幹的最後一層刪掉，其他不變', '載入骨幹的權重，換上輸出 5 個數字的新分類頭', '只載入前 5 類的骨幹'],
      answer: 2, explanation: '骨幹算出來的特徵可以沿用，分類頭的大小由類別數決定，要重新開始。骨幹沒有「哪一類的」這回事，所有類別共用。',
    },
    {
      id: 'dl19-q-strict', prompt: '用 `load_state_dict(saved, strict=False)` 載入骨幹，沒有報錯，微調的成績卻和從零開始一樣。先檢查什麼？',
      options: ['看回傳的清單，可能權重的名稱全都對不上，一個也沒載入', '把學習率調大', '分類頭是不是太小', '把 `strict` 改成字串'],
      answer: 0, explanation: '名稱多了一個前綴，例如 `module.`，就全部對不上，而 `strict=False` 不會抱怨。回傳的「沒有載入的」應該只有分類頭。',
    },
    {
      id: 'dl19-q-norm', prompt: '骨幹的權重都設了 `requires_grad_(False)`，練了一輪分類頭，同一張圖經過骨幹的特徵卻變了。最可能是？',
      options: ['最佳化器偷偷更新了骨幹', 'ReLU 有隨機性', '分類頭的梯度傳回骨幹了', 'batch norm 的移動平均在訓練模式下仍會更新'],
      answer: 3, explanation: '移動平均是往前算的時候更新的，和梯度無關。凍結的骨幹要留在 `eval()`，而且每次呼叫 `model.train()` 之後都要再設一次。',
    },
    {
      id: 'dl19-q-rate', prompt: '微調的第一輪，驗證成績就從不錯掉到很差，之後也回不來。最該先改的是？',
      options: ['多加幾層', '把學習率調小，或先只練分類頭', '把驗證資料換掉', '把批次的順序固定'],
      answer: 1, explanation: '一步跨太大會把舊的權重推到很遠的地方，原本的好起點就沒了。探索器裡學習率是 10 的時候就是這樣。',
    },
    {
      id: 'dl19-q-baseline', prompt: '報告寫「從零開始 64 分，遷移學習 86 分，遷移多了 22 分」。還缺哪一個數字，才知道微調本身有多少幫助？',
      options: ['舊模型直接拿來用的分數', '訓練花了幾小時', '骨幹有幾層', '訓練損失'],
      answer: 0, explanation: '舊模型不調整也許就有 84 分，那微調只多 2 分。也要列出一律猜多數類別的分數。類別不同、沒辦法直接沿用時，可以改列「凍結骨幹」。',
    },
    {
      id: 'dl19-q-far', prompt: '用街景照片預訓練的骨幹，拿來讀耳朵的超音波影像，成績比從零開始還差。哪一種解釋最合理？',
      options: ['預訓練模型一定要用同一台相機', '預訓練的權重壞掉了', '兩種影像差很多，舊的特徵幫不上忙，反而是不好的起點', '超音波影像不能用 CNN'],
      answer: 2, explanation: '這就是領域差距。可以只借用最前面的層、找更接近的預訓練資料，或老實地從零開始。成績要比過才知道。',
    },
    {
      id: 'dl19-q-cache', prompt: '想把骨幹算好的特徵存起來，只練分類頭。哪一種情況不能這樣做？',
      options: ['骨幹很大', '每一輪都隨機裁切圖片', '分類頭只有一層', '用 GPU 訓練'],
      answer: 1, explanation: '輸入每次都不同，特徵就每次都不同，存一份等於沒有擴增。骨幹凍結又沒有隨機的擴增，存起來才不影響結果。',
    },
  ],
  ml: {
    datasets: [OLD, NEW, DEW],
    explorers: [
      {
        type: 'transfer', id: 'dl19-x-four', title: '新品種只有 20 天', views: ['ways', 'table'], ...from, spec,
        description: '先按「開始訓練」，等四種做法都算完，再換「看哪一種做法的答案」，比較平面怎麼切。實心的點是學過的 20 天，空心的是另外 160 天。',
        tasks: [{ label: '新品種', data: NEW }], sizes: [20], tuneRates: [0.1],
      },
      {
        type: 'transfer', id: 'dl19-x-rate', title: '微調的學習率', views: ['ways'], ...from, spec,
        description: '同樣的骨幹、同樣的 20 天。換一個學習率，重新訓練，看「全部微調」那一列。',
        tasks: [{ label: '新品種', data: NEW }], sizes: [20], tuneRates: [0.1, 0.02, 2, 10],
      },
      {
        type: 'transfer', id: 'dl19-x-far', title: '換一個不像的任務', views: ['ways'], ...from, spec,
        description: '先看「葉面結露」，再換成「新品種」比較。也可以把學的天數換成 40 天。',
        tasks: [{ label: '葉面結露', data: DEW }, { label: '新品種', data: NEW }], sizes: [20, 40], tuneRates: [0.1],
      },
    ],
    exercises: [
      {
        id: 'dl19-m-count', kind: 'table', title: '練習一：有多少參數在學？',
        statement: '探索器裡的網路：2 個輸入，兩個隱藏層各 8 個神經元，1 個輸出，每個神經元都有偏差。',
        blanks: [
          { id: 'scratch', label: '從零開始，會學的參數', query: learns('scratch'), answer: 105 },
          { id: 'frozen', label: '凍結骨幹，會學的參數', query: learns('frozen'), answer: 9 },
          { id: 'tune', label: '全部微調，會學的參數', query: learns('tune'), answer: 105 },
        ],
        hints: ['第一層是 2 × 8 ＋ 8。', '分類頭接在 8 個神經元後面，只有 1 個輸出。'],
        explanation: '三層依序是 2 × 8 ＋ 8 ＝ 24、8 × 8 ＋ 8 ＝ 72、8 × 1 ＋ 1 ＝ 9，合計 105。凍結骨幹只剩分類頭的 9 個。微調和從零開始一樣多，差別只在起點。',
        mistakes: [
          { answer: { scratch: '88', frozen: '8', tune: '88' }, why: '漏了偏差。每個神經元都有一個，三層一共 17 個。' },
          { answer: { scratch: '105', frozen: '9', tune: '9' }, why: '微調時骨幹也在學，只是從舊的權重出發。只有凍結才剩 9 個。' },
        ],
      },
      {
        id: 'dl19-m-read', kind: 'table', title: '練習二：微調的功勞有多少？',
        statement: '在「新品種只有 20 天」的探索器，用預設設定訓練完，看表格填空。',
        blanks: [
          { id: 'most', label: '一律猜多數，160 天對幾天', query: right('most'), answer: 129 },
          { id: 'asis', label: '直接沿用，對幾天', query: right('asis'), answer: 141 },
          { id: 'tune', label: '全部微調，對幾天', query: right('tune'), answer: 150 },
          { id: 'old', label: '微調之後，舊的 200 天對幾天', query: right('tune', 'old-right'), answer: 174 },
        ],
        hints: ['換過設定的話，先按「恢復預設設定」。', '最後一格看表格最右邊那一欄。'],
        explanation: '微調比直接沿用多 9 天，比一律猜多數多 21 天。代價是舊的任務從 194 天掉到 174 天。',
        mistakes: [
          { answer: { most: '129', asis: '141', tune: '150', old: '194' }, why: '194 是還沒微調的舊網路。微調之後要看「全部微調」那一列。' },
          { answer: { most: '31', asis: '141', tune: '150', old: '174' }, why: '31 是少數那一類的天數。一律猜多數，對的是多數那一類的天數。' },
        ],
      },
      {
        id: 'dl19-m-which', kind: 'classify', title: '練習三：先試哪一種？',
        statement: '下面的情況，你會先試哪一種做法？之後當然還是要比較。',
        categories: ['直接沿用', '凍結骨幹', '全部微調', '從零開始'],
        items: [
          { id: 'dl19-c-same', text: '另一間溫室養同一個老品種，問的問題也一樣，一天標註都沒有', answer: 0, why: '沒有標註就不能練，類別又完全相同，先拿來用，再收集一些標註確認。' },
          { id: 'dl19-c-few', text: '舊模型分 10 種蘭花，現在要分另外 6 種，每種只有 5 張標註的照片', answer: 1, why: '照片很像、類別不同、資料很少：換分類頭，只練它。' },
          { id: 'dl19-c-many', text: '舊模型分 10 種蘭花，現在要分 300 種花，有 20 萬張標註的照片', answer: 2, why: '任務相近，資料又多，骨幹可以放心跟著改。' },
          { id: 'dl19-c-none', text: '用水壓、流量、閥門位置判斷水管有沒有漏，有兩年的標註，手上只有看照片的模型', answer: 3, why: '輸入是三個數字，看照片的骨幹用不上，資料也夠。' },
        ],
        hints: ['先問能不能用：輸入一樣嗎？類別一樣嗎？', '再問新資料有多少。'],
        explanation: '輸入不同就搬不過來；輸入和類別都相同可以直接用；類別不同要換分類頭，資料少先凍結，資料多就微調。',
        mistakes: [
          { answer: { 'dl19-c-same': '2', 'dl19-c-few': '1', 'dl19-c-many': '2', 'dl19-c-none': '3' }, why: '第一個情況一天標註都沒有，沒有答案可以微調。' },
          { answer: { 'dl19-c-same': '0', 'dl19-c-few': '2', 'dl19-c-many': '2', 'dl19-c-none': '3' }, why: '30 張照片要改動整個骨幹，很容易把它們背起來。先凍結，再看要不要多放幾層。' },
        ],
      },
    ],
  },
};
