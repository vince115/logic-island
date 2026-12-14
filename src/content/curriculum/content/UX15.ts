import type { LessonContent } from '../schema';
import type { CaseExercise, CaseOption, CaseScenario, MatrixRule } from '@/lib/case/types';
import { bpmn, sitemap, type Link, type SiteBranch, type SitePage } from '@/lib/model/build';
import type { ModelExercise } from '@/lib/model/types';

/**
 * UX15 UX 研究島綜合專題：一個功能的研究報告. The island's capstone (challenge-stages, as SA20 and MIS20): five stages on one feature
 * of 「港灣運動中心」, 候補與退費 of the group classes, with CA1 and CA7 (case-analysis) and MD2 and MD7 (model-diagram).
 * The thread: research questions to methods (stage 1) → thirteen notes into four themes, findings 1–4 (stage 2) → the six
 * parents' scores for the small stages of waiting, finding 5, and three new pages on UX10's site map (stage 3) → the
 * waiting list's flow, and the prototype test's problems by UX14's severity rule, three of them findings 6–8 (stage 4) →
 * recommendations against findings 1–8 (stage 5) → what the report holds.
 * Nothing the learner must find is on the page: finding 5 is named only as 「你算出的那一個」, the text works out one other
 * small stage (得知額滿, 2.3) and the sample finding of the last section quotes that number. The example diagrams are a
 * library's (a page a level too deep; a flow without a loop). New people: J11–J16 (parents who never got a place), T6–T10
 * (parents who tested the prototype). The waiting-list and refund rules are the story's. Every number is illustrative (示意).
 */

type Node = [kind: string, name: string];
const seq = (from: string, to: string, label?: string): Link => ['sequence', from, to, label];
const task = (name: string) => ({ name, kinds: ['task'] });
const event = (name: string) => ({ name, kinds: ['start', 'end'] });
const gateway = (name: string) => ({ name, kinds: ['xor', 'and'] });
const page = (name: string) => ({ name, kinds: ['page'] });

// ---- Scenarios ---------------------------------------------------------------------------------------------------------
/** Section 2 (worked): the plan. Who decides what is left to the exercise. */
const plan: CaseScenario = {
  id: 'ux15-plan', title: '候補與退費的研究計畫（節錄，示意）',
  description: '研究員和營運組談過之後，把這一輪研究寫成一頁。最上面寫的是要決定的事，不是要用的方法。',
  tables: [{
    id: 'plan', title: '研究計畫', head: ['項目', '內容'],
    rows: [
      ['要決定的事', '候補與退費能不能跟著新網站上線；上線之前要先改什麼'],
      ['已經知道的', '兒童游泳每一期都在開放當天額滿；「等待」是旅程裡最低的階段（UX09）；櫃台用一本手寫的筆記本記候補（UX06）'],
      ['還不知道的', '一直沒有補上的家長遇到什麼；櫃台怎麼挑出下一位；家長用原型做不做得完'],
      ['找誰', 'J11–J16：登記過候補、一直沒有補上的六位家長。P11、P12：櫃台人員。T6–T10：試用原型的五位家長'],
      ['同意', '櫃台先問願不願意，願意的人才由研究員聯絡；紀錄只寫代號，隨時可以退出（UX03）'],
      ['時程', '第 1 週訪談與觀察；第 2 週整理、放進地圖、畫流程；第 3 週測試原型、寫報告'],
      ['這次不做', '不研究上班族、學生與退休長者，報告裡要寫明'],
    ],
  }],
};

/** Stage 1: eight questions, listed in no order of method. */
const questions: CaseScenario = {
  id: 'ux15-questions', title: '團隊列出的八個問題',
  description: '營運組、廠商、設計師和櫃台人員各寫下想知道的事，研究員合併成八個問題，還沒有排順序，也還沒有決定怎麼找答案。',
  cards: [
    { id: 'q-finish', text: '收到通知的家長，用廠商的原型回覆並繳費，做得完嗎？停在哪一步？' },
    { id: 'q-quit', text: '一直沒有補上的家長，是在什麼時候、因為什麼事，決定不再等下去？' },
    { id: 'q-rate', text: '開課前三天才取消的人，學費應該退五成，還是改成三成？' },
    { id: 'q-next', text: '有人取消時，P11 翻開筆記本之後，實際上怎麼挑出下一個要打的人？' },
    { id: 'q-menu', text: '想知道自己排到第幾位的家長，在新的網站地圖上會先選哪一個分類？畫面都還沒有設計。' },
    { id: 'q-weeks', text: '登記候補之後的那幾週，家長替孩子做了哪些別的安排？' },
    { id: 'q-ask', text: 'P12 說退費都照公告回答；民眾真的來問的時候，P12 還會查什麼、問誰？' },
    { id: 'q-amount', text: '讀完原型上的退費說明，家長說得出自己這一次能拿回多少錢嗎？' },
  ],
};

/** Stage 2: thirteen notes; n-locker says two things (accepted both ways), n-park belongs to no theme. */
const notes: CaseScenario = {
  id: 'ux15-notes', title: '訪談與觀察的十三張便條',
  description: '便條來自六位一直沒有補上名額的家長（J11–J16），以及開課前一週，研究員在櫃台旁觀察的一個下午（P11、P12）。每一張都寫了來源，全部混在一起，還沒有歸群；內容與次數都是示意的。',
  cards: [
    { id: 'n-park', text: 'J16：假日來游泳時，在停車場繞了三圈才找到位子。' },
    { id: 'n-noon', text: 'J13：開課那天還守著電話，過了中午才確定這一期沒有了。' },
    { id: 'n-four', text: 'J11：候補的三個星期裡打了四次電話，每次都問同一句：「現在排到哪裡？」' },
    { id: 'n-locker', text: 'J12：上班時漏接一通電話，回撥才知道已經找了下一位；自己還在不在名單上，沒有問到答案。' },
    { id: 'n-rule', text: 'J14：公告上寫「依規定退費」，看完還是不知道自己算哪一種。' },
    { id: 'n-count', text: '觀察：一個下午有七個人來問候補的順位，P11 每次都翻開筆記本，從頭數一遍。' },
    { id: 'n-night', text: '觀察：名字旁邊寫著「晚上打」的，P11 先跳過，打給後面的人；下班之前沒有再打。' },
    { id: 'n-boss', text: '觀察：三個人來問退費，P12 都先念一遍公告，其中兩次還打電話問了主管。' },
    { id: 'n-other', text: 'J15：不敢先報別家的課，開課後自己打電話來問，才知道名單早就收掉了。' },
    { id: 'n-eight', text: 'J16：請櫃台晚上八點以後再打，後來一通電話也沒有接到。' },
    { id: 'n-about', text: 'J14：櫃台只說「前面還有幾位」，是兩位還是十位，聽不出來。' },
    { id: 'n-sunday', text: 'J11：想先報週日班，問取消之後能拿回多少；櫃台說要問過主管，隔天才回電。' },
    { id: 'n-list', text: 'P12 說：「開課之後名單就收起來，沒有補上的人，我們不會再一個一個打。」' },
  ],
};

/**
 * Stage 3, CA7: six parents' totals (1–5 each, so 6–30) for five small stages of waiting. Hidden: the averages (÷ 6: 2.3, 3.3,
 * 1.8, 2.2, 1.3) and each stage's distance below the highest total ((20 − 總分) ÷ 6: 1.0, 0.0, 1.5, 1.2, 2.0). The count column
 * is a trap: all six gave 等候消息 a 1 or a 2, but its average is not the lowest.
 */
const waiting: CaseScenario = {
  id: 'ux15-waiting', title: '把「等待」放大：五個小階段的分數',
  description: '訪談的最後，研究員把「等待」拆成五個小階段，請 J11–J16 回想這一期，替每個小階段打 1 到 5 分（1 很糟、3 普通、5 很好）。「總分」是六位的分數相加；「低分人數」是六位裡給 1 分或 2 分的人。數字是示意的。',
  tables: [{
    id: 'waiting', title: '五個小階段的分數', head: ['小階段', '總分', '低分人數'], numeric: ['總分', '低分人數'],
    rows: [['得知額滿', '14', '4'], ['登記候補', '20', '1'], ['等候消息', '11', '6'], ['詢問順位', '13', '4'], ['確定落空', '8', '5']],
    derive: [
      { name: '平均', op: 'div', a: { column: '總分' }, b: { value: '6' }, decimals: 1 },
      { name: '少的總分', op: 'sub', a: { value: '20' }, b: { column: '總分' }, decimals: 0 },
      { name: '差距', op: 'div', a: { column: '少的總分' }, b: { value: '6' }, decimals: 1 },
    ],
  }],
};

/** Stage 4: eight problems of the prototype test. The cards never name 影響, 恢復 or a severity. */
const tests: CaseScenario = {
  id: 'ux15-tests', title: '五位家長試用候補原型，遇到的八個問題',
  description: 'T6–T10 是五位替孩子報過課的家長，用手機操作廠商的原型，做三件事：收到「有名額了」的通知之後完成該做的事、查自己排到第幾位、取消一門課並說出能拿回多少錢。主持人沒有給提示。下面是研究員整理出的八個問題（示意）。',
  cards: [
    { id: 'x-rank', text: 'T6、T7、T9、T10 看到「3／12」，停下來想了一下，才說出自己排在第三位。' },
    { id: 'x-word', text: 'T8 看到通知上的「遞補」兩個字，念了兩次，接著往下做。' },
    { id: 'x-paid', text: 'T7、T10 回覆「要」之後，看到「已收到你的回覆」就關掉網站，沒有繳費；結束時問起，兩位都說名額已經是自己的了。' },
    { id: 'x-card', text: 'T10 在繳費頁漏填一格，按鈕按了沒有反應，也沒有說哪裡不對，當下付不了；後來自己找到漏填的那一格，完成繳費。' },
    { id: 'x-login', text: 'T6、T8、T9 從通知的連結進來，被要求登入，卻忘了密碼，當下回覆不了；三位都自己用「重設密碼」，再回到通知完成回覆。' },
    { id: 'x-switch', text: 'T9 想查錢退到哪裡，先打開寫規則的那一頁，看了一眼，自己換到另一頁找到了。' },
    { id: 'x-deadline', text: '通知寫著九個小時前送出，T6 卻以為 24 小時是從打開的那一刻算起，說出的期限晚了九個小時，到測試結束都沒有發現。' },
    { id: 'x-refund', text: 'T7、T8、T10 看到退費的金額，不知道是怎麼算的，各自對照規則和日期算了一遍，才確定沒有錯。' },
  ],
};

