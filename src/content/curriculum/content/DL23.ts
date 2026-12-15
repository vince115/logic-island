import type { LessonContent } from '../schema';
import type { HeatmapExplorer, InspectQuery, PictureClass } from '@/lib/ml/inspect';

const code = String.raw;

/**
 * DL23 神經網路可解釋性 (ml-explorer: the heatmap explorer, docs/curriculum/DL6C_INTERPRET_SERVING_ENGINE.md §2.1; and
 * python-code in the deep environment). A post office whose urgent parcels were all photographed in the morning sun: a
 * network that answers by the light, the maps that hint at it, and the exam that shows it.
 * tests/dl23-facts.test.ts holds the prose to the page's engine, from 16 starts where the text speaks of every start.
 */
const POST: PictureClass = { pictures: { side: 8, count: 80, noise: 0.1, ink: [0.5, 1], mark: 2, seed: 100 }, maps: 6, learn: { passes: 60, batch: 8, rate: 0.05, momentum: 0.9, seed: 1 }, exam: { count: 200, seed: 200 } };
/** The practice has pictures and starts of its own, so that its numbers are not those of the text. */
const OTHER: PictureClass = { ...POST, pictures: { ...POST.pictures, seed: 300 }, learn: { ...POST.learn, seed: 5 }, exam: { count: 200, seed: 400 } };
const MORNING: HeatmapExplorer['nets'][number] = { label: '急件都在早上拍', marking: 'plus' }, BOTH: typeof MORNING = { label: '早上下午都拍', marking: 'chance' }, AFTERNOON: typeof MORNING = { label: '全部在下午拍', marking: 'none' };
const SAME: HeatmapExplorer['exams'][number] = { label: '亮點只在「＋」上', marking: 'plus' }, BARE: typeof SAME = { label: '都沒有亮點', marking: 'none' }, MOVED: typeof SAME = { label: '亮點只在「×」上', marking: 'cross' };
type Right = Extract<InspectQuery, { of: 'picture-right' }>;
const right = (net: Right['net'], on: Right['on'], seed: number): Right => ({ ...POST, learn: { ...POST.learn, seed }, of: 'picture-right', net, on });
const fourth = { ...POST, net: 'plus' as const, on: 'cross' as const, picture: 4 };

