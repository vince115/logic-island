import type { LessonContent } from '../schema';
import type { StackLayer } from '@/lib/ml/vision';

const code = String.raw;

/**
 * DL13 卷積神經網路 CNN (python-code in the deep environment, and ml-explorer: the convolution explorer; DE5,
 * docs/curriculum/DL5A_CONVOLUTION_ENGINE.md §2.1 and §4). A breakfast shop's order slips, whose digits the program draws:
 * the lesson says so. tests/dl13-facts.test.ts holds the prose to the page's engine, the dl-python job runs the programs.
 */
const SEVEN = [[0, 0, 0, 0, 0, 0], [0, 1, 1, 1, 1, 0], [0, 0, 0, 0, 1, 0], [0, 0, 0, 1, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0]];
const ONE = [[0, 0, 1, 0, 0, 0], [0, 1, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 1, 1, 1, 0, 0], [0, 0, 0, 0, 0, 0]];
const ACROSS = [[-1, -1, -1], [2, 2, 2], [-1, -1, -1]], DOWN = [[-1, 2, -1], [-1, 2, -1], [-1, 2, -1]], SLANTED = [[-1, -1, 2], [-1, 2, -1], [2, -1, -1]];
const SMALL = [[1, 2, 0, 1], [0, 1, 3, 1], [2, 0, 1, 0], [1, 1, 0, 2]], CORNER = [[1, -1], [0, 1]];
const conv = (size: number, stride: number, padding: number): StackLayer => ({ kind: 'conv', size, stride, padding }), pool: StackLayer = { kind: 'pool', size: 2, stride: 2, padding: 0 };
const OURS = [conv(3, 1, 1), pool, conv(3, 1, 1), pool];
const cell = (row: number, column: number, stride = 1, padding = 0) => ({ of: 'feature' as const, picture: SMALL, kernel: CORNER, stride, padding, row, column });
const side = (n: number, size: number, stride: number, padding: number) => ({ of: 'output-side' as const, side: n, slide: { size, stride, padding } });