/** Stage 5: findings 1–8 (finding 5 is named by the learner's own result) and six recommendations, one without any evidence. */
const evidence: CaseScenario = {
  id: 'ux15-evidence', title: '八個發現，與六條建議的草稿',
  description: '卡片是團隊寫的六條建議草稿，有的是設計師寫的，有的是廠商或營運組寫的，都還沒有附上證據。接著的表是前面幾關累積下來的發現，編號和前面相同；第四關的問題這裡只列三個。',
  cards: [
    { id: 'r1', text: '建議一：退費的頁面列出取消日、第一堂課的日期與套用的規則，並寫出會退回多少錢。' },
    { id: 'r2', text: '建議二：在候補的頁面顯示目前排到第幾位，名單一有變動就更新。' },
    { id: 'r3', text: '建議三：在候補的頁面加一間聊天室，讓正在等的家長互相打氣。' },
    { id: 'r4', text: '建議四：有名額時用簡訊與 Email 通知，並寫明最晚幾月幾日幾點以前回覆。' },
    { id: 'r5', text: '建議五：開課前一天，告訴還在名單上的人這一期沒有補上，名單到此為止。' },
    { id: 'r6', text: '建議六：回覆「要」之後直接進到繳費，並寫著「還沒完成，繳費之後名額才是你的」。' },
  ],
  tables: [{
    id: 'findings', title: '編了號的發現', head: ['發現', '內容', '來自'],
    rows: [
      ['1', '排到第幾位，只能一直問', '第二關'],
      ['2', '電話打來的時候，剛好接不了', '第二關'],
      ['3', '沒有補上，也沒有人說結束了', '第二關'],
      ['4', '能退多少，要問過才知道', '第二關'],
      ['5', '六位家長平均給分最低的小階段（你算出的那一個）', '第三關'],
      ['6', '回覆「要」就離開，以為名額已經是自己的', '第四關：T7、T10'],
      ['7', '把 24 小時的期限算錯，自己沒有發現', '第四關：T6'],
      ['8', '看不出退費的金額是怎麼算的', '第四關：T7、T8、T10'],
    ],
  }],
};

/** Section 7 (worked): one finding, from its evidence to its recommendation. It is none of findings 1–8. */
const sample: CaseScenario = {
  id: 'ux15-sample', title: '示範：報告裡的一個發現',
  description: '這個發現不在前面的八個裡。研究員把它寫成報告的一段，讓營運組看得到每一句話從哪裡來。內容是示意的。',
  tables: [{
    id: 'sample', title: '看到「已額滿」，不知道還能候補', head: ['部分', '寫法'],
    rows: [
      ['發現', '六位裡有兩位看到「已額滿」就離開網站，以為這一期沒有機會了，隔天聽別的家長說起，才打電話登記候補。'],
      ['證據', 'J12、J15 的訪談；六位家長替「得知額滿」打的平均是 2.3 分，其中四位給 1 分或 2 分（第三關）。'],
      ['限制', '六位都是後來有登記的人。看到「已額滿」就沒有再回來的人有多少，這次不知道。'],
      ['建議', '在「已額滿」旁邊放「加入候補」，並寫出目前有幾個人在等。'],
      ['怎麼確認', '改好之後再請五位家長試用；上線之後，看額滿的課程頁有多少人按下「加入候補」。'],
    ],
  }],
};

// ---- Case exercises ----------------------------------------------------------------------------------------------------
const METHODS: CaseOption[] = [
  { id: 'talk', label: '訪談沒有補上的家長' }, { id: 'watch', label: '到櫃台觀察' }, { id: 'tree', label: '樹狀測試' },
  { id: 'test', label: '可用性測試' }, { id: 'decide', label: '研究回答不了，要由營運組決定' },
];
const METHOD_ANSWER: Record<string, string> = {
  'q-finish': 'test', 'q-quit': 'talk', 'q-rate': 'decide', 'q-next': 'watch', 'q-menu': 'tree', 'q-weeks': 'talk', 'q-ask': 'watch', 'q-amount': 'test',
};

const THEMES: CaseOption[] = [
  { id: 'rank', label: '發現 1：排到第幾位，只能一直問' }, { id: 'call', label: '發現 2：電話打來的時候，剛好接不了' },
  { id: 'end', label: '發現 3：沒有補上，也沒有人說結束了' }, { id: 'refund', label: '發現 4：能退多少，要問過才知道' }, { id: 'aside', label: '先放旁邊' },
];
const NOTE_ANSWER: Record<string, string> = {
  'n-park': 'aside', 'n-noon': 'end', 'n-four': 'rank', 'n-locker': 'call', 'n-rule': 'refund', 'n-count': 'rank', 'n-night': 'call',
  'n-boss': 'refund', 'n-other': 'end', 'n-eight': 'call', 'n-about': 'rank', 'n-sunday': 'refund', 'n-list': 'end',
};

const SCORES = { avg: '2.2', low: '確定落空', gap: '2.0' };

const LEVELS: CaseOption[] = [{ id: 'severe', label: '嚴重' }, { id: 'medium', label: '中等' }, { id: 'minor', label: '輕微' }];
const LEVEL_ANSWER: Record<string, string> = {
  'x-rank': 'medium', 'x-word': 'minor', 'x-paid': 'severe', 'x-card': 'medium', 'x-login': 'severe', 'x-switch': 'minor', 'x-deadline': 'severe', 'x-refund': 'medium',
};

const RECOMMENDATIONS: CaseOption[] = [
  { id: 'r1', label: '建議一　退費明細' }, { id: 'r2', label: '建議二　顯示順位' }, { id: 'r3', label: '建議三　聊天室' },
  { id: 'r4', label: '建議四　通知寫明期限' }, { id: 'r5', label: '建議五　開課前告知' }, { id: 'r6', label: '建議六　接著繳費' },
];
const FINDINGS: CaseOption[] = [
  { id: 'f1', label: '1 只能一直問' }, { id: 'f2', label: '2 接不了電話' }, { id: 'f3', label: '3 沒人說結束' }, { id: 'f4', label: '4 退費要問過' },
  { id: 'f5', label: '5 最低的小階段' }, { id: 'f6', label: '6 沒繳費就離開' }, { id: 'f7', label: '7 算錯期限' }, { id: 'f8', label: '8 看不出怎麼算' },
];
const RESTS_ON: Record<string, string[]> = { r1: ['f4', 'f8'], r2: ['f1'], r3: [], r4: ['f2', 'f7'], r5: ['f3', 'f5'], r6: ['f6'] };
const EVIDENCE = Object.fromEntries(Object.entries(RESTS_ON).flatMap(([r, list]) => list.map(f => [`${r}|${f}`, 'x'])));
const EVIDENCE_RULES: MatrixRule[] = RECOMMENDATIONS.flatMap(({ id }): MatrixRule[] => {
  const on = RESTS_ON[id], off = FINDINGS.map(f => f.id).filter(f => !on.includes(f));
  return [
    { rule: 'count', label: '打勾的發現，說的要是這條建議處理的事', per: 'row', lines: [id], of: off, value: 'x', max: 0 },
    ...on.length ? [{ rule: 'count' as const, label: '支持這條建議的發現，都要勾到', per: 'row' as const, lines: [id], of: on, value: 'x', min: on.length }] : [],
  ];
});
const withoutCells = (...cells: string[]) => Object.fromEntries(Object.entries(EVIDENCE).filter(([key]) => !cells.includes(key)));

