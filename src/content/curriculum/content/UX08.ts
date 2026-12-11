import type { LessonContent } from '../schema';
import type { CaseExercise, CaseOption, CaseScenario, MatrixRule } from '@/lib/case/types';

/**
 * UX08 人物誌與 JTBD. A case-analysis lesson (requirements-board activity, engine stages CA1 and CA2) on the UX island's
 * running project, 港灣運動中心's new booking site (a fictional centre; the people, numbers and sentences are invented, 示意).
 * It reuses UX07's four insights, stated again in its first scenario. Three personas are named by what people do, never by
 * a person's name, age or job: 趁空檔搶位的人, 要確認才放心的人 and 替大家張羅的人. Scenarios: the insights, the interviewees'
 * patterns and a one-page persona (worked), notes to sort into a persona's fields, a vendor's draft persona to check against
 * the notes, the policy for a persona's details (a decision table), five draft job statements to diagnose part by part, and
 * the personas' jobs with nine design ideas. The text writes JTBD as 「要完成的工作」: the publish gate reads the characters
 * of the outline's own term as a mark of unfinished text. No value is computed.
 */

/** Section 1 (worked): UX07's four insights, restated. */
const findings: CaseScenario = {
  id: 'ux08-findings', title: '起點：研究整理出來的四個洞察',
  description: '研究員與設計師把十二場訪談和櫃台觀察的便條做成親和圖（UX07），得到四個洞察。人物誌就從這裡開始。',
  tables: [{
    id: 'findings', title: '四個洞察與根據', head: ['洞察', '根據'],
    rows: [
      ['訂完之後看不出有沒有成功，要再確認一次才放心，例如截圖、蓋章、打電話或到櫃台問', '四位受訪者，來自四群使用者；來電紀錄與櫃台的觀察說的一樣'],
      ['名額開放的那一刻，人常在通勤、開會、加班或趕著上課，操作一被打斷就可能錯過', '四位，來自三群；還沒有對照，暫定'],
      ['訂場常常不是一個人的事：有人替同事訂、替朋友報名，也有人請家人幫忙', '四位，來自三群；還沒有對照，暫定'],
      ['沒訂到之後沒有下一步，會員與櫃台各自補救', '五位，來自五群；櫃台的觀察看到手寫的候補本'],
    ],
  }],
};

/** Section 2 (worked): the ten members placed by what they do; three patterns, each across several user groups. */
const patterns: CaseScenario = {
  id: 'ux08-patterns', title: '示範：把受訪者的做法排在一起',
  description: '研究員把 P1–P10 在訂場與報名時最明顯的做法排在一起，找出常一起出現的樣式，得到三組。P11、P12 是櫃台人員，用的是後台系統，研究員另外替他們做一份，不列在這裡。',
  tables: [{
    id: 'patterns', title: '十位受訪者的做法', head: ['代號', '使用者', '最明顯的做法', '最像哪一組'],
    rows: [
      ['P1', '上班族', '通勤時用手機搶，訊號斷了就重來', '趁空檔搶位'],
      ['P2', '上班族', '八點整搶，沒訂到就改借別的場地', '趁空檔搶位'],
      ['P3', '上班族', '訂完先截圖，打球前再看一次', '要確認才放心'],
      ['P4', '上班族', '和同事輪流，一個人替大家訂', '替大家張羅'],
      ['P5', '學生', '第一堂課前搶，先想好備用的時段', '趁空檔搶位'],
      ['P6', '學生', '和同學共用帳號，誰有空誰訂', '替大家張羅'],
      ['P7', '家長', '加班、搭車時填報名表', '趁空檔搶位'],
      ['P8', '家長', '替兩個孩子報名，隔天再打電話確認', '替大家張羅'],
      ['P9', '長者', '到櫃台報名，請櫃台蓋章帶回家', '要確認才放心'],
      ['P10', '長者', '替四位朋友一起報名', '替大家張羅'],
    ],
  }],
};

/** Section 3 (worked): one persona on one page, every line with its source and the unknowns said. */
const persona: CaseScenario = {
  id: 'ux08-persona', title: '示範：一頁人物誌「替大家張羅的人」',
  description: '研究員為第三組寫的人物誌。每一行都寫出根據哪幾位受訪者，還不知道的事也寫在最後，留給下一輪研究。',
  tables: [{
    id: 'organiser', title: '替大家張羅的人', head: ['欄位', '內容', '根據'],
    rows: [
      ['情境', '訂場或報名的時候，要同時顧好幾個人的時間與資料', 'P4、P6、P8、P10'],
      ['目標', '大家的位子一次辦好，沒有人落單', 'P8、P10'],
      ['目標', '同行的人很快知道結果', 'P4、P10'],
      ['痛點', '一次只能辦一個人，辦到後面名額就沒了', 'P8'],
      ['痛點', '缺了其中一個人的資料，就送不出去', 'P10'],
      ['現在的做法', '和家人分頭報名，或和同事輪流', 'P4、P8'],
      ['現在的做法', '幾個人共用一個帳號', 'P6'],
      ['還不知道', '這樣的人有多少；要替別人取消時怎麼辦', '下一輪再查'],
    ],
  }],
};

/** Section 3: the notes behind 趁空檔搶位的人, and eleven sentences to place in its fields. */
const notes: CaseScenario = {
  id: 'ux08-notes', title: '「趁空檔搶位的人」：要放進去的句子，與手上的便條',
  description: '設計師準備寫第一組的人物誌，先列出十一個句子，還沒有分欄位，有幾句其實不該放進這一份。接著的表是這一組受訪者的便條，可以用來核對。',
  cards: [
    { id: 'f-alarm', text: '前一晚設好鬧鐘，開放前幾分鐘就打開網站等。' },
    { id: 'f-quick', text: '幾分鐘的空檔裡就能把場地訂好，不耽誤接下來的事。' },
    { id: 'f-line', text: '訊號一斷，前面填的就白費了。' },
    { id: 'f-button', text: '首頁要有一鍵訂場的按鈕。' },
    { id: 'f-early', text: '沒訂到的話，能早一點知道，才來得及安排別的地方。' },
    { id: 'f-full', text: '資料還沒填完，名額就滿了。' },
    { id: 'f-age', text: '32 歲，單身，在科技公司上班。' },
    { id: 'f-backup', text: '先想好備用的時段，第一個沒了就改點第二個。' },
    { id: 'f-stamp', text: '報完名，請櫃台在課表上蓋章。' },
    { id: 'f-hand', text: '在車上只有一隻手能填表，很難填得快。' },
    { id: 'f-gym', text: '沒訂到的時候，改去借學校的體育館。' },
  ],
  tables: [{
    id: 'gap-notes', title: '這一組的便條', head: ['來源', '便條'],
    rows: [
      ['P1', '週一八點人在捷運上，訊號斷斷續續，填到一半就斷線'],
      ['P1', '前一天晚上設鬧鐘，早上七點五十五分打開網站等'],
      ['P2', '沒訂到的時候，改去借學校的體育館'],
      ['P2', '「早點知道沒訂到，我還來得及去借體育館。」'],
      ['P5', '先想好兩個備用的時段，第一個被訂走就改點第二個'],
      ['P5', '「我只有走進教室前那幾分鐘，訂好就要把手機收起來。」'],
      ['P7', '站在捷運車廂裡填報名表，只能用單手操作'],
      ['P7', '填到一半，名額就滿了'],
    ],
  }],
};