export const DL13: LessonContent = {
  lessonId: 'DL13',
  motivation: '早餐店的點單是一張小卡，客人在格子裡寫下份數。老闆想拍張照，讓程式讀出每一格寫了幾份。DL09 已經會訓練網路了：把格子切成 12 × 12 個小點，一點一個輸入，就能開始。問題是沒有人會把數字寫在正中央。同一個 7，往右偏一格，144 個輸入裡就有許多個變了，全連接網路把它當成完全不同的東西。這一課換一種看圖的方法：拿一個小小的樣板在圖上到處比對，不管筆畫在哪裡，都用同一個樣板去找。',
  sections: [
    {
      id: 'dl13-why', title: '全連接網路看圖的兩個麻煩',
      blocks: [
        { type: 'p', text: '全連接層的每個神經元，對每個輸入各有一個權重。12 × 12 的小格子接到 64 個神經元，要 144 × 64 個權重，加上 64 個偏差，共 9,280 個參數。換成 1000 × 1000 的照片，同樣 64 個神經元就要六千四百萬個。' },
        { type: 'p', text: '第二個麻煩是位置。第 30 格的權重只認得第 30 格。在左上角學會了橫線，對右下角的橫線一點幫助都沒有，每個位置都得另外找例子重新學。' },
        { type: 'p', text: '看圖的時候，有兩件事我們本來就知道：一筆線條只和旁邊的格子有關，不必一次看整張圖；而且橫線出現在哪裡都是橫線。卷積層就是把這兩件事做進網路裡。' },
      ],
    },
    {
      id: 'dl13-slide', title: '拿一個樣板在圖上滑動',
      blocks: [
        { type: 'p', text: '卷積核是一個小方塊，裡面是權重，最常見的是 3 × 3。把它放在圖的左上角，蓋住的每一格乘上對應的權重，全部加起來，得到一個數字。往右移一格再算一次，到了右邊就換下一列。所有的數字排起來，就是特徵圖。' },
        { type: 'example', id: 'dl13-x-slide' },
        { type: 'p', text: '「橫線」的中間一列是 2，上下兩列是 −1：中間有墨水、上下沒有的地方，總和最大。探索器裡的 7，橫畫在第 2 列，特徵圖的第 1 列是 4、6、5、3，其他地方都不超過 1。把輸出的欄換成第 2 欄，就看得到 6 是三個 1 × 2 加起來的。換成「斜線」，最大的數字就跑到 7 的那一撇上。' },
        { type: 'p', text: '也可以看 1：「直線」對中間那一豎的反應最大，「橫線」反應最大的地方是底下的底座。一個卷積核回答一個問題：「這種筆畫在哪裡？」特徵圖就是答案的地圖。' },
        { type: 'example', id: 'dl13-e-slide' },
        { type: 'callout', tone: 'note', title: '深度學習的「卷積」沒有翻轉', text: '數學和訊號處理的卷積，會先把卷積核轉 180 度再滑。PyTorch 和其他深度學習套件都不轉，正式的名稱是互相關。權重是學出來的，轉不轉結果一樣好，所以大家仍然叫它卷積。和其他領域的公式比對時要記得這個差別。' },
        { type: 'p', text: '卷積核裡的數字不必自己設計。它們就是權重，和 DL09 的權重一樣，從亂數開始，用反向傳播學。上面的橫線和直線只是方便說明，訓練好的網路裡，卷積核通常沒有這麼整齊。' },
      ],
    },
    {
      id: 'dl13-size', title: 'stride、padding 與輸出尺寸',
      blocks: [
        { type: 'p', text: '3 × 3 的卷積核在 6 × 6 的圖上，橫的只有 4 個位置可以放，所以特徵圖是 4 × 4，邊緣的格子也比較少被看到。有兩個設定可以改變這件事：' },
        { type: 'list', items: [
          'padding：在圖的外圍補幾圈 0。3 × 3 的卷積核補一圈，輸出就和輸入一樣大。',
          'stride：一次走幾格。一次走 2 格，輸出的長寬大約剩一半。',
        ] },
        { type: 'p', text: '輸入一邊是 n，卷積核大小 k，stride 是 s，padding 是 p，輸出的一邊是：⌊(n ＋ 2p − k) ÷ s⌋ ＋ 1。⌊ ⌋ 是無條件捨去。想法很簡單：補完之後一邊有 n ＋ 2p 格，第一個位置用掉 k 格，剩下的每 s 格可以再放一次。' },
        { type: 'example', id: 'dl13-x-size' },
        { type: 'p', text: '這裡一開始是 stride 2、補一圈：⌊(6 ＋ 2 − 3) ÷ 2⌋ ＋ 1 ＝ 3。補完一邊是 8 格，5 ÷ 2 除不盡，卷積核只蓋到前 7 格。沒蓋到的是補上去的 0，原圖的每一格都用到了。' },
        { type: 'p', text: '把 padding 改成 0 就不同了：⌊(6 − 3) ÷ 2⌋ ＋ 1 ＝ 2，原圖的第 6 列和第 6 欄從來沒有被蓋到。那裡寫什麼都不影響輸出，PyTorch 也不會提醒你。把 stride 改成 1、補一圈，輸出就變回 6 × 6。' },
        { type: 'example', id: 'dl13-e-size' },
        { type: 'table', head: ['想要的結果', '常用的設定'], rows: [
          ['大小不變', '3 × 3、stride 1、padding 1；5 × 5 就補 2 圈'], ['長寬減半', '3 × 3、stride 2、padding 1，或 2 × 2 的池化'], ['把每個位置的通道重新混合', '1 × 1，不必補'],
        ] },
      ],
    },
    {
      id: 'dl13-share', title: '共用權重：參數變少，位置也不要緊',
      blocks: [
        { type: 'p', text: '同一個卷積核用在每一個位置，所以參數的數目和圖有多大無關。一個卷積核只能找一種筆畫，實際上會同時用很多個，每一個產生一張特徵圖，叫做一個通道。下一層的卷積核就有厚度：要看前一層的所有通道。一層的參數是（k × k × 輸入通道 ＋ 1）× 輸出通道，加 1 的是偏差。' },
        { type: 'example', id: 'dl13-e-share' },
        { type: 'p', text: '第一層 1 個通道變 8 個，(3 × 3 × 1 ＋ 1) × 8 ＝ 80 個參數。全連接的那一層是 9,280 個。下半段更重要：直線往右移兩格，卷積的輸出也原封不動往右移兩格。在一個地方學會認直線，到處都會認。' },
        { type: 'p', text: '卷積之後和以前一樣要接非線性，通常是 ReLU：負的變成 0，只留下「這裡有」的部分。少了它，兩層卷積疊起來還是一層線性運算。' },
      ],
    },
    {
      id: 'dl13-pool', title: '池化：縮小，順便忽略一點點位移',
      blocks: [
        { type: 'p', text: '池化把特徵圖切成小窗格，每個窗格只留一個數字。最大池化（max pooling）留最大的，平均池化（average pooling）留平均。常用 2 × 2、stride 2，長寬各剩一半，也沒有任何參數要學。' },
        { type: 'example', id: 'dl13-x-pool' },
        { type: 'p', text: '圖裡是墨水的深淺。左上的窗格只有一個 9，最大池化留下 9，平均池化是 2.25。旁邊的窗格四格都是 3，兩種都給 3。問「這裡有沒有出現過這種筆畫」，要用最大；問「這一塊整體有多深」，要用平均。' },
        { type: 'example', id: 'dl13-e-pool' },
        { type: 'p', text: '直線往右移一格，仍然在同一個窗格裡，池化後完全不變。往左移一格，跨過了窗格的邊界，結果就變了。所以池化只能忽略一點點的位移，不是不管怎麼移都認得。' },
        { type: 'table', head: ['', '最大池化', '平均池化'], rows: [
          ['留下', '窗格裡最強的反應', '窗格的平均'], ['很細的筆畫', '留得住', '被白紙稀釋'], ['一個雜點', '可能整格被它決定', '影響比較小'], ['梯度', '只傳給最大的那一格', '平均分給每一格'], ['常見的位置', '卷積層之間', '網路最後，把每個通道變成一個數字'],
        ] },
      ],
    },
    {
      id: 'dl13-sees', title: '感受野：疊起來，才看得到整個數字',
      blocks: [
        { type: 'p', text: '3 × 3 的卷積核只看得到 9 格，連一個 7 都看不完。可是第二層的一格，看的是第一層的 3 × 3，而第一層的每一格又各看原圖的 3 × 3。輸出的一格總共受到原圖多大範圍的影響，叫做感受野。' },
        { type: 'example', id: 'dl13-x-stack' },
        { type: 'p', text: '「這一課的網路」：第一層卷積看 3 × 3，池化之後看 4 × 4，第二層卷積一下子變成 8 × 8，再池化是 10 × 10。數字是 6 × 4 格，到第二層卷積就看得完了。第二層跨得比較快，因為池化之後走一格，等於原圖走兩格。' },
        { type: 'p', text: '再換另外兩種疊法：三層 3 × 3 和一層 7 × 7，都不補邊。輸出都是 6 × 6，感受野也都是 7 × 7。前者的權重比較少，中間還多了兩次 ReLU，DL14 會看到有名的網路怎麼利用這件事。' },
      ],
    },
    {
      id: 'dl13-train', title: '用 PyTorch 組一個小 CNN',
      blocks: [
        { type: 'p', text: '把零件接起來：卷積、ReLU、池化，重複兩次，再攤平，接一層全連接，輸出 10 個分數。PyTorch 的圖片張量有四個維度：（筆數, 通道, 高, 寬）。把資料一層一層送進去，印出形狀，是找錯最快的方法：' },
        { type: 'example', id: 'dl13-e-shapes' },
        { type: 'p', text: '前面的卷積層不在乎圖有多大，最後的 `nn.Linear` 卻寫死了 16 × 3 × 3 個輸入。圖換成 16 × 16，就在那一層報錯。看到形狀不合的錯誤，先用公式算一遍每一層的尺寸。' },
        { type: 'p', text: '現在和全連接網路比一比。訓練用 1,000 格，數字最多歪一格。訓練完考兩份沒看過的：一份一樣最多歪一格，另一份最多歪兩格：' },
        { type: 'example', id: 'dl13-e-train' },
        { type: 'p', text: '看過的單子，兩個網路幾乎全對。沒看過的，全連接大約只對八成，卷積超過九成五，參數還不到它的三分之一。全連接不是學不會，而是每個位置都要看夠多例子。' },
        { type: 'p', text: '寫得更歪的那一份要誠實看：卷積網路也掉到六成左右。它比全連接的三成多好很多，可是還是不及格。卷積本身跟著位移走，最後攤平接全連接的那一層卻又認位置了，訓練時沒看過的位置就容易錯。要改善，可以把歪兩格的例子也放進訓練資料，或用平均池化取代攤平。' },
        { type: 'callout', tone: 'warning', title: '這些數字不是真人寫的', text: '程式用 10 個固定的樣板，加上位移、深淺和雜點，產生每一格。真人的 7 有人加一橫，4 有人不封口，比這裡難得多，所以上面的正確率不能當成真實點單的成績。換成真的手寫資料（例如公開的 MNIST，每張 28 × 28），要改的是讀資料的部分，和最後一層的輸入數目：28 經過兩次池化是 7，所以是 16 × 7 × 7。' },
      ],
    },
  ],
  examples: [
    { id: 'dl13-e-slide', title: '用迴圈寫，再和 conv2d 比較', description: '先用兩層迴圈滑過 6 × 6 的 7，再和 `torch.nn.functional.conv2d` 比對。最後用一個不對稱的卷積核，檢查 PyTorch 有沒有翻轉。', code: { Python: code`import torch
import torch.nn.functional as F

# 6 × 6 的格子，寫了一個 7：1 是有墨水，0 是白紙
seven = torch.tensor([[0, 0, 0, 0, 0, 0],
                      [0, 1, 1, 1, 1, 0],
                      [0, 0, 0, 0, 1, 0],
                      [0, 0, 0, 1, 0, 0],
                      [0, 0, 1, 0, 0, 0],
                      [0, 0, 1, 0, 0, 0]], dtype=torch.float32)
kernel = torch.tensor([[-1.0, -1.0, -1.0],
                       [2.0, 2.0, 2.0],
                       [-1.0, -1.0, -1.0]])

def slide(picture, kernel):
    size = len(kernel)
    rows, columns = len(picture) - size + 1, len(picture[0]) - size + 1
    out = torch.zeros(rows, columns)
    for r in range(rows):
        for c in range(columns):
            out[r, c] = (picture[r:r + size, c:c + size] * kernel).sum()
    return out

ours = slide(seven, kernel)
for row in ours.int().tolist():
    print(row)

# conv2d 要四個維度：（筆數, 通道, 高, 寬）；卷積核是（輸出通道, 輸入通道, 高, 寬）
theirs = F.conv2d(seven[None, None], kernel[None, None])
print("conv2d 的形狀:", tuple(theirs.shape))
print("和 conv2d 一樣:", torch.equal(ours, theirs[0, 0]))

tilted = torch.tensor([[1.0, 0.0], [0.0, -1.0]])
turned = tilted.flip(0, 1)
answer = F.conv2d(seven[None, None], tilted[None, None])[0, 0]
print("照原樣滑:", torch.equal(answer, slide(seven, tilted)))
print("先轉 180 度再滑:", torch.equal(answer, slide(seven, turned)))` }, output: '[4, 6, 5, 3]\n[-2, -4, -2, -1]\n[-1, 1, 0, 1]\n[1, 0, 0, -1]\nconv2d 的形狀: (1, 1, 4, 4)\n和 conv2d 一樣: True\n照原樣滑: True\n先轉 180 度再滑: False' },
    { id: 'dl13-e-size', title: '公式和 PyTorch 對一對', description: '12 × 12 的圖，六種設定，用公式算一次，用 `nn.Conv2d` 跑一次。', code: { Python: code`import torch
from torch import nn

def side(n, size, stride, padding):
    return (n + 2 * padding - size) // stride + 1

x = torch.zeros(1, 1, 12, 12)
print("大小 stride padding  公式  PyTorch")
for size, stride, padding in [(3, 1, 0), (3, 1, 1), (5, 1, 2), (3, 2, 1), (2, 2, 0), (5, 3, 0)]:
    layer = nn.Conv2d(1, 1, size, stride=stride, padding=padding)
    print(size, stride, padding, " ", side(12, size, stride, padding), " ", layer(x).shape[-1])

try:
    nn.Conv2d(1, 1, 15)(x)
except RuntimeError:
    print("卷積核比圖還大: RuntimeError")` }, output: '大小 stride padding  公式  PyTorch\n3 1 0   10   10\n3 1 1   12   12\n5 1 2   12   12\n3 2 1   6   6\n2 2 0   6   6\n5 3 0   3   3\n卷積核比圖還大: RuntimeError' },
    { id: 'dl13-e-share', title: '數參數，再把圖移開', description: '比較全連接與卷積的參數數目；再把一條直線往右移兩格，看兩種層的輸出。', code: { Python: code`import torch
from torch import nn

def count(layer):
    return sum(p.numel() for p in layer.parameters())

print("12 × 12 的圖，全連接到 64 個神經元:", count(nn.Linear(144, 64)))
print("1 個通道變 8 個通道，3 × 3 的卷積:", count(nn.Conv2d(1, 8, 3)))
print("8 個通道變 16 個通道，3 × 3 的卷積:", count(nn.Conv2d(8, 16, 3)))

torch.manual_seed(0)
conv = nn.Conv2d(1, 4, 3)
dense = nn.Linear(144, 64)
picture = torch.zeros(1, 1, 12, 12)
picture[0, 0, 3:7, 4] = 1.0                  # 一條直線
moved = torch.roll(picture, 2, dims=3)       # 整張往右移兩格

with torch.inference_mode():
    here, there = conv(picture), conv(moved)
    print("卷積的輸出形狀:", tuple(here.shape))
    print("卷積的輸出也往右移兩格:", torch.allclose(there[..., 2:], here[..., :-2], atol=1e-6))
    one, two = dense(picture.flatten(1)), dense(moved.flatten(1))
    print("全連接的輸出一樣嗎:", torch.allclose(one, two, atol=1e-3))` }, output: '12 × 12 的圖，全連接到 64 個神經元: 9280\n1 個通道變 8 個通道，3 × 3 的卷積: 80\n8 個通道變 16 個通道，3 × 3 的卷積: 1168\n卷積的輸出形狀: (1, 4, 10, 10)\n卷積的輸出也往右移兩格: True\n全連接的輸出一樣嗎: False' },
    { id: 'dl13-e-pool', title: '縮小之後剩下什麼', description: '先比較兩種池化對淡墨和雜點的反應，再把一條直線往右、往左各移一格。', code: { Python: code`import torch
import torch.nn.functional as F

def both(picture):
    x = picture[None, None]
    return F.max_pool2d(x, 2)[0, 0].tolist(), F.avg_pool2d(x, 2)[0, 0].tolist()

# 左邊四格都是淡淡的 3，右邊只有一格是很深的 9
spots = torch.tensor([[3.0, 3.0, 9.0, 0.0],
                      [3.0, 3.0, 0.0, 0.0]])
most, mean = both(spots)
print("最大:", most[0], " 平均:", mean[0])

# 一條直線在第 3 欄，紙的底色是 1
line = torch.ones(4, 4)
line[:, 2] = torch.tensor([8.0, 9.0, 7.0, 8.0])
print("直線，最大:", both(line)[0], " 平均:", both(line)[1])
for name, step in [("往右移一格", 1), ("往左移一格", -1)]:
    moved = torch.roll(line, step, dims=1)
    print(name, "池化後都不變:", both(moved) == both(line))` }, output: '最大: [3.0, 9.0]  平均: [3.0, 2.25]\n直線，最大: [[1.0, 9.0], [1.0, 8.0]]  平均: [[1.0, 4.75], [1.0, 4.25]]\n往右移一格 池化後都不變: True\n往左移一格 池化後都不變: False' },
    { id: 'dl13-e-shapes', title: '一層一層看形狀', description: '5 張 12 × 12 的圖走過整個網路，印出每一層的形狀與參數數目，再故意換成 16 × 16。', code: { Python: code`import torch
from torch import nn

model = nn.Sequential(
    nn.Conv2d(1, 8, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Conv2d(8, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Flatten(), nn.Linear(16 * 3 * 3, 10),
)

x = torch.zeros(5, 1, 12, 12)        # 5 張圖，1 個通道
print("輸入", tuple(x.shape))
for layer in model:
    x = layer(x)
    numbers = sum(p.numel() for p in layer.parameters())
    print(type(layer).__name__, tuple(x.shape), numbers)
print("全部的參數:", sum(p.numel() for p in model.parameters()))

try:
    model(torch.zeros(5, 1, 16, 16))
except RuntimeError:
    print("換成 16 × 16 的圖: RuntimeError")` }, output: '輸入 (5, 1, 12, 12)\nConv2d (5, 8, 12, 12) 80\nReLU (5, 8, 12, 12) 0\nMaxPool2d (5, 8, 6, 6) 0\nConv2d (5, 16, 6, 6) 1168\nReLU (5, 16, 6, 6) 0\nMaxPool2d (5, 16, 3, 3) 0\nFlatten (5, 144) 0\nLinear (5, 10) 1450\n全部的參數: 2698\n換成 16 × 16 的圖: RuntimeError' },
    { id: 'dl13-e-train', title: '讀點單上的數字', description: '同樣的 1,000 格、同樣的 10 輪，訓練全連接與卷積兩個網路，再考兩份沒看過的單子。', code: { Python: code`import numpy as np
import torch
from torch import nn

SHAPES = """
.##. ..#. ###. ###. #..# #### .##. #### .##. .##.
#..# .##. ...# ...# #..# #... #... ...# #..# #..#
#..# ..#. ..#. .##. #### ###. ###. ..#. .##. .###
#..# ..#. .#.. ...# ...# ...# #..# .#.. #..# ...#
#..# ..#. #... ...# ...# ...# #..# .#.. #..# ...#
.##. .### #### ###. ...# ###. .##. .#.. .##. .##.
"""
lines = [line.split() for line in SHAPES.split("\n") if line]
DIGITS = np.array([[[c == "#" for c in line[d]] for line in lines] for d in range(10)], dtype=float)

def slips(count, far, rng):
    """12 × 12 的格子；數字最多離正中央 far 格，墨水有深有淺，紙上有雜點。"""
    x, y = np.zeros((count, 1, 12, 12)), rng.integers(0, 10, count)
    for i, digit in enumerate(y):
        top, left = 3 + rng.integers(-far, far + 1), 4 + rng.integers(-far, far + 1)
        x[i, 0, top:top + 6, left:left + 4] = DIGITS[digit] * rng.uniform(0.6, 1.0)
    x += rng.normal(0, 0.15, x.shape)
    return torch.tensor(x, dtype=torch.float32), torch.tensor(y)

rng = np.random.default_rng(0)
x, y = slips(1000, 1, rng)            # 訓練：最多歪一格
x_same, y_same = slips(500, 1, rng)   # 沒看過的，一樣最多歪一格
x_far, y_far = slips(500, 2, rng)     # 寫得更歪，最多兩格

def dense():
    return nn.Sequential(nn.Flatten(), nn.Linear(144, 64), nn.ReLU(), nn.Linear(64, 10))

def conv():
    return nn.Sequential(
        nn.Conv2d(1, 8, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
        nn.Conv2d(8, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
        nn.Flatten(), nn.Linear(16 * 3 * 3, 10))

def share_right(model, x, y):
    with torch.inference_mode():
        return (model(x).argmax(1) == y).float().mean().item()

def train(make):
    torch.manual_seed(0)
    model = make()
    loss_of, optimizer = nn.CrossEntropyLoss(), torch.optim.Adam(model.parameters(), lr=0.01)
    for _ in range(10):
        order = torch.randperm(len(x))
        for start in range(0, len(x), 50):
            pick = order[start:start + 50]
            loss = loss_of(model(x[pick]), y[pick])
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
    return [share_right(model, a, b) for a, b in ((x, y), (x_same, y_same), (x_far, y_far))]

one, two = train(dense), train(conv)
for name, make, (seen, same, far) in [("全連接", dense, one), ("卷積", conv, two)]:
    print(name, sum(p.numel() for p in make().parameters()), "個參數")
    print("  看過的單子對九成五以上:", seen > 0.95)
    print("  沒看過、一樣歪的對九成以上:", same > 0.9)
    print("  寫得更歪的對八成以上:", far > 0.8)
print("寫得更歪時，卷積多對一成以上:", two[2] - one[2] > 0.1)` }, output: '全連接 9930 個參數\n  看過的單子對九成五以上: True\n  沒看過、一樣歪的對九成以上: False\n  寫得更歪的對八成以上: False\n卷積 2698 個參數\n  看過的單子對九成五以上: True\n  沒看過、一樣歪的對九成以上: True\n  寫得更歪的對八成以上: False\n寫得更歪時，卷積多對一成以上: True' },
  ],
  exercises: [
    {
      id: 'dl13-x-conv', title: '自己寫卷積',
      statement: '不用 `conv2d`，自己寫出卷積：在圖的外圍補 0，讓卷積核每次走 stride 格，輸出特徵圖。卷積核不要翻轉。',
      inputFormat: '第一段一行，是 stride 與 padding。第二段是正方形的卷積核。第三段是圖。段落之間空一行，數字都是整數。',
      outputFormat: '特徵圖，一列一行，用空白分隔。補完 0 之後還是放不下卷積核時，只印 `kernel does not fit`。',
      constraints: ['圖不一定是正方形', '除不盡時，剩下的格子不用算'],
      samples: [
        { kind: 'normal', input: '1 0\n\n1 -1\n0 1\n\n1 2 0 1\n0 1 3 1\n2 0 1 0\n1 1 0 2\n', output: '0 5 0\n-1 -1 2\n3 -1 3', note: '沒有補邊，一次走一格' },
      ],
      tests: [
        { kind: 'normal', input: '2 1\n\n1 0 -1\n1 0 -1\n1 0 -1\n\n1 2 0 1\n0 1 3 1\n2 0 1 0\n1 1 0 2\n', output: '-3 1\n-2 -1', note: '補一圈，一次走兩格' },
        { kind: 'edge', input: '2 0\n\n1 1\n1 1\n\n1 2 3 4 5\n6 7 8 9 10\n11 12 13 14 15\n', output: '16 24', note: '圖是 3 × 5，最後一列和最後一欄剩下來' },
        { kind: 'edge', input: '1 0\n\n3\n\n1 -2\n0 4\n', output: '3 -6\n0 12', note: '1 × 1 的卷積核，每一格乘 3' },
        { kind: 'error', input: '1 0\n\n1 1 1\n1 1 1\n1 1 1\n\n1 2\n3 4\n', output: 'kernel does not fit', note: '3 × 3 放不進 2 × 2' },
      ],
      hints: [
        '先做一張補好 0 的大圖，把原圖放到中間，後面就不用再想 padding。',
        '輸出的列數與欄數要分開算，圖可能不是正方形。',
        '第 r 列第 c 欄的窗格，從補好的圖的第 r × stride 列、第 c × stride 欄開始。',
      ],
      solution: { Python: code`import sys
import torch

def convolve(picture, kernel, stride, padding):
    size, (high, wide) = len(kernel), picture.shape
    padded = torch.zeros(high + 2 * padding, wide + 2 * padding)
    padded[padding:padding + high, padding:padding + wide] = picture
    rows = (len(padded) - size) // stride + 1
    columns = (padded.shape[1] - size) // stride + 1
    out = torch.zeros(rows, columns)
    for r in range(rows):
        for c in range(columns):
            top, left = r * stride, c * stride
            out[r, c] = (padded[top:top + size, left:left + size] * kernel).sum()
    return out

def table(text):
    return torch.tensor([[float(v) for v in line.split()] for line in text.strip().split("\n")])

settings, kernel, picture = sys.stdin.read().split("\n\n")
stride, padding = map(int, settings.split())
kernel, picture = table(kernel), table(picture)
if min(picture.shape) + 2 * padding < len(kernel):
    print("kernel does not fit")
else:
    for row in convolve(picture, kernel, stride, padding).int().tolist():
        print(*row)` },
      judge: 'none',
    },
    {
      id: 'dl13-x-pooling', title: '兩種池化',
      statement: '把圖切成不重疊的窗格，每個窗格輸出最大值或平均。stride 等於窗格大小。',
      inputFormat: '第一行是 `max` 或 `avg`，與窗格大小。之後每行是圖的一列。',
      outputFormat: '池化後的圖，一列一行，數字印到小數第二位，用空白分隔。放不下一個窗格時，只印 `window does not fit`。',
      constraints: ['除不盡時，最下面和最右邊剩下的格子不用'],
      samples: [
        { kind: 'normal', input: 'max 2\n1 2 0 1\n0 1 3 1\n2 0 1 0\n1 1 0 2\n', output: '2.00 3.00\n2.00 2.00', note: '4 × 4 變成 2 × 2' },
      ],
      tests: [
        { kind: 'normal', input: 'avg 2\n1 2 0 1\n0 1 3 1\n2 0 1 0\n1 1 0 2\n', output: '1.00 1.25\n1.00 0.75', note: '同一張圖的平均' },
        { kind: 'edge', input: 'max 2\n-5 -1 9\n-3 -4 9\n9 9 9\n', output: '-1.00', note: '全是負的窗格，最大是 −1，不是 0；剩下的 9 不用' },
        { kind: 'edge', input: 'avg 3\n1 2 3\n4 5 6\n7 8 9\n', output: '5.00', note: '窗格和圖一樣大' },
        { kind: 'error', input: 'max 3\n1 2 3\n4 5 6\n', output: 'window does not fit', note: '只有兩列，放不下 3 × 3' },
      ],
      hints: [
        '輸出有幾列：圖的列數除以窗格大小，無條件捨去。',
        '切片 `picture[r * size:(r + 1) * size, c * size:(c + 1) * size]` 就是一個窗格。',
      ],
      solution: { Python: code`import sys
import torch

def pool(picture, kind, size):
    rows, columns = picture.shape[0] // size, picture.shape[1] // size
    out = torch.zeros(rows, columns)
    for r in range(rows):
        for c in range(columns):
            window = picture[r * size:(r + 1) * size, c * size:(c + 1) * size]
            out[r, c] = window.max() if kind == "max" else window.mean()
    return out

lines = sys.stdin.read().strip().split("\n")
kind, size = lines[0].split()[0], int(lines[0].split()[1])
picture = torch.tensor([[float(v) for v in line.split()] for line in lines[1:]])
if min(picture.shape) < size:
    print("window does not fit")
else:
    for row in pool(picture, kind, size).tolist():
        print(" ".join(f"{v:.2f}" for v in row))` },
      judge: 'none',
    },
    {
      id: 'dl13-x-sees', title: '尺寸與感受野計算機',
      statement: '給一串卷積層或池化層，逐層印出輸出的一邊有幾格，以及感受野。遇到放不下的層就停。',
      inputFormat: '第一行是圖的一邊。之後每行一層：大小、stride、padding。',
      outputFormat: '每層一行，`輸出 感受野`。第 i 層放不下時，印 `layer i does not fit`，後面的層不用算。',
      constraints: ['層數至少 1 層', '感受野不用限制在圖的大小以內'],
      samples: [
        { kind: 'normal', input: '28\n5 1 0\n2 2 0\n5 1 0\n2 2 0\n', output: '24 5\n12 6\n8 14\n4 16', note: '卷積、池化各兩次' },
      ],
      tests: [
        { kind: 'normal', input: '224\n7 2 3\n3 2 1\n3 1 1\n', output: '112 7\n56 11\n56 19', note: '前面的 stride 會累積' },
        { kind: 'edge', input: '12\n3 1 1\n3 1 1\n3 1 1\n', output: '12 3\n12 5\n12 7', note: '三層 3 × 3，感受野是 7' },
        { kind: 'edge', input: '12\n7 1 3\n', output: '12 7', note: '一層 7 × 7，感受野也是 7' },
        { kind: 'error', input: '6\n3 2 0\n3 1 0\n', output: '2 3\nlayer 2 does not fit', note: '第二層的輸入只剩 2 格' },
      ],
      hints: [
        '記住三個數字：目前的邊長、感受野，以及「這裡走一格，等於原圖走幾格」。',
        '感受野加上 (大小 − 1) × 走一格的距離，然後才把距離乘上這一層的 stride。',
      ],
      solution: { Python: code`import sys

lines = sys.stdin.read().strip().split("\n")
side, sees, step = int(lines[0]), 1, 1
for number, line in enumerate(lines[1:], start=1):
    size, stride, padding = map(int, line.split())
    if side + 2 * padding < size:
        print(f"layer {number} does not fit")
        break
    side = (side + 2 * padding - size) // stride + 1
    sees += (size - 1) * step      # 多看 size − 1 步，每一步是原圖的 step 格
    step *= stride
    print(side, sees)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl13-q-share', prompt: '一層 `nn.Conv2d(3, 16, 3)`，輸入從 32 × 32 的圖換成 64 × 64。這一層的參數會變成幾倍？',
      options: ['4 倍', '2 倍', '不變', '大約 4 倍，扣掉邊緣'],
      answer: 2, explanation: '同一組卷積核用在每個位置，參數是 (3 × 3 × 3 ＋ 1) × 16 ＝ 448 個，和圖的大小無關。變多的是計算量和特徵圖的大小。',
    },
    {
      id: 'dl13-q-size', prompt: '28 × 28 的圖，經過 5 × 5、stride 1、沒有 padding 的卷積，再經過 2 × 2、stride 2 的池化。輸出是多大？',
      options: ['12 × 12', '14 × 14', '13 × 13', '24 × 24'],
      answer: 0, explanation: '卷積後是 28 − 5 ＋ 1 ＝ 24，池化後剩一半，12。選 14 × 14 是忘了卷積沒有補邊會縮小，選 24 × 24 是忘了池化。',
    },
    {
      id: 'dl13-q-linear', prompt: '同事把兩層 3 × 3 的卷積直接接在一起，中間沒有 ReLU，說這樣看得比較廣。問題在哪裡？',
      options: ['兩層的參數會互相抵消', '感受野不會變大，還是 3 × 3', '沒有問題，這是標準做法', '疊起來仍然是線性運算，一層 5 × 5 的卷積就做得到'],
      answer: 3, explanation: '感受野確實變成 5 × 5，可是線性運算接線性運算還是線性的，能表達的東西沒有比一層 5 × 5 多。中間加上 ReLU，多疊一層才有意義。',
    },
    {
      id: 'dl13-q-pool', prompt: '要檢查玻璃上有沒有刮痕。刮痕很細，在特徵圖上只有一兩格的反應很強。卷積之後用哪一種池化比較合適？',
      options: ['平均池化，它比較穩定', '最大池化，強的反應才不會被旁邊稀釋', '兩種一樣，都沒有參數', '不能用池化，會把圖放大'],
      answer: 1, explanation: '問題是「有沒有出現過」，要留下最強的反應。平均池化會把一格很強的反應和旁邊的 0 平均，變得很弱。代價是雜點也會被留下來。',
    },
    {
      id: 'dl13-q-error', prompt: '模型在 12 × 12 的圖上訓練得好好的，換成 16 × 16 就在 `nn.Linear` 報形狀不合。原因是？',
      options: ['攤平之後的數字變多了，和 `nn.Linear` 寫好的輸入數目不同', '卷積核的大小要跟著圖改', '池化不支援 16 × 16', '要先呼叫 `model.eval()`'],
      answer: 0, explanation: '卷積和池化對大小沒有要求，輸出會跟著變大：16 經過兩次池化是 4，攤平後是 16 × 4 × 4 ＝ 256 個，不是原本的 144 個。',
    },
    {
      id: 'dl13-q-shift', prompt: '訓練用的數字都在正中央附近，上線後有人把數字寫在角落，這一課的小 CNN 答錯了。哪一個解釋最正確？',
      options: ['卷積層不認得角落的筆畫', '最大池化把角落的數字刪掉了', '卷積的輸出跟著位移走，可是最後的全連接層沒看過這個位置', '學習率太小'],
      answer: 2, explanation: '角落的筆畫在特徵圖上還是有反應，只是出現在角落。攤平後接的全連接層，每個位置有自己的權重，沒看過的位置就不知道怎麼判斷。',
    },
    {
      id: 'dl13-q-sees', prompt: '原圖上的一個零件大約 20 × 20 格。網路最後一層卷積的感受野是 9 × 9。會發生什麼事？',
      options: ['沒有影響，權重會自己放大', '訓練會報錯', '輸出的每一格都看得到整張圖', '沒有任何一格看得到完整的零件，只能靠局部判斷'],
      answer: 3, explanation: '感受野是輸出的一格會受影響的範圍。只有 9 × 9，最多看到零件的一角。可以多疊幾層，或加上池化、用 stride 2 讓感受野長得快一點。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'conv', id: 'dl13-x-slide', title: '一格一格滑過去', views: ['slide'],
        description: '選輸出的一格，看卷積核蓋住哪裡、怎麼算出那個數字。再換卷積核、換另一張圖。',
        pictures: [{ label: '7', cells: SEVEN }, { label: '1', cells: ONE }], kernels: [{ label: '橫線', cells: ACROSS }, { label: '直線', cells: DOWN }, { label: '斜線', cells: SLANTED }], start: { stride: 1, padding: 0 }, stacks: [],
      },
      {
        type: 'conv', id: 'dl13-x-size', title: '走幾步、補幾圈', views: ['slide'],
        description: '換 stride 和 padding，看輸出有幾列幾欄，原圖有沒有格子從來沒被蓋到。',
        pictures: [{ label: '7', cells: SEVEN }], kernels: [{ label: '3 × 3 橫線', cells: ACROSS }, { label: '2 × 2 角落', cells: CORNER }], start: { stride: 2, padding: 1 }, stacks: [],
      },
      {
        type: 'conv', id: 'dl13-x-pool', title: '最大與平均，並排比較', views: ['pool'],
        description: '數字是墨水的深淺，0 是白紙，9 最深。換輸出的位置、窗格大小與 stride。',
        pictures: [{ label: '雜點、淡墨與直線', cells: [[9, 0, 3, 3, 0, 8], [0, 0, 3, 3, 0, 9], [0, 0, 0, 0, 0, 7], [0, 1, 0, 0, 0, 8], [2, 2, 5, 0, 0, 9], [2, 2, 0, 5, 0, 8]] }], kernels: [], stacks: [],
      },
      {
        type: 'conv', id: 'dl13-x-stack', title: '一層一層，看得愈來愈廣', views: ['stack'],
        description: '換疊法，比較每一層的輸出大小與感受野。',
        pictures: [], kernels: [], stacks: [{ label: '這一課的網路', side: 12, layers: OURS }, { label: '三層 3 × 3', side: 12, layers: [conv(3, 1, 0), conv(3, 1, 0), conv(3, 1, 0)] }, { label: '一層 7 × 7', side: 12, layers: [conv(7, 1, 0)] }],
      },
    ],
    exercises: [
      {
        id: 'dl13-m-cell', kind: 'table', title: '練習一：手算特徵圖',
        statement: '圖的四列是 1 2 0 1、0 1 3 1、2 0 1 0、1 1 0 2。卷積核是 2 × 2，第一列 1 −1，第二列 0 1。沒有 padding，也沒有偏差。',
        blanks: [
          { id: 'first', label: 'stride 1，第 1 列第 2 欄', query: cell(1, 2), answer: 5 },
          { id: 'second', label: 'stride 1，第 2 列第 2 欄', query: cell(2, 2), answer: -1 },
          { id: 'third', label: 'stride 2，第 2 列第 2 欄', query: cell(2, 2, 2), answer: 3 },
          { id: 'count', label: 'stride 1，特徵圖的一邊有幾格', query: side(4, 2, 1, 0), answer: 3 },
        ],
        hints: ['第 1 列第 2 欄蓋住的是 2 0、1 3。', 'stride 是 2 的時候，第 2 列第 2 欄從圖的第 3 列第 3 欄開始蓋。', '對應的位置相乘，四個乘積加起來。'],
        explanation: '第 1 列第 2 欄：2 × 1 ＋ 0 × (−1) ＋ 1 × 0 ＋ 3 × 1 ＝ 5。第 2 列第 2 欄蓋住 1 3、0 1：1 − 3 ＋ 0 ＋ 1 ＝ −1。stride 2 的第 2 列第 2 欄蓋住 1 0、0 2：1 ＋ 0 ＋ 0 ＋ 2 ＝ 3。4 格的邊可以放 4 − 2 ＋ 1 ＝ 3 次。',
        mistakes: [
          { answer: { first: '4', second: '2', third: '3', count: '3' }, why: '這是先把卷積核轉 180 度的結果。深度學習的卷積不轉，照原樣對應相乘。' },
          { answer: { first: '5', second: '-1', third: '-1', count: '3' }, why: 'stride 2 一次走兩格，第 2 列第 2 欄要從圖的第 3 列第 3 欄開始，不是第 2 列第 2 欄。' },
        ],
      },
      {
        id: 'dl13-m-size', kind: 'table', title: '練習二：尺寸與感受野',
        statement: '先用公式算，再用上面的探索器或程式核對。圖都是正方形，填一邊的格數。後兩格用「這一課的網路」：3 × 3 卷積（補一圈）、2 × 2 池化、3 × 3 卷積（補一圈）、2 × 2 池化。',
        blanks: [
          { id: 'plain', label: '12 的圖，5 × 5、stride 1、padding 0', query: side(12, 5, 1, 0), answer: 8 },
          { id: 'half', label: '13 的圖，3 × 3、stride 2、padding 0', query: side(13, 3, 2, 0), answer: 6 },
          { id: 'same', label: '28 的圖，5 × 5、stride 1、padding 2', query: side(28, 5, 1, 2), answer: 28 },
          { id: 'three', label: '第 3 層的感受野', query: { of: 'stacked', side: 12, layers: OURS, layer: 3, what: 'sees' }, answer: 8 },
          { id: 'four', label: '第 4 層的感受野', query: { of: 'stacked', side: 12, layers: OURS, layer: 4, what: 'sees' }, answer: 10 },
        ],
        hints: ['⌊(n ＋ 2p − k) ÷ s⌋ ＋ 1。', '感受野每一層增加 (k − 1) × 前面所有 stride 的乘積。'],
        explanation: '12 − 5 ＋ 1 ＝ 8。(13 − 3) ÷ 2 ＋ 1 ＝ 6。(28 ＋ 4 − 5) ＋ 1 ＝ 28。感受野：第一層 3，池化 3 ＋ 1 ＝ 4，之後走一格等於原圖兩格，第三層 4 ＋ 2 × 2 ＝ 8，第四層 8 ＋ 1 × 2 ＝ 10。',
        mistakes: [
          { answer: { plain: '7', half: '5', same: '27', three: '8', four: '10' }, why: '公式最後要加 1：第一個位置也算一個。' },
          { answer: { plain: '8', half: '6', same: '28', three: '6', four: '7' }, why: '池化之後，走一格等於原圖走兩格。後面每一層增加的感受野要乘上前面的 stride。' },
        ],
      },
      {
        id: 'dl13-m-pool', kind: 'classify', title: '練習三：最大還是平均？',
        statement: '下面的敘述說的是哪一種池化？',
        categories: ['最大池化', '平均池化', '兩種都是'],
        items: [
          { id: 'dl13-c-there', text: '想知道這一塊「有沒有」出現過某種筆畫', answer: 0, why: '只要有一格反應很強，就會留下來。' },
          { id: 'dl13-c-none', text: '沒有要學的參數', answer: 2, why: '取最大和取平均都是固定的規則。' },
          { id: 'dl13-c-grey', text: '窗格是 8、0、0、0，輸出 2', answer: 1, why: '8 ÷ 4 ＝ 2。最大池化會輸出 8。' },
          { id: 'dl13-c-one', text: '反向傳播時，窗格裡只有一格收到梯度', answer: 0, why: '其他格稍微改變，最大值不會變，梯度就是 0。' },
          { id: 'dl13-c-half', text: '2 × 2、stride 2 時，長寬各剩一半', answer: 2, why: '尺寸只由窗格和 stride 決定。' },
        ],
        hints: ['想像窗格裡只有一格有墨水，兩種各會輸出什麼。'],
        explanation: '最大池化留下最強的反應，平均池化留下整塊的程度。縮小多少、有沒有參數，兩種都一樣。',
        mistakes: [
          { answer: { 'dl13-c-there': '0', 'dl13-c-none': '2', 'dl13-c-grey': '1', 'dl13-c-one': '1', 'dl13-c-half': '2' }, why: '平均池化的每一格都影響平均，所以每一格都收到四分之一的梯度。只傳給一格的是最大池化。' },
        ],
      },
    ],
  },
};
