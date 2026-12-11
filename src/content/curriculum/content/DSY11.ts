import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { bpmn, type Link } from '@/lib/model/build';
import type { ModelExercise } from '@/lib/model/types';
import type { LessonContent } from '../schema';

/*
 * DSY11 治理與貢獻流程 (DSY-4). The design-systems island's lesson on governance: model-diagram (BPMN, MD1 and MD2) and
 * case-analysis (CA1, CA2, CA7, CA8), no page. 潮汐 (Tide) is at 2.4.0 (DSY09) with a four-person group on half their time
 * (DSY01) and two products; three incidents show what has no rule, and the lesson answers four questions: who decides,
 * how a change is proposed, how it is reviewed, how we know it is used. Accessibility reviews are done by the group's
 * 無障礙小組, introduced here. DSY09 left "who may deprecate a component" to this lesson (section dsy11-process).
 * BPMN: six symbols in one table (SA07 and MIS04 teach the notation), an example with an exclusive split, two ends and a
 * parallel review (an error report), a small structured loop, and the exercise that combines them: the new component's
 * contribution process, 15 elements, four of them drawn already. It is checked by assertions, not fromReference, so a
 * gateway may be in any lane. The text tells BPMN 的規定 from 本課的規則 (the product owner's condition, SA0 §14.1a).
 * Cases: six organisations sorted by this lesson's three questions (centralized, federated, kept by one team); eight
 * proposals triaged with a decision table; a usage count whose adoption is 60% and 90% and 66% together (75% is the mean
 * of the two, 87% counts the copies: the monthly report's number); seven events told apart by what the number shows.
 * The team models (solitary, centralized, federated; a federated team needs a dedicated core) are Nathan Curtis's, "Team
 * Models for Scaling a Design System" (2015); GOV.UK's contribution criteria were read on its site (2026-12-11). The
 * three questions, the triage table and the definition of adoption are teaching models, said so in the text. Numbers and
 * organisations are illustrative.
 */

// ---- model-diagram ----------------------------------------------------------------------------------------------------
const GROUP = '島嶼生活集團', PRODUCT = '產品團隊', TIDE = '潮汐小組', A11Y = '無障礙小組';
type Node = [kind: string, name: string, lane: string];

/** Example: an error found in a component (an exclusive split with two ends, and a parallel split and merge). */
const BUG_NODES: Node[] = [
  ['start', '發現元件的錯誤', PRODUCT], ['task', '回報錯誤', PRODUCT], ['task', '重現錯誤', TIDE], ['xor', '是元件的錯？', TIDE],
  ['task', '說明頁面怎麼改', TIDE], ['end', '已經答覆', TIDE],
  ['task', '修正元件', TIDE], ['and', '分頭準備', TIDE], ['task', '寫變更紀錄', TIDE], ['task', '在頁面上試用', PRODUCT], ['and', '準備好了', TIDE],
  ['task', '發布修訂號', TIDE], ['end', '錯誤修好了', TIDE],
];
const BUG_LINKS: Link[] = [
  ['sequence', '發現元件的錯誤', '回報錯誤'], ['sequence', '回報錯誤', '重現錯誤'], ['sequence', '重現錯誤', '是元件的錯？'],
  ['sequence', '是元件的錯？', '說明頁面怎麼改', '不是'], ['sequence', '說明頁面怎麼改', '已經答覆'],
  ['sequence', '是元件的錯？', '修正元件', '是'], ['sequence', '修正元件', '分頭準備'], ['sequence', '分頭準備', '寫變更紀錄'], ['sequence', '分頭準備', '在頁面上試用'],
  ['sequence', '寫變更紀錄', '準備好了'], ['sequence', '在頁面上試用', '準備好了'], ['sequence', '準備好了', '發布修訂號'], ['sequence', '發布修訂號', '錯誤修好了'],
];

/** The exercise's reference: a new component, from the need to the release (or to an answer). */
const FLOW_LANES = [PRODUCT, TIDE, A11Y];
const FLOW_NODES: Node[] = [
  ['start', '需要新元件', PRODUCT], ['task', '寫提案', PRODUCT], ['task', '查現有元件', TIDE], ['xor', '現有元件夠用？', TIDE],
  ['task', '說明現成的做法', TIDE], ['end', '改用現有元件', PRODUCT],
  ['xor', '準備製作', PRODUCT], ['task', '製作元件與文件', PRODUCT], ['and', '分頭審查', TIDE], ['task', '設計審查', TIDE], ['task', '無障礙審查', A11Y],
  ['and', '審查到齊', TIDE], ['xor', '兩項都通過？', TIDE], ['task', '發布次版號', TIDE], ['end', '新元件上線', TIDE],
];
const FLOW_LINKS: Link[] = [
  ['sequence', '需要新元件', '寫提案'], ['sequence', '寫提案', '查現有元件'], ['sequence', '查現有元件', '現有元件夠用？'],
  ['sequence', '現有元件夠用？', '說明現成的做法', '夠用'], ['sequence', '說明現成的做法', '改用現有元件'],
  ['sequence', '現有元件夠用？', '準備製作', '不夠用'], ['sequence', '準備製作', '製作元件與文件'], ['sequence', '製作元件與文件', '分頭審查'],
  ['sequence', '分頭審查', '設計審查'], ['sequence', '分頭審查', '無障礙審查'], ['sequence', '設計審查', '審查到齊'], ['sequence', '無障礙審查', '審查到齊'],
  ['sequence', '審查到齊', '兩項都通過？'], ['sequence', '兩項都通過？', '發布次版號', '通過'], ['sequence', '兩項都通過？', '準備製作', '要修改'],
  ['sequence', '發布次版號', '新元件上線'],
];
const flow = (links: Link[] = FLOW_LINKS, nodes: Node[] = FLOW_NODES) => bpmn({ pools: [[GROUP, FLOW_LANES]], nodes, links });
const without = (...names: string[]) => FLOW_NODES.filter(n => !names.includes(n[1]));
/** The reference with the node `name` changed. */
const nodesWith = (name: string, change: (n: Node) => Node) => FLOW_NODES.map(n => n[1] === name ? change(n) : n);
/** The reference's flows without those of `drop` ([from, to]), and with `add`. */
const linksWith = (drop: [string, string][], add: Link[]) => [...FLOW_LINKS.filter(l => !drop.some(([a, b]) => l[1] === a && l[2] === b)), ...add];
const task = (name: string) => ({ name, kinds: ['task'] });

