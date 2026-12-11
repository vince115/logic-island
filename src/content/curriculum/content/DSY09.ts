import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { LessonContent } from '../schema';

/*
 * DSY09 版本、變更紀錄與廢棄 (DSY-3). The design-systems island's case-analysis-only lesson (its row in DSY_SHAPES is
 * ['case-analysis'] with stages CA1 and CA2: no page, no web-code). 潮汐 (Tide), the design system of 島嶼生活集團, hands
 * DSY06's new dialog to the two products that use the old one in 40 places. Facts about SemVer follow Semantic Versioning
 * 2.0.0 (semver.org: spec items 1–8 and 11, and its FAQ on deprecation and on an accidental incompatible release), and
 * the changelog part follows Keep a Changelog 1.1.0; both are named in the text. SemVer speaks of a public API only, so
 * what 潮汐 promises about the visible (token names and uses, the documented contrast and sizes, not the exact colour) is
 * this lesson's own policy and is said to be; so are the six months of notice and the removal table.
 * Exercises: twelve changes sorted into major, minor and patch by that policy (CA1 classify); the next version after ten
 * changes with one incompatible change among them (choice, looked up in the SemVer decision table: 3.0.0); a token
 * renamed without breaking the promise, by an alias (choice, the same table: the minor release; DSY03's alias); ten draft
 * changelog entries: publish, rewrite or leave out (CA1 classify); the old dialog's retirement, a partial order (CA1
 * order); and when a deprecated component may be removed (CA2 decision table, R3 and R5 blanked). Versions, dates and
 * counts are illustrative; the contrast is computed (white on #1f5fc0 is 6.08:1).
 */

// ---- scenarios ------------------------------------------------------------------------------------------------------
/** CA1 classify: 潮汐's written policy (what it promises, how the number grows) and twelve changes to judge by it. */
const changes: CaseScenario = {
  id: 'dsy09-changes', title: '潮汐的版本政策與十二項變更',
  description: '潮汐把版本政策寫在文件的第一頁：先列出承諾的項目，再說明版本號怎麼加。判斷只看承諾有沒有被破壞，不看有多少頁面用到，也不看改了多少程式。下面有十二項變更，每一項都單獨判斷。',
  tables: [
    {
      id: 'promise', title: '潮汐承諾的項目（公開的介面）', head: ['項目', '承諾的內容', '沒有承諾的'],
      rows: [
        ['元件', '元件、屬性、插槽與事件的名稱；屬性可以用的值、預設值、是不是必填', '元件內部的 class 名稱與程式結構'],
        ['token', 'token 的名稱與用途；文字和底色的對比至少 4.5:1', '確切的色碼'],
        ['尺寸', '規格表寫明的尺寸，例如標準按鈕高 44px', '規格表沒有寫的細節'],
      ],
    },
    {
      id: 'numbers', title: '版本號怎麼加', head: ['哪一個數字', '什麼時候'],
      rows: [
        ['主版號', '破壞承諾：產品什麼都不改就升級，原本正確的用法可能失效，或畫面的排版跟著變'],
        ['次版號', '多了可以用的東西，原本的用法都照舊；或把某個項目標示為廢棄（還能用）'],
        ['修訂號', '以上都不是：把做錯的地方改回規格表寫的樣子、微調沒有承諾的細節、只改內部的程式'],
      ],
    },
  ],
  cards: [
    { id: 'c-rename', text: 'token `--color-action` 改名為 `--color-primary`，舊的名字不再提供。值沒有變，畫面看起來一模一樣。' },
    { id: 'c-few', text: '拿掉卡片的 `isRounded` 屬性，圓角一律由 token 決定。全集團只有島嶼咖啡的一個頁面在用它。' },
    { id: 'c-required', text: '卡片新增 `heading` 屬性，用來寫標題，而且必填。沒有寫的頁面會出現錯誤。' },
    { id: 'c-default', text: '按鈕 `size` 的預設值從 `medium` 改成 `small`。屬性的名稱和三個可以用的值都沒有變。' },
    { id: 'c-height', text: '標準按鈕的高度從 44px 改成 48px，讓手指更好按。規格表也一起改成 48px。' },
    { id: 'c-optional', text: '輸入框新增可選的 `prefix` 屬性，在前面顯示單位，例如 NT$。沒有寫就和現在一樣。' },
    { id: 'c-new', text: '新增「數量選擇器」元件，用來選要買幾本書、幾杯咖啡。' },
    { id: 'c-value', text: '對話框的 `size` 多一個可以用的值 `full`，在手機上佔滿整個畫面。原本的三個值不變。' },
    { id: 'c-deprecate', text: '徽章元件 `Badge` 標示為廢棄，文件建議改用已經有的 `Tag`。`Badge` 照常可以用。' },
    { id: 'c-hover', text: '主要按鈕滑過時用錯了 token，底色和規格表寫的不同。改回規格表的顏色，每個產品都看得出差別。' },
    { id: 'c-tweak', text: '品牌藍 `--blue-700` 的色碼從 #1e5bb8 微調成 #1f5fc0。名稱與用途不變，白字在上面的對比是 6.08:1。' },
    { id: 'c-refactor', text: '對話框內部的 class 全部改名，改了三百多行。文件從來沒有公開這些 class，畫面與屬性都沒有變。' },
  ],
};

/** CA2: ten changes waiting for one release (the fourth breaks the promise), and SemVer's rule as a decision table. */
const nextVersion: CaseScenario = {
  id: 'dsy09-next', title: '2.3.1 之後的十項變更',
  description: '潮汐現在是 2.3.1。之後累積了十項變更，準備一次發布。負責發布的工程師只看了每一項開頭的兩個字，就說：「大部分是修正，還有兩項新增。」決策表是 SemVer 對一次發布的規則。',
  tables: [{
    id: 'pending', title: '準備一次發布的十項變更', head: ['編號', '變更'],
    rows: [
      ['1', '修正：日期選擇器在手機上會被鍵盤蓋住'],
      ['2', '修正：安靜按鈕滑過時的底色，改回規格表寫的顏色'],
      ['3', '新增：分頁標籤可以用 `align` 設定對齊；沒有寫就和現在一樣'],
      ['4', '整理：對話框改成新版的寫法，`isDanger` 等六個舊的布林屬性用不到了，順手拿掉'],
      ['5', '安全：圖示載入器先移除 SVG 檔裡的程式碼，再把圖示顯示出來'],
      ['6', '修正：深色主題的卡片陰影，改回規格表寫的樣子'],
      ['7', '內部：日期選擇器的程式拆成四個檔案，畫面與屬性都不變'],
      ['8', '新增：外送、內用、自取三個圖示'],
      ['9', '內部：自動測試的工具換成新的版本'],
      ['10', '修正：按鈕上的字太長時會換行，不再超出按鈕'],
    ],
  }],
  decisionTables: [{
    id: 'semver', title: '下一個版本號（SemVer）',
    conditions: [
      { id: 'breaking', label: '這一批裡有破壞性變更嗎', values: ['有', '沒有'] },
      { id: 'added', label: '這一批裡有新增，或新標示的廢棄嗎', values: ['有', '沒有'] },
    ],
    actions: [
      { id: 'major', label: '主版號加一，次版號與修訂號歸零' },
      { id: 'minor', label: '次版號加一，修訂號歸零' },
      { id: 'patch', label: '修訂號加一' },
    ],
    rules: [
      { id: 'R1', when: { breaking: '有' }, then: ['major'] },
      { id: 'R2', when: { breaking: '沒有', added: '有' }, then: ['minor'] },
      { id: 'R3', when: { breaking: '沒有', added: '沒有' }, then: ['patch'] },
    ],
  }],
};

