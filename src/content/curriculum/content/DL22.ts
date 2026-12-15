import type { LessonContent } from '../schema';
import type { ClinicSpec } from '@/lib/ml/clinic';
import type { MlDataset } from '@/lib/ml/data';
import type { LearnQuery } from '@/lib/ml/learn';
import { mulberry32 } from '@/lib/llm/prng';
import { roundTo } from '@/lib/ml/strict';

const code = String.raw;

/**
 * DL22 訓練除錯與視覺化 (ml-explorer: the clinic explorer, ENG-DL9, docs/curriculum/DL6B_PIPELINE_CLINIC_ENGINE.md §2.2,
 * beside the training explorer; and python-code in the deep environment). A pottery whose pots crack: trainings with one
 * thing wrong, and the order in which to look for it. The table is drawn from a rule, and the lesson says so.
 * tests/dl22-facts.test.ts holds the prose to the page's engine, from 16 starts where the text speaks of signs.
 */
const KILN: MlDataset = (() => {
  const u = mulberry32(31);
  return {
    id: 'dl22-kiln', title: '柴窯的 72 次燒製', note: '每一列是一次燒製：升溫比平常快或慢多少，窯溫比 1,200 °C 高或低多少，以及陶器有沒有裂；',
    columns: [{ id: 'speed', label: '升溫速度差', type: 'number', unit: '× 10 °C／時', decimals: 2 }, { id: 'heat', label: '窯溫差', type: 'number', unit: '× 40 °C', decimals: 2 }, { id: 'state', label: '陶器', type: 'category', values: ['完好', '有裂'] }],
    rows: Array.from({ length: 72 }, () => { const speed = roundTo(4 * u() - 2, 2), heat = roundTo(4 * u() - 2, 2), cracks = heat + 0.6 * speed * speed > 0.6 !== u() < 0.08; return [speed, heat, cracks ? '有裂' : '完好']; }),
  };
})();

const from = { dataset: KILN.id, columns: ['speed', 'heat'] as [string, string], target: 'state', held: { rows: 24, seed: 1 } };
/** Raw: the kiln's temperature as the thermometer says it, 1200 and 40 for every one of the scaled column. */
const spec: ClinicSpec = { hidden: [8], activation: 'relu', rate: 0.1, batch: 8, epochs: 60, seed: 1, wrong: { big: 20, small: 0.0005, raw: { column: 2, times: 40, plus: 1200 }, few: 10 } };
type Asked = Extract<LearnQuery, { of: 'patient' }>;
const asked = (ill: Asked['ill'], what: Asked['what']): Asked => ({ of: 'patient', ...from, spec, ill, what });
const FEW = { rows: 8, passes: 400 };

