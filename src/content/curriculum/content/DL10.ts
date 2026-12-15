import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * DL10 PyTorch 資料集與 DataLoader (python-code in the deep environment, no explorer: DL_PROGRAMS_ONLY in lessons.ts).
 * Dataset, DataLoader, transforms, splits and collate_fn, on made-up 5 × 5 photos of the arrows painted in a car park. A
 * photo turned upside down keeps its answer, one mirrored left to right does not. The dl-python job runs every program;
 * tests/dl10-facts.test.ts holds the prose to what they print. Worker processes are described, not run.
 */
export const DL10: LessonContent = {
  lessonId: 'DL10',
  motivation: '停車場想讓小車自己看懂地上的箭頭：往左還是往右。照片一張一張存在資料夾裡，有的亮、有的暗，同一個箭頭還被拍了好幾次。DL09 的資料只有 120 列，一次全部放進一個 tensor 就好。照片多了就不能這樣：要用到才讀、一次拿一小批、每一輪換順序，還要保證檢查用的照片沒有混進訓練裡。這一課把這些工作交給 `Dataset` 和 `DataLoader`，訓練迴圈的五行一行都不用改。',
  sections: [
    {
      id: 'dl10-dataset', title: 'Dataset：有幾筆，第 i 筆是什麼',
      blocks: [
        { type: 'p', text: '自己的資料集要回答兩個問題。`__len__` 回答「一共有幾筆」，`__getitem__(i)` 回答「第 i 筆是什麼」，通常是一對：輸入和答案。寫好之後，`len(data)` 和 `data[0]` 就能用。' },
        { type: 'example', id: 'dl10-e-dataset' },
        { type: 'p', text: '照片是 5 × 5 個亮度，0 是全黑，255 是全白。這一張是往右的箭頭：中間那一列是箭頭的桿子，平均最亮，其他地方混了不少雜訊。存的時候用 0 到 255 的整數（`uint8`），一個數字只占 1 個位元組；拿出來時才轉成 `float32`，並加上一個通道，變成 (1, 5, 5)。彩色照片會是 (3, 高, 寬)。' },
        { type: 'list', items: [
          '`__init__` 只記住「資料在哪裡」，例如檔名的清單。',
          '`__getitem__` 才真的打開檔案、轉成 tensor。一萬張照片不必同時放在記憶體裡。',
          '每一筆的形狀要一樣，後面才疊得起來。不一樣時要另外處理，最後一節會看到。',
        ] },
        { type: 'callout', tone: 'note', title: '已經是 tensor 的資料', text: '資料早就整理成 tensor 時，不用自己寫類別。`TensorDataset(X, t)` 的第 i 筆就是 `(X[i], t[i])`。' },
      ],
    },
    {
      id: 'dl10-loader', title: 'DataLoader：分批、洗牌',
      blocks: [
        { type: 'p', text: '`DataLoader` 向資料集一筆一筆要資料，湊滿一批就疊成一個 tensor 交給你。下面用 0 到 9 這十個編號當資料，看它每一批拿了誰：' },
        { type: 'example', id: 'dl10-e-loader' },
        { type: 'table', head: ['設定', '作用', '要注意'], rows: [
          ['`batch_size=4`', '一批 4 筆', '10 筆分成 4、4、2，最後一批比較小'],
          ['`drop_last=True`', '丟掉湊不滿的最後一批', '驗證時不要用，會漏掉資料'],
          ['`shuffle=True`', '每一輪重新洗牌', '訓練用；驗證只是算分數，順序不重要'],
          ['`generator=…`', '指定洗牌用的亂數', '固定種子，重跑才會一樣'],
          ['`num_workers=0`', '由幾個另外的程序幫忙準備資料', '0 代表不用，就在主程式裡做'],
        ] },
        { type: 'p', text: '同一個 loader 走第二輪，順序就換了；用同樣的種子重新建立，又回到第一輪的順序。洗牌很重要：如果照片照「先全部往左、再全部往右」排好，不洗牌的話，每一批只看得到一種答案，權重就會一下往這邊、一下往那邊跑。' },
        { type: 'callout', tone: 'tip', title: '什麼時候需要 num_workers', text: '讀檔和轉換很慢，模型常常在等資料時，可以試 `num_workers=2`：另外開兩個程序先把下一批準備好，順序不會改變。每個程序都有啟動的成本，小資料反而會變慢，要實際量。在 Windows 和 macOS，以及 Python 3.14 之後的 Linux，新的程序會重新載入你的主程式，所以開始訓練的程式碼要放在 `if __name__ == "__main__":` 底下。這一課的程式都用 0，多個程序的做法只有說明，沒有執行過。' },
      ],
    },
    {
      id: 'dl10-transforms', title: '轉換：正規化與擴增',
      blocks: [
        { type: 'p', text: '照片交出去之前，常常要先改一改，這個步驟叫轉換（transform）。轉換就是一個函式：吃一個 tensor，還你一個 tensor。前面的 `Arrows` 在 `__getitem__` 裡呼叫它，所以每拿一次就做一次。' },
        { type: 'p', text: '第一種是正規化：減掉平均，再除以標準差，讓數字落在 0 附近。平均和標準差只能從訓練照片算，規則和 ML04 一樣；驗證照片也用同一組數字。第二種是擴增：每次拿照片時隨機變一點，同一張照片就像有了好幾個版本。' },
        { type: 'example', id: 'dl10-e-transforms' },
        { type: 'p', text: '同一張訓練照片問了八次，有時候被上下翻轉，有時候沒有。驗證照片每次都一樣：驗證要量的是模型，不是運氣，所以只做正規化，不做擴增。' },
        { type: 'table', head: ['擴增', '箭頭的答案', '可以用嗎'], rows: [
          ['上下翻轉', '往右的還是往右', '可以'],
          ['稍微變亮或變暗', '不變', '可以'],
          ['左右翻轉', '往右的變成往左', '不行，除非答案也跟著換'],
        ] },
        { type: 'callout', tone: 'warning', title: '先問：答案還對嗎', text: '左右翻轉用在貓狗照片上沒有問題，用在箭頭上就把答案弄錯了，手寫的文字也一樣。沒有一種擴增適合所有資料。' },
        { type: 'p', text: '影像常用的轉換，例如裁切、旋轉、調整顏色，`torchvision` 這個套件都寫好了。這一課自己寫，所以不用安裝它。' },
      ],
    },
    {
      id: 'dl10-split', title: '切分，並確認沒有重疊',
      blocks: [
        { type: 'p', text: '`random_split(data, [9, 3])` 會隨機分成兩份，`Subset(data, 編號)` 則由你指定要哪幾筆。兩種都不會複製資料，只是記住編號，所以可以拿 `.indices` 出來檢查。' },
        { type: 'example', id: 'dl10-e-split' },
        { type: 'p', text: '第一種切法沒有任何一張照片重複，看起來沒問題。可是 12 張照片只拍了 4 個箭頭，驗證的 3 張裡，每一個箭頭在訓練時都看過了。模型只要認得地上的裂縫，分數就會很漂亮，到了新的停車場卻不行。這叫資料洩漏。' },
        { type: 'p', text: '第二種切法先決定哪個箭頭留給驗證，再把它的照片全部放過去。同一個病人的多張片子、同一段影片的畫面、同一位使用者的紀錄，都要這樣整組切。' },
        { type: 'p', text: '切完以後，轉換也要分開：訓練那一份要擴增，驗證那一份不要。最簡單的做法是先切編號或紀錄，再各建一個 `Dataset`，下面的完整程式就是這樣。如果先建好一個有擴增的資料集，再用 `random_split` 切，兩份用的是同一個資料集，驗證也會跟著被擴增。' },
      ],
    },
    {
      id: 'dl10-full', title: '接上訓練迴圈',
      blocks: [
        { type: 'p', text: '把整條線接起來：200 張訓練、200 張驗證，一批 20 張，訓練 15 輪。迴圈裡的五行和 DL09 一樣，只是外面多了一層 `for x, t in loader`。四次訓練只差在轉換：' },
        { type: 'example', id: 'dl10-e-full' },
        { type: 'table', head: ['轉換', '結果', '原因'], rows: [
          ['什麼都不做', '和丟銅板差不多', '亮度動不動就上百，tanh 一開始就飽和，梯度幾乎是 0（DL02、DL07）'],
          ['正規化', '200 張對了 180 張以上', '輸入都在 0 附近，學得動'],
          ['正規化，加上下翻轉', '也在 180 張以上', '答案沒有變'],
          ['正規化，加左右翻轉', '和丟銅板差不多', '有一半的照片答案是錯的，往左、往右看起來都一樣'],
        ] },
        { type: 'p', text: '第四種最危險：程式沒有錯誤，資料集沒有問題，正規化也做了，只是擴增把答案弄錯了。訓練完一定要看驗證的成績。也別忘了先把幾張轉換後的照片印出來，自己看一眼。' },
        { type: 'p', text: '`nn.Flatten()` 把每張 (1, 5, 5) 攤平成 25 個數字，批次的那一維留著。攤平以後，模型不知道哪些點是鄰居，之後的卷積網路會處理這件事。' },
      ],
    },
    {
      id: 'dl10-collate', title: '長短不一的資料：collate_fn',
      blocks: [
        { type: 'p', text: '小車還記錄了每輛車進場的速度，一秒一個，直到離開鏡頭。有的車 1 秒就過去，有的停了 4 秒，長度不同就疊不起來。把好幾筆變成一批的函式叫 `collate_fn`，可以換成自己的：補 0 到一樣長，再另外記住真正的長度。' },
        { type: 'example', id: 'dl10-e-collate' },
        { type: 'p', text: '補上去的 0 不是資料。第二輛車只有一個速度 20，直接平均會變成 6.67；除以真正的長度，才是 20。所以 `collate_fn` 除了補齊的表，還要把長度一起交出來。' },
        { type: 'p', text: '每一批只補到那一批裡最長的，所以第一批是 2 × 3，第二批是 2 × 4。第四輛車最後的 0.0 是真的停下來了，和補上去的 0 長得一模一樣，也只有長度分得出來。' },
      ],
    },
  ],
  examples: [
    { id: 'dl10-e-dataset', title: '箭頭照片的資料集', description: '產生 160 張 5 × 5 的照片，包成 `Dataset`，看第一張的形狀、亮度與答案。', code: { Python: code`import numpy as np
import torch
from torch.utils.data import Dataset

LEFT = ["..#..", ".#...", "#####", ".#...", "..#.."]

def photos(count, seed):
    rng = np.random.default_rng(seed)
    left = np.array([[c == "#" for c in row] for row in LEFT])
    records = []
    for _ in range(count):
        right = int(rng.integers(0, 2))
        road, paint = rng.integers(20, 100), rng.integers(60, 140)
        picture = road + paint * (left[:, ::-1] if right else left)
        noise = rng.integers(-60, 61, (5, 5))
        records.append((np.clip(picture + noise, 0, 255).astype(np.uint8), right))
    return records

class Arrows(Dataset):
    def __init__(self, records, transform=None):
        self.records, self.transform = records, transform

    def __len__(self):
        return len(self.records)

    def __getitem__(self, i):
        picture, right = self.records[i]
        x = torch.from_numpy(picture).float().unsqueeze(0)    # (1, 5, 5)
        if self.transform:
            x = self.transform(x)
        return x, torch.tensor([float(right)])

data = Arrows(photos(160, seed=3))
print("photos:", len(data))
x, t = data[0]
print("one photo:", tuple(x.shape), x.dtype, " label:", t.item())
for row in x[0].int().tolist():
    print(" ".join(f"{v:3}" for v in row))
print("right arrows:", sum(int(t.item()) for _, t in data), "of", len(data))` }, output: 'photos: 160\none photo: (1, 5, 5) torch.float32  label: 1.0\n  0   0 136  71  36\n  0   0   6  92  41\n 97  72  59 123 128\n  0   0  20  87  73\n 28  16  92  46  37\nright arrows: 85 of 160' },
    { id: 'dl10-e-loader', title: '每一批拿了誰', description: '用編號 0 到 9 當資料，看不洗牌、丟掉最後一批、洗牌兩輪與重新建立。', code: { Python: code`import torch
from torch.utils.data import DataLoader, TensorDataset

data = TensorDataset(torch.arange(10))

def show(name, loader):
    print(f"{name:12}", [batch.tolist() for (batch,) in loader])

show("in order", DataLoader(data, batch_size=4))
show("drop_last", DataLoader(data, batch_size=4, drop_last=True))

loader = DataLoader(data, batch_size=4, shuffle=True, generator=torch.Generator().manual_seed(1))
show("epoch 1", loader)
show("epoch 2", loader)
again = DataLoader(data, batch_size=4, shuffle=True, generator=torch.Generator().manual_seed(1))
show("made again", again)
print("batches in an epoch:", len(loader))` }, output: 'in order     [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9]]\ndrop_last    [[0, 1, 2, 3], [4, 5, 6, 7]]\nepoch 1      [[4, 6, 9, 2], [3, 1, 0, 7], [8, 5]]\nepoch 2      [[6, 8, 5, 1], [3, 7, 2, 4], [0, 9]]\nmade again   [[4, 6, 9, 2], [3, 1, 0, 7], [8, 5]]\nbatches in an epoch: 3' },
    { id: 'dl10-e-transforms', title: '正規化，加上隨機翻轉', description: '從 120 張訓練照片算平均與標準差；同一張照片問八次，看轉換有沒有改變它。', code: { Python: code`import numpy as np
import torch
from torch.utils.data import Dataset

LEFT = ["..#..", ".#...", "#####", ".#...", "..#.."]

def photos(count, seed):
    rng = np.random.default_rng(seed)
    left = np.array([[c == "#" for c in row] for row in LEFT])
    records = []
    for _ in range(count):
        right = int(rng.integers(0, 2))
        road, paint = rng.integers(20, 100), rng.integers(60, 140)
        picture = road + paint * (left[:, ::-1] if right else left)
        noise = rng.integers(-60, 61, (5, 5))
        records.append((np.clip(picture + noise, 0, 255).astype(np.uint8), right))
    return records

class Arrows(Dataset):
    def __init__(self, records, transform=None):
        self.records, self.transform = records, transform

    def __len__(self):
        return len(self.records)

    def __getitem__(self, i):
        picture, right = self.records[i]
        x = torch.from_numpy(picture).float().unsqueeze(0)    # (1, 5, 5)
        if self.transform:
            x = self.transform(x)
        return x, torch.tensor([float(right)])

records = photos(160, seed=3)
train, valid = records[:120], records[120:]
pixels = np.stack([picture for picture, _ in train]).astype(np.float64)
mean, std = float(pixels.mean()), float(pixels.std())
print(f"training photos: mean {mean:.1f}, std {std:.1f}")

def normalize(x):
    return (x - mean) / std

def augment(x):
    if torch.rand(1).item() < 0.5:
        x = x.flip(1)      # top and bottom change places, the answer stays
    return normalize(x)

train_data, valid_data = Arrows(train, augment), Arrows(valid, normalize)
for v in (0, 100, 255):
    print(f"brightness {v:3} -> {normalize(v):5.2f}")

torch.manual_seed(0)
plain = normalize(Arrows(train)[0][0])
same = [torch.equal(train_data[0][0], plain) for _ in range(8)]
print("training photo 0, asked 8 times, unchanged?", same)
print("validation photo 0, always the same?", all(torch.equal(valid_data[0][0], valid_data[0][0]) for _ in range(8)))` }, output: 'training photos: mean 96.3, std 63.4\nbrightness   0 -> -1.52\nbrightness 100 ->  0.06\nbrightness 255 ->  2.50\ntraining photo 0, asked 8 times, unchanged? [False, True, False, False, False, True, False, True]\nvalidation photo 0, always the same? True' },
    { id: 'dl10-e-split', title: '照片沒重疊，箭頭重疊了', description: '12 張照片拍的是 4 個箭頭。比較隨機切分與整組切分。', code: { Python: code`import torch
from torch.utils.data import Subset, TensorDataset, random_split

# 12 photos of 4 arrows: every arrow on the ground was photographed three times.
arrow = torch.tensor([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3])
data = TensorDataset(torch.arange(12), arrow)

def check(name, train, valid):
    rows = set(train.indices) & set(valid.indices)
    arrows = {arrow[i].item() for i in train.indices} & {arrow[i].item() for i in valid.indices}
    print(f"{name}: train {sorted(train.indices)}, valid {sorted(valid.indices)}")
    print(f"  photos in both: {len(rows)}, arrows in both: {sorted(arrows)}")

train, valid = random_split(data, [9, 3], generator=torch.Generator().manual_seed(0))
check("by photo", train, valid)

# Draw whole arrows instead: 3 to learn from, 1 to check with.
_, held = random_split(range(4), [3, 1], generator=torch.Generator().manual_seed(0))
check("by arrow", Subset(data, [i for i in range(12) if arrow[i].item() not in held.indices]),
      Subset(data, [i for i in range(12) if arrow[i].item() in held.indices]))` }, output: 'by photo: train [0, 2, 3, 4, 5, 7, 8, 9, 10], valid [1, 6, 11]\n  photos in both: 0, arrows in both: [0, 2, 3]\nby arrow: train [0, 1, 2, 3, 4, 5, 9, 10, 11], valid [6, 7, 8]\n  photos in both: 0, arrows in both: []' },
    { id: 'dl10-e-full', title: '四種轉換，四次訓練', description: '同樣的模型、種子與輪數，只改變轉換，看驗證的 200 張對了多少。', code: { Python: code`import numpy as np
import torch
from torch.utils.data import Dataset

LEFT = ["..#..", ".#...", "#####", ".#...", "..#.."]

def photos(count, seed):
    rng = np.random.default_rng(seed)
    left = np.array([[c == "#" for c in row] for row in LEFT])
    records = []
    for _ in range(count):
        right = int(rng.integers(0, 2))
        road, paint = rng.integers(20, 100), rng.integers(60, 140)
        picture = road + paint * (left[:, ::-1] if right else left)
        noise = rng.integers(-60, 61, (5, 5))
        records.append((np.clip(picture + noise, 0, 255).astype(np.uint8), right))
    return records

class Arrows(Dataset):
    def __init__(self, records, transform=None):
        self.records, self.transform = records, transform

    def __len__(self):
        return len(self.records)

    def __getitem__(self, i):
        picture, right = self.records[i]
        x = torch.from_numpy(picture).float().unsqueeze(0)    # (1, 5, 5)
        if self.transform:
            x = self.transform(x)
        return x, torch.tensor([float(right)])
from torch import nn
from torch.utils.data import DataLoader

records = photos(400, seed=3)
train, valid = records[:200], records[200:]
pixels = np.stack([picture for picture, _ in train]).astype(np.float64)
mean, std = float(pixels.mean()), float(pixels.std())

def normalize(x):
    return (x - mean) / std

def flipped(dim):
    return lambda x: normalize(x.flip(dim) if torch.rand(1).item() < 0.5 else x)

def train_with(train_transform, valid_transform):
    torch.manual_seed(0)
    loader = DataLoader(Arrows(train, train_transform), batch_size=20, shuffle=True)
    check = DataLoader(Arrows(valid, valid_transform), batch_size=100)
    model = nn.Sequential(nn.Flatten(), nn.Linear(25, 8), nn.Tanh(), nn.Linear(8, 1))
    loss_of = nn.BCEWithLogitsLoss()
    optimizer = torch.optim.SGD(model.parameters(), lr=0.1)
    for epoch in range(15):
        model.train()
        for x, t in loader:
            loss = loss_of(model(x), t)
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
    model.eval()
    with torch.inference_mode():
        return sum(((model(x) > 0) == (t > 0.5)).sum().item() for x, t in check)

for name, for_train, for_valid in [("raw pixels", None, None), ("normalized", normalize, normalize),
                                   ("also flipped up and down", flipped(1), normalize),
                                   ("also flipped left and right", flipped(2), normalize)]:
    right = train_with(for_train, for_valid)
    print(f"{name:28}", "more than 180 of 200 right" if right > 180 else "about a coin toss" if right < 130 else "in between")` }, output: 'raw pixels                   about a coin toss\nnormalized                   more than 180 of 200 right\nalso flipped up and down     more than 180 of 200 right\nalso flipped left and right  about a coin toss' },
    { id: 'dl10-e-collate', title: '補齊，並記住長度', description: '四輛車的速度紀錄長短不同，寫一個 `collate_fn` 補成一張表。', code: { Python: code`import torch
from torch.utils.data import DataLoader, Dataset

class Speeds(Dataset):
    """Each car's speed, once a second, until it left the camera's view."""
    cars = [[12.0, 10.0, 8.0], [20.0], [15.0, 15.0], [9.0, 6.0, 3.0, 0.0]]

    def __len__(self):
        return len(self.cars)

    def __getitem__(self, i):
        return torch.tensor(self.cars[i])

try:
    next(iter(DataLoader(Speeds(), batch_size=2)))
except RuntimeError:
    print("2 cars, 3 and 1 seconds: cannot be stacked")

def pad(rows):
    lengths = torch.tensor([len(row) for row in rows])
    table = torch.zeros(len(rows), int(lengths.max()))
    for i, row in enumerate(rows):
        table[i, :len(row)] = row
    return table, lengths

for table, lengths in DataLoader(Speeds(), batch_size=2, collate_fn=pad):
    print(table.tolist(), "lengths", lengths.tolist())
    for wrong, right in zip(table.mean(dim=1).tolist(), (table.sum(dim=1) / lengths).tolist()):
        print(f"  with the padding {wrong:.2f}, without it {right:.2f}")` }, output: '2 cars, 3 and 1 seconds: cannot be stacked\n[[12.0, 10.0, 8.0], [20.0, 0.0, 0.0]] lengths [3, 1]\n  with the padding 10.00, without it 10.00\n  with the padding 6.67, without it 20.00\n[[15.0, 15.0, 0.0, 0.0], [9.0, 6.0, 3.0, 0.0]] lengths [2, 4]\n  with the padding 7.50, without it 15.00\n  with the padding 4.50, without it 4.50' },
  ],
  exercises: [
    {
      id: 'dl10-x-batches', title: '一批一批拿',
      statement: '把一串數字包成自己的 `Dataset`，用 `DataLoader` 照順序分批，印出每一批有幾筆與平均，最後印出一共幾批。',
      inputFormat: '第一行是一批幾筆，以及要不要丟掉湊不滿的最後一批（1 要、0 不要）。第二行是資料。',
      outputFormat: '每一批一行 `筆數 rows, mean 平均`，平均印到小數第四位；最後一行 `batches 批數`。一批少於 1 筆時，只印 `batch size must be at least 1`。',
      constraints: ['不要洗牌', '使用 float64', '資料至少一筆'],
      samples: [
        { kind: 'normal', input: '4 0\n3 5 1 3 10 20\n', output: '4 rows, mean 3.0000\n2 rows, mean 15.0000\nbatches 2', note: '6 筆分成 4 + 2' },
      ],
      tests: [
        { kind: 'normal', input: '4 1\n3 5 1 3 10 20\n', output: '4 rows, mean 3.0000\nbatches 1', note: '同樣的資料，丟掉最後一批' },
        { kind: 'edge', input: '4 1\n1 2\n', output: 'batches 0', note: '連一批都湊不滿，丟掉之後什麼都不剩' },
        { kind: 'edge', input: '10 0\n7\n', output: '1 rows, mean 7.0000\nbatches 1', note: '只有一筆' },
        { kind: 'error', input: '0 0\n1 2\n', output: 'batch size must be at least 1', note: '一批 0 筆' },
      ],
      hints: [
        '類別裡寫 `__len__` 與 `__getitem__`，`__getitem__` 回傳一個 `torch.tensor(..., dtype=torch.float64)`。',
        '`len(loader)` 就是批數，它已經考慮了 `drop_last`。',
      ],
      solution: { Python: code`import sys
import torch
from torch.utils.data import DataLoader, Dataset

class Numbers(Dataset):
    def __init__(self, values):
        self.values = values

    def __len__(self):
        return len(self.values)

    def __getitem__(self, i):
        return torch.tensor(self.values[i], dtype=torch.float64)

lines = sys.stdin.read().split("\n")
size, drop = [int(v) for v in lines[0].split()]
values = [float(v) for v in lines[1].split()]
if size < 1:
    print("batch size must be at least 1")
else:
    loader = DataLoader(Numbers(values), batch_size=size, drop_last=drop == 1)
    for batch in loader:
        print(f"{len(batch)} rows, mean {batch.mean().item():.4f}")
    print("batches", len(loader))` },
      judge: 'none',
    },
    {
      id: 'dl10-x-normalize', title: '只用訓練資料正規化',
      statement: '前 N 列是訓練資料，其餘是驗證資料。每一欄用訓練資料的平均與標準差，把驗證資料正規化後印出來。標準差除以 N（不是 N − 1）；標準差是 0 的欄，改成除以 1。',
      inputFormat: '第一行是 N。之後每行一列資料，數字用空白分隔。',
      outputFormat: '每一列驗證資料一行，數字印到小數第四位，用空白分隔。訓練或驗證沒有資料時，只印 `need training and validation rows`。',
      constraints: ['使用 float64', '結果是 0 時印 `0.0000`，不要印出負號'],
      samples: [
        { kind: 'normal', input: '2\n0 10\n4 30\n2 20\n8 0\n', output: '0.0000 0.0000\n3.0000 -2.0000', note: '兩欄的平均是 2 與 20，標準差是 2 與 10' },
      ],
      tests: [
        { kind: 'normal', input: '3\n2 1\n4 1\n6 4\n4 2\n0 8\n', output: '0.0000 0.0000\n-2.4495 4.2426', note: '三列訓練資料。用 N − 1 會得到別的數字' },
        { kind: 'edge', input: '3\n5 1\n5 2\n5 3\n7 2\n', output: '2.0000 0.0000', note: '第一欄在訓練資料裡都一樣，標準差是 0' },
        { kind: 'edge', input: '1\n3\n5\n', output: '2.0000', note: '只有一列訓練資料，用 N − 1 會除以 0' },
        { kind: 'error', input: '2\n1\n2\n', output: 'need training and validation rows', note: '沒有驗證資料' },
      ],
      hints: [
        '`X.std(dim=0, correction=0)` 是除以 N 的標準差；不寫 `correction`，預設是除以 N − 1。',
        '`torch.where(std == 0, 1.0, std)` 可以把 0 換成 1。',
        '`f"{v:z.4f}"` 的 `z` 會把負零印成 0。',
        '常見錯誤（測資會抓到）：用全部的資料算平均，等於偷看了驗證資料。',
      ],
      solution: { Python: code`import sys
import torch

lines = [line.split() for line in sys.stdin if line.strip()]
count = int(lines[0][0])
X = torch.tensor([[float(v) for v in line] for line in lines[1:]], dtype=torch.float64)
if count < 1 or count >= len(X):
    print("need training and validation rows")
else:
    train, valid = X[:count], X[count:]
    mean = train.mean(dim=0)
    std = train.std(dim=0, correction=0)
    std = torch.where(std == 0, 1.0, std)
    for row in ((valid - mean) / std).tolist():
        print(" ".join(f"{v:z.4f}" for v in row))` },
      judge: 'none',
    },
    {
      id: 'dl10-x-overlap', title: '檢查別人的切分',
      statement: '同事給你每筆資料屬於哪一組，以及訓練、驗證各拿了哪些編號。找出兩邊重複的編號、兩邊都出現的組，還有兩邊都沒拿的編號。',
      inputFormat: '三行整數：每筆資料的組別（編號從 0 開始）、訓練的編號、驗證的編號。',
      outputFormat: '三行：`rows in both: …`、`groups in both: …`、`rows in neither: …`，由小到大，用空白分隔；沒有時印 `none`。編號超出範圍時，只印 `index out of range`。',
      constraints: ['同一組的資料，訓練和驗證各有一筆，就算兩邊都出現'],
      samples: [
        { kind: 'normal', input: '0 0 1 1 2 2\n0 2 3\n1 4 5\n', output: 'rows in both: none\ngroups in both: 0\nrows in neither: none', note: '編號沒有重複，可是第 0 組兩邊都有' },
      ],
      tests: [
        { kind: 'normal', input: '0 0 1 1\n0 1 2\n2 3\n', output: 'rows in both: 2\ngroups in both: 1\nrows in neither: none', note: '編號 2 兩邊都拿了，它的組當然也重複' },
        { kind: 'edge', input: '7 7 8 9\n0 1\n3\n', output: 'rows in both: none\ngroups in both: none\nrows in neither: 2', note: '編號 2 沒有人拿' },
        { kind: 'edge', input: '5 6\n0\n1\n', output: 'rows in both: none\ngroups in both: none\nrows in neither: none', note: '乾淨的切分，三行都是 none' },
        { kind: 'error', input: '0 1\n0\n2\n', output: 'index out of range', note: '只有兩筆資料，沒有編號 2' },
      ],
      hints: [
        '`group[train]` 可以用一個 list 當編號，一次拿出好幾筆的組別。',
        '兩個 `set` 用 `&` 取共同的部分，用 `-` 取差。',
      ],
      solution: { Python: code`import sys
import torch

def names(values):
    return " ".join(str(v) for v in sorted(values)) or "none"

lines = sys.stdin.read().split("\n")
group = torch.tensor([int(v) for v in lines[0].split()])
train = [int(v) for v in lines[1].split()]
valid = [int(v) for v in lines[2].split()]
if any(i < 0 or i >= len(group) for i in train + valid):
    print("index out of range")
else:
    print("rows in both:", names(set(train) & set(valid)))
    print("groups in both:", names(set(group[train].tolist()) & set(group[valid].tolist())))
    print("rows in neither:", names(set(range(len(group))) - set(train) - set(valid)))` },
      judge: 'none',
    },
    {
      id: 'dl10-x-pad', title: '補齊長短不一的資料',
      statement: '每一行是一輛車的速度紀錄，長度不同。寫一個 `collate_fn`，在後面補 0 到那一批最長的長度，並算出每輛車真正的平均速度。',
      inputFormat: '第一行是一批幾筆。之後每行一輛車的速度，至少一個數字。',
      outputFormat: '每一批先印 `batch 編號: 列數 x 長度`（從 1 開始），接著每輛車一行：補齊後的數字，再接 `mean 平均`。數字用 `:g`，平均印到小數第二位。沒有資料時只印 `no data`。',
      constraints: ['不要洗牌', '使用 float64', '只補到那一批最長的，不是全部最長的'],
      samples: [
        { kind: 'normal', input: '2\n12 10 8\n20\n15 15\n9 6 3 0\n', output: 'batch 1: 2 x 3\n12 10 8 mean 10.00\n20 0 0 mean 20.00\nbatch 2: 2 x 4\n15 15 0 0 mean 15.00\n9 6 3 0 mean 4.50', note: '課文裡的四輛車' },
      ],
      tests: [
        { kind: 'normal', input: '2\n0 0 6\n3\n1 1 1 1\n', output: 'batch 1: 2 x 3\n0 0 6 mean 2.00\n3 0 0 mean 3.00\nbatch 2: 1 x 4\n1 1 1 1 mean 1.00', note: '開頭的 0 是真的速度，要算進平均' },
        { kind: 'edge', input: '3\n4\n6\n', output: 'batch 1: 2 x 1\n4 mean 4.00\n6 mean 6.00', note: '一樣長，不用補；一批也湊不滿' },
        { kind: 'edge', input: '1\n1 2\n5\n', output: 'batch 1: 1 x 2\n1 2 mean 1.50\nbatch 2: 1 x 1\n5 mean 5.00', note: '一批一筆，永遠不用補' },
        { kind: 'error', input: '2\n', output: 'no data', note: '沒有任何車' },
      ],
      hints: [
        '`DataLoader` 的資料集可以直接是一個 list，裡面放長短不同的 tensor。',
        '先用 `torch.zeros(列數, 最長)` 建一張表，再一列一列填進去。',
        '常見錯誤（測資會抓到）：用「不是 0 的個數」當長度。速度真的可以是 0。',
      ],
      solution: { Python: code`import sys
import torch
from torch.utils.data import DataLoader

def pad(rows):
    lengths = torch.tensor([len(row) for row in rows])
    table = torch.zeros(len(rows), int(lengths.max()), dtype=torch.float64)
    for i, row in enumerate(rows):
        table[i, :len(row)] = row
    return table, lengths

lines = [line.split() for line in sys.stdin if line.strip()]
size = int(lines[0][0])
rows = [torch.tensor([float(v) for v in line], dtype=torch.float64) for line in lines[1:]]
if not rows:
    print("no data")
else:
    for number, (table, lengths) in enumerate(DataLoader(rows, batch_size=size, collate_fn=pad), start=1):
        print(f"batch {number}: {table.shape[0]} x {table.shape[1]}")
        for row, mean in zip(table.tolist(), (table.sum(dim=1) / lengths).tolist()):
            print(" ".join(f"{v:g}" for v in row), "mean", f"{mean:.2f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl10-q-count', prompt: '資料集有 103 筆，`batch_size=20`，沒有設定 `drop_last`。一輪有幾批？最後一批有幾筆？',
      options: ['5 批，最後一批 23 筆', '5 批，最後一批 20 筆', '6 批，最後一批 3 筆', '6 批，最後一批 20 筆，不夠的補 0'],
      answer: 2, explanation: '前 5 批拿走 100 筆，剩下的 3 筆自成一批。`drop_last=True` 才會丟掉它們，變成 5 批。DataLoader 不會自己補資料。',
    },
    {
      id: 'dl10-q-lazy', prompt: '一萬張大照片放不進記憶體。讀檔的程式應該寫在哪裡？',
      options: ['`__getitem__`，用到哪一張才讀哪一張', '`__init__`，一次全部讀好', '`__len__`，順便數有幾張', '訓練迴圈裡，`optimizer.step()` 的後面'],
      answer: 0, explanation: '`__init__` 只要記住檔名。DataLoader 要第 i 筆時才呼叫 `__getitem__(i)`，同一時間只有幾批照片在記憶體裡。',
    },
    {
      id: 'dl10-q-augment', prompt: '要訓練模型辨認手寫的 6 和 9。哪一種擴增會把答案弄錯？',
      options: ['整張稍微變亮', '往右移動一個點', '加上一點雜訊', '旋轉 180 度'],
      answer: 3, explanation: '6 轉 180 度就變成 9，標籤卻還是 6。另外三種都不會改變這是哪個數字。',
    },
    {
      id: 'dl10-q-stats', prompt: '正規化用的平均和標準差，應該從哪些資料算？',
      options: ['全部的資料，數字比較準', '只用訓練資料，驗證資料也套用同一組數字', '訓練和驗證各算各的', '每一批自己算'],
      answer: 1, explanation: '驗證資料代表將來才會遇到的資料，不能先拿來算。各算各的也不對：同一個亮度在兩邊會變成不同的數字，模型就看不懂了。',
    },
    {
      id: 'dl10-q-group', prompt: '一段影片切成 1,000 個畫面，用 `random_split` 分成訓練和驗證，驗證 99% 正確；換一段影片卻只有 60%。最可能的原因是？',
      options: ['`random_split` 把同一個畫面分給了兩邊', '驗證資料太少', '前後畫面幾乎一樣，驗證的畫面等於在訓練時看過了', '忘了呼叫 `model.eval()`'],
      answer: 2, explanation: '`random_split` 不會重複拿同一筆，可是第 500 和第 501 個畫面幾乎相同。要照影片切：整段影片不是全部給訓練，就是全部給驗證。',
    },
    {
      id: 'dl10-q-shuffle', prompt: '同一個 `DataLoader` 設了 `shuffle=True` 與固定種子的 `generator`。走兩輪，會看到什麼？',
      options: ['兩輪順序不同；整個程式重跑一次，又得到同樣的兩輪', '兩輪順序完全一樣', '兩輪順序不同，重跑也不會一樣', '第二輪會報錯，因為資料用完了'],
      answer: 0, explanation: '亂數產生器在第一輪之後繼續往下走，所以第二輪不同。重跑時從同樣的種子開始，整串順序就會重現。',
    },
    {
      id: 'dl10-q-pad', prompt: '一批裡有長度 3 和 1 的兩筆資料，`collate_fn` 補 0 之後變成 2 × 3 的表。為什麼還要回傳長度？',
      options: ['不然 DataLoader 會報錯', '讓下一批補到一樣長', '讓模型跑得比較快', '補上去的 0 和真的 0 長得一樣，只有長度能分辨，算平均時才不會算錯'],
      answer: 3, explanation: 'DataLoader 不管你回傳什麼。長度是給後面的計算用的：平均要除以真正的長度，模型也要知道哪些位置該忽略。',
    },
  ],
};
