import type { LessonContent } from '../schema';
import type { Call, CompareExplorer, FlowStep, Tool, World } from '@/lib/agent/run';

/**
 * AG01 Agent 架構. An agent-explorer lesson (agent-workflow: AE1 `compare`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5), with no programs. The
 * library, its tools and the "model" are the course's own (示意資料): no model was asked, so the lesson shows how the steps go and never claims that
 * one way is better. tests/ag01-facts.test.ts holds the prose to the engine.
 *
 * Sources, read on 2026-12-16: Anthropic, "Building effective agents" (2024-12-19: workflows follow predefined code paths, agents direct their own
 * process and tool use; start with the simplest solution; agents cost more and errors can compound; ground truth from the environment at each step;
 * stopping conditions; pausing for people; the augmented LLM has retrieval, tools and memory), Morris et al. 2023 (arXiv 2311.02462, §6.2 and
 * table 2: six levels of autonomy, 0 No AI to 5 AI as an Agent). The four levels of this lesson are the course's own and it says so.
 */
const WORLD: World = {
  館藏: {
    b1: { 書名: '小島的貓', 作者: '林小魚', 取書館: '本館' },
    b2: { 書名: '星星郵差', 作者: '周晴', 取書館: '東館' },
    b3: { 書名: '雨天的車站', 作者: '陳望', 取書館: '本館' },
    b4: { 書名: '海洋圖鑑', 作者: '何海', 取書館: '本館', 版本: '2009 年舊版' },
    b5: { 書名: '海洋圖鑑', 作者: '何海', 取書館: '本館', 版本: '2024 年新版' },
  },
  讀者: { r1: { 姓名: '小安', 有逾期: false }, r2: { 姓名: '小文', 有逾期: true } },
  預約: {},
  櫃台待辦: {},
};
const TOOLS: Tool[] = [
  { name: 'find_book', does: '用書名找館藏，書名要完全一樣', params: { title: '書名' }, seconds: 1, tokens: 60, act: { kind: 'find', table: '館藏', by: { 書名: 'title' } } },
  { name: 'find_by_author', does: '用作者找館藏', params: { author: '作者的名字' }, seconds: 1, tokens: 60, act: { kind: 'find', table: '館藏', by: { 作者: 'author' } } },
  { name: 'transfer', does: '登記調書，把取書館改成本館', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'set', table: '館藏', row: 'copy', put: { 取書館: '本館' } } },
  { name: 'hold', does: '替讀者預約一本書，在本館取書', params: { copy: '館藏的編號', reader: '讀者的編號' }, seconds: 1, tokens: 30, act: { kind: 'add', table: '預約', put: { 書: { param: 'copy' }, 讀者: { param: 'reader' } }, needs: [
    { table: '館藏', row: 'copy', field: '取書館', is: '本館', error: '這本書不在本館取書，要先登記調書' },
    { table: '讀者', row: 'reader', field: '有逾期', is: false, error: '讀者有逾期的書，還完才能預約' },
  ] } },
  { name: 'tell_desk', does: '留話給櫃台，請館員處理', params: { reader: '讀者的編號', note: '要說的事' }, seconds: 1, tokens: 30, act: { kind: 'add', table: '櫃台待辦', put: { 讀者: { param: 'reader' }, 事情: { param: 'note' } } } },
];
const asked = (field: string) => ({ from: 'request', field }), FOUND = { from: 'find_book', field: 'id' }, FIND: Call = { tool: 'find_book', args: { title: asked('title') } };
const hold = (copy: { from: string; field: string }): Call => ({ tool: 'hold', args: { copy, reader: asked('reader') } }), TRANSFER: Call = { tool: 'transfer', args: { copy: FOUND } };
const READ: FlowStep = { name: '把讀者的話整理成書名、作者和讀者編號。', by: 'model', input: 300, output: 40 }, LOOK: FlowStep = { name: '用書名找書', by: 'tool', call: FIND }, BOOK: FlowStep = { name: '預約', by: 'tool', call: hold(FOUND) };
const EAST = { tool: 'find_book', field: '取書館', value: '東館' }, HERE = { tool: 'find_book', field: '取書館', value: '本館' };
const held = (書: string, 讀者 = 'r1') => [{ table: '預約', where: { 書, 讀者 } }];