/** Section 4: the vendor's draft of 要確認才放心的人 and the notes behind it; one line fits two flaws. */
const draft: CaseScenario = {
  id: 'ux08-draft', title: '廠商寫的人物誌草稿，與手上的便條',
  description: '廠商看過洞察之後，替「要確認才放心的人」寫了一份人物誌草稿，標題是「退休長者」，內容有十句話。研究員拿出這一組的便條（接著的表），逐句核對。',
  cards: [
    { id: 'd-learn', text: '年紀大了，學不會新的操作。' },
    { id: 'd-proof', text: '報名之後，會留一份看得到的證明，例如蓋章或截圖。' },
    { id: 'd-live', text: '住在運動中心附近，走路十分鐘就到。' },
    { id: 'd-ask', text: '看不出有沒有成功時，會打電話或走到櫃台問。' },
    { id: 'd-mother', text: '當媽媽的人心思比較細，所以特別容易不放心。' },
    { id: 'd-pay', text: '願意每個月多付五十元，換一則簡訊通知。' },
    { id: 'd-help', text: '有的人要請家人幫忙上網查課表。' },
    { id: 'd-chat', text: '長者重視人情，到櫃台主要是想找人聊天。' },
    { id: 'd-walk', text: '電話打不通時，會親自跑一趟櫃台。' },
    { id: 'd-often', text: '一個星期運動三次，最喜歡週三的課。' },
  ],
  tables: [{
    id: 'sure-notes', title: '「要確認才放心的人」的便條', head: ['來源', '便條'],
    rows: [
      ['P3（上班族）', '訂好之後截圖，打球前再拿出來看一次'],
      ['P8（家長）', '先生的手機送出後沒有任何訊息，隔天打電話到櫃台確認'],
      ['P9（長者）', '到櫃台報名後，請櫃台在課表上蓋章，帶回家收好'],
      ['P9（長者）', '只有一支舊手機，平常是女兒幫她上網查課表'],
      ['P9（長者）', '上個月想改課，打了兩次電話都沒人接，最後走到櫃台改'],
      ['P12（櫃台）', '每天都接到好幾通電話，只問有沒有訂到'],
      ['觀察', '一位會員剛用手機訂完，走到櫃台問：「這樣是有訂到嗎？」'],
    ],
  }],
};

/**
 * Section 5, CA2 (a teaching model): 2 × 2 × 2 = 8 combinations. R1 (the reader could tell who it is) covers four; R2–R5 cover
 * one each. Complete, no contradiction. The exercise blanks R1 and R4; the text works R2 and R3.
 */
const detail: CaseScenario = {
  id: 'ux08-detail', title: '一個細節要不要寫進人物誌',
  description: '研究員的原則（本課的教學模型，不是業界規定）：先看會不會洩漏身分，讀的人認得出是哪一位受訪者的細節，不論有沒有依據、用不用得到，都先改寫到認不出是誰。認不出是誰的，再看另外兩件事：有研究依據、又會改變設計決定的，寫進人物誌；有依據、但不會改變設計決定的，留在研究紀錄；沒有依據、卻可能改變設計決定的，標成假設，下一輪再查；沒有依據、也不會改變設計決定的，刪掉。表中的「？」要在練習中補完。',
  decisionTables: [{
    id: 'detail', title: '這個細節怎麼處理',
    conditions: [
      { id: 'basis', label: '研究依據', values: ['有', '沒有'] },
      { id: 'use', label: '改變設計決定', values: ['會', '不會'] },
      { id: 'who', label: '受訪者的身分', values: ['認得出', '認不出'] },
    ],
    actions: [
      { id: 'keep', label: '寫進人物誌' }, { id: 'file', label: '留在研究紀錄' }, { id: 'guess', label: '標成假設，下一輪再查' },
      { id: 'drop', label: '刪掉' }, { id: 'mask', label: '先改寫到認不出是誰' },
    ],
    rules: [
      { id: 'R1', when: { who: '認得出' }, then: ['mask'] },
      { id: 'R2', when: { basis: '有', use: '會', who: '認不出' }, then: ['keep'] },
      { id: 'R3', when: { basis: '有', use: '不會', who: '認不出' }, then: ['file'] },
      { id: 'R4', when: { basis: '沒有', use: '會', who: '認不出' }, then: ['guess'] },
      { id: 'R5', when: { basis: '沒有', use: '不會', who: '認不出' }, then: ['drop'] },
    ],
  }],
};

/** Section 6: five draft job statements; J4 is sound, the others have one or three faulty parts. */
const jobs: CaseScenario = {
  id: 'ux08-jobs', title: '五句 JTBD 的草稿',
  description: '營運組、廠商與設計師各自依洞察寫了一句 JTBD，都用了「當…，我想要…，以便…」的句型，但不是每一段都寫對。',
  tables: [{
    id: 'jobs', title: 'JTBD 的草稿', head: ['編號', '草稿'],
    rows: [
      ['J1', '當我是一位 65 歲的退休長者，我想要知道下個月的課報到了沒有，以便放心安排那個月的早上。'],
      ['J2', '當名額開放、我卻還在捷運上，我想要一個浮在畫面上的大按鈕，以便準時走進辦公室開會。'],
      ['J3', '當我替四位朋友報同一堂課，我想要一次確定五個人都有位子，以便使用起來更方便。'],
      ['J4', '當想訂的時段剛被別人訂走，我想要馬上看出今晚還有哪裡能打球，以便不讓約好的球友白等。'],
      ['J5', '當我是一位每週打球的上班族，我想要自動候補功能，以便有更好的體驗。'],
    ],
  }],
};