/** CA1 classify: ten drafts of 2.4.0's changelog entries; the source says which of the ten changes each is about. */
const drafts: CaseScenario = {
  id: 'dsy09-drafts', title: '2.4.0 變更紀錄的十條草稿',
  description: '發布前，工程師各自交來草稿，括號裡是它說的是「2.3.1 之後的十項變更」的哪一項。第 4 項已經改成：舊版對話框 `Dialog` 留著並標示為廢棄，另外加入新版的 `TideDialog`。讀者是島嶼書店與島嶼咖啡的設計師和工程師。',
  cards: [
    { id: 'd-dialog', text: '廢棄：舊版對話框 `Dialog`，請改用 `TideDialog`。舊版照常可以用，最早在 2027-03-01 之後的 3.0.0 移除。換法見遷移指南。', source: '第 4 項' },
    { id: 'd-big', text: '變更：對話框大改版！請各團隊儘快調整自己的頁面。', source: '第 4 項' },
    { id: 'd-quiet', text: '修正：安靜按鈕滑過時的底色，現在和規格表一樣。自己寫樣式蓋過這個顏色的頁面，可以拿掉那段樣式。', source: '第 2 項' },
    { id: 'd-misc', text: '修正了一些問題，並改善使用體驗。', source: '第 6、10 項' },
    { id: 'd-align', text: '新增：分頁標籤的 `align` 可以設定靠左或置中。不寫就和以前一樣，不需要修改頁面。', source: '第 3 項' },
    { id: 'd-commit', text: '`a3f91c2 fix: date picker kbd (#482)`', source: '第 1 項' },
    { id: 'd-icons', text: '新增：圖示。', source: '第 8 項' },
    { id: 'd-svg', text: '安全性：圖示載入器現在會先移除 SVG 檔裡的程式碼。讓使用者上傳圖示的頁面曾經有風險，請儘快更新。', source: '第 5 項' },
    { id: 'd-split', text: '重構：日期選擇器拆成四個檔案，畫面與屬性都沒有變。', source: '第 7 項' },
    { id: 'd-test', text: '升級：自動測試的工具換成新的版本。', source: '第 9 項' },
  ],
};

/** CA1 order: the old dialog's migration map (what the guide says) and the seven steps of its retirement. */
const plan: CaseScenario = {
  id: 'dsy09-plan', title: '舊版對話框的退場計畫',
  description: '島嶼書店有 26 處、島嶼咖啡有 14 處用到舊版的 `Dialog`。潮汐小組寫了新舊寫法的對照表，並列出七個步驟（還沒有照順序排）。小組的原則是：公告廢棄的那一天，「換成什麼」和「怎麼換」都要已經準備好；產品團隊看到公告才開始換；移除永遠是最後一步。',
  tables: [{
    id: 'map', title: '遷移指南：新舊寫法的對照', head: ['舊版的寫法', '新版的寫法', '能自動改寫嗎'],
    rows: [
      ['標題與內文的文字', '放進標題插槽與內文插槽', '可以'],
      ['`isDanger`', '`tone` 設成 `danger`', '可以'],
      ['`isWarning`', '`tone` 設成 `warning`', '可以'],
      ['`isDanger` 與 `isWarning` 同時打開', '沒有對應：新版只能有一種語氣', '不行，要設計師決定是哪一種'],
      ['`isWide`', '`size` 設成 `large`', '可以'],
      ['`hasIcon` 與 `iconName`', '把圖示放進標題插槽', '可以'],
      ['`hasFooter`、`confirmText`、`cancelText`', '把潮汐按鈕放進動作插槽', '可以，改完要看一次按鈕的順序'],
      ['`isCoffeeBrand`', '刪掉：品牌由主題決定（DSY04）', '可以'],
      ['`closeOnBackdrop`', '名稱不變', '不用改'],
    ],
  }],
  cards: [
    { id: 'p-mark', text: '公告廢棄：在次版號把舊版標示為廢棄，寫明換成什麼、怎麼換、最早什麼時候移除' },
    { id: 'p-remove', text: '移除舊版：在主版號拿掉 `Dialog`，寫進變更紀錄的「移除」' },
    { id: 'p-count', text: '盤點用量：找出兩個產品用到舊版的 40 處，記下每一處由哪個團隊負責' },
    { id: 'p-guide', text: '寫遷移指南：照新版實際的寫法做出新舊對照表與自動改寫工具' },
    { id: 'p-move', text: '產品團隊換頁面：把盤點到的 40 處一處一處換成新版，每週回報還剩幾處' },
    { id: 'p-new', text: '完成新版：`TideDialog` 可以用了，和舊版並存' },
    { id: 'p-check', text: '確認可以移除：通知期滿，而且回報的數字已經是 0 處' },
  ],
};

/** CA2: 潮汐's removal policy in words and as a decision table (this lesson's model); R3 and R5 are an exercise's. */
const removal: CaseScenario = {
  id: 'dsy09-removal', title: '廢棄的元件可以移除了嗎',
  description: '每次發布前，潮汐小組替每一個標示為廢棄的元件查一次表，結果是移除、再通知一次，或延後。四條政策和照政策寫成的決策表如下；表中的「？」要在練習中補完。',
  tables: [{
    id: 'policy', title: '潮汐的四條移除政策', head: ['政策', '內容'],
    rows: [
      ['先有出路', '替代品與遷移指南沒有準備好，就延後。'],
      ['守住期限', '從標示廢棄起至少六個月；通知期滿之前一律延後，就算已經沒有人在用。'],
      ['不丟下人', '期滿之後還有頁面在用，不管下一次發布是哪一種版號都不移除：再通知還在用的團隊，並訂新的期限。'],
      ['只在主版號', '期滿、也沒有頁面在用了，下一次發布是主版號才移除；不是主版號就延後。'],
    ],
  }],
  decisionTables: [{
    id: 'remove', title: '可以移除了嗎（本課的決策表）',
    conditions: [
      { id: 'ready', label: '替代品與遷移指南都準備好了嗎', values: ['是', '否'] },
      { id: 'notice', label: '通知期滿了嗎', values: ['是', '否'] },
      { id: 'usage', label: '還有頁面在用嗎', values: ['有', '沒有'] },
      { id: 'major', label: '下一次發布是主版號嗎', values: ['是', '否'] },
    ],
    actions: [
      { id: 'remove', label: '移除' },
      { id: 'notify', label: '不移除，再通知一次並訂新的期限' },
      { id: 'wait', label: '延後，下次發布前再查' },
    ],
    rules: [
      { id: 'R1', when: { ready: '否' }, then: ['wait'] },
      { id: 'R2', when: { ready: '是', notice: '否' }, then: ['wait'] },
      { id: 'R3', when: { ready: '是', notice: '是', usage: '有' }, then: ['notify'] },
      { id: 'R4', when: { ready: '是', notice: '是', usage: '沒有', major: '是' }, then: ['remove'] },
      { id: 'R5', when: { ready: '是', notice: '是', usage: '沒有', major: '否' }, then: ['wait'] },
    ],
  }],
};

