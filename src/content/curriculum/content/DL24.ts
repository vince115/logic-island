import type { LessonContent } from '../schema';
import type { DeployQuery, ServingExplorer } from '@/lib/ml/deploy';

const code = String.raw;

/**
 * DL24 模型匯出與推論準備 (python-code in the deep environment, and ml-explorer: the serving explorer,
 * docs/curriculum/DL6C_INTERPRET_SERVING_ENGINE.md §2.2). A mountain hut whose camera should ring when a bear comes: the
 * steps between a network that learned and one that answers. The queue's times are set, never measured; the program that
 * measures is given a clock that follows a script, for real times differ on every computer. tests/dl24-facts.test.ts holds the prose to the engine.
 */
const QUICK: ServingExplorer['costs'][number] = { label: '固定成本低', fixed: 8, each: 1 }, SLOW: typeof QUICK = { label: '固定成本高', fixed: 30, each: 1 };
const HUT = { fixed: 8, each: 1, most: 3, wait: 0 }, CAME = [0, 4, 6, 7, 9, 40];
const byHand = (request: number, what: 'late' | 'end'): DeployQuery => ({ of: 'served', times: CAME, rules: HUT, request, what });
const office = (most: number, wait: number, what: 'p50' | 'p95'): DeployQuery => ({ of: 'serving', every: 30, count: 400, seed: 7, rules: { fixed: 20, each: 2, most, wait }, what });

