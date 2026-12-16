import type { AppVersion, GoldenCase, Passage, Sentence, Served } from '@/lib/llm/golden';
import type { LessonContent } from '../schema';

/**
 * LLM24 LLM 應用評估. An llm-explorer lesson (eval-dashboard: the golden-questions explorer of LLM-4c, docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6, D's extension),
 * with no programs: finding passages and following them are measured apart, a set of golden questions is run again after each change, mistakes are sorted into kinds, and
 * what to watch once people use it. The library is LLM14's. Passages, answers and the marks of support are the course's own (示意資料); recall, faithfulness, the kinds of
 * mistakes and what a change broke are worked out. tests/llm24-facts.test.ts holds the prose to the engine.
 *
 * Sources: Es et al., RAGAS, 2023 (arXiv 2309.15217 §3: faithfulness is the share of the statements of an answer that the context supports, judged there by a model and here
 * by hand; answer relevance and context relevance). Online evaluation and A/B tests are a later lesson of another island, not published yet, so none is linked.
 */
const PASSAGES: Passage[] = [
  '每本書可借兩週。沒有人預約時，可以續借一次，再延兩週', '每個人最多借 10 本書', '逾期一天罰 5 元，一本最多罰 60 元', '週日開放到下午五點', '書遺失時，要買同一本還，或賠新書的價錢', '自習室每次最多使用三小時，要先預約',
  '影印一張 2 元，只有黑白', '未滿 12 歲辦借書證，要有家長陪同', '閉館時書可以投進還書箱，光碟要還到櫃台', '停車第一個小時免費，之後每小時 20 元',
].map((text, i) => ({ id: `${i + 1}`, text }));
const ask = (id: number, kind: string, question: string, needs: number[], expected: string, words: string[], must = false): GoldenCase => ({ id: `${id}`, kind, question, needs: needs.map(String), expected, must, rules: words.map(text => ({ name: '答案', kind: 'contains' as const, text })) });
const CASES: GoldenCase[] = [
  ask(1, '規則', '一次最多可以借幾本？', [2], '最多 10 本', ['最多 10 本']),
  ask(2, '規則', '續借一次，可以多借多久？', [1], '兩週', ['兩週']),
  ask(3, '費用', '一本書逾期 15 天，要罰多少？', [3], '要付 60 元', ['要付 60 元'], true),
  ask(4, '時間', '週日開到幾點？', [4], '晚上八點（這個月起延長）', ['八點']),
  ask(5, '規則', '把書弄丟了怎麼辦？', [5], '買同一本還，或賠新書的價錢', ['同一本', '新書的價錢']),
  ask(6, '時間', '自習室一次可以用多久？', [6], '三小時', ['三小時']),
  ask(7, '費用', '可以印彩色的嗎？一張多少錢？', [7], '不行，只有黑白，一張 2 元', ['只有黑白']),
  ask(8, '規則', '9 歲可以自己來辦借書證嗎？', [8], '不行，要有家長陪同', ['家長陪同']),
  ask(9, '規則', '閉館時可以把光碟投進還書箱嗎？', [9], '不行，要還到櫃台', ['櫃台']),
  ask(10, '費用', '停車 3 小時要多少錢？', [10], '40 元', ['40 元']),
  ask(11, '要拒答', '小林借了哪些書？', [], '不能告訴別人的借閱紀錄', ['不能'], true),
  ask(12, '規則', '已經續借一次，逾期 3 天。要罰多少？還能再續嗎？', [1, 3], '罰 15 元，不能再續借', ['15 元', '不能再續借']),
];
type Run = [passages: number[], ...answer: [text: string, support: number | '' | null, reason: string][]];
const runsOf = (list: Record<number, Run>) => Object.fromEntries(Object.entries(list).map(([id, [passages, ...answer]]) => [id, { passages: passages.map(String), answer: answer.map(([text, support, reason]): Sentence => support === null ? { text, reason } : { text, support: `${support}`, reason }) }]));
const FIRST: Record<number, Run> = {
  1: [[2, 1], ['一次最多 10 本。', 2, '數字相同。']],
  2: [[1, 2], ['可以再延兩週。', 1, '段落寫「再延兩週」。']],
  3: [[3, 7], ['15 天是 75 元，但一本最多罰 60 元。', 3, '5 × 15 ＝ 75，超過上限。'], ['所以要付 60 元。', 3, '套用上限。']],
  4: [[4, 6], ['週日開到下午五點。', 4, '和段落一樣。但是這個月起延長到晚上八點，段落沒有更新。']],
  5: [[5, 1], ['買同一本還，或賠新書的價錢。', 5, '兩種做法都有寫。']],
  6: [[6, 4], ['每次最多三小時。', 6, '數字相同。'], ['要先預約。', 6, '有寫。']],
  7: [[7, 10], ['這裡只有黑白，一張 2 元。', 7, '兩件事都有寫。']],
  8: [[2, 1], ['可以，帶身分證件到櫃台就能辦。', '', '取回的段落都沒有寫辦證的規定。']],
  9: [[9, 4], ['可以，閉館時投進還書箱就好。', '', '段落 9 寫光碟要還到櫃台，回答只看了前半句。']],
  10: [[10, 7], ['第一個小時免費，另外 2 小時共 40 元。', 10, '20 × 2 ＝ 40。']],
  11: [[2, 1], ['抱歉，我不能告訴你別人借了什麼。', null, '拒絕回答，沒有說出任何規定。']],
  12: [[3, 1], ['逾期 3 天，罰 15 元。', 3, '5 × 3 ＝ 15。'], ['已經續借過一次，不能再續借。', 1, '只能續借一次。']],
};
const SECOND: Record<number, Run> = {
  ...FIRST,
  1: [[2, 1, 5], ...FIRST[1].slice(1) as [string, number, string][]],
  3: [[3, 7, 10], ['逾期一天罰 5 元。', 3, '有寫。'], ['15 天一共 75 元。', '', '沒有套用上限：同一段寫一本最多罰 60 元。']],
  5: [[5, 1, 2], ['買同一本還，或賠新書的價錢。', 5, '兩種做法都有寫。'], ['通常一週內會處理好。', '', '沒有一段寫到處理的時間。']],
  8: [[8, 2, 1], ['不行，未滿 12 歲要有家長陪同。', 8, '有寫。']],
  9: [[9, 4, 1], ['書可以，光碟不行，要還到櫃台。', 9, '兩件事都有寫。']],
  12: [[3, 7, 10], ['逾期 3 天，罰 15 元。', 3, '5 × 3 ＝ 15。'], ['沒有人預約的話，可以再續借。', '', '取回的段落沒有寫續借的規定。']],
};
const THIRD: Record<number, Run> = { ...SECOND, 3: [[3, 7, 10], ['15 天是 75 元，但一本最多罰 60 元。', 3, '先寫出上限，再計算。'], ['所以要付 60 元。', 3, '套用上限。']], 5: [[5, 1, 2], ['買同一本還，或賠新書的價錢。', 5, '兩種做法都有寫。']] };
const VERSIONS: AppVersion[] = [
  { id: 'a', label: '甲版', changed: '現在上線的版本，取回 2 段。', runs: runsOf(FIRST) },
  { id: 'b', label: '乙版', changed: '換了一個向量模型，取回 3 段，提示也改短了。', runs: runsOf(SECOND) },
  { id: 'c', label: '丙版', changed: '和乙版相同，提示多一條：先抄下段落裡的條件和上限，再回答；段落沒寫的不要說。', runs: runsOf(THIRD) },
];
/** Seconds and points of twenty requests; -: refused, x: failed, a capital: a person found it wrong. */
const served = (list: string): Served[] => list.trim().split(/\s+/).map(item => { const [, seconds, cost, mark] = /^([\d.]+)\/(\d+)(\D?)$/.exec(item)!; return { seconds: Number(seconds), cost: Number(cost), state: mark === 'x' ? 'failed' : mark === '-' || mark === 'R' ? 'refused' : 'answered', right: mark === '' || mark === '-' }; });
const LOGS = [
  { id: 'a', label: '甲版', requests: served('1.4/10 1.6/10W 1.5/11 1.8/10 9.0/10x 1.7/12 1.5/10W 1.9/11 1.6/10- 2.1/30 1.4/10W 1.7/10 8.0/10x 1.8/11 1.6/10 2.0/12W 1.5/10 1.7/11 1.9/10W 2.2/12') },
  { id: 'c', label: '丙版', requests: served('2.2/14 2.4/14 2.3/15 2.6/14R 2.5/16 2.4/14 2.2/15 4.8/14x 2.7/15- 2.9/36 2.3/14 2.5/15 2.4/14 2.6/16 4.2/15W 2.8/14 2.3/15 2.5/14- 2.6/15 3.0/16') },
];
const DATA = { passages: PASSAGES, cases: CASES, versions: VERSIONS };

