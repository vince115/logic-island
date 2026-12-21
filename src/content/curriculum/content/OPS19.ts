import type { LessonContent } from '../schema';
import type { SloScenario } from '@/lib/devops/slo';

const code = String.raw;

/**
 * OPS19 SLO 與容量規劃 (python-code and one D6 error budget; docs/curriculum/OPS5_ENGINES.md §2). Two questions about the parcel
 * service's assistant: how good is good enough, and how many servers that takes some weeks from now. SLI, SLO, error budget and burn
 * rates are KUB14's and are only recalled; scaling in minutes is OPS08's; measuring one server under load is OPS07's. New here: what
 * an AI service has to settle first, percentiles that cannot be averaged, a quality goal that needs a number of graded answers, the
 * budget one bad release may use, and a forecast with the order's lead time. All traffic, prices and speeds are made up.
 * tests/curriculum-code.test.ts runs the programs; tests/ops19-numbers.test.ts holds the text's numbers against them.
 */

/**
 * The first 20 days (480 hours) of a 30-day window, 6,000 chats an hour, target 99.5%: budget 4,320,000 × 0.5% = 21,600. Failures
 * 15 ± 5 an hour (7,284 in all); the provider's outage in hours 130–132 adds 3 × 1,272, a bad release in hour 301 adds 3,600.
 * Together 14,700, the number the release program starts from.
 */
const budget: SloScenario = {
  service: '包裹客服的問答助理', sli: '沒有出錯，也沒有逾時的問答', bucketMinutes: 60, buckets: 480,
  total: { shape: { seed: 1901, baseline: 6000 } },
  bad: { shape: { seed: 1902, baseline: 15, noise: 5, changes: [{ kind: 'spike', at: 130, minutes: 3, delta: 1272 }, { kind: 'spike', at: 301, minutes: 1, delta: 3600 }] } },
  objective: { targetPermyriad: 9950, windowMinutes: 43200, windowTotal: 4_320_000 },
  incidents: [
    { id: 'machine', label: '一台 GPU 機器故障，部分問答逾時', start: 130, end: 133 },
    { id: 'release', label: '新版的提示讓六成的問答出錯，一小時後換回來', start: 301, end: 302 },
  ],
  alerts: [{ id: 'fast', label: '快速消耗：1 小時的消耗率 ≥ 14.4（呼叫值班）', longMinutes: 60, shortMinutes: 60, factorTenths: 144, severity: 'critical' }],
};