const exercises: CaseExercise[] = [
  {
    id: 'ux15-x-plan', kind: 'classify', scenario: 'ux15-questions', title: '第一關：每個問題，該去問誰、怎麼問',
    statement: '替八個問題各找一條最直接的路：訪談沒有補上的家長、到櫃台觀察、樹狀測試、可用性測試。有的問題不論問多少人、看多久，得到的都只是參考，最後仍然要有人拍板，放進「研究回答不了，要由營運組決定」。',
    items: Object.keys(METHOD_ANSWER), categories: METHODS, answer: METHOD_ANSWER,
    hints: [
      '先看問題問的是誰：家長的經歷、櫃台的做法，還是家長用新東西的結果？',
      '可用性測試和樹狀測試都在試新的設計。差別在於：回答這個問題的時候，需不需要有畫面可以操作？',
      '把每個問題想成已經得到答案：那個答案是一件發生過的事，還是一個「應該怎樣」的選擇？',
    ],
    explanation: '訪談：什麼時候決定不等、那幾週做了哪些別的安排，是家長自己的經歷，只有沒有補上的人說得出來。觀察：P11 怎麼挑下一位、P12 還會問誰，UX06 已經看過說法和做法不一樣，要看實際發生的那一次。樹狀測試：畫面還沒有設計，只看分類與標籤，就能知道家長會先往哪裡找（UX11）。可用性測試：做不做得完回覆與繳費、讀完說明說不說得出金額，都要有原型讓人操作或閱讀，再看結果。退五成還是三成是決定：研究可以告訴營運組晚取消的人遇到什麼事、看不看得懂規則，但成數牽涉收入、公平與法規，問再多家長也不會變成答案。',
    mistakes: [
      { answer: { ...METHOD_ANSWER, 'q-rate': 'talk' }, rule: 'classify.category', why: '以為問了家長就知道該退幾成：家長說得出自己希望拿回多少，但運動中心該定多少，是有人要負責的選擇。' },
      { answer: { ...METHOD_ANSWER, 'q-menu': 'test' }, rule: 'classify.category', why: '找不找得到，聽起來都是可用性測試；這個問題只問會選哪一個分類，畫面也還沒有，用文字的樹狀結構就能測，也比較早知道答案。' },
      { answer: { ...METHOD_ANSWER, 'q-next': 'talk' }, rule: 'classify.category', why: '家長只知道電話有沒有來，不知道櫃台翻開筆記本之後做了什麼，這件事要到櫃台才看得到。' },
      { answer: { ...METHOD_ANSWER, 'q-finish': 'talk' }, rule: 'classify.category', why: '問沒有補上的家長「這樣你會不會用」，得到的是想像；做不做得完、停在哪裡，要看人實際操作（UX04）。' },
    ],
  },
  {
    id: 'ux15-x-notes', kind: 'classify', scenario: 'ux15-notes', title: '第二關：十三張便條說了哪四件事',
    statement: '把十三張便條歸到四個主題；和候補、退費都無關的，放進「先放旁邊」。有一張便條同時說了兩件事，歸到其中任何一個主題都算對。',
    items: Object.keys(NOTE_ANSWER), categories: THEMES, answer: NOTE_ANSWER, accept: { 'n-locker': ['rank'] },
    hints: [
      '好幾張便條都有「電話」，說的卻是不同的事。問自己：這個人打電話或等電話，是為了什麼？',
      '分發現 1 和發現 3：這個人還在等，想知道前面有幾位；還是已經結束了，卻沒有人告訴這個人？',
      '同一件事，家長和櫃台各說了一半。把觀察的便條和家長的便條放在一起讀，看它們說的是不是同一件。',
    ],
    explanation: '發現 1：J11 打了四次電話、J14 聽不出「幾位」是多少、P11 一個下午從頭數了七遍，家長和櫃台被同一件事困住。發現 2：J12 上班時漏接、J16 請櫃台晚上再打，以及 P11 先跳過寫著「晚上打」的名字。UX06 看到 P11 跳過名字，這裡補上了後半段：跳過的人沒有再接到電話。發現 3：J13 守到中午、J15 開課後才問到、P12 說不會再一個一個打。發現 4：J14 看不懂公告、J11 要等主管、P12 念完公告還要問主管，三張合起來說明公告沒有寫到每一種情況。J12 的便條同時說了漏接和不知道還在不在名單上，歸在發現 1 也接受，最好的做法是拆成兩張（UX07）。停車場的便條和這個功能無關，留下來，但不放進這份報告。',
    mistakes: [
      { answer: { ...NOTE_ANSWER, 'n-noon': 'call' }, rule: 'classify.category', why: '看到「守著電話」就歸到接不了電話：J13 一直接得到，是沒有人打來說這一期已經結束。' },
      { answer: { ...NOTE_ANSWER, 'n-night': 'rank' }, rule: 'classify.category', why: 'P11 跳過名字，聽起來像是順位的問題；這張便條說的是註明「晚上打」的人，白天的電話找不到，後來也沒有人再打。' },
      { answer: { ...NOTE_ANSWER, 'n-park': 'rank' }, rule: 'classify.category', why: '不想讓任何一張落單，就替它找了一個主題；停車和候補無關，放在旁邊不是丟掉（UX07）。' },
      { answer: { ...NOTE_ANSWER, 'n-sunday': 'end' }, rule: 'classify.category', why: 'J11 還在等，沒有說到這一期結束；這張便條說的是想知道取消能拿回多少，要等主管回覆。' },
    ],
  },
  {
    id: 'ux15-x-scores', kind: 'table', scenario: 'ux15-waiting', title: '第三關之一：等待裡最低的一段',
    statement: '依「五個小階段的分數」回答三格。平均是總分除以打分數的人數，四捨五入到一位小數。最低的小階段就是報告的發現 5，第五關會用到。',
    blanks: [
      { id: 'avg', label: '「詢問順位」的平均（分，一位小數）', query: { query: 'cell', table: 'waiting', column: '平均', where: [{ column: '小階段', op: '==', value: '詢問順位' }], unit: '分' } },
      { id: 'low', label: '平均最低的小階段（填四個字的名稱）', query: { query: 'rank', table: 'waiting', by: { column: '平均' }, order: 'asc', label: '小階段', position: 1 } },
      { id: 'gap', label: '平均最高與最低的小階段，相差幾分（一位小數）', query: { query: 'rank', table: 'waiting', by: { column: '總分' }, order: 'asc', label: '差距', position: 1 } },
    ],
    hints: [
      '打分數的是幾位家長？題目的情境寫了代號的範圍。',
      '平均最低和低分的人最多，是兩個不同的問題。這裡問的是哪一個？',
      '相差幾分，先把兩個平均都算出來；也可以用兩個總分的差，再除以人數檢查。',
    ],
    explanation: '「詢問順位」是 13 ÷ 6，約 2.2 分。五個平均依序是 2.3、3.3、1.8、2.2、1.3，最低的是「確定落空」，最高的是「登記候補」，相差 3.3 － 1.3 ＝ 2.0 分（用總分算：12 ÷ 6）。團隊原本猜最難受的是「等候消息」，因為六位都給低分。可是六位的總分是 11，只可能是五位打 2 分、一位打 1 分；「確定落空」的總分是 8，五位給低分，五位打的都是 1 分，另一位打 3 分。只看人數，會漏掉分數低到什麼程度；只看平均，又會漏掉有一位覺得普通，所以兩個數字都寫進報告。這也替發現 3 找到第二種根據：沒有人來說結束了，正是家長最難受的一段。分數來自六位家長的回想，用來決定先看哪裡，不能當成全部家長的感受（UX09）。',
    mistakes: [
      { answer: { ...SCORES, low: '等候消息' }, rule: 'value.wrong', why: '看到低分人數是 6，就當成最低的階段；六位都不滿意，不代表不滿意的程度最深，要比的是平均。' },
      { answer: { ...SCORES, avg: '2.6' }, rule: 'value.wrong', why: '除以 5：五是最高分，也是小階段的數目，打分數的家長是 J11 到 J16，一共六位。' },
      { answer: { ...SCORES, gap: '12' }, rule: 'value.wrong', why: '直接把兩個總分相減；總分的差還要除以人數，才是平均相差幾分。' },
      { answer: { avg: '2.2', low: '確定落空' }, rule: 'value.missing', why: '找到最低的階段就停下來；沒有和最高的比，報告只能說「很低」，說不出低了多少。' },
    ],
  },
  {
    id: 'ux15-x-severity', kind: 'classify', scenario: 'ux15-tests', title: '第四關之二：八個問題，先修哪幾個',
    statement: '依第四關的評定表，替原型測試的八個問題評定嚴重度。每一個都先看影響，再看能不能自行恢復，最後數五位裡有幾位遇到。',
    items: Object.keys(LEVEL_ANSWER), categories: LEVELS, answer: LEVEL_ANSWER,
    hints: [
      '先不看人數，把八個問題分成兩堆：曾經做不下去或做錯了自己不知道的，以及一直做得下去的。',
      '第一堆裡，哪幾個是當事人自己找到路走回來的？沒有走回來的，表上要看人數嗎？',
      '第二堆只看人數。數代號，不要數那張卡片寫了幾行。',
    ],
    explanation: '嚴重的有三個。T7、T10 沒有繳費就離開，還以為名額是自己的；T6 把期限算晚了九個小時：都是做錯了自己不知道，也沒有恢復，所以不論幾位都是嚴重。忘記密碼的三位當下回覆不了，後來自己恢復了，但五位裡有三位被擋住，仍然是嚴重。中等的有三個：漏填一格只擋住 T10 一位，而且自己找到了；看「3／12」要想一下的有四位、看不出退費怎麼算的有三位，都做得完，只是拖慢，但超過一半的人都遇到。輕微的是「遞補」兩個字與打開了另一頁，各只有一位，而且一直做得下去。先修嚴重的，再修中等的；同一級裡，人數多的先修，所以忘記密碼（三位）排在沒有繳費（兩位）和算錯期限（一位）之前。這份清單只說哪一個問題比較傷人，還沒有說要怎麼改。',
    mistakes: [
      { answer: { ...LEVEL_ANSWER, 'x-deadline': 'minor' }, rule: 'classify.category', why: '只有 T6 一位遇到，就當成輕微；照著算錯的期限回覆，名額已經給了下一位，而 T6 完全不知道。' },
      { answer: { ...LEVEL_ANSWER, 'x-rank': 'severe' }, rule: 'classify.category', why: '四位遇到，是八個問題裡人數最多的，就排到最前面；四位最後都說對了，只是多想了一下，屬於拖慢。' },
      { answer: { ...LEVEL_ANSWER, 'x-login': 'medium' }, rule: 'classify.category', why: '自己恢復了，就降一級；表上寫著，擋住而能自行恢復的，還要看人數，這裡有三位。' },
      { answer: { ...LEVEL_ANSWER, 'x-paid': 'medium' }, rule: 'classify.category', why: '以為擋住的問題都要看人數；沒有恢復的，一兩位也是嚴重。兩位不知道自己沒有完成，當然也就不會回頭繳費。' },
    ],
  },
  {
    id: 'ux15-x-evidence', kind: 'matrix', scenario: 'ux15-evidence', title: '第五關：每一條建議，根據哪些發現',
    statement: '每一列是一條建議，每一欄是一個發現。發現說的事，正是這條建議要處理的，就打勾。有的建議只有一個發現支持，有的不只一個；哪一條建議找不到任何發現，就整列留白。發現 5 說的是哪一個小階段，用你在第三關算出的結果。',
    rows: RECOMMENDATIONS, columns: FINDINGS, values: [{ id: 'x', label: '✓' }], rules: EVIDENCE_RULES, reference: EVIDENCE,
    hints: [
      '一次只看一條建議，問：它做好之後，哪一個發現裡的人會不一樣？',
      '發現 1 到 4 來自訪談與觀察，6 到 8 來自測試。同一件事如果兩邊都看到，兩個都要勾。',
      '一條建議聽起來很體貼，不等於有人遇到它要處理的事。到便條和測試的問題裡找，找得到是誰說的嗎？',
    ],
    explanation: '建議一根據兩個發現：看公告或問櫃台都不知道能退多少（4），原型上寫了金額，卻看不出怎麼算（8）。建議二根據發現 1。建議四同時處理兩件事：簡訊與 Email 不必當下接聽（2），寫明最晚幾點就不必自己算（7）。建議五根據發現 3，也根據發現 5：第三關算出最低的是「確定落空」，平均 1.3 分，比最高的「登記候補」低 2.0 分，正是沒有人告訴家長的那一刻。建議六根據發現 6。建議三沒有任何發現支持：十三張便條和八個問題裡，沒有人說想找別的家長聊天。它不一定是壞主意，但只能寫成「還沒有根據的想法」；要先找到需要它的人，再談要不要做。',
    mistakes: [
      { answer: { ...EVIDENCE, 'r3|f5': 'x' }, rule: 'matrix.count', why: '分數低表示家長難受，就當成聊天室的根據；最低的小階段是確定沒有補上的時候，當時缺的是一句明確的告知，不是聊天的對象。' },
      { answer: withoutCells('r5|f5'), rule: 'matrix.count', why: '只找到說法相同的發現 3，忘了第三關的分數；算出來的最低點，說的正是同一件事。' },
      { answer: withoutCells('r4|f7'), rule: 'matrix.count', why: '只看到建議四的前半句，用簡訊與 Email 通知；後半句「寫明最晚幾點」處理的是把期限算錯的人。' },
      { answer: { ...EVIDENCE, 'r2|f5': 'x' }, rule: 'matrix.count', why: '以為最低的小階段是「等候消息」，就替顯示順位多找了一個根據；回到第三關，比的是平均，不是低分的人數。' },
    ],
  },
];

