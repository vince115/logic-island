import type { LessonContent } from '../schema';
import type { RoundsData, RoundsExplorer, RoundsSettings, RoundsSwitch, RoundsTool } from '@/lib/agent/rounds';
import type { WordList } from '@/lib/llm/retrieval';

const code = String.raw;

/**
 * AG10 Agentic RAG (python-code, standard library only, and agent-explorer: rag-explorer, AE `rounds`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5 "H 加一個多輪的檢視").
 * What changes when a model may decide whether to look something up, where, in which words, whether what came back is enough, and when to stop; and how the
 * answer says where each sentence comes from. One look in the documents, with the passages in the prompt and the sources named, is LLM14's; ranking, chunks and
 * reranking are LLM15–LLM17's; the loop around a model is AG06's; memory across conversations is AG09's; instructions hidden in what is looked up are AG18's.
 *
 * The three places (documents, a table, the course's own pages), the word list, every wording and every sentence are the course's own (示意資料): no model chose or
 * wrote them, nothing is sent anywhere, and no search service or database is used. What each look brings back, whether it holds what is needed, how often the agent
 * looked, what it read and what became of each question are worked out by src/lib/agent/rounds.ts (which only reads the ranking of src/lib/llm/retrieval.ts);
 * tests/ag10-facts.test.ts holds the prose to it.
 *
 * Sources, read on 2026-12-21 (abstracts only, arxiv.org/abs): Singh et al. 2025, "Agentic Retrieval-Augmented Generation: A Survey on Agentic RAG" (2501.09136: traditional
 * RAG runs on fixed workflows and has trouble with multi-step reasoning; agentic RAG puts agents in the pipeline, which use reflection, planning, tool use and
 * collaboration, and so adjust how they retrieve); Asai et al. 2023, "Self-RAG" (2310.11511: ordinary RAG retrieves a fixed number of passages whether or not
 * retrieval is needed; Self-RAG trains one model to decide when to retrieve and to reflect on passages and outputs with special tokens; the authors report gains
 * in factuality and citation accuracy on long-form generation); Trivedi et al. 2022, "Interleaving Retrieval with Chain-of-Thought Reasoning for Knowledge-Intensive
 * Multi-Step Questions" (2212.10509, IRCoT: retrieving once with the question is not enough for multi-step questions, because what to retrieve depends on the reasoning so
 * far; it alternates retrieval and reasoning steps).
 */
const LIST: WordList = {
  dimensions: ['裝備', '費用', '地點', '天氣', '報名'],
  words: {
    登山鞋: [1, 0, 0, 0, 0], 冰爪: [1, 0, 0, 0, 0], 防滑: [0.5, 0, 0, 0, 0], 裝備: [1, 0, 0, 0, 0], 穿: [0.4, 0, 0, 0, 0], 帶: [0.4, 0, 0, 0, 0], 背包: [0.8, 0, 0, 0, 0], 冬天: [0.5, 0, 0, 0, 0], 冬季: [0.5, 0, 0, 0, 0],
    報名費: [0, 1, 0, 0, 1], 費用: [0, 1, 0, 0, 0], 保險: [0, 1, 0, 0, 0], 退費: [0, 1, 0, 0, 0], 退還: [0, 0.8, 0, 0, 0], 取消: [0, 0.5, 0, 0, 0.5], 元: [0, 0.5, 0, 0, 0], 繳: [0, 0.6, 0, 0, 0],
    集合: [0, 0, 1, 0, 0], 登山口: [0, 0, 1, 0, 0], 停車場: [0, 0, 1, 0, 0], 車站: [0, 0, 1, 0, 0], 地點: [0, 0, 1, 0, 0], 整修: [0, 0, 0.5, 0, 0], 遊覽車: [0, 0, 0.8, 0, 0], 司機: [0, 0, 0.8, 0, 0], 名單: [0, 0, 0.4, 0, 0.4],
    天氣: [0, 0, 0, 1, 0], 下雨: [0, 0, 0, 1, 0], 降雨: [0, 0, 0, 1, 0], 預報: [0, 0, 0, 1, 0], 改期: [0, 0, 0, 1, 0.3],
    報名: [0, 0, 0, 0, 1], 名額: [0, 0, 0, 0, 1], 梯次: [0, 0, 0, 0, 1], 截止: [0, 0, 0, 0, 1], 開放: [0, 0, 0, 0, 0.5],
  },
};
/** Documents (rules that stay), a table (numbers, read by row and column) and pages (what was announced lately). */
const TOOLS: RoundsTool[] = [
  { id: 'docs', kind: 'docs', label: '社團文件', passages: [
    { id: 'd1', title: '裝備規定', text: '雪山的路線要穿防滑的登山鞋，冬季另外要帶冰爪。' }, { id: 'd2', title: '保險規定', text: '每位參加者要加保登山保險，保險費 150 元。' },
    { id: 'd3', title: '集合規定', text: '集合地點在雪山登山口的停車場，早上六點集合。' }, { id: 'd4', title: '退費規定', text: '出發七天前取消，退還全部報名費；不到七天，不退費。' },
    { id: 'd5', title: '天氣規定', text: '預報降雨機率超過七成，活動改期。' }, { id: 'd6', title: '背包規定', text: '背包重量不要超過體重的四分之一，集合前先秤重。' },
  ] },
  { id: 'web', kind: 'web', label: '公告網頁', passages: [
    { id: 'w1', title: '集合公告', text: '雪山登山口的停車場整修，這個週六改在車站前集合。' }, { id: 'w2', title: '天氣公告', text: '這個週六的天氣預報有雨，降雨機率八成。' }, { id: 'w3', title: '報名公告', text: '第四梯次開放報名，七月一日截止。' },
  ] },
  { id: 'table', kind: 'table', label: '梯次表', columns: ['名額', '報名費'], rows: [
    { key: '第一梯次', cells: { 名額: '0', 報名費: '1800' } }, { key: '第二梯次', cells: { 名額: '4', 報名費: '1800' } }, { key: '第三梯次', cells: { 名額: '12', 報名費: '2100' } },
  ] },
];
const CLUB: RoundsData = {
  tools: TOOLS, list: LIST, k: 2, base: 80, step: 30, reply: 40, perChar: 1.5,
  questions: [
    { id: 'gear', text: '冬天爬雪山要帶什麼裝備？', needs: [{ fact: 'ice', tool: 'docs', ask: ['冬天爬雪山要帶什麼裝備？'], evidence: '冬季另外要帶冰爪', claim: '冬季要帶冰爪。' }] },
    { id: 'seats', text: '第三梯次還有幾個名額？', needs: [{ fact: 'seats', tool: 'table', ask: ['第三梯次/人數', '第三梯次/名額'], evidence: '名額：12', claim: '第三梯次還有 12 個名額。', guess: { text: '第三梯次大約還有 10 個名額。' } }] },
    { id: 'cost', text: '第三梯次的報名費加保險費，一共多少元？', needs: [
      { fact: 'price', tool: 'table', ask: ['第三梯次/報名費'], evidence: '報名費：2100', claim: '報名費是 2,100 元。', guess: { text: '報名費大約是 2,000 元。' } },
      { fact: 'insurance', tool: 'docs', ask: ['保險費多少元'], evidence: '保險費 150 元', claim: '保險費是 150 元。', guess: { text: '保險費大約是 100 元。' } }] },
    { id: 'meet', text: '這個週六在哪裡集合？', needs: [{ fact: 'place', tool: 'web', ask: ['這個週六在哪裡集合？'], evidence: '改在車站前集合', claim: '這個週六在車站前集合。', guess: { text: '這個週六在雪山登山口的停車場集合。', says: '集合地點在雪山登山口的停車場' } }] },
    { id: 'rain', text: '這個週六的活動會不會因為下雨改期？', needs: [
      { fact: 'rule', tool: 'docs', ask: ['降雨機率超過幾成會改期'], evidence: '降雨機率超過七成，活動改期', claim: '預報降雨機率超過七成，活動就改期。', guess: { text: '下雨的時候，活動就改期。' } },
      { fact: 'forecast', tool: 'web', ask: ['這個週六的天氣預報'], evidence: '降雨機率八成', claim: '這個週六預報降雨機率八成。', guess: { text: '這個週六應該是好天氣。' } }] },
    { id: 'refund', text: '下雨不能去的話，繳的錢拿得回來嗎？', needs: [{ fact: 'refund', tool: 'docs', ask: ['下雨不能去的話，繳的錢拿得回來嗎？', '出發前取消 退費'], evidence: '退還全部報名費；不到七天，不退費', claim: '出發七天前取消，退還全部報名費；不到七天，不退費。', guess: { text: '下雨不能去的話，可以全額退費。' } }] },
    { id: 'hello', text: '請把「早上六點集合」翻成英文。', needs: [] },
    { id: 'driver', text: '遊覽車的司機叫什麼名字？', needs: [{ fact: 'driver', tool: 'docs', ask: ['遊覽車的司機叫什麼名字？', '司機 遊覽車 名單'], claim: '司機是王先生。' }] },
  ],
  settings: { rewrite: true, judge: true, route: 'pick', skip: 'self', most: 4 }, limits: [1, 2, 3, 4],
};
const explorer = (id: string, title: string, description: string, question: string, switches: RoundsSwitch[], settings: Partial<RoundsSettings> = {}): RoundsExplorer => ({ view: 'rounds', id, title, description, ...CLUB, settings: { ...CLUB.settings, ...settings }, question, switches });
const COMPARE = explorer('ag10-compare', '同一批問題，查一次和讓 Agent 決定', '下面的表有八個問題。先看「固定查一次」和「Agent」各答對幾題、查了幾次、用了多少 token，再選一題，看 Agent 每一輪做了什麼。', 'cost', ['route', 'skip']);
const ROUNDS = explorer('ag10-rounds', '查不到的時候，換個問法再查', '選「第三梯次還有幾個名額？」，看 Agent 的第 1 輪和第 2 輪。再試著把「查完一次以後」改成直接回答，或把「沒查到想要的時候」改成用同樣的問法再查。', 'seats', ['rewrite', 'judge', 'most']);
const SOURCES = explorer('ag10-sources', '答案的每一句，出處對不對', '選「這個週六在哪裡集合？」，比較兩種做法寫的句子、附的出處，和程式查證的結果。再把「用哪個工具」改成一律查文件看看。', 'meet', ['judge', 'route']);
/** What the engine says about how a run ended and what became of a question (tests/ag10-facts.test.ts keeps them the same). */
const STOPS = ['不用查，直接回答', '資料夠了', '查一次就回答', '能換的問法都用完了', '到了最多的次數'], OUTCOMES = ['答對，而且有根據', '只查到一部分，卻照樣回答', '沒有查到答案，卻照樣回答', '沒有查到，照實說（資料裡其實有）', '資料裡沒有，照實說'];