const flowExercise: ModelExercise = {
  id: 'dsy11-x-flow', kind: 'build', title: '畫出新元件的貢獻流程',
  statement: '接著畫完潮汐的貢獻流程。池、三條泳道和開頭的四個元素已經畫好：產品團隊寫提案，潮汐小組查現有的元件，判斷夠不夠用。夠用時，潮汐小組說明現成的做法，流程結束在「改用現有元件」。不夠用時，產品團隊製作元件與文件，再分頭審查：潮汐小組做設計審查、無障礙小組做無障礙審查，同時進行；兩項都做完，才看結果。都通過，潮汐小組就發布新版本，流程結束在「新元件上線」；要修改，就回到製作，改好再審。互斥閘道分出去的路都要寫條件。新增一個元件該發布哪一種版號，用 DSY09 的規則判斷。',
  hints: [
    '先把每一個工作放進負責它的泳道，再畫順序流。閘道放在哪一條泳道都可以。',
    '「同時進行，兩項都做完才看結果」用平行閘道「分頭審查」分開，再用平行閘道「審查到齊」收回。',
    '「回到製作」是迴圈：先用一個互斥閘道「準備製作」當入口，第一次製作和退回修改都從它進去。',
    '互斥閘道分出去的路要寫條件：夠用與不夠用、通過與要修改。',
  ],
  explanation: '流程有兩個結束事件，對應提案的兩種結果：改用現有元件，或新元件上線；不管走哪一條，提案的人都得到答覆。兩項審查用平行閘道分開與收回，所以先做完的要等另一項，製作的人一次就拿到全部的意見。「準備製作」是互斥合併，第一次製作和退回修改都從這裡進去，形成一個只有一個入口的迴圈。製作由產品團隊負責，審查與發布由潮汐小組和無障礙小組負責：做的人不自己審自己。新增元件而沒有動到原本的用法，所以發布次版號（DSY09）。這是潮汐的教學版本；真實的流程還會寫明每一步幾天內要完成。',
  terms: [
    { name: GROUP, kinds: ['pool'] }, ...[...FLOW_LANES, '設計主管'].map(name => ({ name, kinds: ['lane'] })),
    ...['需要新元件', '改用現有元件', '新元件上線'].map(name => ({ name, kinds: ['start', 'end'] })),
    ...['寫提案', '查現有元件', '說明現成的做法', '製作元件與文件', '設計審查', '無障礙審查', '發布次版號', '發布修訂號', '直接加進潮汐'].map(task),
    ...['現有元件夠用？', '準備製作', '分頭審查', '審查到齊', '兩項都通過？'].map(name => ({ name, kinds: ['xor', 'and'] })),
  ],
  labels: ['夠用', '不夠用', '通過', '要修改'],
  starter: flow(FLOW_LINKS.slice(0, 3), FLOW_NODES.slice(0, 4)),
  solution: flow(),
  alternatives: [flow(FLOW_LINKS.map(l => l[3] === '不夠用' || l[3] === '要修改' ? [l[0], l[1], l[2]] : l))],
  checks: [
    { id: 'R1', label: '需求 R1：現有元件夠用時，由潮汐小組說明現成的做法', check: 'node', name: '說明現成的做法', kind: 'task', in: TIDE },
    { id: 'R2', label: '需求 R2：「夠用」時走到「說明現成的做法」', check: 'edge', kind: 'sequence', from: '現有元件夠用？', to: '說明現成的做法', edgeLabel: '夠用' },
    { id: 'R3', label: '需求 R3：說明之後，流程結束在「改用現有元件」', check: 'path', from: '說明現成的做法', to: '改用現有元件' },
    { id: 'R4', label: '需求 R4：說明之後不再製作', check: 'no-path', from: '說明現成的做法', to: '製作元件與文件' },
    { id: 'R5', label: '需求 R5：製作元件與文件由產品團隊負責', check: 'node', name: '製作元件與文件', kind: 'task', in: PRODUCT },
    { id: 'R6', label: '需求 R6：設計審查由潮汐小組負責', check: 'node', name: '設計審查', kind: 'task', in: TIDE },
    { id: 'R7', label: '需求 R7：無障礙審查由無障礙小組負責', check: 'node', name: '無障礙審查', kind: 'task', in: A11Y },
    { id: 'R8', label: '需求 R8：兩項審查同時開始', check: 'node', name: '分頭審查', kind: 'and' },
    { id: 'R9', label: '需求 R9：無障礙審查不必等設計審查做完', check: 'no-path', from: '設計審查', to: '無障礙審查', avoid: '製作元件與文件' },
    { id: 'R10', label: '需求 R10：設計審查不必等無障礙審查做完', check: 'no-path', from: '無障礙審查', to: '設計審查', avoid: '製作元件與文件' },
    { id: 'R11', label: '需求 R11：兩項審查都做完，才能發布', check: 'no-path', from: '製作元件與文件', to: '發布次版號', avoid: '審查到齊', hint: '發布要排在「審查到齊」之後。' },
    { id: 'R12', label: '需求 R12：兩項都通過，才走到發布', check: 'edge', kind: 'sequence', from: '兩項都通過？', to: '發布次版號', edgeLabel: '通過' },
    { id: 'R13', label: '需求 R13：要修改時，可以回到製作', check: 'path', from: '兩項都通過？', to: '製作元件與文件' },
    { id: 'R14', label: '需求 R14：發布之後，流程結束在「新元件上線」', check: 'path', from: '發布次版號', to: '新元件上線' },
  ],
  mistakes: [
    {
      diagram: flow(linksWith([['現有元件夠用？', '準備製作'], ['準備製作', '製作元件與文件'], ['兩項都通過？', '準備製作']],
        [['sequence', '現有元件夠用？', '製作元件與文件', '不夠用'], ['sequence', '兩項都通過？', '製作元件與文件', '要修改']]), without('準備製作')),
      rule: 'flow.loop', why: '「要修改」直接接回製作，沒有先畫迴圈的入口：製作因此有兩條流入，看不出它們在哪裡會合。BPMN 允許這樣畫，本課要求先用互斥閘道「準備製作」收在一起。',
    },
    {
      diagram: flow(FLOW_LINKS, nodesWith('審查到齊', ([, name, lane]) => ['xor', name, lane])),
      rule: 'flow.pairing', why: '用互斥閘道收回兩項審查：互斥合併不等待，先做完的一項就往下走，另一項還沒看完，元件可能已經發布了。',
    },
    {
      diagram: flow(linksWith([['製作元件與文件', '分頭審查'], ['分頭審查', '設計審查'], ['分頭審查', '無障礙審查'], ['設計審查', '審查到齊'], ['無障礙審查', '審查到齊'], ['審查到齊', '兩項都通過？']],
        [['sequence', '製作元件與文件', '設計審查'], ['sequence', '設計審查', '無障礙審查'], ['sequence', '無障礙審查', '兩項都通過？']]), without('分頭審查', '審查到齊')),
      rule: 'R9', why: '把兩項審查排成一前一後：無障礙小組要等設計審查做完才能開始，製作的人也要等更久，才知道全部要改什麼。',
    },
    {
      diagram: flow(FLOW_LINKS, nodesWith('無障礙審查', ([kind, name]) => [kind, name, PRODUCT])),
      rule: 'R7', why: '無障礙審查放進產品團隊的泳道：做的人審自己，容易漏掉自己沒想到的事。',
    },
    {
      diagram: flow(linksWith([['現有元件夠用？', '準備製作'], ['準備製作', '製作元件與文件'], ['審查到齊', '兩項都通過？'], ['兩項都通過？', '發布次版號'], ['兩項都通過？', '準備製作']],
        [['sequence', '現有元件夠用？', '製作元件與文件', '不夠用'], ['sequence', '審查到齊', '發布次版號']]), without('準備製作', '兩項都通過？')),
      rule: 'R13', why: '審查完直接發布，沒有畫「要修改」的路：審查如果只有一種結果，就只是蓋章。',
    },
    {
      diagram: flow(linksWith([['現有元件夠用？', '說明現成的做法'], ['說明現成的做法', '改用現有元件']], [['sequence', '現有元件夠用？', '改用現有元件', '夠用']]), without('說明現成的做法')),
      rule: 'R1', why: '夠用就直接結束，沒有人告訴提案的人該用哪一個元件、怎麼用；他可能以為提案被拒絕了，於是自己做一個。',
    },
    {
      diagram: flow(linksWith([['製作元件與文件', '分頭審查'], ['兩項都通過？', '發布次版號'], ['發布次版號', '新元件上線']],
        [['sequence', '製作元件與文件', '發布次版號'], ['sequence', '發布次版號', '分頭審查'], ['sequence', '兩項都通過？', '新元件上線', '通過']])),
      rule: 'R11', why: '先發布、再審查：審查時才發現要改，產品卻已經拿到有問題的版本；改好再發布，用過的頁面又要動一次。',
    },
    {
      diagram: flow(FLOW_LINKS.map(l => l.map(x => x === '發布次版號' ? '發布修訂號' : x) as Link), nodesWith('發布次版號', ([kind, , lane]) => [kind, '發布修訂號', lane])),
      rule: 'distractor:發布修訂號', why: '用修訂號發布：修訂號只給相容的修正。新增一個元件，原本的用法都照舊，是次版號（DSY09）。',
    },
  ],
};