// ---- The example diagrams: a library's -------------------------------------------------------------------------------------
/** One level too deep on purpose. */
const LIBRARY_MAP = sitemap({ pages: [['首頁', ['找書', '館藏查詢', '新書介紹'], ['使用空間', '自習室', ['討論室', '借用辦法']], '活動', '開放時間']] }, 'm');
const LIBRARY_BUY = bpmn({
  nodes: [['start', '讀者推薦一本書'], ['task', '查館藏'], ['xor', '館裡已經有？'], ['task', '告訴讀者在哪個書架'], ['end', '讀者去借書'], ['task', '送交採購會議'], ['end', '等會議決定']],
  links: [seq('讀者推薦一本書', '查館藏'), seq('查館藏', '館裡已經有？'), seq('館裡已經有？', '告訴讀者在哪個書架', '有'), seq('告訴讀者在哪個書架', '讀者去借書'),
    seq('館裡已經有？', '送交採購會議', '沒有'), seq('送交採購會議', '等會議決定')],
}, 'b');

// ---- Exercise: three new pages on the site map -------------------------------------------------------------------------------
const plus = (branch: SiteBranch, ...more: SitePage[]): SiteBranch => [branch[0], ...branch.slice(1), ...more];
const HOME = '首頁', COURTS = '租場地', NEWS = '最新消息', YOGA = '瑜伽與有氧', SWIM = '兒童游泳';
const CLASSES: SiteBranch = ['團體課程', YOGA, SWIM], MINE: SiteBranch = ['我的預約'], PRICES: SiteBranch = ['票價與優惠'], HOURS: SiteBranch = ['開放時間與交通'];
const QUEUE = '我的候補', MONEY = '我的退費', RULES = '退費規則';
const child = (id: string, label: string, from: string, to: string) => ({ id, label, check: 'edge' as const, kind: 'child', from, to });

const mapExercise: ModelExercise = {
  id: 'ux15-x-map', kind: 'build', title: '第三關之二：把三個新頁面放進網站地圖',
  statement: '候補與退費需要三個新頁面，從詞庫挑出來，各選一個上一層。圖上已經有九頁，位置是 UX10 定好的；「租場地」底下的羽球場、游泳池與健身房這次省略，不必補上。一，從首頁算起最多三層。二，候補的人要看到自己排到第幾位，取消課程的人要看到自己的錢退到哪裡了；這兩件事每個人看到的都不同，要先登入，而且和「我訂了什麼、有沒有訂到」在同一個分類底下查。三，退費有哪些規定，每個人看到的都一樣，不必登入；還在比較要花多少錢的人，要在同一個分類底下看到反悔能拿回多少，以後場地的退費規定也會寫在那裡。四，三件事各有一頁，標籤說得出裡面是什麼，不用單位的名稱，也不公開別人的名字。五，原本九頁的位置不動；只有「最新消息」可以留在原處，也可以照 UX10 接受的另一種答案，移到「開放時間與交通」底下。',
  hints: [
    '先替每一個新頁面寫一句使用者會問的話。問句裡有「我的」嗎？沒有登入的人看得到答案嗎？',
    '兩頁都和錢有關，不代表要放在一起。一頁回答「規定是什麼」，另一頁回答「我的怎麼樣了」。',
    '放好之後讀文字版，看有沒有出現第 4 層，或有沒有哪一頁還沒有上一層。',
  ],
  explanation: '「我的候補」和「我的退費」放在「我的預約」底下：兩頁回答的都是「我的怎麼樣了」，和查有沒有訂到是同一種問題，登入之後在同一個地方看完。「退費規則」放在「票價與優惠」底下：規定對每個人都一樣，還沒報名的人比較價錢時就需要它，登入之後才看得到就太晚了。同樣是退費，拆成兩頁，是因為問的人、問的時候都不同。「最新消息」留在首頁底下，或移到「開放時間與交通」底下，都會通過。「候補名單」聽起來會列出每個人的名字，家長需要的只是自己的位置；「候補與退費」把三個問題塞進一頁；「課務組表單」說的是誰在管。地圖畫好，還只是團隊的想法：家長會不會真的往這裡找，要用第一關說的樹狀測試確認（UX11）。',
  terms: [HOME, COURTS, CLASSES[0], YOGA, SWIM, MINE[0], PRICES[0], HOURS[0], NEWS, '候補與退費', MONEY, '候補名單', RULES, '課務組表單', QUEUE].map(page),
  starter: sitemap({ pages: [[HOME, COURTS, CLASSES, MINE, PRICES, HOURS, NEWS]] }),
  solution: sitemap({ pages: [[HOME, COURTS, CLASSES, plus(MINE, QUEUE, MONEY), plus(PRICES, RULES), HOURS, NEWS]] }),
  alternatives: [sitemap({ pages: [[HOME, COURTS, CLASSES, plus(MINE, QUEUE, MONEY), plus(PRICES, RULES), plus(HOURS, NEWS)]] })],
  rules: ['ia.depth'],
  checks: [
    child('R2a', '要求二：自己排到第幾位，和自己訂了什麼在同一個分類底下查', MINE[0], QUEUE),
    child('R2b', '要求二：自己的錢退到哪裡，也在同一個分類底下查', MINE[0], MONEY),
    child('R3', '要求三：比較要花多少錢的人，在同一個分類底下看到退費的規定', PRICES[0], RULES),
    ...[COURTS, CLASSES[0], MINE[0], PRICES[0], HOURS[0]].map((name, i) => child(`R5${'abcde'[i]}`, `要求五：「${name}」的位置不動`, HOME, name)),
    child('R5f', `要求五：「${YOGA}」的位置不動`, CLASSES[0], YOGA),
    child('R5g', `要求五：「${SWIM}」的位置不動`, CLASSES[0], SWIM),
    { id: 'R5h', label: '要求五：「最新消息」從首頁走得到', check: 'path', from: HOME, to: NEWS },
    ...[COURTS, CLASSES[0], MINE[0], PRICES[0]].map((name, i) => ({ id: `R5${'ijkl'[i]}`, label: `要求五：「最新消息」不在「${name}」底下`, check: 'no-path' as const, from: name, to: NEWS })),
  ],
  mistakes: [
    { diagram: sitemap({ pages: [[HOME, COURTS, ['團體課程', YOGA, [SWIM, QUEUE]], plus(MINE, MONEY), plus(PRICES, RULES), HOURS, NEWS]] }),
      rule: 'ia.depth', why: '候補的是兒童游泳，就把順位放在兒童游泳底下：多了一層，而且同時候補兩種課的人，要到兩個地方各查一次。' },
    { diagram: sitemap({ pages: [[HOME, COURTS, CLASSES, plus(MINE, QUEUE), plus(PRICES, RULES, MONEY), HOURS, NEWS]] }),
      rule: 'R2b', why: '兩頁都叫退費，就放在一起：一頁是規定，人人看到的都一樣；另一頁是自己的錢退到哪裡，要登入才有內容。' },
    { diagram: sitemap({ pages: [[HOME, COURTS, CLASSES, plus(MINE, QUEUE, MONEY, RULES), PRICES, HOURS, NEWS]] }),
      rule: 'R3', why: '把三個新頁面當成一組，全部放進自己的東西底下：還沒報名、正在比較價錢的人，看不到反悔能拿回多少。' },
    { diagram: sitemap({ pages: [[HOME, COURTS, plus(CLASSES, QUEUE), plus(MINE, MONEY), plus(PRICES, RULES), HOURS, NEWS]] }),
      rule: 'R2a', why: '候補的是課程，就放進課程的入口；那裡每個人看到的都一樣，家長問的卻是「我的」順位。這是依功能來自哪裡分類，不是依使用者的問題分類。' },
    { diagram: sitemap({ pages: [[HOME, COURTS, CLASSES, MINE, PRICES, HOURS, NEWS, '候補與退費']] }),
      rule: 'distractor:候補與退費', why: '照專案的名稱開一頁，把順位、退款進度和規定全部放進去：這是團隊的分工，使用者一次只有一個問題。' },
    { diagram: sitemap({ pages: [[HOME, COURTS, CLASSES, plus(MINE, QUEUE, MONEY), PRICES, HOURS, NEWS], RULES] }),
      rule: 'ia.root', why: '新增了退費規則，卻沒有選上一層：頁面做好了，從首頁走不到它。' },
  ],
};

