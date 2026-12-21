import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * LLM21 微調與 LoRA. A python-code + llm-explorer lesson (adapter-lab: the adapter explorer of LLM-4a, docs/curriculum/
 * LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 K): the memory of three ways of tuning, what a low rank can learn, a data set split without the same
 * question on both sides, and stopping in time. No language model is tuned here, and the lesson says so first. What trains on the page is an
 * 8 × 8 matrix; the memory is a sum for a made-up model. The steps with PEFT and TRL were taken from the documentation and not run.
 * The programs use the standard library only and were run to produce the outputs written here. tests/llm21-facts.test.ts holds the prose to the engine.
 *
 * Sources: Hu et al. 2021 (arXiv 2106.09685, §4.1: the frozen weights plus B × A, scaled by α ÷ r; B starts at 0; merged for inference, so
 * no added latency), Dettmers et al. 2023 (arXiv 2305.14314: 4-bit frozen weights, gradients through them into the LoRA). Read on 2026-12-17:
 * PEFT's pages on LoRA and on quantization, TRL's page on SFTTrainer; versions from PyPI (peft 0.22.0, trl 1.20.0, bitsandbytes 0.51.0).
 */
export const LLM21: LessonContent = {
  lessonId: 'LLM21',
  motivation: '圖書館每天收到很多留言，要整理成固定的格式：類別、分館、要不要回電。提示寫得很長，小模型還是常常漏掉欄位。館方有 800 筆人工整理好的範例，想拿來微調。可是一算，70 億個參數全部微調，光是權重、梯度和最佳化器的狀態就要 84 GB，館裡的顯示卡只有 24 GB。有沒有辦法只改一小部分？',
  sections: [
    {
      id: 'llm21-scope', title: '先說清楚：這一課做了什麼',
      blocks: [
        { type: 'callout', tone: 'note', title: '這一課沒有微調語言模型', text: '微調開源的語言模型需要下載權重和一張顯示卡。這一課用同樣的方法訓練一張 8 × 8 的數字表，再計算大模型需要多少記憶體。最後一節列出真正的步驟，但那些步驟沒有在這裡執行過。' },
        { type: 'p', text: 'LLM08 說過微調是什麼：從訓練好的參數出發，用自己的資料再訓練一段時間。DL19 用小型網路試過凍結和全部微調。大型語言模型多了一個問題：參數太多，全部一起學，記憶體放不下。' },
        { type: 'p', text: '只學一小部分參數的方法，合稱參數高效微調（PEFT）。這一課談其中最常用的 LoRA，以及更省記憶體的 QLoRA。' },
      ],
    },
    {
      id: 'llm21-memory', title: '記憶體花在哪裡',
      blocks: [
        { type: 'p', text: '訓練時，每一個要學習的參數，都不只要放它自己。用常見的設定來算，一個參數要 12 個位元組：' },
        { type: 'table', head: ['放什麼', '每個參數', '做什麼用'], rows: [
          ['權重', '2 位元組', '參數本身，用 16 bit 存'],
          ['梯度', '2 位元組', '這一步要往哪個方向改'],
          ['最佳化器的狀態', '8 位元組', 'Adam 替每個參數記住兩個數字，各 4 位元組'],
        ] },
        { type: 'p', text: '所以最貴的不是模型，是「學習」：12 個位元組裡，只有 2 個是模型本身。不學習的參數，就不用放後面兩項。先看「全部微調」，再換成另外兩種：' },
        { type: 'example', id: 'llm21-a-memory' },
        { type: 'table', head: ['做法', '不會變的權重', '學習用的三項', '合計'], rows: [
          ['全部微調', '0 GB', '84.00 GB', '84.00 GB'],
          ['LoRA，秩 16', '14.00 GB', '0.20 GB', '14.20 GB'],
          ['QLoRA，秩 16', '3.94 GB', '0.20 GB', '4.14 GB'],
        ] },
        { type: 'p', text: 'LoRA 只學 16,777,216 個數字，占全部的 0.24%，學習用的三項就從 84 GB 變成 0.20 GB。剩下的 14 GB 是原本的模型，還是要放進來，因為算答案時用得到它。' },
        { type: 'callout', tone: 'warning', title: '這不是實際的用量', text: '訓練時還要存每一層的中間結果，句子越長、一批越多筆，就越大。14.20 GB 的意思是「至少要這麼多」，不是「有 15 GB 就一定夠」。' },
      ],
    },
    {
      id: 'llm21-lora', title: 'LoRA：原本的權重不動，旁邊加一個小修正',
      blocks: [
        { type: 'p', text: '模型裡的一個權重矩陣 W，大小常常是 4096 × 4096，有一千六百多萬個數字。LoRA（low-rank adaptation）把 W 凍結，改學兩個細長的矩陣：B 是 4096 × r，A 是 r × 4096。它們相乘，又變回 4096 × 4096，加到 W 上面。' },
        { type: 'p', text: 'r 叫做秩（rank）。兩個細長矩陣相乘的結果，最多只有 r 種獨立的變化方向，所以叫低秩。下面用 4 × 4 的小矩陣，秩 1：' },
        { type: 'example', id: 'llm21-e-lora' },
        { type: 'p', text: 'B × A 的每一列，都是同一列 `[1, 0, 2, 0]` 的倍數，這就是秩 1 的意思。程式用兩種方式算答案。分開算時，W 完全沒有改；合併時，先把 B × A 加進 W。兩種結果相同。' },
        { type: 'list', items: [
          '訓練時分開放：只有 B 和 A 有梯度，W 不動。',
          'B 一開始全部是 0，所以 B × A 也是 0。第 0 步的模型，和原本的模型完全一樣。',
          '實際會再乘上一個倍率 α ÷ r。α 是自己選的數字，用來控制修正的力道。上面的程式把倍率當成 1。',
          '上線前可以合併：加進 W 之後，參數的數量和原本相同，回答不會變慢。',
          '也可以不合併：B 和 A 合起來只是一個小檔案，叫做 adapter。同一個模型可以配好幾份，一份整理留言，一份寫公告，要用哪一份就接哪一份。',
        ] },
        { type: 'p', text: '省多少要看矩陣有多大。4 × 4 用秩 1，要學的還有一半；4096 × 4096 用秩 16，只有 0.78%。整個模型只有一部分矩陣加上 LoRA，所以前面算出來的比例更低，是 0.24%。' },
      ],
    },
    {
      id: 'llm21-rank', title: '秩要多大？',
      blocks: [
        { type: 'p', text: '下面會真的訓練一張 8 × 8 的表。新工作需要的改變剛好是秩 2，這是故意設計的。訓練誤差是在學過的資料上錯多少，評估誤差是在 200 筆沒看過的資料上錯多少。先選 40 筆，比較每一種秩：' },
        { type: 'example', id: 'llm21-a-low' },
        { type: 'p', text: '40 筆時，秩 1 的評估誤差是 1.058：它只能往一個方向改，再多資料也學不會。秩 2 降到 0.011。秩 4 和全部微調都學得會，但沒有更好。' },
        { type: 'p', text: '再換成 8 筆。全部微調的訓練誤差是 0.000，看起來很完美，評估誤差卻是 0.439；秩 2 的訓練誤差比較高，是 0.055，評估誤差只有 0.167。資料很少時，能改的越多，越容易連雜訊一起背下來，這就是過擬合。' },
        { type: 'p', text: '全部微調的表也看得出時間的影響：第 100 步的評估誤差是 0.251，到第 600 步變成 0.439。訓練誤差一路下降，真正的表現卻在變差。' },
        { type: 'p', text: '那麼永遠選低秩就好嗎？換一個工作，需要的改變用滿了 8 個方向：' },
        { type: 'example', id: 'llm21-a-wide' },
        { type: 'p', text: '這次有 40 筆時，全部微調的評估誤差是 0.027，秩 4 是 0.276，秩 2 是 2.256。需要的改變太多，低秩裝不下。就算只有 8 筆，全部微調也是最低的。' },
        { type: 'callout', tone: 'warning', title: '「秩 2 最好」不能搬到真正的模型', text: '第一個例子的答案是秩 2，是因為題目就是這樣設計的。真正的工作不會告訴你需要幾個方向。常見的做法是從 8 或 16 開始試，用沒訓練過的題目比較，再決定要不要加大。' },
      ],
    },
    {
      id: 'llm21-qlora', title: 'QLoRA：把不動的部分再縮小',
      blocks: [
        { type: 'p', text: '用了 LoRA 之後，記憶體幾乎都是那份不會變的權重。QLoRA 把它改用 4 bit 存，14 GB 變成 3.94 GB。4 bit 應該剛好是四分之一，也就是 3.5 GB，多出來的是每一小組權重要另外記住的倍率。LLM23 會說明怎麼做。' },
        { type: 'p', text: '只有凍結的部分用 4 bit。B 和 A 要一點一點地調整，4 bit 太粗，所以仍然用 16 bit。計算時，4 bit 的權重會先換回 16 bit，梯度穿過它，更新 B 和 A。' },
        { type: 'table', head: ['做法', '好處', '代價'], rows: [
          ['全部微調', '什麼都能改', '最多記憶體；每個工作都要存一整份模型；比較容易忘掉舊能力'],
          ['LoRA', '記憶體少很多；adapter 很小，可以替換', '改變太大的工作可能學不會'],
          ['QLoRA', '最省記憶體', '4 bit 的權重有誤差；每一步多了換回 16 bit 的計算'],
        ] },
        { type: 'p', text: '只看這幾項，圖書館的 24 GB 顯示卡放不下全部微調，放得下另外兩種。LoRA 已經夠用的時候，不必為了更省而用 QLoRA。' },
      ],
    },
    {
      id: 'llm21-data', title: '準備資料：同一題不要跨兩邊',
      blocks: [
        { type: 'p', text: 'LLM08 檢查過指令資料集：重複、空白、偏在一類。準備微調時還要多做一件事：留一部分不拿來訓練，當作評估集。留的時候有一個陷阱。「幾點開門？」和「幾點開門」如果一個在訓練、一個在評估，等於考前看過題目，分數會太好看。' },
        { type: 'example', id: 'llm21-e-data' },
        { type: 'p', text: '程式先把標點和空白拿掉，把同一題的不同寫法放進同一組，再以「組」為單位切分。這只抓得到寫法幾乎相同的題目。「幾點開門」和「早上什麼時候可以進去」意思一樣，程式看不出來，要用向量相似度找，或請人看過。' },
        { type: 'p', text: '最後一行是常見的 messages 格式：一問一答，角色寫清楚。訓練工具會用模型自己的聊天模板，把它排成 token。' },
      ],
    },
    {
      id: 'llm21-compare', title: '什麼時候停，怎麼比',
      blocks: [
        { type: 'p', text: '每隔一段時間，用評估集量一次。評估誤差連續幾次都沒有變好，就停下來，並且用最好的那一次存的檔案，不是最後一次的：' },
        { type: 'example', id: 'llm21-e-stop' },
        { type: 'p', text: '第 300 步之後，訓練誤差還在下降，評估誤差已經回升。容忍的次數設成 2，是因為一次變差可能只是波動。' },
        { type: 'p', text: '評估誤差變低，不代表工作做得更好。還要拿微調前和微調後的模型，做同一批題目，逐題比較。圖書館要看三件事：' },
        { type: 'table', head: ['比什麼', '用哪些題目', '為什麼'], rows: [
          ['新工作有沒有變好', '沒訓練過的留言，看欄位有沒有齊、類別對不對', '這是微調的目的'],
          ['只改提示能做到多少', '同一批留言，用寫得最好的提示和原本的模型', '如果差不多，就不需要微調'],
          ['舊能力有沒有變差', '一般的問答、翻譯、摘要', 'LLM08 說過的災難性遺忘，用 LoRA 也可能發生'],
        ] },
        { type: 'p', text: '題目太少時，差一兩題可能只是運氣。LLM20 說過怎麼計算範圍，以及怎麼成對比較。用來決定何時停止的題目，也不能再拿來報告最後的成績，所以要另外留一份。' },
      ],
    },
    {
      id: 'llm21-real', title: '真正動手時的步驟',
      blocks: [
        { type: 'callout', tone: 'warning', title: '這些步驟沒有在這裡執行過', text: '下表依照官方文件整理，查證日期是 2026-12-17，版本是 PEFT 0.22.0、TRL 1.20.0、bitsandbytes 0.51.0。套件常常改名或換預設值，動手前先看你安裝的版本的說明。' },
        { type: 'table', head: ['步驟', '用什麼', '要注意'], rows: [
          ['1. 選模型', '已經會聽指令的小模型', '先看授權條件，確認可以微調、可以用在你的用途'],
          ['2. 準備資料', '每一筆都有 `messages`', '訓練和評估分開；去掉個人資料'],
          ['3. 設定 LoRA', '`LoraConfig` 的 `r`、`lora_alpha`、`target_modules`、`task_type`', '`target_modules` 決定哪些矩陣加上 LoRA'],
          ['4. 訓練', '`SFTConfig` 與 `SFTTrainer`，把設定交給 `peft_config`', '`eval_strategy` 讓它定期評估；`assistant_only_loss` 只替回答計分'],
          ['5. 記憶體不夠', '`BitsAndBytesConfig` 設定 `load_in_4bit`', '這就是 QLoRA'],
          ['6. 使用', '`PeftModel.from_pretrained` 把 adapter 接到原本的模型', '原本的模型要是同一個版本'],
          ['7. 合併（可以不做）', '`merge_and_unload`', '它會回傳合併好的模型，要接住回傳值；直接合併進 4 bit 的權重會多一次誤差'],
        ] },
        { type: 'p', text: '回到圖書館。先把提示改到最好，量出分數；還是常常漏欄位，才用 800 筆範例微調。24 GB 的顯示卡可以先試 LoRA，秩 16。留出沒訓練過的留言，比較「只改提示」和「微調」，再檢查舊能力。分館名稱會改變的話，還是放在提示裡，不要靠微調記住。' },
      ],
    },
  ],
  examples: [
    {
      id: 'llm21-e-lora', title: 'B × A，分開算和合併算',
      description: '看 B × A 的每一列有什麼關係，再比較兩種算法。把 `A` 全部改成 0，確認答案會變回只用 W 的結果。',
      code: { Python: code`# 原本的權重 W 不動，只學兩個小矩陣：B 是 4 × 1，A 是 1 × 4（秩 1）
W = [[2, 0, 1, 0],
     [0, 1, 0, 3],
     [1, 0, 2, 0],
     [0, 2, 0, 1]]
B = [[1], [0], [2], [-1]]
A = [[1, 0, 2, 0]]

def times(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]

def plus(a, b):
    return [[x + y for x, y in zip(r, s)] for r, s in zip(a, b)]

x = [[1], [2], [3], [4]]
change = times(B, A)
print('B × A：')
for row in change:
    print(row)

# 分開算：原本的結果，加上兩個小矩陣的結果
apart = plus(times(W, x), times(B, times(A, x)))
# 合併後算：先把 B × A 加進 W
merged = times(plus(W, change), x)
print('分開：', [row[0] for row in apart])
print('合併：', [row[0] for row in merged], apart == merged)

count = lambda m: len(m) * len(m[0])
print('全部：', count(W), '個；B 和 A：', count(B) + count(A), '個')
for size, rank in [(4, 1), (4096, 16)]:
    print(f'{size} × {size}，秩 {rank}：{2 * size * rank / size ** 2:.2%}')` },
      output: "B × A：\n[1, 0, 2, 0]\n[0, 0, 0, 0]\n[2, 0, 4, 0]\n[-1, 0, -2, 0]\n分開： [12, 14, 21, 1]\n合併： [12, 14, 21, 1] True\n全部： 16 個；B 和 A： 8 個\n4 × 4，秩 1：50.00%\n4096 × 4096，秩 16：0.78%\n",
    },
    {
      id: 'llm21-e-data', title: '檢查、分組、切分',
      description: '八筆問答裡有缺答案的，也有寫法不同的同一題。看它們分到哪一邊。',
      code: { Python: code`import json

ROWS = [
    {'q': '幾點開門？', 'a': '早上九點。'},
    {'q': '幾點開門', 'a': '九點開門。'},
    {'q': '可以借幾本？', 'a': '最多十本。'},
    {'q': '可以續借嗎？', 'a': ''},
    {'q': '怎麼續借？', 'a': '登入網站，按「續借」。'},
    {'q': '有自習室嗎？', 'a': '有，在三樓。'},
    {'q': '有 自習室 嗎', 'a': '三樓有自習室。'},
    {'q': '可以帶寵物嗎？'},
]

def key(question):
    """只留下字，標點和空白不同也算同一題。"""
    return ''.join(c for c in question if c.isalnum())

groups, dropped = {}, 0
for row in ROWS:
    if not row.get('q', '').strip() or not row.get('a', '').strip():
        dropped += 1                              # 缺欄位，或是空白的回答
        continue
    groups.setdefault(key(row['q']), []).append(row)

# 同一題的不同問法，一定放在同一邊
names = sorted(groups)
held = set(names[::4])                            # 每 4 題留 1 題當評估
train = [r for n in names if n not in held for r in groups[n]]
test = [r for n in names if n in held for r in groups[n]]
print(f'丟掉 {dropped} 筆，{len(names)} 個不同的問題')
print('訓練', len(train), '筆；評估', len(test), '筆')

def message(row):
    return {'messages': [{'role': 'user', 'content': row['q']}, {'role': 'assistant', 'content': row['a']}]}

print(json.dumps(message(test[0]), ensure_ascii=False))` },
      output: "丟掉 2 筆，4 個不同的問題\n訓練 5 筆；評估 1 筆\n{\"messages\": [{\"role\": \"user\", \"content\": \"可以借幾本？\"}, {\"role\": \"assistant\", \"content\": \"最多十本。\"}]}\n",
    },
    {
      id: 'llm21-e-stop', title: '在變差之前停下來',
      description: '把 `PATIENCE` 改成 5，看會不會停。再看最後用的是哪一步的檔案。',
      code: { Python: code`# 每 100 步在沒看過的題目上量一次（示意資料）
train_loss = [1.80, 1.10, 0.72, 0.48, 0.31, 0.20, 0.12]
held_loss  = [1.84, 1.31, 1.09, 1.02, 1.05, 1.14, 1.27]
PATIENCE = 2                                      # 連續幾次沒有變好就停

best, best_step, waited = float('inf'), 0, 0
for i, (a, b) in enumerate(zip(train_loss, held_loss)):
    step = i * 100
    if b < best:
        best, best_step, waited, mark = b, step, 0, '變好，存檔'
    else:
        waited, mark = waited + 1, '沒有變好'
    print(f'{step:4} 訓練 {a:.2f} 評估 {b:.2f} {mark}')
    if waited == PATIENCE:
        print('停止')
        break
print(f'用第 {best_step} 步存的檔案，評估誤差 {best:.2f}')` },
      output: "   0 訓練 1.80 評估 1.84 變好，存檔\n 100 訓練 1.10 評估 1.31 變好，存檔\n 200 訓練 0.72 評估 1.09 變好，存檔\n 300 訓練 0.48 評估 1.02 變好，存檔\n 400 訓練 0.31 評估 1.05 沒有變好\n 500 訓練 0.20 評估 1.14 沒有變好\n停止\n用第 300 步存的檔案，評估誤差 1.02\n",
    },
  ],
  exercises: [
    {
      id: 'llm21-x-merge', title: '把 adapter 合併進權重',
      statement: '給你 W、B、A 與 α，印出合併後的矩陣 W + (α ÷ r) × B × A，以及 LoRA 一共學了幾個數字。',
      inputFormat: '第一行是 n、m、r、α 四個整數。接著 n 行是 W（每行 m 個整數），再 n 行是 B（每行 r 個整數），最後 r 行是 A（每行 m 個整數）。',
      outputFormat: '先印 n 行合併後的矩陣，數字用空白分開。最後一行印 LoRA 學了幾個數字。',
      constraints: ['α 一定是 r 的倍數，所以答案都是整數', 'B 的大小是 n × r，A 的大小是 r × m', 'W 不一定是正方形'],
      samples: [
        { kind: 'normal', input: '2 3 1 2\n1 0 0\n0 1 0\n1\n3\n1 0 2\n', output: '3 0 4\n6 1 12\n5\n', note: '倍率是 2 ÷ 1 = 2；學了 2 + 3 個' },
      ],
      tests: [
        { kind: 'normal', input: '2 2 2 2\n1 2\n3 4\n1 0\n0 1\n5 6\n7 8\n', output: '6 8\n10 12\n8\n', note: '秩和寬度一樣大時，學的數字反而比原本的 4 個多' },
        { kind: 'edge', input: '2 2 1 4\n1 2\n3 4\n0\n0\n5 6\n', output: '1 2\n3 4\n4\n', note: 'B 全是 0，也就是還沒開始訓練：結果和 W 相同' },
        { kind: 'edge', input: '1 4 2 6\n0 0 0 0\n1 -1\n1 2 3 4\n1 1 1 1\n', output: '0 3 6 9\n10\n', note: '只有一列；倍率是 6 ÷ 2 = 3' },
        { kind: 'error', input: '2 2 1 0\n1 2\n3 4\n9\n9\n5 6\n', output: '1 2\n3 4\n4\n', note: 'α 是 0，adapter 完全沒有作用' },
      ],
      hints: ['先算 α // r，再算 B × A 的每一格。', 'B 有 n × r 個數字，A 有 r × m 個，加起來是 r × (n + m)。'],
      solution: { Python: code`n, m, r, alpha = map(int, input().split())
W = [list(map(int, input().split())) for _ in range(n)]
B = [list(map(int, input().split())) for _ in range(n)]
A = [list(map(int, input().split())) for _ in range(r)]
scale = alpha // r
for i in range(n):
    print(*(W[i][j] + scale * sum(B[i][k] * A[k][j] for k in range(r)) for j in range(m)))
print(r * (n + m))` },
      judge: 'none',
    },
    {
      id: 'llm21-x-leak', title: '找出考前看過的題目',
      statement: '檢查評估集裡，有沒有題目已經在訓練資料出現過。只差標點、空白或英文大小寫，也算同一題。',
      inputFormat: '每行是一筆：`T` 或 `E`，一個空白，接著是問題。`T` 是訓練資料，`E` 是評估集。兩種會混在一起。',
      outputFormat: '照輸入的順序，印出每一個洩漏的評估題目（原本的寫法），一行一題。最後一行印 `clean` 和沒有洩漏的評估題目有幾題。',
      constraints: ['比較時只留下字和數字，英文不分大小寫', '訓練資料可能寫在評估題目的後面', '評估集裡自己重複的題目，各算一題'],
      samples: [
        { kind: 'normal', input: 'T 幾點開門？\nE 幾點開門\nE 可以借幾本？\n', output: '幾點開門\nclean 1\n', note: '只差一個問號' },
      ],
      tests: [
        { kind: 'normal', input: 'E Wi-Fi 密碼？\nT 有自習室嗎\nT WiFi密碼\nE 有 自習室 嗎？\nE 怎麼續借？\n', output: 'Wi-Fi 密碼？\n有 自習室 嗎？\nclean 1\n', note: '訓練資料寫在後面，也要找得到' },
        { kind: 'edge', input: 'T 幾點開門？\nE 幾點關門？\nE 週日幾點開門？\n', output: 'clean 2\n', note: '差一個字、多兩個字，都是不同的題目' },
        { kind: 'edge', input: 'T 可以續借嗎\nE 可以續借嗎？\nE 可以續借嗎！\n', output: '可以續借嗎？\n可以續借嗎！\nclean 0\n', note: '兩題都洩漏，一題乾淨的都沒有' },
        { kind: 'error', input: 'T 幾點開門？\n', output: 'clean 0\n', note: '沒有評估題目' },
      ],
      hints: ['先讀完全部的資料，再開始比較。', '`str.isalnum()` 對中文字也是 True，對標點和空白是 False。'],
      solution: { Python: code`import sys

def key(question):
    return "".join(c for c in question.lower() if c.isalnum())

seen, held = set(), []
for line in sys.stdin:
    kind, _, question = line.rstrip("\n").partition(" ")
    if kind == "T":
        seen.add(key(question))
    elif kind == "E":
        held.append(question)
leaked = [q for q in held if key(q) in seen]
for q in leaked:
    print(q)
print("clean", len(held) - len(leaked))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm21-q-why', prompt: 'LoRA 為什麼能把訓練的記憶體降這麼多？',
      options: ['它把原本的模型刪掉了', '它讓每個句子變短', '要學習的參數很少，梯度和最佳化器的狀態也就很少', '它不需要計算梯度'],
      answer: 2, explanation: '學習一個參數要 12 個位元組，其中 10 個是梯度和最佳化器的狀態。原本的模型還在，只是不學習，所以只放權重。',
    },
    {
      id: 'llm21-q-zero', prompt: '剛開始訓練、一步都還沒走時，加上 LoRA 的模型會怎麼回答？',
      options: ['和原本的模型完全一樣，因為 B 全部是 0', '隨機亂答，因為 A 是隨機的', '比原本好一點', '完全不能回答'],
      answer: 0, explanation: 'B 是 0，B × A 就是 0，加上去等於沒有改。所以訓練是從原本的能力出發，不是從亂數出發。',
    },
    {
      id: 'llm21-q-over', prompt: '訓練誤差 0.02，評估誤差從 0.8 升到 1.3，而且還在升。該怎麼做？',
      options: ['繼續訓練，訓練誤差還可以更低', '把評估集也拿來訓練', '把評估誤差從報告裡拿掉', '停止，改用評估誤差最低時存的檔案'],
      answer: 3, explanation: '這是過擬合：學過的越來越熟，沒看過的越來越差。下一次可以試較低的秩、較少的步數，或更多不同的資料。',
    },
    {
      id: 'llm21-q-merge', prompt: '把 adapter 合併進權重之後，哪一件事是對的？',
      options: ['模型變大一倍', '參數的數量和原本一樣，回答不會變慢', '可以隨時換成另一份 adapter', '要重新訓練一次'],
      answer: 1, explanation: 'B × A 的大小和 W 相同，加進去只是改了數字。想要隨時替換，就不要合併，把 adapter 分開放。',
    },
    {
      id: 'llm21-q-low', prompt: '秩 4 的訓練誤差和評估誤差都很高，加了很多資料也沒有下降。最可能的原因？',
      options: ['過擬合了', '評估集洩漏了', '秩太低，裝不下需要的改變', 'B 一開始是 0'],
      answer: 2, explanation: '過擬合時，訓練誤差會很低。兩個都高、加資料也沒用，表示能改的方向不夠，可以試較高的秩。',
    },
    {
      id: 'llm21-q-qlora', prompt: 'QLoRA 裡，哪一部分用 4 bit 存？',
      options: ['凍結的原始權重', 'B 和 A', '梯度', '訓練資料'],
      answer: 0, explanation: '要學習的 B 和 A 每一步只改一點點，4 bit 太粗，會把這些小改變丟掉。不會變的權重才適合壓縮。',
    },
    {
      id: 'llm21-q-split', prompt: '同一個問題有三種寫法，要怎麼切成訓練和評估？',
      options: ['隨機分，這樣最公平', '兩種拿來訓練，一種拿來評估', '三種都刪掉', '三種放在同一邊'],
      answer: 3, explanation: '跨兩邊等於考前看過題目，評估的分數會太高。以「同一題」為單位切分，才量得到沒看過的題目。',
    },
    {
      id: 'llm21-q-when', prompt: '圖書館的開放時間每個月會改。要讓模型答對，先試哪一個？',
      options: ['每個月微調一次', '把最新的開放時間放進提示', '把秩調高', '改用 QLoRA'],
      answer: 1, explanation: '微調適合教固定的做法，例如格式。常常改變的事實放在提示裡，改一行就好，也不會留下舊的答案。',
    },
  ],
  llm: {
    adapters: [
      {
        view: 'memory', id: 'llm21-a-memory', title: '三種方法要多少記憶體',
        description: '先看「全部微調」的四項，再換成 LoRA 和 QLoRA。接著改秩，看合計變多少。',
        params: 7e9, layers: 32, width: 4096, matrices: 4, ranks: [4, 8, 16, 64], rank: 16, kind: 'full',
      },
      {
        view: 'rank', id: 'llm21-a-low', title: '需要的改變是秩 2',
        description: '先用 40 筆，把每一種方法各選一次。再換成 8 筆，比較訓練誤差和評估誤差。',
        seed: 6, change: 2, sizes: [8, 12, 40], size: 40, ranks: [1, 2, 4], method: 'none',
      },
      {
        view: 'rank', id: 'llm21-a-wide', title: '需要的改變用滿 8 個方向',
        description: '同樣的訓練，換一個工作。看哪一種方法的評估誤差最低，低秩差了多少。',
        seed: 6, change: 8, sizes: [8, 40], size: 40, ranks: [1, 2, 4], method: 'none',
      },
    ],
    exercises: [
      {
        id: 'llm21-p-memory', kind: 'table', title: '練習一：換一個秩，要多少記憶體',
        statement: '用「三種方法要多少記憶體」，把秩設成 64。單位是 GB，寫到小數第 2 位；學習的數字用「百萬」，寫到小數第 2 位。',
        blanks: [
          { id: 'lora', label: 'LoRA 的合計（GB）', query: { of: 'tuning-total', explorer: 'llm21-a-memory', kind: 'lora', rank: 64 }, answer: 14.81, tolerance: 0.02 },
          { id: 'qlora', label: 'QLoRA 的合計（GB）', query: { of: 'tuning-total', explorer: 'llm21-a-memory', kind: 'qlora', rank: 64 }, answer: 4.74, tolerance: 0.02 },
          { id: 'count', label: '要學習幾百萬個數字', query: { of: 'tuning-millions', explorer: 'llm21-a-memory', kind: 'lora', rank: 64 }, answer: 67.11, tolerance: 0.02 },
        ],
        hints: ['秩變成 4 倍，學習的數字也變成 4 倍，凍結的部分不變。', '67,108,864 個就是 67.11 百萬個。'],
        explanation: '秩從 16 變成 64，學習用的三項從 0.20 GB 變成 0.81 GB，凍結的部分一點都沒變。和 84 GB 相比，秩對記憶體的影響很小，所以選秩時，主要看學不學得會、會不會過擬合。',
        mistakes: [
          { answer: { lora: '14.2', qlora: '4.14', count: '16.78' }, why: '這是秩 16 的結果。先把秩改成 64。' },
          { answer: { lora: '0.81', qlora: '0.81', count: '67.11' }, why: '0.81 GB 只有學習用的三項，還要加上不會變的權重。' },
        ],
      },
      {
        id: 'llm21-p-over', kind: 'table', title: '練習二：只有 8 筆資料',
        statement: '用「需要的改變是秩 2」，選 8 筆。填入評估誤差，寫到小數第 3 位。',
        blanks: [
          { id: 'early', label: '全部微調，第 100 步', query: { of: 'rank-held', explorer: 'llm21-a-low', method: 'full', size: 8, step: 100 }, answer: 0.251, tolerance: 0.002 },
          { id: 'late', label: '全部微調，第 600 步', query: { of: 'rank-held', explorer: 'llm21-a-low', method: 'full', size: 8 }, answer: 0.439, tolerance: 0.002 },
          { id: 'low', label: '秩 2，第 600 步', query: { of: 'rank-held', explorer: 'llm21-a-low', method: 2, size: 8 }, answer: 0.167, tolerance: 0.002 },
        ],
        hints: ['評估誤差在表格的最右邊一欄。', '「訓練中的誤差」那張表可以看到第 100 步。'],
        explanation: '全部微調從第 100 步到第 600 步，訓練誤差繼續下降，評估誤差卻從 0.251 升到 0.439。早一點停會好一些，但還是比不上秩 2 的 0.167。',
        mistakes: [
          { answer: { early: '0.028', late: '0', low: '0.055' }, why: '這是訓練誤差。題目問的是沒看過的資料，要看評估誤差。' },
          { answer: { early: '0.025', late: '0.027', low: '0.011' }, why: '這是 40 筆資料的結果。把筆數改成 8 筆。' },
        ],
      },
    ],
  },
};
