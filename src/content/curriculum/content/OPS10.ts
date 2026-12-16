import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * OPS10 資料與特徵管線 (python-code, standard library, no visualization; docs/curriculum/OPS5_ENGINES.md §2). One question runs
 * through it: will this loan come back late? The loans, returns and self-service events are made up, small enough to check
 * by hand, and the text beside each output says so. Batch and stream, and the feature store, are taught and asked about in
 * the quiz. Which days to run again is the last exercise; what starts a run and the pipeline up to a new model belong to OPS12.
 * tests/curriculum-code.test.ts runs every program and compares its output.
 */
export const OPS10: LessonContent = {
  lessonId: 'OPS10',
  motivation: '圖書館想在借書的當下就猜出「這本書會不會逾期」，好提早寄提醒。模型用到一個很有用的線索：這位讀者最近 90 天晚還過幾次。測試時準確率高得驚人，上線後卻跟亂猜差不多。模型沒有換，錯的是餵給它的數字：訓練時算「晚還幾次」，不小心把這一次的結果也算了進去；上線後，線上服務又用另一段程式算了一個不太一樣的數字。這一課建立一條從借還書紀錄到特徵的管線，讓訓練和服務看到同一個數字。',
  sections: [
    {
      id: 'ops10-pipeline', title: '從紀錄到特徵，分成四步',
      blocks: [
        { type: 'p', text: '特徵（feature）是模型真正吃進去的數字，例如「晚還幾次」。系統裡沒有這個欄位，只有一筆一筆的借還書紀錄。把紀錄變成特徵的程式，就是特徵管線。它分成四步：取出（extract）、驗證、轉換（transform）、載入（load）。' },
        { type: 'example', id: 'ops10-e-pipeline' },
        { type: 'p', text: '這五筆紀錄是模擬資料。第四筆的借書日是 2 月 30 日，根本沒有這一天，所以放到一旁，並且印出是誰的。「放到一旁」和「丟掉」差很多：放著，之後可以查原因、修好再補；默默丟掉，m2 就一直少算一次晚還，沒有人知道。m3 還沒還書，晚幾天還不知道，所以先不算。' },
        { type: 'table', head: ['做法', '順序', '適合'], rows: [
          ['ETL', '取出 → 轉換 → 載入。整理好才存進去', '目的地空間小，或有些欄位不該存進去，例如個人資料'],
          ['ELT', '取出 → 載入 → 轉換。先把原始資料存好，再在資料庫裡整理', '以後可能要用不同的方式重新整理；現在的資料倉儲（供分析用的大型資料庫）大多這樣做'],
        ] },
        { type: 'p', text: '機器學習常常選 ELT，因為特徵的算法會一改再改。原始紀錄留著，改了算法就能從頭重算一次；只留下算好的數字，就回不去了。' },
      ],
    },
    {
      id: 'ops10-validate', title: '驗證：一筆一筆看，也要整批一起看',
      blocks: [
        { type: 'p', text: '資料有問題時，管線多半不會當掉，只會算出錯的特徵。所以要把「正常的資料長什麼樣子」寫成規則。規則有兩種。第一種看單獨一筆：有沒有缺值、型別對不對、有沒有超出範圍。第二種看一整批：筆數、不合格的比例、平均值，和平常比起來差多少。' },
        { type: 'example', id: 'ops10-e-validate' },
        { type: 'p', text: '四天的借閱都是模擬資料。星期二有兩筆不合格：一筆把 14 寫成文字，一筆是 90 天，超出這裡設的上限 60 天。只把這兩筆放到一旁，其他照常載入。' },
        { type: 'p', text: '星期三只有 3 筆，每一筆都合格，但平常一天有 10 筆，多半是來源只傳了一部分，所以整批停下來。星期四更難發現：10 筆全部合格，平均卻從 14 天變成 2.1 天。來源系統改版後，把「14 天」寫成了「2 週」。一筆一筆看，2 是完全正常的數字，只有整批一起看才會發現。程式裡的一半、五分之一和 60 天都是自己選的門檻，要看平常的資料調整。' },
        { type: 'table', head: ['檢查', '抓什麼', '出問題時'], rows: [
          ['缺值、型別、範圍', '個別紀錄打錯或漏填', '那一筆放到一旁，其他繼續'],
          ['筆數', '來源只傳來一小部分。上面的程式只檢查太少（不到平常的一半），實際上太多（重複傳了兩次）也要檢查', '整批停下來，保留前一天的特徵'],
          ['不合格的比例', '來源改了格式', '整批停下來'],
          ['平均、分布', '單位改了、算法改了，或讀者的行為真的變了', '整批停下來，請人判斷是哪一種'],
        ] },
        { type: 'callout', tone: 'warning', title: '缺值不要隨手補 0', text: '「不知道晚還幾次」和「晚還 0 次」是兩回事。例如來源那天沒有傳資料，補 0 會讓每位讀者看起來都是模範讀者。真的要補，就多留一個欄位記下「這是補的」，而且訓練和服務要用同一種補法。' },
      ],
    },
    {
      id: 'ops10-asof', title: '只能用當時已經知道的事',
      blocks: [
        { type: 'p', text: '要訓練模型，得把過去的每一次借書變成一列：左邊是特徵，右邊是答案（後來有沒有晚還）。借書那一刻，我們只知道那天以前登記過的事。可是紀錄表裡什麼都有，包括後來才發生的。下面比較兩種算法，資料是模擬的：' },
        { type: 'example', id: 'ops10-e-asof' },
        { type: 'p', text: '`all` 那一欄是全部算進去，m1 的三次借書都得到 3。看第一列：1 月 5 日借書時，m1 只有 12 月那一次晚還紀錄，3 裡面的另外兩次都還沒發生，其中一次就是這本書自己晚還。答案混進了線索，這叫資料洩漏，ML04 在切分資料時也遇過。測試時分數很高，上線時未來的資料不存在，分數就掉下來了。' },
        { type: 'p', text: '正確的算法叫依時間點合併（point-in-time join）：每一列都用自己的借書日期當作「現在」，只看那天以前登記的紀錄。`as of` 那一欄就是這樣算的，三次借書各有自己的數字：1、2、1，不再全部都是 3。第三個變回 1，是因為 12 月 1 日到 3 月 2 日有 91 天，已經超出 90 天。' },
        { type: 'callout', tone: 'note', title: '用「登記的日期」，不是「發生的日期」', text: '如果還書三天後才登記進系統，服務在那三天裡就看不到。訓練時要照登記的日期算，才和服務真正看到的一樣。所以紀錄裡最好兩種日期都有。' },
      ],
    },
    {
      id: 'ops10-store', title: '特徵庫：一份定義，兩邊都用',
      blocks: [
        { type: 'p', text: '訓練的程式由資料團隊寫，服務的程式由後端團隊寫，兩邊都照著「90 天內晚還幾次」這句話。這句話有很多沒說清楚的地方：今天算不算？準時還的要不要排除？只要有一邊理解不同，模型上線後看到的就不是訓練時看到的數字。這叫訓練－服務偏差（training–serving skew）。' },
        { type: 'p', text: '特徵庫（feature store）把定義集中在一個地方，只算一次，同時提供兩種查法：服務查「現在的值」，訓練查「那一天的值」。下面先看各寫各的會怎樣，再看從同一個特徵庫拿。資料是模擬的：' },
        { type: 'example', id: 'ops10-e-store' },
        { type: 'p', text: '上面三行是 4 月 1 日的三位讀者，兩邊各寫各的：m1 一邊是 2、一邊是 3，m2 一邊是 1、一邊是 2。不會報錯，只是模型一上線就比測試時差。改從特徵庫拿之後，兩邊完全相同。倒數第二行檢查得更徹底：60 天、3 位讀者，共 180 個值，服務當天用到的和訓練事後查到的，沒有一個不同。' },
        { type: 'p', text: '最後一行說明為什麼要留歷史。m1 在 3 月 30 日又晚還一次，特徵庫 3 月 30 日清晨算的值還是 1，隔天才變成 2。訓練時查 3 月 30 日，就該拿到 1，因為服務那天看到的就是 1。只留最新的值，這件事就做不到了。' },
        { type: 'p', text: '晚登記的紀錄，也不用回頭改歷史。一本 3 月 1 日還的書，3 月 4 日才登記，只會影響 3 月 5 日以後的值。之前存好的值照舊，因為服務那時真的還不知道。' },
        { type: 'table', head: ['', '訓練', '線上服務'], rows: [
          ['問的問題', '過去每一次借書，當時的值是多少？', '這位讀者，現在的值是多少？'],
          ['一次查多少', '幾十萬列', '一列'],
          ['可以等多久', '幾分鐘到幾小時', '幾毫秒'],
          ['存在哪裡', '離線庫（offline store），通常是資料倉儲，留全部歷史', '線上庫（online store），記憶體或快速的資料庫，只留最新'],
          ['特徵的定義', '同一份', '同一份'],
        ] },
        { type: 'callout', tone: 'tip', title: '還沒有特徵庫，也能先做對', text: '小團隊不一定要架一套系統。先做兩件事：特徵的算法只寫一次，訓練和服務都呼叫它；服務把每次真正用到的特徵值記下來，下次訓練直接用那份紀錄。這兩件事就擋得住大部分的偏差。' },
      ],
    },
    {
      id: 'ops10-stream', title: '批次，還是串流？',
      blocks: [
        { type: 'p', text: '上面的特徵庫每天清晨算一次，這是批次。「90 天內晚還幾次」一天更新一次就夠。但如果特徵是「這台借書機最近 10 分鐘借出幾本」，等到明天就沒有用了，要一有事件就更新，這是串流。' },
        { type: 'p', text: '串流多了一個難題：事件不一定照順序送到。一台借書機斷線，過了好一陣子才把紀錄補上來。所以每個事件有兩個時間：事件時間是借書的時間；處理時間是系統處理到它的時間，這裡假設一送到就處理。下面用模擬的事件，為了簡單，固定每 10 分鐘一段，照兩種時間各數一次：' },
        { type: 'example', id: 'ops10-e-stream' },
        { type: 'p', text: '照送到的時間數，0–10 分是 3 本。照借書的時間數，等到第 18 分鐘結算時是 4 本，因為第 13 分鐘才送到的那一筆其實是第 9 分鐘借的。要數得對，就要照事件時間。' },
        { type: 'p', text: '那要等多久才結算？這裡的規則是多等 5 分鐘：「看過最晚的借書時間減 5 分鐘」這條線叫水位線（watermark），線以前的事件就當作都到齊了。所以看到借書時間是第 15 分鐘或更晚的事件，就結算 0–10 分。第 38 分鐘才送到一筆第 6 分鐘借的，已經太晚，只能另外記下來。最後一行的 30–40 分還沒有結算。水位線不是看時鐘，要有借書時間更晚的事件才會往前：看到借書時間是第 45 分鐘或更晚的事件，才會結算這一段；一直沒有，它就一直等。等得久，數字比較完整，但比較慢；等得短，反應快，但漏得多。沒有一個數字適合所有情況。' },
        { type: 'table', head: ['', '批次', '串流'], rows: [
          ['什麼時候算', '固定時間，例如每天清晨', '事件一到就算'],
          ['資料多新', '幾小時到一天', '幾秒到幾分鐘'],
          ['遲到的資料', '晚登記的，下一次計算就會算進去；某一天漏傳、後來補齊的，要重跑用到那一天的日期', '要決定等多久，太晚的另外處理'],
          ['出錯時', '修好再跑一次', '要從某個位置重新播放事件'],
          ['適合', '變化慢的特徵；先從這裡開始', '晚了就沒用的特徵，例如偵測盜刷'],
        ] },
      ],
    },
    {
      id: 'ops10-schedule', title: '排程，以及放心地重跑',
      blocks: [
        { type: 'p', text: '管線每天都要跑，總有一天會失敗：網路斷了、來源晚到、程式有錯。修好之後要重跑，所以最重要的要求是：同一天跑一次和跑兩次，結果要一樣。下面比較兩種寫入的方法，資料是模擬的：' },
        { type: 'example', id: 'ops10-e-rerun' },
        { type: 'p', text: '直接往後加的做法，03-03 重跑一次就變成 8 筆，03-02 補資料後重跑也多算了舊的兩筆。先清掉那一天、再寫入那一天，不管跑幾次都對。這種性質叫冪等（idempotent）。把清除和寫入放在同一個交易（transaction：要嘛全部成功，要嘛全部不算）裡，中途失敗也不會只剩一半。' },
        { type: 'p', text: '這樣做的前提，是資料依日期分開存，每次執行只寫自己那一天的輸出。所以重跑是覆蓋，不會重複。' },
        { type: 'p', text: '改正某一天的原始紀錄，是另一件事：哪一天的輸出用到了這些紀錄，那一天就要重跑。下面假設 3 月 2 日登記的晚還，當天漏傳了一筆，後來才補齊，看兩種表各有幾天的值會變。這和〈特徵庫〉那一節的例子不同：那本書 3 月 4 日才登記，本來就算 3 月 4 日的紀錄，不用改歷史；這一筆的登記日就是 3 月 2 日，是當天的資料漏了它。紀錄是模擬的：' },
        { type: 'example', id: 'ops10-e-window' },
        { type: 'p', text: '只用到當天紀錄的表，重跑 3 月 2 日一天就好。「90 天內晚還幾次」要重跑 90 天：它往前數 1 到 90 天，當天不算，所以 3 月 2 日的紀錄從 3 月 3 日開始用到，最後一次是 5 月 31 日。整理成表：' },
        { type: 'table', head: ['發生了什麼', '要重跑的日期'], rows: [
          ['3 月 2 日的來源改正了，表只用到當天的資料，例如「每天借出幾本」、「每天登記幾次晚還」', '3 月 2 日一天'],
          ['3 月 2 日的來源改正了，特徵是「90 天內晚還幾次」', '3 月 3 日起的 90 天，到 5 月 31 日為止。已經算過的都要重跑'],
          ['特徵的算法改了', '需要的每一天都要重跑'],
        ] },
        { type: 'p', text: '像這樣替過去的日期補算或重算，叫回填（backfill）。失敗後重跑，是把同一件事做完，先清再寫就好。「每天借出幾本」這種統計表，來源改正或補齊漏傳的紀錄，也是直接蓋過去，因為要的就是正確的數字。' },
        { type: 'p', text: '模型用的特徵就不能這樣蓋過去。資料改正或算法改了之後，重算的值會和服務當天看到的不同；直接蓋掉，就查不到服務那天看到什麼了，所以要另外存成新的一版。寫新的一版時，仍然先清那一天、再寫那一天。訓練該用哪一版，看服務以後會看到什麼：服務也會改用改正後的資料或新的算法，就用新的一版；如果改正總是晚幾天才到，服務當下看到的都是還沒改正的資料，就用原來那一版。不管用哪一版，都照 OPS09 的做法，記下這次訓練用了哪一版。' },
        { type: 'list', items: [
          '用資料的日期，不要用執行的日期。程式裡寫「今天」，隔天重跑就會算錯天。把日期當成參數傳進去。',
          '前一步成功了，才跑下一步。不要只靠「2 點取資料、3 點算特徵」，來源晚到一次，特徵就用了舊資料。',
          '檢查資料新不新鮮。這一節第一個範例的最後兩行就是這種檢查：最新的一天應該是昨天，停住了就要有人知道。「每天借出幾本」要等一天過完才算得出來，所以是昨天；特徵當天清晨就算好，所以練習 4 檢查到今天。排程顯示成功，不代表有新資料。',
          '也要檢查中間有沒有缺。那個檢查只看最新的一天，如果 03-02 的來源一直沒有到，03-03 卻有資料，它照樣說 `fresh`。練習 4 會從第一天檢查到今天。',
        ] },
        { type: 'p', text: '這一課的管線到特徵為止。OPS12 會把它接到訓練、評估與上線，看一整條管線怎麼排程、重跑，以及什麼時候該重新訓練。' },
      ],
    },
  ],
  examples: [
    { id: 'ops10-e-pipeline', title: '取出、驗證、轉換、載入', description: '五筆模擬的借還書紀錄，一筆日期不存在，一筆還沒還。', code: { Python: code`import csv
import io
from datetime import date

RAW = """member,borrowed,due,returned
m1,2026-01-05,2026-01-19,2026-01-25
m1,2026-02-02,2026-02-16,2026-02-10
m2,2026-02-10,2026-02-24,2026-02-24
m2,2026-02-30,2026-03-16,2026-03-20
m3,2026-03-02,2026-03-16,
"""

def extract():                      # 取出：原樣拿來，先不改
    return list(csv.DictReader(io.StringIO(RAW)))

def validate(rows):                 # 驗證：不合格的放到一旁，不要默默丟掉
    good, bad = [], []
    for row in rows:
        try:
            parsed = {key: date.fromisoformat(row[key]) for key in ("borrowed", "due")}
            parsed["returned"] = date.fromisoformat(row["returned"]) if row["returned"] else None
            good.append({"member": row["member"], **parsed})
        except ValueError as problem:
            bad.append((row["member"], str(problem).split(":")[0]))
    return good, bad

def transform(rows):                # 轉換：每次歸還晚了幾天，再依讀者整理
    features = {}
    for row in rows:
        if row["returned"]:
            late = max(0, (row["returned"] - row["due"]).days)
            count, days = features.get(row["member"], (0, 0))
            features[row["member"]] = (count + (late > 0), days + late)
    return features

rows = extract()
good, bad = validate(rows)
print(f"extract {len(rows)}: {len(good)} good, {len(bad)} set aside")
print("set aside:", [member for member, _ in bad])
for member, (count, days) in transform(good).items():    # 載入：這裡只印出來
    print(f"{member}: late {count} times, {days} days")` }, output: "extract 5: 4 good, 1 set aside\nset aside: ['m2']\nm1: late 1 times, 6 days\nm2: late 0 times, 0 days" },
    { id: 'ops10-e-validate', title: '四天的資料，兩天要停下來', description: '先檢查每一筆，再拿整批和平常比較。', code: { Python: code`def check_row(row):                 # 一筆一筆看：有問題的只放一旁這一筆
    if row["member"] is None:
        return "member is missing"
    if type(row["days"]) is not int:
        return "days is not an integer"
    if not 1 <= row["days"] <= 60:
        return "days is outside 1-60"
    return None

def check_batch(good, total, usual_count, usual_mean):     # 整批一起看：有問題就全部停下來
    if not good:
        return [f"none of {total} rows is good"]
    mean = sum(r["days"] for r in good) / len(good)
    problems = []
    if total < usual_count * 0.5:
        problems.append(f"only {total} rows, usually {usual_count}")
    if total - len(good) > total * 0.2:
        problems.append(f"{total - len(good)} of {total} rows are bad")
    if abs(mean - usual_mean) > usual_mean * 0.5:
        problems.append(f"average {mean:.1f} days, usually {usual_mean}")
    return problems

def batch(days):
    return [{"member": f"m{i}", "days": d} for i, d in enumerate(days)]

BATCHES = {                         # 模擬資料：每一批是一天的借閱，days 是借幾天
    "Mon": batch([14, 7, 14, 21, 14, 14, 7, 14, 28, 14]),
    "Tue": batch([14, 7, "14", 21, 14, 14, 7, 14, 90, 14, 14, 7]),
    "Wed": batch([14, 14, 7]),
    "Thu": batch([2, 1, 2, 3, 2, 2, 1, 2, 4, 2]),
}
for day, rows in BATCHES.items():
    reasons = [check_row(r) for r in rows]
    good = [r for r, reason in zip(rows, reasons) if reason is None]
    aside = [reason for reason in reasons if reason]
    problems = check_batch(good, len(rows), usual_count=10, usual_mean=14)
    print(f"{day:<5}{'STOP ' + '; '.join(problems) if problems else f'load {len(good)} rows'}")
    for reason in aside:
        print(f"     aside: {reason}")` }, output: "Mon  load 10 rows\nTue  load 10 rows\n     aside: days is not an integer\n     aside: days is outside 1-60\nWed  STOP only 3 rows, usually 10\nThu  STOP average 2.1 days, usually 14" },
    { id: 'ops10-e-asof', title: '全部算進去，和只看當時', description: '每次借書都以借書那天當作「現在」，只看 90 天內已經登記的晚還紀錄。', code: { Python: code`from datetime import date

RETURNS = [                         # 還書紀錄：誰、哪天還（當天就登記）、晚了幾天
    ("m1", date(2025, 12, 1), 3), ("m1", date(2026, 1, 25), 6),
    ("m1", date(2026, 2, 10), 0), ("m1", date(2026, 3, 30), 14), ("m2", date(2026, 2, 24), 0),
]
LOANS = [                           # 要拿來訓練的借書紀錄：誰、哪天借、這一次後來有沒有晚還
    ("m1", date(2026, 1, 5), True), ("m1", date(2026, 2, 2), False),
    ("m1", date(2026, 3, 2), True), ("m2", date(2026, 2, 10), False),
]

def late_all(member):               # 錯的：把今天知道的事全部算進去
    return sum(1 for who, _, late in RETURNS if who == member and late > 0)

def late_90d(member, at):           # 對的：只看借書那天之前 90 天內已經登記的
    return sum(1 for who, day, late in RETURNS
               if who == member and late > 0 and 1 <= (at - day).days <= 90)

print("who  borrowed     all  as of  late?")
for member, borrowed, label in LOANS:
    print(f"{member:<5}{borrowed}  {late_all(member):>4}  {late_90d(member, borrowed):>5}  {label}")` }, output: "who  borrowed     all  as of  late?\nm1   2026-01-05     3      1  True\nm1   2026-02-02     3      2  False\nm1   2026-03-02     3      1  True\nm2   2026-02-10     0      0  False" },
    { id: 'ops10-e-store', title: '各寫一次，和從特徵庫拿', description: '每天清晨算一次並留下歷史，服務查最新的值，訓練查那一天的值。', code: { Python: code`from datetime import date, timedelta

RETURNS = [("m1", date(2026, 1, 25), 6), ("m1", date(2026, 2, 10), 0), ("m1", date(2026, 3, 30), 14),
           ("m2", date(2026, 1, 1), 2), ("m2", date(2026, 2, 24), 0), ("m3", date(2026, 3, 20), 5)]

def late_90d(member, at):           # 唯一的一份定義
    return sum(1 for who, day, late in RETURNS
               if who == member and late > 0 and 1 <= (at - day).days <= 90)

def service_version(member, at):    # 服務的人照著說明自己又寫了一次：沒有排除準時的，也多算了當天
    return sum(1 for who, day, late in RETURNS if who == member and 0 <= (at - day).days <= 90)

class FeatureStore:
    def __init__(self, feature):
        self.feature, self.history = feature, {}
    def refresh(self, members, day):                # 排程每天清晨跑一次，把當天的值依日期存好
        for member in members:
            self.history.setdefault(member, {})[day] = self.feature(member, day)
    def latest(self, member):                       # 線上服務用：現在的值
        return self.history[member][max(self.history[member])]
    def as_of(self, member, day):                   # 訓練用：那一天，服務看到的是多少
        return self.history[member][max(d for d in self.history[member] if d <= day)]

today = date(2026, 4, 1)
print("written twice: training, service")
for m in ("m1", "m2", "m3"):
    print(f"  {m}: {late_90d(m, today)}, {service_version(m, today)}")

store, seen = FeatureStore(late_90d), {}
for offset in range(60):
    day = date(2026, 2, 1) + timedelta(days=offset)
    store.refresh(["m1", "m2", "m3"], day)
    for member in ("m1", "m2", "m3"):
        seen[member, day] = store.latest(member)    # 服務在那一天真的用到的值
print("from the store: training, service")
for m in ("m1", "m2", "m3"):
    print(f"  {m}: {store.as_of(m, today)}, {store.latest(m)}")
differ = sum(store.as_of(m, d) != value for (m, d), value in seen.items())
print("values that differ:", differ, "of", len(seen))
print("m1 on 3/30 and 3/31:",
      store.as_of("m1", date(2026, 3, 30)), store.as_of("m1", date(2026, 3, 31)))` }, output: "written twice: training, service\n  m1: 2, 3\n  m2: 1, 2\n  m3: 1, 1\nfrom the store: training, service\n  m1: 2, 2\n  m2: 1, 1\n  m3: 1, 1\nvalues that differ: 0 of 180\nm1 on 3/30 and 3/31: 1 2" },
    { id: 'ops10-e-stream', title: '遲到的事件該算在哪裡？', description: '同樣的事件，照送到的時間數一次，再照借書的時間數一次。', code: { Python: code`# 自助借書機的事件：(送到的時間, 借書的時間)，單位是分鐘。有一台機器斷線，晚一點才把紀錄補送上來。
EVENTS = [(2, 1), (5, 4), (9, 8), (12, 11), (13, 9), (18, 17), (24, 23), (25, 12), (27, 26),
          (36, 35), (38, 6)]
SIZE, WAIT = 10, 5                  # 每 10 分鐘數一次；願意多等 5 分鐘

by_arrival = {}
for arrived, _ in EVENTS:
    by_arrival[arrived // SIZE] = by_arrival.get(arrived // SIZE, 0) + 1
for w, n in sorted(by_arrival.items()):
    print(f"arrived in {w * SIZE}-{w * SIZE + SIZE}: {n}")

open_windows, latest = {}, 0
for arrived, happened in EVENTS:
    window = happened // SIZE
    if (window + 1) * SIZE + WAIT <= latest:         # 這一段早就該結算了
        print(f"minute {arrived}: loan of minute {happened} is too late")
        continue
    open_windows[window] = open_windows.get(window, 0) + 1
    latest = max(latest, happened)                   # 目前看過最晚的借書時間
    for w in sorted(open_windows):
        if (w + 1) * SIZE + WAIT <= latest:          # 已經多等了 5 分鐘，可以結算
            print(f"minute {arrived}: window {w * SIZE}-{w * SIZE + SIZE}"
                  f" closed with {open_windows.pop(w)}")
print("still open:", {f"{w * SIZE}-{w * SIZE + SIZE}": n for w, n in sorted(open_windows.items())})` }, output: "arrived in 0-10: 3\narrived in 10-20: 3\narrived in 20-30: 3\narrived in 30-40: 2\nminute 18: window 0-10 closed with 4\nminute 27: window 10-20 closed with 3\nminute 36: window 20-30 closed with 2\nminute 38: loan of minute 6 is too late\nstill open: {'30-40': 1}" },
    { id: 'ops10-e-window', title: '改正一天的紀錄，要重跑幾天？', description: '3 月 2 日登記的晚還漏了一筆，後來補齊。比較補齊前後，兩種表各有哪幾天的值不同。', code: { Python: code`from datetime import date, timedelta

DAYS = [date(2026, 2, 1) + timedelta(days=n) for n in range(150)]     # 2 月 1 日到 6 月 30 日

def per_day(late, day):             # 那一天登記了幾次晚還：只用到當天的紀錄
    return sum(d == day for d in late)

def last_90d(late, day):            # 90 天內晚還幾次：用到前 90 天的紀錄，當天不算
    return sum(1 <= (day - d).days <= 90 for d in late)

before = [date(2026, 1, 25), date(2026, 2, 10)]     # m1 晚還的登記日期
after = before + [date(2026, 3, 2)]                 # 補齊 3 月 2 日漏傳的一筆

for output in (per_day, last_90d):
    changed = [day for day in DAYS if output(before, day) != output(after, day)]
    print(f"{output.__name__}: {len(changed)} to run")
    print(f"  {changed[0]} to {changed[-1]}")` }, output: "per_day: 1 to run\n  2026-03-02 to 2026-03-02\nlast_90d: 90 to run\n  2026-03-03 to 2026-05-31" },
    { id: 'ops10-e-rerun', title: '重跑之後，數字還對嗎？', description: '一天多跑了一次、一天補資料後重跑，比較往後加與先清再寫；最後檢查資料是不是最新的。', code: { Python: code`SOURCE = {"03-01": [14, 7, 21], "03-02": [14, 14], "03-03": [7, 28, 14, 7]}      # 每天借出的天數

def append(table, day):             # 直接往後面加
    table.extend((day, days) for days in SOURCE[day])

def replace(table, day):            # 先清掉這一天，再寫入這一天
    table[:] = [row for row in table if row[0] != day] + [(day, days) for days in SOURCE[day]]

def show(name, table):              # 每一天各有幾筆
    print(f"{name:<9}", *(f"{sum(row[0] == day for row in table):>5}" for day in SOURCE))

print(" " * 9, *SOURCE)
for write in (append, replace):
    SOURCE["03-02"] = [14, 14]
    table = []
    for day in ("03-01", "03-02", "03-03"):
        write(table, day)
    write(table, "03-03")           # 排程以為 03-03 失敗了，又跑一次
    SOURCE["03-02"] = [14, 14, 21]  # 03-02 補進一筆遲到的資料，重跑那一天
    write(table, "03-02")
    show(write.__name__, table)
show("expected", [(day, days) for day, rows in SOURCE.items() for days in rows])

def freshness(table, yesterday):    # 資料有沒有停在某一天
    newest = max(row[0] for row in table)
    return "fresh" if newest == yesterday else f"stale, newest is {newest}"

print("on 03-04:", freshness(table, "03-03"))
print("on 03-05:", freshness(table, "03-04"))` }, output: "          03-01 03-02 03-03\nappend        3     5     8\nreplace       3     3     4\nexpected      3     3     4\non 03-04: fresh\non 03-05: stale, newest is 03-03" },
  ],
  exercises: [
    {
      id: 'ops10-x-validate', title: '驗收一天的借閱資料',
      statement: '先逐筆檢查，印出每一筆不合格的原因；再檢查整批，決定載入或停止。每一筆依序檢查：讀者是空的、天數不是只由 0–9 組成、天數不在 1 到 60 之間，只報第一個問題。整批依序檢查：筆數不到平常的一半、不合格的超過五分之一、合格的平均天數和平常相差超過一半，遇到第一個就停止。',
      inputFormat: '第一行是平常的筆數與平常的平均天數，都是正整數。接著每行一筆 `讀者,天數`。',
      outputFormat: '不合格的每筆一行：`row N: member is missing`、`row N: days is not a whole number`、`row N: days is outside 1-60`，N 從 1 開始。最後一行是 `load K rows, average X days`，或 `stop: only N rows, usually M`、`stop: B of N rows are bad`、`stop: average X days, usually M`。第一種 `stop` 的 M 是平常的筆數，第三種的 M 是平常的平均天數。`stop` 裡的 N 是全部的筆數，包含不合格的；K 只算合格的。平均用 `:.1f` 印到小數第一位。',
      constraints: ['`14.0`、`-3` 和空白都不是只由 0–9 組成，一律報 `days is not a whole number`', '剛好一半、剛好五分之一、剛好相差一半，都還不用停'],
      samples: [
        { kind: 'normal', input: "10 14\nm1,14\nm2,7\nm3,14\nm4,21\nm5,14\nm6,28\n", output: "load 6 rows, average 16.3 days", note: "六筆都合格，筆數也夠" },
        { kind: 'error', input: "10 14\nm1,14\n,7\nm3,two\nm4,90\nm5,14\nm6,14\n", output: "row 2: member is missing\nrow 3: days is not a whole number\nrow 4: days is outside 1-60\nstop: 3 of 6 rows are bad", note: "六筆裡有三筆不合格：先列出原因，再停止整批" },
      ],
      tests: [
        { kind: 'normal', input: "10 14\nm1,14\nm2,14\nm3,0\nm4,14\nm5,7\nm6,21\n", output: "row 3: days is outside 1-60\nload 5 rows, average 14.0 days", note: "一筆超出範圍，不到五分之一，其餘照常載入" },
        { kind: 'edge', input: "10 14\nm1,1\nm2,1\nm3,61\nm4,60\nm5,1\n", output: "row 3: days is outside 1-60\nload 4 rows, average 15.8 days", note: "剛好一半的筆數、剛好五分之一不合格，都還不用停；60 和 1 都在範圍內" },
        { kind: 'edge', input: "4 14\nm1,7\nm2,7\n", output: "load 2 rows, average 7.0 days", note: "平均剛好是平常的一半，還不算異常" },
        { kind: 'error', input: "10 14\nm1,2\nm2,1\nm3,2\nm4,3\nm5,2\n", output: "stop: average 2.0 days, usually 14", note: "每一筆都合格，平均卻少了很多：可能是來源把天數換成了週數" },
        { kind: 'error', input: "10 14\nm1,14\nm2,14\n", output: "stop: only 2 rows, usually 10", note: "筆數不到平常的一半" },
        { kind: 'error', input: "8 14\nm1,14\nm2,14.0\nm3,-3\nm4,\nm5,14\n", output: "row 2: days is not a whole number\nrow 3: days is not a whole number\nrow 4: days is not a whole number\nstop: 3 of 5 rows are bad", note: "14.0、負數和空白都不是這裡要的整數" },
      ],
      hints: [
        '合格的天數放進一個清單，最後再看整批。',
        '「剛好一半」要小心：用整數比較，例如 `len(rows) * 2 < usual`，就沒有小數誤差。',
        '常見錯誤（測資會抓到）：用 `int()` 直接轉換，`-3` 就會報成 `days is outside 1-60`；計算平均時把不合格的也算進去。',
      ],
      solution: { Python: code`import sys

lines = [line for line in sys.stdin.read().split("\n") if line]
usual_count, usual_mean = map(int, lines[0].split())
rows = lines[1:]

good = []
for number, line in enumerate(rows, start=1):
    member, _, days = line.partition(",")
    if not member.strip():
        print(f"row {number}: member is missing")
    elif not (days.isascii() and days.isdigit()):
        print(f"row {number}: days is not a whole number")
    elif not 1 <= int(days) <= 60:
        print(f"row {number}: days is outside 1-60")
    else:
        good.append(int(days))

bad = len(rows) - len(good)
if len(rows) * 2 < usual_count:                  # 用整數比較，避免小數誤差
    print(f"stop: only {len(rows)} rows, usually {usual_count}")
elif bad * 5 > len(rows):
    print(f"stop: {bad} of {len(rows)} rows are bad")
elif abs(sum(good) - usual_mean * len(good)) * 2 > usual_mean * len(good):
    print(f"stop: average {sum(good) / len(good):.1f} days, usually {usual_mean}")
else:
    print(f"load {len(good)} rows, average {sum(good) / len(good):.1f} days")` },
      judge: 'none',
    },
    {
      id: 'ops10-x-asof', title: '那一天，我們知道什麼？',
      statement: '讀入還書紀錄和要查詢的借書紀錄，替每次借書算出三個特徵：當時已經登記、而且在 N 天以內的還書次數、其中晚還的次數，以及最多晚了幾天。借書當天登記的不算，剛好 N 天前登記的要算。',
      inputFormat: '第一行是天數 N 與還書紀錄的筆數 R。接著 R 行 `讀者 登記日期 晚了幾天`，不一定照日期排。其餘每行是一次借書 `讀者 借書日期`。日期的格式是 `YYYY-MM-DD`。',
      outputFormat: '每次借書一行：`讀者 借書日期: 晚還次數 late of 還書次數, worst 最多晚了幾天`。沒有任何紀錄時，三個數字都是 0。',
      constraints: ['晚了幾天是 0 或正整數，0 表示準時', '日期都是真的存在的日期'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "90 5\nm1 2025-12-01 3\nm1 2026-01-25 6\nm1 2026-02-10 0\nm1 2026-03-30 14\nm2 2026-02-24 0\nm1 2026-01-05\nm1 2026-02-02\nm1 2026-03-02\nm2 2026-02-10\n", output: "m1 2026-01-05: 1 late of 1, worst 3\nm1 2026-02-02: 2 late of 2, worst 6\nm1 2026-03-02: 1 late of 2, worst 6\nm2 2026-02-10: 0 late of 0, worst 0", note: "課文裡的資料：第三個查詢看不到 91 天前的那次" },
        { kind: 'edge', input: "30 2\nm1 2026-03-01 4\nm1 2026-03-31 2\nm1 2026-03-31\nm1 2026-04-01\n", output: "m1 2026-03-31: 1 late of 1, worst 4\nm1 2026-04-01: 1 late of 1, worst 2", note: "當天才登記的不算；3 月 1 日到 3 月 31 日剛好 30 天，到 4 月 1 日就超過了" },
      ],
      tests: [
        { kind: 'normal', input: "365 4\na 2025-06-01 1\nb 2025-06-01 9\na 2025-09-01 12\na 2025-12-31 0\na 2026-01-15\nb 2026-01-15\n", output: "a 2026-01-15: 2 late of 3, worst 12\nb 2026-01-15: 1 late of 1, worst 9", note: "別人的紀錄不能算進來" },
        { kind: 'edge', input: "90 0\nm9 2026-01-01\n", output: "m9 2026-01-01: 0 late of 0, worst 0", note: "沒有任何紀錄的新讀者" },
        { kind: 'edge', input: "1 2\nm1 2024-02-28 5\nm1 2024-02-29 7\nm1 2024-03-01\n", output: "m1 2024-03-01: 1 late of 1, worst 7", note: "閏年的 2 月 29 日是前一天，2 月 28 日是前兩天" },
        { kind: 'edge', input: "90 2\nm1 2026-03-10 3\nm1 2026-02-10 0\nm1 2026-03-01\nm1 2026-04-01\n", output: "m1 2026-03-01: 0 late of 1, worst 0\nm1 2026-04-01: 1 late of 2, worst 3", note: "紀錄沒有照日期排；第一個查詢不能看到後來才晚還的那一次" },
      ],
      hints: [
        '`date.fromisoformat` 把文字變成日期，兩個日期相減再取 `.days` 就是相差幾天。',
        '條件可以寫成 `1 <= (借書日 - 登記日).days <= N`，當天和未來的都會被排除。',
        '常見錯誤（測資會抓到）：忘了比對讀者；沒有紀錄時呼叫 `max()` 出錯，可以用 `max(清單, default=0)`。',
      ],
      solution: { Python: code`import sys
from datetime import date

lines = sys.stdin.read().split("\n")
window, count = map(int, lines[0].split())
returns = []
for line in lines[1:1 + count]:
    member, day, late = line.split()
    returns.append((member, date.fromisoformat(day), int(late)))

for line in lines[1 + count:]:
    if not line.strip():
        continue
    member, day = line.split()
    at = date.fromisoformat(day)
    known = [late for who, returned, late in returns
             if who == member and 1 <= (at - returned).days <= window]
    times = sum(1 for late in known if late > 0)
    print(f"{member} {day}: {times} late of {len(known)}, worst {max(known, default=0)}")` },
      judge: 'none',
    },
    {
      id: 'ops10-x-stream', title: '每一段時間各有幾本？',
      statement: '事件依送到的順序給出，每個只有借書的時間（分鐘）。從第 0 分鐘起，每 S 分鐘一段，照借書的時間計數。「看過最晚的借書時間」大於等於一段的結尾加上 W 時，就結算那一段並印出來。事件屬於的那一段如果已經結算，或早就該結算了，就算太晚，不計入。同時有好幾段要結算時，由早到晚印。全部讀完後，把還沒結算的也由早到晚印出來。',
      inputFormat: '第一行是每段的長度 S 與多等的時間 W。接著每行一個借書的時間，是 0 或正整數，依送到的順序。',
      outputFormat: '每結算一段印一行 `開始-結尾: 本數`，一本都沒有的段不印。最後一行 `too late: 太晚的個數`。',
      constraints: ['S ≥ 1，W ≥ 0', '一段包含開始、不包含結尾：S 是 10 時，第 10 分鐘屬於 10-20'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "10 5\n1\n4\n8\n11\n9\n17\n23\n12\n26\n35\n6\n", output: "0-10: 4\n10-20: 3\n20-30: 2\n30-40: 1\ntoo late: 1", note: "課文裡的事件，依送到的順序：最後一筆太晚了" },
        { kind: 'edge', input: "10 0\n9\n10\n9\n", output: "0-10: 1\n10-20: 1\ntoo late: 1", note: "完全不等：10 一出現，0-10 就結算，第二個 9 太晚" },
      ],
      tests: [
        { kind: 'normal', input: "5 100\n12\n3\n7\n1\n", output: "0-5: 2\n5-10: 1\n10-15: 1\ntoo late: 0", note: "等得夠久，順序亂了也全部算得到，結束時依時間印出" },
        { kind: 'edge', input: "10 5\n3\n50\n20\n", output: "0-10: 1\n50-60: 1\ntoo late: 1", note: "50 出現後，20-30 這一段早就該結算了，即使從來沒有開始過" },
        { kind: 'edge', input: "10 5\n9\n14\n8\n15\n7\n", output: "0-10: 2\n10-20: 2\ntoo late: 1", note: "14 時還在等，8 算得到；15 剛好到期，7 就太晚" },
        { kind: 'edge', input: "60 10\n0\n", output: "0-60: 1\ntoo late: 0", note: "只有一個事件" },
      ],
      hints: [
        '屬於哪一段：`時間 // S`。用字典記每一段目前有幾本。',
        '「早就該結算」也要判斷：某一段從來沒有事件，但是時間已經過了，後來才送到的仍然太晚。',
        '常見錯誤（測資會抓到）：用送到的順序當作時間；最晚的借書時間被後來比較早的事件改小了，要用 `max`。',
      ],
      solution: { Python: code`import sys

lines = [line.split() for line in sys.stdin if line.strip()]
size, wait = map(int, lines[0])
windows, closed, latest, too_late = {}, set(), 0, 0

def close(window):
    print(f"{window * size}-{window * size + size}: {windows.pop(window)}")
    closed.add(window)

for (text,) in lines[1:]:
    happened = int(text)
    window = happened // size
    latest = max(latest, happened)
    if window in closed or (window + 1) * size + wait <= latest:     # 已經結算，或早就該結算
        too_late += 1
    else:
        windows[window] = windows.get(window, 0) + 1
    for w in sorted(windows):
        if (w + 1) * size + wait <= latest:
            close(w)
for w in sorted(windows):                        # 沒有更多事件了，剩下的全部結算
    close(w)
print(f"too late: {too_late}")` },
      judge: 'none',
    },
    {
      id: 'ops10-x-schedule', title: '今天清晨要跑哪幾天？',
      statement: '每天清晨算一次特徵。每次執行只寫那一天的輸出，用到前 N 天的原始紀錄，當天不算。執行紀錄照發生的先後列出兩種事：`ran 日期` 是那一天的輸出寫好了，`fixed 日期` 是那一天的原始紀錄改正了，或補齊了當天漏傳的資料。從第一天檢查到今天，找出要跑的日期：還沒有寫過的，以及寫好之後，用到的原始紀錄又改正過的。改正後重跑的值要存成新的一版，這一題只問要跑哪幾天。',
      inputFormat: '第一行是第一天、今天與 N。接著每行一件事：`ran 日期` 或 `fixed 日期`，可能沒有任何一行。日期的格式是 `YYYY-MM-DD`。',
      outputFormat: '要跑的日期由早到晚，每天一行：還沒有寫過印 `日期 missing`，紀錄改正過印 `日期 corrected`，不用跑的不印。最後一行：每一天都不用跑就印 `fresh`，否則印 `stale: complete up to 日期`，這個日期是從第一天起，連續不用跑的最後一天；第一天就要跑的話，那個位置印 `nothing`。',
      constraints: ['第一天不晚於今天，N 是 1 到 90 的整數', '`ran` 的日期都在第一天與今天之間；`fixed` 的日期可能早於第一天，不會晚於今天', '同一天可能寫好或改正很多次'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "2026-03-01 2026-03-07 3\nran 2026-03-01\nran 2026-03-02\nran 2026-03-03\nran 2026-03-04\nran 2026-03-05\nran 2026-03-06\nran 2026-03-07\nfixed 2026-03-02\n", output: "2026-03-03 corrected\n2026-03-04 corrected\n2026-03-05 corrected\nstale: complete up to 2026-03-02", note: "3 月 2 日的紀錄改正了，用到它的是之後 3 天；3 月 2 日自己的輸出沒有用到它" },
        { kind: 'error', input: "2026-03-01 2026-03-05 3\nran 2026-03-01\nran 2026-03-02\nran 2026-03-04\nran 2026-03-05\n", output: "2026-03-03 missing\nstale: complete up to 2026-03-02", note: "漏了 3 月 3 日。今天已經寫好，資料仍然只完整到 3 月 2 日" },
      ],
      tests: [
        { kind: 'normal', input: "2026-03-01 2026-03-04 3\nran 2026-03-01\nran 2026-03-02\nran 2026-03-03\nran 2026-03-04\n", output: "fresh", note: "沒有遺漏，也沒有改正" },
        { kind: 'error', input: "2026-03-01 2026-03-06 3\nran 2026-03-01\nran 2026-03-02\n", output: "2026-03-03 missing\n2026-03-04 missing\n2026-03-05 missing\n2026-03-06 missing\nstale: complete up to 2026-03-02", note: "排程停了，連續漏了四天" },
        { kind: 'edge', input: "2026-03-04 2026-03-08 3\nran 2026-03-04\nran 2026-03-05\nran 2026-03-06\nran 2026-03-07\nran 2026-03-08\nfixed 2026-02-28\n", output: "fresh", note: "改正的那天太早：只影響到 3 月 3 日，這裡沒有一天用到它" },
        { kind: 'edge', input: "2026-03-04 2026-03-08 3\nran 2026-03-04\nran 2026-03-05\nran 2026-03-06\nran 2026-03-07\nran 2026-03-08\nfixed 2026-03-01\nfixed 2026-03-08\n", output: "2026-03-04 corrected\nstale: complete up to nothing", note: "3 月 1 日剛好是 3 月 4 日往前數的第 3 天；今天的紀錄，明天才會用到" },
        { kind: 'edge', input: "2026-03-01 2026-03-03 3\nran 2026-03-01\nran 2026-03-02\nran 2026-03-02\nran 2026-03-03\nran 2026-03-03\nran 2026-03-03\n", output: "fresh", note: "同一天跑了兩次、三次，結果和跑一次相同" },
        { kind: 'normal', input: "2026-03-01 2026-03-05 3\nran 2026-03-01\nran 2026-03-02\nran 2026-03-03\nran 2026-03-04\nran 2026-03-05\nfixed 2026-03-01\nran 2026-03-02\nran 2026-03-03\n", output: "2026-03-04 corrected\nstale: complete up to 2026-03-03", note: "改正之後只重跑了兩天，還剩一天" },
        { kind: 'edge', input: "2026-03-01 2026-03-04 3\nfixed 2026-03-01\nran 2026-03-04\nran 2026-03-03\nran 2026-03-02\nran 2026-03-01\n", output: "fresh", note: "先改正、後寫入，寫進去的就是對的；執行的先後不照日期" },
        { kind: 'error', input: "2026-03-01 2026-03-01 90\n", output: "2026-03-01 missing\nstale: complete up to nothing", note: "只有一天，而且還沒有寫過" },
        { kind: 'error', input: "2026-12-30 2027-01-03 2\nran 2026-12-30\nran 2026-12-31\nran 2027-01-02\nran 2027-01-03\nfixed 2026-12-31\n", output: "2027-01-01 missing\n2027-01-02 corrected\nstale: complete up to 2026-12-31", note: "跨年：一天是漏掉的，一天是紀錄改正過的" },
        { kind: 'edge', input: "2024-02-28 2024-03-02 2\nran 2024-02-28\nran 2024-02-29\nran 2024-03-01\nran 2024-03-02\nfixed 2024-02-28\n", output: "2024-02-29 corrected\n2024-03-01 corrected\nstale: complete up to 2024-02-28", note: "閏年的 2 月 29 日也算一天" },
      ],
      hints: [
        '從第一天開始，每次加 `timedelta(days=1)`，一直走到今天。只看紀錄裡有的日期，就不會發現漏了哪一天。',
        '記下每一天最後一次寫好、最後一次改正，各是執行紀錄裡的第幾件事。要比的是：這一天寫好的先後，和它用到的那幾天改正的先後。',
        '常見錯誤（測資會抓到）：只重跑改正的那一天；把當天也算進前 N 天；不管先後，改正過就重跑；看到今天寫好了就說 `fresh`。',
      ],
      solution: { Python: code`import sys
from datetime import date, timedelta

lines = [line.split() for line in sys.stdin if line.strip()]
first, today = map(date.fromisoformat, lines[0][:2])
window = int(lines[0][2])
ran, fixed = {}, {}                             # 每一天最後一次寫好、最後一次改正，是紀錄裡的第幾件事
for n, (what, day) in enumerate(lines[1:]):
    (ran if what == "ran" else fixed)[date.fromisoformat(day)] = n

complete, broken, day = "nothing", False, first     # complete：從第一天起，連續不用跑到哪一天
while day <= today:
    used = [day - timedelta(days=k) for k in range(1, window + 1)]      # 前 window 天，當天不算
    if day not in ran:
        print(day, "missing")
        broken = True
    elif any(fixed.get(source, -1) > ran[day] for source in used):      # 寫好之後，用到的紀錄又改正過
        print(day, "corrected")
        broken = True
    if not broken:
        complete = day
    day += timedelta(days=1)

print(f"stale: complete up to {complete}" if broken else "fresh")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ops10-q-aside', prompt: '驗證時發現一筆日期不存在的紀錄。最好怎麼處理？',
      options: ['改成最接近的日期，繼續算', '直接刪掉，反正只有一筆', '讓整條管線當掉', '放到一旁並記下原因，其他照常'],
      answer: 3, explanation: '放到一旁，之後可以查原因、修好再補，也不會影響其他紀錄。自己猜一個日期會讓錯的資料看起來像對的；默默刪掉，就沒有人知道少了一筆；為了一筆紀錄停掉全部，其他特徵都會變舊。不合格的比例太高時，才該整批停下來。',
    },
    {
      id: 'ops10-q-batch-rule', prompt: '來源系統把「借 14 天」改成「借 2 週」，欄位裡的數字變成 2。哪一種檢查會發現？',
      options: ['檢查有沒有缺值', '比較整批的平均和平常的平均', '檢查是不是整數', '檢查是不是在 1 到 60 之間'],
      answer: 1, explanation: '2 有值、是整數，也在 1 到 60 之間，所以一筆一筆看全部合格。只有把整批放在一起，才會看到平均從 14 掉到 2 左右。這就是為什麼除了逐筆的規則，還要檢查分布。',
    },
    {
      id: 'ops10-q-leak', prompt: '模型測試時準確率很高，上線後卻很差。特徵「晚還次數」是用今天的完整紀錄算的。最可能的原因是什麼？',
      options: ['訓練資料用到了借書之後才發生的事', '線上的電腦比較慢，來不及算完', '晚還次數應該換成晚還天數', '訓練資料太多，模型記不住'],
      answer: 0, explanation: '用今天的紀錄去算過去的借書，會把後來的事也算進去，甚至包含這一次有沒有晚還，等於先看了答案。上線時未來還沒發生，這個線索就沒有了。電腦的速度不會改變答案；換成天數，同樣會洩漏；資料多通常是好事。',
    },
    {
      id: 'ops10-q-store', prompt: '特徵庫怎麼避免訓練和服務看到不同的數字？',
      options: ['它每次都重新訓練模型', '它讓線上的服務直接去讀訓練模型時用的那些檔案', '它只留一份定義，並存下每天的值給訓練查', '它自動修正兩邊不同的程式'],
      answer: 2, explanation: '偏差來自兩邊各寫一次。特徵庫只有一份定義，服務查最新的值，訓練查「那一天的值」，所以兩邊拿到的是同一個數字。它不負責訓練模型，也不會修正別人的程式；訓練用的大檔案對服務來說太慢，也只有過去的資料。',
    },
    {
      id: 'ops10-q-asof', prompt: '讀者在 3 月 30 日下午晚還了一本書。特徵庫每天清晨更新。要訓練 3 月 30 日上午的那次借書，應該用哪一個值？',
      options: ['3 月 30 日清晨算的值，不包含這次晚還', '3 月 31 日清晨算的值，資料比較完整', '今天最新的值', '兩天的平均'],
      answer: 0, explanation: '3 月 30 日上午，服務看到的就是當天清晨算的值，那時還不知道下午會晚還。訓練要重現服務當時看到的東西。用隔天或今天的值，都是拿未來的資料來訓練；平均則是一個服務從來沒看過的數字。',
    },
    {
      id: 'ops10-q-event-time', prompt: '借書機斷線，第 9 分鐘的借書在第 13 分鐘才送到。要數「0–10 分借出幾本」，應該怎麼算？',
      options: ['照送到的時間算在 10–20 分，前提是那一段還沒結算', '兩段各算半本', '照借書的時間算在 0–10 分，前提是那一段還沒結算', '一律不算，因為遲到了'],
      answer: 2, explanation: '問題問的是什麼時候借出，所以要看事件時間，不是送到的時間。只要多等一下再結算，遲到的事件還來得及算進去。算在 10–20 分，兩段都會錯；一律不算，會漏掉所有斷線的機器。真的超過等待的時間，才另外記下來。',
    },
    {
      id: 'ops10-q-stream', prompt: '哪一個特徵最需要用串流計算？',
      options: ['讀者過去一年總共借了幾本書', '讀者的年齡', '這本書的出版年份', '這張卡在最近 5 分鐘內刷了幾次'],
      answer: 3, explanation: '最近 5 分鐘的次數，等到明天才算就沒有用了，必須事件一到就更新。過去一年的本數，一天更新一次已經夠新；年齡和出版年份幾乎不會變。能用批次就先用批次，因為重跑和除錯都簡單得多。',
    },
    {
      id: 'ops10-q-rerun', prompt: '每天的排程把算好的特徵直接加到資料表的最後。昨天那次跑到一半失敗，修好後重跑一次。會發生什麼事？',
      options: ['什麼事都沒有，資料表會自動略過重複的', '失敗前已經寫進去的那些列會重複', '重跑一定會失敗', '只會少資料，不會多'],
      answer: 1, explanation: '第一次已經寫進去的列還在，重跑又全部寫一次，所以會重複，次數也就多算了。一般的資料表不會自動略過。改成先清掉那一天、再寫入那一天，並放在同一個交易裡，跑幾次結果都一樣。',
    },
  ],
};