// ---- Exercise: the waiting list's flow -----------------------------------------------------------------------------------------
const FLOW_NODES: Node[] = [
  ['start', '有人取消'], ['xor', '準備找下一位'], ['xor', '名單上還有人？'], ['task', '通知名單上的第一位'],
  ['xor', '24 小時內有回覆？'], ['xor', '要這個名額？'], ['task', '線上繳費'], ['end', '名額是你的'], ['end', '重新開放報名'],
];
const FLOW_LINKS: Link[] = [
  seq('有人取消', '準備找下一位'), seq('準備找下一位', '名單上還有人？'), seq('名單上還有人？', '通知名單上的第一位', '還有人'),
  seq('通知名單上的第一位', '24 小時內有回覆？'), seq('24 小時內有回覆？', '要這個名額？', '有回覆'), seq('要這個名額？', '線上繳費', '要'), seq('線上繳費', '名額是你的'),
  seq('24 小時內有回覆？', '準備找下一位', '沒有回覆'), seq('要這個名額？', '準備找下一位', '不要'), seq('名單上還有人？', '重新開放報名', '沒有人了'),
];
const flow = (links: Link[] = FLOW_LINKS, nodes: Node[] = FLOW_NODES) => bpmn({ nodes, links });
/** The links without those of `drop` ([from, to]), and with `add`. */
const relink = (drop: [string, string][], ...add: Link[]) => [...FLOW_LINKS.filter(l => !drop.some(([a, b]) => l[1] === a && l[2] === b)), ...add];
const without = (...names: string[]) => FLOW_NODES.filter(n => !names.includes(n[1]));

const flowExercise: ModelExercise = {
  id: 'ux15-x-flow', kind: 'build', title: '第四關之一：畫出候補的流程',
  statement: '把候補的規則畫成流程，前四個元素已經畫好：有人取消之後，系統先看名單上還有沒有人，還有人就通知名單上的第一位。接下來由你畫完。收到通知的人有 24 小時可以回覆。時間內沒有回覆，就輪到下一位。有回覆的，再看這個人要不要：要，就在線上繳費，繳完費名額才是這個人的；不要，也輪到下一位。通知過的人會從名單上移開，所以每次通知的都是當時的第一位，移開這個動作不必畫。每次輪到下一位，都要先看名單上還有沒有人；名單空了，名額就重新開放給大家報名，流程到這裡結束。每一個決策點的流出都要寫上條件；往回走的路要接到互斥合併，不直接接到工作。繳費失敗的情況另外處理，這張圖不畫。',
  hints: [
    '先把最順利的一條路接完：第一位收到通知、有回覆、要、繳費。再回頭數，每個決策點還有哪一種結果沒有路可走。',
    '沒有回覆也是一種結果。時間到了，接下來要做的事，和回覆「不要」的人有什麼不同？',
    '「準備找下一位」現在只有一條流入。還有誰應該走到這裡？',
  ],
  explanation: '流程有三個決策點。「名單上還有人？」和「24 小時內有回覆？」由系統判斷，「要這個名額？」由收到通知的人決定。沒有回覆和不要，是兩種不同的結果，卻走到同一個地方：回到互斥合併「準備找下一位」，再看一次名單，所以名單空了也不會卡住。要的人先繳費，名額才是自己的；繳完費之後，沒有一條路再通回通知。最容易漏掉的是沒有回覆的人：團隊習慣想像對方會按「要」或「不要」，什麼都不按的人卻會讓名額一直停在那裡。這張圖也看得出哪裡要特別留意：從回覆「要」到名額真的是自己的，中間還隔著一步，原型測試時就要看家長知不知道。繳費失敗的路還沒有畫，測驗裡有一題就在談它。',
  terms: [
    ...['有人取消', '名額是你的', '名單作廢', '重新開放報名'].map(event),
    ...['通知名單上的第一位', '同時通知名單上的每一位', '線上繳費', '請家長打電話來確認'].map(task),
    ...['準備找下一位', '名單上還有人？', '要這個名額？', '24 小時內有回覆？'].map(gateway),
  ],
  labels: ['還有人', '沒有人了', '有回覆', '沒有回覆', '要', '不要'],
  starter: flow(FLOW_LINKS.slice(0, 3), FLOW_NODES.slice(0, 4)),
  solution: flow(),
  checks: [
    { id: 'R1', label: '需求 R1：通知之後，先看 24 小時內有沒有回覆', check: 'edge', kind: 'sequence', from: '通知名單上的第一位', to: '24 小時內有回覆？' },
    { id: 'R2', label: '需求 R2：時間內沒有回覆，輪到下一位', check: 'edge', kind: 'sequence', from: '24 小時內有回覆？', to: '準備找下一位', edgeLabel: '沒有回覆' },
    { id: 'R3', label: '需求 R3：有回覆的，再看這個人要不要', check: 'edge', kind: 'sequence', from: '24 小時內有回覆？', to: '要這個名額？', edgeLabel: '有回覆' },
    { id: 'R4', label: '需求 R4：回覆不要，也輪到下一位', check: 'edge', kind: 'sequence', from: '要這個名額？', to: '準備找下一位', edgeLabel: '不要' },
    { id: 'R5', label: '需求 R5：回覆要的人，接著線上繳費', check: 'edge', kind: 'sequence', from: '要這個名額？', to: '線上繳費', edgeLabel: '要' },
    { id: 'R6', label: '需求 R6：沒有繳費，名額不會是這個人的', check: 'no-path', from: '有人取消', to: '名額是你的', avoid: '線上繳費' },
    { id: 'R7', label: '需求 R7：名額有了主人，就不再通知別人', check: 'no-path', from: '線上繳費', to: '通知名單上的第一位' },
    { id: 'R8', label: '需求 R8：名單空了，名額重新開放報名', check: 'edge', kind: 'sequence', from: '名單上還有人？', to: '重新開放報名', edgeLabel: '沒有人了' },
    { id: 'R9', label: '需求 R9：每次輪到下一位，都先看名單上還有沒有人', check: 'no-path', from: '24 小時內有回覆？', to: '通知名單上的第一位', avoid: '名單上還有人？' },
  ],
  mistakes: [
    { diagram: flow([...FLOW_LINKS.slice(0, 3), seq('通知名單上的第一位', '要這個名額？'), seq('要這個名額？', '線上繳費', '要'), seq('線上繳費', '名額是你的'),
      seq('要這個名額？', '準備找下一位', '不要'), seq('名單上還有人？', '重新開放報名', '沒有人了')], without('24 小時內有回覆？')),
    rule: 'R2', why: '只想到會回覆的人：對方什麼都不按，流程就停在那裡，後面的人永遠等不到通知。' },
    { diagram: flow(relink([['要這個名額？', '線上繳費'], ['線上繳費', '名額是你的']], seq('要這個名額？', '名額是你的', '要')), without('線上繳費')),
      rule: 'R6', why: '回覆「要」就把名額給出去，沒有經過繳費：沒有付錢的人佔著名額，後面的人以為已經沒有機會。' },
    { diagram: flow(relink([['24 小時內有回覆？', '準備找下一位'], ['要這個名額？', '準備找下一位'], ['有人取消', '準備找下一位'], ['準備找下一位', '名單上還有人？'], ['名單上還有人？', '通知名單上的第一位']],
      seq('有人取消', '名單上還有人？'), seq('名單上還有人？', '準備找下一位', '還有人'), seq('準備找下一位', '通知名單上的第一位'),
      seq('24 小時內有回覆？', '準備找下一位', '沒有回覆'), seq('要這個名額？', '準備找下一位', '不要'))),
    rule: 'R9', why: '名單只在一開始看一次：最後一位也說不要之後，系統還想通知下一位，名單上卻已經沒有人。' },
    { diagram: flow(relink([['要這個名額？', '準備找下一位']], seq('要這個名額？', '通知名單上的第一位', '不要'))),
      rule: 'flow.loop', why: '「不要」直接接回通知的工作：BPMN 允許，但本課的迴圈要回到互斥合併，而且這樣也跳過了看名單的那一步。' },
    { diagram: flow(relink([['要這個名額？', '準備找下一位']], seq('要這個名額？', '名單作廢', '不要')), [...FLOW_NODES, ['end', '名單作廢']]),
      rule: 'R4', why: '有一個人說不要，整份名單就結束了：後面還在等的人沒有被問到，名額也沒有給任何人。' },
    { diagram: flow(relink([['名單上還有人？', '通知名單上的第一位'], ['通知名單上的第一位', '24 小時內有回覆？']], seq('名單上還有人？', '同時通知名單上的每一位', '還有人'),
      seq('同時通知名單上的每一位', '24 小時內有回覆？')), [...without('通知名單上的第一位'), ['task', '同時通知名單上的每一位']]),
    rule: 'distractor:同時通知名單上的每一位', why: '同時通知每一位，聽起來比較快；名額只有一個，先按的人得到，排在第一位就沒有意義了。營運組的規則是一位一位輪。' },
  ],
};

