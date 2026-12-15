import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import type { Kept, RunSpec, Share } from '@/lib/ml/checkpoint';
import type { LearnQuery } from '@/lib/ml/learn';
import { mulberry32 } from '@/lib/llm/prng';
import { roundTo } from '@/lib/ml/strict';

const code = String.raw;

/**
 * DL21 深度學習訓練管線 (python-code in the deep environment, and ml-explorer: the checkpoint explorer, ENG-DL8,
 * docs/curriculum/DL6B_PIPELINE_CLINIC_ENGINE.md §2.1). A lighthouse whose computer runs on sunlight: a training that
 * stops and goes on. The table is drawn from a rule, and the lesson says so. tests/dl21-facts.test.ts holds the prose
 * to the page's engine, the dl-python job runs the programs.
 */
const FOG: MlDataset = (() => {
  const u = mulberry32(22);
  return {
    id: 'dl21-fog', title: '燈塔的 72 個清晨', note: '每一列是一個清晨：濕度比平常高或低多少，空氣比海水暖或冷多少，以及有沒有起霧；',
    columns: [{ id: 'damp', label: '濕度差', type: 'number', unit: '× 10%', decimals: 2 }, { id: 'warm', label: '氣溫減海溫', type: 'number', unit: '× 2 °C', decimals: 2 }, { id: 'fog', label: '起霧', type: 'category', values: ['沒有', '有'] }],
    // A tenth of the answers is turned round, as a watchman half asleep would.
    rows: Array.from({ length: 72 }, () => { const damp = roundTo(4 * u() - 2, 2), warm = roundTo(4 * u() - 2, 2), fog = damp + 0.8 * warm - 0.3 * damp * damp > -0.2 !== u() < 0.1; return [damp, warm, fog ? '有' : '沒有']; }),
  };
})();

const from = { dataset: FOG.id, columns: ['damp', 'warm'] as [string, string], target: 'fog', held: { rows: 24, seed: 1 } };
const spec: RunSpec = { rate: 0.2, half: 10, momentum: 0.9, batch: 8, epochs: 30, seed: 1 }, net = { hidden: [8], activation: 'tanh' as const };
const ALL: Kept = { optim: true, sched: true, rng: true };
const first = (cut: number, kept: Kept): LearnQuery => ({ of: 'resumed', ...from, ...net, spec, cut, kept, what: 'first' });
const parts = (batch: number, size: number, share: Share): LearnQuery => ({ of: 'accumulated', ...from, ...net, seed: 1, batch, size, share, what: 'times' });