// ---- exercises ------------------------------------------------------------------------------------------------------
const CHANGES: Record<string, string> = {
  'c-rename': 'major', 'c-few': 'major', 'c-required': 'major', 'c-default': 'major', 'c-height': 'major',
  'c-optional': 'minor', 'c-new': 'minor', 'c-value': 'minor', 'c-deprecate': 'minor',
  'c-hover': 'patch', 'c-tweak': 'patch', 'c-refactor': 'patch',
};
const changesExercise: CaseExercise = {
  id: 'dsy09-x-changes', kind: 'classify', scenario: 'dsy09-changes', title: '十二項變更各是哪一種版號',
  statement: '依潮汐的版本政策，把十二項變更歸到主版號、次版號或修訂號。每一項都當成單獨發布來判斷。先問：島嶼書店什麼都不改就升級，原本正確的用法會不會失效，或排版跟著變？再問：是不是多了可以用的東西，或新標示了廢棄？',
  items: ['c-tweak', 'c-required', 'c-new', 'c-rename', 'c-deprecate', 'c-hover', 'c-default', 'c-optional', 'c-few', 'c-refactor', 'c-value', 'c-height'],
  categories: [{ id: 'major', label: '主版號（major）' }, { id: 'minor', label: '次版號（minor）' }, { id: 'patch', label: '修訂號（patch）' }],
  answer: CHANGES,
  hints: [
    '「新增」不一定相容：新增的東西如果非寫不可，原本沒有寫的頁面會怎樣？',
    '預設值與尺寸都在承諾的項目裡：沒有寫設定的頁面，升級之後會得到什麼？',
    '「看得出差別」不等於破壞承諾：回去看 token 那一列，哪些是承諾的、哪些沒有承諾。',
    '標示廢棄的那一版，舊的東西還能不能用？',
  ],
  explanation: '主版號有五項，共同點是「不改就升級會出事」：token 改名，用舊名字的樣式找不到值，畫面沒變是因為還沒升級；`isRounded` 只有一頁在用，但那一頁會失效，版本號不看人數；`heading` 必填，原本沒寫它的每一張卡片都會出錯；`size` 的預設值改了，所有沒寫尺寸的按鈕一起變小；按鈕高度寫在規格表裡，多 4px 會推開旁邊的東西。次版號有四項：可選的屬性、新元件、多一個可以用的值，原本的用法都照舊；標示廢棄也是次版號，這是 SemVer 明文規定的，因為東西還能用，但使用者該知道了。修訂號有三項：滑過的底色是改回規格表寫的樣子；色碼微調，潮汐沒有承諾確切的色碼，承諾的名稱、用途與對比（6.08:1，高於 4.5:1）都還在；內部的 class 不在承諾裡。最後一項在實務上值得在變更紀錄提醒一句：有團隊可能偷偷用了內部的 class，雖然政策沒有承諾，提早說可以少一次爭執。',
  mistakes: [
    { answer: { ...CHANGES, 'c-required': 'minor' }, rule: 'classify.category', why: '看到「新增屬性」就當成次版號：它是必填的，原本沒有寫 `heading` 的卡片升級後都會出錯。如果改成可選並給預設值，才是次版號。' },
    { answer: { ...CHANGES, 'c-few': 'patch' }, rule: 'classify.category', why: '只有一個頁面用到，就當成小修正：那一頁的用法原本是正確的，升級後失效，就是破壞性變更。用到的人少，代表遷移容易，不代表可以不說。' },
    { answer: { ...CHANGES, 'c-deprecate': 'major' }, rule: 'classify.category', why: '把廢棄當成移除：標示廢棄的 `Badge` 照常可以用，沒有頁面會壞。等到真的拿掉的那一版，才是主版號。' },
    { answer: { ...CHANGES, 'c-tweak': 'major' }, rule: 'classify.category', why: '顏色看得出不同，就當成破壞：潮汐承諾的是 token 的名稱、用途與對比，不是確切的色碼，這三樣都沒有變。每次微調都發主版號，團隊很快就不再認真看版本號。' },
    { answer: { ...CHANGES, 'c-default': 'patch' }, rule: 'classify.category', why: '屬性的名稱和值都沒變，就以為沒有影響：預設值也是承諾。大多數按鈕不會寫 `size`，升級之後會全部一起變小。' },
  ],
};

const nextExercise: CaseExercise = {
  id: 'dsy09-x-next', kind: 'choice', scenario: 'dsy09-next', title: '十項變更一次發布，下一個版本號是？',
  statement: '潮汐現在是 2.3.1。如果「2.3.1 之後的十項變更」就這樣一次發布，下一個版本號是哪一個？把十項一項一項對照潮汐的版本政策，找出影響最大的那一項，再查決策表。',
  query: { query: 'rule', table: 'semver', when: { breaking: '有', added: '有' } },
  options: [
    { value: 'minor', label: '2.4.0' },
    { value: 'each', label: '3.2.7' },
    { value: 'patch', label: '2.3.2' },
    { value: 'major', label: '3.0.0' },
  ],
  hints: [
    '不要只看每一項開頭的「修正」「新增」「整理」，那是寫的人自己取的名字。問：書店不改任何東西就升級，會不會出事？',
    '第 4 項拿掉了六個屬性。書店「清空購物車」的對話框寫著 `isDanger`，升級之後會怎樣？',
  ],
  explanation: '第 4 項寫的是「整理」，做的卻是拿掉六個屬性，書店與咖啡用到舊寫法的對話框都會失效：這是破壞性變更。只要有一項，整批就是主版號，落在 R1：主版號加一，次版號與修訂號歸零，所以是 3.0.0。兩項新增和其他修正都包含在 3.0.0 裡，不會另外加成 3.2.7。「大部分是修正」沒有意義：九項安全的變更，抵不過一項會弄壞頁面的。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '只看到兩項新增，沒有發現第 4 項：「整理」「順手拿掉」聽起來無害，卻會讓用到 `isDanger` 的對話框失效。' },
    { answer: { choice: '1' }, rule: 'choice.wrong', why: '找到了破壞性變更，卻每一項都加一次（一項破壞、兩項新增、七項其他）：一次發布只依影響最大的那一項加一次，右邊的數字歸零。' },
    { answer: { choice: '2' }, rule: 'choice.wrong', why: '多數是修正，就用修訂號：版本號看的是影響最大的一項，不是數量最多的一種。這樣發布，自動更新的產品會在沒有人同意的情況下壞掉。' },
  ],
};