export const UX15: LessonContent = {
  lessonId: 'UX15',
  motivation: 'UX09 的旅程地圖上，家長最難受的階段是「等待」。可是那張地圖的十位家長，最後都上到了課；一直沒有補上名額的人，沒有人問過。現在營運組想替新網站加上候補與退費：課程額滿時可以在線上候補，有人取消就自動通知下一位，退費也查得到。廠商已經做好一版可以操作的原型，營運組只問一句：「這樣可以上線了嗎？」要回答這句話，得把整座島學過的事從頭走一遍：先想清楚要問什麼，聽人說、看人做，整理成發現，放進網站地圖，畫成流程，請人試用，最後寫成一份每條建議都說得出根據的研究報告。這一課由你來走。',
  sections: [
    {
      id: 'ux15-task', title: '任務：候補與退費可以上線了嗎',
      blocks: [
        { type: 'p', text: '營運組已經替團體課程的候補與退費定好規則（示意），廠商的原型就是照這些規則做的：' },
        { type: 'table', head: ['情況', '規則'], rows: [
          ['課程額滿', '會員可以加入候補名單'],
          ['有人取消', '系統通知名單上的第一位，24 小時內回覆「要」或「不要」'],
          ['回覆「要」', '在線上繳費，繳完費名額才是自己的'],
          ['回覆「不要」，或時間到了沒有回覆', '系統通知下一位'],
          ['第一堂課的七天以前取消', '學費全部退回（剛好第七天也算）'],
          ['之後，到第一堂課以前取消', '退回一半'],
          ['第一堂課之後取消', '不退'],
        ] },
        { type: 'callout', tone: 'note', title: '這是故事裡的規則', text: '退費的期限與成數，是本課為了練習編的。真實的運動中心要依當地的法規、自己和會員簽的契約，以及公告來辦理，不能照抄這張表。' },
        { type: 'p', text: '「可以上線了嗎」聽起來只要回答可以或不可以。營運組真正需要的是：家長和櫃台現在卡在哪裡、這一版原型有沒有解決、上線之前一定要先改什麼，以及哪些事還不知道。專題分成五關，每一關的結果都會交給下一關用：' },
        { type: 'table', head: ['關卡', '完成時手上有什麼', '之後用在哪裡'], rows: [
          ['一　研究計畫', '每個問題要找誰、用什麼方法', '第二關到第四關的資料'],
          ['二　研究整理', '四個主題，編成發現 1 到 4', '第五關的證據'],
          ['三　旅程與架構', '等待裡最低的一段（發現 5），以及新的網站地圖', '第五關的證據、報告裡還沒有確認的事'],
          ['四　流程與測試', '候補的流程，以及評定過嚴重度的問題（含發現 6 到 8）', '第五關的證據與先後'],
          ['五　設計建議', '每條建議對到的發現', '最後的研究報告'],
        ] },
        { type: 'p', text: '練習區會先列出兩張要畫的圖，再列其他五題。每一題的標題都寫了是第幾關，讀完一關的說明，就去做那一關的練習，再回來讀下一關。' },
      ],
    },
    {
      id: 'ux15-plan-stage', title: '第一關：研究計畫，從要決定的事倒推',
      blocks: [
        { type: 'p', text: 'UX03 說過，先有要決定的事，才有研究問題；有了問題，才選方法。研究計畫就是把這個順序寫成一頁，開始之前讓每個人看過：要決定什麼、已經知道什麼、還缺什麼、找誰、怎麼取得同意、什麼時候交。下面是研究員寫的版本：' },
        { type: 'example', id: 'ux15-plan' },
        { type: 'p', text: '注意「找誰」那一列。J11–J16 是特地找來的：UX09 的十位家長最後都上到了課，再問同一批人，也聽不到等到最後落空是什麼樣子。計畫的最後一列寫明這次不研究誰，報告才不會在結尾說成「所有使用者」。' },
        { type: 'p', text: '接著把團隊想知道的事一個一個寫成問題，替每個問題找最直接的路。問題問的是人的經歷，就找經歷過的人談（UX04）；問的是工作怎麼做，就到現場看（UX06）；問的是新的分類找不找得到，用樹狀測試（UX11）；問的是新的畫面用不用得起來，要有原型讓人操作。' },
        { type: 'p', text: '還有一種問題，做再多研究也得不到答案，例如「下一期要不要多開一班」。研究可以說出有多少人在等、等待時遇到什麼，但要不要多請一位教練，是營運組要權衡經費與人力之後負責的決定。把這種問題挑出來，寫上由誰決定，研究才不會背上它回答不了的期待。' },
        { type: 'example', id: 'ux15-questions' },
        { type: 'callout', tone: 'warning', title: '已經有原型了，直接測就好', text: '測試只看得到走進原型的人：收到通知之後，會不會回覆、付不付得了錢。沒有收到通知的人、等到一半就放棄的人、在櫃台翻筆記本的人，都不在原型裡。只做測試，會把畫面修得很順，卻不知道問題原本發生在哪裡。' },
      ],
    },
    {
      id: 'ux15-synthesis', title: '第二關：研究整理，讓便條說出四件事',
      blocks: [
        { type: 'p', text: '第一週結束時，研究員手上有六場訪談和一個下午的櫃台觀察。UX07 教過怎麼整理：拆成一張一件事的便條，把說同一件事的放在一起，最後才替每一群取一個說得出意思的名稱。這裡的四個名稱已經取好了，由你把便條放回去：' },
        { type: 'table', head: ['編號', '主題', '檢查的問題'], rows: [
          ['發現 1', '排到第幾位，只能一直問', '這個人還在等，想知道前面有幾位？'],
          ['發現 2', '電話打來的時候，剛好接不了', '有名額了，消息卻沒有送到這個人手上？'],
          ['發現 3', '沒有補上，也沒有人說結束了', '這一期已經沒有機會，卻沒有人告知？'],
          ['發現 4', '能退多少，要問過才知道', '想知道的是取消能拿回多少錢？'],
        ] },
        { type: 'p', text: '讀櫃台的便條時，想起 UX06 留下的兩個落差：P11 說照順序打電話，卻跳過了前兩個名字；P12 說退費都照公告回答，卻先打電話問了主管。當時只看到發生了什麼，還不知道為什麼，也不知道被跳過的人後來怎麼了。家長的便條說的是電話的另一頭，兩邊放在一起讀，才看得到完整的一件事。' },
        { type: 'example', id: 'ux15-notes' },
        { type: 'p', text: '歸好群之後，用 UX08 的句型寫下這群家長想完成的事：「當想報的課已經額滿，我想要早點知道這一期有沒有機會，以便決定要不要改報別的地方。」句子裡沒有候補，也沒有通知。之後比較做法時，就用這句話檢查：這個做法有沒有讓家長早一點決定？' },
        { type: 'callout', tone: 'tip', title: '編號跟著發現走到最後', text: '從這一關開始，每一個發現都有編號，也記得來自哪幾張便條。到了第五關，建議只要寫出發現的編號，營運組就能翻回是哪幾位說的、哪一個下午看到的。編號看起來很瑣碎，少了它，報告裡的「使用者覺得」就沒有人查得到是誰。' },
      ],
    },
    {
      id: 'ux15-journey', title: '第三關：等待裡最低的一段，和三個新頁面的位置',
      blocks: [
        { type: 'p', text: 'UX09 的情緒曲線把「等待」畫成一個點。要改善它，一個點太粗了，所以研究員把它放大成五個小階段，請六位家長各自打分數。先示範一個：「得知額滿」的總分是 14，除以六位，是 2.333……，四捨五入到一位小數是 2.3 分。其他四個小階段由你來算。' },
        { type: 'example', id: 'ux15-waiting' },
        { type: 'p', text: '表裡有兩種看法：總分可以換成平均，說的是整體低到什麼程度；低分人數說的是有幾位覺得不好。兩個數字不一定指向同一個階段，報告要寫清楚用的是哪一個。因為只有六位，寫「六位裡的四位」就好，不要換成百分比，免得看起來像是調查了很多人（UX05）。' },
        { type: 'p', text: '知道哪一段最難受之後，接著決定新的內容放在網站的哪裡。候補與退費會多出三個頁面。UX10 的原則仍然適用：依使用者會問的問題分類，不依這個功能是誰做的、屬於哪個專案。這一次再多問兩句：看這一頁的人登入了嗎？每個人看到的內容一樣嗎？' },
        { type: 'p', text: '新頁面也不能把地圖越掛越深。圖書館就遇過：新增的「借用辦法」順手掛在「討論室」底下，從首頁算起已經是第四層。下面這張圖標出了問題；要移到哪裡，得先問是誰、在什麼時候需要它。' },
        { type: 'example', id: 'ux15-d-map' },
        { type: 'callout', tone: 'warning', title: '替新功能開一個新的入口', text: '廠商花了力氣做出候補，很容易覺得它值得在首頁的選單佔一格。每個新功能都這樣想，選單就會變成專案清單，而不是使用者的問題清單。先問：家長想到這件事的時候，心裡的問題和哪一個現有的分類最像？' },
      ],
    },
    {
      id: 'ux15-flow-test', title: '第四關：把規則畫成流程，再看人怎麼走',
      blocks: [
        { type: 'p', text: '營運組的規則寫成表格時，每一列都很清楚；畫成流程，才看得出列和列怎麼接。UX12 的檢查在這裡全部用得上：每個決策點的每一種結果都有路、沒有死路、往回走的人回到剛好需要的那一步。先看一張圖書館的流程：' },
        { type: 'example', id: 'ux15-d-buy' },
        { type: 'p', text: '圖書館的流程只有一個決策點，兩種結果各自走到終點。候補的流程多了兩件事。第一，它在等一個人回覆，而人可能什麼都不按，所以「時間到了」也是一種結果。第二，名額沒有送出去的時候，事情還沒有結束，要回到前面再走一次。畫的時候，順便記下圖上哪一步最可能讓人以為已經完成，測試時就特別看那裡。' },
        { type: 'p', text: '流程沒有漏洞，不代表人走得完。第三週，研究員請五位家長 T6–T10 試用廠商的原型，照 UX14 的方法主持：只給任務，不給提示，先記下發生了什麼。測完之後，依 UX14 的規則評定嚴重度。「擋住」是做不完，或做錯了自己不知道；「拖慢」是做得完，但多花了時間或猶豫。看的是遇到問題的那一步：當下做不下去，就是擋住；後來不靠主持人、自己找到路，記成「能自行恢復」，不會因此改成拖慢。' },
        { type: 'table', head: ['影響', '能自行恢復嗎', '五位裡遇到的人', '嚴重度'], rows: [
          ['擋住', '不能', '幾位都一樣', '嚴重'],
          ['擋住', '能', '3 位以上', '嚴重'],
          ['擋住', '能', '1–2 位', '中等'],
          ['拖慢', '能或不能都一樣', '3 位以上', '中等'],
          ['拖慢', '能或不能都一樣', '1–2 位', '輕微'],
        ] },
        { type: 'p', text: '這張表是本課的教學模型。業界較有名的是 Jakob Nielsen 的 0 到 4 分，考慮的是問題多常發生、影響多大、會不會一再遇到。不論用哪一種，重點都一樣：先說好規則，再評每一個問題，不要先看是誰提的問題，再決定標準。' },
        { type: 'example', id: 'ux15-tests' },
        { type: 'callout', tone: 'warning', title: '因為很好改，所以先評成嚴重', text: '工程師說「這個十分鐘就能改」，問題就往前排；說「這個要動到付款」，問題就悄悄變成輕微。嚴重度說的是使用者受到多大的影響，改起來要多久是另一件事。兩個都寫出來，分開寫，營運組才看得到：有一個很嚴重、但需要時間的問題還在那裡。' },
      ],
    },
    {
      id: 'ux15-recommend', title: '第五關：設計建議，每一條都說得出根據',
      blocks: [
        { type: 'p', text: '發現說的是人遇到了什麼，設計建議說的是接下來改什麼。「改善候補體驗」不是建議，沒有人知道星期一上班該做什麼。一條可以用的設計建議，讀完要回答得了四個問題：' },
        { type: 'table', head: ['問題', '不夠清楚', '說得清楚'], rows: [
          ['改哪裡', '額滿的頁面要更友善', '課程頁上「已額滿」的旁邊'],
          ['改成什麼', '加強引導', '放「加入候補」，寫出目前有幾個人在等'],
          ['誰的什麼事會不同', '提升滿意度', '看到額滿的家長，當下就知道還有一條路'],
          ['根據什麼', '使用者都這樣覺得', '發現的編號，以及是誰、幾位'],
        ] },
        { type: 'p', text: '同一條建議，有兩種來源的發現支持，比只有一種穩固：訪談聽到、測試也看到，就不太可能只是某一位家長的特殊情況（UX07 的三角檢證）。只有一個發現支持，也可以提出，寫明根據有多少就好。一個發現也找不到的建議，不要硬配一個上去；把它寫成「還沒有根據的想法」，列出要先查什麼。改哪裡、改成什麼說清楚了，設計師就能直接畫成線框，寫上標註（UX13）。' },
        { type: 'p', text: '下面是八個發現和六條建議的草稿。發現 5 沒有寫出是哪一個小階段，用你在第三關算出的結果來判斷。' },
        { type: 'example', id: 'ux15-evidence' },
        { type: 'callout', tone: 'warning', title: '先喜歡上建議，再回頭找證據', text: '想做的功能已經在腦中，便條讀起來就句句都像在支持它。防止的方法是反過來讀：從發現出發，問「這件事可以怎麼改」，再看自己的建議在不在裡面。也請一位沒有參與的人，只看發現，說出會想到哪些建議；和你的差很多時，再回頭檢查那條線是不是自己畫上去的。' },
      ],
    },
    {
      id: 'ux15-report', title: '研究報告：寫給要做決定的人',
      blocks: [
        { type: 'p', text: '研究報告不是研究過程的日記。讀的人多半只有幾分鐘，想知道的是該做什麼決定、可以相信到什麼程度。所以順序和做研究時相反，結論先寫：' },
        { type: 'list', ordered: true, items: [
          '摘要：一頁以內。回答營運組問的那句話，寫出最重要的兩三條建議，以及最大的一件不確定。最後才寫，放在最前面。',
          '背景與方法：要決定的事、找了誰、幾位、用什麼方法、什麼時候做的。短短幾行，讓人判斷這些話從哪裡來。',
          '發現：每個發現一段，有編號、有證據、有限制。也寫做得好的地方，免得改版時被順手拿掉。',
          '設計建議：每一條寫明根據哪幾個發現，依嚴重度與影響排先後。',
          '還不知道的事：這次沒有問到誰、哪些問題沒有答案、建議下一步怎麼查。',
          '附錄：研究計畫、訪談大綱、測試任務、編了代號的紀錄，讓想查證的人找得到。',
        ] },
        { type: 'p', text: '下面用另一個發現示範第三和第四部分。證據裡的 2.3 分就是第三關示範過的平均；一個數字在前面算過，到了報告才說得出它從哪裡來。' },
        { type: 'example', id: 'ux15-sample' },
        { type: 'p', text: '同一份報告有不同的人要讀，翻到的地方也不一樣：' },
        { type: 'table', head: ['讀的人', '最想知道', '先翻到'], rows: [
          ['營運組', '能不能上線、規則要不要調整', '摘要、還不知道的事'],
          ['設計師與廠商', '哪裡要改、改成什麼、先改哪一個', '設計建議，以及對應的發現'],
          ['櫃台人員', '工作會怎麼變、誰來回答家長的問題', '和櫃台有關的發現與建議'],
        ] },
        { type: 'p', text: '「還不知道的事」最容易被省略，怕寫了會顯得研究不夠好。其實它讓前面的話更可信。這份報告至少要寫四件：只研究了家長和櫃台人員，沒有問上班族、學生與退休長者；看到額滿就離開、沒有登記候補的人，一位也沒有找到；新的網站地圖還沒有做過樹狀測試；測試時是主持人請人打開通知，不知道家長平常多久才會看到。' },
        { type: 'p', text: '交出去之前，用這份清單檢查一遍：' },
        { type: 'list', items: [
          '只讀第一頁的人，說得出該做什麼決定嗎？',
          '每個發現都有編號、代號與人數，沒有「大家都」「使用者覺得」嗎？',
          '每條建議都指得到發現嗎？指不到的，有沒有標成想法？',
          '數字寫明幾位、怎麼問的，沒有把六位或五位換成百分比嗎？',
          '引用的話裡，有沒有認得出是誰的細節（UX03）？',
          '限制寫在發現的旁邊，不是只藏在最後一頁嗎？',
        ] },
        { type: 'callout', tone: 'tip', title: '走完這座島之後', text: '研究說得出該改什麼，接著要把它做出來。互動設計島談狀態、回饋與原型，UI 設計島談版面、字體與顏色，設計系統島談怎麼讓每一頁用同一套元件。更好的練習是自己走一次：挑一個你常用、又覺得卡的小功能，寫一頁計畫，找三個人聊，請三個人試，交一份兩頁的報告。範圍小沒有關係，每一條建議都說得出是誰遇到了什麼，就是一份好的研究。' },
      ],
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '候補與退費：從問題到報告的五關',
    stages: [
      {
        title: '研究計畫', concepts: ['UX03', 'UX04', 'UX11'],
        goal: '替八個研究問題各找一條最直接的路，並挑出研究回答不了、要有人決定的問題。',
        detail: '先寫要決定的事，再寫問題，最後才選方法。問題問的是經歷、現場的做法、新的分類，還是新的畫面，決定了要找誰。',
      },
      {
        title: '研究整理', concepts: ['UX06', 'UX07', 'UX08'],
        goal: '把訪談與櫃台觀察的十三張便條，歸成四個說得出意思的主題，編成發現 1 到 4。',
        detail: '看事情，不看字：好幾張便條都有「電話」，說的不是同一件事。家長和櫃台常常各說了一半。',
      },
      {
        title: '旅程與架構', concepts: ['UX05', 'UX09', 'UX10'],
        goal: '算出等待裡平均最低的小階段（發現 5），再把三個新頁面放進網站地圖。',
        detail: '平均和低分的人數是兩種看法，報告要寫清楚用的是哪一個。新頁面依使用者的問題放，不依專案放。',
      },
      {
        title: '流程與測試', concepts: ['UX12', 'UX14'],
        goal: '畫出候補從有人取消到名額有了主人的流程，再替原型測試的八個問題評定嚴重度。',
        detail: '每一種結果都要有路，包括什麼都不按的人。評嚴重度時依序看影響、能不能自行恢復、幾位遇到。',
      },
      {
        title: '設計建議與報告', concepts: ['UX03', 'UX07', 'UX13'],
        goal: '把六條建議對到八個發現，找出沒有根據的那一條，再寫成給營運組的研究報告。',
        detail: '摘要先寫決定，發現附上證據與限制，建議寫明根據哪幾個發現，最後說還不知道什麼。',
      },
    ],
  },
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ux15-q-would', prompt: '研究開始之前，廠商建議省下原型測試：「訪談 J11–J16 的時候，順便問一句『如果網站可以線上候補，你會不會用』，六位都說會，就可以上線了。」研究員最好怎麼回應？',
      options: [
        '可以省下測試，但要把六位增加到三十位，答案才夠有代表性',
        '可以省下測試，但問題要改成「你有多想用」，用 1 到 5 分來回答，比較客觀',
        '說會用不等於用得起來；訪談問上一次的經過，用不用得起來，請人操作原型來看',
        '訪談不能談到候補，否則會引導受訪者，所以這一題應該整個刪掉',
      ],
      answer: 2, explanation: '假設的問題得到的是想像和客氣（UX04），人再多、換成分數，也還是想像。「上一次候補的經過」是訪談能回答的，「做不做得完」要看實際操作。談到候補本身沒有問題，有問題的是請人預測自己的行為。',
    },
    {
      id: 'ux15-q-missing', prompt: 'J11–J16 是櫃台從手寫的候補筆記本裡找來的，六位都登記過候補。根據這六位寫報告時，哪一群人的經驗最可能漏掉，卻和這個功能直接有關？',
      options: [
        '看到額滿就離開，沒有登記候補的人',
        '報名當晚就有名額、已經上完一期課的家長',
        '每週一早上搶羽球場時段的上班族',
        '負責替兒童游泳班排課與請教練的營運組同事',
      ],
      answer: 0, explanation: '名單是從筆記本來的，沒有走到登記那一步的人，就不可能在裡面；也許是不知道可以候補，也許是覺得等不到，這些正是線上候補要幫忙的人。有名額的家長在 UX09 已經談過，上班族訂場不在這個功能裡，排課的同事不是候補的使用者。每一份資料都要問：取得它的方法，先把誰排除了？',
    },
    {
      id: 'ux15-q-name', prompt: '設計師想把發現 3 的名稱，從「沒有補上，也沒有人說結束了」改成「需要自動寄送結果通知」，理由是「這樣工程師一看就知道要做什麼」。這樣改，到了第五關會出現什麼問題？',
      options: [
        '名稱太長，放不進矩陣的欄位，營運組看報告時也不容易記得',
        '名稱少了人數與代號，依 UX07 的規則，就不能算是一個主題',
        '沒有問題：發現和建議本來就是同一件事，寫在一起可以省下一關',
        '建議會變成自己的證據，也看不到其他的做法',
      ],
      answer: 3, explanation: '發現裡已經寫了解法，「寄送結果通知」這條建議就永遠有一個發現支持，因為那個發現就是它自己。別的做法，例如在名單上寫明哪一天截止、由櫃台打電話，也在比較之前就消失了。發現寫人遇到什麼，建議寫要改什麼，分開才能互相檢查。',
    },
    {
      id: 'ux15-q-wording', prompt: '依第三關的表，六位家長裡有四位替「得知額滿」打了 1 分或 2 分。下列哪一句最適合寫進報告？',
      options: [
        '約有 67% 的會員在得知課程額滿時感到不滿，比例相當高，建議優先處理',
        '受訪的六位沒有補上的家長裡，四位給「得知額滿」1 分或 2 分',
        '家長對「得知額滿」普遍反感，這一點在訪談中非常明顯',
        '「得知額滿」的滿意度是 2.3 分，換算成百分制只有 46 分，不及格',
      ],
      answer: 1, explanation: '它說出是誰、幾位、怎麼回答的，讀的人自己可以判斷能相信多少。六位是特地挑來訪談的，換成百分比再說成「會員」，就推到沒有問過的人身上；「普遍」「非常明顯」沒有說出幾位；1 到 5 分是回想時打的感受，換成百分制多了一個看起來很精確、其實沒有意義的數字。',
    },
    {
      id: 'ux15-q-tree', prompt: '另一個頁面做過樹狀測試，五十位裡有四十四位直接找到；可是原型測試時，五位裡有三位在手機上找不到同一頁。團隊最該先檢查什麼？',
      options: [
        '樹狀測試的結果一定錯了，應該換一批會員，全部重做一次',
        '把這一頁移到首頁的第一層，讓每個人打開網站就看到',
        '選單在手機的畫面上怎麼呈現：是不是收起來、看不看得到',
        '再找四十五位做原型測試，讓兩邊的人數一樣多，才能比較',
      ],
      answer: 2, explanation: '樹狀測試只有文字，通過表示分類和標籤說得通；原型多了真實的畫面。前者過、後者不過，最可能的差別就在多出來的那一部分：選單收在圖示裡、字太小，或被別的東西蓋住。兩個測試回答不同的問題，不必有一個是錯的；還沒找到原因就搬動頁面，可能把原本好的分類也弄亂。',
    },
    {
      id: 'ux15-q-pay', prompt: '候補的流程圖沒有畫繳費失敗。廠商說：「失敗就顯示『交易失敗』，請家長重新候補。」這時離 24 小時的期限還有十個小時。補上這條路時，哪一種做法最好？',
      options: [
        '直接通知下一位，因為沒有繳成功，就表示這個人其實不想要',
        '說明沒有付成，名額保留到原本的期限，可以再付一次或換一種方式',
        '照廠商的做法，但把「交易失敗」改成比較有禮貌的「很抱歉」',
        '把期限取消，名額一直保留到這位家長付成功為止，免得傷了感情',
      ],
      answer: 1, explanation: 'UX12 說錯誤路徑要有說明、保留、往前的路：這位家長已經回覆「要」，期限也還沒到，名額應該還在，再付一次就好。重新候補等於把人送回名單的最後面；改得有禮貌，還是死路；直接給下一位，是把付款的技術問題當成本人的意願；無限期保留，後面的人就一直等，也違反營運組的規則。',
    },
    {
      id: 'ux15-q-boss', prompt: '觀察時，P12 念完退費的公告，有兩次還是得打電話問主管。設計師正要寫網站上的退費說明。寫之前，先做哪一件事最有用？',
      options: [
        '把公告原封不動放上網站，用詞和櫃台一致，就不會有爭議',
        '請 P12 以後不要再打電話，一律照公告回答，讓說法和做法變得一致',
        '在說明的最後加一句「如有疑問請洽櫃台」，其他的情況就都涵蓋了',
        '問 P12 那兩次是什麼情況、主管怎麼回答，看公告漏了哪些',
      ],
      answer: 3, explanation: '要問主管，表示來的人碰上了公告沒有寫到的情況；那兩次正是網站說明最需要補上的內容。原封不動照搬，就把同樣的漏洞搬上網站；請 P12 不要問，落差不見了，答錯的風險卻還在；「請洽櫃台」只是讓電話繼續響。觀察到的落差不是要糾正的行為，而是線索（UX06）。',
    },
    {
      id: 'ux15-q-elder', prompt: '這套候補之後也會用在瑜伽課。晨間的瑜伽與有氧課有六成用電話或到櫃台報名，很多是退休長者；原型只能在線上回覆與繳費，參加測試的五位都是家長。報告最好怎麼寫？',
      options: [
        '寫明沒有測過長者；上線時先保留櫃台代為候補與回覆，再找長者試用',
        '寫「長者不會用網站」，建議瑜伽課不要開放線上候補，維持原本的紙本',
        '不必提，因為家長和長者用的是同一個原型，家長做得完，長者也做得完',
        '把五位家長的結果乘上長者的人數比例，估計有多少長者會遇到同樣的問題',
      ],
      answer: 0, explanation: '沒有測過，就寫沒有測過，並說出在知道答案之前，怎麼不讓人吃虧。「不會用」沒有任何根據，只是成見；一群人的測試結果不能代表另一群（UX14），兩群人的裝置、習慣和報名方式都不同；五位的結果更不能拿來換算比例。櫃台人員也是使用者，代為回覆時要用的畫面，也要一起想。',
    },
    {
      id: 'ux15-q-front', prompt: '營運組的主管開會前只有五分鐘，只會讀報告的第一頁。第一頁放哪一段最合適？',
      options: [
        '研究從三週前開始，先後做了六場訪談、一個下午的觀察與五場測試，過程十分順利',
        '十三張便條的照片、歸群的經過，以及四個主題的名稱修改了哪幾次',
        '先改兩個會讓家長弄錯的地方，再測一次才開放候補；還不知道長者用不用得起來',
        '候補功能的體驗還有進步的空間，建議團隊持續優化，以提升整體的滿意度',
      ],
      answer: 2, explanation: '主管要做的決定是能不能上線，這一段直接回答：現在不行、先改什麼、之後怎麼確認，還說了最大的不確定。做了幾場、怎麼歸群，是想查證的人才需要的，放在方法與附錄；「持續優化」每一份報告都可以寫，讀完仍然不知道星期一該做什麼。',
    },
    {
      id: 'ux15-q-after', prompt: '團隊採用了建議，候補上線了。三個月後，營運組想知道「在候補的頁面顯示順位」有沒有用。哪一種做法最能回答？',
      options: [
        '請當初提出建議的設計師和廠商，評估自己做的效果好不好',
        '上線前先數一週有幾通電話問順位，上線後用同樣的方法再數一次',
        '看網站的總瀏覽次數有沒有比三個月前多，多了就表示有用',
        '在網站上問「你喜歡新的候補功能嗎」，喜歡的人超過八成就算成功',
      ],
      answer: 1, explanation: '顯示順位之後，需要打電話來問的人應該變少，所以就數這種電話，而且改版前後用同一種數法；上線之後才想到，就沒有改版前的數字可以比了。瀏覽次數會受報名季節影響；喜不喜歡和還需不需要打電話是兩件事。電話變少也可能有別的原因，例如這一期候補的人比較少，所以要一起記下候補的人數。',
    },
  ],
  cases: { scenarios: [plan, questions, notes, waiting, tests, evidence, sample], exercises },
  models: {
    diagrams: [
      {
        id: 'ux15-d-map', title: '圖書館的網站地圖：一頁掛得太深',
        description: '圖書館替討論室訂了借用辦法，就把「借用辦法」掛在「討論室」底下。這張圖刻意示範問題：其他的頁面都在三層以內，只有這一頁到了第四層。',
        diagram: LIBRARY_MAP, shows: ['ia.depth'],
      },
      {
        id: 'ux15-d-buy', title: '圖書館的流程：讀者推薦一本書',
        description: '館員先查館藏。已經有的，告訴讀者在哪個書架；沒有的，送交採購會議。一個決策點，兩種結果，各有自己的終點，沒有往回走的路。圖可以在框裡左右捲動。',
        diagram: LIBRARY_BUY,
      },
    ],
    exercises: [mapExercise, flowExercise],
  },
};
