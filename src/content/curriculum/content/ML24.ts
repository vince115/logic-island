import type { LessonContent } from '../schema';
import type { PipeSpec } from '@/lib/ml/pipe';

/**
 * ML24 模型可解釋性. An analysis lesson on the explanation explorer (ENG-ML9b), without Python. One made-up story: a tool
 * library wants to know which loans will come back late. 借用單號 is a random number, 催還電話 is made after a tool is late
 * (a leak), and 年齡層 is never given to a model but goes with 住處. Every number in the prose is src/lib/ml/explain.ts's
 * (tests/ml24-facts.test.ts recomputes them); the models learn from 120 loans and are explained on the 80 of the test part.
 */
const line: PipeSpec = { target: 'late', split: { test: 0.4, seed: 1 }, numbers: ['past', 'days', 'price', 'ticket'], fill: 'median', scale: 'standard', categories: ['area'], model: { kind: 'logistic', c: 1 } };
const tree: PipeSpec = { ...line, model: { kind: 'tree', depth: 4, leaf: 5 } };
const leak: PipeSpec = { ...line, categories: ['area', 'call'] }, blind: PipeSpec = { ...line, categories: [] };

export const ML24: LessonContent = {
  lessonId: 'ML24',
  motivation: '社區的工具圖書館把電鑽、梯子借給居民，常常等不到東西回來。志工做了一個模型，預測哪一次借用會逾期，準確率將近八成。館長準備照著它多收押金，這時一位老先生來問：「我每次都準時還，為什麼說我會逾期？」沒有人答得出來。更奇怪的是，另一個志工說他的模型有九成以上，問他憑什麼，他只說「電腦算的」。本課讓你把模型打開來看：它整體看重什麼、這一筆為什麼這樣答、換一個值會怎樣，然後用這些工具抓出一欄偷看答案的資料，以及一欄替年齡說話的資料。',
  sections: [
    {
      id: 'ml24-two', title: '兩種問題：整個模型，和這一筆',
      blocks: [
        { type: 'p', text: '資料是 200 次借用，其中 77 次逾期。每一次有五個特徵：這個人過去逾期幾次、這次借幾天、工具多少錢、借用單號，以及住在港區還是山區。120 次拿來訓練，80 次留作測試。測試的 80 次裡有 30 次逾期，一律說「準時」也有 62.5%；邏輯迴歸答對 63 次，準確率 0.787。' },
        { type: 'p', text: '「模型為什麼這樣答」其實是兩個問題，用的工具不一樣：' },
        { type: 'table', head: ['問題', '誰會問', '這一課的工具'], rows: [
          ['全域解釋（global）：整個模型看重哪些特徵？', '館長、做模型的人、查核的人', '係數、樹的重要性、排列重要性、部分依賴圖'],
          ['局部解釋（local）：這一筆為什麼是這個答案？', '被說會逾期的那個人', 'SHAP 值'],
        ] },
        { type: 'p', text: '線性的模型可以直接讀。邏輯迴歸替每一欄學一個係數：正的把機率往「逾期」推，負的往「準時」推，離 0 越遠推得越用力。數字欄訓練前都標準化過，所以係數的意思是「這一欄多一個標準差，推多少」：' },
        { type: 'table', head: ['進模型的欄', '係數'], rows: [
          ['過去逾期', '＋1.572'], ['借用天數', '＋0.885'], ['工具價格', '＋0.101'], ['借用單號', '−0.367'], ['住處＝港區', '−1.356'], ['住處＝山區', '＋1.356'],
        ] },
        { type: 'p', text: '過去逾期、住處和借用天數推得最用力，聽起來合理。可是借用單號只是一個流水號，係數也有 −0.367，比價格還大。120 列資料裡，毫無關係的欄也會碰巧和答案有一點點關聯，模型就把它學進去了。光看係數，分不出哪些是真的有用，哪些是碰巧。' },
        { type: 'callout', tone: 'warning', title: '沒有標準化，係數不能比大小', text: '價格用「元」或「千元」當單位，係數會差 1,000 倍，模型的答案卻一模一樣。要比較係數，先確認每一欄已經放到同一個尺度。類別欄是 0 和 1，和標準化過的數字欄也只能粗略地比。' },
      ],
    },
    {
      id: 'ml24-shuffle', title: '把一欄打散，看分數掉多少',
      blocks: [
        { type: 'p', text: '決策樹沒有係數，但訓練時會記下每個問題讓節點變純多少，加起來就是它自己的特徵重要性（總和是 1，ML12 看過）。同一份資料訓練一棵最多四層的樹，它說借用單號的重要性是 0.235，排第三，比借用天數還高。一個流水號怎麼會重要？因為數字欄可以切的地方很多，總有一刀碰巧把訓練資料切得比較純。這個分數只看訓練資料，記下碰巧也會加分。' },
        { type: 'p', text: '排列重要性（permutation importance）換一個問法：「如果模型看不到這一欄，會差多少？」做法對任何模型都一樣：' },
        { type: 'list', ordered: true, items: [
          '先算模型在測試集的準確率。',
          '把其中一欄的值在各列之間隨機打散，其他欄不動。這一欄的值都還在，只是對不上原來的人。',
          '不重新訓練，直接再答一次，看準確率掉多少。',
          '換幾種打散的方式重複（這裡 10 次），取平均，也看看它晃動多大。',
        ] },
        { type: 'p', text: '在下面選「決策樹」，把三種數字放在一起看：' },
        { type: 'example', id: 'ml24-x-whole' },
        { type: 'table', head: ['決策樹', '樹自己的重要性', '打散訓練資料', '打散測試集'], rows: [
          ['過去逾期', '0.327', '0.145', '0.033'],
          ['住處', '0.306', '0.180', '0.108'],
          ['借用單號', '0.235', '0.109', '−0.030'],
          ['借用天數', '0.131', '0.060', '0.006'],
          ['工具價格', '0.000', '0.000', '0.000'],
        ] },
        { type: 'p', text: '在訓練資料上打散借用單號，準確率掉 0.109，看起來真的需要它。在測試集上打散，準確率反而高了 0.030。換句話說，這棵樹用單號背下了訓練資料，遇到新的借用，單號只會幫倒忙。樹在訓練資料的準確率是 0.858，測試集只有 0.675，差距就是這樣來的。所以排列重要性要在模型沒看過的資料上算。' },
        { type: 'p', text: '再選「邏輯迴歸」，住處是 0.139，過去逾期是 0.136。哪一個比較重要？把「打散的亂數種子」改成 2，名次就對調了。兩個數字後面的 ± 大約是 0.02 到 0.03，0.003 的差別沒有意義。可以說的是：這兩欄重要，價格和單號看不出用處。' },
        { type: 'callout', tone: 'note', title: '負的重要性', text: '打散之後分數變高，表示這一欄對新資料沒有幫助，通常當作 0 來讀。測試集只有 80 列，一列就是 0.0125，重要性 −0.030 差不多是平均兩三列的事。' },
      ],
    },
    {
      id: 'ml24-one', title: '這一筆為什麼？SHAP 值',
      blocks: [
        { type: 'p', text: '排列重要性回答不了老先生的問題，他要知道的是他那一筆。SHAP 值把一筆的答案拆成每個特徵的貢獻，加起來剛好等於答案。先用兩個特徵手算。假設模型在四種情況下說的逾期機率是：' },
        { type: 'table', head: ['知道哪些', '逾期的機率'], rows: [['都不知道（平均）', '0.40'], ['只知道過去逾期', '0.60'], ['只知道住處', '0.70'], ['兩個都知道', '0.80']] },
        { type: 'p', text: '過去逾期該分到多少？看先告訴模型哪一個。先說過去逾期，機率從 0.40 到 0.60，它帶來 0.20；先說住處，再說過去逾期，從 0.70 到 0.80，它只帶來 0.10。兩種順序一樣公平，就取平均：0.15。住處同樣算，是 (0.30 ＋ 0.20) ÷ 2 ＝ 0.25。0.40 ＋ 0.15 ＋ 0.25 ＝ 0.80，剛好回到答案。' },
        { type: 'p', text: '五個特徵也是一樣，把所有的順序都算過再平均。這個分法來自賽局理論的 Shapley 值，原本用來分配合作的獎金。「不知道」的意思是：那一欄換成訓練資料裡別人的值，120 個人都換一次，取平均。' },
        { type: 'p', text: '現在看真的一筆。在下面留在「邏輯迴歸」，選第 101 列：過去逾期 2 次、借 11 天、住山區。' },
        { type: 'example', id: 'ml24-x-one' },
        { type: 'table', head: ['第 101 列', '這一筆的值', '貢獻', '加到這裡'], rows: [
          ['平均', '', '', '0.392'], ['住處', '山區', '＋0.304', '0.696'], ['借用天數', '11', '＋0.130', '0.826'], ['過去逾期', '2', '−0.063', '0.763'], ['借用單號', '3634', '＋0.040', '0.803'], ['工具價格', '2194', '＋0.008', '0.811'],
        ] },
        { type: 'p', text: '模型說 0.811 會逾期，這個人卻準時還了。拆開來看，最大的一塊是「住在山區」，光這一項就加了 0.304。過去逾期 2 次比平均略低，反而把機率往下拉。同樣是 2 次、11 天，第 23 列住在港區，機率只有 0.208。' },
        { type: 'callout', tone: 'warning', title: '解釋的是模型，不是世界', text: '「住山區 ＋0.304」的意思是：模型看到山區，就把機率調高。它沒有說住山區會讓人逾期，更沒有說搬到港區就會準時還。山區的人逾期比較多，可能是因為公車班次少。SHAP 值、重要性、部分依賴圖，全部只描述模型怎麼用這些欄。' },
        { type: 'callout', tone: 'note', title: '特徵多的時候', text: '五個特徵有 32 種「知道哪些」的組合，頁面全部算完，所以是精確值。特徵每多一個，組合就加倍，二十個特徵超過一百萬種。實際工作常用 `shap` 套件，它對樹有很快的精確算法，對其他模型用抽樣估計，這時候貢獻也會有誤差。' },
      ],
    },
    {
      id: 'ml24-depend', title: '換一個值會怎樣？部分依賴圖',
      blocks: [
        { type: 'p', text: '知道過去逾期重要之後，下一個問題是：它怎麼影響答案？一次就跳很多，還是慢慢加？部分依賴圖（partial dependence plot）的做法是：把測試集 80 列的「過去逾期」全部改成 0，其他欄不動，算出平均機率；再全部改成 1、改成 2，一直到 5，把平均連成一條線。' },
        { type: 'table', head: ['過去逾期', '0', '1', '2', '3', '4', '5'], rows: [
          ['邏輯迴歸', '0.073', '0.157', '0.289', '0.466', '0.655', '0.815'],
          ['決策樹', '0.142', '0.142', '0.282', '0.579', '0.722', '0.722'],
        ] },
        { type: 'p', text: '兩個模型都學到「過去逾期越多，越可能再逾期」，畫出來的樣子卻不同。邏輯迴歸是一條平滑的 S 形，決策樹是一格一格的階梯：0 次和 1 次它分不出來，4 次和 5 次也一樣。' },
        { type: 'p', text: '回到上面的互動，按「換一個值會怎樣」，切換兩個模型，再把特徵換成借用單號。理想的模型在單號上應該是一條水平線，這兩個模型都是往下走的，又一次看到它們學了不該學的東西。圖上的細灰線是每一列自己的變化，有圓點的粗線是平均。灰線方向都相同時，平均可以代表大家；方向相反時，平均會把它們抵消，看起來像沒有影響。' },
        { type: 'callout', tone: 'warning', title: '可能問到不存在的人', text: '把每一列都改成同一個值，有時會湊出現實中沒有的組合，例如把一位三歲小孩的身高改成 180 公分。模型沒看過這種資料，答案沒有依據。兩個特徵關係很密切時，部分依賴圖和排列重要性都有這個問題。' },
      ],
    },
    {
      id: 'ml24-leak', title: '好得不像真的：找出洩漏的欄',
      blocks: [
        { type: 'p', text: '另一位志工的模型多用了一欄「催還電話」，測試集準確率 0.925，比我們的 0.787 高很多。先別急著換模型，看它靠什麼：' },
        { type: 'example', id: 'ml24-x-leak' },
        { type: 'p', text: '打散催還電話，準確率掉 0.323，其他特徵最多只掉 0.034。幾乎全靠這一欄。再問一句：這一欄的值，什麼時候才知道？志工是在工具逾期之後才打電話的。77 次逾期裡有 74 次打過，123 次準時裡只有 9 次。要借出工具的那一刻，這一欄還是空的。這就是 ML03 講過的資料洩漏，測試集也有同一欄，所以測試分數抓不到它，重要性才抓得到。' },
        { type: 'p', text: '0.925 這個數字用不上，真正能用的是 0.787。看到下面任何一種情況，就去問那一欄是怎麼來的、什麼時候填的：' },
        { type: 'list', items: [
          '一欄的重要性遠遠超過其他全部。',
          '分數比以前的做法、比同行都好很多，又說不出理由。',
          '編號、流水號、檔名、登錄時間這類欄出現在前幾名。',
        ] },
        { type: 'callout', tone: 'warning', title: '重要性低，不代表和答案無關', text: '在有催還電話的模型裡，打散住處只掉 0.015；拿掉催還電話，住處就變成 0.139。住處和逾期的關係沒有變，變的是模型有沒有別的欄可以靠。兩欄帶著相近的消息時，打散其中一欄，模型還有另一欄，兩欄看起來都不重要。要刪就一次刪一欄，重新訓練再看。' },
      ],
    },
    {
      id: 'ml24-fair', title: '沒有用年齡，就公平嗎？',
      blocks: [
        { type: 'p', text: '館長說：「我們沒有把年齡放進模型，所以不會歧視長輩。」這句話可以檢查。年齡層雖然不是特徵，資料裡有記錄，就能把測試集照年齡層分成兩組，比較模型在兩組犯的錯：' },
        { type: 'example', id: 'ml24-x-fair' },
        { type: 'table', head: ['模型', '年齡層', '列數', '實際逾期', '找出來（逾期的人裡）', '冤枉（準時的人裡）'], rows: [
          ['有「住處」', '未滿 65', '47', '14', '0.714', '4 ÷ 33 ＝ 0.121'],
          ['有「住處」', '65 以上', '33', '16', '0.813', '6 ÷ 17 ＝ 0.353'],
          ['沒有「住處」', '未滿 65', '47', '14', '0.643', '6 ÷ 33 ＝ 0.182'],
          ['沒有「住處」', '65 以上', '33', '16', '0.625', '4 ÷ 17 ＝ 0.235'],
        ] },
        { type: 'p', text: '準時還的長輩，有三成五被說會逾期，是另一組的將近三倍。模型沒看過年齡，但它看得到住處：山區的 76 次借用有 52 次是 65 歲以上，港區的 124 次只有 29 次。住處替年齡說了話，這種欄叫代理特徵（proxy）。只把敏感的欄刪掉，擋不住它。' },
        { type: 'p', text: '把住處也拿掉，兩組被冤枉的比例變成 0.182 和 0.235，接近多了，代價是準確率從 0.787 掉到 0.738，也少找出一些真的會逾期的人。要不要換，沒有公式可以回答，要看說錯的後果。如果「會逾期」只是多發一則提醒簡訊，冤枉一個人的代價很小；如果要加收押金，甚至不借，就不能讓一群人替住址付錢。' },
        { type: 'list', ordered: true, items: [
          '列出不該影響決定的特質，例如年齡、性別、族群，就算它不在特徵裡也要列。',
          '照這些特質分組，比較兩種錯，別只比準確率。',
          '差很多時，用重要性和 SHAP 值找是哪一欄在說話，想想它該不該用。',
          '改完再量一次，把兩組的數字和人數一起寫進報告，讓有權決定的人來選。',
        ] },
        { type: 'callout', tone: 'note', title: '17 個人，一個人就是 0.059', text: '準時還的長輩在測試集只有 17 人。6 人和 4 人被冤枉，換成比例差很多，其實只差 2 人。這份結果足夠讓人停下來查，還不夠下定論，要收集更多借用再量一次。反過來，人數少也不能當成「沒有問題」的理由。' },
        { type: 'p', text: '最後，回答老先生。好的解釋不用提到任何方法的名稱：「系統估計您這次有八成的機會逾期，主要因為您住在山區，其次是這次借的天數比較長。您過去的還件紀錄其實對您有利。住址不是您能改變的，我們正在檢討要不要用它；這次先照一般的押金辦理。」說出最主要的一兩個原因、哪些對他有利、可以怎麼申訴，比貼一張圖有用。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ml24-q-which', prompt: '銀行的客戶收到通知，說他的貸款沒有通過，他想知道原因。下面哪一種工具最能回答他？',
      options: ['整個模型的排列重要性', '測試集的準確率與 AUC', '他這一筆申請的 SHAP 值', '所有客戶的部分依賴圖'],
      answer: 2, explanation: '他問的是自己這一筆，要用局部解釋。排列重要性與部分依賴圖說的是整個模型平均起來怎麼用特徵，模型最看重的欄，不一定是他被拒絕的原因。準確率和 AUC 只說模型準不準，沒有說為什麼。',
    },
    {
      id: 'ml24-q-unit', prompt: '沒有標準化的邏輯迴歸裡，「年收入（元）」的係數是 0.00002，「子女數」的係數是 0.3。可以說子女數比年收入重要嗎？',
      options: ['不行，係數的大小和單位有關，收入改用「萬元」，係數就變成 0.2', '可以，0.3 比 0.00002 大很多', '可以，係數接近 0 的欄都能刪掉', '不行，邏輯迴歸的係數沒有任何意義'],
      answer: 0, explanation: '收入的值動輒幾十萬，每一元的係數當然很小；換成萬元，係數就乘上 10,000，答案卻沒有變。要比較，先標準化或改用排列重要性。係數本身有意義，正負號就說明往哪一邊推。',
    },
    {
      id: 'ml24-q-ticket', prompt: '一棵很深的決策樹，自己的特徵重要性把「訂單編號」排在第二名。在測試集打散訂單編號，準確率沒有變。最合理的解讀是？',
      options: ['排列重要性算錯了，兩種方法應該一致', '訂單編號很重要，只是測試集太簡單', '應該把樹長得更深，讓訂單編號發揮作用', '樹用訂單編號背下了訓練資料，對新資料沒有幫助'],
      answer: 3, explanation: '樹自己的重要性只看訓練時節點變純多少，值很多的欄容易碰巧切得好。測試集打散之後沒有差別，表示模型答新資料時不靠它。兩種方法問的問題不同，本來就可能不一致；樹再長深，只會背得更多。',
    },
    {
      id: 'ml24-q-shapley', prompt: '模型說的機率：什麼都不知道是 0.5，只知道甲是 0.7，只知道乙是 0.5，兩個都知道是 0.9。甲的 SHAP 值是多少？',
      options: ['0.2', '0.3', '0.4', '0.45'],
      answer: 1, explanation: '先說甲：0.5 到 0.7，帶來 0.2。先說乙再說甲：0.5 到 0.9，帶來 0.4。平均是 0.3。乙是 (0 ＋ 0.2) ÷ 2 ＝ 0.1，0.5 ＋ 0.3 ＋ 0.1 ＝ 0.9，加得回來。只選 0.2 或 0.4，是只看了一種順序。',
    },
    {
      id: 'ml24-q-cause', prompt: '預測學生會不會被當的模型裡，「去過家教中心」的 SHAP 值常常是正的（往「被當」推）。校長想因此關掉家教中心。問題出在哪裡？',
      options: ['SHAP 值應該改用排列重要性來算', '正的 SHAP 值表示可以降低被當的機會', 'SHAP 值說的是模型怎麼用這一欄，沒有說家教中心讓人被當；可能是成績有危險的學生才會去', '樣本太少，只要多收集資料，就能證明是家教中心造成的'],
      answer: 2, explanation: '模型只學到「去過的人比較常被當」。原因很可能是反過來的：快被當的學生才去求助。任何解釋模型的方法都不能證明因果，換成排列重要性也一樣；資料再多，這個關聯還是同一個關聯，要靠實驗或其他設計才能回答。',
    },
    {
      id: 'ml24-q-pdp', prompt: '某個特徵的部分依賴圖，平均是一條水平線。每一列自己的線卻有一半往上、一半往下。可以得到什麼結論？',
      options: ['模型用到這個特徵，但在不同的人身上方向相反，平均起來抵消了', '模型完全沒有用到這個特徵', '這個特徵是洩漏的欄', '圖畫錯了，平均應該和每一列同方向'],
      answer: 0, explanation: '只要有任何一列的線不是水平的，模型就用到了它。上下各半，平均剛好抵消，所以平均線看不出來，要連每一列的線一起看。這種情況通常是它和另一個特徵有交互作用，例如對新客戶是加分，對老客戶是扣分。',
    },
    {
      id: 'ml24-q-leak', prompt: '預測病人會不會住院的模型，測試集準確率 99%，排列重要性第一名是「病床號碼是否填寫」，其他特徵都接近 0。下一步該做什麼？',
      options: ['馬上使用，測試集已經證明它很準', '把其他特徵刪掉，模型比較簡單', '換一個隨機種子重新切分測試集', '查這一欄什麼時候填：住院之後才有床號，預測當下用不到，應該拿掉重新訓練'],
      answer: 3, explanation: '床號是住院之後才填的，等於把答案放進特徵。測試集也有同一欄，所以測試分數一樣漂亮，重新切分也不會改變。刪掉其他特徵，只會留下洩漏的那一欄。',
    },
    {
      id: 'ml24-q-proxy', prompt: '公司把「性別」從篩選履歷的模型裡刪除，宣布模型不會有性別偏誤。下面哪一個做法最能檢查這句話？',
      options: ['確認特徵清單裡真的沒有性別', '把測試集照性別分組，比較合格的人被刷掉的比例', '看整體準確率有沒有超過九成', '看性別的排列重要性是不是 0'],
      answer: 1, explanation: '其他欄可能替性別說話，例如讀過的學校、社團或請假紀錄，所以清單裡沒有性別，不能保證什麼。要直接比較兩組犯的錯。性別不在模型裡，打散它當然沒有影響，重要性是 0 也證明不了公平。整體準確率很高，錯誤仍然可能集中在某一組。',
    },
  ],
  ml: {
    datasets: [
      {
        id: 'ml24-loan', title: '200 次工具借用', note: '每一列是工具圖書館的一次借用，以及最後有沒有準時還；',
        columns: [
          { id: 'past', label: '過去逾期', type: 'number', unit: '次' },
          { id: 'days', label: '借用天數', type: 'number', unit: '天' },
          { id: 'price', label: '工具價格', type: 'number', unit: '元' },
          { id: 'ticket', label: '借用單號', type: 'number' },
          { id: 'area', label: '住處', type: 'category', values: ['港區', '山區'] },
          { id: 'elder', label: '年齡層', type: 'category', values: ['未滿 65', '65 以上'] },
          { id: 'late', label: '歸還', type: 'category', values: ['準時', '逾期'] },
          { id: 'call', label: '催還電話', type: 'category', values: ['沒打', '打過'] },
        ],
        recipe: { seed: 71, count: 200, columns: {
          past: { kind: 'uniform', min: 0, max: 5 }, days: { kind: 'uniform', min: 1, max: 14 }, price: { kind: 'normal', mean: 1800, sd: 700, min: 200 }, ticket: { kind: 'uniform', min: 1000, max: 9999 },
          area: { kind: 'pick', weights: { 港區: 60, 山區: 40 } },
          elder: { kind: 'threshold', at: 0, above: '65 以上', below: '未滿 65', intercept: -0.85, terms: { area: { 港區: 0, 山區: 1.5 } }, noise: 1 },
          late: { kind: 'threshold', at: 0, above: '逾期', below: '準時', intercept: -3.1, terms: { past: 0.5, days: 0.13, area: { 港區: 0, 山區: 1.1 } }, noise: 0.8 },
          call: { kind: 'threshold', at: 0, above: '打過', below: '沒打', intercept: -1.6, terms: { late: { 準時: 0, 逾期: 3.4 } }, noise: 1 },
        } },
      },
    ],
    explorers: [
      {
        type: 'explain', id: 'ml24-x-whole', title: '哪些特徵重要？', dataset: 'ml24-loan', views: ['global', 'table'], seed: 1,
        description: '換模型，比較它自己說的重要性，和打散訓練資料、打散測試集各掉多少準確率。', models: [{ label: '邏輯迴歸', pipe: line }, { label: '決策樹', pipe: tree }],
      },
      {
        type: 'explain', id: 'ml24-x-one', title: '一筆借用，一個特徵', dataset: 'ml24-loan', views: ['one', 'depend'], seed: 1,
        description: '選一列測試資料，看每個特徵把機率推高或拉低多少；再換到另一個檢視，看一個特徵換成別的值會怎樣。', models: [{ label: '邏輯迴歸', pipe: line }, { label: '決策樹', pipe: tree }],
      },
      {
        type: 'explain', id: 'ml24-x-leak', title: '九成以上的模型，靠什麼？', dataset: 'ml24-loan', views: ['global', 'table'], seed: 1,
        description: '同樣是邏輯迴歸，一個多用了「催還電話」。比較兩個模型的準確率，和每個特徵的重要性。', models: [{ label: '有「催還電話」', pipe: leak }, { label: '沒有「催還電話」', pipe: line }],
      },
      {
        type: 'explain', id: 'ml24-x-fair', title: '兩個年齡層，犯的錯一樣嗎？', dataset: 'ml24-loan', views: ['groups', 'global'], seed: 1,
        description: '兩個模型都沒有用年齡。把測試集照年齡層分組，比較誰比較常被冤枉。', models: [{ label: '有「住處」', pipe: line }, { label: '沒有「住處」', pipe: blind }], groups: 'elder',
      },
    ],
    exercises: [
      {
        id: 'ml24-m-tree', kind: 'table', title: '練習一：樹說的，和測試集說的',
        statement: '用「哪些特徵重要？」，選「決策樹」，亂數種子維持 1。讀出「借用單號」的三個數字，再讀「住處」打散測試集的數字。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'own', label: '借用單號：樹自己的重要性', query: { of: 'explain-tree', dataset: 'ml24-loan', pipe: tree, feature: 'ticket' }, answer: 0.235, tolerance: 0.002 },
          { id: 'train', label: '借用單號：打散訓練資料', query: { of: 'explain-loss', dataset: 'ml24-loan', pipe: tree, feature: 'ticket', part: 'train', seed: 1, metric: 'accuracy' }, answer: 0.109, tolerance: 0.002 },
          { id: 'test', label: '借用單號：打散測試集', query: { of: 'explain-loss', dataset: 'ml24-loan', pipe: tree, feature: 'ticket', part: 'test', seed: 1, metric: 'accuracy' }, answer: -0.03, tolerance: 0.002 },
          { id: 'area', label: '住處：打散測試集', query: { of: 'explain-loss', dataset: 'ml24-loan', pipe: tree, feature: 'area', part: 'test', seed: 1, metric: 'accuracy' }, answer: 0.108, tolerance: 0.002 },
        ],
        hints: ['四個數字都在同一張表，± 後面是標準差，不用填。', '負數要連負號一起填。'],
        explanation: '前兩個數字都從訓練資料來，會說單號重要。測試集說打散它也不會變差。住處在測試集仍然掉 0.108，才是樹真正學到、新資料也用得上的東西。',
        mistakes: [
          { answer: { own: '0.235', train: '0.109', test: '0.03', area: '0.108' }, why: '少了負號：打散之後準確率變高，不是變低。' },
          { answer: { own: '0.235', train: '-0.03', test: '0.109', area: '0.108' }, why: '訓練資料和測試集填反了。' },
        ],
      },
      {
        id: 'ml24-m-one', kind: 'table', title: '練習二：拆開第 160 列',
        statement: '用「一筆借用，一個特徵」，選「邏輯迴歸」和第 160 列：一位住港區的長輩，過去逾期 5 次，這次借 13 天，最後準時還了。讀出平均、兩個貢獻和這一筆的機率。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'base', label: '訓練資料的平均機率', query: { of: 'explain-part', dataset: 'ml24-loan', pipe: line, row: 160, what: 'base' }, answer: 0.392, tolerance: 0.002 },
          { id: 'past', label: '過去逾期的貢獻', query: { of: 'explain-part', dataset: 'ml24-loan', pipe: line, row: 160, what: { feature: 'past' } }, answer: 0.42, tolerance: 0.002 },
          { id: 'area', label: '住處的貢獻', query: { of: 'explain-part', dataset: 'ml24-loan', pipe: line, row: 160, what: { feature: 'area' } }, answer: -0.104, tolerance: 0.002 },
          { id: 'answer', label: '這一筆的機率', query: { of: 'explain-part', dataset: 'ml24-loan', pipe: line, row: 160, what: 'answer' }, answer: 0.887, tolerance: 0.002 },
        ],
        hints: ['平均和這一筆的機率寫在圖上面那一行。', '貢獻有正有負；往左的長條是負的。'],
        explanation: '從 0.392 出發，過去逾期加 0.420、借用天數加 0.186，住港區減 0.104，最後是 0.887。這一筆和第 101 列一樣是模型說錯，原因卻完全不同：他自己的紀錄才是主因，住處反而對他有利。',
        mistakes: [
          { answer: { base: '0.392', past: '0.42', area: '0.104', answer: '0.887' }, why: '住處的貢獻是負的：住港區把機率往下拉。' },
          { answer: { base: '0.887', past: '0.42', area: '-0.104', answer: '0.392' }, why: '平均和這一筆的機率填反了。' },
        ],
      },
      {
        id: 'ml24-m-depend', kind: 'table', title: '練習三：平滑和階梯',
        statement: '用同一個瀏覽器互動，按「換一個值會怎樣」，特徵選「過去逾期」。讀出兩個模型在 4 次和 5 次的平均機率。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'line4', label: '邏輯迴歸：4 次', query: { of: 'explain-mean', dataset: 'ml24-loan', pipe: line, feature: 'past', value: 4 }, answer: 0.655, tolerance: 0.002 },
          { id: 'line5', label: '邏輯迴歸：5 次', query: { of: 'explain-mean', dataset: 'ml24-loan', pipe: line, feature: 'past', value: 5 }, answer: 0.815, tolerance: 0.002 },
          { id: 'tree4', label: '決策樹：4 次', query: { of: 'explain-mean', dataset: 'ml24-loan', pipe: tree, feature: 'past', value: 4 }, answer: 0.722, tolerance: 0.002 },
          { id: 'tree5', label: '決策樹：5 次', query: { of: 'explain-mean', dataset: 'ml24-loan', pipe: tree, feature: 'past', value: 5 }, answer: 0.722, tolerance: 0.002 },
        ],
        hints: ['圖下面的表格有每個值的「平均機率」。', '換模型的時候，特徵的選擇會留著。'],
        explanation: '邏輯迴歸從 4 次到 5 次再加 0.160。決策樹沒有任何一個問題把 4 次和 5 次分開，所以兩個值一模一樣。模型的形狀，決定了它能說出什麼樣的關係。',
        mistakes: [
          { answer: { line4: '0.722', line5: '0.722', tree4: '0.655', tree5: '0.815' }, why: '兩個模型填反了：一模一樣的是決策樹。' },
          { answer: { line4: '0.466', line5: '0.655', tree4: '0.579', tree5: '0.722' }, why: '看到前一列去了，這是 3 次和 4 次。' },
        ],
      },
      {
        id: 'ml24-m-leak', kind: 'table', title: '練習四：少了那一欄',
        statement: '用「九成以上的模型，靠什麼？」，亂數種子維持 1。讀出兩個模型在測試集的準確率，和「住處」打散測試集各掉多少。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'with', label: '有「催還電話」：準確率', query: { of: 'pipe-test', dataset: 'ml24-loan', pipeline: { pipe: leak, k: 5, seed: 1 } }, answer: 0.925, tolerance: 0.002 },
          { id: 'without', label: '沒有「催還電話」：準確率', query: { of: 'pipe-test', dataset: 'ml24-loan', pipeline: { pipe: line, k: 5, seed: 1 } }, answer: 0.7875, tolerance: 0.002 },
          { id: 'area1', label: '有「催還電話」：住處', query: { of: 'explain-loss', dataset: 'ml24-loan', pipe: leak, feature: 'area', part: 'test', seed: 1, metric: 'accuracy' }, answer: 0.015, tolerance: 0.002 },
          { id: 'area2', label: '沒有「催還電話」：住處', query: { of: 'explain-loss', dataset: 'ml24-loan', pipe: line, feature: 'area', part: 'test', seed: 1, metric: 'accuracy' }, answer: 0.139, tolerance: 0.002 },
        ],
        hints: ['準確率在圖上面那一行，用測試集的那一個。', '兩個模型要分別選一次。'],
        explanation: '拿掉催還電話，準確率從 0.925 降到 0.787，這才是借出當下做得到的分數。住處的重要性同時從 0.015 升到 0.139：少了洩漏的欄，模型才開始用其他的特徵。',
        mistakes: [
          { answer: { with: '0.975', without: '0.817', area1: '0.015', area2: '0.139' }, why: '這是訓練資料的準確率，要看測試集。' },
          { answer: { with: '0.925', without: '0.7875', area1: '0.139', area2: '0.015' }, why: '住處的兩個數字填反了：有催還電話可以靠的時候，住處看起來不重要。' },
        ],
      },
      {
        id: 'ml24-m-fair', kind: 'table', title: '練習五：誰被冤枉',
        statement: '用「兩個年齡層，犯的錯一樣嗎？」，讀出兩個模型裡，兩個年齡層「冤枉」那一欄的比例，也就是實際準時的人裡，被說會逾期的有多少。（誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'young1', label: '有「住處」：未滿 65', query: { of: 'explain-group', dataset: 'ml24-loan', pipe: line, column: 'elder', group: '未滿 65', what: 'wronged' }, answer: 0.121, tolerance: 0.002 },
          { id: 'old1', label: '有「住處」：65 以上', query: { of: 'explain-group', dataset: 'ml24-loan', pipe: line, column: 'elder', group: '65 以上', what: 'wronged' }, answer: 0.353, tolerance: 0.002 },
          { id: 'young2', label: '沒有「住處」：未滿 65', query: { of: 'explain-group', dataset: 'ml24-loan', pipe: blind, column: 'elder', group: '未滿 65', what: 'wronged' }, answer: 0.182, tolerance: 0.002 },
          { id: 'old2', label: '沒有「住處」：65 以上', query: { of: 'explain-group', dataset: 'ml24-loan', pipe: blind, column: 'elder', group: '65 以上', what: 'wronged' }, answer: 0.235, tolerance: 0.002 },
        ],
        hints: ['看最右邊那一欄。', '分母是實際準時的人，不是全部的人。'],
        explanation: '有住處時差 0.232，沒有住處時差 0.053。年齡從頭到尾都沒有進過模型，差距卻因為住處而變大。拿掉住處，未滿 65 的人被冤枉得比以前多，65 以上的人比以前少：改善一組，常常會動到另一組。',
        mistakes: [
          { answer: { young1: '0.298', old1: '0.576', young2: '0.319', old2: '0.424' }, why: '這是全部的人裡被說「逾期」的比例，包含真的逾期的人。' },
          { answer: { young1: '0.353', old1: '0.121', young2: '0.235', old2: '0.182' }, why: '兩個年齡層填反了。' },
        ],
      },
      {
        id: 'ml24-m-say', kind: 'classify', title: '練習六：這句話說得對嗎？',
        statement: '下面六句話都來自這一課的模型。哪些有根據，哪些說過頭了？',
        categories: ['有根據', '說過頭了'],
        items: [
          { id: 'ml24-s-use', text: '邏輯迴歸回答新的借用時，很依賴住處和過去逾期的次數。', answer: 0, why: '測試集打散這兩欄，準確率各掉 0.139 和 0.136，其他欄都小得多。' },
          { id: 'ml24-s-move', text: '第 101 列的借用人只要搬到港區，準時還的機會就會大增。', answer: 1, why: '搬家會改變模型的答案，不代表會改變他還工具的習慣；解釋說的是模型。' },
          { id: 'ml24-s-rank', text: '打散測試集，住處掉 0.139，過去逾期掉 0.136，所以住處比過去逾期重要。', answer: 1, why: '差 0.003，標準差有 0.02 以上，換一個亂數種子名次就會對調。' },
          { id: 'ml24-s-step', text: '這棵決策樹把過去逾期 4 次和 5 次的人當成一樣。', answer: 0, why: '部分依賴圖上每一列的答案在 4 次和 5 次都相同，樹沒有問過能分開它們的問題。' },
          { id: 'ml24-s-age', text: '模型的特徵裡沒有年齡，所以對兩個年齡層一樣公平。', answer: 1, why: '住處替年齡說了話：準時的長輩被冤枉的比例是 0.353，另一組是 0.121。' },
          { id: 'ml24-s-call', text: '催還電話的重要性很高，所以借出工具時應該用它來預測。', answer: 1, why: '電話是逾期之後才打的，借出的時候還沒有這個值。' },
        ],
        hints: ['先分清楚：這句話說的是「模型怎麼答」，還是「世界怎麼運作」？', '比大小之前，看一下標準差和人數。'],
        explanation: '有根據的兩句都只描述模型的行為，而且在測試集上看得到。說過頭的四句，分別把模型當成因果、把碰巧的差別當真、以為刪掉敏感的欄就公平，以及忘了問那一欄什麼時候才知道。',
        mistakes: [
          { answer: { 'ml24-s-use': '0', 'ml24-s-move': '0', 'ml24-s-rank': '0', 'ml24-s-step': '0', 'ml24-s-age': '1', 'ml24-s-call': '1' }, why: '搬家那一句把模型當成因果；0.139 和 0.136 的差別比標準差小得多。' },
          { answer: { 'ml24-s-use': '0', 'ml24-s-move': '1', 'ml24-s-rank': '1', 'ml24-s-step': '1', 'ml24-s-age': '0', 'ml24-s-call': '1' }, why: '決策樹那一句看得到證據；沒有用年齡，不保證結果公平。' },
        ],
      },
    ],
  },
};