const aliasExercise: CaseExercise = {
  id: 'dsy09-x-alias', kind: 'choice', scenario: 'dsy09-next', title: '改名，又不破壞承諾',
  statement: '第一題的 token 改名（`--color-action` 改成 `--color-primary`）直接做是主版號，兩個產品有 120 處用到舊的名字。小組想在下一個次版號就讓大家開始用新名字。依決策表，次版號的條件是「沒有破壞性變更，有新增或新標示的廢棄」，下面哪一種做法符合？',
  query: { query: 'rule', table: 'semver', when: { breaking: '沒有', added: '有' } },
  options: [
    { value: 'announce', label: '直接改名，在變更紀錄的最上面寫清楚，並寫信通知兩個產品' },
    { value: 'minor', label: '兩個名字並存：舊名字改成指向新名字的別名，並標示為廢棄' },
    { value: 'docs', label: '程式裡不改，只在文件上把名字寫成 `--color-primary`' },
    { value: 'fix-all', label: '直接改名，同一天由潮汐小組替兩個產品改好看得到的 120 處' },
  ],
  hints: [
    '對每一種做法問同一個問題：產品裡寫著 `--color-action` 的樣式，升級之後還找得到值嗎？',
    '回想 DSY03 的別名：一個 token 可以用 `var()` 指向另一個 token。',
  ],
  explanation: '讓新名字和舊名字並存：加入 `--color-primary` 是新增，`--color-action` 用別名（DSY03）指向它，寫著舊名字的 120 處照樣拿得到同一個值，沒有破壞性變更；再把舊名字標示為廢棄。兩件事都屬於 R2：次版號。等團隊換完，再於主版號拿掉舊名字。這就是「先加、再廢棄、最後移除」，對 token、屬性與整個元件都適用。直接改名，不管公告寫得多大，升級後舊名字就是不見了，仍然是主版號；只改文件更糟，照文件複製的人會得到一個不存在的 token。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '以為講清楚就不算破壞：公告讓人知道會壞，不會讓它不壞。直接改名的那一版，還是要用主版號。' },
    { answer: { choice: '3' }, rule: 'choice.wrong', why: '以為都幫忙改好就沒有破壞：能改的只有看得到的 120 處，還沒合併的程式、畫到一半的設計稿與其他工具仍然寫著舊名字。套件少了一個承諾過的名稱，就是破壞性變更。' },
  ],
};

const DRAFTS: Record<string, string> = {
  'd-dialog': 'publish', 'd-quiet': 'publish', 'd-align': 'publish', 'd-svg': 'publish',
  'd-big': 'rewrite', 'd-misc': 'rewrite', 'd-commit': 'rewrite', 'd-icons': 'rewrite',
  'd-split': 'drop', 'd-test': 'drop',
};
const draftsExercise: CaseExercise = {
  id: 'dsy09-x-drafts', kind: 'classify', scenario: 'dsy09-drafts', title: '十條草稿：發布、改寫，還是不寫',
  statement: '替十條草稿決定怎麼處理。用使用者的三個問題檢查：改了什麼、影響誰、要做什麼（或明說不用做什麼）。看得出答案的可以直接發布；背後有使用者會遇到的改變、但草稿沒說清楚的，要改寫；對使用潮汐的產品沒有任何影響的，不寫進變更紀錄。',
  items: ['d-commit', 'd-dialog', 'd-test', 'd-big', 'd-align', 'd-misc', 'd-svg', 'd-split', 'd-quiet', 'd-icons'],
  categories: [{ id: 'publish', label: '可以直接發布' }, { id: 'rewrite', label: '要改寫：使用者需要知道，但沒說清楚' }, { id: 'drop', label: '不寫進變更紀錄' }],
  answer: DRAFTS,
  hints: [
    '想像你是島嶼咖啡的工程師，只讀得到這一條：你知道要不要打開自己的程式嗎？',
    '看括號裡的編號，回到十項變更：它背後的改變，產品的頁面遇得到嗎？',
    '語氣急不等於說得清楚：「請儘快調整」之後，要調整哪裡、換成什麼？',
  ],
  explanation: '可以直接發布的四條都答得出三個問題。例如「廢棄：舊版對話框」說了換成什麼、舊版還能用多久、去哪裡看換法；「新增：`align`」明說不需要修改頁面，這一句也很有用，讀者可以放心跳過。要改寫的四條，背後都有使用者會遇到的改變：「對話框大改版」沒說是哪一個、換成什麼、不換會怎樣，只讓人緊張；「修正了一些問題」可以改成「修正：深色主題的卡片陰影；按鈕的字太長時會換行。不需要修改頁面」；提交紀錄要翻成「修正：日期選擇器在手機上不再被鍵盤蓋住」；「圖示」要列出是外送、內用、自取三個。不寫的兩條是內部的事：拆檔案與換測試工具，產品的頁面遇不到。它們可以留在開發團隊的提交紀錄裡；放進變更紀錄，只會讓重要的那一條更難找到。',
  mistakes: [
    { answer: { ...DRAFTS, 'd-big': 'publish' }, rule: 'classify.category', why: '把「語氣很急」當成「說得清楚」：讀者知道有事，卻不知道是哪一個對話框、換成什麼、不換會怎樣，只能自己來問。' },
    { answer: { ...DRAFTS, 'd-split': 'rewrite' }, rule: 'classify.category', why: '以為每一項變更都要寫進去：拆檔案之後畫面與屬性都沒變，讀者沒有事要做。變更紀錄是寫給使用者的，不是開發的流水帳。' },
    { answer: { ...DRAFTS, 'd-commit': 'drop' }, rule: 'classify.category', why: '看到一串代碼就刪掉：它背後是「日期選擇器在手機上被鍵盤蓋住」的修正，遇過這個問題的團隊正在等它。要刪的是寫法，不是內容。' },
    { answer: { ...DRAFTS, 'd-misc': 'publish' }, rule: 'classify.category', why: '「修正了一些問題」沒有錯，卻什麼也沒說：自己繞過這些問題的團隊，不知道現在可以拿掉繞路的程式了。' },
  ],
};

