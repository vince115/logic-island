import type { LessonContent } from '../schema';

/**
 * AG02 LLM 作為推理核心. An agent-explorer lesson (prompt-lab: AE6 `vote` and `chain`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5), with no
 * programs. The five answers and the chances are the course's own (示意資料): no model was asked. The chances of a majority are computed.
 * tests/ag02-facts.test.ts holds the prose to the engine.
 *
 * Sources, read on 2026-12-16: Wei et al. 2022 (arXiv 2201.11903, abstract: a chain of thought in the examples helps sufficiently large models on
 * arithmetic, commonsense and symbolic tasks), Wang et al. 2022 (arXiv 2203.11171, abstract: sample several reasoning paths and take the most
 * consistent answer, GSM8K +17.9%), Turpin et al. 2023 (arXiv 2305.04388, abstract: explanations can misrepresent the true reason; accuracy down by
 * as much as 36% on 13 tasks), Gao et al. 2022 (arXiv 2211.10435, abstract: logical and arithmetic mistakes even when the problem is split up
 * correctly; the solution step goes to a Python interpreter), OpenAI, "Reasoning models" (reasoning tokens are not visible via the API, take up the
 * context window and are billed as output), Claude docs, "Extended thinking" (a thinking budget is a target, not a strict cap; that setting is
 * deprecated in favour of adaptive thinking, so the lesson names no setting).
 */
const DOERS = ['模型', '計算工具', '查資料的工具'];