/** Section 7: the three personas, each with its job, and nine design ideas (two of them serve none). */
const serve: CaseScenario = {
  id: 'ux08-serve', title: '三份人物誌要完成的工作，與九個設計點子',
  description: '團隊把每份人物誌濃縮成一句 JTBD（接著的表），再拿來討論營運組與廠商提出的九個設計點子。這些點子都還沒有測試過，這裡只討論它們是為了誰。',
  cards: [
    { id: 's-result', text: '報名完成後，畫面與簡訊都寫明課名、日期與「已報名」。' },
    { id: 's-several', text: '報名時一次勾選好幾個人，一起送出。' },
    { id: 's-resume', text: '填到一半斷線，回來時接著填，不必從頭。' },
    { id: 's-weather', text: '首頁加上天氣預報與運動新聞。' },
    { id: 's-mine', text: '在「我的預約」隨時查得到，哪幾筆是有效的。' },
    { id: 's-left', text: '時段剛被訂走時，馬上列出當天還空著的時段。' },
    { id: 's-avatar', text: '會員可以替自己的頭像換造型。' },
    { id: 's-share', text: '把報名結果傳給同行的每一個人。' },
    { id: 's-edit', text: '一起報名之後，可以只替其中一個人取消。' },
  ],
  tables: [{
    id: 'serve', title: '三份人物誌的 JTBD', head: ['人物誌', '要完成的工作'],
    rows: [
      ['趁空檔搶位的人', '當名額開放、手上只有幾分鐘，我想要被打斷也來得及訂到一個能去的時段，以便接著去忙原本的事。'],
      ['要確認才放心的人', '當我剛報完名，我想要看到一個說得清楚的結果，以便不必再打電話或跑一趟去問。'],
      ['替大家張羅的人', '當我替一群人報名，我想要一次辦好每個人的位子，以便大家能一起去。'],
    ],
  }],
};

const FIELDS: CaseOption[] = [{ id: 'goal', label: '目標' }, { id: 'pain', label: '痛點' }, { id: 'now', label: '現在的做法' }, { id: 'out', label: '不放進這一份' }];
const NOTE_ANSWER = { 'f-alarm': 'now', 'f-quick': 'goal', 'f-line': 'pain', 'f-button': 'out', 'f-early': 'goal', 'f-full': 'pain', 'f-age': 'out',
  'f-backup': 'now', 'f-stamp': 'out', 'f-hand': 'pain', 'f-gym': 'now' };

const CHECKS: CaseOption[] = [{ id: 'based', label: '有研究依據' }, { id: 'none', label: '沒有依據' }, { id: 'stereo', label: '刻板印象' }];
const DRAFT_ANSWER = { 'd-learn': 'stereo', 'd-proof': 'based', 'd-live': 'none', 'd-ask': 'based', 'd-mother': 'stereo', 'd-pay': 'none', 'd-help': 'based',
  'd-chat': 'stereo', 'd-walk': 'based', 'd-often': 'none' };