// ---- case-analysis: scenarios -------------------------------------------------------------------------------------------
/** CA1 classify: six organisations; each card states what the three questions ask, and one fact they do not ask. */
const orgs: CaseScenario = {
  id: 'dsy11-orgs', title: '六個組織的設計系統',
  description: '下面六個組織都想決定由誰照顧設計系統。每一張卡片都寫了他們有多少人手、做不做得完，以及產品團隊幫不幫得上忙；也有和這三件事無關的描述。',
  cards: [
    { id: 'o-bank', text: '北岸銀行：五人的專職小組服務三個 App。畫面幾乎都是表單，提案平均四天就做好。三個 App 的團隊都很熱心，說每人每週可以撥一天幫忙。' },
    { id: 'o-city', text: '晴川市政府：四人的專職小組服務二十個局處的網站，提案平均要等一個半月。局處的網站都由外包廠商製作，合約一年一換。' },
    { id: 'o-news', text: '山海新聞：三人的專職小組服務新聞、影音與廣播三個網站。影音站要的播放器，小組沒有人做過。三個網站各有一位資深工程師，每週固定撥一天做共用元件。' },
    { id: 'o-trip', text: '青鳥旅遊：全公司只有三十人、兩個 App。兩位設計師全職照顧共用元件，提案已經排到半年後。兩個 App 各派一位工程師，每週固定兩個下午一起做，去年交出六個元件。' },
    { id: 'o-gym', text: '浪花健身：兩個 App。共用的元件由會員 App 的一位工程師在空檔維護，沒有人固定負責。兩個團隊每月開會，一起投票決定要加什麼。' },
    { id: 'o-game', text: '七葉遊戲：五百人、十個團隊，每一隊都有高手想貢獻元件。公司不打算讓任何人專門負責，說「大家有空就一起維護」。' },
  ],
};

/** CA2: the triage table (this lesson's model) and eight proposals with the facts, and some noise, in prose. */
const proposals: CaseScenario = {
  id: 'dsy11-proposals', title: '八件提案與收件的決策表',
  description: '潮汐小組把收不收的標準寫成一張決策表，再用它處理這一季的八件提案。提案的內容照提案人寫的樣子，有些話和決定無關。',
  decisionTables: [{
    id: 'triage', title: '這件提案怎麼處理（本課的決策表）',
    conditions: [
      { id: 'both', label: '兩個產品現在都需要嗎', values: ['是', '否'] },
      { id: 'extend', label: '現有的元件加一個選項就做得到嗎', values: ['是', '否'] },
      { id: 'stable', label: '設計已經穩定了嗎', values: ['是', '否'] },
    ],
    actions: [
      { id: 'product', label: '留在產品裡' }, { id: 'extend', label: '擴充現有元件' },
      { id: 'adopt', label: '收進潮汐' }, { id: 'trial', label: '先當實驗' },
    ],
    rules: [
      { id: 'R1', when: { both: '否' }, then: ['product'] },
      { id: 'R2', when: { both: '是', extend: '是' }, then: ['extend'] },
      { id: 'R3', when: { both: '是', extend: '否', stable: '是' }, then: ['adopt'] },
      { id: 'R4', when: { both: '是', extend: '否', stable: '否' }, then: ['trial'] },
    ],
  }],
  cards: [
    { id: 'p-progress', text: '進度列：書店要顯示寄書走到哪一步，咖啡要顯示外送走到哪一步。去年兩邊各自做了一個，一年來樣子都沒有改過。潮汐沒有類似的元件。' },
    { id: 'p-stars', text: '星等：書店的書評與咖啡的飲品評分都用五顆星，規則定了之後就沒有再動過。潮汐的元件畫不出半顆星。提案的是一位實習生，信寫得很短。' },
    { id: 'p-tag', text: '可以拿掉的標籤：書店的篩選條件、咖啡的加料，都要能按 × 拿掉。工程師估計在潮汐的標籤 `Tag` 多加一個選項就行；提案的人想做成全新的元件，名字都取好了。' },
    { id: 'p-card', text: '橫排的卡片：書店的書單和咖啡的菜單都想把圖片和文字排成一列。潮汐的卡片加一個排列方向的選項就做得到。兩邊都急著下週上線。' },
    { id: 'p-club', text: '讀書會報名卡：只有書店辦讀書會。用在 14 個畫面，是八件裡最多的，設計也已經定案。去年沒有人審查，就直接加進了潮汐，這次補寫提案。' },
    { id: 'p-seat', text: '座位圖：咖啡的訂位要讓顧客點選座位，現有的元件做不到。書店沒有座位；提案寫著「將來書店說不定也會用到」。' },
    { id: 'p-chat', text: '聊天推薦：書店推薦書、咖啡推薦飲品，兩邊都要一個會對話的小視窗，潮汐沒有這種元件。樣子每兩週換一次，上週還在爭論要不要有頭像。' },
    { id: 'p-map', text: '取貨地圖：書店選取貨的門市、咖啡找最近的分店，現有的元件做不到。咖啡做好了第一版，大家都說漂亮；書店下個月請顧客試用之後，才決定要不要改成清單。' },
  ],
};

/**
 * CA7 and CA8 (illustrative): where 潮汐 2.4.0's components are used. 島嶼書店 120 of 200 (60%), 島嶼咖啡 45 of 50 (90%),
 * together 165 of 250 (66%); the mean of the two rates is 75%; with the copies counted, 85%, 96% and 87%. By area:
 * 73, 80, 31, 93 and 85% (the hidden derived column). 活動頁 is the lowest, though 書籍頁 has the most made locally.
 */
const usage: CaseScenario = {
  id: 'dsy11-usage', title: '2.4.0 發布兩個月後的盤點',
  description: '潮汐小組數過兩個產品的每一個畫面：每放一個元件算一處，再記下它從哪裡來。數字是示意的。',
  tables: [{
    id: 'usage', title: '五個區域的元件（處）', head: ['產品', '區域', '直接使用', '複製後修改', '自己做的', '全部'],
    numeric: ['直接使用', '複製後修改', '自己做的', '全部'],
    rows: [
      ['島嶼書店', '書籍頁', '66', '8', '16', '90'],
      ['島嶼書店', '結帳', '32', '8', '0', '40'],
      ['島嶼書店', '活動頁', '22', '34', '14', '70'],
      ['島嶼咖啡', '點餐', '28', '2', '0', '30'],
      ['島嶼咖啡', '會員', '17', '1', '2', '20'],
    ],
    derive: [{ name: '採用率（%）', op: 'div', a: { column: '直接使用' }, b: { column: '全部' }, decimals: 0, percent: true }],
  }],
  charts: [{ id: 'sources', title: '每個區域的元件從哪裡來', table: 'usage', kind: 'bar', x: '區域', series: ['直接使用', '複製後修改', '自己做的'] }],
};

/** CA1 classify: what happened after a target of 80% was set; whether the number, or the product, got better. */
const target: CaseScenario = {
  id: 'dsy11-target', title: '訂下「年底 80%」之後',
  description: '設計主管看完盤點，訂了一個目標：年底的採用率要到 80%，並列入兩個產品團隊的考核。接下來三個月，發生了這七件事。',
  cards: [
    { id: 't-swap', text: '換回來：潮汐的卡片多了換底圖的選項，活動頁就把複製後修改的 34 處都換成潮汐的元件。2.4.0 早就修好的日期選擇器，活動頁的顧客現在才用到。' },
    { id: 't-new', text: '外送頁：咖啡新做的外送頁，20 處全部直接用潮汐，之後潮汐修正錯誤，這一頁也會跟著更新。' },
    { id: 't-split', text: '換算法：潮汐的一個按鈕改成算三處，圖示、文字與外框各算一處。每一個頁面都和上個月一樣。' },
    { id: 't-retire', text: '刪舊頁：書店刪掉兩個去年的活動頁，早就沒有人看，裡面多半是自己做的元件。其他頁面都沒有動。' },
    { id: 't-seat', text: '座位圖：咖啡把自己做的座位圖，硬改成用潮汐的卡片拼起來。顧客找不到靠窗的座位，訂位的人少了。' },
    { id: 't-fix', text: '修對比：潮汐修好卡片在深色主題的文字對比。已經直接用卡片的地方，一更新就都看得清楚了。' },
    { id: 't-guide', text: '補文件：按鈕的文件加上範例。書店有六個畫面本來就用潮汐的按鈕，只是選錯變體，現在都選對了。' },
  ],
};