export const DL23: LessonContent = {
  lessonId: 'DL23',
  motivation: '山城郵局在包裹上蓋章：急件蓋「＋」，普通件蓋「×」。局長拍了照片，訓練一個小網路來分揀，考試 200 張全對。裝上輸送帶的第一個下午，急件卻被當成普通件，整車晚了一天。翻出訓練照片才發現，急件都是早上拍的，陽光剛好照在右上角。網路認得的，究竟是章，還是陽光？',
  sections: [
    {
      id: 'dl23-exam', title: '200 張全對，還是學錯了',
      blocks: [
        { type: 'p', text: '我們把照片縮成 8 × 8 格來重現這件事。中間某處蓋著「＋」或「×」，陽光是右上角 2 × 2 格的亮點。訓練用 80 張，急件全部有亮點，普通件全部沒有。按「開始訓練」，再看它在三份考卷上對幾張：' },
        { type: 'example', id: 'dl23-x-exam' },
        { type: 'p', text: '第一份考卷和訓練時一樣，亮點只在急件上，200 張全對。把亮點全部拿掉，只剩 104 張，和亂猜差不多。把亮點改放到普通件上，只對 5 張，幾乎每一張都答反。章完全沒有變，變的只有陽光。' },
        { type: 'p', text: '網路沒有做錯事。訓練資料裡，「有章」和「有陽光」永遠一起出現，它選了比較容易認的那一個。靠著資料裡碰巧相關、實際上無關的線索來答題，叫做捷徑學習，這個線索叫做捷徑特徵。' },
        { type: 'callout', tone: 'warning', title: '考試分數看不出捷徑', text: '考卷如果和訓練資料用同樣的方式蒐集，捷徑在考卷裡也有效，分數就會很高。換了相機、換了醫院、換了季節，分數才突然掉下來。' },
        { type: 'p', text: '問題是，真實的資料不會告訴你捷徑在哪裡。下面先學幾種方法，問網路「這個分數從哪裡來」，找出可疑的地方，最後再用改過的考卷確認。' },
      ],
    },
    {
      id: 'dl23-slope', title: '顯著圖：動哪一格，分數會跟著動',
      blocks: [
        { type: 'p', text: '這個網路只給一個分數，大於 0 就回答「＋」。訓練時，我們算分數對權重的梯度；同樣的方法，也可以算分數對輸入每一格的梯度。梯度的絕對值大，代表那一格稍微變動，分數就跟著變很多。把它畫成圖，就是顯著圖：' },
        { type: 'example', id: 'dl23-x-slope' },
        { type: 'p', text: '練完之後，選第 2 張。這是有亮點的普通件，網路給 3.83 分，回答「＋」，答錯了。把每一塊的梯度大小加起來，圖章是 20.24，亮點是 16.12。再選「都沒有亮點」看同一張圖，右上角只剩 4.39。右上角確實可疑。' },
        { type: 'p', text: '表格裡的「其他地方」有 28.03，比圖章還大。顯著圖常常像這樣佈滿雜點，因為它問的是「稍微動一下會怎樣」，不是「這一格貢獻了幾分」。用 PyTorch 算只要兩步：讓圖片記錄梯度，再對分數呼叫 `backward()`。為了看清楚，這裡的三個卷積核是手寫的，分別找「＋」、右上角的亮塊和「×」：' },
        { type: 'example', id: 'dl23-e-slope' },
        { type: 'p', text: '亮點每一格的梯度是 2，圖章每一格是 1。普通件本來是 −1 分，加上亮點變成 1 分，答案就反了。其他格子是 0，但這不表示網路永遠不看那裡：ReLU 沒有打開的時候，稍微動一下輸入，分數不會變。' },
      ],
    },
    {
      id: 'dl23-cam', title: 'Grad-CAM：從特徵圖找位置',
      blocks: [
        { type: 'p', text: '顯著圖一格一格看，很雜。Grad-CAM 改看最後一層卷積的特徵圖。特徵圖的每一格還對得上原圖的位置，又已經是「這裡有沒有某種圖樣」的答案，所以能指出網路在看哪一帶：' },
        { type: 'list', ordered: true, items: [
          '往前算一次，記下最後一層卷積的每張特徵圖。',
          '算分數對特徵圖每一格的梯度，每張特徵圖取平均，當作這張圖的權重。',
          '每張特徵圖乘上自己的權重，再加在一起。',
          '小於 0 的改成 0，只留下把分數往上推的地方，再放大到原圖的大小。',
        ] },
        { type: 'example', id: 'dl23-x-cam' },
        { type: 'p', text: '一樣選第 2 張。Grad-CAM 在圖章那一塊加起來是 2.09，亮點那一塊是 7.36。這次位置很清楚：讓它回答「＋」的，主要是右上角。' },
        { type: 'p', text: '把熱圖換成「Grad-CAM（留下負的）」，就看得到第四步丟掉的部分：圖章剩 1.51，其他地方是 −4.57。三塊加起來是 4.29（各自四捨五入，會差 0.01），加上偏差 −0.46，正好是分數 3.83。這個網路只有一層卷積，最後取整張圖的平均，才能這樣驗算；層數多的網路，Grad-CAM 加起來通常不等於分數。' },
        { type: 'p', text: '在 PyTorch 裡，可以用 hook 在往前算的時候把特徵圖留下來：' },
        { type: 'example', id: 'dl23-e-cam' },
        { type: 'p', text: '三張特徵圖的權重是 1、2、−1。留下負的時候，亮點是 2，「×」的中心是 −1，加起來等於分數 1。改成 0 之後，「×」就從熱圖上消失了，看起來像是網路完全沒有看到章。其實它看到了，只是那一分是往「×」推的。' },
        { type: 'callout', tone: 'note', title: '位置只是大概', text: '常見的影像網路，最後一層特徵圖可能只有 7 × 7 格。放大回原圖之後，熱圖平滑又好看，但真正的解析度只有那 49 格，不能用它來說網路看的是哪一條邊。' },
      ],
    },
    {
      id: 'dl23-limits', title: '熱圖會讓人看錯的地方',
      blocks: [
        { type: 'p', text: '回到上面的探索器，把網路換成「早上下午都拍」，這個網路的訓練照片裡，急件和普通件都有一半機會出現亮點。還是第 2 張圖、一般的 Grad-CAM：圖章是 0，亮點是 1.46，大部分的顏色都在右上角。看起來比剛才更可疑，它卻答對了。' },
        { type: 'p', text: '看表格最右邊那一欄。真的把亮點清成 0，這個網路的分數只少 1.16；剛才那個網路少了 8.71。熱圖的顏色是跟自己比的，最大的就畫得最深，所以「佔了多少顏色」不能拿來比較兩個網路。它往「×」推的 4 分多，也被第四步丟掉了。' },
        { type: 'table', head: ['看到的', '容易怎麼想', '還要查什麼'], rows: [
          ['熱圖集中在背景', '網路靠背景答題', '清掉背景，分數真的變了多少'],
          ['熱圖集中在主體', '網路學對了', '換掉背景，還答得對嗎'],
          ['某個地方沒有顏色', '網路沒有用到它', '是不是把負的丟掉了，或 ReLU 剛好關著'],
          ['兩種方法的熱圖不一樣', '其中一種算錯了', '它們問的問題本來就不同'],
        ] },
        { type: 'p', text: '還有一個簡單的提醒：按「開始訓練」之前，熱圖就已經有顏色了。權重是隨機抽的，什麼都沒學過，一樣畫得出圖。畫得出來、看起來合理，都不是證據。' },
      ],
    },
    {
      id: 'dl23-others', title: '積分梯度與蓋住一塊',
      blocks: [
        { type: 'p', text: '顯著圖只看現在這一點的梯度。積分梯度從一張空白圖出發，一步一步變成原圖，把一路上的梯度平均，再乘上每一格的數字。這樣，每一格分到的就是「從空白到現在，它讓分數變了多少」，加起來大約等於原圖和空白圖的分數差：' },
        { type: 'example', id: 'dl23-x-path' },
        { type: 'p', text: '第 2 張圖的圖章分到 4.82，亮點分到 8.75，合計 13.87。空白圖的分數是 −10.02，加上去大約是 3.83。空白圖叫做基準，它是人選的；換成全白或模糊的圖，分到的數字就會不同。' },
        { type: 'p', text: '「蓋住一塊」最直接：輪流把每一格和周圍一圈清成 0，看分數少了多少。它不需要梯度，任何模型都能用，但每個位置都要重算一次。蓋住之後的圖，可能和訓練時看過的都不像，網路的反應也就不一定準。' },
        { type: 'table', head: ['方法', '問的是什麼', '要注意'], rows: [
          ['顯著圖', '稍微動這一格，分數變多少', '雜點多；只看大小，不知道方向'],
          ['Grad-CAM', '哪一帶的特徵把分數往上推', '解析度低；負的被丟掉'],
          ['積分梯度', '從基準到原圖，這一格分到多少', '結果跟著基準變'],
          ['蓋住一塊', '少了這一塊，分數少多少', '要算很多次；會產生沒看過的圖'],
        ] },
      ],
    },
    {
      id: 'dl23-swap', title: '改圖片，再考一次',
      blocks: [
        { type: 'p', text: '熱圖給的是線索。要確認網路有沒有靠陽光，就做一份只改了陽光的考卷。下面是三個網路，章都一樣，只有訓練照片的亮點不同：' },
        { type: 'example', id: 'dl23-x-fix' },
        { type: 'p', text: '「急件都在早上拍」的網路從 200 張掉到 5 張。「早上下午都拍」的網路是 199、191、174 張，亮點換了邊，大部分還是答對。換 16 組起始權重重練，前者在第三份考卷最多對 16 張，後者最少也有 165 張，兩邊完全分得開。' },
        { type: 'p', text: '所以修正的方法是改資料：讓急件和普通件都有各種光線，亮點就不再透露答案。那麼乾脆把亮點全部拿掉呢？「全部在下午拍」的網路沒有學到捷徑，但它也從來沒見過亮點。第三份考卷這次只對 103 張，換了起始權重，又可能對到 175 張。沒見過的東西會怎麼影響它，是沒有保證的。' },
        { type: 'list', ordered: true, items: [
          '寫下懷疑：網路可能靠哪一個無關的線索？',
          '用兩種以上的熱圖看幾張答對、幾張答錯的圖，找可疑的位置。',
          '做一份只改了那個線索的考卷，比較分數。這一步才是證據。',
          '補上缺少的資料重新訓練，再考同一份考卷，並換幾個種子確認。',
        ] },
        { type: 'p', text: '這一課知道亮點在哪裡，是因為照片是我們做的。真實的資料要自己找：比較不同相機、地點、日期的分數，或請熟悉現場的人一起看熱圖。沒找到，不代表沒有。' },
      ],
    },
    {
      id: 'dl23-attention', title: '注意力權重可以當作理由嗎',
      blocks: [
        { type: 'p', text: '有注意力層的網路，每個詞會給其他的詞一個權重，加起來是 1，再用這些權重把內容加在一起。權重本來就在那裡，畫出來又好看，很容易被當成「網路為什麼這樣回答」。下面用一個刻意設計的例子，看看哪裡不對：' },
        { type: 'example', id: 'dl23-e-attention' },
        { type: 'p', text: '第一組裡，前兩個詞帶的內容相同。一種權重主要看第一個詞，另一種主要看第二個詞，輸出卻一模一樣。後面的層收到同樣的數字，答案就一樣，所以這兩種權重不可能各自是答案的「理由」。' },
        { type: 'p', text: '第二組的三個詞各有自己的內容，權重一換，輸出就不同了。也就是說，要內容有重複，或某個詞的內容剛好是其他詞的加權平均，才會有很多種權重得到同樣的輸出。因為權重加起來要是 1，詞的數量比內容的維度多 2 個以上時，就一定會有這種情況；這裡是 3 個詞、2 個維度，還沒到。' },
        { type: 'list', items: [
          '權重說明這一層從哪裡拿了內容，這是真的；它沒有說明拿來的內容怎麼影響答案。',
          '經過幾層之後，每個位置都已經混進其他位置的內容，看著「第三個詞」，拿到的不只是第三個詞。',
          '要檢查某個詞重不重要，一樣是動手改：把它換掉或遮住，看答案變不變。',
        ] },
      ],
    },
    {
      id: 'dl23-practice', title: '換你來查',
      blocks: [
        { type: 'p', text: '郵局的另一個分局也練了兩個網路，用的是另一批照片。甲和乙的訓練照片怎麼拍的，沒有人記得。用熱圖和三份考卷查查看，再回答下面的練習：' },
        { type: 'example', id: 'dl23-x-practice' },
        { type: 'callout', tone: 'warning', title: '這裡的結論有多大', text: '圖只有 64 格，網路只有一層卷積，照片是程式產生的，亮點的位置也固定。數字只屬於這個小例子。能帶走的是做法：熱圖找線索，改過的考卷當證據。沒查到捷徑，也不能證明模型沒有問題。' },
      ],
    },
  ],
  examples: [
    { id: 'dl23-e-slope', title: '分數對每一格輸入的梯度', description: '同樣的章，有亮點和沒有亮點各算一次分數；有亮點的印出顯著圖。', code: { Python: code`import torch

torch.set_num_threads(1)
torch.manual_seed(0)
torch.set_default_dtype(torch.float64)

# Three kernels written by hand: a plus, a bright corner, a cross.
conv = torch.nn.Conv2d(1, 3, 3, padding=1)
head = torch.nn.Linear(3, 1, bias=False)
with torch.no_grad():
    conv.weight[:] = torch.tensor([[[[0., 1, 0], [1, 1, 1], [0, 1, 0]]],
                                   [[[0., 0, 0], [0, 1, 1], [0, 1, 1]]],
                                   [[[1., 0, 1], [0, 1, 0], [1, 0, 1]]]])
    conv.bias[:] = torch.tensor([-4., -3., -4.])
    head.weight[:] = torch.tensor([[36., 72., -36.]])


def score(pictures):
    maps = torch.relu(conv(pictures))
    return head(maps.mean((2, 3)))[:, 0]

stamps = {"plus": [(3, 2), (4, 1), (4, 2), (4, 3), (5, 2)], "cross": [(3, 1), (3, 3), (4, 2), (5, 1), (5, 3)]}
bright = [(0, 4), (0, 5), (1, 4), (1, 5)]
for name, lit in [("plus", False), ("plus", True), ("cross", False), ("cross", True)]:
    picture = torch.zeros(1, 1, 6, 6)
    for row, column in stamps[name] + (bright if lit else []):
        picture[0, 0, row, column] = 1
    picture.requires_grad_()
    total = score(picture)
    total.sum().backward()
    slopes = picture.grad[0, 0].abs()
    print(name, "with the bright corner" if lit else "alone", f"score {total.item():.1f}")
    if lit:
        for row in slopes:
            print("  ", " ".join(f"{v:z.0f}" for v in row.tolist()))` }, output: 'plus alone score 1.0\nplus with the bright corner score 3.0\n   0 0 0 0 2 2\n   0 0 0 0 2 2\n   0 0 0 0 0 0\n   0 0 1 0 0 0\n   0 1 1 1 0 0\n   0 0 1 0 0 0\ncross alone score -1.0\ncross with the bright corner score 1.0\n   0 0 0 0 2 2\n   0 0 0 0 2 2\n   0 0 0 0 0 0\n   0 1 0 1 0 0\n   0 0 1 0 0 0\n   0 1 0 1 0 0' },
    { id: 'dl23-e-cam', title: '用 hook 取出特徵圖，算 Grad-CAM', description: '先留下負的，再照 Grad-CAM 的做法把負的改成 0。', code: { Python: code`import torch

torch.set_num_threads(1)
torch.manual_seed(0)
torch.set_default_dtype(torch.float64)

# Three kernels written by hand: a plus, a bright corner, a cross.
conv = torch.nn.Conv2d(1, 3, 3, padding=1)
head = torch.nn.Linear(3, 1, bias=False)
with torch.no_grad():
    conv.weight[:] = torch.tensor([[[[0., 1, 0], [1, 1, 1], [0, 1, 0]]],
                                   [[[0., 0, 0], [0, 1, 1], [0, 1, 1]]],
                                   [[[1., 0, 1], [0, 1, 0], [1, 0, 1]]]])
    conv.bias[:] = torch.tensor([-4., -3., -4.])
    head.weight[:] = torch.tensor([[36., 72., -36.]])

kept = {}


def keep(module, inputs, output):
    kept["maps"] = torch.relu(output)


picture = torch.zeros(1, 1, 6, 6)
for row, column in [(3, 1), (3, 3), (4, 2), (5, 1), (5, 3), (0, 4), (0, 5), (1, 4), (1, 5)]:
    picture[0, 0, row, column] = 1

hook = conv.register_forward_hook(keep)
conv(picture)
hook.remove()

maps = kept["maps"].detach().requires_grad_()
total = head(maps.mean((2, 3)))[:, 0]
total.sum().backward()
weights = maps.grad.mean((2, 3))[0]
signed = (weights[:, None, None] * maps[0]).sum(0).detach()
print(f"a cross with the bright corner, score {total.item():.1f}")
print("weight of each map", [round(w, 2) for w in weights.tolist()])
for name, heat in [("signed", signed), ("Grad-CAM", torch.relu(signed))]:
    print(name)
    for row in heat:
        print("  ", " ".join(f"{v:z2.0f}" for v in row.tolist()))
    print(f"   adds up to {heat.sum().item():.1f}")` }, output: 'a cross with the bright corner, score 1.0\nweight of each map [1.0, 2.0, -1.0]\nsigned\n    0  0  0  0  2  0\n    0  0  0  0  0  0\n    0  0  0  0  0  0\n    0  0  0  0  0  0\n    0  0 -1  0  0  0\n    0  0  0  0  0  0\n   adds up to 1.0\nGrad-CAM\n    0  0  0  0  2  0\n    0  0  0  0  0  0\n    0  0  0  0  0  0\n    0  0  0  0  0  0\n    0  0  0  0  0  0\n    0  0  0  0  0  0\n   adds up to 2.0' },
    { id: 'dl23-e-attention', title: '兩種權重，同一個輸出', description: '刻意讓前兩個詞的內容相同，再換成三個都不同的來對照。', code: { Python: code`import torch

torch.set_num_threads(1)

first = torch.tensor([0.625, 0.125, 0.250])
second = torch.tensor([0.125, 0.625, 0.250])
alike = torch.tensor([[4., 0.], [4., 0.], [0., 8.]])
apart = torch.tensor([[4., 0.], [0., 4.], [0., 8.]])

for name, values in [("two tokens carry the same", alike), ("every token carries its own", apart)]:
    a, b = first @ values, second @ values
    print(name)
    print("   looks at the first ", a.tolist())
    print("   looks at the second", b.tolist())
    print("   same output:", torch.equal(a, b))` }, output: 'two tokens carry the same\n   looks at the first  [3.0, 2.0]\n   looks at the second [3.0, 2.0]\n   same output: True\nevery token carries its own\n   looks at the first  [2.5, 2.5]\n   looks at the second [0.5, 4.5]\n   same output: False' },
  ],
  exercises: [
    {
      id: 'dl23-x-blend', title: '自己算一次 Grad-CAM',
      statement: '給你每張特徵圖的權重，以及特徵圖本身，算出 Grad-CAM，並說出最強的位置和被丟掉的部分。',
      inputFormat: '第一段是一行權重，每張特徵圖一個。之後每段是一張特徵圖，段落之間空一行，每張大小相同。',
      outputFormat: '先印 Grad-CAM，每列一行，印到小數第二位。接著是 `strongest at row 列 column 欄`，從 1 開始數；全部是 0 時印 `nothing pushes the score up`。最後一行 `left out 數字` 是丟掉的負數加起來的大小，印到小數第二位。權重和特徵圖的數量不同時，只印 `every map needs one weight`。',
      constraints: ['先全部加完，再把負的改成 0', '一樣大時，取先遇到的：由上而下、由左而右'],
      samples: [
        { kind: 'normal', input: '1 -2\n\n0 1\n2 0\n\n1 0\n0 0.5\n', output: '0.00 1.00\n2.00 0.00\nstrongest at row 2 column 1\nleft out 3.00', note: '第二張特徵圖的權重是負的' },
      ],
      tests: [
        { kind: 'normal', input: '0.5 1 -1\n\n4 0 0\n0 2 0\n\n0 1 0\n0 0 3\n\n1 1 0\n0 0 1\n', output: '1.00 0.00 0.00\n0.00 1.00 2.00\nstrongest at row 2 column 3\nleft out 0.00', note: '三張特徵圖' },
        { kind: 'edge', input: '-1 -0.5\n\n1 0\n0 2\n\n0 0\n4 0\n', output: '0.00 0.00\n0.00 0.00\nnothing pushes the score up\nleft out 5.00', note: '每一格都沒有大於 0' },
        { kind: 'edge', input: '2 2\n\n0 1\n1 0\n\n0 0\n0 1\n', output: '0.00 2.00\n2.00 2.00\nstrongest at row 1 column 2\nleft out 0.00', note: '三格一樣強' },
        { kind: 'error', input: '1 2 3\n\n1 0\n0 1\n\n0 1\n1 0\n', output: 'every map needs one weight', note: '三個權重，只有兩張特徵圖' },
      ],
      hints: [
        '`(weights[:, None, None] * maps).sum(0)` 一次做完加權相加。',
        '`argmax` 回傳的是攤平之後的位置，要自己換算成列和欄。',
      ],
      solution: { Python: code`import sys

import torch

blocks = sys.stdin.read().strip().split("\n\n")
weights = torch.tensor([float(v) for v in blocks[0].split()], dtype=torch.float64)
maps = torch.tensor([[[float(v) for v in line.split()] for line in b.splitlines()] for b in blocks[1:]], dtype=torch.float64)

if len(weights) != len(maps):
    print("every map needs one weight")
else:
    signed = (weights[:, None, None] * maps).sum(0)
    heat = torch.relu(signed)
    for row in heat:
        print(" ".join(f"{v:z.2f}" for v in row.tolist()))
    if heat.max() > 0:
        at = int(heat.argmax())
        print("strongest at row", at // heat.shape[1] + 1, "column", at % heat.shape[1] + 1)
    else:
        print("nothing pushes the score up")
    print(f"left out {torch.relu(-signed).sum().item():z.2f}")` },
      judge: 'none',
    },
    {
      id: 'dl23-x-cover', title: '蓋住一塊，分數少多少',
      statement: '一個模型的分數是 relu(所有「權重 × 圖」的總和 ＋ 偏差)。用一個正方形，從左上角開始一格一格移動，每次把蓋住的地方清成 0，印出分數少了多少。',
      inputFormat: '三段，段落之間空一行。第一段是正方形的邊長和偏差；第二段是權重；第三段是圖，大小和權重相同。',
      outputFormat: '每個位置一個數字，印到小數第二位，同一列的位置印在同一行。最後一行是 `covering row 列 column 欄 costs most`，指正方形左上角的位置，從 1 開始數；沒有任何位置讓分數變少時印 `no block lowers the score`。正方形放不下時只印 `the block does not fit`。',
      constraints: ['正方形不超出圖的範圍', '一樣大時，取先遇到的'],
      samples: [
        { kind: 'normal', input: '2 -1\n\n1 0 0\n0 1 2\n0 2 1\n\n1 0 0\n0 1 0\n0 1 1\n', output: '2.00 1.00\n3.00 4.00\ncovering row 2 column 2 costs most', note: '2 × 2 的正方形有四個位置' },
      ],
      tests: [
        { kind: 'normal', input: '1 0\n\n1 -2\n3 0\n\n1 1\n1 1\n', output: '1.00 -2.00\n2.00 0.00\ncovering row 2 column 1 costs most', note: '蓋住負的權重，分數反而變高' },
        { kind: 'edge', input: '1 -5\n\n1 1\n1 1\n\n1 1\n1 1\n', output: '0.00 0.00\n0.00 0.00\nno block lowers the score', note: '分數本來就是 0，蓋哪裡都不變' },
        { kind: 'error', input: '3 0\n\n1 1\n1 1\n\n1 0\n0 1\n', output: 'the block does not fit', note: '正方形比圖還大' },
      ],
      hints: [
        '每次都從原圖的 `clone()` 開始蓋，不要蓋在上一次的結果上。',
        '分數變高時，「少了多少」是負數，照樣印出來。',
      ],
      solution: { Python: code`import sys

import torch

first, weights, picture = sys.stdin.read().strip().split("\n\n")
size, bias = int(first.split()[0]), float(first.split()[1])
weights, picture = (torch.tensor([[float(v) for v in line.split()] for line in b.splitlines()], dtype=torch.float64) for b in (weights, picture))


def score(x):
    return torch.relu((weights * x).sum() + bias).item()


rows, columns = picture.shape
if size > min(rows, columns):
    print("the block does not fit")
else:
    whole, best = score(picture), None
    for r in range(rows - size + 1):
        line = []
        for c in range(columns - size + 1):
            covered = picture.clone()
            covered[r:r + size, c:c + size] = 0
            drop = whole - score(covered)
            line.append(f"{drop:z.2f}")
            if drop > 0 and (best is None or drop > best[0]):
                best = (drop, r + 1, c + 1)
        print(" ".join(line))
    print(f"covering row {best[1]} column {best[2]} costs most" if best else "no block lowers the score")` },
      judge: 'none',
    },
    {
      id: 'dl23-x-swap', title: '用兩份考卷判斷有沒有靠捷徑',
      statement: '每個網路考了兩份考卷：線索在原來的位置，以及線索換到另一邊。依照規則，印出每個網路的判斷。',
      inputFormat: '第一行是每份考卷的張數。之後每行一個網路：名字、第一份對幾張、第二份對幾張。',
      outputFormat: '每個網路一行：`名字: 第一份% then 第二份%, 判斷`，百分比印到小數第一位。對的張數超過考卷張數，或考卷沒有任何一張時，印 `名字: check the counts`。',
      constraints: [
        '第一份不到 80%：`has not learned yet`',
        '否則，第二份不到 50%：`follows the mark`；80% 以上：`does not need the mark`；中間：`not clear`',
        '用還沒四捨五入的比例判斷',
      ],
      samples: [
        { kind: 'normal', input: '200\na 200 5\nb 199 174\n', output: 'a: 100.0% then 2.5%, follows the mark\nb: 99.5% then 87.0%, does not need the mark', note: '一個掉到底，一個幾乎不變' },
      ],
      tests: [
        { kind: 'normal', input: '200\nc 197 103\nd 120 100\n', output: 'c: 98.5% then 51.5%, not clear\nd: 60.0% then 50.0%, has not learned yet', note: '中間的，和還沒學會的' },
        { kind: 'edge', input: '10\ne 8 5\nf 8 8\n', output: 'e: 80.0% then 50.0%, not clear\nf: 80.0% then 80.0%, does not need the mark', note: '剛好在界線上' },
        { kind: 'error', input: '50\ng 51 20\nh 45 10\n', output: 'g: check the counts\nh: 90.0% then 20.0%, follows the mark', note: '有一行的數字不可能' },
      ],
      hints: [
        '先檢查數字合不合理，再判斷第一份，最後才看第二份。',
        '第一份就考不好的網路，談不上有沒有捷徑。',
      ],
      solution: { Python: code`import sys

total, *lines = sys.stdin.read().strip().splitlines()
total = int(total)
for line in lines:
    name, *counts = line.split()
    same, moved = (int(v) for v in counts)
    if not 0 < total or max(same, moved) > total:
        print(f"{name}: check the counts")
        continue
    if same / total < 0.8:
        says = "has not learned yet"
    elif moved / total < 0.5:
        says = "follows the mark"
    elif moved / total >= 0.8:
        says = "does not need the mark"
    else:
        says = "not clear"
    print(f"{name}: {100 * same / total:.1f}% then {100 * moved / total:.1f}%, {says}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'dl23-q-short', prompt: '一個分辨狼和狗的模型，考試 97% 正確。訓練和考試的狼都在雪地裡拍。下一步最該做什麼？',
      options: ['直接上線，97% 很高', '再蒐集更多雪地裡的狼', '用沒有雪的狼和雪地裡的狗再考一次', '把網路加深'],
      answer: 2, explanation: '考卷和訓練資料有同樣的捷徑，分數看不出來。只改變雪這一個線索，才知道模型靠的是動物還是背景。',
    },
    {
      id: 'dl23-q-slope', prompt: '顯著圖上某一格的數字是 0。最準確的說法是？',
      options: ['在這張圖上稍微改變這一格，分數不會跟著變', '網路從來不看這一格', '這一格的輸入是 0', '這一格沒有卷積核經過'],
      answer: 0, explanation: '梯度只說明現在這一點附近的情況。ReLU 剛好關著時梯度是 0，把那一格改很多，它可能又打開了。',
    },
    {
      id: 'dl23-q-cam', prompt: 'Grad-CAM 裡，每張特徵圖的權重怎麼來？',
      options: ['人工指定', '特徵圖裡最大的數字', '訓練時另外學一組權重', '分數對這張特徵圖每一格的梯度，取平均'],
      answer: 3, explanation: '梯度的平均代表「這張特徵圖整體變強，分數會往哪裡走、走多快」，所以可以是負的。不需要重新訓練。',
    },
    {
      id: 'dl23-q-lost', prompt: '一個只給一個分數的模型，某個標誌會把分數大幅往下推。一般的 Grad-CAM 在標誌的位置會看到什麼？',
      options: ['最深的顏色', '幾乎沒有顏色，因為負的被改成 0', '一半的顏色', '程式會出錯'],
      answer: 1, explanation: '最後一步只留下把分數往上推的地方。要看往下推的，就留下負的，或對負的分數再算一次。',
    },
    {
      id: 'dl23-q-share', prompt: '模型甲的熱圖有 80% 的顏色在背景，模型乙只有 40%。可以說甲比乙更依賴背景嗎？',
      options: ['可以，80% 比 40% 大', '可以，但只限同一張圖', '不可以，要比較把背景換掉之後，各自的分數和答對率變了多少', '不可以，因為兩個模型不能比較'],
      answer: 2, explanation: '熱圖是和自己比的，負的部分又被丟掉。實際改變輸入，才看得出影響的大小，而且兩個模型可以用同一份考卷比較。',
    },
    {
      id: 'dl23-q-path', prompt: '積分梯度為什麼要選一個基準，例如全黑的圖？',
      options: ['讓計算變快', '它算的是從基準走到原圖，每一格分到多少分數的變化', '因為圖片一定要先變黑', '基準可以讓模型更準'],
      answer: 1, explanation: '沒有起點，就沒有「變了多少」。所以基準不同，分到的數字也會不同，報告結果時要寫清楚用了什麼基準。',
    },
    {
      id: 'dl23-q-attention', prompt: '同事說：「這個詞的注意力權重是 0.7，所以它就是模型這樣回答的原因。」最好的回應是？',
      options: ['先把這個詞換掉或遮住，看答案變不變', '同意，權重越大越重要', '權重沒有任何意義', '0.7 要超過 0.9 才算數'],
      answer: 0, explanation: '權重說明這一層從哪裡拿了內容，但不同的權重可能得到同樣的輸出。要說它是原因，就要動手改看看。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'heatmap', id: 'dl23-x-exam', title: '同樣的章，三種陽光', views: ['check'], ...POST,
        description: '訓練前先看一次，三份考卷都在亂猜。再按「開始訓練」，比較三份考卷。',
        nets: [MORNING], exams: [SAME, BARE, MOVED],
      },
      {
        type: 'heatmap', id: 'dl23-x-slope', title: '顯著圖', views: ['maps'], ...POST,
        description: '先按「開始訓練」，選第 2 張，再切換亮點放的地方。表格把每一塊的梯度大小加起來。',
        nets: [MORNING], exams: [MOVED, BARE, SAME], heats: ['slope'], shown: 6,
      },
      {
        type: 'heatmap', id: 'dl23-x-cam', title: 'Grad-CAM', views: ['maps'], ...POST,
        description: '先按「開始訓練」，選第 2 張。比較兩個網路的熱圖，也比較表格最右邊真的清掉之後的差別。',
        nets: [MORNING, BOTH], exams: [MOVED, BARE, SAME], heats: ['cam', 'signed'], shown: 6,
      },
      {
        type: 'heatmap', id: 'dl23-x-path', title: '積分梯度與蓋住一塊', views: ['maps'], ...POST,
        description: '先按「開始訓練」，選第 2 張，比較兩種方法指出的位置。',
        nets: [MORNING], exams: [MOVED, BARE, SAME], heats: ['path', 'cover'], shown: 6,
      },
      {
        type: 'heatmap', id: 'dl23-x-fix', title: '三種訓練照片', views: ['check'], ...POST,
        description: '三個網路的大小、起始權重和章的位置都相同，只有訓練照片的亮點不同。',
        nets: [MORNING, BOTH, AFTERNOON], exams: [SAME, BARE, MOVED],
      },
      {
        type: 'heatmap', id: 'dl23-x-practice', title: '分局的兩個網路', views: ['maps', 'check'], ...OTHER,
        description: '先用熱圖提出懷疑，再到「換考卷再考一次」確認。',
        nets: [{ label: '甲', marking: 'cross' }, { label: '乙', marking: 'chance' }], exams: [MOVED, BARE, SAME], heats: ['cam', 'signed', 'slope', 'path', 'cover'], shown: 6,
      },
    ],
    exercises: [
      {
        id: 'dl23-m-read', kind: 'table', title: '練習一：熱圖說的，和真的清掉的',
        statement: '用 Grad-CAM 的探索器，預設的種子，網路選「急件都在早上拍」，亮點只在「×」上，看第 4 張，填入三個數字。',
        blanks: [
          { id: 'score', label: '網路給這張圖的分數', query: { ...fourth, of: 'picture-score' }, answer: 1.97, tolerance: 0.01 },
          { id: 'stamp', label: '「Grad-CAM（留下負的）」在圖章那一塊加起來', query: { ...fourth, of: 'picture-heat', heat: 'signed', place: 'stamp' }, answer: 1.3, tolerance: 0.02 },
          { id: 'mark', label: '把亮點清成 0，分數少了多少', query: { ...fourth, of: 'picture-without', what: 'mark' }, answer: 8.28, tolerance: 0.02 },
        ],
        hints: ['要先按「開始訓練」，等兩個網路都練好。', '第二格要把熱圖換成「Grad-CAM（留下負的）」。'],
        explanation: '分數 1.97，大於 0，所以答成「＋」。清掉亮點會少 8.28 分，分數就變成負的，答案會翻回「×」。翻轉答案的是亮點。',
        mistakes: [
          { answer: { score: '1.97', stamp: '1.35', mark: '6.89' }, why: '1.35 是丟掉負的之後的；6.89 是熱圖在亮點加起來的數字，不是真的清掉之後的差別。' },
          { answer: { score: '3.83', stamp: '1.51', mark: '8.71' }, why: '這是第 2 張圖，課文用的那一張。題目問第 4 張。' },
        ],
      },
      {
        id: 'dl23-m-redo', kind: 'table', title: '練習二：換一組起始權重',
        statement: '到「三種訓練照片」的探索器，把種子改成 4，重新訓練，填入亮點只在「×」上的考卷各對幾張。',
        blanks: [
          { id: 'morning', label: '急件都在早上拍', query: right('plus', 'cross', 4), answer: 5, tolerance: 0 },
          { id: 'both', label: '早上下午都拍', query: right('chance', 'cross', 4), answer: 174, tolerance: 0 },
          { id: 'afternoon', label: '全部在下午拍', query: right('none', 'cross', 4), answer: 175, tolerance: 0 },
        ],
        hints: ['種子改了之後，要再按一次「開始訓練」。', '看最右邊那一欄。'],
        explanation: '種子 1 的時候，「全部在下午拍」比「早上下午都拍」少對 71 張；種子 4 卻多對 1 張。只看一次，會得到相反的結論。「急件都在早上拍」則是每次都掉到底，這個差別才站得住。',
        mistakes: [
          { answer: { morning: '5', both: '174', afternoon: '103' }, why: '這是種子 1 的結果。改成 4 之後，要重新訓練。' },
          { answer: { morning: '104', both: '172', afternoon: '173' }, why: '這是中間那一欄，都沒有亮點的考卷。' },
        ],
      },
      {
        id: 'dl23-m-which', kind: 'classify', title: '練習三：靠捷徑，還是沒有？',
        statement: '甲和乙用最後一個探索器查。另外三個情況只有文字描述，依照寫出來的證據判斷。',
        categories: ['靠這個線索答題', '沒有靠這個線索', '證據還不夠'],
        items: [
          { id: 'dl23-c-a', text: '甲，線索是右上角的亮點', answer: 0, why: '亮點只在「×」上時對 197 張，換到「＋」上只剩 1 張。一般的 Grad-CAM 在亮點上是 0，因為亮點把分數往下推，負的被丟掉了；留下負的，或真的把亮點清掉，才看得到。' },
          { id: 'dl23-c-b', text: '乙，線索是右上角的亮點', answer: 1, why: '三份考卷分別對 182、194、199 張，亮點放哪裡，大部分都答對。有亮點的圖，熱圖在右上角有顏色，但清掉之後分數只差不到 2 分。' },
          { id: 'dl23-c-hospital', text: '判讀 X 光片的模型，熱圖常常落在角落的醫院標記上。還沒有人試過把標記拿掉', answer: 2, why: '熱圖只是線索。要把標記蓋掉，或換上別家醫院的標記，再看判讀變不變。' },
          { id: 'dl23-c-boat', text: '辨認船的模型，把水面換成草地之後，答對的比例從 96% 掉到 22%；換成別的水面則沒有變', answer: 0, why: '只改變了背景，船都一樣，答對的比例就掉到底。水面就是它的捷徑。' },
          { id: 'dl23-c-leaf', text: '分辨葉子的模型，熱圖有些顏色在拍照的桌面上。換了五種桌面再考，答對的比例都在 93% 到 95% 之間', answer: 1, why: '桌面換了，結果幾乎不變，所以它沒有靠桌面答題。熱圖上的顏色沒有說明影響有多大。' },
        ],
        hints: ['甲的一般 Grad-CAM 在亮點上沒有顏色，先別下結論，換一種熱圖看看。', '只有熱圖、沒有改過輸入再考的，就還不夠。'],
        explanation: '判斷都來自同一件事：只改那個線索，答案跟著變就是靠它，幾乎不變就是沒有靠它，沒改過就還不知道。',
        mistakes: [
          { answer: { 'dl23-c-a': '1', 'dl23-c-b': '0', 'dl23-c-hospital': '2', 'dl23-c-boat': '0', 'dl23-c-leaf': '1' }, why: '這是只看一般 Grad-CAM 的結果：乙的右上角有顏色，甲沒有。到「換考卷再考一次」看看，兩個的答案剛好相反。' },
          { answer: { 'dl23-c-a': '0', 'dl23-c-b': '1', 'dl23-c-hospital': '0', 'dl23-c-boat': '0', 'dl23-c-leaf': '1' }, why: '醫院標記的例子只有熱圖，還沒有改過圖片再考，不能下結論。' },
        ],
      },
    ],
  },
};