export const OPS19: LessonContent = {
  lessonId: 'OPS19',
  motivation: '包裹客服的問答助理越來越多人用，最忙的一小時有 12,400 次問答，十一週前只有 8,200 次。主管問了三個問題：現在做得夠好嗎？下週的新版本可以發布嗎？現在有 4 台 GPU 機器，十二週後要幾台？「應該可以」不是答案。本課把「夠好」寫成數字，用剩下的預算決定怎麼發布，再從流量的成長算出要幾台、什麼時候訂、要花多少錢。',
  sections: [
    {
      id: 'ops19-good', title: '先說好，什麼叫做「好」',
      blocks: [
        { type: 'p', text: '先複習三個詞。SLI 是好的次數占全部的比例；SLO 是這個比例的目標；目標以外、允許失敗的那一小部分，叫做錯誤預算。「SLI、SLO 與 SLA」（KUB14）有完整的說明，沒有學過也可以先往下讀。AI 助理至少要訂三個目標：' },
        { type: 'table', head: ['看什麼', '怎樣算好', '本課的目標', '多久知道'], rows: [
          ['可用性', '沒有出錯，也沒有逾時', '99.5%', '馬上'],
          ['延遲', '2 秒內看到第一個字', '95%', '馬上'],
          ['品質', '抽樣評分時答對', '高於 90%', '評分之後，通常晚幾天'],
        ] },
        { type: 'p', text: '每個目標都要寫明看多久，本課看 30 天。和一般的 API 比起來，還有幾件事要先說好，不然數字會騙人：' },
        { type: 'list', items: [
          '延遲分成兩段：等第一個字，以及之後每個字有多快（OPS07）。回答越長，全部的時間就越長，所以不要只訂「幾秒內答完」。',
          '「抱歉，我不知道」沒有出錯，也很快。如果每一題都這樣回答，可用性和延遲都是 100%，客人卻什麼也沒得到。所以另外記「沒有回答的比例」，比平常高就去查。',
          '看到回答之後才按停止，不算失敗。等了超過 2 秒，還沒看到第一個字就按停止，延遲算沒有達到。這種規則要事先寫好，不要等到數字不好看才決定。',
          '如果用別人的模型，供應商故障也算在自己的目標裡，因為客人得不到回答。只靠一家供應商時，你的可用性很難比它高；有備援（OPS03）才有機會。',
        ] },
        { type: 'callout', tone: 'note', title: '目標不是越高越好', text: '從 99.5% 改成 99.9%，允許失敗的次數只剩五分之一。發布要更小心，機器要更多。如果客人感覺不出差別，這些錢和時間可以用在別的地方。' },
      ],
    },
    {
      id: 'ops19-p95', title: '百分位不能平均',
      blocks: [
        { type: 'p', text: '「95% 的客人 2 秒內看到第一個字」，也就是 p95 不超過 2 秒。助理有三台機器，每一台都記了自己這一小時的 p95。想知道全部客人的 p95，可以把三個數字平均嗎？' },
        { type: 'example', id: 'ops19-e-percentile' },
        { type: 'p', text: '三個 p95 平均是 3.0 秒，看起來沒有達到目標。把每一次問答放在一起算，其實是 1.6 秒。平均把三台看成一樣重要，但 C 只有 9.1% 的流量。照流量加權也不對，會得到 2.0 秒，因為百分位不是總和，不能拆開來再加回去。' },
        { type: 'p', text: '可是只看全部的 1.6 秒，又會漏掉壞掉的那一台：問到 C 的客人，有四成要等 6 秒。所以兩個都要看：全部一起算，決定有沒有達到目標；每一台分開算，決定要去修哪裡。' },
        { type: 'p', text: '最省事的做法，是改記「2 秒內看到第一個字的有幾次」。次數可以直接相加，三台、二十四小時、一整個月都能合併：5,300 ÷ 5,500 = 96.4%，達到 95% 的目標。' },
      ],
    },
    {
      id: 'ops19-quality', title: '品質的目標，要連題數一起寫',
      blocks: [
        { type: 'p', text: '有沒有出錯，每一次都知道。答得對不對，只能抽一些來評分，例如「資料漂移與品質監控」（OPS14）每週抽 200 題。抽到哪幾題有運氣的成分，所以目標是高於 90% 時，只評 200 題、看到 92%，還不能說達到：' },
        { type: 'example', id: 'ops19-e-quality' },
        { type: 'p', text: '同樣是 92%，只有 200 題時，真正的答對率大約在 87.4% 到 95.0% 之間，也可能低於 90%，所以看不出來。800 題差一點點，3,200 題才夠清楚。剛好 92% 時，大約要 865 題才能說高於 90%。但是每次抽到的比例會上下變動：真正的答對率就算是 92%，評 865 題也只有大約一半的機會說得出「達到」，所以要多評一些。反過來，200 題只答對 84%，就已經能說沒有達到。' },
        { type: 'callout', tone: 'note', title: '程式裡的範圍是什麼', text: 'OPS11 用標準誤估計誤差有多大。這裡用的是 95% 的 Wilson 區間，在題數不多、或比例接近 100% 時比較準。95% 的意思是：用同樣的方法抽很多次，大約 95% 的範圍會包含真正的答對率。' },
        { type: 'p', text: '所以答案有三種：達到、沒有達到、還看不出來。「還看不出來」要照實寫，不能當成達到。規則也要先寫好，例如「合併最近五週，共 1,000 題」。合併的數字反應比較慢，每週的分數還是要看。不要一直加題目，加到出現想要的答案才停；中間換過提示或模型，換之前與換之後的題目也不能合在一起。' },
        { type: 'p', text: '品質不要和可用性共用一份錯誤預算。一個是每一次都數得到，一個是抽樣估計的，而且晚幾天才知道。品質沒有達到時，另外訂一條規則，例如先停新功能，查出原因再說。' },
      ],
    },
    {
      id: 'ops19-release', title: '用錯誤預算決定怎麼發布',
      blocks: [
        { type: 'p', text: '可用性的目標是 99.5%。一個月預計 4,320,000 次問答（本課另外設定的流量，和 OPS16、OPS18 的例子不同），最多可以有 21,600 次失敗。下面是這個月的前 20 天（示意資料），一格是一小時，可以一格一格往後看：' },
        { type: 'example', id: 'ops19-budget' },
        { type: 'p', text: '20 天用掉了 14,700 次，還剩 31.9%。機器故障三小時，多了 3,816 次失敗；壞的發布一小時，多了 3,600 次。平常零零星星的失敗，加起來卻有 7,284 次，比任何一件事故都多。想省下預算，不能只盯著事故。' },
        { type: 'p', text: '前 20 天的比例是 99.490%，暫時低於目標。剩下十天如果一切正常，整個月會是 99.576%，仍然達到。所以要看的是整個月的預算，不是到今天為止的比例。' },
        { type: 'p', text: '剩下的 6,900 次，也不能全部拿來冒險，因為平常的失敗還會繼續發生。下面先把它扣掉，再算一次壞的發布會用掉多少：' },
        { type: 'example', id: 'ops19-e-release' },
        { type: 'p', text: '最多能冒險的是 3,300 次。一次換給所有人，壞掉就用掉 1,200 次，只夠兩次。先開 5% 的金絲雀發布（OPS06），同樣壞 20 分鐘只用掉 60 次。不過流量小，看出問題也比較慢：5% 的流量，20 分鐘只有 100 次問答。六成失敗很明顯，只壞一點點的版本要觀察更久。六成失敗、20 分鐘換回來是假設；自己的數字，要從以前的事故量出來。' },
        { type: 'p', text: '3,300 次是上限，不要全部用完。這個月的機器故障就用掉了 3,816 次；再來一次，就算都不發布，整個月也會超過。下面是一種事先談好的規則：' },
        { type: 'table', head: ['扣掉平常的失敗之後', '新功能', '修正錯誤的發布'], rows: [
          ['夠 25% 的流量壞一次', '可以從 25% 開始', '可以從 25% 開始'],
          ['只夠 5% 的流量壞一次', '先開 5%，確認沒問題才放大', '先開 5%，確認沒問題才放大'],
          ['連 5% 都不夠', '先等，把時間用來修可靠度', '還是要發布：先開 5%，有人在場看著'],
        ] },
        { type: 'p', text: '門檻由產品、開發與維運事先談好。KUB14 用「還剩百分之幾」來分，它的例子在剩 25% 到 50% 時只發小變更，比這裡嚴格。選哪一種都可以，但要在出事之前選好。' },
        { type: 'callout', tone: 'warning', title: '預算很多，不代表回答是對的', text: '說錯話不會算進這份預算（OPS18），這張表只管失敗的次數。改提示或換模型時，預算再多也先開 5%，看過回答再放大。' },
      ],
    },
    {
      id: 'ops19-forecast', title: '預測幾週後的尖峰，提早訂機器',
      blocks: [
        { type: 'p', text: '自動擴展（OPS08）可以在幾分鐘內多開機器，前提是拿得到機器。GPU 常常要提早幾週訂，雲端也有使用的上限；用別人的 API，要提早申請的是每分鐘能用多少。所以還要看得更遠，而且要看每週最忙的那一小時，不是平均：' },
        { type: 'example', id: 'ops19-e-forecast' },
        { type: 'p', text: '兩種算法看的是同樣兩個數字：第 1 週與第 12 週。一種是每週多 382 次，一種是每週多 3.8%。四週後差不多；十二週後是 16,982 與 19,470；二十六週後是 22,327 與 32,957。哪一種對，現在還看不出來。把兩個都寫進計畫，過幾週拿真正的數字再比一次。' },
        { type: 'callout', tone: 'warning', title: '只用頭尾兩週，很容易被一週帶走', text: '中間的十週完全沒有用到，那些數字再怎麼變，預測都一樣。如果特別忙的剛好是最後一週，例如特賣的 14,400 次，十二週後的預測就從 16,982 變成 21,164。特賣與年節要另外估，不要混進平常的成長。只有十二週的資料，也看不到一年一次的節日。' },
        { type: 'p', text: '知道哪一週會不夠，再往前推交貨的時間，就是最晚要訂的那一週。假設現在的 4 台，每小時 14,000 次以內達得到目標（下一節說明怎麼試出來），交貨要 4 週。每週多 382 次，第 5 週會不夠，第 1 週就要訂；每週多 3.8%，第 4 週就不夠，現在就要訂。兩種不一樣時，照早的那一個準備，不要等到排隊的人變多才訂。' },
      ],
    },
    {
      id: 'ops19-capacity', title: '要幾台：照目標算，不是照最大的量算',
      blocks: [
        { type: 'p', text: '假設一台同時回答 8 位客人，每次平均 6 秒，一小時最多回答 4,800 次。那麼十二週後的 16,982 次，16,982 ÷ 4,800 = 3.54，4 台就夠了嗎？客人不會排好隊，每隔一樣久來一位。下面模擬四個小時，看 95% 的客人多久輪到：' },
        { type: 'example', id: 'ops19-e-capacity' },
        { type: 'p', text: '每小時 16,982 次，4 台有 88% 的時間都在忙，只要連續來幾位就要排隊。目標是 2 秒內輪到，4 台剛好在邊緣：換 20 組隨機的到達時間，有 7 組超過 2 秒。目標改成 0.5 秒，就要 5 台。再加一台備用，壞掉一台時仍然達到目標，一共 6 台。上一節的 14,000 次，也是用這個程式和 0.5 秒的目標試出來的：同樣 4 台、換 20 組到達時間，14,000 次每一組都達到，15,000 次有 15 組沒有達到。' },
        { type: 'p', text: '本課的目標是 2 秒內看到第一個字，為什麼要 0.5 秒內輪到？因為輪到之後，模型還要先讀完問題，才寫得出第一個字。輪到的時間，只能用掉 2 秒裡的一小部分。' },
        { type: 'p', text: '目標因此有了價錢。同樣的流量，2 秒、不留備用，4 台一小時 180 元；0.5 秒、留一台備用，6 台一小時 270 元。整個月都開著的話，多 64,800 元。' },
        { type: 'callout', tone: 'warning', title: '模擬只告訴你從幾台開始量', text: '客人隨機到達、每次 3 到 9 秒、一台固定 8 位，都是假設。真正的容量要用壓力測試確認（OPS07）：用接近真實長度的問答，一級一級加流量，量出每一種台數的 p95，再決定要幾台。' },
        { type: 'p', text: '回到主管的問題。以 0.5 秒為目標，再加一台備用，兩種預測分別要 6 台與 7 台。現在有 4 台，所以要多訂 2 到 3 台。可以先訂 2 台，過幾週看了真正的流量，再決定第三台，前提是那時候訂還來得及。現在的 12,400 次也要 4 台才達得到目標，所以今天其實已經沒有備用了。' },
      ],
    },
    {
      id: 'ops19-trade', title: '太貴的時候，可以換什麼',
      blocks: [
        { type: 'p', text: '算出來的錢超過預算時，不要偷偷拿掉備用的那一台。把選項和代價列出來，讓訂目標的人一起選：' },
        { type: 'table', head: ['做法', '省在哪裡', '代價'], rows: [
          ['放寬延遲的目標', '少一台機器', '尖峰時客人等比較久，忙一點就不穩'],
          ['不急的工作分批，離峰再做（OPS16）', '尖峰變低', '結果晚幾個小時才有'],
          ['簡單的問題交給小模型（OPS16）', '回答比較快，一台能服務更多人', '要另外確認品質'],
          ['尖峰時分一些給外部的供應商（OPS03）', '不必為了幾個小時買機器', '那幾個小時單價可能較高，資料也會送到別家'],
          ['不留備用', '少一台機器', '壞一台，尖峰時就達不到目標'],
        ] },
        { type: 'p', text: '最後把決定寫成一頁：三個目標、用哪一種預測、要幾台和為什麼、哪一週要訂、哪一天再看一次。一年後換了人，也看得懂當初怎麼算的。' },
      ],
    },
  ],
  examples: [
    { id: 'ops19-e-percentile', title: '三台機器的 p95，平均起來對嗎', description: '三台機器一小時的等待時間，都是虛構的。', code: { Python: code`import math

# 虛構：三台機器一小時的問答，(第一個字等幾秒, 幾次)。C 這一台快壞了
SERVERS = {"A": [(0.8, 2300), (1.5, 200)],
           "B": [(0.9, 2250), (1.6, 250)],
           "C": [(1.2, 300), (6.0, 200)]}
TARGET = 2.0                                     # 目標：2 秒內看到第一個字

def p95(rows):
    """由快到慢排好，走到第 95% 的那一次，看它等了幾秒。"""
    need = math.ceil(sum(count for _, count in rows) * 0.95)
    for seconds, count in sorted(rows):
        need -= count
        if need <= 0:
            return seconds

everything = [row for rows in SERVERS.values() for row in rows]
total = sum(count for _, count in everything)
good_all = 0
for name, rows in SERVERS.items():
    count = sum(c for _, c in rows)
    good = sum(c for seconds, c in rows if seconds <= TARGET)
    good_all += good
    print(f"{name}: {count / total:.1%} of the traffic, p95 {p95(rows)} s, within {TARGET} s {good / count:.1%}")
print(f"average of the three p95: {sum(p95(rows) for rows in SERVERS.values()) / 3:.1f} s")
print(f"p95 of all answers: {p95(everything)} s")
print(f"within {TARGET} s, all answers: {good_all / total:.1%}")` }, output: "A: 45.5% of the traffic, p95 1.5 s, within 2.0 s 100.0%\nB: 45.5% of the traffic, p95 1.6 s, within 2.0 s 100.0%\nC: 9.1% of the traffic, p95 6.0 s, within 2.0 s 60.0%\naverage of the three p95: 3.0 s\np95 of all answers: 1.6 s\nwithin 2.0 s, all answers: 96.4%" },
    { id: 'ops19-e-quality', title: '同樣 92%，評幾題才能說達到', description: '題數與答對的題數都是虛構的，最後兩行是沒有達到的例子。', code: { Python: code`from math import sqrt

GOAL = 0.90                                      # 目標：答對的比例高於 90%

def likely(right, graded):
    """真正的答對率大概落在哪裡（95% 的 Wilson 區間）。"""
    z, p = 1.96, right / graded
    middle = (p + z * z / (2 * graded)) / (1 + z * z / graded)
    half = z * sqrt(p * (1 - p) / graded + z * z / (4 * graded ** 2)) / (1 + z * z / graded)
    return middle - half, middle + half

for right, graded in [(184, 200), (736, 800), (2944, 3200), (168, 200), (2752, 3200)]:
    low, high = likely(right, graded)
    verdict = "met" if low >= GOAL else "missed" if high < GOAL else "cannot tell yet"
    print(f"{right} of {graded}: {right / graded:.1%}, likely {low:.1%} to {high:.1%}: {verdict}")` }, output: "184 of 200: 92.0%, likely 87.4% to 95.0%: cannot tell yet\n736 of 800: 92.0%, likely 89.9% to 93.7%: cannot tell yet\n2944 of 3200: 92.0%, likely 91.0% to 92.9%: met\n168 of 200: 84.0%, likely 78.3% to 88.4%: missed\n2752 of 3200: 86.0%, likely 84.8% to 87.2%: missed" },
    { id: 'ops19-e-release', title: '一次壞的發布，用掉多少預算', description: '已經用掉的次數和上面的圖相同；失敗的比例與時間是假設。', code: { Python: code`A_DAY, DAYS = 144000, 30                         # 虛構：一天幾次問答
BUDGET = A_DAY * DAYS * 5 // 1000                # 目標 99.5%：一個月最多 0.5% 可以失敗
USED, USUAL, DAYS_LEFT = 14700, 360, 10          # 已經用掉的、平常一天失敗幾次、還剩幾天
FAILING, MINUTES = 60, 20                        # 假設壞的一版有 60% 失敗，20 分鐘後換回來

left = BUDGET - USED
room = left - USUAL * DAYS_LEFT                  # 平常的失敗，之後十天還是會發生
print(f"budget {BUDGET:,}, used {USED:,}, left {left:,}")
print(f"usual failures until the end of the month {USUAL * DAYS_LEFT:,}, so releases may use {room:,}")
for share in (100, 25, 5):
    cost = A_DAY * MINUTES * FAILING * share // (1440 * 100 * 100)
    print(f"one bad release to {share:>3}% of the traffic: {cost:>5,} failures, "
          f"{cost / BUDGET:.1%} of the budget, room for {room // cost}")` }, output: "budget 21,600, used 14,700, left 6,900\nusual failures until the end of the month 3,600, so releases may use 3,300\none bad release to 100% of the traffic: 1,200 failures, 5.6% of the budget, room for 2\none bad release to  25% of the traffic:   300 failures, 1.4% of the budget, room for 11\none bad release to   5% of the traffic:    60 failures, 0.3% of the budget, room for 55" },
    { id: 'ops19-e-forecast', title: '十二週的尖峰，往後看多遠', description: '每週最忙那一小時的次數是虛構的。', code: { Python: code`# 虛構：過去 12 週，每週最忙的那一小時有幾次
WEEKS = [8200, 8600, 8500, 9100, 9400, 9900, 9800, 10500, 11000, 11300, 11900, 12400]
first, last, steps = WEEKS[0], WEEKS[-1], len(WEEKS) - 1     # 只用頭尾兩週，中間的都沒有用到

more = (last - first) / steps                    # 每週多幾次
times = (last / first) ** (1 / steps)            # 每週變成幾倍
print(f"about {more:.0f} more each week, or {times - 1:.1%} more each week")
for ahead in (4, 12, 26):
    print(f"in {ahead:>2} weeks: {last + more * ahead:>6,.0f} or {last * times ** ahead:>6,.0f}")

spike = WEEKS[:-1] + [14400]                     # 如果最後一週剛好有一場特賣
more = (spike[-1] - first) / steps
print(f"if the last week was a sale: {spike[-1] + more * 12:,.0f} in 12 weeks")` }, output: "about 382 more each week, or 3.8% more each week\nin  4 weeks: 13,927 or 14,412\nin 12 weeks: 16,982 or 19,470\nin 26 weeks: 22,327 or 32,957\nif the last week was a sale: 21,164 in 12 weeks" },
    { id: 'ops19-e-capacity', title: '模擬排隊：每一種目標要幾台', description: '流量是現在的尖峰，以及上一個程式的兩種預測。亂數種子固定，每次執行的結果相同；到達與回答的時間都是假設。', code: { Python: code`import heapq
import random

PLACES, SECONDS = 8, (3, 9)                      # 假設：一台同時回答 8 位，每次回答 3 到 9 秒
PRICE = 45                                       # 虛構：一台一小時幾元
LIMITS = (2, 0.5)                                # 目標：95% 的客人在幾秒內輪到

def wait95(servers, per_hour, seed=19):
    """模擬四個小時，回傳 95% 的客人最多等幾秒。客人隨機到達，這也是假設。"""
    rng, free, now, waits = random.Random(seed), [0.0] * (servers * PLACES), 0.0, []
    while now < 4 * 3600:
        now += rng.expovariate(per_hour / 3600)
        start = max(now, heapq.heappop(free))    # 最早空出來的位子
        waits.append(start - now)
        heapq.heappush(free, start + rng.uniform(*SECONDS))
    return sorted(waits)[int(len(waits) * 0.95)]

one_server = PLACES * 3600 * 2 // sum(SECONDS)   # 平均一次 6 秒，一台一小時最多答幾次
print(f"one server answers at most {one_server:,} an hour")
for per_hour in (12400, 16982, 19470):
    servers = least = -(-per_hour // one_server)  # 無條件進位
    needed = []
    for limit in LIMITS:
        while wait95(servers, per_hour) > limit:
            servers += 1
        needed.append(servers)
    print(f"{per_hour:,} an hour: by throughput {least}, " +
          ", ".join(f"wait {limit} s {n}" for limit, n in zip(LIMITS, needed)) +
          f", one spare {servers + 1} = {(servers + 1) * PRICE} yuan an hour")` }, output: "one server answers at most 4,800 an hour\n12,400 an hour: by throughput 3, wait 2 s 3, wait 0.5 s 4, one spare 5 = 225 yuan an hour\n16,982 an hour: by throughput 4, wait 2 s 4, wait 0.5 s 5, one spare 6 = 270 yuan an hour\n19,470 an hour: by throughput 5, wait 2 s 5, wait 0.5 s 6, one spare 7 = 315 yuan an hour" },
  ],
  exercises: [
    {
      id: 'ops19-x-sli', title: '整體達到了，哪一台沒有',
      statement: '每台機器記下一小時有幾次問答、其中幾次在時間內看到第一個字。算出每一台與全部一起的比例，再判斷有沒有達到目標。',
      inputFormat: '第一行是目標，整數的百分比。其餘每行一台機器：`名稱 次數 時間內的次數`。',
      outputFormat: '每台一行：`名稱: 時間內的次數 of 次數, 比例, 結果`。比例是百分比，四捨五入到小數一位；結果是 `met` 或 `missed`。沒有流量的印 `名稱: no traffic`。最後一行是全部一起，名稱寫 `all`；全部都沒有流量時，也是印 `all: no traffic`。',
      constraints: ['剛好等於目標算達到', '判斷要用次數比較，不要用四捨五入之後的比例'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "95\nA 2500 2500\nB 2500 2500\nC 500 300\n", output: "A: 2500 of 2500, 100.0%, met\nB: 2500 of 2500, 100.0%, met\nC: 300 of 500, 60.0%, missed\nall: 5300 of 5500, 96.4%, met", note: '整體達到 95%，C 卻只有 60%。只看整體，就不會去修 C' },
        { kind: 'edge', input: "95\ngpu1 10000 9496\ngpu2 400 400\n", output: "gpu1: 9496 of 10000, 95.0%, missed\ngpu2: 400 of 400, 100.0%, met\nall: 9896 of 10400, 95.2%, met", note: 'gpu1 是 94.96%，印出來是 95.0%，其實沒有達到' },
      ],
      tests: [
        { kind: 'normal', input: "95\nbig 9000 8400\nsmall 100 100\n", output: "big: 8400 of 9000, 93.3%, missed\nsmall: 100 of 100, 100.0%, met\nall: 8500 of 9100, 93.4%, missed", note: '流量大的那一台沒有達到。把兩個比例平均會變成 96.7%' },
        { kind: 'edge', input: "90\nold 2000 1800\nnew 0 0\n", output: "old: 1800 of 2000, 90.0%, met\nnew: no traffic\nall: 1800 of 2000, 90.0%, met", note: '剛好等於目標算達到；剛加入的機器還沒有流量' },
        { kind: 'error', input: "99\nspare 0 0\n", output: "spare: no traffic\nall: no traffic", note: '全部都沒有流量，不能算成 0% 或 100%' },
        { kind: 'normal', input: "99\nA 120000 119500\nB 80000 78900\nC 40000 39990\n", output: "A: 119500 of 120000, 99.6%, met\nB: 78900 of 80000, 98.6%, missed\nC: 39990 of 40000, 100.0%, met\nall: 238390 of 240000, 99.3%, met", note: '三台的流量差很多' },
      ],
      hints: [
        '全部一起的比例，是先把次數加起來再除，不是把比例平均。',
        '`時間內的次數 * 100 >= 目標 * 次數` 只用整數，不會有小數的誤差。',
        '常見錯誤（測資會抓到）：把每一台的比例平均；用印出來的 95.0% 去比較；沒有流量時除以 0。',
      ],
      solution: { Python: code`target = int(input())
machines = []
while True:
    try:
        name, count, good = input().split()
    except EOFError:
        break
    machines.append((name, int(count), int(good)))

def result(name, count, good):
    if count == 0:
        return f"{name}: no traffic"
    word = "met" if good * 100 >= target * count else "missed"
    return f"{name}: {good} of {count}, {good / count:.1%}, {word}"

for machine in machines:
    print(result(*machine))
print(result("all", sum(m[1] for m in machines), sum(m[2] for m in machines)))` },
      judge: 'none',
    },
    {
      id: 'ops19-x-graded', title: '達到、沒有達到，還是看不出來',
      statement: '每個主題每週抽一些問答來評分。把最近幾週的題目合在一起，算出真正的答對率大約在哪個範圍：整個範圍都不低於目標，就是達到；整個範圍都低於目標，就是沒有達到；其他是還看不出來。範圍的算法和範例程式相同：p 是答對的比例，n 是題數，z 是 1.96；中間 = (p + z² ÷ 2n) ÷ (1 + z² ÷ n)，一半的寬度 = z × √(p(1 − p) ÷ n + z² ÷ 4n²) ÷ (1 + z² ÷ n)。',
      inputFormat: '第一行三個整數：目標（百分比）、要合併最近幾週、有幾個主題。接著每行一個主題：名稱，再由舊到新寫每週的 `答對/題數`。沒有評分的那一週寫 `-`。',
      outputFormat: '每個主題一行：`名稱: 答對 of 題數, 結果`，結果是 `met`、`missed` 或 `cannot tell yet`。最近幾週都沒有評分時，印 `名稱: not graded`。',
      constraints: ['沒有評分的那一週也算一週，但不加任何題數', '每個主題至少有要合併的那麼多週'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "90 5 3\ntracking 190/200 184/200 187/200 182/200 186/200\nrefund 184/200\naddress 160/200 166/200 - 170/200 168/200\n", output: "tracking: 929 of 1000, met\nrefund: 184 of 200, cannot tell yet\naddress: 664 of 800, missed", note: 'refund 只評了一週：92.0% 高於目標，題數卻不夠，還不能說達到' },
        { kind: 'edge', input: "90 2 2\nrefund 150/200 186/200 190/200\nnew - -\n", output: "refund: 376 of 400, met\nnew: not graded", note: '只看最近兩週，第一週的 150 不算；new 還沒有人評' },
      ],
      tests: [
        { kind: 'normal', input: "90 3 1\nother 20/20 20/20 340/400\n", output: "other: 380 of 440, missed", note: '每週的題數不同，要先加起來，不能平均三個比例' },
        { kind: 'edge', input: "90 1 2\na 796/865\nb 795/865\n", output: "a: 796 of 865, met\nb: 795 of 865, cannot tell yet", note: '只差一題，一個剛好看得出來，一個還不行' },
        { kind: 'edge', input: "90 2 1\nvisa 199/200 - -\n", output: "visa: not graded", note: '最近兩週都沒有評，更早的分數不能拿來用' },
        { kind: 'edge', input: "90 3 1\nrefund 188/200 - 190/200\n", output: "refund: 378 of 400, met", note: '沒有評的那一週不是 0 分' },
        { kind: 'normal', input: "80 4 2\nlong 150/200 160/200 155/200 150/200\nshort 45/50 44/50 47/50 46/50\n", output: "long: 615 of 800, missed\nshort: 182 of 200, met", note: '目標換成 80%' },
      ],
      hints: [
        '`cells[-weeks:]` 是最近的幾週。',
        '先把答對與題數各自加起來，最後才除。',
        '常見錯誤（測資會抓到）：把沒有評分的那一週當成 0 分；用了更早的分數；只看比例有沒有超過目標。',
      ],
      solution: { Python: code`from math import sqrt

def likely(right, graded):
    z, p = 1.96, right / graded
    middle = (p + z * z / (2 * graded)) / (1 + z * z / graded)
    half = z * sqrt(p * (1 - p) / graded + z * z / (4 * graded ** 2)) / (1 + z * z / graded)
    return middle - half, middle + half

goal, weeks, topics = map(int, input().split())
for _ in range(topics):
    name, *cells = input().split()
    right = graded = 0
    for cell in cells[-weeks:]:
        if cell != "-":
            a, b = cell.split("/")
            right += int(a)
            graded += int(b)
    if graded == 0:
        print(f"{name}: not graded")
        continue
    low, high = likely(right, graded)
    word = "met" if low * 100 >= goal else "missed" if high * 100 < goal else "cannot tell yet"
    print(f"{name}: {right} of {graded}, {word}")` },
      judge: 'none',
    },
    {
      id: 'ops19-x-release', title: '這次發布，從多少流量開始',
      statement: '先算出可以冒險的次數：預算 − 已經用掉的 − 平常每天的失敗 × 剩下的天數。接著依序決定每一次發布：夠 25% 的流量壞一次，就從 25% 開始；不夠就看 5%；連 5% 都不夠，新功能要等，修正錯誤的發布仍然先開 5%。決定發布之後，把可能用掉的次數先扣掉，再看下一次。',
      inputFormat: '第一行六個整數：一天幾次問答、預算、已經用掉的、平常一天失敗幾次、剩下幾天、有幾次發布。接著每行一次發布：`名稱 種類 失敗的百分比 幾分鐘後換回來`，種類是 `feature` 或 `fix`。',
      outputFormat: '第一行 `room 可以冒險的次數`，可能是負的。每次發布一行：`名稱: start with 比例%, 次數 at risk, room 扣掉之後的次數`，或 `名稱: wait`。',
      constraints: ['可能用掉的次數 = 一天的次數 × 分鐘 × 失敗的百分比 × 流量的百分比 ÷ (1440 × 100 × 100)，無條件捨去', '剛好等於可以冒險的次數，也算夠'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "144000 21600 14700 360 10 3\nnew_prompt feature 60 20\nnew_model feature 60 240\nnew_index feature 100 720\n", output: "room 3300\nnew_prompt: start with 25%, 300 at risk, room 3000\nnew_model: start with 5%, 720 at risk, room 2280\nnew_index: wait", note: '三次發布依序決定，前面留下的風險要先扣掉' },
        { kind: 'edge', input: "144000 21600 21000 360 10 2\nnew_tone feature 60 20\ntimeout_fix fix 60 20\n", output: "room -3000\nnew_tone: wait\ntimeout_fix: start with 5%, 60 at risk, room -3060", note: '預算不夠了：新功能要等，修正錯誤的發布還是先開 5%' },
      ],
      tests: [
        { kind: 'normal', input: "144000 21600 17000 360 12 2\nnew_prompt feature 60 20\nnew_tone feature 60 20\n", output: "room 280\nnew_prompt: start with 5%, 60 at risk, room 220\nnew_tone: start with 5%, 60 at risk, room 160", note: '扣掉平常的失敗之後，只夠先開 5%' },
        { kind: 'edge', input: "144000 21600 20700 60 10 2\nfirst feature 60 20\nsecond feature 60 20\n", output: "room 300\nfirst: start with 25%, 300 at risk, room 0\nsecond: wait", note: '剛好用完也可以，再來就要等' },
        { kind: 'edge', input: "144000 21600 20940 60 5 3\nfirst feature 60 20\nsecond feature 60 20\nthird feature 60 20\n", output: "room 360\nfirst: start with 25%, 300 at risk, room 60\nsecond: start with 5%, 60 at risk, room 0\nthird: wait", note: '第一次 25%，剩下的只夠第二次開 5%，第三次要等' },
        { kind: 'normal', input: "144000 21600 10000 360 10 2\nretry_fix fix 30 60\nnew_prompt feature 60 20\n", output: "room 8000\nretry_fix: start with 25%, 450 at risk, room 7550\nnew_prompt: start with 25%, 300 at risk, room 7250", note: '預算還夠時，修正也可以從 25% 開始' },
      ],
      hints: [
        '先乘完，最後才用 `//` 除一次，才不會多捨去。',
        '`for … else` 的 `else`，只有在迴圈沒有遇到 `break` 時才會執行。',
        '常見錯誤（測資會抓到）：忘了平常的失敗還會發生；決定之後沒有扣掉；預算不夠時連修正也擋下來。',
      ],
      solution: { Python: code`a_day, budget, used, usual, days_left, count = map(int, input().split())
room = budget - used - usual * days_left
print(f"room {room}")
for _ in range(count):
    name, kind, failing, minutes = input().split()
    for share in (25, 5):
        cost = a_day * int(minutes) * int(failing) * share // (1440 * 100 * 100)
        if cost <= room or kind == "fix" and share == 5:
            room -= cost
            print(f"{name}: start with {share}%, {cost} at risk, room {room}")
            break
    else:
        print(f"{name}: wait")` },
      judge: 'none',
    },
    {
      id: 'ops19-x-order', title: '最晚哪一週要訂機器',
      statement: '由最近幾週的尖峰，算出每週平均多幾次：（最後一週 − 第一週）÷ 中間增加了幾次。現在是第 0 週，尖峰是最後那個數字。從第 0 週往後看，找出第一個超過容量的週次，再往前推交貨要幾週。備用的機器不算進容量。',
      inputFormat: '第一行四個整數：一台一小時能回答幾次（壓力測試量到、還達得到目標的次數）、現在有幾台、其中幾台是備用、交貨要幾週。第二行是每週的尖峰，由舊到新，至少兩個。',
      outputFormat: '第一行 `每週多幾次 more each week, room for 容量`。第二行 `week 週次: 那一週的尖峰 is too many, N servers needed`，N 包含備用。第三行 `order by week 週次`，現在就要訂是第 0 週；已經來不及時印 `order now, N weeks late`。看到第 52 週都夠，第二行印 `enough for a year`，沒有第三行。',
      constraints: ['剛好等於容量還夠', '每週多幾次與尖峰，印出時四捨五入到整數，零一律印 `0`；計算時不要先四捨五入', '需要的台數無條件進位，再加上備用'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "3500 5 1 4\n8200 8600 8500 9100 9400 9900 9800 10500 11000 11300 11900 12400\n", output: "382 more each week, room for 14000\nweek 5: 14309 is too many, 6 servers needed\norder by week 1", note: '12 週的資料，中間有 11 次增加' },
        { kind: 'edge', input: "3500 4 1 4\n8200 8600 8500 9100 9400 9900 9800 10500 11000 11300 11900 12400\n", output: "382 more each week, room for 10500\nweek 0: 12400 is too many, 5 servers needed\norder now, 4 weeks late", note: '留一台備用時，現在就已經不夠，訂了也要 4 週後才有' },
      ],
      tests: [
        { kind: 'edge', input: "1000 4 1 2\n2000 2100 2200\n", output: "100 more each week, room for 3000\nweek 9: 3100 is too many, 5 servers needed\norder by week 7", note: '剛好等於容量還夠，下一週才不夠' },
        { kind: 'normal', input: "3500 5 1 4\n12000 11900 12100 12000\n", output: "0 more each week, room for 14000\nenough for a year", note: '沒有成長，一年內都夠' },
        { kind: 'normal', input: "3500 6 2 8\n8200 8600 8500 9100 9400 9900 9800 10500 11000 11300 11900 12400\n", output: "382 more each week, room for 14000\nweek 5: 14309 is too many, 7 servers needed\norder now, 3 weeks late", note: '備用兩台，交貨要 8 週：來不及了' },
        { kind: 'edge', input: "500 3 1 9\n600 640 680\n", output: "40 more each week, room for 1000\nweek 9: 1040 is too many, 4 servers needed\norder by week 0", note: '剛好這一週就要訂，是第 0 週' },
        { kind: 'normal', input: "3500 4 0 3\n15000 14000 13000\n", output: "-1000 more each week, room for 14000\nenough for a year", note: '越來越少，不用訂' },
        { kind: 'edge', input: "3500 5 1 4\n12001 11900 12100 12000\n", output: "0 more each week, room for 14000\nenough for a year", note: '每週少 0.3 次，四捨五入是 0，不是 -0' },
      ],
      hints: [
        '12 週的資料，中間只增加了 11 次。',
        '`math.ceil` 可以無條件進位；`round` 得到整數。`f"{-0.3:.0f}"` 會印成 `-0`，所以先用 `round`。',
        '常見錯誤（測資會抓到）：把備用的機器也算進容量；除以週數，不是增加的次數；到了不夠的那一週才訂。',
      ],
      solution: { Python: code`import math

one_server, servers, spare, lead = map(int, input().split())
peaks = list(map(int, input().split()))
steps = len(peaks) - 1
more = (peaks[-1] - peaks[0]) / steps
capacity = (servers - spare) * one_server
print(f"{round(more)} more each week, room for {capacity}")
for week in range(0, 53):
    peak = peaks[-1] + more * week
    if peak > capacity:
        break
else:
    print("enough for a year")
    raise SystemExit
order = week - lead
need = math.ceil(peak / one_server) + spare
print(f"week {week}: {peak:.0f} is too many, {need} servers needed")
print(f"order by week {order}" if order >= 0 else f"order now, {-order} weeks late")` },
      judge: 'none',
    },
    {
      id: 'ops19-x-buy', title: '達到目標，壞一台也達到，最便宜的是哪一種',
      statement: '壓力測試量了幾種機器，每一種在不同台數時的 p95 是幾秒。台數多一台，不會比較慢。要買的台數，是達到目標的最少台數再加一台備用，這樣壞掉一台仍然達到目標。找出一小時最便宜的一種。',
      inputFormat: '第一行：目標是幾秒、有幾種機器。接著每行一種：`名稱 一台一小時幾元 台數:p95 台數:p95 …`，台數不一定照順序。',
      outputFormat: '每種一行：`名稱: 台數 servers, 費用 yuan an hour`，台數包含備用；量過的台數都沒有達到目標，印 `名稱: not reached`。最後一行 `buy: 名稱`；都沒有達到時，印 `buy: none, change the target or test more servers`。',
      constraints: ['剛好等於目標算達到', '加上備用之後的台數，不一定有量過', '費用相同時，選先列出來的'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "2 2\nbig 90 2:3.1 3:0.4 4:0.1\nsmall 45 4:3.9 5:0.3 6:0.1\n", output: "big: 4 servers, 360 yuan an hour\nsmall: 6 servers, 270 yuan an hour\nbuy: small", note: 'big 只要 4 台，small 要 6 台，small 卻比較便宜' },
        { kind: 'error', input: "0.2 2\nbig 90 2:3.1 3:0.4\nsmall 45 4:3.9 5:0.3\n", output: "big: not reached\nsmall: not reached\nbuy: none, change the target or test more servers", note: '量過的台數都達不到目標' },
      ],
      tests: [
        { kind: 'edge', input: "2 1\nsmall 45 4:3.9 5:2.0\n", output: "small: 6 servers, 270 yuan an hour\nbuy: small", note: '剛好等於目標算達到；多一台備用就是 6 台，雖然沒有量過 6 台' },
        { kind: 'edge', input: "2 2\nold 60 5:0.2 3:0.9 4:0.4\nnew 80 2:0.5\n", output: "old: 4 servers, 240 yuan an hour\nnew: 3 servers, 240 yuan an hour\nbuy: old", note: '台數沒有照順序寫；一樣貴時選先列出來的' },
        { kind: 'normal', input: "1 3\nbig 100 1:8.0 2:1.8 3:0.6\nmiddle 70 3:2.5 4:0.8\nsmall 40 5:6.0\n", output: "big: 4 servers, 400 yuan an hour\nmiddle: 5 servers, 350 yuan an hour\nsmall: not reached\nbuy: middle", note: 'small 量過的都達不到，不能選' },
        { kind: 'normal', input: "1 2\nbig 200 1:0.7 2:0.1\nsmall 50 4:3.0 5:0.9\n", output: "big: 2 servers, 400 yuan an hour\nsmall: 6 servers, 300 yuan an hour\nbuy: small", note: '只看台數會選 big，其實 small 便宜' },
      ],
      hints: [
        '先留下達到目標的台數，再用 `min` 找最少的。',
        '比的是台數 × 單價，不是台數，也不是單價。',
        '常見錯誤（測資會抓到）：忘了加備用；選台數最少的；把第一個寫的台數當成最少的。',
      ],
      solution: { Python: code`limit, kinds = input().split()
best = None
for _ in range(int(kinds)):
    name, price, *tests = input().split()
    enough = [int(count) for count, p95 in (t.split(":") for t in tests) if float(p95) <= float(limit)]
    if not enough:
        print(f"{name}: not reached")
        continue
    servers = min(enough) + 1
    cost = servers * int(price)
    print(f"{name}: {servers} servers, {cost} yuan an hour")
    if best is None or cost < best[0]:
        best = (cost, name)
print(f"buy: {best[1]}" if best else "buy: none, change the target or test more servers")` },
      judge: 'none',
    },
  ],
  devops: {
    slos: [{
      id: 'ops19-budget', title: '這個月的前 20 天，錯誤預算剩多少',
      description: '包裹客服的問答助理，目標是 30 天裡 99.5% 的問答沒有出錯、也沒有逾時（示意資料）。底色是兩件事故；最下面的告警表單是 KUB14 教過的消耗率告警，本課不會用到。',
      slo: budget,
    }],
    exercises: [],
  },
  quiz: [
    {
      id: 'ops19-q-sorry', prompt: '助理改版之後，可用性是 100%，延遲也達到目標，客人卻一直說問不到答案。最可能漏了什麼？',
      options: ['目標訂得太低，應該改成 99.99%', '延遲應該看平均，不要看 p95', '「抱歉，我不知道」被算成了成功', '流量太少，目標要等人多一點才有意義'],
      answer: 2, explanation: '拒絕回答沒有出錯，也很快，所以兩個數字都很漂亮。把目標訂得更高也沒有用，因為「不知道」還是算成功。另外記「沒有回答的比例」，才看得到客人遇到的事。',
    },
    {
      id: 'ops19-q-average', prompt: '兩台機器這一小時的 p95，一台是 1 秒，一台是 5 秒。想知道全部客人的 p95，該怎麼做？',
      options: ['把兩台的每一次放在一起，重新算一次', '平均兩個數字，得到 3 秒', '照兩台的流量加權平均', '用比較大的 5 秒，這樣一定是對的'],
      answer: 0, explanation: '百分位要把每一次排在一起才算得出來，平均與加權平均都不對。5 秒只能說「不會比這個更慢」，不是全部客人的 p95。如果改記「時間內的有幾次」，就可以直接相加。',
    },
    {
      id: 'ops19-q-graded', prompt: '品質的目標是高於 90%。這週評了 200 題，答對 92%。報告該怎麼寫？',
      options: ['達到目標，因為 92% 比 90% 高', '還看不出來，題數不夠', '沒有達到，因為差距不到五個百分點', '達到目標，下週可以少評一些題'],
      answer: 1, explanation: '200 題、92% 時，真正的答對率大約在 87.4% 到 95.0% 之間，也可能低於 90%。題數不夠時，照實寫「還看不出來」，並寫明要合併幾週。它也不等於沒有達到。',
    },
    {
      id: 'ops19-q-room', prompt: '這個月的預算還剩 900 次失敗。平常一天會失敗 100 次，還有 6 天。發布新功能，最多可以冒多少次的風險？',
      options: ['900 次', '600 次', '0 次', '300 次'],
      answer: 3, explanation: '平常的失敗還會發生 100 × 6 = 600 次，要先扣掉，剩下 300 次才能拿來冒險。把 900 次都用在發布上，月底一定會超過。600 次是要扣掉的那一份。',
    },
    {
      id: 'ops19-q-share', prompt: '一版壞的提示，給所有人用 20 分鐘會多 1,200 次失敗。如果先開 5% 的流量，同樣 20 分鐘後換回來，大約多幾次？',
      options: ['60 次', '240 次', '1,140 次', '1,200 次'],
      answer: 0, explanation: '只有 5% 的客人碰到，1,200 × 5% = 60 次。壞掉的比例沒有變，碰到的人少了。1,140 次是另外 95% 的客人原本會遇到、現在避開的失敗。',
    },
    {
      id: 'ops19-q-sale', prompt: '用第 1 週與第 12 週的尖峰算每週的成長，第 12 週剛好有特賣。預測會怎樣？',
      options: ['沒有影響，因為中間有十週是正常的', '只有第 13 週不準，之後會自己修正', '成長被高估，看得越遠差越多', '成長被低估，因為特賣之後人會變少'],
      answer: 2, explanation: '這個算法只用頭尾兩週，中間的十週幫不上忙。最後一週偏高，每週的增加量就被高估，乘上越多週，差得越多。特賣要另外估，不要混進平常的成長。',
    },
    {
      id: 'ops19-q-servers', prompt: '最忙的一小時有 9,000 次問答，一台一小時最多回答 3,000 次。為什麼不能只買 3 台？',
      options: ['3 台剛好夠，其實可以只買 3 台', '機器的價錢每年會變，要多留一點', '一台最多只能用到一半的能力', '客人一下多、一下少，會排很久'],
      answer: 3, explanation: '3 台要每一秒都沒有空下來，才答得完 9,000 次。客人不會平均到達，一忙起來就要排隊，而且壞一台就完全不夠。要多幾台，看目標是幾秒內輪到，再用壓力測試確認；沒有「只能用一半」這種固定的規則。',
    },
    {
      id: 'ops19-q-order', prompt: '預測第 9 週的尖峰會超過容量。機器訂了之後要 6 週才會到。最晚哪一週要訂？',
      options: ['第 9 週', '第 3 週', '第 6 週', '第 15 週'],
      answer: 1, explanation: '9 − 6 = 3，第 3 週訂，第 9 週剛好到。第 9 週才訂，要到第 15 週才有機器，中間六週的尖峰都達不到目標。交貨可能延誤，實際上還要再早一點。',
    },
  ],
};
