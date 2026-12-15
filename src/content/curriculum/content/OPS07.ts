import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * OPS07 GPU 推論與批次處理 (python-code, standard library, no visualization; docs/curriculum/OPS5_ENGINES.md §2). Memory is
 * arithmetic on a made-up 7B and 70B model whose shapes are stated in the text; every time in milliseconds comes from a
 * stated rule (a step is 20 ms and 1 ms more for each chat), not from a GPU, and the text beside each such output says so.
 * The benchmark section then says how the same numbers are measured on real hardware. No inference server runs here.
 * tests/curriculum-code.test.ts runs every program and compares its output.
 */
export const OPS07: LessonContent = {
  lessonId: 'OPS07',
  motivation: '圖書館想讓讀者用聊天的方式問問題，挑了一個 70 億參數的開源模型，也借到一張 24 GB 的顯示卡。模型只占 14 GB，看起來綽綽有餘。開放第一天，三個人同時聊天還很順，第四個人的請求就因為記憶體不足失敗了。多出來的記憶體去了哪裡？要買更大的卡、把模型縮小，還是多放幾台？這一課先用算式估出一張卡能同時服務幾個人，再看批次怎麼讓同一張卡多做好幾倍的事，最後學會看測試數字來決定設定。',
  sections: [
    {
      id: 'ops07-memory', title: '記憶體花在哪裡：權重和 KV cache',
      blocks: [
        { type: 'p', text: '顯示卡（GPU）的記憶體主要放兩樣東西。第一樣是權重，大小是「參數個數 × 每個參數幾個位元組」。70 億個參數，每個用 16 位元（2 個位元組）存，就是 14 GB。不管有幾個人在用，都只要放一份。' },
        { type: 'p', text: '第二樣是 KV cache。模型一次寫一個 token，每寫一個，都要回頭看這個對話前面的所有 token。為了不要每次都重算，它把前面每個 token 在每一層算好的兩組數字（叫 key 和 value）留著。這份筆記每個對話各有一份，而且對話越長就越大。一個 token 要占多少，可以直接算。這是最常見的算法；有些模型只留最近的一段，或把筆記壓縮過，要照它的說明另外算：' },
        { type: 'table', head: ['乘上什麼', '課文的 7B 模型', '說明'], rows: [
          ['2', '2', 'key 和 value 各一份'],
          ['層數', '32', '每一層都有自己的筆記'],
          ['KV 的頭數 × 每個頭的大小', '32 × 128', '每一層分成好幾個「頭」，各自回頭看前文；設定檔裡查得到'],
          ['每個數字幾個位元組', '2', '16 位元'],
          ['一個 token', '524,288 個位元組', '大約 0.5 MB'],
        ] },
        { type: 'p', text: '一個對話最多 4,096 個 token 的話，就要 2.15 GB。下面的程式把整張卡的預算算完。7B 模型是虛構的，形狀和常見的開源模型相近：' },
        { type: 'example', id: 'ops07-e-budget' },
        { type: 'p', text: '24 GB 先留一成給計算過程和系統，剩 21.6 GB；扣掉 14 GB 的權重，只剩 7.6 GB，放得下 3 個完整的對話。第四個人就是這樣失敗的。第二行換成另一個模型，它的 KV 頭只有 8 個，同樣的空間放得下 14 個。很多新模型就是這樣設計的，讓好幾個頭共用一份筆記，叫做 grouped-query attention；這在設計模型時就決定了，部署時不能改。第三行再把權重量化成 4 位元，也就是每個權重只用 4 個位元記，變成 33 個。' },
        { type: 'p', text: '這是最保守的算法，假設每個對話都寫滿 4,096 個 token。實際上大多數對話比較短，有些推論伺服器（專門執行模型、接收請求的程式）會用到多少才占多少，所以常常能服務更多人。但是上限要照最壞的情況想過，不然人一多就會出錯。' },
        { type: 'callout', tone: 'note', title: 'GB 和 GiB', text: '這一課為了好算，1 GB 一律當作 10 億個位元組。實際的顯示卡容量通常是用 GiB 算的：標示 24 GB 的卡，大約有 258 億個位元組，比這裡算的多 7%。照同樣的算法，這樣的卡可能放得下第 4 個對話。不過系統和驅動程式也會先占掉一些，實際能用多少，以 `nvidia-smi` 顯示的為準。有些工具把 14 GB 的權重顯示成大約 13 GiB，也是同樣的原因。比較之前先看單位。' },
      ],
    },
    {
      id: 'ops07-batch', title: '批次：一次替很多人算一步',
      blocks: [
        { type: 'p', text: 'GPU 每寫一個 token，都要把權重從頭到尾讀一遍。替一個人讀一遍，和替八個人讀一遍，讀的量差不多，所以把很多人的「下一步」放在一起算，會划算得多。這就是批次（batch）。（混合專家模型，英文叫 mixture of experts，每一步只讀一部分的權重，要另外算，這一課不討論。）下面用一條簡單的規則來看：一步固定花 20 毫秒，批次裡的每個對話再各加 1 毫秒，所以只有一個人就是 21 毫秒。這兩個數字是模擬值，不是在真的 GPU 上量到的：' },
        { type: 'example', id: 'ops07-e-step' },
        { type: 'p', text: '表裡的時間和速度都是照這條規則算出來的模擬值。重點是兩欄往相反的方向走：批次從 1 變成 32，所有人加起來的速度（吞吐量）變成將近 13 倍，每個人自己看到的速度卻從每秒 47.6 個 token 掉到 19.2 個。批次大小就是在這兩邊之間選一個位置。' },
        { type: 'p', text: '接下來的問題是，每個人要寫的長度不一樣，什麼時候讓下一個人進來？靜態批次等整批都寫完，才收下一批；連續批次（continuous batching）每一步都看一次，有人寫完就讓下一個人補上。用同樣五個請求比一次，最多三個人一起算：' },
        { type: 'example', id: 'ops07-e-queue' },
        { type: 'p', text: '這些毫秒數也是同一條規則算出來的模擬值。靜態批次裡，第一批有人要寫 12 個 token，另外兩個人早就寫完了，位子卻空著等他，所以第四個人花了 366 毫秒。連續批次不留空位，平均從 210 毫秒降到 141 毫秒，全部做完也從 366 提早到 266。' },
        { type: 'p', text: '不過前兩個請求慢了一點（91 變 92、259 變 266），因為旁邊的位子一直有人，每一步都比較久。兩個人各慢幾毫秒，換來後面兩個人的時間少了一半以上。現在的推論伺服器，例如 vLLM，大多預設就用連續批次。' },
        { type: 'callout', tone: 'note', title: '人數上限要自己設', text: '推論伺服器通常有三個設定要一起看：最多同時幾個對話、每個對話最多幾個 token、可以用掉多少比例的記憶體。vLLM 的名稱分別是 `--max-num-seqs`、`--max-model-len`、`--gpu-memory-utilization`。超過人數上限的請求通常會先排隊，這比全部塞進來一起變慢或記憶體不足好。超過長度上限的請求會被拒絕還是截短，每一種伺服器、每一版可能不同，上線前要查文件並實際試一次。這一課沒有執行 vLLM。' },
      ],
    },
    {
      id: 'ops07-measure', title: '量測：同時幾個人，還在目標之內？',
      blocks: [
        { type: 'p', text: '記憶體算式說「放得下幾個人」，量測才說「幾個人時還夠快」。先把夠快說清楚，例如：第一個 token 在 500 毫秒內出現，之後平均每個 token 不超過 50 毫秒（每個請求各自算平均），而且 95% 的請求都要做到。這種說得出數字的約定，叫做服務目標。檢查的方法是把所有請求的時間由小到大排好，看第 95% 的那一個，叫做 p95：95% 的請求都在這個時間以內。同樣的方法看第 50% 的那一個，叫做 p50，也就是中位數。' },
        { type: 'p', text: '下面的程式用假時鐘模擬一次測試。固定幾個人同時使用，每個人一答完就馬上問下一題，人數從 1 慢慢加到 32：' },
        { type: 'example', id: 'ops07-e-bench' },
        { type: 'p', text: '這張表全部是模擬值：一步 20 毫秒，每個人再各加 1 毫秒，讀 1,000 個 token 的提示花 100 毫秒。真的硬體數字會不同，看表的方法一樣。照上面的目標，16 個人時第一個 token 的 p95 是 406 毫秒、平均每個 token 的 p95 是 45.9 毫秒，都達標；32 個人時是 68.9 毫秒，超過了。所以 16 人是這次測過、還在目標之內的最多人數，雖然 32 人時的總吞吐量更高。要留意，平均會蓋過短暫的停頓：在這個模擬裡，有人送來 3,000 個 token 的提示時，其他人的下一個 token 會多等 300 毫秒。有些推論伺服器會把長提示切成小段，穿插著讀，停頓會短一些，但一樣要量。' },
        { type: 'p', text: '再看第一列。只有一個人用，平均 78 毫秒，p50 是 51 毫秒，p95 卻是 321 毫秒。原因是十個提示裡有一個特別長，要 3,000 個 token。如果只看平均，會以為大家都很快，看不到那個等了六倍時間的人。' },
        { type: 'p', text: '在真的 GPU 上，照下面的順序量：' },
        { type: 'list', ordered: true, items: [
          '固定條件：同一個模型和精度（每個權重用幾個位元）、同一種顯示卡、同一版軟體，全部記下來。換了其中一項，數字就不能直接比。',
          '用接近實際使用的題目：提示有長有短，回答的長度也要像真的。只用很短的提示測，結果一定太好看。',
          '先暖機：剛啟動的前幾個請求特別慢，丟掉不算。',
          '從一個人開始，一級一級加上去，每一級跑夠久，至少要有幾百個請求，p95 才有意義。上面的模擬每一級只記了 165 個左右，因為它沒有真的機器那種偶然的快慢。',
          '分開記三種數字：第一個 token 的時間、之後每個 token 的時間、全部加起來每秒幾個 token。前兩種看 p50 和 p95，不要只看平均；第三種每一級只有一個數字。',
          '找出還在目標之內的最大人數，再往下留一點餘裕，當作上限。',
        ] },
        { type: 'callout', tone: 'warning', title: '只報吞吐量，會選錯設定', text: '上面模擬的「每秒 472 個 token」聽起來比「每秒 360 個」好，但那是 32 個人一起等出來的。報告吞吐量時，一定要同時寫出有幾個人、p95 是多少，不然別人沒辦法判斷這個數字能不能用。' },
      ],
    },
    {
      id: 'ops07-cards', title: '一張放不下，或一張不夠用',
      blocks: [
        { type: 'p', text: '換成 700 億參數的模型，16 位元的權重要 140 GB，一張 80 GB 的卡放不下。另一種情況是放得下，但人太多。這是兩個不同的問題，做法也不同，卻常常被混在一起：' },
        { type: 'table', head: ['做法', '怎麼做', '解決什麼', '代價'], rows: [
          ['張量平行（tensor parallelism）', '每一層的大矩陣切開，幾張卡各算一部分，每一步都要交換結果', '一張放不下的模型', '卡之間的通訊要時間；壞一張，整份就停了'],
          ['多副本（replicas）', '每張卡（或每組卡）都放一份完整的模型，由負載平衡器把請求分給各份', '人太多', '每一份都要放得下；只有一個人用的時候不會變快'],
        ] },
        { type: 'p', text: '加上量化，選擇就更多了。下面比較同一個 70B 模型（也是虛構的：80 層、8 個 KV 的頭）的六種放法。80 GB 的卡留一成，可用 72 GB；每一步至少要把權重讀一遍，所以「至少幾毫秒」是用每張卡分到的權重（權重 ÷ 合起來的張數）除以每秒 2,000 GB 的讀取速度；幾張卡合起來時，每一步再加 5 毫秒交換結果。2,000 GB 和 5 毫秒都是假設的數字：' },
        { type: 'example', id: 'ops07-e-cards' },
        { type: 'p', text: '因為讀取速度和交換結果的時間是假設的，「至少幾毫秒」那一欄也是模擬值；記憶體和對話數是用算式算出來的。逐列看：一張卡放不下 16 位元；兩張合起來放得下權重，卻只剩兩個對話的空間；四張合起來才夠用，有 110 個。後三列改用 4 位元，一張卡就能跑，而且要讀的權重少了，照這個算法，每個 token 的下限也比較低。實際會不會變快，要看量化方法和推論程式，得量過才知道。' },
        { type: 'p', text: '最後兩列同樣是四張卡。兩張一組，兩份，共 162 個對話，因為兩張卡合起來只放一份權重，空間用得比較省。四份各自獨立，則是 108 個。任何一張卡壞掉時，兩種都剩 81 個，而四張合成一份的做法會全部停掉。' },
        { type: 'p', text: '4 位元看起來樣樣都好，所以要記得表裡沒有的那一欄：答案的品質。量化是用比較少的位數記每個權重，多少會失真。失真多少和模型、量化方法、題目都有關，沒有公式可以算，只能用自己的題目重新評估一次。' },
        { type: 'p', text: '最後把整件事走一次。回到圖書館的例子，改用 KV 頭只有 8 個的那個 7B 模型，每台伺服器放一張卡。尖峰有 100 個人同時使用，服務目標和前面一樣（第一個 token 500 毫秒、之後平均每個 token 50 毫秒），答案的品質至少要 80 分。分數是用圖書館自己的題目評估出來的，滿分 100。四種設定的測試結果、品質與每張卡每小時的費用，都是假設的數字：' },
        { type: 'table', head: ['設定', '品質', '一台最多幾人', '台數（含一台備用）', '卡數 × 每小時費用'], rows: [
          ['16 位元，24 GB 的卡', '90', '12', '9 ＋ 1', '10 張 × 10 元 ＝ 100 元'],
          ['4 位元，24 GB 的卡', '84', '16', '7 ＋ 1', '8 張 × 10 元 ＝ 80 元'],
          ['2 位元，24 GB 的卡', '61', '—', '—', '品質不合格，不用再算'],
          ['16 位元，80 GB 的卡', '90', '32', '4 ＋ 1', '5 張 × 40 元 ＝ 200 元'],
        ] },
        { type: 'p', text: '選 4 位元加 24 GB 的卡。80 GB 的卡只要 5 張，張數最少，每小時卻要 200 元，因為大卡每張比較貴。規格不同的卡不能直接比張數，要換成總費用。如果圖書館要求 88 分，4 位元就不合格，要改選 16 位元加 24 GB 的卡。這裡的費用只用來比較這幾種設定；怎麼把費用降低，是後面「AI 成本最佳化」那一課的主題。' },
        { type: 'callout', tone: 'tip', title: '先算放不放得下，再談快不快', text: '選擇的順序：先用算式刪掉放不下的；再用自己的題目刪掉答得不夠好的；剩下的拿去量測，看一台能服務幾個人，一級都沒達標的也刪掉；最後用尖峰人數除以一台的上限，無條件進位，加一台備用，算出總費用再比較。' },
      ],
    },
  ],
  examples: [
    { id: 'ops07-e-budget', title: '24 GB 的卡，能同時聊幾個？', description: '先算權重，再算一個對話的 KV cache，剩下的空間除一除。', code: { Python: code`GB = 10**9                          # 為了好算，1 GB 當作 10 億個位元組

def weights_gb(params_billion, bits):
    return params_billion * 10**9 * bits / 8 / GB

def kv_gb(tokens, layers, kv_heads, head_size, bits=16):
    # 每個 token 在每一層都要留下一份 key 和一份 value，所以乘 2
    return tokens * 2 * layers * kv_heads * head_size * bits / 8 / GB

gpu, reserve = 24, 0.10             # 24 GB 的顯示卡，留一成給計算過程和系統
usable = gpu * (1 - reserve)
context = 4096                      # 每個對話最多 4,096 個 token
print(f"usable {usable:.1f} GB, one token needs {kv_gb(1, 32, 32, 128) * 1000:.3f} MB")

for label, bits, kv_heads in [("16-bit, 32 KV heads", 16, 32), ("16-bit,  8 KV heads", 16, 8),
                              (" 4-bit,  8 KV heads", 4, 8)]:
    weights, chat = weights_gb(7, bits), kv_gb(context, 32, kv_heads, 128)
    chats = int((usable - weights) // chat)
    print(f"{label}: weights {weights:4.1f} GB, one chat {chat:.2f} GB, {chats:2} chats at once")` }, output: "usable 21.6 GB, one token needs 0.524 MB\n16-bit, 32 KV heads: weights 14.0 GB, one chat 2.15 GB,  3 chats at once\n16-bit,  8 KV heads: weights 14.0 GB, one chat 0.54 GB, 14 chats at once\n 4-bit,  8 KV heads: weights  3.5 GB, one chat 0.54 GB, 33 chats at once" },
    { id: 'ops07-e-step', title: '批次越大：大家加起來更快，自己更慢', description: '照「20 毫秒加上每個對話 1 毫秒」的規則計算，不是量到的數字。', code: { Python: code`def step_ms(batch):                 # 模擬值：一步固定花 20 毫秒，每個對話再加 1 毫秒
    return 20 + batch

print("batch  one step  each user      all users")
for batch in [1, 2, 4, 8, 16, 32, 64]:
    ms = step_ms(batch)
    print(f"{batch:>5}  {ms:>5} ms  {1000 / ms:>4.1f} token/s  {batch * 1000 / ms:>6.1f} token/s")` }, output: "batch  one step  each user      all users\n    1     21 ms  47.6 token/s    47.6 token/s\n    2     22 ms  45.5 token/s    90.9 token/s\n    4     24 ms  41.7 token/s   166.7 token/s\n    8     28 ms  35.7 token/s   285.7 token/s\n   16     36 ms  27.8 token/s   444.4 token/s\n   32     52 ms  19.2 token/s   615.4 token/s\n   64     84 ms  11.9 token/s   761.9 token/s" },
    { id: 'ops07-e-queue', title: '靜態批次與連續批次', description: '同樣五個請求、最多三個一起算，只差在什麼時候讓下一個人進來。時間是模擬值。', code: { Python: code`# 五個請求：(到達的時間, 要生成幾個 token)。時間是模擬值：一步 20 毫秒，每個對話再加 1 毫秒。
requests = [(0, 4), (0, 12), (0, 3), (0, 5), (40, 2)]
LIMIT = 3                           # 最多三個對話一起算

def serve(continuous):
    now, waiting, running, done = 0, list(range(len(requests))), {}, {}
    while waiting or running:
        if continuous or not running:            # 靜態批次：整批做完才收下一批
            for i in [i for i in waiting if requests[i][0] <= now][:LIMIT - len(running)]:
                waiting.remove(i)
                running[i] = requests[i][1]
        if not running:
            now = min(requests[i][0] for i in waiting)
            continue
        now += 20 + len(running)                 # 一步：每個對話各多一個 token
        for i in list(running):
            running[i] -= 1
            if running[i] == 0:
                done[i] = now
                del running[i]
    return [done[i] - requests[i][0] for i in range(len(requests))], now

for name, continuous in [("static", False), ("continuous", True)]:
    waits, finished = serve(continuous)
    print(f"{name:<11}each request took {waits} ms, average {sum(waits) / len(waits):.0f},"
          f" all done at {finished}")` }, output: "static     each request took [91, 259, 69, 366, 263] ms, average 210, all done at 366\ncontinuous each request took [92, 266, 69, 182, 98] ms, average 141, all done at 266" },
    { id: 'ops07-e-bench', title: '人數從 1 加到 32 的模擬測試', description: '暖機之後才開始記錄，分開看第一個 token、每個 token 與總吞吐量。時間是模擬值。', code: { Python: code`PROMPTS = [200, 300, 400, 300, 3000, 200, 500, 300, 400, 200]     # 大多很短，十個裡有一個很長
ANSWERS = [80, 120, 60, 150, 100, 90, 200, 70, 110, 130, 100]

def run(users, requests=220, warm_up=55):
    """固定 users 個人同時使用，一個答完馬上問下一個。時間都是模擬值，單位是毫秒。"""
    now, sent, running, done = 0.0, 0, [], []
    waiting = [0.0] * users                          # 每個人送出問題的時間
    while len(done) < requests:
        for start in waiting:                        # 讀提示：1,000 個 token 花 100 毫秒，其他人要等
            now += PROMPTS[sent % len(PROMPTS)] * 0.1
            size = ANSWERS[sent % len(ANSWERS)]
            running.append({"start": start, "first": None, "size": size, "made": 0})
            sent += 1
        now += 20 + len(running)                     # 一步：每個人各多一個 token
        for r in running:
            r["first"] = r["first"] or now
            r["made"] += 1
            r["end"] = now
        finished = [r for r in running if r["made"] == r["size"]]
        running = [r for r in running if r["made"] < r["size"]]
        done += finished
        waiting = [now] * len(finished)
    kept = done[warm_up:]                            # 前面的暖機階段不算
    return kept, (kept[-1]["end"] - done[warm_up - 1]["end"]) / 1000

def percentile(values, p):                           # 由小到大排好，取第 p% 個
    return sorted(values)[-(-len(values) * p // 100) - 1]

print("users  token/s  first token: average   p50   p95   each token p95")
for users in [1, 2, 4, 8, 16, 32]:
    kept, seconds = run(users)
    first = [r["first"] - r["start"] for r in kept]
    each = [(r["end"] - r["first"]) / (r["size"] - 1) for r in kept]
    tokens = sum(r['size'] for r in kept) / seconds
    print(f"{users:>5}  {tokens:>7.0f}  {sum(first) / len(first):>20.0f}"
          f" {percentile(first, 50):>5.0f} {percentile(first, 95):>5.0f}"
          f" {percentile(each, 95):>13.1f} ms")` }, output: "users  token/s  first token: average   p50   p95   each token p95\n    1       46                    78    51   321          21.0 ms\n    2       87                    84    52   322          24.2 ms\n    4      153                    91    64   324          28.4 ms\n    8      248                   112    78   348          33.3 ms\n   16      360                   160   106   406          45.9 ms\n   32      472                   243   172   472          68.9 ms" },
    { id: 'ops07-e-cards', title: '70B 模型的六種放法', description: '量化、張量平行與多副本，各能服務幾個對話，壞一張卡之後剩幾個。毫秒數是模擬值。', code: { Python: code`import math

USABLE, BANDWIDTH = 72, 2000        # 一張 80 GB 的卡，留一成；假設記憶體每秒讀 2,000 GB
TALK = 5                            # 模擬值：卡和卡之間每一步要多花 5 毫秒交換結果
CHAT = 4096 * 2 * 80 * 8 * 128 * 2 / 10**9        # 一個對話的 KV cache，單位 GB

def plan(bits, joined, replicas):
    """joined 張卡合起來放一份模型，一共放 replicas 份。"""
    weights = 70 * bits / 8                        # 700 億個參數
    room = USABLE * joined - weights
    if room < CHAT:
        return f"does not fit: {weights:.0f} GB of weights, {USABLE * joined} GB usable"
    chats = math.floor(room / CHAT)
    step = weights / joined / BANDWIDTH * 1000 + (TALK if joined > 1 else 0)     # 每一步至少把權重讀一遍
    left = chats * (replicas - 1)
    return (f"{chats * replicas:>3} chats, at least {step:>4.1f} ms a token,"
            f" {left:>2} chats if one card fails")

for label, bits, joined, replicas in [
        ("16-bit, 1 card", 16, 1, 1), ("16-bit, 2 joined", 16, 2, 1), ("16-bit, 4 joined", 16, 4, 1),
        (" 4-bit, 1 card", 4, 1, 1), (" 4-bit, 2 x 2 joined", 4, 2, 2), (" 4-bit, 4 copies", 4, 1, 4)]:
    print(f"{label:<21}{plan(bits, joined, replicas)}")` }, output: "16-bit, 1 card       does not fit: 140 GB of weights, 72 GB usable\n16-bit, 2 joined       2 chats, at least 40.0 ms a token,  0 chats if one card fails\n16-bit, 4 joined     110 chats, at least 22.5 ms a token,  0 chats if one card fails\n 4-bit, 1 card        27 chats, at least 17.5 ms a token,  0 chats if one card fails\n 4-bit, 2 x 2 joined 162 chats, at least 13.8 ms a token, 81 chats if one card fails\n 4-bit, 4 copies     108 chats, at least 17.5 ms a token, 81 chats if one card fails" },
  ],
  exercises: [
    {
      id: 'ops07-x-budget', title: '算出一張卡的對話上限',
      statement: '讀入模型的形狀、顯示卡的大小和每個對話的長度，算出權重、一個 token 的 KV cache，以及最多能同時放幾個完整的對話。放得下權重、卻放不下一個完整的對話時，改印最長能有幾個 token。全部用整數的位元組計算，最後才換成 GB。',
      inputFormat: '一行九個整數，以空白分隔：參數個數（百萬）、權重的位元數、層數、KV 的頭數、每個頭的大小、KV 的位元數、顯示卡大小（GB）、保留的百分比、每個對話的 token 數。',
      outputFormat: '第一行 `weights X GB`，到小數第二位。第二行 `kv per token N bytes`。第三行依情況是 `chats K`、`no full chat fits, longest T tokens`，或 `weights do not fit`。',
      constraints: ['1 GB 是 1,000,000,000 個位元組', '可用的大小是顯示卡大小 ×（100 − 保留的百分比）÷ 100', '權重剛好等於可用的大小，算放得下'],
      errorPolicy: '輸入保證是九個正整數（保留的百分比可以是 0），不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "7000 16 32 32 128 16 24 10 4096\n", output: "weights 14.00 GB\nkv per token 524288 bytes\nchats 3", note: "課文裡的模型：14 GB 的權重，三個對話" },
        { kind: 'normal', input: "7000 4 32 8 128 16 24 10 4096\n", output: "weights 3.50 GB\nkv per token 131072 bytes\nchats 33", note: "權重改用 4 位元、KV 的頭減成 8 個" },
      ],
      tests: [
        { kind: 'normal', input: "70000 16 80 8 128 16 320 10 8192\n", output: "weights 140.00 GB\nkv per token 327680 bytes\nchats 55", note: "四張 80 GB 的卡合起來當一張算" },
        { kind: 'edge', input: "1000 16 10 10 100 16 4 50 5000\n", output: "weights 2.00 GB\nkv per token 40000 bytes\nno full chat fits, longest 0 tokens", note: "可用 2 GB，權重 2 GB：放得下權重，卻沒有任何空間留給對話" },
        { kind: 'edge', input: "1000 8 10 10 100 8 2 0 50000\n", output: "weights 1.00 GB\nkv per token 20000 bytes\nchats 1", note: "剛好放得下一個對話，一個位元組都不剩" },
        { kind: 'edge', input: "1000 8 10 10 100 8 2 0 50001\n", output: "weights 1.00 GB\nkv per token 20000 bytes\nno full chat fits, longest 50000 tokens", note: "多一個 token 就放不下：最長只能 50,000" },
        { kind: 'edge', input: "7000 16 32 32 128 8 24 10 4096\n", output: "weights 14.00 GB\nkv per token 262144 bytes\nchats 7", note: "KV 也量化成 8 位元，一個 token 的用量減半" },
        { kind: 'error', input: "70000 16 80 8 128 16 80 10 4096\n", output: "weights 140.00 GB\nkv per token 327680 bytes\nweights do not fit", note: "140 GB 的權重放不進 72 GB" },
      ],
      hints: [
        '一個 token 的位元組數是 2 × 層數 × 頭數 × 每個頭的大小 × 位元數 ÷ 8。',
        '對話數是「剩下的空間」整除「一個對話的大小」，用 `//`，不要四捨五入。',
        '常見錯誤（測資會抓到）：用小數計算，最長的 token 數可能少算一個；忘了先扣掉保留的部分。',
      ],
      solution: { Python: code`import sys

values = list(map(int, sys.stdin.read().split()))
params, bits, layers, kv_heads, head, kv_bits, gpu_gb, reserve, context = values

weights = params * 10**6 * bits // 8                      # 全部用整數的位元組算，不會有小數誤差
usable = gpu_gb * 10**9 * (100 - reserve) // 100
per_token = 2 * layers * kv_heads * head * kv_bits // 8
chats = (usable - weights) // (per_token * context)

print(f"weights {weights / 10**9:.2f} GB")
print(f"kv per token {per_token} bytes")
if weights > usable:
    print("weights do not fit")
elif chats == 0:
    longest = (usable - weights) // per_token
    print(f"no full chat fits, longest {longest} tokens")
else:
    print(f"chats {chats}")` },
      judge: 'none',
    },
    {
      id: 'ops07-x-batch', title: '連續批次的排程',
      statement: '模擬連續批次。每一步開始之前，先讓已經到的請求依序補進空位，再一起算一步：花的時間是固定的毫秒數，加上每個對話的毫秒數乘以目前的對話數，每個對話各多一個 token。寫完的請求在這一步結束時離開。沒有人在算、下一個請求也還沒到時，直接跳到它到達的時間。',
      inputFormat: '第一行三個整數：最多幾個一起算、一步固定的毫秒數、每個對話多花的毫秒數。接著每行一個請求：到達的毫秒、要寫幾個 token，依到達的時間排好。',
      outputFormat: '每個請求一行 `編號: done at 完成的時間, took 從到達到完成的毫秒數`，編號從 1 開始。最後一行 `S steps, X tokens a step`，S 是總步數，X 是平均一步寫出幾個 token，到小數第二位。',
      constraints: ['至少一個請求，每個至少寫 1 個 token', '在一步途中到達的請求，要等下一步才能開始；剛好在一步結束時到達的，可以馬上加入'],
      errorPolicy: '輸入保證照格式給，到達的時間由早到晚，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "3 20 1\n0 4\n0 12\n0 3\n0 5\n40 2\n", output: "1: done at 92, took 92\n2: done at 266, took 266\n3: done at 69, took 69\n4: done at 182, took 182\n5: done at 138, took 98\n12 steps, 2.17 tokens a step", note: "課文裡的五個請求，連續批次" },
        { kind: 'edge', input: "1 20 1\n0 2\n0 2\n", output: "1: done at 42, took 42\n2: done at 84, took 84\n4 steps, 1.00 tokens a step", note: "一次只算一個，就是排隊" },
      ],
      tests: [
        { kind: 'normal', input: "2 10 5\n0 3\n5 1\n5 1\n100 2\n", output: "1: done at 55, took 55\n2: done at 35, took 30\n3: done at 55, took 50\n4: done at 130, took 30\n5 steps, 1.40 tokens a step", note: "第二個人在第一步途中才來，要等到下一步；最後一個人來的時候沒有人在用" },
        { kind: 'edge', input: "8 30 0\n0 1\n", output: "1: done at 30, took 30\n1 steps, 1.00 tokens a step", note: "只有一個請求、一個 token" },
        { kind: 'edge', input: "4 20 2\n0 2\n22 3\n46 1\n", output: "1: done at 46, took 46\n2: done at 92, took 70\n3: done at 70, took 24\n4 steps, 1.50 tokens a step", note: "第二、第三個人都剛好在一步結束時到，馬上加入" },
        { kind: 'edge', input: "2 10 0\n50 2\n50 2\n50 2\n", output: "1: done at 70, took 20\n2: done at 70, took 20\n3: done at 90, took 40\n4 steps, 1.50 tokens a step", note: "一開始沒有人，時間從 50 開始；第三個人等前兩個做完" },
      ],
      hints: [
        '用一個迴圈，條件是「還有人沒開始，或還有人在算」。每一圈就是一步。',
        '先補人、再算時間，時間要用補進來之後的人數。',
        '常見錯誤（測資會抓到）：沒有人在算的時候還是一直花時間；讓在步驟途中才到的人提早加入。',
      ],
      solution: { Python: code`import sys

lines = [list(map(int, line.split())) for line in sys.stdin if line.strip()]
(limit, fixed, each), requests = lines[0], lines[1:]

now, steps, following = 0, 0, 0          # following：下一個還沒開始的請求
running, done = {}, {}
while following < len(requests) or running:
    if not running and requests[following][0] > now:
        now = requests[following][0]     # 沒有人在算，直接跳到下一個人來的時候
    while following < len(requests) and len(running) < limit and requests[following][0] <= now:
        running[following] = requests[following][1]
        following += 1
    now += fixed + each * len(running)
    steps += 1
    for i in list(running):
        running[i] -= 1
        if running[i] == 0:
            done[i] = now
            del running[i]

for i, (arrived, _) in enumerate(requests):
    print(f"{i + 1}: done at {done[i]}, took {done[i] - arrived}")
tokens = sum(size for _, size in requests)
print(f"{steps} steps, {tokens / steps:.2f} tokens a step")` },
      judge: 'none',
    },
    {
      id: 'ops07-x-plan', title: '選哪一種量化、哪一種卡、要幾台',
      statement: '讀入服務目標與幾種設定，選出合格而且總費用最低的。每種設定依序判斷：品質低於要求，就不用再看測試結果。接著把它的測試結果依人數由少到多看，遇到第一個沒達標的就停，上限是它前一個人數；全部都達標時，上限就是測過的最多人數；連最少人數那次都沒達標，這種設定就不可行。可行的設定，台數是尖峰人數除以上限、無條件進位，另外加一台備用；卡數是台數乘上每台幾張；總費用是卡數乘上每張每小時的費用。總費用相同時選品質較高的，品質也相同就選先出現的。費用與品質都是假設的數字。',
      inputFormat: '第一行四個整數：尖峰同時使用的人數、第一個 token 的 p95 目標、平均每個 token 的 p95 目標（毫秒）、品質的最低要求。接著每種設定一行 `setup 名稱 每張卡幾GB 每台幾張卡 每張每小時的費用 品質`，後面跟著它的測試結果，每行 `test 人數 第一個token的p95 平均每個token的p95`。',
      outputFormat: '每種設定依輸入的順序各一行。可行的是 `名稱: limit L, servers S, cards C of G GB, cost M`；不可行的是 `名稱: quality too low` 或 `名稱: no test meets the goal`。最後一行是 `choose 名稱`；沒有可行的設定時是 `no setting meets the goal`。',
      constraints: ['剛好等於目標或要求，算合格', '每種設定至少有一次測試，人數不重複，但不一定依人數排好', '名稱沒有空白；GB、卡數、費用、品質都是整數'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "100 500 50 80\nsetup 16bit-24gb 24 1 10 90\ntest 4 330 29.0\ntest 8 350 33.5\ntest 12 380 40.0\nsetup 4bit-24gb 24 1 10 84\ntest 8 300 27.5\ntest 16 390 41.0\ntest 32 520 63.0\nsetup 2bit-24gb 24 1 10 61\ntest 16 310 33.0\ntest 32 430 48.0\nsetup 16bit-80gb 80 1 40 90\ntest 16 290 26.0\ntest 32 400 42.5\ntest 64 610 74.0\n", output: "16bit-24gb: limit 12, servers 10, cards 10 of 24 GB, cost 100\n4bit-24gb: limit 16, servers 8, cards 8 of 24 GB, cost 80\n2bit-24gb: quality too low\n16bit-80gb: limit 32, servers 5, cards 5 of 80 GB, cost 200\nchoose 4bit-24gb", note: "課文的四種設定：80 GB 的卡張數最少，費用卻比較高" },
        { kind: 'error', input: "100 300 50 80\nsetup 16bit-24gb 24 1 10 90\ntest 4 330 29.0\ntest 8 290 33.5\nsetup 2bit-24gb 24 1 10 61\ntest 16 280 33.0\n", output: "16bit-24gb: no test meets the goal\n2bit-24gb: quality too low\nno setting meets the goal", note: "一種連最少人數都沒達標，一種品質不夠，沒有可以選的" },
      ],
      tests: [
        { kind: 'normal', input: "100 500 50 88\nsetup 16bit-24gb 24 1 10 90\ntest 4 330 29.0\ntest 8 350 33.5\ntest 12 380 40.0\nsetup 4bit-24gb 24 1 10 84\ntest 8 300 27.5\ntest 16 390 41.0\ntest 32 520 63.0\nsetup 2bit-24gb 24 1 10 61\ntest 16 310 33.0\ntest 32 430 48.0\nsetup 16bit-80gb 80 1 40 90\ntest 16 290 26.0\ntest 32 400 42.5\ntest 64 610 74.0\n", output: "16bit-24gb: limit 12, servers 10, cards 10 of 24 GB, cost 100\n4bit-24gb: quality too low\n2bit-24gb: quality too low\n16bit-80gb: limit 32, servers 5, cards 5 of 80 GB, cost 200\nchoose 16bit-24gb", note: "品質要求從 80 提高到 88，4 位元就不能選了" },
        { kind: 'edge', input: "64 1000 40 70\nsetup a 24 1 12 70\ntest 32 900 40\ntest 8 300 25\ntest 16 1000 30\n", output: "a: limit 32, servers 3, cards 3 of 24 GB, cost 36\nchoose a", note: "測試沒有依人數排序；品質、時間剛好等於要求，都算合格" },
        { kind: 'edge', input: "90 400 50 0\nsetup a 24 1 10 80\ntest 4 200 25\ntest 8 420 30\ntest 16 390 45\nsetup b 48 1 20 80\ntest 8 300 30\n", output: "a: limit 4, servers 24, cards 24 of 24 GB, cost 240\nb: limit 8, servers 13, cards 13 of 48 GB, cost 260\nchoose a", note: "a 在 8 個人時已經超過，16 個人那次剛好較快，多半是誤差，不能採用" },
        { kind: 'edge', input: "30 500 50 80\nsetup small 24 2 10 85\ntest 10 300 30\nsetup large 80 1 20 92\ntest 10 300 30\n", output: "small: limit 10, servers 4, cards 8 of 24 GB, cost 80\nlarge: limit 10, servers 4, cards 4 of 80 GB, cost 80\nchoose large", note: "費用相同，選品質較高的" },
        { kind: 'edge', input: "30 500 50 80\nsetup first 24 2 10 85\ntest 10 300 30\nsetup second 80 1 20 85\ntest 10 300 30\n", output: "first: limit 10, servers 4, cards 8 of 24 GB, cost 80\nsecond: limit 10, servers 4, cards 4 of 80 GB, cost 80\nchoose first", note: "費用和品質都相同，選先出現的" },
        { kind: 'edge', input: "60 500 50 80\nsetup joined 80 4 40 90\ntest 60 400 30\nsetup single 80 1 40 85\ntest 20 400 30\n", output: "joined: limit 60, servers 2, cards 8 of 80 GB, cost 320\nsingle: limit 20, servers 4, cards 4 of 80 GB, cost 160\nchoose single", note: "joined 一台就夠 60 個人，但一台要 4 張卡，總費用反而高" },
        { kind: 'edge', input: "5 1000 100 80\nsetup slow 24 1 1 95\ntest 1 1200 30\nsetup fine 24 1 10 80\ntest 8 300 25\n", output: "slow: no test meets the goal\nfine: limit 8, servers 2, cards 2 of 24 GB, cost 20\nchoose fine", note: "slow 一級都沒達標，不能拿 0 去除；尖峰只有 5 人，一台就夠，加一台備用" },
        { kind: 'error', input: "50 500 50 95\nsetup a 24 1 10 90\ntest 8 300 30\nsetup b 80 1 40 94\ntest 32 300 30\n", output: "a: quality too low\nb: quality too low\nno setting meets the goal", note: "速度都很快，品質全部不合格" },
      ],
      hints: [
        '先寫好「一種設定的上限」：把測試排序，用一個迴圈往上看，沒達標就 `break`。上限從 0 開始，最後還是 0 就是不可行。',
        '無條件進位可以寫成 `-(-peak // limit)`，或用 `math.ceil`。備用的那一台也要卡，也要算費用。',
        '比較時可以把 `(總費用, -品質)` 放在一起比，只有真的比較小才換，這樣完全相同時會留下先出現的。',
        '常見錯誤（測資會抓到）：選卡數最少的，沒有換成費用；挑出所有達標的測試再取最大的人數；拿 0 去除；忘了品質要求。',
      ],
      solution: { Python: code`import sys

lines = [line.split() for line in sys.stdin if line.strip()]
peak, first_goal, each_goal, min_quality = map(int, lines[0])
setups = []
for kind, *rest in lines[1:]:
    if kind == "setup":
        name, size, cards, price, quality = rest[0], *map(int, rest[1:])
        setups.append((name, size, cards, price, quality, []))
    else:                                        # test：屬於最近的那一個 setup
        setups[-1][5].append((int(rest[0]), float(rest[1]), float(rest[2])))

best = None
for name, size, cards, price, quality, tests in setups:
    if quality < min_quality:                    # 答得不夠好，再便宜也不選
        print(f"{name}: quality too low")
        continue
    limit = 0
    for users, first, each in sorted(tests):     # 人數由少到多；第一次沒達標，後面就不看了
        if first > first_goal or each > each_goal:
            break
        limit = users
    if limit == 0:                               # 一級都沒達標：不可行，也不能拿來除
        print(f"{name}: no test meets the goal")
        continue
    servers = -(-peak // limit) + 1              # 無條件進位，再加一台備用
    total = servers * cards
    cost = total * price
    print(f"{name}: limit {limit}, servers {servers}, cards {total} of {size} GB, cost {cost}")
    if best is None or (cost, -quality) < best[0]:     # 完全相同時不換，所以留下先出現的
        best = ((cost, -quality), name)

print(f"choose {best[1]}" if best else "no setting meets the goal")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ops07-q-fourth', prompt: '24 GB 的卡放了 14 GB 的模型，三個長對話沒問題，第四個卻記憶體不足。空間用到哪裡去了？',
      options: ['每個對話都複製了一份權重', '每個對話各有一份會變長的 KV cache', '提示的文字越來越長，本身就占了好幾 GB', '三個對話把權重改大了'],
      answer: 1, explanation: '權重只放一份，大家共用，推論時也不會改變。每個對話要各自留下前面所有 token 的 key 和 value，4,096 個 token 在這個模型裡是 2.15 GB，三個對話加上權重就快滿了。文字本身只有幾十 KB。',
    },
    {
      id: 'ops07-q-kv', prompt: '一個模型有 40 層、8 個 KV 的頭、每個頭 128，用 16 位元存。一個 token 的 KV cache 有多大？',
      options: ['40,960 個位元組', '81,920 個位元組', '655,360 個位元組', '163,840 個位元組'],
      answer: 3, explanation: '2（key 和 value）× 40 層 × 8 個頭 × 128 × 2 個位元組 = 163,840。81,920 是少乘了一個 2，忘了 key 和 value 各一份，或忘了 16 位元是 2 個位元組；40,960 是兩個都忘了；655,360 是把頭數當成 32。',
    },
    {
      id: 'ops07-q-batch', prompt: '把批次從 8 加大到 32，最可能看到什麼？',
      options: ['總吞吐量變高，每個人的速度變慢', '總吞吐量和每個人的速度都變快', '權重占的記憶體變成四倍', '每個人的速度變快，總吞吐量變低'],
      answer: 0, explanation: '同一步替更多人算，平均到每個 token 的成本降低，所以總吞吐量上升；但一步的時間也變長，每個人看到的速度就變慢。權重只有一份，不會隨批次變大，變大的是 KV cache。',
    },
    {
      id: 'ops07-q-card', prompt: '兩種設定的品質和速度都合格，而且都算好了備用。甲要 6 張 24 GB 的卡，每張每小時 12 元；乙要 3 張 80 GB 的卡，每張每小時 30 元。只看費用，該選哪一個？',
      options: ['乙，因為張數只有一半', '乙，因為每 GB 的費用比較低', '甲，因為每小時的總費用比較低', '一樣，因為都服務同樣的人數'],
      answer: 2, explanation: '甲是 6 × 12 = 72 元，乙是 3 × 30 = 90 元。張數不能直接比，因為兩種卡的價格不同。乙每 GB 的費用確實比較低（0.375 元，甲是 0.5 元），但要付的是整張卡的錢，用不到的記憶體也算在內。',
    },
    {
      id: 'ops07-q-p95', prompt: '測試報告寫「第一個 token 平均 78 毫秒」。為什麼還要看 p95？',
      options: ['平均很小時，p95 一定也很小', 'p95 比較容易計算', 'p95 就是最慢的那個請求', '少數很慢的請求會被平均蓋過去'],
      answer: 3, explanation: '課文的模擬測試裡，平均 78 毫秒，p95 是 321 毫秒，因為有十分之一的提示特別長，所以平均小不代表 p95 也小。p95 要先排序，不會比平均好算；它也不是最慢的那一個，而是 95% 的請求都在這個時間以內。',
    },
    {
      id: 'ops07-q-parallel', prompt: '模型一張卡就放得下，速度也達標，但人太多要排隊。最直接的做法是什麼？',
      options: ['增加副本，把請求分給各份', '用張量平行，把模型切到四張卡', '把每個對話的上限加長', '把批次上限改成 1'],
      answer: 0, explanation: '問題是人太多，多放幾份完整的模型就能多服務幾倍的人，壞一份也還有其他份。張量平行主要用在一張放不下的模型，每一步還要多花通訊的時間。對話上限加長，每個人占的記憶體更多；批次改成 1，總吞吐量會大幅下降。',
    },
    {
      id: 'ops07-q-quant', prompt: '把模型從 16 位元量化成 4 位元之後，上線前一定要做什麼？',
      options: ['把 KV cache 關掉', '用自己的題目重新評估答案', '把權重再訓練一次', '只要重新量速度，答案的品質不會變'],
      answer: 1, explanation: '量化用比較少的位數記權重，答案的品質可能下降，而且下降多少沒有公式，只能實際評估。KV cache 仍然需要；量化不一定要重新訓練；速度可能變快也可能變慢，要另外量，但速度合格不代表答案合格。',
    },
    {
      id: 'ops07-q-bench', prompt: '要比較兩種顯示卡跑同一個模型的速度，哪一種做法的結果可以相信？',
      options: ['甲卡用短提示測，乙卡用長提示測', '兩張卡都只送一個請求，記下時間', '同樣的題目、精度和人數，暖機後各跑幾百個請求', '直接比較兩家廠商在網站上公布的最高吞吐量數字'],
      answer: 2, explanation: '條件相同才能比較，而且要先暖機，請求夠多，p95 才有意義。提示長度不同，量到的是題目的差別；只有一個請求，會受啟動和偶然的影響，也看不出很多人同時用的樣子；公布的最高值通常不會說明人數、提示長度和延遲。',
    },
  ],
};
