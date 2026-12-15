import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * OPS05 模型產出物打包 (python-code, standard library, no visualization; docs/curriculum/OPS5_ENGINES.md §2). The model is the
 * book-fetching robot of DL05 and DL08 with its nine numbers, so every answer can be checked by hand: 300 metres on floor 1
 * is 11 minutes. The safetensors file is written and read here byte by byte (struct and json) after the format's README;
 * the lesson says that real work uses the safetensors package. The start-up check works on real files in a temporary
 * folder, but what is installed is a stated, simulated value and no image is built: that is OPS04 and the Docker island.
 * tests/curriculum-code.test.ts runs every program and compares its output.
 */
export const OPS05: LessonContent = {
  lessonId: 'OPS05',
  motivation: '取書機器人的網路訓練好了，9 個數字存成一個檔案，傳給做服務的同事。書架在 300 公尺外的 1 樓，同事把 300 和 1 餵進去，模型說要 1,199 分鐘。程式沒有報錯，檔案也沒有壞，只是沒有人告訴他：訓練時的距離以百公尺為單位。要交出去的從來不只是權重。這一課把權重、前處理、套件版本和說明整理成一份別人能放心使用的產出物，再讓服務在啟動時自己檢查一遍。',
  sections: [
    {
      id: 'ops05-parts', title: '只有權重還不夠',
      blocks: [
        { type: 'p', text: '先看同事遇到的事。下面是 DL08 的機器人網路，9 個數字完全一樣，只是用三種方式把同一趟路餵進去：' },
        { type: 'example', id: 'ops05-e-units' },
        { type: 'p', text: '照訓練時的規格，300 公尺要先換成 3，答案是 11 分鐘。直接給 300，答案是 1,199 分鐘。把兩個輸入的順序弄反，答案是 7 分鐘。三次都沒有報錯，因為對網路來說，輸入就是兩個數字，它不知道哪一個是距離，也不知道單位。1,199 一看就有問題，7 分鐘卻很像真的，可能好幾週都沒有人發現。' },
        { type: 'p', text: '所以交出去的應該是一整份產出物（model artifact）：一個資料夾，裡面有模型要正確回答所需的每一樣東西。機器人的產出物長這樣：' },
        { type: 'table', head: ['檔案', '裝什麼', '少了會怎樣'], rows: [
          ['`model.safetensors`', '權重：9 個數字，各有名稱與形狀', '沒有模型'],
          ['`model.json`', '輸入的名稱、順序、單位、範圍，怎麼換算，輸出的單位，版本', '答案錯了，卻不會報錯'],
          ['`requirements.txt`', '需要的套件和確切的版本', '換一台機器就裝到不同的版本'],
          ['`README.md`', '模型卡：給人看的用途、限制與評估結果', '被拿去做它不會做的事'],
          ['`manifest.json`', '上面每個檔案的校驗碼', '檔案壞了或拿錯了，沒有人知道'],
        ] },
        { type: 'callout', tone: 'note', title: '權重怎麼接起來，也要交代', text: '9 個數字本身不說明誰和誰相乘。PyTorch 最常見的做法是只存權重（叫做 `state_dict`，DL09 會用到），接法寫在程式裡，所以產出物要記下是哪一版的程式。另一種做法是把整張計算圖一起匯出，例如 ONNX，讀的人就不需要原本的程式；DL24 會談模型匯出。這一課的整理方式，兩種都適用。' },
      ],
    },
    {
      id: 'ops05-safetensors', title: 'safetensors：只有資料，沒有程式',
      blocks: [
        { type: 'p', text: '權重要存成什麼格式？Python 內建的 `pickle` 幾乎什麼都能存，PyTorch 的 `torch.save` 也是用它。方便的代價是：還原時，檔案可以指定要呼叫哪個函式。下面的「模型檔」是別人做的，我們只做了一件事，就是把它讀進來：' },
        { type: 'example', id: 'ops05-e-pickle' },
        { type: 'p', text: '中間那一行不是我們印的，是檔案自己選的函式在執行。這裡只是印一行字，換成刪除檔案或偷走金鑰的函式，也一樣會執行。`torch.load` 現在預設 `weights_only=True`，只還原 tensor 和基本型別，比以前安全，但官方文件仍然提醒：不要載入來源不可信的檔案。' },
        { type: 'p', text: 'safetensors 換了一個想法：檔案裡根本沒有放程式的地方。它只有三段，從頭到尾接在一起：' },
        { type: 'table', head: ['位置', '內容', '機器人的檔案'], rows: [
          ['開頭 8 個位元組', '標頭有多長。一個 64 位元的整數，最小的位元組放最前面', '288'],
          ['接下來是標頭', '一段 JSON：每個 tensor 的名稱、`dtype`、形狀，以及資料在哪裡', 'W1、b1、W2、b2 四筆'],
          ['剩下的全是資料', '數字一個接一個，一列排完再排下一列，中間不能有空隙', '9 個 F32，共 36 個位元組'],
        ] },
        { type: 'p', text: '格式這麼簡單，用標準函式庫的 `struct` 和 `json` 就能自己寫一個，再讀回來：' },
        { type: 'example', id: 'ops05-e-format' },
        { type: 'p', text: '開頭的 `20 01` 最小的位元組在前，所以是 1 × 256 + 32 = 288，正好是標頭的長度。`data_offsets` 是「從哪裡到哪裡」，從資料區的開頭算起，不是從檔案的開頭。W2 在 24 到 32，共 8 個位元組，就是兩個 F32。' },
        { type: 'p', text: '這種排法還有一個好處：只讀標頭，就知道裡面有哪些 tensor、各有多大；要哪一個，就直接跳過去讀那一段。最後一行只讀了 W2 的 8 個位元組。權重有幾十 GB、要分給好幾張 GPU 時，每張卡只讀自己那一份，差別就很大。' },
        { type: 'callout', tone: 'note', title: '實際工作用現成的套件', text: '自己寫一次，是為了看懂檔案裡有什麼。實際工作請用 `safetensors` 套件的 `save_file` 和 `load_file`，它還會擋下標頭過長、資料有空隙之類有問題的檔案。這個套件沒有在這一課執行。' },
        { type: 'callout', tone: 'warning', title: '「safe」說的是不會執行程式', text: 'safetensors 不檢查數字對不對。權重裡有 NaN、拿錯版本、訓練失敗的模型，都可以是一個完全合格的 safetensors 檔。檔案有沒有壞要靠校驗碼，答案對不對要靠實際問它一題，後面兩節都會做。' },
      ],
    },
    {
      id: 'ops05-checksum', title: '校驗碼：一個位元都不能錯',
      blocks: [
        { type: 'p', text: '權重檔可能有好幾 GB，從訓練的機器到儲存空間，再到每一台服務，要複製很多次。校驗碼（checksum）用來確認複製後的內容一模一樣。它和 CN03 的檢查碼目的相同，只是這裡用的 SHA-256 嚴格得多：任何長度的內容都算成 64 個十六進位字元，內容相同，結果一定相同；內容只要差一個位元，就會變成另一串看不出關聯的字元。' },
        { type: 'p', text: '下面把機器人的 9 個數字「傳」一次，途中故意弄錯一個位元：' },
        { type: 'example', id: 'ops05-e-checksum' },
        { type: 'p', text: '第一個權重從 1.0 變成 0.5，同一趟路的答案從 11 分鐘變成 8 分鐘。檔案大小一樣，格式也合格，答案看起來也合理，只有校驗碼說得出這兩份不同。為了好讀，這裡只印前 12 個字元，比對時要比完整的 64 個。' },
        { type: 'p', text: '`sha256` 函式每次只讀 1 MiB，所以幾十 GB 的檔案也算得動，不用整個放進記憶體。大模型通常還會切成好幾個檔案，每個檔案各有一個校驗碼：壞了一個，只要重新下載那一個。' },
        { type: 'table', head: ['發生了什麼', '校驗碼發現得了嗎？'], rows: [
          ['下載到一半斷線，或硬碟出錯', '可以'],
          ['拿到別的版本的檔案', '可以，只要清單是對的那一份'],
          ['有人同時換掉檔案和清單', '不行。清單要從另一個可信的地方取得，或加上數位簽章'],
          ['發布的時候就放錯了權重', '不行。校驗碼會忠實地保護一個錯的檔案'],
        ] },
      ],
    },
    {
      id: 'ops05-card', title: '說明寫兩份：一份給程式，一份給人',
      blocks: [
        { type: 'p', text: '回到 300 公尺的問題。只要把輸入輸出規格寫成程式讀得懂的 `model.json`，換算就不用靠人記得。服務收到請求後，先照規格檢查，再換算成模型要的數字：' },
        { type: 'example', id: 'ops05-e-spec' },
        { type: 'p', text: '前兩個請求的欄位順序不同，結果一樣，因為順序由規格決定。第三個說距離只有 3 公尺，多半是有人已經先除以 100 了，規格把它擋下來。後面三個分別是少了欄位、型別不對、名稱打錯。範圍 50–2000 公尺不是隨便訂的，是訓練資料涵蓋的範圍：超出去，模型還是會給數字，只是沒有人驗證過。' },
        { type: 'p', text: '同一份規格，訓練和服務都要用。如果訓練的程式除以 100、服務的程式自己又寫了一次，總有一天只會改到其中一邊。' },
        { type: 'p', text: '版本也寫在裡面。一個版本發布之後就不要再改，要改就發新版。版本號可以沿用 CICD06 的語意化版本，只是「介面」換成了輸入輸出規格。這一課採用這三條規則：' },
        { type: 'table', head: ['改了什麼', '升哪一級', '為什麼'], rows: [
          ['規格改了，舊的請求會失敗或意思變了：刪欄位、換單位、多一個必填的輸入', '主版本：1.4.2 → 2.0.0', '用的人一定要跟著改'],
          ['規格變多，舊的請求照樣能用：多一個選填的輸入、多一個輸出', '次版本：1.4.2 → 1.5.0', '想用新功能的人再改'],
          ['規格不變，只換了權重', '修訂：1.4.2 → 1.4.3', '不用改，但答案會有些不同'],
        ] },
        { type: 'p', text: '修訂不代表可以放心直接換上。重新訓練過的模型，答案就是會變，所以上線前仍然要重新評估，OPS06 和 OPS09 會談怎麼換、誰來核准。' },
        { type: 'p', text: '給人看的那一份叫模型卡（model card），回答的是程式問不出來的問題。機器人的模型卡至少要寫：' },
        { type: 'list', items: [
          '用途：估計取書要幾分鐘，顯示給讀者看。',
          '不適合的用途：拿來排定送藥之類不能遲到的工作，或用在別的圖書館。',
          '訓練資料：哪一館、哪段時間、幾趟，有沒有漏掉什麼，例如下雨天不送書的日子。',
          '評估結果：平均差幾分鐘，也要分開寫每一層樓差多少。平均好看，可能是 1 樓的趟次特別多。',
          '限制與聯絡人：已知在什麼情況下不準，出問題找誰。',
        ] },
        { type: 'callout', tone: 'tip', title: '寫得出「不適合」，才算寫完', text: '只寫優點的模型卡，對要用的人沒有幫助。先問自己：什麼情況下，我不希望別人用這個模型？把答案寫進去。' },
      ],
    },
    {
      id: 'ops05-start', title: '放進服務，啟動時先檢查',
      blocks: [
        { type: 'p', text: '產出物整理好了，要怎麼放到服務旁邊？有三種常見的做法，OPS04 用的是第二種：' },
        { type: 'table', head: ['做法', '好處', '代價', '適合'], rows: [
          ['寫進映像：`COPY model/ /models/`', '一個映像就是全部，拿到哪裡都一樣', '映像變得很大；換模型要重建映像', '小模型，或不能連網的環境'],
          ['掛載：`-v …/models:/models:ro`', '映像很小；換模型不用重建', '程式和模型可能配錯版本', '同一支服務常換模型'],
          ['啟動時從儲存空間下載', '機器上不用先放好', '啟動變慢；儲存空間連不上就起不來', '很多台機器、模型很大'],
        ] },
        { type: 'p', text: '不管用哪一種，服務都應該在說自己準備好之前檢查一遍：檔案都在嗎、校驗碼對嗎、套件版本對嗎，最後問一題已經知道答案的題目。這一題叫範例題，答案在發布時就寫進 `model.json`。' },
        { type: 'p', text: '下面的程式在一個暫存資料夾裡真的寫出產出物、算出校驗碼，再故意弄壞它四次。有兩件事要先說明：「裝了 numpy 2.5.5」是模擬值，程式沒有去看真正的環境；它也沒有建映像或啟動容器，那要在 OPS04 和 Docker 島做。為了縮短程式，權重只存了資料那一段。' },
        { type: 'example', id: 'ops05-e-start' },
        { type: 'p', text: '前三種故障很好理解：檔案不見、只下載了一半、套件版本不合。最後一種最值得看：有人把換算的比例改成 1，又重新算了校驗碼，所以檔案、校驗碼、版本全部通過。只有範例題發現，答案從 11 變成了 1,199。' },
        { type: 'p', text: '比對範例題時留了 0.0001 的誤差，因為不同的處理器和 GPU 算出來的最後幾位小數可能不一樣（DL08）。誤差也不能留太大，不然就什麼都檢查不到。' },
        { type: 'callout', tone: 'warning', title: '檢查沒過，就不要接請求', text: '常見的錯誤是把問題寫進日誌，然後照常啟動。沒過的時候，`/readyz` 就不能回 200（OPS02），流量才不會送過來。檔案壞掉或版本不合，重試幾次也不會變好，所以印出清楚的原因就結束，讓上一版繼續服務。' },
        { type: 'p', text: '這樣一來，一份模型產出物就能自己回答四個問題：我是誰（版本與模型卡）、怎麼用我（輸入輸出規格）、我完整嗎（校驗碼）、我現在答得對嗎（範例題）。' },
      ],
    },
  ],
  examples: [
    { id: 'ops05-e-units', title: '同樣的權重，三種餵法', description: '300 公尺、1 樓這一趟，分別用訓練時的單位、直接用公尺，以及把兩個輸入弄反。', code: { Python: code`# 機器人的 9 個數字，和 DL08 相同：W1 一欄是一個神經元
W1, b1 = [[1.0, 2.0], [1.0, -2.0]], [-1.0, 0.0]
W2, b2 = [2.0, 1.0], 1.0

def minutes(x):
    hidden = [max(0.0, x[0] * W1[0][j] + x[1] * W1[1][j] + b1[j]) for j in range(2)]
    return hidden[0] * W2[0] + hidden[1] * W2[1] + b2

metres, floor = 300, 1              # 這一趟：300 公尺遠，1 樓
print("as trained      ", minutes([metres / 100, floor]))
print("metres as given ", minutes([metres, floor]))
print("order swapped   ", minutes([floor, metres / 100]))` }, output: "as trained       11.0\nmetres as given  1199.0\norder swapped    7.0" },
    { id: 'ops05-e-pickle', title: '讀檔的時候，檔案決定要做什麼', description: '檔案指定還原時要呼叫 `print`。我們沒有呼叫它，它還是執行了。', code: { Python: code`import pickle

class ModelFile:
    """別人傳來的「模型檔」。__reduce__ 告訴 pickle：還原時請呼叫這個函式。"""
    def __reduce__(self):
        return print, ("  >>> a function chosen by the file is running",)

data = pickle.dumps(ModelFile())    # 對方做的事
print("loading ...")
model = pickle.loads(data)          # 我們只做了「讀檔」
print("loaded:", model)` }, output: "loading ...\n  >>> a function chosen by the file is running\nloaded: None" },
    { id: 'ops05-e-format', title: '自己寫一個 safetensors 檔，再讀回來', description: '寫出 8 個位元組的長度、JSON 標頭與 36 個位元組的資料，然後只讀標頭，最後只讀 W2。', code: { Python: code`import io
import json
import struct

robot = {                           # 名稱: (形狀, 一列接一列排好的數字)
    "W1": ([2, 2], [1.0, 2.0, 1.0, -2.0]),
    "b1": ([1, 2], [-1.0, 0.0]),
    "W2": ([2, 1], [2.0, 1.0]),
    "b2": ([1, 1], [1.0]),
}

def save(tensors, metadata):
    header, data = {"__metadata__": metadata}, b""
    for name, (shape, values) in tensors.items():
        begin = len(data)
        data += struct.pack(f"<{len(values)}f", *values)          # 每個數字 4 個位元組
        header[name] = {"dtype": "F32", "shape": shape, "data_offsets": [begin, len(data)]}
    text = json.dumps(header, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 8)                               # 標頭後面可以補空白
    return struct.pack("<Q", len(text)) + text + data

blob = save(robot, {"model": "robot-eta", "version": "1.0.0"})

f = io.BytesIO(blob)                # 當成一個檔案來讀
first = f.read(8)
size = struct.unpack("<Q", first)[0]
header = json.loads(f.read(size))
print(len(blob), "bytes = 8 +", size, "+", len(blob) - 8 - size)
print("first 8 bytes:", first.hex(" "))
print("metadata:", header.pop("__metadata__"))
for name, info in header.items():
    print(name, info["dtype"], info["shape"], info["data_offsets"])

begin, end = header["W2"]["data_offsets"]
f.seek(8 + size + begin)            # 直接跳到 W2，其他權重不用讀
print("W2 only:", struct.unpack("<2f", f.read(end - begin)))` }, output: "332 bytes = 8 + 288 + 36\nfirst 8 bytes: 20 01 00 00 00 00 00 00\nmetadata: {'model': 'robot-eta', 'version': '1.0.0'}\nW1 F32 [2, 2] [0, 16]\nb1 F32 [1, 2] [16, 24]\nW2 F32 [2, 1] [24, 32]\nb2 F32 [1, 1] [32, 36]\nW2 only: (2.0, 1.0)" },
    { id: 'ops05-e-checksum', title: '錯一個位元，答案就從 11 變成 8', description: '把權重複製一份並弄錯一個位元，比較大小、答案與 SHA-256。', code: { Python: code`import hashlib
import io
import struct

def sha256(f, chunk=1 << 20):       # 一次讀 1 MiB，再大的檔案也不會塞滿記憶體
    digest = hashlib.sha256()
    while block := f.read(chunk):
        digest.update(block)
    return digest.hexdigest()

def minutes(data, x):
    w = struct.unpack("<9f", data)                                # W1 四個、b1 兩個、W2 兩個、b2 一個
    hidden = [max(0.0, x[0] * w[j] + x[1] * w[2 + j] + w[4 + j]) for j in range(2)]
    return hidden[0] * w[6] + hidden[1] * w[7] + w[8]

sent = struct.pack("<9f", 1, 2, 1, -2, -1, 0, 2, 1, 1)            # 只看數字那一段
received = bytearray(sent)
received[2] ^= 0b10000000           # 傳輸途中，第 3 個位元組錯了 1 個位元

for name, data in [("sent", sent), ("received", bytes(received))]:
    print(f"{name:<9}{len(data)} bytes  first weight {struct.unpack('<f', data[:4])[0]}"
          f"  answer {minutes(data, [3, 1])}  sha256 {sha256(io.BytesIO(data))[:12]}")` }, output: "sent     36 bytes  first weight 1.0  answer 11.0  sha256 a366e6071c17\nreceived 36 bytes  first weight 0.5  answer 8.0  sha256 434b1d0f048f" },
    { id: 'ops05-e-spec', title: '照規格檢查並換算輸入', description: '`model.json` 記著每個輸入的單位、範圍與換算比例；六個請求裡，兩個通過、四個被擋下。', code: { Python: code`import json

card = json.loads("""{
  "name": "robot-eta", "version": "1.0.0",
  "inputs": [
    {"name": "distance", "unit": "m", "min": 50, "max": 2000, "scale": 0.01},
    {"name": "floor", "unit": "floor", "min": 1, "max": 6, "scale": 1}
  ],
  "output": {"name": "minutes", "unit": "min"}
}""")

def prepare(request):
    """照規格檢查一個請求，再換算成模型看得懂的數字。"""
    names = [spec["name"] for spec in card["inputs"]]
    unknown = sorted(set(request) - set(names))
    if unknown:
        raise ValueError(f"unknown input {unknown[0]}")
    x = []
    for spec in card["inputs"]:     # 順序由規格決定，不由呼叫的人決定
        name = spec["name"]
        if name not in request:
            raise ValueError(f"{name} is missing")
        value = request[name]
        if type(value) not in (int, float):
            raise ValueError(f"{name} must be a number")
        if not spec["min"] <= value <= spec["max"]:
            raise ValueError(f"{name} = {value} {spec['unit']} is outside "
                             f"{spec['min']}-{spec['max']}")
        x.append(value * spec["scale"])
    return x

for request in [{"distance": 300, "floor": 1}, {"floor": 1, "distance": 300},
                {"distance": 3, "floor": 1},
                {"distance": 300}, {"distance": "300", "floor": 1}, {"dist": 300, "floor": 1}]:
    try:
        print(request, "->", prepare(request))
    except ValueError as problem:
        print(request, "-> refused:", problem)` }, output: "{'distance': 300, 'floor': 1} -> [3.0, 1]\n{'floor': 1, 'distance': 300} -> [3.0, 1]\n{'distance': 3, 'floor': 1} -> refused: distance = 3 m is outside 50-2000\n{'distance': 300} -> refused: floor is missing\n{'distance': '300', 'floor': 1} -> refused: distance must be a number\n{'dist': 300, 'floor': 1} -> refused: unknown input dist" },
    { id: 'ops05-e-start', title: '啟動檢查：正常一次，弄壞四次', description: '依序檢查檔案、校驗碼、套件版本與範例題。裝好的套件版本是模擬值。', code: { Python: code`import hashlib
import json
import struct
import tempfile
from pathlib import Path

INSTALLED = {"numpy": "2.5.5"}      # 模擬值：假裝這是映像裡裝好的套件

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def seal(folder):                   # 發布的人做：記下每個檔案的校驗碼
    files = sorted(p for p in folder.iterdir() if p.name != "manifest.json")
    (folder / "manifest.json").write_text(json.dumps({p.name: digest(p) for p in files}))

def build(folder):
    (folder / "weights.bin").write_bytes(struct.pack("<9f", 1, 2, 1, -2, -1, 0, 2, 1, 1))
    (folder / "requirements.txt").write_text("numpy==2.5.5\n")
    (folder / "model.json").write_text(json.dumps(
        {"version": "1.0.0", "scale": [0.01, 1], "sample": {"input": [300, 1], "output": 11.0}}))
    seal(folder)

def predict(folder, request):
    w = struct.unpack("<9f", (folder / "weights.bin").read_bytes())
    scale = json.loads((folder / "model.json").read_text())["scale"]
    x = [v * s for v, s in zip(request, scale)]
    hidden = [max(0.0, x[0] * w[j] + x[1] * w[2 + j] + w[4 + j]) for j in range(2)]
    return hidden[0] * w[6] + hidden[1] * w[7] + w[8]

def start(folder):                  # 服務啟動時做：全部通過才說 ready
    for name, expected in json.loads((folder / "manifest.json").read_text()).items():
        if not (folder / name).exists():
            return f"refused: {name} is missing"
        if digest(folder / name) != expected:
            return f"refused: {name} does not match its checksum"
    for line in (folder / "requirements.txt").read_text().split():
        package, _, version = line.partition("==")
        if INSTALLED.get(package) != version:
            return f"refused: needs {line}, found {INSTALLED.get(package)}"
    card = json.loads((folder / "model.json").read_text())
    answer = predict(folder, card["sample"]["input"])
    if abs(answer - card["sample"]["output"]) > 1e-4:
        return f"refused: the sample gives {answer}, not {card['sample']['output']}"
    return f"ready: version {card['version']}"

def lose_file(folder): (folder / "weights.bin").unlink()
def cut_short(folder):
    path = folder / "weights.bin"
    path.write_bytes(path.read_bytes()[:20])
def newer_numpy(folder): (folder / "requirements.txt").write_text("numpy==2.6.0\n"); seal(folder)
def wrong_scale(folder):            # 有人改了前處理，也重新算了校驗碼
    card = json.loads((folder / "model.json").read_text())
    (folder / "model.json").write_text(json.dumps({**card, "scale": [1, 1]})); seal(folder)

for change in [None, lose_file, cut_short, newer_numpy, wrong_scale]:
    with tempfile.TemporaryDirectory() as name:
        folder = Path(name)
        build(folder)
        if change:
            change(folder)
        print(f"{change.__name__ if change else 'as published':<13}", start(folder))` }, output: "as published  ready: version 1.0.0\nlose_file     refused: weights.bin is missing\ncut_short     refused: weights.bin does not match its checksum\nnewer_numpy   refused: needs numpy==2.6.0, found 2.5.5\nwrong_scale   refused: the sample gives 1199.0, not 11.0" },
  ],
  exercises: [
    {
      id: 'ops05-x-header', title: '檢查 safetensors 的標頭',
      statement: '讀入資料區的大小和標頭的 JSON，檢查每個 tensor 的資料位置。先略過 `__metadata__`，再把 tensor 依資料的位置（`data_offsets`）由前到後排好（開頭相同時，結尾小的在前面），一個一個檢查，遇到第一個問題就印出來並停止。全部沒問題，才列出每個 tensor。',
      inputFormat: '第一行是資料區的位元組數。第二行是標頭的 JSON。標頭如果是 JSON 物件，裡面每個 tensor 一定有 `dtype`、`shape` 與 `data_offsets`。',
      outputFormat: '沒有問題時，每個 tensor 一行 `名稱 dtype 數字個數`，最後一行 `total 個數 numbers, 大小 bytes`。有問題時只印一行。標頭不是合法的 JSON，或不是物件：`bad header`。每個 tensor 依序檢查：不認得的 dtype 是 `名稱: unknown dtype X`；大小和形狀不合是 `名稱: needs A bytes, has B`；沒有緊接著上一個是 `名稱: starts at A, expected B`。最後，資料結束的位置和第一行不同，就印 `tensors end at A, data has B`。',
      constraints: ['每個數字的位元組數：F64、I64 是 8；F32、I32 是 4；F16、BF16 是 2；I8、U8、BOOL 是 1', '形狀 `[]` 是一個數字；形狀裡有 0，就沒有數字', '只用標準函式庫'],
      samples: [
        { kind: 'normal', input: "36\n{\"__metadata__\":{\"version\":\"1.0.0\"},\"W1\":{\"dtype\":\"F32\",\"shape\":[2,2],\"data_offsets\":[0,16]},\"b1\":{\"dtype\":\"F32\",\"shape\":[1,2],\"data_offsets\":[16,24]},\"W2\":{\"dtype\":\"F32\",\"shape\":[2,1],\"data_offsets\":[24,32]},\"b2\":{\"dtype\":\"F32\",\"shape\":[1,1],\"data_offsets\":[32,36]}}\n", output: "W1 F32 4\nb1 F32 2\nW2 F32 2\nb2 F32 1\ntotal 9 numbers, 36 bytes", note: "課文裡的機器人：9 個數字，36 個位元組" },
        { kind: 'error', input: "40\n{\"W\":{\"dtype\":\"F32\",\"shape\":[2,2],\"data_offsets\":[0,16]},\"b\":{\"dtype\":\"F32\",\"shape\":[2],\"data_offsets\":[20,28]}}\n", output: "b: starts at 20, expected 16", note: "b 應該從 16 開始，中間多了 4 個沒人認領的位元組" },
      ],
      tests: [
        { kind: 'normal', input: "26\n{\"half\":{\"dtype\":\"F16\",\"shape\":[3,3],\"data_offsets\":[8,26]},\"steps\":{\"dtype\":\"I64\",\"shape\":[],\"data_offsets\":[0,8]}}\n", output: "steps I64 1\nhalf F16 9\ntotal 10 numbers, 26 bytes", note: "寫在標頭的順序不等於資料的順序；形狀 [] 是一個數字" },
        { kind: 'edge', input: "8\n{\"empty\":{\"dtype\":\"F32\",\"shape\":[0,5],\"data_offsets\":[0,0]},\"w\":{\"dtype\":\"F32\",\"shape\":[2],\"data_offsets\":[0,8]}}\n", output: "empty F32 0\nw F32 2\ntotal 2 numbers, 8 bytes", note: "有一邊是 0 的形狀：沒有數字，也不占位元組" },
        { kind: 'edge', input: "0\n{\"__metadata__\":{\"note\":\"nothing yet\"}}\n", output: "total 0 numbers, 0 bytes", note: "只有說明、沒有任何權重" },
        { kind: 'error', input: "16\n{\"w\":{\"dtype\":\"F32\",\"shape\":[2,2],\"data_offsets\":[0,8]}}\n", output: "w: needs 16 bytes, has 8", note: "四個 F32 要 16 個位元組，標頭只給 8 個：可能其實存成了 F16" },
        { kind: 'error', input: "12\n{\"a\":{\"dtype\":\"F32\",\"shape\":[2],\"data_offsets\":[0,8]},\"b\":{\"dtype\":\"F32\",\"shape\":[2],\"data_offsets\":[4,12]}}\n", output: "b: starts at 4, expected 8", note: "b 和 a 重疊" },
        { kind: 'error', input: "20\n{\"w\":{\"dtype\":\"F32\",\"shape\":[4],\"data_offsets\":[0,16]}}\n", output: "tensors end at 16, data has 20", note: "檔案尾端多了 4 個位元組" },
        { kind: 'error', input: "4\n{\"w\":{\"dtype\":\"F31\",\"shape\":[1],\"data_offsets\":[0,4]}}\n", output: "w: unknown dtype F31", note: "沒有這種格式" },
        { kind: 'error', input: "4\n{\"w\": \n", output: "bad header", note: "標頭被截斷" },
        { kind: 'error', input: "4\n[\"w\"]\n", output: "bad header", note: "是 JSON，但不是一組名稱對應的資料" },
      ],
      hints: [
        '數字個數是形狀裡所有數字的乘積，用 `math.prod`。`prod([])` 是 1，剛好就是形狀 `[]` 的意思。',
        '用一個變數記住「下一個應該從哪裡開始」，一開始是 0，每通過一個就改成它的結尾。空隙和重疊都會讓起點對不上。',
        '常見錯誤（測資會抓到）：照標頭的順序檢查，而不是照資料的位置；忘了檢查最後一個 tensor 後面還有沒有多出來的資料。',
      ],
      solution: { Python: code`import json
import sys
from math import prod

SIZES = {"F64": 8, "I64": 8, "F32": 4, "I32": 4, "F16": 2, "BF16": 2, "I8": 1, "U8": 1, "BOOL": 1}

def check(data_bytes, text):
    try:
        header = json.loads(text)
    except ValueError:
        return ["bad header"]
    if not isinstance(header, dict):
        return ["bad header"]
    header.pop("__metadata__", None)
    tensors = sorted(header.items(), key=lambda item: item[1]["data_offsets"])
    lines, at, numbers = [], 0, 0
    for name, info in tensors:
        begin, end = info["data_offsets"]
        if info["dtype"] not in SIZES:
            return [f"{name}: unknown dtype {info['dtype']}"]
        count = prod(info["shape"])          # 空的形狀 [] 是一個數字：prod([]) 是 1
        needed = count * SIZES[info["dtype"]]
        if end - begin != needed:
            return [f"{name}: needs {needed} bytes, has {end - begin}"]
        if begin != at:                      # 要緊接著上一個，不能有空隙，也不能重疊
            return [f"{name}: starts at {begin}, expected {at}"]
        at, numbers = end, numbers + count
        lines.append(f"{name} {info['dtype']} {count}")
    if at != data_bytes:
        return [f"tensors end at {at}, data has {data_bytes}"]
    return lines + [f"total {numbers} numbers, {at} bytes"]

lines = sys.stdin.read().split("\n")
print("\n".join(check(int(lines[0]), lines[1])))` },
      judge: 'none',
    },
    {
      id: 'ops05-x-verify', title: '照清單驗收一份產出物',
      statement: '產出物附了一份清單，寫著每個檔案的 SHA-256。讀入清單和實際收到的檔案，逐一比對。清單上有、實際沒有的是 `MISSING`；實際有、清單上沒有的是 `EXTRA`；兩邊都有但內容不同的是 `CHANGED`；相同的是 `OK`。',
      inputFormat: '第一行是清單的檔案數 M，接著 M 行 `校驗碼 檔名`。再一行是收到的檔案數 K，接著 K 行 `檔名 內容`。檔名沒有空白；第一個空白之後到行尾都是內容，可能有空白，也可能是空的。',
      outputFormat: '每個檔案一行 `狀態 檔名`，依檔名排序（Python 的 `sorted`）。最後一行：全部是 `OK` 就印 `ready`，否則印 `refused: 有問題的檔案數`。',
      constraints: ['0 ≤ M、K ≤ 100', '內容以 UTF-8 編碼後計算 SHA-256', '校驗碼的英文字母可能是大寫或小寫'],
      samples: [
        { kind: 'normal', input: "3\n2afa0f3c420ac37f226ceed715865e390c67593793f413018af33d8a79f56b9f model.json\n8ac7cb7e51bc457fb12a71a87e0d702be498347c4523571d831445fd0748d3a7 requirements.txt\nfbe0b04944910dc83558e1ebb398370210874a9cea0bde122618e9d457df8dad weights.bin\n3\nmodel.json {\"version\":\"1.0.0\"}\nrequirements.txt numpy==2.5.5\nweights.bin 1 2 1 -2 -1 0 2 1 1\n", output: "OK model.json\nOK requirements.txt\nOK weights.bin\nready", note: "三個檔案都沒變" },
        { kind: 'error', input: "3\n2afa0f3c420ac37f226ceed715865e390c67593793f413018af33d8a79f56b9f model.json\n8ac7cb7e51bc457fb12a71a87e0d702be498347c4523571d831445fd0748d3a7 requirements.txt\nfbe0b04944910dc83558e1ebb398370210874a9cea0bde122618e9d457df8dad weights.bin\n3\nmodel.json {\"version\":\"1.0.0\"}\nweights.bin 0.5 2 1 -2 -1 0 2 1 1\nnotes.txt remember to retrain\n", output: "OK model.json\nEXTRA notes.txt\nMISSING requirements.txt\nCHANGED weights.bin\nrefused: 3", note: "權重變了、少了 requirements.txt、多了一個沒列在清單上的檔案" },
      ],
      tests: [
        { kind: 'normal', input: "2\n3fc4ccfe745870e2c0d99f71f30ff0656c8dedd41cc1d7d3d376b0dbe685e2f3 b.txt\n7692c3ad3540bb803c020b3aee66cd8887123234ea0c6e7143c0add73ff431ed a.txt\n2\nb.txt two\na.txt one\n", output: "OK a.txt\nOK b.txt\nready", note: "輸出依檔名排序，不依清單的順序" },
        { kind: 'edge', input: "2\n3feeba04d8ed425653aea3397533defc42428a6dadd73f7f516fdf2bdf9d517d readme.txt\ne3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 empty.txt\n2\nreadme.txt 機器人  送書\nempty.txt\n", output: "OK empty.txt\nOK readme.txt\nready", note: "內容有中文和連續兩個空白；空檔案也有校驗碼" },
        { kind: 'edge', input: "1\n7692C3AD3540BB803C020B3AEE66CD8887123234EA0C6E7143C0ADD73FF431ED a.txt\n1\na.txt one\n", output: "OK a.txt\nready", note: "校驗碼的英文字母大小寫都算對" },
        { kind: 'edge', input: "0\n0\n", output: "ready", note: "空的清單、沒有檔案：沒有問題可以回報" },
        { kind: 'error', input: "1\n7692c3ad3540bb803c020b3aee66cd8887123234ea0c6e7143c0add73ff431ed a.txt\n1\na.txt one \n", output: "CHANGED a.txt\nrefused: 1", note: "只多了結尾的一個空白，也是不同的內容" },
        { kind: 'error', input: "1\n7692c3ad3540bb803c020b3aee66cd8887123234ea0c6e7143c0add73ff431ed a.txt\n0\n", output: "MISSING a.txt\nrefused: 1", note: "檔案全都不見了" },
        { kind: 'error', input: "0\n1\na.txt one\n", output: "EXTRA a.txt\nrefused: 1", note: "清單是空的，卻有檔案" },
      ],
      hints: [
        '一個檔案的校驗碼是 `hashlib.sha256(content.encode()).hexdigest()`，得到的是小寫。',
        '兩邊的檔名合在一起再排序：`sorted(listed.keys() | found.keys())`。',
        '切開檔名和內容只切第一個空白：`line.partition(" ")`。用 `split()` 會把內容裡連續的空白弄丟。',
        '常見錯誤（測資會抓到）：對每一行呼叫 `strip()`，把內容結尾的空白也刪掉了；只檢查清單上的檔案，沒發現多出來的。',
      ],
      solution: { Python: code`import hashlib
import sys

lines = sys.stdin.read().split("\n")
count = int(lines[0])
listed = {}
for line in lines[1:1 + count]:
    digest, name = line.split(" ", 1)
    listed[name] = digest

total = int(lines[1 + count])
found = {}
for line in lines[2 + count:2 + count + total]:
    name, _, content = line.partition(" ")          # 內容可以有空白，也可以是空的
    found[name] = hashlib.sha256(content.encode()).hexdigest()

problems = 0
for name in sorted(listed.keys() | found.keys()):
    if name not in found:
        state = "MISSING"
    elif name not in listed:
        state = "EXTRA"
    else:
        state = "OK" if found[name] == listed[name].lower() else "CHANGED"
    problems += state != "OK"
    print(state, name)
print("ready" if problems == 0 else f"refused: {problems}")` },
      judge: 'none',
    },
    {
      id: 'ops05-x-version', title: '這次該升哪一級版本？',
      statement: '比較新舊兩份模型說明，照課文的三條規則決定新的版本號，並印出理由。會弄壞舊請求的改變：刪掉輸入或輸出、換單位、新增必填的輸入、選填改成必填。不會弄壞的改變：新增選填的輸入、新增輸出、必填改成選填。只有權重不同就升修訂；完全相同，版本就不變。升主版本時，次版本與修訂歸零；升次版本時，修訂歸零。',
      inputFormat: '兩行，各是一個 JSON 物件。第一行是舊的，有 `version`、`inputs`、`outputs`、`weights`；第二行是新的，沒有 `version`。每個輸入有 `unit` 與 `required`，每個輸出有 `unit`，`weights` 是權重的校驗碼。',
      outputFormat: '第一行是新的版本號。接著每個理由一行，先輸入、後輸出，各依名稱排序：`inputs 名稱 added`、`inputs 名稱 removed`、`inputs 名稱 unit 舊 -> 新`、`inputs 名稱 now required`、`inputs 名稱 now optional`，輸出則以 `outputs` 開頭。有會弄壞舊請求的改變時，只印這一類的理由。只有權重不同或完全相同時，沒有理由。',
      constraints: ['版本號是三個非負整數，以 `.` 分開', '同一個輸入的單位和必填都變了，只印單位那一行'],
      errorPolicy: '輸入保證是兩個 JSON 物件，欄位都齊全，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "{\"version\":\"1.4.2\",\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n{\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"b2\"}\n", output: "1.4.3", note: "只是重新訓練：規格沒變，只升修訂" },
        { kind: 'edge', input: "{\"version\":\"1.4.2\",\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n{\"inputs\":{\"distance\":{\"unit\":\"km\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"b2\"}\n", output: "2.0.0\ninputs distance unit m -> km", note: "名稱沒變，只有單位變了：舊的呼叫端不會收到錯誤，只會得到錯的答案" },
      ],
      tests: [
        { kind: 'normal', input: "{\"version\":\"1.4.2\",\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n{\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true},\"rush_hour\":{\"unit\":\"bool\",\"required\":false}},\"outputs\":{\"minutes\":{\"unit\":\"min\"},\"late_chance\":{\"unit\":\"percent\"}},\"weights\":\"b2\"}\n", output: "1.5.0\ninputs rush_hour added\noutputs late_chance added", note: "多了可填可不填的輸入，也多了一個輸出：舊的呼叫端照樣能用" },
        { kind: 'normal', input: "{\"version\":\"0.9.9\",\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n{\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true},\"battery\":{\"unit\":\"percent\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"b2\"}\n", output: "1.0.0\ninputs battery added", note: "新的輸入一定要填：舊的請求全都會被拒絕" },
        { kind: 'edge', input: "{\"version\":\"2.0.0\",\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n{\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n", output: "2.0.0", note: "什麼都沒變：版本也不變" },
        { kind: 'edge', input: "{\"version\":\"1.9.9\",\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n{\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"b2\"}\n", output: "1.9.10", note: "9 的下一個是 10，不會進位到次版本" },
        { kind: 'edge', input: "{\"version\":\"1.2.3\",\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n{\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":false}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n", output: "1.3.0\ninputs floor now optional", note: "必填變成選填，舊的請求仍然有效；權重沒變也要升次版本" },
        { kind: 'edge', input: "{\"version\":\"1.2.3\",\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"floor\":{\"unit\":\"floor\",\"required\":true},\"rush_hour\":{\"unit\":\"bool\",\"required\":false}},\"outputs\":{\"minutes\":{\"unit\":\"min\"}},\"weights\":\"a1\"}\n{\"inputs\":{\"distance\":{\"unit\":\"m\",\"required\":true},\"rush_hour\":{\"unit\":\"bool\",\"required\":true},\"lift\":{\"unit\":\"bool\",\"required\":false}},\"outputs\":{\"minutes\":{\"unit\":\"s\"}},\"weights\":\"b2\"}\n", output: "2.0.0\ninputs floor removed\ninputs rush_hour now required\noutputs minutes unit min -> s", note: "有破壞性的改變時，只列出破壞性的理由，新增的選填輸入不列" },
      ],
      hints: [
        '準備兩個清單，一個放會弄壞舊請求的改變，一個放不會的。第一個清單有東西就升主版本。',
        '版本號要先轉成整數再加 1：`1.9.9` 的下一個修訂是 `1.9.10`。',
        '常見錯誤（測資會抓到）：只比較名稱，沒有比較單位；把「必填變選填」當成會弄壞舊請求。',
      ],
      solution: { Python: code`import json
import sys

def compare(old, new):
    """回傳 (等級, 理由)：2 主版本、1 次版本、0 修訂。"""
    breaks, adds = [], []
    for side in ("inputs", "outputs"):
        before, after = old[side], new[side]
        for name in sorted(before.keys() | after.keys()):
            if name not in after:
                breaks.append(f"{side} {name} removed")
            elif name not in before:
                needed = side == "inputs" and after[name]["required"]
                (breaks if needed else adds).append(f"{side} {name} added")
            elif before[name]["unit"] != after[name]["unit"]:
                breaks.append(f"{side} {name} unit {before[name]['unit']} -> {after[name]['unit']}")
            elif side == "inputs" and before[name]["required"] != after[name]["required"]:
                if after[name]["required"]:
                    breaks.append(f"inputs {name} now required")
                else:
                    adds.append(f"inputs {name} now optional")
    return (2, breaks) if breaks else (1, adds) if adds else (0, [])

old, new = (json.loads(line) for line in sys.stdin.read().split("\n")[:2])
major, minor, patch = map(int, old["version"].split("."))
level, reasons = compare(old, new)
if level == 2:
    version = f"{major + 1}.0.0"
elif level == 1:
    version = f"{major}.{minor + 1}.0"
elif old["weights"] != new["weights"]:
    version = f"{major}.{minor}.{patch + 1}"
else:
    version = old["version"]
print(version)
for reason in reasons:
    print(reason)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ops05-q-parts', prompt: '服務的答案全都大了很多倍，程式沒有報錯，權重檔的校驗碼也正確。最可能少了什麼？',
      options: ['更多的訓練資料', '輸入的單位與換算方式', 'safetensors 格式的標頭', '權重檔的備份'],
      answer: 1, explanation: '校驗碼正確，表示權重和發布時一樣，所以檔案沒有壞。模型只收到數字，不知道單位；距離該除以 100 卻直接餵進去，就會得到大很多倍又不報錯的答案。訓練資料不足會讓答案不準，但不會整批放大；標頭有問題時根本讀不進來；備份和答案無關。',
    },
    {
      id: 'ops05-q-pickle', prompt: '為什麼不該用 `pickle` 讀取來路不明的模型檔？',
      options: ['pickle 的檔案比較大，會塞滿硬碟', 'pickle 存不了小數，權重會失真', '讀檔的過程就可能執行檔案指定的函式', 'pickle 只有舊版的 Python 能讀'],
      answer: 2, explanation: '還原物件時，pickle 會照檔案的指示呼叫函式，所以還沒開始用模型，程式就已經執行了。檔案大小不是重點；pickle 存得了小數；新版的 Python 也能讀。safetensors 的檔案裡沒有放程式的地方，所以沒有這個問題。',
    },
    {
      id: 'ops05-q-offset', prompt: '一個 safetensors 檔的標頭長 200 個位元組，tensor `b` 的 `data_offsets` 是 `[16, 24]`。`b` 在整個檔案的哪裡？',
      options: ['第 224 到 232 個位元組', '第 16 到 24 個位元組', '第 216 到 224 個位元組', '第 208 到 216 個位元組'],
      answer: 0, explanation: '`data_offsets` 從資料區的開頭算起。資料區前面有 8 個位元組的長度和 200 個位元組的標頭，所以要加 208：16 + 208 = 224，24 + 208 = 232。只加 200 是忘了最前面的 8 個位元組；直接用 16 會讀到標頭裡；208 到 216 是資料區最前面的 8 個位元組，不是 `b`。',
    },
    {
      id: 'ops05-q-safe', prompt: '一個檔案是合格的 safetensors 檔。只憑這一點，可以確定什麼？',
      options: ['權重和發布的人手上的一模一樣', '模型的答案經過評估', '裡面沒有 NaN', '照格式讀取它，不會執行檔案裡的程式'],
      answer: 3, explanation: '格式只保證檔案裡是名稱、形狀和數字，沒有會執行的程式。有沒有和原本一樣，要比對校驗碼；答案好不好，要評估；格式也不檢查數字，裡面可以有 NaN。',
    },
    {
      id: 'ops05-q-tamper', prompt: '有人入侵下載網站，換掉權重檔，也把同一頁上的 SHA-256 換成新檔案的。使用者照著比對，會發生什麼事？',
      options: ['比對失敗，因為 SHA-256 會認出不是原作者', '比對通過，因為檔案和清單是一起換掉的', '比對失敗，因為每個檔案只能有一個校驗碼', '比對通過，但檔案會自動還原成原本的'],
      answer: 1, explanation: '校驗碼只說明檔案和清單相符，不知道清單是誰寫的。兩個一起換掉，比對就會通過。要防這種情況，清單要從另一個可信的地方取得，或用數位簽章證明是誰發布的。校驗碼只能檢查，不能把檔案還原。',
    },
    {
      id: 'ops05-q-semver', prompt: '機器人模型 1.4.2 的輸入 `distance` 從公尺改成公里，名稱和其他部分都不變。照這一課的規則，新版本是哪一個？',
      options: ['1.4.3，因為欄位名稱沒有變', '1.5.0，因為這是一項改進', '2.0.0，因為舊的請求意思變了', '1.4.2，重新發布同一版就好'],
      answer: 2, explanation: '舊的呼叫端會繼續送公尺，服務卻當成公里，得到錯的答案，所以是會弄壞舊請求的改變，要升主版本。名稱沒變反而更危險，因為不會有錯誤訊息。已經發布的版本不該再改內容，否則同一個 1.4.2 會有兩種意思。',
    },
    {
      id: 'ops05-q-golden', prompt: '有人改錯了 `model.json` 的換算比例，又重新產生了校驗碼清單。哪一項啟動檢查會發現？',
      options: ['檔案都在嗎', '校驗碼對嗎', '套件版本對嗎', '範例題的答案對嗎'],
      answer: 3, explanation: '檔案都在，清單也是照改過的檔案重新算的，所以前兩項都會通過；套件沒有變，第三項也會通過。只有真的問一題，才會發現答案和發布時寫下的不同。',
    },
    {
      id: 'ops05-q-fail', prompt: '服務啟動時發現權重檔的校驗碼不對。最好的做法是什麼？',
      options: ['說明原因後停止，不接請求', '記一筆警告，然後照常啟動', '照檔案重新算一個校驗碼寫回清單', '先接請求，答案太離譜時再停止'],
      answer: 0, explanation: '檔案已經不是發布的那一份，答案可能錯得很像真的，所以不能開始服務。印出原因後結束，讓上一版繼續服務，再重新取得檔案。只記警告等於沒有檢查；改清單去配合壞掉的檔案，會讓之後的檢查全部失去作用；像 8 分鐘這種錯，看起來一點也不離譜。',
    },
  ],
};