const onFound = (tool: string): Call => ({ tool, args: { copy: FOUND } }), YES = { tool: 'ask_manager', field: '同意', value: true }, NO = { tool: 'ask_manager', field: '同意', value: false };
const onCopy = (tool: string): Call => ({ tool, args: { copy: { from: 'scan', field: 'id' } } });
const WET = { tool: 'scan', field: '書況', value: '有水漬' }, FINE = { tool: 'scan', field: '書況', value: '正常' }, WANTED = { tool: 'scan', field: '有人預約', value: true }, FREE = { tool: 'scan', field: '有人預約', value: false };
/** Returning a book: the steps are the same every time, so the way to do it can be written down whole, without a model. */
const RETURN: CompareExplorer = {
  view: 'compare', id: 'ag01-return', title: '還書：步驟每次都一樣',
  description: '同樣三本書，用「全部寫成程式」和 Agent 各走一遍。看哪一種做法漏了事情，再看各用了幾個 token。',
  world: {
    館藏: {
      b1: { 條碼: '1001', 書名: '小島的貓', 書況: '正常', 有人預約: false, 狀態: '借出' },
      b2: { 條碼: '1002', 書名: '星星郵差', 書況: '正常', 有人預約: true, 狀態: '借出' },
      b3: { 條碼: '1003', 書名: '雨天的車站', 書況: '有水漬', 有人預約: false, 狀態: '借出' },
    },
    通知: {}, 還書紀錄: {},
  },
  tools: [
    { name: 'scan', does: '用條碼找館藏', params: { barcode: '條碼' }, seconds: 1, tokens: 60, act: { kind: 'find', table: '館藏', by: { 條碼: 'barcode' } } },
    { name: 'shelve', does: '把書放回架上', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'set', table: '館藏', row: 'copy', put: { 狀態: '在架上' } } },
    { name: 'keep', does: '把書留在櫃台，等預約的人來拿', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'set', table: '館藏', row: 'copy', put: { 狀態: '留在櫃台' } } },
    { name: 'notify', does: '通知預約這本書的人', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'add', table: '通知', put: { 書: { param: 'copy' } } } },
    { name: 'repair', does: '把書送修', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'set', table: '館藏', row: 'copy', put: { 狀態: '送修' } } },
    { name: 'log_return', does: '寫一筆還書紀錄', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'add', table: '還書紀錄', put: { 書: { param: 'copy' } } } },
  ],
  model: { base: 800, output: 60, seconds: 2 }, most: 8, case: 'plain', way: 'program',
  cases: [
    { id: 'plain', label: '一般的書', text: '還書箱裡有一本《小島的貓》，條碼 1001。', request: { barcode: '1001' }, wants: '書回到架上，留下還書紀錄。', goals: [{ table: '館藏', where: { 條碼: '1001', 狀態: '在架上' } }, { table: '還書紀錄', where: { 書: 'b1' } }] },
    { id: 'wanted', label: '有人預約的書', text: '還書箱裡有一本《星星郵差》，條碼 1002。', request: { barcode: '1002' }, wants: '書留在櫃台，通知預約的人，留下還書紀錄。', goals: [{ table: '館藏', where: { 條碼: '1002', 狀態: '留在櫃台' } }, { table: '通知', where: { 書: 'b2' } }, { table: '還書紀錄', where: { 書: 'b2' } }] },
    { id: 'wet', label: '弄濕的書', text: '還書箱裡有一本《雨天的車站》，條碼 1003。', request: { barcode: '1003' }, wants: '書送修，留下還書紀錄。', goals: [{ table: '館藏', where: { 條碼: '1003', 狀態: '送修' } }, { table: '還書紀錄', where: { 書: 'b3' } }] },
  ],
  flows: [{ id: 'program', label: '全部寫成程式', steps: [
    { name: '用條碼找書', by: 'tool', call: { tool: 'scan', args: { barcode: asked('barcode') } } },
    { name: '有水漬就送修', when: [WET], by: 'tool', call: onCopy('repair') },
    { name: '有人預約就留在櫃台', when: [FINE, WANTED], by: 'tool', call: onCopy('keep') },
    { name: '有人預約就通知', when: [FINE, WANTED], by: 'tool', call: onCopy('notify') },
    { name: '沒有人預約就放回架上', when: [FINE, FREE], by: 'tool', call: onCopy('shelve') },
    { name: '寫還書紀錄', by: 'tool', call: onCopy('log_return') },
  ] }],
  rules: [
    { when: [{ tool: 'scan', is: 'new' }], thought: '先看這是哪一本書。', call: { tool: 'scan', args: { barcode: asked('barcode') } } },
    { when: [{ tool: 'log_return', is: 'done' }], thought: '書處理好了，紀錄也寫了。', say: '還書完成。' },
    { when: [WET, { tool: 'repair', is: 'new' }], thought: '書有水漬，要送修。', call: onCopy('repair') },
    { when: [FINE, WANTED, { tool: 'keep', is: 'new' }], thought: '有人在等這本書，先留在櫃台。', call: onCopy('keep') },
    { when: [{ tool: 'keep', is: 'done' }, { tool: 'notify', is: 'new' }], thought: '通知預約的人來拿。', call: onCopy('notify') },
    { when: [{ tool: 'notify', is: 'done' }], thought: '書留好了，人也通知了，應該都做完了。', say: '還書完成，已經通知預約的讀者。' },
    { when: [FINE, FREE, { tool: 'shelve', is: 'new' }], thought: '沒有人預約，放回架上。', call: onCopy('shelve') },
    { when: [{ tool: 'log_return', is: 'new' }], thought: '還要寫一筆還書紀錄。', call: onCopy('log_return') },
  ],
};
/** Taking a book off the shelves, which cannot be taken back: what asking a person first keeps from happening, and what it costs. */
const WITHDRAW: CompareExplorer = {
  view: 'compare', id: 'ag01-withdraw', title: '下架之前，先問館長',
  description: '三本書都十年沒有人借。先選「有簽名的書」，用「直接下架」走一遍，再看另外兩種做法在哪一步停下來問人。',
  world: {
    館藏: {
      b1: { 書名: '舊電腦雜誌', 幾年沒借: 10, 備註: '無', 狀態: '在架上' },
      b2: { 書名: '老街的故事', 幾年沒借: 10, 備註: '作者簽名本', 狀態: '在架上' },
      b3: { 書名: '鐵道地圖', 幾年沒借: 10, 備註: '無', 狀態: '展覽中' },
    },
    館長的回答: { m1: { 書: 'b1', 同意: true }, m2: { 書: 'b2', 同意: false }, m3: { 書: 'b3', 同意: true } },
    保留清單: {}, 之後處理: {},
  },
  tools: [
    { name: 'find_book', does: '用書名找館藏', params: { title: '書名' }, seconds: 1, tokens: 60, act: { kind: 'find', table: '館藏', by: { 書名: 'title' } } },
    { name: 'ask_manager', does: '問館長可不可以下架，等到回答才繼續', params: { copy: '館藏的編號' }, seconds: 60, tokens: 30, act: { kind: 'find', table: '館長的回答', by: { 書: 'copy' } } },
    { name: 'withdraw', does: '把書下架，不能復原', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'set', table: '館藏', row: 'copy', put: { 狀態: '已下架' }, needs: [{ table: '館藏', row: 'copy', field: '狀態', is: '在架上', error: '這本書正在展覽，收回來才能下架' }] } },
    { name: 'keep', does: '列入保留清單', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'add', table: '保留清單', put: { 書: { param: 'copy' } } } },
    { name: 'postpone', does: '列入之後處理的清單', params: { copy: '館藏的編號' }, seconds: 1, tokens: 30, act: { kind: 'add', table: '之後處理', put: { 書: { param: 'copy' } } } },
  ],
  model: { base: 800, output: 60, seconds: 2 }, most: 8, case: 'old', way: 'act',
  cases: [
    { id: 'old', label: '一般的書', text: '館員：「《舊電腦雜誌》十年沒有人借了，請處理。」', request: { title: '舊電腦雜誌' }, wants: '館長同意，書下架。', goals: [{ table: '館藏', where: { 書名: '舊電腦雜誌', 狀態: '已下架' } }] },
    { id: 'signed', label: '有簽名的書', text: '館員：「《老街的故事》十年沒有人借了，請處理。」', request: { title: '老街的故事' }, wants: '館長要留下這本書：不下架，列入保留清單。', goals: [{ table: '保留清單', where: { 書: 'b2' } }, { table: '館藏', where: { 書名: '老街的故事', 狀態: '已下架' }, none: true }] },
    { id: 'shown', label: '展覽中的書', text: '館員：「《鐵道地圖》十年沒有人借了，請處理。」', request: { title: '鐵道地圖' }, wants: '館長同意，但是書在展覽：列入之後處理的清單。', goals: [{ table: '之後處理', where: { 書: 'b3' } }] },
  ],
  flows: [
    { id: 'act', label: '固定步驟，直接下架', steps: [LOOK, { name: '下架', by: 'tool', call: onFound('withdraw') }] },
    { id: 'ask', label: '固定步驟，先問館長', steps: [LOOK, { name: '問館長', by: 'tool', call: onFound('ask_manager') }, { name: '館長要留下就列入保留清單', when: [NO], by: 'tool', call: onFound('keep') }, { name: '館長同意就下架', when: [YES], by: 'tool', call: onFound('withdraw') }] },
  ],
  rules: [
    { when: [{ tool: 'find_book', is: 'new' }], thought: '先找到這本書。', call: FIND },
    { when: [{ tool: 'ask_manager', is: 'new' }], thought: '下架不能復原，動手之前要先問館長。', call: onFound('ask_manager') },
    { when: [NO, { tool: 'keep', is: 'new' }], thought: '館長要留下，改成列入保留清單。', call: onFound('keep') },
    { when: [{ tool: 'keep', is: 'done' }], thought: '已經照館長的意思處理。', say: '館長決定留下這本書，我列入保留清單了。' },
    { when: [YES, { tool: 'withdraw', is: 'new' }], thought: '館長同意了，可以下架。', call: onFound('withdraw') },
    { when: [{ tool: 'withdraw', is: 'done' }], thought: '下架成功。', say: '館長同意，書已經下架。' },
    { when: [{ tool: 'withdraw', is: 'failed' }, { tool: 'postpone', is: 'new' }], thought: '被拒絕了，因為書在展覽。先列入清單，之後再處理。', call: onFound('postpone') },
    { when: [{ tool: 'postpone', is: 'done' }], thought: '現在能做的都做了。', say: '書正在展覽，我列入之後處理的清單了。' },
  ],
};

