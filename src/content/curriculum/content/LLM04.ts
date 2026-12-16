import type { LessonContent } from '../schema';
import type { Head, Matrix } from '@/lib/ml/attend';
import type { BlockSpec } from '@/lib/ml/block';
import type { Sentence } from '@/lib/ml/sequential';

const code = String.raw;

/**
 * LLM04 用 Transformer 做語言模型 (python-code with NumPy, and ml-explorer: the block explorer of DL18 as a whole tiny language
 * model, and the self-attention explorer with and without the causal mask).
 *
 * One toy model, a block of four numbers a word, with weights written for the lesson (the output layer was fitted to the
 * shares wanted and rounded to one decimal; nothing is learned, and the lesson says so). 喝 looks back for a time of day.
 * What a covered word can see is shown as attention and as counts of made-up orders, never as a model's shares. The NumPy
 * programs hold the same weights and print the explorers' numbers. tests/llm04-facts.test.ts holds the prose, the outputs and
 * the mistakes to the page's engine.
 */
const VECTORS: Record<string, number[]> = { '〈開始〉': [1, 1, 1, -1], 早上: [2, 0, 0, 0], 晚上: [0, 2, 0, 0], 喝: [0, 0, 2, 0], 咖啡: [1, 0, 0, 2], 茶: [0, 1, 0, 2], '〈蓋住〉': [-1, -1, 1, 1] };
const said = (...words: string[]): Sentence => ({ label: words.filter(w => w !== '〈開始〉').join(' '), tokens: words.map(label => ({ label, vector: VECTORS[label] })) });
const COFFEE = said('〈開始〉', '早上', '喝', '咖啡'), TEA = said('〈開始〉', '早上', '喝', '茶'), NIGHT = said('〈開始〉', '晚上', '喝', '茶');
const size = (k: number): Matrix => [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => i === j ? k : 0));
/** 喝 asks; a time of day answers, and a drink answers louder. */
const LOOK: Head = { query: [[0], [0], [3], [0]], key: [[1], [1], [-1], [2]] };
const WRITER: BlockSpec = {
  self: { heads: [{ ...LOOK, value: [[1, 0], [0, 1], [0, 0], [0, 0]] }], out: [[1, 0, 0, 0], [0, 1, 0, 0]] }, up: size(1), down: size(0.5),
  words: [[0.5, 0.4, 1.2, -0.3, -1.1, -0.7], [0.5, 0.4, 1.2, -1.1, -0.3, -0.7], [0, -0.1, -3, 1.6, 1.6, -0.1], [-0.9, -0.8, 0.5, -0.2, -0.2, 1.5]],
};
/** 〈蓋住〉 asks: it looks for a time of day or a drink, before it or after it. */
const FILL: Head = { query: [[-1], [-1], [1], [1]], key: [[1], [1], [-1], [2]] };
const WORDS = ['早上', '晚上', '喝', '咖啡', '茶', '〈結束〉'];
const read = (sentence: Sentence, mask: 'none' | 'causal', step: number, row: number, word: string) => ({ of: 'block-value' as const, tokens: sentence.tokens.map(t => t.vector), block: WRITER, mask, step, row, column: WORDS.indexOf(word) + 1 });
const share = (scores: number[], at: number) => ({ of: 'softmax' as const, scores, at });

