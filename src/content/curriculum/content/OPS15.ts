import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * OPS15 上線後評估管線 (python-code; docs/curriculum/OPS5_ENGINES.md §2). One question runs through it: prompt B won the offline
 * evaluation and looks better to the judge model, and customers say it got worse. LLM20 teaches the evaluation set, the 95% range and a
 * judge's biases, OPS13 and OPS14 what may be kept of a conversation, OPS06 the canary. New here: which chats to grade and how to weigh
 * them, correcting the judge with a small set graded by people, an A/B test planned before it starts, and feedback that becomes
 * questions. Statistics stay at "how often does this rule say they differ when they are the same", shown by simulation.
 * People, chats and scores are made up. The A/B test's manners are written as common practice, not as a legal duty (OPS17 has the rules).
 * tests/curriculum-code.test.ts runs the programs; tests/ops15-numbers.test.ts holds the text's numbers against them.
 */
export const OPS15: LessonContent = {
  lessonId: 'OPS15',
  motivation: '包裹客服的問答助理要換提示。現在用的是 A，新的 B 比較短、也比較便宜。上線之前，B 在 200 題評估裡答對 93.5%，比 A 的 89.0% 好。上線之後，評審模型也說 B 比較好。可是客服主管說，寄冷藏包裹的客人一直回來抱怨。三個來源說的是同一個助理，結論卻不一樣。這一課學會怎麼從真實的問答找出答案：抽哪些來評、評審說的能信多少、兩版怎麼比才公平，以及怎麼讓下一次的離線評估不再漏掉。',
  sections: [
    {
      id: 'ops15-online', title: '上線之後，再評一次',
      blocks: [
        { type: 'p', text: '「LLM 評估」（LLM20）做的是離線評估：上線之前，用準備好的題目（任務評估集），比較兩個模型或兩版提示。它回答不了一件事：客人真的會問什麼。上線之後，從真實的問答抽一部分來評分，叫做線上評估。兩種都要做：' },
        { type: 'table', head: ['', '離線評估', '線上評估'], rows: [
          ['題目', '準備好的，每次都一樣', '客人真的問的，每週都不同'],
          ['標準答案', '事先寫好', '沒有，要請人或評審模型判斷'],
          ['什麼時候', '上線之前，答錯了也沒有客人看到', '上線之後，客人已經看到回答'],
          ['最適合', '擋下變差的版本', '知道客人遇到的情況，找出評估集漏掉的問題'],
        ] },
        { type: 'p', text: '兩種都會得到答對率：評過的題目裡，答對的占幾 %。LLM20 叫它通過率，「資料漂移與品質監控」（OPS14）叫它正確率，說的是同一件事。' },
        { type: 'p', text: '線上評估每週都做一次，可以排成一條管線，也就是固定的步驟：' },
        { type: 'list', ordered: true, items: [
          '抽樣：每一種問題都抽到一些。',
          '遮蔽：留下內容之前，先拿掉姓名、電話、信箱、地址與包裹編號。',
          '評分：評審模型評很多，再請人評其中一小部分，這叫人工標註。',
          '校正：用人工標註算出評審錯在哪裡，再修正它的分數。',
          '比較：和上週比，也和離線評估比。問題的組成會變，所以要一種一種地比。結論不同，就要找出原因。',
          '補題目：把答錯的、沒看過的問題，加進任務評估集。',
        ] },
        { type: 'p', text: '要評分，就要留下問答的內容。「AI 系統可觀測性」（OPS13）說過，預設是不記內容；要記，就要先決定並寫下理由。線上評估也一樣：只留抽中的，先遮蔽，只讓評分的人看，並在自己訂好的日子刪掉。評審模型如果是外面的服務，要先確認可以把內容送過去。' },
        { type: 'callout', tone: 'note', title: '本課的資料', text: '公司、客人、問答與分數都是虛構的。隨機的部分用固定的亂數種子，每次執行的結果都相同；換一個種子，數字會有一點不同。' },
      ],
    },
    {
      id: 'ops15-sample', title: '抽哪些來評',
      blocks: [
        { type: 'p', text: '先看 A 這一週的 10,000 次問答。一個人一週大約能評 300 次，所以只能抽一部分。最簡單的是隨機抽 300 次。另一種是先分成六種問題，每一種各抽 50 次。分類可以先交給模型，再由人抽幾題確認；分不進去的放在「其他」，也要抽：' },
        { type: 'example', id: 'ops15-e-sample' },
        { type: 'p', text: '隨機抽的 300 次，答對 89.0%，和真正的 87.8% 很接近。可是海關（customs）的問題只占 0.5%，只抽到 1 次。這一種答得好不好，完全看不出來。' },
        { type: 'p', text: '每一種各抽 50 次，就看得到海關只答對 30%，冷藏（cold）只答對 74%。海關一週只有 50 次，等於全部都評了。其他的只看了 50 次，分數可能差 10 個百分點以上：冷藏的 74%，範圍大約是 60% 到 84%。' },
        { type: 'p', text: '六個分數不能直接平均。直接平均是 76.0%，因為它把很少人問的海關，看成和查進度（track）一樣重要。要照真正的比例加權：每個分數乘上它占全部的幾 %，再加起來，得到 87.4%。' },
        { type: 'p', text: '這樣做，全部的分數並沒有變得比較準。兩種抽法的誤差差不多，這一次 87.4% 比較接近，只是運氣。多得到的是每一種問題自己的分數。所以常見的做法是兩種都用：隨機抽一批，再替少見但重要的問題多抽一些，算總分時記得加權。' },
        { type: 'callout', tone: 'warning', title: '不要只評「看起來有問題」的', text: '只看客人抱怨的、或回答特別長的，很容易找到錯誤，但是不能拿來算答對率。那些本來就比較容易錯，算出來會太低，而且和上週不能比。' },
      ],
    },
    {
      id: 'ops15-judge', title: '評審說好，真的好嗎',
      blocks: [
        { type: 'p', text: '請人評 300 次要一週，請評審模型評 4,000 次只要幾分鐘。但是評審會看錯。B 上線了，A 和 B 各給一半的客人用。每一版都請評審看 4,000 個回答，每個客人只取一個，再從裡面隨機抽 400 個，請人評一次。兩版一共 800 個，三個人評了大約一週：' },
        { type: 'example', id: 'ops15-e-judge' },
        { type: 'p', text: '評審說 B 比較好，90.5% 對 86.0%。和人工標註比一比，評審有兩種錯，要分開看：' },
        { type: 'table', head: ['評審的錯', 'A', 'B', '會讓分數'], rows: [
          ['把對的說成錯的', '6.0%', '3.0%', '變低'],
          ['把錯的說成對的', '30.0%', '54.7%', '變高'],
        ] },
        { type: 'p', text: 'B 答錯的時候，有一半以上被評審當成對的。B 的錯誤答案很短、很肯定，評審不知道公司的規定，就相信了。校正之後，B 是 84.1%，A 是 87.5%，順序反過來了。' },
        { type: 'p', text: '只看一致率，看不出這個問題。這裡每一個回答都判了對或錯，沒有「沒結論」的，所以除以全部：評審和人一樣的，A 有 91.0%，B 有 88.8%，兩個都不低。可是在 B 的 45 個錯裡，有 35 個是把錯的說成對的，就把分數推高了。' },
        { type: 'p', text: '校正的算法很簡單。評審說「對」的那一堆裡，看人工標註，有多少真的對；評審說「錯」的那一堆裡，有多少其實是對的。兩堆照大小加起來，就是校正後的答對率。用 A 算一次：86.0% × 95.6% + 14.0% × 37.5% = 87.5%。它要成立，有三個條件：' },
        { type: 'list', items: [
          '人工標註的題目，要從評審看過的裡面隨機抽。只挑有爭議的，算出來就不對。',
          '每一版都要分開標註。如果拿 A 的標註來修正 B，會得到 90.1%，和 84.1% 差很多。',
          '人也要評得準。其中一小部分請兩個人各評一次，看看是不是一致；評的時候，不要告訴他們是哪一版。',
        ] },
        { type: 'p', text: '校正後的數字也有範圍。A 比 B 高 3.4 個百分點，這個差別的 95% 範圍大約是 −1.2 到 7.3。0 也在裡面，所以還不能說 A 一定比較好。能確定的是：「B 比較好」這個結論，證據不夠。' },
        { type: 'p', text: '評審幫了多少忙？只看人評的 400 題，用 LLM20 的 Wilson 區間，A 的 95% 範圍是 83.9% 到 90.4%。加上評審評的 4,000 個，是 84.9% 到 89.8%，只窄了一點。評審越準，幫助才越大。' },
      ],
    },
    {
      id: 'ops15-plan', title: '兩版同時上線之前，先寫好計畫',
      blocks: [
        { type: 'p', text: '剛才兩版已經各給一半的客人用了，可是沒有人先寫下要比什麼、要幾個人、哪一天看結果。這樣看到哪個數字，就容易相信哪個數字。讓兩版同時上線，隨機分給客人，再比較結果，叫做 A/B 測試。這一次從頭再來，先寫好計畫。' },
        { type: 'p', text: '為什麼要同時？不能先用 A 一個月，再換 B 一個月，因為客人問的事每個月都不同。「電子商務與數位平台」（MIS07）也提過，改版前後的差別，不一定是改版造成的。' },
        { type: 'p', text: '它和 OPS06 的金絲雀很像，但是問的事不同。金絲雀問「有沒有壞」，給很少的人，看幾分鐘到幾小時。A/B 測試問「有沒有比較好」，要更多人、更多天。通常先過金絲雀，再開始 A/B 測試。開始之前，先把這五件事寫下來：' },
        { type: 'table', head: ['要寫什麼', '這一次'], rows: [
          ['比什麼', '每個人的第一個問題有沒有答對，由人評分'],
          ['差多少才值得換', '至少 3 個百分點，例如 88% 變成 91%'],
          ['每組要幾個人', '1,634 人'],
          ['什麼時候看結果', '第 14 天結束，而且兩組人數都夠'],
          ['哪些事不能變差', '回答的時間、花費、轉給真人的比例'],
        ] },
        { type: 'example', id: 'ops15-e-plan' },
        { type: 'p', text: '想看出的差別越小，要的人越多。88% 和 93%，每組 536 人就夠；88% 和 91% 要 1,634 人；88% 和 90% 要 3,834 人。這是「真的有這個差別時，八成的機會看得出來」所需要的人數。如果一個月也等不到這麼多人，就不要做 A/B 測試，改用離線評估與人工標註。' },
        { type: 'p', text: '評分的人手也要先算。兩組一共 3,268 題，一個人一週評 300 題，要 11 週，三個人也要將近四週。人手不夠，就只能看比較大的差別。另外，B 比較便宜，所以也可以改問「B 有沒有變差」。問的事不同，需要的人數和判斷的方法也不同，這一課只算「有沒有比較好」。' },
        { type: 'p', text: '同一個人要一直用同一版，不然一下 A、一下 B，分不出是哪一版的功勞。程式把測試的名稱和使用者編號放在一起算 SHA-256（同樣的文字永遠算出同樣的數字），用算出來的數字分組。所以不用另外存一張分組表；換一個測試的名稱，又會重新分。不過每次回答時，仍要記下這次真的用了哪一版。' },
        { type: 'p', text: '看結果之前，先看兩組的人數。10,000 個人分成 4,935 和 5,065，很正常。如果是 5,210 和 4,790，只差四百多人，看起來不多，可是隨機分組幾乎不會這樣。只靠運氣時，結果通常會差多少，叫做標準誤。10,000 人一半一半，兩組的差別，標準誤是 100 人，所以差到 300 人就要停。多半是哪裡壞了，例如其中一版有時打不開，那些人就沒有被記到。先找出原因，再比較；人數不對時，結論可能是反的。' },
        { type: 'callout', tone: 'note', title: '拿真實的客人做測試', text: '尊重客人的做法是：先在說明頁告訴客人會試用新的版本，讓不想參加的人退出，而且不拿會造成嚴重後果的功能來試，例如賠償金額。退出的人在分組之前就排除，兩組都不算。兩版都要先通過離線評估；明明知道比較差的，不要拿給客人用。' },
      ],
    },
    {
      id: 'ops15-rules', title: '每天偷看，會看到不存在的差別',
      blocks: [
        { type: 'p', text: '計畫寫好了，第 5 天 B 領先很多，可以提早結束嗎？用模擬試試看。下面的兩版完全一樣，都是 88%，所以每一次說「不同」都是錯的：' },
        { type: 'example', id: 'ops15-e-rules' },
        { type: 'p', text: '14 天、每天每組 120 人，只在最後一天看一次，有 4.8% 說不同。這是預期的，因為用的是 95% 的標準，本來就會錯大約 5%。每天都看，一看到不同就停，錯的變成 20.6%。看越多次，就有越多次機會剛好碰到運氣。換了天數或人數，這兩個數字會不同，但是每天看一定比較容易錯。' },
        { type: 'list', items: [
          '要提早看，就先寫好看幾次、每一次用多嚴格的標準。也有專門為「一直看」設計的方法，例如循序檢定（sequential testing），這一課不教算法，只要知道它存在。',
          '看到嚴重的錯誤，隨時可以停。這是為了保護客人，不是為了宣布誰贏。',
          '天數用整週，例如 7 天或 14 天，因為平日和週末的客人不同。',
        ] },
        { type: 'p', text: '另一個常見的錯，是把問題數當成人數。每組 100 個人，每人問 10 題，看起來有 1,000 筆資料。可是同一個人的問題很像，問冷藏的人會一直問冷藏。程式假設八成的人每題都答對，兩成的人只答對四成。把它們當成 1,000 個人，兩版明明一樣，卻有 39.9% 說不同。同一個人的問題越像，錯得越多。用什麼分組，就用什麼來數：照人分組，每個人只算一筆，可以只算第一題，也可以先算出每個人自己的答對率。' },
      ],
    },
    {
      id: 'ops15-feedback', title: '「沒幫助」的按鈕，能告訴你什麼',
      blocks: [
        { type: 'p', text: '每個回答下面都有「有幫助」和「沒幫助」。這是最便宜的資料，也最容易看錯。回到 A 那一週的 10,000 次問答。真正答錯的有 1,220 次，這是模擬才知道的，實際工作時不知道。按「沒幫助」的卻只有 160 次，其中 117 次真的答錯；這兩個數字是設定的。' },
        { type: 'list', items: [
          '大部分的錯沒有人說。117 ÷ 1,220，只有大約一成。按「沒幫助」的變少，不代表答得比較好。',
          '按了「沒幫助」，也不一定是答錯。另外 43 次回答是對的，例如客人不喜歡公司的規定。',
          '會按的人和不按的人不同，所以不能拿按鈕的比例當成答對率。',
        ] },
        { type: 'p', text: '它真正的用處，是找出助理不會的問題，放進評估集裡的難題那一份。每一題都要經過這幾步：' },
        { type: 'list', ordered: true, items: [
          '有姓名、電話、信箱、地址或包裹編號的，先改寫到看不出是誰；改不乾淨就不要用。',
          '同一個問題只留一題。大小寫、空白與標點不同，也算同一題。',
          '由熟悉規定的人寫標準答案。不能直接拿助理的回答當答案，它可能就是錯的。',
          '留一部分不給改提示的人看，最後才用來檢查。',
        ] },
        { type: 'p', text: '評估集要分成兩份，分數也分開算。一份放難題，用來確認修好的沒有又壞掉。另一份用來估計答對率，所以不能從按鈕來，要從全部的問答裡隨機抽；重複的可以合成一題，但是要記下有幾次，算分時加權。混在一起，難題越加越多，分數可能越來越低，看起來像助理變笨了。' },
      ],
    },
    {
      id: 'ops15-mix', title: '離線贏了，線上輸了',
      blocks: [
        { type: 'p', text: 'A/B 測試照計畫做完，每一種問題都由人評過，這次沒有用評審模型。為了好對照，全部的分數設定成和前面校正後的一樣；真實的情況不會剛好相同。B 離線贏了 4.5 個百分點，線上卻輸了 3.4 個。把題目的組成放在一起看：' },
        { type: 'example', id: 'ops15-e-mix' },
        { type: 'p', text: '線上有 15% 的問題和冷藏有關，離線的 200 題裡卻一題也沒有。冷藏是夏天才開始的服務，評估集是春天寫的。為了縮短提示，B 刪掉了冷藏的說明，所以這一種從 70% 掉到 30%。離線評估沒有說謊，只是沒有人問它這件事。' },
        { type: 'p', text: '第一件事是把客人都換回 A，因為問冷藏的客人，現在十個有七個得到錯的答案。其實不必等到測試結束。客服主管早就說了，替冷藏多抽一些來評，第一週就看得到，當時就該停。' },
        { type: 'p', text: '不算冷藏，B 在線上也比較好，93.7% 對 90.5%，所以不必放棄它。把冷藏的說明加回 B，在評估集補上冷藏的題目，再從離線評估開始，重新走一次。' },
        { type: 'p', text: '離線和線上的結論不同時，照這個順序查：' },
        { type: 'table', head: ['先問什麼', '怎麼查', '這一次'], rows: [
          ['題目一樣嗎', '比較每一種問題的比例', '離線少了冷藏，就是它'],
          ['評分的方法一樣嗎', '同一批回答，用兩種方法各評一次', '不一樣：離線是和事先寫好的標準答案比，線上沒有標準答案，由人照規定判斷。兩種分數要差不多，才能說不是它'],
          ['環境一樣嗎', '模型的版本、查到的文件、設定', '都一樣'],
          ['差別大過範圍嗎', '看兩邊的人數與範圍', '線上人數夠；離線只有 200 題，贏的也可能是運氣'],
        ] },
        { type: 'callout', tone: 'tip', title: '評估集也要更新', text: '每次換評估集，就給它一個新的版本。換了以後，新舊兩個總分不能直接比，要把現在上線的那一版也放在新的評估集上，重新評一次。' },
      ],
    },
  ],
  examples: [
    { id: 'ops15-e-sample', title: '抽 300 次：隨機抽，或每一種各 50 次', description: '10,000 次問答與答對率都是虛構的，只有模擬才知道真正的答對率。', code: { Python: code`import random

# 虛構：六種問題占全部的幾 %，以及真正答對的比例（實際工作時不知道，要靠抽樣估計）
TOPICS = {"track": (45, .95), "address": (15, .90), "fee": (12, .88), "return": (12.5, .80),
          "cold": (15, .70), "customs": (0.5, .30)}
rng, chats = random.Random(2), []
for topic, (share, right) in TOPICS.items():
    chats += [(topic, rng.random() < right) for _ in range(int(share * 100))]
truth = sum(ok for _, ok in chats) / len(chats)
print(f"{len(chats):,} chats, really right: {truth:.1%}")

simple = rng.sample(chats, 300)                  # 做法一：隨機抽 300 個
print(f"300 at random: {sum(ok for _, ok in simple) / 300:.1%}, "
      f"customs in the sample: {sum(topic == 'customs' for topic, _ in simple)}")

plain = weighted = 0                             # 做法二：每種各抽 50 個，一樣是 300 個
for topic, (share, _) in TOPICS.items():
    part = rng.sample([ok for name, ok in chats if name == topic], 50)
    score = sum(part) / 50
    print(f"  {topic:<8} {share:>4}% of the chats, 50 graded, right {score:.0%}")
    plain += score / len(TOPICS)
    weighted += score * share / 100              # 照真正的比例加權
print(f"50 of each, plain average {plain:.1%}, weighted {weighted:.1%}")` }, output: "10,000 chats, really right: 87.8%\n300 at random: 89.0%, customs in the sample: 1\n  track      45% of the chats, 50 graded, right 94%\n  address    15% of the chats, 50 graded, right 84%\n  fee        12% of the chats, 50 graded, right 92%\n  return   12.5% of the chats, 50 graded, right 82%\n  cold       15% of the chats, 50 graded, right 74%\n  customs   0.5% of the chats, 50 graded, right 30%\n50 of each, plain average 76.0%, weighted 87.4%" },
    { id: 'ops15-e-judge', title: '用 400 題人工標註，校正評審的 4,000 題', description: '評審與人的判斷都是虛構的。範圍的算法，是用同樣的比例重新抽 400 次，看結果會變動多少。', code: { Python: code`import random

# 虛構：評審模型看了 4,000 個回答；另外隨機抽 400 個，請人再評一次。四個數字依序是：
# 人說對、評審也說對；人說對、評審說錯；人說錯、評審說對；人說錯、評審也說錯
VERSIONS = {"A": (3440, (329, 21, 15, 35)), "B": (3619, (326, 10, 35, 29))}


def correct(seen, yes_right, no_right):          # 評審說對的裡面有多少真的對，加上評審說錯、其實對的
    return seen * yes_right + (1 - seen) * no_right


def redraw(share, total):                        # 同樣的比例再抽一次，看結果會變動多少
    return sum(rng.random() < share for _ in range(total)) / total


def middle(values):                              # 去掉最低和最高的 2.5%，剩下的就是 95% 的範圍
    values = sorted(values)
    return values[10], values[-11]


rng, tries = random.Random(15), {}
for name, (passed, (both, missed, fooled, agreed)) in VERSIONS.items():
    seen, yes, no = passed / 4000, both + fooled, missed + agreed
    print(f"{name}: the judge says {seen:.1%}")
    print(f"  right but called wrong: {missed / (both + missed):.1%}, wrong but called right: {fooled / (fooled + agreed):.1%}")
    print(f"  really right: {both / yes:.1%} of those called right, {missed / no:.1%} of those called wrong")
    tries[name] = [correct(redraw(seen, 4000), redraw(both / yes, yes), redraw(missed / no, no)) for _ in range(400)]
    low, high = middle(tries[name])
    print(f"  corrected with 400 graded by people: {correct(seen, both / yes, missed / no):.1%}, probably {low:.1%} to {high:.1%}")
low, high = middle([a - b for a, b in zip(tries["A"], tries["B"])])
print(f"A minus B: probably {low * 100:+.1f} to {high * 100:+.1f} points")` }, output: "A: the judge says 86.0%\n  right but called wrong: 6.0%, wrong but called right: 30.0%\n  really right: 95.6% of those called right, 37.5% of those called wrong\n  corrected with 400 graded by people: 87.5%, probably 84.9% to 89.8%\nB: the judge says 90.5%\n  right but called wrong: 3.0%, wrong but called right: 54.7%\n  really right: 90.3% of those called right, 25.6% of those called wrong\n  corrected with 400 graded by people: 84.1%, probably 81.0% to 87.4%\nA minus B: probably -1.2 to +7.3 points" },
    { id: 'ops15-e-plan', title: '要幾個人、誰在哪一組、人數對不對', description: '使用者編號與人數都是虛構的。兩組的人數差到 3 個標準誤，就先停下來。', code: { Python: code`import hashlib
import math


def group(user, test):                           # 同一個人，同一個測試，永遠是同一組
    number = int(hashlib.sha256(f"{test}:{user}".encode()).hexdigest(), 16)
    return "new" if number % 100 < 50 else "old"


def people(old, new):                            # 每組要幾人：1.96 是 95% 的標準，0.84 是八成的機會看得出來
    return math.ceil((1.96 + 0.84) ** 2 * (old * (1 - old) + new * (1 - new)) / (new - old) ** 2)


def check(new, old):                             # 應該一半一半；差太多，就是分組或紀錄有問題
    far = abs(new - old) / math.sqrt(new + old)
    return "looks fine" if far < 3 else "stop: find out why before reading any result"


for target in (.93, .91, .90):
    print(f"88% vs {target:.0%}: {people(.88, target):,} people in each group")
print("user 101:", group(101, "short-prompt"), "and again", group(101, "short-prompt"), "| another test:", group(101, "new-button"))
new = sum(group(user, "short-prompt") == "new" for user in range(10000))
print(f"{new:,} and {10000 - new:,}: {check(new, 10000 - new)}")
print(f"5,210 and 4,790: {check(5210, 4790)}")` }, output: "88% vs 93%: 536 people in each group\n88% vs 91%: 1,634 people in each group\n88% vs 90%: 3,834 people in each group\nuser 101: old and again old | another test: new\n4,935 and 5,065: looks fine\n5,210 and 4,790: stop: find out why before reading any result" },
    { id: 'ops15-e-rules', title: '兩版完全相同，有幾次會說不同', description: '模擬 1,000 次，設定是 14 天、每天每組 120 人、兩版都答對 88%，都是假設。', code: { Python: code`import math
import random

RUNS, DAYS, A_DAY, RIGHT = 1000, 14, 120, .88    # 設定：14 天，每天每組 120 人，兩版都答對 88%
rng = random.Random(15)


def differ(a, b, people):                        # 兩個比例的差，超過 1.96 個標準誤就說「不同」
    middle = (a + b) / (2 * people)
    error = math.sqrt(2 * middle * (1 - middle) / people)
    return error > 0 and abs(a - b) / people > 1.96 * error


at_end = any_day = 0
for _ in range(RUNS):
    a = b = 0
    stopped = False
    for day in range(1, DAYS + 1):
        a += sum(rng.random() < RIGHT for _ in range(A_DAY))
        b += sum(rng.random() < RIGHT for _ in range(A_DAY))
        stopped = stopped or differ(a, b, day * A_DAY)
    any_day += stopped
    at_end += differ(a, b, DAYS * A_DAY)
print(f"both versions are the same, {RUNS:,} tests")
print(f"look once, on day {DAYS}: {at_end / RUNS:.1%} say they differ")
print(f"look every day and stop at the first difference: {any_day / RUNS:.1%}")

by_question = 0                                  # 另一個錯：每組 100 人，每人問 10 題，當成 1,000 人
for _ in range(RUNS):
    totals = []
    for _ in range(2):
        # 八成的人每題都答對，兩成的人只答對四成
        chances = [1 if rng.random() < .8 else .4 for _ in range(100)]
        totals.append(sum(rng.random() < chance for chance in chances for _ in range(10)))
    by_question += differ(*totals, 1000)
print(f"100 people with 10 questions each, counted as 1,000 people: {by_question / RUNS:.1%}")` }, output: "both versions are the same, 1,000 tests\nlook once, on day 14: 4.8% say they differ\nlook every day and stop at the first difference: 20.6%\n100 people with 10 questions each, counted as 1,000 people: 39.9%" },
    { id: 'ops15-e-mix', title: '同樣的兩版，換一種題目的組成', description: '題數、比例與答對率都是虛構的；最後列出的，是在評估集的比例不到線上一半的問題。', code: { Python: code`# 虛構：每種問題在評估集有幾題、占線上流量的幾 %，以及兩版各答對幾 %
TOPICS = {"track": (60, 45, 95, 95), "address": (50, 15, 90, 94), "fee": (50, 12, 88, 94),
          "return": (40, 12.5, 80, 90), "cold": (0, 15, 70, 30), "customs": (0, 0.5, 30, 50)}


def score(weights, version):
    return sum(w * TOPICS[t][version] for t, w in weights.items()) / sum(weights.values())


def show(name, weights):
    a, b = score(weights, 2), score(weights, 3)
    print(f"{name}: A {a:.1f}%, B {b:.1f}%, better: {'B' if b > a else 'A'}")


online = {topic: row[1] for topic, row in TOPICS.items()}
show("offline, 200 questions  ", {topic: row[0] for topic, row in TOPICS.items()})
show("online                  ", online)
show("online without cold     ", {topic: share for topic, share in online.items() if topic != "cold"})
for topic, (count, share, _, _) in TOPICS.items():
    if count / 200 < share / 100 / 2:            # 在評估集的比例，不到線上的一半
        print(f"  {topic}: {share}% of the traffic, {count / 200:.0%} of the questions")` }, output: "offline, 200 questions  : A 89.0%, B 93.5%, better: B\nonline                  : A 87.5%, B 84.1%, better: A\nonline without cold     : A 90.5%, B 93.7%, better: B\n  cold: 15% of the traffic, 0% of the questions\n  customs: 0.5% of the traffic, 0% of the questions" },
  ],
  exercises: [
    {
      id: 'ops15-x-weigh', title: '每種問題評得不一樣多，全部是幾分',
      statement: '每一種問題都抽了一些來評分，抽的題數和線上的次數沒有關係。算出每一種的答對率，再照線上的次數加權，算出全部的答對率。還沒有評分的那一種不能當成 0 分，要說清楚分數涵蓋了多少問答。',
      inputFormat: '每行一種問題：`名稱 線上有幾次 評了幾題 答對幾題`。',
      outputFormat: '每種一行：`名稱: 比例`，沒有評的印 `名稱: not graded`。最後一行是 `weighted 比例, covers 比例 of the chats`：第一個只用評過的來加權，第二個是評過的那幾種占線上的多少。全部都沒有評，最後一行印 `nothing graded`。比例印成百分比、小數一位，用 `:.1%` 就可以。',
      constraints: ['線上的次數都大於 0', '計算時不要先四捨五入'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "track 4500 50 47\naddress 1500 50 42\ncold 1500 50 37\ncustoms 50 50 15\n", output: "track: 94.0%\naddress: 84.0%\ncold: 74.0%\ncustoms: 30.0%\nweighted 87.6%, covers 100.0% of the chats", note: 'customs 很少，卻和 track 一樣評了 50 題；直接平均四個分數只有 70.5%' },
        { kind: 'edge', input: "track 8000 40 38\nreturn 1500 20 16\ncold 500 0 0\n", output: "track: 95.0%\nreturn: 80.0%\ncold: not graded\nweighted 92.6%, covers 95.0% of the chats", note: 'cold 還沒有評，不能當成 0 分，也要說清楚少了它' },
      ],
      tests: [
        { kind: 'edge', input: "track 900 0 0\n", output: "track: not graded\nnothing graded", note: '什麼都還沒有評' },
        { kind: 'normal', input: "a 1 100 0\nb 999 10 9\n", output: "a: 0.0%\nb: 90.0%\nweighted 89.9%, covers 100.0% of the chats", note: 'a 的題數多，流量卻只有千分之一' },
        { kind: 'edge', input: "track 3000 30 30\nfee 1000 8 5\nnew 4000 0 0\n", output: "track: 100.0%\nfee: 62.5%\nnew: not graded\nweighted 90.6%, covers 50.0% of the chats", note: '評過的主題只占一半的流量' },
        { kind: 'edge', input: "only 10 4 3\n", output: "only: 75.0%\nweighted 75.0%, covers 100.0% of the chats", note: '只有一種主題' },
      ],
      hints: [
        '加權平均 = 每一種的「次數 × 答對率」加起來，再除以次數的總和。',
        '只有評過的那幾種，才放進分子和分母。',
        '常見錯誤（測資會抓到）：直接平均每一種的分數；用評的題數加權；沒有評的也算進分母。',
      ],
      solution: { Python: code`import sys

rows = []
for line in sys.stdin.read().splitlines():
    name, chats, graded, right = line.split()
    rows.append((name, int(chats), int(graded), int(right)))

everything = sum(chats for _, chats, _, _ in rows)
known = [(chats, right / graded) for _, chats, graded, right in rows if graded]
for name, _, graded, right in rows:
    print(f"{name}: {right / graded:.1%}" if graded else f"{name}: not graded")
covered = sum(chats for chats, _ in known)
if known:
    print(f"weighted {sum(chats * score for chats, score in known) / covered:.1%}, covers {covered / everything:.1%} of the chats")
else:
    print("nothing graded")` },
      judge: 'none',
    },
    {
      id: 'ops15-x-judge', title: '校正之後，還是同一版贏嗎',
      statement: '每一版都有評審的結果，以及一小批人工標註。把評審說「對」和說「錯」的分成兩堆，用人工標註看每一堆裡有多少真的對，再照兩堆的大小加起來，就是校正後的答對率。如果人工標註裡，有一堆一題也沒有，就不能校正，要再多標一些；就算評審全部說對，也照這個規則。',
      inputFormat: '每行一版，名稱之後有六個整數：`名稱 評審說對幾個 評審共看幾個 a b c d`。後面四個是人工標註的題數：a 是人和評審都說對，b 是人說對、評審說錯，c 是人說錯、評審說對，d 是兩邊都說錯。',
      outputFormat: '每版一行：`名稱: judge 比例, corrected 比例`，不能校正時印 `名稱: judge 比例, grade more`。最後一行 `judge prefers 名稱, corrected prefers 名稱`，只比較可以校正的版本；一版都沒有，就不印這一行。比例印成百分比、小數一位，用 `:.1%` 就可以。',
      constraints: ['分數相同時，選先列出來的', '比較時用沒有四捨五入的數字'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "A 3440 4000 329 21 15 35\nB 3619 4000 326 10 35 29\n", output: "A: judge 86.0%, corrected 87.5%\nB: judge 90.5%, corrected 84.1%\njudge prefers B, corrected prefers A", note: '評審比較喜歡 B，校正之後是 A' },
        { kind: 'edge', input: "a 180 200 40 0 0 10\nb 190 200 50 0 0 0\n", output: "a: judge 90.0%, corrected 90.0%\nb: judge 95.0%, grade more\njudge prefers a, corrected prefers a", note: 'b 的人工標註裡，沒有一題是評審說錯的，不知道它說錯時準不準' },
      ],
      tests: [
        { kind: 'edge', input: "only 50 100 25 0 0 25\n", output: "only: judge 50.0%, corrected 50.0%\njudge prefers only, corrected prefers only", note: '評審和人完全一致，校正後不變' },
        { kind: 'edge', input: "x 900 1000 60 5 20 15\ny 900 1000 70 5 10 15\n", output: "x: judge 90.0%, corrected 70.0%\ny: judge 90.0%, corrected 81.2%\njudge prefers x, corrected prefers y", note: '評審給一樣的分數，選先列出來的；校正後 y 比較高' },
        { kind: 'normal', input: "long 950 1000 50 2 40 8\nshort 800 1000 78 12 2 8\nmiddle 850 1000 75 8 10 7\n", output: "long: judge 95.0%, corrected 53.8%\nshort: judge 80.0%, corrected 90.0%\nmiddle: judge 85.0%, corrected 83.0%\njudge prefers long, corrected prefers short", note: 'long 的錯誤答案，幾乎都被評審當成對的' },
        { kind: 'error', input: "p 0 50 0 4 0 6\n", output: "p: judge 0.0%, grade more", note: '評審全部說錯，標註裡也沒有一題說對' },
      ],
      hints: [
        '評審說「對」的那一堆，人工標註有 a + c 題，其中 a 題真的對。',
        '評審說「錯」的那一堆，有 b + d 題，其中 b 題其實是對的。',
        '常見錯誤（測資會抓到）：忘了評審說「錯」的裡面也有對的；直接扣掉 c 的比例；只用人工標註算，沒有用評審看過的全部。',
      ],
      solution: { Python: code`import sys

best = {}                          # 評審與校正後，各自最高的是哪一版
for line in sys.stdin.read().splitlines():
    name, *numbers = line.split()
    passed, total, both, missed, fooled, agreed = map(int, numbers)
    seen, yes, no = passed / total, both + fooled, missed + agreed
    if not yes or not no:
        print(f"{name}: judge {seen:.1%}, grade more")
        continue
    corrected = seen * both / yes + (1 - seen) * missed / no
    print(f"{name}: judge {seen:.1%}, corrected {corrected:.1%}")
    for who, score in (("judge", seen), ("corrected", corrected)):
        if who not in best or score > best[who][0]:
            best[who] = score, name
if best:
    print(f"judge prefers {best['judge'][1]}, corrected prefers {best['corrected'][1]}")` },
      judge: 'none',
    },
    {
      id: 'ops15-x-split', title: '先看人數，再看誰贏',
      statement: '每個 A/B 測試都寫明要給新版幾 % 的人。先檢查新版的人數對不對：和應該有的人數差了 3 個標準誤以上，就停下來，不要看結果。人數沒有問題，才比較兩版答對的比例：差別不超過 1.96 個標準誤，就是還看不出來。',
      inputFormat: '每行一個測試：`名稱 新版的百分比 舊版幾人 舊版答對幾人 新版幾人 新版答對幾人`，都是整數。',
      outputFormat: '人數不對時印 `名稱: stop, 新版的人數 people got the new version, expected 應該的人數`，應該的人數印成整數，用 `:.0f` 就可以。人數沒有問題時印 `名稱: 舊版的比例 and 新版的比例, 結論`，結論是 `new is better`、`old is better` 或 `cannot tell`。比例印成百分比、小數一位。',
      constraints: [
        '人數的標準誤 = √（兩版的總人數 × s ×（1 − s）），s 是新版的百分比；剛好差 3 個也要停。一半一半時，和範例的算法結果相同',
        '新版的百分比是 1 到 99，兩版都有人',
        '比例的標準誤 = √（p ×（1 − p）×（1 ÷ 舊版人數 + 1 ÷ 新版人數）），p 是兩版合在一起的答對率',
      ],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "short-prompt 50 2000 1760 2000 1840\nnew-model 50 800 704 810 724\n", output: "short-prompt: 88.0% and 92.0%, new is better\nnew-model: 88.0% and 89.4%, cannot tell", note: '第一個看得出差別，第二個還看不出來' },
        { kind: 'error', input: "button 50 4790 4200 5210 4700\n", output: "button: stop, 5210 people got the new version, expected 5000", note: '人數差太多，先查原因，不看結果' },
      ],
      tests: [
        { kind: 'edge', input: "canary 5 9480 8342 520 452\n", output: "canary: 88.0% and 86.9%, cannot tell", note: '預定只給 5% 的人，520 人是正常的' },
        { kind: 'edge', input: "canary 5 9300 8200 700 630\n", output: "canary: stop, 700 people got the new version, expected 500", note: '同樣預定 5%，700 人就太多了' },
        { kind: 'normal', input: "slow 50 3000 2760 3010 2650\n", output: "slow: 92.0% and 88.0%, old is better", note: '新版比較差' },
        { kind: 'edge', input: "perfect 50 100 100 100 100\n", output: "perfect: 100.0% and 100.0%, cannot tell", note: '兩組全部答對，誤差是 0' },
        { kind: 'edge', input: "border 50 5150 4532 4850 4268\n", output: "border: stop, 4850 people got the new version, expected 5000", note: '差 3 個標準誤就算太多' },
      ],
      hints: [
        '新版應該有的人數 = 總人數 × 新版的百分比，不一定是一半。',
        '兩版都全部答對時，標準誤是 0，差別也是 0，所以看不出來。',
        '常見錯誤（測資會抓到）：永遠當成一半一半；沒有先檢查人數；看到比例不同就宣布誰贏。',
      ],
      solution: { Python: code`import math
import sys

for line in sys.stdin.read().splitlines():
    name, share, *numbers = line.split()
    old, old_right, new, new_right = map(int, numbers)
    people, share = old + new, int(share) / 100
    expected = people * share                    # 新版應該有幾人
    if abs(new - expected) >= 3 * math.sqrt(people * share * (1 - share)):
        print(f"{name}: stop, {new} people got the new version, expected {expected:.0f}")
        continue
    a, b, middle = old_right / old, new_right / new, (old_right + new_right) / people
    error = math.sqrt(middle * (1 - middle) * (1 / old + 1 / new))
    if abs(b - a) <= 1.96 * error:
        print(f"{name}: {a:.1%} and {b:.1%}, cannot tell")
    else:
        print(f"{name}: {a:.1%} and {b:.1%}, {'new' if b > a else 'old'} is better")` },
      judge: 'none',
    },
    {
      id: 'ops15-x-plan', title: '照計畫，今天可以看結果嗎',
      statement: '計畫寫著每組至少要幾個人、至少要幾天。讀入照時間排好的紀錄，每個人只算他的第一題。找出第一個符合計畫的那一天：天數到了，而且兩組的人數都夠。用到那一天結束為止的資料算出結果，之後的都不看。',
      inputFormat: '第一行兩個整數：`每組至少幾人 至少幾天`。其餘每行一題：`第幾天 誰 哪一組 結果`，組別是 `old` 或 `new`，結果是 `right` 或 `wrong`。',
      outputFormat: '可以看結果時印 `read on day 第幾天: old 答對 of 人數, new 答對 of 人數`。還不行時印 `keep going: old 人數 of 需要的人數, new 人數 of 需要的人數`。',
      constraints: ['從第 1 天到最後一天，每一天都至少有一題', '同一個人永遠在同一組', '要等那一天結束才看，所以那一天的每一題都要算'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "2 2\n1 ana old right\n1 ben new wrong\n2 cat old wrong\n2 ana old wrong\n2 dan new right\n3 eve new right\n", output: "read on day 2: old 1 of 2, new 1 of 2", note: '第 2 天兩組都有 2 人，第 3 天的不再算。ana 只算第一題' },
        { kind: 'edge', input: "2 2\n1 ana old right\n1 ana old right\n1 ben new right\n2 cat new right\n", output: "keep going: old 1 of 2, new 2 of 2", note: 'old 只有一個人，問了兩題' },
      ],
      tests: [
        { kind: 'edge', input: "1 3\n1 ana old right\n1 ben new wrong\n2 cat new right\n", output: "keep going: old 1 of 1, new 2 of 1", note: '人數夠了，天數還沒到' },
        { kind: 'edge', input: "2 1\n1 ana old right\n1 ben new right\n2 cat old right\n3 dan new wrong\n4 eve new right\n", output: "read on day 3: old 2 of 2, new 1 of 2", note: '過了預定的天數，人數還不夠，就等到夠的那一天' },
        { kind: 'normal', input: "1 1\n1 ana old wrong\n1 ana old right\n1 ben new right\n1 cat new wrong\n", output: "read on day 1: old 0 of 1, new 1 of 2", note: '當天還沒結束，同一天的都要算；ana 的第一題是錯的' },
        { kind: 'edge', input: "2 1\n1 ana old right\n1 ben new right\n2 cat old right\n2 dan new right\n2 eve old wrong\n3 fay new right\n", output: "read on day 2: old 2 of 3, new 2 of 2", note: '第 1 天每組只有一個人，還不行；第 2 天要算到結束，eve 也算在內' },
        { kind: 'edge', input: "1 1\n", output: "keep going: old 0 of 1, new 0 of 1", note: '還沒有任何人' },
      ],
      hints: [
        '先把同一天的題目放在一起，再一天一天加進去。整天都加完了，才看有沒有符合計畫。',
        '`dict.setdefault` 只有在還沒有這個人的時候才會寫進去，剛好留下第一題。',
        '常見錯誤（測資會抓到）：把題數當成人數；用每個人的最後一題；人數夠了就看，沒有等到天數；天數到了就看，人數還不夠；人數一夠就停，沒有算完那一天。',
      ],
      solution: { Python: code`import sys

first, *lines = sys.stdin.read().splitlines()
need, days = map(int, first.split())

by_day = {}                                      # 第幾天 → 那一天的每一題
for line in lines:
    day, user, group, result = line.split()
    by_day.setdefault(int(day), []).append((user, group, result == "right"))

people = {"old": {}, "new": {}}                  # 每一組：誰 → 第一題有沒有答對
for day, asked in by_day.items():
    for user, group, right in asked:
        people[group].setdefault(user, right)
    if day >= days and all(len(g) >= need for g in people.values()):    # 整天都加完了才判斷
        counts = ", ".join(f"{name} {sum(g.values())} of {len(g)}" for name, g in people.items())
        print(f"read on day {day}: {counts}")
        break
else:
    print("keep going: " + ", ".join(f"{name} {len(g)} of {need}" for name, g in people.items()))` },
      judge: 'none',
    },
    {
      id: 'ops15-x-feedback', title: '哪些回饋可以變成題目',
      statement: '從客人的回饋挑出可以放進評估集的問題。照順序檢查每一題：有客人資料的不用；還沒有標準答案的不用；和已經收進來的是同一個問題，也不用。收進來的每數到第 N 題，就留起來，不給改提示的人看。',
      inputFormat: '第一行是 N。其餘每行一筆：`編號 按了什麼 標準答案 問題`。按了什麼是 `up` 或 `down`；標準答案是 `yes`，還沒有寫好是 `-`；問題是英文，裡面會有空格。',
      outputFormat: '第一行 `for work: 編號, 編號`，是可以給大家用的；第二行 `kept back: 編號, 編號`，是留起來的；沒有就寫 `none`。第三行 `no answer 幾題, repeated 幾題, private 幾題`。',
      constraints: ['問題裡有大寫的 `TW` 或 `@`，就當成有客人的資料。這是練習用的簡化規則，真正的遮蔽還要找姓名、電話和地址', '比較是不是同一題時，不看大小寫、多餘的空白，以及句尾的 `?`、`!`、`.`；句尾的標點可能不只一個，前面也可能有空格', '一題只算在一個原因裡，先檢查到的算', '按 `up` 和 `down` 的都可以用'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "3\n1 down yes Where is my parcel?\n2 down - Can I send ice cream?\n3 up yes where is  my PARCEL\n4 down yes Where is TW12345678?\n5 up yes How do I change the address?\n6 down yes Is Sunday delivery free?\n7 up yes What is the size limit?\n", output: "for work: 1, 5, 7\nkept back: 6\nno answer 1, repeated 1, private 1", note: '3 和 1 是同一個問題；4 有客人的編號；每 3 題留 1 題不給開發看' },
        { kind: 'edge', input: "2\n1 down - Why so slow?\n2 down yes Write to ben@mail.example.\n", output: "for work: none\nkept back: none\nno answer 1, repeated 0, private 1", note: '沒有一題可以用' },
      ],
      tests: [
        { kind: 'edge', input: "2\n1 down - Is it late?\n2 down yes Is it late?\n3 down yes IS IT LATE!\n", output: "for work: 2\nkept back: none\nno answer 1, repeated 1, private 0", note: '第一次沒有標準答案，第二次才有，第三次是重複' },
        { kind: 'edge', input: "5\n1 up yes a\n2 up yes b\n3 up yes c\n4 up yes d\n", output: "for work: 1, 2, 3, 4\nkept back: none\nno answer 0, repeated 0, private 0", note: '還不到 5 題，沒有留下來的' },
        { kind: 'edge', input: "1\n1 up yes a\n2 down yes b\n", output: "for work: none\nkept back: 1, 2\nno answer 0, repeated 0, private 0", note: '全部都留著，沒有可以給開發用的' },
        { kind: 'normal', input: "2\n1 down yes Where is TW1?\n2 up yes My refund is late.\n3 up yes my refund is late\n4 down yes Do you ship to Japan?\n5 down yes Do you ship to Korea?\n6 up yes Do you ship to Japan\n7 up yes Open on Sunday?\n", output: "for work: 2, 5\nkept back: 4, 7\nno answer 0, repeated 2, private 1", note: '去掉重複之後，才數第幾題' },
      ],
      hints: [
        '`line.split(" ", 3)` 只切三刀，問題裡的空格會留著。',
        '`" ".join(text.lower().split())` 會把多餘的空白變成一個。',
        '常見錯誤（測資會抓到）：忘了去掉大小寫與句尾的標點；收進沒有標準答案的；沒有檢查客人的資料；用編號來數第 N 題，不是用收進來的順序。',
      ],
      solution: { Python: code`import sys

first, *lines = sys.stdin.read().splitlines()
every = int(first)

seen, kept, skipped = set(), [], {"no answer": 0, "repeated": 0, "private": 0}
for line in lines:
    number, vote, answer, question = line.split(" ", 3)
    plain = " ".join(question.lower().split()).rstrip("?!. ")
    if "TW" in question or "@" in question:
        skipped["private"] += 1
    elif answer == "-":
        skipped["no answer"] += 1
    elif plain in seen:
        skipped["repeated"] += 1
    else:
        seen.add(plain)
        kept.append(number)
hidden = kept[every - 1::every]
print("for work:", ", ".join(n for n in kept if n not in hidden) or "none")
print("kept back:", ", ".join(hidden) or "none")
print(", ".join(f"{reason} {count}" for reason, count in skipped.items()))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ops15-q-weight', prompt: '線上課程的助理：九成的問題問作業，一成問退費。兩種各評 50 題，作業答對 90%，退費答對 50%。全部的答對率大約是多少？',
      options: ['70%，兩個分數的平均', '50%，要看比較差的那一種', '90%，退費太少，可以不算', '86%，照問題的比例加權'],
      answer: 3, explanation: '90% × 0.9 + 50% × 0.1 = 86%。直接平均會把退費看成占一半。86% 是全部的分數，退費只有 50% 這件事也要另外報告，不能因為少就不說。',
    },
    {
      id: 'ops15-q-judge', prompt: '評審模型說新版答對 94%，舊版 90%。人工標註發現：新版答錯時，有一半被評審說成對的；舊版只有一成。該怎麼做？',
      options: ['兩版用的是同一個評審，所以可以直接比較', '用人工標註把兩版各自校正，再比較', '兩版都扣掉一成，再比較', '改用另一個評審模型，兩版再評一次'],
      answer: 1, explanation: '評審對兩版的錯不一樣多，直接比就不公平，扣掉同樣的數字也沒有用。要用每一版自己的人工標註來校正。換一個評審，也會有它自己的錯，一樣要校正。',
    },
    {
      id: 'ops15-q-ratio', prompt: 'A/B 測試設定一半一半，結果新版有 4,300 人，舊版有 5,700 人。新版的答對率高了 6 個百分點。下一步是什麼？',
      options: ['先找出人數為什麼差這麼多，結果先不看', '新版贏了，先換八成，沒問題再全部換', '把舊版的人隨機刪掉一些，讓兩組一樣多', '再多跑一週，人數就會平均'],
      answer: 0, explanation: '隨機分組幾乎不可能差這麼多，代表分組或紀錄有問題，例如新版太慢，有些人還沒被記到就離開。少掉的人可能剛好是遇到問題的人，所以刪資料或多跑一週，都救不回來。',
    },
    {
      id: 'ops15-q-peek', prompt: '計畫寫的是跑 14 天。第 4 天，新版領先的差別剛好超過標準，同事想馬上宣布新版贏了。怎麼回答比較好？',
      options: ['可以，超過標準就是有差別，哪一天看都一樣', '可以，再多看一天，還是領先就宣布', '照計畫等到第 14 天，提早停容易出錯', '不行，測試開始之後，發生什麼事都不能停'],
      answer: 2, explanation: '每天看、看到差別就停，會把運氣當成差別。課文的模擬裡，兩版一樣，這樣做仍有 20.6% 說不同。多看一天，也只是再多碰一次運氣。不過出現嚴重的錯誤時，可以隨時停下來保護客人。',
    },
    {
      id: 'ops15-q-unit', prompt: '照「人」分組，每組 200 人，每個人平均問了 5 題。計算人數夠不夠時，每組應該算多少？',
      options: ['1,000，因為一共評了 1,000 題', '200，因為同一個人的問題很像', '400，因為兩組的人都要算進去', '40，因為每個人問了 5 題，要除以 5'],
      answer: 1, explanation: '用什麼分組，就用什麼來數。同一個人的五題很像，沒有五個人那麼多的資訊。當成 1,000，就會太容易說「不同」。計畫寫的是每組要幾人，所以兩組也不能加在一起。',
    },
    {
      id: 'ops15-q-button', prompt: '改版之後，按「沒幫助」的比例從 2% 降到 1%。可以報告「答錯的少了一半」嗎？',
      options: ['可以，比例少了一半，錯誤就少了一半', '可以，只要一週的問答超過一萬次', '不行，按鈕的資料完全沒有用處', '不行，會按的人很少，還要抽樣評分'],
      answer: 3, explanation: '會按的人本來就少，按鈕換了位置或顏色，比例也會變。要知道答錯多少，還是要抽樣評分。按鈕也不是沒有用，它很適合拿來找值得加進評估集的問題。',
    },
    {
      id: 'ops15-q-offline', prompt: '食譜助理的新版，離線評估贏了 5 個百分點，上線後卻輸了 4 個。評分的方法、模型與設定都查過，兩邊一樣，人數也夠。接著先查什麼？',
      options: ['線上有沒有評估集缺少的問題', '評審模型是不是應該換成更大的', '按「沒幫助」的比例有沒有上升', '評估集的題數要不要加到兩倍'],
      answer: 0, explanation: '其他條件都一樣，最可能不同的就是題目。比較兩邊每一種問題的比例，常常會發現評估集少了新的一種。同樣的幾種題目就算加到兩倍，還是看不到沒有的那一種。',
    },
    {
      id: 'ops15-q-set', prompt: '想把客人的回饋加進評估集。哪一種做法最好？',
      options: ['只收按「沒幫助」的，並用助理當時的回答當標準答案', '收進來之後，和舊的分數直接比較，看看進步多少', '遮蔽、去重複、由人寫答案，並留一部分當檢查用', '全部收進來，有客人資料的也留著，題目越多越好'],
      answer: 2, explanation: '助理的回答可能就是錯的，不能當標準答案。重複的題目會讓某一種問題算很多次。評估集換了，舊的分數就不能直接比，要把現在的版本重新評一次。',
    },
  ],
};