export const DL22: LessonContent = {
  lessonId: 'DL22',
  motivation: '山腳的陶器工坊想在開窯之前，就知道這一窯會不會裂。學徒照著範例寫了一個網路，按下訓練，損失卻停在 0.69，一動也不動。他把學習率調大，損失開始亂跳；再多加兩層，還是一樣。試了一個下午，改了十幾個地方，連原本對的也被改壞了。有沒有一種檢查的順序，可以一次排除一類問題？',
  sections: [
    {
      id: 'dl22-curves', title: '先看兩條曲線',
      blocks: [
        { type: 'p', text: '每次訓練都要畫兩條線：訓練資料的損失，和沒拿來學的驗證資料的損失。兩條線放在一起看，大部分的問題就有了方向。下面先用兩個隱藏層、各 16 個神經元的網路練 300 輪：' },
        { type: 'example', id: 'dl22-x-curves' },
        { type: 'p', text: '訓練損失一路降到 0.02，驗證損失卻在第 52 輪降到 0.3 之後就往回走，最後是 0.41。一條往下、一條往上，這是過擬合：網路開始背訓練資料。換 16 個種子再練，每一次的驗證損失最後都比它自己的最低點高。' },
        { type: 'p', text: '把網路換成只有 1 個神經元，訓練損失停在 0.43，驗證損失是 0.42。兩條都停在高處而且靠得很近，這是欠擬合：網路太小，學不出資料的形狀。再換學習率比較：' },
        { type: 'table', head: ['看到什麼', '可能是什麼', '先試什麼'], rows: [
          ['訓練低、驗證高，差距越來越大', '過擬合', '更多資料、正規化、提早停止'], ['兩條都停在高處，靠得很近', '欠擬合', '大一點的網路，或練久一點'], ['兩條都還在慢慢往下', '學習率太小，或還沒練完', '學習率調大，或多練幾輪'], ['上下亂跳，或突然變得很大', '學習率太大，或更新寫錯', '先查程式，再調小學習率'], ['一開始就不動', '輸入、起始權重或程式有錯', '先做下一節的測試'],
        ] },
        { type: 'p', text: '學習率 0.005 練了 300 輪，訓練損失還在 0.3，而且仍在下降，就是太小。學習率 5 停在 0.69，不看輸入、每次都猜一半一半，損失就是 0.69，等於什麼都沒學到。' },
        { type: 'p', text: '找學習率有一個簡單的辦法：從大到小，每次除以 3 或除以 10，各練幾輪，選損失穩定下降的裡面最大的。找到的數字只適用這份資料、這個網路和這個批次大小，換了任何一樣都要重找。' },
        { type: 'callout', tone: 'note', title: '曲線只給方向，不給答案', text: '同一條曲線可能有好幾種原因。「一開始就不動」就至少有三種。所以接下來每一步，都要找一個能把它們分開的檢查。' },
      ],
    },
    {
      id: 'dl22-batch', title: '讓它背下一小批資料',
      blocks: [
        { type: 'p', text: '懷疑程式有錯時，最快的測試是只拿幾列資料，反覆練很多次。這麼少的資料，能學習的網路通常都背得起來，損失會接近 0。背不起來，就先別管資料夠不夠多，問題在模型、訓練的程式，或是差得太遠的學習率：' },
        { type: 'example', id: 'dl22-e-batch' },
        { type: 'p', text: '第一個錯很常見。`cross_entropy` 自己會做 softmax，模型的最後又做一次，分數就被壓扁了，怎麼練都降不下去。程式不會報錯，損失甚至會下降一點，不做這個測試很難發現。' },
        { type: 'p', text: '這個測試只問一件事：用現在的設定，模型和訓練的程式有沒有能力學會。它不檢查資料夠不夠，也不檢查驗證資料。下一節會看到一個通過測試、卻仍然壞掉的訓練。' },
      ],
    },
    {
      id: 'dl22-jumps', title: '兩個都在亂跳的訓練',
      blocks: [
        { type: 'p', text: '工坊裡有兩個學徒，各寫了一份程式，用同樣的資料、同樣大小的網路。他們的程式各有一個錯。這次照四個步驟來：觀察、假設、只改一個地方、驗證。先切換「甲」「乙」和「正常」，看看訓練紀錄：' },
        { type: 'example', id: 'dl22-x-jumps' },
        { type: 'p', text: '甲和乙的損失都跳來跳去，光看損失分不出來。往下看梯度長度。把所有權重的梯度接成一長串數字，當成一個向量，它的長度就是梯度長度，代表這一步想走多遠。' },
        { type: 'p', text: '甲的梯度長度越來越長，到第 60 輪是 32.5。乙的第 60 輪只有 0.2，和正常的 0.38 差不多。這是關鍵：乙每一步算出來的梯度並不大，是學習率把它放大了。甲則是梯度自己越積越長，因為每一步都沒有先清掉上一次的梯度。換 16 個種子，甲的最後一輪都超過 6，乙的都不到 1。' },
        { type: 'table', head: ['步驟', '做什麼', '用在甲身上'], rows: [
          ['觀察', '只寫看到的數字，先不解釋', '損失亂跳，第 60 輪的梯度長度是 32.5'], ['假設', '說一個原因，再說「如果是它，改掉之後會看到什麼」', '忘了清梯度。清掉之後，梯度長度應該降回 1 以下'], ['只改一個地方', '資料、種子、網路都不動，其他設定也不動', '只加上「每一步先清掉梯度」'], ['驗證', '重跑，看說好的變化有沒有發生；沒有，就換一個假設', '梯度長度變成 0.38，損失不再亂跳'],
        ] },
        { type: 'p', text: '切到「只練幾列」，甲的損失是 0，通過了。在這裡，8 列資料太好背，就算忘了清梯度也背得起來。所以通過單一批次的測試，不代表程式沒有錯。' },
        { type: 'p', text: '再切到「改一個地方」，替甲選「每一步先清掉梯度」，替乙選「學習率改成 0.1」，都會變成正常的訓練。對調過來，數字就完全不變，表示假設錯了。一次只改一個地方，才知道是哪一個有用。' },
      ],
    },
    {
      id: 'dl22-flat', title: '兩個都不動的訓練',
      blocks: [
        { type: 'p', text: '接下來兩個訓練，損失最後都停在 0.69，單一批次的測試也都沒通過：' },
        { type: 'example', id: 'dl22-x-flat' },
        { type: 'p', text: '這次要看第一輪的梯度長度。丙是 7,000 多，丁只有 0.06。丙的窯溫直接用溫度計的讀數，一千多的數字乘進去，第一步就走得非常遠，之後整個網路都停住了。丁的權重全部從 0 開始，輸出和梯度都很小，一開始就動不了。' },
        { type: 'p', text: '表格裡的「停住的神經元」，是指對這份訓練資料的每一列都給同樣答案的神經元。丙和丁的 8 個全都停住，等於網路完全不看輸入。這個數字只看這一份資料，換一份差很多的資料，它們可能又會動。' },
        { type: 'p', text: '所以兩類各半的資料，看到損失停在 0.69，先檢查兩件事：輸入有沒有縮放到差不多的大小，起始權重是不是隨機的。這兩件事都不用調任何設定。' },
        { type: 'p', text: '在 PyTorch 裡，可以在每一層掛一個小函式，往前算的時候順便記下答案，這叫做 hook。看完要記得拿掉：' },
        { type: 'example', id: 'dl22-e-watch' },
        { type: 'p', text: '第二層停住了，三層的權重就全都沒有梯度。第三層收到的輸入全是 0，所以算不出梯度；第一層則是被停住的第二層擋在後面。看到「沒有梯度」時，要找的是最靠近輸出的那個停住的地方，不是一層一層修。' },
      ],
    },
    {
      id: 'dl22-nan', title: '損失變成 NaN',
      blocks: [
        { type: 'p', text: 'NaN 的意思是「不是一個數字」，例如 0 除以 0，或對負數取 log。只要出現一個，之後碰到它的運算全都變成 NaN，所以看到損失是 NaN 的時候，真正出錯的地方在更前面。要找的是第一個：' },
        { type: 'example', id: 'dl22-e-nan' },
        { type: 'p', text: '最後一種情況最難找。往前算一切正常，損失也正常，NaN 是往回傳的時候才出現的：長度是 0 的地方，開根號的斜率是無限大，無限大乘以 0 就成了 NaN。常見的補救是在根號裡加一個很小的數字，例如 `(x ** 2).sum(1) + 1e-12`。' },
        { type: 'list', items: [
          '先確認輸入沒有 NaN。真實的表格常有空白的格子。',
          '損失先變得很大才成為 NaN，多半是學習率太大，可以調小，或用 `clip_grad_norm_` 限制梯度長度。',
          '損失突然從正常變成 NaN，多半是 log、除法或根號遇到 0。',
          'PyTorch 的 `torch.autograd.set_detect_anomaly(True)` 會指出往回傳時哪一步出錯，但會變慢，找到就關掉。',
        ] },
      ],
    },
    {
      id: 'dl22-record', title: '把每次實驗記成一列',
      blocks: [
        { type: 'p', text: '學徒的另一個問題是，試了十幾次，卻說不出哪一次改了什麼。每跑一次就寫一列：用了什麼設定、什麼種子、結果多少。有了表格，才能比較：' },
        { type: 'example', id: 'dl22-e-runs' },
        { type: 'p', text: '每個設定跑三個種子，看平均，也看範圍。如果兩個設定的範圍重疊，就不能說誰比較好，要多跑幾個種子。' },
        { type: 'callout', tone: 'note', title: '實務上的工具', text: 'TensorBoard 這類工具會把這些紀錄畫成圖，讓你在同一張圖上疊好幾次實驗。PyTorch 用 `SummaryWriter` 的 `add_scalar("loss/held", 數值, 第幾輪)` 寫入。這一課沒有執行它，原理和上面的表格相同：設定、種子、每一輪的數字，一個都不能少。' },
      ],
    },
    {
      id: 'dl22-practice', title: '換你來找',
      blocks: [
        { type: 'p', text: '觀察的時候，可以照這個順序看。前面的步驟便宜，排除的問題也多：' },
        { type: 'table', head: ['順序', '做什麼', '可以排除什麼'], rows: [
          ['1', '看幾列輸入和標籤，檢查大小、空白與對應', '沒有縮放、標籤對不上、NaN'], ['2', '只練一小批', '模型、訓練程式或學習率，讓它學不會'], ['3', '看兩條損失曲線', '過擬合、欠擬合、學習率'], ['4', '看梯度長度與停住的神經元', '忘了清梯度、起始權重、停住的層'], ['5', '說出假設，只改一個地方，重跑，記一列', '猜錯的原因'],
        ] },
        { type: 'p', text: '這一課的錯誤都是故意放進去的。每個訓練都用同樣的 48 列資料、8 個神經元、學習率 0.1、每批 8 列、練 60 輪，起始權重和順序都用種子 1，只改下面的一個地方。你可以照著重做：' },
        { type: 'table', head: ['錯誤', '改了哪裡', '在這裡看到的證據'], rows: [
          ['忘了清梯度', '每一步都加上之前所有的梯度', '第 60 輪的梯度長度是 32.5，正常是 0.38'], ['學習率太大', '0.1 改成 20', '損失上升超過 0.1 的有 32 次，但第 60 輪的梯度長度只有 0.2'], ['學習率太小', '0.1 改成 0.0005', '練了 60 輪，訓練損失只從 1.49 降到 1.16'], ['輸入沒有縮放', '窯溫差換回溫度計的讀數（× 40 ＋ 1,200）', '第 1 輪的梯度長度超過 7,000'], ['權重全部從 0', '起始權重都設成 0', '第 1 輪的梯度長度只有 0.06，損失停在 0.69'], ['標籤對不上', '用固定的亂數，把訓練資料的標籤換位置', '訓練損失停在 0.61，只練 8 列卻背得起來'], ['資料太少', '48 列只留前 10 列', '訓練損失 0.05，驗證損失 0.85'],
        ] },
        { type: 'callout', tone: 'warning', title: '別把這張表當成定律', text: '這些數字來自一個很小的網路和一份產生出來的資料。換了資料、網路或設定，數字會不同，同一個症狀也可能是別的原因造成的。能帶走的是四個步驟，不是表裡的數字。' },
        { type: 'p', text: '下面三個訓練也各有一個錯，答案在練習三。先寫下你看到的數字和你的假設，再用「改一個地方」驗證：' },
        { type: 'example', id: 'dl22-x-practice' },
        { type: 'p', text: '這裡一次只有一個錯。真實的問題常常同時有兩個，修好一個之後，損失可能還是不動。這時不要把剛才的修正改回去，從第一步再檢查一遍。' },
      ],
    },
  ],
  examples: [
    { id: 'dl22-e-batch', title: '同樣的 8 列，背得起來嗎', description: '一份正確的程式，加上兩種常見的錯，各練 500 步。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
x, y = torch.randn(8, 4), torch.arange(8) % 3

class Net(nn.Module):
    def __init__(self, softmax_twice=False):
        super().__init__()
        self.hidden, self.out = nn.Linear(4, 32), nn.Linear(32, 3)
        self.softmax_twice = softmax_twice

    def forward(self, x):
        scores = self.out(torch.tanh(self.hidden(x)))
        # cross_entropy 自己會做 softmax，這裡多做了一次
        return scores.softmax(1) if self.softmax_twice else scores

def one_batch(model, clear_too_late=False, steps=500):
    """同樣的 8 列反覆練，回傳最後的損失。"""
    optimizer = torch.optim.SGD(model.parameters(), lr=0.5)
    for _ in range(steps):
        optimizer.zero_grad()
        loss = nn.functional.cross_entropy(model(x), y)
        loss.backward()
        if clear_too_late:
            optimizer.zero_grad()
        optimizer.step()
    return nn.functional.cross_entropy(model(x), y).item()

for name, loss in (("正確的程式", one_batch(Net())),
                   ("softmax 做了兩次", one_batch(Net(softmax_twice=True))),
                   ("算完梯度又清掉", one_batch(Net(), clear_too_late=True))):
    print(f"{name}：{'通過' if loss < 0.05 else '沒通過，8 列都背不起來'}")` }, output: '正確的程式：通過\nsoftmax 做了兩次：沒通過，8 列都背不起來\n算完梯度又清掉：沒通過，8 列都背不起來' },
    { id: 'dl22-e-watch', title: '掛上 hook，看哪一層停住', description: '故意把第二層的偏差改得很小，再看每一層的答案與梯度。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(1)
x, y = torch.randn(200, 4), torch.arange(200) % 3
model = nn.Sequential(nn.Linear(4, 16), nn.ReLU(), nn.Linear(16, 16), nn.ReLU(), nn.Linear(16, 3))
with torch.no_grad():
    model[2].bias.fill_(-50)      # 故意弄壞：第二層的偏差太小，ReLU 前面全是負的

said = {}
def remember(name):
    def hook(layer, given, answer):
        said[name] = answer.detach()
    return hook
handles = [model[i].register_forward_hook(remember(f"第 {n} 層")) for n, i in ((1, 1), (2, 3))]

nn.functional.cross_entropy(model(x), y).backward()
for handle in handles:
    handle.remove()               # 看完就拿掉，不然每次往前算都會多做事

for name, answers in said.items():
    still = (answers == answers[0]).all(0).sum().item()
    print(f"{name}：{still}／{answers.shape[1]} 個神經元對這 200 列都給同樣的答案")
for n, i in ((1, 0), (2, 2), (3, 4)):
    length = model[i].weight.grad.norm().item()
    print(f"第 {n} 層權重的梯度：{'有' if length > 0 else '全部是 0'}")` }, output: '第 1 層：0／16 個神經元對這 200 列都給同樣的答案\n第 2 層：16／16 個神經元對這 200 列都給同樣的答案\n第 1 層權重的梯度：全部是 0\n第 2 層權重的梯度：全部是 0\n第 3 層權重的梯度：全部是 0' },
    { id: 'dl22-e-nan', title: '找出第一個不是數字的地方', description: '先檢查往前算的每一層，再檢查往回傳的梯度，試四種情況。', code: { Python: code`import torch
from torch import nn

class Log(nn.Module):
    def forward(self, x):
        return torch.log(x)

class Length(nn.Module):
    def forward(self, x):
        return (x ** 2).sum(1, keepdim=True) ** 0.5

def first_bad(model, x):
    """先看往前算的每一層，再看往回傳的梯度，回傳第一個出問題的地方。"""
    bad = []
    def look(name):
        def hook(layer, given, answer):
            if not torch.isfinite(answer).all():
                bad.append(f"往前算到 {name}")
        return hook
    handles = [layer.register_forward_hook(look(name)) for name, layer in model.named_children()]
    loss = model(x).sum()
    for handle in handles:
        handle.remove()
    if not bad:
        loss.backward()
        bad = [f"梯度 {name}" for name, p in model.named_parameters() if not torch.isfinite(p.grad).all()]
    return bad[0] if bad else "沒有問題"

def net(middle):
    torch.manual_seed(0)
    model = nn.Sequential()
    model.add_module("first", nn.Linear(2, 3, bias=False))
    model.add_module("middle", middle)
    return model

x = torch.tensor([[1.0, 2.0], [0.5, -1.0]])
zeros = torch.tensor([[1.0, 2.0], [0.0, 0.0]])
print("tanh:", first_bad(net(nn.Tanh()), x))
print("對負數取 log:", first_bad(net(Log()), torch.cat([x, -x])))
print("長度，沒有全 0 的列:", first_bad(net(Length()), x))
print("長度，有一列全是 0:", first_bad(net(Length()), zeros))` }, output: 'tanh: 沒有問題\n對負數取 log: 往前算到 middle\n長度，沒有全 0 的列: 沒有問題\n長度，有一列全是 0: 梯度 first.weight' },
    { id: 'dl22-e-runs', title: '兩個學習率，各三個種子', description: '把每次實驗寫成 CSV 的一列，讀回來比較平均與範圍。', code: { Python: code`import csv
import io
import torch
from torch import nn

days = torch.Generator().manual_seed(4)
x = torch.rand(150, 2, generator=days) * 4 - 2
y = (x[:, :1] ** 2 + x[:, 1:] > 1).float()
learned, held = slice(0, 100), slice(100, 150)
loss_of = nn.functional.binary_cross_entropy_with_logits

def run(rate, seed):
    torch.manual_seed(seed)
    model = nn.Sequential(nn.Linear(2, 16), nn.Tanh(), nn.Linear(16, 1))
    optimizer = torch.optim.SGD(model.parameters(), lr=rate)
    for _ in range(60):
        for rows in torch.randperm(100).split(10):
            loss = loss_of(model(x[rows]), y[rows])
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
    with torch.no_grad():
        return loss_of(model(x[held]), y[held]).item()

file = io.StringIO()              # 真的實驗就開一個 .csv 檔案
table = csv.writer(file)
table.writerow(["rate", "seed", "held_loss"])
for rate in (0.0003, 0.3):
    for seed in (0, 1, 2):
        table.writerow([rate, seed, run(rate, seed)])

file.seek(0)
rows = list(csv.DictReader(file))
losses = {}
for row in rows:
    losses.setdefault(row["rate"], []).append(float(row["held_loss"]))
best = min(losses, key=lambda rate: sum(losses[rate]) / len(losses[rate]))
print(f"{len(rows)} 筆紀錄，欄位: {', '.join(rows[0])}")
print("三個種子平均起來，驗證損失最低的學習率:", best)
print("它最差的一次，也比另一個最好的一次低:", max(losses[best]) < min(min(v) for k, v in losses.items() if k != best))` }, output: '6 筆紀錄，欄位: rate, seed, held_loss\n三個種子平均起來，驗證損失最低的學習率: 0.3\n它最差的一次，也比另一個最好的一次低: True' },
  ],
  exercises: [
    {
      id: 'dl22-x-still', title: '數一數停住的神經元',
      statement: '一層 ReLU 神經元：答案 ＝ relu(x Wᵀ ＋ b)。對給定的資料，找出哪些神經元對每一列都給同樣的答案。',
      inputFormat: '三段，段落之間空一行：W，每行是一個神經元的權重；b，一行；資料，每行一列。',
      outputFormat: '每個神經元一行：`neuron 幾: moves`、`always 0` 或 `always the same`（同樣但不是 0）。最後一行是 `幾 of 幾 stand still`；資料只有一列時，改印 `one row cannot tell`。',
      constraints: ['神經元從 1 開始編號', '答案完全相等才算停住'],
      samples: [
        { kind: 'normal', input: '1 1\n1 -1\n1 0\n\n0 0 -9\n\n1 2\n2 0\n0.5 1\n', output: 'neuron 1: moves\nneuron 2: moves\nneuron 3: always 0\n1 of 3 stand still', note: '第三個的偏差太小，永遠是 0' },
      ],
      tests: [
        { kind: 'normal', input: '1 0\n0 0\n\n0 0.5\n\n1 2\n2 0\n', output: 'neuron 1: moves\nneuron 2: always the same\n1 of 2 stand still', note: '權重全是 0，答案就是偏差' },
        { kind: 'edge', input: '1 1\n\n-1\n\n0.5 0.5\n1 0\n-3 2\n', output: 'neuron 1: always 0\n1 of 1 stand still', note: '剛好等於 0 的列也算' },
        { kind: 'error', input: '1 1\n-1 0\n\n0 0\n\n1 1\n', output: 'neuron 1: always the same\nneuron 2: always 0\none row cannot tell', note: '只有一列，看不出會不會動' },
      ],
      hints: [
        '`(answers == answers[0]).all(0)` 一次比完所有的列。',
        '先判斷會不會動，再分是不是 0。',
      ],
      solution: { Python: code`import sys
import torch

weights, bias, data = sys.stdin.read().strip().split("\n\n")
table = lambda block: torch.tensor([[float(v) for v in line.split()] for line in block.split("\n")])
w, b, x = table(weights), table(bias)[0], table(data)
answers = torch.relu(x @ w.T + b)
still = (answers == answers[0]).all(0)
for i in range(len(w)):
    where = "moves" if not still[i] else "always 0" if answers[0, i] == 0 else "always the same"
    print(f"neuron {i + 1}: {where}")
print(f"{int(still.sum())} of {len(w)} stand still" if len(x) > 1 else "one row cannot tell")` },
      judge: 'none',
    },
    {
      id: 'dl22-x-length', title: '每一層的梯度長度',
      statement: '給你每一層的梯度，印出每層的長度與全部合起來的長度，並判斷要不要裁剪。只要有一層出現 NaN 或無限大，就指出第一個出錯的層。',
      inputFormat: '第一行是上限。之後每行是一層的梯度，數字可能是 `nan` 或 `inf`。',
      outputFormat: '每層一行 `layer 幾: 長度`，接著 `all: 長度`，都印到小數第四位。最後是 `clipped to 上限` 或 `left alone`。有出錯的層時，只印 `layer 幾 is not finite`。',
      constraints: ['長度是平方和的平方根', '剛好等於上限時不裁剪', '用 64 位元的浮點數'],
      samples: [
        { kind: 'normal', input: '1\n3 4\n0.6 0.8 0\n', output: 'layer 1: 5.0000\nlayer 2: 1.0000\nall: 5.0990\nclipped to 1.0000', note: '合起來超過上限' },
      ],
      tests: [
        { kind: 'normal', input: '10\n3 4\n0.3\n', output: 'layer 1: 5.0000\nlayer 2: 0.3000\nall: 5.0090\nleft alone', note: '沒有超過' },
        { kind: 'edge', input: '5\n3 4\n', output: 'layer 1: 5.0000\nall: 5.0000\nleft alone', note: '只有一層，剛好等於上限' },
        { kind: 'error', input: '1\n0.5 0.2\nnan 1\n3\n', output: 'layer 2 is not finite', note: '第二層有 NaN' },
      ],
      hints: [
        '合起來的長度不是每層長度的和，要把全部的數字接成一串再算。',
        '`torch.isfinite` 對 NaN 和無限大都回傳 False。',
      ],
      solution: { Python: code`import sys
import torch

limit, *layers = sys.stdin.read().strip().split("\n")
limit = float(limit)
grads = [torch.tensor([float(v) for v in line.split()], dtype=torch.float64) for line in layers]
bad = [i + 1 for i, g in enumerate(grads) if not torch.isfinite(g).all()]
if bad:
    print(f"layer {bad[0]} is not finite")
else:
    for i, g in enumerate(grads):
        print(f"layer {i + 1}: {g.norm().item():.4f}")
    length = torch.cat(grads).norm().item()
    print(f"all: {length:.4f}")
    print(f"clipped to {limit:.4f}" if length > limit else "left alone")` },
      judge: 'none',
    },
    {
      id: 'dl22-x-runs', title: '從實驗紀錄選設定',
      statement: '讀入實驗紀錄，依學習率分組，印出驗證損失的平均與範圍，再選出平均最低的。有發散的那一組不列入比較。',
      inputFormat: 'CSV：第一行是欄位 `rate,seed,held`，之後每行一次實驗。`held` 可能是 `nan` 或 `inf`。',
      outputFormat: '每個學習率一行，照第一次出現的順序：`學習率: mean 平均, 最低 to 最高, 幾 runs`，數字印到小數第三位；有發散的印 `學習率: diverged`。最後一行是 `best 學習率`，它的最高值沒有低於其他每一組的最低值時，後面加上 `, but the runs overlap`。全部發散時印 `nothing to choose from`。',
      constraints: ['用 `csv.DictReader` 讀', '學習率照原本的文字印出來'],
      samples: [
        { kind: 'normal', input: 'rate,seed,held\n0.1,0,0.41\n0.1,1,0.44\n0.01,0,0.62\n0.01,1,0.58\n', output: '0.1: mean 0.425, 0.410 to 0.440, 2 runs\n0.01: mean 0.600, 0.580 to 0.620, 2 runs\nbest 0.1', note: '兩組分得很開' },
      ],
      tests: [
        { kind: 'normal', input: 'rate,seed,held\n0.1,0,0.41\n0.1,1,0.63\n0.3,0,0.45\n0.3,1,0.47\n', output: '0.1: mean 0.520, 0.410 to 0.630, 2 runs\n0.3: mean 0.460, 0.450 to 0.470, 2 runs\nbest 0.3, but the runs overlap', note: '範圍重疊，還不能下結論' },
        { kind: 'edge', input: 'rate,seed,held\n0.1,0,0.5\n5,0,nan\n', output: '0.1: mean 0.500, 0.500 to 0.500, 1 runs\n5: diverged\nbest 0.1', note: '一組發散，另一組只跑了一次' },
        { kind: 'error', input: 'rate,seed,held\n5,0,inf\n9,0,nan\n', output: '5: diverged\n9: diverged\nnothing to choose from', note: '全部發散' },
      ],
      hints: [
        'NaN 和任何數字比大小都是 False，所以 `not v < float("inf")` 對 NaN 和無限大都成立。',
        '`min` 和 `sorted` 遇到 NaN 不會報錯，但結果不可靠，要先把它們排除。',
      ],
      solution: { Python: code`import csv
import sys

runs = {}
for row in csv.DictReader(sys.stdin):
    runs.setdefault(row["rate"], []).append(float(row["held"]))
seen = []
for rate, losses in runs.items():
    if any(not v < float("inf") for v in losses):
        print(f"{rate}: diverged")
        continue
    mean = sum(losses) / len(losses)
    seen.append((mean, rate, min(losses), max(losses)))
    print(f"{rate}: mean {mean:.3f}, {min(losses):.3f} to {max(losses):.3f}, {len(losses)} runs")
if not seen:
    print("nothing to choose from")
else:
    best, *others = sorted(seen)
    clear = all(best[3] < other[2] for other in others)
    print(f"best {best[1]}" + ("" if clear else ", but the runs overlap"))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl22-q-half', prompt: '兩類各占一半的分類問題，損失從第一輪到最後都是 0.693。這個數字說明什麼？',
      options: ['模型對每一列都猜一半一半，等於沒看輸入', '模型已經練到最好', '學習率剛剛好', '驗證資料太少'],
      answer: 0, explanation: '猜 0.5 的損失是 −ln 0.5，約 0.693。一直停在這裡，表示輸入沒有影響答案，要先檢查輸入的大小、起始權重與程式。',
    },
    {
      id: 'dl22-q-batch', prompt: '只拿 8 列反覆練了 500 步，損失還停在 0.55。下一步最該做什麼？',
      options: ['蒐集更多資料', '加上 dropout', '把驗證資料換一批', '檢查模型的輸出、損失函式和更新的程式'],
      answer: 3, explanation: '8 列都背不起來，和資料多寡、正規化都無關。最常見的是輸出多做一次 softmax、標籤的格式不對，或梯度沒有傳到權重。',
    },
    {
      id: 'dl22-q-pass', prompt: '單一批次的測試通過了，完整訓練的損失卻越跳越高，梯度長度一輪比一輪長。最可能是？',
      options: ['資料太少', '每一步之前忘了清掉梯度', '權重全部從 0 開始', '網路太小'],
      answer: 1, explanation: '梯度一直累加，所以越來越長。單一批次太好背，忘了清也可能通過，它不能證明更新寫對了。',
    },
    {
      id: 'dl22-q-over', prompt: '訓練損失 0.02，驗證損失從 0.3 慢慢回升到 0.4。哪一個做法最不可能有幫助？',
      options: ['提早停止', '增加訓練資料', '換一個更大的網路，再練久一點', '加上權重衰減'],
      answer: 2, explanation: '這是過擬合，網路已經有能力把訓練資料背起來。更大的網路和更久的訓練只會背得更徹底。',
    },
    {
      id: 'dl22-q-nan', prompt: '往前算的每一層和損失都是正常的數字，更新一步之後，權重變成 NaN。該往哪裡找？',
      options: ['往回傳的梯度，例如在 0 的地方開根號', '驗證資料的標籤', '種子沒有固定', '批次的順序'],
      answer: 0, explanation: '往前正常，表示 NaN 是算梯度時才出現的。檢查每個參數的 `grad` 是不是有限的數字，就能找到是哪一層。',
    },
    {
      id: 'dl22-q-still', prompt: '某一層有 16 個 ReLU 神經元，12 個對這一批的每一列都輸出 0。怎麼解讀比較準確？',
      options: ['這 12 個永遠壞掉了，應該刪除', 'ReLU 本來就會這樣，不必管', '在這批資料上沒有用處，換一批可能會動；先看學習率與偏差，再用更多資料確認', '一定是輸入有 NaN'],
      answer: 2, explanation: '停住是對某一份資料來說的。如果在整份訓練資料上都停住，它們就收不到梯度，通常是學習率太大，把偏差推得太遠。',
    },
    {
      id: 'dl22-q-change', prompt: '同事一次改了學習率、批次大小和網路大小，損失終於下降了。這樣做有什麼問題？',
      options: ['沒有問題，有下降就好', '不知道是哪一個有用，也許其中一個還讓它變差', '批次大小不能改', '應該一次改五個以上'],
      answer: 1, explanation: '一次改一個，並把結果記成一列，才知道原因。真的要同時改，也要留下分開試的紀錄。',
    },
  ],
  ml: {
    datasets: [KILN],
    explorers: [
      {
        type: 'training', id: 'dl22-x-curves', title: '三種曲線', views: ['train', 'table'], ...from,
        description: '先照預設的設定練完，再把隱藏層換成 1 個神經元，或換學習率，比較兩條線的樣子。',
        choices: { hidden: [[16, 16], [1]], activations: ['relu'], inits: ['he'], rates: [0.1, 0.005, 5], batches: [8], epochs: 300, seed: 1 },
      },
      {
        type: 'clinic', id: 'dl22-x-jumps', title: '甲和乙，各錯在哪裡', views: ['curves', 'batch', 'fix'], ...from, spec, test: FEW,
        description: '先看三個訓練的紀錄，比較梯度長度；再試「只練幾列」與「改一個地方」。',
        patients: [{ name: '甲', ill: 'uncleared' }, { name: '乙', ill: 'big' }, { name: '正常', ill: 'healthy' }],
      },
      {
        type: 'clinic', id: 'dl22-x-flat', title: '丙和丁，為什麼不動', views: ['curves', 'batch', 'fix'], ...from, spec, test: FEW,
        description: '兩條損失曲線最後都停在同樣的地方。比較第 1 輪的梯度長度。',
        patients: [{ name: '丙', ill: 'raw' }, { name: '丁', ill: 'zero' }],
      },
      {
        type: 'clinic', id: 'dl22-x-practice', title: '戊、己、庚', views: ['curves', 'batch', 'fix', 'table'], ...from, spec, test: FEW,
        description: '每一個訓練都有一個錯。先用前兩種檢查提出假設，再用「改一個地方」驗證。',
        patients: [{ name: '戊', ill: 'small' }, { name: '己', ill: 'few' }, { name: '庚', ill: 'labels' }],
      },
    ],
    exercises: [
      {
        id: 'dl22-m-read', kind: 'table', title: '練習一：把分開它們的數字找出來',
        statement: '用甲、乙、丙、丁的探索器，預設的種子，從「看訓練紀錄」的表格填入梯度長度。',
        blanks: [
          { id: 'a', label: '甲，第 60 輪的梯度長度', query: asked('uncleared', 'last-length'), answer: 32.5, tolerance: 0.1 },
          { id: 'b', label: '乙，第 60 輪的梯度長度', query: asked('big', 'last-length'), answer: 0.2, tolerance: 0.01 },
          { id: 'd', label: '丁，第 1 輪的梯度長度', query: asked('zero', 'first-length'), answer: 0.06, tolerance: 0.01 },
        ],
        hints: ['換過種子的話，先按「恢復預設設定」。', '表格有兩列梯度長度，看清楚是第 1 輪還是第 60 輪。'],
        explanation: '甲和乙要看最後一輪，丙和丁要看第一輪。同一個數字，在不同的問題裡，有用的時間點不同。',
        mistakes: [
          { answer: { a: '3.11', b: '5.44', d: '0.06' }, why: '3.11 和 5.44 是第 1 輪的。甲和乙要到後面才分得開。' },
          { answer: { a: '32.5', b: '0.2', d: '0.11' }, why: '0.11 是丁第 60 輪的梯度長度，丙在那時也是這麼多，分不出來。' },
        ],
      },
      {
        id: 'dl22-m-batch', kind: 'table', title: '練習二：只練 8 列的結果',
        statement: '切到「只練幾列」，填入反覆練 400 輪之後，這 8 列的損失。',
        blanks: [
          { id: 'well', label: '正常', query: asked('healthy', FEW), answer: 0.008, tolerance: 0.001 },
          { id: 'a', label: '甲', query: asked('uncleared', FEW), answer: 0, tolerance: 0.001 },
          { id: 'c', label: '丙', query: asked('raw', FEW), answer: 0.66, tolerance: 0.01 },
        ],
        hints: ['8.34 × 10⁻³ 就是 0.00834。', '丙在「丙和丁，為什麼不動」的探索器裡。'],
        explanation: '丙背不起來，問題在輸入或程式。甲通過了測試，完整訓練時卻亂跳，所以通過只代表有能力背下這幾列。',
        mistakes: [
          { answer: { well: '0.24', a: '1.06', c: '0.69' }, why: '這是完整訓練 60 輪的訓練損失，要切到「只練幾列」。' },
          { answer: { well: '8.34', a: '0', c: '0.66' }, why: '別漏了後面的 × 10⁻³，它代表小數點往左移三位。' },
        ],
      },
      {
        id: 'dl22-m-which', kind: 'classify', title: '練習三：戊、己、庚各錯在哪裡？',
        statement: '用最後一個探索器的三種檢查，判斷三個訓練的錯。另外兩個情況只有文字描述。',
        categories: ['標籤和輸入對不上', '輸入沒有縮放', '學習率太小', '忘了清梯度', '訓練資料太少'],
        items: [
          { id: 'dl22-c-e', text: '戊', answer: 2, why: '損失平滑地往下，但是非常慢，連 8 列都背不起來。把學習率改回來就正常。' },
          { id: 'dl22-c-f', text: '己', answer: 4, why: '訓練損失很低，驗證損失高出很多；8 列背得起來，程式沒有問題。換成全部的資料就正常。' },
          { id: 'dl22-c-g', text: '庚', answer: 0, why: '訓練損失到 0.6 左右就幾乎不再下降，換學習率或加資料都沒有用，重新核對標籤才會正常。' },
          { id: 'dl22-c-raw', text: '一個欄位是公尺，另一個是百萬分之一公尺，第一輪的梯度長度有好幾萬', answer: 1, why: '兩個欄位的數字差了百萬倍，第一步就走得太遠。' },
          { id: 'dl22-c-sum', text: '損失越跳越高，梯度長度一輪比一輪長，學習率調小也只是晚一點才跳', answer: 3, why: '梯度自己越積越長，表示每一步都加上了之前的梯度。' },
        ],
        hints: ['先比較訓練與驗證損失：哪一個差距最大？', '不確定時，切到「改一個地方」逐一試，數字完全沒變的就不是它。'],
        explanation: '差距大是資料太少；慢而平滑是學習率太小；停在高處、調什麼都沒用，就回頭看標籤。最後都用「只改一個地方」確認。',
        mistakes: [
          { answer: { 'dl22-c-e': '0', 'dl22-c-f': '4', 'dl22-c-g': '2', 'dl22-c-raw': '1', 'dl22-c-sum': '3' }, why: '戊和庚的損失都很高，但戊到最後還在穩定往下，庚從第 10 輪起就幾乎不動。用「改一個地方」可以確認。' },
          { answer: { 'dl22-c-e': '2', 'dl22-c-f': '0', 'dl22-c-g': '0', 'dl22-c-raw': '1', 'dl22-c-sum': '3' }, why: '己的訓練損失很低，表示輸入和標籤對得上，只是資料太少，學到的不能用在新的燒製上。' },
        ],
      },
    ],
  },
};
