import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import { mulberry32 } from '@/lib/llm/prng';
import { roundTo } from '@/lib/ml/strict';

const code = String.raw;

/**
 * DL12 深度學習正則化：Dropout 與 Batch Norm (python-code in the deep environment, and ml-explorer: the training
 * explorer's weight decay, dropout and patience, and the normalization explorer; DE4 and ENG-DL4,
 * docs/curriculum/DL4A_TRAINING_LOOP_OPTIMIZERS.md §2.1 and §2.3). A made-up stargazing camp: 120 nights, of which the
 * network learns from 30. tests/dl12-facts.test.ts holds the prose to the page's engine, the dl-python job runs the programs.
 */
/** Both instruments are off by up to 0.5: near the edge some nights are told wrong. */
const nights = (count: number, seed: number) => {
  const u = mulberry32(seed);
  return Array.from({ length: count }, () => { const cloud = 4 * u() - 2, damp = 4 * u() - 2; return [roundTo(cloud + 0.5 * (2 * u() - 1), 2), roundTo(damp + 0.5 * (2 * u() - 1), 2), cloud + 0.5 * damp * damp < 0.6 ? '看得到' : '看不到']; });
};
const camp: MlDataset = {
  id: 'dl12-camp', title: '120 個夜晚', note: '每一列是一個夜晚：傍晚量到的雲量與濕度比平常多或少多少，以及那晚看不看得到星星；',
  columns: [{ id: 'cloud', label: '雲量差', type: 'number', unit: '2 成', decimals: 2 }, { id: 'damp', label: '濕度差', type: 'number', unit: '10%', decimals: 2 }, { id: 'sky', label: '星星', type: 'category', values: ['看不到', '看得到'] }],
  rows: nights(120, 1),
};
const from = { dataset: 'dl12-camp', columns: ['cloud', 'damp'] as [string, string], target: 'sky', held: { rows: 90, seed: 1 } };
const same = { hidden: [[16]], activations: ['tanh' as const], inits: ['xavier' as const], rates: [0.3], batches: [10], epochs: 600, seed: 1 };
const waiting = <W extends 'stopped' | 'best-loss'>(patience: number, what: W) => ({ what, of: 'trained' as const, ...from, hidden: [16], activation: 'tanh' as const, init: 'xavier' as const, weightSeed: 1, spec: { rate: 0.3, batch: 10, epochs: 600, seed: 1, patience } });
const TWO = [[0, 4, 8], [6, 4, 2]];