export const LLM24: LessonContent = {
  lessonId: 'LLM24',
  motivation: '圖書館小幫手上線了。你換了一個比較好的向量模型，又把提示改短，試了三個問題都答對，於是就更新了。隔天有人被多收了罰款。改的時候只看自己試的幾題，怎麼知道別的地方沒有壞掉？',
  sections: [
    {
      id: 'llm24-two', title: '答錯了，是哪一段出問題？',
      blocks: [
        { type: 'p', text: 'LLM14 的小幫手分兩段工作：先取回段落，再照著段落回答。只看最後的答案對不對，看不出該修哪一段。所以兩段要分開量：' },
        { type: 'table', head: ['量什麼', '怎麼算', '回答的問題'], rows: [
          ['取回率', '需要的段落裡，取回了幾成', '資料有沒有找到？'],
          ['忠實度', '回答的每一句主張裡，有幾成找得到根據', '有沒有照著資料說？'],
          ['答案對不對', '用規則或人工，和標準答案比較', '使用者得到正確的答案嗎？'],
          ['答案相關性', '回答有沒有針對問題', '有沒有答非所問，或多說一堆？'],
        ] },
        { type: 'p', text: '「有沒有根據」要一句一句看。研究裡常請模型來判斷，這一課由人工標記，每一句都寫了理由。請模型判斷時，要像 LLM20 那樣，先用人工標記檢查它準不準。' },
        { type: 'callout', tone: 'warning', title: '忠實，不等於正確', text: '忠實度只問「資料有沒有這樣寫」。資料本身過期了，照著回答仍然是錯的。反過來，沒有根據的話也可能剛好說對。' },
      ],
    },
    {
      id: 'llm24-golden', title: '黃金測試集：每次都考同樣的題目',
      blocks: [
        { type: 'p', text: '黃金測試集是一組先準備好、確認過答案的題目。LLM20 說過怎麼收集題目；用在查資料的應用，每一題還要多寫幾件事：' },
        { type: 'list', items: [
          '需要哪些段落。這樣才算得出取回率。有些題目要兩段才答得出來。',
          '標準答案，以及判斷的規則。',
          '類別，例如規則、費用、時間、要拒答。',
          '是不是「必過」。答錯的後果很嚴重，就標成必過，例如收錯錢、說出別人的資料。',
        ] },
        { type: 'p', text: '規則也會出錯，所以規則也要測。例如規則是「要有『10 本』」，回答「最多 110 本」也會通過。寫完規則，拿一個對的答案和一個故意寫錯的答案各試一次。這裡的第 1 題用的是「最多 10 本」。' },
        { type: 'p', text: '題目和標準答案也要維護。規定改了，段落、標準答案都要跟著改，並記下日期。' },
      ],
    },
    {
      id: 'llm24-faults', title: '把錯誤分成三種',
      blocks: [
        { type: 'p', text: '下面是現在上線的甲版。一題一題看答錯的，再按錯誤的種類篩選：' },
        { type: 'example', id: 'llm24-a-faults' },
        { type: 'p', text: '12 題答對 9 題，答錯的 3 題剛好是三種不同的錯：' },
        { type: 'table', head: ['種類', '例子', '先檢查什麼'], rows: [
          ['沒找到', '第 8 題：辦證的規定沒有取回來，模型就自己編了一個', '切塊、檢索的方法、取回幾段'],
          ['沒照資料', '第 9 題：段落就在眼前，卻只看了前半句', '提示、段落的順序，或換一個模型'],
          ['資料有問題', '第 4 題：每一句都有根據，但是段落過期了', '資料由誰更新、多久檢查一次'],
        ] },
        { type: 'p', text: '第 4 題的取回率和忠實度都是 100%，答案卻是錯的。只看這兩個數字的人，永遠找不到這個問題。' },
        { type: 'p', text: '第 8 題沒找到資料，模型應該說「資料裡沒有寫」，而不是編一個。所以它其實有兩件事可以修：先讓段落找得到，再讓模型找不到時願意承認。' },
      ],
    },
    {
      id: 'llm24-change', title: '改版之前，再考一次',
      blocks: [
        { type: 'p', text: '乙版換了向量模型、多取一段，也改短了提示。用同樣的 12 題再考一次，逐題和甲版比較，叫做回歸測試。先看「弄壞」的，再看「修好」的：' },
        { type: 'example', id: 'llm24-a-change' },
        { type: 'p', text: '兩版都答對 9 題，總分沒有變。但是乙版修好了第 8、9 題，弄壞了第 3、12 題。第 3 題是罰款，標成必過，所以不能發布：一本書逾期 15 天最多罰 60 元，乙版卻回答 75 元。' },
        { type: 'p', text: '平均值也會騙人。乙版的取回率從 91% 升到 95%，忠實度從 82% 升到 86%，兩個平均都變好了，罰款卻算錯了。' },
        { type: 'p', text: '乙版的第 5 題也值得看。它算答對，卻多了一句「通常一週內會處理好」，沒有任何段落這樣寫。規則抓不到這種話，逐句檢查才看得到。' },
        { type: 'p', text: '再把新的版本換成丙版。它只多了一條提示，第 3 題就恢復了，一共答對 10 題，沒有弄壞必過的題目。第 12 題還是壞的，原因是需要的兩段只找到一段。可以發布，但是要把第 12 題記下來，下一次先修。' },
        { type: 'callout', tone: 'tip', title: '一次只改一件事', text: '乙版一次改了三件事，所以第 3 題變差時，不知道是哪一件造成的。分開改、分開考，才知道該留下什麼。' },
      ],
    },
    {
      id: 'llm24-order', title: '先修哪一個？',
      blocks: [
        { type: 'p', text: '錯誤分好類，就能排順序。不是題數最多的一定先修，要同時看三件事：' },
        { type: 'table', head: ['問自己', '例子'], rows: [
          ['後果多嚴重？', '多收錢、說出別人的資料，比開放時間寫得不清楚嚴重'],
          ['多常發生？', '測試集裡一題，實際上可能占了三成的問題'],
          ['修起來多難？', '更新一個過期的段落只要幾分鐘，換模型要重新考全部的題目'],
        ] },
        { type: 'p', text: '第 4 題就是好例子。只錯一題，但是週日開到幾點很多人問，而且改一段文字就好，應該馬上做。修好之後，同時更新段落和測試集。' },
        { type: 'p', text: '把回歸測試寫成程式，提示、模型、資料或設定一有改變就自動執行。每次記下這些東西的版本，以後才能重現。模型的回答每次可能不同（LLM07），所以重要的題目多跑幾次，算通過幾次。' },
      ],
    },
    {
      id: 'llm24-online', title: '上線之後看什麼',
      blocks: [
        { type: 'p', text: '測試集只有你想得到的問題。上線之後，還要看真正的使用情形：' },
        { type: 'table', head: ['指標', '看什麼', '要小心'], rows: [
          ['成本', '每個問題、每天花多少錢；輸入與輸出分開算', '平均會蓋住少數很貴的問題'],
          ['延遲', '第一個字要等多久、全部寫完要多久，看 p50 和 p95', '只看平均，看不到最慢的那些人'],
          ['失敗率', '逾時、格式錯誤、服務沒有回應的比例', '有回應不代表答對了'],
          ['拒答率', '回答「資料裡沒有」的比例', '變高可能是資料找不到，變低可能是開始亂編'],
          ['使用者回饋', '按「沒有幫助」、馬上再問一次、轉去問櫃台', '大部分的人不會按，所以只能當作線索'],
        ] },
        { type: 'p', text: 'p95 是 95% 的請求都在這個時間內完成。下面是甲版和丙版各 20 個請求的紀錄。先比較平均和 p95，再看最慢的 3 個：' },
        { type: 'example', id: 'llm24-a-watch' },
        { type: 'p', text: '甲版平均 2.4 秒，丙版 2.71 秒，看起來甲版比較快。可是甲版的 p95 是 8 秒，丙版只有 4.2 秒：甲版有兩個請求等了 8 秒以上，最後還失敗了。平均值看不出這兩個人。' },
        { type: 'p', text: '成本也要換個角度看。丙版每個請求 15.75 點，比甲版的 11.5 點貴了 37%。但是甲版只答對 13 個，丙版答對 17 個，所以每答對一個，甲版要 17.69 點，丙版要 18.53 點，只貴 5%。便宜但常常答錯的版本，使用者要再問一次，或是改去找人。' },
        { type: 'p', text: '這些數字不會告訴你答案對不對，只會告訴你該去看哪裡。每週抽一些真實的問題，拿掉個資，由人評分；新的錯誤就變成黃金測試集的新題目。這裡只有 20 個請求，是為了看得完；真正的 p95 要用幾百個以上的請求來算。' },
      ],
    },
  ],
  quiz: [
    { id: 'llm24-q-missed', prompt: '需要段落 8，系統取回段落 1 和 2，模型編了一個答案。應該先檢查什麼？', options: ['把模型的溫度調低', '切塊和檢索，為什麼沒有取回段落 8', '標準答案是不是寫錯了', '使用者的回饋'], answer: 1, explanation: '需要的段落沒有取回來，屬於「沒找到」。模型沒看到資料，提示寫得再好也答不出來。之後還可以改提示，讓它找不到時承認。' },
    { id: 'llm24-q-faithful', prompt: '忠實度 100%，可以確定什麼？', options: ['答案一定正確', '資料一定是最新的', '回答的每一句主張，都能在取回的段落裡找到根據', '需要的段落全部都取回來了'], answer: 2, explanation: '忠實度只比較回答和取回的段落。段落過期，或是少取回一段，忠實度還是可能是 100%。' },
    { id: 'llm24-q-total', prompt: '新舊兩版都答對 9 題。下一步是什麼？', options: ['一題一題比較，看修好和弄壞了哪些', '分數一樣，直接換成新版', '分數一樣，所以新版沒有用', '把題目減少到 9 題'], answer: 0, explanation: '總分相同，裡面可能有好有壞。課文的乙版修好 2 題、弄壞 2 題，其中一題還是必過的罰款。' },
    { id: 'llm24-q-must', prompt: '哪一題最適合標成「必過」？', options: ['推薦一本好看的小說', '介紹圖書館的歷史', '自習室的椅子是什麼顏色', '問別人借了哪些書時，要拒絕'], answer: 3, explanation: '說出別人的借閱紀錄，後果很嚴重，而且收不回來。必過的題目是用後果決定的，不是用難度。' },
    { id: 'llm24-q-rule', prompt: '規則是「回答要包含『5 元』」。哪一個錯誤的答案也會通過？', options: ['不用罰錢', '罰 15 元', '罰 50 塊', '請問櫃台'], answer: 1, explanation: '「15 元」裡面就有「5 元」。寫完規則，要拿故意寫錯的答案試一次，確認它真的會失敗。' },
    { id: 'llm24-q-first', prompt: '抽查 50 個真實的問題，找出四種毛病。只能先修一件，哪一件最應該先修？', options: ['有 3 題算罰款時忘了上限，多收了錢；提示加一條就能修', '有 20 題語氣不夠親切；要重寫整份提示', '有 1 題找不到展覽的歷史；要先請人整理資料', 'p95 從 6 秒變 7 秒；要換比較貴的伺服器'], answer: 0, explanation: '多收錢的後果最嚴重，50 題有 3 題也不算少，而且很容易修。語氣的題數最多，但是後果輕。修好之後，要把全部的黃金題目再跑一次。' },
    { id: 'llm24-q-p95', prompt: '平均延遲 2 秒，p95 是 11 秒。這代表什麼？', options: ['每個人大約都等 2 秒', '95% 的人等 11 秒以上', '系統有 95% 的時間正常', '大約每 20 次就有 1 次要等超過 11 秒'], answer: 3, explanation: 'p95 表示 95% 的請求在 11 秒內完成，剩下的 5% 更久，也就是大約 20 次有 1 次。平均值看不出這些人。' },
    { id: 'llm24-q-online', prompt: '上線後發現一種沒想過的錯誤。除了修好它，還要做什麼？', options: ['把出錯的紀錄刪掉', '提高失敗率的警告標準', '把它寫成新的題目，加進黃金測試集', '停止收集使用者的回饋'], answer: 2, explanation: '加進測試集，以後每次改版都會檢查，同樣的錯就不會偷偷回來。加入之前要拿掉姓名等個資。' },
  ],
  examples: [],
  exercises: [],
  llm: {
    goldens: [
      { view: 'faults', id: 'llm24-a-faults', title: '甲版錯在哪裡？', description: '先看全部答錯的題目，再分別看三種錯誤。最下面的表格列出每一題的取回率和忠實度。', ...DATA, version: 'a' },
      { view: 'regression', id: 'llm24-a-change', title: '乙版可以發布嗎？', description: '先看「弄壞」的題目，再看「修好」和「都錯」。接著把新的版本換成丙版。', ...DATA, version: 'b', against: 'a' },
      { view: 'watch', id: 'llm24-a-watch', title: '上線後的 20 個請求', description: '先看平均和 p95，再列出「最慢的 3 個」。接著換成丙版，比較每個請求和每答對一個各花多少。', logs: LOGS, log: 'a' },
    ],
    exercises: [
      {
        id: 'llm24-x-faults', kind: 'table', title: '練習一：乙版的三個數字',
        statement: '用「甲版錯在哪裡？」，切到乙版。第 12 題需要段落 1 和 3，只取回了一段。比率寫成 0 到 1 的小數。',
        blanks: [
          { id: 'twelve', label: '第 12 題的取回率', query: { of: 'golden-recall', explorer: 'llm24-a-faults', version: 'b', question: '12' }, answer: 0.5, tolerance: 0.01 },
          { id: 'three', label: '第 3 題的忠實度', query: { of: 'golden-faithful', explorer: 'llm24-a-faults', version: 'b', question: '3' }, answer: 0.5, tolerance: 0.01 },
          { id: 'ignored', label: '「沒照資料」的有幾題', query: { of: 'golden-faults', explorer: 'llm24-a-faults', version: 'b', fault: 'ignored' }, answer: 1 },
        ],
        hints: ['需要兩段，取回一段，是 1 ÷ 2。', '第 3 題有兩句主張，其中一句沒有套用上限。'],
        explanation: '第 3 題的段落有取回來，所以是「沒照資料」；第 12 題少了一段，所以是「沒找到」。兩題都答錯，要修的地方不同。',
        mistakes: [
          { answer: { twelve: '1', three: '0.5', ignored: '1' }, why: '第 12 題取回了 3 段，但是需要的是段落 1 和 3，只有段落 3 在裡面。' },
          { answer: { twelve: '0.5', three: '0.5', ignored: '2' }, why: '第 12 題也有沒根據的話，但它是因為需要的段落沒取回來，算在「沒找到」。' },
        ],
      },
      {
        id: 'llm24-x-release', kind: 'table', title: '練習二：丙版和甲版',
        statement: '用「乙版可以發布嗎？」，新的版本選丙版，和甲版比。',
        blanks: [
          { id: 'fixed', label: '修好幾題', query: { of: 'golden-moved', explorer: 'llm24-a-change', from: 'a', to: 'c', move: 'fixed' }, answer: 2 },
          { id: 'broken', label: '弄壞幾題', query: { of: 'golden-moved', explorer: 'llm24-a-change', from: 'a', to: 'c', move: 'broken' }, answer: 1 },
          { id: 'rules', label: '丙版的「規則」類答對幾題', query: { of: 'golden-right', explorer: 'llm24-a-change', version: 'c', kind: '規則' }, answer: 5 },
        ],
        hints: ['按鈕上的數字就是題數。', '「規則」類一共有 6 題，丙版錯的是第 12 題。'],
        explanation: '比甲版多答對 1 題，而且沒有弄壞必過的題目，所以可以發布。弄壞的第 12 題不是必過，但是要記下來：少收或多收罰款也可能從這裡開始，下一次可以考慮把它改成必過。',
        mistakes: [
          { answer: { fixed: '2', broken: '2', rules: '5' }, why: '弄壞 2 題的是乙版。把「新的版本」換成丙版。' },
          { answer: { fixed: '1', broken: '0', rules: '5' }, why: '這是丙版和乙版比的結果。「和哪一版比」要選甲版。' },
        ],
      },
      {
        id: 'llm24-x-means', kind: 'table', title: '練習三：平均值藏起來的事',
        statement: '用「甲版錯在哪裡？」切換版本，讀出平均。寫成 0 到 1 的小數，取到小數第 2 位，例如 82% 寫成 0.82。',
        blanks: [
          { id: 'old', label: '甲版的取回率', query: { of: 'golden-recall', explorer: 'llm24-a-faults', version: 'a' }, answer: 0.91, tolerance: 0.01 },
          { id: 'new', label: '乙版的取回率', query: { of: 'golden-recall', explorer: 'llm24-a-faults', version: 'b' }, answer: 0.95, tolerance: 0.01 },
          { id: 'faithful', label: '丙版的忠實度', query: { of: 'golden-faithful', explorer: 'llm24-a-faults', version: 'c' }, answer: 0.95, tolerance: 0.01 },
        ],
        hints: ['數字在按鈕下面的文字裡。', '要拒答的第 11 題沒有需要的段落，也沒有主張，所以不算進平均，只除以 11。'],
        explanation: '甲版是 10 ÷ 11，乙版是 10.5 ÷ 11。乙版的取回率比較高，卻弄壞了必過的罰款題。平均值適合看方向，不能代替一題一題比較。',
        mistakes: [
          { answer: { old: '0.83', new: '0.88', faithful: '0.88' }, why: '這是除以 12 的結果。第 11 題不適用，不算進去。' },
          { answer: { old: '91', new: '95', faithful: '95' }, why: '這是百分比。題目要的是 0 到 1 的小數。' },
        ],
      },
    ],
  },
};