export const DL21: LessonContent = {
  lessonId: 'DL21',
  motivation: '外海的小島上有一座無人燈塔。塔裡的電腦靠太陽能板供電，白天訓練預測起霧的模型，天一黑、雲一厚就斷電。管理員每次回來都發現訓練跑到一半，只好從頭再來。後來他學會把權重存下來接著跑，卻又發現結果每次都不太一樣，說不出哪一次才算數。要怎麼做，斷電幾次都能得到同一個模型？',
  sections: [
    {
      id: 'dl21-same', title: '先讓同一個實驗能重跑',
      blocks: [
        { type: 'p', text: '在談斷電之前，先問一個簡單的問題：同一份程式跑兩次，結果會一樣嗎？訓練裡有兩個地方靠亂數決定，一個是起始權重，一個是每一輪讀資料的順序。不管它們的話，每次都會得到不同的模型。' },
        { type: 'p', text: '電腦的亂數其實是照公式算出來的，從一個叫做種子的整數開始。種子相同，後面的每一個亂數都相同。所以開頭先設種子，再把這次用的所有設定寫成一筆紀錄：' },
        { type: 'example', id: 'dl21-e-seed' },
        { type: 'p', text: '紀錄要包含種子、模型的大小、學習率、批次大小、練幾輪，還有程式與套件的版本。少記一樣，三個月後就重跑不出來。' },
        { type: 'callout', tone: 'warning', title: '種子相同，不代表到哪裡都一樣', text: '這裡說的相同，是指同一台機器、同樣的版本與設定。換一種處理器、換一個 PyTorch 版本，加總的順序可能不同，最後幾位小數就會不同，練久了差距還會放大。' },
        { type: 'p', text: '固定種子是為了能重跑，不是為了挑一個好看的結果。下面用燈塔的資料練同一個網路，換幾個種子看看：' },
        { type: 'example', id: 'dl21-x-seed' },
        { type: 'p', text: '種子 1 的驗證損失是 0.27。種子從 1 換到 16，最低 0.26，最高 0.30，24 個驗證的清晨卻每次都對 22 個。所以如果你改了一個設定，損失從 0.28 變成 0.27，還不能說它有用，因為只換種子就有這麼大的差別。比較兩個設定時，兩邊都要跑好幾個種子。' },
      ],
    },
    {
      id: 'dl21-stages', title: '訓練、驗證、測試，各寫成一段',
      blocks: [
        { type: 'p', text: '訓練程式最好分成幾個小函式：一個負責練一輪，一個負責打分數。打分數的那個不更新權重，還要切到 `eval()` 並關掉梯度。資料也分成三份，各有各的工作：' },
        { type: 'table', head: ['資料', '什麼時候用', '拿來決定什麼'], rows: [
          ['訓練', '每一輪', '權重往哪裡改'], ['驗證', '每一輪結束', '要留下哪一輪、用哪一組設定'], ['測試', '全部決定好之後，只看一次', '什麼都不決定，只報告成績'],
        ] },
        { type: 'example', id: 'dl21-e-stages' },
        { type: 'p', text: '程式裡有一個容易寫錯的地方：`state_dict()` 給的是同一份記憶體，不是拷貝。如果不加 `.clone()`，後面的訓練會把「最好的那一輪」一起改掉，最後載入的其實是最後一輪。' },
        { type: 'p', text: '測試集只看一次，是因為看了之後再回頭改設定，它就變成另一份驗證資料，成績會偏高。' },
      ],
    },
    {
      id: 'dl21-stop', title: '斷電之後，接得回去嗎？',
      blocks: [
        { type: 'p', text: '把訓練到一半的狀態存成檔案，叫做檢查點。最直覺的做法是只存權重。下面的網路用動量，學習率從 0.2 開始，每 10 輪減半。它在第 15 輪結束時中斷，再從檢查點接著練到第 30 輪，和從來沒有中斷的那一次比：' },
        { type: 'example', id: 'dl21-x-stop' },
        { type: 'p', text: '一開始只存了權重。從第 16 輪起，兩邊就不同了，練完 30 輪，權重最多差 0.45。把三個方塊都勾起來，每一輪才會完全相同。要接得回去，一共有六件事要對上，各管各的：' },
        { type: 'table', head: ['要接上的事', '沒接上會怎樣'], rows: [
          ['模型的權重', '等於從頭練起'], ['最佳化器的狀態', '動量從 0 開始累積，前面幾步走得不一樣；Adam 的兩個平均也在這裡'], ['排程的狀態', '學習率減半的時間錯了'], ['訓練進度', '不知道已經練完幾輪，會多練或少練'], ['亂數的狀態', '之後抽到的數字都不同，例如 dropout 要關掉哪些神經元'], ['讀資料的順序', '每一批是不同的列。順序如果由亂數決定，接上亂數的狀態就接上了順序'],
        ] },
        { type: 'p', text: '探索器一定會存權重，也一定記得練到第幾輪，所以只讓你選另外三樣。這個網路沒有 dropout，起始權重也早就抽好了，所以在這裡，「亂數的狀態」影響的就只有讀資料的順序。' },
        { type: 'p', text: '有趣的是，只存權重的這一次，最後的驗證損失是 0.25，比沒中斷的 0.27 還低。換 16 個種子來看，有的變好，有的變差。所以少存東西的問題不是成績一定會變差，而是同一個實驗再也重現不出來。' },
        { type: 'p', text: '再試一個：改成第 5 輪中斷，勾選最佳化器和亂數，只漏掉排程。第 6 到第 10 輪全都相同，到第 11 輪才分開。因為前 10 輪的學習率本來就是 0.2，從頭算起也是 0.2，看不出錯。接著跑沒有報錯、前幾輪也都對，還不能證明恢復得正確。' },
        { type: 'p', text: '在 PyTorch 裡，模型、最佳化器和排程都有 `state_dict()`，亂數用 `get_rng_state()`，練完幾輪則是自己記的一個數字。讀資料的順序不用另外存，因為每一輪都用 `torch.randperm` 重抽。下面把五樣存進同一個檔案，再輪流漏掉一樣：' },
        { type: 'example', id: 'dl21-e-resume' },
        { type: 'p', text: '只有漏掉亂數的那一列，第一輪的順序就不同。漏掉訓練進度的那一列，順序和學習率都對，卻又練了 30 輪，總共 45 輪。漏掉最佳化器的那一列，學習率變回 0.2，因為目前的學習率就存在最佳化器裡。' },
        { type: 'p', text: '漏掉排程的那一列，學習率是 0.1，看起來是對的。這也是因為最佳化器有存。錯的是 `StepLR` 以為自己才剛開始，下一次減半會晚 5 輪。探索器的學習率則是從第幾輪直接算出來的，漏掉之後就從頭算起，回到 0.2。PyTorch 的 `LambdaLR` 屬於後面這一種。' },
        { type: 'callout', tone: 'warning', title: '恢復的順序', text: '先把模型、最佳化器和排程都建好，再載入它們的狀態。有些排程在建立的時候，會把起始的學習率寫進最佳化器，`LambdaLR` 就是這樣。如果先載入最佳化器才建立它，剛載入的學習率就被蓋掉了。`StepLR` 不會蓋掉，但照同樣的順序寫，換排程時就不用擔心。' },
        { type: 'list', items: [
          '先寫到另一個檔名，寫完再用 `os.replace` 換上去。寫到一半斷電，舊的檢查點還在。',
          '用 `weights_only=True` 讀檔。舊式的檢查點可以夾帶程式碼，打開來路不明的檔案，等於執行別人的程式。',
          '留兩種檢查點：最近的一個用來接著練，驗證成績最好的一個用來交出去。',
        ] },
        { type: 'callout', tone: 'note', title: '這裡只在一輪結束時存檔', text: '如果一輪要跑好幾個小時，就得在一輪的中間存檔。那還要存這一輪的順序，以及讀到第幾批，這一課沒有示範。有用 GPU 的話，它的亂數狀態也要另外存。' },
      ],
    },
    {
      id: 'dl21-parts', title: '記憶體放不下：把一批分成幾份',
      blocks: [
        { type: 'p', text: '想用 32 列一批，記憶體卻只放得下 8 列，怎麼辦？梯度可以分開算：先算 8 列，`backward()` 之後不更新，也不清掉梯度；再算下 8 列，梯度會自動加上去。四份都算完，才更新一次。這叫做梯度累積。' },
        { type: 'p', text: '要注意的是損失通常是平均。每一份的梯度都是那一份的平均，直接加起來就太大了。看看三種做法和一次算完整批差多少：' },
        { type: 'example', id: 'dl21-x-share' },
        { type: 'p', text: '12 列分成 3 份，每份 4 列。只加起來，梯度是 3 倍，等於不知不覺把學習率放大成 3 倍。除以份數就和整批相同。' },
        { type: 'p', text: '把一批改成 10 列，分成 4、4、2 列，除以份數就不對了，差了 10%。最後一份只有 2 列，卻和其他份有一樣大的發言權。正確的做法是依列數加權：每一份的損失乘上「這一份的列數 ÷ 整批的列數」，不管怎麼分都對。' },
        { type: 'example', id: 'dl21-e-parts' },
        { type: 'p', text: '但是有 batch norm 的時候，怎麼加權都不會相同。它用這一次看到的列算平均與標準差，分成小份，每份的平均就不同。累積只能補梯度，補不了這個。要用小批次訓練時，可以改用 DL12 介紹的 layer norm，它只看自己那一列。' },
      ],
    },
    {
      id: 'dl21-mixed', title: '混合精度：用比較短的數字',
      blocks: [
        { type: 'p', text: '權重通常用 `float32`，一個數字佔 4 個位元組。訓練時最佔記憶體的常常不是權重，而是往前算時留下來、等著算梯度的中間結果。這些結果用 2 個位元組來存，多半就夠準了。' },
        { type: 'p', text: '`torch.autocast` 會替你決定哪些運算用短的數字：矩陣相乘用短的，損失這類怕誤差的運算用長的。權重本身維持 `float32`，這就是「混合」的意思：' },
        { type: 'example', id: 'dl21-e-autocast' },
        { type: 'p', text: '梯度和原本的不完全相同，但相差不大。短的數字有兩種，`bfloat16` 能表示的範圍和 `float32` 差不多，只是比較粗；`float16` 比較細，但範圍小，很小的梯度會直接變成 0。所以用 `float16` 訓練時，要搭配 `torch.amp.GradScaler`，先把損失放大，算完梯度再縮回來。' },
        { type: 'callout', tone: 'note', title: '沒有量到的事', text: '混合精度省下的記憶體與時間，要在支援的 GPU 上才明顯。這裡的程式是在一般處理器上執行的，只檢查了型別和誤差，沒有量速度。在你的機器上值不值得用，要自己量。' },
        { type: 'p', text: '記憶體不夠時，可以照這個順序試：先開混合精度，再把每一份變小並用梯度累積，最後才換小一點的模型。每改一樣，都記在實驗紀錄裡。' },
      ],
    },
  ],
  examples: [
    { id: 'dl21-e-seed', title: '把設定寫成一行，照著再跑一次', description: '用 JSON 記下種子與設定，再讀回來重跑，比較最後的權重。', code: { Python: code`import json
import torch
from torch import nn

settings = {"seed": 7, "hidden": 8, "rate": 0.2, "batch": 8, "passes": 5}
days = torch.Generator().manual_seed(1)
x = torch.randn(48, 2, generator=days)
y = (x[:, :1] + x[:, 1:] > 0).float()

def run(s):
    """隨機的東西只有兩樣：起始權重和每一輪的順序，都從 seed 來。"""
    torch.manual_seed(s["seed"])
    model = nn.Sequential(nn.Linear(2, s["hidden"]), nn.Tanh(), nn.Linear(s["hidden"], 1))
    optimizer = torch.optim.SGD(model.parameters(), lr=s["rate"])
    for _ in range(s["passes"]):
        for rows in torch.randperm(len(x)).split(s["batch"]):
            loss = nn.functional.binary_cross_entropy_with_logits(model(x[rows]), y[rows])
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
    return model[0].weight

line = json.dumps(settings)
first, again = run(settings), run(json.loads(line))
other = run({**settings, "seed": 8})
print("這次實驗的設定:", line)
print("照紀錄再跑一次，權重完全相同:", torch.equal(first, again))
print("只換種子，權重相同:", torch.equal(first, other))` }, output: '這次實驗的設定: {"seed": 7, "hidden": 8, "rate": 0.2, "batch": 8, "passes": 5}\n照紀錄再跑一次，權重完全相同: True\n只換種子，權重相同: False' },
    { id: 'dl21-e-stages', title: '練一輪、打分數、最後測試一次', description: '三份資料分開，用驗證損失決定留下哪一輪。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(3)
x = torch.randn(200, 2)
y = (x[:, :1] + 0.5 * x[:, 1:] ** 2 + 0.6 * torch.randn(200, 1) > 0.3).float()
learned, held, kept = (rows for rows in torch.randperm(200).split([120, 40, 40]))
model = nn.Sequential(nn.Linear(2, 16), nn.Tanh(), nn.Linear(16, 1))
optimizer = torch.optim.SGD(model.parameters(), lr=0.5)
loss_of = nn.functional.binary_cross_entropy_with_logits

def train_one_pass(rows):
    model.train()
    for part in rows[torch.randperm(len(rows))].split(20):
        loss = loss_of(model(x[part]), y[part])
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()

@torch.no_grad()
def evaluate(rows):
    model.eval()
    return loss_of(model(x[rows]), y[rows]).item()

log, best = [], None
for number in range(1, 41):
    train_one_pass(learned)
    log.append(evaluate(held))
    if log[-1] == min(log):
        best = {name: value.clone() for name, value in model.state_dict().items()}
model.load_state_dict(best)
print(f"學的 {len(learned)} 列，挑選用的 {len(held)} 列，最後才看的 {len(kept)} 列")
print("交出去的是驗證損失最低的那一輪:", evaluate(held) == min(log))
print("測試集看了 1 次，是一個有限的數字:", 0 < evaluate(kept) < 10)` }, output: '學的 120 列，挑選用的 40 列，最後才看的 40 列\n交出去的是驗證損失最低的那一輪: True\n測試集看了 1 次，是一個有限的數字: True' },
    { id: 'dl21-e-resume', title: '五樣東西，漏掉一樣會怎樣', description: '第 15 輪存檔、讀回來接著練，和沒有中斷的比較最後的權重。', code: { Python: code`import os
import tempfile
import torch
from torch import nn

torch.manual_seed(0)
x = torch.randn(48, 2)
y = (x[:, :1] + x[:, 1:] ** 2 > 0.5).float()

def parts():
    """先建好最佳化器和排程，之後才載入它們的狀態。"""
    model = nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 1))
    optimizer = torch.optim.SGD(model.parameters(), lr=0.2, momentum=0.9)
    schedule = torch.optim.lr_scheduler.StepLR(optimizer, step_size=10, gamma=0.5)
    return {"model": model, "optimizer": optimizer, "schedule": schedule}

def train(p, done, until):
    """從練完第 done 輪接著練到第 until 輪，傳回每一輪讀資料的順序。"""
    orders = []
    for _ in range(done, until):
        orders.append(torch.randperm(48))
        for rows in orders[-1].split(8):
            loss = nn.functional.binary_cross_entropy_with_logits(p["model"](x[rows]), y[rows])
            p["optimizer"].zero_grad()
            loss.backward()
            p["optimizer"].step()
        p["schedule"].step()
    return orders

def save(p, done, path):
    """先寫到別的檔名，寫完才換上去：寫到一半斷電，舊的檢查點還在。"""
    state = {name: part.state_dict() for name, part in p.items()}
    torch.save({**state, "passes": done, "random": torch.get_rng_state()}, path + ".new")
    os.replace(path + ".new", path)

def resume(path, without=None):
    saved, p = torch.load(path, weights_only=True), parts()
    for name in p:
        if name != without:
            p[name].load_state_dict(saved[name])
    if without != "random":
        torch.set_rng_state(saved["random"])
    return p, 0 if without == "passes" else saved["passes"]

with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, "checkpoint.pt")
    whole = parts()
    train(whole, 0, 15)
    save(whole, 15, path)
    later = train(whole, 15, 30)
    for without in (None, "optimizer", "schedule", "passes", "random"):
        p, done = resume(path, without)
        rate = p["optimizer"].param_groups[0]["lr"]
        orders = train(p, done, 30)
        same = all(map(torch.equal, whole["model"].parameters(), p["model"].parameters()))
        print(f"少了 {without or '（沒有少）'}：再練 {len(orders)} 輪，學習率 {rate}，"
              f"第一輪的順序相同 {torch.equal(orders[0], later[0])}，最後的權重相同 {same}")` }, output: '少了 （沒有少）：再練 15 輪，學習率 0.1，第一輪的順序相同 True，最後的權重相同 True\n少了 optimizer：再練 15 輪，學習率 0.2，第一輪的順序相同 True，最後的權重相同 False\n少了 schedule：再練 15 輪，學習率 0.1，第一輪的順序相同 True，最後的權重相同 False\n少了 passes：再練 30 輪，學習率 0.1，第一輪的順序相同 True，最後的權重相同 False\n少了 random：再練 15 輪，學習率 0.1，第一輪的順序相同 False，最後的權重相同 False' },
    { id: 'dl21-e-parts', title: '梯度累積什麼時候等於大批次', description: '10 列分成兩種份法，比較除以份數與依列數加權，再加上 batch norm 試一次。', code: { Python: code`import copy