export const DL24: LessonContent = {
  lessonId: 'DL24',
  motivation: '高山山屋裝了一台相機，想在黑熊靠近廚房時響鈴。研究站練好的網路，考試成績很好，檔案也寄來了。裝上去的第一晚，鈴一次都沒響，可是照片裡明明有熊。第二晚換了設定，鈴是響了，卻晚了半分鐘。網路沒有變，問題出在哪裡？從「練好了」到「用得上」，中間還有好幾步。',
  sections: [
    {
      id: 'dl24-modes', title: '兩個開關，管的事不一樣',
      blocks: [
        { type: 'p', text: '用練好的網路回答新的問題，叫做推論。推論時有兩個開關：`model.eval()` 改變 dropout、批次正規化這類層的算法；`torch.inference_mode()` 告訴 PyTorch 不必記錄計算過程，因為不會再做反向傳播。四種組合都試一次：' },
        { type: 'example', id: 'dl24-e-modes' },
        { type: 'p', text: '第二行最容易弄錯：開了 `inference_mode`，卻忘了 `eval()`，dropout 照樣隨機關掉神經元，同一張照片問兩次，答案不一樣。第三行的答案是穩定的，只是白白記錄了用不到的東西，比較占記憶體。' },
        { type: 'p', text: '所以兩個都要。`eval()` 在載入模型之後做一次就好；`inference_mode` 包住每一次推論。' },
      ],
    },
    {
      id: 'dl24-prep', title: '前處理要跟著模型走',
      blocks: [
        { type: 'p', text: '訓練時，亮度和溫度會先減掉平均、除以標準差。這兩個數字是從訓練資料算出來的，推論時必須用同樣的數字。最穩的做法是把它們放進模型，用 `register_buffer` 登記。buffer 不會被訓練改變，但會和權重一起存檔：' },
        { type: 'example', id: 'dl24-e-prep' },
        { type: 'p', text: '同一張照片，用存下來的平均，單獨問或和別張一起問，分數都是 3，大於 0 就是熊。同事重寫的版本，用的是「這一批自己的平均」。單獨一張時，它就是平均，標準差是 0，0 除以 0 得到 NaN。和另外兩張一起時，它剛好等於平均，分數變成 −1，熊就不見了。' },
        { type: 'p', text: '第一晚的鈴沒響，就是這樣來的：NaN 和任何數字比大小都是 False，所以「大於 0 就響鈴」永遠不成立。程式沒有出現任何錯誤訊息。' },
        { type: 'callout', tone: 'tip', title: '怎麼發現前處理不一致', text: '從訓練時留下幾筆原始資料和當時的答案，當作對照組。每次換機器、改程式，都先拿這幾筆跑一次，答案要一樣。再檢查一件事：同一筆資料單獨問、和別人一起問，答案也要一樣。' },
      ],
    },
    {
      id: 'dl24-export', title: '匯出：不再需要原本的程式碼',
      blocks: [
        { type: 'p', text: '`state_dict` 只存數字，載入時要有同樣的模型類別。山屋的電腦上沒有研究站的程式碼，也不該為了改一行訓練程式就跟著更新。`torch.export` 會把模型走一遍，記下每一步計算，和權重、buffer 一起存成一個檔案：' },
        { type: 'example', id: 'dl24-e-export' },
        { type: 'p', text: '匯出時要給一份例子，讓它照著走。沒有特別說明的大小，都會固定成例子的大小：`fixed` 用 4 張匯出，之後就只收 4 張。用 `Dim("batch")` 標出批次這一維可以改變，匯出的檔案才能一次收 1 張或 3 張。' },
        { type: 'p', text: '匯出記下的是當時走過的路，所以要先 `eval()` 再匯出，dropout 才不會被一起記進去。如果 `forward` 裡有「看到什麼數字就走哪條路」的 `if`，匯出通常會失敗，要改寫或用專門的寫法。' },
        { type: 'table', head: ['做法', '檔案裡有什麼', '使用的地方需要什麼'], rows: [
          ['`state_dict`', '權重與 buffer', 'PyTorch，以及原本的模型類別'],
          ['`torch.export`', '計算的步驟、權重與 buffer', 'PyTorch，不需要模型類別'],
          ['ONNX', '同樣的東西，用各家通用的格式', '支援 ONNX 的執行程式，可以不裝 PyTorch'],
        ] },
        { type: 'p', text: 'ONNX 是另一種常見的選擇，適合要交給別種程式語言或專用裝置的時候。PyTorch 用 `torch.onnx.export` 匯出，需要另外安裝套件，這一課沒有執行它。不管用哪一種，匯出之後都要拿同樣的輸入，和原本的模型比對答案。' },
        { type: 'callout', tone: 'warning', title: '只載入信任的檔案', text: '讀取模型檔的過程可能會執行檔案裡的程式碼。PyTorch 的說明文件也提醒，不要載入來路不明的檔案，而且匯出的檔案不保證能用在以後的版本，所以原本的程式碼和 `state_dict` 還是要留著。' },
      ],
    },
    {
      id: 'dl24-batch', title: '延遲與吞吐量',
      blocks: [
        { type: 'p', text: '一張照片從送來到得到答案的時間，叫做延遲。一秒能做完幾張，叫做吞吐量。算一批照片的時間大致是「每批固定的時間」加「每張多花的時間」，所以幾張一起算，平均每張比較省。但是一起算，就要一起等到算完。' },
        { type: 'p', text: '下面的機器，每批固定 8 ms，每張再加 1 ms，照片平均 12 ms 來一張。延遲不看平均，看兩個位置：p50 是一半的照片在這個時間內得到答案，p95 是 95% 的照片都在這個時間內。把「一批最多幾張」從 1 換成 16：' },
        { type: 'example', id: 'dl24-x-batch' },
        { type: 'p', text: '一次只做 1 張時，p95 是 59.3 ms；最多 16 張時是 18.1 ms，p50 也從 19 ms 降到 12 ms。換 16 個種子，最多 16 張的 p95 每一次都比較低。原因是排隊：剛好連續來了幾張，一張一張做會越積越多，一起做就一次清掉。平均一批其實只有 1.3 張，機器沒有刻意湊滿，只是把已經在排隊的一起帶走。' },
        { type: 'p', text: '把速度換成平均 50 ms 來一張，兩種幾乎沒有差別，因為很少有人在排隊。換成 6 ms，一次 1 張就來不及了：每秒來 166.7 張，最多只做得完 111.1 張，隊伍會一直變長。這時 p95 的數字沒有意義，它只說明算了幾張，來得更多就會更大。' },
        { type: 'callout', tone: 'note', title: '這些時間是設定的', text: '探索器裡的 8 ms、1 ms 是課程定的數字，不是在哪台機器上量到的。來的時間也是用一種簡單的假設抽的：每張照片各自獨立。真實的照片常常一陣一陣地來，排隊會更嚴重。' },
      ],
    },
    {
      id: 'dl24-wait', title: '要不要等人湊成一批',
      blocks: [
        { type: 'p', text: '既然一起做比較省，要不要刻意等幾張再開始？這就是另一個設定「第一張最多等多久」。先用固定成本低的機器，平均 12 ms 來一張，把等待從「不等」換成 20 ms：' },
        { type: 'example', id: 'dl24-x-wait' },
        { type: 'p', text: 'p50 從 12 ms 變成 27.8 ms，p95 從 18.1 ms 變成 33 ms。16 個種子裡，p95 每一次都多了 13 ms 以上。一批省下的 8 ms，抵不過白等的 20 ms。' },
        { type: 'p', text: '再換成固定成本高的機器，每批固定 30 ms。等 20 ms 之後，p95 是 65.2 ms，不等是 65.3 ms，差不多；換種子，有時好一點，有時差一點。因為算一批就要 30 ms，這段時間裡，下一批自然就湊起來了。' },
        { type: 'p', text: '所以等待沒有一定的好壞，要看固定成本、照片來的速度，以及能接受多久的延遲。先試「有空就做，不等」，來不及再調。' },
      ],
    },
    {
      id: 'dl24-measure', title: '在自己的電腦上量',
      blocks: [
        { type: 'p', text: '真的時間要在真的機器上量。毫秒數每台電腦都不同，所以下面的程式把「錶」當成參數傳進去。課文用的是一支照稿子走的錶，上面的時間是編的，每次都一樣；你執行時，換成真的錶 `perf_counter`，其他都不用改：' },
        { type: 'example', id: 'dl24-e-time' },
        { type: 'p', text: '稿子裡的前兩次特別慢，分別是 90 ms 和 12 ms。把它們算進去，p50 只從 4.1 ms 變成 4.2 ms，p95 卻從 4.6 ms 變成 12 ms。要知道平常有多慢，就不能把剛啟動的那幾次混進來。' },
        { type: 'p', text: '後半段不看時間，只數呼叫了幾次：一張一張問要 64 次，一起問只要 1 次，答案相同。每一次呼叫都有固定的開銷，一起算就省下 63 次。這在你的電腦上省了多少時間，請用量到的數字回答。' },
        { type: 'list', items: [
          '前幾次不算。第一次執行要準備記憶體，通常特別慢，這叫做暖機。',
          '量很多次，看 p50 和 p95，不要只量一次，也不要只看平均。',
          '量的時候，批次大小、輸入大小和執行緒數都要和上線時一樣。',
          '把前處理、讀檔和傳輸也算進去。使用者等的是全部的時間，不是只有網路那一段。',
        ] },
        { type: 'callout', tone: 'note', title: '在 GPU 上要多一步', text: 'GPU 收到工作就先回話，其實還沒算完。停錶之前，要先呼叫 `torch.cuda.synchronize()` 等它做完，不然量到的只是「交代工作」的時間。這一段沒有執行過，因為自動測試的機器沒有 GPU。' },
      ],
    },
    {
      id: 'dl24-serve', title: '包成一個別人能用的函式',
      blocks: [
        { type: 'p', text: '最後把整條路包成一個函式：收普通的清單，檢查，做前處理，推論，再把數字翻成看得懂的答案。使用的人不需要知道平均、標準差，也不需要知道 PyTorch：' },
        { type: 'example', id: 'dl24-e-serve' },
        { type: 'p', text: '空的清單、欄位不對、NaN 和超出範圍的亮度，都有明確的處理。最後一行是檢查擋不住的錯：有人把亮度先除以 255，變成 0.59。它在 0 到 255 之間，所以通過檢查，答案卻錯了，而且看起來很有把握。' },
        { type: 'p', text: '因此輸入的單位要寫在說明裡，上線前還要用對照組確認。上線之後也要記錄輸入的範圍，像「整晚的亮度都小於 1」這種事，很容易從紀錄看出來。' },
        { type: 'table', head: ['交出去之前', '怎麼確認'], rows: [
          ['模型在 `eval()`，推論包在 `inference_mode` 裡', '同一筆問兩次，答案相同'],
          ['平均與標準差存在模型裡', '單獨問、一起問，答案相同'],
          ['匯出的檔案和原本的模型一致', '用幾種批次大小比對答案'],
          ['輸入有檢查，單位寫清楚', '故意給錯的輸入，看有沒有擋下來'],
          ['延遲在可以接受的範圍', '在要用的機器上量 p95，包含前處理'],
        ] },
        { type: 'p', text: '第二晚晚了半分鐘的鈴，也找到了原因：有人為了「湊滿一批比較快」，設定成等到 8 張才開始算。夜裡的照片很少，熊只能等下一隻松鼠路過。' },
      ],
    },
    {
      id: 'dl24-practice', title: '換你來調',
      blocks: [
        { type: 'p', text: '另一間山屋的機器比較慢，每批固定 20 ms，每張再加 2 ms。用探索器回答下面的練習二：' },
        { type: 'example', id: 'dl24-x-practice' },
      ],
    },
  ],
  examples: [
    { id: 'dl24-e-modes', title: '兩個開關的四種組合', description: '同一張照片問兩次，看答案一不一樣，有沒有留下計算紀錄。', code: { Python: code`import torch
from torch import nn

torch.set_num_threads(1)
torch.manual_seed(0)

model = nn.Sequential(nn.Linear(2, 64), nn.ReLU(), nn.Dropout(0.5), nn.Linear(64, 1))
photo = torch.tensor([[2.0, 1.0]])


def twice():
    first, second = model(photo), model(photo)
    return torch.equal(first, second), first.requires_grad


for training in (True, False):
    model.train(training)
    for recording in (True, False):
        with torch.inference_mode(not recording):
            same, recorded = twice()
        print("train()" if training else "eval() ", "plain         " if recording else "inference_mode", "| same answer twice:", same, "| records for backward:", recorded)` }, output: 'train() plain          | same answer twice: False | records for backward: True\ntrain() inference_mode | same answer twice: False | records for backward: False\neval()  plain          | same answer twice: True | records for backward: True\neval()  inference_mode | same answer twice: True | records for backward: False' },
    { id: 'dl24-e-prep', title: '平均放在模型裡，和用這一批自己的平均', description: '同一張照片，單獨問一次，和另外兩張一起再問一次。', code: { Python: code`import torch
from torch import nn

torch.set_num_threads(1)
torch.manual_seed(0)


class Ready(nn.Module):
    """Takes brightness and warmth as the camera gives them."""

    def __init__(self, mean, std):
        super().__init__()
        self.register_buffer("mean", mean)
        self.register_buffer("std", std)
        self.head = nn.Linear(2, 1)

    def forward(self, photos):
        return self.head((photos - self.mean) / self.std)[:, 0]


model = Ready(torch.tensor([100.0, 20.0]), torch.tensor([25.0, 5.0])).eval()
with torch.no_grad():
    model.head.weight[:] = torch.tensor([[1.0, 1.0]])
    model.head.bias[:] = torch.tensor([-1.0])


def rewritten(photos):
    """A colleague's version: the mean and spread of whatever is in this batch."""
    return model.head((photos - photos.mean(0)) / photos.std(0, correction=0))[:, 0]


photo = torch.tensor([[150.0, 30.0]])
among = torch.tensor([[150.0, 30.0], [125.0, 25.0], [175.0, 35.0]])

print("saved with the model:", list(model.state_dict()))
with torch.inference_mode():
    print("kept mean, alone:          ", model(photo)[0].item())
    print("kept mean, with two others:", model(among)[0].item())
    print("own mean, alone:           ", rewritten(photo)[0].item())
    print("own mean, with two others: ", rewritten(among)[0].item())` }, output: 'saved with the model: [\'mean\', \'std\', \'head.weight\', \'head.bias\']\nkept mean, alone:           3.0\nkept mean, with two others: 3.0\nown mean, alone:            nan\nown mean, with two others:  -1.0' },
    { id: 'dl24-e-export', title: '匯出、存檔、讀回，再比對答案', description: '用記憶體代替真的檔案；換成檔名，例如 hut.pt2，就會存到硬碟。', code: { Python: code`import io

import torch
from torch import nn

torch.set_num_threads(1)
torch.manual_seed(0)


class Ready(nn.Module):
    def __init__(self):
        super().__init__()
        self.register_buffer("mean", torch.tensor([100.0, 20.0]))
        self.register_buffer("std", torch.tensor([25.0, 5.0]))
        self.body = nn.Sequential(nn.Linear(2, 8), nn.ReLU(), nn.Dropout(0.5), nn.Linear(8, 1))

    def forward(self, photos):
        return self.body((photos - self.mean) / self.std)[:, 0]


model = Ready().eval()
example = torch.tensor([[150.0, 30.0], [90.0, 18.0], [60.0, 12.0], [120.0, 33.0]])

batch = torch.export.Dim("batch")
free = torch.export.export(model, (example,), dynamic_shapes={"photos": {0: batch}})
fixed = torch.export.export(model, (example,))

file = io.BytesIO()
torch.export.save(free, file)
file.seek(0)
loaded = torch.export.load(file).module()

with torch.inference_mode():
    for size in (4, 1, 3):
        photos = example[:size]
        print("batch of", size, "| same as the model:", torch.allclose(loaded(photos), model(photos)))
    try:
        fixed.module()(example[:3])
        print("exported without Dim: took a batch of 3")
    except (AssertionError, RuntimeError):
        print("exported without Dim: refuses a batch of 3")
print("kept in the file:", sorted(free.state_dict))` }, output: 'batch of 4 | same as the model: True\nbatch of 1 | same as the model: True\nbatch of 3 | same as the model: True\nexported without Dim: refuses a batch of 3\nkept in the file: [\'body.0.bias\', \'body.0.weight\', \'body.3.bias\', \'body.3.weight\', \'mean\', \'std\']' },
    { id: 'dl24-e-time', title: '量延遲的程式，以及呼叫的次數', description: '一批 64 張，量 22 次。前 2 次算不算進去，各算一遍 p50 與 p95；錶是照稿子走的，不是真的時間。', code: { Python: code`import torch
from torch import nn

torch.set_num_threads(1)
torch.manual_seed(0)

model = nn.Sequential(nn.Linear(64, 256), nn.ReLU(), nn.Linear(256, 2)).eval()
photos = torch.randn(64, 64)


def measure(clock, warm, times):
    """Milliseconds of each batch. The first few, as many as warm says, are run, but not kept."""
    took = []
    with torch.inference_mode():
        for k in range(warm + times):
            start = clock()
            model(photos)
            passed = clock() - start
            if k >= warm:
                took.append(passed * 1000)
    return took


def percentile(took, share):
    return sorted(took)[-(-share * len(took) // 100) - 1]


def scripted():
    """A clock that follows a script, so that this page prints the same every time."""
    now = 0.0
    for ms in [90, 12, 4.0, 4.2, 4.1, 3.9, 4.3, 4.1, 4.2, 4.0, 4.4, 4.1, 9.0,
               4.2, 4.0, 4.1, 4.3, 4.2, 4.1, 4.0, 4.2, 4.6]:
        yield now
        now += ms / 1000
        yield now


# On your computer, use the real clock instead: from time import perf_counter
for name, warm in (("all 22 kept", 0), ("2 to warm up", 2)):
    took = measure(scripted().__next__, warm, 22 - warm)
    p50, p95 = percentile(took, 50), percentile(took, 95)
    print(f"{name:12} | p50 {p50:.1f} ms | p95 {p95:4.1f} ms | {64 / p50 * 1000:.0f} photos a second")

calls = 0


def count(module, inputs, output):
    global calls
    calls += 1


hook = model.register_forward_hook(count)
with torch.inference_mode():
    one_by_one = torch.cat([model(photo[None]) for photo in photos])
    print("one by one:", calls, "calls")
    calls = 0
    together = model(photos)
    print("together:  ", calls, "call")
hook.remove()
print("same answers:", torch.allclose(one_by_one, together, atol=1e-5))` }, output: 'all 22 kept  | p50 4.2 ms | p95 12.0 ms | 15238 photos a second\n2 to warm up | p50 4.1 ms | p95  4.6 ms | 15610 photos a second\none by one: 64 calls\ntogether:   1 call\nsame answers: True' },
    { id: 'dl24-e-serve', title: '收清單、回答文字的推論函式', description: '檢查輸入、套用模型裡的前處理，再把分數翻成答案。', code: { Python: code`import torch
from torch import nn

torch.set_num_threads(1)
torch.manual_seed(0)

LABELS = ["not a bear", "bear"]


class Ready(nn.Module):
    def __init__(self):
        super().__init__()
        self.register_buffer("mean", torch.tensor([100.0, 20.0]))
        self.register_buffer("std", torch.tensor([25.0, 5.0]))
        self.head = nn.Linear(2, 2)

    def forward(self, photos):
        return self.head((photos - self.mean) / self.std)


model = Ready()
with torch.no_grad():
    model.head.weight[:] = torch.tensor([[0.0, 0.0], [1.0, 1.0]])
    model.head.bias[:] = torch.tensor([0.0, -1.0])
model.eval()


@torch.inference_mode()
def predict(rows):
    """Plain lists in, plain words and numbers out. Each row: brightness 0 to 255, warmth in degrees."""
    if not rows:
        return []
    if any(len(row) != 2 for row in rows):
        raise ValueError("each photo needs brightness and warmth")
    photos = torch.tensor(rows, dtype=torch.float32)
    if not torch.isfinite(photos).all():
        raise ValueError("a photo has a value that is not a number")
    if ((photos[:, 0] < 0) | (photos[:, 0] > 255)).any():
        raise ValueError("brightness is 0 to 255")
    shares = model(photos).softmax(1)
    return [(LABELS[int(row.argmax())], round(row.max().item(), 2)) for row in shares]


print(predict([[150, 30], [60, 12]]))
print(predict([]))
for wrong in ([[150]], [[float("nan"), 30]], [[0.59, 30], [300, 30]]):
    try:
        predict(wrong)
    except ValueError as error:
        print("refused:", error)
print("no error, but a wrong answer:", predict([[150 / 255, 30]]))` }, output: '[(\'bear\', 0.95), (\'not a bear\', 0.99)]\n[]\nrefused: each photo needs brightness and warmth\nrefused: a photo has a value that is not a number\nrefused: brightness is 0 to 255\nno error, but a wrong answer: [(\'not a bear\', 0.95)]' },
  ],
  exercises: [
    {
      id: 'dl24-x-ready', title: '從訓練資料算，用在新資料上',
      statement: '從訓練資料算出每一欄的平均與標準差，存成模組的 buffer，再用它轉換新資料。',
      inputFormat: '兩段，中間空一行：訓練資料，每行一列；新資料，每行一列。',
      outputFormat: '新資料每列一行，印到小數第二位。任何一列的欄數和第一列不同時，只印 `every photo needs the same columns`。',
      constraints: ['標準差用 `correction=0`，除以列數', '標準差是 0 的欄位，改用 1', '只能用訓練資料算，不能用新資料'],
      samples: [
        { kind: 'normal', input: '100 10\n120 20\n140 30\n\n120 20\n180 5\n', output: '0.00 0.00\n3.67 -1.84', note: '第一列剛好等於平均' },
      ],
      tests: [
        { kind: 'normal', input: '0 1\n4 1\n\n2 3\n', output: '0.00 2.00', note: '第二欄在訓練資料裡沒有變化' },
        { kind: 'edge', input: '5 7\n\n5 9\n', output: '0.00 2.00', note: '訓練資料只有一列' },
        { kind: 'error', input: '1 2\n3 4\n\n5\n', output: 'every photo needs the same columns', note: '新資料少了一欄' },
      ],
      hints: [
        '`std[std == 0] = 1` 可以一次換掉所有的 0。',
        '轉換只有一行：`(rows - self.mean) / self.std`。重點是平均從哪裡來。',
      ],
      solution: { Python: code`import sys

import torch
from torch import nn


class Prepare(nn.Module):
    def __init__(self, mean, std):
        super().__init__()
        self.register_buffer("mean", mean)
        self.register_buffer("std", std)

    def forward(self, rows):
        return (rows - self.mean) / self.std


train, fresh = ([[float(v) for v in line.split()] for line in block.splitlines()] for block in sys.stdin.read().strip().split("\n\n"))
if any(len(row) != len(train[0]) for row in train + fresh):
    print("every photo needs the same columns")
else:
    train, fresh = (torch.tensor(rows, dtype=torch.float64) for rows in (train, fresh))
    std = train.std(0, correction=0)
    std[std == 0] = 1
    prepare = Prepare(train.mean(0), std)
    for row in prepare(fresh):
        print(" ".join(f"{v:z.2f}" for v in row.tolist()))` },
      judge: 'none',
    },
    {
      id: 'dl24-x-queue', title: '一批一批服務',
      statement: '機器有空而且有照片在等，就立刻開始，把已經到的一起帶走，最多 `most` 張。算一批要 `fixed + each × 張數` ms。印出每一批和每張照片的延遲。',
      inputFormat: '第一行是三個整數：fixed、each、most。第二行是每張照片到達的時間（ms，整數），由早到晚。',
      outputFormat: '每批一行：`batch 第幾批: 張數 from 開始 to 結束`。最後一行 `late:` 後面依序是每張照片從到達到算完的時間。most 小於 1，或時間沒有照順序時，只印 `cannot serve this`。',
      constraints: ['不等待湊批', '剛好在開始那一刻到的，算在這一批裡'],
      samples: [
        { kind: 'normal', input: '8 1 4\n0 3 5 6 30\n', output: 'batch 1: 1 from 0 to 9\nbatch 2: 3 from 9 to 20\nbatch 3: 1 from 30 to 39\nlate: 9 17 15 14 9', note: '第二批帶走了三張' },
      ],
      tests: [
        { kind: 'normal', input: '8 1 1\n0 3 5 6 30\n', output: 'batch 1: 1 from 0 to 9\nbatch 2: 1 from 9 to 18\nbatch 3: 1 from 18 to 27\nbatch 4: 1 from 27 to 36\nbatch 5: 1 from 36 to 45\nlate: 9 15 22 30 15', note: '同樣的照片，一次只做一張' },
        { kind: 'edge', input: '8 1 2\n0 9 9 9\n', output: 'batch 1: 1 from 0 to 9\nbatch 2: 2 from 9 to 19\nbatch 3: 1 from 19 to 28\nlate: 9 10 10 19', note: '剛好在開始時到了三張，只帶得走兩張' },
        { kind: 'error', input: '8 1 4\n5 3\n', output: 'cannot serve this', note: '時間沒有照順序' },
      ],
      hints: [
        '這一批開始的時間，是「機器有空」和「第一張到達」之中比較晚的。',
        '一批算完，裡面的每一張才同時得到答案。',
      ],
      solution: { Python: code`import sys

first, second = sys.stdin.read().strip().splitlines()
fixed, each, most = (int(v) for v in first.split())
times = [int(v) for v in second.split()]

if most < 1 or times != sorted(times):
    print("cannot serve this")
else:
    free, done, late = 0, 0, []
    number = 0
    while done < len(times):
        start = max(free, times[done])
        size = sum(1 for t in times[done:done + most] if t <= start)
        free = start + fixed + each * size
        number += 1
        print(f"batch {number}: {size} from {start} to {free}")
        late += [free - t for t in times[done:done + size]]
        done += size
    print("late:", *late)` },
      judge: 'none',
    },
    {
      id: 'dl24-x-tail', title: '從量到的時間算 p50 與 p95',
      statement: '丟掉暖機的幾次，算出 p50、p95，再用 p50 估計每秒能做幾張。',
      inputFormat: '第一行是兩個整數：暖機幾次、一批幾張。第二行是每次量到的毫秒數，照量的順序。',
      outputFormat: '第一行 `幾 timings, p50 數字 ms, p95 數字 ms`，印到小數第一位。第二行 `數字 photos a second`，印到整數。全部都是暖機時，只印 `nothing left to measure`。',
      constraints: ['由小到大排好，p95 是第 ⌈0.95 × 次數⌉ 個，p50 同理', '先丟掉暖機，再排序'],
      samples: [
        { kind: 'normal', input: '2 64\n90 12 4 4.2 4.1 3.9 16 4.3 4.1 4.2\n', output: '8 timings, p50 4.1 ms, p95 16.0 ms\n15610 photos a second', note: '前兩次特別慢，不算' },
      ],
      tests: [
        { kind: 'normal', input: '0 8\n5 5 5 5 5 5 5 5 5 5 5 5 5 5 5 5 5 5 5 40\n', output: '20 timings, p50 5.0 ms, p95 5.0 ms\n1600 photos a second', note: '20 次裡只有一次很慢，p95 看不到它' },
        { kind: 'edge', input: '1 1\n30 2\n', output: '1 timings, p50 2.0 ms, p95 2.0 ms\n500 photos a second', note: '只剩一次' },
        { kind: 'error', input: '3 1\n9 8 7\n', output: 'nothing left to measure', note: '三次都是暖機' },
      ],
      hints: [
        '用整數算位置比較安全：`math.ceil(95 * n / 100) - 1`。',
        '每秒幾張 ＝ 一批幾張 ÷ p50 × 1000。',
      ],
      solution: { Python: code`import math
import sys

first, second = sys.stdin.read().strip().splitlines()
warm, size = (int(v) for v in first.split())
took = sorted(float(v) for v in second.split()[warm:])

if not took:
    print("nothing left to measure")
else:
    p50, p95 = (took[math.ceil(share * len(took) / 100) - 1] for share in (50, 95))
    print(f"{len(took)} timings, p50 {p50:.1f} ms, p95 {p95:.1f} ms")
    print(f"{size / p50 * 1000:.0f} photos a second")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl24-q-mode', prompt: '推論包在 `torch.inference_mode()` 裡，同一張照片問兩次，答案卻不一樣。最可能的原因是？',
      options: ['`inference_mode` 壞了', '沒有呼叫 `eval()`，dropout 還在隨機關掉神經元', '照片太小', '要再訓練久一點'],
      answer: 1, explanation: '`inference_mode` 只管要不要記錄計算過程。dropout 怎麼算，是由 `train()` 和 `eval()` 決定的。',
    },
    {
      id: 'dl24-q-mean', prompt: '上線後，前處理改用「這一批自己的平均」。哪一個現象最能指出問題？',
      options: ['每次都跑得比較慢', '檔案變大', '權重改變了', '同一張照片，和不同的照片一起問，答案會不同'],
      answer: 3, explanation: '平均跟著同一批的其他照片改變，答案就跟著變。應該用訓練時存下來的平均與標準差。',
    },
    {
      id: 'dl24-q-dim', prompt: '用 4 張照片當例子匯出，沒有標出可以改變的維度。之後送 1 張進去會怎樣？',
      options: ['被拒絕，因為批次大小固定成 4', '自動補成 4 張', '一樣可以，只是比較慢', '只算出第一層'],
      answer: 0, explanation: '匯出時沒有說明的大小，會固定成例子的大小。用 `Dim` 標出批次那一維，才能收不同的張數。',
    },
    {
      id: 'dl24-q-late', prompt: '照片每秒來 150 張，機器就算每批都裝滿，也只做得完 120 張。p95 會怎樣？',
      options: ['固定在某個數字', '剛好等於 p50', '隨著時間一直變大，量多久就有多大', '變成 0'],
      answer: 2, explanation: '來的比做的快，隊伍只會越來越長。要先提高處理能力，或少收一些，談延遲才有意義。',
    },
    {
      id: 'dl24-q-warm', prompt: '量延遲時，為什麼要丟掉前幾次？',
      options: ['前幾次的答案是錯的', '為了讓數字比較好看', '因為 p95 只能用在偶數次', '第一次要準備記憶體等東西，通常特別慢，不能代表平常的情況'],
      answer: 3, explanation: '暖機只發生在剛啟動的時候。不過如果服務常常重新啟動，第一次有多慢也要另外記下來。',
    },
    {
      id: 'dl24-q-wait', prompt: '每批固定成本只有 5 ms，照片平均 100 ms 才來一張。設定「等 50 ms 湊批」會怎樣？',
      options: ['吞吐量變成兩倍', '大部分照片白等 50 ms，延遲變差', '完全沒有影響', 'p95 一定變低'],
      answer: 1, explanation: '很少有第二張會在 50 ms 內出現，所以通常等了也只有一張。省下的 5 ms 抵不過等待。',
    },
    {
      id: 'dl24-q-check', prompt: '匯出的檔案準備交給別人之前，哪一項檢查最不能少？',
      options: ['用同樣的輸入，比對匯出的檔案和原本模型的答案', '確認檔案越小越好', '把訓練資料一起放進去', '把學習率寫進檔名'],
      answer: 0, explanation: '匯出成功不代表算得一樣，例如忘了先 `eval()`，或前處理留在檔案外面。用幾筆固定的資料比對，最直接。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'serving', id: 'dl24-x-batch', title: '一批最多幾張', views: ['queue'],
        description: '先看一次 1 張，再換成 16 張，比較 p50 與 p95；接著換照片來的速度。',
        costs: [QUICK], everies: [12, 50, 6], mosts: [1, 4, 16], waits: [0], count: 400, seed: 1,
      },
      {
        type: 'serving', id: 'dl24-x-wait', title: '要不要等', views: ['queue'],
        description: '先換等待的時間，再換固定成本，看等待划不划算。',
        costs: [QUICK, SLOW], everies: [12, 50], mosts: [16], waits: [0, 5, 20], count: 400, seed: 1,
      },
      {
        type: 'serving', id: 'dl24-x-practice', title: '另一間山屋', views: ['queue'],
        description: '三個設定都可以改：照片來的速度、一批最多幾張、第一張最多等多久。',
        costs: [{ label: '比較慢的機器', fixed: 20, each: 2 }], everies: [30, 15], mosts: [1, 2, 8], waits: [0, 10, 40], count: 400, seed: 7,
      },
    ],
    exercises: [
      {
        id: 'dl24-m-hand', kind: 'table', title: '練習一：用手算一次',
        statement: '每批固定 8 ms，每張再加 1 ms，一批最多 3 張，不等待。六張照片在 0、4、6、7、9、40 ms 到達。填入三個時間（ms）。',
        blanks: [
          { id: 'end', label: '第二批在什麼時候算完', query: byHand(2, 'end'), answer: 20, tolerance: 0 },
          { id: 'four', label: '第 4 張（7 ms 到）的延遲', query: byHand(4, 'late'), answer: 13, tolerance: 0 },
          { id: 'five', label: '第 5 張（9 ms 到）的延遲', query: byHand(5, 'late'), answer: 20, tolerance: 0 },
        ],
        hints: ['第一張 0 ms 到，機器有空，馬上開始，9 ms 算完。', '9 ms 的時候有四張在等，但一批最多 3 張。'],
        explanation: '第一批 0 到 9 ms。第二批帶走第 2、3、4 張，9 到 20 ms。第 5 張雖然剛好在 9 ms 到，卻要等第二批算完，20 到 29 ms 才輪到它，所以花了 20 ms。',
        mistakes: [
          { answer: { end: '20', four: '13', five: '9' }, why: '9 ms 只有計算的時間。第 5 張還要等第二批做完，從 9 ms 等到 20 ms。' },
          { answer: { end: '21', four: '14', five: '12' }, why: '這是把四張都放進第二批。一批最多 3 張，第 5 張要排到下一批。' },
        ],
      },
      {
        id: 'dl24-m-tune', kind: 'table', title: '練習二：替另一間山屋選設定',
        statement: '用「另一間山屋」的探索器，平均 30 ms 來一張，預設的種子，填入三個數字（ms）。',
        blanks: [
          { id: 'one', label: '一次 1 張、不等，p95', query: office(1, 0, 'p95'), answer: 80.5, tolerance: 0.1 },
          { id: 'eight', label: '最多 8 張、不等，p95', query: office(8, 0, 'p95'), answer: 43.6, tolerance: 0.1 },
          { id: 'wait', label: '最多 8 張、最多等 40 ms，p50', query: office(8, 40, 'p50'), answer: 62, tolerance: 0.1 },
        ],
        hints: ['換過種子的話，先按「恢復預設設定」。', '第三格問的是 p50，不是 p95。'],
        explanation: '不等待時，最多 8 張讓 p95 從 80.5 ms 降到 43.6 ms。再多等 40 ms，連 p50 都變成 62 ms，比不等的 p95 還久。',
        mistakes: [
          { answer: { one: '34.2', eight: '26', wait: '62' }, why: '前兩格填成 p50 了。p95 看的是比較慢的那些照片。' },
          { answer: { one: '80.5', eight: '43.6', wait: '66' }, why: '66 是等 40 ms 的 p95，題目問的是 p50。' },
        ],
      },
      {
        id: 'dl24-m-which', kind: 'classify', title: '練習三：哪一步出了錯？',
        statement: '每個情況都有一個最主要的原因，選出來。',
        categories: ['忘了 eval()', '前處理和訓練時不同', '匯出時把大小固定了', '量時間的方法不對', '來不及處理'],
        items: [
          { id: 'dl24-c-twice', text: '同一張照片問十次，得到十個不同的分數', answer: 0, why: '網路裡還有隨機的部分，通常是 dropout 還開著。' },
          { id: 'dl24-c-unit', text: '研究站用攝氏溫度訓練，山屋的感測器送來華氏溫度，程式沒有報錯', answer: 1, why: '數字的意思變了，模型裡的平均與標準差就對不上。輸入的單位要寫清楚。' },
          { id: 'dl24-c-shape', text: '測試時一次送 16 張都正常，上線後一次送 1 張就被拒絕', answer: 2, why: '匯出時沒有用 `Dim` 標出批次那一維，所以只收 16 張。' },
          { id: 'dl24-c-once', text: '只量了一次，得到 900 ms，於是決定換一台更貴的機器', answer: 3, why: '第一次包含暖機。應該丟掉前幾次，量很多次，再看 p50 與 p95。' },
          { id: 'dl24-c-grow', text: '剛開始的延遲是 30 ms，一小時後變成 5 分鐘，照片來的速度沒有變', answer: 4, why: '來的速度比處理的速度快，隊伍就一直變長。' },
          { id: 'dl24-c-friends', text: '同一張照片單獨問是熊，和別的照片一起問就不是', answer: 1, why: '前處理用了這一批自己的平均，答案受到其他照片影響。訓練時用的是固定的平均。' },
        ],
        hints: ['先問：同一張照片，答案會不會變？在什麼情況下變？', '延遲一直變大，和延遲很大但固定，原因不同。'],
        explanation: '答案自己會變，是隨機；跟著同一批的照片變，是前處理；時間一直變長，是來不及。先分清楚「什麼在變」，就能少查很多地方。',
        mistakes: [
          { answer: { 'dl24-c-twice': '1', 'dl24-c-unit': '1', 'dl24-c-shape': '2', 'dl24-c-once': '3', 'dl24-c-grow': '4', 'dl24-c-friends': '1' }, why: '前處理是固定的計算，同樣的輸入會得到同樣的結果。問十次有十個答案，表示有隨機的部分。' },
          { answer: { 'dl24-c-twice': '0', 'dl24-c-unit': '1', 'dl24-c-shape': '2', 'dl24-c-once': '3', 'dl24-c-grow': '3', 'dl24-c-friends': '0' }, why: '延遲一路變長不是量錯，是來不及。和別的照片一起問才變，也不是隨機，是用了這一批的平均。' },
        ],
      },
    ],
  },
};