const planExercise: CaseExercise = {
  id: 'dsy09-x-plan', kind: 'order', scenario: 'dsy09-plan', title: '排出舊版對話框的退場順序',
  statement: '依潮汐小組的原則，把舊版對話框退場的七個步驟排出先後。檢查只看必要的先後關係，符合的排法不只一種。',
  items: ['p-mark', 'p-remove', 'p-count', 'p-guide', 'p-move', 'p-new', 'p-check'],
  before: [['p-new', 'p-guide'], ['p-guide', 'p-mark'], ['p-mark', 'p-move'], ['p-count', 'p-move'], ['p-move', 'p-check'], ['p-check', 'p-remove']],
  hints: [
    '公告裡要寫「換成什麼」和「怎麼換」：這兩樣分別是哪一個步驟做出來的？',
    '遷移指南要對照新版實際的寫法，新版還沒完成時寫得出來嗎？',
    '哪一個步驟需要先知道「有哪 40 處、誰負責」？',
  ],
  explanation: '必要的先後是：完成新版 → 寫遷移指南 → 公告廢棄 → 產品團隊換頁面 → 確認可以移除 → 移除舊版。盤點用量只要在產品團隊開始換之前完成就好，所以它排在第一到第四個位置都可以；早一點盤點還有一個好處，知道有 40 處，才估得出通知期要多長。為什麼公告不能先做？團隊看到「已廢棄」的當天就會問換成什麼，答不出來，公告就只是讓人焦慮，也會有人自己另外做一個。移除放在主版號，因為對還沒換的人來說，它一定是破壞性變更；前面的每一步，都是為了讓它真的發生的那一天沒有人受影響。',
  mistakes: [
    { answer: { order: 'p-mark,p-new,p-guide,p-count,p-move,p-check,p-remove' }, rule: 'order.before', why: '先公告廢棄，再慢慢做新版：團隊收到公告卻沒有東西可以換，有人會先自己做一個對話框，之後又多一種要整理。' },
    { answer: { order: 'p-new,p-guide,p-mark,p-remove,p-count,p-move,p-check' }, rule: 'order.before', why: '公告之後下一版就移除：團隊還沒開始換，升級就壞掉。公告和移除之間要留下通知期，而且要確認真的沒有人在用。' },
    { answer: { order: 'p-new,p-count,p-mark,p-move,p-guide,p-check,p-remove' }, rule: 'order.before', why: '先公告、讓團隊開始換，之後才補遷移指南：最早動手的團隊各自摸索，同一個舊屬性有人換對、有人換錯，指南出來時有一部分又要重做。' },
  ],
};