import torch
from torch import nn

torch.manual_seed(0)
x, y = torch.randn(10, 4, dtype=torch.float64), torch.arange(10) % 3
plain = nn.Sequential(nn.Linear(4, 6), nn.Tanh(), nn.Linear(6, 3)).double()
normed = nn.Sequential(nn.Linear(4, 6), nn.BatchNorm1d(6), nn.Tanh(), nn.Linear(6, 3)).double()

def gradient(model, size, share):
    """一次最多算 size 列，累積起來，回傳所有的梯度接成的一長串。"""
    model = copy.deepcopy(model)
    parts = torch.arange(10).split(size)
    for rows in parts:
        loss = nn.functional.cross_entropy(model(x[rows]), y[rows])
        (loss * share(len(rows), len(parts))).backward()
    return torch.cat([p.grad.flatten() for p in model.parameters()])

by_parts, by_rows = lambda rows, parts: 1 / parts, lambda rows, parts: rows / 10
for name, model in (("沒有 batch norm", plain), ("有 batch norm", normed)):
    whole = gradient(model, 10, by_rows)
    for size, share, how in ((5, by_parts, "5、5 列，除以份數"), (4, by_parts, "4、4、2 列，除以份數"),
                             (4, by_rows, "4、4、2 列，依列數加權")):
        print(f"{name}，{how}：和一次算 10 列相同", torch.allclose(gradient(model, size, share), whole))` }, output: '沒有 batch norm，5、5 列，除以份數：和一次算 10 列相同 True\n沒有 batch norm，4、4、2 列，除以份數：和一次算 10 列相同 False\n沒有 batch norm，4、4、2 列，依列數加權：和一次算 10 列相同 True\n有 batch norm，5、5 列，除以份數：和一次算 10 列相同 False\n有 batch norm，4、4、2 列，除以份數：和一次算 10 列相同 False\n有 batch norm，4、4、2 列，依列數加權：和一次算 10 列相同 False' },
    { id: 'dl21-e-autocast', title: '哪些數字變短了', description: '在一般處理器上用 `bfloat16` 算一次，看權重、輸出、損失與梯度的型別。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
model = nn.Sequential(nn.Linear(8, 32), nn.Tanh(), nn.Linear(32, 3))
x, y = torch.randn(64, 8), torch.arange(64) % 3

def gradient(loss):
    model.zero_grad()
    loss.backward()
    return torch.cat([p.grad.flatten() for p in model.parameters()])

loss = nn.functional.cross_entropy(model(x), y)
full = gradient(loss)
with torch.autocast("cpu", dtype=torch.bfloat16):
    out = model(x)
    loss = nn.functional.cross_entropy(out, y)
mixed = gradient(loss)
print("權重", model[0].weight.dtype, "輸出", out.dtype, "損失", loss.dtype, "梯度", mixed.dtype)
print("一個數字佔幾個位元組:", x.element_size(), "→", out.element_size())
print("梯度完全相同:", torch.equal(full, mixed))
print("梯度相差不到 5%:", ((full - mixed).norm() / full.norm()).item() < 0.05)` }, output: '權重 torch.float32 輸出 torch.bfloat16 損失 torch.float32 梯度 torch.float32\n一個數字佔幾個位元組: 4 → 2\n梯度完全相同: False\n梯度相差不到 5%: True' },
  ],
  exercises: [
    {
      id: 'dl21-x-plan', title: '斷電之後要重練幾輪',
      statement: '訓練每練完 k 輪存一次檢查點。給你幾次斷電時正在練第幾輪，算出每次要從哪一輪之後接著練、白練了幾整輪。恢復時用最近的檢查點，正在練的那半輪不算在內。',
      inputFormat: '第一行是總輪數與 k。第二行是每次斷電時正在練的輪次，照發生的順序。',
      outputFormat: '每次斷電一行：`cut in pass 幾: go on after pass 幾, 幾 lost`，還沒有檢查點時從 0 之後開始。最後一行是 `幾 full passes trained for 總輪數`，包含白練的整輪。某次斷電的輪次不可能正在練時，印 `pass 幾 is not being trained` 就結束。',
      constraints: ['恢復之後，存檔的輪次不變，仍然是 k 的倍數', '斷電的輪次要大於最近的檢查點，而且不超過總輪數'],
      samples: [
        { kind: 'normal', input: '30 10\n13 27\n', output: 'cut in pass 13: go on after pass 10, 2 lost\ncut in pass 27: go on after pass 20, 6 lost\n38 full passes trained for 30', note: '兩次斷電，白練 2 輪和 6 輪' },
      ],
      tests: [
        { kind: 'normal', input: '12 5\n3 4\n', output: 'cut in pass 3: go on after pass 0, 2 lost\ncut in pass 4: go on after pass 0, 3 lost\n17 full passes trained for 12', note: '兩次都還沒有檢查點，只能從頭開始' },
        { kind: 'edge', input: '30 10\n11\n', output: 'cut in pass 11: go on after pass 10, 0 lost\n30 full passes trained for 30', note: '剛存完檔就斷電，一整輪都沒有白練' },
        { kind: 'edge', input: '10 1\n4 8\n', output: 'cut in pass 4: go on after pass 3, 0 lost\ncut in pass 8: go on after pass 7, 0 lost\n10 full passes trained for 10', note: '每一輪都存檔' },
        { kind: 'error', input: '20 5\n12 9\n', output: 'cut in pass 12: go on after pass 10, 1 lost\npass 9 is not being trained', note: '第二次斷電的輪次，早就存進檢查點了' },
      ],
      hints: [
        '正在練第 c 輪時斷電，練完的是 c − 1 輪。',
        '`n // k * k` 是不超過 n 的最大的 k 的倍數。',
      ],
      solution: { Python: code`total, every = map(int, input().split())
cuts = [int(n) for n in input().split()]
done, thrown = 0, 0          # 檢查點裡練完的輪數；白練的整輪數
for cut in cuts:
    if not done < cut <= total:
        print(f"pass {cut} is not being trained")
        break
    finished = cut - 1       # 斷電的那一輪還沒練完
    kept = max(done, finished // every * every)
    print(f"cut in pass {cut}: go on after pass {kept}, {finished - kept} lost")
    thrown += finished - kept
    done = kept
else:
    print(f"{total + thrown} full passes trained for {total}")` },
      judge: 'none',
    },
    {
      id: 'dl21-x-parts', title: '分幾份算，梯度要一樣',
      statement: '線性模型的預測是 x 與 w 的內積，損失是誤差平方的平均。把資料照順序切成每份最多 k 列，用累積的方式算 w 的梯度，分別依列數加權，以及除以份數。',
      inputFormat: '三段，段落之間空一行：k；w，一行；資料，每行是 x，最後一個數字是答案。',
      outputFormat: '四行：`parts` 與每份的列數；`by rows` 與依列數加權的梯度；`by parts` 與除以份數的梯度，都印到小數第四位；最後是 `same` 或 `not the same`。k 不在 1 到列數之間時，只印 `no such part`。',
      constraints: ['每一份都要自己呼叫 `backward()`，讓 PyTorch 累積', '用 64 位元的浮點數，並用 `torch.allclose` 比較'],
      samples: [
        { kind: 'normal', input: '2\n\n1 0\n\n1 2 3\n0 1 1\n2 1 0\n1 1 1\n3 0 2\n', output: 'parts 2 2 1\nby rows 2.0000 -1.2000\nby parts 2.6667 -1.0000\nnot the same', note: '5 列分成 2、2、1，兩種做法不同' },
      ],
      tests: [
        { kind: 'normal', input: '2\n\n0.5 -1\n\n1 2 3\n0 1 1\n2 1 0\n1 1 1\n', output: 'parts 2 2\nby rows -3.0000 -6.2500\nby parts -3.0000 -6.2500\nsame', note: '剛好分完，兩種做法相同' },
        { kind: 'edge', input: '5\n\n1 0\n\n1 2 3\n0 1 1\n2 1 0\n1 1 1\n3 0 2\n', output: 'parts 5\nby rows 2.0000 -1.2000\nby parts 2.0000 -1.2000\nsame', note: '只有一份，就是整批' },
        { kind: 'error', input: '9\n\n1 0\n\n1 2 3\n0 1 1\n', output: 'no such part', note: '一份比全部的資料還多' },
      ],
      hints: [
        '`torch.arange(n).split(k)` 給出每一份的列號，最後一份可能比較小。',
        '換一種做法之前，把 `w.grad` 設成 `None`，不然會加到上一次的上面。',
      ],
      solution: { Python: code`import sys
import torch

head, w, data = sys.stdin.read().strip().split("\n\n")
size = int(head)
w = torch.tensor([float(v) for v in w.split()], dtype=torch.float64, requires_grad=True)
table = torch.tensor([[float(v) for v in line.split()] for line in data.split("\n")], dtype=torch.float64)
x, y = table[:, :-1], table[:, -1]

def gradient(size, share):
    w.grad = None
    parts = torch.arange(len(x)).split(size)
    for rows in parts:
        loss = ((x[rows] @ w - y[rows]) ** 2).mean()
        (loss * share(len(rows), len(parts))).backward()
    return w.grad

show = lambda name, g: print(name, *(f"{v:.4f}" for v in g.tolist()))
if not 1 <= size <= len(x):
    print("no such part")
else:
    rows = gradient(size, lambda n, parts: n / len(x))
    parts = gradient(size, lambda n, parts: 1 / parts)
    print("parts", *(len(p) for p in torch.arange(len(x)).split(size)))
    show("by rows", rows)
    show("by parts", parts)
    print("same" if torch.allclose(rows, parts) else "not the same")` },
      judge: 'none',
    },
    {
      id: 'dl21-x-momentum', title: '動量有沒有存下來',
      statement: '只有一個權重 w，損失是 ½ (w − 目標)²。用有動量的 SGD 練 n 步，在第 c 步之後中斷，再接著練完。比較中斷與沒中斷的結果。',
      inputFormat: '四行：學習率與動量；n 與 c；w 的起點與目標；`yes` 或 `no`，代表最佳化器的狀態有沒有存。',
      outputFormat: '四行：`stopped at`、`never stopped`、`went on` 後面各接當時的 w，印到小數第四位；最後是 `same` 或 `not the same`。c 不在 0 到 n 之間時，只印 `cannot stop there`。',
      constraints: ['權重一定有存', '用 `torch.optim.SGD` 與它的 `state_dict()`'],
      samples: [
        { kind: 'normal', input: '0.1 0.9\n6 3\n0 10\nno\n', output: 'stopped at 5.1400\nnever stopped 12.5661\nwent on 7.6380\nnot the same', note: '沒存動量，接著練就慢了下來' },
      ],
      tests: [
        { kind: 'normal', input: '0.1 0.9\n6 3\n0 10\nyes\n', output: 'stopped at 5.1400\nnever stopped 12.5661\nwent on 12.5661\nsame', note: '存了動量，完全相同' },
        { kind: 'edge', input: '0.1 0\n6 3\n0 10\nno\n', output: 'stopped at 2.7100\nnever stopped 4.6856\nwent on 4.6856\nsame', note: '動量是 0，沒有東西可以漏掉' },
        { kind: 'edge', input: '0.1 0.9\n6 0\n1 10\nno\n', output: 'stopped at 1.0000\nnever stopped 12.3095\nwent on 12.3095\nsame', note: '還沒開始就中斷' },
        { kind: 'error', input: '0.1 0.9\n6 7\n0 10\nno\n', output: 'cannot stop there', note: '只練 6 步，不會在第 7 步之後中斷' },
      ],
      hints: [
        '接著練的那一邊要建立新的權重與新的最佳化器，再決定要不要載入狀態。',
        '`.item()` 取出目前的數字，之後原本的權重再怎麼改都不影響它。',
        '最佳化器的 `state_dict()` 也是同一份記憶體。兩邊都在練的時候，一邊會改掉另一邊的動量，所以要用 `copy.deepcopy` 留下副本，或先存成檔案再讀回來。',
      ],
      solution: { Python: code`import copy
import torch

rate, momentum = map(float, input().split())
steps, cut = map(int, input().split())
start, target = map(float, input().split())
kept = input().strip() == "yes"

def new(value):
    w = torch.tensor([value], dtype=torch.float64, requires_grad=True)
    return w, torch.optim.SGD([w], lr=rate, momentum=momentum)

def train(w, optimizer, steps):
    for _ in range(steps):
        optimizer.zero_grad()
        (0.5 * (w - target) ** 2).sum().backward()
        optimizer.step()

if not 0 <= cut <= steps:
    print("cannot stop there")
else:
    whole, optimizer = new(start)
    train(whole, optimizer, cut)
    weight, state = whole.item(), copy.deepcopy(optimizer.state_dict())
    again, other = new(weight)
    if kept:
        other.load_state_dict(state)
    train(again, other, steps - cut)
    train(whole, optimizer, steps - cut)
    print(f"stopped at {weight:.4f}")
    print(f"never stopped {whole.item():.4f}")
    print(f"went on {again.item():.4f}")
    print("same" if torch.equal(whole, again) else "not the same")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl21-q-seed', prompt: '你設了種子，在自己的電腦上重跑結果完全相同。同事用同一份程式、同一個種子，最後幾位小數卻不同。最可能是？',
      options: ['種子一定沒有設成功', '資料被改過了', '處理器或套件版本不同，加總的順序就可能不同', '同事的種子要再加 1'],
      answer: 2, explanation: '種子只保證同一台機器、同樣的版本與設定會相同。所以實驗紀錄也要寫版本，比較結果時也不該只看最後幾位。',
    },
    {
      id: 'dl21-q-weights', prompt: '檢查點只存了模型的權重。用 Adam 接著訓練，頭幾輪的損失突然往上跳，最可能的原因是？',
      options: ['Adam 的兩個平均從 0 重新開始', '權重的檔案壞了', '驗證資料被打亂了', '批次變大了'],
      answer: 0, explanation: 'Adam 靠梯度的平均與平方的平均決定每一步走多遠，這些放在最佳化器的狀態裡。只存權重，它們就全部歸零。',
    },
    {
      id: 'dl21-q-quiet', prompt: '恢復訓練之後，程式沒有報錯，前 5 輪的損失也和沒中斷的完全相同。可以確定恢復正確嗎？',
      options: ['可以，5 輪已經很多了', '可以，有錯的話程式會報錯', '不可以，損失相同是巧合', '不可以，也許排程漏掉了，要到下一次換學習率才看得出來'],
      answer: 3, explanation: '探索器在第 5 輪中斷、只漏掉排程，就是到第 11 輪才分開。要確認恢復正確，應該練到結束，逐一比較最後的權重。',
    },
    {
      id: 'dl21-q-best', prompt: '程式在驗證損失最低時寫了 `best = model.state_dict()`，練完之後載入 `best`，成績卻和最後一輪一樣。為什麼？',
      options: ['最後一輪剛好就是最好的', '`best` 指的是同一份記憶體，後面的訓練把它一起改了', '`load_state_dict` 沒有作用', '驗證時忘了關掉梯度'],
      answer: 1, explanation: '`state_dict()` 不會拷貝。要用 `.clone()` 把每個權重複製一份，或者直接存成檔案。',
    },
    {
      id: 'dl21-q-sum', prompt: '把一批 64 列分成 8 份累積，每份 8 列，損失用平均，沒有除以任何數就更新。和一次算 64 列相比，會怎樣？',
      options: ['完全相同', '梯度變成八分之一', '梯度變成 8 倍，像是學習率放大了 8 倍', '梯度正負相反'],
      answer: 2, explanation: '每份的梯度都是 8 列的平均，8 份加起來就是整批平均的 8 倍。每份的損失先乘上 8 ÷ 64 就對了。',
    },
    {
      id: 'dl21-q-norm', prompt: '哪一種模型，就算依列數加權，梯度累積也不會等於大批次？',
      options: ['有 batch norm 的模型', '有 layer norm 的模型', '有兩個隱藏層的模型', '輸出三個類別的模型'],
      answer: 0, explanation: 'Batch norm 用這一次看到的列算平均與標準差，份量變小，數字就變了。Layer norm 只看自己那一列，不受影響。',
    },
    {
      id: 'dl21-q-test', prompt: '看完測試成績之後，你覺得還能更好，於是調了學習率再測一次。問題在哪裡？',
      options: ['測試資料會被用光', '測試資料參與了選擇，報告的成績會偏高', '學習率不能改第二次', '沒有問題，測試越多次越準'],
      answer: 1, explanation: '只要看過成績再回頭改，測試資料就成了另一份驗證資料。要調設定就看驗證成績，測試留到全部決定好再看一次。',
    },
  ],
  ml: {
    datasets: [FOG],
    explorers: [
      {
        type: 'training', id: 'dl21-x-seed', title: '只換種子，差多少', views: ['train', 'table'], ...from,
        description: '先按「開始訓練」，記下驗證損失與驗證資料對了幾列。再把亂數種子改成別的數字，重新訓練。',
        choices: { hidden: [[8]], activations: ['tanh'], inits: ['xavier'], rates: [0.2], batches: [8], epochs: 60, seed: 1 },
      },
      {
        type: 'checkpoint', id: 'dl21-x-stop', title: '第 15 輪之後斷電', views: ['resume'], ...from, ...net, spec, cuts: [15, 5, 25],
        description: '權重一定有存。逐一勾選另外三樣，看從第幾輪開始不同；再換一個中斷的輪次。',
      },
      {
        type: 'checkpoint', id: 'dl21-x-share', title: '分成幾份，怎麼加起來', views: ['accumulate'], ...from, ...net, spec, cuts: [15], parts: { batches: [12, 10], sizes: [4, 5] },
        description: '換一批的列數與一次最多算幾列，看哪一種做法和一次算完整批相同。',
      },
    ],
    exercises: [
      {
        id: 'dl21-m-first', kind: 'table', title: '練習一：從第幾輪開始不同？',
        statement: '用「第 15 輪之後斷電」的探索器，預設的種子。填入接著練的結果第一次和沒中斷的不同，是在第幾輪；全部相同就填 0。',
        blanks: [
          { id: 'all', label: '第 15 輪中斷，三樣都存', query: first(15, ALL), answer: 0 },
          { id: 'none', label: '第 15 輪中斷，只存權重', query: first(15, { optim: false, sched: false, rng: false }), answer: 16 },
          { id: 'late', label: '第 5 輪中斷，只漏掉排程', query: first(5, { ...ALL, sched: false }), answer: 11 },
          { id: 'order', label: '第 5 輪中斷，只漏掉亂數', query: first(5, { ...ALL, rng: false }), answer: 6 },
        ],
        hints: ['表格只列出中斷之後的幾輪，答案寫在最上面的說明裡。', '學習率每 10 輪減半。前 10 輪的學習率，從頭算起也一樣。'],
        explanation: '漏掉動量或亂數，下一輪就不同。漏掉排程則要等到學習率本來該換的時候：第 5 輪中斷，到第 11 輪才該減半。',
        mistakes: [
          { answer: { all: '0', none: '16', late: '6', order: '6' }, why: '漏掉排程時，第 6 到第 10 輪的學習率仍然是 0.2，和沒中斷的一樣。' },
          { answer: { all: '0', none: '15', late: '11', order: '5' }, why: '檢查點是在那一輪結束時存的，那一輪還相同，要從下一輪算起。' },
        ],
      },
      {
        id: 'dl21-m-parts', kind: 'table', title: '練習二：梯度是整批的幾倍？',
        statement: '用「分成幾份，怎麼加起來」的探索器，預設的種子，填入梯度的長度是一次算完整批的幾倍。',
        blanks: [
          { id: 'sum', label: '12 列，每份 4 列，只加起來', query: parts(12, 4, 'none'), answer: 3, tolerance: 0.001 },
          { id: 'even', label: '10 列，每份 5 列，除以份數', query: parts(10, 5, 'parts'), answer: 1, tolerance: 0.001 },
          { id: 'uneven', label: '10 列，每份最多 4 列，除以份數', query: parts(10, 4, 'parts'), answer: 1.097, tolerance: 0.001 },
          { id: 'rows', label: '10 列，每份最多 4 列，依列數加權', query: parts(10, 4, 'rows'), answer: 1, tolerance: 0.001 },
        ],
        hints: ['前兩格不用探索器也算得出來：先想有幾份。', '每份一樣大的時候，除以份數和依列數加權是同一回事。'],
        explanation: '每份一樣大時，只加起來就是份數倍，除以份數就對。最後一份比較小時，只有依列數加權是對的。',
        mistakes: [
          { answer: { sum: '4', even: '1', uneven: '1.097', rows: '1' }, why: '4 是每份的列數。12 列分成 3 份，加起來是 3 倍。' },
          { answer: { sum: '3', even: '1', uneven: '1', rows: '1' }, why: '10 列分成 4、4、2，最後一份比較小，除以份數就不等於整批的平均。' },
        ],
      },
      {
        id: 'dl21-m-which', kind: 'classify', title: '練習三：檢查點漏了什麼？',
        statement: '五個人接著訓練之後，都和沒中斷的結果不同。從線索判斷各漏了什麼。',
        categories: ['亂數的狀態', '最佳化器的狀態', '排程的狀態', '最好的那一輪', '訓練進度'],
        items: [
          { id: 'dl21-c-lr', text: '學習率是從第幾輪算出來的。中斷前是 0.05，恢復之後印出來是 0.2', answer: 2, why: '排程不知道自己練到第幾輪，從頭算起，學習率就回到起點。' },
          { id: 'dl21-c-order', text: '學習率和動量都對，但恢復之後的第一批，讀到的是不同的列', answer: 0, why: '每一輪的順序由亂數決定，亂數的狀態沒有接上。' },
          { id: 'dl21-c-passes', text: '說好練 30 輪。在第 15 輪中斷，恢復之後每一步都對，最後卻總共練了 45 輪', answer: 4, why: '程式不知道已經練完 15 輪，又從頭數了 30 輪。' },
          { id: 'dl21-c-speed', text: '讀到的列和學習率都對，恢復之後的第一步卻走得比較短', answer: 1, why: '動量從 0 開始累積，第一步少了之前累積的那一段。' },
          { id: 'dl21-c-best', text: '接著練的過程完全相同，交出去的模型卻只考慮了恢復之後的那幾輪', answer: 3, why: '目前最低的驗證損失與那一輪的權重也要存，不然恢復之後會從頭挑起。' },
        ],
        hints: ['先問：哪一個數字不對？學習率、讀到的列，還是走的距離？', '過程相同、結果不同，問題就在挑選的那一步。'],
        explanation: '接著訓練需要權重、最佳化器、排程、訓練進度與亂數；接著挑選，還需要目前為止最好的成績與那一輪的權重。',
        mistakes: [
          { answer: { 'dl21-c-lr': '1', 'dl21-c-order': '0', 'dl21-c-passes': '4', 'dl21-c-speed': '1', 'dl21-c-best': '3' }, why: '這裡的學習率是排程從第幾輪算出來的，不是最佳化器決定的。' },
          { answer: { 'dl21-c-lr': '2', 'dl21-c-order': '0', 'dl21-c-passes': '4', 'dl21-c-speed': '2', 'dl21-c-best': '3' }, why: '學習率已經對了，走得比較短是因為少了累積的動量。' },
        ],
      },
    ],
  },
};