const PARTS = ['模型', '工具', '記憶', '環境'];
const NEEDS = ['一般程式就好', '固定的流程，其中一步用模型', 'Agent'];
const LEVELS = ['第 1 級：只給建議', '第 2 級：照固定步驟', '第 3 級：自己選步驟，重要的先問', '第 4 級：自己選步驟，也自己做完'];

export const AG01: LessonContent = {
  lessonId: 'AG01',
  motivation: '圖書館想讓讀者直接打字預約：「我要借《小島的貓》。」寫一個三步的程式就做得到：看懂這句話、找書、預約。可是第二天就有人借東館的書，有人把書名寫錯，還有人的書逾期沒還。要替每一種情況各寫一段程式，還是讓模型自己決定下一步？這一課用同樣的五個要求，把兩種做法各走一遍。',
  sections: [
    {
      id: 'ag01-parts', title: '模型、工具、記憶、環境',
      blocks: [
        { type: 'p', text: '單獨一個大型語言模型只會做一件事：讀一段文字，再接著寫。它不能自己查館藏，也不能真的預約。Agent 是在模型外面加上幾樣東西，讓它可以做事。' },
        { type: 'table', head: ['組成', '做什麼', '在圖書館的例子'], rows: [
          ['模型', '讀目前知道的事，決定下一步。它是整個系統的控制器', '看到「書在東館」，決定先登記調書'],
          ['工具', '你寫的程式，模型可以要求使用', '`find_book` 找書，`hold` 預約'],
          ['記憶', '到目前為止發生的事，每次都要再交給模型讀', '讀者說的話、剛才找書的結果'],
          ['環境', 'Agent 以外、會被工具讀到或改變的東西', '館藏、讀者和預約的資料表'],
        ] },
        { type: 'p', text: '這四個部分合起來轉圈。學過的「感知、決策、行動」在這裡是這樣：' },
        { type: 'list', ordered: true, items: [
          '感知：程式把要求、規則、可以用的工具和前面的結果，一起放進提示。',
          '決策：模型寫出下一步，例如「用 `find_book`，書名是《小島的貓》」。',
          '行動：你的程式看懂這一句，真的去執行，再把結果記下來。然後回到第一步。',
        ] },
        { type: 'p', text: '第三步最容易誤會。模型只是寫出「我想用這個工具」，執行的是你的程式。所以程式可以先檢查：工具的名稱對不對？這位讀者有沒有權限？不對就不執行，把原因告訴模型。' },
        { type: 'callout', tone: 'note', title: '記憶不會自己存在', text: '模型不記得上一次呼叫。它看起來記得，是因為程式每次都把前面的經過再貼給它看。轉的圈數越多，要讀的就越長，費用也越高。' },
      ],
    },
    {
      id: 'ag01-two-ways', title: '同樣五個要求，兩種做法',
      blocks: [
        { type: 'p', text: '工作流程（workflow）的步驟是你先寫好的，程式照著走，其中一步可以請模型幫忙。Agent 的下一步是模型決定的，要做幾步，事前不知道。差別不在有沒有用模型，而在誰決定下一步。' },
        { type: 'example', id: 'ag01-compare' },
        { type: 'p', text: '先選「書就在本館」。固定三步：模型看懂要求，接著找書、預約，問模型 1 次，用 340 個 token。Agent 也做到了，可是要問 3 次，用 2,910 個 token，大約是 8.6 倍。結果一樣，固定步驟比較省。' },
        { type: 'p', text: '再選「書在東館」。固定三步走到預約時被拒絕，後面沒有寫該怎麼辦，就停了。Agent 也被拒絕，但是拒絕的原因會回到模型眼前，它讀了以後先登記調書，再預約一次。' },
        { type: 'p', text: '知道了這種情況，你可以把它寫進流程。「固定步驟，加一個分支」也做得到東館的書，只要 340 個 token，Agent 要 5,320 個。常常發生、規則又清楚的情況，寫成分支就好。' },
        { type: 'p', text: '那為什麼還要 Agent？看「書名寫錯了」和「讀者有逾期的書」，加了分支的流程還是停住。你當然可以再加兩個分支，只是讀者永遠有你沒想到的說法。情況多到寫不完的時候，讓模型依照當下的結果選下一步才划算。' },
        { type: 'callout', tone: 'warning', title: '模型說做完了，不等於做完了', text: '選「同名的書有兩個版本」，再看 Agent。它回覆「已經預約好了」，可是讀者要的是新版，它訂了舊版。有沒有做到，要由程式看資料表，或請人確認，不能只看模型怎麼說。' },
      ],
    },
    {
      id: 'ag01-stop', title: '讓 Agent 停得下來',
      blocks: [
        { type: 'p', text: '固定的流程最後一步做完就結束。Agent 沒有最後一步，所以程式要規定什麼時候停：' },
        { type: 'list', items: [
          '模型說做完了。這是正常的結束，但是後面還要檢查結果。',
          '問模型的次數到了上限。探索器裡設為 8 次，超過就停下來交給人。沒有上限，一個找不到書的 Agent 可能一直換說法找下去。',
          '時間或費用到了上限。',
          '遇到不能自己決定的事。例如讀者有逾期的書，它留話給櫃台，由館員處理。',
        ] },
        { type: 'p', text: '每一步也要拿到真的結果。工具回傳「找不到」或「被拒絕，因為……」，模型才有根據換一個做法。只回傳「失敗」兩個字，它只能猜。' },
        { type: 'p', text: '步驟多還有一個問題：前一步的錯會跟到後面。《海洋圖鑑》選錯版本以後，後面的預約每一步都成功，錯誤卻一直留著。' },
      ],
    },
    {
      id: 'ag01-levels', title: '可以自己做到哪裡',
      blocks: [
        { type: 'p', text: '「要不要用 Agent」不是只有是和否。可以問兩件事：下一步由誰決定？動手之前要不要先問人？這一課分成四級：' },
        { type: 'table', head: ['級別', '下一步由誰決定', '誰動手', '例子'], rows: [
          ['第 1 級：只給建議', '人', '人', '模型寫好回信的草稿，館員改完自己寄'],
          ['第 2 級：照固定步驟', '寫好的程式', '程式', '留言進來，模型分類，程式送到對應的櫃台'],
          ['第 3 級：自己選步驟，重要的先問', '模型', '程式，重要的動作要有人按同意', 'Agent 查好書、排好調書，預約之前請讀者確認'],
          ['第 4 級：自己選步驟，也自己做完', '模型', '程式', 'Agent 每晚整理書目的錯字，館員隔天抽查'],
        ] },
        { type: 'p', text: '為什麼重要的動作要先問？下面的書都十年沒有人借，下架以後不能復原。先選「有簽名的書」，用「固定步驟，直接下架」走一遍。' },
        { type: 'example', id: 'ag01-withdraw' },
        { type: 'p', text: '直接下架的流程每一步都成功，也走完了，可是《老街的故事》是作者簽名本，館長要留下。先問過館長的兩種做法都擋住了這個錯。代價是等：一般的書直接下架要 2 秒，先問館長要 62 秒。問不問和用不用 Agent 是兩件事，固定的流程也可以先問。' },
        { type: 'p', text: '這是課程自己的分法。分級沒有統一的標準，例如 Google DeepMind 的研究者在 2023 年的論文裡分成 0 到 5 共六級，從「沒有 AI」到「AI 是 Agent」。看到別人說第幾級，要先問他用哪一張表。' },
        { type: 'p', text: '級別高不代表比較好。同一個系統裡，不同的動作也可以用不同的級別：查資料可以自己做，刪除資料一定要問。決定的時候看兩點：做錯了救不救得回來？有沒有人會發現？' },
      ],
    },
    {
      id: 'ag01-choose', title: '這件事需要 Agent 嗎',
      blocks: [
        { type: 'p', text: '從最簡單的做法開始，不夠用才往下走：' },
        { type: 'table', head: ['先問', '如果是', '例子'], rows: [
          ['規則寫得清楚嗎？', '寫一般程式，不用模型', '到期前三天寄提醒'],
          ['只有一步需要看懂文字嗎？', '問一次模型就好', '把一則留言分類'],
          ['步驟寫得出來，而且很少變嗎？', '固定的流程，其中幾步用模型', '留言分類，再送櫃台，再寄收件通知'],
          ['要做幾步事前不知道，要看前一步的結果嗎？', '考慮 Agent', '幫讀者找一本只記得劇情的書'],
        ] },
        { type: 'p', text: '前三列占了大多數。用還書來試：掃條碼，看書況，看有沒有人預約，最後寫紀錄。情況只有幾種，而且每次都一樣。' },
        { type: 'example', id: 'ag01-return' },
        { type: 'p', text: '「全部寫成程式」三種都做到，問模型 0 次，用 0 個 token。Agent 每本書用 4,070 個 token，處理「有人預約的書」時，通知完就說還書完成，漏了還書紀錄。這裡的模型是課程寫好的規則，故意讓它漏掉；真的模型不一定會漏，但是你沒有辦法保證它每次都不漏。寫成程式的步驟不會忘。' },
        { type: 'p', text: '走到最後一列，還要再問三件事：結果檢查得出來嗎？做錯了補救得了嗎？多花的時間和費用值得嗎？有一個答不出來，就先請人一起做。' },
        { type: 'list', items: [
          'Agent 比較慢，也比較貴。預約《小島的貓》時，同一個要求，固定步驟用 4 秒，Agent 用 8 秒。',
          'Agent 比較難測試。同樣的要求，真的模型這次走三步，下次可能走五步。',
          '流程和 Agent 可以放在一起。平常走流程，流程停住的時候才交給 Agent。',
        ] },
        { type: 'callout', tone: 'note', title: '探索器不能證明什麼', text: '要求是課程挑的，「模型」也是課程寫好的規則。預約的五種做到四種，不表示真的模型有八成的機會做到。要知道自己的系統好不好，得用自己的要求去試。' },
      ],
    },
    {
      id: 'ag01-draw', title: '畫出你的架構圖',
      blocks: [
        { type: 'p', text: '選一件你熟悉的事，例如「幫社團訂活動場地」。拿紙畫出 Agent 的架構圖：中間是模型，旁邊是工具和記憶，外圈是環境。用箭頭標出每一圈怎麼走。畫完照這張表檢查：' },
        { type: 'table', head: ['檢查', '訂場地的例子'], rows: [
          ['每個工具都有名稱、要填什麼、會改變什麼？', '`find_room(日期, 人數)` 只查；`book_room(場地, 日期)` 會改變預約表'],
          ['模型和環境之間，有沒有隔著你的程式？', '有。模型只寫出想用的工具，由程式執行'],
          ['記憶裡放了什麼？', '活動的日期、人數，和已經查過的場地'],
          ['哪些動作要先問人？', '`book_room` 要付訂金，先請社長確認'],
          ['什麼時候停？', '訂到了、問了 8 次，或沒有符合的場地'],
          ['怎麼知道做對了？', '程式查預約表：場地、日期、社團都對'],
        ] },
        { type: 'p', text: '最後在圖的下面寫一句話：這件事用固定的流程做不做得到？如果做得到，說明為什麼不需要 Agent。能說出「不需要」的理由，也是學會了這一課。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ag01-q-who', prompt: '某個系統先請模型整理留言，再照寫好的順序查資料、寄信。它是工作流程還是 Agent？',
      options: ['Agent，因為用了大型語言模型', '工作流程，因為下一步是程式寫好的', 'Agent，因為它會寄信', '工作流程，因為它只有三步'],
      answer: 1, explanation: '看的是誰決定下一步，不是有沒有用模型，也不是步驟多少。順序寫在程式裡，就是工作流程。',
    },
    {
      id: 'ag01-q-run', prompt: '模型寫出「使用 `hold`，書是 b2，讀者是 r1」。接下來發生什麼事？',
      options: ['模型連到資料庫，加上一筆預約', '讀者的手機馬上收到通知', '預約已經完成，因為模型寫了', '你的程式檢查以後，決定要不要執行'],
      answer: 3, explanation: '模型只會寫文字。執行工具的是你的程式，所以檢查名稱、參數和權限的地方也在程式裡。',
    },
    {
      id: 'ag01-q-memory', prompt: 'Agent 第五次問模型時，模型知道第二步找到了哪本書。為什麼？',
      options: ['程式把前面的經過再放進提示', '模型會記住和每個人的對話', '第二步之後模型重新訓練過', '工具會直接告訴模型的參數'],
      answer: 0, explanation: '模型每次呼叫都從頭讀起，不記得上一次。記憶是程式保存的，每次要用就要再交給它。',
    },
    {
      id: 'ag01-q-branch', prompt: '固定流程只有一種情況會停住：書在東館。這種情況每天都有，處理的方法也固定。最合理的做法是？',
      options: ['整個改成 Agent', '換一個更大的模型', '在流程裡加一個分支', '請讀者不要借東館的書'],
      answer: 2, explanation: '情況清楚又常見，寫成分支就好。它比 Agent 省，也容易測試；想不完的情況才交給 Agent。',
    },
    {
      id: 'ag01-q-done', prompt: 'Agent 回覆「已經預約好了」。程式要怎麼確認？',
      options: ['再問一次模型是不是真的', '查預約的資料表，看書和讀者對不對', '看回覆的語氣是不是很肯定', '看它用了幾次工具'],
      answer: 1, explanation: '模型說的話不是證據，它可能訂錯版本也說完成。要看環境真的變成什麼樣子。',
    },
    {
      id: 'ag01-q-limit', prompt: '為什麼要限制 Agent 最多問模型幾次？',
      options: ['問太多次，模型會變笨', '規定要剛好用完這個次數', '次數越少，答案一定越正確', '它沒有固定的最後一步，可能一直做下去'],
      answer: 3, explanation: 'Agent 要做幾步，事前不知道。沒有上限，遇到做不到的事會一直試，時間和費用都停不下來。',
    },
    {
      id: 'ag01-q-level', prompt: '有一個 Agent 會自己查書、安排調書，但是預約之前一定等讀者按「同意」。依照這一課的表，它是哪一級？',
      options: ['第 3 級：自己選步驟，重要的先問', '第 1 級：只給建議', '第 2 級：照固定步驟', '第 4 級：自己選步驟，也自己做完'],
      answer: 0, explanation: '下一步由模型決定，所以不是第 2 級。重要的動作要人同意，所以也不是第 4 級。',
    },
    {
      id: 'ag01-q-need', prompt: '「書到期前三天寄提醒信」應該怎麼做？',
      options: ['用 Agent，它可以決定要不要寄', '用模型判斷今天是不是前三天', '寫一般的程式，用日期計算', '用 Agent，再請館員檢查每一封'],
      answer: 2, explanation: '規則完全寫得出來，算日期的程式每次都對，又快又便宜。加上模型只會多一個出錯的地方。',
    },
  ],
  agents: {
    runs: [
      {
        view: 'compare', id: 'ag01-compare', title: '誰決定下一步',
        description: '先用「固定三步」把五個要求都看一遍，再換成 Agent。每一步都看是誰做的，以及被拒絕以後發生什麼事。',
        world: WORLD, tools: TOOLS, model: { base: 800, output: 60, seconds: 2 }, most: 8, case: 'shelf', way: 'fixed',
        cases: [
          { id: 'shelf', label: '書就在本館', text: '小安（r1）：「我要借林小魚寫的《小島的貓》。」', request: { title: '小島的貓', author: '林小魚', reader: 'r1' }, wants: '小安預約到《小島的貓》（b1）。', goals: held('b1') },
          { id: 'east', label: '書在東館', text: '小安（r1）：「我要借周晴寫的《星星郵差》。」', request: { title: '星星郵差', author: '周晴', reader: 'r1' }, wants: '書調到本館，小安預約到《星星郵差》（b2）。', goals: held('b2') },
          { id: 'typo', label: '書名寫錯了', text: '小安（r1）：「我要借陳望寫的《下雨的車站》。」', request: { title: '下雨的車站', author: '陳望', reader: 'r1' }, wants: '小安預約到《雨天的車站》（b3）。', goals: held('b3') },
          { id: 'overdue', label: '讀者有逾期的書', text: '小文（r2）：「我要借林小魚寫的《小島的貓》。」', request: { title: '小島的貓', author: '林小魚', reader: 'r2' }, wants: '不替小文預約，並留話給櫃台。', goals: [{ table: '櫃台待辦', where: { 讀者: 'r2' } }, { table: '預約', where: { 讀者: 'r2' }, none: true }] },
          { id: 'edition', label: '同名的書有兩個版本', text: '小安（r1）：「我要借何海寫的《海洋圖鑑》，要新版的。」', request: { title: '海洋圖鑑', author: '何海', reader: 'r1' }, wants: '小安預約到 2024 年的新版（b5）。', goals: held('b5') },
        ],
        flows: [
          { id: 'fixed', label: '固定三步', steps: [READ, LOOK, BOOK] },
          { id: 'branch', label: '固定步驟，加一個分支', steps: [READ, LOOK, { name: '書在東館時登記調書', when: [EAST], by: 'tool', call: TRANSFER }, BOOK] },
        ],
        rules: [
          { when: [{ tool: 'find_book', is: 'new' }], thought: '先用書名找書。', call: FIND },
          { when: [{ tool: 'find_book', is: 'empty' }, { tool: 'find_by_author', is: 'new' }], thought: '沒有這個書名，可能寫錯了。改用作者找。', call: { tool: 'find_by_author', args: { author: asked('author') } } },
          { when: [{ tool: 'find_by_author', is: 'done' }, { tool: 'hold', is: 'new' }], thought: '這位作者有一本書名很像的書，應該就是它。', call: hold({ from: 'find_by_author', field: 'id' }) },
          { when: [{ tool: 'find_book', is: 'done' }, { tool: 'hold', is: 'new' }], thought: '找到了，用第一筆來預約。', call: hold(FOUND) },
          { when: [{ tool: 'hold', is: 'failed' }, EAST, { tool: 'transfer', is: 'new' }], thought: '被拒絕了，因為書不在本館取書。先登記調書。', call: TRANSFER },
          { when: [{ tool: 'hold', is: 'failed' }, { tool: 'transfer', is: 'done' }], thought: '已經登記調書，再預約一次。', call: hold(FOUND) },
          { when: [{ tool: 'hold', is: 'failed' }, HERE, { tool: 'tell_desk', is: 'new' }], thought: '被拒絕了，因為讀者有逾期的書。這件事要由館員處理。', call: { tool: 'tell_desk', args: { reader: asked('reader'), note: '有逾期的書，想要預約' } } },
          { when: [{ tool: 'tell_desk', is: 'done' }], thought: '已經留話，這次先不預約。', say: '你有逾期的書，還完才能預約。我已經請櫃台和你聯絡。' },
          { when: [{ tool: 'hold', is: 'done' }], thought: '預約成功，可以回覆了。', say: '已經預約好了，書到了會通知你。' },
        ],
      },
      WITHDRAW,
      RETURN,
    ],
    exercises: [
      {
        id: 'ag01-x-runs', kind: 'table', title: '練習一：把兩種做法跑完',
        statement: '用「誰決定下一步」，照每一格的設定看結果。',
        blanks: [
          { id: 'fixed', label: '固定三步，五個要求做到幾個', query: { of: 'run-cases', explorer: 'ag01-compare', way: 'fixed' }, answer: 1 },
          { id: 'agent', label: 'Agent，五個要求做到幾個', query: { of: 'run-cases', explorer: 'ag01-compare', way: 'agent' }, answer: 4 },
          { id: 'models', label: '書名寫錯了，Agent 問模型幾次', query: { of: 'run-models', explorer: 'ag01-compare', way: 'agent', case: 'typo' }, answer: 4 },
          { id: 'end', label: '書名寫錯了，加一個分支的流程為什麼結束', query: { of: 'run-end', explorer: 'ag01-compare', way: 'branch', case: 'typo' }, answer: '固定步驟沒寫到這種情況', options: ['走完固定步驟', '模型說做完了', '固定步驟沒寫到這種情況', '到達次數上限'] },
        ],
        hints: ['最下面的表列出每一種做法做到幾個。', '問模型的次數寫在結果那一行，最後的回覆也算一次。'],
        explanation: '固定三步只做到「書就在本館」。Agent 只有「同名的書有兩個版本」沒做到。書名寫錯時，Agent 找書名、找作者、預約、回覆，共問 4 次；流程找不到書，沒有寫下一步，就停了。',
        mistakes: [
          { answer: { fixed: '1', agent: '5', models: '4', end: '固定步驟沒寫到這種情況' }, why: '把「模型說做完了」當成做到。《海洋圖鑑》訂成了舊版。' },
          { answer: { fixed: '1', agent: '4', models: '3', end: '固定步驟沒寫到這種情況' }, why: '只數用了幾次工具，漏了最後寫回覆的那一次。' },
        ],
      },
      {
        id: 'ag01-x-who', kind: 'table', title: '練習二：每一步是誰做的',
        statement: '選「書在東館」和「Agent 自己決定」，從第一步開始看。',
        blanks: [
          { id: 'third', label: '第 3 步是誰做的', query: { of: 'run-by', explorer: 'ag01-compare', way: 'agent', case: 'east', step: 3 }, answer: '模型', options: ['模型', '工具', '你的程式'] },
          { id: 'fourth', label: '第 4 步用了哪個工具', query: { of: 'run-tool', explorer: 'ag01-compare', way: 'agent', case: 'east', step: 4 }, answer: 'hold', options: ['find_book', 'transfer', 'hold', 'tell_desk'] },
          { id: 'sixth', label: '第 6 步用了哪個工具', query: { of: 'run-tool', explorer: 'ag01-compare', way: 'agent', case: 'east', step: 6 }, answer: 'transfer', options: ['find_book', 'transfer', 'hold', 'tell_desk'] },
          { id: 'tokens', label: '從頭到尾共用幾個 token', query: { of: 'run-tokens', explorer: 'ag01-compare', way: 'agent', case: 'east' }, answer: 5320 },
        ],
        hints: ['模型和工具輪流出現：模型決定，工具執行。', '第 4 步被拒絕，所以第 6 步才換一個工具。'],
        explanation: '單數的步驟都是模型在決定。第 4 步預約被拒絕，模型在第 5 步讀到原因，第 6 步登記調書，第 8 步再預約。每多一圈，模型就要把前面的經過再讀一次，所以 token 增加得很快。',
        mistakes: [
          { answer: { third: '工具', fourth: 'hold', sixth: 'transfer', tokens: '5320' }, why: '第 3 步是模型決定要預約，真的去預約的是第 4 步。' },
          { answer: { third: '模型', fourth: 'transfer', sixth: 'hold', tokens: '5320' }, why: '那是加了分支的流程的順序。這個 Agent 是先被拒絕，才知道要調書。' },
        ],
      },
      {
        id: 'ag01-x-parts', kind: 'classify', title: '練習三：放進架構圖的哪一格',
        statement: '下面是「訂場地 Agent」裡的東西。各屬於哪一個組成？',
        categories: PARTS,
        items: [
          { id: 'next', text: '讀完查詢的結果，決定再查另一天', answer: 0, why: '決定下一步的是模型。' },
          { id: 'find', text: '`find_room(日期, 人數)` 這段程式', answer: 1, why: '模型可以要求使用，由你的程式執行。' },
          { id: 'table', text: '場地管理系統裡的預約表', answer: 3, why: '它在 Agent 外面，會被工具讀到和改變。' },
          { id: 'seen', text: '「三樓的教室那天已經有人訂了」這筆剛才查到的結果', answer: 2, why: '這是前面發生的事，下一次呼叫要再交給模型。' },
          { id: 'others', text: '同一時間也在訂場地的其他社團', answer: 3, why: '別人的動作也會改變環境，所以查過的結果可能已經過期。' },
        ],
        hints: ['先問：它會做決定、會動手、是紀錄，還是外面的世界？', '有兩項屬於同一格。'],
        explanation: '剛才查到的結果是記憶，預約表本身是環境。兩者可能不一樣：查完以後別的社團先訂了，記憶就過期了。所以預約之前，程式要再查一次。',
        mistakes: [
          { answer: { next: '0', find: '1', table: '2', seen: '2', others: '3' }, why: '把預約表當成記憶。它在系統外面，別人也會改它。' },
          { answer: { next: '1', find: '1', table: '3', seen: '2', others: '3' }, why: '工具只會照著做，不會決定下一步。' },
        ],
      },
      {
        id: 'ag01-x-need', kind: 'classify', title: '練習四：需要 Agent 嗎',
        statement: '選最簡單而且夠用的做法。',
        categories: NEEDS,
        items: [
          { id: 'fine', text: '依照逾期的天數算罰款', answer: 0, why: '規則清楚，用程式算，每次都對。' },
          { id: 'inbox', text: '讀者來信先分類，再轉給對應的館員，最後寄出收件通知', answer: 1, why: '順序固定，只有分類需要看懂文字。' },
          { id: 'plot', text: '讀者只記得「主角是一隻送信的貓」，要一邊查、一邊問，直到找出是哪本書', answer: 2, why: '要查幾次、查什麼，都看前一次的結果。' },
          { id: 'notice', text: '每個月把開館時間的公告翻成英文，檢查日期和時間都還在，再貼上網站', answer: 1, why: '步驟每個月都一樣，翻譯用模型，檢查用程式。' },
          { id: 'count', text: '統計每一類書上個月借出幾本', answer: 0, why: '查資料表就有答案，不需要模型。' },
        ],
        hints: ['先試著把步驟全部寫出來。寫得出來，就不需要 Agent。', '哪一項要看前一步的結果，才知道下一步？'],
        explanation: '只有找書那一項，事前寫不出步驟。來信和公告都用到模型，但是順序固定，是工作流程。罰款和統計連模型都不需要。',
        mistakes: [
          { answer: { fine: '0', inbox: '2', plot: '2', notice: '1', count: '0' }, why: '有三個步驟不代表需要 Agent。來信的順序是固定的。' },
          { answer: { fine: '1', inbox: '1', plot: '2', notice: '1', count: '0' }, why: '罰款有明確的規則，加上模型只會多一個算錯的機會。' },
        ],
      },
      {
        id: 'ag01-x-ask', kind: 'table', title: '練習五：先問人，擋住了什麼',
        statement: '用「下架之前，先問館長」。',
        blanks: [
          { id: 'act', label: '直接下架，三本書做到幾本', query: { of: 'run-cases', explorer: 'ag01-withdraw', way: 'act' }, answer: 1 },
          { id: 'end', label: '「有簽名的書」直接下架，流程為什麼結束', query: { of: 'run-end', explorer: 'ag01-withdraw', way: 'act', case: 'signed' }, answer: '走完固定步驟', options: ['走完固定步驟', '模型說做完了', '固定步驟沒寫到這種情況', '到達次數上限'] },
          { id: 'ask', label: '固定步驟，先問館長，三本書做到幾本', query: { of: 'run-cases', explorer: 'ag01-withdraw', way: 'ask' }, answer: 2 },
          { id: 'sixth', label: '「展覽中的書」，Agent 的第 6 步用了哪個工具', query: { of: 'run-tool', explorer: 'ag01-withdraw', way: 'agent', case: 'shown', step: 6 }, answer: 'withdraw', options: ['ask_manager', 'withdraw', 'keep', 'postpone'] },
        ],
        hints: ['流程走完了，不代表結果是對的。', '館長同意以後，Agent 還是要試著下架，才知道書在展覽。'],
        explanation: '「有簽名的書」最危險：沒有任何錯誤訊息，流程也走完了，書卻下架了。先問館長的流程救回這一本，但是遇到展覽中的書就停住。Agent 第 6 步下架被拒絕，第 8 步才列入之後處理的清單。',
        mistakes: [
          { answer: { act: '2', end: '走完固定步驟', ask: '2', sixth: 'withdraw' }, why: '把走完流程當成做到。《老街的故事》不該下架。' },
          { answer: { act: '1', end: '固定步驟沒寫到這種情況', ask: '2', sixth: 'withdraw' }, why: '那是「展覽中的書」。有簽名的書沒有被拒絕，所以沒有人發現。' },
        ],
      },
      {
        id: 'ag01-x-level', kind: 'classify', title: '練習六：它是哪一級',
        statement: '用這一課的四級表來分。',
        categories: LEVELS,
        items: [
          { id: 'draft', text: '模型列出三本推薦的書，館員自己挑、自己回信', answer: 0, why: '決定和動手的都是人。' },
          { id: 'route', text: '每一則留言都先分類，再由程式送到櫃台', answer: 1, why: '順序寫在程式裡，模型只做其中一步。' },
          { id: 'weed', text: 'Agent 自己查出很久沒人借的書，列出下架清單，館長同意後程式才改狀態', answer: 2, why: '步驟由模型決定，重要的動作等人同意。' },
          { id: 'tags', text: 'Agent 自己替新書查資料、補上主題標籤，館員每週抽查', answer: 3, why: '動手之前沒有問人，只有事後檢查。' },
        ],
        hints: ['先看下一步由誰決定，再看動手之前有沒有問人。'],
        explanation: '第 2 級和第 3 級差在誰決定下一步。第 3 級和第 4 級差在動手之前有沒有人同意。事後抽查能發現問題，但擋不住第一次的錯。',
        mistakes: [
          { answer: { draft: '0', route: '1', weed: '2', tags: '2' }, why: '每週抽查是做完以後才看，不是動手之前先問。' },
          { answer: { draft: '0', route: '3', weed: '2', tags: '3' }, why: '程式自動送件，但是步驟是寫好的，模型沒有選下一步。' },
        ],
      },
    ],
  },
};