const DETAIL_ACTIONS = ['keep', 'file', 'guess', 'drop', 'mask'];
/** One rule of the decision-table exercise as a learner fills it: its three conditions and the one action it picks. */
const fill = (rule: string, basis: string, use: string, who: string, action: string): Record<string, string> => ({
  [`${rule}.basis`]: basis, [`${rule}.use`]: use, [`${rule}.who`]: who,
  ...Object.fromEntries(DETAIL_ACTIONS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});
const DETAIL_ANSWER = { ...fill('R1', '-', '-', '認得出', 'mask'), ...fill('R4', '沒有', '會', '認不出', 'guess') };

/** The matrix: each part of each draft judged; every cell has a rule, whose label names the part and never the verdict. */
const JOB_ROWS: CaseOption[] = [{ id: 'J1', label: 'J1 下個月的課' }, { id: 'J2', label: 'J2 還在捷運上' }, { id: 'J3', label: 'J3 替四位朋友' },
  { id: 'J4', label: 'J4 時段被訂走' }, { id: 'J5', label: 'J5 每週打球' }];
const JOB_PARTS: CaseOption[] = [{ id: 'when', label: '當…' }, { id: 'want', label: '我想要…' }, { id: 'so', label: '以便…' }];
const VERDICTS: CaseOption[] = [{ id: 'ok', label: '寫對了' }, { id: 'who', label: '寫成身分' }, { id: 'feature', label: '寫成功能' }, { id: 'vague', label: '看不出結果' }];
const JOB_ANSWER: Record<string, string> = {
  'J1|when': 'who', 'J1|want': 'ok', 'J1|so': 'ok', 'J2|when': 'ok', 'J2|want': 'feature', 'J2|so': 'ok', 'J3|when': 'ok', 'J3|want': 'ok', 'J3|so': 'vague',
  'J4|when': 'ok', 'J4|want': 'ok', 'J4|so': 'ok', 'J5|when': 'who', 'J5|want': 'feature', 'J5|so': 'vague',
};
const JOB_RULES: MatrixRule[] = JOB_PARTS.flatMap(part => JOB_ROWS.map((row): MatrixRule => (
  { rule: 'cell', label: `「${part.label}」這一段判斷得對`, row: row.id, column: part.id, value: JOB_ANSWER[`${row.id}|${part.id}`]!, must: true })));

const PERSONAS: CaseOption[] = [{ id: 'gap', label: '趁空檔搶位的人' }, { id: 'sure', label: '要確認才放心的人' }, { id: 'group', label: '替大家張羅的人' }, { id: 'nobody', label: '三份都看不出需要' }];
const SERVE_ANSWER = { 's-result': 'sure', 's-several': 'group', 's-resume': 'gap', 's-weather': 'nobody', 's-mine': 'sure', 's-left': 'gap', 's-avatar': 'nobody',
  's-share': 'group', 's-edit': 'group' };

const exercises: CaseExercise[] = [
  {
    id: 'ux08-x-fields', kind: 'classify', scenario: 'ux08-notes', title: '替「趁空檔搶位的人」分欄位',
    statement: '把十一個句子放進人物誌「趁空檔搶位的人」的欄位：目標、痛點、現在的做法。沒有便條支持、屬於別組受訪者，或寫的是解法的，放進「不放進這一份」。',
    items: Object.keys(NOTE_ANSWER), categories: FIELDS, answer: NOTE_ANSWER,
    hints: [
      '先用便條核對：這一句在表裡找得到根據嗎？找不到的，先放到一邊。',
      '剩下的句子問：這是他想得到的結果、擋住他的事，還是他現在實際怎麼做？',
      '句子說的是網站該有什麼東西，就不是使用者的目標。',
    ],
    explanation: '目標有兩個：幾分鐘的空檔裡就能訂好、不耽誤接下來的事（P5），以及沒訂到時早一點知道（P2）；它們說的是想得到的結果，沒有指定怎麼做到。痛點有三個：訊號一斷就白費（P1）、沒填完名額就滿（P7）、單手填不快（P7），都是擋在目標前面的事。現在的做法有三個：設鬧鐘等候、準備備用的時段、改借體育館；做法裡常藏著線索，例如準備備用的時段，說明他早就預期第一個會落空。不放進這一份的有三個：一鍵訂場的按鈕是解法；32 歲、單身、科技公司，便條裡沒有；請櫃台蓋章有根據，但那是「要確認才放心的人」的做法。',
    mistakes: [
      { answer: { ...NOTE_ANSWER, 'f-button': 'goal' }, rule: 'classify.category', why: '把功能當成目標：按鈕是一種解法。他想要的是在幾分鐘內訂好，做得到的方法不只一鍵訂場。' },
      { answer: { ...NOTE_ANSWER, 'f-gym': 'pain' }, rule: 'classify.category', why: '改借體育館是他遇到痛點之後的應付辦法，說的是實際做了什麼；擋住他的事是沒訂到、又太晚知道。' },
      { answer: { ...NOTE_ANSWER, 'f-age': 'now' }, rule: 'classify.category', why: '以為人物誌一定要有年齡與職業；這幾項在便條裡找不到，知道了也不會改變設計。' },
      { answer: { ...NOTE_ANSWER, 'f-stamp': 'now' }, rule: 'classify.category', why: '有受訪者這樣做過，就放了進來；但它出自另一組受訪者，這一組的便條裡沒有人在蓋章。' },
    ],
  },
  {
    id: 'ux08-x-check', kind: 'classify', scenario: 'ux08-draft', title: '檢查廠商的人物誌草稿',
    statement: '拿便條核對廠商草稿的十句話：便條支持的，是「有研究依據」；說了具體的事、便條卻沒有提到的，是「沒有依據」；從年齡、性別或身分推論這種人會怎樣的，是「刻板印象」。有一句兩種毛病都有，放哪一類都算對。',
    items: Object.keys(DRAFT_ANSWER), categories: CHECKS, answer: DRAFT_ANSWER, accept: { 'd-chat': ['none'] },
    hints: [
      '先在便條裡找根據。根據不必逐字相同，但要說得出是哪一張。',
      '沒有根據的句子再分兩種：它的理由是「因為他是某一種人」嗎？',
      '讀起來很有畫面、很合常理，都不等於有依據。',
    ],
    explanation: '有研究依據的四句：留下證明（P3 截圖、P9 蓋章）、打電話或到櫃台問（P8、觀察）、請家人查課表（P9）、電話打不通就親自去（P9）。沒有依據的三句：住得近、願意付五十元、每週運動三次，都說得很具體，便條裡卻找不到，多半是寫的人想像的。刻板印象的三句：學不會新操作、當媽媽的人心思細、長者重視人情想聊天，都是從「他是哪一種人」推論出來的。P9 到櫃台，便條只說她請櫃台蓋章、改課，沒有說想聊天，所以這一句歸到沒有依據也算對。還有一個地方要改：標題「退休長者」。這一組裡有上班族、家長與長者，用年齡當標題，後面的句子就容易跟著變成刻板印象。',
    mistakes: [
      { answer: { ...DRAFT_ANSWER, 'd-learn': 'based' }, rule: 'classify.category', why: '看到 P9 請女兒幫忙，就當成「學不會」的根據；便條說的是她只有一支舊手機，沒有說學不會。' },
      { answer: { ...DRAFT_ANSWER, 'd-mother': 'none' }, rule: 'classify.category', why: '有發現便條沒有這件事，但這一句的問題不只是沒根據：它從「當媽媽的人」推論出個性，是刻板印象。' },
      { answer: { ...DRAFT_ANSWER, 'd-pay': 'based' }, rule: 'classify.category', why: '覺得合理就當成有依據：便條說有人要再確認，沒有人說過願意為通知付錢。' },
    ],
  },
  {
    id: 'ux08-x-detail', kind: 'decision-table', scenario: 'ux08-detail', table: 'detail', title: '哪些細節值得寫',
    statement: '「這個細節怎麼處理」只寫好了 R2、R3、R5。依情境說明裡研究員的原則，補完 R1 與 R4 的條件與動作（條件選「－」表示不論這個條件是什麼；每條規則只選一個動作），讓表涵蓋每一種組合、沒有矛盾，而且每種組合的做法都符合原則。',
    blanks: [{ rule: 'R1' }, { rule: 'R4' }],
    hints: [
      '把原則逐句對到規則：R2、R3、R5 已經用掉哪幾句？剩下的兩句就是 R1 與 R4。',
      '「不論有沒有依據、用不用得到」在表裡怎麼寫？',
      '填完後自己展開：三個條件各兩個值，八種組合都要剛好查到一種做法。',
    ],
    explanation: 'R1 是「研究依據－、改變設計決定－、認得出」→ 先改寫到認不出是誰；R4 是「沒有依據、會改變設計決定、認不出」→ 標成假設，下一輪再查。R1 涵蓋四種組合，其他四條各涵蓋一種，剛好八種。R1 與 R4 的內容對調也會通過，因為檢查的是每種組合的做法。R4 說的是最危險的一種細節：它會左右設計，卻沒有根據，例如「家長多半晚上才有空」。直接寫進人物誌，大家很快就忘了它是猜的；標成假設，它就成了下一輪研究的題目。改寫之後的細節，要再依另外兩個條件判斷一次。',
    mistakes: [
      { answer: { ...DETAIL_ANSWER, ...fill('R4', '沒有', '會', '認不出', 'keep') }, rule: 'decision.differs', why: '因為會影響設計，就先寫進去：越會影響設計的句子，越不能是沒有根據的猜測。' },
      { answer: { ...DETAIL_ANSWER, ...fill('R1', '有', '-', '認得出', 'mask') }, rule: 'decision.incomplete', why: 'R1 只寫了有依據的細節：沒有依據、卻認得出是誰的，就查不到該怎麼處理。' },
      { answer: { ...DETAIL_ANSWER, ...fill('R1', '-', '-', '-', 'mask') }, rule: 'decision.contradiction', why: 'R1 寫成任何細節都要改寫，和其他四條在「認不出」的組合上矛盾。' },
      { answer: { 'R1.who': '認得出', 'R4.basis': '沒有', 'R4.use': '會' }, rule: 'decision.missing', why: '只填了幾個條件，動作都還沒有選。' },
    ],
  },
  {
    id: 'ux08-x-jobs', kind: 'matrix', scenario: 'ux08-jobs', title: '診斷五句 JTBD',
    statement: '每一句草稿都有三段：「當…」要寫情境，「我想要…」要寫想達成的事，「以便…」要寫達成之後的結果。逐段判斷它寫對了，還是寫成身分（說的是他是誰）、寫成功能（說的是網站該有什麼）、看不出結果（只有方便、體驗好這類空話）。每一格都要填。',
    rows: JOB_ROWS, columns: JOB_PARTS, values: VERDICTS, rules: JOB_RULES, reference: JOB_ANSWER,
    hints: [
      '「當…」：把這一段換成另一種年齡或職業的人，這件事還會發生嗎？會，就表示它沒有寫到情境。',
      '「我想要…」：它限定了做法嗎？還想得出第二種做法的，才是想達成的事。',
      '「以便…」：讀完說得出他接下來能做什麼、避開什麼嗎？',
    ],
    explanation: 'J1 的「當…」寫成身分：想知道課報到了沒有，和 65 歲無關，改成「當我剛報完下個月的課」就看得出是什麼時候；後兩段寫對了。J2 的「我想要…」寫成功能：浮動的大按鈕只是一種做法，想達成的是在幾分鐘裡訂好；情境與結果都寫對了。J3 的「以便…」看不出結果：更方便是什麼意思？改成「以便五個人能一起上課」才知道為什麼要一次確定。J4 三段都寫對了：時段剛被訂走、想知道還有哪裡能打球、不讓球友白等。J5 三段都要改：每週打球的上班族是身分，自動候補是功能，更好的體驗看不出結果。句型對了不等於內容對了，換掉開頭三個字，功能清單也能變成 JTBD 的樣子。',
    mistakes: [
      { answer: { ...JOB_ANSWER, 'J5|want': 'ok' }, rule: 'matrix.cell', why: '自動候補聽起來就是使用者想要的，但它是一種做法；他想達成的是沒訂到時還有機會，或早點改約別的。' },
      { answer: { ...JOB_ANSWER, 'J1|when': 'ok' }, rule: 'matrix.cell', why: '年齡很具體，就以為寫出了情境；30 歲的人報完名也會想知道報到了沒有，真正的情境是剛報完名的那一刻。' },
      { answer: { ...JOB_ANSWER, 'J3|so': 'ok' }, rule: 'matrix.cell', why: '「更方便」放在哪一句後面都通，所以等於沒說；要寫出五個人都有位子之後會怎樣。' },
      { answer: { ...JOB_ANSWER, 'J2|when': 'who' }, rule: 'matrix.cell', why: '以為說到「我」就是身分；名額開放、人還在捷運上，說的是什麼時候、在哪裡，是情境。' },
    ],
  },
  {
    id: 'ux08-x-serve', kind: 'classify', scenario: 'ux08-serve', title: '這個設計點子是為了誰',
    statement: '依三份人物誌要完成的工作，把九個設計點子各放到它最直接幫到的那一份；三份的工作都用不到的，放進「三份都看不出需要」。',
    items: Object.keys(SERVE_ANSWER), categories: PERSONAS, answer: SERVE_ANSWER,
    hints: [
      '把每一份的 JTBD 念一遍，圈出它的關鍵：時間很少、結果要清楚，還是人數很多？',
      '問：少了這個設計，誰會卡住？誰完全沒感覺？',
    ],
    explanation: '幫到「趁空檔搶位的人」：斷線後接著填、馬上列出還空著的時段，都讓他被打斷或沒訂到時，還來得及在幾分鐘內訂好。幫到「要確認才放心的人」：清楚寫出已報名、隨時查得到有效的預約，讓他不必再打電話問。幫到「替大家張羅的人」：一次勾選好幾個人、把結果傳給同行的人、只替其中一個人取消，處理的都是一群人的事。天氣新聞與頭像造型，三份都看不出需要：不代表它們一定不好，而是目前的研究裡沒有任何人需要它，要做就得先說出根據。這些點子都還沒有測試；配到某一份，只表示知道該請哪一種人來試。',
    mistakes: [
      { answer: { ...SERVE_ANSWER, 's-share': 'sure' }, rule: 'classify.category', why: '看到「結果」就放到要確認的人；他要的是自己看得清楚，需要把結果告訴一群人的，是替大家張羅的人。' },
      { answer: { ...SERVE_ANSWER, 's-weather': 'gap' }, rule: 'classify.category', why: '「打球前看天氣很合理」是團隊的想像；三份人物誌的工作都沒有提到，羽球在室內打，訂不訂得到也和天氣無關。' },
      { answer: { ...SERVE_ANSWER, 's-left': 'sure' }, rule: 'classify.category', why: '列出空的時段，幫的是還沒訂到、時間又少的人；要確認的人已經報完名了。' },
    ],
  },
];

export const UX08: LessonContent = {
  lessonId: 'UX08',
  motivation: '新網站的設計會議上，營運組說：「使用者會希望首頁有最新消息。」廠商說：「使用者要的是快。」設計師說：「使用者年紀大，字要放大。」三個人說的都是「使用者」，想的卻是三個不同的人，而且沒有一個是從訪談裡來的。這一課學兩種工具，讓團隊談的是同一個、有研究依據的人：人物誌把研究濃縮成一位代表性的使用者，寫出他的目標、痛點與現在的做法；JTBD 用一句話說出他在什麼情境下要完成什麼工作。你也會練習檢查一份人物誌：哪些句子有依據，哪些是猜的，哪些是刻板印象。課裡的人物、句子與數字都是示意的。',
  sections: [
    {
      id: 'ux08-what', title: '人物誌：把研究濃縮成一個人',
      blocks: [
        { type: 'p', text: '人物誌（persona）是依研究資料寫成的一位代表性使用者：他在什麼情境下使用、想達成什麼、卡在哪裡、現在怎麼應付。這個做法由軟體設計師 Cooper（Alan Cooper）在 1999 年的書 The Inmates Are Running the Asylum 裡推廣開來，想法是：與其替籠統的「使用者」設計，不如替一個描述得很具體的人設計。籠統的使用者什麼都可以要，誰想加功能都能說「使用者會需要」；具體的人有他在意和不在意的事，團隊才有辦法取捨。' },
        { type: 'p', text: '人是虛構的，內容不是。人物誌裡的每一句話，都要說得出來自哪些訪談或觀察。它常和另外兩種東西混在一起：' },
        { type: 'table', head: ['名稱', '回答的問題', '根據', '例子'], rows: [
          ['市場區隔（market segment）', '誰會買、有多少人', '人口與消費的統計', '「30 到 45 歲、住在港灣市區、每月運動支出較高的人」'],
          ['人物誌（persona）', '設計給誰用、他想完成什麼', '訪談與觀察的整理', '「名額開放時只有幾分鐘空檔，想快點訂好的人」'],
          ['假設性人物誌（proto-persona）', '團隊目前認為使用者是誰', '團隊的經驗與猜測', '「我們猜家長最在意學費」'],
        ] },
        { type: 'p', text: '市場區隔幫忙決定要向誰宣傳，卻看不出那個人在螢幕前遇到什麼事。假設性人物誌可以在研究開始前寫，讓大家把心裡的使用者說出來，再決定要訪談誰、問什麼；只要清楚標成假設，它很有用，拿來當研究結果就不行。港灣運動中心已經有研究資料，所以直接從洞察開始：' },
        { type: 'example', id: 'ux08-findings' },
        { type: 'callout', tone: 'warning', title: '「反正是虛構的人」', text: '替人物誌加上星座、咖啡口味和一句感人的話，讀起來更像真人，也更危險：團隊會記得這些有畫面的細節，忘了它們是編的。等到有人說「他這麼愛喝咖啡，應該會用大廳的優惠券吧」，設計已經建立在一個沒有人說過的故事上。' },
      ],
    },
    {
      id: 'ux08-patterns-section', title: '依做法分組，不依年齡與職業',
      blocks: [
        { type: 'p', text: '營運組習慣把使用者分成上班族、學生、家長、長者與櫃台人員。這樣找受訪者很方便，拿來做人物誌卻不合適：同樣是上班族，有人只想趁通勤的幾分鐘訂好，有人替整個部門張羅。做人物誌時，改看每個人怎麼做、想達成什麼：' },
        { type: 'list', ordered: true, items: [
          '列出每位受訪者最明顯的做法，以及他想達成的事。',
          '找出常一起出現的做法，把相近的人放在一起。',
          '每一組寫成一份人物誌；一個人可以同時像兩組，看他主要像哪一組。',
          '用描述做法的稱呼替每一組命名。',
          '檢查份數：兩組的目標與痛點差不多，就合併；份數多到記不住，也就沒有人會用。',
        ] },
        { type: 'example', id: 'ux08-patterns' },
        { type: 'p', text: '讀這張表：四位上班族分到了三組，而「替大家張羅」這一組裡有上班族、學生、家長與長者。如果一群使用者做一份，上班族那一份會同時寫著三種不同的目標，長者那一份也有兩種，設計師看完還是不知道該怎麼取捨。P8 替兩個孩子報名，隔天又打電話確認，也有點像「要確認才放心」；這種重疊很正常，人物誌整理的是做法的樣式，不是替人貼標籤。' },
        { type: 'p', text: '許多團隊會替人物誌取名字、配一張照片，幫助大家記住。本課改用「趁空檔搶位的人」這樣的稱呼，因為名字與照片會悄悄帶進性別、年紀與外表的聯想，而這些常常和研究發現無關。' },
        { type: 'callout', tone: 'warning', title: '把平均值當成一個人', text: '把十位受訪者的答案平均，會得到一個「39 歲、有 0.8 個孩子、有時用手機有時到櫃台」的人，現實裡沒有人長這樣，也沒有任何設計適合他。人物誌要的是一種真實存在的樣式，不是把不同的人攪在一起。' },
      ],
    },
    {
      id: 'ux08-fields', title: '目標、痛點與現在的做法',
      blocks: [
        { type: 'p', text: '一份人物誌不需要很長，一頁就夠。最重要的是下面幾個欄位，其中目標與痛點最常寫錯：' },
        { type: 'table', head: ['欄位', '要回答的問題', '容易寫錯成'], rows: [
          ['情境', '他什麼時候、在哪裡、帶著什麼限制做這件事？', '年齡、職業、收入'],
          ['目標', '事情做完，他想得到什麼結果？', '他想要的功能，例如「想要候補」'],
          ['痛點', '什麼事擋在目標前面？', '籠統的抱怨，例如「不方便」'],
          ['現在的做法', '他實際上怎麼應付？', '團隊希望他怎麼做'],
          ['還不知道的事', '研究還沒有回答什麼？', '留白，讓人以為都研究過了'],
        ] },
        { type: 'p', text: '目標與痛點是一對：痛點是擋在目標前面的東西。分不清楚時，把句子放進「他想要___，可是___」裡念念看：「他想要趁幾分鐘的空檔訂好，可是訊號一斷就白費了」，前一格是目標，後一格是痛點。現在的做法也不要省略：共用帳號、自己記備用的時段這些辦法，說明了現有的服務少了什麼。' },
        { type: 'p', text: '下面先看一份寫好的人物誌，注意每一行都寫了根據；再看另一組的便條與句子，你會在練習中把句子放進欄位。' },
        { type: 'example', id: 'ux08-persona' },
        { type: 'example', id: 'ux08-notes' },
        { type: 'callout', tone: 'warning', title: '把功能寫成目標', text: '「想要候補功能」「希望有推播」讀起來像目標，其實是解法。受訪者真正想得到的，可能是沒訂到時還有機會，也可能是早點知道結果、好改約別的地方；兩種目標會走向不同的設計。寫目標時問：「就算沒有這個功能，他還是會想要這個結果嗎？」會，才是目標。' },
      ],
    },
    {
      id: 'ux08-check', title: '檢查依據，避免刻板印象',
      blocks: [
        { type: 'p', text: '人物誌寫完，逐句檢查它從哪裡來。每一句都會落在下面三種之一：' },
        { type: 'list', items: [
          '有研究依據：說得出是哪幾張便條、哪一份紀錄。',
          '沒有依據：說了具體的事，資料裡卻沒有。也許是對的，但目前只是猜測。',
          '刻板印象（stereotype）：從一個人的年齡、性別、職業或身分，推論他會怎樣，例如「年紀大所以不會用手機」「學生時間很多」。',
        ] },
        { type: 'p', text: '刻板印象比沒有依據更麻煩，因為它聽起來很合理，沒有人會去查，而且會讓整群人被排除在設計之外。P9 沒有自己上網報名，如果寫成「長者不會用手機」，團隊會得到一個結論：長者的部分不必做了。翻回便條，資料說的是網站的字太小、她用的是一支舊手機；這兩件事都可以靠設計改善，而且眼睛不好或用舊手機的人不只有長者。UX03 也提醒過，「長輩的科技能力如何」這個問法，把問題放在人的能力上，而不是服務的設計上。' },
        { type: 'p', text: '檢查的方法是換一個人試試：把句子裡的身分換掉，這句話還成立嗎？「訂完之後會留一份看得到的證明」換成上班族也成立，因為它說的是做法；「年紀大了，學不會」換掉身分就不成立，因為它說的只有身分。' },
        { type: 'example', id: 'ux08-draft' },
        { type: 'callout', tone: 'warning', title: '好意的刻板印象', text: '「長者喜歡人情味」「媽媽比較細心」聽起來是稱讚，一樣是刻板印象：它用身分代替了資料。想到櫃台報名的長者，也許只是因為電話打不通、畫面看不清楚；相信是人情味，團隊就不會去修那些真正的問題。' },
      ],
    },
    {
      id: 'ux08-details', title: '哪些細節值得寫',
      blocks: [
        { type: 'p', text: '人物誌的篇幅有限，每一行都要值得它佔的位置。判斷的方法是反過來想：如果這一行寫成相反的內容，設計會不會不一樣？「名額開放時在車上，單手拿手機」換成「坐在書桌前用電腦」，欄位的數量、按鈕的大小都要重新考慮，所以值得寫；「喜歡喝無糖的咖啡」換成「喜歡喝茶」，設計完全不變，就不必寫。' },
        { type: 'p', text: '研究員把判斷寫成下面的決策表。例如「訂完會再確認一次」有依據、會改變設計、也認不出是誰，依 R2 寫進人物誌；「多數人住在港灣市」有依據、卻不會改變任何設計，依 R3 留在研究紀錄。' },
        { type: 'example', id: 'ux08-detail' },
        { type: 'p', text: '第三個條件來自 UX03 的去識別原則。運動中心的會員彼此認識，人物誌又會印出來貼在牆上、交給廠商：「每個月替四位瑜伽同學報名的退休長者」沒有寫名字，櫃台人員一看就知道是誰。人物誌合併了好幾位受訪者，本來就不需要任何一位的獨特細節。' },
        { type: 'callout', tone: 'tip', title: '寫上日期與根據', text: '在人物誌的角落寫上「依據 UX04 的十二場訪談與 UX06 的櫃台觀察」和完成的日期。之後有新的研究，或規則改變了（例如名額改成分批開放），就知道哪幾行要重新檢查。沒有日期的人物誌，三年後仍貼在牆上，沒有人知道還準不準。' },
      ],
    },
    {
      id: 'ux08-jtbd', title: 'JTBD：使用者要完成的工作',
      blocks: [
        { type: 'p', text: '人物誌說的是誰，JTBD（Jobs to Be Done，使用者要完成的工作）說的是他為了什麼。這個想法由哈佛商學院的 Christensen（Clayton Christensen）推廣：人不是單純購買產品，而是「雇用」它，來完成生活中的一件工作。常被引用的例子是一家連鎖速食店想多賣奶昔：依顧客的特徵分群、問他們喜歡什麼口味，改來改去都沒有用；後來研究人員到店裡觀察，才發現早上買奶昔的人多半要開很長的車去上班，他們雇用奶昔，是為了一路上有事做、又能撐到中午前不餓。知道了工作，才知道該改什麼。' },
        { type: 'p', text: '放回港灣運動中心：P3 是下班打球的上班族，訂完就截圖；P9 是上瑜伽課的長者，報完名請櫃台蓋章。兩人的年紀、職業、用的工具都不同，雇用截圖與蓋章卻是為了同一件工作：確定自己真的訂到了。年齡與職業看不出這個共同點，情境看得出來。' },
        { type: 'p', text: '寫 JTBD 常用的句型是「當（情境），我想要（想達成的事），以便（結果）」。這個句型出自軟體公司 Intercom 的產品團隊，後來由 Klement（Alan Klement）取名為 job story。它很像 SA05 的使用者故事，差別在開頭：使用者故事說「身為〈角色〉」，job story 說「當〈情境〉」，因為同一個角色在不同的情境下，想完成的事並不一樣。' },
        { type: 'table', head: ['段落', '要寫', '不要寫', '例子'], rows: [
          ['當…', '情境：什麼時候、發生了什麼事', '身分：年齡、職業、角色', '「當想上的課已經額滿」'],
          ['我想要…', '想達成的事，不限定做法', '功能：按鈕、頁面、通知', '「我想要知道還有沒有機會補上」'],
          ['以便…', '達成之後，能做什麼、避開什麼', '空話：比較方便、體驗更好', '「以便決定要等，還是改報別班」'],
        ] },
        { type: 'p', text: '改寫時從便條出發。營運組說「網站要有候補功能」，是功能；研究資料說的是額滿之後沒有下一步，所以寫成表格裡的那一句。「40 歲的家長要幫小孩報名」，是身分；P8 的紀錄說的是兩個孩子的班同一個晚上開放，所以寫成「當兩個孩子的班同時開放，我想要兩個都報到，以便不必再等一期」。' },
        { type: 'example', id: 'ux08-jobs' },
        { type: 'callout', tone: 'warning', title: '功能換上 JTBD 的外衣', text: '「當我要訂場，我想要推播通知，以便收到推播」三段都有，卻什麼也沒說：第二段是功能，第三段只是把功能再說一次。檢查的方法是遮住第二段，只讀情境與結果，想得出兩種以上的做法，這句話才真的給了設計空間。' },
      ],
    },
    {
      id: 'ux08-use', title: '用人物誌與 JTBD 做決定',
      blocks: [
        { type: 'p', text: '寫好之後，討論設計時把「使用者會喜歡」換成「這對哪一份人物誌、哪一件工作有幫助」。答不出來的點子，不一定要刪，但要先去找根據。人物誌與 JTBD 互相補足：人物誌讓大家記得是什麼樣的人、有什麼限制，JTBD 讓大家不要太快鎖定功能。下面把三份人物誌各寫成一句 JTBD，拿來看九個設計點子。' },
        { type: 'example', id: 'ux08-serve' },
        { type: 'p', text: '同一個畫面常常要同時服務好幾份人物誌，需要又互相衝突，所以 Cooper 主張每個介面先選一份主要人物誌（primary persona）：他的需要一定要滿足，而替別人設計的介面滿足不了他。以「報名完成」的畫面為例。替「趁空檔搶位的人」設計，也許閃過一個勾就跳走，「要確認才放心的人」會以為沒有成功；反過來，替後者把結果寫清楚、之後也查得到，前者看一眼就走，並不受影響。所以這個畫面以「要確認才放心的人」為主。換成填報名表的畫面，主要的可能就是另一份。' },
        { type: 'p', text: '接下來，UX09 會讓其中一位使用者走完報名的全程，看他在每一步做什麼、感受如何。人物誌回答是誰，旅程地圖回答他一路經歷了什麼。' },
        { type: 'callout', tone: 'warning', title: '「有人物誌了，不用再找使用者」', text: '人物誌幫團隊選方向，不能代替真人試用。設計師想像「要確認才放心的人」會怎麼操作，想到的仍然是設計師的做法；畫面好不好懂，要請這樣的會員實際用一次才知道（可用性測試，UX14）。人物誌另一個用處，正是告訴你測試該找哪些人來。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ux08-q-persona', prompt: '下列哪一段最像人物誌的內容，而不是市場區隔？',
      options: [
        '「25 到 40 歲、住在港灣市區、收入中等的女性，約佔會員的三成」',
        '「名額開放時人在車上，只有幾分鐘；想快點訂好，最怕填到一半斷線」',
        '「上班族每個月在運動上的平均花費高於學生，是下一季促銷的主要對象」',
        '「所有想要運動、注重健康，而且喜歡方便服務的港灣市民」',
      ],
      answer: 1,
      explanation: '人物誌說的是一種使用者在什麼情境下、想達成什麼、被什麼擋住，設計師讀了知道該處理什麼。年齡、收入與比例，以及平均花費，回答的是誰會買、要向誰宣傳，是市場區隔；「所有想要運動的市民」籠統到任何設計都適用，等於沒有說是誰。',
    },
    {
      id: 'ux08-q-proto', prompt: '訪談還沒開始，營運組用一個下午，依自己的經驗寫了三份人物誌。最恰當的用法是什麼？',
      options: [
        '直接採用：營運組每天接觸會員，寫出來的就等於研究結果',
        '全部丟掉：沒有做過研究之前寫的東西，對團隊沒有任何用處',
        '交給廠商先開始設計，等新網站上線之後，再看要不要修改',
        '標成假設，拿來決定要訪談誰、問什麼，再依研究修改',
      ],
      answer: 3,
      explanation: '這是假設性人物誌：它把大家心裡的使用者寫出來，正好用來決定研究要查證什麼。當成研究結果，會把猜測變成事實；丟掉則浪費了營運組的經驗，那是很好的線索；直接交給廠商設計，等於跳過研究，錯了要到上線才發現。',
    },
    {
      id: 'ux08-q-group', prompt: '「替大家張羅的人」這份人物誌，受訪者裡有上班族、學生、家長與長者。營運組問：「不是應該一群使用者做一份嗎？」研究員該怎麼回答？',
      options: [
        '這幾位想達成的事與做法相近，設計要解決的問題也一樣',
        '人物誌的份數越少越好，所以把剩下的受訪者都放進同一份',
        '受訪者人數太少，每一群都湊不滿一份，只好先合併在一起',
        '包含越多種使用者，這份人物誌就越能代表全體會員',
      ],
      answer: 0,
      explanation: '人物誌依做法與目標分組：這幾位都在替別人訂場或報名，遇到的困難也相近，一起設計才有效。依職業或年齡各做一份，同一份裡會混進好幾種目標。合在一起不是為了減少份數，也不是因為人數不夠；人物誌更不是用來代表全體會員，它只說明一種樣式，這樣的人有多少要另外調查。',
    },
    {
      id: 'ux08-q-goal', prompt: '團隊在寫「要確認才放心的人」。下列哪一句適合放在「目標」欄？',
      options: [
        '「訂完之後，網站要立刻寄出一封確認信」',
        '「打電話到櫃台問，常常打不通」',
        '「確定真的訂到了，不必再掛心」',
        '「請櫃台人員在課表上蓋章，帶回家收好」',
      ],
      answer: 2,
      explanation: '目標是事情做完之後想得到的結果：確定訂到、不必掛心。寄確認信是網站的功能，是達成目標的一種做法；電話打不通擋在目標前面，是痛點；蓋章是現在的做法。分不清楚時，可以用「他想要＿，可是＿，所以現在＿」把三種排在一起看。',
    },
    {
      id: 'ux08-q-stereotype', prompt: '人物誌草稿寫著：「長者不會用手機，所以不必考慮線上報名。」便條裡，P9 說網站的字太小，而且她用的是一支舊手機。最好怎麼修改？',
      options: [
        '改成「部分長者不會用手機」，語氣保留一點，就不算刻板印象了',
        '改寫成便條說的事：字太小看不清楚，用的是舊手機',
        '保留原句，因為 P9 確實沒有自己上網報名，這就是研究依據',
        '改成「長者喜歡到櫃台，因為他們重視人與人的互動」',
      ],
      answer: 1,
      explanation: '便條說的是字太小與舊手機，這兩件事設計都能處理，也不只長者會遇到。加上「部分」仍然是從年齡推論能力；P9 沒有自己上網報名是事實，「不會用」卻是替她編的原因；「重視人與人的互動」換成好聽的說法，依然沒有依據，團隊會因此不去修看不清楚的字。',
    },
    {
      id: 'ux08-q-jtbd', prompt: '下列哪一句最符合 JTBD 的寫法？',
      options: [
        '「身為家長，我想要一個能儲存孩子資料的 App，以便報名游泳班。」',
        '「當我是 38 歲的家長，我想要替孩子報名游泳班，以便孩子有課可以上。」',
        '「當我在填報名表，我想要大一點的按鈕和少一點的欄位，以便操作更方便。」',
        '「當臨時加班去不了，我想要把訂好的場地讓給球友，以便大家照樣打得成。」',
      ],
      answer: 3,
      explanation: '這一句的「當…」是情境，「我想要…」沒有限定做法，「以便…」說得出結果。第一句以角色開頭，想要的又是一個 App；第二句的「當…」寫的是年齡與身分，結果也只是把報名再說一次；第三句想要的是按鈕與欄位，屬於功能，「操作更方便」看不出結果。',
    },
    {
      id: 'ux08-q-hire', prompt: '一位上班族訂完場地就截圖，一位長者報完名就請櫃台蓋章。用 JTBD 來看，最好的解讀是什麼？',
      options: [
        '兩人在完成同一件工作：確定訂到了，可以一起考慮',
        '兩人的年齡與職業不同，需要兩套完全不同的設計',
        '一個用手機、一個用紙本，表示兩人要完成的工作不同',
        '截圖與蓋章都是使用者要的功能，新網站應該都做出來',
      ],
      answer: 0,
      explanation: '截圖與蓋章是兩種工具，雇用它們的理由相同：之後看得到證明，確定自己真的訂到了。依年齡與職業分開，看不到這個共同點；工具不同也不代表工作不同，就像奶昔和香蕉都可能被雇來打發通勤的時間；照著把截圖與蓋章做成功能，是把現在的做法當成目標，也許把結果寫清楚，兩種都不再需要。',
    },
    {
      id: 'ux08-q-detail', prompt: '「趁空檔搶位的人」這份人物誌只剩一行的位置，下列哪一個細節最值得寫？',
      options: [
        '「打羽球十年，慣用進攻型的球拍」',
        '「34 歲，在離運動中心三站的公司上班」',
        '「名額開放時多半在車上，單手拿手機」',
        '「週末喜歡看電影，也常和朋友聚餐」',
      ],
      answer: 2,
      explanation: '把這一行換成相反的內容，例如「坐在書桌前用電腦」，欄位的數量與按鈕的大小都要重新考慮，所以它會改變設計決定。球齡與球拍、年齡與公司的位置、週末的興趣，換成別的內容，訂場的畫面一點也不會變，即使都是真的，也只要留在研究紀錄裡。',
    },
    {
      id: 'ux08-q-test', prompt: '人物誌完成後，廠商說：「設計好了，請大家想像自己是這三種人試用一遍就行，不必再找會員來測試。」研究員該怎麼回應？',
      options: [
        '同意：人物誌來自研究，想像出來的反應就等於使用者的反應',
        '不同意：人物誌用來選方向，好不好用仍要請真的會員來試',
        '不同意：要先把人物誌增加到十份以上，想像出來的結果才夠準確',
        '同意，但要由研究員來想像，因為只有研究員親自做過訪談',
      ],
      answer: 1,
      explanation: '人物誌幫團隊決定替誰設計、先解決什麼；想像自己是某個人，想到的仍是團隊自己熟悉的操作方式，看不出別人會卡在哪裡。份數再多、換成研究員來想像，都還是想像。人物誌在測試時的用處，是指出該找哪一種會員來試。',
    },
  ],
  cases: { scenarios: [findings, patterns, persona, notes, draft, detail, jobs, serve], exercises },
};
