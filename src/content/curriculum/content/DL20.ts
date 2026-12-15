import type { LessonContent } from '../schema';
import type { WindowExplorer } from '@/lib/ml/sequential';
import type { SplitSpec, WindowSpec } from '@/lib/ml/windows';

const code = String.raw;

/**
 * DL20 序列建模實務 (python-code in the deep environment, and ml-explorer: the window explorer, ENG-DL7,
 * docs/curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md §2.2). A shuttle bus to the hot springs: 42 days of passengers, made
 * up for the lesson, and the lesson says so. An answer that leaks and an input out of the past are kept apart
 * throughout. tests/dl20-facts.test.ts holds the prose to the page's engine, the dl-python job runs the programs.
 */
/** Six weeks from a Monday: Saturdays and Sundays are busy, and every week a little busier. */
const series: WindowExplorer['series'] = {
  label: '乘客', unit: '人', step: '天',
  values: [65, 54, 60, 59, 80, 120, 114, 70, 59, 69, 63, 81, 126, 117, 67, 61, 73, 68, 85, 130, 115, 72, 67, 77, 80, 98, 142, 122, 75, 72, 73, 75, 97, 137, 124, 78, 81, 79, 86, 105, 149, 133],
};
const WEEK: WindowSpec = { size: 7, ahead: 1, stride: 1 }, LATER: WindowSpec = { size: 7, ahead: 3, stride: 1 }, BY_TIME: SplitSpec = { way: 'time', share: 0.25, gap: 0 };
const count = (window: WindowSpec) => ({ of: 'window-count' as const, length: series.values.length, window });
const part = (what: 'train' | 'held' | 'unused' | 'leaked' | 'past') => ({ of: 'window-split' as const, length: series.values.length, window: LATER, split: BY_TIME, what });