export const DL12: LessonContent = {
  lessonId: 'DL12',
  motivation: '山上的觀星營地想在傍晚就告訴客人，今晚看不看得到星星。雲太多不行；濕度太高會起霧，太低會揚起沙塵，也不行。問題是營地才開一個月，只有 30 個晚上的紀錄。DL09 已經看過這種情形：網路把 30 筆背得滾瓜爛熟，換成新的夜晚就猜得很差。多等一年當然最好，可是明天就要開始用。這一課學五種在資料不夠時常用的做法，並且看清楚每一種在做什麼、什麼時候反而會幫倒忙。',
  sections: [
    {
      id: 'dl12-gap', title: '先看見問題：兩條曲線分開了',
      blocks: [
        { type: 'p', text: '120 個夜晚裡，只拿 30 個來訓練，其餘 90 個當作驗證資料。網路有 16 個隱藏神經元，練 600 輪。先用「不衰減」按下「開始訓練」，看兩條損失曲線：' },
        { type: 'example', id: 'dl12-x-decay' },
        { type: 'p', text: '訓練損失一路降到 0.076，30 個晚上對了 29 個。驗證損失在第 117 輪降到最低的 0.357，之後開始上升，第 600 輪是 0.478，90 個晚上對 74 個。網路後來學到的，是這 30 個晚上特有的巧合，包括儀器的誤差。這就是過度擬合（過擬合）。' },
        { type: 'p', text: '正則化是各種「讓模型不要把訓練資料背得太死」的做法。它們通常會讓訓練損失變高一點，換來比較低的驗證損失。所以只看訓練損失，會以為正則化把模型弄壞了，一定要看驗證資料。' },
      ],
    },
    {
      id: 'dl12-decay', title: '權重衰減：不准權重長太大',
      blocks: [
        { type: 'p', text: '要在很小的範圍裡從「看得到」跳到「看不到」，網路需要很大的權重。權重衰減讓每個權重每一步都往 0 縮一點，強度用 λ 表示（DL11 看過它和 Adam 搭配的細節）。在上面的探索器換 λ，各練 600 輪：' },
        { type: 'table', head: ['λ', '訓練損失', '驗證損失', '驗證對了幾個（共 90）'], rows: [
          ['0（不衰減）', '0.076', '0.478', '74'], ['0.003', '0.142', '0.356', '74'], ['0.03', '0.315', '0.419', '69'], ['0.3', '0.519', '0.562', '70'],
        ] },
        { type: 'p', text: 'λ ＝ 0.003 時，驗證損失明顯下降。λ 太大就反過來：權重被壓得太小，連訓練資料都學不好，這叫欠擬合。也要注意最後一欄，0.003 時對的數目沒有增加。損失變低，是因為猜錯的那些晚上，網路不再說得那麼肯定。' },
        { type: 'p', text: '在 PyTorch 裡，權重衰減是最佳化器的參數。下面的輸入是 0，所以權重的梯度是 0，只剩衰減在作用：' },
        { type: 'example', id: 'dl12-e-decay' },
        { type: 'p', text: '學習率 0.5、λ ＝ 0.1，權重一步縮小 5%。把 `model.parameters()` 直接交給最佳化器，偏差也會一起衰減：0.5 變成 0.45。偏差只負責平移，不會讓曲線變得曲折，所以很多專案把參數分成兩組，偏差（還有等一下的標準化層）不衰減。' },
      ],
    },
    {
      id: 'dl12-dropout', title: 'Dropout：訓練時隨機關掉神經元',
      blocks: [
        { type: 'p', text: 'dropout 在訓練的每一步，把隱藏層的每個神經元以機率 p 關掉，讓它輸出 0。下一步再重新抽。一個神經元不能指望旁邊的同伴一定在，就不容易湊出只對某幾筆資料有效的組合。' },
        { type: 'example', id: 'dl12-x-dropout' },
        { type: 'table', head: ['關掉的比例 p', '訓練損失', '驗證損失', '驗證對了幾個（共 90）'], rows: [
          ['0', '0.076', '0.478', '74'], ['0.2', '0.144', '0.309', '78'], ['0.5', '0.261', '0.377', '72'],
        ] },
        { type: 'p', text: '在這份資料上，p ＝ 0.2 是這一課所有設定裡最好的。0.5 關得太多，這個只有 16 個神經元的小網路就不夠用了。表上的損失都是所有神經元打開時量的，探索器的曲線也是。' },
        { type: 'p', text: '關掉兩成的神經元，下一層收到的總和就會少兩成。所以沒有被關掉的要除以 1 − p，也就是放大成 1.25 倍，平均才不會變。推論時全部打開、也不放大：' },
        { type: 'example', id: 'dl12-e-drop' },
        { type: 'callout', tone: 'warning', title: '忘了 model.eval()', text: '`nn.Dropout` 看的是模型的模式。驗證或上線之前沒有呼叫 `model.eval()`，神經元還是會被隨機關掉：同一個晚上問兩次，答案可能不同。驗證完要繼續訓練，記得呼叫 `model.train()` 切回來。`torch.no_grad()` 只是不記計算圖，不會關掉 dropout。' },
      ],
    },
    {
      id: 'dl12-stop', title: '提早停止：在變差之前收手',
      blocks: [
        { type: 'p', text: '既然驗證損失會先降後升，就留下最低的那一輪。做法是每一輪都量驗證損失：比目前最好的還低，就把權重存起來；連續好幾輪都沒有進步，就停止，再把最好的權重讀回來。願意等的輪數叫耐心（patience）。' },
        { type: 'example', id: 'dl12-x-stop' },
        { type: 'p', text: '耐心 50 輪時，訓練在第 167 輪停下，用的是第 117 輪的權重，驗證損失 0.357，還省下四百多輪。耐心 20 輪時，第 26 輪就停了：第 6 輪之後驗證損失先回升了一段，再等久一點才會繼續下降。它留下的是第 6 輪，驗證損失 0.420。耐心太短，會被一時的起伏騙走。' },
        { type: 'p', text: '有一件事要誠實：提早停止留下的網路，驗證對了 71 個，比練滿的 74 個還少，雖然損失比較低。該看損失還是看答對幾個，要看這個預測拿來做什麼。下面用 PyTorch 從頭寫一次，資料是另外產生的 30 個晚上，另外用 300 個晚上驗證：' },
        { type: 'example', id: 'dl12-e-stop' },
        { type: 'list', items: [
          '`model.state_dict()` 給的是權重本人，不是副本。之後的更新會連它一起改，所以要用 `copy.deepcopy`。',
          '停下來的時候，模型裡是最後一輪的權重。要用 `load_state_dict` 把最好的讀回來。',
          '停在哪裡是看驗證資料決定的，等於用了驗證資料。最後要報告成績，得用另外留下的測試資料。',
        ] },
      ],
    },
    {
      id: 'dl12-norm', title: 'Batch norm 與 layer norm：把數字拉回同一個範圍',
      blocks: [
        { type: 'p', text: '標準化層放在網路中間，把一層輸出的數字減掉平均，再除以標準差，讓下一層收到的數字不會忽大忽小。兩種常見的層，差別在沿著哪個方向算平均。假設同一批有 4 個晚上，某一層有 3 個神經元：' },
        { type: 'example', id: 'dl12-x-norm' },
        { type: 'list', items: [
          'batch norm 沿著欄：同一個神經元，用這一批所有晚上的數字算平均。',
          'layer norm 沿著列：同一個晚上，用這一層所有神經元的數字算平均。',
        ] },
        { type: 'p', text: '把第四晚的神經元一從 8 改成 −4。沿著欄，第一晚的神經元一跟著從 −1 變成 0：它的答案受到同一批其他晚上影響。沿著列，第一晚完全不變。標準化之後還會乘上 γ、加上 β，這兩個是可以學的參數，讓網路自己決定要不要把範圍改回去。' },
        { type: 'example', id: 'dl12-e-norm' },
        { type: 'p', text: '程式裡的 1e-5 是 ε，避免標準差是 0 的時候除以 0。平均與變異數都不是固定的數字，梯度也會穿過它們。' },
        { type: 'p', text: '推論時常常一次只來一筆，沒有「這一批」可以算平均。所以 batch norm 在訓練時順便累積一份：每看一批，新的累積值 ＝ 0.9 × 舊的 ＋ 0.1 × 這一批的。推論時改用累積值。在探索器切到「累積的平均」，按幾次就看得到它慢慢靠近資料的平均。' },
        { type: 'example', id: 'dl12-e-modes' },
        { type: 'p', text: '訓練模式、一批又只有一筆時，每個神經元的平均就是自己，減完都是 0，PyTorch 會直接報錯。訓練資料的最後一批剛好剩一筆，就會遇到，可以用 DL10 的 `drop_last=True`。layer norm 沒有這個問題，訓練和推論也算得一模一樣。' },
        { type: 'table', head: ['', 'batch norm', 'layer norm'], rows: [
          ['平均沿著', '同一批的資料', '同一筆的特徵'], ['受同一批的其他資料影響', '訓練時會', '不會'], ['訓練與推論', '算法不同，要切換模式', '相同'], ['一批很小時', '平均不準，效果變差', '沒有影響'], ['常見的地方', '影像的卷積網路', 'Transformer、長度不一的序列'],
        ] },
        { type: 'callout', tone: 'note', title: '它主要不是正則化', text: '標準化層最大的作用，是讓訓練比較穩、可以用比較大的學習率。batch norm 的平均每一批都不太一樣，等於加了一點雜訊，所以順帶有一些正則化的效果。不要指望只靠它解決過擬合。' },
      ],
    },
    {
      id: 'dl12-augment', title: '資料擴增：把道理教給網路',
      blocks: [
        { type: 'p', text: '前面幾種方法都在限制網路，資料擴增則是讓資料變多樣。DL10 把箭頭照片上下翻轉，答案不變。營地還有另一個問題：望遠鏡的照片裡，有些亮點是星芒，有些是鏡片的刮痕。手上的 60 張都拍得差不多正中央，實際使用時位置會更偏：' },
        { type: 'example', id: 'dl12-e-augment' },
        { type: 'p', text: '沒有擴增時，60 張訓練照片全對，偏掉的照片卻答對不到七成：它學到的是「哪幾格亮」，圖形換個位置就認不得。每次拿照片時隨機移一格，等於告訴網路「移一點點還是同一個東西」。訓練照片反而沒有全對，偏掉的照片卻好了很多。' },
        { type: 'p', text: '擴增的轉換要符合事實。這裡如果把照片轉 45 度，星芒就變成刮痕了，標籤就錯了。觀星的紀錄也可以擴增，例如加上和儀器誤差差不多大的雜訊；可是不能把雲量變成負的來「增加資料」。只擴增訓練資料，驗證資料要保持原樣。' },
      ],
    },
    {
      id: 'dl12-choose', title: '該先試哪一個',
      blocks: [
        { type: 'p', text: '上面的數字只用了一組起始權重。換 6 組再平均，600 輪的驗證損失是：什麼都不加 0.460，權重衰減 0.003 是 0.340，耐心 50 輪是 0.334，dropout 0.2 是 0.322。三種方法都有幫助，彼此的差距卻很小，不能用來斷定哪一種永遠比較好。' },
        { type: 'list', ordered: true, items: [
          '先確定是過擬合：訓練損失低、驗證損失高。兩個都高是欠擬合，加正則化只會更糟。',
          '能拿到更多資料，或做得出合理的擴增，先做這個。',
          '提早停止幾乎不用成本，預設就加上。',
          '再試權重衰減，λ 一次換 3 到 10 倍；然後試 dropout，從 0.1、0.2 開始。',
          '一次只改一樣。兩種一起用時，每一種通常都要調弱一點。',
        ] },
        { type: 'callout', tone: 'note', title: '這是一個很小的網路', text: '探索器裡的訓練都在你的瀏覽器計算：2 個輸入、16 個神經元、30 筆資料，資料是課程自己產生的。它看得出每種方法的方向。真正的模型要用多大的 λ 和 p，得用自己的驗證資料去試。' },
      ],
    },
  ],
  examples: [
    { id: 'dl12-e-decay', title: '衰減一步，看誰縮小了', description: '一個 2 個輸入的 `nn.Linear`，權重是 2 和 −4，偏差是 1。用三種方式設定權重衰減，各更新一步，印出兩個權重和偏差。', code: { Python: code`import torch
from torch import nn

def one_step(groups_of):
    model = nn.Linear(2, 1)
    with torch.no_grad():
        model.weight.copy_(torch.tensor([[2.0, -4.0]]))
        model.bias.fill_(1.0)
    optimizer = torch.optim.SGD(groups_of(model), lr=0.5)
    # 輸入是 0：權重的梯度是 0，偏差的梯度是 1
    model(torch.zeros(1, 2)).sum().backward()
    optimizer.step()
    return [round(v, 3) for v in model.weight[0].tolist() + [model.bias.item()]]

def plain(model):
    return [{"params": model.parameters()}]

def everything(model):
    return [{"params": model.parameters(), "weight_decay": 0.1}]

def weights_only(model):
    return [{"params": [model.weight], "weight_decay": 0.1}, {"params": [model.bias]}]

print("不衰減:      ", one_step(plain))
print("全部都衰減:  ", one_step(everything))
print("只衰減權重:  ", one_step(weights_only))` }, output: '不衰減:       [2.0, -4.0, 0.5]\n全部都衰減:   [1.9, -3.8, 0.45]\n只衰減權重:   [1.9, -3.8, 0.5]' },
    { id: 'dl12-e-drop', title: 'nn.Dropout 的兩種模式', description: '一萬個 1 通過 `nn.Dropout(0.2)`。每次關掉誰是隨機的，所以只檢查不會變的性質。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
layer = nn.Dropout(0.2)
x = torch.ones(10000)

layer.train()
out = layer(x)
print("訓練時出現的值:", sorted(set(out.tolist())))
off = (out == 0).float().mean().item()
print("大約兩成被關掉:", abs(off - 0.2) < 0.02)
print("平均仍然接近 1:", abs(out.mean().item() - 1) < 0.03)
print("再走一次，關掉的一樣嗎:", torch.equal(layer(x), out))

layer.eval()
print("推論時原樣通過:", torch.equal(layer(x), x))` }, output: '訓練時出現的值: [0.0, 1.25]\n大約兩成被關掉: True\n平均仍然接近 1: True\n再走一次，關掉的一樣嗎: False\n推論時原樣通過: True' },
    { id: 'dl12-e-stop', title: '自己寫提早停止', description: '同樣的起始權重，一次練滿 2000 輪，一次用 50 輪的耐心，比較兩者的訓練與驗證損失。', code: { Python: code`import copy
import numpy as np
import torch
from torch import nn

# 觀星營地：雲量和濕度決定看不看得到星星，兩個儀器都不太準
def nights(count, rng):
    real = rng.uniform(-2, 2, (count, 2))
    clear = real[:, 0] + 0.5 * real[:, 1] ** 2 < 0.6
    read = real + rng.uniform(-0.5, 0.5, (count, 2))
    return torch.tensor(read, dtype=torch.float32), torch.tensor(clear[:, None], dtype=torch.float32)

rng = np.random.default_rng(8)
x, y = nights(30, rng)
x_valid, y_valid = nights(300, rng)
loss_of = nn.BCEWithLogitsLoss()

def train(patience=None, epochs=2000):
    torch.manual_seed(5)
    model = nn.Sequential(nn.Linear(2, 16), nn.Tanh(), nn.Linear(16, 1))
    optimizer = torch.optim.SGD(model.parameters(), lr=0.5)
    best, best_loss, waited = None, float("inf"), 0
    for epoch in range(1, epochs + 1):
        model.train()
        loss = loss_of(model(x), y)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()

        model.eval()
        with torch.inference_mode():
            held = loss_of(model(x_valid), y_valid).item()
        if held < best_loss:
            best, best_loss, waited = copy.deepcopy(model.state_dict()), held, 0
        else:
            waited += 1
            if patience is not None and waited >= patience:
                break
    if patience is not None:
        model.load_state_dict(best)
    with torch.inference_mode():
        return epoch, loss_of(model(x), y).item(), loss_of(model(x_valid), y_valid).item()

full, kept = train(), train(patience=50)
for name, (epoch, loss, held) in [("練完全部", full), ("提早停止", kept)]:
    print(f"{name}：{epoch} 輪，訓練 {loss:.3f}，驗證 {held:.3f}")` }, output: '練完全部：2000 輪，訓練 0.004，驗證 1.205\n提早停止：126 輪，訓練 0.162，驗證 0.360' },
    { id: 'dl12-e-norm', title: '和自己算的比一比', description: '4 筆資料、3 個單位差很多的特徵。自己寫標準化，和 `nn.BatchNorm1d`、`nn.LayerNorm` 比較，再改掉第四筆。', code: { Python: code`import torch
from torch import nn

# 4 筆資料，3 個特徵；每個特徵的單位差很多
x = torch.tensor([[1.0, 20.0, 300.0],
                  [3.0, 60.0, 100.0],
                  [5.0, 40.0, 200.0],
                  [7.0, 80.0, 800.0]])

def by_hand(x, dim):
    mean = x.mean(dim, keepdim=True)
    variance = ((x - mean) ** 2).mean(dim, keepdim=True)
    return (x - mean) / (variance + 1e-5) ** 0.5

batch = nn.BatchNorm1d(3)
layer = nn.LayerNorm(3)
print("batch norm 沿著欄:", torch.allclose(batch(x), by_hand(x, 0), atol=1e-5))
print("layer norm 沿著列:", torch.allclose(layer(x), by_hand(x, 1), atol=1e-5))
print("第一筆，batch norm:", [round(v, 2) for v in batch(x)[0].tolist()])
print("第一筆，layer norm:", [round(v, 2) for v in layer(x)[0].tolist()])

changed = x.clone()
changed[3, 0] = 100.0
print("改第四筆，第一筆的 batch norm 變了嗎:", not torch.equal(batch(changed)[0], batch(x)[0]))
print("改第四筆，第一筆的 layer norm 變了嗎:", not torch.equal(layer(changed)[0], layer(x)[0]))` }, output: 'batch norm 沿著欄: True\nlayer norm 沿著列: True\n第一筆，batch norm: [-1.34, -1.34, -0.19]\n第一筆，layer norm: [-0.78, -0.64, 1.41]\n改第四筆，第一筆的 batch norm 變了嗎: True\n改第四筆，第一筆的 layer norm 變了嗎: False' },
    { id: 'dl12-e-modes', title: 'batch norm 累積了什麼', description: '同一批看 50 次，看累積的平均與變異數；再拿一筆資料，分別用訓練模式與推論模式。', code: { Python: code`import torch
from torch import nn

batch = nn.BatchNorm1d(2)
print("一開始:", batch.running_mean.tolist(), batch.running_var.tolist())

x = torch.tensor([[2.0, 10.0], [6.0, 30.0]])
for _ in range(50):
    batch(x)
print("看過 50 批:", [round(v, 1) for v in batch.running_mean.tolist()],
      [round(v, 1) for v in batch.running_var.tolist()])

one = x[:1]
try:
    batch(one)
except ValueError:
    print("訓練模式、只有一筆: ValueError")

batch.eval()
print("推論模式、只有一筆:", [round(v, 2) for v in batch(one)[0].tolist()])` }, output: '一開始: [0.0, 0.0] [1.0, 1.0]\n看過 50 批: [4.0, 19.9] [8.0, 199.0]\n訓練模式、只有一筆: ValueError\n推論模式、只有一筆: [-0.7, -0.7]' },
    { id: 'dl12-e-augment', title: '星芒還是刮痕', description: '用 60 張照片訓練兩次，一次照原樣，一次每輪隨機移動。再用 400 張位置更偏的照片檢查。', code: { Python: code`import numpy as np
import torch
from torch import nn

PLUS = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])       # 星芒
CROSS = np.array([[1, 0, 1], [0, 1, 0], [1, 0, 1]])      # 鏡片的刮痕

def photos(count, far, rng):
    """7 × 7 的照片；圖形的中心離正中央最多 far 格。"""
    x, y = np.zeros((count, 7, 7)), rng.integers(0, 2, count)
    for i in range(count):
        row, column = 3 + rng.integers(-far, far + 1, 2)
        x[i, row - 1:row + 2, column - 1:column + 2] = CROSS if y[i] else PLUS
    x += rng.normal(0, 0.2, x.shape)
    return torch.tensor(x, dtype=torch.float32), torch.tensor(y[:, None], dtype=torch.float32)

def shifted(x):
    """每張照片各自往上下、左右移 −1、0 或 1 格。"""
    moves = torch.randint(-1, 2, (len(x), 2)).tolist()
    return torch.stack([torch.roll(photo, tuple(move), (0, 1)) for photo, move in zip(x, moves)])

rng = np.random.default_rng(0)
x, y = photos(60, 1, rng)                 # 訓練照片：都拍得差不多正中央
x_valid, y_valid = photos(400, 2, rng)    # 實際使用：位置更偏

def train(change):
    torch.manual_seed(0)
    model = nn.Sequential(nn.Flatten(), nn.Linear(49, 16), nn.Tanh(), nn.Linear(16, 1))
    loss_of, optimizer = nn.BCEWithLogitsLoss(), torch.optim.SGD(model.parameters(), lr=0.5)
    for _ in range(400):
        loss = loss_of(model(change(x)), y)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    model.eval()
    with torch.inference_mode():
        return [((model(a) > 0) == (b > 0.5)).float().mean().item() for a, b in ((x, y), (x_valid, y_valid))]

plain, more = train(lambda x: x), train(shifted)
for name, (seen, real) in [("原本的照片", plain), ("隨機移一格", more)]:
    print(name, "| 訓練照片全對:", seen == 1, "| 偏掉的照片答對七成以上:", real > 0.7)` }, output: '原本的照片 | 訓練照片全對: True | 偏掉的照片答對七成以上: False\n隨機移一格 | 訓練照片全對: False | 偏掉的照片答對七成以上: True' },
  ],
  exercises: [
    {
      id: 'dl12-x-mask', title: '自己寫 dropout',
      statement: '輸入已經抽好每個神經元要不要留下。寫出 dropout 的輸出：訓練時，關掉的變成 0，留下的除以 1 − p；推論時原樣輸出。',
      inputFormat: '第一行是模式（`train` 或 `eval`）與 p。第二行是每個神經元的輸出。第三行是 1（留下）或 0（關掉）。',
      outputFormat: '一行，數字印到小數第四位，用空白分隔。p 小於 0，或大於等於 1 時，只印 `p must be at least 0 and below 1`。',
      constraints: ['使用 float64', '結果是 0 時印 `0.0000`，不要印出負號'],
      samples: [
        { kind: 'normal', input: 'train 0.5\n1 2 3 4\n1 0 1 0\n', output: '2.0000 0.0000 6.0000 0.0000', note: '留下的變成兩倍' },
      ],
      tests: [
        { kind: 'normal', input: 'eval 0.5\n1 2 3 4\n1 0 1 0\n', output: '1.0000 2.0000 3.0000 4.0000', note: '推論時不關、也不放大' },
        { kind: 'normal', input: 'train 0.2\n-1 0.5 2\n1 1 0\n', output: '-1.2500 0.6250 0.0000', note: '除以 1 − p，不是除以 p' },
        { kind: 'edge', input: 'train 0\n3 5\n1 1\n', output: '3.0000 5.0000', note: 'p 是 0，什麼都不做' },
        { kind: 'error', input: 'train 1\n3 5\n0 0\n', output: 'p must be at least 0 and below 1', note: '全部關掉，1 − p 是 0' },
      ],
      hints: [
        '先判斷模式。推論時直接回傳，不要看第三行。',
        '`x * keep / (1 - p)` 一次做完關掉與放大。',
        '`f"{v:z.4f}"` 的 `z` 會把負零印成 0。',
      ],
      solution: { Python: code`import sys
import torch

def dropout(x, keep, p, training):
    if not training:
        return x
    return x * keep / (1 - p)

lines = sys.stdin.read().split("\n")
mode, p = lines[0].split()[0], float(lines[0].split()[1])
x = torch.tensor([float(v) for v in lines[1].split()], dtype=torch.float64)
keep = torch.tensor([float(v) for v in lines[2].split()], dtype=torch.float64)
if not 0 <= p < 1:
    print("p must be at least 0 and below 1")
else:
    print(" ".join(f"{v:z.4f}" for v in dropout(x, keep, p, mode == "train").tolist()))` },
      judge: 'none',
    },
    {
      id: 'dl12-x-table', title: '沿著欄，還是沿著列',
      statement: '不用 `nn.BatchNorm1d` 與 `nn.LayerNorm`，自己把一張表標準化：減掉平均，再除以「變異數加 ε 的平方根」。變異數除以筆數 n，ε 是 0.00001。',
      inputFormat: '第一行是 `batch` 或 `layer`。之後每行一筆資料，數字用空白分隔。',
      outputFormat: '每筆資料一行，數字印到小數第四位，用空白分隔。`batch` 少於 2 筆時，只印 `batch norm needs at least 2 rows`。',
      constraints: ['使用 float64', '結果是 0 時印 `0.0000`，不要印出負號'],
      samples: [
        { kind: 'normal', input: 'batch\n1 10\n3 50\n5 30\n', output: '-1.2247 -1.2247\n0.0000 1.2247\n1.2247 0.0000', note: '每一欄各自標準化' },
      ],
      tests: [
        { kind: 'normal', input: 'layer\n1 10\n3 50\n5 30\n', output: '-1.0000 1.0000\n-1.0000 1.0000\n-1.0000 1.0000', note: '同一張表，沿著列，只有兩個特徵時一定是 −1 和 1' },
        { kind: 'edge', input: 'layer\n1 2 3 10\n', output: '-0.8485 -0.5657 -0.2828 1.6971', note: '只有一筆，layer norm 照樣能算' },
        { kind: 'edge', input: 'batch\n4 1\n4 2\n4 6\n', output: '0.0000 -0.9258\n0.0000 -0.4629\n0.0000 1.3887', note: '第一欄都一樣，變異數是 0，靠 ε 才不會除以 0' },
        { kind: 'error', input: 'batch\n1 2 3\n', output: 'batch norm needs at least 2 rows', note: 'batch norm 只有一筆' },
      ],
      hints: [
        '`x.mean(0, keepdim=True)` 沿著欄，`x.mean(1, keepdim=True)` 沿著列。`keepdim=True` 讓形狀可以直接相減。',
        '`x.var(...)` 預設除以 n − 1，這裡要除以 n。',
      ],
      solution: { Python: code`import sys
import torch

def normalize(x, dim, eps=1e-5):
    mean = x.mean(dim, keepdim=True)
    variance = ((x - mean) ** 2).mean(dim, keepdim=True)
    return (x - mean) / (variance + eps) ** 0.5

lines = sys.stdin.read().strip().split("\n")
way = lines[0].strip()
x = torch.tensor([[float(v) for v in line.split()] for line in lines[1:]], dtype=torch.float64)
if way == "batch" and len(x) < 2:
    print("batch norm needs at least 2 rows")
else:
    for row in normalize(x, 0 if way == "batch" else 1).tolist():
        print(" ".join(f"{v:z.4f}" for v in row))` },
      judge: 'none',
    },
    {
      id: 'dl12-x-patience', title: '提早停止的小幫手',
      statement: '寫一個類別，每一輪收到驗證損失與目前的權重，決定要不要停。權重從 0 開始，每一輪原地加 10，假裝訓練了一輪。印出停在第幾輪，以及最好的是第幾輪、當時的權重。',
      inputFormat: '第一行是耐心。第二行是每一輪的驗證損失。',
      outputFormat: '第一行 `last epoch 輪數`；第二行 `best epoch 輪數 weight 權重`。耐心小於 1 時，只印 `patience must be at least 1`。',
      constraints: ['比目前最好的還低才算進步，相等不算', '沒有用完耐心，就跑到最後一輪'],
      samples: [
        { kind: 'normal', input: '3\n0.9 0.6 0.5 0.55 0.7 0.8 0.4\n', output: 'last epoch 6\nbest epoch 3 weight 30', note: '第 3 輪之後連續 3 輪沒有進步，看不到後面的 0.4' },
      ],
      tests: [
        { kind: 'normal', input: '2\n0.9 0.6 0.65 0.5 0.45 0.46\n', output: 'last epoch 6\nbest epoch 5 weight 50', note: '中間有進步，等待的輪數要重新計算' },
        { kind: 'edge', input: '2\n0.5 0.5 0.5 0.4\n', output: 'last epoch 3\nbest epoch 1 weight 10', note: '相等不算進步' },
        { kind: 'edge', input: '1\n0.3 0.4\n', output: 'last epoch 2\nbest epoch 1 weight 10', note: '耐心只有一輪' },
        { kind: 'error', input: '0\n0.3\n', output: 'patience must be at least 1', note: '耐心是 0' },
      ],
      hints: [
        '記住四件事：最好的損失、它是第幾輪、當時的權重、已經等了幾輪。',
        '權重是原地更新的。直接存 `weight`，之後會跟著變，要存 `weight.clone()`。',
        '一有進步，等待的輪數就歸零。',
      ],
      solution: { Python: code`import sys
import torch

class EarlyStopping:
    def __init__(self, patience):
        self.patience, self.waited = patience, 0
        self.best_loss, self.best_epoch, self.best = float("inf"), 0, None

    def step(self, epoch, loss, weight):
        """回傳 True 表示該停了。"""
        if loss < self.best_loss:
            self.best_loss, self.best_epoch, self.waited = loss, epoch, 0
            self.best = weight.clone()    # 一定要複製：weight 之後會被原地更新
        else:
            self.waited += 1
        return self.waited >= self.patience

lines = sys.stdin.read().split("\n")
patience, losses = int(lines[0]), [float(v) for v in lines[1].split()]
if patience < 1:
    print("patience must be at least 1")
else:
    stopper, weight = EarlyStopping(patience), torch.zeros(1, dtype=torch.int64)
    for epoch, loss in enumerate(losses, start=1):
        weight += 10                      # 假裝訓練了一輪
        if stopper.step(epoch, loss, weight):
            break
    print("last epoch", epoch)
    print("best epoch", stopper.best_epoch, "weight", stopper.best.item())` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl12-q-which', prompt: '訓練損失 0.62，驗證損失 0.64，兩個都很高。同事建議把 dropout 從 0.2 加到 0.5。你會怎麼回答？',
      options: ['好主意，驗證損失比較高，就是過擬合', '這是欠擬合，再加正則化會更糟；先讓模型學得起來', '應該改加 batch norm 的 ε', '把驗證資料也拿來訓練，損失就會降'],
      answer: 1, explanation: '兩個損失差不多而且都高，表示連訓練資料都沒學好。可以加大網路、練久一點、調學習率，或者減少正則化。過擬合是訓練低、驗證高。',
    },
    {
      id: 'dl12-q-scale', prompt: '`nn.Dropout(0.2)` 在訓練模式，某個神經元的輸出是 4，這一次沒有被關掉。它送給下一層的是多少？',
      options: ['4', '3.2', '20', '5'],
      answer: 3, explanation: '留下來的要除以 1 − 0.2 ＝ 0.8，4 ÷ 0.8 ＝ 5，補上被關掉的那兩成。推論時全部打開，才是原本的 4。',
    },
    {
      id: 'dl12-q-eval', prompt: '模型上線之後，同一張照片連續問三次，得到三個不同的機率。模型裡有 dropout 和 batch norm。最可能的原因是？',
      options: ['上線前沒有呼叫 `model.eval()`', '沒有用 `torch.no_grad()`', '權重衰減設得太大', '訓練時沒有設定種子'],
      answer: 0, explanation: '訓練模式下，dropout 每次關掉的神經元不同。`torch.no_grad()` 只省下計算圖，不會改變這兩種層的行為。種子影響的是訓練結果，不會讓同一個模型每次回答不同。',
    },
    {
      id: 'dl12-q-batch', prompt: '顯示卡的記憶體不夠，一批只能放 2 筆很長的文章。中間要放標準化層，哪一種比較適合？',
      options: ['batch norm，因為它有累積的平均', '都不行，標準化至少要 32 筆', 'layer norm，每筆只用自己的特徵算', '兩種算出來一樣，沒有差別'],
      answer: 2, explanation: '一批只有 2 筆時，batch norm 訓練用的平均非常不準，而且文章長短不一，沿著這個方向平均也很麻煩。layer norm 完全不看同一批的其他資料。',
    },
    {
      id: 'dl12-q-copy', prompt: '提早停止的程式在進步時寫 `best = model.state_dict()`，最後 `load_state_dict(best)`。結果和沒有提早停止的最後一輪一模一樣。為什麼？',
      options: ['`load_state_dict` 只會讀偏差', '`best` 指著同一份權重，後面的更新也改到它', '耐心設得太長', '要先呼叫 `model.train()` 才能讀'],
      answer: 1, explanation: '`state_dict()` 裡的張量和模型共用記憶體，最佳化器又是原地更新。要用 `copy.deepcopy(model.state_dict())` 留下那一刻的副本，或直接存成檔案。',
    },
    {
      id: 'dl12-q-augment', prompt: '要訓練網路分辨手寫的 6 和 9，訓練照片不多。哪一種擴增會害了它？',
      options: ['隨機往旁邊移一點', '稍微改變亮度', '加上一點雜訊', '隨機旋轉 180 度'],
      answer: 3, explanation: '6 轉 180 度就是 9，標籤還是寫 6，等於教它錯的答案。其他三種都不會改變這個數字是誰。擴增之前先問：轉換過的照片，人還會給同一個答案嗎？',
    },
    {
      id: 'dl12-q-test', prompt: '試了 40 組 λ、p 與耐心，挑出驗證損失最低的一組，是 0.21。要告訴主管「上線後大概是多少」，怎麼做比較好？',
      options: ['用一份從來沒有參與挑選的測試資料再量一次', '就報 0.21，驗證資料沒有拿來訓練', '報 40 組的平均', '報訓練損失，它最穩定'],
      answer: 0, explanation: '從 40 組裡挑最低的，多少挑到了剛好適合這份驗證資料的運氣，0.21 會偏樂觀。所以要另外留一份測試資料，最後只用一次。',
    },
  ],
  ml: {
    datasets: [camp],
    explorers: [
      {
        type: 'training', id: 'dl12-x-decay', title: '權重衰減：換 λ', views: ['train', 'table'], ...from,
        description: '實心的點是訓練的 30 個晚上，空心的是驗證的 90 個。先用不衰減練完，再換 λ 比較。',
        choices: { ...same, decays: [0, 0.003, 0.03, 0.3] },
      },
      {
        type: 'training', id: 'dl12-x-dropout', title: 'Dropout：換關掉的比例', views: ['train', 'table'], ...from,
        description: '同樣的資料與起始權重，只換 p。看驗證損失的曲線還會不會往上翹。',
        choices: { ...same, dropouts: [0, 0.2, 0.5] },
      },
      {
        type: 'training', id: 'dl12-x-stop', title: '提早停止：換耐心', views: ['train', 'table'], ...from,
        description: '先練到最後一輪，再換成 50 輪與 20 輪的耐心，看它停在哪裡、留下哪一輪。',
        choices: { ...same, patiences: [null, 50, 20] },
      },
      {
        type: 'normalize', id: 'dl12-x-norm', title: '同一張表，兩個方向', views: ['by', 'kept'],
        description: '選一格改掉，看標準化之後哪幾格跟著變；再換方向試一次。',
        features: ['神經元一', '神經元二', '神經元三'], range: { min: -10, max: 10, step: 1 },
        rows: [{ label: '第一晚', values: [2, 6, -2] }, { label: '第二晚', values: [8, 3, 4] }, { label: '第三晚', values: [2, 0, 1] }, { label: '第四晚', values: [8, 3, 1] }],
        later: { batches: [[[2, 6, -2], [8, 3, 4]], [[2, 0, 1], [8, 3, 1]]], times: 40, row: [8, 0, 4] },
      },
    ],
    exercises: [
      {
        id: 'dl12-m-norm', kind: 'table', title: '練習一：手算兩種標準化',
        statement: '兩個晚上、三個神經元。甲是 0、4、8，乙是 6、4、2。變異數除以個數，ε 當作 0。不乘 γ、也不加 β。（誤差 0.01 以內都算對。）',
        blanks: [
          { id: 'one', label: 'batch norm，甲的神經元一', query: { of: 'normed', rows: TWO, way: 'columns', row: 1, column: 1 }, answer: -1, tolerance: 0.01 },
          { id: 'two', label: 'batch norm，乙的神經元二', query: { of: 'normed', rows: TWO, way: 'columns', row: 2, column: 2 }, answer: 0, tolerance: 0.01 },
          { id: 'layer', label: 'layer norm，甲的神經元一', query: { of: 'normed', rows: TWO, way: 'rows', row: 1, column: 1 }, answer: -1.225, tolerance: 0.01 },
          { id: 'other', label: '乙的神經元一改成 100 之後，layer norm，甲的神經元一', query: { of: 'normed', rows: [[0, 4, 8], [100, 4, 2]], way: 'rows', row: 1, column: 1 }, answer: -1.225, tolerance: 0.01 },
        ],
        hints: ['batch norm：先把同一個神經元的兩個數字圈起來。', '甲的三個數字平均是 4，變異數是 (16 ＋ 0 ＋ 16) ÷ 3。', 'layer norm 算甲的時候，會用到乙嗎？'],
        explanation: '神經元一是 0 和 6，平均 3、標準差 3，所以甲是 −1。神經元二兩個都是 4，減掉平均就是 0。甲自己的平均是 4，標準差是 √(32 ÷ 3)，大約 3.266，(0 − 4) ÷ 3.266 大約 −1.225。layer norm 不看別的晚上，乙怎麼改都一樣。',
        mistakes: [
          { answer: { one: '-0.707', two: '0', layer: '-1', other: '-1' }, why: '這是除以 n − 1 的結果。標準化層算這一批的變異數時除以 n。' },
          { answer: { one: '-1.225', two: '0', layer: '-1', other: '-1' }, why: '方向反了：batch norm 沿著同一個神經元，layer norm 沿著同一個晚上。' },
        ],
      },
      {
        id: 'dl12-m-stop', kind: 'table', title: '練習二：耐心的代價',
        statement: '用「提早停止：換耐心」的探索器，把耐心設成 20 輪與 50 輪，各練一次，讀出下面的數字。（損失的誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'short', label: '耐心 20 輪，停在第幾輪', query: waiting(20, 'stopped'), answer: 26 },
          { id: 'shortLoss', label: '耐心 20 輪，留下的那一輪的驗證損失', query: waiting(20, 'best-loss'), answer: 0.42, tolerance: 0.001 },
          { id: 'long', label: '耐心 50 輪，停在第幾輪', query: waiting(50, 'stopped'), answer: 167 },
          { id: 'longLoss', label: '耐心 50 輪，留下的那一輪的驗證損失', query: waiting(50, 'best-loss'), answer: 0.357, tolerance: 0.001 },
        ],
        hints: ['四個數字都在曲線旁邊的說明裡。', '停在第幾輪 ＝ 最好的那一輪 ＋ 耐心。'],
        explanation: '耐心 20 輪時，最好的是第 6 輪，等到第 26 輪沒有進步就停了。耐心 50 輪撐過了那一段起伏，找到第 117 輪，在第 167 輪停下。多練了一百多輪，驗證損失從 0.420 降到 0.357。',
        mistakes: [
          { answer: { short: '6', shortLoss: '0.42', long: '117', longLoss: '0.357' }, why: '第 6 輪和第 117 輪是留下來的那一輪。停下來的時候，已經又等了 20 輪或 50 輪。' },
        ],
      },
    ],
  },
};