export const LLM04: LessonContent = {
  lessonId: 'LLM04',
  motivation: '飲料店想在點餐的輸入框加上「猜下一個詞」：客人打了「早上 喝」，畫面就提示「咖啡」。LLM01 已經看過，語言模型每次替下一個 token 算機率，挑一個，再繼續；DL18 已經組好 Transformer 的區塊。中間還差一段：區塊裡的數字，怎麼變成下一個詞的機率？訓練時又怎麼確定模型沒有偷看答案？這一課用一個只有 6 個詞的小模型，從 token 一路走到寫完一句話，每個數字都看得到。最後換一種遮罩，同樣的零件就變成另一類模型：BERT。',
  sections: [
    {
      id: 'llm04-flow', title: '從 token 到 logits',
      blocks: [
        { type: 'p', text: '拿來往下寫的語言模型，大多是 decoder-only：只有解碼器的區塊，沒有編碼器，也沒有交叉注意力。資料一路往前走，每一站都只是改變數字。假設一次讀 T 個 token，每個向量有 d 個數字，詞表有 V 個詞：' },
        { type: 'table', head: ['這一站', '做什麼', '出來的形狀'], rows: [
          ['token ID', '斷詞器把文字變成編號', 'T'],
          ['詞嵌入', '依編號查表，換成向量', 'T × d'],
          ['Transformer 區塊，疊很多層', '看前面的字，再各自加工', 'T × d'],
          ['最後的正規化', '把每個位置的數字拉回相近的大小', 'T × d'],
          ['語言模型頭（LM head）', '一個線性層，給每個詞一個分數，叫 logits', 'T × V'],
          ['softmax', '把每一列的分數變成機率', 'T × V'],
        ] },
        { type: 'p', text: '下面的模型把每一站都縮到最小：d 是 4，V 是 6，只有一個區塊、一個頭，也省略了位置編碼。權重是課程手寫的示意值，不是訓練出來的，所以它猜的詞、寫的句子都不代表真正模型的能力。從第 1 步按到第 9 步：' },
        { type: 'example', id: 'llm04-m-next' },
        { type: 'p', text: '第 8 步「輸出層」就是語言模型頭，第 9 步是 softmax。看到「喝」為止，「咖啡」的分數是 3.025，機率是 0.733；「茶」只有 0.144。再把句子換成「晚上 喝 茶」，同樣是「喝」的後面，這次「茶」變成 0.733。' },
        { type: 'p', text: '兩句話的「喝」是同一個 token，詞嵌入也一樣，為什麼猜的不同？答案在第 2 步：注意力從「喝」看回去，找到「早上」或「晚上」，把它加進「喝」的向量。後面的層只看這個向量，就知道是哪一種「喝」。' },
        { type: 'p', text: '這裡有一個容易忽略的地方：輸入 4 個 token，輸出就有 4 列，每一列都在猜自己的下一個詞，不是只有最後一列。下面的程式用同一組權重，從頭算一次。印出的注意力、分數和機率，可以和探索器第 2、8、9 步的「喝」那一列對照：' },
        { type: 'example', id: 'llm04-e-forward' },
      ],
    },
    {
      id: 'llm04-mask', title: '因果遮罩：不能偷看答案',
      blocks: [
        { type: 'p', text: '每個位置都要猜下一個詞，而下一個詞就在輸入裡，在右邊一格。如果「喝」看得到後面的「咖啡」，它只要抄過來就好，不用學。因果遮罩（causal mask）擋住的就是這件事：每個位置只能看自己和前面。做法和 DL17 一樣，在 softmax 之前把後面的分數換成 −∞。' },
        { type: 'p', text: '先看注意力。「早上 喝 茶」這句話，把遮罩在「只看自己和前面」和「不遮」之間切換，比較「喝」那一列：' },
        { type: 'example', id: 'llm04-m-mask' },
        { type: 'p', text: '有遮罩時，「喝」的注意力全部在「早上」，權重是 1。拿掉遮罩，同一組權重改把全部的注意力放在最後的「茶」，也就是答案。回到上面的小模型，選「早上 喝 茶」，把遮罩拿掉，看第 9 步的「喝」：「茶」從 0.144 變成 0.647，超過「咖啡」。它沒有變聰明，只是看到了答案。' },
        { type: 'p', text: '真正寫字的時候，後面還沒有字，想抄也沒得抄。所以沒有遮罩的模型，訓練時分數會很漂亮，一用就壞。要檢查遮罩有沒有做對，不必看熱圖：改掉後面的 token，前面位置的 logits 應該一個都不變。' },
        { type: 'example', id: 'llm04-e-mask' },
        { type: 'p', text: '換掉最後一個 token，有遮罩時前三個位置完全相同，只有最後一個不同；沒有遮罩時四個全變。' },
        { type: 'callout', tone: 'tip', title: '這個性質還有另一個好處', text: '前面位置的結果不受後面影響，代表算過的可以留著用。生成新的 token 時，實際的系統會把前面每個位置的 key 和 value 存起來（KV cache），只算新的那一個位置。沒有因果遮罩就不能這樣做。' },
      ],
    },
    {
      id: 'llm04-probability', title: '把 logits 變成機率',
      blocks: [
        { type: 'p', text: 'logits 可以是負的，加起來也不是 1，不能直接當機率。softmax 先取 e 的次方，全部變成正數，再除以總和。例如三個詞的 logits 是 3、1、0：e³ ≈ 20.09，e¹ ≈ 2.72，e⁰ ＝ 1，總和約 23.81，機率就是 0.844、0.114、0.042。' },
        { type: 'p', text: '只有分數之間的差距會影響結果。把三個分數都加 10，變成 13、11、10，每個 e 的次方都乘上同樣的倍數，除完之後機率完全不變。所以單看一個 logit 是 13，不知道它算不算高，要和同一列的其他分數比。' },
        { type: 'p', text: '也因為這樣，程式在取 e 的次方之前，通常會先減掉這一列最大的分數。答案一樣，又不會因為數字太大而變成無限大。' },
        { type: 'callout', tone: 'warning', title: '「機率 0.733，代表這個答案有七成三是對的」', text: '不是。它的意思是：照模型的計算，接下來出現「咖啡」的機率是 0.733。這個詞常不常接在後面，和這句話是不是事實，是兩回事。' },
      ],
    },
    {
      id: 'llm04-shift', title: '訓練：答案就是往後錯開一格',
      blocks: [
        { type: 'p', text: '訓練語言模型不需要另外寫答案。把同一句話往後錯開一格，就是每個位置的答案：' },
        { type: 'table', head: ['位置', '看得到的', '答案', '給答案的機率', '損失 −ln p'], rows: [
          ['1', '〈開始〉', '早上', '0.486', '0.722'],
          ['2', '〈開始〉 早上', '喝', '0.805', '0.217'],
          ['3', '〈開始〉 早上 喝', '咖啡', '0.733', '0.311'],
          ['4', '〈開始〉 早上 喝 咖啡', '〈結束〉', '0.857', '0.155'],
        ] },
        { type: 'p', text: '每個位置的損失是 DL07 的交叉熵：給正確答案的機率取 −ln。四個平均是 0.351，訓練就是調整權重，讓這個數字變小。一句 4 題，模型只要往前算一次就全部算完，因為有遮罩，四題互不干擾。' },
        { type: 'example', id: 'llm04-e-loss' },
        { type: 'p', text: '第二句「早上 喝 茶」只有一個地方不同：模型給「茶」的機率是 0.144，這一格的損失就從 0.311 升到 1.940。如果訓練資料裡常有人早上喝茶，這個損失會推著權重，把「茶」的機率拉高。' },
        { type: 'p', text: '這一課只算損失，沒有訓練模型。怎麼用損失一步一步調整權重，DL18 訓練過一個小的 Transformer，DL20 示範怎麼照時間留下驗證資料、公平地比較。' },
        { type: 'callout', tone: 'warning', title: '忘了錯開一格', text: '如果拿第 1 個位置的輸出去對第 1 個 token，題目就變成「現在看到的是哪個詞」。因果遮罩擋不住，因為每個位置本來就看得到自己。損失會很快降到接近 0，模型卻只學會照抄。看到損失低得不合理，先檢查這裡。' },
      ],
    },
    {
      id: 'llm04-generate', title: '逐 token 生成一句話',
      blocks: [
        { type: 'p', text: '使用時，模型把自己寫的 token 接回輸入，再算下一個。每個新的 token 都依賴前面的結果，這叫自迴歸生成：' },
        { type: 'list', ordered: true, items: [
          '把目前所有的 token 放進模型，得到每個位置的 logits。',
          '只取最後一列，做 softmax。前面幾列猜的詞已經知道了，用不到。',
          '選一個詞：取最高的，或照機率抽。',
          '如果是〈結束〉，或寫到長度上限，就停；否則接到後面，回到第 1 步。',
        ] },
        { type: 'example', id: 'llm04-e-generate' },
        { type: 'p', text: '每次選最高，從〈開始〉出發永遠是「早上 喝 咖啡」。照機率抽就有變化，也會抽到少見的句子。第三次一路抽不到〈結束〉，寫滿 8 個才停，所以一定要有長度上限。這些句子來自手寫的權重，只用來看流程。' },
        { type: 'p', text: '一次能讀的 token 數也有上限，就是 LLM01 的上下文視窗。超過時，程式要自己決定丟掉哪些，常見的是只留最近的一段。被丟掉的內容，模型就完全不知道了。' },
        { type: 'table', head: ['', '訓練', '生成'], rows: [
          ['輸入', '完整的句子，後面的字已經存在', '目前寫到的部分'],
          ['用哪幾列', '每一列都計分', '只用最後一列'],
          ['往前算幾次', '一句一次', '每個新的 token 一次'],
          ['下一個輸入', '一定是真正的文字', '模型自己選的，選錯了也要接著寫'],
        ] },
      ],
    },
    {
      id: 'llm04-bert', title: 'GPT 類與 BERT 類',
      blocks: [
        { type: 'p', text: '同樣的區塊，拿掉因果遮罩，也能拿來做語言模型，只是題目要換。每個位置都看得到整句，猜下一個就沒有意義，所以改成蓋住幾個 token，猜被蓋住的是什麼。BERT 就是這樣出題的。同一句「早上 喝 咖啡」，兩種題目長這樣：' },
        { type: 'table', head: ['', 'GPT 類', 'BERT 類'], rows: [
          ['輸入', '〈開始〉 早上 喝 咖啡', '早上 〈蓋住〉 咖啡'],
          ['答案', '早上 喝 咖啡 〈結束〉', '只有第 2 格：喝'],
          ['遮罩', '只看自己和前面', '不遮'],
          ['計分的位置', '4 格都計分', '只有被蓋住的 1 格'],
        ] },
        { type: 'p', text: '為什麼填空不能用因果遮罩？看下面的「〈蓋住〉 喝 咖啡」，線索在後面：' },
        { type: 'example', id: 'llm04-m-cover' },
        { type: 'p', text: '不遮時，〈蓋住〉的注意力放在後面的「咖啡」。換成只看自己和前面，它只剩自己可看，什麼線索都沒有。「早上 喝 〈蓋住〉」換遮罩則沒有影響，因為線索本來就在前面。' },
        { type: 'p', text: '少了後面的字，差多少？下面用數的。這是課程編的 20 張點單，數字是張數，不是模型的輸出：早上喝咖啡 8 張、早上喝茶 2 張、晚上喝咖啡 1 張、晚上喝茶 9 張。' },
        { type: 'table', head: ['題目', '只看前面', '前後都看'], rows: [
          ['〈蓋住〉 喝 咖啡', '前面沒有字：早上 10 張、晚上 10 張', '看到「喝 咖啡」：早上 8 張、晚上 1 張'],
          ['早上 喝 〈蓋住〉', '看到「早上 喝」：咖啡 8 張、茶 2 張', '後面沒有字，一樣：咖啡 8 張、茶 2 張'],
        ] },
        { type: 'p', text: '第一題只看前面，早上和晚上一樣多，無從猜起；看得到後面，幾乎可以確定是早上。結構不同，適合的工作也不同：' },
        { type: 'table', head: ['', 'GPT 類', 'BERT 類'], rows: [
          ['結構', 'decoder-only', 'encoder-only'],
          ['輸出怎麼用', '最後一個位置的機率，接著往下寫', '每個位置的向量，再接上分類或其他的層'],
          ['適合', '對話、寫作、寫程式', '分類、標出人名、產生搜尋用的向量'],
          ['不適合', '需要看後文才能判斷的逐字標記', '一個接一個寫出長文章'],
        ] },
        { type: 'p', text: '這是設計上的分工，不是絕對的。把分類的問題寫成一段文字，GPT 類也能接著寫出類別；只是如果要做的就是分類，資料又多，小很多的 BERT 類模型往往就夠用，也比較省。LLM05 會算這兩種題目各有幾題、怎麼計分。' },
      ],
    },
  ],
  examples: [
    { id: 'llm04-e-forward', title: '從 token 算到機率', description: '和探索器同一組權重的小模型，只用 NumPy。印出每一站的形狀、「喝」的注意力與分數，再看三個位置各猜什麼。', code: { Python: code`import numpy as np

WORDS = ["早上", "晚上", "喝", "咖啡", "茶", "〈結束〉"]
EMBED = {"〈開始〉": [1, 1, 1, -1], "早上": [2, 0, 0, 0], "晚上": [0, 2, 0, 0],
         "喝": [0, 0, 2, 0], "咖啡": [1, 0, 0, 2], "茶": [0, 1, 0, 2]}
QUERY, KEY = np.array([[0], [0], [3], [0]]), np.array([[1], [1], [-1], [2]])
VALUE, OUT = np.eye(4)[:, :2], np.eye(4)[:2]
HEAD = np.array([[0.5, 0.4, 1.2, -0.3, -1.1, -0.7], [0.5, 0.4, 1.2, -1.1, -0.3, -0.7],
                 [0, -0.1, -3, 1.6, 1.6, -0.1], [-0.9, -0.8, 0.5, -0.2, -0.2, 1.5]])

def norm(x):
    away = x - x.mean(-1, keepdims=True)
    return away / np.sqrt((away ** 2).mean(-1, keepdims=True) + 1e-5)

def softmax(scores):
    e = np.exp(scores - scores.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)

def attention(n, causal):
    scores = (n @ QUERY) @ (n @ KEY).T
    if causal:
        scores[np.triu_indices(len(n), 1)] = -np.inf         # 後面的位置不准看
    return softmax(scores)

def logits(tokens, causal=True):
    x = np.array([EMBED[t] for t in tokens], dtype=float)
    n = norm(x)
    x = x + attention(n, causal) @ (n @ VALUE) @ OUT
    x = x + np.maximum(norm(x), 0) * 0.5                     # 前饋層
    return norm(x) @ HEAD

tokens = ["〈開始〉", "早上", "喝"]
x = np.array([EMBED[t] for t in tokens])
scores = logits(tokens)
shares = softmax(scores)
print("詞嵌入:", x.shape, " logits:", scores.shape, " 機率:", shares.shape)
print("「喝」的注意力:", *(f"{w:.2f}" for w in attention(norm(x), True)[2]))
print("「喝」的分數:", *(f"{s:.2f}" for s in scores[2]))
print("每列加起來是 1:", np.allclose(shares.sum(1), 1))
for token, row in zip(tokens, shares):
    best = row.argmax()
    print(f"看到「{token}」為止 -> {WORDS[best]} {row[best]:.2f}")` }, output: '詞嵌入: (3, 4)  logits: (3, 6)  機率: (3, 6)\n「喝」的注意力: 0.00 1.00 0.00\n「喝」的分數: 0.51 0.36 -4.20 3.02 1.40 -1.01\n每列加起來是 1: True\n看到「〈開始〉」為止 -> 早上 0.49\n看到「早上」為止 -> 喝 0.81\n看到「喝」為止 -> 咖啡 0.73' },
    { id: 'llm04-e-mask', title: '換掉後面，前面會不會變', description: '模型和上一支程式相同，從 `def same` 開始是新的。兩句話只有最後一個 token 不同，比較每個位置的 logits。', code: { Python: code`import numpy as np

WORDS = ["早上", "晚上", "喝", "咖啡", "茶", "〈結束〉"]
EMBED = {"〈開始〉": [1, 1, 1, -1], "早上": [2, 0, 0, 0], "晚上": [0, 2, 0, 0],
         "喝": [0, 0, 2, 0], "咖啡": [1, 0, 0, 2], "茶": [0, 1, 0, 2]}
QUERY, KEY = np.array([[0], [0], [3], [0]]), np.array([[1], [1], [-1], [2]])
VALUE, OUT = np.eye(4)[:, :2], np.eye(4)[:2]
HEAD = np.array([[0.5, 0.4, 1.2, -0.3, -1.1, -0.7], [0.5, 0.4, 1.2, -1.1, -0.3, -0.7],
                 [0, -0.1, -3, 1.6, 1.6, -0.1], [-0.9, -0.8, 0.5, -0.2, -0.2, 1.5]])

def norm(x):
    away = x - x.mean(-1, keepdims=True)
    return away / np.sqrt((away ** 2).mean(-1, keepdims=True) + 1e-5)

def softmax(scores):
    e = np.exp(scores - scores.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)

def attention(n, causal):
    scores = (n @ QUERY) @ (n @ KEY).T
    if causal:
        scores[np.triu_indices(len(n), 1)] = -np.inf         # 後面的位置不准看
    return softmax(scores)

def logits(tokens, causal=True):
    x = np.array([EMBED[t] for t in tokens], dtype=float)
    n = norm(x)
    x = x + attention(n, causal) @ (n @ VALUE) @ OUT
    x = x + np.maximum(norm(x), 0) * 0.5                     # 前饋層
    return norm(x) @ HEAD

def same(causal):
    a = logits(["〈開始〉", "早上", "喝", "咖啡"], causal)
    b = logits(["〈開始〉", "早上", "喝", "茶"], causal)    # 只換最後一個 token
    return [bool(np.allclose(p, q)) for p, q in zip(a, b)]

print("有遮罩，每個位置的 logits 一樣:", same(True))
print("沒有遮罩，每個位置的 logits 一樣:", same(False))
for causal in (True, False):
    row = softmax(logits(["〈開始〉", "早上", "喝", "茶"], causal))[2]
    print("有遮罩:" if causal else "沒有遮罩:", f"「喝」後面，咖啡 {row[3]:.2f}，茶 {row[4]:.2f}")` }, output: '有遮罩，每個位置的 logits 一樣: [True, True, True, False]\n沒有遮罩，每個位置的 logits 一樣: [False, False, False, False]\n有遮罩: 「喝」後面，咖啡 0.73，茶 0.14\n沒有遮罩: 「喝」後面，咖啡 0.32，茶 0.65' },
    { id: 'llm04-e-loss', title: '錯開一格，算損失', description: '模型相同，從 `def losses` 開始是新的。輸入和答案是同一句話，答案往後錯開一格。', code: { Python: code`import numpy as np

WORDS = ["早上", "晚上", "喝", "咖啡", "茶", "〈結束〉"]
EMBED = {"〈開始〉": [1, 1, 1, -1], "早上": [2, 0, 0, 0], "晚上": [0, 2, 0, 0],
         "喝": [0, 0, 2, 0], "咖啡": [1, 0, 0, 2], "茶": [0, 1, 0, 2]}
QUERY, KEY = np.array([[0], [0], [3], [0]]), np.array([[1], [1], [-1], [2]])
VALUE, OUT = np.eye(4)[:, :2], np.eye(4)[:2]
HEAD = np.array([[0.5, 0.4, 1.2, -0.3, -1.1, -0.7], [0.5, 0.4, 1.2, -1.1, -0.3, -0.7],
                 [0, -0.1, -3, 1.6, 1.6, -0.1], [-0.9, -0.8, 0.5, -0.2, -0.2, 1.5]])

def norm(x):
    away = x - x.mean(-1, keepdims=True)
    return away / np.sqrt((away ** 2).mean(-1, keepdims=True) + 1e-5)

def softmax(scores):
    e = np.exp(scores - scores.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)

def attention(n, causal):
    scores = (n @ QUERY) @ (n @ KEY).T
    if causal:
        scores[np.triu_indices(len(n), 1)] = -np.inf         # 後面的位置不准看
    return softmax(scores)

def logits(tokens, causal=True):
    x = np.array([EMBED[t] for t in tokens], dtype=float)
    n = norm(x)
    x = x + attention(n, causal) @ (n @ VALUE) @ OUT
    x = x + np.maximum(norm(x), 0) * 0.5                     # 前饋層
    return norm(x) @ HEAD

def losses(words):
    inputs, answers = ["〈開始〉"] + words, words + ["〈結束〉"]    # 答案往後錯開一格
    shares = softmax(logits(inputs))
    print("輸入:", *inputs)
    print("答案:", *answers)
    right = shares[np.arange(len(answers)), [WORDS.index(a) for a in answers]]
    each = -np.log(right)
    print("答對的機率:", *(f"{p:.2f}" for p in right))
    print("損失:", *(f"{v:.2f}" for v in each), f" 平均: {each.mean():.2f}")

losses(["早上", "喝", "咖啡"])
losses(["早上", "喝", "茶"])` }, output: '輸入: 〈開始〉 早上 喝 咖啡\n答案: 早上 喝 咖啡 〈結束〉\n答對的機率: 0.49 0.81 0.73 0.86\n損失: 0.72 0.22 0.31 0.15  平均: 0.35\n輸入: 〈開始〉 早上 喝 茶\n答案: 早上 喝 茶 〈結束〉\n答對的機率: 0.49 0.81 0.14 0.86\n損失: 0.72 0.22 1.94 0.15  平均: 0.76' },
    { id: 'llm04-e-generate', title: '逐 token 生成', description: '模型相同，從 `def write` 開始是新的。先每次選機率最高的，再用固定的種子照機率抽四次。', code: { Python: code`import numpy as np

WORDS = ["早上", "晚上", "喝", "咖啡", "茶", "〈結束〉"]
EMBED = {"〈開始〉": [1, 1, 1, -1], "早上": [2, 0, 0, 0], "晚上": [0, 2, 0, 0],
         "喝": [0, 0, 2, 0], "咖啡": [1, 0, 0, 2], "茶": [0, 1, 0, 2]}
QUERY, KEY = np.array([[0], [0], [3], [0]]), np.array([[1], [1], [-1], [2]])
VALUE, OUT = np.eye(4)[:, :2], np.eye(4)[:2]
HEAD = np.array([[0.5, 0.4, 1.2, -0.3, -1.1, -0.7], [0.5, 0.4, 1.2, -1.1, -0.3, -0.7],
                 [0, -0.1, -3, 1.6, 1.6, -0.1], [-0.9, -0.8, 0.5, -0.2, -0.2, 1.5]])

def norm(x):
    away = x - x.mean(-1, keepdims=True)
    return away / np.sqrt((away ** 2).mean(-1, keepdims=True) + 1e-5)

def softmax(scores):
    e = np.exp(scores - scores.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)

def attention(n, causal):
    scores = (n @ QUERY) @ (n @ KEY).T
    if causal:
        scores[np.triu_indices(len(n), 1)] = -np.inf         # 後面的位置不准看
    return softmax(scores)

def logits(tokens, causal=True):
    x = np.array([EMBED[t] for t in tokens], dtype=float)
    n = norm(x)
    x = x + attention(n, causal) @ (n @ VALUE) @ OUT
    x = x + np.maximum(norm(x), 0) * 0.5                     # 前饋層
    return norm(x) @ HEAD

def write(tokens, pick, most=8):
    tokens = list(tokens)
    for _ in range(most):
        row = softmax(logits(tokens)[-1])                    # 只用最後一個位置
        new = WORDS[pick(row)]
        if new == "〈結束〉":
            return " ".join(tokens) + "（寫完）"
        tokens.append(new)                                   # 接回去，再算一次
    return " ".join(tokens) + "（到達上限）"

for start in (["〈開始〉"], ["〈開始〉", "晚上"]):
    print("每次選最高:", write(start, np.argmax))

rng = np.random.default_rng(9)
draw = lambda row: int(np.searchsorted(row.cumsum(), rng.random()))
for _ in range(4):
    print("照機率抽:", write(["〈開始〉"], draw))` }, output: '每次選最高: 〈開始〉 早上 喝 咖啡（寫完）\n每次選最高: 〈開始〉 晚上 喝 茶（寫完）\n照機率抽: 〈開始〉 喝 咖啡（寫完）\n照機率抽: 〈開始〉 晚上 喝 茶（寫完）\n照機率抽: 〈開始〉 喝 晚上 喝 茶 喝 早上 喝 茶（到達上限）\n照機率抽: 〈開始〉 晚上 喝 茶（寫完）' },
  ],
  exercises: [
    {
      id: 'llm04-x-window', title: '把長文章切成訓練的題目',
      statement: '一篇很長的文章已經變成 token ID。模型一次最多讀 N 個 token，所以要切成一段一段。每一段的答案，是同一段往後錯開一格。',
      inputFormat: '一行整數：第一個是 N，後面是文章的 token ID。',
      outputFormat: '每段一行：輸入的 token、`->`、答案的 token，用空白分隔。最後一行印 `questions` 和總共幾題。N 小於 1 時只印 `context must be at least 1`；文章不到 2 個 token 時只印 `need 2 tokens`。',
      constraints: ['除了第一個 token，每個 token 都剛好當一次答案', '最後一段可以比較短'],
      samples: [
        { kind: 'normal', input: '3 5 6 7 8 9 1 2 3\n', output: '5 6 7 -> 6 7 8\n8 9 1 -> 9 1 2\n2 -> 3\nquestions 7\n', note: '8 個 token 有 7 題，最後一段只剩 1 題' },
      ],
      tests: [
        { kind: 'normal', input: '4 10 11 12 13 14 15 16 17 18\n', output: '10 11 12 13 -> 11 12 13 14\n14 15 16 17 -> 15 16 17 18\nquestions 8\n', note: '剛好切成兩段，13 和 14 這種段落交界也沒有漏掉' },
        { kind: 'edge', input: '1 4 4 4\n', output: '4 -> 4\n4 -> 4\nquestions 2\n', note: '一次只讀 1 個 token，相同的 token 也各算一題' },
        { kind: 'edge', input: '100 7 8\n', output: '7 -> 8\nquestions 1\n', note: '文章比 N 短，只有一段' },
        { kind: 'error', input: '3 5\n', output: 'need 2 tokens\n', note: '只有一個 token，沒有下一個可以猜' },
        { kind: 'error', input: '0 5 6 7\n', output: 'context must be at least 1\n', note: 'N 至少是 1' },
      ],
      hints: ['第 i 段的輸入從 i × N 開始，答案從 i × N ＋ 1 開始。', '最後一個 token 後面沒有字，所以它只能當答案，不能當題目。', '最後一段的輸入和答案要一樣長。'],
      solution: { Python: code`size, *tokens = (int(v) for v in input().split())
if size < 1:
    print("context must be at least 1")
elif len(tokens) < 2:
    print("need 2 tokens")
else:
    for i in range(0, len(tokens) - 1, size):
        inputs, answers = tokens[i:i + size], tokens[i + 1:i + size + 1]
        print(*inputs[:len(answers)], "->", *answers)
    print("questions", len(tokens) - 1)` },
      judge: 'none',
    },
    {
      id: 'llm04-x-loss', title: '從 logits 算語言模型的損失',
      statement: '模型讀完一串 token，每個位置給出一列 logits。算出每一題的交叉熵，再平均。',
      inputFormat: '第一行是 token ID。接下來每行是一個位置的 logits，第 k 個數字（從 0 數）是編號 k 的詞。',
      outputFormat: '每一題一行：答案的 token ID 和損失，損失印到小數第三位。最後一行印 `mean` 和平均。列數和 token 數不同時只印 `need one row per token`；只有一個 token 時只印 `nothing to predict`。',
      constraints: ['用自然對數', '分數可能很大，例如 1000，結果不可以是 inf 或 nan'],
      samples: [
        { kind: 'normal', input: '0 1 2\n0 2 0\n0 0 0\n5 5 5\n', output: '1 0.240\n2 1.099\nmean 0.669\n', note: '第一題的答案是 1，它的分數比較高，損失小。最後一列沒有答案可對' },
      ],
      tests: [
        { kind: 'normal', input: '2 0 1 1\n3 1 0\n3 1 0\n0 -1 -2\n9 9 9\n', output: '0 0.170\n1 2.170\n1 1.408\nmean 1.249\n', note: '同一列分數，答案不同，損失就不同' },
        { kind: 'edge', input: '0 1 0\n0 1000\n1000 0\n0 0\n', output: '1 0.000\n0 0.000\nmean 0.000\n', note: '分數很大，模型也猜對了，損失是 0，不是 nan' },
        { kind: 'edge', input: '0 1\n1000 0\n0 0\n', output: '1 1000.000\nmean 1000.000\n', note: '很有把握地猜錯，損失非常大，但不是 inf' },
        { kind: 'error', input: '0 1 2\n0 2 0\n0 0 0\n', output: 'need one row per token\n', note: '少了一列' },
        { kind: 'error', input: '1\n0 0\n', output: 'nothing to predict\n', note: '只有一個 token' },
      ],
      hints: ['第 i 列要對第 i ＋ 1 個 token，最後一列用不到。', '損失 ＝ ln（每個 e 的分數次方加起來）− 答案的分數。', '先減掉這一列最大的分數再取 e 的次方，最後加回來，就不會太大。'],
      solution: { Python: code`import sys
import numpy as np

first, *rows = sys.stdin.read().strip().split("\n")
tokens = [int(v) for v in first.split()]
if len(rows) != len(tokens):
    print("need one row per token")
elif len(tokens) < 2:
    print("nothing to predict")
else:
    scores = np.array([[float(v) for v in row.split()] for row in rows])
    used, answers = scores[:-1], np.array(tokens[1:])        # 最後一列沒有答案可對
    top = used.max(1)
    total = top + np.log(np.exp(used - top[:, None]).sum(1))
    each = total - used[np.arange(len(answers)), answers]
    for answer, loss in zip(answers, each):
        print(f"{answer} {loss:.3f}")
    print(f"mean {each.mean():.3f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'llm04-q-shape', prompt: 'decoder-only 模型讀進 12 個 token，向量寬度 768，詞表有 50,000 個詞。語言模型頭的輸出是什麼形狀？',
      options: ['12 × 768', '50,000', '12 × 50,000', '768 × 50,000'],
      answer: 2, explanation: '每個位置各給每個詞一個分數。768 × 50,000 是語言模型頭的權重，不是輸出。',
    },
    {
      id: 'llm04-q-same', prompt: '小模型裡，「早上 喝」後面猜咖啡，「晚上 喝」後面猜茶。兩個「喝」的詞嵌入完全相同，差別從哪裡來？',
      options: ['注意力把前面的「早上」或「晚上」加進了「喝」的向量', '語言模型頭替每一句話換一組權重', 'softmax 會記得上一句話', '斷詞器給了兩個不同的編號'],
      answer: 0, explanation: '權重和詞嵌入都沒有變。前面的內容只能透過注意力進到這個位置。',
    },
    {
      id: 'llm04-q-leak', prompt: '同事訓練語言模型，損失很快就降到接近 0，可是拿來生成，寫出來的全是亂的。最該先檢查什麼？',
      options: ['詞表是不是太小', '長度上限是不是太短', '抽樣的種子有沒有固定', '因果遮罩有沒有生效，答案有沒有錯開一格'],
      answer: 3, explanation: '兩種錯誤都讓模型在訓練時直接看到答案。生成時後面沒有字可抄，就露出馬腳。',
    },
    {
      id: 'llm04-q-test', prompt: '哪一個測試最能確認因果遮罩做對了？',
      options: ['確認訓練的損失有下降', '改掉最後一個 token，確認前面每個位置的 logits 都沒有變', '確認每一列的機率加起來是 1', '確認輸出的形狀是 T × V'],
      answer: 1, explanation: '遮罩壞掉時，另外三項照樣會通過。只有換掉後面的內容，才看得出前面有沒有偷看。',
    },
    {
      id: 'llm04-q-shift', prompt: '一列 logits 是（3, 1, 0），另一列是（103, 101, 100）。softmax 之後有什麼不同？',
      options: ['第二列的第一個詞機率比較高', '第二列的三個機率比較平均', '兩列的機率完全相同', '第二列的機率加起來超過 1'],
      answer: 2, explanation: '每個分數都多 100，彼此的差距沒有變。softmax 只看差距。',
    },
    {
      id: 'llm04-q-last', prompt: '生成下一個 token 時，模型輸出 T 列 logits，為什麼只用最後一列？',
      options: ['最後一列的分數一定最大', '前面幾列猜的是已經寫出來的詞', '前面幾列沒有經過注意力', '前面幾列要留給下一句話'],
      answer: 1, explanation: '第 i 列猜的是第 i ＋ 1 個 token。只有最後一列猜的詞還不存在。',
    },
    {
      id: 'llm04-q-passes', prompt: '訓練時，一句 1,000 個 token 的文字只要往前算一次。生成 1,000 個 token 卻要算 1,000 次。原因是？',
      options: ['訓練時答案都已經在輸入裡，每個位置可以同時計分；生成時，下一個輸入要等上一個選出來', '生成時模型的參數比較多', '訓練時不用算 softmax', '生成時關掉了因果遮罩'],
      answer: 0, explanation: '遮罩讓每個位置互不干擾，所以訓練可以一起算。生成的每一步都依賴前一步的選擇。',
    },
    {
      id: 'llm04-q-bert', prompt: '客服系統要把每則訊息裡的訂單編號和人名標出來，訊息都已經寫完。從結構來看，哪一類模型最直接？',
      options: ['GPT 類，因為它會寫字', 'GPT 類，因為它有因果遮罩', '兩類都做不到', 'BERT 類，因為每個位置看得到前後文，各給一個標記'],
      answer: 3, explanation: '不需要產生新的文字，後面的字又常常是線索。GPT 類也能用寫的方式回答，只是繞了一圈。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'transformer-block', id: 'llm04-m-next', title: '迷你語言模型：猜下一個詞', views: ['steps'],
        description: '從第 1 步按到第 9 步，看一句話怎麼變成每個位置的下一個詞。再換一句話，或換遮罩。',
        sentences: [COFFEE, NIGHT, TEA], block: WRITER, words: WORDS, masks: ['causal', 'none'], orders: ['pre'],
      },
      {
        type: 'self-attention', id: 'llm04-m-mask', title: '「喝」看得到誰', views: ['map'],
        description: '一列是「誰在看」，一欄是「看誰」。切換遮罩，比較「喝」那一列。這裡直接用詞嵌入計算。',
        sentences: [TEA, COFFEE], heads: [{ label: '找時間或飲料', ...LOOK }], masks: ['causal', 'none'],
      },
      {
        type: 'self-attention', id: 'llm04-m-cover', title: '〈蓋住〉看得到誰', views: ['map'],
        description: '看〈蓋住〉那一列，再把遮罩換成「只看自己和前面」。這裡只看得到誰，不猜答案；權重是手寫的示意值。',
        sentences: [said('〈蓋住〉', '喝', '咖啡'), said('早上', '喝', '〈蓋住〉')], heads: [{ label: '找線索', ...FILL }], masks: ['none', 'causal'],
      },
    ],
    exercises: [
      {
        id: 'llm04-p-softmax', kind: 'table', title: '練習一：手算機率與損失',
        statement: '三個詞甲、乙、丙的 logits 是 3、1、0。已知 e³ ≈ 20.09，e¹ ≈ 2.72，e⁰ ＝ 1，ln 0.114 ≈ −2.17。',
        blanks: [
          { id: 'first', label: '甲的機率', query: share([3, 1, 0], 1), answer: 0.844, tolerance: 0.005 },
          { id: 'second', label: '乙的機率', query: share([3, 1, 0], 2), answer: 0.114, tolerance: 0.005 },
          { id: 'moved', label: '三個分數都加 10 之後，甲的機率', query: share([13, 11, 10], 1), answer: 0.844, tolerance: 0.005 },
          { id: 'loss', label: '正確答案是乙時的損失（用自然對數）', query: { of: 'scores-loss', scores: [3, 1, 0], truth: 2 }, answer: 2.17, tolerance: 0.02 },
        ],
        hints: ['分母是 20.09 ＋ 2.72 ＋ 1 ＝ 23.81。', '每個分數都加 10，每個 e 的次方都乘上同一個數。', '損失只看正確答案的機率：−ln p。'],
        explanation: '20.09 ÷ 23.81 ＝ 0.844，2.72 ÷ 23.81 ＝ 0.114。都加 10 之後比例不變，還是 0.844。答案是乙，損失是 −ln 0.114 ≈ 2.17。',
        mistakes: [
          { answer: { first: '0.75', second: '0.25', moved: '0.382', loss: '1.386' }, why: '直接用分數除以總和了。要先取 e 的次方。如果真的這樣算，都加 10 之後答案還會改變，分數是負的時候更沒有意義。' },
          { answer: { first: '0.844', second: '0.114', moved: '0.844', loss: '0.17' }, why: '損失看成甲的了。正確答案是乙，要用乙的機率，模型越不看好它，損失越大。' },
        ],
      },
      {
        id: 'llm04-p-read', kind: 'table', title: '練習二：讀小模型',
        statement: '用「迷你語言模型：猜下一個詞」。填到小數第二位就好。',
        blanks: [
          { id: 'start', label: '「早上 喝 咖啡」，有遮罩：看到〈開始〉為止，下一個是「晚上」的機率', query: read(COFFEE, 'causal', 9, 1, '晚上'), answer: 0.349, tolerance: 0.01 },
          { id: 'score', label: '同一句，有遮罩：看到「喝」為止，「茶」的分數（logit）', query: read(COFFEE, 'causal', 8, 3, '茶'), answer: 1.396, tolerance: 0.01 },
          { id: 'honest', label: '「早上 喝 茶」，有遮罩：看到「喝」為止，下一個是「咖啡」的機率', query: read(TEA, 'causal', 9, 3, '咖啡'), answer: 0.733, tolerance: 0.01 },
          { id: 'peeked', label: '「早上 喝 茶」，沒有遮罩：同一格變成多少', query: read(TEA, 'none', 9, 3, '咖啡'), answer: 0.32, tolerance: 0.01 },
        ],
        hints: ['分數在第 8 步，機率在第 9 步。', '一列是一個位置。「看到喝為止」要讀「喝」那一列。', '最後一格把遮罩換成「不遮」。'],
        explanation: '有遮罩時，「早上 喝 茶」和「早上 喝 咖啡」在「喝」的位置完全相同，「咖啡」都是 0.733，因為後面的字看不到。拿掉遮罩，「喝」看見「茶」，「咖啡」掉到 0.320。',
        mistakes: [
          { answer: { start: '0.349', score: '0.144', honest: '0.733', peeked: '0.32' }, why: '第二格填成機率了。logit 是 softmax 之前的分數，在第 8 步。' },
          { answer: { start: '0.349', score: '1.396', honest: '0.015', peeked: '0.015' }, why: '看成「茶」那一列了：那是看到「茶」為止，猜再下一個詞。' },
        ],
      },
      {
        id: 'llm04-p-kind', kind: 'classify', title: '練習三：GPT 類還是 BERT 類？',
        statement: '下面的說法，照兩類模型原本的設計，屬於哪一類？',
        categories: ['GPT 類', 'BERT 類'],
        items: [
          { id: 'llm04-c-next', text: '訓練時，每個位置都猜下一個 token', answer: 0, why: '答案是往後錯開一格的同一句話。' },
          { id: 'llm04-c-cover', text: '訓練時，蓋住幾個 token，看前後文猜回來', answer: 1, why: '需要看得到後面，所以沒有因果遮罩。' },
          { id: 'llm04-c-reply', text: '店員打了「您好，您的餐點」，接著把句子寫完', answer: 0, why: '後面還不存在，一個 token 一個 token 往下寫。' },
          { id: 'llm04-c-vector', text: '把每則評論變成一個向量，用來找相近的評論', answer: 1, why: '評論已經寫完，整句都看得到，要的是向量，不是新的文字。' },
          { id: 'llm04-c-cache', text: '算過的 key 和 value 可以一直留著，後面多了字也不用重算', answer: 0, why: '因果遮罩讓前面的結果不受後面影響。' },
        ],
        hints: ['先問：每個位置看不看得到後面？'],
        explanation: '只看前面，才能往下寫，也才能留著算過的結果；前後都看得到，才適合理解已經寫完的文字。',
        mistakes: [
          { answer: { 'llm04-c-next': '0', 'llm04-c-cover': '0', 'llm04-c-reply': '0', 'llm04-c-vector': '1', 'llm04-c-cache': '0' }, why: '猜被蓋住的 token 需要後面的線索。只看前面的話，開頭被蓋住時就無從猜起。' },
        ],
      },
    ],
  },
};