// ---- case-analysis: exercises -------------------------------------------------------------------------------------------
const ORGS: Record<string, string> = { 'o-bank': 'central', 'o-city': 'central', 'o-news': 'federated', 'o-trip': 'federated', 'o-gym': 'solitary', 'o-game': 'solitary' };
const orgsExercise: CaseExercise = {
  id: 'dsy11-x-models', kind: 'classify', scenario: 'dsy11-orgs', title: '六個組織，各適合哪一種',
  statement: '用本課的三個問題，依序判斷六個組織適合哪一種做法。第一題答「沒有」，就不必再問後面的；第二題答「做得完」，也不必再問第三題。',
  items: ['o-news', 'o-gym', 'o-bank', 'o-trip', 'o-city', 'o-game'],
  categories: [{ id: 'central', label: '集中式' }, { id: 'federated', label: '聯邦式' }, { id: 'solitary', label: '先由一個團隊維護' }],
  answer: ORGS,
  hints: [
    '先找有沒有專門照顧系統的人。「大家一起」「投票決定」說的是怎麼決定，沒有說誰來做。',
    '再看小組做不做得完：提案要等多久？需要的東西，小組會不會做？',
    '最後看產品團隊：有沒有固定的時間、做得出元件的人？想幫忙，不等於需要他們幫忙。',
  ],
  explanation: '先由一個團隊維護：浪花健身與七葉遊戲都沒有專門照顧系統的人，第一題就停了。健身房的投票、遊戲公司的人多，都不能代替有人負責；先讓最需要的那個團隊做自己的一套、開放給別人用，同時去爭取人手。集中式：北岸銀行的小組四天就做完一件，需要的也都會做，第二題就停了，熱心的同事可以之後再說；晴川市政府做不完，可是局處的網站由一年一換的外包廠商製作，找不到能長期貢獻的人，只能維持集中式，同時縮小要服務的範圍，或去爭取人手。聯邦式：山海新聞有不會做的播放器，青鳥旅遊的提案排到半年後，小組都做不完；兩邊的產品團隊也都有固定撥時間、做得出元件的人。組織的大小不在三個問題裡：三十人的青鳥適合聯邦式，五百人的七葉反而還不行。其他合理的看法：北岸銀行如果預期需求很快會變多，也可以現在就開始培養貢獻的人。',
  mistakes: [
    { answer: { ...ORGS, 'o-game': 'federated' }, rule: 'classify.category', why: '看到很多團隊想貢獻，就選聯邦式：沒有人專門負責，提案沒有人回、做好的元件沒有人發布。聯邦式也需要一組核心的人。' },
    { answer: { ...ORGS, 'o-bank': 'federated' }, rule: 'classify.category', why: '看到團隊願意幫忙，就選聯邦式：小組自己四天就做完，需要的也都會做。多找三個團隊一起決定，只是多了要協調的人。' },
    { answer: { ...ORGS, 'o-city': 'federated' }, rule: 'classify.category', why: '提案要等很久，就想讓局處一起做：網站是外包的，合約一年一換，今年學會怎麼貢獻的人，明年就不在了。' },
    { answer: { ...ORGS, 'o-gym': 'federated' }, rule: 'classify.category', why: '「一起投票」聽起來像聯邦式：決定了要加什麼，卻沒有人固定負責做與維護，決定就停在會議紀錄裡。' },
  ],
};

const PROPOSALS: Record<string, string> = { 'p-progress': 'adopt', 'p-stars': 'adopt', 'p-tag': 'extend', 'p-card': 'extend', 'p-club': 'product', 'p-seat': 'product', 'p-chat': 'trial', 'p-map': 'trial' };
const proposalsExercise: CaseExercise = {
  id: 'dsy11-x-triage', kind: 'classify', scenario: 'dsy11-proposals', title: '八件提案，各怎麼處理',
  statement: '從每一件提案裡找出決策表問的三件事，查表決定它的結果。提案裡有些話和這三件事無關：誰提的、急不急、好不好看、用在幾個畫面。',
  items: ['p-club', 'p-progress', 'p-tag', 'p-chat', 'p-seat', 'p-stars', 'p-map', 'p-card'],
  categories: [{ id: 'adopt', label: '收進潮汐' }, { id: 'extend', label: '擴充現有元件' }, { id: 'product', label: '留在產品裡' }, { id: 'trial', label: '先當實驗' }],
  answer: PROPOSALS,
  hints: [
    '先看有幾個產品「現在」需要。只有一個，結果就決定了，不必再看其他的。',
    '兩個產品都需要時，找找有沒有「加一個選項就做得到」這句話；提案的人想叫它什麼，不影響結果。',
    '都不是的，看設計還會不會改：最近有沒有換過、之後有沒有還沒做完的測試？',
  ],
  explanation: '留在產品裡：讀書會報名卡只有書店要用，用在 14 個畫面代表它對書店重要，不代表咖啡需要它；它已經在潮汐裡了，要拿掉得走 DSY09 的廢棄流程，這就是當初沒有審查的代價。座位圖現在只有咖啡要用，「說不定」還不算需要，書店真的要用時再提一次。擴充現有元件：標籤與卡片各加一個選項就做得到，兩個產品也都要；另外做一個新的，大家就得分辨哪個是哪個。橫排的卡片很急，急不會改變結果，咖啡與書店可以先各自做，等選項出來再換。收進潮汐：進度列與星等，兩個產品都要、現有的元件做不到、樣子也都定了；實習生提的、去年各做過一個，都不影響。先當實驗：聊天推薦與取貨地圖兩邊都要，但一個每兩週換一次，一個要等試用才決定；太早收進來，每改一次都可能破壞承諾。',
  mistakes: [
    { answer: { ...PROPOSALS, 'p-club': 'adopt' }, rule: 'classify.category', why: '用在 14 個畫面，又已經在潮汐裡了，就決定收：用得多，只代表對書店重要。收進來，等於請潮汐小組長期照顧一個只有書店用的元件。' },
    { answer: { ...PROPOSALS, 'p-map': 'adopt' }, rule: 'classify.category', why: '第一版很漂亮，就當成設計已經穩定：書店下個月才請顧客試用，可能整個換成清單。先當實驗，改的時候不會破壞承諾。' },
    { answer: { ...PROPOSALS, 'p-tag': 'adopt' }, rule: 'classify.category', why: '照提案的人說的，做成全新的元件：它和 `Tag` 只差一個可以拿掉的 ×。兩個很像的元件，設計師每次都要想該用哪一個。' },
    { answer: { ...PROPOSALS, 'p-seat': 'trial' }, rule: 'classify.category', why: '「將來說不定也會用到」當成兩個產品都需要：書店現在沒有座位。替還沒發生的需求先做，常常做錯；等它真的需要再提。' },
  ],
};

