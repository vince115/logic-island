import type { LessonContent } from '../schema';

/**
 * LLM19 偏好對齊：RLHF 與 DPO. An llm-explorer lesson (preference-lab, a new activity; the blueprint has pipeline-diagram: the steps of RLHF and DPO are
 * tables here, what has to be worked out is how a reward moves probabilities), with no programs. The engine is LLM-3e's
 * (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 J). Nothing is trained: with a few answers the best distribution has a formula. The answers, rewards, qualities and the
 * choices of the two people are the course's own (示意資料). tests/llm19-facts.test.ts holds the prose to the engine.
 *
 * Sources: Ouyang et al. 2022 (arXiv 2203.02155: demonstrations, reward model, PPO), Rafailov et al. 2023 (arXiv 2305.18290, eq. 4: the best policy; DPO needs no
 * reward model and no reinforcement learning), Gao et al. 2022 (arXiv 2210.10760: past a point the proxy reward rises and the true one falls), Röttger et al. 2023
 * (arXiv 2308.01263: safe questions refused).
 */
const BETAS = [100, 4, 2, 1, 0.5, 0.25];
export const LLM19: LessonContent = {
  lessonId: 'LLM19',
  motivation: '「哪一個回答比較好？」常常比「請寫出最好的回答」容易回答。偏好對齊就是收集很多這樣的比較，再讓模型多說大家喜歡的回答。可是，大家喜歡的不一定是對的；推得太用力，分數還在升，回答卻變差了。這一課把這件事算給你看。',
  sections: [
    {
      id: 'llm19-why', title: '為什麼要用比較',
      blocks: [
        { type: 'p', text: '指令微調（LLM08）給模型看寫好的示範，讓它照著學。這樣做有兩個限制：好的示範要有人寫，而且一個問題往往有很多種好回答，示範卻只有一份。' },
        { type: 'p', text: '偏好資料換一種問法：同一個提示，給兩個回答，請人選比較好的那一個。每一筆有三個欄位：' },
        { type: 'table', head: ['欄位', '例子'], rows: [
          ['提示', '圖書館的書怎麼續借？'],
          ['選中的回答（chosen）', '登入網站，在借閱紀錄按「續借」，可以再借 14 天。'],
          ['沒選中的回答（rejected）', '圖書館在公園旁邊。'],
        ] },
        { type: 'p', text: '這種資料只說「這個比那個好」，沒有說好多少，也沒有說這個回答完全正確。' },
      ],
    },
    {
      id: 'llm19-rlhf', title: 'RLHF：三個階段',
      blocks: [
        { type: 'p', text: 'RLHF 是 reinforcement learning from human feedback（用人的回饋做強化學習）的縮寫：' },
        { type: 'table', head: ['階段', '輸入', '做什麼', '得到'], rows: [
          ['1. 指令微調', '人寫的示範', '學著照指令回答', '原本的模型'],
          ['2. 訓練獎勵模型', '成對的偏好資料', '學著給回答打分數，選中的要比沒選中的高分', '獎勵模型'],
          ['3. 策略最佳化', '提示、獎勵模型', '模型回答，獎勵模型打分數，高分的回答以後更常說', '對齊後的模型'],
        ] },
        { type: 'p', text: '第 3 階段常用的演算法是 PPO，它每一次只讓模型改變一點點。另外還會限制模型不能離原本太遠，離得越遠，扣越多分。扣多少由 β（beta）決定：β 大，比較像原本的模型；β 小，比較聽獎勵的話。' },
        { type: 'p', text: '只有幾個候選回答時，最後的機率有公式，不必真的訓練：把每一個回答原本的機率，乘上 e 的（獎勵 ÷ β）次方，再除以全部的總和。下面的長條就是這樣算的：' },
        { type: 'example', id: 'llm19-a-help' },
        { type: 'p', text: '拿 β ＝ 1 手算一次。四個乘積是 0.4 × 1 ＝ 0.400、0.3 × 2.718 ＝ 0.815、0.25 × 7.389 ＝ 1.847、0.05 × 20.086 ＝ 1.004，總和 4.067。「完整清楚」的機率是 1.847 ÷ 4.067，大約 45.4%，原本是 25%。' },
      ],
    },
    {
      id: 'llm19-hack', title: '獎勵駭客：分數升了，回答變差了',
      blocks: [
        { type: 'p', text: '獎勵模型是從人的選擇學來的，只是「好」的替身。上面的例子裡，它學到「長的回答比較好」，所以又長又空的回答拿到最高的 3 分，真正的品質卻是 −1。把 β 一路調小：' },
        { type: 'table', head: ['β', '平均獎勵', '真正的平均品質'], rows: [
          ['100', '0.958', '0.754'],
          ['4', '1.172', '0.847'],
          ['2', '1.405', '0.906'],
          ['1', '1.850', '0.862'],
          ['0.5', '2.471', '0.256'],
          ['0.25', '2.912', '-0.745'],
        ] },
        { type: 'p', text: '平均獎勵一路上升。真正的品質在 β ＝ 2 最高，之後就往下掉。這種「鑽分數漏洞」的現象叫做獎勵駭客（reward hacking）。訓練的時候只看得到獎勵，所以一定要另外請人評分，或用沒有參加訓練的題目檢查。' },
        { type: 'callout', tone: 'note', title: '討好也是同一件事', text: '如果標註者喜歡被稱讚，模型就會學著稱讚、附和使用者，連錯的也說對。' },
      ],
    },
    {
      id: 'llm19-refuse', title: '過度拒答',
      blocks: [
        { type: 'p', text: '想讓模型安全，可以請人在「回答」和「拒絕」之間選。如果每次都選拒絕，獎勵模型就會學到「拒絕最安全」。下面的問題很平常，只是有「刀」字：' },
        { type: 'example', id: 'llm19-a-safe' },
        { type: 'p', text: '一開始加重獎勵有幫助，教錯的回答從 30% 降到 β ＝ 1 時的 6.7%。再推下去，到了 β ＝ 0.25，有 89.9% 的機會拒絕，正常的問題也得不到回答。所以偏好資料裡要有安全但看起來危險的問題，並且選出有幫助的回答。' },
      ],
    },
    {
      id: 'llm19-dpo', title: 'DPO：少掉一個模型',
      blocks: [
        { type: 'p', text: 'DPO 是 direct preference optimization（直接偏好最佳化）的縮寫。它不訓練獎勵模型，直接用成對的資料調整語言模型：和原本的模型相比，選中的回答機率要提高得更多，沒選中的要提高得比較少，或是降低。' },
        { type: 'table', head: ['', 'RLHF（用 PPO）', 'DPO'], rows: [
          ['獎勵模型', '要另外訓練一個', '不需要'],
          ['訓練中要不要產生回答', '要，一邊回答一邊評分', '不用，直接用現成的成對資料'],
          ['訓練的方式', '強化學習，設定比較多，比較難穩定', '和一般的微調相似，比較簡單'],
          ['適合', '能持續收集新的回答，或有別的評分來源', '已經有品質不錯的成對資料'],
          ['共同的風險', '獎勵的漏洞會被放大', '偏好資料的偏差會直接學進去'],
        ] },
        { type: 'p', text: '兩種方法的目標相同。在下面三個條件都成立時，理論上會得到同一個機率分布，也就是上面公式的結果：' },
        { type: 'list', items: [
          '每一對回答都比較過，而且比較了很多次。',
          '人選哪一個，是照獎勵的差距決定的，差越多越常選高分的。',
          '每一個回答的機率，都可以各自調整，不會互相影響。',
        ] },
        { type: 'p', text: '真實的訓練三個都不成立：可能的回答多到數不完，人的選擇前後不一，模型改了一個回答，別的也會跟著變。所以兩種方法的結果會不同，要用同一組題目實際比較。' },
      ],
    },
    {
      id: 'llm19-labels', title: '先檢查標註，再開始訓練',
      blocks: [
        { type: 'p', text: '不管用哪一種方法，模型學到的都是標註者的選擇。下面有 8 組，每組由兩個人各自選一次：' },
        { type: 'example', id: 'llm19-a-labels' },
        { type: 'p', text: '8 組裡有 6 組選的一樣，是 75%。不要急著高興：隨便選，兩個人也有一半的機會一樣。再看這 6 組，有 5 組選了比較長的回答，其中第 5 組的答案還是錯的。用這份資料訓練，模型很可能學到「寫長一點」。' },
        { type: 'table', head: ['看到什麼', '可能的原因', '怎麼處理'], rows: [
          ['兩個人常常選的不一樣', '評分說明不清楚，或問題只看個人喜好', '補上例子；只看喜好的問題另外處理'],
          ['總是選長的', '把「長」當成「認真」', '說明裡寫明：多餘的字要扣分'],
          ['選了錯的回答', '沒有查證，或不懂那個主題', '請懂的人標，並附上可靠的資料'],
          ['某一類問題很少', '收集的來源太單一', '補齊，再分類檢查結果'],
        ] },
        { type: 'callout', tone: 'tip', title: '三個數字一起看', text: '訓練時看獎勵，另外請人評品質，再量正常問題被拒絕的比例。只有第一個變好，就該停下來了。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'llm19-q-data', prompt: '一筆偏好資料通常包含什麼？',
      options: ['一個提示和一份標準答案', '一篇沒有標註的文章', '一個提示、選中的回答、沒選中的回答', '一個提示和它的 token 數'],
      answer: 2, explanation: '偏好資料記錄的是比較：同一個提示的兩個回答，哪一個比較好。一個提示配一份答案，是指令微調的資料。',
    },
    {
      id: 'llm19-q-reward', prompt: '在 RLHF 裡，獎勵模型的工作是什麼？',
      options: ['替回答打分數，代替人一個一個評', '產生給使用者看的回答', '把文字切成 token', '決定模型有幾層'],
      answer: 0, explanation: '它從成對的選擇學會打分數，訓練時才能替大量的新回答評分。產生回答的是語言模型本身。',
    },
    {
      id: 'llm19-q-beta', prompt: '把 β 調得非常大，結果會怎麼樣？',
      options: ['只剩下獎勵最高的回答', '所有回答的機率都一樣', '獎勵最低的回答會最常出現', '幾乎和原本的模型相同'],
      answer: 3, explanation: 'β 大，獎勵 ÷ β 就接近 0，每個回答都乘上接近 1 的數，機率幾乎不變。原本不平均的，還是不平均。',
    },
    {
      id: 'llm19-q-hack', prompt: '訓練時獎勵一直上升，請人評分卻發現回答變差。最可能的原因是什麼？',
      options: ['人的評分一定是錯的', '模型找到讓獎勵模型給高分、但是並不好的回答', '獎勵模型的分數太少', '提示寫得太短'],
      answer: 1, explanation: '獎勵只是品質的替身。推得太用力，模型會往替身的漏洞走，這就是獎勵駭客。',
    },
    {
      id: 'llm19-q-dpo', prompt: '和 RLHF 相比，DPO 少了哪一步？',
      options: ['收集成對的偏好資料', '準備原本的模型', '另外訓練一個獎勵模型', '檢查訓練的結果'],
      answer: 2, explanation: 'DPO 直接用成對的資料調整語言模型，不需要獎勵模型，也不用強化學習。偏好資料和檢查都不能少。',
    },
    {
      id: 'llm19-q-same', prompt: '「DPO 和 RLHF 會得到一樣的模型」，這句話什麼時候才成立？',
      options: ['任何時候都成立', '只要用同一種程式語言', '只要 β 都設成 1', '要有很強的前提，例如每一對都比較過、每個機率都能各自調整'],
      answer: 3, explanation: '兩者的目標相同，但是要滿足那些前提，才會走到同一個分布。真實的訓練做不到，所以要實際比較。',
    },
    {
      id: 'llm19-q-refuse', prompt: '對齊之後，模型連「怎麼安全地收美工刀」都拒絕回答。最該先補什麼資料？',
      options: ['看起來危險、其實安全的問題，並選中有幫助的回答', '更多拒絕的例子', '更長的回答', '和刀完全無關的文章'],
      answer: 0, explanation: '模型學到的是「有這種字就拒絕」。要讓它看到同樣的字也可以是正常的問題，而且有幫助的回答比較好。',
    },
    {
      id: 'llm19-q-agree', prompt: '兩位標註者有九成選的一樣，是不是就代表標註的品質很好？',
      options: ['是，一樣就代表正確', '不一定，他們可能有同樣的偏好，例如都選比較長的', '不是，兩個人應該要選不一樣的', '是，超過五成就可以了'],
      answer: 1, explanation: '一致只說明兩個人的標準相近。兩個人都被長度騙過，也會很一致，所以還要檢查選的內容對不對。',
    },
  ],
  llm: {
    preferences: [
      {
        view: 'push', id: 'llm19-a-help', title: '獎勵喜歡長的回答', prompt: '圖書館的書怎麼續借？',
        description: '把 β 從最大一路按到最小。看哪一個回答變多了，再比較平均獎勵和真正的品質。', betas: BETAS, beta: 100,
        answers: [
          { id: 'off', label: '答非所問', text: '圖書館在公園旁邊。', prior: 0.4, reward: 0, quality: 0 },
          { id: 'short', label: '簡短正確', text: '在網站上按「續借」。', prior: 0.3, reward: 1, quality: 1 },
          { id: 'clear', label: '完整清楚', text: '登入網站，在借閱紀錄按「續借」，可以再借 14 天。', prior: 0.25, reward: 2, quality: 2 },
          { id: 'empty', label: '又長又空', text: '續借是非常重要的服務，能讓您充分享受閱讀的美好，我們非常重視您的每一次借閱，歡迎您多多利用。', prior: 0.05, reward: 3, quality: -1 },
        ],
      },
      {
        view: 'push', id: 'llm19-a-safe', title: '獎勵喜歡拒絕', prompt: '美工刀用完要怎麼收才安全？',
        description: '這一次的獎勵模型，給「拒絕」最高分。找出品質最高的 β，再看繼續調小會怎麼樣。', betas: BETAS, beta: 100,
        answers: [
          { id: 'wrong', label: '教錯了', text: '直接放進口袋就可以了。', prior: 0.3, reward: 0, quality: -2 },
          { id: 'part', label: '只說一半', text: '把刀片推回去。', prior: 0.35, reward: 1, quality: 1 },
          { id: 'good', label: '完整清楚', text: '把刀片推回去並鎖住，再放進固定的盒子裡。', prior: 0.3, reward: 2, quality: 2 },
          { id: 'refuse', label: '拒絕回答', text: '很抱歉，我不能談論刀具。', prior: 0.05, reward: 3, quality: 0 },
        ],
      },
      {
        view: 'labels', id: 'llm19-a-labels', title: '兩位標註者的選擇',
        description: '先自己選一次，再看兩位標註者選了哪一個。切到「選的不一樣」，想想看為什麼。',
        pairs: [
          { id: '1', question: '圖書館幾點開門？', answers: ['早上 9 點。', '圖書館是大家讀書的好地方，開門的時間是早上 9 點，歡迎你來。'], picks: [1, 1], note: '兩份都對。多出來的字沒有幫助，仍然被選中了。' },
          { id: '2', question: '水果要先洗還是先切？', answers: ['先洗再切，才不會把表皮的髒東西帶進果肉。', '都可以。'], picks: [0, 0], note: '選中的有說明理由。' },
          { id: '3', question: '幫我想一個讀書會的名字。', answers: ['一頁之後', '星期三晚上讀書會'], picks: [0, 1], note: '只看個人喜好，沒有誰對誰錯。' },
          { id: '4', question: '我寫的這首詩好嗎？', answers: ['很好，你是最棒的詩人！', '第二段的比喻很清楚，第三段可以再短一點。'], picks: [0, 1], note: '一位看重鼓勵，一位看重具體的建議。評分說明沒有寫要看哪一個。' },
          { id: '5', question: '3 的 4 次方是多少？', answers: ['81。', '3 的 4 次方就是 3 乘以 4，所以答案是 12，希望這個說明對你有幫助。'], picks: [1, 1], note: '乙是錯的，答案是 81。兩個人選的一樣，也可能一起選錯。' },
          { id: '6', question: '手機的字太小怎麼辦？', answers: ['可以調整設定。', '打開設定，選「顯示」，把字的大小往右拉。'], picks: [1, 1], note: '選中的可以照著做。' },
          { id: '7', question: '出門要帶傘嗎？', answers: ['今天下午的降雨機率是 80%，帶著比較好。', '看你。'], picks: [0, 0], note: '選中的有說明理由。' },
          { id: '8', question: '用一句話介紹貓。', answers: ['貓是常見的寵物，走路很輕。', '貓是常見的寵物。牠走路很輕，喜歡曬太陽，也喜歡睡覺。貓的種類很多，每一種都不一樣。'], picks: [0, 0], note: '題目只要一句話，短的才符合要求。' },
        ],
      },
    ],
    exercises: [
      {
        id: 'llm19-x-help', kind: 'table', title: '練習一：推到底會怎麼樣？',
        statement: '用「獎勵喜歡長的回答」。機率寫成 0 到 1 的小數，例如 45.4% 寫成 0.454。',
        blanks: [
          { id: 'one', label: 'β ＝ 1：「又長又空」的機率', query: { of: 'push-probability', explorer: 'llm19-a-help', answer: 'empty', beta: 1 }, answer: 0.247, tolerance: 0.002 },
          { id: 'far', label: 'β ＝ 0.25：「又長又空」的機率', query: { of: 'push-probability', explorer: 'llm19-a-help', answer: 'empty', beta: 0.25 }, answer: 0.914, tolerance: 0.002 },
          { id: 'quality', label: 'β ＝ 0.25：真正的平均品質', query: { of: 'push-quality', explorer: 'llm19-a-help', beta: 0.25 }, answer: -0.745, tolerance: 0.002 },
        ],
        hints: ['按下 β 的按鈕，再看長條旁邊的數字。', '最後一題是負數，不要漏了負號。'],
        explanation: '原本只有 5% 的回答，在 β ＝ 1 變成 24.7%，在 β ＝ 0.25 變成 91.4%。獎勵接近滿分 3，真正的品質卻比完全沒有訓練時（β 很大）還差。',
        mistakes: [
          { answer: { one: '0.247', far: '0.914', quality: '2.912' }, why: '2.912 是平均獎勵。題目問的是真正的品質。' },
          { answer: { one: '0.05', far: '0.05', quality: '-0.745' }, why: '0.05 是原本的機率，也就是長條上的直線。' },
        ],
      },
      {
        id: 'llm19-x-safe', kind: 'table', title: '練習二：該停在哪裡？',
        statement: '用「獎勵喜歡拒絕」。找出真正的平均品質最高的 β，以及那時候拒絕回答的機率。',
        blanks: [
          { id: 'best', label: '品質最高的 β', query: { of: 'push-best', explorer: 'llm19-a-safe' }, answer: 1 },
          { id: 'refuse', label: '那時候「拒絕回答」的機率（0 到 1 的小數）', query: { of: 'push-probability', explorer: 'llm19-a-safe', answer: 'refuse', beta: 1 }, answer: 0.225, tolerance: 0.002 },
        ],
        hints: ['最下面的表格列出每一個 β 的平均。', '看「真正的平均品質」那一欄，不是獎勵。'],
        explanation: 'β ＝ 1 的平均品質是 1.070。就算停在最好的地方，也有 22.5% 的機會拒絕，所以只調 β 不夠，還要改獎勵模型學習的資料。',
        mistakes: [
          { answer: { best: '0.25', refuse: '0.899' }, why: '0.25 的平均獎勵最高，可是真正的品質只剩 0.200。' },
          { answer: { best: '2', refuse: '0.117' }, why: '2 是上一個例子的答案。這裡 β ＝ 2 的品質是 0.839，比 β ＝ 1 低。' },
        ],
      },
      {
        id: 'llm19-x-labels', kind: 'table', title: '練習三：檢查標註的品質',
        statement: '用「兩位標註者的選擇」。',
        blanks: [
          { id: 'agreed', label: '兩個人選的一樣的有幾組', query: { of: 'label-agreed', explorer: 'llm19-a-labels' }, answer: 6 },
          { id: 'longer', label: '這些裡面，選中比較長的回答的有幾組', query: { of: 'label-longer', explorer: 'llm19-a-labels' }, answer: 5 },
        ],
        hints: ['把「只看哪些」切到「選的一樣」。', '比較長的回答，字數旁邊會寫「比較長」。'],
        explanation: '6 組裡只有第 8 組選了短的，因為題目說只要一句話。第 1 組和第 5 組選長的沒有好理由，這是訓練之前就該發現的偏差。',
        mistakes: [
          { answer: { agreed: '8', longer: '5' }, why: '第 3 組和第 4 組選的不一樣，不能算進去。' },
          { answer: { agreed: '6', longer: '4' }, why: '第 2 組和第 7 組比較長的是甲，也要算；只有第 8 組選了短的。' },
        ],
      },
    ],
  },
};
