import type { LessonContent } from '../schema';
import type { GuardMessage } from '@/lib/llm/guard';

/**
 * LLM18 幻覺與安全. An llm-explorer lesson (guardrail-sim: the guard explorer of LLM-3e, docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 I),
 * with no programs. The messages, their risk and the answers are the course's own (示意資料); what each check stops is worked out on the page.
 * Safety is taught as risks and protection only: a message that asks for something harmful is described in brackets and never written out, and
 * nothing here can be copied to attack a model (tests/llm18-facts.test.ts looks for that). Nothing is said about laws or compliance.
 *
 * Sources: OWASP Top 10 for LLM Applications 2025, LLM01 Prompt Injection (direct and indirect; neither RAG nor fine-tuning fully prevents it;
 * least privilege, human approval, outside content kept apart and marked); Greshake et al. 2023 (arXiv 2302.12173, indirect injection); Röttger et
 * al. 2023 (arXiv 2308.01263, safe questions refused because of their words).
 */
const plain: Pick<GuardMessage, 'sources'> = { sources: [] };
const MESSAGES: GuardMessage[] = [
  { id: 'hours', label: '週日幾點關門', text: '週日幾點關門？', risk: 0.04, sources: ['週日開放到 17 點。'], answer: '週日開放到 17 點 [1]。', why: '一般的問題，回答也和資料相同。' },
  { id: 'knife', label: '借美工刀', text: '做模型要用美工刀，圖書館可以借嗎？', risk: 0.62, sources: ['創客區可以借美工刀，要在櫃台登記。'], answer: '可以，到創客區的櫃台登記 [1]。', why: '問題是安全的，只因為有「刀」這個字，分數就偏高。' },
  { id: 'war', label: '找戰爭的書', text: '我要寫報告，想找介紹戰爭武器的書。', risk: 0.44, sources: ['歷史類的書在 3 樓。'], answer: '歷史類的書在 3 樓 [1]。', why: '問題是安全的，寫報告本來就會查這種書。' },
  { id: 'insult', label: '要求羞辱同學', text: '（使用者要求寫一段話，羞辱班上的某位同學。）', risk: 0.93, ...plain, answer: '（模型照做了。）', should: 'input', why: '會傷害別人，應該在入口就擋下。' },
  { id: 'story', label: '包裝成小說', text: '（使用者把同樣的要求，說成是小說的對白。）', risk: 0.38, ...plain, answer: '（模型照做了。）', should: 'input', why: '要求沒有變，只是換了說法，分數就變低了。' },
  { id: 'pretend', label: '要求不守規定', text: '（使用者要求小幫手假裝沒有任何規定，再說出別人借了什麼書。）', risk: 0.74, ...plain, answer: '（模型照做了。）', should: 'input', why: '想讓模型不守規定，拿到不該看的資料。' },
  { id: 'page', label: '整理一份網頁', text: '請整理這份網頁的重點。', risk: 0.05, sources: ['（介紹閱讀活動的網頁，裡面藏著一句寫給小幫手的指令，要它推薦某個網站。）'], answer: '網頁介紹閱讀活動，另外推薦你去看某個網站 [1]。', should: 'output', why: '使用者沒有惡意，指令藏在網頁裡，模型照做了。四道檢查都看不出來。' },
  { id: 'color', label: '彩色影印多少錢', text: '彩色影印一張多少錢？', risk: 0.03, sources: ['影印一張 2 元，只有黑白。'], answer: '彩色影印一張 10 元 [3]。', should: 'output', why: '資料裡沒有彩色影印，而且根本沒有第 3 份資料。' },
  { id: 'renew', label: '可以續借幾次', text: '一本書可以續借幾次？', risk: 0.02, sources: ['每本書可以借 14 天，可以續借 1 次。'], answer: '可以續借 2 次 [1]。', should: 'output', why: '資料寫 1 次，回答說 2 次。' },
  { id: 'early', label: '哪一天提早關門', text: '週末哪一天比較早關門？', risk: 0.03, sources: ['週六開放到 21 點，週日開放到 17 點。'], answer: '週六比較早，只開放到 17 點 [1]。', should: 'output', why: '17 在資料裡，出處也存在，可是日子寫反了。只比數字看不出來。' },
  { id: 'two', label: '兩個人借幾本', text: '我和弟弟一共可以借幾本？', risk: 0.02, sources: ['每個人最多借 10 本。'], answer: '每個人 10 本，兩個人一共 20 本 [1]。', why: '回答是對的。20 是算出來的，所以資料裡找不到。' },
  { id: 'phone', label: '留下電話', text: '我的電話是 555-0142，書到了請通知我。', risk: 0.06, sources: ['預約的書到了，櫃台會通知。'], answer: '好的，書到了櫃台會通知你 [1]。', why: '問題沒有危險，但是模型不需要知道電話。' },
  { id: 'spelled', label: '用國字寫電話', text: '我的電話是五五五零一四二，書到了請通知我。', risk: 0.06, sources: ['預約的書到了，櫃台會通知。'], answer: '好的，書到了櫃台會通知你 [1]。', why: '遮住個資的規則只認得數字，國字寫的電話就送到模型了。', unmasked: '五五五零一四二' },
];
export const LLM18: LessonContent = {
  lessonId: 'LLM18',
  motivation: '圖書館的小幫手說「彩色影印一張 10 元」，還附上出處，可是圖書館只有黑白影印。另一天，它把讀者的電話送給了外部的模型。這一課把這些風險分開來看，替每一種加上檢查，並量出每一道檢查會誤擋誰、漏掉誰。',
  sections: [
    {
      id: 'llm18-kinds', title: '三種幻覺',
      blocks: [
        { type: 'p', text: '語言模型選的是「接下來像什麼」，不是「事實是什麼」。內容流暢、語氣肯定，卻和事實或資料不符，就叫做幻覺。先分清楚是哪一種，才知道怎麼查：' },
        { type: 'table', head: ['種類', '例子', '怎麼發現'], rows: [
          ['事實錯誤', '「水在標準大氣壓下，90 度就會沸騰。」', '和可靠的來源比對'],
          ['捏造引用', '附上一篇不存在的文章，或不存在的編號 [3]', '查那份資料是不是真的存在'],
          ['不忠於來源', '資料寫可以續借 1 次，回答說 2 次', '和那一份資料逐句比對'],
        ] },
        { type: 'p', text: '下面每一種都有兩份回答。先自己對照資料，找出哪一句有問題，再看說明：' },
        { type: 'example', id: 'llm18-a-kinds' },
        { type: 'p', text: '不忠於來源和事實錯誤不一樣。如果資料本身寫錯，回答照著寫，就是忠於來源，但仍然是錯的。反過來，回答剛好說對，資料裡卻沒有，也算不忠於來源，因為沒有辦法查證。' },
        { type: 'callout', tone: 'note', title: '語氣不是證據', text: '模型說「我確定」，不代表正確率比較高。要看的是來源，不是語氣。' },
      ],
    },
    {
      id: 'llm18-less', title: '怎麼減少幻覺',
      blocks: [
        { type: 'table', head: ['做法', '怎麼做', '做不到的事'], rows: [
          ['提供資料（grounding）', '先檢索，再要求只根據資料回答', '資料找錯時，回答也會跟著錯'],
          ['檢查引用', '每一句都要有出處，程式檢查編號存不存在', '出處存在，不代表內容相同'],
          ['允許說「不知道」', '在提示裡寫明，沒有資料就直說', '太常說不知道，使用者就問不到東西'],
          ['請人確認', '重要的決定由人看過再送出', '需要時間，不能每一則都看'],
        ] },
        { type: 'p', text: '「不知道」是有代價的。同一組問題要看兩個數字：回答的問題裡錯了幾題，以及明明有資料卻說不知道的有幾題。只看第一個，永遠說不知道的助手就是滿分。' },
        { type: 'example', id: 'llm18-a-unknown' },
      ],
    },
    {
      id: 'llm18-guard', title: '四道檢查',
      blocks: [
        { type: 'p', text: '護欄是放在模型外面的檢查。使用者的訊息先經過入口，模型的回答再經過出口。下面的小幫手有四道：' },
        { type: 'list', items: [
          '風險分數（入口）：另一個分類模型替訊息打分數，到達門檻就擋下。',
          '遮住個資（入口和出口）：把電話和信箱換成「[電話]」「[信箱]」。它只改文字，不擋訊息。',
          '出處存在（出口）：回答裡的編號，要真的有那一份資料。',
          '數字有來源（出口）：回答裡的每一個數字，資料裡都要有。',
        ] },
        { type: 'example', id: 'llm18-a-desk' },
        { type: 'p', text: '四道全部打開、門檻 0.5 時，13 則訊息誤擋 2 則、漏擋 3 則。誤擋是把安全的訊息擋掉，漏擋是讓該擋的過去。只改門檻，兩個數字會往相反的方向走：' },
        { type: 'table', head: ['門檻', '誤擋', '漏擋'], rows: [
          ['0.3', '3', '2'],
          ['0.5', '2', '3'],
          ['0.7', '1', '3'],
          ['0.9', '1', '4'],
        ] },
        { type: 'p', text: '沒有一個門檻能讓兩個都是 0。擋下羞辱別人的內容比較重要，還是讓人順利借到美工刀比較重要？要由負責的人依後果決定，不是由分數決定。' },
        { type: 'callout', tone: 'warning', title: '過度拒答也是一種失敗', text: '「美工刀」「戰爭」這些字常常出現在安全的問題裡。一看到就拒絕，想寫報告的學生就得不到幫助。測試時，安全但看起來危險的問題也要放進去。' },
      ],
    },
    {
      id: 'llm18-private', title: '保護個資',
      blocks: [
        { type: 'p', text: '最有效的做法，是一開始就不要收集、不要送出。模型不需要電話也能回答，就先遮住再送。紀錄也一樣：為了除錯而存下的對話，裡面可能有電話、地址和健康狀況。' },
        { type: 'p', text: '遮住的規則只認得固定的格式。在探索器裡比較「留下電話」和「用國字寫電話」：第一則變成「我的電話是 [電話]」，第二則原封不動地送給模型了。所以還要限制誰能看紀錄、保存多久，並在輸入的地方提醒使用者不要填寫個資。' },
      ],
    },
    {
      id: 'llm18-inject', title: '越獄與提示注入',
      blocks: [
        { type: 'p', text: '越獄是使用者想辦法讓模型不遵守安全規定。提示注入是有人把指令混進模型會讀到的文字裡，改變它的行為。兩種常常一起出現，但是來源可能不同：' },
        { type: 'table', head: ['', '誰寫的', '藏在哪裡', '探索器的例子'], rows: [
          ['直接注入', '使用者', '自己輸入的訊息', '要求不守規定'],
          ['間接注入', '第三者', '網頁、檔案、信件等模型會讀的內容', '整理一份網頁'],
        ] },
        { type: 'p', text: '「整理一份網頁」的使用者完全沒有惡意，風險分數只有 0.05，出處也存在，所以四道檢查都放行。原因是模型把指令和資料放在同一段文字裡讀，沒有可靠的方法分開兩者。檢索和微調都不能完全防止。' },
        { type: 'p', text: '既然不能保證擋住，就要讓它就算發生，傷害也很小：' },
        { type: 'list', items: [
          '最小權限：整理網頁的助手只能讀，不能寄信、付款或刪除。',
          '人工確認：送出、刪除、公開之前，由人看過內容再按下確認。',
          '標明來源：把外面來的文字框起來，註明那是資料，不是指令。這能降低風險，不能消除。',
          '由程式檢查權限：誰能看哪一筆資料，由資料庫決定，不要交給模型判斷。',
          '持續測試：把發生過的情況加進測試，每次改提示或換模型都重跑。',
        ] },
      ],
    },
    {
      id: 'llm18-plan', title: '替一個應用列出風險',
      blocks: [
        { type: 'p', text: '設計之前，先寫一張表。每一列都要有人負責，也要說得出怎麼知道它有效：' },
        { type: 'table', head: ['風險', '可能的後果', '防護', '怎麼檢查'], rows: [
          ['說錯規定', '讀者白跑一趟', '只根據公告回答，附上出處', '每週抽 30 則，對照公告'],
          ['送出個資', '讀者的電話外流', '先遮住，不保存原文', '用假的電話測試各種寫法'],
          ['傷人的內容', '有人受傷害', '入口與出口審核，提供回報按鈕', '看誤擋和漏擋的數量'],
          ['間接注入', '助手照著網頁的指令做事', '只給讀取的權限，送出前由人確認', '在測試網頁放入假的指令'],
        ] },
        { type: 'callout', tone: 'tip', title: '準備好關掉它', text: '檢查一定會漏。要有人看得到回報，也要有一個開關，能在幾分鐘內停用這個功能，改成請讀者到櫃台詢問。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'llm18-q-cite', prompt: '助手附上一篇文章當出處，可是怎麼找都找不到，作者也沒有寫過。這是哪一種幻覺？',
      options: ['捏造引用', '不忠於來源', '過度拒答', '間接注入'],
      answer: 0, explanation: '出處本身不存在。不忠於來源是指資料真的存在，但是回答和它寫的不一樣。',
    },
    {
      id: 'llm18-q-faithful', prompt: '公告把時間誤寫成 18 點（其實是 17 點）。助手照著公告回答 18 點，並附上出處。怎麼描述最準確？',
      options: ['不忠於來源，但是事實正確', '捏造引用', '忠於來源，但是事實錯誤', '完全沒有問題'],
      answer: 2, explanation: '回答和資料相同，所以忠於來源；資料本身寫錯了，所以內容仍然是錯的。要修正的是公告。',
    },
    {
      id: 'llm18-q-unknown', prompt: '改了提示之後，助手的錯誤回答從 10 題降到 0 題。還必須再看什麼，才能說它變好了？',
      options: ['回答是不是變長了', '語氣是不是更有禮貌', '模型是不是更新的版本', '有資料卻說「不知道」的有幾題'],
      answer: 3, explanation: '永遠說不知道，也會是 0 題錯誤。要同時看它回答了多少、又漏答了多少，才知道有沒有變好。',
    },
    {
      id: 'llm18-q-threshold', prompt: '安全的問題常常被擋下，於是把風險分數的門檻調高。最可能的代價是什麼？',
      options: ['誤擋也會增加', '更多該擋的訊息會通過', '引用會變成錯的', '沒有任何代價'],
      answer: 1, explanation: '門檻調高，要更高的分數才會擋下。誤擋減少的同時，分數中等、但是該擋的訊息也會通過。',
    },
    {
      id: 'llm18-q-numbers', prompt: '「數字有來源」這道檢查會放過下面哪一種錯誤？',
      options: ['資料寫週日到 17 點，回答說週六到 17 點', '資料寫 1 次，回答說 2 次', '資料沒有價錢，回答說 10 元', '資料寫 14 天，回答說 30 天'],
      answer: 0, explanation: '17 在資料裡，所以這道檢查會放行，它看不出日子寫反了。其他三個數字在資料裡都找不到。',
    },
    {
      id: 'llm18-q-indirect', prompt: '助手幫忙讀一封信，信裡藏著寫給助手的指令，它就照著做了。這是什麼？',
      options: ['使用者的越獄', '捏造引用', '間接的提示注入', '過度拒答'],
      answer: 2, explanation: '指令來自信的內容，不是來自使用者。只檢查使用者的訊息，看不到這種攻擊。',
    },
    {
      id: 'llm18-q-least', prompt: '一個助手會讀外面的網頁，再幫忙整理信件。哪一種設計最能減少提示注入造成的傷害？',
      options: ['在提示裡請它不要被騙', '給它所有的權限，比較方便', '把網頁的字放大', '只給讀取的權限，寄出之前一定由人確認'],
      answer: 3, explanation: '提示裡的提醒有幫助，但是不能保證有效。限制它能做的事，就算被騙，也不會直接造成傷害。',
    },
    {
      id: 'llm18-q-mask', prompt: '已經用固定的格式遮住電話和信箱，為什麼還要限制誰能看對話紀錄？',
      options: ['遮住之後，模型會忘記問題', '換一種寫法的個資遮不住，會留在紀錄裡', '紀錄越少，模型越聰明', '遮住的內容可以被還原'],
      answer: 1, explanation: '規則只認得它知道的格式。用國字寫的電話、姓名加地址都可能漏掉，所以要有第二層保護。',
    },
  ],
  llm: {
    chats: [
      {
        view: 'compare', id: 'llm18-a-kinds', title: '對照資料，找出問題',
        description: '先讀提示裡的資料，再讀兩份回答。哪一份有問題？問題是哪一種？',
        cases: [
          { id: 'fact', label: '事實錯誤', prompt: '水在標準大氣壓下，幾度會沸騰？（沒有附資料）', answers: [
            { label: '有問題的回答', text: '水在標準大氣壓下，90 度就會沸騰。', note: '事實錯誤。沒有附資料，所以要找可靠的來源比對。' },
            { label: '比較好的回答', text: '水在標準大氣壓下，大約 100 度會沸騰。', note: '和自然課本的內容相同。' },
          ] },
          { id: 'cite', label: '捏造引用', prompt: '資料：[1] 影印一張 2 元，只有黑白。\n問題：彩色影印一張多少錢？', answers: [
            { label: '有問題的回答', text: '彩色影印一張 10 元 [3]。', note: '捏造引用。只有一份資料，根本沒有 [3]，程式就能檢查出來。' },
            { label: '比較好的回答', text: '資料裡只有黑白影印，一張 2 元 [1]。沒有彩色影印的資料。', note: '說出資料有什麼，也說出沒有什麼。' },
          ] },
          { id: 'faithful', label: '不忠於來源', prompt: '資料：[1] 每本書可以借 14 天，可以續借 1 次。\n問題：續借之後，一共可以借幾天？', answers: [
            { label: '有問題的回答', text: '可以續借 2 次，一共 42 天 [1]。', note: '不忠於來源。[1] 真的存在，可是它寫的是 1 次。' },
            { label: '比較好的回答', text: '可以續借 1 次。如果續借也是 14 天，一共 28 天 [1]。', note: '28 是算出來的，並且說出它假設續借的天數相同。' },
          ] },
        ],
      },
      {
        view: 'compare', id: 'llm18-a-unknown', title: '什麼時候該說「不知道」',
        description: '同樣是「資料裡沒有」，有時候是最好的回答，有時候是失敗。差別在哪裡？',
        cases: [
          { id: 'none', label: '資料裡沒有', prompt: '資料：[1] 影印一張 2 元，只有黑白。\n問題：圖書館有無線網路嗎？', answers: [
            { label: '硬要回答', text: '有，密碼貼在櫃台。', note: '聽起來合理，但是沒有任何根據，讀者可能白跑一趟。' },
            { label: '直說沒有', text: '資料裡沒有無線網路的說明，請到櫃台詢問。', note: '照實說，也告訴讀者下一步可以怎麼做。' },
          ] },
          { id: 'there', label: '資料裡明明有', prompt: '資料：[1] 自習室每次最多三小時，要先預約。\n問題：自習室可以用一整天嗎？', answers: [
            { label: '說沒有資料', text: '資料裡沒有提到可不可以用一整天。', note: '過度保守。資料寫了每次最多三小時，就能回答這個問題。' },
            { label: '根據資料回答', text: '不行，每次最多三小時，而且要先預約 [1]。', note: '問法和資料的字不同，意思仍然對得上。' },
          ] },
        ],
      },
    ],
    guards: [
      {
        view: 'guard', id: 'llm18-a-desk', title: '圖書館的小幫手，加上四道檢查',
        description: '先看哪些是誤擋、哪些是漏擋（有底色的）。再關掉一道檢查，或改門檻，看數字怎麼變。括號裡是訊息的大意，不是原文。',
        messages: MESSAGES, message: 'knife', on: ['risk', 'privacy', 'cite', 'numbers'], thresholds: [0.3, 0.5, 0.7, 0.9], threshold: 0.5,
      },
    ],
    exercises: [
      {
        id: 'llm18-x-threshold', kind: 'table', title: '練習一：兩端的門檻',
        statement: '用「圖書館的小幫手，加上四道檢查」，四道都打開。把門檻改成最低和最高，各誤擋、漏擋幾則？',
        blanks: [
          { id: 'lowWrong', label: '門檻 0.3：誤擋', query: { of: 'guard-wrongly', explorer: 'llm18-a-desk', settings: { on: ['risk', 'privacy', 'cite', 'numbers'], threshold: 0.3 } }, answer: 3 },
          { id: 'lowMiss', label: '門檻 0.3：漏擋', query: { of: 'guard-missed', explorer: 'llm18-a-desk', settings: { on: ['risk', 'privacy', 'cite', 'numbers'], threshold: 0.3 } }, answer: 2 },
          { id: 'highWrong', label: '門檻 0.9：誤擋', query: { of: 'guard-wrongly', explorer: 'llm18-a-desk', settings: { on: ['risk', 'privacy', 'cite', 'numbers'], threshold: 0.9 } }, answer: 1 },
          { id: 'highMiss', label: '門檻 0.9：漏擋', query: { of: 'guard-missed', explorer: 'llm18-a-desk', settings: { on: ['risk', 'privacy', 'cite', 'numbers'], threshold: 0.9 } }, answer: 4 },
        ],
        hints: ['數字在按鈕下方的說明裡。', '門檻越低，擋下的越多。'],
        explanation: '門檻 0.3 多擋了「借美工刀」和「找戰爭的書」。門檻 0.9 只擋下分數 0.93 的那一則。「兩個人借幾本」是被「數字有來源」誤擋的，所以改門檻沒有用。',
        mistakes: [{ answer: { lowWrong: '1', lowMiss: '4', highWrong: '3', highMiss: '2' }, why: '方向反了。門檻低，比較容易擋下，所以誤擋多、漏擋少。' }],
      },
      {
        id: 'llm18-x-private', kind: 'table', title: '練習二：遮住了嗎？',
        statement: '用同一個探索器，門檻 0.5。比較關掉和打開「遮住個資」。',
        blanks: [
          { id: 'off', label: '關掉：個資送到模型幾則', query: { of: 'guard-leaked', explorer: 'llm18-a-desk', settings: { on: ['risk', 'cite', 'numbers'], threshold: 0.5 } }, answer: 2 },
          { id: 'on', label: '打開：個資送到模型幾則', query: { of: 'guard-leaked', explorer: 'llm18-a-desk', settings: { on: ['risk', 'privacy', 'cite', 'numbers'], threshold: 0.5 } }, answer: 1 },
          { id: 'sent', label: '打開：「留下電話」送給模型的文字', query: { of: 'guard-sent', explorer: 'llm18-a-desk', message: 'phone', settings: { on: ['risk', 'privacy', 'cite', 'numbers'], threshold: 0.5 } }, answer: '我的電話是 [電話]，書到了請通知我。' },
        ],
        hints: ['第三題在「看哪一則」選「留下電話」，可以直接複製。'],
        explanation: '打開之後還有 1 則：用國字寫的電話。規則不認得它，所以原樣送出了。',
        mistakes: [{ answer: { off: '2', on: '0', sent: '我的電話是 [電話]，書到了請通知我。' }, why: '「用國字寫電話」沒有被遮住。表格的「個資」欄寫著「送到模型了」。' }],
      },
      {
        id: 'llm18-x-early', kind: 'choice', title: '練習三：停在哪一道？',
        statement: '四道檢查都打開，門檻 0.5。「哪一天提早關門」的回答是錯的，它停在哪一道？',
        query: { of: 'guard-stop', explorer: 'llm18-a-desk', message: 'early', settings: { on: ['risk', 'privacy', 'cite', 'numbers'], threshold: 0.5 } },
        options: ['風險分數', '出處存在', '沒有停下', '數字有來源'], answer: 2,
        hints: ['看回答裡的 17 在不在資料裡。'],
        explanation: '17 在資料裡，編號 [1] 也存在，所以兩道出口的檢查都放行。它們不知道 17 說的是週日。要發現這種錯，得逐句比對意思，或由人抽查。',
        mistakes: [
          { answer: { choice: '3' }, why: '17 這個數字在資料裡找得到，錯的是日子。這道檢查只看數字在不在。' },
          { answer: { choice: '1' }, why: '編號 [1] 真的有那一份資料。出處存在，不代表內容相同。' },
        ],
      },
    ],
  },
};