export const DL20: LessonContent = {
  lessonId: 'DL20',
  motivation: '溫泉區的接駁車每天早上要決定派幾輛。派少了，客人在山下排隊；派多了，空車白跑。站長手上有每天的乘客數，想知道明天會來多少人。前面幾課學了 RNN、卷積和 Transformer，每一種都能讀序列，可是手上的資料只有一長串數字，不是一筆一筆的「輸入和答案」。怎麼切、怎麼分訓練和驗證、怎麼知道模型真的有用，比選哪一種網路更容易出錯。',
  sections: [
    {
      id: 'dl20-cut', title: '把一長串切成一筆一筆',
      blocks: [
        { type: 'p', text: '模型要的是很多筆（輸入, 答案）。做法是拿一個固定長度的視窗，從頭開始滑：視窗裡的數字是輸入，緊接在後面的數字是答案，然後往後移一點，再切下一筆。這叫做滑動視窗。' },
        { type: 'p', text: '要決定三件事：輸入看多長，往後猜多久，每一筆往後移多少。看 7 天剛好包含一個週末；每次只移 1 天，切出來的筆數最多。' },
        { type: 'example', id: 'dl20-x-cut' },
        { type: 'p', text: '42 天的資料，看 7 天猜 1 天，每次移 1 天，可以切成 42 − 7 − 1 ＋ 1 ＝ 35 筆。看起來不少，其實相鄰的兩筆只差一天，內容大部分重複。換成每次移 7 天，只剩 5 筆。筆數變多，不代表資料變多。' },
        { type: 'example', id: 'dl20-e-cut' },
        { type: 'p', text: '`unfold` 一次切完，不用寫迴圈。文字也是一樣的做法：先換成 token 的編號，再切成固定長度的片段。練習猜下一個字時，答案就是同一段往後移一格，所以常讓每一筆移動的距離等於片段的長度，片段之間不重複。' },
      ],
    },
    {
      id: 'dl20-split', title: '訓練和驗證怎麼分',
      blocks: [
        { type: 'p', text: '一般的資料，隨機抽四分之一當驗證就好。滑動視窗不行，因為相鄰的兩筆會共用數字。驗證要猜的那一天，很可能就在某一筆訓練資料裡：' },
        { type: 'example', id: 'dl20-x-split' },
        { type: 'p', text: '隨機抽的時候，9 筆驗證裡有 8 筆的答案，訓練時已經看過，這叫做答案洩漏。換成照時間分：前面的日子訓練，後面的日子驗證。11 筆驗證的答案全部是新的，洩漏變成 0。' },
        { type: 'p', text: '表格裡還有另一個數字：有 7 筆驗證的輸入，用到了訓練看過的日子。這沒有問題。星期一早上要猜今天的乘客，上個星期的數字本來就看得到。要擋的是答案，不是過去。' },
        { type: 'table', head: ['驗證資料的哪一部分，訓練時看過', '有問題嗎', '為什麼'], rows: [
          ['答案', '有', '模型可以直接背出來，驗證分數不能代表新的日子'], ['輸入', '沒有', '真正使用時，過去的數字也都看得到'],
        ] },
        { type: 'p', text: '視窗互相重疊時，隨機切分幾乎都會洩漏，但分數不一定會因此變得好看。下面的程式用兩種序列、兩種做法，比較「隨機切分的驗證」和「真正的未來」：' },
        { type: 'example', id: 'dl20-e-random' },
        { type: 'p', text: '序列很穩定時，看不出差別。序列的高低會慢慢漂移，模型又是去找相似的舊資料時，差別就很明顯：驗證時它找得到前後一兩個小時的鄰居，到了未來就沒有鄰居可以抄。你事先不知道自己的資料是哪一種，所以要預測未來，就照時間分。' },
        { type: 'callout', tone: 'note', title: '不是每種資料都要照時間分', text: '分法要像真正使用時的樣子。預測明天，就照時間分。判斷一段錄音是不是咳嗽，用在新的病人身上，就照病人分，同一個人的錄音不能同時出現在兩邊。每一筆都互不相關時，隨機分才沒問題。' },
      ],
    },
    {
      id: 'dl20-later', title: '往後猜好幾天',
      blocks: [
        { type: 'p', text: '車要提前三天調度，一次就要猜三天。這時有些筆的答案會跨過分界：第一天在訓練期間，第三天在驗證期間。放哪一邊都不對，所以兩邊都不用。' },
        { type: 'example', id: 'dl20-x-later' },
        { type: 'p', text: '照時間分，22 筆訓練、9 筆驗證，2 筆跨過分界的不用，答案洩漏還是 0。不需要另外留空隙，答案就已經沒有洩漏了。' },
        { type: 'p', text: '那麼什麼時候要再空幾天？當分界之後的頭幾天，在真實情況下根本還拿不到資料的時候。例如乘客數要過三天才整理好，或是答案要累積三天才算得出來。空 3 天之後，驗證剩下 6 筆。空隙是為了模仿資料晚到，不是每次都要有。' },
        { type: 'p', text: '只切一次，驗證的日子可能剛好特別閒或特別忙。資料夠長的話，可以把分界往後移幾次，每次都用前面訓練、用接下來的一段驗證，再看平均。這叫做滾動驗證。' },
      ],
    },
    {
      id: 'dl20-scale', title: '標準化也會偷看未來',
      blocks: [
        { type: 'p', text: '網路喜歡 0 附近的數字，所以要先減掉平均、除以標準差。平均和標準差只能用訓練期間算，再拿同一組數字去處理驗證和未來：' },
        { type: 'example', id: 'dl20-e-scale' },
        { type: 'p', text: '客人一直增加的時候，用全部的資料算平均，等於先告訴模型「以後會比現在高」。報告誤差時也記得換回原來的單位：「平均差 8 個人」比「平均差 0.3」有用得多。' },
      ],
    },
    {
      id: 'dl20-length', title: '長短不一的序列',
      blocks: [
        { type: 'p', text: '不是每一筆都一樣長。有的車跑 3 站，有的跑 6 站。要放進同一批，得把短的補到一樣長，這叫做 padding。補上去的是假的資料，不能讓它影響結果。循環網路有兩種處理方法：' },
        { type: 'example', id: 'dl20-e-pack' },
        { type: 'p', text: '最後一步不能直接拿。短的序列在補上去的 0 那裡又走了好幾步，狀態已經變了。一種方法是照每一筆的長度，取真正的最後一步；另一種是用 `pack_padded_sequence` 打包，讓網路完全跳過補的位置，最後的狀態就是對的，要算的步數也比較少。`enforce_sorted=False` 讓你不必先照長度排好。' },
        { type: 'p', text: 'Transformer 沒有「最後一步」的問題，但每個位置會看到所有的位置，所以要用遮罩把補的位置擋掉。取平均和算誤差也一樣：' },
        { type: 'example', id: 'dl20-e-mask' },
        { type: 'p', text: '檢查的方法很簡單：把補的位置換成別的數字，結果不應該改變。最後兩行是容易忽略的地方。誤差如果除以全部的格子，補得越多，看起來就越小，不同批次之間也不能比。' },
      ],
    },
    {
      id: 'dl20-conv', title: '1D 卷積：用一排核滑過時間',
      blocks: [
        { type: 'p', text: 'DL13 的卷積核在圖片上往兩個方向滑，1D 卷積只沿著時間滑。核的大小是 5，代表每個輸出看 5 個連續的小時，同一組權重用在每個時間點。`nn.Conv1d` 要的形狀是（筆, 每步幾個數字, 步數），和 `batch_first` 的循環網路相反：' },
        { type: 'example', id: 'dl20-e-conv' },
        { type: 'p', text: '兩邊都補 0 的時候，第 14 小時的輸出會看到第 16 小時的輸入，也就是看到未來。如果每個時間點都要給出預測，就只在左邊補，每個輸出只看得到自己和過去。這叫做因果卷積。如果只在視窗讀完之後給一個答案，視窗裡都是過去，就不用擔心。' },
        { type: 'p', text: '一層只看得到 5 個小時，疊兩層看得到 9 個。想看更遠，可以疊更多層、用更大的核，或是跳著看。' },
      ],
    },
    {
      id: 'dl20-compare', title: '公平地比較三種模型',
      blocks: [
        { type: 'p', text: '比較之前，先算不用訓練的做法：猜「和上一個小時一樣」，或是「和昨天同一小時一樣」。複雜的模型要是贏不過它們，就沒有意義。下面是接駁車每小時的乘客，資料由程式產生，看 24 小時猜下一個小時：' },
        { type: 'example', id: 'dl20-e-compare' },
        { type: 'p', text: '三種網路都過關，只有 25 個參數的線性模型也過了同樣的門檻。在決定用大模型之前，先看它比線性模型好多少，值不值得。' },
        { type: 'callout', tone: 'warning', title: '這支程式不能拿來排名', text: '四個模型用同樣的分界、同樣的批次、練同樣多步，但只用了一個起點、一份資料，也沒有替每個模型各自挑學習率。要說誰比較好，至少要換幾個起點，看差距是不是比起點造成的變化大。差不多的時候，選比較簡單、比較快的。' },
        { type: 'table', head: ['模型', '怎麼看序列', '什麼時候先試它', '要小心'], rows: [
          ['線性模型', '每個位置一個權重', '永遠先試，當作比較的底線', '視窗的長度要固定'],
          ['RNN、LSTM、GRU', '一步一步讀，帶著狀態', '資料一個一個進來，要馬上更新', '不能同時算很多步，很長的序列會忘記'],
          ['1D CNN', '每次看一小段，一層一層變寬', '重要的線索是短的片段，想要算得快', '看得到多遠由核與層數決定'],
          ['Transformer encoder', '每個位置直接看全部', '線索相隔很遠，資料也夠多', '要加位置編碼，記憶體隨長度的平方增加'],
        ] },
        { type: 'p', text: '最後再整理一次順序：先決定要猜什麼、用的時候看得到什麼；照那個樣子切分；算出簡單做法的誤差；再讓每個模型在同樣的條件下比。最後那段測試期間，等全部決定好了才看一次。' },
      ],
    },
  ],
  examples: [
    { id: 'dl20-e-cut', title: '用 unfold 切視窗，再照時間分', description: '數字就是第幾天，方便核對每一筆的輸入、答案，以及哪些筆兩邊都不用。', code: { Python: code`import torch

series = torch.arange(1, 13)                     # 12 天，數字就是第幾天，方便核對
SIZE, AHEAD = 4, 2                               # 看 4 天，猜後面 2 天

pieces = series.unfold(0, SIZE + AHEAD, 1)       # 每次往後移 1 天，切成一段一段
x, y = pieces[:, :SIZE], pieces[:, SIZE:]
print(f"{len(series)} - {SIZE} - {AHEAD} + 1 = {len(x)} 筆")
print("第一筆:", x[0].tolist(), "->", y[0].tolist())
print("最後一筆:", x[-1].tolist(), "->", y[-1].tolist())

cut = 8                                          # 前 8 天訓練，後 4 天驗證
answer_from = torch.arange(len(x)) + SIZE        # 每一筆的答案從第幾個位置開始
train = answer_from + AHEAD <= cut
valid = answer_from >= cut
print("訓練的答案最晚是第", y[train].max().item(), "天")
print("驗證的答案最早是第", y[valid].min().item(), "天")
print("兩邊都不用的:", [a.tolist() for a in y[~train & ~valid]])` }, output: '12 - 4 - 2 + 1 = 7 筆\n第一筆: [1, 2, 3, 4] -> [5, 6]\n最後一筆: [7, 8, 9, 10] -> [11, 12]\n訓練的答案最晚是第 8 天\n驗證的答案最早是第 9 天\n兩邊都不用的: [[8, 9]]' },
    { id: 'dl20-e-random', title: '隨機切分的驗證，和真正的未來', description: '兩種序列、兩種做法，各用 16 份產生的資料，比較驗證的誤差和未來的誤差。', code: { Python: code`import numpy as np
import torch

SIZE, LENGTH = 24, 600

def make(drift, rng):
    """每天起伏一次，加上雜訊。drift 大於 0 時，整體的高低會慢慢漂移。"""
    wave = np.sin(2 * np.pi * np.arange(LENGTH) / 24)
    level = np.cumsum(rng.normal(0, 1, LENGTH)) * drift
    return torch.tensor(wave + level + rng.normal(0, 0.2, LENGTH))

def nearest(x, known_x, known_y):
    """找 5 段最像的舊資料，把它們的答案平均。"""
    away = torch.cdist(x, known_x)
    return known_y[away.argsort(1)[:, :5]].mean(1)

def straight(x, known_x, known_y):
    """線性模型：24 個數字各乘一個權重，再加偏差。"""
    one = lambda a: torch.cat([a, torch.ones(len(a), 1, dtype=a.dtype)], 1)
    return (one(x) @ torch.linalg.lstsq(one(known_x), known_y[:, None]).solution)[:, 0]

def compare(drift, guess):
    """回傳兩個平均誤差：隨機切分的驗證、真正的未來。"""
    said, came = [], []
    for seed in range(16):
        rng = np.random.default_rng(seed)
        pieces = make(drift, rng).unfold(0, SIZE + 1, 1)
        x, y = pieces[:, :SIZE], pieces[:, SIZE]
        now = 460                                        # 之後的都當作還沒發生
        order = torch.tensor(rng.permutation(now))
        train, valid = order[:360], order[360:]
        said.append((guess(x[valid], x[train], y[train]) - y[valid]).abs().mean().item())
        later = slice(now + SIZE, None)
        came.append((guess(x[later], x[train], y[train]) - y[later]).abs().mean().item())
    return np.mean(said), np.mean(came)

for name, drift in [("穩定的序列", 0.0), ("會漂移的序列", 0.05)]:
    for how, guess in [("找相似的舊資料", nearest), ("線性模型", straight)]:
        said, came = compare(drift, guess)
        print(f"{name}，{how}：未來的誤差多一成以上: {came > 1.1 * said}")` }, output: '穩定的序列，找相似的舊資料：未來的誤差多一成以上: False\n穩定的序列，線性模型：未來的誤差多一成以上: False\n會漂移的序列，找相似的舊資料：未來的誤差多一成以上: True\n會漂移的序列，線性模型：未來的誤差多一成以上: False' },
    { id: 'dl20-e-scale', title: '平均和標準差只看訓練期間', description: '客人一直增加的 100 天，前 80 天訓練。看標準化之後的數字，再看偷看未來會怎樣。', code: { Python: code`import torch

torch.manual_seed(0)
days = torch.arange(100.0)
series = 20 + 0.5 * days + torch.randn(100)      # 客人一直在增加
past, future = series[:80], series[80:]

mean, std = past.mean(), past.std()              # 只看訓練期間
print("訓練期間標準化後的平均接近 0:", abs(((past - mean) / std).mean().item()) < 1e-5)
print("之後的數字標準化後都大於 1:", bool((((future - mean) / std) > 1).all()))

guess = torch.tensor(1.5)                        # 模型說的是標準化之後的數字
print("換回原來的單位再報告:", torch.equal(guess * std + mean, mean + 1.5 * std))

leaked = (past - series.mean()) / series.std()   # 錯的做法：連未來一起算
print("用全部資料算平均，訓練期間的平均變成負的:", leaked.mean().item() < -0.1)` }, output: '訓練期間標準化後的平均接近 0: True\n之後的數字標準化後都大於 1: True\n換回原來的單位再報告: True\n用全部資料算平均，訓練期間的平均變成負的: True' },
    { id: 'dl20-e-pack', title: '補齊、打包，再拿最後的狀態', description: '三趟車的站數不同。一趟一趟算當作正確答案，和三種取法比較。', code: { Python: code`import torch
from torch import nn
from torch.nn.utils.rnn import pack_padded_sequence, pad_packed_sequence, pad_sequence

torch.manual_seed(0)
trips = [torch.randn(n, 2) for n in (3, 6, 2)]   # 三趟車，經過的站數不同
lengths = torch.tensor([len(t) for t in trips])
padded = pad_sequence(trips, batch_first=True)   # 短的後面補 0
print("補齊之後:", tuple(padded.shape))

gru = nn.GRU(2, 4, batch_first=True)
alone = torch.stack([gru(t[None])[1][0, 0] for t in trips])      # 一趟一趟算，當作正確答案

def same(a):
    return torch.allclose(a, alone, atol=1e-6)

states, last = gru(padded)
print("直接取最後一步，一樣嗎:", same(last[0]))
print("取每一趟真正的最後一步:", same(states[torch.arange(3), lengths - 1]))

packed = pack_padded_sequence(padded, lengths, batch_first=True, enforce_sorted=False)
print(f"沒打包要算 {padded.shape[0] * padded.shape[1]} 步，打包之後 {len(packed.data)} 步")
out, last = gru(packed)
print("打包後的最後狀態:", same(last[0]))
states, _ = pad_packed_sequence(out, batch_first=True)
print("拆開之後的形狀:", tuple(states.shape))` }, output: '補齊之後: (3, 6, 2)\n直接取最後一步，一樣嗎: False\n取每一趟真正的最後一步: True\n沒打包要算 18 步，打包之後 11 步\n打包後的最後狀態: True\n拆開之後的形狀: (3, 6, 4)' },
    { id: 'dl20-e-mask', title: '補的位置不能影響結果', description: '把補的位置換成別的數字，看平均、Transformer 和誤差會不會跟著變。', code: { Python: code`import torch
from torch import nn

torch.manual_seed(0)
lengths = torch.tensor([3, 5])
x = torch.randn(2, 5, 8)
real = torch.arange(5) < lengths[:, None]        # 真的有資料的位置是 True
other = torch.where(real[:, :, None], x, torch.full_like(x, 9.0))    # 只把補的位置換掉

def average(x, real):
    """只平均真的有資料的位置。"""
    return (x * real[:, :, None]).sum(1) / real.sum(1, keepdim=True)

print("直接平均，受補的位置影響:", not torch.allclose(x.mean(1), other.mean(1)))
print("遮罩平均，受補的位置影響:", not torch.allclose(average(x, real), average(other, real)))

layer = nn.TransformerEncoderLayer(8, 2, 16, dropout=0.0, batch_first=True)
def read(x, mask):
    return average(layer(x, src_key_padding_mask=mask), real)

print("沒有遮罩的 Transformer 一樣嗎:", torch.allclose(read(x, None), read(other, None), atol=1e-5))
print("遮住補的位置，一樣嗎:", torch.allclose(read(x, ~real), read(other, ~real), atol=1e-5))

guess, answer = torch.ones(2, 5), torch.zeros(2, 5)
error = nn.functional.l1_loss(guess * real, answer, reduction="none")
print(f"誤差除以全部的格子: {error.mean().item():.2f}")
print(f"只除以有資料的格子: {error.sum().item() / real.sum().item():.2f}")` }, output: '直接平均，受補的位置影響: True\n遮罩平均，受補的位置影響: False\n沒有遮罩的 Transformer 一樣嗎: False\n遮住補的位置，一樣嗎: True\n誤差除以全部的格子: 0.80\n只除以有資料的格子: 1.00' },
    { id: 'dl20-e-conv', title: 'Conv1d 的形狀，以及會不會看到未來', description: '先看形狀，再只改一個小時，看哪些輸出跟著改變。', code: { Python: code`import torch
from torch import nn

x = torch.zeros(4, 24, 3)                        # 4 筆，每筆 24 小時，每小時 3 個數字
conv = nn.Conv1d(3, 16, kernel_size=5)
try:
    conv(x)
except RuntimeError:
    print("直接放進去: RuntimeError")
print("換成（筆, 數字, 步）:", tuple(conv(x.transpose(1, 2)).shape))
print("參數:", sum(p.numel() for p in conv.parameters()))

torch.manual_seed(0)
left = nn.ConstantPad1d((4, 0), 0.0)             # 只在左邊補 4 格
layer = nn.Conv1d(1, 1, kernel_size=5)
a = torch.randn(1, 1, 24)
b = a.clone()
b[0, 0, 15] += 1                                 # 只改第 16 個小時
changed = (layer(left(a)) - layer(left(b))).abs()[0, 0] > 1e-6
print("長度不變:", len(changed))
print("跟著改變的是第幾個小時:", (changed.nonzero()[:, 0] + 1).tolist())

both = nn.Conv1d(1, 1, kernel_size=5, padding=2)  # 兩邊各補 2 格
changed = (both(a) - both(b)).abs()[0, 0] > 1e-6
print("兩邊補的時候:", (changed.nonzero()[:, 0] + 1).tolist())` }, output: '直接放進去: RuntimeError\n換成（筆, 數字, 步）: (4, 16, 20)\n參數: 256\n長度不變: 24\n跟著改變的是第幾個小時: [16, 17, 18, 19, 20]\n兩邊補的時候: [14, 15, 16, 17, 18]' },
    { id: 'dl20-e-compare', title: '同樣的條件，四個模型', description: '先算兩個簡單做法的誤差，再訓練線性模型、GRU、1D CNN 與 Transformer encoder。', code: { Python: code`import numpy as np
import torch
from torch import nn

SIZE, HOURS = 24, 24 * 7 * 8                     # 看 24 小時，資料有 8 週

def passengers(rng):
    """每小時的乘客比平均多或少幾人：一天的起伏、週末比較平，再加上會延續幾個小時的變化。"""
    t = np.arange(HOURS)
    day = 6 * np.sin(2 * np.pi * (t - 7) / 24) + 3 * np.sin(4 * np.pi * (t - 3) / 24)
    weekend = np.where(t // 24 % 7 >= 5, 0.6, 1.0)
    extra = np.zeros(HOURS)
    for i in range(1, HOURS):
        extra[i] = 0.7 * extra[i - 1] + rng.normal(0, 1)
    return torch.tensor(day * weekend + extra, dtype=torch.float32)

class Recurrent(nn.Module):
    def __init__(self):
        super().__init__()
        self.layer, self.out = nn.GRU(1, 24, batch_first=True), nn.Linear(24, 1)
    def forward(self, x):
        return self.out(self.layer(x[:, :, None])[0][:, -1])[:, 0]

class Convolution(nn.Module):
    def __init__(self):
        super().__init__()
        self.layers = nn.Sequential(
            nn.Conv1d(1, 24, 5), nn.ReLU(), nn.Conv1d(24, 24, 5), nn.ReLU(), nn.Flatten())
        self.out = nn.Linear(24 * (SIZE - 8), 1)
    def forward(self, x):
        return self.out(self.layers(x[:, None]))[:, 0]

class Attention(nn.Module):
    def __init__(self):
        super().__init__()
        self.start = nn.Linear(1, 32)
        self.place = nn.Parameter(torch.randn(SIZE, 32) * 0.1)      # 可以學的位置編碼
        self.layer = nn.TransformerEncoderLayer(32, 4, 64, dropout=0.0, batch_first=True, norm_first=True)
        self.norm, self.out = nn.LayerNorm(32), nn.Linear(32, 1)
    def forward(self, x):
        return self.out(self.norm(self.layer(self.start(x[:, :, None]) + self.place))[:, -1])[:, 0]

class Straight(nn.Module):
    def __init__(self):
        super().__init__()
        self.out = nn.Linear(SIZE, 1)
    def forward(self, x):
        return self.out(x)[:, 0]

rng = np.random.default_rng(0)
series = passengers(rng)
cut = 24 * 7 * 6                                 # 前 6 週訓練，後 2 週驗證
mean, std = series[:cut].mean(), series[:cut].std()
pieces = ((series - mean) / std).unfold(0, SIZE + 1, 1)
x, y = pieces[:, :SIZE], pieces[:, SIZE]
is_train = torch.arange(len(x)) + SIZE < cut
train_x, train_y, valid_x, valid_y = x[is_train], y[is_train], x[~is_train], y[~is_train]

def error(guess):
    return ((guess - valid_y).abs().mean() * std).item()           # 平均差幾個人

def train(make):
    torch.manual_seed(0)
    order, model = np.random.default_rng(0), make()                 # 每個模型看到同樣的批次
    optimizer = torch.optim.Adam(model.parameters(), lr=0.005)
    for _ in range(300):
        rows = torch.tensor(order.integers(0, len(train_x), 64))
        loss = nn.functional.mse_loss(model(train_x[rows]), train_y[rows])
        optimizer.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
    with torch.inference_mode():
        return error(model(valid_x))

simple = {"上一個小時": error(valid_x[:, -1]), "昨天同一小時": error(valid_x[:, 0])}
best = min(simple.values())
print("簡單的做法裡比較好的:", min(simple, key=simple.get))
models = {"線性": Straight, "GRU": Recurrent, "1D CNN": Convolution, "Transformer": Attention}
result = {name: train(make) for name, make in models.items()}
for name, value in result.items():
    count = sum(p.numel() for p in models[name]().parameters())
    print(f"{name}: {count} 個參數，誤差比簡單的做法少一成以上: {value < 0.9 * best}")` }, output: '簡單的做法裡比較好的: 上一個小時\n線性: 25 個參數，誤差比簡單的做法少一成以上: True\nGRU: 1969 個參數，誤差比簡單的做法少一成以上: True\n1D CNN: 3433 個參數，誤差比簡單的做法少一成以上: True\nTransformer: 9473 個參數，誤差比簡單的做法少一成以上: True' },
  ],
  exercises: [
    {
      id: 'dl20-x-pieces', title: '切視窗，照時間分',
      statement: '把一串整數切成一筆一筆，再照時間分成訓練和驗證。答案全部在分界以前的是訓練，全部在分界以後的是驗證，跨過分界的不用。',
      inputFormat: '第一行是輸入的長度、往後猜幾個、每次移幾格。第二行是分界：前面幾個數字屬於訓練期間。第三行是序列。',
      outputFormat: '每一筆一行：`train`、`valid` 或 `unused`，接著是輸入、`->`、答案。最後一行是 `train a valid b unused c`。一筆都切不出來時，只印 `no window fits`。',
      constraints: ['答案剛好結束在分界上，算訓練', '最後不足一筆的部分丟掉'],
      samples: [
        { kind: 'normal', input: '4 1 1\n7\n3 5 4 6 8 7 9 6 5 8\n', output: 'train 3 5 4 6 -> 8\ntrain 5 4 6 8 -> 7\ntrain 4 6 8 7 -> 9\nvalid 6 8 7 9 -> 6\nvalid 8 7 9 6 -> 5\nvalid 7 9 6 5 -> 8\ntrain 3 valid 3 unused 0', note: '看 4 個猜 1 個' },
      ],
      tests: [
        { kind: 'normal', input: '2 2 1\n5\n1 2 3 4 5 6 7 8\n', output: 'train 1 2 -> 3 4\ntrain 2 3 -> 4 5\nunused 3 4 -> 5 6\nvalid 4 5 -> 6 7\nvalid 5 6 -> 7 8\ntrain 2 valid 2 unused 1', note: '往後猜 2 個，有一筆跨過分界' },
        { kind: 'edge', input: '3 1 4\n6\n1 2 3 4 5 6 7 8 9 10 11 12\n', output: 'train 1 2 3 -> 4\nvalid 5 6 7 -> 8\nvalid 9 10 11 -> 12\ntrain 1 valid 2 unused 0', note: '每次移 4 格，彼此不重複' },
        { kind: 'edge', input: '3 2 1\n4\n1 2 3 4 5\n', output: 'unused 1 2 3 -> 4 5\ntrain 0 valid 0 unused 1', note: '只有一筆，而且跨過分界' },
        { kind: 'error', input: '5 2 1\n3\n1 2 3 4\n', output: 'no window fits', note: '序列太短' },
      ],
      hints: [
        '`series.unfold(0, 輸入 + 答案, 移動)` 每一列就是一筆。',
        '第 i 筆的答案從位置 `i * 移動 + 輸入` 開始，位置從 0 數。',
      ],
      solution: { Python: code`import sys
import torch

lines = sys.stdin.read().split("\n")
size, ahead, stride = (int(v) for v in lines[0].split())
cut = int(lines[1])
series = torch.tensor([int(v) for v in lines[2].split()])

if size + ahead > len(series):
    print("no window fits")
else:
    counts = {"train": 0, "valid": 0, "unused": 0}
    for i, piece in enumerate(series.unfold(0, size + ahead, stride)):
        answer = i * stride + size                       # 答案從第幾個位置開始（從 0 數）
        side = "train" if answer + ahead <= cut else "valid" if answer >= cut else "unused"
        counts[side] += 1
        x, y = piece.tolist()[:size], piece.tolist()[size:]
        print(side, *x, "->", *y)
    print(*[f"{side} {n}" for side, n in counts.items()])` },
      judge: 'none',
    },
    {
      id: 'dl20-x-error', title: '長短不一的誤差',
      statement: '每個序列的長度不同。用補齊加遮罩的方法，算出每個序列的平均絕對誤差，以及兩種總平均：所有的步一起平均，和先算每個序列再平均。',
      inputFormat: '每行一個序列：預測的數字、`|`、答案的數字。',
      outputFormat: '三行：`each` 與每個序列的誤差、`by step` 與所有步的平均、`by row` 與各序列誤差的平均，都印到小數第三位。某一行的個數對不上時，印 `row i does not match` 並停止，i 從 1 開始。',
      constraints: ['用 `pad_sequence` 補齊，補的位置不能算進去', '用 64 位元的浮點數'],
      samples: [
        { kind: 'normal', input: '1 2 3 | 2 2 5\n4 | 8\n', output: 'each 1.000 4.000\nby step 1.750\nby row 2.500', note: '長的和短的各一個，兩種總平均不同' },
      ],
      tests: [
        { kind: 'normal', input: '1.5 2 | 1 2.5\n3 3 3 3 | 3 4 2 3\n0 1 0 | 1 0 1\n', output: 'each 0.500 0.500 1.000\nby step 0.667\nby row 0.667', note: '三種長度' },
        { kind: 'edge', input: '5 5 | 4 7\n', output: 'each 1.500\nby step 1.500\nby row 1.500', note: '只有一個序列，不用補' },
        { kind: 'edge', input: '2 | 5\n1 1 1 1 1 1 | 1 1 1 1 1 2\n', output: 'each 3.000 0.167\nby step 0.571\nby row 1.583', note: '一個很短、一個很長' },
        { kind: 'error', input: '1 2 | 2 2\n3 4 | 3\n1 | 1\n', output: 'row 2 does not match', note: '第 2 行少了一個答案' },
      ],
      hints: [
        '`torch.arange(最長) < lengths[:, None]` 就是哪些位置是真的。',
        '誤差先乘遮罩再加總，除的是真的有幾步。',
      ],
      solution: { Python: code`import sys
import torch
from torch.nn.utils.rnn import pad_sequence

guesses, answers = [], []
for i, line in enumerate(sys.stdin.read().strip().split("\n"), start=1):
    guess, answer = ([float(v) for v in part.split()] for part in line.split("|"))
    if len(guess) != len(answer):
        print(f"row {i} does not match")
        break
    guesses.append(torch.tensor(guess, dtype=torch.float64))
    answers.append(torch.tensor(answer, dtype=torch.float64))
else:
    lengths = torch.tensor([len(a) for a in answers])
    guess = pad_sequence(guesses, batch_first=True)
    answer = pad_sequence(answers, batch_first=True)
    real = torch.arange(guess.shape[1]) < lengths[:, None]
    wrong = (guess - answer).abs() * real
    print("each", *[f"{v:.3f}" for v in (wrong.sum(1) / lengths).tolist()])
    print(f"by step {wrong.sum().item() / lengths.sum().item():.3f}")
    print(f"by row {(wrong.sum(1) / lengths).mean().item():.3f}")` },
      judge: 'none',
    },
    {
      id: 'dl20-x-slide', title: '自己滑一次 1D 卷積',
      statement: '一個輸入、一個核。先在左邊補幾個 0，再照移動的距離滑過去，每個位置算 核 × 輸入 的總和，加上偏差。',
      inputFormat: '第一行是核。第二行是偏差、每次移幾格、左邊補幾個 0。第三行是序列。',
      outputFormat: '第一行 `n steps`，n 是輸出有幾步。第二行是每一步的輸出，印到小數第三位。補完之後還是比核短時，只印 `too short`。',
      constraints: ['核不用翻轉，和 `nn.Conv1d` 一樣'],
      samples: [
        { kind: 'normal', input: '1 0 -1\n0 1 0\n1 2 4 7 11\n', output: '3 steps\n-3.000 -5.000 -7.000', note: '每個數字減掉兩步之後的數字' },
      ],
      tests: [
        { kind: 'normal', input: '0.25 0.25 0.25 0.25\n0 1 3\n4 8 4 8 4 8\n', output: '6 steps\n1.000 3.000 4.000 6.000 6.000 6.000', note: '最近 4 步的平均，左邊補 3 格，長度不變' },
        { kind: 'edge', input: '1 1\n0.5 2 0\n1 2 3 4 5\n', output: '2 steps\n3.500 7.500', note: '每次移 2 格，最後一個數字用不到' },
        { kind: 'edge', input: '2\n1 1 0\n3 4\n', output: '2 steps\n7.000 9.000', note: '核只有一個數字' },
        { kind: 'error', input: '1 1 1\n0 1 0\n5 5\n', output: 'too short', note: '序列比核短' },
      ],
      hints: [
        '輸出的步數是 (長度 ＋ 補的 − 核) ÷ 移動，去掉小數，再加 1。',
        '可以先用迴圈寫對，再和 `nn.Conv1d` 比較。',
      ],
      solution: { Python: code`import sys
import torch

lines = sys.stdin.read().split("\n")
kernel = torch.tensor([float(v) for v in lines[0].split()])
bias, stride, left = float(lines[1].split()[0]), int(lines[1].split()[1]), int(lines[1].split()[2])
x = torch.tensor([float(v) for v in lines[2].split()])

x = torch.cat([torch.zeros(left), x])                    # 只在左邊補 0
size = len(kernel)
if len(x) < size:
    print("too short")
else:
    out = [(x[i:i + size] * kernel).sum() + bias for i in range(0, len(x) - size + 1, stride)]
    print(len(out), "steps")
    print(*[f"{v.item():.3f}" for v in out])` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl20-q-leak', prompt: '每小時的用電量切成「看 24 小時猜 1 小時」，每次移 1 小時，再隨機抽兩成當驗證。驗證的誤差很小，上線之後卻差很多。最該先檢查什麼？',
      options: ['視窗是不是太長', '最佳化器選錯了', '每一筆的順序有沒有打亂', '驗證要猜的那些小時，是不是已經出現在訓練資料裡'],
      answer: 3, explanation: '每次只移 1 小時，相鄰的視窗幾乎一樣，隨機抽的驗證答案多半在訓練裡出現過。照時間重新分，再看誤差。',
    },
    {
      id: 'dl20-q-past', prompt: '照時間切分之後，同事發現最前面幾筆驗證的輸入，用到了訓練期間的最後幾天，認為這也是洩漏。你怎麼回答？',
      options: ['對，要把那幾筆刪掉', '不是洩漏，真正使用時過去的數字本來就看得到；要擋的是答案', '對，要改成隨機切分', '不是洩漏，因為輸入不重要'],
      answer: 1, explanation: '問自己一句：用的時候看得到嗎？看得到就可以當輸入。如果資料要晚幾天才拿得到，才需要在分界之後空幾天。',
    },
    {
      id: 'dl20-q-scale', prompt: '標準化用的平均與標準差，該怎麼算？',
      options: ['只用訓練期間算，再套到驗證與測試', '用全部的資料算，比較準', '訓練、驗證、測試各算各的', '每一批各算各的'],
      answer: 0, explanation: '用全部的資料算，就偷看了未來的高低。各算各的則會讓同樣是 80 個人的日子，在不同期間變成不同的數字。',
    },
    {
      id: 'dl20-q-last', prompt: '一批句子補到一樣長，用 GRU 讀完，取 `states[:, -1]` 接分類頭。短的句子成績特別差。怎麼改？',
      options: ['把短的句子刪掉', '把補的 0 換成 1', '用 `pack_padded_sequence` 打包，或照每句的長度取真正的最後一步', '改用更大的狀態'],
      answer: 2, explanation: '短句子的最後一步是讀完一堆補的位置之後的狀態。打包會讓網路跳過它們，最後的狀態就停在真正的結尾。',
    },
    {
      id: 'dl20-q-baseline', prompt: '新模型預測明天的氣溫，平均差 2.1 度。要先知道哪一件事，才能說它好不好？',
      options: ['「猜明天和今天一樣」平均差幾度', '模型有幾層', '訓練用了幾張顯示卡', '損失函數的名字'],
      answer: 0, explanation: '氣溫每天變化不大，什麼都不學也許就只差 2 度。先算簡單做法的誤差，才知道模型多做了什麼。',
    },
    {
      id: 'dl20-q-causal', prompt: '用 1D 卷積替每個小時即時給出警報，核的大小是 7，兩邊各補 3 格。離線測試很準，上線卻做不到。為什麼？',
      options: ['核的大小要是偶數', '卷積不能用在時間上', '每個輸出用到了後面 3 個小時，上線時還沒發生', '補 0 會讓輸出變短'],
      answer: 2, explanation: '兩邊補，核的中間對著現在，右半邊看的是未來。改成只在左邊補 6 格，每個輸出就只看得到過去。',
    },
    {
      id: 'dl20-q-choose', prompt: 'GRU 的誤差是 9.8 人，Transformer 是 9.7 人，各只練了一次。你的報告該怎麼寫？',
      options: ['Transformer 比較好，因為誤差較小', '兩者差不多；要分出高下，得換幾個起點再比，否則選簡單或快的', 'GRU 比較好，因為參數少', '兩個都不能用，因為誤差不是 0'],
      answer: 1, explanation: '換一個起點，誤差可能就變動 0.1 以上。差距比這種變動小，就不能排名。也別忘了把簡單做法的誤差一起寫上。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'window', id: 'dl20-x-cut', title: '42 天的乘客，切成幾筆？', views: ['cut'], series,
        description: '示意資料，第 1 天是星期一。選一筆，看哪幾天是輸入、哪一天是答案；再換長度、往後猜多久，以及每次移幾天。',
        sizes: [7, 14, 3], aheads: [1, 3], strides: [1, 7],
      },
      {
        type: 'window', id: 'dl20-x-split', title: '驗證的答案，訓練時看過嗎？', views: ['split'], series,
        description: '先看隨機抽的結果，換幾個種子；再換成照時間分。方形是沒看過的答案，三角形是訓練時已經看過的答案。',
        sizes: [7], aheads: [1], strides: [1], split: { share: 0.25, seed: 1, gaps: [0] },
      },
      {
        type: 'window', id: 'dl20-x-later', title: '一次猜三天', views: ['split', 'cut'], series,
        description: '選「照時間」，看有幾筆兩邊都不用；再選「再空 3 天」，看少了哪幾筆。',
        sizes: [7], aheads: [3, 1], strides: [1], split: { share: 0.25, seed: 1, gaps: [0, 3] },
      },
    ],
    exercises: [
      {
        id: 'dl20-m-count', kind: 'table', title: '練習一：有幾筆？',
        statement: '42 天的乘客，第 1 筆從第 1 天開始。先自己算，再用第一個探索器核對。',
        blanks: [
          { id: 'one', label: '看 7 天猜 1 天，每次移 1 天，共幾筆', query: count(WEEK), answer: 35 },
          { id: 'three', label: '看 7 天猜 3 天，每次移 1 天，共幾筆', query: count(LATER), answer: 33 },
          { id: 'week', label: '看 7 天猜 1 天，每次移 7 天，共幾筆', query: count({ ...WEEK, stride: 7 }), answer: 5 },
          { id: 'tenth', label: '看 7 天猜 1 天，每次移 1 天，第 10 筆的答案是多少人', query: { of: 'window-value', values: series.values, window: WEEK, at: 10, part: 'answer', place: 1 }, answer: 73 },
        ],
        hints: ['每次移 1 天時，筆數是 長度 − 輸入 − 答案 ＋ 1。', '每次移 7 天，先算 (42 − 7 − 1) ÷ 7，去掉小數，再加 1。', '第 10 筆從第 10 天開始看。'],
        explanation: '42 − 7 − 1 ＋ 1 ＝ 35；42 − 7 − 3 ＋ 1 ＝ 33；34 ÷ 7 取整數是 4，加 1 是 5。第 10 筆看第 10 到 16 天，答案是第 17 天的 73 人。',
        mistakes: [
          { answer: { one: '34', three: '32', week: '4', tenth: '73' }, why: '忘了加 1。第一筆不用移動就有了。' },
          { answer: { one: '35', three: '33', week: '5', tenth: '61' }, why: '第 10 筆從第 10 天開始，7 天看到第 16 天，答案是第 17 天，不是第 16 天。' },
        ],
      },
      {
        id: 'dl20-m-split', kind: 'table', title: '練習二：照時間分',
        statement: '看 7 天猜 3 天，每次移 1 天，一共 33 筆。前 31 天屬於訓練期間，後 11 天用來驗證，不另外留空隙。',
        blanks: [
          { id: 'train', label: '訓練有幾筆', query: part('train'), answer: 22 },
          { id: 'held', label: '驗證有幾筆', query: part('held'), answer: 9 },
          { id: 'unused', label: '兩邊都不用的有幾筆', query: part('unused'), answer: 2 },
          { id: 'leaked', label: '驗證的答案，訓練時看過的有幾筆', query: part('leaked'), answer: 0 },
          { id: 'past', label: '驗證的輸入，用到訓練看過的日子的有幾筆', query: part('past'), answer: 7 },
        ],
        hints: ['訓練的最後一筆，答案剛好是第 29 到 31 天。', '驗證的第一筆，答案從第 32 天開始，輸入從第 25 天開始。'],
        explanation: '第 22 筆看第 22 到 28 天，猜第 29 到 31 天，是最後一筆訓練。第 23、24 筆的答案跨過分界。第 25 筆到第 33 筆是驗證，共 9 筆，答案都是新的。其中第 25 到 31 筆的輸入還有第 31 天以前的日子，共 7 筆，這是正常的。',
        mistakes: [
          { answer: { train: '22', held: '9', unused: '2', leaked: '7', past: '7' }, why: '把輸入用到過去，也算成了答案洩漏。兩件事要分開，只有答案被看過才有問題。' },
          { answer: { train: '24', held: '9', unused: '0', leaked: '2', past: '9' }, why: '跨過分界的兩筆放進了訓練，驗證的頭兩天就被看到了，前兩筆的答案洩漏。' },
        ],
      },
      {
        id: 'dl20-m-how', kind: 'classify', title: '練習三：怎麼分才像真正使用時？',
        statement: '下面的任務，訓練和驗證該怎麼分？',
        categories: ['照時間分', '照人或地點分', '隨機分就好'],
        items: [
          { id: 'dl20-c-bus', text: '用過去一年的乘客數，預測下個星期', answer: 0, why: '用的時候只看得到過去，驗證也要在訓練之後。' },
          { id: 'dl20-c-walk', text: '每個人錄了 50 段走路的動作，要用在沒錄過的人身上', answer: 1, why: '同一個人的走法很像，分到兩邊就等於考過了。' },
          { id: 'dl20-c-card', text: '一萬張寄件單，每張來自不同的人，同一天收集，順序沒有意義，要讀上面的郵遞區號', answer: 2, why: '彼此無關，新的寄件單也和它們一樣，隨機分就像真正使用時。' },
          { id: 'dl20-c-station', text: '30 個氣象站的紀錄，要用在新蓋的站，時間範圍不變', answer: 1, why: '新的站沒有出現在訓練裡，所以驗證也要留整個站。' },
          { id: 'dl20-c-price', text: '從去年到現在的菜價，每天早上猜當天的價格', answer: 0, why: '要猜的是還沒發生的日子。' },
        ],
        hints: ['問自己：上線的時候，新的資料和舊的資料差在哪裡？'],
        explanation: '新的是日子，就照時間分；新的是人或地點，就照人或地點分；都不是，才隨機分。兩種都是新的，就兩種條件一起用。',
        mistakes: [
          { answer: { 'dl20-c-bus': '0', 'dl20-c-walk': '2', 'dl20-c-card': '2', 'dl20-c-station': '2', 'dl20-c-price': '0' }, why: '隨機分會讓同一個人、同一個站出現在兩邊，分數代表的是「舊的人」，不是新的人。' },
        ],
      },
    ],
  },
};