const REMOVE_ACTIONS = ['remove', 'notify', 'wait'];
/** One rule of the removal table as a learner fills it: its four conditions and the one action it takes. */
const fill = (rule: string, ready: string, notice: string, usage: string, major: string, action: string): Record<string, string> => ({
  [`${rule}.ready`]: ready, [`${rule}.notice`]: notice, [`${rule}.usage`]: usage, [`${rule}.major`]: major,
  ...Object.fromEntries(REMOVE_ACTIONS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});
const R3_GOOD = fill('R3', '是', '是', '有', '-', 'notify');
const R5_GOOD = fill('R5', '是', '是', '沒有', '否', 'wait');

const removalExercise: CaseExercise = {
  id: 'dsy09-x-removal', kind: 'decision-table', scenario: 'dsy09-removal', table: 'remove', title: '補完可以不可以移除的決策表',
  statement: '「可以移除了嗎」只寫好了 R1、R2 與 R4。依情境裡的四條政策，補完 R3 與 R5 的條件與動作（條件選「－」表示不論這個條件是什麼；每條規則只執行一個動作），讓表涵蓋每一種條件組合、沒有矛盾，而且動作都符合政策。',
  blanks: [{ rule: 'R3' }, { rule: 'R5' }],
  hints: [
    'R1 管「還沒準備好」，R2 管「通知期還沒滿」。所以 R3 與 R5 的前兩個條件一定是什麼？',
    '剩下的組合只差在「還有沒有頁面在用」和「是不是主版號」，共四種；R4 已經用掉一種。',
    '還有頁面在用時，下一次發布是不是主版號，會改變結果嗎？不會改變的條件填「－」。',
  ],
  explanation: 'R3 是「準備好了、通知期滿、還有頁面在用、主版號填－」→ 再通知一次並訂新的期限；R5 是「準備好了、通知期滿、沒有頁面在用、不是主版號」→ 延後。展開之後，R1 涵蓋 8 種組合、R2 有 4 種、R3 有 2 種、R4 與 R5 各 1 種，合起來剛好是全部 16 種。R5 最容易答錯：既然沒有人用了，為什麼不趁次版號拿掉？因為名稱是承諾的一部分，拿掉它就是破壞性變更，依 SemVer 只能放在主版號；「沒有人用」是我們盤點到的結果，不是保證，等到主版號也沒有什麼損失。R3 是潮汐的選擇，不是唯一的答案：有些團隊期限一到，就在主版號移除，因為還沒換的產品可以留在舊的主版號，不升級就不會壞。潮汐只有兩個產品，用量數得出來，多等一次比弄壞一頁划算；但新的期限要真的訂下來，不然舊版永遠不會消失，兩個版本都要一直維護。',
  mistakes: [
    { answer: { ...R3_GOOD, ...fill('R5', '是', '是', '沒有', '否', 'remove') }, rule: 'decision.differs', why: '沒有人用了就在次版號移除：拿掉一個承諾過的元件是破壞性變更，依 SemVer 要放在主版號。盤點可能漏掉還沒上線的頁面，它們會在一次以為安全的更新裡壞掉。' },
    { answer: { ...fill('R3', '是', '是', '有', '-', 'remove'), ...R5_GOOD }, rule: 'decision.differs', why: '期限到了就移除，不管誰還在用：潮汐的「不丟下人」是先再通知一次。有的團隊確實這樣做，但要讓產品可以留在舊的主版號，而且公告時就說清楚。' },
    { answer: { ...fill('R3', '是', '是', '有', '是', 'notify'), ...R5_GOOD }, rule: 'decision.incomplete', why: '只想到「主版號要移除時才需要管用量」：下一次發布不是主版號、還有頁面在用的情況，就沒有任何規則了。政策說不管是哪一種版號，都要再通知。' },
    { answer: { ...R3_GOOD, ...fill('R5', '是', '是', '-', '否', 'wait') }, rule: 'decision.contradiction', why: 'R5 不看用量：「還有頁面在用、不是主版號」同時落在 R3（再通知）與 R5（延後），查到兩個不同的答案。' },
  ],
};

export const DSY09: LessonContent = {
  lessonId: 'DSY09',
  motivation: 'DSY06 把潮汐的對話框重新設計好了：一長串布林屬性大多換成了插槽與列舉。現在要把它交給島嶼書店與島嶼咖啡，兩個產品有 40 處用到舊版。最快的做法是直接換掉：拿掉舊版，版本號從 2.3.1 改成 2.3.2，變更紀錄寫一句「對話框優化」。書店的工程師看到只是修訂號，照例更新；隔天，「清空購物車」的紅色警告不見了，按鈕列也不見了，沒有一個地方寫著該怎麼改。新的對話框沒有做錯，錯的是沒有人先說。這一課學三件事：用版本號說出變更的影響、寫使用者看得懂的變更紀錄，以及讓一個元件有計畫地退場。',
  sections: [
    {
      id: 'dsy09-promise', title: '版本號是對使用者的承諾',
      blocks: [
        { type: 'p', text: '設計系統的使用者是其他團隊。潮汐的元件裝在島嶼書店與島嶼咖啡裡，改一個按鈕，就改了每一個用到它的頁面；改的人看不到那些頁面，用的人也不知道哪裡改了。版本號、變更紀錄與廢棄流程，是兩邊之間的約定：改了什麼、會不會影響你、你有多少時間準備。' },
        { type: 'p', text: '語意化版本（Semantic Versioning，簡稱 SemVer）是常用的一種約定，本課依 semver.org 的 2.0.0 版。版本號寫成「主版號.次版號.修訂號」，例如 2.3.1，三個數字對使用者說三句不同的話：' },
        { type: 'table', head: ['數字', '什麼時候加一', '它對使用者說'], rows: [
          ['主版號（major）', '有不向下相容的變更，也就是破壞性變更', '升級之前先看說明，你可能要改東西'],
          ['次版號（minor）', '新增向下相容的功能，或把某個功能標示為廢棄', '有新東西可以用，原本的都照舊'],
          ['修訂號（patch）', '只有向下相容的錯誤修正', '修好了，更新就好'],
        ] },
        { type: 'p', text: '「向下相容」的意思是：使用者什麼都不改就升級，原本正確的用法照樣能用。做不到的，就是破壞性變更（breaking change）。所以版本號說的不是「我們改了多少」，而是「你要不要做事」。改了三千行程式，使用者不必動手，可以只是修訂號；只改一個屬性的名字，每個用到它的頁面都要跟著改，就是主版號。' },
        { type: 'p', text: 'SemVer 還有幾條容易忽略的規則：' },
        { type: 'list', items: [
          '三個數字是各自獨立的整數，不是小數：1.9.0 的下一個次版號是 1.10.0。',
          '一個數字加一，它右邊的數字就歸零：1.4.2 的下一個次版號是 1.5.0，下一個主版號是 2.0.0。',
          '已經發布的版本，內容不能再改；發現有錯，就發布新的版本。',
          '0.y.z 是初期開發，任何東西都可能隨時改變，不該當成穩定的介面；1.0.0 才定下公開的介面。',
        ] },
        { type: 'callout', tone: 'warning', title: '版本號說錯，傷害會自動擴散', text: '很多產品讓套件管理工具自動接受小的更新。以 npm 為例，`^2.3.1` 表示接受 2.3.1 以上、3.0.0 以下（不含 3.0.0）的版本。團隊敢這樣設定，是因為相信次版號與修訂號不會弄壞東西；把破壞性變更藏在 2.3.2 裡，下一次更新時它就自己進到產品裡了。發生過幾次，團隊就會把版本鎖死、不再更新，連錯誤修正與安全性修補也收不到。' },
      ],
    },
    {
      id: 'dsy09-policy', title: '先寫下承諾，才知道什麼叫破壞',
      blocks: [
        { type: 'p', text: 'SemVer 的第一條規則是：使用它的軟體必須先宣告公開的 API，也就是別人可以依靠的部分。沒有宣告，就說不出一項變更有沒有破壞它。一般的程式套件，公開的 API 是名稱與屬性；設計系統還多了看得見的東西：顏色、尺寸、間距。SemVer 只談 API，沒有說顏色或尺寸改了算什麼，所以每個設計系統要自己決定、寫進文件，之後每一次都照著做。' },
        { type: 'p', text: '潮汐的規定是本課的教學模型，不是標準。它的想法是：使用者的頁面會依靠的，才承諾。規格表上的尺寸要承諾：按鈕變高，固定高度的工具列可能被撐開，旁邊的東西跟著移動。確切的色碼不承諾，只承諾 token 的名稱、用途與文字的對比：藍色調亮一點點，沒有頁面會因此不能用。如果每次微調都要發主版號，主版號很快就沒有人認真看了。' },
        { type: 'example', id: 'dsy09-changes' },
        { type: 'p', text: '判斷一項變更時，依序問：' },
        { type: 'list', ordered: true, items: [
          '產品什麼都不改就升級，原本正確的用法會不會失效，或畫面的排版跟著變？會，就是主版號。',
          '多了可以用的東西，或新標示了廢棄嗎？是，就是次版號。',
          '兩個都不是：修訂號。',
        ] },
        { type: 'p', text: '注意這裡不問「改起來難不難」「有多少人用到」，也不問「看不看得出差別」。破壞性變更不一定看得見，看得見的改變也不一定是破壞。其他設計系統可以有不同的規定，例如把任何看得見的改變都當成次版號，讓產品有機會先檢查畫面；寫清楚而且前後一致，就不違反 SemVer。' },
      ],
    },
    {
      id: 'dsy09-release', title: '一次發布，只看影響最大的那一項',
      blocks: [
        { type: 'p', text: '一次發布通常有好幾項變更。先替每一項判斷是哪一種版號，再看影響最大的那一項：版本號只依它加一次，其他項目不再另外加。下面是另一套元件庫連續三次的發布：' },
        { type: 'table', head: ['從', '這一批的變更', '下一個版本', '為什麼'], rows: [
          ['1.4.2', '三項修正', '1.4.3', '最大的是修正；三項一起發布，只加一次'],
          ['1.4.3', '一項新增、五項修正', '1.5.0', '最大的是新增；修訂號歸零'],
          ['1.5.0', '移除兩個元件、四項新增、三項修正', '2.0.0', '最大的是移除；次版號與修訂號都歸零'],
        ] },
        { type: 'p', text: '現在看潮汐累積的十項變更。把它們對照上一節的政策，一項一項問過，再查決策表：' },
        { type: 'example', id: 'dsy09-next' },
        { type: 'p', text: '破壞性變更很少自己舉手。它常躲在「整理」「統一命名」「順手移除」這類聽起來無害的說法裡，寫的人也不覺得那是一件大事。所以發布前的檢查不看標題，只問會不會弄壞別人的頁面。' },
        { type: 'p', text: '找到了怎麼辦？有兩條路。一是承認它：發主版號，並告訴團隊要改什麼。主版號不是失敗，只是需要大家安排時間；藏起來的破壞性變更才是。二是把它改成不破壞：先加入新的寫法，舊的留著照常可以用，並標示為廢棄，等大家換完，再在之後的主版號移除。第二條路要多維護一段時間的舊寫法，換來每個團隊可以自己選時間。' },
      ],
    },
    {
      id: 'dsy09-changelog', title: '變更紀錄：寫給使用者，不是寫給自己',
      blocks: [
        { type: 'p', text: '潮汐小組走了第二條路：舊版的對話框 `Dialog` 留著並標示為廢棄，另外加入新版的 `TideDialog`，這一批因此成為 2.4.0。接下來要讓團隊知道，靠的是變更紀錄（changelog）：一份依版本排列、列出重要變更的文件。Keep a Changelog 1.1.0 是常用的一份寫法建議，它的第一條原則就是變更紀錄寫給人看，不是給機器看。它把變更分成六類：' },
        { type: 'table', head: ['分類', '放什麼'], rows: [
          ['新增（Added）', '新的元件、屬性、token'],
          ['變更（Changed）', '既有功能的改變'],
          ['廢棄（Deprecated）', '還能用，但之後會移除的功能'],
          ['移除（Removed）', '這一版起不能用的功能'],
          ['修正（Fixed）', '修好的錯誤'],
          ['安全性（Security）', '修補的漏洞'],
        ] },
        { type: 'p', text: '每個版本都有自己的一段，最新的在最上面，寫上發布日期，年在前、日在後（例如 2026-09-01），各國的讀者才不會看錯。平常先把變更記在最上面的「未發布」（Unreleased），發布時再搬到新的版本底下，就不必在最後一天回想改過什麼。Keep a Changelog 也提醒兩件事：不要直接貼上提交紀錄（commit log），裡面大多是雜訊；如果只做得到一件事，就把廢棄、移除與破壞性變更列出來。' },
        { type: 'p', text: '一條好的紀錄，讓使用者只讀這一條就知道三件事：改了什麼、影響誰、要做什麼（不用做也要說）。比較改寫前後：' },
        { type: 'table', head: ['原本的寫法', '使用者讀完的疑問', '改寫之後'], rows: [
          ['「更新輸入框樣式」', '哪裡變了？我的表單要檢查嗎？', '「修正：輸入框的邊框在深色主題改回規格表的顏色，原本看不清楚。不需要修改頁面。」'],
          ['「fix #318」', '318 是什麼？', '「修正：下拉選單超過十個選項時可以捲動。先前自己加的捲動樣式可以拿掉。」'],
          ['「重構，移除 `Avatar`」', '我正在用它，要換成什麼？', '「移除：大頭照 `Avatar`，它從 1.8.0 起標示為廢棄。請改用 `Picture`，把 `shape` 設成 `circle`；沒有換的頁面會找不到元件。」'],
        ] },
        { type: 'p', text: '改寫之後都從使用者的頁面說起，而不是從我們改了哪個檔案說起。下面是 2.4.0 的草稿，哪些可以直接發布？' },
        { type: 'example', id: 'dsy09-drafts' },
      ],
    },
    {
      id: 'dsy09-deprecate', title: '廢棄：先準備好、再公告、給時間',
      blocks: [
        { type: 'p', text: '廢棄（deprecated，SemVer 的中文版譯成「棄用」）不是移除。它的意思是：還能用，但不建議再用，之後會移除。SemVer 建議廢棄一個功能時做兩件事：更新文件，讓使用者知道；發布一個帶著廢棄標示的次版號。而且在主版號真正移除之前，至少要有一個這樣的次版號，讓團隊先在還能運作的版本上換好，再升級。舊版的對話框就照這個廢棄流程退場：' },
        { type: 'table', head: ['版本', '舊版對話框', '新版對話框', '產品團隊要做什麼'], rows: [
          ['2.3.1', '可以用', '還沒有', '不用做什麼'],
          ['2.4.0（2026-09-01）', '可以用，標示為廢棄', '可以用', '新頁面用新版；舊頁面開始換'],
          ['之後的 2.x', '可以用，標示為廢棄', '可以用', '繼續換，回報還剩幾處'],
          ['3.0.0（最早 2027-03-01 之後）', '移除', '可以用', '升級之前要全部換完'],
        ] },
        { type: 'p', text: '中間的六個月是潮汐自己訂的通知期，SemVer 沒有規定多久。每個產品的忙碌期不同：書店不會想在開學前換對話框，咖啡不會想在週年慶換。廢棄公告要回答五個問題，少一個，團隊就得回頭來問：' },
        { type: 'list', items: [
          '廢棄什麼、為什麼：舊版對話框；它的布林屬性可以同時打開互斥的選項。',
          '換成什麼：`TideDialog`。還沒有替代品，就先不要公告。',
          '怎麼換：遷移指南的連結。',
          '什麼時候移除：最早的日期與版本，例如 2027-03-01 之後的 3.0.0。',
          '卡住了找誰：一個真的有人回覆的地方。',
        ] },
        { type: 'p', text: '公告要放在團隊本來就會看的地方：變更紀錄的「廢棄」、元件文件的最上面（DSY08）、設計工具裡元件的說明，以及寫程式時的提示，例如在程式的註解標上 `@deprecated`，許多編輯器會把它畫上刪除線。只寄一封信，三個月後才加入的人不會知道。' },
        { type: 'p', text: '遷移指南的核心是一張新舊對照表。有固定規則的部分，可以寫一個自動改寫工具（codemod）：它讀懂程式，把舊寫法批次換成新寫法。需要判斷的部分它做不到，例如同時打開「危險」與「警示」的對話框，到底該是哪一種，只有設計師能決定。對照表先標出哪些可以自動改、哪些要人看，團隊才估得出要花多少時間：' },
        { type: 'example', id: 'dsy09-plan' },
      ],
    },
    {
      id: 'dsy09-remove', title: '什麼時候可以移除',
      blocks: [
        { type: 'p', text: '移除太早，會弄壞還沒換的頁面；永遠不移除，兩個版本都要修錯、都要寫文件，新來的人也不知道該用哪一個。潮汐小組把判斷寫成一張決策表，每次發布前替每個廢棄的元件查一次：' },
        { type: 'example', id: 'dsy09-removal' },
        { type: 'p', text: '用徽章元件 `Badge` 走一次：替代品 `Tag` 和遷移指南都有了，兩個產品也沒有頁面在用，下一次發布剛好是主版號，但通知期還有兩個月。查表是 R2：延後。看起來可以順便拿掉，但公告上的日期是承諾：也許有一個還沒上線的頁面、一份畫到一半的設計稿，正照著那個日期安排工作。' },
        { type: 'callout', tone: 'note', title: '這張決策表是教學模型', text: '實務上還有其他合理的做法。產品很多、用量數不清的公開設計系統，常常公告的期限一到就在主版號移除，同時讓舊的主版號再維護一段時間（例如只修安全性問題），還沒換的產品留在舊版就不會壞。潮汐只有兩個產品，用量數得出來，才有條件等到 0。練習的答案以潮汐的政策為準。' },
        { type: 'p', text: '三件事合起來，就是一次有準備的改變：版本號讓人一眼知道要不要停下來看，變更紀錄告訴他改了什麼、該怎麼做，廢棄流程讓他有時間做。下一次改對話框時，書店的工程師會先收到通知，換好、測好，再挑一個不忙的日子升級。誰可以決定廢棄一個元件、怎麼提案，是治理的問題，留給 DSY11（規劃中）。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy09-q1', prompt: '潮汐目前是 2.9.0。下一次發布只有一項變更：卡片新增一個可選的屬性，不寫就和以前一樣。新的版本號是？',
      options: ['3.0.0：9 再加一就要進位', '2.10.0', '2.9.1：只有一項很小的變更', '2.91.0：在 9 的後面多一碼'],
      answer: 1,
      explanation: '可選的屬性是向下相容的新增，次版號加一。三個數字是各自獨立的整數，不是小數，所以 9 的下一個是 10：2.10.0。次版號加到多少都不會自動進位，主版號加一是因為有破壞性變更；修訂號是給錯誤修正用的，和變更的大小無關。',
    },
    {
      id: 'dsy09-q2', prompt: '為什麼潮汐要先寫下「承諾的項目」，才能用語意化版本？',
      options: [
        '因為 SemVer 規定設計系統一定要承諾顏色與尺寸，否則版本號無效',
        '因為承諾的項目寫得越多，主版號就加得越少',
        '因為有了承諾，才分得出哪些變更破壞了它',
        '因為寫成文件之後，產品團隊升級時就不必再測試',
      ],
      answer: 2,
      explanation: 'SemVer 的第一條規則就是宣告公開的 API。破壞性變更是指破壞了承諾的變更，沒有寫下承諾，同一項變更每個人各有各的判斷。SemVer 沒有提到顏色或尺寸，那是每個設計系統自己決定的；承諾寫得越多，能自由改的越少，主版號反而加得越快；產品升級後仍然應該測試。',
    },
    {
      id: 'dsy09-q3', prompt: '有一套元件庫的版本是 0.6.0，卻已經用在正式營運的網站上。依 SemVer，哪一個說法正確？',
      options: [
        '它的介面隨時可能改變，應該考慮發布 1.0.0',
        '0.y.z 的次版號不會有破壞性變更，可以放心自動更新',
        '要先用完 0.9.9 以前的每一個號碼，才可以發布 1.0.0',
        '從 0 開始或從 1 開始只是習慣，對使用者的意義相同',
      ],
      answer: 0,
      explanation: 'SemVer 把 0.y.z 定義為初期開發：任何東西都可能隨時改變，不該當成穩定的介面。已經有人在正式環境依靠它，SemVer 的常見問題建議它應該就是 1.0.0 了，這樣使用者才看得懂之後的版本號。不需要用完 0 開頭的號碼，準備好定下公開的介面就可以發布。',
    },
    {
      id: 'dsy09-q4', prompt: '潮汐發布 2.5.0 之後，才發現不小心拿掉了一個大家都在用的屬性。依 SemVer 常見問題的建議，應該怎麼做？',
      options: [
        '重新上傳修好的 2.5.0，蓋掉原本的內容',
        '立刻把同一份內容改成 3.0.0 再發布一次，承認它是主版號',
        '在變更紀錄補一句說明，請團隊自己改掉',
        '發布 2.6.0 把屬性加回來，並說明 2.5.0 有問題',
      ],
      answer: 3,
      explanation: 'SemVer 的建議是：修好問題，發布一個新的次版號恢復相容，並告訴使用者哪一個版本有問題。已經發布的版本不能改內容，否則兩個團隊都說自己裝的是 2.5.0，裡面卻不一樣。改成 3.0.0 再發一次，已經自動更新到 2.5.0 的產品還是壞的。想移除這個屬性，之後照廢棄流程來。',
    },
    {
      id: 'dsy09-q5', prompt: '下面四條變更紀錄，哪一條對島嶼咖啡的工程師最有用？',
      options: [
        '移除：`Badge`。',
        '`b71e0d4 chore: drop badge (#501)`',
        '移除：`Badge`。請改用 `Tag`，沒換的頁面會出錯。',
        '全面升級視覺體驗，帶來更輕盈、更一致的介面，感謝各團隊的支持！',
      ],
      answer: 2,
      explanation: '有用的紀錄讓人只讀這一條就知道改了什麼、影響誰、要做什麼：`Badge` 不見了，還在用的頁面會出錯，要換成 `Tag`。第一條少了要換成什麼；第二條是提交紀錄，寫給改程式的人看，看不出會不會影響自己；最後一條像廣告，讀完不知道要不要打開程式檢查。',
    },
    {
      id: 'dsy09-q6', prompt: '潮汐 2.4.0 把舊版對話框標示為廢棄。島嶼書店更新到 2.4.0，還沒有改任何頁面，它的 26 個舊對話框會怎樣？',
      options: [
        '照常運作，只是會看到換成新版的提醒',
        '自動變成新版的樣子，因為新版已經取代了舊版，不需要書店動手',
        '全部出現錯誤，換成新版之後才能用',
        '沒有用到紅色警告的照常運作，其他的會壞掉',
      ],
      answer: 0,
      explanation: '廢棄不是移除：舊版照常可以用，只是文件、設計工具與編輯器會提醒之後要移除。這正是 2.4.0 能用次版號的原因：書店什麼都不改就升級，沒有東西會壞。新版 `TideDialog` 是另外加進來的元件，不會自動取代舊版，要不要換、什麼時候換，由書店在通知期內安排。',
    },
    {
      id: 'dsy09-q7', prompt: 'SemVer 建議，在主版號移除一個功能之前，至少要有一個次版號先標示廢棄。這個次版號帶來什麼好處？',
      options: [
        '讓潮汐小組有一個版本可以統計元件被下載了幾次',
        '讓團隊在新舊並存、什麼都沒壞的版本上換好，再升級主版號',
        '讓主版號可以不必寫變更紀錄，因為之前寫過了',
        '讓移除不再是破壞性變更，之後可以放在任何版號',
      ],
      answer: 1,
      explanation: '2.4.0 裡新舊兩個對話框都能用，書店可以一頁一頁換、一頁一頁測，哪一天停下來都不會壞；全部換完再升級 3.0.0，移除就和它無關了。如果跳過這個版本，換頁面和升級得在同一天一起做完。移除仍然是破壞性變更，仍然要放在主版號，也仍然要寫進變更紀錄的「移除」。',
    },
    {
      id: 'dsy09-q8', prompt: '另一家公司的設計系統規定「任何看得見的改變都算次版號」，潮汐則把 token 的色碼微調算成修訂號。哪一個說法最恰當？',
      options: [
        '潮汐違反 SemVer：看得見的改變至少要用次版號，讓產品先檢查畫面',
        '另一家違反 SemVer：顏色不是 API，不可以影響版本號',
        '兩家都錯：SemVer 規定視覺變更一律是主版號',
        '兩種都可以，只要先寫清楚、每次照做',
      ],
      answer: 3,
      explanation: 'SemVer 只談公開的 API，沒有規定顏色或尺寸改了算什麼，所以由每個設計系統自己定義承諾。兩種規定各有取捨：潮汐的做法讓微調可以很快送到產品，另一家讓產品有機會先檢查畫面。真正會出問題的是沒有寫下來，或這次當修訂號、下次當次版號。',
    },
  ],
  cases: {
    scenarios: [changes, nextVersion, drafts, plan, removal],
    exercises: [changesExercise, nextExercise, aliasExercise, draftsExercise, planExercise, removalExercise],
  },
};
