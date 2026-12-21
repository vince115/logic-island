import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * OPS16 AI 成本最佳化 (python-code, standard library, no visualization; docs/curriculum/OPS5_ENGINES.md §2). One bill runs through it:
 * the parcel service's assistant, 120,000 answers a month. Prices, token counts and rates are made up, and the text beside
 * each output says so; what providers really charge for caching and batches differs and changes, so the lesson names no figure.
 * Hosted against self-hosted is OPS03's, how many GPUs OPS07's, how a prompt is ordered for its cache LLM11's, cloud bills CLD13's.
 * tests/curriculum-code.test.ts runs every program and compares its output; tests/ops16-numbers.test.ts checks the text's numbers.
 */
export const OPS16: LessonContent = {
  lessonId: 'OPS16',
  motivation: '包裹客服的問答助理很受歡迎，一個月回答十二萬次，帳單七萬多元。有人說換成便宜的模型，有人說把文件縮短，沒有人先看錢花在哪裡。文件縮短之後，每一次回答便宜了四分之一，客人卻要多問幾次才得到答案，解決一個問題反而更貴。本課先把帳單拆開，再看四種省錢的方法各省在哪一項、會多付出什麼，最後讓花費突然變大的時候，當天就有人知道。',
  sections: [
    {
      id: 'ops16-bill', title: '先看錢花在哪裡',
      blocks: [
        { type: 'p', text: '語言模型的服務大多照 token 收費。送進去的叫輸入，寫出來的叫輸出，兩種分開算，輸出的單價通常比較高。一次回答送進去的不只有客人的問題，還有固定的規則、找到的文件和前面的對話。下面用虛構的價錢，把包裹客服的一次回答拆開：' },
        { type: 'example', id: 'ops16-e-bill' },
        { type: 'p', text: '輸入一共 4,860 個 token，輸出只有 320 個。輸出的單價是輸入的 5 倍，量卻很少，所以費用只占 24.8%。最大的一項是找到的文件，占 37.2%；客人真正打的字不到 1%，請客人「問短一點」幫不上忙。所以先拆開再決定動哪裡，不要先猜。' },
        { type: 'p', text: '一個月的帳單還有別的項目：' },
        { type: 'table', head: ['種類', '付給誰、怎麼算', '這個例子一個月'], rows: [
          ['模型與運算', '呼叫別家的模型：照 token 數。自己架設：照機器的時數，有沒有人用都要付（OPS03 比較過兩種）', '69,768 元（v4，下一個範例會算）'],
          ['儲存', '向量資料庫、對話紀錄：照容量與保存多久', '2,400 元與 180 元'],
          ['網路', '資料離開雲端的流量', '60 元'],
        ] },
        { type: 'p', text: '接著把一次乘成一個月，比較兩個版本。v5 把每次附上的文件從 2,400 個 token 減到 800 個。每位客人問幾次、幾成不用轉給真人就解決，都是這一課設定的數字：' },
        { type: 'example', id: 'ops16-e-month' },
        { type: 'p', text: '每一次回答從 0.581 元變成 0.437 元，便宜了四分之一，整個月的帳單卻只少 2%，因為答案不完整，客人要多問幾次。再除以解決的問題，v5 是 1.97 元，比 v4 的 1.61 元貴。這還沒有算真人客服多接的電話。' },
        { type: 'callout', tone: 'tip', title: '單位成本：除以你真正要的東西', text: '單位成本就是「做成一件事多少錢」。除以呼叫次數，只看得到模型便宜不便宜；除以解決的問題，才看得到服務划不划算。比較兩個版本之前，先說好要除以什麼。' },
        { type: 'p', text: '這裡模型占了 96%，所以先處理模型。客人很少的時候正好相反：一個月只有 600 位客人，模型約 698 元，固定的 2,640 元才是大的那一項，這時候改提示省不了多少。' },
      ],
    },
    {
      id: 'ops16-cache', title: '提示快取：多久用一次才划算',
      blocks: [
        { type: 'p', text: '每一次都送同樣的規則，模型就要重讀一遍。提示快取（prompt caching）讓服務把讀過的開頭暫時留著，下次送來的開頭如果完全相同，就用比較便宜的價錢接著算。所以不變的要放前面，會變的放後面；「上下文與對話管理」（LLM11）會教怎麼排。這一節看另一件事：留著的東西有期限。' },
        { type: 'p', text: '下面假設第一次寫入是平常的 1.25 倍，之後讀取是 0.1 倍，5 分鐘沒有人用就消失，每用到一次就重新算 5 分鐘。比較三個時段，各四個小時：' },
        { type: 'example', id: 'ops16-e-cache' },
        { type: 'p', text: '白天每半分鐘就有人問，480 次裡只有第一次要寫入，規則的費用從 77.76 元降到 7.96 元。深夜每 6 分鐘才有一個人問，每次都剛好過期，一次也沒有讀到，卻每次都付了比較貴的寫入，整張帳單反而多 7.0%。這三種間隔是為了比較而設定的；真實的問題不會等間隔出現，要看有幾成讀到快取：照這組倍數，超過約 22% 才划算。' },
        { type: 'p', text: '這組假設下，寫入一次多付 0.25 倍，讀取一次少付 0.9 倍，所以期限內只要再用到一次就划算。換成別的倍數，要重新算一次。' },
        { type: 'callout', tone: 'warning', title: '「省九成」不是帳單少九成', text: '白天的規則便宜了將近九成，整張帳單卻只少 25.0%。便宜的只有開頭相同、而且讀到快取的那一段；每次不同的文件、問題，還有寫出來的回答，都照原價。' },
        { type: 'callout', tone: 'note', title: '倍數與期限要自己查', text: '本課的倍數是假設。2026 年 12 月 16 日查閱 Claude、OpenAI 與 Gemini API 的官方文件，寫入要不要加價、讀取便宜多少、保留多久、用到之後會不會重新算期限、開頭至少要多長才會留、要不要自己標記，三家的規定不完全相同，同一家的不同模型也可能不同，而且會改。上線之後要看回應裡的用量，確認真的有讀到，不要只看設定。' },
      ],
    },
    {
      id: 'ops16-semantic', title: '語意快取：問法很像，答案不一定相同',
      blocks: [
        { type: 'p', text: '提示快取每次還是請模型回答，只是讀得比較便宜，不會改變模型看到的內容。語意快取（semantic caching）更進一步：把問題變成向量，找出以前最像的一題，夠像就直接把那一題的回答拿來用，不再呼叫模型。用得上的時候省得最多，也最快，雖然把問題變成向量也要花一點錢。可是它會拿到別題的答案。' },
        { type: 'p', text: '下面存了三個回答，再問六個問題。真正的向量由 embedding 模型算出，有幾百個數字以上；這裡用手寫的三個數字代替，方便看清楚：' },
        { type: 'example', id: 'ops16-e-semantic' },
        { type: 'p', text: '「多久以內可以退」找到「退貨期限」，相似度 0.994，答案正確。「星期天有開嗎」找到「開放時間」，相似度 0.996，比前一題還高，答案卻是錯的。錯的比對的還像，所以沒有一個門檻能把它們分開：門檻 0.980 用了 5 次，錯 2 次；調到 0.999 不會錯，六題卻只省下一題。' },
        { type: 'list', items: [
          '適合的問題：很多人用不同的說法問同一件事，答案固定，而且答錯的損失很小。',
          '不適合的問題：差一個條件答案就不同，例如「拆開過的」、「星期天」、日期、金額、「不」。',
          '門檻要用標好答案的題目來選。看的是「用了舊回答的那些題目，錯了幾題」，不是只看省了幾次。',
        ] },
        { type: 'p', text: '還有一種錯誤比答錯嚴重得多。下面兩位客人問了一模一樣的話：' },
        { type: 'example', id: 'ops16-e-private' },
        { type: 'p', text: '為了看清楚，這裡只比對一模一樣的問題。前半段所有人共用一個快取，只看問題，不看是誰問的。Lin 先問了「我的包裹在哪裡」，Chen 再問同一句，就看到 Lin 的包裹資料。這不是答錯，是把一位客人的資料給了另一位：這是個人資料外洩，要當成資安事件處理。程式沒有出錯，也不會有失敗的紀錄，儀表板只會顯示快取的效果很好。' },
        { type: 'p', text: '後半段把「這是誰的」和「根據哪一版文件」一起寫進鍵（key）。規則的回答大家共用，個人的回答只有本人拿得到；文件更新成第 8 版之後，第 7 版的回答就不會再被用到。' },
        { type: 'callout', tone: 'warning', title: '別人的資料不能進共用的快取', text: '回答裡用到某位客人的姓名、地址、訂單或包裹，就不能放進大家共用的快取。分不出來的時候，當作有用到。先排除不能給這位客人看的，再比相似度；順序反過來，最像的那一個可能就是別人的。' },
        { type: 'list', items: [
          '最安全的做法，是個人的回答完全不放進語意快取。真的要放，就只給本人用，並且設很短的期限。',
          '客人要求刪除資料時，快取裡的也要刪除。',
          '看得到的文件不同，也不能共用：員工問出來、根據內部文件寫的回答，不能拿去回答客人。',
        ] },
      ],
    },
    {
      id: 'ops16-batch', title: '可以等的工作，分批處理',
      blocks: [
        { type: 'p', text: '有些工作沒有人在等。批次 API（batch API）讓你一次交出一大批請求，服務有空的時候再做，單價通常比較便宜，代價是可能要等好幾個小時。折扣與最長要等多久，同樣每一家不同、也會改，用之前要查官方文件，並記下是哪一天查的。' },
        { type: 'table', head: ['工作', '有人在等嗎', '適合批次嗎'], rows: [
          ['客人在聊天視窗裡問問題', '有，幾秒就不耐煩', '不適合'],
          ['每天晚上，替當天的對話寫摘要', '晚一天看也可以', '適合'],
          ['上線之前，跑幾千題評估', '隔天看結果也可以', '適合'],
          ['換了分類方法，替三年的舊文件重新加標籤', '沒有', '適合'],
          ['包裹延誤，要馬上通知客人', '有', '不適合'],
        ] },
        { type: 'p', text: '交出去之後，有三件事要自己處理：' },
        { type: 'list', items: [
          '結果不一定照交出去的順序回來。每個請求帶一個自己的編號，用編號對回去。',
          '有的請求會失敗，或到了期限還沒做完。只重送這些，不要整批再送一次，否則做好的又付一次錢。',
          '同一個結果可能寫入兩次。像「資料與特徵管線」（OPS10）的重跑一樣，寫幾次都要得到相同的結果。',
        ] },
      ],
    },
    {
      id: 'ops16-route', title: '簡單的問題，交給小模型',
      blocks: [
        { type: 'p', text: '小模型通常便宜很多，簡單的問題也常常答得好。把問題依照難度派給不同大小的模型，叫模型分級路由（model routing）。OPS03 的閘道換一家供應商，是因為原來的壞了；這裡換模型，是因為問題的難度不同。常見的派法有四種：' },
        { type: 'table', head: ['派法', '怎麼做', '要小心'], rows: [
          ['全用小模型', '每一題都問小模型', '難題答錯，後面要有人收拾'],
          ['全用大模型', '每一題都問大模型', '簡單的問題也付大模型的錢'],
          ['先分類再派', '先判斷難不難，再派給小模型或大模型', '分錯的難題會留在小模型'],
          ['先小後大', '先問小模型，檢查之後不放心的，再問大模型', '改問的那幾題兩次都要付，等待的時間也加起來'],
        ] },
        { type: 'p', text: '下面算每一題平均多少錢。答錯一次，就多付一次真人處理的 6 元。兩個模型的答對率、分類與檢查有多準，全部是設定的，不是量到的：' },
        { type: 'example', id: 'ops16-e-route' },
        { type: 'p', text: '三成是難題時，只看模型的費用，全用小模型最便宜，只要 0.058 元；把答錯的代價算進去，它變成最貴的，1.348 元。先小後大最便宜，0.572 元，答對率也只比全用大模型少 1 個百分點。' },
        { type: 'p', text: '八成是難題時，結果就不同了。先小後大的模型費用還是比較低，可是檢查會漏掉一些答錯的，答對率掉到 86.0%。把答錯的代價算進去，是 1.158 元，比全用大模型的 1.097 元貴。問題的難度變了，最好的派法也會變。' },
        { type: 'callout', tone: 'warning', title: '設定的答對率，不能拿來做決定', text: '上面的數字只用來說明怎麼比。真的要選，就用自己的評估題目，每一題都讓小模型和大模型各答一次，記下誰答對、檢查有沒有要求改問，再數出來。練習 4 就是這樣算。換了派法，也要先通過和換模型一樣的評估。' },
      ],
    },
    {
      id: 'ops16-together', title: '省下的比例不能相加',
      blocks: [
        { type: 'p', text: '前面的方法可以一起用，但是省下的比例不能直接加起來。下面把三種方法先分開算，再合在一起算：' },
        { type: 'example', id: 'ops16-e-plan' },
        { type: 'p', text: '三個比例加起來是 102%，不可能。快取和減少文件省的是不同的項目，這兩個可以相加，大約 37%。改派模型不一樣，它是把剩下的整張帳單打折，前面已經省掉的不能再省一次，所以不能再加上去。合在一起算，是少 78%。' },
        { type: 'p', text: '也不必每一種都做。從拆開的帳單裡最大的那一項開始，一次只改一件事，改完看兩個數字：解決一個問題多少錢、答對幾成。兩件事一起改，就不知道是哪一件讓答對率掉下來。' },
      ],
    },
    {
      id: 'ops16-budget', title: '花費變大的時候，誰會知道',
      blocks: [
        { type: 'p', text: '第 9 天下午 2 點，新版本上線。它有一個錯誤：替員工寫摘要的功能失敗時，會一直重試，每小時的花費變成 3.5 倍。客人看到的一切正常，沒有人抱怨。下面用虛構的花費，看三種通知各在什麼時候響：' },
        { type: 'example', id: 'ops16-e-budget' },
        { type: 'p', text: '很多人只設「用掉預算的八成就通知」。它在第 15 天才響，這時候已經多花了 32,400 元。每小時和平常比，當天下午 3 點就知道，只多花 450 元。而且八成是 64,000 元，完全正常的月份到第 29 天也會碰到，所以這條規則幾乎每個月底都會響一次。每小時的比較也有弱點：照這個程式的規則，如果四天都沒有人處理，壞掉的花費就變成「平常」，通知會自己停掉，錢卻還在多花。兩種通知要一起用，同一件事也不要每小時都通知一次。' },
        { type: 'p', text: '「平常」是前七天同一個小時的中位數。要比同一個小時，因為白天的花費本來就比半夜多；用中位數，某一天特別高也不會把標準拉上去。剛上線的頭七天還沒有「平常」，只能先看累計。累計與月底的推估，「雲端成本管理」（CLD13）教過。' },
        { type: 'p', text: '「AI 系統可觀測性」（OPS13）說過，要讓半夜的每一次通知都值得起床。花費的通知也一樣，收到的人要看得出急不急，所以寫清楚四件事：哪一個功能、平常多少、現在多少、照現在的速度預算還能用多久。要做得到，每次呼叫都要記下是哪個功能、哪個團隊用的。' },
        { type: 'p', text: '通知和自動停用是兩回事：' },
        { type: 'table', head: ['做法', '好處', '代價'], rows: [
          ['只通知', '由人決定，客人不受影響', '沒有人看的時候，錢會繼續花'],
          ['自動停掉員工用的功能', '馬上止住一部分，客人沒有感覺', '之後要補做'],
          ['自動停掉全部', '模型的花費會停，固定費用照付', '客人也得不到回答'],
        ] },
        { type: 'callout', tone: 'warning', title: '預算用完就全部停掉，不是最安全的做法', text: '照上面的花費，預算在第 17 天上午用完。如果那時候全部停掉，這個月剩下的 325 個小時，客人都得不到回答。要自動停，就先停不會影響客人的；給客人用的功能要由人決定，並且先準備好停掉之後客人會看到什麼，例如直接轉給真人。' },
        { type: 'p', text: '更好的是一開始就花不了那麼多：重試最多幾次、一次回答最多寫多少、每個功能一天最多用多少。這些上限放在閘道裡，OPS03 的團隊配額就是其中一種。' },
      ],
    },
  ],
  examples: [
    { id: 'ops16-e-bill', title: '一次回答的帳單', description: '價目與 token 數都是虛構的，不是任何供應商的價格。', code: { Python: code`# 價目與用量都是虛構的。token 數 × 每 100 萬 token 幾元 ＝ 百萬分之幾元
PRICE = {"input": 90, "output": 450}             # 元／100 萬 token
PARTS = {"rules": 1800, "documents": 2400, "history": 600, "question": 60}
OUTPUT = 320

cost = {name: tokens * PRICE["input"] for name, tokens in PARTS.items()}
cost["answer"] = OUTPUT * PRICE["output"]
total = sum(cost.values())
for name, micro in cost.items():
    tokens = PARTS.get(name, OUTPUT)
    print(f"{name:<10}{tokens:>6} tokens {micro / 1e6:>8.4f} yuan {micro / total:>6.1%}")
print(f"{'one answer':<23}{total / 1e6:>9.4f} yuan")` }, output: "rules       1800 tokens   0.1620 yuan  27.9%\ndocuments   2400 tokens   0.2160 yuan  37.2%\nhistory      600 tokens   0.0540 yuan   9.3%\nquestion      60 tokens   0.0054 yuan   0.9%\nanswer       320 tokens   0.1440 yuan  24.8%\none answer                0.5814 yuan" },
    { id: 'ops16-e-month', title: '一個月，兩個版本', description: '價目、固定費用、問答次數與解決的比例都是設定的。', code: { Python: code`INPUT, OUTPUT = 90, 450                          # 虛構：元／100 萬 token
FIXED = {"vector database": 2400, "log storage": 180, "network": 60}    # 虛構：元／月
CHATS = 60000                                    # 一個月有幾位客人來問

def month(name, tokens_in, tokens_out, answers, solved):
    """answers：一位客人平均問答幾次；solved：不用轉給真人就解決的比例。"""
    one = (tokens_in * INPUT + tokens_out * OUTPUT) / 1e6
    model = one * CHATS * answers
    bill = model + sum(FIXED.values())
    print(f"{name}: one answer {one:.3f}, month {bill:,.0f} (model {model / bill:.0%}), "
          f"one solved chat {bill / (CHATS * solved):.2f}")

month("v4", 4860, 320, answers=2.0, solved=0.75)
month("v5", 3260, 320, answers=2.6, solved=0.60)     # 文件從 2,400 個 token 減到 800 個` }, output: "v4: one answer 0.581, month 72,408 (model 96%), one solved chat 1.61\nv5: one answer 0.437, month 70,874 (model 96%), one solved chat 1.97" },
    { id: 'ops16-e-cache', title: '同樣的規則，三個時段', description: '倍數與保留時間是假設，各家不同；每個時段四小時，固定間隔問一次。', code: { Python: code`RULES, REST, ANSWER = 1800, 3060, 320            # token：規則每次相同，其他輸入每次不同
INPUT, OUTPUT = 90, 450                          # 虛構：元／100 萬 token
WRITE, READ, KEEP = 1.25, 0.10, 5                # 虛構：寫入、讀取的倍數，保留幾分鐘

def rules_cost(times):
    cost, hits, last = 0.0, 0, None
    for now in times:
        hit = last is not None and now - last <= KEEP
        cost += RULES * INPUT * (READ if hit else WRITE)
        hits += hit
        last = now                               # 用到一次，就從現在重新保留 5 分鐘
    return cost / 1e6, hits

for name, gap in [("day", 0.5), ("evening", 4), ("night", 6)]:
    times = [i * gap for i in range(int(240 / gap))]        # 四個小時
    plain = len(times) * RULES * INPUT / 1e6
    cached, hits = rules_cost(times)
    bill = len(times) * ((RULES + REST) * INPUT + ANSWER * OUTPUT) / 1e6
    print(f"{name:<8} every {gap:>3} min: {hits:>3} of {len(times):>3} hits, "
          f"rules {plain:>5.2f} -> {cached:>4.2f} yuan, whole bill {(cached - plain) / bill:+.1%}")` }, output: "day      every 0.5 min: 479 of 480 hits, rules 77.76 -> 7.96 yuan, whole bill -25.0%\nevening  every   4 min:  59 of  60 hits, rules  9.72 -> 1.16 yuan, whole bill -24.5%\nnight    every   6 min:   0 of  40 hits, rules  6.48 -> 8.10 yuan, whole bill +7.0%" },
    { id: 'ops16-e-semantic', title: '最像的一題，答案對嗎', description: '向量是手寫的三個數字，不是模型算的；最後用四個門檻各算一次。', code: { Python: code`from math import sqrt

# 向量是手寫的三個數字，不是 embedding 模型算的；第三欄是正確答案
CACHE = [("return deadline", (9, 2, 1), "7 days"),
         ("return postage", (8, 5, 1), "we pay"),
         ("opening hours", (1, 1, 9), "9 to 6")]
ASKED = [("how long can I return it", (9, 2, 2), "7 days"),
         ("who pays to send it back", (8, 6, 1), "we pay"),
         ("can I return an opened box", (9, 4, 1), "only if sealed"),
         ("are you open on Sunday", (1, 2, 10), "closed"),
         ("what time do you open", (1, 1, 8), "9 to 6"),
         ("change my address", (2, 9, 1), "by 5 pm")]

def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / sqrt(sum(x * x for x in a) * sum(y * y for y in b))

nearest = []
for question, vector, right in ASKED:
    score, name, answer = max((cosine(vector, v), n, a) for n, v, a in CACHE)
    nearest.append((score, answer == right))
    print(f"{question:<28}{name:<17}{score:.3f} {'ok' if answer == right else 'WRONG'}")

for limit in (0.999, 0.993, 0.98, 0.70):
    used = [ok for score, ok in nearest if score >= limit]
    print(f"limit {limit:.3f}: {len(used)} of 6 from the cache, {used.count(False)} wrong")` }, output: "how long can I return it    return deadline  0.994 ok\nwho pays to send it back    return postage   0.996 ok\ncan I return an opened box  return postage   0.990 WRONG\nare you open on Sunday      opening hours    0.996 WRONG\nwhat time do you open       opening hours    1.000 ok\nchange my address           return postage   0.705 WRONG\nlimit 0.999: 1 of 6 from the cache, 0 wrong\nlimit 0.993: 4 of 6 from the cache, 1 wrong\nlimit 0.980: 5 of 6 from the cache, 2 wrong\nlimit 0.700: 6 of 6 from the cache, 3 wrong" },
    { id: 'ops16-e-private', title: '快取裡的回答是誰的', description: '先看所有人共用會怎樣，再把主人和文件版本寫進鍵裡。客人的名字是虛構的。', code: { Python: code`cache = {}

def ask(customer, question, private, version, share_all=False):
    """private：答案裡有這位客人的資料；version：說明文件的版本。"""
    owner = "everyone" if share_all or not private else customer
    key = (owner, version, question)
    if key in cache:
        return f"cache: {cache[key]}"
    cache[key] = f"parcel of {customer}" if private else f"rules v{version}"
    return f"model: {cache[key]}"

print("one cache for everyone")
print(" ", ask("Lin", "where is my parcel", True, 7, share_all=True))
print(" ", ask("Chen", "where is my parcel", True, 7, share_all=True), "<- shown to Chen")
cache.clear()
print("the owner and the version are part of the key")
for customer, question, private, version in [
        ("Lin", "where is my parcel", True, 7), ("Chen", "where is my parcel", True, 7),
        ("Lin", "return deadline", False, 7), ("Chen", "return deadline", False, 7),
        ("Chen", "return deadline", False, 8)]:
    print(f"  {customer:<5}{question:<19} v{version} {ask(customer, question, private, version)}")` }, output: "one cache for everyone\n  model: parcel of Lin\n  cache: parcel of Lin <- shown to Chen\nthe owner and the version are part of the key\n  Lin  where is my parcel  v7 model: parcel of Lin\n  Chen where is my parcel  v7 model: parcel of Chen\n  Lin  return deadline     v7 model: rules v7\n  Chen return deadline     v7 cache: rules v7\n  Chen return deadline     v8 model: rules v8" },
    { id: 'ops16-e-route', title: '四種派法，兩種難度', description: '費用是虛構的；答對率與檢查的準確度是設定的，不是量到的。', code: { Python: code`SMALL, BIG, SORT = 0.058, 0.581, 0.006           # 虛構：一次呼叫幾元；SORT 是先分類的費用
WRONG = 6.0                                      # 虛構：答錯一次，真人處理要幾元
RIGHT = {"easy": (0.95, 0.97), "hard": (0.40, 0.90)}    # 設定的答對率：小模型、大模型
SORTED = 0.90                                    # 設定：分類分對的比例
CAUGHT, FALSE_ALARM = 0.80, 0.10                 # 設定：答錯、答對的，各有多少會改問大模型

def plans(hard):
    cost = {"all small": SMALL, "all big": BIG, "sort, then ask": SORT, "small, then big": SMALL}
    right = dict.fromkeys(cost, 0.0)
    for kind, share in (("easy", 1 - hard), ("hard", hard)):
        small, big = RIGHT[kind]
        right["all small"] += share * small
        right["all big"] += share * big
        to_big = SORTED if kind == "hard" else 1 - SORTED
        cost["sort, then ask"] += share * ((1 - to_big) * SMALL + to_big * BIG)
        right["sort, then ask"] += share * ((1 - to_big) * small + to_big * big)
        again = small * FALSE_ALARM + (1 - small) * CAUGHT
        cost["small, then big"] += share * again * BIG      # 小模型的錢已經付了，再加大模型
        right["small, then big"] += share * (small * (1 - FALSE_ALARM) + again * big)
    return cost, right

print("the rates are assumptions, not measurements")
for hard in (0.3, 0.8):
    print(f"{hard:.0%} of the questions are hard")
    cost, right = plans(hard)
    for name in cost:
        total = cost[name] + (1 - right[name]) * WRONG
        print(f"  {name:<16} model {cost[name]:.3f}, right {right[name]:.1%}, with wrong answers {total:.3f}")` }, output: "the rates are assumptions, not measurements\n30% of the questions are hard\n  all small        model 0.058, right 78.5%, with wrong answers 1.348\n  all big          model 0.581, right 94.9%, with wrong answers 0.887\n  sort, then ask   model 0.242, right 92.1%, with wrong answers 0.713\n  small, then big  model 0.204, right 93.9%, with wrong answers 0.572\n80% of the questions are hard\n  all small        model 0.058, right 51.0%, with wrong answers 2.998\n  all big          model 0.581, right 91.4%, with wrong answers 1.097\n  sort, then ask   model 0.451, right 87.0%, with wrong answers 1.229\n  small, then big  model 0.315, right 86.0%, with wrong answers 1.158" },
    { id: 'ops16-e-plan', title: '三種方法，分開算與一起算', description: '用第一個範例的五項費用；各方法的效果是假設。', code: { Python: code`PARTS = {"rules": 0.1620, "documents": 0.2160, "history": 0.0540, "question": 0.0054, "answer": 0.1440}

def one_answer(cache=False, documents=False, route=False):
    parts = dict(PARTS)
    if cache:
        parts["rules"] *= 0.10                   # 假設白天每次都命中
    if documents:
        parts["documents"] *= 1600 / 2400        # 只送最有關的，品質要另外檢查
    total = sum(parts.values())
    return total * (0.10 + 0.25) if route else total     # 小模型是十分之一；25% 再問大的

now = one_answer()
saved = {}
for name in ("cache", "documents", "route"):
    saved[name] = 1 - one_answer(**{name: True}) / now
    print(f"{name:<10} alone saves {saved[name]:.0%}")
print(f"added up: {sum(saved.values()):.0%}")
print(f"together: {1 - one_answer(True, True, True) / now:.0%}")` }, output: "cache      alone saves 25%\ndocuments  alone saves 12%\nroute      alone saves 65%\nadded up: 102%\ntogether: 78%" },
    { id: 'ops16-e-budget', title: '第 9 天開始多花錢，哪一天知道', description: '每小時的花費是虛構的；三種通知看同一份花費，也算出全部停用會停多久。', code: { Python: code`from statistics import median

# 虛構：一天 24 小時各花幾元。第 9 天 14 點上線的版本，失敗時會一直重試
HOURS = [20, 10, 10, 10, 10, 20, 40, 80, 120, 160, 180, 180,
         140, 160, 180, 170, 150, 130, 120, 110, 90, 70, 50, 30]
BUDGET = 80000

def spend(day, hour):
    broken = (day, hour) >= (9, 14)
    return HOURS[hour] * 7 // 2 if broken else HOURS[hour]

spent = wasted = 0
told, days = {}, []
for day in range(1, 31):
    for hour in range(24):
        now = spend(day, hour)
        spent += now
        wasted += now - HOURS[hour]
        usual = median(d[hour] for d in days[-7:]) if len(days) >= 7 else None
        if usual and now > 2 * usual:
            told.setdefault("an hour over twice the usual", (day, hour, wasted))
        if spent * 10 >= BUDGET * 8:
            told.setdefault("80% of the month's budget", (day, hour, wasted))
        if spent >= BUDGET:
            told.setdefault("the budget is gone", (day, hour, wasted))
    days.append([spend(day, hour) for hour in range(24)])
    before = [sum(d) for d in days[-8:-1]]
    if len(before) == 7 and sum(days[-1]) > 1.5 * sum(before) / 7:
        told.setdefault("a day over 1.5 times the usual", (day, 23, wasted))

print(f"a normal month: {sum(HOURS) * 30:,} yuan, budget {BUDGET:,}")
for name, (day, hour, lost) in told.items():
    print(f"{name:<31} day {day:>2} at {hour + 1:>2}:00, {lost:>6,} wasted")
day, hour, _ = told["the budget is gone"]
print(f"if everything stops then: {(30 - day) * 24 + 23 - hour} hours without answers")` }, output: "a normal month: 67,200 yuan, budget 80,000\nan hour over twice the usual    day  9 at 15:00,    450 wasted\na day over 1.5 times the usual  day  9 at 24:00,  2,750 wasted\n80% of the month's budget       day 15 at 11:00, 32,400 wasted\nthe budget is gone              day 17 at 11:00, 43,600 wasted\nif everything stops then: 325 hours without answers" },
  ],
  exercises: [
    {
      id: 'ops16-x-bill', title: '解決一個問題要多少錢',
      statement: '比較幾個版本一個月的費用。模型的費用是「呼叫次數 ×（每次的輸入 × 輸入單價 ＋ 每次的輸出 × 輸出單價）÷ 1,000,000」，再加上固定費用，就是帳單。印出每個版本的帳單、解決一個問題多少錢、解決的比例，最後選出解決一個問題最便宜的版本。',
      inputFormat: '第一行是輸入單價、輸出單價（元／100 萬 token）與每月固定費用（元）。接著每行一個版本：`名稱 客人數 解決的問題數 呼叫次數 每次輸入的 token 每次輸出的 token`。數字都是整數。',
      outputFormat: '每個版本一行：`名稱: 帳單 yuan, 單位成本 per solved chat, 比例 solved`。帳單取整數，單位成本取兩位小數，比例是整數的百分比。沒有解決任何問題時印 `名稱: 帳單 yuan, nothing solved`。最後一行是 `cheapest: 名稱`；沒有任何版本解決問題時是 `cheapest: none`。',
      constraints: ['每個版本都要付全部的固定費用', '單位成本相同時，選先列出來的'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "90 450 2640\nv4 60000 45000 120000 4860 320\nv5 60000 36000 156000 3260 320\n", output: "v4: 72408 yuan, 1.61 per solved chat, 75% solved\nv5: 70874 yuan, 1.97 per solved chat, 60% solved\ncheapest: v4", note: 'v5 一次比較便宜，帳單也少一點，但解決的問題更少，所以每個問題比較貴' },
        { kind: 'edge', input: "100 500 0\nnew 50 0 100 2000 200\n", output: "new: 30 yuan, nothing solved\ncheapest: none", note: '一個問題都沒有解決，不能除以 0' },
      ],
      tests: [
        { kind: 'normal', input: "90 450 2640\nsmall 600 450 1200 4860 320\n", output: "small: 3338 yuan, 7.42 per solved chat, 75% solved\ncheapest: small", note: '客人很少時，固定費用比模型還多' },
        { kind: 'normal', input: "80 400 5000\na 1000 800 2000 3000 300\nb 1000 500 1200 3000 300\n", output: "a: 5720 yuan, 7.15 per solved chat, 80% solved\nb: 5432 yuan, 10.86 per solved chat, 50% solved\ncheapest: a", note: 'b 的呼叫次數與帳單都比較少，解決一個問題卻比較貴' },
        { kind: 'edge', input: "100 500 1000\nfirst 100 50 200 1000 100\nsecond 100 50 200 1000 100\n", output: "first: 1030 yuan, 20.60 per solved chat, 50% solved\nsecond: 1030 yuan, 20.60 per solved chat, 50% solved\ncheapest: first", note: '一樣便宜時，選先列出來的' },
        { kind: 'edge', input: "100 500 300\nold 10 0 20 1000 100\nnew 10 5 20 1000 100\n", output: "old: 303 yuan, nothing solved\nnew: 303 yuan, 60.60 per solved chat, 50% solved\ncheapest: new", note: '第一個版本沒有解決任何問題，不參加比較' },
        { kind: 'edge', input: "100 500 900\nx 10 0 40 1000 100\ny 10 0 20 1000 100\n", output: "x: 906 yuan, nothing solved\ny: 903 yuan, nothing solved\ncheapest: none", note: '兩個版本都沒有解決任何問題' },
      ],
      hints: [
        '先算模型的費用，再加固定費用，最後才除以解決的問題數。',
        '解決的問題數是 0 的版本，先印出來，再跳過比較。',
        '常見錯誤（測資會抓到）：除以呼叫次數；忘了加固定費用；選了帳單最少的版本。',
      ],
      solution: { Python: code`import sys

lines = [line for line in sys.stdin.read().split("\n") if line.strip()]
price_in, price_out, fixed = map(int, lines[0].split())
best = None
for line in lines[1:]:
    name, *numbers = line.split()
    chats, solved, calls, tokens_in, tokens_out = map(int, numbers)
    model = calls * (tokens_in * price_in + tokens_out * price_out) / 1_000_000
    bill = model + fixed                        # 固定費用每個版本都要付
    if solved == 0:
        print(f"{name}: {bill:.0f} yuan, nothing solved")
        continue
    each = bill / solved                        # 除以解決的問題，不是除以呼叫次數
    print(f"{name}: {bill:.0f} yuan, {each:.2f} per solved chat, {solved / chats:.0%} solved")
    if best is None or each < best[0]:
        best = each, name
print(f"cheapest: {best[1] if best else 'none'}")` },
      judge: 'none',
    },
    {
      id: 'ops16-x-cache', title: '這一段值得快取嗎',
      statement: '同一段提示在幾個時間點被送出。第一次、或距離上一次使用超過保留時間，要付寫入的價錢；否則付讀取的價錢。印出每一次是寫入還是讀取，再比較用快取與不用快取的費用。讀取也算使用，保留時間重新算起。',
      inputFormat: '第一行是五個整數：這一段的 token 數、單價（元／100 萬 token）、寫入是原價的百分之幾、讀取是原價的百分之幾、保留幾分鐘。接著每行一個時間（分鐘），由早到晚。',
      outputFormat: '每個時間一行：`時間: write` 或 `時間: read`。最後一行是 `without cache X, with cache Y: use it`，X 與 Y 取兩位小數；用快取沒有比較便宜時，把 `use it` 換成 `do not use it`。',
      constraints: ['剛好隔了保留的分鐘數，還讀得到', '兩種一樣貴時，印 `do not use it`'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "1800 90 125 10 5\n0\n4\n8\n14\n", output: "0: write\n4: read\n8: read\n14: write\nwithout cache 0.65, with cache 0.44: use it", note: '第 8 分鐘離第一次寫入已經 8 分鐘，但離上一次使用只有 4 分鐘，所以還在' },
        { kind: 'normal', input: "1800 90 125 10 5\n0\n6\n12\n", output: "0: write\n6: write\n12: write\nwithout cache 0.49, with cache 0.61: do not use it", note: '每次都過期，寫入又比較貴，用了快取反而多花錢' },
      ],
      tests: [
        { kind: 'edge', input: "2000 100 125 10 5\n0\n5\n10\n16\n", output: "0: write\n5: read\n10: read\n16: write\nwithout cache 0.80, with cache 0.54: use it", note: '剛好隔 5 分鐘還在，隔 6 分鐘就過期' },
        { kind: 'edge', input: "2000 100 125 10 5\n30\n", output: "30: write\nwithout cache 0.20, with cache 0.25: do not use it", note: '只用一次，只有寫入的加價' },
        { kind: 'edge', input: "2000 100 200 10 60\n0\n60\n", output: "0: write\n60: read\nwithout cache 0.40, with cache 0.42: do not use it", note: '寫入要兩倍時，再用一次還不夠：兩種算法是 0.40 與 0.42' },
        { kind: 'edge', input: "2000 100 100 50 10\n5\n20\n40\n", output: "5: write\n20: write\n40: write\nwithout cache 0.60, with cache 0.60: do not use it", note: '寫入不加價、每次都過期：和不用快取一樣貴，沒有比較便宜' },
        { kind: 'normal', input: "4000 90 125 10 10\n0\n1\n2\n3\n30\n31\n", output: "0: write\n1: read\n2: read\n3: read\n30: write\n31: read\nwithout cache 2.16, with cache 1.04: use it", note: '中間停了 27 分鐘，要重新寫入一次' },
      ],
      hints: [
        '記住上一次使用的時間。第一次沒有「上一次」。',
        '先把每一次的百分比用整數加起來，再和「次數 × 100」比較，就沒有小數誤差。',
        '常見錯誤（測資會抓到）：忘了寫入的價錢不同；從第一次寫入算保留時間，而不是從上一次使用。',
      ],
      solution: { Python: code`import sys

lines = [line for line in sys.stdin.read().split("\n") if line.strip()]
tokens, price, write, read, keep = map(int, lines[0].split())
times = [int(line) for line in lines[1:]]
percent, last = 0, None                         # 每一次付原價的百分之幾，先用整數加起來
for now in times:
    hit = last is not None and now - last <= keep
    percent += read if hit else write
    print(f"{now}: {'read' if hit else 'write'}")
    last = now                                  # 讀到也算使用，保留時間重新算起
once = tokens * price / 1_000_000               # 這一段不用快取，一次幾元
verdict = "use it" if percent < 100 * len(times) else "do not use it"
print(f"without cache {once * len(times):.2f}, with cache {once * percent / 100:.2f}: {verdict}")` },
      judge: 'none',
    },
    {
      id: 'ops16-x-reuse', title: '這個回答可以給這位客人嗎',
      statement: '語意快取裡存了一些回答，每個都記著是誰的、根據第幾版文件。替每個新問題找出可以用的回答：主人是這位客人或 `everyone`，而且是目前這一版文件的；在這些裡面選相似度最高、並且不低於門檻的。找不到就重新問模型。相似度用餘弦相似度：兩個向量的內積，除以兩個長度的乘積。',
      inputFormat: '第一行是門檻、目前的文件版本與存了幾個回答。接著每行一個回答：`編號 主人 文件版本 x y z`。其餘每行一個問題：`客人 x y z`。',
      outputFormat: '每個問題一行：`客人: 編號 相似度`，相似度取三位小數；沒有可以用的回答時印 `客人: ask the model`。',
      constraints: ['向量的數字都是 0 或正整數，不會全部是 0', '相似度相同時，選先存的', '別的客人的回答，就算問題完全一樣也不能用：那會洩漏他的資料'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "0.98 7 4\na1 everyone 7 9 2 1\na2 Lin 7 2 9 1\na3 everyone 6 1 1 9\na4 everyone 7 2 8 2\nLin 2 9 1\nChen 2 9 1\nChen 1 1 9\n", output: "Lin: a2 1.000\nChen: a4 0.991\nChen: ask the model", note: '同一個問題，Lin 拿到自己的回答，Chen 不能用，改用大家共用的 a4；a3 是第 6 版文件的，不能再用' },
        { kind: 'error', input: "0.98 7 1\na1 Lin 7 2 9 1\nChen 2 9 1\n", output: "Chen: ask the model", note: '問題完全一樣，但那是 Lin 的回答：要重新問模型' },
      ],
      tests: [
        { kind: 'normal', input: "0.95 3 2\np1 everyone 3 5 1 1\np2 everyone 3 4 2 1\nAda 4 2 2\nBen 1 1 5\n", output: "Ada: p2 0.980\nBen: ask the model", note: '選最像的一個；不夠像就問模型' },
        { kind: 'error', input: "0.90 3 3\np1 Ada 3 5 1 1\np2 Ben 3 5 2 1\np3 everyone 3 5 3 1\nCara 5 1 1\nBen 5 1 1\n", output: "Cara: p3 0.943\nBen: p2 0.984", note: '最像的是 Ada 的，Cara 與 Ben 都不能看到' },
        { kind: 'error', input: "0.90 4 2\np1 everyone 3 5 1 1\np2 everyone 4 4 3 1\nAda 5 1 1\n", output: "Ada: p2 0.906", note: '最像的是舊版文件的回答，要用新版的那一個' },
        { kind: 'edge', input: "0.80 1 2\np1 everyone 1 1 2 2\np2 everyone 1 2 4 4\nAda 1 2 2\n", output: "Ada: p1 1.000", note: '兩個一樣像時，用先存的' },
        { kind: 'edge', input: "0.80 1 1\np1 everyone 1 3 4 0\nAda 5 0 0\n", output: "Ada: ask the model", note: '相似度 0.600，比門檻低' },
        { kind: 'edge', input: "0.60 1 0\nAda 5 0 0\n", output: "Ada: ask the model", note: '還沒有存任何回答' },
      ],
      hints: [
        '先排除不能用的，再比相似度。',
        '可以在迴圈裡用 `continue` 跳過主人不對、版本不對的回答。',
        '常見錯誤（測資會抓到）：先找最像的，再檢查是誰的，結果漏掉第二像、其實可以用的；忘了檢查文件版本。',
      ],
      solution: { Python: code`import sys
from math import sqrt

lines = [line for line in sys.stdin.read().split("\n") if line.strip()]
limit, version, count = float(lines[0].split()[0]), *map(int, lines[0].split()[1:])
stored = []
for line in lines[1:1 + count]:
    name, owner, written, *vector = line.split()
    stored.append((name, owner, int(written), [int(x) for x in vector]))

def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / sqrt(sum(x * x for x in a) * sum(y * y for y in b))

for line in lines[1 + count:]:
    customer, *vector = line.split()
    vector = [int(x) for x in vector]
    best = None
    for name, owner, written, kept in stored:
        if owner not in ("everyone", customer) or written != version:
            continue                            # 先排除不能給這位客人看的、舊版的
        score = cosine(vector, kept)
        if score >= limit and (best is None or score > best[0]):
            best = score, name
    print(f"{customer}: {best[1]} {best[0]:.3f}" if best else f"{customer}: ask the model")` },
      judge: 'none',
    },
    {
      id: 'ops16-x-route', title: '用評估題目選派法',
      statement: '每一題都讓小模型和大模型各答過一次，也記下小模型的回答有沒有通過檢查。用這些紀錄比較三種派法：全用小模型、全用大模型、先小後大。先小後大是每題先問小模型，檢查結果是 `ask` 的再問大模型，並改用大模型的回答。總費用是模型費用加上答錯的代價。',
      inputFormat: '第一行是三個整數：小模型一次、大模型一次、答錯一次各要付多少。接著每行一題：`小模型的結果 大模型的結果 檢查`。結果是 `right` 或 `wrong`，檢查是 `ok` 或 `ask`。',
      outputFormat: '依序三行：`small`、`big`、`small first`，格式是 `派法: model 模型費用, right 答對數 of 題數, total 總費用`。最後一行是 `cheapest: 派法`。',
      constraints: ['總費用相同時，選先列出來的派法', '至少有一題'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "6 58 600\nright right ok\nright right ask\nwrong right ask\nwrong right ok\nwrong wrong ask\nright right ok\n", output: "small: model 36, right 3 of 6, total 1836\nbig: model 348, right 5 of 6, total 948\nsmall first: model 210, right 4 of 6, total 1410\ncheapest: big", note: '檢查漏掉一題答錯的，所以先小後大答對的比大模型少一題' },
        { kind: 'normal', input: "6 58 100\nright right ok\nright right ok\nright right ok\nwrong right ask\n", output: "small: model 24, right 3 of 4, total 124\nbig: model 232, right 4 of 4, total 232\nsmall first: model 82, right 4 of 4, total 82\ncheapest: small first", note: '大部分很簡單，答錯的也都檢查得出來：先小後大最便宜' },
      ],
      tests: [
        { kind: 'normal', input: "6 58 10\nright right ok\nright right ok\nwrong right ask\n", output: "small: model 18, right 2 of 3, total 28\nbig: model 174, right 3 of 3, total 174\nsmall first: model 76, right 3 of 3, total 76\ncheapest: small", note: '答錯的代價很小時，全用小模型最便宜' },
        { kind: 'normal', input: "40 58 100\nwrong right ask\nwrong right ask\nright right ask\nright right ok\n", output: "small: model 160, right 2 of 4, total 360\nbig: model 232, right 4 of 4, total 232\nsmall first: model 334, right 4 of 4, total 334\ncheapest: big", note: '小模型不夠便宜，又常常要再問一次：先小後大比全用大模型貴' },
        { kind: 'edge', input: "6 58 600\nright wrong ask\nright wrong ok\n", output: "small: model 12, right 2 of 2, total 12\nbig: model 116, right 0 of 2, total 1316\nsmall first: model 70, right 1 of 2, total 670\ncheapest: small", note: '再問大模型，也可能把對的改成錯的' },
        { kind: 'edge', input: "10 50 0\nright right ask\n", output: "small: model 10, right 1 of 1, total 10\nbig: model 50, right 1 of 1, total 50\nsmall first: model 60, right 1 of 1, total 60\ncheapest: small", note: '先小後大要付兩次：10 + 50' },
        { kind: 'edge', input: "10 10 100\nright right ok\n", output: "small: model 10, right 1 of 1, total 10\nbig: model 10, right 1 of 1, total 10\nsmall first: model 10, right 1 of 1, total 10\ncheapest: small", note: '三種一樣便宜時，選先列出來的 small' },
      ],
      hints: [
        '先小後大：每一題都付小模型的錢，`ask` 的再加上大模型的錢。',
        '改問之後，就用大模型的回答，就算小模型本來是對的。',
        '常見錯誤（測資會抓到）：改問大模型的題目，只算了大模型的錢；兩個模型有一個答對就當成答對。',
      ],
      solution: { Python: code`import sys

lines = [line for line in sys.stdin.read().split("\n") if line.strip()]
small, big, wrong = map(int, lines[0].split())
rows = [line.split() for line in lines[1:]]

def report(name, cost, right):
    total = cost + (len(rows) - right) * wrong
    print(f"{name}: model {cost}, right {right} of {len(rows)}, total {total}")
    return total, name

plans = [
    report("small", small * len(rows), sum(s == "right" for s, b, check in rows)),
    report("big", big * len(rows), sum(b == "right" for s, b, check in rows)),
]
cost = right = 0
for s, b, check in rows:
    cost += small                               # 每一題都先問小模型
    if check == "ask":
        cost += big                             # 不放心的再問大模型，兩次都要付
    right += (b if check == "ask" else s) == "right"
plans.append(report("small first", cost, right))
print(f"cheapest: {min(plans, key=lambda plan: plan[0])[1]}")` },
      judge: 'none',
    },
    {
      id: 'ops16-x-alert', title: '通知，還是先停掉',
      statement: '現在是某一個小時的結尾。先算照現在的速度，預算還能用幾個小時；再找出花費超過平常兩倍的功能，決定怎麼做。預算還夠用時，通知負責的人（`tell`）就好。剩下的時數少於安全時數時，員工用的功能先停掉再通知；給客人用的不能自動停，要馬上打電話找人（`call`）。',
      inputFormat: '第一行是三個整數：本月預算、已經花掉的、安全時數。接著每行一個功能：`名稱 平常一小時花多少 這一小時花多少 誰在用`。誰在用是 `customers` 或 `staff`。',
      outputFormat: '第一行是 `現在一小時共花多少 an hour, budget lasts 幾 hours`，時數無條件捨去；這一小時完全沒有花錢時印 `nothing is being spent`。接著照輸入的順序，每個超過兩倍的功能一行：`名稱: 現在, usually 平常: 做法`，做法是 `tell the owner`、`call the owner` 或 `stop it and tell the owner`。沒有任何功能要處理時印 `nothing unusual`。',
      constraints: ['剛好兩倍不算超過', '剩下的時數剛好等於安全時數，還算夠用', '預算已經用完時，剩下 0 小時'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "80000 19690 72\nanswers 90 95 customers\nsummary 90 540 staff\n", output: "635 an hour, budget lasts 94 hours\nsummary: 540, usually 90: tell the owner", note: '預算還能撐 94 小時：先通知負責的人，不必停' },
        { kind: 'normal', input: "80000 76000 72\nanswers 90 400 customers\nsummary 90 540 staff\n", output: "940 an hour, budget lasts 4 hours\nanswers: 400, usually 90: call the owner\nsummary: 540, usually 90: stop it and tell the owner", note: '只剩 4 小時：員工用的先停；給客人的不能自動停，要馬上找人' },
      ],
      tests: [
        { kind: 'normal', input: "50000 10000 24\nanswers 200 210 customers\nsearch 80 100 customers\nsummary 50 60 staff\n", output: "370 an hour, budget lasts 108 hours\nnothing unusual", note: '都和平常差不多，不用通知任何人' },
        { kind: 'edge', input: "10000 9000 10\nanswers 50 100 customers\nsummary 30 61 staff\n", output: "161 an hour, budget lasts 6 hours\nsummary: 61, usually 30: stop it and tell the owner", note: '剛好兩倍不通知；超過兩倍才通知' },
        { kind: 'edge', input: "1000 400 6\nsummary 20 100 staff\n", output: "100 an hour, budget lasts 6 hours\nsummary: 100, usually 20: tell the owner", note: '剛好還能撐 6 小時，不算少於 6 小時' },
        { kind: 'edge', input: "1000 1200 24\nanswers 20 50 customers\n", output: "50 an hour, budget lasts 0 hours\nanswers: 50, usually 20: call the owner", note: '預算已經用完：剩 0 小時，不是負的' },
        { kind: 'edge', input: "1000 100 24\nanswers 20 0 customers\n", output: "nothing is being spent\nnothing unusual", note: '現在沒有花錢，不能除以 0' },
        { kind: 'edge', input: "1000 900 24\nreport 0 30 staff\n", output: "30 an hour, budget lasts 3 hours\nreport: 30, usually 0: stop it and tell the owner", note: '平常不花錢的功能突然開始花錢' },
      ],
      hints: [
        '速度是這一小時所有功能的花費加起來，不是本月的平均。',
        '完全沒有花錢時，不能拿預算去除以 0。',
        '常見錯誤（測資會抓到）：預算超支時印出負的時數；把給客人用的功能也停掉。',
      ],
      solution: { Python: code`import sys

lines = [line for line in sys.stdin.read().split("\n") if line.strip()]
budget, spent, hours = map(int, lines[0].split())
rows = []
for line in lines[1:]:
    name, usual, now, serves = line.split()
    rows.append((name, int(usual), int(now), serves))
rate = sum(now for name, usual, now, serves in rows)    # 現在一小時花多少，不是整個月的平均
left = None if rate == 0 else max(0, budget - spent) // rate
print("nothing is being spent" if left is None else f"{rate} an hour, budget lasts {left} hours")
told = False
for name, usual, now, serves in rows:
    if now <= 2 * usual:
        continue
    told = True
    soon = left < hours
    if soon and serves == "staff":
        print(f"{name}: {now}, usually {usual}: stop it and tell the owner")
    else:
        print(f"{name}: {now}, usually {usual}: {'call' if soon else 'tell'} the owner")
if not told:
    print("nothing unusual")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ops16-q-unit', prompt: '新版本每次回答便宜了三成，但客人平均要多問一次，轉給真人的也變多。要判斷划不划算，應該看什麼？',
      options: ['每一次呼叫的費用', '每一百萬個 token 的單價', '解決一個問題的總費用', '每次回答平均用了幾個 token'],
      answer: 2, explanation: '要的是把問題解決，所以總費用要除以解決的問題數。只看每次呼叫，看不到客人多問的次數；單價與 token 數更看不出問題解決了沒有。',
    },
    {
      id: 'ops16-q-largest', prompt: '拆開帳單之後，找到的文件占四成，規則占三成，回答占兩成，其他占一成。想先省最多，最應該先看哪裡？',
      options: ['每次附上的文件是不是都需要', '請客人把問題寫短一點', '換一家網路費用比較低的雲端公司', '把回答的字數上限砍掉一半'],
      answer: 0, explanation: '先看最大的那一項。文件占四成，去掉用不到的最有機會省，改完再確認答對率沒有掉。客人的問題與網路都在那一成裡，再怎麼省也有限；回答只占兩成，砍一半最多省一成，還可能寫不完。',
    },
    {
      id: 'ops16-q-expire', prompt: '某個服務寫入快取要加價，保留 5 分鐘。一個內部工具固定每 20 分鐘執行一次，把固定的規則設成快取之後，費用會怎樣？',
      options: ['大約省下九成', '沒有變，因為規則沒有變', '先變貴，用得夠久之後就會變便宜', '變貴，因為每次都要重新寫入'],
      answer: 3, explanation: '間隔 20 分鐘，上一次留下的早就消失了，所以每次都付比較貴的寫入，從來沒有讀到。用得再久也一樣，除非間隔變短，或改用保留比較久的選項。',
    },
    {
      id: 'ops16-q-semantic', prompt: '語意快取把「拆開過的可以退嗎」當成「退貨運費誰付」，給了錯的回答。把相似度的門檻調高，可以完全解決嗎？',
      options: ['可以，門檻夠高就不會錯，也不會少省', '不行，答案不同的問題也可能一樣像', '可以，只要換成數字比較多的向量就好', '不行，所以提示快取也不能用'],
      answer: 1, explanation: '相似度說的是問法像不像，不是答案一不一樣。門檻調高會少錯，也會少用到，而且錯的可能比對的分數還高。向量的數字再多，比的還是問法。提示快取不同，它每次都請模型回答，不會拿到別題的答案。',
    },
    {
      id: 'ops16-q-private', prompt: '兩位客人都問「我的訂單到哪了」。語意快取應該怎麼做？',
      options: ['問題完全相同，直接共用，這樣最省', '把門檻調到 1.000 就可以共用', '共用，但先把回答裡的姓名與電話都遮起來再用', '不共用；個人的回答只能給本人，或完全不存'],
      answer: 3, explanation: '問題相同，答案卻是每個人自己的訂單，共用就是把別人的資料給出去。門檻再高也沒有用，因為兩句話一模一樣。只遮姓名與電話，訂單編號與進度還是別人的。',
    },
    {
      id: 'ops16-q-batch', prompt: '下面哪一件工作，最適合改用批次 API？',
      options: ['每天晚上替當天的對話分類，隔天有空再看', '客人在聊天視窗裡問問題，等著看回答出現', '付款之前判斷這筆交易有沒有問題', '包裹延誤，要在五分鐘內通知客人'],
      answer: 0, explanation: '批次的代價是要等，所以只適合沒有人在等的工作。聊天、付款與緊急通知都要馬上有結果，等好幾個小時就沒有意義了。',
    },
    {
      id: 'ops16-q-route', prompt: '先問小模型，檢查之後不放心的再問大模型。只算模型的費用，什麼時候會比全用大模型更貴？',
      options: ['難題很少，檢查也很準的時候', '大模型比小模型貴很多倍的時候', '小模型不夠便宜，又常常要再問一次的時候', '任何時候都不會，因為小模型一定比大模型便宜'],
      answer: 2, explanation: '改問的題目，小模型和大模型的錢都要付。常常要改問，小模型又省不了多少，加起來就超過全用大模型。只看模型的費用，難題少、檢查準，或兩者的價差很大時，先小後大比較便宜。',
    },
    {
      id: 'ops16-q-alert', prompt: '凌晨兩點，替員工寫摘要的功能突然每小時花平常的六倍，給客人的問答一切正常，預算剩下不到三小時。最好的做法是什麼？',
      options: ['先不動，等預算真的用完再停', '先停掉摘要，通知負責的人；問答繼續', '把所有 AI 功能一起停掉，這樣花費一定會停', '只寄一封信，等上班再看'],
      answer: 1, explanation: '摘要可以晚點補做，先停它就能止住突然多出來的花費，客人也不受影響。全部停掉，客人就得不到回答；只剩不到三小時，等上班或等預算用完都來不及。',
    },
  ],
};