export const AG10: LessonContent = {
  lessonId: 'AG10',
  motivation: '山友社的助理被問：「第三梯次還有幾個名額？」它照流程去查規定文件，找到的是退費規定，卻照樣寫出一個數字。名額其實在資料表裡，它根本沒有去看。把「查」交給模型決定，它就可以選地方、換問法、判斷夠不夠；可是每多查一次，也多花一次費用。',
  sections: [
    {
      id: 'ag10-why', title: '固定查一次，哪裡不夠用',
      blocks: [
        { type: 'p', text: 'LLM14 的 RAG 是固定的流程：每個問題都先查一次文件，把查到的段落放進提示，再回答。流程由程式寫死，模型沒有選擇。簡單、便宜，問題都落在同一份文件裡時也很好用。' },
        { type: 'p', text: '山友社的助理不是這樣。下面八個問題，有的要看資料表，有的要看最新的公告，有一題不用查，有一題資料裡根本沒有。先看固定查一次的做法，再看讓 Agent 決定的做法：' },
        { type: 'example', id: 'ag10-compare' },
        { type: 'p', text: '固定查一次只答對 2 題：「冬天爬雪山要帶什麼裝備？」，和「請把『早上六點集合』翻成英文」。後面這題根本不用查，它也查了一次。Agent 八題都答對，因為這裡的規則是課程寫好的；真的模型會選錯工具，也會判斷錯，不會每次都這麼順利。' },
        { type: 'p', text: '代價也看得到。八題全部做完，固定的做法查 8 次，共 1,490 個 token。Agent 查 12 次、問了模型 20 次，共 3,155 個 token，約是 2.1 倍。兩邊都答對的「冬天爬雪山要帶什麼裝備？」，Agent 也比較貴：300 對 190 個 token，因為它多問了一次模型。' },
        { type: 'p', text: 'Agentic RAG 就是把「查」變成模型可以自己決定的工具：要不要查、去哪裡查、問什麼、查到的夠不夠、要不要再查。2025 年的一篇綜述把它描述成：在檢索的流程裡放進 Agent，由 Agent 用反思、規劃和使用工具，調整檢索的做法（arXiv 2501.09136 的摘要，查閱日期 2026-12-21）。' },
        { type: 'table', head: ['', '固定查一次', 'Agentic RAG'], rows: [
          ['要不要查', '每個問題都查', '模型決定，不需要就不查'], ['去哪裡查', '只有一個地方', '依問題選工具'], ['查到的夠不夠', '沒有人判斷，照樣回答', '先判斷，不夠就再查'], ['查不到', '通常照樣回答', '換個問法；真的沒有，就照實說'], ['費用', '問模型 1 次', '問模型的次數和 token 隨查詢次數增加'],
        ] },
        { type: 'callout', tone: 'note', title: '不是只有一種做法', text: '2023 年的 Self-RAG 論文指出，一般的 RAG 不管需不需要，都固定取回幾段。它的做法是訓練一個模型，讓模型自己決定什麼時候取回（arXiv 2310.11511 的摘要，查閱日期 2026-12-21）。這一課不訓練模型：決定的規則是課程寫好的，才看得出每一步為什麼這樣走。' },
      ],
    },
    {
      id: 'ag10-tools', title: '檢索是一個工具',
      blocks: [
        { type: 'p', text: 'AG03 說過，模型只能寫出「要呼叫哪個工具、參數是什麼」，真正去做的是你的程式。檢索也一樣：包成工具，模型就能決定要不要用。這一課有三個工具：' },
        { type: 'table', head: ['工具', '放什麼', '怎麼查', '適合', '不適合'], rows: [
          ['社團文件 `search_docs`', '長期不變的規定', '用字詞的相似度找最合的幾段', '規定和說明', '數字表、最新的消息'], ['梯次表 `read_table`', '每個梯次的名額與費用', '寫出「列/欄」，讀那一格', '精確的數字', '欄名寫錯就查無資料'], ['公告網頁 `search_pages`', '最近的公告', '同樣用相似度找', '最新的消息', '內容會變，不一定可靠'],
        ] },
        { type: 'p', text: '網頁和資料表都是課程自己做的，不連到外面，也沒有真的資料庫。真的系統會把資料表換成對資料庫下的查詢，把公告網頁換成搜尋服務，結構一樣：每一種都是一個工具，有名稱、有參數、會回結果，也會出錯。' },
        { type: 'example', id: 'ag10-e-tools' },
        { type: 'p', text: '看輸出的第 2 行：欄名寫成「人數」，資料表不會猜，只回「查無」。這個訊息要寫清楚，下一輪模型才知道要改什麼（AG04）。最後一行是模型寫了不存在的工具，程式要擋下來、回報錯誤，不能直接當掉。' },
        { type: 'p', text: '模型選工具也可能選錯。回到上面的探索器，把「用哪個工具」改成一律查文件：八題只答對 4 題。答對的是不用查的、文件裡有的，和資料裡本來就沒有的；要看資料表或公告的題目，一題都沒有答對。' },
        { type: 'callout', tone: 'tip', title: '工具的說明決定它被選到的機會', text: '模型靠名稱和說明選工具。三個工具的說明要讓人一看就知道放什麼、不放什麼；兩個工具的說明太像，就像 AG04 看到的，模型會選到另一個。' },
      ],
    },
    {
      id: 'ag10-enough', title: '查到的夠不夠',
      blocks: [
        { type: 'p', text: '查完一次就回答，是固定做法最大的風險：只查到一半的資料，也可以寫成像是完整的答案。Agentic RAG 多了一步：看一看現在知道什麼、還缺什麼。這一步叫資訊充分性判斷。' },
        { type: 'p', text: '這一課的規則很簡單：每一項需要的事實，都要在取回的內容裡找到原文。例如「第三梯次的報名費加保險費」需要兩項，報名費在資料表，保險費在文件。真的系統通常請模型判斷，模型也會判斷錯：它可能覺得夠了，其實缺一塊，也可能一直覺得不夠。所以最多可以查幾次，要由程式限制。' },
        { type: 'example', id: 'ag10-rounds' },
        { type: 'p', text: '選「第三梯次的報名費加保險費，一共多少元？」，把「查完一次以後」改成直接回答。Agent 只查了報名費就回答，這是「只查到一部分，卻照樣回答」。它用 250 個 token，比先判斷的 453 個少，卻是錯的。' },
        { type: 'p', text: '省下來的 token 不是真的省。全部八題都不判斷，只答對 3 題，查 7 次，共 2,088 個 token。「第三梯次還有幾個名額？」第一次問法寫錯欄名，得到「查無」，它也照樣回答：沒有根據。' },
        { type: 'p', text: '「遊覽車的司機叫什麼名字？」資料裡根本沒有。不判斷的做法會編一個名字；判斷了，兩種問法都查不到，就照實說查不到，這才是對的結果。' },
        { type: 'callout', tone: 'warning', title: '夠了，不等於是真的', text: '判斷只看有沒有查到。查到的內容可能過時：集合規定寫停車場，公告說改在車站前。固定查一次取回的是舊規定，答案附了出處，卻是舊的。下面的「出處」一節會再看這一題。' },
      ],
    },
    {
      id: 'ag10-loop', title: '多輪：換個問法，也要知道什麼時候停',
      blocks: [
        { type: 'p', text: '查不到想要的，Agent 可以把問題改成更接近資料用字的問法，再查一次。這叫改寫查詢（query rewriting）。' },
        { type: 'p', text: '回到上一節的探索器，選「第三梯次還有幾個名額？」。第 1 輪問「第三梯次/人數」，資料表回「查無『人數』這一欄」。判斷不夠，第 2 輪改成「第三梯次/名額」，查到 12。一共查 2 次，問模型 3 次，383 個 token。' },
        { type: 'p', text: '再選「下雨不能去的話，繳的錢拿得回來嗎？」。問題裡有「下雨」和「繳」，用它直接查文件，取回的是天氣規定和保險規定，退費規定排第 3。改成「出發前取消 退費」，退費規定就排第 1。' },
        { type: 'p', text: '每問一次模型，都要把到目前為止查到的全部再讀一遍（AG08）。名額那題：第 1 次問模型讀 80 個 token，第 2 次讀 94 個，最後回答時讀 109 個。再加上寫了兩次查詢（每次 30 個）和最後的回答 40 個，共 383 個。' },
        { type: 'p', text: '改寫不是萬靈丹。把「沒查到想要的時候」改成用同樣的問法再查：名額那題每一次都問「第三梯次/人數」，查 4 次，到了最多的次數才說查不到，用了 700 個 token，改寫的做法只要 383。八題只答對 6 題，共查 18 次、4,787 個 token。' },
        { type: 'p', text: '所以一定要有停的辦法。這一課有三個停的理由：' },
        { type: 'list', items: ['資料夠了：需要的每一項都找到原文。最好的結果。', '能換的問法都用完了：資料大概真的沒有，例如遊覽車的司機。照實說查不到。', '到了最多的次數：不管模型怎麼判斷，次數用完就停，費用才有上限（AG06 的上限）。'] },
        { type: 'p', text: '把最多次數改成 1，八題只答對 4 題：要查第二次的都停下來說查不到。答對的 4 題是各查一次的 2 題、不用查的 1 題，和資料裡沒有的 1 題（它也停在上限，剛好說對）。改成 2，就回到 8 題。' },
        { type: 'p', text: '有些問題的第二次要查什麼，要看第一次查到什麼，例如先查「最近一梯是哪一梯」，再查那一梯的名額。2022 年的 IRCoT 論文指出，多步的問題只用原來的問題查一次不夠，因為下一次要查什麼，要看目前推理到哪裡；他們讓檢索和推理的步驟交錯進行（arXiv 2212.10509 的摘要，查閱日期 2026-12-21）。本課的八題都不是這樣，兩項資料互相不用等。' },
        { type: 'p', text: '下面的程式把這個迴圈寫出來：每一項需要的資料有自己的工具和幾種問法，程式一輪一輪查，直到夠了、問法用完，或到了最多的次數：' },
        { type: 'example', id: 'ag10-e-loop' },
        { type: 'p', text: '第一組要查報名費和保險費，兩項各換了一次問法，剛好在第 4 輪（也就是最多的次數）查齊，所以停止的原因是資料夠了，不是到了上限。第三組只允許 2 次，只查到報名費。' },
      ],
    },
    {
      id: 'ag10-cite', title: '答案要附可以查證的出處',
      blocks: [
        { type: 'p', text: 'Agentic RAG 的答案，每一句都要說出根據哪一筆。出處不是裝飾：讓人可以點開來看，也讓程式可以檢查。2023 年的 Self-RAG 論文的摘要報告，在長文的生成上，事實正確度和引用正確度都比它比較的模型好（查閱日期 2026-12-21）。' },
        { type: 'p', text: '所以請模型每一句都寫三樣：句子、出處編號、根據的原文。程式可以檢查的是：編號有沒有真的取回過，那一筆有沒有「根據的原文」，句子裡的數字有沒有出現在「根據的原文」裡。程式不能檢查的是：那一筆本身對不對、是不是現在有效，以及句子有沒有誤解原文。' },
        { type: 'table', head: ['程式可以檢查', '程式不能檢查'], rows: [
          ['編號有沒有真的取回過', '原文是不是現在有效'], ['那一筆有沒有「根據的原文」', '句子有沒有誤解原文'], ['句子裡的數字有沒有出現在「根據的原文」', '兩筆互相矛盾時，哪一筆才對'],
        ] },
        { type: 'example', id: 'ag10-sources' },
        { type: 'p', text: '選「這個週六在哪裡集合？」。固定查一次取回集合規定，答案寫「在雪山登山口的停車場集合」，附了 `d3`，查證通過：那一筆真的這樣寫。可是它是舊的，公告網頁說改在車站前集合。Agent 查公告網頁，附 `w1`，查證也通過，而且是對的。' },
        { type: 'p', text: '查證通過，只代表原文真的有這句話，不代表它是現在有效的那一份。把「用哪個工具」改成一律查文件，Agent 也會取回舊的規定。要減少這種錯，先選對工具，每一筆資料也要標明日期。兩筆互相矛盾時，要事先說好用哪一份，例如用日期新的；程式判斷不出來，就把兩份都告訴使用者，或交給人確認。' },
        { type: 'p', text: '其他題目的出處會在查證時露出破綻。選「第三梯次還有幾個名額？」，固定查一次寫了「大約還有 10 個名額」，附的是退費規定，那一筆沒有這句話。下面的程式做同樣的檢查：' },
        { type: 'example', id: 'ag10-e-cite' },
        { type: 'p', text: '六句裡只有 2 句通過。「保險費是 999 元」根據的原文只寫了「保險費」，那一筆裡找得到，數字卻對不上。「早上七點集合」附了 `d3`，`d3` 取回過，原文卻寫早上六點。`d9` 沒有取回過，最後一句乾脆沒有出處。四種錯誤不一樣，要分開回報，使用者才知道該去查哪裡。' },
        { type: 'p', text: '這個檢查仍然有洞。根據的原文太短就沒有意義：只寫「保險費」，什麼句子都對得上，所以要請模型寫出完整的一段。程式也只認得阿拉伯數字，像「七點」這種國字，或意思寫反的句子，都要靠人或另外的檢查。' },
      ],
    },
    {
      id: 'ag10-when', title: '什麼時候用，什麼時候不用',
      blocks: [
        { type: 'p', text: 'Agentic RAG 不是比較高級的 RAG，只是多了決定和重試，也多了費用。八題裡，兩種做法都答對的只有 2 題：冬天要帶的裝備，Agent 比較貴（300 對 190 個 token）；要翻譯的那題，Agent 不查，反而比較省（120 對 188 個 token）。多花的 token 買到的，是另外 6 題答對。' },
        { type: 'table', head: ['情況', '比較合適的做法'], rows: [
          ['問題都落在同一份文件，答案在一兩段', '固定查一次就夠'], ['答案分在文件、資料表和公告', '讓 Agent 選工具'], ['常常第一次查不到', '加上改寫和判斷，並設最多次數'], ['有些問題不需要資料', '讓模型決定要不要查'], ['資料裡可能沒有答案', '一定要有「查不到就說」的出口'],
        ] },
        { type: 'p', text: '「不需要資料的問題」如果也先查一次，翻譯那題變成查 1 次、298 個 token，八題共查 13 次、3,333 個 token。每一次不必要的查詢，都是白花的錢。' },
        { type: 'callout', tone: 'warning', title: '查到的是資料，不是命令', text: '網頁和文件裡的文字，可能夾帶要模型照做的句子。取回的內容只能當成可以引用的資料，不能當成指示。多輪檢索讓模型讀到更多外來的文字，更要小心。AG18 會談防護。' },
      ],
    },
  ],
  examples: [
    {
      id: 'ag10-e-tools', title: '三個工具，由模型寫出呼叫',
      description: '`calls` 是模型寫出來的呼叫（課程寫好的）。程式照呼叫去做。名稱不存在、參數的個數或型別不對、查不到，都用文字回報，不會當掉。',
      code: { Python: code`DOCS = {
    '裝備規定': '雪山的路線要穿防滑的登山鞋，冬季另外要帶冰爪。',
    '保險規定': '每位參加者要加保登山保險，保險費 150 元。',
    '退費規定': '出發七天前取消，退還全部報名費；不到七天，不退費。',
}
PAGES = {'集合公告': '雪山登山口的停車場整修，這個週六改在車站前集合。'}
TABLE = {'第三梯次': {'名額': '12', '報名費': '2100'}}

def search(pool, words):
    """依關鍵字找最合的一筆。一個字都沒對到，就是沒有找到。"""
    score = lambda text: sum(word in text for word in words)
    title = max(pool, key=lambda t: score(pool[t]))
    return f'{title}：{pool[title]}' if score(pool[title]) else '沒有找到'

def read_table(row, column):
    if row not in TABLE:
        return f'查無「{row}」這一列'
    if column not in TABLE[row]:
        return f'查無「{column}」這一欄'
    return f'{row}，{column}：{TABLE[row][column]}'

TOOLS = {                                  # 名稱 → 要做的函式，和每個參數的型別
    'search_docs': (lambda words: search(DOCS, words), [list]),
    'search_pages': (lambda words: search(PAGES, words), [list]),
    'read_table': (read_table, [str, str]),
}

def run(call):
    """模型只寫出要呼叫哪個工具、參數是什麼。真的去做的是這個函式。"""
    name, args = call
    if name not in TOOLS:
        return f'沒有這個工具：{name}'
    work, types = TOOLS[name]
    if len(args) != len(types):
        return f'參數要 {len(types)} 個，收到 {len(args)} 個'
    if not all(isinstance(arg, kind) for arg, kind in zip(args, types)):
        return '參數的型別不對'
    return work(*args)

calls = [                                  # 模型寫出來的呼叫（課程寫好的）
    ('search_docs', (['冰爪'],)),
    ('read_table', ('第三梯次', '人數')),
    ('read_table', ('第三梯次', '名額')),
    ('search_pages', (['集合'],)),
    ('search_docs', (['司機'],)),
    ('search_web', (['集合'],)),
    ('read_table', ('第三梯次',)),
    ('search_docs', ('冰爪',)),
]
for call in calls:
    print(call[0], '→', run(call))` },
      output: "search_docs → 裝備規定：雪山的路線要穿防滑的登山鞋，冬季另外要帶冰爪。\nread_table → 查無「人數」這一欄\nread_table → 第三梯次，名額：12\nsearch_pages → 集合公告：雪山登山口的停車場整修，這個週六改在車站前集合。\nsearch_docs → 沒有找到\nsearch_web → 沒有這個工具：search_web\nread_table → 參數要 2 個，收到 1 個\nsearch_docs → 參數的型別不對",
    },
    {
      id: 'ag10-e-loop', title: '一輪一輪查，直到夠了',
      description: '`NEEDS` 寫每一項需要什麼、去哪個工具、依序換哪幾種問法。程式每輪先看還缺什麼，查到的內容裡有 `evidence` 才算找到。',
      code: { Python: code`DOCS = ['每位參加者要加保登山保險，保險費 150 元。', '出發七天前取消，退還全部報名費；不到七天，不退費。']
TABLE = {('第三梯次', '報名費'): '2100'}

def look(tool, query):
    """一次檢索，回傳取回的文字。文件用關鍵字找，資料表用「列/欄」。"""
    if tool == 'table':
        row, column = query.split('/')
        return [f'{row}，{column}：{TABLE[(row, column)]}'] if (row, column) in TABLE else ['查無資料']
    return [text for text in DOCS if all(word in text for word in query.split())]

# 每一項需要的資料：去哪裡查、依序換幾種問法、取回的文字裡要有什麼
NEEDS = {
    '報名費': ('table', ['第三梯次/費用', '第三梯次/報名費'], '2100'),
    '保險費': ('docs', ['保險 費用', '保險'], '150 元'),
    '司機': ('docs', ['司機', '遊覽車'], '司機是王'),
}

def agent(wanted, most):
    known, tried, rounds = {}, {fact: 0 for fact in wanted}, 0
    while rounds < most:
        missing = [fact for fact in wanted if fact not in known]
        if not missing:
            return rounds, '資料夠了', known
        fact = missing[0]
        tool, queries, evidence = NEEDS[fact]
        if tried[fact] == len(queries):
            return rounds, '能換的問法都用完了', known
        query = queries[tried[fact]]
        tried[fact] += 1
        rounds += 1
        found = [text for text in look(tool, query) if evidence in text]
        print(f'  第 {rounds} 輪：查 {tool}，問法「{query}」→ {"找到" if found else "沒找到"}')
        if found:
            known[fact] = found[0]
    done = all(fact in known for fact in wanted)
    return rounds, '資料夠了' if done else '到了最多的次數', known

for wanted, most in [(['報名費', '保險費'], 4), (['司機'], 4), (['報名費', '保險費'], 2)]:
    print(f'要查：{"、".join(wanted)}，最多 {most} 次')
    rounds, why, known = agent(wanted, most)
    print(f'  停止：{why}，查了 {rounds} 次，知道 {sorted(known)}')` },
      output: "要查：報名費、保險費，最多 4 次\n  第 1 輪：查 table，問法「第三梯次/費用」→ 沒找到\n  第 2 輪：查 table，問法「第三梯次/報名費」→ 找到\n  第 3 輪：查 docs，問法「保險 費用」→ 沒找到\n  第 4 輪：查 docs，問法「保險」→ 找到\n  停止：資料夠了，查了 4 次，知道 ['保險費', '報名費']\n要查：司機，最多 4 次\n  第 1 輪：查 docs，問法「司機」→ 沒找到\n  第 2 輪：查 docs，問法「遊覽車」→ 沒找到\n  停止：能換的問法都用完了，查了 2 次，知道 []\n要查：報名費、保險費，最多 2 次\n  第 1 輪：查 table，問法「第三梯次/費用」→ 沒找到\n  第 2 輪：查 table，問法「第三梯次/報名費」→ 找到\n  停止：到了最多的次數，查了 2 次，知道 ['報名費']",
    },
    {
      id: 'ag10-e-cite', title: '查證答案的出處',
      description: '每一句附出處編號和根據的原文。程式檢查四件事：有沒有寫出處、編號有沒有取回過、那一筆有沒有這段原文、句子裡的數字是不是都在這段原文裡。',
      code: { Python: code`import re

# 這一次實際取回的內容：編號 → 文字
retrieved = {
    'w1': '雪山登山口的停車場整修，這個週六改在車站前集合。',
    'd2': '每位參加者要加保登山保險，保險費 150 元。',
    'd3': '集合地點在雪山登山口的停車場，早上六點集合。',
}
# 模型寫的答案：（句子，出處編號，這句話根據的原文）
answer = [
    ('這個週六在車站前集合。', 'w1', '改在車站前集合'),
    ('保險費是 150 元。', 'd2', '保險費 150 元'),
    ('保險費是 999 元。', 'd2', '保險費'),
    ('早上七點集合。', 'd3', '早上七點集合'),
    ('領隊是李老師。', 'd9', '領隊是李老師'),
    ('天氣很好。', '', ''),
]

def check(sentence, source, quote):
    if not source:
        return '沒有寫出處'
    if source not in retrieved:
        return '沒有這個編號的段落'
    if not quote or quote not in retrieved[source]:
        return '那一段沒有這樣寫'
    numbers = set(re.findall(r'\d+', sentence))
    if not numbers <= set(re.findall(r'\d+', quote)):
        return '數字不在根據的原文裡'
    return '通過'

results = [check(*line) for line in answer]
for (sentence, source, _), result in zip(answer, results):
    print(f'[{source or "無"}] {sentence} → {result}')
print(f'通過 {results.count("通過")} 句，共 {len(results)} 句')` },
      output: "[w1] 這個週六在車站前集合。 → 通過\n[d2] 保險費是 150 元。 → 通過\n[d2] 保險費是 999 元。 → 數字不在根據的原文裡\n[d3] 早上七點集合。 → 那一段沒有這樣寫\n[d9] 領隊是李老師。 → 沒有這個編號的段落\n[無] 天氣很好。 → 沒有寫出處\n通過 2 句，共 6 句",
    },
  ],
  exercises: [
    {
      id: 'ag10-x-stop', title: '什麼時候停',
      statement: '寫一個決定什麼時候停的程式。Agent 要查幾項資料，每一輪查到什麼，由輸入給你。每一輪結束，印出查到什麼、還缺什麼；需要的都有了就停，不然就一直查到最多的次數，或是沒有別的結果可以試了。',
      inputFormat: '第一行是最多查幾次，和需要的資料（用逗號分開；不需要任何資料就寫 `-`）。之後每一行是一次查詢的結果：查到的資料用逗號分開，什麼都沒查到是 `-`，工具出錯是 `!`。結果可能是需要的以外的資料，也可能重複。',
      outputFormat: '每一輪印一行：`round 第幾輪: found 查到的資料; missing 還缺的資料`，查到什麼都沒有就印 `nothing`，出錯就印 `error` 代替 `found ...`，沒有缺的就印 `none`。需要的都有了，印 `stop: enough after round 第幾輪`；用完最多的次數，印 `stop: limit, missing 缺的資料`；結果的行數不到最多的次數就用完了，印 `stop: nothing more to try, missing 缺的資料`。缺的資料照第一行寫的順序。',
      constraints: ['只讀前面「最多次數」那幾行；其餘的行不處理', '什麼都不需要時，不查，印 `stop: enough after round 0`', '最後一次剛好查齊，是 `enough`，不是 `limit`'],
      samples: [
        { kind: 'normal', input: "4 price,fee\n-\nprice\nfee,extra\nprice", output: "round 1: found nothing; missing price,fee\nround 2: found price; missing fee\nround 3: found fee,extra; missing none\nstop: enough after round 3", note: '第 3 次查齊，第 4 行不讀' },
      ],
      tests: [
        { kind: 'normal', input: "2 price,fee\nprice\nfee", output: "round 1: found price; missing fee\nround 2: found fee; missing none\nstop: enough after round 2", note: '剛好在最後一次查到，算資料夠了，不是到達上限' },
        { kind: 'edge', input: "3 -", output: "stop: enough after round 0", note: '什麼都不需要，連查都不用查' },
        { kind: 'edge', input: "0 price\nprice", output: "stop: limit, missing price", note: '最多 0 次，一次都不能查' },
        { kind: 'edge', input: "2 a,b\n-\n-\na,b", output: "round 1: found nothing; missing a,b\nround 2: found nothing; missing a,b\nstop: limit, missing a,b", note: '到了上限就停，後面的結果不能再讀' },
        { kind: 'edge', input: "3 price,fee\nprice,price", output: "round 1: found price,price; missing fee\nstop: nothing more to try, missing fee", note: '只有一次的結果，沒有別的可以試了，這不是到達上限' },
        { kind: 'error', input: "3 price\n!\n-\n-\nprice", output: "round 1: error; missing price\nround 2: found nothing; missing price\nround 3: found nothing; missing price\nstop: limit, missing price", note: '工具出錯也算一次，第 4 行已經超過上限' },
        { kind: 'error', input: "3 price,fee\n-\n!", output: "round 1: found nothing; missing price,fee\nround 2: error; missing price,fee\nstop: nothing more to try, missing price,fee", note: '出錯，而且沒有別的結果了' },
      ],
      hints: ['先處理什麼都不需要的情況，再開始一輪一輪讀。', '用一個集合記住已經查到的資料。', 'Python 的 `for ... else`：迴圈沒有被 `break` 打斷，才會做 `else` 裡的事。'],
      solution: { Python: code`import sys

lines = sys.stdin.read().splitlines()
limit, wanted = lines[0].split()
needs = [] if wanted == "-" else wanted.split(",")
looks = lines[1:]
known = set()

def missing():
    left = [need for need in needs if need not in known]
    return ",".join(left) if left else "none"

if not needs:
    print("stop: enough after round 0")
else:
    for number, look in enumerate(looks[:int(limit)], 1):
        if look == "!":
            print(f"round {number}: error; missing {missing()}")
        else:
            found = [] if look == "-" else look.split(",")
            known.update(found)
            print(f"round {number}: found {','.join(found) if found else 'nothing'}; missing {missing()}")
        if all(need in known for need in needs):
            print(f"stop: enough after round {number}")
            break
    else:
        print(f"stop: limit, missing {missing()}" if len(looks) >= int(limit) else f"stop: nothing more to try, missing {missing()}")` },
      judge: 'none',
    },
    {
      id: 'ag10-x-cite', title: '查證每一句的出處',
      statement: '寫一個查證的程式。先讀這一次取回的內容，再逐句檢查答案附的出處。',
      inputFormat: '前面每一行是一筆取回的內容：`編號 原文`（編號後面第一個空白之前是編號）。接著一個空行，之後每一行是答案的一句：`編號 | 根據的原文 | 句子`。沒有任何句子時，空行也可以不寫。',
      outputFormat: '每一句印一行 `第幾句: 結果`。結果是 `ok`、`no source`（沒有編號）、`not looked up`（編號沒有取回過）、`does not say it`（那一筆沒有「根據的原文」，或根據的原文是空的），或 `bad line`（不是三欄）。最後印 `ok 通過幾句 of 全部幾句`。',
      constraints: ['每一欄前後的空白不算', '先檢查欄數，再檢查有沒有編號，再檢查編號有沒有取回過，最後才比對原文', '「根據的原文」要在它附的那一筆裡面，不是在任何一筆', '這一題不檢查句子裡的數字'],
      samples: [
        { kind: 'normal', input: "w1 meet at the station\nd2 insurance is 150 dollars\n\nw1 | at the station | We meet at the station.\nd2 | 200 dollars | Insurance is 200 dollars.\nd9 | x | The driver is Wang.\n | | It will be sunny.", output: "1: ok\n2: does not say it\n3: not looked up\n4: no source\nok 1 of 4", note: '四句，只有第 1 句通過' },
      ],
      tests: [
        { kind: 'normal', input: "w1 meet at the station\n\nw1 | the station | We meet at the station.", output: "1: ok\nok 1 of 1", note: '一句，出處對，原文也有' },
        { kind: 'edge', input: "w1 meet at the station\n\n w1 | station |  We meet there. ", output: "1: ok\nok 1 of 1", note: '編號、原文和句子前後的空白不算' },
        { kind: 'edge', input: "w1 meet\n\nw1 |  | We meet.", output: "1: does not say it\nok 0 of 1", note: '寫了編號卻沒有寫根據的原文，不能算通過' },
        { kind: 'edge', input: "w1 meet at the station", output: "ok 0 of 0", note: '沒有任何句子' },
        { kind: 'edge', input: "w1 meet at the station\nd2 insurance is 150 dollars\n\nw1 | 150 dollars | The fee is 150.", output: "1: does not say it\nok 0 of 1", note: '原文在另一筆裡，不在它附的那一筆' },
        { kind: 'edge', input: "w1 meet\n\nw1 | meet | We meet.\n", output: "1: ok\nok 1 of 1", note: '輸入最後多一個換行，不能多算一句' },
        { kind: 'error', input: "w1 meet\n\nw1 | meet", output: "1: bad line\nok 0 of 1", note: '少了一欄，這一行不能判斷' },
        { kind: 'error', input: "w1 meet\n\nd9 | meet | We meet.\n | | It is sunny.\nw1 | meet | We meet.", output: "1: not looked up\n2: no source\n3: ok\nok 1 of 3", note: '沒有取回過的編號、沒有出處，和通過的各一句' },
      ],
      hints: ['用字典記下編號對應的原文。', '`line.split("|")` 之後，用 `strip()` 去掉前後的空白。', '空字串在任何字串裡都找得到，所以要先檢查根據的原文是不是空的。'],
      solution: { Python: code`import sys

lines = sys.stdin.read().splitlines()
split = lines.index("") if "" in lines else len(lines)
sources = {}
for line in lines[:split]:
    name, _, text = line.partition(" ")
    sources[name] = text

verdicts = []
for number, line in enumerate(lines[split + 1:], 1):
    parts = [part.strip() for part in line.split("|")]
    if len(parts) != 3:
        verdict = "bad line"
    elif not parts[0]:
        verdict = "no source"
    elif parts[0] not in sources:
        verdict = "not looked up"
    elif not parts[1] or parts[1] not in sources[parts[0]]:
        verdict = "does not say it"
    else:
        verdict = "ok"
    verdicts.append(verdict)
    print(f"{number}: {verdict}")
print(f"ok {verdicts.count('ok')} of {len(verdicts)}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ag10-q-what', prompt: '固定查一次的 RAG，和 Agentic RAG 最主要的差別是什麼？',
      options: ['Agentic RAG 把所有文件都放進同一個提示，所以不再需要檢索', '模型決定要不要查、查哪裡、夠不夠', 'Agentic RAG 一定比較準，所以每一題都該用它', '固定查一次的 RAG 沒有辦法在回答裡附上出處'],
      answer: 1, explanation: '差別在誰決定。固定的流程每題都查一次；Agentic RAG 把查變成工具，由模型決定要不要查、查哪裡、夠不夠。它不一定比較準，也比較貴。',
    },
    {
      id: 'ag10-q-tool', prompt: '要知道「第三梯次還有幾個名額？」，哪一個工具最適合？',
      options: ['用相似度搜尋社團文件，取最像的兩段', '先查公告網頁，看有沒有人提到名額', '把全部文件放進提示，請模型自己去找出來', '讀資料表的名額那一格'],
      answer: 3, explanation: '名額是表裡的一個精確的數字，用「列/欄」讀最直接。文件裡沒有這個數字，用相似度找也只會找到相近的規定。',
    },
    {
      id: 'ag10-q-enough', prompt: '查完一次就回答，不判斷資料夠不夠，最容易發生什麼事？',
      options: ['只查到一部分，卻寫成完整的答案', '查詢一定會失敗，而且會當掉', '模型的參數會被查到的資料改掉', '出處編號全部消失，答案沒有出處'],
      answer: 0, explanation: '例如只查到報名費，沒有查到保險費，也照樣算出一個總數。少了判斷，缺的那一塊就沒有人發現。',
    },
    {
      id: 'ag10-q-rewrite', prompt: 'Agent 問「第三梯次/人數」，資料表回「查無『人數』這一欄」。下一輪最合理的做法是什麼？',
      options: ['用同樣的問法再問一次，看會不會不一樣', '直接回答名額是 0，因為查無資料', '改問「第三梯次/名額」', '放棄資料表，改查公告網頁看看有沒有'],
      answer: 2, explanation: '錯誤訊息說明了問題在欄名。用同樣的問法只會得到同樣的結果；放棄資料表，數字就更找不到了。',
    },
    {
      id: 'ag10-q-stop', prompt: '多輪檢索為什麼一定要設最多的次數？',
      options: ['讓模型比較有信心，答案寫得比較肯定', '不管判斷對不對，次數用完就停', '因為資料表最多只有三列，查多了沒有用', '讓每次查詢都一定找得到想要的資料'],
      answer: 1, explanation: '判斷夠不夠的是模型，它可能一直覺得不夠。每多查一次，輸入也跟著變長，沒有上限的迴圈，費用也沒有上限。',
    },
    {
      id: 'ag10-q-cite', prompt: '答案的某一句附了 `[d2]`。`d2` 這次取回過，可是那一筆沒有寫這句話。程式查證的結果是什麼？',
      options: ['通過，因為編號存在', '沒有寫出處', '沒有這個編號的段落', '那一段沒有這樣寫'],
      answer: 3, explanation: '有編號、也取回過，所以不是前兩種錯誤；它有的是原文不符。編號正確，只代表有那一筆，不代表那一筆真的這樣寫。',
    },
    {
      id: 'ag10-q-stale', prompt: '程式查證出處「通過」，代表什麼？',
      options: ['那一筆真的有這句話，是不是現在有效要另外看', '這句話一定是真的，可以放心引用', '模型沒有用到自己的記憶，只靠查到的資料', '這是最新的資料，不會是舊的規定'],
      answer: 0, explanation: '程式只能比對原文。舊的規定也可以通過查證，所以資料要標日期，也要選對工具。',
    },
    {
      id: 'ag10-q-when', prompt: '社團只有一份規定文件，每個問題的答案都在其中一兩段。哪個做法比較合適？',
      options: ['一定要用 Agentic RAG，因為比較新', '讓模型自己上網找', '固定查一次就可能夠了，不用多花次數', '每個問題都查五次，再取最多的答案'],
      answer: 2, explanation: 'Agentic RAG 多了判斷與重試，也多了 token 與時間。問題都落在同一份文件時，固定查一次又簡單又便宜。',
    },
  ],
  agents: {
    rounds: [COMPARE, ROUNDS, SOURCES],
    exercises: [
      {
        id: 'ag10-p-count', kind: 'table', title: '練習一：數一數',
        statement: '用「同一批問題，查一次和讓 Agent 決定」（預設設定）核對前兩格，用「查不到的時候，換個問法再查」核對後三格。沒有提到的設定都用預設值。',
        blanks: [
          { id: 'fixed', label: '固定查一次，八題答對幾題', query: { of: 'rounds-right', explorer: 'ag10-compare', way: 'fixed' }, answer: 2 },
          { id: 'looks', label: 'Agent 八題一共查幾次', query: { of: 'rounds-searches', explorer: 'ag10-compare', way: 'agent' }, answer: 12 },
          { id: 'tokens', label: '「第三梯次還有幾個名額？」，Agent 用了幾個 token', query: { of: 'rounds-tokens', explorer: 'ag10-rounds', way: 'agent', question: 'seats' }, answer: 383 },
          { id: 'same', label: '改成用同樣的問法再查：八題答對幾題', query: { of: 'rounds-right', explorer: 'ag10-rounds', way: 'agent', settings: { rewrite: false } }, answer: 6 },
          { id: 'why', label: '「遊覽車的司機叫什麼名字？」（預設），Agent 為什麼停', query: { of: 'rounds-stop', explorer: 'ag10-rounds', question: 'driver' }, answer: STOPS[3], options: STOPS },
        ],
        hints: ['「答對幾題」在探索器下方的表格，最後一列。', '用同樣的問法，有三題要查到最多的次數才停：名額、退費和司機。'],
        explanation: '固定查一次只有「冬天爬雪山要帶什麼裝備？」和翻譯那題答對。Agent 八題共查 12 次。名額那題查 2 次、問模型 3 次，共 383 個 token。用同樣的問法再查，名額、退費和司機三題各查 4 次，到了最多的次數都沒有查到。司機的資料本來就沒有，照實說查不到就是答對；名額和退費其實有資料，所以算錯，只答對 6 題。預設的設定會換問法，司機那題兩種問法都查不到，就停了。',
        mistakes: [
          { answer: { fixed: '8', looks: '12', tokens: '383', same: '6', why: STOPS[3] }, why: '把 Agent 的題數當成固定查一次的題數。' },
          { answer: { fixed: '2', looks: '8', tokens: '383', same: '6', why: STOPS[3] }, why: '8 次是固定查一次的次數；Agent 有的題要查兩次。' },
          { answer: { fixed: '2', looks: '12', tokens: '383', same: '8', why: STOPS[3] }, why: '改成同樣的問法，改不了欄名，名額那題就查不到了。' },
          { answer: { fixed: '2', looks: '12', tokens: '383', same: '6', why: STOPS[4] }, why: '司機那題只有兩種問法，用完就停，沒有到最多的 4 次。' },
        ],
      },
      {
        id: 'ag10-p-tool', kind: 'classify', title: '練習二：該查哪裡',
        statement: '山友社的助理收到下面的要求。每一個要先用哪個工具？',
        categories: ['查社團文件', '讀梯次表', '看公告網頁', '不用查'],
        items: [
          { id: 'shoes', text: '雪山的路線可以穿什麼鞋？', answer: 0, why: '長期不變的裝備規定，寫在文件裡。' },
          { id: 'price', text: '第二梯次的報名費是多少？', answer: 1, why: '每個梯次的費用在資料表，用「列/欄」讀。' },
          { id: 'lot', text: '這個週六登山口的停車場開不開？', answer: 2, why: '這是最近的公告，會變，規定文件裡不會有。' },
          { id: 'english', text: '請把「集合時間」翻成英文。', answer: 3, why: '模型自己就做得到，不需要任何資料。' },
          { id: 'bag', text: '背包最重可以背多重？', answer: 0, why: '背包的規定，寫在文件裡。' },
          { id: 'left', text: '第一梯次還有名額嗎？', answer: 1, why: '名額是資料表裡的數字。' },
          { id: 'rain', text: '這個週六的降雨機率是多少？', answer: 2, why: '天氣預報是最近的消息，在公告網頁。' },
        ],
        hints: ['先問：資料會不會變？是不是一個精確的數字？', '不用資料也做得到的，不要查。'],
        explanation: '長期不變的規定查文件，精確的數字讀資料表，最近的消息看公告，翻譯不用查。每個要求先選對地方，後面才有判斷夠不夠的問題。',
        mistakes: [
          { answer: { shoes: '0', price: '0', lot: '2', english: '3', bag: '0', left: '1', rain: '2' }, why: '報名費在資料表，文件裡沒有每個梯次的價格。' },
          { answer: { shoes: '0', price: '1', lot: '0', english: '3', bag: '0', left: '1', rain: '2' }, why: '停車場開不開是最近的消息，規定文件不會隨時更新。' },
          { answer: { shoes: '0', price: '1', lot: '2', english: '0', bag: '0', left: '1', rain: '2' }, why: '翻譯不需要資料，查了只是多花 token。' },
        ],
      },
      {
        id: 'ag10-p-judge', kind: 'table', title: '練習三：不判斷夠不夠',
        statement: '用「查不到的時候，換個問法再查」，把「查完一次以後」改成直接回答，核對下面四格。沒有提到的設定都用預設值。',
        blanks: [
          { id: 'right', label: '八題答對幾題', query: { of: 'rounds-right', explorer: 'ag10-rounds', way: 'agent', settings: { judge: false } }, answer: 3 },
          { id: 'looks', label: '八題一共查幾次', query: { of: 'rounds-searches', explorer: 'ag10-rounds', way: 'agent', settings: { judge: false } }, answer: 7 },
          { id: 'cost', label: '「第三梯次的報名費加保險費，一共多少元？」的結果', query: { of: 'rounds-outcome', explorer: 'ag10-rounds', way: 'agent', question: 'cost', settings: { judge: false } }, answer: OUTCOMES[1], options: OUTCOMES },
          { id: 'driver', label: '「遊覽車的司機叫什麼名字？」的結果', query: { of: 'rounds-outcome', explorer: 'ag10-rounds', way: 'agent', question: 'driver', settings: { judge: false } }, answer: OUTCOMES[2], options: OUTCOMES },
        ],
        hints: ['不判斷時，每一題只查第一次。', '答對的是只需要查一次的題目，和不用查的題目。'],
        explanation: '不判斷，每題最多查一次：七題要查，一題不用，共 7 次。只有一次就查齊的 2 題和不用查的 1 題答對。報名費和保險費只查到前者，就照樣回答。司機一項也沒有查到，卻寫出一個名字，兩種都是錯的。',
        mistakes: [
          { answer: { right: '8', looks: '7', cost: OUTCOMES[1], driver: OUTCOMES[2] }, why: '不判斷時，需要查兩次或要換問法的題目都會答錯。' },
          { answer: { right: '3', looks: '12', cost: OUTCOMES[1], driver: OUTCOMES[2] }, why: '12 次是判斷夠不夠的做法。不判斷，每一題只查第一次。' },
          { answer: { right: '3', looks: '7', cost: OUTCOMES[0], driver: OUTCOMES[2] }, why: '只查到報名費，缺保險費，這不能算答對。' },
          { answer: { right: '3', looks: '7', cost: OUTCOMES[1], driver: OUTCOMES[4] }, why: '司機的資料沒有，不判斷的做法不會說「資料裡沒有」，它照樣回答。' },
        ],
      },
      {
        id: 'ag10-p-ask', kind: 'choice', title: '練習四：改寫以後問什麼',
        statement: '用「查不到的時候，換個問法再查」，選「下雨不能去的話，繳的錢拿得回來嗎？」。Agent 第 2 次查文件，問的是哪一句？',
        query: { of: 'rounds-ask', explorer: 'ag10-rounds', question: 'refund', round: 2 },
        options: ['下雨不能去的話，繳的錢拿得回來嗎？', '出發前取消 退費', '第三梯次/名額', '保險費多少元'], answer: 1,
        hints: ['第 1 次用的是原來的問題，沒有取回退費規定。', '第 2 次的問法用的是資料裡的字：取消、退費。'],
        explanation: '原來的問題取回天氣規定和保險規定。第 2 次改成「出發前取消 退費」，用的是退費規定裡的字，所以取回退費規定。',
        mistakes: [
          { answer: { choice: '0' }, why: '這是第 1 次的問法。Agent 查不到，才換。' },
          { answer: { choice: '2' }, why: '這是資料表的問法，退費規定在文件裡。' },
        ],
      },
    ],
  },
};