const RATE = { books: '60', coffee: '90', all: '66', lowest: '活動頁' };
const rateExercise: CaseExercise = {
  id: 'dsy11-x-rate', kind: 'table', scenario: 'dsy11-usage', title: '潮汐的採用率到底是多少',
  statement: '月報上寫的是 87%。依本課的定義，從盤點的表重新算出兩個產品各自的採用率、合起來的採用率，並找出採用率最低的區域。百分比填整數。',
  blanks: [
    { id: 'books', label: '島嶼書店的採用率（%）', query: { query: 'ratio', of: { query: 'sum', table: 'usage', column: '直接使用', where: [{ column: '產品', op: '==', value: '島嶼書店' }] },
      to: { query: 'sum', table: 'usage', column: '全部', where: [{ column: '產品', op: '==', value: '島嶼書店' }] }, percent: true, decimals: 0, unit: '%' } },
    { id: 'coffee', label: '島嶼咖啡的採用率（%）', query: { query: 'ratio', of: { query: 'sum', table: 'usage', column: '直接使用', where: [{ column: '產品', op: '==', value: '島嶼咖啡' }] },
      to: { query: 'sum', table: 'usage', column: '全部', where: [{ column: '產品', op: '==', value: '島嶼咖啡' }] }, percent: true, decimals: 0, unit: '%' } },
    { id: 'all', label: '兩個產品合起來的採用率（%）', query: { query: 'ratio', of: { query: 'sum', table: 'usage', column: '直接使用' }, to: { query: 'sum', table: 'usage', column: '全部' }, percent: true, decimals: 0, unit: '%' } },
    { id: 'lowest', label: '採用率最低的區域', query: { query: 'rank', table: 'usage', by: { column: '採用率（%）' }, order: 'asc', label: '區域', position: 1 } },
  ],
  hints: [
    '書店有三個區域：先把三個「直接使用」加起來，再除以三個「全部」的合計。',
    '「合起來」也是同一個定義：兩個產品所有的「直接使用」，除以所有的「全部」。',
    '找最低的區域要比較比率，不是比較處數：每一列用自己的「直接使用」除以「全部」。',
  ],
  explanation: '書店直接使用 66 + 32 + 22 ＝ 120 處，全部 200 處，採用率 60%。咖啡直接使用 28 + 17 ＝ 45 處，全部 50 處，採用率 90%。合起來是 165 ÷ 250 ＝ 66%。把 60% 和 90% 平均會得到 75%，這讓咖啡的 50 處和書店的 200 處一樣重要；書店的元件是咖啡的四倍，合起來的數字自然比較靠近書店。月報的 87%，是把複製後修改的 53 處也算進來：（165 + 53）÷ 250；那 53 處收不到潮汐的更新，依本課的定義不算。採用率最低的是活動頁，22 ÷ 70，約 31%。自己做的最多的是書籍頁（16 處），但書籍頁一共有 90 處，採用率還有 73%。活動頁複製後修改的最多，有 34 處，這個數字只告訴你該去問誰，沒有告訴你為什麼。',
  mistakes: [
    { answer: { ...RATE, all: '75' }, rule: 'value.wrong', why: '把兩個產品的採用率直接平均：書店有 200 處、咖啡只有 50 處，大小差四倍。要先把處數加起來，再算比率。' },
    { answer: { ...RATE, books: '85', coffee: '96', all: '87' }, rule: 'value.wrong', why: '把複製後修改也算成採用，月報的 87% 就是這樣來的：複製出去的那一份收不到更新，潮汐修好的錯誤，它還是錯的。' },
    { answer: { ...RATE, lowest: '書籍頁' }, rule: 'value.wrong', why: '看自己做的處數最多，就以為採用率最低：書籍頁自己做了 16 處，但它一共有 90 處。比較比率，活動頁才是最低的。' },
  ],
};

const TARGET: Record<string, string> = { 't-swap': 'real', 't-new': 'real', 't-split': 'hollow', 't-retire': 'hollow', 't-seat': 'hollow', 't-fix': 'unseen', 't-guide': 'unseen' };
const targetExercise: CaseExercise = {
  id: 'dsy11-x-target', kind: 'classify', scenario: 'dsy11-target', title: '數字變高，產品有沒有變好',
  statement: '判斷七件事，各讓採用率和產品發生了什麼變化。先問：「直接使用」或「全部」的處數變了嗎？再問：有沒有頁面因此變好，或之後更容易變好？',
  items: ['t-retire', 't-swap', 't-fix', 't-seat', 't-new', 't-guide', 't-split'],
  categories: [{ id: 'real', label: '數字變高，產品也變好' }, { id: 'hollow', label: '數字變高，產品沒變好' }, { id: 'unseen', label: '數字沒變，產品變好' }],
  answer: TARGET,
  hints: [
    '採用率是一個分數：分子變大，或分母變小，它都會變高。',
    '本來就直接使用潮汐的地方，不管改得多好，處數都不變。',
    '座位圖改用潮汐的卡片，採用率會怎樣？顧客呢？',
  ],
  explanation: '數字變高，產品也變好：活動頁換回來，34 處從此跟著潮汐更新，顧客也拿到修好的日期選擇器；外送頁一開始就直接用，之後都跟著更新。數字變高，產品沒變好：換算法只改了數的方式，每個頁面都和上個月一樣；刪舊頁讓分母變小，可是沒有任何一處因此用上潮汐；座位圖依決策表本來就該留在產品裡，硬用潮汐的卡片拼，數字變高，顧客反而更難訂位。數字沒變，產品變好：修對比的地方本來就算「直接使用」，選錯變體的六個畫面也是，採用率看不到它們。三件沒變好的事，多半不是有人存心作假，而是目標訂在數字上，大家就會找最省力的方法讓數字變高。',
  mistakes: [
    { answer: { ...TARGET, 't-seat': 'real' }, rule: 'classify.category', why: '多用了潮汐的元件，就當成變好：座位圖需要的是看得出位置，卡片做不到。採用率不該是 100%，有些元件本來就該留在產品裡。' },
    { answer: { ...TARGET, 't-retire': 'real' }, rule: 'classify.category', why: '刪掉自己做的元件，聽起來像進步：刪的是沒有人看的頁面，分母變小，數字就高了。現在還在用的頁面，一處都沒有改。' },
    { answer: { ...TARGET, 't-guide': 'real' }, rule: 'classify.category', why: '產品變好，就以為數字也會變高：那六個畫面本來就用潮汐的按鈕，換成對的變體之後，還是同樣的處數。採用率看得到有沒有用，看不到用得對不對。' },
  ],
};