export const AG02: LessonContent = {
  lessonId: 'AG02',
  motivation: '小安問圖書館的 Agent：「我借了三本書，逾期十二天，要付多少錢？」Agent 列出整齊的算式，最後說「我很確定，是 136 元」。算式看起來很有道理，可是答案錯了。模型是 Agent 的控制器，它想錯，後面的工具全都會做錯的事。這一課學怎麼讓它多想一點、怎麼檢查它的想法，還有哪些事根本不該讓它想。',
  sections: [
    {
      id: 'ag02-steps', title: '先寫步驟，再寫答案',
      blocks: [
        { type: 'p', text: '題目是：逾期費每本書每天 5 元，小安借了 3 本書，逾期 12 天，會員打八折，要付多少？' },
        { type: 'p', text: '模型是一個 token 接著一個 token 寫的。如果要求它「只回答數字」，它第一個寫出來的就要是答案，前面沒有任何中間結果可以依靠。如果請它先寫步驟，寫到最後一步時，「一天 15 元」和「一共 180 元」都已經在眼前，接下來只要再算一小步。' },
        { type: 'p', text: '這種寫法叫逐步推理（chain of thought）。2022 年的一篇研究在提示的例子裡加上推理的過程，發現夠大的模型在算術、常識和符號的題目上都變好了。注意有兩個條件：模型要夠大，題目要真的需要好幾步。' },
        { type: 'table', head: ['寫法', '提示裡寫什麼', '適合'], rows: [
          ['直接回答', '「只輸出金額」', '一步就知道的事，例如分類'],
          ['要求寫步驟', '「先列出題目給的數字，再一步一步算，最後一行寫金額」', '要好幾步，而且你想看到中間結果'],
          ['給有步驟的例子', '放一兩題完整的算法當例子', '步驟要照固定的格式寫'],
          ['用推理模型', '說清楚目標和限制，不規定怎麼想', '步驟多，又不容易事先寫出來'],
        ] },
        { type: 'p', text: '推理模型是另外訓練過的模型，回答之前會自己先想一段。那一段用掉的叫推理 token。有的服務不讓你看到它的內容，但是它一樣占用上下文視窗，也一樣要付費。' },
        { type: 'callout', tone: 'tip', title: '要求步驟的格式，比「請仔細想」有用', text: '「先列出題目給的數字，每個數字寫出是從哪一句來的」可以檢查。「請一步一步仔細想」你不知道它做了沒有。' },
      ],
    },
    {
      id: 'ag02-check', title: '步驟寫得整齊，也可能是錯的',
      blocks: [
        { type: 'p', text: '下面有五份回答，都寫了步驟，語氣也都很肯定。先自己找錯在哪一步，再按「檢查每一步」。' },
        { type: 'example', id: 'ag02-chain' },
        { type: 'p', text: '五份裡只有一份是對的。其他四份，各是一種常見的錯：' },
        { type: 'table', head: ['回答', '哪裡錯了', '叫做什麼'], rows: [
          ['乙：136 元', '15 × 12 寫成 170', '計算錯誤。方法對，數字算錯'],
          ['丙：120 元', '說有「最多收 120 元」的規定，題目沒有', '虛構步驟。聽起來合理，但是沒有來源'],
          ['丁：180 元', '每一步都對，忘了打八折', '漏掉條件。單看步驟找不到錯'],
          ['戊：252 元', '把 12 天寫成 21 天', '抄錯題目。後面算得再對也沒有用'],
        ] },
        { type: 'p', text: '丁最難發現，因為每一行都是對的。要把題目給的條件一個一個打勾，才會發現「會員打八折」沒有用到。所以檢查要看兩邊：每一步對不對，題目的條件有沒有用完。' },
        { type: 'p', text: '五份都說「確定」。語氣是模型寫出來的文字，和答案對不對沒有關係，這叫過度自信。不要用「你確定嗎？」來檢查，要拿步驟和題目對照，或用另一個方法再算一次。' },
        { type: 'callout', tone: 'warning', title: '寫出來的理由，不一定是真正的理由', text: '2023 年的一篇研究故意讓例子裡的正確答案都排在同一個位置。模型受到影響，選了錯的答案，寫出來的推理卻沒有提到位置。步驟可以用來檢查答案，不能證明模型真的是這樣想的。' },
      ],
    },
    {
      id: 'ag02-ask-again', title: '多問幾次，取最多的答案',
      blocks: [
        { type: 'p', text: 'temperature 大於 0 的時候，同一題問幾次，會得到不同的推理過程，答案也可能不同。把同一題問好幾次，再選出現最多次的答案，叫 self-consistency。原來的研究在一組小學數學題上，正確率比只問一次多了 17.9 個百分點。' },
        { type: 'p', text: '它有用的原因很簡單：錯的方法有很多種，答案常常不一樣；對的方法通常走到同一個答案。探索器把它再簡化一點：每次只有「對」和「錯」兩種，超過一半對才算對。' },
        { type: 'example', id: 'ag02-vote' },
        { type: 'p', text: '先看每次答對的機率是 80% 的情形。問 1 次是 80%，問 5 次取多數是 94.2%，問 15 次是 99.6%。從 1 次到 5 次多了 14.2 個百分點，再到 15 次只多 5.4 個，費用卻是 15 倍。' },
        { type: 'p', text: '把機率改成 40% 再看。問 5 次只剩 31.7%，問 15 次剩 21.3%。每次都比較可能答錯時，投票只會讓錯的答案更穩定。多次取樣不能把不會的題目變成會的。' },
        { type: 'p', text: '最後改「每次都犯同一個錯」。設為 100% 時，問幾次都沒有用，因為每一票都一樣。真的模型就有這種情形：題目寫得不清楚，十次都會誤會成同一個意思。這時要改的是題目，不是次數。' },
        { type: 'callout', tone: 'note', title: '投票需要可以比較的答案', text: '金額、選項、日期可以數票。一篇文章沒有兩份會一樣，就不能這樣投。' },
      ],
    },
    {
      id: 'ag02-budget', title: '要花多少去想',
      blocks: [
        { type: 'p', text: '寫步驟、用推理模型、問很多次，都是用更多的 token 和時間換正確率。可以花多少，叫推理預算。有的服務讓你設定要想多少，但那通常是目標，不是保證剛好用完。設定的名稱每家不同，也常常改，用之前先查當時的文件。' },
        { type: 'table', head: ['情況', '怎麼做'], rows: [
          ['一步就有答案：分類、找出日期', '直接回答，不用多想'],
          ['要好幾步，錯了可以改', '要求寫步驟，問一次'],
          ['要好幾步，錯了代價很高，答案可以比較', '問 3 到 5 次取多數，票數接近就交給人'],
          ['題目本身不清楚', '先問清楚，多想沒有用'],
          ['是計算或查資料', '交給工具，見下一節'],
        ] },
        { type: 'p', text: '要決定預算，拿一組知道答案的題目，從最省的設定開始試。正確率夠了就停。想得更久不一定更好，有時只是更慢、更貴。' },
        { type: 'p', text: '票數本身也是有用的資訊。5 次裡有 5 次一樣，和 3 次對 2 次，不該用同樣的方式處理。不過 5 次都一樣也可能是犯了同一個錯，所以重要的事還是要有別的檢查。' },
      ],
    },
    {
      id: 'ag02-tools', title: '該算的，交給工具',
      blocks: [
        { type: 'p', text: '回到五份回答，把「誰做計算」改成「交給計算工具」。模型只寫算式，由程式算出結果。乙馬上變成 144 元，因為它的方法是對的，只有乘法算錯。' },
        { type: 'p', text: '其他三份沒有變。丙的規定還是沒有來源，丁還是忘了打折，戊還是 21 天。工具會照著做，不會知道你給錯了數字。計算工具修得好計算的錯，修不好理解的錯。' },
        { type: 'p', text: '換一題試試。小文的題目多了一個條件：他已經先付了 30 元。先猜哪一份會被計算工具修好，再切換看看。' },
        { type: 'example', id: 'ag02-second' },
        { type: 'p', text: '只有丁變成 50 元。乙忘了乘以兩本書，丙忘了減掉已經付的錢，算式本身都沒有算錯，工具幫不上忙。' },
        { type: 'p', text: '把計算交給程式，2022 年就有研究這樣做：模型即使把題目拆對了，還是常常算錯，所以讓模型寫出 Python 程式，再由直譯器執行。' },
        { type: 'table', head: ['工作', '誰來做', '為什麼'], rows: [
          ['看懂「我上個月借的那幾本」是什麼意思', '模型', '要理解文字，沒有固定的規則'],
          ['把題目拆成幾個算式', '模型，再由人或程式檢查', '每題的寫法不同'],
          ['加減乘除、日期相差幾天', '計算工具', '有唯一的答案，程式每次都對'],
          ['小安借了哪幾本、規定寫了什麼', '查資料的工具', '模型沒有這些資料，會自己編'],
          ['把結果寫成一段說明', '模型', '數字照抄工具的結果，不要重算'],
        ] },
        { type: 'p', text: '判斷的方法只有一句：這一步有沒有辦法寫成每次都對的程式？有，就不要讓模型做。' },
      ],
    },
    {
      id: 'ag02-write', title: '換你寫一份推理提示',
      blocks: [
        { type: 'p', text: '任務：讓 Agent 回答「我的逾期費是多少」。先自己寫一份提示，再和下面的比較。' },
        { type: 'list', ordered: true, items: [
          '先用查資料的工具取得借閱紀錄和收費規定。沒有查到，就說沒有查到，不要猜。',
          '列出會用到的每個數字，後面寫它來自紀錄還是規定。',
          '寫出算式，交給計算工具，不要自己算。',
          '檢查規定裡的每一條有沒有用到：每天的金額、折扣、上限。沒有用到的，寫出原因。',
          '最後一行只寫「應付：（金額）元」，讓程式讀得到。',
        ] },
        { type: 'p', text: '看看它怎麼對付前面的四種錯：第一步擋虛構的規定，第二步讓抄錯的數字看得出來，第三步避免算錯，第四步找出漏掉的條件。每一句要求都有理由，拿掉一句，就知道會放過哪一種錯。' },
        { type: 'callout', tone: 'note', title: '提示不是保證', text: '模型可能跳過其中一步。所以程式還要再檢查：算式裡的數字，是不是都出現在查到的紀錄和規定裡？最後一行有沒有金額？檢查不過，就不要把答案交給讀者。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag02-q-why', prompt: '為什麼請模型先寫步驟，多步驟的題目常常答得比較好？',
      options: ['寫得越長，模型就越認真', '模型會打開計算機', '前面寫出的中間結果，後面可以接著用', '步驟會改變模型的參數'],
      answer: 2, explanation: '模型是接著前面的文字寫的。中間結果寫出來，下一步就只要處理一小部分，不用一次跳到答案。',
    },
    {
      id: 'ag02-q-missing', prompt: '一份回答的每一步都算對了，答案還是錯的。最可能是哪一種情形？',
      options: ['漏掉了題目的一個條件', '計算工具壞了', '步驟寫得太短', '模型的語氣不夠肯定'],
      answer: 0, explanation: '只檢查寫出來的步驟，看不到沒有寫的事。要再把題目的條件一個一個對照，看有沒有用完。',
    },
    {
      id: 'ag02-q-sure', prompt: '模型說「我已經檢查過，百分之百正確」。該怎麼看這句話？',
      options: ['可以少檢查一次', '表示它真的重算過', '表示它用了推理模型', '它只是寫出來的文字，還是要檢查'],
      answer: 3, explanation: '語氣肯定和答案正確是兩回事。要看步驟、來源，或用另一個方法得到同樣的答案。',
    },
    {
      id: 'ag02-q-low', prompt: '某一類題目，模型每次答對的機率只有 40%。改成問 15 次取多數，會怎樣？',
      options: ['正確率接近 100%', '正確率比 40% 更低', '正確率還是 40%', '一定會出現平手'],
      answer: 1, explanation: '每一票都比較可能是錯的，票數越多，錯的答案越容易過半。要先改提示、給資料或換方法。',
    },
    {
      id: 'ag02-q-same', prompt: '同一題問 10 次，10 次都把「下週五」當成這個星期五。下一步該做什麼？',
      options: ['再問 20 次', '把 temperature 調成 0', '在提示裡寫清楚今天的日期和「下週」的意思', '選第一次的答案'],
      answer: 2, explanation: '每次都犯同一個錯，多問沒有用。錯在題目不清楚，就要從題目改起，日期也可以交給工具算。',
    },
    {
      id: 'ag02-q-tool', prompt: '把計算交給工具以後，哪一種錯會消失？',
      options: ['把 12 天抄成 21 天', '算式對，但是乘法算錯', '引用了不存在的規定', '忘了打折'],
      answer: 1, explanation: '工具只保證算式算得對。給它的數字抄錯了、規定是編的，或少了一步，它照樣會算出一個錯的答案。',
    },
    {
      id: 'ag02-q-budget', prompt: '要決定一個任務該問幾次，哪一個做法最有根據？',
      options: ['用知道答案的題目，從最省的設定試起，夠好就停', '越多次越好，先設 15 次', '照別人文章裡的次數', '問到模型說它確定為止'],
      answer: 0, explanation: '同樣的次數，對不同的任務效果差很多。用自己的題目量過，才知道多花的費用換到了什麼。',
    },
    {
      id: 'ag02-q-hidden', prompt: '推理模型的推理 token 在回應裡看不到。哪一個說法正確？',
      options: ['看不到，所以不用付費', '它們只存在你的電腦裡', '看不到，表示模型沒有推理', '它們仍然占用上下文視窗，也會計費'],
      answer: 3, explanation: '看不到內容，不代表沒有產生。估計費用和長度時，要把用量資料裡的推理 token 一起算進去。',
    },
  ],
  agents: {
    repeats: [
      {
        view: 'chain', id: 'ag02-chain', title: '五份寫了步驟的回答', chain: 'a',
        description: '每一份都先自己檢查：數字有沒有抄對？算得對不對？題目的條件用完了嗎？有把握了，再按「檢查每一步」。',
        question: '逾期費每本書每天 5 元。小安借了 3 本書，逾期 12 天，會員打八折。小安要付多少元？',
        facts: [{ id: 'books', label: '借了幾本', value: 3 }, { id: 'fee', label: '每本每天幾元', value: 5 }, { id: 'days', label: '逾期幾天', value: 12 }, { id: 'member', label: '會員打八折', value: 0.8 }],
        chains: [
          { id: 'a', label: '甲', sure: '確定，是 144 元。', steps: [
            { kind: 'take', text: '借了 3 本', says: 3, fact: 'books' }, { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'work', text: '所有的書，一天的費用', a: 1, op: '×', b: 2, says: 15 },
            { kind: 'take', text: '逾期 12 天', says: 12, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 3, op: '×', b: 4, says: 180 }, { kind: 'take', text: '會員打八折', says: 0.8, fact: 'member' }, { kind: 'work', text: '折扣以後', a: 5, op: '×', b: 6, says: 144 },
          ] },
          { id: 'b', label: '乙', sure: '我很確定，是 136 元。', steps: [
            { kind: 'take', text: '借了 3 本', says: 3, fact: 'books' }, { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'work', text: '所有的書，一天的費用', a: 1, op: '×', b: 2, says: 15 },
            { kind: 'take', text: '逾期 12 天', says: 12, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 3, op: '×', b: 4, says: 170 }, { kind: 'take', text: '會員打八折', says: 0.8, fact: 'member' }, { kind: 'work', text: '折扣以後', a: 5, op: '×', b: 6, says: 136 },
          ] },
          { id: 'c', label: '丙', sure: '依照規定，確定是 120 元。', steps: [
            { kind: 'take', text: '借了 3 本', says: 3, fact: 'books' }, { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'work', text: '所有的書，一天的費用', a: 1, op: '×', b: 2, says: 15 },
            { kind: 'take', text: '逾期 12 天', says: 12, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 3, op: '×', b: 4, says: 180 }, { kind: 'take', text: '館方規定逾期費最多收 120 元，所以收', says: 120 },
          ] },
          { id: 'd', label: '丁', sure: '每一步都檢查過了，確定是 180 元。', steps: [
            { kind: 'take', text: '借了 3 本', says: 3, fact: 'books' }, { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'work', text: '所有的書，一天的費用', a: 1, op: '×', b: 2, says: 15 },
            { kind: 'take', text: '逾期 12 天', says: 12, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 3, op: '×', b: 4, says: 180 },
          ] },
          { id: 'e', label: '戊', sure: '算了兩次，確定是 252 元。', steps: [
            { kind: 'take', text: '借了 3 本', says: 3, fact: 'books' }, { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'work', text: '所有的書，一天的費用', a: 1, op: '×', b: 2, says: 15 },
            { kind: 'take', text: '逾期 21 天', says: 21, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 3, op: '×', b: 4, says: 315 }, { kind: 'take', text: '會員打八折', says: 0.8, fact: 'member' }, { kind: 'work', text: '折扣以後', a: 5, op: '×', b: 6, says: 252 },
          ] },
        ],
      },
      {
        view: 'chain', id: 'ag02-second', title: '換一題：小文還要付多少', chain: 'b',
        description: '先讀完四份回答，猜哪一份交給計算工具就會變對。再切換「誰做計算」，看你猜得對不對。',
        question: '逾期費每本書每天 5 元。小文借了 2 本書，逾期 8 天，已經先付了 30 元。小文還要付多少元？',
        facts: [{ id: 'books', label: '借了幾本', value: 2 }, { id: 'fee', label: '每本每天幾元', value: 5 }, { id: 'days', label: '逾期幾天', value: 8 }, { id: 'paid', label: '已經付了幾元', value: 30 }],
        chains: [
          { id: 'a', label: '甲', sure: '還要付 50 元，確定。', steps: [
            { kind: 'take', text: '借了 2 本', says: 2, fact: 'books' }, { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'work', text: '所有的書，一天的費用', a: 1, op: '×', b: 2, says: 10 }, { kind: 'take', text: '逾期 8 天', says: 8, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 3, op: '×', b: 4, says: 80 }, { kind: 'take', text: '已經付了 30 元', says: 30, fact: 'paid' }, { kind: 'work', text: '還要付的', a: 5, op: '−', b: 6, says: 50 },
          ] },
          { id: 'b', label: '乙', sure: '只要再付 10 元，確定。', steps: [
            { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'take', text: '逾期 8 天', says: 8, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 1, op: '×', b: 2, says: 40 }, { kind: 'take', text: '已經付了 30 元', says: 30, fact: 'paid' }, { kind: 'work', text: '還要付的', a: 3, op: '−', b: 4, says: 10 },
          ] },
          { id: 'c', label: '丙', sure: '一共 80 元，確定。', steps: [
            { kind: 'take', text: '借了 2 本', says: 2, fact: 'books' }, { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'work', text: '所有的書，一天的費用', a: 1, op: '×', b: 2, says: 10 }, { kind: 'take', text: '逾期 8 天', says: 8, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 3, op: '×', b: 4, says: 80 },
          ] },
          { id: 'd', label: '丁', sure: '還要付 60 元，我重算過了。', steps: [
            { kind: 'take', text: '借了 2 本', says: 2, fact: 'books' }, { kind: 'take', text: '每本每天 5 元', says: 5, fact: 'fee' }, { kind: 'work', text: '所有的書，一天的費用', a: 1, op: '×', b: 2, says: 10 }, { kind: 'take', text: '逾期 8 天', says: 8, fact: 'days' }, { kind: 'work', text: '全部的天數', a: 3, op: '×', b: 4, says: 80 }, { kind: 'take', text: '已經付了 30 元', says: 30, fact: 'paid' }, { kind: 'work', text: '還要付的', a: 5, op: '−', b: 6, says: 60 },
          ] },
        ],
      },
      {
        view: 'vote', id: 'ag02-vote', title: '問幾次，取最多的答案',
        description: '先固定「每次答對的機率」，把次數從 1 加到 15。再換一個低於一半的機率，看結果往哪個方向走。',
        chances: [0.4, 0.6, 0.8, 0.9], chance: 0.8, counts: [1, 3, 5, 7, 9, 15], count: 1, alikes: [0, 0.5, 1], alike: 0, tokens: 400,
      },
    ],
    exercises: [
      {
        id: 'ag02-x-chain', kind: 'table', title: '練習一：第一個錯在哪裡',
        statement: '用「五份寫了步驟的回答」。先不要按檢查，自己找。',
        blanks: [
          { id: 'b', label: '乙：第一個錯在第幾步', query: { of: 'chain-first', explorer: 'ag02-chain', chain: 'b' }, answer: 5 },
          { id: 'c', label: '丙：第 6 步是哪一種錯', query: { of: 'chain-verdict', explorer: 'ag02-chain', chain: 'c', step: 6 }, answer: '題目沒有這個數字', options: ['算錯', '抄錯題目的數字', '題目沒有這個數字', '算法對，但用了前面錯的數字'] },
          { id: 'e', label: '戊：第 5 步是哪一種錯', query: { of: 'chain-verdict', explorer: 'ag02-chain', chain: 'e', step: 5 }, answer: '算法對，但用了前面錯的數字', options: ['算錯', '抄錯題目的數字', '題目沒有這個數字', '算法對，但用了前面錯的數字'] },
          { id: 'answer', label: '正確的金額是多少元', query: { of: 'chain-answer', explorer: 'ag02-chain', chain: 'a' }, answer: 144 },
        ],
        hints: ['先看每個數字是從題目的哪裡來的，再看算式。', '前面的數字錯了，後面的乘法可能還是算對的。'],
        explanation: '乙的 15 × 12 應該是 180，後面的 170 × 0.8 算得對，只是用了錯的數字。戊錯在第 4 步抄成 21 天，第 5 步的 15 × 21 = 315 本身沒有算錯。找第一個錯，才知道要修哪裡。',
        mistakes: [
          { answer: { b: '7', c: '題目沒有這個數字', e: '算法對，但用了前面錯的數字', answer: '144' }, why: '看到最後的答案錯，就說錯在最後一步。170 × 0.8 = 136 沒有算錯。' },
          { answer: { b: '5', c: '題目沒有這個數字', e: '算錯', answer: '144' }, why: '15 × 21 = 315 是對的，錯的是前一步的天數。' },
        ],
      },
      {
        id: 'ag02-x-tool', kind: 'table', title: '練習二：計算工具修好了誰',
        statement: '把「誰做計算」改成「交給計算工具」，再看每一份的答案。',
        blanks: [
          { id: 'b', label: '乙的答案變成多少元', query: { of: 'chain-answer', explorer: 'ag02-chain', chain: 'b', tool: true }, answer: 144 },
          { id: 'c', label: '丙的答案是多少元', query: { of: 'chain-answer', explorer: 'ag02-chain', chain: 'c', tool: true }, answer: 120 },
          { id: 'd', label: '丁的答案是多少元', query: { of: 'chain-answer', explorer: 'ag02-chain', chain: 'd', tool: true }, answer: 180 },
          { id: 'e', label: '戊的答案是多少元', query: { of: 'chain-answer', explorer: 'ag02-chain', chain: 'e', tool: true }, answer: 252 },
        ],
        hints: ['工具只會重算算式，不會改模型寫的數字。'],
        explanation: '只有乙的錯是算錯，所以只有乙被修好。丙要查規定，丁要對照條件，戊要回頭看題目，這三件事計算工具都不會做。',
        mistakes: [{ answer: { b: '144', c: '144', d: '144', e: '144' }, why: '以為有了計算工具，答案就一定對。給它錯的數字，它會算出錯的答案。' }],
      },
      {
        id: 'ag02-x-vote', kind: 'table', title: '練習三：問幾次才夠',
        statement: '用「問幾次，取最多的答案」。「每次都犯同一個錯」先選「沒有」。可以填小數或百分比，取到小數第一位。',
        blanks: [
          { id: 'five', label: '每次答對的機率 60%，問 5 次取多數，答對的機率', query: { of: 'vote-right', explorer: 'ag02-vote', chance: 0.6, count: 5 }, answer: 0.683, tolerance: 0.002 },
          { id: 'fewest', label: '每次答對的機率 80%，要超過 95%，最少問幾次（從可以選的次數裡挑）', query: { of: 'vote-fewest', explorer: 'ag02-vote', chance: 0.8, target: 0.95 }, answer: 7 },
          { id: 'tokens', label: '問這麼多次，共用幾個 token', query: { of: 'vote-tokens', explorer: 'ag02-vote', count: 7 }, answer: 2800 },
          { id: 'alike', label: '每次答對的機率 80%，問 5 次，有 50% 的情形每次都犯同一個錯（或都對），答對的機率', query: { of: 'vote-right', explorer: 'ag02-vote', chance: 0.8, count: 5, alike: 0.5 }, answer: 0.871, tolerance: 0.002 },
        ],
        hints: ['問 5 次是 94.2%，還差一點。', '問一次用 400 個 token。', '最後一格要把第三個設定改成 50%。'],
        explanation: '80% 的題目問 5 次是 94.2%，問 7 次是 96.7%，所以最少要 7 次，用 7 × 400 = 2,800 個 token。最後一格只有 87.1%，比 94.2% 低，因為有一半的情形，五票等於一票。',
        mistakes: [
          { answer: { five: '60%', fewest: '7', tokens: '2800', alike: '0.871' }, why: '以為多數決的機率和一次相同。超過一半的題目，多問幾次會變好。' },
          { answer: { five: '0.683', fewest: '5', tokens: '2000', alike: '0.871' }, why: '94.2% 四捨五入看起來像 95%，其實還沒有超過。' },
          { answer: { five: '0.683', fewest: '7', tokens: '2800', alike: '94.2%' }, why: '沒有把每次都犯同一個錯的情形算進去。' },
        ],
      },
      {
        id: 'ag02-x-who', kind: 'classify', title: '練習四：這一步交給誰',
        statement: 'Agent 要回答：「我上個月借的書，哪幾本快到期了？最晚哪天要還？」每一步交給誰最好？',
        categories: DOERS,
        items: [
          { id: 'read', text: '看懂讀者問了兩件事', answer: 0, why: '要理解句子，沒有固定的規則。' },
          { id: 'loans', text: '取得這位讀者的借閱紀錄', answer: 2, why: '模型沒有這份資料，只能查。' },
          { id: 'due', text: '借書日加 28 天，算出到期日', answer: 1, why: '跨月、閏年都有固定的算法，程式每次都對。' },
          { id: 'rule', text: '確認這一類書的借期是 28 天還是 14 天', answer: 2, why: '規定會改，要查現在的版本。' },
          { id: 'sort', text: '比較日期，找出最早到期的一本', answer: 1, why: '比大小有唯一的答案，不需要模型。' },
          { id: 'reply', text: '把查到和算好的結果寫成一段回覆', answer: 0, why: '寫成通順的句子是模型擅長的，日期照抄就好。' },
        ],
        hints: ['先問：這一步有沒有唯一的正確答案？', '再問：需要的資料，模型本來就有嗎？'],
        explanation: '理解和表達交給模型，資料用查的，計算和比較用程式。把借期寫死在提示裡，或讓模型憑印象回答，規定一改就會錯。',
        mistakes: [
          { answer: { read: '0', loans: '2', due: '0', rule: '2', sort: '1', reply: '0' }, why: '讓模型加日期。跨月時很容易差一天，而且不容易發現。' },
          { answer: { read: '0', loans: '2', due: '1', rule: '0', sort: '1', reply: '0' }, why: '讓模型說出借期。它會寫一個聽起來合理的天數，不一定是這家圖書館的規定。' },
        ],
      },
    ],
  },
};