// ---- the lesson -----------------------------------------------------------------------------------------------------------
export const DSY11: LessonContent = {
  lessonId: 'DSY11',
  motivation: '潮汐走到 2.4.0，元件、文件與版本都整理好了，麻煩卻換了一種。書店把只有自己會用的報名卡直接加進潮汐；咖啡的提案三週沒有人回覆，乾脆自己做了一個；月報說採用率是 87%，會議上卻沒有人說得出這個數字怎麼算。沒有一件是元件做得不好，而是沒有說好誰決定、怎麼提、怎麼審、怎麼知道有沒有用。這一課替潮汐訂下這四件事：比較集中式與聯邦式治理，用流程圖畫出新元件的提案與審查，用決策表決定收不收，再用採用率看大家是不是真的在用，以及這個數字沒有說的事。',
  sections: [
    {
      id: 'dsy11-why', title: '為什麼需要治理',
      blocks: [
        { type: 'p', text: '一套設計系統剛開始時，做的人和用的人常常是同一群，有事當面說就好。潮汐現在有兩個產品在用，照顧它的是 DSY01 介紹過的維護小組，這一課稱為潮汐小組：兩位設計師與兩位工程師，每週各撥一半的時間。最近一年，他們遇到三件事：' },
        { type: 'table', head: ['發生的事', '後來', '沒有說好的是'], rows: [
          ['書店的工程師把「讀書會報名卡」直接加進潮汐', '只有書店用得到，也沒有人檢查過鍵盤焦點；之後每次改版，小組都要多照顧一個元件', '誰可以決定收進來、收之前要檢查什麼'],
          ['咖啡填了提案表，想要一個顯示外送進度的「進度列」', '三週沒有人回覆，咖啡自己做了一個；書店沒聽說，下個月也做了一個', '誰要答覆、多久之內答覆'],
          ['月報寫「潮汐的採用率 87%」', '會議上三個人算出三個數字，沒有人知道哪一個對', '採用率怎麼算、算來做什麼'],
        ] },
        { type: 'p', text: '把這些事說好，就是治理（governance）。DSY01 提過潮汐有一張提案表、每兩週審查一次，表一直都在，只是沒有寫：誰一定要答覆、沒有收的怎麼辦、有人不填表就直接改怎麼辦。治理要回答四個問題：' },
        { type: 'list', items: [
          '誰決定：集中在一個小組，還是由各產品的代表一起決定？',
          '怎麼提：需要新元件的人，要寫什麼、交給誰？',
          '怎麼審：由誰看、看什麼、不通過怎麼辦？',
          '有沒有用：怎麼知道大家真的在用，而不是各做各的？',
        ] },
        { type: 'p', text: '治理不是為了把人管住。規則太少，兩個團隊會各做一個；規則太多、答覆太慢，團隊覺得繞過去比較快，結果還是各做一個。好的治理有一個簡單的標準：照著規矩走，要比自己偷偷做一個更省事。' },
      ],
    },
    {
      id: 'dsy11-models', title: '誰來決定：集中式與聯邦式',
      blocks: [
        { type: 'p', text: '由誰照顧設計系統、由誰做決定，稱為治理模式。常見的分法來自 Nathan Curtis 2015 年的文章〈Team Models for Scaling a Design System〉。他整理出三種團隊：' },
        { type: 'list', items: [
          '單一團隊（solitary）：一個產品團隊做自己要用的元件，順便開放給別人。動得快，但一定先照顧自己的需要。',
          '集中式（centralized）：一組專門的人負責做元件、訂規則，供所有產品使用。',
          '聯邦式（federated）：各產品團隊派出代表，一起決定方向、一起做元件。',
        ] },
        { type: 'p', text: '兩個產品以上的公司，通常要在後兩種之間選。它們各有擅長的事：' },
        { type: 'table', head: ['', '集中式', '聯邦式'], rows: [
          ['誰做元件', '專門的小組', '產品團隊的代表，小組協助'],
          ['一致', '容易：都是同一群人做的', '要靠寫好的規則與審查'],
          ['貼近產品', '比較遠，常常不知道現場缺什麼', '比較近，做的人就是要用的人'],
          ['什麼時候變慢', '提案太多，全排在小組的門口', '代表忙自己的產品，或意見談不攏'],
          ['失敗的樣子', '變成守門員，團隊繞過它', '沒有人負責到底，做一半就停住'],
        ] },
        { type: 'p', text: '聯邦式聽起來像「大家一起來」，但 Curtis 特別提醒：聯邦式也需要一組專心投入的人。回覆提案、寫文件、發布新版本，這些事沒有人搶著做，卻少一件都不行。所以實務上常見的是混合的做法：一個小小的核心小組照顧基礎（token、按鈕），產品團隊貢獻其他的元件，再由小組審查與發布。' },
        { type: 'p', text: '沒有哪一種比較先進，只有合不合適。本課用三個問題判斷，這是教學模型，不是業界標準：' },
        { type: 'list', ordered: true, items: [
          '有沒有一組人，至少用一半的時間照顧系統？沒有的話，集中式沒有人做，聯邦式也沒有核心：先由一個團隊維護。',
          '這組人自己做得完嗎？各產品要的東西他們都會做，也來得及做，就用集中式：要協調的人最少。',
          '做不完的話，產品團隊有沒有固定撥出時間、做得出元件的人？有，就用聯邦式；沒有，只能先維持集中式，同時縮小範圍，或去爭取人手。',
        ] },
        { type: 'p', text: '用潮汐走一次。第一題：小組四個人，每週撥一半的時間，有。第二題：咖啡的外送、書店的讀書會，小組都不熟，提案常常要等三週，做不完。第三題：書店與咖啡各有一位設計師和一位工程師，主管答應每週固定撥一天，有。所以潮汐改採聯邦式：產品團隊做元件，潮汐小組審查、發布與維護。換成你，會替下面這些組織選哪一種？' },
        { type: 'example', id: 'dsy11-orgs' },
      ],
    },
    {
      id: 'dsy11-bpmn', title: '把規則畫成流程圖',
      blocks: [
        { type: 'p', text: '「審查通過才能發布」這句話，每個人讀到的可能都不一樣：誰審查？幾項？不通過呢？把它畫成流程圖，沒說清楚的地方就會露出來。BPMN（Business Process Model and Notation）是業界常用的流程圖標記法，系統分析與設計島的 SA07 與管理資訊系統島的 MIS04 有完整的介紹。這一課只用下面六種符號，沒學過也能看懂：' },
        { type: 'table', head: ['符號', '畫法', '意思'], rows: [
          ['開始事件、結束事件', '細線的圓、粗線的圓', '流程從哪裡開始、在哪裡結束；結束可以不只一個'],
          ['工作', '圓角的框', '有人要做的一件事'],
          ['順序流', '實線的箭頭', '做完這一件，接著做哪一件'],
          ['池與泳道', '池是一個大框，泳道是裡面的一條橫帶', '池是一個組織；泳道說明每一步由誰負責'],
          ['互斥閘道', '菱形，裡面一個 ×', '看條件，只走其中一條路；分開的路也用它收回來'],
          ['平行閘道', '菱形，裡面一個 ＋', '每一條路同時走；收回來時，要等每一條都到齊'],
        ] },
        { type: 'p', text: '先看一個比較小的流程：產品團隊發現潮汐的元件有錯，回報之後會怎樣？' },
        { type: 'example', id: 'dsy11-d-bug' },
        { type: 'p', text: '圖上有兩處值得細看。第一處是互斥閘道「是元件的錯？」：如果是頁面自己寫錯，流程走另一條路，由潮汐小組說明頁面怎麼改，然後結束。所以不管結果是哪一種，回報的人都有答覆。第二處是平行閘道「分頭準備」：小組寫變更紀錄，產品團隊同時拿修好的元件試用，兩件都做完，才收在「準備好了」，接著發布。箭頭每跨過一條泳道，就是一次交接，也是最容易停下來沒人管的地方。' },
        { type: 'p', text: '有些工作要重做，流程圖上就是迴圈。下面是小組寫文件的做法：寫完請新人試讀，看不懂就回去重寫。迴圈有一個入口，也就是互斥閘道「開始寫」，第一次寫和退回來重寫，都從這裡進去。' },
        { type: 'example', id: 'dsy11-d-loop' },
        { type: 'p', text: '練習時，網站會檢查你畫的圖，每一條規則都標出它屬於哪一種：BPMN 的規定，或是本課的規則。本課的規則是為了教學與自動檢查而加上的，比 BPMN 嚴格；違反它的圖，不一定違反 BPMN。' },
        { type: 'table', head: ['檢查的項目', '屬於', '說明'], rows: [
          ['互斥閘道分出去的路要寫條件，最多一條不寫', 'BPMN 的規定', '不寫的那一條是預設：其他條件都不成立時走它'],
          ['工作與事件只有一條路進、一條路出', '本課的規則', 'BPMN 允許一個工作直接接出兩條路；本課要求分岔與會合都畫閘道'],
          ['分開與收回用同一種閘道', '本課的規則', 'BPMN 不要求閘道成對'],
          ['迴圈從互斥閘道出來，回到前面的互斥閘道', '本課的規則', 'BPMN 允許直接接回任何一個較早的工作'],
          ['每個元素都走得到、也走得完，而且都在一條泳道裡', '本課的規則', 'BPMN 不檢查走不走得到，也可以不畫泳道'],
        ] },
      ],
    },
    {
      id: 'dsy11-process', title: '新元件的提案與審查',
      blocks: [
        { type: 'p', text: '回到新元件。從有人提出需要，到元件上線，或得到一個「這次不做」的答覆為止，這整段稱為貢獻流程（contribution process）。書店與咖啡各自做了一個進度列之後，兩邊和潮汐小組說好了四個原則：' },
        { type: 'list', items: [
          '先找現成的：提案先由潮汐小組和現有的元件比對。夠用，就不必做新的。',
          '提案一定有答覆：兩週內給答案。不做，也要說明為什麼、該改用什麼。',
          '審查同時進行：設計審查和無障礙審查一起開始，都做完再看結果，製作的人一次拿到全部的意見。',
          '沒通過可以回來：改好再審，不必重寫提案。',
        ] },
        { type: 'p', text: '提案不用長，回答三題就夠：哪個產品的哪些畫面需要它？現有的元件為什麼不夠用？誰來做？寫得越細的提案，不一定越好；花一整天寫的提案被退回，下次就沒有人想寫了。' },
        { type: 'p', text: '審查則要說清楚由誰看、看什麼，才不會變成「我覺得不好看」。潮汐的兩項審查，內容就是前面學過的東西：' },
        { type: 'table', head: ['審查', '由誰負責', '看什麼'], rows: [
          ['設計審查', '潮汐小組', '顏色與間距有沒有用 token（DSY02）、變體與屬性的名稱合不合規格（DSY05、DSY06）、文件寫了沒有（DSY08）'],
          ['無障礙審查', '集團的無障礙小組', '名稱與狀態、鍵盤操作、焦點、對比（DSY07 的規格）'],
        ] },
        { type: 'p', text: '兩項都通過，代表檢查過的這些事沒有問題，不代表元件符合 WCAG 的每一條準則，也不代表用到它的頁面就不必再檢查。' },
        { type: 'p', text: 'DSY09 留下一個問題：誰可以決定廢棄一個元件？用同一套流程就能回答。廢棄也要先提案，寫明換成什麼、怎麼換；決定之前，一定要問過還在用它的產品團隊，因為換頁面的是他們。潮汐小組最後決定，也負責公告與通知期。' },
        { type: 'callout', tone: 'tip', title: '流程的輕重，要配合改變的大小', text: '修一個錯字也要兩項審查，大家很快就會繞過流程。潮汐把改變分成兩種：修正錯誤，走上一節那張圖，小組確認就可以發布；新增元件或新的選項，才走完整的提案與審查。' },
        { type: 'p', text: '四個原則有了，還差一張圖。練習「畫出新元件的貢獻流程」請你把它畫出來：上一節的兩個結束、平行與迴圈，這一張圖都會用到。' },
      ],
    },
    {
      id: 'dsy11-triage', title: '收不收：一張決策表',
      blocks: [
        { type: 'p', text: '流程圖的第一個菱形只問「現有元件夠用嗎」。真正的提案沒有這麼單純：有的加一個選項就夠用，有的只有一個產品需要，有的連樣子都還沒想好。如果沒有標準，審查會就會看誰的聲音大、誰比較急。潮汐小組先把可能的結果寫成四種：' },
        { type: 'table', head: ['結果', '意思', '之後呢'], rows: [
          ['留在產品裡', '提案的產品自己做、自己維護', '另一個產品也需要時，再提一次'],
          ['擴充現有元件', '替已經有的元件多加一個選項', '大家不必多學一個元件；選項也不能無限加，DSY05 算過它會讓組合變多少'],
          ['收進潮汐', '成為正式的元件，走完整的貢獻流程', '寫進承諾，之後要改就照版本規則（DSY09）'],
          ['先當實驗', '兩個產品可以試用，文件上標示「實驗」', '不在承諾裡，隨時會改；樣子定了再提一次'],
        ] },
        { type: 'p', text: '再用三個問題決定是哪一種，寫成決策表。下面是這張表，以及等著處理的八件提案：' },
        { type: 'example', id: 'dsy11-proposals' },
        { type: 'p', text: '用「價格標籤」走一次：書店與咖啡都要同時顯示原價與特價，兩個產品都需要；現有的元件加選項也做不到；兩邊的樣子三年沒變過，已經穩定。查表是 R3：收進潮汐。注意這三個問題沒有問什麼：沒有問誰提的、急不急，也沒有問用在幾個畫面。用在很多畫面，只代表它對那一個產品很重要；很急，產品可以先自己做，提案照走。' },
        { type: 'callout', tone: 'note', title: '這張決策表是教學模型', text: '別的設計系統有別的標準。英國政府的 GOV.UK 設計系統公開了它的貢獻準則：提案時看是不是有用（useful，有證據顯示很多服務都需要）、是不是獨特（unique，沒有重複已經有的）；發布前再看是不是好用、一致、通用（usable、consistent、versatile）。產品很多的公司，也可能要三個以上的產品需要才收。重點是先寫下來，每一件都用同一把尺。練習的答案以潮汐的表為準。' },
      ],
    },
    {
      id: 'dsy11-adoption', title: '採用率：有多少地方真的在用',
      blocks: [
        { type: 'p', text: '流程訂好了，怎麼知道它有沒有效？常用的指標是採用率（adoption rate）：該用設計系統的地方，有多少真的用了。麻煩的是，採用率沒有公認的算法：有人數畫面，有人數設計檔裡的元件，有人數程式裡的元件。算法不同，數字就不能互相比較。所以第一件事是寫下定義。本課這樣定：' },
        { type: 'p', text: '採用率 ＝ 直接使用潮汐元件的處數 ÷ 全部元件的處數 × 100%。畫面上每放一個元件，就算一處，它可能有三種來源：' },
        { type: 'table', head: ['來源', '意思', '潮汐更新時', '算採用嗎'], rows: [
          ['直接使用', '從潮汐拿來，沒有改裡面的東西', '跟著更新', '算'],
          ['複製後修改', '把潮汐的程式複製一份，改成自己要的樣子', '不會更新', '不算'],
          ['自己做的', '和潮汐沒有關係', '不會更新', '不算'],
        ] },
        { type: 'p', text: '複製後修改的元件，看起來和潮汐很像，很容易被算進去。但共用元件最大的好處是改一次、每一處都好：2.4.0 修好了日期選擇器被手機鍵盤蓋住的錯誤，直接使用的頁面升級就好了，複製出去的那一份還是錯的。收不到更新，就不算採用。' },
        { type: 'p', text: '先用小的例子算一次。咖啡給店員用的後台有 20 處元件：直接使用 12 處、複製後修改 5 處、自己做的 3 處。採用率是 12 ÷ 20 × 100%，也就是 60%。下面是顧客看得到的五個區域，換你算：' },
        { type: 'example', id: 'dsy11-usage' },
        { type: 'p', text: '圖把五個區域放在一起，一眼就看得出哪一區複製得多；要知道確切的採用率，還是得回到表上算。月報寫的是 87%，是怎麼算出來的？對不對？' },
      ],
    },
    {
      id: 'dsy11-limits', title: '數字沒有說的事',
      blocks: [
        { type: 'p', text: '採用率低，不等於團隊不配合。複製後修改，常常是因為潮汐的元件少了什麼：活動頁每一檔都要換底圖，潮汐的卡片換不了，只好複製一份來改。所以看到低的數字，先去問「你們改了什麼、為什麼」，答案往往就是下一件提案。採用率高，也不等於用得好：一個畫面放了三個主要按鈕，每一個都算直接使用。目標也不會是 100%：決策表說該留在產品裡的元件，本來就不必勉強換成潮汐的。' },
        { type: 'p', text: '更要小心的是把數字變成目標。有一句話常被稱為古德哈特定律（Goodhart’s law）：一個指標一旦變成目標，就不再是好的指標。原因不難懂，讓數字變高的方法很多，讓產品變好只是其中一種，而且常常是最費力的一種。潮汐就遇過：' },
        { type: 'example', id: 'dsy11-target' },
        { type: 'p', text: '這不是說不要看採用率，而是不要只看它。潮汐小組每一季盤點一次，同時看另外兩件事：提案平均幾天得到答覆、複製後修改的處數是變多還是變少；再挑一個最低的區域，去和團隊談一個小時。' },
        { type: 'p', text: '四個問題都有答案了。潮汐把它們寫成一頁，放在文件的開頭。要替自己的團隊訂規則，也可以從這張表開始，把每一格換成你們的答案：' },
        { type: 'table', head: ['問題', '潮汐的答案'], rows: [
          ['誰決定', '聯邦式：產品團隊做元件，潮汐小組審查、發布與維護'],
          ['怎麼提', '回答三題的提案，兩週內一定有答覆，不收的也說明理由'],
          ['怎麼審', '先查決策表，四種結果；要做的，設計審查與無障礙審查同時進行'],
          ['有沒有用', '每一季盤點採用率，先問原因，不當成考核的目標'],
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy11-q1', prompt: '咖啡填了提案表，三週沒有人回覆，就自己做了一個進度列。要讓這件事不再發生，規則最該補上哪一條？',
      options: [
        '產品團隊不可以自己做任何元件',
        '提案表再多十個欄位，讓小組一次就看清楚',
        '誰要在幾天內答覆，不收的也要答覆',
        '把潮汐的程式庫開放給每一個人直接修改',
      ],
      answer: 2,
      explanation: '提案送出去了，問題出在沒有人負責回覆。寫明誰、幾天內答覆，連不收的也要說明，咖啡才等得下去。禁止自己做，只會讓團隊偷偷做；欄位變多，提案更慢；開放直接修改不必等，卻會像讀書會報名卡，沒有人檢查就進了潮汐。',
    },
    {
      id: 'dsy11-q2', prompt: '假設潮汐改成集中式：四個人的小組決定一切，也做全部的元件。小組不熟咖啡的需求，工作又排到兩個月後。最可能先發生什麼事？',
      options: [
        '兩個產品的按鈕越來越不一樣，因為沒有人統一決定',
        '咖啡等不及，自己做一份，繞過潮汐',
        '產品團隊的代表意見太多，開會談不攏，什麼都決定不了',
        '沒有人寫文件，也沒有人發布新版本',
      ],
      answer: 1,
      explanation: '集中式容易一致，弱點是人手有限、離產品比較遠：提案全排在小組門口，等不到的團隊就繞過去。按鈕不一樣，是沒有人統一決定的結果，集中式正好相反；代表談不攏、沒有人寫文件與發布，是聯邦式缺少協調或缺少核心小組時的問題。',
    },
    {
      id: 'dsy11-q3', prompt: '有人提議：既然採用聯邦式，就解散潮汐小組，由書店與咖啡有空的時候一起維護。這樣做最大的問題是什麼？',
      options: [
        '產品團隊做的元件，一定比小組做的差',
        '只剩兩個團隊，就變回集中式了',
        '聯邦式規定一定要有三個以上的產品',
        '答覆、文件與發布，沒有人負責到底',
      ],
      answer: 3,
      explanation: 'Curtis 提醒過，聯邦式也需要一組專心投入的人。有空才做，代表忙的時候沒有人做，而答覆提案、寫文件、發布新版本正是最容易被排到後面的事。產品團隊熟悉自己的需要，做出來的元件不一定比較差；集中式是由一組專門的人負責，正好相反；聯邦式也沒有規定要幾個產品。',
    },
    {
      id: 'dsy11-q4', prompt: '設計審查與無障礙審查同時進行，規定兩項都做完才看結果。畫圖時，如果用平行閘道分開、卻用互斥閘道收回，照這張圖走會怎樣？',
      options: [
        '先做完的一項就往下走，不等另一項',
        '流程永遠停在收回的地方，等一條不會來的路',
        '兩項審查變成一前一後，不再同時進行',
        '沒有差別，兩種閘道都能把分開的路收成一條',
      ],
      answer: 0,
      explanation: '互斥閘道收回時不等待，哪一條先到就往下走，所以只看了一項就可能發布，之後的步驟也會因每條路各走一次。停住不動是相反的錯：用互斥分開，只走其中一條，卻用平行收回，等兩條都到。一前一後要看順序流怎麼接，和收回的閘道無關。',
    },
    {
      id: 'dsy11-q5', prompt: '同事畫了一張 BPMN 圖：一個工作後面直接接出兩條順序流，沒有畫閘道。放到本站檢查，被標出錯誤。哪一個說法最恰當？',
      options: [
        '他違反 BPMN：分岔的地方一定要畫閘道',
        '他違反本課的規則，BPMN 則允許這樣畫',
        '本站檢查錯了：BPMN 對怎麼分岔沒有任何規定，想怎麼畫都可以',
        '他應該把兩條順序流都改成訊息流',
      ],
      answer: 1,
      explanation: 'BPMN 允許一個工作直接接出好幾條順序流；本課要求分岔與會合都畫閘道，結構才看得清楚，也才能自動檢查。所以這張圖只是不合本課的規則。BPMN 對分岔仍有自己的規定，例如互斥閘道的條件；訊息流畫在不同的池之間，不能用來分岔。',
    },
    {
      id: 'dsy11-q6', prompt: '書店與咖啡都想要「語音搜尋」，現有的元件加選項也做不到，樣子每兩週換一次。查表是「先當實驗」，不是「收進潮汐」。主要的理由是什麼？',
      options: [
        '語音搜尋太新了，顧客不一定會用',
        '只有兩個產品需要，至少要有三個才能收進來',
        '潮汐小組沒有人做過語音，收進來也維護不了',
        '收進來就是承諾，樣子一改就可能破壞它',
      ],
      answer: 3,
      explanation: '表上和「收進潮汐」只差一題：設計穩定了嗎。收進來的元件寫在承諾裡，屬性與尺寸一改，可能就要發主版號（DSY09），用到的頁面都要跟著動。標示為實驗，就不在承諾裡，兩個產品一樣可以試用。潮汐的表沒有要求三個產品，也沒有問顧客會不會用、小組會不會做。',
    },
    {
      id: 'dsy11-q7', prompt: '甲產品有 40 處元件，其中 30 處直接使用設計系統；乙產品有 60 處，其中 10 處直接使用。依本課的定義，合起來的採用率是多少？',
      options: ['40%', '46%', '75%', '17%'],
      answer: 0,
      explanation: '合起來是（30 + 10）÷（40 + 60）＝ 40 ÷ 100 ＝ 40%。46% 是把甲的 75% 和乙的 17% 直接平均，忘了乙的元件比較多；75% 與 17% 只是其中一個產品的採用率。要合併比率，先把處數加起來再除。',
    },
    {
      id: 'dsy11-q8', prompt: '盤點發現活動頁的採用率只有 31%，很多元件是從潮汐複製出去再修改的。潮汐小組第一步最該做什麼？',
      options: [
        '把活動頁從盤點裡拿掉，它本來就和別的頁面不同',
        '要求活動頁月底前全部換回來，否則不准上線',
        '問活動頁的團隊改了什麼、為什麼要改',
        '馬上照活動頁的樣子改潮汐的元件，讓每個產品一起變',
      ],
      answer: 2,
      explanation: '採用率指出該去問誰，沒有說原因。也許潮汐的卡片少了一個選項，那就是下一件提案；也許他們只是不知道有這個元件，那該改的是文件。拿掉不看，問題還在；強迫換回來，需要沒有解決，團隊會換別的方法繞過；直接照著改，等於沒有審查就收了一件只有一個區域要的改變。',
    },
  ],
  models: {
    diagrams: [
      {
        id: 'dsy11-d-bug', title: '元件的錯誤：從回報到修好',
        description: '池是島嶼生活集團，兩條泳道是產品團隊與潮汐小組。互斥閘道「是元件的錯？」只走一條路，兩條路各有自己的結束；平行閘道把寫變更紀錄與試用分開、同時進行，再一起收回。',
        diagram: bpmn({ pools: [[GROUP, [PRODUCT, TIDE]]], nodes: BUG_NODES, links: BUG_LINKS }, 'b'),
      },
      {
        id: 'dsy11-d-loop', title: '寫文件：看不懂就重寫',
        description: '互斥閘道「開始寫」是迴圈的入口，收回第一次寫與退回重寫兩條路；互斥閘道「新人看得懂？」決定回去，或離開迴圈、讓文件上線。',
        diagram: bpmn({
          nodes: [['start', '元件做好了'], ['xor', '開始寫'], ['task', '寫文件'], ['task', '請新人試讀'], ['xor', '新人看得懂？'], ['end', '文件上線']],
          links: [['sequence', '元件做好了', '開始寫'], ['sequence', '開始寫', '寫文件'], ['sequence', '寫文件', '請新人試讀'], ['sequence', '請新人試讀', '新人看得懂？'],
            ['sequence', '新人看得懂？', '文件上線', '看得懂'], ['sequence', '新人看得懂？', '開始寫', '看不懂']],
        }, 'l'),
      },
    ],
    exercises: [flowExercise],
  },
  cases: {
    scenarios: [orgs, proposals, usage, target],
    exercises: [orgsExercise, proposalsExercise, rateExercise, targetExercise],
  },
};
