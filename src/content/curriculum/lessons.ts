import type { AlgorithmId } from '@/lib/engine';
import planning from '@/content/world/planning-data.json';
import type { AnyLessonId } from '@/content/world/lesson-id';
import type { WebDesignMode } from '@/lib/webcode/lesson';
import { type AGENT_ACTIVITIES, DATABASE_VISUALIZATIONS, LANGUAGES, LESSON_ACTIVITIES, LLM_ACTIVITIES, OPTIONAL_LANGUAGES, ISLAND_PREFIX, ISLAND_IDS, PYTHON_LANGUAGES, type ApcsRelevance, type Difficulty, type LessonActivity, type LessonCapability, type LessonId, type LessonMeta, type LessonStatus, type VisualizationType } from './schema';
import type { PythonEnvironmentId } from './python-environments';

/*
 * The lessons in recommended order (F01..F20, D01..D20, A01..A20, then the database island's written lessons from DB01).
 * Every lesson has its outline here; only lessons marked complete have content (content/*.ts). See docs/curriculum/PHASE_E_CURRICULUM.md for the reasoning behind the
 * order and the prerequisites.
 */
type Outline = {
  slug: string; title: string; summary: string; objectives: string[]; difficulty: Difficulty; minutes: number;
  prerequisites: LessonId[]; concepts: string[]; apcs: ApcsRelevance[]; visualization: VisualizationType;
  status?: LessonStatus; version?: string; labs?: AlgorithmId[];
  /** 2026-11-02: languages beyond C++, Java and Python that the lesson offers. All 60 lessons offer JavaScript (Node.js). */
  extraLanguages?: (typeof OPTIONAL_LANGUAGES)[number][];
  /** Phase F.1b: what the lesson is taught with (schema LESSON_CAPABILITIES): program-code for F, D and A. */
  capabilities: LessonCapability[];
  /** PY1: see LessonMeta.pythonEnvironment. */
  pythonEnvironment?: PythonEnvironmentId;
  /** Phase F.1b: a database lesson's activity (the blueprint's). */
  activity?: LessonActivity;
  recommended?: AnyLessonId[];
  /** The blueprint's id of an outline built from it: the lesson's place in the list must give the same id. */
  blueprintId?: string;
};
const B = 'Beginner', I = 'Intermediate', A = 'Advanced';

const foundations: Omit<Outline, 'capabilities'>[] = [
  { slug: 'programs-and-algorithms', title: '程式與演算法入門', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 30, prerequisites: [], visualization: 'variable-state', apcs: ['foundation'],
    summary: '用「輸入、處理、輸出」描述問題，認識演算法的特性，並讀懂 C++、Java、Python、JavaScript 程式的基本結構與執行順序。',
    objectives: ['用輸入、處理、輸出描述一個問題的解法', '說出演算法必須具備的特性', '讀懂各語言的程式結構並預測循序執行的結果', '區分語法錯誤、執行期錯誤與邏輯錯誤'],
    concepts: ['演算法', '輸入／處理／輸出', '循序執行', '編譯與直譯', '錯誤類型'] },
  { slug: 'variables-and-types', title: '變數與資料型別', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['F01'], visualization: 'variable-state', apcs: ['concept', 'implementation'],
    summary: '宣告、指定與追蹤變數；依資料選擇整數、浮點數、布林與字串型別，避開整數溢位與浮點誤差。',
    objectives: ['宣告、初始化與重新指定變數，並追蹤變數值的變化', '依資料範圍選擇 int、long long／long 或 double', '辨識整數溢位與浮點數誤差並採取對策', '正確交換兩個變數的值'],
    concepts: ['變數', '指定', '靜態與動態型別', '整數範圍與溢位', '浮點誤差', '交換'] },
  { slug: 'input-and-output', title: '輸入與輸出', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['F02'], visualization: 'variable-state', apcs: ['implementation'],
    summary: '依題目格式讀取整數與字串、依規定格式輸出，理解線上評測如何比對輸出。',
    objectives: ['讀取以空白或換行分隔的整數與字串並轉成正確型別', '依指定格式輸出空白、換行與小數位數', '依測資格式設計讀取方式，避免格式錯誤造成答案錯誤'],
    concepts: ['標準輸入輸出', 'token 與整行讀取', '型別轉換', '格式化輸出', '測資'] },
  { slug: 'operators-and-precedence', title: '運算子與運算順序', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['F03'], visualization: 'variable-state', apcs: ['concept', 'implementation'],
    summary: '算術、比較、邏輯與指定運算子；優先順序與結合性；整數除法與餘數在各語言中的差異。',
    objectives: ['使用算術、比較與指定運算子並預測結果', '依優先順序與結合性計算運算式，必要時加括號', '正確使用整數除法與餘數，掌握負數時各語言的差異', '用除法與餘數完成單位換算'],
    concepts: ['算術運算子', '整數除法與餘數', '優先順序', '結合性', '比較運算子', '複合指定'] },
  { slug: 'conditionals', title: '條件判斷', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 45, prerequisites: ['F04'], visualization: 'conditional-branch', apcs: ['concept', 'implementation'],
    summary: '用 if／else if／else 選擇執行路徑，設計互斥且完整的條件區間，並用邊界值測試。',
    objectives: ['使用 if、else if、else 依條件選擇執行路徑', '設計互斥且完整的條件區間並安排判斷順序', '用邊界值測試條件並找出遺漏或重疊', '處理不合法的輸入'],
    concepts: ['if／else', '條件區間', '判斷順序', '邊界值測試', '輸入檢查'] },
  { slug: 'logical-operators', title: '多重條件與邏輯運算', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['F05'], visualization: 'conditional-branch', apcs: ['concept', 'implementation'],
    summary: '用 and／or／not 組合條件，理解短路求值與德摩根定律，改寫巢狀 if。',
    objectives: ['用邏輯運算子組合多個條件', '利用短路求值避免除以零或越界', '用德摩根定律改寫否定條件', '把巢狀 if 改寫成等價的組合條件'],
    concepts: ['&&／and', '||／or', '!／not', '短路求值', '德摩根定律', '巢狀條件'] },
  { slug: 'for-loops', title: 'For 迴圈', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['F05'], visualization: 'loop-execution', apcs: ['concept', 'implementation'],
    summary: '以計數迴圈重複執行；掌握起點、終點與步長，計算累加、計數與最大值。',
    objectives: ['寫出指定次數與範圍的 for 迴圈', '預測迴圈變數每一輪的值與迴圈次數', '在迴圈中累加、計數與找最大最小值', '避免差一錯誤（off-by-one）'],
    concepts: ['for 迴圈', 'range', '累加器', '計數器', 'off-by-one'] },
  { slug: 'while-loops', title: 'While 迴圈', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['F07'], visualization: 'loop-execution', apcs: ['concept', 'implementation'],
    summary: '依條件重複：讀到結束為止、逐位數處理、break 與 continue，以及避免無窮迴圈。',
    objectives: ['依條件決定何時停止迴圈', '讀取「直到特定值或檔尾」的輸入', '正確使用 break 與 continue', '找出並修正無窮迴圈'],
    concepts: ['while', 'do-while', '哨兵值', 'EOF 讀取', 'break／continue', '逐位數處理'] },
  { slug: 'nested-loops', title: '巢狀迴圈', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 45, prerequisites: ['F08'], visualization: 'loop-execution', apcs: ['concept', 'implementation'],
    summary: '迴圈中的迴圈：印出圖形、枚舉所有組合，並估計總執行次數。',
    objectives: ['追蹤內外層迴圈變數的變化', '用巢狀迴圈輸出圖形與表格', '枚舉所有配對與組合', '計算巢狀迴圈的總執行次數'],
    concepts: ['巢狀迴圈', '枚舉', '圖形輸出', '執行次數'] },
  { slug: 'string-basics', title: '字串基礎', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['F07'], visualization: 'array-index', apcs: ['concept', 'implementation'],
    summary: '字串是字元序列：長度、索引、走訪、比較與字元碼的運用。',
    objectives: ['取得字串長度並以索引存取字元', '走訪字串並統計特定字元', '比較字串與判斷字元種類', '理解 C++／Java 與 Python 字串可變性的差異'],
    concepts: ['字元與字串', '索引', '長度', '字元碼', '字串比較', '不可變字串'] },
  { slug: 'one-dimensional-arrays', title: '一維陣列', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 45, prerequisites: ['F07'], visualization: 'array-index', apcs: ['concept', 'implementation'], labs: ['array'],
    summary: '用一個名稱存放多筆資料：宣告、索引、走訪、統計與越界錯誤。',
    objectives: ['宣告陣列並用從 0 開始的索引存取', '用迴圈讀入、走訪與統計陣列', '辨識並避免索引越界', '選擇固定陣列或 vector／list／ArrayList'],
    concepts: ['陣列', '索引', '走訪', '越界', 'vector／list／ArrayList'] },
  { slug: 'two-dimensional-arrays', title: '二維陣列', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['F09', 'F11'], visualization: 'array-index', apcs: ['concept', 'implementation'],
    summary: '以列與行表示表格與地圖：走訪、列行統計與上下左右鄰居。',
    objectives: ['宣告並讀入 R × C 的二維陣列', '以列優先與行優先走訪', '計算每列、每行的總和', '用方向陣列安全地檢查上下左右鄰居'],
    concepts: ['二維陣列', '列與行', '方向陣列', '邊界檢查', '矩陣走訪'] },
  { slug: 'functions', title: '函式基礎', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['F07'], visualization: 'function-call', apcs: ['concept', 'implementation'],
    summary: '把重複的步驟命名成函式：定義、呼叫與把大問題拆成小問題。',
    objectives: ['定義並呼叫函式', '追蹤函式呼叫時的執行流程', '把重複程式碼抽成函式', '用函式把問題分解成步驟'],
    concepts: ['函式定義', '呼叫', '執行流程', '模組化', '問題分解'] },
  { slug: 'parameters-and-return', title: '參數與回傳值', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 45, prerequisites: ['F13'], visualization: 'function-call', apcs: ['concept', 'implementation'],
    summary: '函式的輸入與輸出：傳值、傳參考、回傳值，以及陣列傳入函式時的行為。',
    objectives: ['設計有參數與回傳值的函式', '區分傳值與傳參考（C++ 的 &）', '說明 Python 與 Java 傳入物件時的行為', '用回傳值取代全域變數'],
    concepts: ['參數', '引數', '回傳值', '傳值', '傳參考', '物件參考'] },
  { slug: 'variable-scope', title: '變數作用域', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 35, prerequisites: ['F14'], visualization: 'function-call', apcs: ['concept'],
    summary: '變數在哪裡看得見：區域、全域、區塊作用域與名稱遮蔽。',
    objectives: ['判斷變數在程式各處是否可見', '辨識名稱遮蔽造成的錯誤', '說明 Python 的 global 與 C++／Java 區塊作用域的差異', '減少全域變數的使用'],
    concepts: ['作用域', '區域變數', '全域變數', '區塊', '名稱遮蔽', '生命週期'] },
  { slug: 'string-and-array-operations', title: '字串與陣列操作', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['F10', 'F11', 'F14'], visualization: 'array-index', apcs: ['implementation'],
    summary: '常用操作與函式庫：反轉、搜尋、切割、計數、排序呼叫與字串轉數字。',
    objectives: ['實作反轉、搜尋與計數', '使用標準函式庫的排序與搜尋', '切割字串並轉換成數字', '比較手寫與函式庫做法的成本'],
    concepts: ['反轉', '搜尋', '切割', '轉換', '函式庫排序', '計數陣列'] },
  { slug: 'debugging-basics', title: '基本除錯技巧', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 40, prerequisites: ['F09', 'F14'], visualization: 'variable-state', apcs: ['implementation'],
    summary: '有系統地找出錯誤：讀錯誤訊息、追蹤輸出、縮小範圍、自製邊界測資。',
    objectives: ['讀懂編譯與執行期錯誤訊息', '用追蹤輸出與手動追蹤找出錯誤位置', '設計能抓出錯誤的邊界測資', '分辨 WA、TLE、RE 等評測結果的可能原因'],
    concepts: ['錯誤訊息', '追蹤輸出', '二分定位', '邊界測資', '評測結果'] },
  { slug: 'recursion-basics', title: '遞迴入門', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['F14'], visualization: 'recursion-trace', apcs: ['concept', 'implementation'],
    summary: '函式呼叫自己：終止條件、遞迴關係、呼叫堆疊，以及何時改用迴圈。',
    objectives: ['寫出具有正確終止條件的遞迴函式', '追蹤遞迴呼叫與回傳的順序', '把遞迴關係轉成程式', '說明遞迴深度與呼叫堆疊的限制'],
    concepts: ['遞迴', '終止條件', '遞迴關係', '呼叫堆疊', '遞迴深度'] },
  { slug: 'complexity-basics', title: '時間與空間複雜度入門', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 45, prerequisites: ['F09', 'F11'], visualization: 'complexity', apcs: ['concept'],
    summary: '估計程式要跑多久、用多少記憶體：Big-O、常見等級與依資料範圍選擇做法。',
    objectives: ['數出迴圈的執行次數並寫成 Big-O', '比較 O(1)、O(log n)、O(n)、O(n²) 的成長', '依輸入範圍判斷做法是否可能超時', '估計陣列需要的記憶體'],
    concepts: ['時間複雜度', '空間複雜度', 'Big-O', '成長率', '資料範圍'] },
  { slug: 'foundations-challenge', title: '基礎程式島綜合挑戰', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 90, prerequisites: ['F12', 'F16', 'F17', 'F18', 'F19'], visualization: 'challenge-stages', apcs: ['implementation'],
    summary: '綜合輸入輸出、條件、迴圈、陣列、字串與函式的多題挑戰，練習讀題、拆解與自我測試。',
    objectives: ['讀懂完整題目並拆成可實作的步驟', '綜合使用陣列、字串、迴圈與函式', '自行設計正常與邊界測資驗證程式', '評估解法的時間複雜度'],
    concepts: ['綜合應用', '問題拆解', '自我測試', '複雜度評估'] },
];

const structures: Omit<Outline, 'capabilities'>[] = [
  { slug: 'data-structures-overview', title: '資料結構概論', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 35, prerequisites: ['F11', 'F13', 'F19'], visualization: 'ds-comparison', apcs: ['concept'],
    summary: '資料結構是「資料的擺放方式加上允許的操作」：抽象資料型別與操作成本。',
    objectives: ['說明抽象資料型別與實作的差別', '比較不同結構在存取、插入、刪除上的成本', '依操作需求選擇候選結構'],
    concepts: ['抽象資料型別', '操作成本', '記憶體配置', '連續與非連續儲存'] },
  { slug: 'arrays-and-dynamic-arrays', title: 'Array 與 Dynamic Array', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 45, prerequisites: ['D01'], visualization: 'array-index', apcs: ['concept', 'implementation'], labs: ['array'],
    summary: '固定陣列與可變長度陣列：擴容策略、攤銷 O(1) 的尾端加入、中間插入的成本。',
    objectives: ['說明動態陣列擴容的過程', '解釋尾端加入的攤銷 O(1)', '估算中間插入與刪除的成本', '使用 vector、list、ArrayList 的常用操作'],
    concepts: ['動態陣列', '容量與長度', '擴容', '攤銷分析', '插入刪除成本'] },
  { slug: 'string-processing', title: 'String Processing', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['D02', 'F16'], visualization: 'array-index', apcs: ['implementation'],
    summary: '字串處理的常見題型：字元計數、回文、子字串、大量串接的效能。',
    objectives: ['用計數陣列統計字元', '判斷回文與比較子字串', '避免在迴圈中反覆串接字串造成 O(n²)', '解析有固定格式的字串'],
    concepts: ['字元計數', '回文', '子字串', 'StringBuilder／join', '字串解析'] },
  { slug: 'linked-lists', title: 'Linked List', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['D02'], visualization: 'linked-list', apcs: ['concept'],
    summary: '以節點與指標串起資料：插入、刪除、走訪與陣列的取捨。',
    objectives: ['描述節點與指標（參考）的結構', '實作在頭端插入與刪除', '走訪並搜尋鏈結串列', '比較鏈結串列與陣列的操作成本'],
    concepts: ['節點', '指標與參考', '單向鏈結串列', '插入刪除', '走訪'] },
  { slug: 'stacks', title: 'Stack', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['D02'], visualization: 'stack-queue', apcs: ['concept', 'implementation'], labs: ['stack'],
    summary: '後進先出：push、pop、top，以及括號配對與復原功能。',
    objectives: ['說明 LIFO 並執行 push／pop／top', '安全處理空堆疊', '用堆疊檢查括號配對', '選用各語言的堆疊實作'],
    concepts: ['LIFO', 'push／pop', '空堆疊', '括號配對', '函式呼叫堆疊'] },
  { slug: 'queues', title: 'Queue', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['D02'], visualization: 'stack-queue', apcs: ['concept', 'implementation'], labs: ['queue'],
    summary: '先進先出：enqueue、dequeue，環狀佇列與排隊模擬。',
    objectives: ['說明 FIFO 並執行 enqueue／dequeue', '解釋為何不用陣列頭端刪除', '理解環狀佇列的索引運算', '用佇列模擬排隊'],
    concepts: ['FIFO', 'enqueue／dequeue', '環狀佇列', 'deque／ArrayDeque', '排隊模擬'] },
  { slug: 'deques', title: 'Deque', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 40, prerequisites: ['D05', 'D06'], visualization: 'stack-queue', apcs: ['implementation'],
    summary: '兩端都能進出的雙端佇列，以及單調佇列的入門。',
    objectives: ['使用雙端佇列的兩端操作', '用 deque 同時當作堆疊與佇列', '理解單調佇列維護區間最大值的想法'],
    concepts: ['雙端佇列', '兩端操作', '單調佇列'] },
  { slug: 'sets', title: 'Set', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 35, prerequisites: ['D01'], visualization: 'hash-table', apcs: ['implementation'],
    summary: '不重複元素的集合：去重、成員查詢、有序與雜湊集合。',
    objectives: ['用集合去除重複與查詢是否存在', '比較有序集合與雜湊集合的特性', '使用 set／unordered_set、set、HashSet／TreeSet'],
    concepts: ['集合', '去重', '成員查詢', '有序集合', '雜湊集合'] },
  { slug: 'maps', title: 'Map / Dictionary', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 40, prerequisites: ['D08'], visualization: 'hash-table', apcs: ['implementation'],
    summary: '以鍵查值的對照表：統計次數、依鍵分組，以及安全處理不存在的鍵。',
    objectives: ['用鍵值對儲存與查詢資料', '用 map 統計次數', '安全處理不存在的鍵', '依鍵排序輸出'],
    concepts: ['鍵與值', '計數', '分組', '不存在的鍵', '有序 map'] },
  { slug: 'hash-tables', title: 'Hash Table', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['D09'], visualization: 'hash-table', apcs: ['concept'],
    summary: '雜湊函數、碰撞處理與平均 O(1) 的條件。',
    objectives: ['說明雜湊函數把鍵對應到位置的方式', '比較鏈結法與開放定址法', '解釋平均 O(1) 與最差情況', '理解負載因子與重新雜湊'],
    concepts: ['雜湊函數', '碰撞', '鏈結法', '開放定址', '負載因子'] },
  { slug: 'tree-basics', title: 'Tree 基礎', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 40, prerequisites: ['D01', 'F18'], visualization: 'tree-traversal', apcs: ['concept'],
    summary: '階層資料的樹：根、子節點、葉、深度與高度，以及用陣列存父節點。',
    objectives: ['辨認樹的根、葉、父子、深度與高度', '用父節點陣列或子節點清單表示樹', '用遞迴計算樹的高度與節點數'],
    concepts: ['樹', '根與葉', '深度與高度', '父節點陣列', '子節點清單'] },
  { slug: 'binary-trees', title: 'Binary Tree', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 45, prerequisites: ['D11'], visualization: 'tree-traversal', apcs: ['concept'],
    summary: '每個節點最多兩個孩子：節點結構、陣列表示法與完全二元樹。',
    objectives: ['以節點與左右指標表示二元樹', '用陣列索引表示完全二元樹', '區分滿二元樹與完全二元樹', '計算高度與節點數的關係'],
    concepts: ['二元樹', '左右子樹', '陣列表示法', '完全二元樹'] },
  { slug: 'tree-traversal', title: 'Tree Traversal', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['D12', 'D05', 'D06'], visualization: 'tree-traversal', apcs: ['concept', 'implementation'],
    summary: '前序、中序、後序與層序走訪，遞迴與迭代兩種寫法。',
    objectives: ['寫出前序、中序、後序走訪', '用佇列完成層序走訪', '由走訪結果推回樹的結構', '比較遞迴與堆疊迭代的寫法'],
    concepts: ['前序', '中序', '後序', '層序', '遞迴走訪', '迭代走訪'] },
  { slug: 'binary-search-trees', title: 'Binary Search Tree', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['D13'], visualization: 'tree-traversal', apcs: ['concept'],
    summary: '左小右大的搜尋樹：搜尋、插入、刪除與退化成鏈的風險。',
    objectives: ['說明 BST 的性質', '實作搜尋與插入', '說明刪除的三種情況', '解釋平衡與退化對效能的影響'],
    concepts: ['BST 性質', '搜尋', '插入', '刪除', '平衡', '有序走訪'] },
  { slug: 'heaps-and-priority-queues', title: 'Heap / Priority Queue', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['D12'], visualization: 'heap', apcs: ['concept', 'implementation'],
    summary: '隨時取出最大或最小值：堆積的上浮下沉與優先佇列的使用。',
    objectives: ['說明最大堆積與最小堆積的性質', '追蹤插入的上浮與刪除的下沉', '使用 priority_queue、heapq、PriorityQueue', '用優先佇列找前 k 大'],
    concepts: ['堆積', '上浮', '下沉', '優先佇列', 'top-k'] },
  { slug: 'graph-basics', title: 'Graph 基礎', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 40, prerequisites: ['D01'], visualization: 'graph-traversal', apcs: ['concept'],
    summary: '節點與邊：有向、無向、權重、度數、路徑與連通。',
    objectives: ['用節點與邊描述關係', '區分有向、無向與加權圖', '計算度數並判斷路徑與連通', '把生活問題轉成圖'],
    concepts: ['節點與邊', '有向與無向', '權重', '度數', '路徑', '連通'] },
  { slug: 'graph-representations', title: 'Adjacency List / Matrix', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 45, prerequisites: ['D16'], visualization: 'graph-traversal', apcs: ['concept', 'implementation'],
    summary: '把圖存進程式：鄰接矩陣與鄰接串列的建立與取捨。',
    objectives: ['由邊的輸入建立鄰接矩陣與鄰接串列', '比較兩者的空間與查詢成本', '依節點與邊數選擇表示法'],
    concepts: ['鄰接矩陣', '鄰接串列', '邊串列', '稀疏與稠密'] },
  { slug: 'disjoint-set-union', title: 'Disjoint Set Union', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 50, prerequisites: ['D16'], visualization: 'disjoint-set', apcs: ['implementation'],
    summary: '合併與查詢群組：find、union、路徑壓縮與按大小合併。',
    objectives: ['實作 find 與 union', '用路徑壓縮與按大小合併加速', '用並查集判斷連通與偵測環'],
    concepts: ['並查集', 'find', 'union', '路徑壓縮', '按大小合併'] },
  { slug: 'choosing-data-structures', title: '資料結構選型與複雜度', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 45, prerequisites: ['D07', 'D10', 'D14', 'D15', 'D17'], visualization: 'ds-comparison', apcs: ['concept', 'implementation'],
    summary: '依操作與資料範圍挑選結構：常見題型對應的結構與複雜度比較表。',
    objectives: ['列出題目需要的操作並估計次數', '比較候選結構的複雜度', '依限制選出可行的結構組合'],
    concepts: ['操作分析', '複雜度比較', '選型', '取捨'] },
  { slug: 'structures-challenge', title: '資料結構島綜合挑戰', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 90, prerequisites: ['D18', 'D19'], visualization: 'challenge-stages', apcs: ['implementation'],
    summary: '需要選擇並組合資料結構的多題挑戰。',
    objectives: ['從題目需求推導合適的資料結構', '組合兩種以上結構解題', '驗證解法的正確性與複雜度'],
    concepts: ['綜合應用', '結構組合', '複雜度驗證'] },
];

const algorithms: Omit<Outline, 'capabilities'>[] = [
  { slug: 'algorithm-analysis', title: '演算法分析', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 45, prerequisites: ['F19'], visualization: 'complexity', apcs: ['concept'],
    summary: '比較演算法的方法：最佳、最差、平均情況，以及依資料範圍反推可行的複雜度。',
    objectives: ['分析最佳、最差與平均情況', '由程式結構推導 Big-O', '依資料範圍判斷可接受的複雜度', '用實測驗證分析'],
    concepts: ['最佳／最差／平均', 'Big-O', '資料範圍', '實測'] },
  { slug: 'simulation', title: 'Simulation', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['A01', 'F12'], visualization: 'array-index', apcs: ['implementation'],
    summary: '依題目規則一步步模擬：狀態設計、更新順序與邊界處理（APCS 實作題常見）。',
    objectives: ['把題目規則轉成狀態與更新步驟', '在二維格子上安全地移動與檢查邊界', '區分同步更新與即時更新', '設計測資驗證每條規則'],
    concepts: ['狀態', '規則', '更新順序', '二維格子', '邊界'] },
  { slug: 'linear-search', title: 'Linear Search', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 30, prerequisites: ['A01'], visualization: 'array-index', apcs: ['concept', 'implementation'],
    summary: '逐一檢查的搜尋：找第一個、最後一個、全部，以及何時已經足夠。',
    objectives: ['實作線性搜尋並處理找不到的情況', '找出第一個、最後一個與所有符合的位置', '分析線性搜尋的複雜度'],
    concepts: ['線性搜尋', '找不到', '第一個與最後一個', 'O(n)'] },
  { slug: 'binary-search', title: 'Binary Search', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['A03'], visualization: 'array-index', apcs: ['concept', 'implementation'], labs: ['binary-search'],
    summary: '在有序資料中每次排除一半：邊界、lower bound，以及對答案二分搜。',
    objectives: ['寫出不會無窮迴圈的二分搜尋', '找出第一個大於等於目標的位置', '使用 lower_bound、bisect、Arrays.binarySearch', '辨認可以對答案二分搜的單調性'],
    concepts: ['有序前提', '左右邊界', 'lower bound', '單調性', '對答案二分搜'] },
  { slug: 'basic-sorting', title: 'Bubble / Selection / Insertion Sort', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: B, minutes: 50, prerequisites: ['A01'], visualization: 'sorting-steps', apcs: ['concept'], labs: ['bubble-sort'],
    summary: '三種 O(n²) 排序的步驟、比較次數與穩定性。',
    objectives: ['追蹤三種基本排序的每一輪', '比較它們的比較與交換次數', '說明排序的穩定性', '說明為何實作題多用函式庫排序'],
    concepts: ['氣泡排序', '選擇排序', '插入排序', '穩定性', 'O(n²)'] },
  { slug: 'merge-sort', title: 'Merge Sort', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['A05', 'F18'], visualization: 'sorting-steps', apcs: ['concept'],
    summary: '分割、遞迴排序、合併：O(n log n) 的由來與逆序數計算。',
    objectives: ['實作兩個有序陣列的合併', '追蹤合併排序的遞迴過程', '說明 O(n log n) 的由來', '在合併時計算逆序數'],
    concepts: ['分治', '合併', 'O(n log n)', '穩定排序', '逆序數'] },
  { slug: 'quick-sort', title: 'Quick Sort', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['A06'], visualization: 'sorting-steps', apcs: ['concept'],
    summary: '以基準值分割：平均 O(n log n)、最差 O(n²) 與隨機化。',
    objectives: ['實作分割（partition）', '分析平均與最差情況', '說明隨機選基準的作用', '比較快速排序與合併排序'],
    concepts: ['基準值', '分割', '平均與最差', '隨機化', '原地排序'] },
  { slug: 'two-pointers', title: 'Two Pointers', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 45, prerequisites: ['A05'], visualization: 'array-index', apcs: ['implementation'],
    summary: '兩個索引同時移動：有序陣列配對、合併與去重，把 O(n²) 降為 O(n)。',
    objectives: ['用左右指標找和為目標的配對', '用快慢指標原地去重', '說明指標只前進為何能保證正確', '比較暴力與雙指標的複雜度'],
    concepts: ['左右指標', '快慢指標', '有序前提', 'O(n)'] },
  { slug: 'sliding-window', title: 'Sliding Window', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 45, prerequisites: ['A08'], visualization: 'array-index', apcs: ['implementation'],
    summary: '固定與可變長度視窗：連續區間的和、最長與最短區間。',
    objectives: ['計算固定長度視窗的最大和', '用可變視窗找滿足條件的最短或最長區間', '維護視窗內的計數'],
    concepts: ['固定視窗', '可變視窗', '區間', '視窗計數'] },
  { slug: 'prefix-sums', title: 'Prefix Sum', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 45, prerequisites: ['A01'], visualization: 'array-index', apcs: ['implementation'],
    summary: '先累加再查詢：一維與二維前綴和、差分陣列。',
    objectives: ['建立前綴和並在 O(1) 回答區間和', '建立二維前綴和回答子矩形和', '用差分陣列處理大量區間加值', '注意前綴和的整數範圍'],
    concepts: ['前綴和', '區間和', '二維前綴和', '差分陣列'] },
  { slug: 'recursion-and-divide-and-conquer', title: 'Recursion 與分治', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['F18', 'A06'], visualization: 'recursion-tree', apcs: ['concept', 'implementation'],
    summary: '把問題拆成相同形式的子問題：遞迴設計、分治，以及重複計算的問題。',
    objectives: ['把問題寫成遞迴關係', '設計分治演算法', '用遞迴樹估計複雜度', '辨認重複子問題並加上記憶化'],
    concepts: ['遞迴設計', '分治', '遞迴樹', '記憶化'] },
  { slug: 'backtracking', title: 'Backtracking', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 55, prerequisites: ['A11'], visualization: 'recursion-tree', apcs: ['implementation'],
    summary: '試探、遞迴、撤銷：排列、組合、子集與剪枝。',
    objectives: ['用回溯列舉排列、組合與子集', '正確地在遞迴後撤銷狀態', '加入剪枝減少搜尋', '估計搜尋空間大小'],
    concepts: ['回溯', '狀態撤銷', '排列', '組合', '子集', '剪枝'] },
  { slug: 'greedy', title: 'Greedy', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['A05'], visualization: 'greedy-choice', apcs: ['implementation'],
    summary: '每一步做當下最好的選擇：活動選擇、找零，以及反例檢查。',
    objectives: ['辨認可以貪心的題型', '用排序搭配貪心解題', '用反例檢查貪心策略', '說明交換論證的想法'],
    concepts: ['貪心選擇', '排序', '反例', '交換論證'] },
  { slug: 'breadth-first-search', title: 'BFS', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['D06', 'D17'], visualization: 'graph-traversal', apcs: ['implementation'], labs: ['bfs'],
    summary: '以佇列一層一層擴展：走訪、無權最短路徑與格子地圖。',
    objectives: ['用佇列實作 BFS 並避免重複拜訪', '求無權圖的最短距離', '在二維格子上做 BFS', '記錄路徑並還原'],
    concepts: ['BFS', '佇列', '拜訪標記', '無權最短路徑', '格子 BFS'] },
  { slug: 'depth-first-search', title: 'DFS', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: I, minutes: 50, prerequisites: ['D05', 'D17', 'F18'], visualization: 'graph-traversal', apcs: ['implementation'],
    summary: '一路走到底再回頭：遞迴與堆疊 DFS、連通塊計數。',
    objectives: ['用遞迴與堆疊實作 DFS', '計算連通塊的數量與大小', '在格子地圖上做 flood fill', '注意遞迴深度限制'],
    concepts: ['DFS', '遞迴', '堆疊', '連通塊', 'flood fill'] },
  { slug: 'shortest-paths', title: 'Graph Shortest Path', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 55, prerequisites: ['A14', 'D15'], visualization: 'graph-traversal', apcs: ['implementation'],
    summary: '加權圖的最短路徑：Dijkstra 與優先佇列，以及負權的限制。',
    objectives: ['說明鬆弛（relax）的意義', '用優先佇列實作 Dijkstra', '說明 Dijkstra 不適用負權邊的原因', '依題目選擇 BFS 或 Dijkstra'],
    concepts: ['加權圖', '鬆弛', 'Dijkstra', '優先佇列', '負權'] },
  { slug: 'dynamic-programming-intro', title: 'Dynamic Programming 入門', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 55, prerequisites: ['A11'], visualization: 'dp-table', apcs: ['concept', 'implementation'],
    summary: '定義狀態、轉移與初始值：爬樓梯、最小成本路徑與表格填寫順序。',
    objectives: ['定義 DP 的狀態與轉移式', '設定初始值與填表順序', '比較記憶化遞迴與迭代 DP', '分析 DP 的時間與空間'],
    concepts: ['狀態', '轉移', '初始值', '填表順序', '記憶化'] },
  { slug: 'knapsack', title: 'Knapsack 基礎', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 55, prerequisites: ['A17'], visualization: 'dp-table', apcs: ['implementation'],
    summary: '0/1 背包與無限背包：狀態設計、一維優化與迴圈方向。',
    objectives: ['寫出 0/1 背包的狀態與轉移', '用一維陣列優化空間並說明迴圈方向', '區分 0/1 與無限背包', '辨認背包變形題'],
    concepts: ['0/1 背包', '無限背包', '一維優化', '迴圈方向'] },
  { slug: 'apcs-strategies', title: 'APCS 題型分析與解題策略', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 60, prerequisites: ['A02', 'A04', 'A10', 'A13', 'A15', 'A17'], visualization: 'challenge-stages', apcs: ['concept', 'implementation'],
    summary: '觀念題的程式追蹤技巧、實作題的讀題與拆解、依資料範圍選擇演算法、時間分配。',
    objectives: ['用表格追蹤程式片段的執行', '依資料範圍判斷需要的複雜度', '把實作題拆成可驗證的步驟', '規劃考試的時間分配與檢查方式'],
    concepts: ['程式追蹤', '題型辨識', '資料範圍', '解題流程', '時間分配'] },
  { slug: 'algorithms-challenge', title: '演算法島綜合試煉', status: 'complete', version: '1.1.0', extraLanguages: ['JavaScript'], difficulty: A, minutes: 120, prerequisites: ['A09', 'A12', 'A16', 'A18', 'A19'], visualization: 'challenge-stages', apcs: ['implementation'],
    summary: '綜合搜尋、排序、圖論與動態規劃的多題試煉。',
    objectives: ['辨認題目適用的演算法', '組合多種技巧完成完整解題', '用自製測資與複雜度分析檢查解法'],
    concepts: ['綜合應用', '演算法選擇', '測試與分析'] },
];

/**
 * Phase F.1a/F.1b: the database island's written lessons. Slug, title, objectives, concepts, difficulty and both kinds of
 * prerequisites are the blueprint's (docs/planning/data via planning-data.json), so they cannot drift from it; only
 * what the blueprint has no field for is written here. Its other lessons stay planned in src/content/world.
 */
function fromBlueprint(lessonId: string, summary: string, minutes: number, capabilities: LessonCapability[]): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b) throw new Error(`${lessonId} is not in the blueprint`);
  // Phase F.1b: the activity is the blueprint's too (SQL playground, ER builder, normalization steps).
  if (!(LESSON_ACTIVITIES as readonly string[]).includes(b.activity)) throw new Error(`${lessonId}: activity ${b.activity} is not implemented`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'],
    // F.1d: the blueprint's shared-visualization activities (ds-comparison, challenge-stages) are the lesson's visualization.
    visualization: (DATABASE_VISUALIZATIONS as readonly string[]).includes(b.activity) ? b.activity as VisualizationType : 'none',
    status: 'complete', version: '1.0.0', activity: b.activity as LessonActivity, capabilities, blueprintId: lessonId };
}
const databases: Outline[] = [
  fromBlueprint('DB01', '為什麼應用程式需要資料庫管理系統（DBMS）：綱要與實例、資料獨立性、DBMS 的各種功能，並在 SQL 練習場執行第一個查詢。', 40, ['sql']),
  fromBlueprint('DB02', '用關聯、屬性與元組描述一張表，辨識超鍵、候選鍵、主鍵與外鍵，以選擇、投影、合併推算結果，並理解實體與參考完整性。', 50, ['sql']),
  fromBlueprint('DB03', '用 SELECT、FROM、WHERE 取出需要的欄位與資料列，組合各種條件，排序、限制筆數、去除重複，並正確處理 NULL。', 50, ['sql']),
  fromBlueprint('DB04', '用 COUNT、SUM、AVG、MIN、MAX 計算統計值，以 GROUP BY 分組、HAVING 篩選分組，並看懂 NULL 對彙總結果的影響。', 50, ['sql']),
  fromBlueprint('DB05', '依外鍵把多張表合併成一張結果：INNER JOIN、LEFT／RIGHT／FULL OUTER JOIN、自我合併與表別名，並找出遺漏條件造成的笛卡兒積。', 60, ['sql']),
  // Phase F.1b
  fromBlueprint('DB06', '把查詢拆成小步：純量、IN 與 EXISTS 子查詢（相關與非相關）、WITH 與遞迴 CTE，以及用 ROW_NUMBER、RANK 與 OVER (PARTITION BY) 算排名與累計值。', 70, ['sql']),
  fromBlueprint('DB07', '用 CREATE TABLE 定義型別、主鍵與外鍵，以 NOT NULL、UNIQUE、CHECK、DEFAULT 擋下不合法的資料，用 INSERT、UPDATE、DELETE 修改資料並預測影響列數，再設定外鍵動作並以 ALTER TABLE 調整綱要。', 60, ['sql']),
  fromBlueprint('DB08', '從情境描述找出實體、屬性與關係，標出一對一、一對多、多對多的基數與參與限制，辨識弱實體、多值屬性與關係上的屬性，並以 crow\'s foot 畫出 ER 圖、對照 Chen 表示法。', 60, ['er-diagram']),
  fromBlueprint('DB09', '把 ER 圖轉成可執行的綱要：實體變成資料表，一對多放外鍵、多對多建中介表，處理弱實體的複合主鍵、多值屬性與一對一的 UNIQUE 外鍵，並用約束檢查與 JOIN 查詢驗證設計。', 60, ['sql', 'er-diagram']),
  fromBlueprint('DB10', '從插入、更新、刪除異常看出一張表為什麼要拆：依業務規則寫出函數相依、用閉包判斷候選鍵，逐步分解到 1NF、2NF、3NF 與 BCNF，以 SQL 驗證無損分解，並權衡何時刻意反正規化。', 70, ['sql', 'normalization']),
  // Phase F.1c
  fromBlueprint('DB11', '用 EXPLAIN QUERY PLAN 看索引如何把全表掃描變成樹狀搜尋：從 BST 延伸到 B+ 樹的分支、分裂、葉節點鏈結與範圍查詢，比較雜湊索引，依查詢條件設計單欄、複合與覆蓋索引，並權衡寫入成本。', 70, ['sql', 'query-plan']),
  fromBlueprint('DB12', '用 EXPLAIN QUERY PLAN 讀懂全表掃描、索引搜尋、覆蓋索引與額外排序，比較巢狀迴圈、雜湊與合併三種 JOIN 的成本，找出讓索引失效的寫法並改寫，再用 ANALYZE 的統計資訊與前後實測驗證調校效果。', 70, ['sql', 'query-plan']),
  fromBlueprint('DB13', '用 CREATE VIEW 封裝常用查詢並隱藏敏感欄位，比較檢視表、快照與具體化檢視表，看懂其他 DBMS 帶參數的預存程序與 SQLite 的替代做法，以觸發器自動寫入稽核紀錄、擋下違規的修改，並權衡商業邏輯放在資料庫或應用程式。', 60, ['sql']),
  fromBlueprint('DB14', '用 BEGIN、COMMIT、ROLLBACK 把轉帳的多個步驟包成一筆交易，以轉帳說明 ACID 與自動提交，分辨交易中途出錯時 SQLite 與 PostgreSQL 的不同，用 write-ahead log 推算當機後的資料，並以 SAVEPOINT 部分回滾。', 60, ['sql', 'transaction-timeline']),
  fromBlueprint('DB15', '在交錯的時間軸上重現髒讀、不可重複讀、幻讀與遺失更新，比較四種隔離等級擋得住哪些異常，看懂共享／排他鎖、兩階段鎖、死結偵測與 MVCC 快照如何運作，並用 SELECT … FOR UPDATE、原子更新或樂觀鎖修正並發更新錯誤。', 70, ['sql', 'transaction-timeline']),
  // Phase F.1d
  fromBlueprint('DB16', '用 Python、JavaScript、Java 的驅動程式連線並執行參數化查詢，在程式裡提交、回滾交易並釋放連線，以 ORM 對映類別與資料表並讀懂它送出的 SQL，把 N+1 查詢改成 JOIN 或批次 IN，並認識連線池與資料庫遷移。', 70, ['sql', 'driver-code', 'protocol-sequence']),
  fromBlueprint('DB17', '從被繞過的登入查詢看懂 SQL injection：引號、註解、OR 與 UNION 如何改寫查詢、為什麼手工跳脫不可靠，用參數化查詢與 ORM 的安全 API 修正程式，以 GRANT／REVOKE 與角色落實最小權限，並用加鹽的慢速雜湊保存密碼、加密敏感欄位、以觸發器留下稽核紀錄。', 60, ['sql', 'driver-code']),
  fromBlueprint('DB18', '比較鍵值、文件、寬欄與圖形四種 NoSQL 資料模型，用 SQLite 的 JSON 函式與遞迴 CTE 模擬查詢內嵌欄位、展開陣列與走訪追蹤關係，依存取模式決定內嵌或參照，說明 CAP 取捨與最終一致性，並為情境選擇關聯式或某類 NoSQL。', 60, ['sql', 'visualization']),
  fromBlueprint('DB19', '用 RPO 與 RTO 比較完整、增量備份與日誌封存的時間點復原，看懂主從複寫的延遲如何造成讀不到剛寫入的資料、非同步切換如何遺失寫入，再以 SQL 計算分割與分片的資料分布、找出分片鍵造成的熱點，為成長中的服務規劃備份與擴展。', 70, ['sql', 'architecture-diagram']),
  fromBlueprint('DB20', '綜合挑戰：以一家小店的訂單系統貫穿五個關卡，從需求畫出 ER 圖、正規化到 3NF 並寫出有約束的 DDL，完成主要功能的查詢、檢視表與交易，依查詢計畫加上複合索引並前後量測，再以參數化查詢、交易與最小權限安全地接上程式。', 120, ['sql', 'er-diagram', 'normalization', 'query-plan', 'driver-code', 'visualization']),
];

/**
 * 2026-11-20 (course production): a program-language lesson of a planned island, written from its blueprint outline the
 * way the database lessons are (fromBlueprint): slug, title, objectives, concepts, difficulty and prerequisites are the
 * blueprint's. The blueprint's activity may be one that is not built yet (type-checker, memory-model); the lesson then
 * shows one of the implemented shared visualizations instead (`visualization`), never a stand-in.
 */
function programFromBlueprint(lessonId: string, summary: string, minutes: number, visualization: VisualizationType, apcs: ApcsRelevance[] = ['none']): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b) throw new Error(`${lessonId} is not in the blueprint`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs, visualization,
    status: 'complete', version: '1.0.0', extraLanguages: ['JavaScript'], capabilities: ['program-code'], blueprintId: lessonId };
}
/**
 * CN-0 (2026-11-21): a network lesson written from its blueprint outline. Slug, title, objectives, concepts, difficulty
 * and prerequisites are the blueprint's. Its body is the network-protocol capability (scenes and their exercises); the
 * activity it names is what that capability draws: packet-journey stays packet-journey, and the blueprint's
 * protocol-sequence becomes network-sequence (on the database island protocol-sequence means SQL round trips, and keeps
 * that meaning). An activity not built yet (routing-table, subnet-calculator) stays in INTERACTIVE_LAB_ROADMAP: the lesson
 * shows network scenes (packet-journey) instead, never a stand-in. A capstone adds the challenge-stages visualization.
 */
export function networkFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== 'networks') throw new Error(`${lessonId} is not a network lesson of the blueprint`);
  const capstone = b.activity === 'challenge-stages';
  const activity: LessonActivity = capstone ? 'challenge-stages' : b.activity === 'protocol-sequence' ? 'network-sequence' : 'packet-journey';
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'],
    visualization: capstone ? 'challenge-stages' : 'none', status: 'complete', version: '1.0.0', activity,
    capabilities: capstone ? ['network-protocol', 'visualization'] : ['network-protocol'], blueprintId: lessonId };
}
/**
 * LNX-0 and SRV-0 (2026-11-22): the lesson shapes of the terminal capability, by blueprint activity. terminal-sim stays; an
 * overview's case-study-board is not built (it stays in INTERACTIVE_LAB_ROADMAP) and the lesson uses the terminal instead;
 * protocol-sequence (LNX12 SSH, SRV10 tunnels) and the server island's request-path and architecture-diagram become
 * network-sequence with network scenes beside the terminal (protocol-sequence keeps meaning the database lessons' SQL round
 * trips, and architecture-diagram the database island's backup simulations: content.ops); a capstone adds challenge-stages.
 */
const TERMINAL_SHAPES: Readonly<Record<string, Pick<Outline, 'activity' | 'capabilities' | 'visualization'>>> = {
  'terminal-sim': { activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none' },
  'case-study-board': { activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none' },
  'protocol-sequence': { activity: 'network-sequence', capabilities: ['terminal', 'network-protocol'], visualization: 'none' },
  'request-path': { activity: 'network-sequence', capabilities: ['terminal', 'network-protocol'], visualization: 'none' },
  'architecture-diagram': { activity: 'network-sequence', capabilities: ['terminal', 'network-protocol'], visualization: 'none' },
  'challenge-stages': { activity: 'challenge-stages', capabilities: ['terminal', 'visualization'], visualization: 'challenge-stages' },
  // DKR-0: the Docker island's container-playground is the terminal with the containers profile (docker); its pipeline-diagram
  // (DKR11, registries: build → tag → push → pull) is drawn as network scenes beside the terminal, like the request paths.
  'container-playground': { activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none' },
  'pipeline-diagram': { activity: 'network-sequence', capabilities: ['terminal', 'network-protocol'], visualization: 'none' },
};
type TerminalIsland = 'linux-systems' | 'network-servers' | 'docker-containers';
/** The activities each terminal island maps (the Linux island's blueprint has no request-path or architecture-diagram). */
const TERMINAL_ACTIVITIES: Readonly<Record<TerminalIsland, readonly string[]>> = {
  'linux-systems': ['terminal-sim', 'case-study-board', 'protocol-sequence', 'challenge-stages'],
  'network-servers': ['terminal-sim', 'case-study-board', 'protocol-sequence', 'request-path', 'architecture-diagram', 'challenge-stages'],
  'docker-containers': ['container-playground', 'architecture-diagram', 'pipeline-diagram', 'case-study-board', 'challenge-stages'],
};
function terminalOutline(lessonId: string, summary: string, minutes: number, island: TerminalIsland, what: string): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== island) throw new Error(`${lessonId} is not a ${what} lesson of the blueprint`);
  const s = TERMINAL_ACTIVITIES[island].includes(b.activity) ? TERMINAL_SHAPES[b.activity] : undefined;
  if (!s) throw new Error(`${lessonId}: no terminal lesson shape for the blueprint activity ${b.activity}`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'],
    status: 'complete', version: '1.0.0', ...s, blueprintId: lessonId };
}
/**
 * LNX-0 (2026-11-22): a Linux lesson written from its blueprint outline. Slug, title, objectives, concepts, difficulty
 * and prerequisites are the blueprint's. Its body is the terminal capability (machines, replayed transcripts, exercises
 * checked in the simulated shell); the activity follows TERMINAL_SHAPES.
 */
export function terminalFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return terminalOutline(lessonId, summary, minutes, 'linux-systems', 'Linux systems');
}
/**
 * SRV-0 (2026-11-22): a network and servers lesson written from its blueprint outline, the same way: the terminal
 * capability (the engine stages E10–E19 of docs/curriculum/SRV0_SERVER_CAPABILITY.md), with network-protocol scenes for
 * the request paths, the architecture overview (SRV05) and the tunnels (SRV10).
 */
export function serverFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return terminalOutline(lessonId, summary, minutes, 'network-servers', 'network and servers');
}
/**
 * DKR-0 (2026-11-23): a Docker lesson written from its blueprint outline, the same way: the terminal capability with the
 * containers profile (engine stage E20 on, docs/curriculum/DKR0_CONTAINER_CAPABILITY.md). container-playground and the
 * security case-study-board are terminal lessons; the architecture overviews (DKR01, DKR02) and the registry pipeline (DKR11)
 * pair the terminal with network-protocol scenes (network-sequence); the capstone is challenge-stages.
 */
export function dockerFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return terminalOutline(lessonId, summary, minutes, 'docker-containers', 'Docker containers');
}
/**
 * LLM-0 (2026-11-22): a lesson of the large-language-models or generative-ai island written from its blueprint outline.
 * Slug, title, objectives, concepts, difficulty and prerequisites are the blueprint's. Its body is the llm-explorer
 * capability (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md): the blueprint's token-explorer, sampling-explorer and
 * embedding-space stay the lesson's activity. A lesson whose blueprint exercises are code-python also has python-code
 * (Python examples and exercises beside the explorers, e.g. BPE merges or cosine similarity with the standard library);
 * `python` overrides that. LLM-2a: a lesson of LLM_ON_ML stands on the ml-explorer capability instead, beside python-code in
 * the science environment (LLM04: DL16–DL18's attention and block explorers, and NumPy programs). Other blueprint activities
 * (serving-playground…) are not built: their lessons cannot be written with this builder yet.
 */
export const LLM_ON_ML: Readonly<Record<string, { activity: 'attention-explorer' | 'scaling-budget'; /** The blueprint's name for it, when it is another: cost-calculator is also what OPS16, AG23 and LLM23 call a different sum. */ blueprint?: string }>> = {
  LLM04: { activity: 'attention-explorer' },
  LLM06: { activity: 'scaling-budget', blueprint: 'cost-calculator' }, // LLM-2b
};
/** LLM-3e: an llm-explorer activity the blueprint calls by another name: pipeline-diagram is devops-explorer's, and LLM19 needs sums, not a drawing. */
export const LLM_RENAMED: Readonly<Record<string, { activity: 'preference-lab' | 'adapter-lab' | 'inference-lab' | 'quantization-lab'; blueprint: string }>> = {
  LLM19: { activity: 'preference-lab', blueprint: 'pipeline-diagram' },
  LLM21: { activity: 'adapter-lab', blueprint: 'training-curves' }, // LLM-4a: training-curves is ml-explorer's
  LLM22: { activity: 'inference-lab', blueprint: 'attention-explorer' }, // LLM-4b: and so is attention-explorer
  LLM23: { activity: 'quantization-lab', blueprint: 'cost-calculator' }, // LLM-4b: a name that OPS16 and AG23 use for another sum
};
export const LLM_ISLANDS = ['large-language-models', 'generative-ai'] as const;
export function llmFromBlueprint(lessonId: string, summary: string, minutes: number, python?: boolean): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || !(LLM_ISLANDS as readonly string[]).includes(b.islandId)) throw new Error(`${lessonId} is not a large-language-models or generative-ai lesson of the blueprint`);
  const capstone = b.activity === 'challenge-stages';
  const onMl = LLM_ON_ML[lessonId], renamed = LLM_RENAMED[lessonId], named = onMl ?? renamed;
  if (named ? b.activity !== (named.blueprint ?? named.activity) : !capstone && !(LLM_ACTIVITIES as readonly string[]).includes(b.activity)) throw new Error(`${lessonId}: no llm-explorer lesson shape for the blueprint activity ${b.activity}`);
  const withPython = python ?? b.exerciseType === 'code-python';
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: capstone ? 'challenge-stages' : 'none',
    status: 'complete', version: '1.0.0', activity: named?.activity ?? b.activity as LessonActivity,
    capabilities: [...withPython ? ['python-code' as const] : [], onMl ? 'ml-explorer' : 'llm-explorer', ...capstone ? ['visualization' as const] : []], ...(onMl && withPython ? { pythonEnvironment: 'science' as const } : {}), blueprintId: lessonId };
}
/**
 * ML-1 (2026-12-11): a lesson of the machine-learning island written from its blueprint outline (slug, title, objectives,
 * concepts, difficulty, prerequisites), docs/curriculum/ML0_MACHINE_LEARNING_CAPABILITY.md §1. The shape is chosen per
 * lesson: every lesson has the ml-explorer capability; one with Python (`python`) pairs it with python-code and runs in
 * the science environment (PY1: NumPy, pandas, scikit-learn, in CI only). `blueprint` is the planned activity the row
 * was written for, so a changed blueprint is noticed. A lesson without a row waits for its engine stage.
 */
type MlShape = { blueprint: string; activity: LessonActivity; python: boolean };
export const ML_SHAPES: Readonly<Record<string, MlShape>> = {
  // pipeline-diagram is not built: the data explorer's split, fill, model and score are the pipeline (ML0 §3, R3).
  ML01: { blueprint: 'pipeline-diagram', activity: 'data-explorer', python: false },
  ML02: { blueprint: 'data-explorer', activity: 'data-explorer', python: true },
  ML03: { blueprint: 'data-explorer', activity: 'data-explorer', python: true },
  ML04: { blueprint: 'data-explorer', activity: 'data-explorer', python: true },
  // ML-2: regression (ME1). ML06 is an analysis lesson, without Python.
  ML05: { blueprint: 'regression-explorer', activity: 'regression-explorer', python: true },
  ML06: { blueprint: 'regression-explorer', activity: 'regression-explorer', python: false },
  ML07: { blueprint: 'regression-explorer', activity: 'regression-explorer', python: true },
  // ML-3: classification (ME2). probability-explorer is not built: ML10's word probabilities are the naive Bayes explorer.
  ML08: { blueprint: 'classification-explorer', activity: 'classification-explorer', python: true },
  ML09: { blueprint: 'classification-explorer', activity: 'classification-explorer', python: true },
  ML10: { blueprint: 'probability-explorer', activity: 'classification-explorer', python: true },
  // ML-4: trees (ME3). ML11 is a calculation lesson, without Python.
  ML11: { blueprint: 'decision-tree-explorer', activity: 'decision-tree-explorer', python: false },
  ML12: { blueprint: 'decision-tree-explorer', activity: 'decision-tree-explorer', python: true },
  ML13: { blueprint: 'decision-tree-explorer', activity: 'decision-tree-explorer', python: true },
  // ML-4b: support vector machines (ENG-ML5a), the classification explorer's margin explorer.
  ML14: { blueprint: 'classification-explorer', activity: 'classification-explorer', python: true },
  // ML-4c: feature engineering (ENG-ML6a), the data explorer's feature explorer.
  ML15: { blueprint: 'data-explorer', activity: 'data-explorer', python: true },
  // ML-5a: k-means (ENG-ML7a, ME5).
  ML16: { blueprint: 'clustering-explorer', activity: 'clustering-explorer', python: true },
  ML17: { blueprint: 'clustering-explorer', activity: 'clustering-explorer', python: true },
  ML18: { blueprint: 'data-explorer', activity: 'data-explorer', python: true },
  // ML-6a: evaluation metrics (ME6). ML19 is a calculation lesson, without Python.
  ML19: { blueprint: 'metric-explorer', activity: 'metric-explorer', python: false },
  // ML-6b: cross-validation (ME6).
  ML20: { blueprint: 'metric-explorer', activity: 'metric-explorer', python: true },
  // ML-6c: unequal classes (ME6).
  ML21: { blueprint: 'metric-explorer', activity: 'metric-explorer', python: true },
  // ML-6d: choosing hyperparameters (ME6).
  ML22: { blueprint: 'metric-explorer', activity: 'metric-explorer', python: true },
  // ML-7a: pipelines and teams of models (ME7). pipeline-diagram is not built: the metric explorer's steps are the pipeline.
  ML23: { blueprint: 'pipeline-diagram', activity: 'metric-explorer', python: true },
  // ML-7b: why a trained classifier answers as it does (ME7).
  ML24: { blueprint: 'classification-explorer', activity: 'classification-explorer', python: false },
  // ML-7c: the capstone, six stages of one project on the island's explorers, and the same project in Python.
  ML25: { blueprint: 'challenge-stages', activity: 'challenge-stages', python: true },
};
export function mlFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId), shape = ML_SHAPES[lessonId];
  if (!b || b.islandId !== 'machine-learning') throw new Error(`${lessonId} is not a machine learning lesson of the blueprint`);
  if (!shape) throw new Error(`${lessonId}: no machine learning lesson shape yet`);
  if (b.activity !== shape.blueprint) throw new Error(`${lessonId}: the blueprint's activity is ${b.activity}, not ${shape.blueprint}`);
  const capstone = shape.activity === 'challenge-stages', capabilities: LessonCapability[] = [...shape.python ? ['python-code' as const] : [], 'ml-explorer', ...capstone ? ['visualization' as const] : []];
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: capstone ? 'challenge-stages' : 'none',
    status: 'complete', version: '1.0.0', activity: shape.activity, capabilities,
    ...(shape.python ? { pythonEnvironment: 'science' as const } : {}), blueprintId: lessonId };
}
/**
 * DL-1 (2026-12-14): a lesson of the deep-learning island written from its blueprint outline (slug, title, objectives,
 * concepts, difficulty, prerequisites), docs/curriculum/DL0_DEEP_LEARNING_CAPABILITY.md. It has the ml-explorer capability
 * and its blueprint's own activity; one with Python (`python`) pairs it with python-code in the environment it names. A
 * lesson without a row waits for its engine stage (DE1–DE7).
 */
type DlShape = { activity: 'nn-forward' | 'gradient-descent' | 'backprop-graph' | 'training-curves' | 'conv-visualizer' | 'sequence-model' | 'attention-explorer' | 'inference-queue' | 'challenge-stages'; /** The blueprint's activity, where its name is already another capability's (as SA12, KUB02 and CLD02 state theirs). */ blueprint?: 'architecture-diagram' | 'pipeline-diagram' | 'deployment-simulator'; python: false | PythonEnvironmentId };
export const DL_SHAPES: Readonly<Record<string, DlShape>> = {
  DL01: { activity: 'nn-forward', python: false },
  DL02: { activity: 'nn-forward', python: false },
  DL03: { activity: 'gradient-descent', python: false },
  // DL-2: computational graphs, backpropagation and training (DE3, DE4).
  DL04: { activity: 'backprop-graph', python: false },
  DL05: { activity: 'backprop-graph', python: false },
  DL06: { activity: 'training-curves', python: 'science' },
  DL07: { activity: 'training-curves', python: false },
  // DL-3: PyTorch (DE3), in the deep environment.
  DL08: { activity: 'backprop-graph', python: 'deep' },
  // DL-4a: the training loop, with validation rows in the page's own training (DE4, DL4A_TRAINING_LOOP_OPTIMIZERS.md).
  DL09: { activity: 'training-curves', python: 'deep' },
  // DL-4b: optimizers and schedules on DL03's surfaces (DE2, the same document).
  DL11: { activity: 'gradient-descent', python: false },
  // DL-4b: weight decay, dropout and patience in the page's own training, and normalization (DE4, ENG-DL4).
  DL12: { activity: 'training-curves', python: 'deep' },
  // DL-5a: convolution and architectures (DE5, DL5A_CONVOLUTION_ENGINE.md). architecture-diagram is DB19's simulation.
  DL13: { activity: 'conv-visualizer', python: 'deep' },
  DL14: { activity: 'conv-visualizer', blueprint: 'architecture-diagram', python: false },
  // DL-5b: recurrent cells and scaled dot-product attention (DE6, DL5B_SEQUENCE_ATTENTION_ENGINE.md).
  DL15: { activity: 'sequence-model', python: 'deep' },
  DL16: { activity: 'attention-explorer', python: false },
  // DL-5c: several heads, positions and masks, and whole Transformer blocks (DE6, the same document).
  DL17: { activity: 'attention-explorer', python: 'deep' },
  DL18: { activity: 'attention-explorer', blueprint: 'architecture-diagram', python: 'deep' },
  // DL-6a: what a network has learned used on another task, and windows cut from a series (DL6A_TRANSFER_WINDOWS_ENGINE.md).
  DL19: { activity: 'training-curves', python: 'deep' },
  DL20: { activity: 'sequence-model', python: 'deep' },
  // DL-6b: a training that stops and goes on, and trainings with one thing wrong (DL6B_PIPELINE_CLINIC_ENGINE.md). The blueprint's
  // pipeline-diagram for DL21 is the operations lessons' to build: whether a training goes on as it was shows in a training, not in boxes.
  DL21: { activity: 'training-curves', blueprint: 'pipeline-diagram', python: 'deep' },
  DL22: { activity: 'training-curves', python: 'deep' },
  // DL-6c: what a network's score follows, and requests answered in batches (DL6C_INTERPRET_SERVING_ENGINE.md). The blueprint's
  // deployment-simulator for DL24 is the operations lessons': it puts a new version out step by step, which is another matter (§2.3).
  DL23: { activity: 'conv-visualizer', python: 'deep' },
  DL24: { activity: 'inference-queue', blueprint: 'deployment-simulator', python: 'deep' },
  // DL-6d: the island's capstone, its explorers beside six stages, as ML25 (DL6D_CAPSTONE.md).
  DL25: { activity: 'challenge-stages', python: 'deep' },
};
/**
 * The one lesson of the island without an explorer (DL4A_TRAINING_LOOP_OPTIMIZERS.md, approved 2026-12-15): DL10's
 * blueprint activity, pipeline-diagram, is not built, and its four objectives are all seen in what its programs print. It
 * has python-code alone and declares no activity. tests/curriculum.test.ts holds this list to DL10: a lesson whose engine
 * is not ready waits for it instead.
 */
export const DL_PROGRAMS_ONLY: Readonly<Record<string, { blueprint: string; python: PythonEnvironmentId }>> = {
  DL10: { blueprint: 'pipeline-diagram', python: 'deep' },
};
export function dlFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId), shape = DL_SHAPES[lessonId], alone = DL_PROGRAMS_ONLY[lessonId];
  if (!b || b.islandId !== 'deep-learning') throw new Error(`${lessonId} is not a deep learning lesson of the blueprint`);
  if (!shape === !alone) throw new Error(`${lessonId}: ${shape ? 'two deep learning lesson shapes' : 'no deep learning lesson shape yet'}`);
  const activity = shape?.activity, python = shape ? shape.python : alone.python;
  const planned = shape ? shape.blueprint ?? shape.activity : alone.blueprint;
  if (b.activity !== planned) throw new Error(`${lessonId}: the blueprint's activity is ${b.activity}, not ${planned}`);
  const capstone = activity === 'challenge-stages';
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: capstone ? 'challenge-stages' : 'none',
    status: 'complete', version: '1.0.0', ...(activity ? { activity } : {}), capabilities: [...(python ? ['python-code' as const] : []), ...(activity ? ['ml-explorer' as const] : []), ...(capstone ? ['visualization' as const] : [])],
    ...(python ? { pythonEnvironment: python } : {}), blueprintId: lessonId };
}
/**
 * GEN-2 (batch 117): a generative-ai lesson on the ml-explorer capability's generative engines, from its blueprint
 * outline (docs/curriculum/GEN2_GENERATIVE_ENGINES.md). Lessons on the llm-explorer capability stay with llmFromBlueprint.
 */
export const GEN_SHAPES: Readonly<Record<string, { activity: 'latent-space' | 'training-curves' | 'diffusion-steps' | 'multimodal-pipeline' | 'sequence-model'; /** With Python examples and exercises, in the standard library (GEN16). */ python?: true }>> = {
  GEN03: { activity: 'latent-space' },
  GEN04: { activity: 'training-curves' },
  GEN05: { activity: 'diffusion-steps' },
  // GEN-3 (batch 118): flows, and the samplers of GEN05's explorer.
  GEN06: { activity: 'diffusion-steps' },
  GEN07: { activity: 'diffusion-steps' },
  // GEN-4 (batch 119): conditions, control and editing.
  GEN09: { activity: 'multimodal-pipeline' },
  GEN10: { activity: 'diffusion-steps' },
  GEN11: { activity: 'multimodal-pipeline' },
  GEN12: { activity: 'diffusion-steps' },
  // GEN-5 (batch 120): video, speech and audio.
  GEN13: { activity: 'diffusion-steps' },
  GEN14: { activity: 'multimodal-pipeline' },
  // GEN-5b (batch 120b): the sequence-model activity.
  GEN15: { activity: 'sequence-model' },
  // GEN-7 (batch 157): a picture as tokens, beside the programs that send one.
  GEN16: { activity: 'multimodal-pipeline', python: true },
};
/**
 * GEN-8 (batch 167): the lessons of the generative-ai island on a capability of another island: the making of pictures as a pipeline
 * (devops-explorer, D7) and rights and labels as cases (case-analysis; the blueprint's case-study-board).
 */
export const GEN_ELSEWHERE: Readonly<Record<string, { blueprint: string; activity: LessonActivity; capability: 'devops-explorer' | 'case-analysis' }>> = {
  GEN18: { blueprint: 'pipeline-diagram', activity: 'pipeline-diagram', capability: 'devops-explorer' },
  GEN19: { blueprint: 'case-study-board', activity: 'case-analysis', capability: 'case-analysis' },
  // GEN-9 (batch 168): the capstone, its seven stages (the visualization) beside the same pipelines as GEN18.
  GEN20: { blueprint: 'challenge-stages', activity: 'challenge-stages', capability: 'devops-explorer' },
};
export function genElsewhere(lessonId: string, summary: string, minutes: number): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId), shape = GEN_ELSEWHERE[lessonId];
  if (!b || b.islandId !== 'generative-ai') throw new Error(`${lessonId} is not a generative-ai lesson of the blueprint`);
  if (!shape || shape.blueprint !== b.activity) throw new Error(`${lessonId}: no lesson shape for the blueprint activity ${b.activity}`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: shape.activity === 'challenge-stages' ? 'challenge-stages' : 'none',
    status: 'complete', version: '1.0.0', activity: shape.activity, capabilities: [shape.capability, ...shape.activity === 'challenge-stages' ? ['visualization' as const] : []], blueprintId: lessonId };
}
export function genFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId), shape = GEN_SHAPES[lessonId];
  if (!b || b.islandId !== 'generative-ai') throw new Error(`${lessonId} is not a generative-ai lesson of the blueprint`);
  if (!shape) throw new Error(`${lessonId}: no generative engine lesson shape yet`);
  if (b.activity !== shape.activity) throw new Error(`${lessonId}: the blueprint's activity is ${b.activity}, not ${shape.activity}`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: 'none',
    status: 'complete', version: '1.0.0', activity: shape.activity, capabilities: [...shape.python ? ['python-code' as const] : [], 'ml-explorer'], blueprintId: lessonId };
}
/**
 * AG-1 (batch 157): a lesson of the ai-agents island from its blueprint outline, on the agent-explorer capability (docs/curriculum/AG0_AGENT_CAPABILITY.md §3).
 * A lesson without a row waits for its engine. `on: 'network-protocol'` (AG12): the lesson is about messages between a client and a server, so its body
 * is the network capability's scenes, and the blueprint's protocol-sequence becomes network-sequence, as on the networks island.
 */
type AgentShape = { activity: typeof AGENT_ACTIVITIES[number]; python?: true; on?: undefined } | { activity: 'challenge-stages'; python?: undefined; on?: undefined } | { activity: 'network-sequence'; on: 'network-protocol'; python?: undefined };
export const AG_SHAPES: Readonly<Record<string, AgentShape>> = {
  AG01: { activity: 'agent-workflow' },
  AG02: { activity: 'prompt-lab' },
  // AG-2 (batch 164): the conversation with tools (AE1 `calls`), the choice of a tool (AE3), the loop (AE1 `loop`) and the plan (AE2 `plan`).
  AG03: { activity: 'tool-call-trace', python: true },
  AG04: { activity: 'tool-call-trace' },
  AG05: { activity: 'agent-workflow' },
  AG06: { activity: 'agent-workflow', python: true },
  AG07: { activity: 'agent-workflow' },
  // And the requests of a long task (AE4 `trim`), what is remembered (AE4 `store`).
  AG08: { activity: 'memory-inspector' },
  AG09: { activity: 'memory-inspector', python: true },
  // AG-5: the passages looked up round after round (AE `rounds`); the activity is the llm-explorer's rag-explorer, which belongs to both capabilities.
  AG10: { activity: 'rag-explorer', python: true },
  AG11: { activity: 'agent-workflow' },
  AG12: { activity: 'network-sequence', on: 'network-protocol' },
  AG13: { activity: 'tool-call-trace', python: true },
  AG14: { activity: 'agent-workflow', python: true },
  // AG-4 (batch 166): a team (AE2 `team`), asking a person (AE2 `approval`), checks in three places and the paths of outside text (AE5).
  AG15: { activity: 'multi-agent-board' },
  AG16: { activity: 'agent-workflow' },
  AG17: { activity: 'guardrail-sim' },
  AG18: { activity: 'guardrail-sim' },
  // AG-5 (batch 167): what an agent may reach (AE5 `scope`), a task run many times and a benchmark (AE6), faults, cost and trace (AE1).
  AG19: { activity: 'guardrail-sim' },
  AG20: { activity: 'eval-dashboard' },
  AG21: { activity: 'eval-dashboard' },
  AG22: { activity: 'tool-call-trace', python: true },
  AG23: { activity: 'cost-calculator' },
  AG24: { activity: 'tool-call-trace' },
  // AG-6 (batch 168): the capstone, its seven stages (the visualization) beside the explorers of AE1, AE2, AE4, AE5 and AE6.
  AG25: { activity: 'challenge-stages' },
};
export function agentFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId), shape = AG_SHAPES[lessonId];
  if (!b || b.islandId !== 'ai-agents') throw new Error(`${lessonId} is not an ai-agents lesson of the blueprint`);
  if (!shape) throw new Error(`${lessonId}: no agent lesson shape yet`);
  if (b.activity !== (shape.on ? 'protocol-sequence' : shape.activity)) throw new Error(`${lessonId}: the blueprint's activity is ${b.activity}, not ${shape.activity}`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: shape.activity === 'challenge-stages' ? 'challenge-stages' : 'none',
    status: 'complete', version: '1.0.0', activity: shape.activity, capabilities: [...shape.python ? ['python-code' as const] : [], shape.on ?? 'agent-explorer', ...shape.activity === 'challenge-stages' ? ['visualization' as const] : []], blueprintId: lessonId };
}
/**
 * CICD-0 (2026-11-23): a lesson of the devops-cicd island written from its blueprint outline (slug, title, objectives,
 * concepts, difficulty, prerequisites), docs/curriculum/CICD0_DEVOPS_CAPABILITY.md §2. Unlike the other islands, the
 * shape is chosen per lesson, because the blueprint's case-study-board needs different tools at CICD01 (DORA metrics from
 * a deployment history), CICD08 (secrets in the terminal) and CICD14 (a mitigation drill with the incident's numbers).
 * `stages` are the devops-explorer stages (D1–D4) and terminal engine stages (E25–E31) the lesson needs: a lesson can be
 * mapped before they are built, but it cannot publish until its content exists. `optional` capabilities are added with
 * `withOptional` (CICD10's terminal example, E15 nginx upstream weights in front of two E20 containers). An activity not
 * registered yet cannot be built, nor can a lesson whose devops-explorer stages are not all built (DEVOPS_STAGES_BUILT;
 * CICD12 waited for D4, the logs, which CICD-5 built): the builder says so. monitoring-dashboard is registered with D3
 * (CICD-4); D4's logs are part of it. The blueprint
 * names pipeline-sim, case-study-board and decision-simulation stay planned names; none of them is a lesson activity.
 */
type CicdShape = { blueprint: string; activity: string; capabilities: LessonCapability[]; optional?: LessonCapability[]; visualization: VisualizationType; stages: readonly string[] };
const pipeline = (stages: string[]): CicdShape => ({ blueprint: 'pipeline-sim', activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none', stages });
export const CICD_SHAPES: Readonly<Record<string, CicdShape>> = {
  CICD01: { blueprint: 'case-study-board', activity: 'deployment-simulator', capabilities: ['devops-explorer'], visualization: 'none', stages: ['D1'] },
  CICD02: { blueprint: 'decision-simulation', activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none', stages: ['E25', 'E26'] },
  CICD03: pipeline(['E25', 'E26', 'E27', 'E28']),
  CICD04: pipeline(['E25', 'E26', 'E27', 'E28']),
  CICD05: pipeline(['E25', 'E26', 'E27', 'E28']),
  CICD06: pipeline(['E25', 'E26', 'E27', 'E28', 'E29']),
  CICD07: pipeline(['E25', 'E26', 'E27', 'E28', 'E29']),
  CICD08: { blueprint: 'case-study-board', activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none', stages: ['E25', 'E26', 'E27', 'E28', 'E29'] },
  CICD09: pipeline(['E25', 'E26', 'E27', 'E28', 'E29', 'E30', 'E31']),
  CICD10: { blueprint: 'deployment-simulator', activity: 'deployment-simulator', capabilities: ['devops-explorer'], optional: ['terminal'], visualization: 'none', stages: ['D2'] },
  CICD11: { blueprint: 'monitoring-dashboard', activity: 'monitoring-dashboard', capabilities: ['devops-explorer'], visualization: 'none', stages: ['D3'] },
  CICD12: { blueprint: 'monitoring-dashboard', activity: 'monitoring-dashboard', capabilities: ['devops-explorer', 'terminal'], visualization: 'none', stages: ['D3', 'D4'] },
  CICD13: { blueprint: 'pipeline-sim', activity: 'terminal-sim', capabilities: ['terminal', 'devops-explorer'], visualization: 'none', stages: ['E25', 'E26', 'E27', 'E28', 'E29', 'E30', 'D2'] },
  CICD14: { blueprint: 'case-study-board', activity: 'terminal-sim', capabilities: ['terminal', 'devops-explorer'], visualization: 'none', stages: ['E31', 'D3'] },
  CICD15: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['terminal', 'devops-explorer', 'visualization'], visualization: 'challenge-stages', stages: ['E25', 'E26', 'E27', 'E28', 'E29', 'E30', 'E31', 'D2', 'D3'] },
};
/** The devops-explorer stages that exist (docs/curriculum/CICD0_DEVOPS_CAPABILITY.md §4): D1–D4, D5 (traces) and D6 (SLOs), KUB-4. */
export const DEVOPS_STAGES_BUILT: readonly string[] = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'];
export function cicdFromBlueprint(lessonId: string, summary: string, minutes: number, withOptional = false): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== 'devops-cicd') throw new Error(`${lessonId} is not a DevOps and CI/CD lesson of the blueprint`);
  const s = CICD_SHAPES[lessonId];
  if (!s || s.blueprint !== b.activity) throw new Error(`${lessonId}: no devops-cicd lesson shape for the blueprint activity ${b.activity}`);
  if (!(LESSON_ACTIVITIES as readonly string[]).includes(s.activity)) throw new Error(`${lessonId}: the ${s.activity} activity is not registered yet (it is built with ${s.stages.join(', ')})`);
  const waiting = s.stages.filter(x => /^D\d$/.test(x) && !DEVOPS_STAGES_BUILT.includes(x));
  if (waiting.length) throw new Error(`${lessonId}: the devops-explorer stage ${waiting.join(', ')} is not built yet (the ${s.activity} activity needs ${s.stages.filter(x => /^D\d$/.test(x)).join(' and ')})`);
  if (withOptional && !s.optional) throw new Error(`${lessonId} has no optional capability`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: s.visualization,
    status: 'complete', version: '1.0.0', activity: s.activity as LessonActivity,
    capabilities: withOptional ? [...s.capabilities, ...s.optional!] : [...s.capabilities], blueprintId: lessonId };
}
/**
 * KUB-0 (2026-11-24): a lesson of the kubernetes-reliability island written from its blueprint outline (slug, title,
 * objectives, concepts, difficulty, prerequisites), docs/curriculum/KUB0_KUBERNETES_CAPABILITY.md §2. The shape is chosen
 * per lesson, as CICD_SHAPES does: the blueprint's cluster-sim is the terminal with a simulated cluster (kubectl, engine
 * stages E32–E40), architecture-diagram (KUB02) and request-path (KUB07) pair the terminal with network-protocol scenes,
 * KUB12–KUB14 are the devops-explorer's monitoring-dashboard (metric-explorer is not registered: ML19–ML23 keep that name
 * for model metrics), and the capstone is challenge-stages. `stages` are the terminal engine stages (E32–E40, plus older
 * ones a lesson leans on) and devops-explorer stages (D3–D6) it needs; a lesson whose KUB engine stages
 * (KUBE_STAGES_BUILT) or devops-explorer stages (DEVOPS_STAGES_BUILT) are not all built cannot be built yet: the builder
 * says so. KUB11's optional devops-explorer (a D2 rollout beside kubectl) is added with `withOptional`.
 */
type KubeShape = { blueprint: string; activity: string; capabilities: LessonCapability[]; optional?: LessonCapability[]; visualization: VisualizationType; stages: readonly string[] };
const cluster = (stages: string[]): KubeShape => ({ blueprint: 'cluster-sim', activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none', stages });
export const KUB_SHAPES: Readonly<Record<string, KubeShape>> = {
  KUB01: cluster(['E32', 'E33', 'E34']),
  KUB02: { blueprint: 'architecture-diagram', activity: 'network-sequence', capabilities: ['terminal', 'network-protocol'], visualization: 'none', stages: ['E32'] },
  KUB03: cluster(['E32', 'E33']),
  KUB04: cluster(['E32', 'E33', 'E34']),
  KUB05: cluster(['E35']),
  KUB06: cluster(['E36']),
  KUB07: { blueprint: 'request-path', activity: 'network-sequence', capabilities: ['terminal', 'network-protocol'], visualization: 'none', stages: ['E35', 'E37', 'E13'] },
  KUB08: cluster(['E38']),
  KUB09: cluster(['E39']),
  KUB10: cluster(['E40']),
  KUB11: { ...cluster(['E34', 'E35']), optional: ['devops-explorer'] },
  KUB12: { blueprint: 'monitoring-dashboard', activity: 'monitoring-dashboard', capabilities: ['devops-explorer', 'terminal'], visualization: 'none', stages: ['D3', 'D4', 'E40'] },
  KUB13: { blueprint: 'metric-explorer', activity: 'monitoring-dashboard', capabilities: ['devops-explorer'], visualization: 'none', stages: ['D3', 'D4', 'D5'] },
  KUB14: { blueprint: 'metric-explorer', activity: 'monitoring-dashboard', capabilities: ['devops-explorer'], visualization: 'none', stages: ['D6'] },
  KUB15: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['terminal', 'devops-explorer', 'visualization'], visualization: 'challenge-stages',
    stages: ['E32', 'E33', 'E34', 'E35', 'E36', 'E37', 'E38', 'E39', 'E40', 'D3', 'D5', 'D6'] },
};
/** The terminal engine stages of the KUB range (E32–E40) that exist (KUB0_KUBERNETES_CAPABILITY.md §4): E32, built in KUB-0; E33 and E34 (KUB-1); E35, E36 and E37 (KUB-2); E38, E39 and E40 (KUB-3). */
export const KUBE_STAGES_BUILT: readonly string[] = ['E32', 'E33', 'E34', 'E35', 'E36', 'E37', 'E38', 'E39', 'E40'];
const KUBE_RANGE = /^E(3[2-9]|40)$/;
export function kubeFromBlueprint(lessonId: string, summary: string, minutes: number, withOptional = false): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== 'kubernetes-reliability') throw new Error(`${lessonId} is not a Kubernetes and reliability lesson of the blueprint`);
  const s = KUB_SHAPES[lessonId];
  if (!s || s.blueprint !== b.activity) throw new Error(`${lessonId}: no kubernetes-reliability lesson shape for the blueprint activity ${b.activity}`);
  if (!(LESSON_ACTIVITIES as readonly string[]).includes(s.activity)) throw new Error(`${lessonId}: the ${s.activity} activity is not registered yet`);
  const engine = s.stages.filter(x => KUBE_RANGE.test(x) && !KUBE_STAGES_BUILT.includes(x));
  if (engine.length) throw new Error(`${lessonId}: the terminal engine stage ${engine.join(', ')} is not built yet (the lesson needs ${s.stages.filter(x => KUBE_RANGE.test(x)).join(', ')})`);
  const devops = s.stages.filter(x => /^D\d$/.test(x) && !DEVOPS_STAGES_BUILT.includes(x));
  if (devops.length) throw new Error(`${lessonId}: the devops-explorer stage ${devops.join(', ')} is not built yet (the lesson needs ${s.stages.filter(x => /^D\d$/.test(x)).join(', ')})`);
  if (withOptional && !s.optional) throw new Error(`${lessonId} has no optional capability`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: s.visualization,
    status: 'complete', version: '1.0.0', activity: s.activity as LessonActivity,
    capabilities: withOptional ? [...s.capabilities, ...s.optional!] : [...s.capabilities], blueprintId: lessonId };
}
/**
 * OPS-0 (2026-12-09): a lesson of the ai-engineering island (AI 工程與 MLOps 島) written from its blueprint outline (slug,
 * title, objectives, concepts, difficulty, prerequisites), docs/curriculum/OPS0_AI_ENGINEERING_CAPABILITY.md §2. The shape is
 * chosen per lesson, as CICD_SHAPES and KUB_SHAPES do, from capabilities that already exist: no new engine stage. The
 * overview's pipeline-diagram (OPS01) is a network-protocol scene of one request through an AI product's components; the
 * serving API (OPS02, protocol-sequence) and the model gateway (OPS03, deployment-simulator) are python-code lessons whose
 * standard-library programs (a WSGI app called in-process, a gateway over fake providers) CI runs and compares, so the HTTP
 * exchange, the streamed frames and the fallback route are printed by real code, not written down; the containers lesson
 * (OPS04, pipeline-diagram) is the terminal on the runtime profile (E20–E24, the DKR island's simulated Docker). The
 * blueprint's activities stay planned names (INTERACTIVE_LAB_ROADMAP). OPS-2 (AI_ENGINEERING_ISLAND.md): the model
 * artifact (OPS05, pipeline-diagram) is standard-library Python that really writes, hashes and checks the files. OPS-3: the
 * deployment patterns (OPS06) are the devops-explorer's rollouts with a shadow before them (D2a, OPS5_ENGINES.md). OPS-4: GPU
 * inference (OPS07, deployment-simulator) is standard-library Python: memory is arithmetic, times come from a stated rule. OPS-5:
 * autoscaling (OPS08, deployment-simulator) is the devops-explorer's load, queue and scaling rule, minute by minute (D8). OPS-6:
 * the model registry (OPS09, pipeline-diagram) is the devops-explorer's pipelines (D7): the first lesson whose activity is the
 * blueprint's pipeline-diagram. OPS-7: data and feature pipelines (OPS10, pipeline-diagram) are standard-library Python that really
 * validates, joins and reruns small made-up tables. OPS-8: CI/CD for AI systems (OPS11, pipeline-diagram) is the terminal's simulated
 * GitHub Actions (E25–E30) with the same delivery on D7 (what a run makes is an image). OPS-9: continuous training (OPS12,
 * pipeline-diagram) is D7 over the days of two terms, beside standard-library Python (the first lesson with both). OPS-10: observability for
 * AI systems (OPS13, monitoring-dashboard) is the devops-explorer's dashboards, logs and traces (D3–D5) over one hour of requests. OPS-11:
 * drift and quality (OPS14, monitoring-dashboard) is its stage D9, sixteen weeks of questions and graded answers. The lessons after
 * it are not mapped here yet: the builder refuses a lesson without a row.
 */
type OpsShape = { blueprint: string; activity?: LessonActivity; capabilities: LessonCapability[]; visualization: VisualizationType };
export const OPS_SHAPES: Readonly<Record<string, OpsShape>> = {
  OPS01: { blueprint: 'pipeline-diagram', activity: 'network-sequence', capabilities: ['network-protocol'], visualization: 'none' },
  OPS02: { blueprint: 'protocol-sequence', capabilities: ['python-code'], visualization: 'none' },
  OPS03: { blueprint: 'deployment-simulator', capabilities: ['python-code'], visualization: 'none' },
  OPS04: { blueprint: 'pipeline-diagram', activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none' },
  OPS05: { blueprint: 'pipeline-diagram', capabilities: ['python-code'], visualization: 'none' },
  OPS06: { blueprint: 'deployment-simulator', activity: 'deployment-simulator', capabilities: ['devops-explorer'], visualization: 'none' },
  OPS07: { blueprint: 'deployment-simulator', capabilities: ['python-code'], visualization: 'none' },
  OPS08: { blueprint: 'deployment-simulator', activity: 'deployment-simulator', capabilities: ['devops-explorer'], visualization: 'none' },
  OPS09: { blueprint: 'pipeline-diagram', activity: 'pipeline-diagram', capabilities: ['devops-explorer'], visualization: 'none' },
  OPS10: { blueprint: 'pipeline-diagram', capabilities: ['python-code'], visualization: 'none' },
  OPS11: { blueprint: 'pipeline-diagram', activity: 'pipeline-diagram', capabilities: ['terminal', 'devops-explorer'], visualization: 'none' },
  OPS12: { blueprint: 'pipeline-diagram', activity: 'pipeline-diagram', capabilities: ['python-code', 'devops-explorer'], visualization: 'none' },
  OPS13: { blueprint: 'monitoring-dashboard', activity: 'monitoring-dashboard', capabilities: ['devops-explorer'], visualization: 'none' },
  OPS14: { blueprint: 'monitoring-dashboard', activity: 'monitoring-dashboard', capabilities: ['devops-explorer'], visualization: 'none' },
  OPS15: { blueprint: 'eval-dashboard', capabilities: ['python-code'], visualization: 'none' },
  OPS16: { blueprint: 'cost-calculator', capabilities: ['python-code'], visualization: 'none' },
  OPS17: { blueprint: 'case-study-board', capabilities: ['python-code'], visualization: 'none' },
  OPS18: { blueprint: 'decision-simulation', activity: 'monitoring-dashboard', capabilities: ['python-code', 'devops-explorer'], visualization: 'none' },
  OPS19: { blueprint: 'monitoring-dashboard', activity: 'monitoring-dashboard', capabilities: ['python-code', 'devops-explorer'], visualization: 'none' },
  OPS20: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['python-code', 'terminal', 'devops-explorer', 'visualization'], visualization: 'challenge-stages' },
};
export function opsFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== 'ai-engineering') throw new Error(`${lessonId} is not an AI engineering lesson of the blueprint`);
  const s = OPS_SHAPES[lessonId];
  if (!s || s.blueprint !== b.activity) throw new Error(`${lessonId}: no ai-engineering lesson shape for the blueprint activity ${b.activity}`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: s.visualization,
    status: 'complete', version: '1.0.0', ...(s.activity ? { activity: s.activity } : {}), capabilities: [...s.capabilities], blueprintId: lessonId };
}
/**
 * CLD-0 (2026-12-09): a lesson of the cloud-infrastructure island (雲端基礎設施島) written from its blueprint outline,
 * docs/curriculum/CLD0_CLOUD_CAPABILITY.md §2. The shape is chosen per lesson, as CICD_SHAPES, KUB_SHAPES and OPS_SHAPES do,
 * from capabilities that exist; the blueprint's case-study-board, decision-simulation, cost-calculator and pipeline-diagram
 * stay planned names. Case studies, IAM decisions, storage and cost tables are case-analysis scenarios (CA1, CA2, CA7–CA9;
 * CASE_STAGES_BUILT); the VPC is a network-protocol packet journey (subnet, route table and firewall tasks); the managed
 * database and disaster recovery lessons are the database island's architecture-diagram (DB19's backup, replication and
 * failover simulations). The virtual machine and Terraform lessons need terminal engine stages of their own:
 * E41 cloud (a made-up provider's CLI over a simulated account), E42 terraform (an HCL subset with init, plan, apply and
 * destroy against it) and E43 tf-state (remote state, locking, modules, import); CLD14 uses the restore simulation's
 * recovery time and choice of a plan (RTO); the capstone CLD15 uses E44 tf-network (networks, security groups, a load balancer, a database) in its terminal and that choice of a plan (RTO) in its last stage. A lesson whose stages are not in CLOUD_STAGES_BUILT, or a lesson without a row, is refused.
 */
type CloudShape = { blueprint: string; activity: LessonActivity; capabilities: LessonCapability[]; visualization: VisualizationType; stages: readonly string[] };
const board = (blueprint: string, stages: string[], activity: LessonActivity = 'case-analysis'): CloudShape =>
  ({ blueprint, activity, capabilities: ['case-analysis'], visualization: 'none', stages });
const cloudTerminal = (blueprint: string, stages: string[]): CloudShape =>
  ({ blueprint, activity: 'terminal-sim', capabilities: ['terminal'], visualization: 'none', stages });
export const CLD_SHAPES: Readonly<Record<string, CloudShape>> = {
  CLD01: board('case-study-board', ['CA1', 'CA7']),
  CLD02: board('architecture-diagram', ['CA1', 'CA2', 'CA7']),
  CLD03: cloudTerminal('deployment-simulator', ['E7', 'E8', 'E41']),
  CLD04: { blueprint: 'architecture-diagram', activity: 'packet-journey', capabilities: ['network-protocol'], visualization: 'none', stages: [] },
  CLD05: board('decision-simulation', ['CA1', 'CA2', 'CA9']),
  CLD06: board('cost-calculator', ['CA1', 'CA2', 'CA7', 'CA8']),
  CLD07: { blueprint: 'architecture-diagram', activity: 'architecture-diagram', capabilities: ['architecture-diagram', 'network-protocol'], visualization: 'none', stages: [] },
  CLD08: board('case-study-board', ['CA1', 'CA2']),
  CLD09: cloudTerminal('pipeline-diagram', ['E41', 'E42']),
  CLD10: cloudTerminal('deployment-simulator', ['E41', 'E42']),
  CLD11: cloudTerminal('deployment-simulator', ['E42', 'E43']),
  CLD12: board('case-study-board', ['CA1', 'CA2', 'CA9']),
  CLD13: board('cost-calculator', ['CA1', 'CA7', 'CA8', 'CA9'], 'kpi-dashboard'),
  CLD14: { blueprint: 'decision-simulation', activity: 'architecture-diagram', capabilities: ['architecture-diagram'], visualization: 'none', stages: ['RTO'] },
  CLD15: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['terminal', 'architecture-diagram', 'visualization'], visualization: 'challenge-stages', stages: ['E41', 'E42', 'E43', 'E44', 'RTO'] },
};
/** The cloud stages (CLD0_CLOUD_CAPABILITY.md §4) that exist: E41 (CLD-2), E42 (CLD-4), E43 (CLD-5), E44 (CLD-6) and the restore simulation's recovery time and choice of a plan (RTO, CLD-6). */
export const CLOUD_STAGES_BUILT: readonly string[] = ['E41', 'E42', 'E43', 'E44', 'RTO'];
const CLOUD_STAGE = /^(E4[1-4]|RTO)$/;
export function cloudFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== 'cloud-infrastructure') throw new Error(`${lessonId} is not a cloud infrastructure lesson of the blueprint`);
  const s = CLD_SHAPES[lessonId];
  if (!s || s.blueprint !== b.activity) throw new Error(`${lessonId}: no cloud-infrastructure lesson shape for the blueprint activity ${b.activity}`);
  const engine = s.stages.filter(x => CLOUD_STAGE.test(x) && !CLOUD_STAGES_BUILT.includes(x));
  if (engine.length) throw new Error(`${lessonId}: the cloud stage ${engine.join(', ')} is not built yet`);
  const caseStages = s.stages.filter(x => /^CA\d+$/.test(x) && !CASE_STAGES_BUILT.includes(x));
  if (caseStages.length) throw new Error(`${lessonId}: the case-analysis stage ${caseStages.join(', ')} is not built yet`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: s.visualization,
    status: 'complete', version: '1.0.0', activity: s.activity, capabilities: [...s.capabilities], blueprintId: lessonId };
}
/**
 * SA-0a (2026-12-04): a lesson of the systems-analysis island (系統分析與設計島) written from its blueprint outline (slug,
 * title, objectives, concepts, difficulty, prerequisites), docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §3. The shape
 * is chosen per lesson, as CICD_SHAPES and KUB_SHAPES do, because one blueprint activity needs different tools in
 * different lessons (decision-simulation is a decision table in SA02 and feasibility arithmetic in SA03). SA01–SA05 are
 * mapped, all on case-analysis: SA01's process-model is ordering and classifying (drawn, it would be a straight line),
 * SA02 and SA03's decision-simulation is the case-analysis activity, SA04 and SA05 keep requirements-board. `stages` are
 * the case-analysis engine stages (CA1–CA6) a lesson needs; a stage not in CASE_STAGES_BUILT, or of a capability not built
 * at all (model-diagram's MD1–MD6), stops the builder. SA06–SA20 wait for the product owner's decisions (§14.1) and for
 * model-diagram: each is one more row here, and `optional` (†) is added with `withOptional`.
 * MD1 (SA-0b, 2026-12-06): model-diagram's core and use-case notation are built (MODEL_STAGES_BUILT), so SA06 (use-case
 * modeling) has its row: uml-designer on model-diagram for the use-case diagram and case-analysis (CA1) for the use-case
 * description's flows. SA07 on need MD2–MD6 and stay without rows; program-code pairing (†) comes with MD3 (§14.1a, 1).
 * SA-2a (2026-12-06) publishes SA06. MD2 (2026-12-09) builds the process notations, so SA07 (process modeling) has its
 * row: process-model on model-diagram alone. MD3 (2026-12-11) builds class diagrams and lets program-code pair with
 * model-diagram and case-analysis, so SA08 (class diagrams) has its row, with program-code as its †. MD4 (2026-12-11)
 * builds sequence diagrams, so SA09 has its row. MD5 (2026-12-11) builds activity diagrams and state machines, so SA10
 * has its row; SA11 (design principles) has one on MD3 with its †, and needs nothing more. MD6 (2026-12-12) builds
 * architecture diagrams, so SA12 has its row. CA6 (2026-12-12) builds schedules, for SA17; SA-5 and SA-6 (2026-12-12)
 * map SA17–SA19 and the capstone SA20, so every lesson of the island has its row.
 */
type SaShape = { blueprint: string; activity: string; capabilities: LessonCapability[]; optional?: LessonCapability[]; visualization: VisualizationType; stages: readonly string[] };
const caseLesson = (blueprint: string, activity: string, stages: string[]): SaShape => ({ blueprint, activity, capabilities: ['case-analysis'], visualization: 'none', stages });
export const SA_SHAPES: Readonly<Record<string, SaShape>> = {
  SA01: caseLesson('process-model', 'case-analysis', ['CA1']),
  SA02: caseLesson('decision-simulation', 'case-analysis', ['CA1', 'CA2']),
  SA03: caseLesson('decision-simulation', 'case-analysis', ['CA1', 'CA3']),
  SA04: caseLesson('requirements-board', 'requirements-board', ['CA1']),
  SA05: caseLesson('requirements-board', 'requirements-board', ['CA1']),
  SA06: { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', stages: ['MD1', 'CA1'] },
  // MD2 (2026-12-09): process modeling, a BPMN diagram with lanes and a DFD context diagram with its level-1 decomposition.
  SA07: { blueprint: 'process-model', activity: 'process-model', capabilities: ['model-diagram'], visualization: 'none', stages: ['MD1', 'MD2'] },
  // MD3 (2026-12-11): class diagrams; † the same classes in four languages (SA-2c publishes SA08 with it).
  SA08: { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], optional: ['program-code'], visualization: 'none', stages: ['MD1', 'MD3'] },
  // MD4 (2026-12-11): sequence diagrams beside a class diagram (MD3); SA-2c publishes SA09.
  SA09: { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], visualization: 'none', stages: ['MD1', 'MD3', 'MD4'] },
  // MD5 (2026-12-11): an activity diagram (MD2's flow core) and a state machine; † the state machine in code. Mapped, not written.
  SA10: { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], optional: ['program-code'], visualization: 'none', stages: ['MD1', 'MD2', 'MD5'] },
  // SA-3 (2026-12-11): the design principles are a program lesson (the refactoring exercise in four languages) with its † (§14.1a, 1), class diagrams on MD3.
  SA11: { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram', 'program-code'], visualization: 'none', stages: ['MD1', 'MD3'] },
  // MD6 (2026-12-12): architecture diagrams, one style at a time, and a weighted comparison of styles (CA1). The blueprint's architecture-diagram is the uml-designer activity here.
  SA12: { blueprint: 'architecture-diagram', activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', stages: ['MD1', 'MD6', 'CA1'] },
  // SA-4 (2026-12-12): the design patterns, a program lesson like SA11 with its † (§14.1a, 1); its class diagrams (MD3) also ask what a change affects (MD6).
  SA13: { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram', 'program-code'], visualization: 'none', stages: ['MD1', 'MD3', 'MD6'] },
  // SA-4 (2026-12-12): the case study of a form: classifying, a severity decision table (CA2), contrast (CA4), and a user's flow as an activity diagram (MD5).
  SA14: { blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'model-diagram'], visualization: 'none', stages: ['CA1', 'CA2', 'CA4', 'MD1', 'MD2', 'MD5'] },
  // SA-4 (2026-12-12): C4's context and container diagrams (MD6), decision records and reviews (CA1). As SA12, the blueprint's architecture-diagram is the uml-designer activity here.
  SA15: { blueprint: 'architecture-diagram', activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', stages: ['MD1', 'MD6', 'CA1'] },
  // SA-4 (2026-12-12): testing, a program lesson with the conditional-branch visualization and its † case-analysis (§14.1a, 1) on CA1 and CA2. CA5 (coverage computed by the engine) is not built; its exercise is a matrix.
  SA16: { blueprint: 'conditional-branch', activity: 'case-analysis', capabilities: ['case-analysis', 'program-code'], visualization: 'conditional-branch', stages: ['CA1', 'CA2'] },
  // SA-5 (2026-12-12): planning a project, all on case-analysis: schedules and velocity (CA6), classifying and ordering (CA1), a risk's exposure (CA7).
  SA17: caseLesson('decision-simulation', 'case-analysis', ['CA1', 'CA6', 'CA7']),
  // SA-5 (2026-12-12): going live: conversion strategies, data conversion and the table for going back (CA2). Not the DevOps island's deployment simulator (§14.1a, 4); the lesson points to it.
  SA18: caseLesson('deployment-simulator', 'case-analysis', ['CA1', 'CA2', 'CA7']),
  // SA-5 (2026-12-12): maintenance, a program lesson with case-analysis beside it like SA16 (§14.1a, 1): impact as a matrix (CA1), technical debt (CA7).
  SA19: { blueprint: 'decision-simulation', activity: 'case-analysis', capabilities: ['case-analysis', 'program-code'], visualization: 'none', stages: ['CA1', 'CA7'] },
  // SA-6 (2026-12-12): the capstone (challenge-stages, as IXD14): one system in five stages, every kind of UML diagram but the class diagram drawn by the learner.
  SA20: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['model-diagram', 'case-analysis', 'visualization'], visualization: 'challenge-stages', stages: ['MD1', 'MD3', 'MD4', 'MD5', 'MD6', 'CA1'] },
};
/**
 * The case-analysis engine stages that exist (SA0 §7): CA1 (core), CA2 (decision tables) and CA3 (finance), built in SA-0a;
 * MIS-3a (2026-12-06, MIS0_CASE_ANALYSIS_CAPABILITY.md §14) adds CA7 (derived columns and aggregates), CA8 (charts) and CA9
 * (data-quality rules); UI-3 (2026-12-06, UI0_DESIGN_LAB_CAPABILITY.md "CA4 對比查詢") adds CA4 (the contrast query and
 * colour columns, for UI10 and later SA14); MIS-4a (2026-12-09, MIS0 §16) adds CA10 (the supply-chain cycle simulation);
 * CA6 (2026-12-12, SA0 §28) adds schedules (the critical path method) and a team's velocity, for SA17.
 * Shared by the SA, MIS and UI islands (CA4–CA6 are SA's names, CA7–CA11 MIS's; CA5 is not built).
 */
export const CASE_STAGES_BUILT: readonly string[] = ['CA1', 'CA2', 'CA3', 'CA4', 'CA6', 'CA7', 'CA8', 'CA9', 'CA10', 'CA11'];
/**
 * The model-diagram engine stages that exist (SA0 §7): MD1 (the core and the use-case notation), built in SA-0b; MD2 (the
 * flow core, BPMN with pools and lanes, DFD with levels and balancing, the layered layout), built 2026-12-09; MD3 (class
 * diagrams: members, multiplicities, the class grid; program-code pairing), built 2026-12-11; MD4 (sequence diagrams:
 * control and replies, fragments, scenarios, the class diagram beside), built 2026-12-11; MD5 (activity diagrams, and
 * state machines that run), built 2026-12-11; MD6 (architecture diagrams: styles, C4's context and container views,
 * what a change affects), built 2026-12-12.
 */
export const MODEL_STAGES_BUILT: readonly string[] = ['MD1', 'MD2', 'MD3', 'MD4', 'MD5', 'MD6', 'MD7'];
/**
 * The engine stages of each capability a systems-analysis lesson may need, and which of them are built. MIS-0:
 * case-analysis stages go to two digits (CA10, CA11 in MIS0_CASE_ANALYSIS_CAPABILITY.md §5), which the pattern accepts;
 * SA's own rows are unchanged. MD1: model-diagram's built stages are MODEL_STAGES_BUILT.
 */
const SA_STAGE_FAMILIES: readonly { pattern: RegExp; capability: LessonCapability; built: readonly string[] }[] = [
  { pattern: /^CA\d+$/, capability: 'case-analysis', built: CASE_STAGES_BUILT },
  { pattern: /^MD\d$/, capability: 'model-diagram', built: MODEL_STAGES_BUILT },
];
export function saFromBlueprint(lessonId: string, summary: string, minutes: number, withOptional = false): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== 'systems-analysis') throw new Error(`${lessonId} is not a systems analysis and design lesson of the blueprint`);
  const s = SA_SHAPES[lessonId];
  if (!s || s.blueprint !== b.activity) throw new Error(`${lessonId}: no systems-analysis lesson shape for the blueprint activity ${b.activity}`);
  if (!(LESSON_ACTIVITIES as readonly string[]).includes(s.activity)) throw new Error(`${lessonId}: the ${s.activity} activity is not registered yet`);
  for (const stage of s.stages) {
    const family = SA_STAGE_FAMILIES.find(f => f.pattern.test(stage));
    if (!family) throw new Error(`${lessonId}: unknown engine stage ${stage}`);
    if (!family.built.includes(stage)) throw new Error(`${lessonId}: the ${family.capability} stage ${stage} is not built yet (the lesson needs ${s.stages.join(', ')})`);
  }
  if (withOptional && !s.optional) throw new Error(`${lessonId} has no optional capability`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: s.visualization,
    status: 'complete', version: '1.0.0', activity: s.activity as LessonActivity,
    capabilities: withOptional ? [...s.capabilities, ...s.optional!] : [...s.capabilities], blueprintId: lessonId };
}
/**
 * MIS-0 (2026-12-04): a lesson of the information-systems island (管理資訊系統島) written from its blueprint outline
 * (slug, title, objectives, concepts, difficulty, prerequisites), docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §3.
 * The island reuses SA's case-analysis capability (no new capability or activity), and the shape is chosen per lesson as
 * SA_SHAPES does, because one blueprint activity needs different tools in different lessons (decision-simulation is a
 * decision table in MIS03, a supply-chain run in MIS10 and expected values in MIS13). MIS01–MIS03 are mapped: built
 * stages only (CA1–CA3) and no product owner's decision. MIS04 and MIS05 were mapped in MIS-2, after the decision to
 * teach MIS04's process models as step tables without drawings (§9.1a). MIS-3a (2026-12-06, §14) built CA7, CA8 and
 * CA9 and registered kpi-dashboard (on case-analysis), so MIS06–MIS09 have rows: MIS06's data-explorer is the
 * case-analysis activity (the name is the machine-learning island's too, §4.3), MIS07 and MIS09 are kpi-dashboard, and
 * MIS08's process-model is step tables like MIS04 (BPMN with MD2). MIS-4a (2026-12-09) built CA10 and the warehouse
 * dataset: MIS10–MIS14 have rows (MIS11 is sql and er-diagram, the database island's pair). MIS-4a (2026-12-12, MIS0
 * §19) adds MIS15–MIS16 on built stages; MIS-4b (MIS0 §21) adds MIS17–MIS19 with CA11; MIS-5 (MIS0 §22) adds MIS20, the capstone; each lesson is one more row here. A stage not in CASE_STAGES_BUILT, or of model-diagram not in MODEL_STAGES_BUILT (MD1–MD5), stops the builder.
 * MIS-BPMN (2026-12-09): MIS04 and MIS08 add model-diagram (MD1, MD2) for their BPMN diagrams, as version 1.1.0.
 */
type MisShape = { blueprint: string; activity: string; capabilities: LessonCapability[]; optional?: LessonCapability[]; visualization: VisualizationType; stages: readonly string[] };
const misLesson = (blueprint: string, stages: string[], activity = 'case-analysis'): MisShape => ({ blueprint, activity, capabilities: ['case-analysis'], visualization: 'none', stages });
export const MIS_SHAPES: Readonly<Record<string, MisShape>> = {
  MIS01: misLesson('case-study-board', ['CA1']),
  MIS02: misLesson('case-study-board', ['CA1']),
  MIS03: misLesson('decision-simulation', ['CA1', 'CA2']),
  // MIS-2 (2026-12-06): the product owner approved publishing MIS04 with step tables (swimlane columns, ordering,
  // decision tables) before the diagram capability exists; BPMN drawings were tracked follow-up work (MD2).
  // MIS-BPMN (2026-12-09, 1.1.0): + model-diagram (MD1, MD2) for the BPMN example and exercise; the activity stays case-analysis
  // (the case exercises come first and the lesson's place on the paths does not move).
  MIS04: { ...misLesson('process-model', ['CA1', 'CA2', 'MD1', 'MD2']), capabilities: ['case-analysis', 'model-diagram'] },
  MIS05: misLesson('cost-calculator', ['CA1', 'CA2']),
  // MIS-3a (2026-12-06): data quality (CA7 derived columns, CA9 rules), e-commerce dashboards (CA7, CA8 charts), ERP's
  // processes as step tables (as MIS04; BPMN waits for MD2) and CRM's RFM segments (CA2 decision tables, CA7, CA8).
  MIS06: misLesson('data-explorer', ['CA1', 'CA7', 'CA9']),
  MIS07: misLesson('kpi-dashboard', ['CA1', 'CA7', 'CA8'], 'kpi-dashboard'),
  // MIS-BPMN (2026-12-09, 1.1.0): + model-diagram (MD1, MD2) for BPMN, as MIS04.
  MIS08: { ...misLesson('process-model', ['CA1', 'CA2', 'MD1', 'MD2']), capabilities: ['case-analysis', 'model-diagram'] },
  MIS09: misLesson('kpi-dashboard', ['CA1', 'CA2', 'CA7', 'CA8'], 'kpi-dashboard'),
  // MIS-4a (2026-12-09, MIS0 §16): CA10 is built and the SQL dataset warehouse (with the hidden warehouse-b) exists, so
  // MIS10–MIS14 have rows (§3.1): the supply-chain run (CA10, its summary charted with CA8, safety stock with CA7);
  // MIS11 on the database island's sql and er-diagram (a star schema, OLAP queries on warehouse; case-analysis is not
  // paired with sql, the product owner's decision §9.1a, 2); BI dashboards; DSS what-if, sensitivity and expected values
  // (CA2, CA7); IT governance's RACI matrix and service ratios (CA7).
  MIS10: misLesson('decision-simulation', ['CA1', 'CA7', 'CA8', 'CA10']),
  MIS11: { blueprint: 'sql-playground', activity: 'sql-playground', capabilities: ['sql', 'er-diagram'], visualization: 'none', stages: [] },
  MIS12: misLesson('kpi-dashboard', ['CA1', 'CA7', 'CA8'], 'kpi-dashboard'),
  MIS13: misLesson('decision-simulation', ['CA1', 'CA2', 'CA7']),
  MIS14: misLesson('case-study-board', ['CA1', 'CA7']),
  // MIS-4a (2026-12-12, MIS0 §19): information security (a 5 × 5 risk matrix as a CA2 decision table looked up by a CA7
  // rule column, SLE, ALE and controls' net benefit as CA7 columns, the grid charted with CA8) and privacy, ethics and
  // regulation (CA1 classification, a field × purpose matrix, CA2 the company's own policy table); no new stage.
  MIS15: misLesson('decision-simulation', ['CA1', 'CA2', 'CA7', 'CA8']),
  MIS16: misLesson('case-study-board', ['CA1', 'CA2']),
  // MIS-4b (2026-12-12, MIS0 §21): IT project portfolios (each candidate's cash flow on CA3 with CA7 finance columns, CA11's
  // portfolio under a budget, the stop-loss policy as a CA2 table), digital transformation (a roadmap in order, the
  // communication rules as a CA2 table, downtime as CA7 growth and a CA8 chart) and the success and failure cases
  // (CA1 classification and order, a survey ranked by the average of a dimension, CA7).
  MIS17: misLesson('cost-calculator', ['CA1', 'CA2', 'CA3', 'CA7', 'CA11']),
  MIS18: misLesson('case-study-board', ['CA1', 'CA2', 'CA7', 'CA8']),
  MIS19: misLesson('case-study-board', ['CA1', 'CA7']),
  // MIS-5 (MIS0 §19, §22): the capstone, as SA20: five stages (challenge-stages) on stages that are all built; a later
  // stage starts from an earlier one's result.
  MIS20: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['case-analysis', 'visualization'], visualization: 'challenge-stages', stages: ['CA1', 'CA2', 'CA3', 'CA7', 'CA8', 'CA11'] },
};
/** The stage families of an information-systems lesson: the same as SA's (case-analysis CA1–CA11, model-diagram MD2 for the † of MIS04 and MIS08). */
const MIS_STAGE_FAMILIES = SA_STAGE_FAMILIES;
export function misFromBlueprint(lessonId: string, summary: string, minutes: number, withOptional = false): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== 'information-systems') throw new Error(`${lessonId} is not a management information systems lesson of the blueprint`);
  const s = MIS_SHAPES[lessonId];
  if (!s || s.blueprint !== b.activity) throw new Error(`${lessonId}: no information-systems lesson shape for the blueprint activity ${b.activity}`);
  if (!(LESSON_ACTIVITIES as readonly string[]).includes(s.activity)) throw new Error(`${lessonId}: the ${s.activity} activity is not registered yet`);
  for (const stage of s.stages) {
    const family = MIS_STAGE_FAMILIES.find(f => f.pattern.test(stage));
    if (!family) throw new Error(`${lessonId}: unknown engine stage ${stage}`);
    if (!family.built.includes(stage)) throw new Error(`${lessonId}: the ${family.capability} stage ${stage} is not built yet (the lesson needs ${s.stages.join(', ')})`);
  }
  if (withOptional && !s.optional) throw new Error(`${lessonId} has no optional capability`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: s.visualization,
    status: 'complete', version: '1.0.0', activity: s.activity as LessonActivity,
    capabilities: withOptional ? [...s.capabilities, ...s.optional!] : [...s.capabilities], blueprintId: lessonId };
}
/**
 * UI-0c (2026-12-06): a lesson of the ui-design island (UI 設計島) written from its blueprint outline (slug, title,
 * objectives, concepts, difficulty, prerequisites), docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md §2. The island is taught
 * on web-code pages whose design values the learner sets (W18's control panel) and whose rendering is measured (W15, W16),
 * so the shape is chosen per lesson as SA_SHAPES and MIS_SHAPES do: the blueprint's case-study-board is a page to repair
 * here (dom-explorer), visual-hierarchy is its own activity, grid-playground keeps the standalone lab. `stages` are the
 * numbered web-code engine stages a lesson needs (older ones it leans on, such as W7's widths and resize, included);
 * `optional` (the † of §2.1, approved by the product owner: §6.2a item 1) is case-analysis, added with `withOptional`, and
 * `optionalStages` are the stages it needs. `modes` are the W18 design modes the lesson is meant to declare in its
 * `content.webCode.modes` (§6.2a item 2: introductory lessons use the visual controls with the generated CSS shown and
 * collapsible; the intermediate ones also read the annotated CSS; from UI12 on, §3.5 and the UI-0c record let learners
 * who know CSS edit the generated CSS: `advanced`). UI01–UI15 are mapped and published: the island is complete (UI-2b: UI08's † part needed CA4,
 * built since UI-3, and is not written: `withOptional` is false; UI-3: UI10, case-analysis first on CA1 and CA4 with its
 * † web-code page on W15 and W18, and UI11 with its † part; UI-4: UI12 on W17's forced states, UI13 and UI14 with its †
 * part, the first lessons on `intermediate` and `advanced`; UI-5: UI15, the capstone on challenge-stages, five panel stages
 * on W4, W7 and W15–W18, with its † case part). A stage not built (W6, which was never
 * built, or a CA stage not in CASE_STAGES_BUILT) stops the builder.
 */
type UiShape = { blueprint: string; activity: string; capabilities: LessonCapability[]; optional?: LessonCapability[]; visualization: VisualizationType;
  stages: readonly string[]; optionalStages?: readonly string[]; modes: readonly WebDesignMode[] };
const page = (blueprint: string, stages: string[], modes: WebDesignMode[], activity = 'dom-explorer'): UiShape =>
  ({ blueprint, activity, capabilities: ['web-code'], visualization: 'none', stages, modes });
/** † (§2.1): the lesson may add case-analysis exercises (CA1: classify, order) beside its pages. */
const withCase = (s: UiShape): UiShape => ({ ...s, optional: ['case-analysis'], optionalStages: ['CA1'] });
export const UI_SHAPES: Readonly<Record<string, UiShape>> = {
  UI01: withCase(page('case-study-board', ['W16', 'W18'], ['beginner'])),
  // UI-2b: + W9, as UI05: its exercise ui02-x-path has a `box` check with `op: 'max'` (W9; stages are what a lesson needs).
  UI02: withCase(page('visual-hierarchy', ['W7', 'W9', 'W15', 'W16', 'W18'], ['beginner'], 'visual-hierarchy')),
  UI03: withCase(page('visual-hierarchy', ['W16', 'W18'], ['beginner'], 'visual-hierarchy')),
  UI04: page('case-study-board', ['W16', 'W18'], ['beginner']),
  // UI-2b: + W9, as UI02: its exercise ui05-x-sidebar has a `box` check with `op: 'max'` (W9).
  UI05: page('grid-playground', ['W7', 'W9', 'W16', 'W18'], ['beginner', 'intermediate']),
  // UI-2a: + W7, as UI02 and UI05: UI06's measure example and exercise use a viewport, preview widths and `resize`.
  UI06: page('case-study-board', ['W7', 'W16', 'W18'], ['beginner']),
  // UI-2b: + W9 for its `box` checks with `op` (a price on one line, a URL inside its column); its keyword controls are
  // W18 (W18b extended W18 and has no stage id of its own).
  UI07: page('case-study-board', ['W9', 'W15', 'W18'], ['beginner', 'intermediate']),
  // UI-2b: colour in HSL (W15 `color`, `contrast`; W16 `rank`, `distinct`). The † part (relative luminance and contrast
  // ratios) needs CA4, which was not built then (it is since UI-3), and is not written: UI08 is published without it
  // (`withOptional` false); UI10 teaches them.
  UI08: { ...page('color-contrast', ['W15', 'W16', 'W18'], ['beginner']), optional: ['case-analysis'], optionalStages: ['CA1', 'CA4'] },
  UI09: page('color-contrast', ['W15', 'W16', 'W18'], ['beginner', 'intermediate']),
  // UI-3: contrast and readability, case-analysis first (CA1 and CA4, the contrast query); the † is a web-code page on W15
  // and the W18 panel, so W18 is in `optionalStages` and `modes` are the † page's.
  UI10: { blueprint: 'color-contrast', activity: 'case-analysis', capabilities: ['case-analysis'], optional: ['web-code'], visualization: 'none', stages: ['CA1', 'CA4'], optionalStages: ['W15', 'W18'], modes: ['beginner', 'intermediate'] },
  UI11: withCase(page('case-study-board', ['W5', 'W15', 'W16', 'W18'], ['beginner', 'intermediate'])),
  UI12: page('case-study-board', ['W5', 'W15', 'W16', 'W17', 'W18'], ['intermediate', 'advanced']),
  UI13: page('color-contrast', ['W4', 'W15', 'W16', 'W18'], ['intermediate', 'advanced'], 'dom-explorer'),
  UI14: withCase(page('case-study-board', ['W5', 'W7', 'W15', 'W16', 'W18'], ['intermediate', 'advanced'])),
  // UI-5: the capstone, written with its lesson. challenge-stages (activity and visualization, as RWD12) on five W18 panel
  // exercises: W4 (a `click` that switches the theme), W7 (widths and `resize`), W15, W16, W17 (forced states); the † is
  // case-analysis on CA1 (a classify and a matrix).
  UI15: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['web-code', 'visualization'], visualization: 'challenge-stages', stages: ['W4', 'W7', 'W15', 'W16', 'W17', 'W18'], optional: ['case-analysis'], optionalStages: ['CA1'], modes: ['intermediate', 'advanced'] },
};
/**
 * The web-code engine stages that exist (WEB0_WEB_CODE_CAPABILITY.md §9): W1–W5 and W7–W14 (W6, a load timeline model,
 * was never built), and UI-0's W15 (colour checks), W16 (layout checks), W17 (forced element states, for UI12) and W18
 * (the design control panel).
 */
export const WEB_STAGES_BUILT: readonly string[] = ['W1', 'W2', 'W3', 'W4', 'W5', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13', 'W14', 'W15', 'W16', 'W17', 'W18'];
/** The engine stages of each capability a UI design lesson may need: web-code's W stages, case-analysis's CA stages (CA4, contrast, built in UI-3). IXD-0: an interaction design lesson's too. */
const UI_STAGE_FAMILIES: readonly { pattern: RegExp; capability: LessonCapability; built: readonly string[] }[] = [
  { pattern: /^W\d+$/, capability: 'web-code', built: WEB_STAGES_BUILT },
  { pattern: /^CA\d+$/, capability: 'case-analysis', built: CASE_STAGES_BUILT },
];
/**
 * UI-0c's builder, shared since IXD-0 (2026-12-07) by the islands taught on the design panel with case-analysis beside
 * it (ui-design and interaction-design; DSY-1: design-systems; UX-1: ux-research, whose first lessons have no panel): the lesson's row in `shapes` matches its blueprint activity, names a
 * registered activity and needs only built stages of UI_STAGE_FAMILIES (the optional part's only when it is added).
 * `what` names the island's lessons in the messages ("a UI design"). uiFromBlueprint's answers and messages are the
 * ones it gave before (tests/ui-capability.test.ts asserts them word for word).
 */
function designFromBlueprint(island: 'ui-design' | 'ux-research' | 'interaction-design' | 'design-systems', what: string, shapes: Readonly<Record<string, UiShape>>,
  lessonId: string, summary: string, minutes: number, withOptional: boolean, families = UI_STAGE_FAMILIES): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== island) throw new Error(`${lessonId} is not ${what} lesson of the blueprint`);
  const s = shapes[lessonId];
  if (!s || s.blueprint !== b.activity) throw new Error(`${lessonId}: no ${island} lesson shape for the blueprint activity ${b.activity}`);
  if (!(LESSON_ACTIVITIES as readonly string[]).includes(s.activity)) throw new Error(`${lessonId}: the ${s.activity} activity is not registered yet`);
  if (withOptional && !s.optional) throw new Error(`${lessonId} has no optional capability`);
  // The optional part's stages count only when it is added.
  const needs = withOptional ? [...s.stages, ...s.optionalStages ?? []] : s.stages;
  for (const stage of needs) {
    const family = families.find(f => f.pattern.test(stage));
    if (!family) throw new Error(`${lessonId}: unknown engine stage ${stage}`);
    if (!family.built.includes(stage)) throw new Error(`${lessonId}: the ${family.capability} stage ${stage} is not built yet (the lesson needs ${needs.join(', ')})`);
  }
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization: s.visualization,
    status: 'complete', version: '1.0.0', activity: s.activity as LessonActivity,
    capabilities: withOptional ? [...s.capabilities, ...s.optional!] : [...s.capabilities], blueprintId: lessonId };
}
export function uiFromBlueprint(lessonId: string, summary: string, minutes: number, withOptional = false): Outline {
  return designFromBlueprint('ui-design', 'a UI design', UI_SHAPES, lessonId, summary, minutes, withOptional);
}
/**
 * IXD-0 (2026-12-07): a lesson of the interaction-design island (互動設計島) written from its blueprint outline,
 * docs/curriculum/IXD0_INTERACTION_DESIGN_CAPABILITY.md. The island's declared capability ("case-analysis + a11y
 * checks") is the pairing UI-0c built for it (UI0_DESIGN_LAB_CAPABILITY.md, UI-0c 實作紀錄 §2.4): a page the learner
 * repairs with the W18 panel, checked by W5's accessibility checks and W15/W16's design checks, and case exercises (CA1,
 * CA2) beside it. Unlike UI's † rows, case-analysis is a main capability here (IXD0_READINESS_AUDIT.md §2), so no row has
 * an `optional` part. The shape, the stage families and the builder are UI's (designFromBlueprint, UI_STAGE_FAMILIES);
 * `modes` follow the same rule: a Beginner lesson ['beginner'], an Intermediate one ['beginner', 'intermediate'].
 * IXD-1a (2026-12-07): IXD01–IXD03 are written on the beginner panel and case-analysis, with no HTML-level change.
 * IXD-1b setup (2026-12-08): the product owner approved D1 and D2 (docs/curriculum/IXD2_CURRICULUM_AUDIT.md §1). D1: IXD
 * learners may edit HTML in a progressive model: beginner, the visual controls with no HTML to edit; intermediate, the
 * controls with the page's HTML readable; advanced, the relevant HTML fragment edited in the editor (W18c, a design
 * `{ mode: 'advanced', edit: 'html' }`: index.html only, the page's styles and script fixed, the same sandboxed frame);
 * challenge, an independent implementation against interaction requirements (the capstone). HTML editing serves
 * semantics, native controls, names and labels, keyboard and focus, states, ARIA and form feedback; native HTML before
 * ARIA; never a whole document from scratch. So a row's `modes` now add `advanced` where the lesson edits markup. D2:
 * IXD11 follows the system's prefers-reduced-motion by default and offers a clearly labelled page-level simulation
 * (`data-motion`) that changes no system setting and that reset returns to following the system; it needs no new
 * stage. Every IXD lesson has its row (IXD06–IXD14 added here, on built stages); IXD08, IXD12 and IXD13 are
 * case-analysis first (IXD12's pages are fixed examples, no modes); the blueprint's mobile-nav-sim (IXD07) and
 * a11y-checker (IXD08, IXD09) map as the web islands map them, to dom-explorer (or case-analysis); the capstone IXD14 is
 * challenge-stages, as UI15. No activity is registered.
 * IXD-1b (2026-12-08): IXD04 and IXD05 are written on their rows, unchanged: beginner and intermediate panels, the
 * advanced HTML fragment (W18c) and case exercises (CA1, CA2).
 * IXD-2 (2026-12-08): IXD06–IXD10 are written on their rows, unchanged: IXD06, IXD07 and IXD09 on beginner and
 * intermediate panels with an advanced HTML fragment (W18c); IXD08 case-analysis first with a beginner panel and an
 * advanced HTML fragment; IXD10 on beginner and intermediate panels only.
 * IXD-3 (2026-12-08): IXD11–IXD13 are written on their rows, unchanged: IXD11 on beginner and intermediate panels, its
 * moving pages on D2's model (the system's preference by default, the labelled page-level simulation, a reset that
 * follows the system again); IXD12 case-analysis first with two fixed pages and no modes; IXD13 case-analysis first
 * with an advanced HTML fragment (W18c) and a fixed page.
 * IXD-4 (2026-12-08): IXD14, the capstone, is written on its row, unchanged: challenge-stages in five stages, an
 * intermediate panel, an advanced HTML fragment (W18c) and a challenge (the learner's HTML fragment and CSS against
 * interaction requirements, the page's script fixed), beside a CA1 matrix and a classify read with a CA2 decision table.
 * Every IXD lesson is written: the island is complete.
 */
type IxdShape = UiShape;
/** A page to repair with case exercises beside it: both capabilities are the lesson's own (no †). */
const ixdPage = (stages: string[], modes: WebDesignMode[]): IxdShape =>
  ({ blueprint: 'case-study-board', activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], visualization: 'none', stages, modes });
export const IXD_SHAPES: Readonly<Record<string, IxdShape>> = {
  // Affordances, signifiers and feedback: the page's own feedback after a click (W1), roles (W5), links not by colour
  // alone and contrast (W15, W16 distinct), consistent signifiers through tokens (W18), the pressed state (W17, built
  // since UI-4); a matrix "looks operable × is operable" (CA1).
  IXD01: ixdPage(['W1', 'W5', 'W15', 'W16', 'W17', 'W18', 'CA1'], ['beginner']),
  // Mental models and consistency: the same action looks the same (W16 same) through the panel; internal and external
  // consistency classified (CA1). IXD-1a (2026-12-07): written with W1 (the page's script after a click), W5 (link and
  // button roles observed) and W15 (contrast) as well.
  IXD02: ixdPage(['W1', 'W5', 'W15', 'W16', 'W18', 'CA1'], ['beginner']),
  // Prototyping fidelity, case-analysis first: fidelity chosen from the question to answer (CA2's decision table), hotspot
  // × target screen with no dead end and the screens' order (CA1); a clickable prototype as a fixed example page (W1),
  // no panel: no modes.
  IXD03: { blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'], visualization: 'none', stages: ['CA1', 'CA2', 'W1'], modes: [] },
  // Error prevention and messages: the error state not by colour alone, its text and the field's border contrast (W15,
  // W16), the focused field in error (W17); confirm or undo by reversibility × cost (CA2), messages that say the cause
  // and the fix (CA1). IXD-1b (D1): an advanced exercise ties the message to its field in the markup (aria-describedby,
  // aria-invalid after a submit, W1 and W5).
  IXD04: ixdPage(['W1', 'W5', 'W15', 'W16', 'W17', 'W18', 'CA1', 'CA2'], ['beginner', 'intermediate', 'advanced']),
  // Form design: labels (W5 label), preview widths (W7), an error message's distance from its field (W9 box from, op),
  // placeholder contrast and required not by colour alone (W15, W16), label alignment and one column (W16 align, rank);
  // fields kept or cut and when to validate (CA1, CA2). IXD-1b (D1): an advanced exercise on the form's markup (labels,
  // a fieldset's legend, native input types; W1 for a submit).
  IXD05: ixdPage(['W1', 'W5', 'W7', 'W9', 'W15', 'W16', 'W18', 'CA1', 'CA2'], ['beginner', 'intermediate', 'advanced']),
  // Loading, empty and progress states: the page's own states after a click, a wait on the virtual clock and a fetch
  // that is slow, fails or returns nothing (W1–W3); a progress bar against its track and the states told apart (W15,
  // W16), skeleton rows as tall as the loaded ones (W9 box); the indicator by wait × known progress (CA2). Advanced
  // (D1): the status region's markup (role="status", aria-busy; W5 attr, role).
  IXD06: ixdPage(['W1', 'W2', 'W3', 'W5', 'W9', 'W15', 'W16', 'W18', 'CA1', 'CA2'], ['beginner', 'intermediate', 'advanced']),
  // Navigation patterns (the blueprint's mobile-nav-sim, a page here, as RWD11 and MOB02): two widths (W7), the current
  // place not by colour alone and target sizes (W16), the pattern by destinations × frequency × device (CA2). Advanced
  // (D1): a menu button's markup (a native button, aria-expanded, aria-current; W1, W5).
  IXD07: { ...ixdPage(['W1', 'W5', 'W7', 'W9', 'W15', 'W16', 'W18', 'CA1', 'CA2'], ['beginner', 'intermediate', 'advanced']), blueprint: 'mobile-nav-sim' },
  // Accessibility principles, case-analysis first (as UI10): problems classified by POUR (CA1, a problem may belong to two
  // principles), criteria levels from a table (CA2); its pages observe names, roles and headings (W5) and measure what
  // can be measured (W15, W16): a beginner panel fix of "colour alone", and (D1) an advanced exercise giving controls
  // and images their names in the markup.
  IXD08: { blueprint: 'a11y-checker', activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'], visualization: 'none', stages: ['CA1', 'CA2', 'W1', 'W5', 'W15', 'W16', 'W18'], modes: ['beginner', 'advanced'] },
  // Keyboard and screen reader use (a11y-checker, a page here as WEB13, FE13 and MOB11): the focus outline in its forced
  // state (W17, its contrast and width), the visual order following the focus order (W16 rank, W5 tab, focus), names
  // and roles (W5); a focus order planned (CA1 order). Advanced (D1): native buttons for clickable divs, a skip link,
  // the DOM order (W5 tab, focus, name, role).
  IXD09: { ...ixdPage(['W1', 'W5', 'W15', 'W16', 'W17', 'W18', 'CA1'], ['beginner', 'intermediate', 'advanced']), blueprint: 'a11y-checker' },
  // Target size, Fitts's law and gestures: target sizes and spacing (W16 scale, W9 box), widths (W7), an alternative to
  // a drag that works (W9 pointer, W1 click, W5); difficulty ranked by D/W (CA7's derived column; Fitts's ID itself is
  // taught in text and the quiz: no logarithm, the audit's G5).
  IXD10: ixdPage(['W1', 'W5', 'W7', 'W9', 'W16', 'W18', 'CA1', 'CA7'], ['beginner', 'intermediate']),
  // Motion, easing and reduced motion (D2): the page follows prefers-reduced-motion by default; a labelled page-level
  // control simulates the reduced version (data-motion, as UI13's data-theme) and its reset follows the system again
  // (W1 click, W16 style, W17 for a transition's forced state); motion's purpose and durations as guidance (CA1, CA2).
  // The real preference is tested with the browser's reduced-motion emulation (e2e).
  IXD11: ixdPage(['W1', 'W16', 'W17', 'W18', 'CA1', 'CA2'], ['beginner', 'intermediate']),
  // Prototype testing and iteration, case-analysis first: a test plan whose hypotheses each have a task and a measure
  // (CA1 matrix), completion and error counts and rates from a fictional log (CA7), a chart (CA8), the iterations in
  // order; two versions of a prototype as fixed example pages (W1), no panel: no modes.
  IXD12: { blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'], visualization: 'none', stages: ['CA1', 'CA7', 'CA8', 'W1'], modes: [] },
  // UX writing and microcopy, case-analysis first: a terminology table kept consistent (CA1), button text that says the
  // action (classify, this lesson's rule), tone as guidance; (D1) an advanced exercise on the markup where a control's
  // name contains its visible text (W5 name, text; WCAG 2.5.3 observed, W5 has no category).
  IXD13: { blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'], visualization: 'none', stages: ['CA1', 'CA2', 'W5', 'W18'], modes: ['advanced'] },
  // The capstone, an accessible interactive prototype (challenge-stages, as UI15): task flow and states (CA1 matrix),
  // a form and its errors, keyboard and focus (W5, W17), loading and empty states (W2, W3), test data and an iteration;
  // the panel's intermediate and advanced modes, and (D1) a challenge: an independent implementation of a small
  // component against interaction requirements.
  IXD14: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['web-code', 'case-analysis', 'visualization'], visualization: 'challenge-stages',
    stages: ['W1', 'W2', 'W3', 'W5', 'W9', 'W15', 'W16', 'W17', 'W18', 'CA1', 'CA2'], modes: ['intermediate', 'advanced', 'challenge'] },
};
export function ixdFromBlueprint(lessonId: string, summary: string, minutes: number, withOptional = false): Outline {
  return designFromBlueprint('interaction-design', 'an interaction design', IXD_SHAPES, lessonId, summary, minutes, withOptional);
}
/**
 * DSY-1 (2026-12-09): a lesson of the design-systems island (設計系統島) written from its blueprint outline,
 * docs/curriculum/DSY0_DESIGN_SYSTEMS_CAPABILITY.md §3. The island teaches reusable foundations (tokens and their tiers,
 * consistency across components and products, themes and brands, specs, docs, versioning) on UI's pairing: pages the
 * learner sets with the W18 panel and case exercises beside them, or case-analysis first with fixed example pages. The
 * shape, the stage families and the builder are UI's (designFromBlueprint); `modes` follow UI's rule (a Beginner lesson
 * ['beginner'], an Intermediate one ['beginner', 'intermediate'], `advanced` where the lesson edits markup, W18c). The
 * blueprint's activities map as UI's and IXD's do: design-token-board and a11y-checker to dom-explorer, case-study-board
 * to dom-explorer or case-analysis, pipeline-diagram to dom-explorer; no activity is registered. W18d (token references
 * and tokens scoped to a selector) extends W18 and, like W18b and W18c, has no stage id of its own: DSY03 and DSY04's
 * aliases and theme overrides are W18. DSY-4 (2026-12-11): DSY11 is process-model on model-diagram (BPMN, MD2) beside its
 * case exercises, as SA06 pairs them, and DSY12 is the capstone (challenge-stages, as IXD14); every lesson has its row.
 */
type DsyShape = UiShape;
/** A page set with the panel and case exercises beside it: both capabilities are the lesson's own (as IXD's). */
const dsyPage = (blueprint: string, stages: string[], modes: WebDesignMode[]): DsyShape =>
  ({ blueprint, activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], visualization: 'none', stages, modes });
/** Case-analysis first, with fixed example pages (no panel: no modes) when `pages`. */
const dsyCase = (blueprint: string, stages: string[], pages = true): DsyShape =>
  ({ blueprint, activity: 'case-analysis', capabilities: pages ? ['case-analysis', 'web-code'] : ['case-analysis'], visualization: 'none', stages, modes: [] });
export const DSY_SHAPES: Readonly<Record<string, DsyShape>> = {
  // What a design system is: team artefacts sorted into style guide, component library and design system (CA1), whether
  // a team needs one from a decision table (CA2); one button made three times on three pages, observed (W16 same; W15's
  // `every` reads each of the three buttons).
  DSY01: dsyCase('case-study-board', ['CA1', 'CA2', 'W15', 'W16']),
  // Design tokens: colour, type and spacing tokens set with the panel's token controls (W18), components that use them
  // measured (W15 contrast, W16 scale and same); names and hard-coded values read in a case (CA1).
  DSY02: dsyPage('design-token-board', ['W15', 'W16', 'W18', 'CA1'], ['beginner']),
  // Token tiers: semantic and component tokens pointed at base tokens (W18d references); the page's demo buttons change
  // a base token and re-point a semantic one, and the component must follow (W1 click, then a style check); contrast
  // kept (W15), buttons alike and spacing on the scale (W16 same, scale); values sorted into tiers (CA1).
  DSY03: dsyPage('design-token-board', ['W1', 'W15', 'W16', 'W18', 'CA1'], ['beginner', 'intermediate']),
  // Themes and brands: semantic tokens overridden per theme and brand in rules scoped to an attribute (W18d), the page's
  // own switch clicked (W1), every theme's contrast checked (W15, W16); which tokens vary (CA1).
  DSY04: dsyPage('design-token-board', ['W1', 'W15', 'W16', 'W18', 'CA1'], ['beginner', 'intermediate']),
  // Component anatomy: variants and sizes on the panel, states forced (W17), states told apart not by colour alone and
  // the same state alike across variants (W15, W16); variants × sizes × states and their count, a derived column (CA1,
  // CA7; DSY-2: CA7 replaces the CA3 the audit row named, which is finance).
  DSY05: dsyPage('case-study-board', ['W15', 'W16', 'W17', 'W18', 'CA1', 'CA7'], ['beginner', 'intermediate']),
  // Component API specs, case-analysis first: a dialog's props, types and defaults (CA1 matrix), booleans replaced by
  // composition (classify), defaults from a decision table (CA2); a dialog built from slots, observed (W5; W15's `every`
  // reads each button in the actions slot).
  DSY06: dsyCase('case-study-board', ['CA1', 'CA2', 'W5', 'W15']),
  // Accessibility built into components (a11y-checker, a page here as IXD09): focus outline and contrast in the panel
  // (W15, W17, W18), names, roles and Tab order (W5), a toggle's state after a click (W1); advanced (W18c): the markup's
  // aria-pressed and aria-expanded; an acceptance checklist (CA1).
  DSY07: { ...dsyPage('a11y-checker', ['W1', 'W5', 'W15', 'W17', 'W18', 'CA1'], ['beginner', 'intermediate', 'advanced']) },
  // Documentation, case-analysis first: do and don't sorted, sections ordered, copyable examples picked (CA1); a
  // component's documentation page observed (W5 headings).
  DSY08: dsyCase('case-study-board', ['CA1', 'W5']),
  // Versioning and deprecation, case-analysis only: changes sorted into major, minor and patch, the next version, a
  // changelog's wording, a deprecation's steps and when to remove (CA1, CA2).
  DSY09: dsyCase('case-study-board', ['CA1', 'CA2'], false),
  // Design to code (pipeline-diagram, a page here): the token source is JSON in the page's markup, edited in the
  // advanced HTML fragment (W18c); the page's own script writes the CSS variables and another format, both read (W1);
  // output lines and team practices sorted, the pipeline's steps ordered (CA1). DSY-3's probe (2026-12-11): a fragment holds no script, so the
  // JSON is the text of a visible <pre>; the fixed script.js reads it and is the pipeline. No engine change.
  DSY10: dsyPage('pipeline-diagram', ['W1', 'W18', 'CA1'], ['advanced']),
  // Governance and contribution (process-model, as SA07): the contribution process drawn in BPMN with lanes (MD1, MD2);
  // governance models compared (CA1), a proposal triaged by a decision table (CA2), adoption as a derived rate and a
  // chart (CA7, CA8). No page. The only row with model-diagram: dsyFromBlueprint adds its stage family.
  DSY11: { blueprint: 'process-model', activity: 'process-model', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none',
    stages: ['MD1', 'MD2', 'CA1', 'CA2', 'CA7', 'CA8'], modes: [] },
  // The capstone, a mini design system (challenge-stages, as IXD14): three token tiers and two themes on the panel (W18d,
  // the page's switch clicked, W1; contrast, W15; the same across components, W16), three components' spec (CA1 matrix),
  // their markup (advanced, W18c; W5), a component written on its own against requirements in both themes (challenge;
  // W17's forced focus), documentation and the version plan (CA1, CA2).
  DSY12: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['web-code', 'case-analysis', 'visualization'], visualization: 'challenge-stages',
    stages: ['W1', 'W5', 'W15', 'W16', 'W17', 'W18', 'CA1', 'CA2'], modes: ['intermediate', 'advanced', 'challenge'] },
};
/** DSY-4: DSY11 draws BPMN, so this island's lessons may also need model-diagram's stages (as SA's); UX-1: so do UX's (UX02). */
const DSY_STAGE_FAMILIES = [...UI_STAGE_FAMILIES, { pattern: /^MD\d$/, capability: 'model-diagram' as const, built: MODEL_STAGES_BUILT }];
export function dsyFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return designFromBlueprint('design-systems', 'a design systems', DSY_SHAPES, lessonId, summary, minutes, false, DSY_STAGE_FAMILIES);
}
/**
 * UX-1 (2026-12-11): a lesson of the ux-research island (UX 研究島) written from its blueprint outline,
 * docs/curriculum/UX0_UX_RESEARCH_CAPABILITY.md §3. The island teaches research methods (questions and plans, interviews,
 * surveys, observation, synthesis) on case-analysis, so its rows have no page and no panel mode; UX02's process-model
 * keeps the case-analysis activity with MD2's BPMN subset beside it (§4 D1), as MIS04 and MIS08 do. case-study-board and
 * requirements-board are the case-analysis activity here, as in MIS01. No capability, activity or engine stage is added;
 * a stage not built stops the builder. UX10 on get their rows with their batches (UX10 and UX15 need MD7, §4 D3, built 2026-12-12).
 */
type UxShape = UiShape;
const uxCase = (blueprint: string, stages: string[], capabilities: LessonCapability[] = ['case-analysis']): UxShape =>
  ({ blueprint, activity: 'case-analysis', capabilities, visualization: 'none', stages, modes: [] });
export const UX_SHAPES: Readonly<Record<string, UxShape>> = {
  // UX, usability and interface design told apart, an observation described with the five quality components by a
  // decision table (CA2), and findings, opinions and the assumptions under a design told apart (CA1).
  UX01: uxCase('case-study-board', ['CA1', 'CA2']),
  // The double diamond: activities sorted into phases, the plan ordered and its weeks added up (CA1), the next step after
  // a test round (CA2), and the process with its iteration drawn in BPMN (MD1, MD2).
  UX02: uxCase('process-model', ['CA1', 'CA2', 'MD1', 'MD2'], ['case-analysis', 'model-diagram']),
  // Vague requests rewritten as research questions, the consent steps ordered (CA1), a method chosen by question (CA2).
  UX03: uxCase('requirements-board', ['CA1', 'CA2']),
  // Leading questions found, the guide and its follow-ups ordered, notes sorted (CA1), and which follow-up to ask (CA2).
  UX04: uxCase('case-study-board', ['CA1', 'CA2']),
  // Flawed survey questions sorted (CA1), the question type chosen (CA2), the answers counted, averaged and compared by
  // group (CA7) and read off a bar chart (CA8); the blueprint's data-explorer is the case-analysis activity here, as at MIS06.
  UX05: uxCase('data-explorer', ['CA1', 'CA2', 'CA7', 'CA8']),
  // What people say set against what they do, the visit ordered, notes sorted (CA1), and when to step in (CA2).
  UX06: uxCase('case-study-board', ['CA1', 'CA2']),
  // Notes split, grouped into themes and turned into insights with evidence (CA1), and how far the evidence goes (CA2).
  UX07: uxCase('case-study-board', ['CA1', 'CA2']),
  // A persona's lines checked against the research, stereotypes found, jobs to be done told from features (CA1, CA2).
  UX08: uxCase('requirements-board', ['CA1', 'CA2']),
  // A journey map as a stage table (CA1, CA2), its emotion curve from rated stages (CA7, CA8); no drawing (UX0 §4 D2).
  UX09: uxCase('process-model', ['CA1', 'CA2', 'CA7', 'CA8']),
  // Content sorted into categories, labels diagnosed (CA1), where a link belongs (CA2), and the site map drawn and mended
  // as a tree of pages three levels deep at most (MD7, §4 D3).
  UX10: uxCase('process-model', ['CA1', 'CA2', 'MD1', 'MD7'], ['case-analysis', 'model-diagram']),
  // Cards checked (CA1), open or closed sort or tree test chosen (CA2), pairs grouped together and tree test success
  // computed (CA7) and read off a bar chart (CA8); the blueprint's data-explorer is the case-analysis activity, as at UX05.
  UX11: uxCase('data-explorer', ['CA1', 'CA2', 'CA7', 'CA8']),
  // One person's way through a task: the parts of a flow and its needless steps (CA1), what to do after an error (CA2),
  // and the sign-up flow with its errors and ways back in UX02's BPMN subset (MD1, MD2; §4 D1 stays: no second notation).
  UX12: uxCase('process-model', ['CA1', 'CA2', 'MD1', 'MD2'], ['case-analysis', 'model-diagram']),
  // Content first (CA1 order), low-fidelity layouts matched to situations, the flow's steps set against the screens (CA1),
  // annotations sorted; the wireframes are fixed grey pages (W1) and one mid-fidelity page is repaired on the beginner
  // panel (W16, W18). No drawing canvas (UX0 §4 D4 as revised in §8): IXD08's pairing, case-analysis first.
  UX13: { blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'], visualization: 'none', stages: ['CA1', 'W1', 'W16', 'W18'], modes: ['beginner'] },
  // Task wordings and a moderator's lines sorted, the order of fixing (CA1), severity by a rule (CA2), completion rates and
  // how many people met each problem (CA7).
  UX14: uxCase('case-study-board', ['CA1', 'CA2', 'CA7']),
  // The capstone (challenge-stages, as SA20): one feature, 候補與退費, from the research plan to the report: methods and notes
  // sorted, recommendations set against evidence (CA1), the waiting scored (CA7), its pages placed on the site map (MD7)
  // and its flow drawn (MD1, MD2).
  UX15: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['case-analysis', 'model-diagram', 'visualization'], visualization: 'challenge-stages', stages: ['CA1', 'CA7', 'MD1', 'MD2', 'MD7'], modes: [] },
};
export function uxFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return designFromBlueprint('ux-research', 'a UX research', UX_SHAPES, lessonId, summary, minutes, false, DSY_STAGE_FAMILIES);
}
/**
 * WEB-0 (2026-11-23): a web foundations lesson written from its blueprint outline (slug, title, objectives, concepts,
 * difficulty, prerequisites). Its body is the web-code capability: pages in a sandboxed frame beside the DOM the browser
 * built, and exercises checked on that page. dom-explorer is that activity. The island's other blueprint activities
 * (pipeline-diagram, concurrency-timeline, memory-inspector, a11y-checker, metric-explorer) are not built: they stay in
 * INTERACTIVE_LAB_ROADMAP and the lesson uses pages instead, never a stand-in; protocol-sequence (WEB11, fetch) is taught
 * on pages too, with the requests they make listed beside them; the capstone adds challenge-stages.
 */
const WEB_SHAPES: Readonly<Record<string, Pick<Outline, 'activity' | 'capabilities' | 'visualization'>>> = {
  'dom-explorer': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'pipeline-diagram': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'concurrency-timeline': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'memory-inspector': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'a11y-checker': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'metric-explorer': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  // WEB-4: fetch (WEB11) is taught on pages whose requests a pretend server answers (engine stage W3); the page's list
  // of requests and answers is the sequence, so no network-protocol scene is added.
  'protocol-sequence': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  // MOB-1: the mobile apps island's analysis lessons are taught on pages too (cases a learner repairs), not on a board.
  'case-study-board': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'decision-simulation': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  // RWD-0: the responsive design island's activities.
  'responsive-sim': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'flexbox-playground': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'grid-playground': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'mobile-nav-sim': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  // FE-0: the frontend island's activities. Type checking, React's state flow, architecture overviews and a streamed
  // answer are all taught on pages (TypeScript and React run in the frame from engine stage W11 on).
  'type-checker': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'react-state-flow': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'architecture-diagram': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'tool-call-trace': { activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' },
  'challenge-stages': { activity: 'challenge-stages', capabilities: ['web-code', 'visualization'], visualization: 'challenge-stages' },
};
/** The blueprint activities each web-code island maps. */
type WebIsland = 'web-foundations' | 'responsive-design' | 'mobile-apps' | 'frontend';
const WEB_ACTIVITIES: Readonly<Record<WebIsland, readonly string[]>> = {
  'web-foundations': ['dom-explorer', 'pipeline-diagram', 'concurrency-timeline', 'memory-inspector', 'a11y-checker', 'metric-explorer', 'protocol-sequence', 'challenge-stages'],
  'responsive-design': ['responsive-sim', 'flexbox-playground', 'grid-playground', 'mobile-nav-sim', 'challenge-stages'],
  'mobile-apps': ['case-study-board', 'mobile-nav-sim', 'dom-explorer', 'responsive-sim', 'decision-simulation', 'protocol-sequence', 'metric-explorer', 'a11y-checker', 'challenge-stages'],
  frontend: ['case-study-board', 'type-checker', 'pipeline-diagram', 'react-state-flow', 'architecture-diagram', 'a11y-checker', 'tool-call-trace', 'challenge-stages'],
};
function webOutline(lessonId: string, summary: string, minutes: number, island: WebIsland, what: string): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== island) throw new Error(`${lessonId} is not a ${what} lesson of the blueprint`);
  const s = WEB_ACTIVITIES[island].includes(b.activity) ? WEB_SHAPES[b.activity] : undefined;
  if (!s) throw new Error(`${lessonId}: no web lesson shape for the blueprint activity ${b.activity}`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'],
    status: 'complete', version: '1.0.0', ...s, blueprintId: lessonId };
}
export function webFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return webOutline(lessonId, summary, minutes, 'web-foundations', 'web foundations');
}
/**
 * RWD-0 (2026-11-23): a responsive design lesson written from its blueprint outline, on the web-code capability: pages in
 * a preview whose width the learner switches, and exercises whose one answer is checked at several viewport widths
 * (the resize step). The blueprint's responsive-sim, flexbox-playground, grid-playground and mobile-nav-sim name the
 * standalone labs under /learn (linked from the lessons as further practice); in a lesson the activity is dom-explorer.
 */
export function responsiveFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return webOutline(lessonId, summary, minutes, 'responsive-design', 'responsive design');
}
/**
 * FE-0 (2026-11-23): a frontend development lesson written from its blueprint outline, on the web-code capability with
 * its TypeScript stage (docs/curriculum/FE0_FRONTEND_CAPABILITY.md): a page's script.ts is checked by the TypeScript
 * compiler and transpiled before it runs, and a lesson can ask the compiler what it accepts and rejects.
 */
export function frontendFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return webOutline(lessonId, summary, minutes, 'frontend', 'frontend development');
}
/** FE-1 (2026-11-23): why frameworks and components, then TypeScript's basic types, interfaces, unions and generics. */
const frontend: Outline[] = [
  frontendFromBlueprint('FE01', '用島嶼書店的購物車比較命令式 DOM 更新與宣告式的 render(state)，看出狀態與畫面不同步的 bug 為什麼消失，認識整塊重畫會弄丟焦點與未存入狀態的輸入，把畫面拆成以參數接收資料、以回呼函式回報事件並用 textContent 防止注入的元件函式，再依規則表判斷一個頁面何時值得使用框架。', 45),
  frontendFromBlueprint('FE02', '用 string、number、陣列與物件型別替變數和函式寫型別註記，分辨何時交給型別推論，讀懂 TS2322、TS2345、TS2554、TS7006 等型別錯誤，在 strict 模式下以窄化處理 undefined 與 unknown，並認識型別在執行時已被拿掉。', 55),
  frontendFromBlueprint('FE03', '用 interface 與 type 描述島嶼書店的書（可選與唯讀成員、結構型別、多餘屬性檢查），以字面值聯集搭配 typeof、in、Array.isArray 窄化，用判別聯集表示請求的載入中、成功與失敗並以 never 做窮舉檢查，再寫出帶約束的泛型函式與 RequestState<T>。', 60),
  // FE-2 (2026-12-04): ES modules and builds, then React components, props and state, events and controlled forms (engine W12).
  frontendFromBlueprint('FE04', '把島嶼書店的購物車拆成 ES 模組，用具名、預設、改名與 import * as 匯入匯出並讀懂 TS2459、TS2613、TS2307，認識模組只執行一次，以 package.json、語意化版本的 ^ 與 ~ 及鎖定檔管理套件，再說明打包的相依圖、搖樹、壓縮、內容雜湊與正式建置的步驟。', 55),
  frontendFromBlueprint('FE05', '用 createRoot 掛上元件，依 JSX 規則（單一根元素、className、文字跳脫）描述畫面並讀懂 TS2322、TS2657、TS17008，以有型別的 props 組合元件，用 id 而非索引當 key 避開重排 bug，並以 &&、三元運算子與提早 return 做條件渲染、避開 0 && 的陷阱。', 55),
  frontendFromBlueprint('FE06', '用 interface 替 React 元件的 props 寫型別並以解構給預設值，讀懂少了或型別不符的 prop 錯誤，以 useState 保存會變動的資料並理解 state 的快照、函式更新與不可變更新，再依單向資料流把兄弟元件共用的購物車狀態提升到共同父元件、以回呼函式回報事件。', 60),
  frontendFromBlueprint('FE07', '把函式交給 onClick、onChange、onSubmit 並標上事件型別，用受控元件管理文字、數字、下拉選單、核取方塊與多行文字欄位，送出前驗證並以 aria-invalid、aria-describedby 與焦點標出錯誤，再完成停用按鈕、不重複送出並顯示伺服器錯誤的送出流程。', 60),
  // FE-3 (2026-12-04): effects and data fetching, then state management (engine W13 ships with them; FE12 and FE13 follow FE10 and FE11).
  frontendFromBlueprint('FE08', '分辨副作用該放在事件處理函式還是 Effect，掌握 useEffect 的依賴陣列與清除函式，用判別聯集寫出載入中、成功、空狀態與錯誤四種畫面的資料取得元件，以 ignore 旗標或 AbortController 處理快速切換分類的競態，並用函式更新與 clearInterval 寫出關閉後會停下來的倒數計時器。', 60),
  frontendFromBlueprint('FE09', '依規則表判斷區域、共用、伺服器與 URL 狀態該放在哪裡，以判別聯集的動作與純函式 reducer 管理購物車，用 Context 與會丟出錯誤的自訂 Hook 取代逐層傳遞的 props，讓多個元件透過同一個 Provider 共用伺服器狀態，並認識 useSyncExternalStore 的小 store。', 60),
  // FE-4 (2026-12-04): Next.js routes and layouts, Server and Client Components (engine W14's App Router model), then frontend testing (W13) and accessible components.
  frontendFromBlueprint('FE10', '用 page.tsx 與資料夾建立檔案式路由，以巢狀 layout.tsx 共用導覽並在 Link 換頁時保留狀態，用 [id] 動態路由與 await params 顯示每本書，以 generateStaticParams 在建置時產生頁面，並用 notFound() 與 not-found.tsx 回應 404。', 60),
  frontendFromBlueprint('FE11', '區分預設在伺服器執行、可直接 await 資料的 Server Components 與以 use client 標出的 Client Components，讀懂跨越邊界的錯誤並把 use client 推到葉子，依建置報告的 ○、●、ƒ 選擇靜態、SSG 或動態渲染，再用 Suspense 串流慢的資料。', 60),
  frontendFromBlueprint('FE12', '用 describe、it 與 expect 替純函式寫單元測試並挑出邊界情況，以 render、screen 與 user-event 依角色與名稱測試 React 元件，用 vi.fn 與模擬伺服器當測試替身，並依規則表判斷哪些情境值得測試。', 60),
  frontendFromBlueprint('FE13', '依 ARIA 模式先選原生元素，以 ref 與 Effect 開關 dialog、用 onClose 同步狀態並讓焦點回到開啟的按鈕，比較自製的 div 對話框，實作 roving tabindex 與方向鍵、Home、End 的分頁，安排移除項目後的焦點，再區分自動檢查與手動的無障礙測試。', 60),
  // FE-5 (2026-12-04): streaming UI and AI interfaces (engine W14b: per-call answers and stream state), then the island's capstone.
  frontendFromBlueprint('FE14', '用 getReader 與加上 stream: true 的 TextDecoder 逐段讀取串流回應，以函式更新逐步渲染書店助理的回答並標上 aria-busy 與 role="status"，用 AbortController 停止、在中斷後保留文字並重試，再於回答區域裡標示 AI 產生且可能有誤、列出來源並替回報按鈕命名。', 60),
  frontendFromBlueprint('FE15', '分五關把島嶼書店做成 Next.js 應用：以靜態參數與 Link 建立書目、書頁與 404，把 use client 推到按鈕並用 Context 共用購物車，以判別聯集寫書評型別，為表單加上 aria-invalid、焦點與確認對話框，替 reducer 與表單寫測試，再依建置報告選渲染策略並驗收。', 120),
];
/** Batches 1–5: the programming-languages island's written lessons, PL20 its capstone. */
const programmingLanguages: Outline[] = [
  programFromBlueprint('PL01', '用同一個「偶數平方和」問題比較命令式、程序式、物件導向與函數式寫法，認識宣告式的 SQL 與邏輯式的 Prolog，看懂 C++、Java、Python、JavaScript 各自支援的典範組合，並依可讀性與可變狀態選擇合適的風格。', 45, 'variable-state'),
  programFromBlueprint('PL02', '用類別把狀態與行為包在一起、以私有欄位守住不變條件，比較 C++、Java、Python、JavaScript 的存取權限、繼承、介面與抽象類別（含 JavaScript 的 prototype 鏈），追蹤 virtual／override 的動態分派在執行時選到哪個方法，並判斷何時該用組合而非繼承。', 55, 'function-call'),
  programFromBlueprint('PL03', '分辨純函式與副作用、用不可變資料避免意外修改，以 lambda 與 map、filter、reduce 把可變狀態的迴圈改寫成函式組合，並比較遞迴與 reduce 的限制，說明參照透明為什麼讓測試更簡單。', 50, 'function-call'),
  programFromBlueprint('PL04', '區分「什麼時候檢查」的靜態／動態型別與「會不會自動轉型」的強／弱型別，預測 "5" + 1 這類運算在 C++、Java、Python、JavaScript 中是編譯錯誤、執行期錯誤還是悄悄轉型，追蹤 auto 與 var 的型別推論，比較名義與結構型別，並把寬鬆的隱式轉型改寫成嚴格驗證的輸入解析。', 50, 'none'),
  programFromBlueprint('PL05', '區分多載、覆寫與泛型三種多型，用 C++ 模板、Java 有界泛型、Python TypeVar 與 Protocol 寫出帶約束的通用函式，並比較模板實例化與型別擦除的代價與限制。', 60, 'none'),
  // Batch 2 (2026-11-20): scope, memory, errors and the first step of language processing.
  programFromBlueprint('PL06', '分辨名稱綁定與環境、比較詞法作用域與動態作用域並畫出作用域鏈，追蹤閉包如何捕捉外層變數並在呼叫結束後繼續存活，修正 JavaScript var 與 Python late binding 在迴圈中捕捉錯值的 bug，並比較 C++ lambda 的值捕捉、參考捕捉與 Java 只能捕捉 effectively final 變數的規則。', 55, 'function-call'),
  programFromBlueprint('PL07', '畫出函式呼叫時的堆疊框架與堆積物件，預測 C++ 值複製、指標與參考，以及 Java、Python、JavaScript 共用參考時「改了誰」，比較四種語言的參數傳遞（含傳遞參考的值與重新賦值的差別）與物件生命週期，並辨識懸空指標、記憶體洩漏與越界存取。', 55, 'function-call'),
  programFromBlueprint('PL08', '比較手動 new/delete、RAII 與 unique_ptr／shared_ptr／weak_ptr、參考計數與追蹤式 GC 由誰在何時釋放物件，看出循環參考為什麼讓參考計數失效、weak_ptr 與 Python 的循環收集器如何補救，在物件圖上模擬 mark-and-sweep 從根集合標記可達物件，並說明世代式 GC 的弱世代假說與停頓對程式的影響。', 55, 'graph-traversal'),
  programFromBlueprint('PL09', '比較錯誤碼、例外與 Result／Optional 三種錯誤表示，用 C++ 的 std::optional、Java 的 Optional、Python 的 None 與 JavaScript 的 { ok, value } 寫同一個解析函式，追蹤例外穿過多層呼叫時的堆疊回溯與 finally／RAII 清理順序，說明 Java checked 與 unchecked 例外的設計取捨，並以邊緣驗證、統一錯誤表示與資源釋放設計清楚的錯誤邊界。', 55, 'function-call'),
  programFromBlueprint('PL10', '說明 lexer 在編譯／直譯流程中的位置，把字元切成帶有種類、原文與位置的 token，用狀態轉移迴圈（有限狀態機）寫出 lexer，以最長匹配區分 >= 與 >、關鍵字與識別字，比較正規表示式寫法的順序陷阱，並跳過空白與註解、對非法字元回報行號與欄號。', 55, 'variable-state'),
  // Batch 3 (2026-11-20): parsing and interpreting, then concurrency (BATCH_3_PLAN.md).
  programFromBlueprint('PL11', '讀懂 BNF／EBNF 描述的運算式文法並手動推導，把每條規則寫成一個函式、以遞迴下降把 token 串列解析成 AST，用 expr／term／factor 的層次表達先乘除後加減，以迴圈做左結合、遞迴做右結合，比較具體語法樹與 AST，辨識歧義文法與懸置 else，並對語法錯誤回報出錯 token 的欄號。', 55, 'tree-traversal'),
  programFromBlueprint('PL12', '以後序走訪對 AST 求值，用帶 parent 鏈的環境表實作變數綁定與巢狀作用域（對應 PL06 的作用域鏈），為小語言加上 set、if、while 與建立新環境的函式呼叫，分辨 parser 發現的語法錯誤與走訪到節點才發生的執行期錯誤，寫出保留環境的 REPL，並比較直譯與編譯在啟動、執行速度與除錯上的取捨。', 55, 'recursion-trace'),
  programFromBlueprint('PL13', '區分並行與平行，比較共享記憶體執行緒、事件迴圈非同步與 actor／訊息傳遞三種模型並依情境選擇，用可重現的排程模擬在時間軸上重現兩個執行緒「讀—加—寫」的遺失更新並列舉所有交錯的結果，說明 C++ std::thread、Java 執行緒與 ExecutorService、Python GIL 下的執行緒與 JavaScript 單執行緒事件迴圈的差異。', 55, 'variable-state'),
  programFromBlueprint('PL14', '用互斥鎖（std::mutex＋lock_guard、synchronized、threading.Lock）與原子操作（std::atomic、AtomicInteger、Atomics）保護共享計數器並分辨可見性與原子性，以等待圖說明死結的四個條件、用固定鎖順序與 std::scoped_lock 避開它，用條件變數（在 while 迴圈中等待）或 BlockingQueue／queue.Queue 寫出有界緩衝區的生產者—消費者，並比較 C++ std::thread、Java synchronized 與虛擬執行緒、Python threading 與 JavaScript 單執行緒事件迴圈的同步方式。', 60, 'stack-queue'),
  programFromBlueprint('PL15', '追蹤 JavaScript 事件迴圈中呼叫堆疊、任務佇列與微任務佇列的變化，準確預測同步程式、Promise、await 與 setTimeout 混合時的輸出順序，把巢狀回呼改寫成 Promise／Future 與 async／await，用 Promise.all、asyncio.gather 同時等待多個工作並在 await 處處理錯誤，以 generator 與協程說明函式如何暫停與恢復，並比較 JavaScript、Python asyncio、Java CompletableFuture 與 C++ std::future 的執行模型。', 60, 'stack-queue'),
  programFromBlueprint('PL16', '把一小段程式走過完整的編譯流程：說明前端、中端、後端各階段的輸入與輸出，以符號表做名稱解析並檢查型別，用後序走訪把運算式攤平成三位址碼，把 if 與 while 降成跳躍、切出基本區塊並畫出控制流程圖，再以常數折疊、常數傳播與死碼消除改寫中間表示，最後產生堆疊機器指令，並認識 LLVM IR、GIMPLE 與 JVM 位元組碼這些真實的中間表示。', 60, 'graph-traversal'),
  programFromBlueprint('PL17', '把運算式與迴圈編譯成的位元組碼交給堆疊式 VM，以取指—解碼—執行迴圈逐條追蹤 pc、運算元堆疊與區域變數槽，比較堆疊式與暫存器式 VM（JVM、CPython 與 Lua、Dalvik），說明 Java（javac、.class、HotSpot 直譯器與 C1／C2）、CPython（.pyc 與直譯器迴圈）、V8（Ignition 與 TurboFan）與 C++ AOT 的執行路徑，用呼叫計數與型別守衛的確定性模擬說明 JIT 的熱點、型別回饋與去最佳化，並分析 AOT、直譯與 JIT 在啟動時間、峰值效能、記憶體與暖機上的取捨。', 60, 'stack-queue'),
  programFromBlueprint('PL18', '用反射在執行期列出類別的欄位與方法並依名稱呼叫（Java Class、getDeclaredMethods 與 setAccessible 在模組系統下的限制、Python getattr／vars／inspect、JavaScript Reflect，C++ 沒有執行期反射），寫出在定義時套用的 Python 裝飾器並追蹤疊加時「套用由下往上、呼叫由外往內」的順序與 functools.wraps，以 @Retention(RUNTIME) 的 Java 註解搭配反射做計時處理，用 C++ 模板遞迴、constexpr 與 static_assert 在編譯期計算，以 Proxy 的 get／set／apply 陷阱攔截物件操作，並評估反射、Proxy、程式碼產生、巨集與 eval 對可讀性、除錯、效能與安全的影響。', 60, 'function-call'),
  programFromBlueprint('PL19', '從安全、效能、表達力與學習成本比較 C++、Java、Python、JavaScript 的設計選擇，以四語程式看出 null 處理（std::optional、Optional、None、?. 與 ??）、預設可變與淺層的 const／final／tuple／Object.freeze、記憶體管理、整數溢位與相等比較的後果，讀懂 Java record、Python match、ES2020 ?? 等新版本特性解決了什麼、沒有解決什麼，並以硬性限制加權重的方法為專案情境選語言、寫出理由與代價。', 55, 'none'),
  programFromBlueprint('PL20', '把 PL10 的 lexer、PL11 的遞迴下降 parser 與 PL12 的樹走訪直譯器接成一個能執行的迷你語言：用帶 parent 鏈的環境實作 let、遞迴與捕捉環境的閉包，在每個運算做動態型別檢查並以「error line N: …」回報第一個語法、名稱或型別錯誤，以瞄準規則的測試證明作用域、遞迴與錯誤行為，並說明動態檢查、急切求值、整數除法與全域重新綁定這些設計取捨的代價。', 120, 'challenge-stages'),
];

/** CN-1 to CN-5 (2026-11-22): the computer-networks island's lessons, written with the network-protocol capability (CN0_NETWORK_CAPABILITY.md). */
const networks: Outline[] = [
  networkFromBlueprint('CN01', '說明網路為什麼分層、每層只使用下一層的服務，對照 OSI 七層與 TCP/IP 四層及各層代表協定，在固定情境中追蹤 HTTP 請求經過交換器與路由器時由上而下封裝成訊框、在接收端由下而上解封裝，並以 DNS 查詢比較 UDP 與 TCP 標頭，區分訊息、區段／資料包、封包、訊框與位元等各層 PDU。', 45),
  networkFromBlueprint('CN02', '把位元看成在雙絞線、光纖與空氣中傳送的電、光與無線電訊號並比較三種媒介，分清頻寬、吞吐量與延遲，逐步算出傳輸延遲與傳播延遲、RTT 與頻寬延遲乘積，並在多段路徑上找出決定吞吐量的瓶頸鏈路。', 50),
  networkFromBlueprint('CN03', '拆開 Ethernet 訊框的前導碼、MAC 位址、EtherType、酬載與 FCS，認識 48 位元 MAC 位址、OUI 與廣播位址，比較同位元、檢查碼與 CRC 如何偵測（而不修正）錯誤，依一串訊框模擬交換器學習 MAC 位址表並判斷轉送、泛洪、過濾與老化，區分集線器、交換器與路由器的工作層級，並以 802.1Q 標籤看 VLAN 如何切開廣播網域。', 50),
  networkFromBlueprint('CN04', '從 Wi-Fi 的 SSID、BSSID 與 2.4／5／6 GHz 頻段和通道出發，逐步看手機掃描、關聯並完成 WPA2 四向交握，比較 CSMA/CD 與 CSMA/CA、用 RTS/CTS 與 NAV 解決隱藏終端，追蹤手機邊下載邊在兩座 5G 基地台之間換手，並用訊號強度、干擾、距離與速率調整解釋 Wi-Fi 為什麼會變慢、提出改善做法。', 50),
  networkFromBlueprint('CN05', '把 IPv4 位址在二進位與點分十進位之間轉換，以子網路遮罩與 CIDR 用 AND 算出網路位址、廣播位址與可用主機數，判斷目的地在同一子網路還是交給預設閘道，依部門人數由大到小、對齊邊界把 192.168.10.0/24 切成子網路並寫出每段範圍，再認識私有位址、特殊用途位址與 IPv6 的壓縮寫法。', 55),
  // CN-2 (2026-11-22): address translation, routing and the transport layer.
  networkFromBlueprint('CN06', '追蹤筆電接上網路後以 DHCP 的 Discover、Offer、Request、Ack 廣播與單播取得位址、遮罩、預設閘道與租約並在 T1 續約，判斷同網段或跨網段後用 ARP 廣播請求、單播回覆問出閘道或目的主機的 MAC 並讀懂 ARP 快取，再以 NAT 轉譯表與連接埠轉譯讓多台裝置共用一個公開位址，說明入站連線為什麼需要連接埠轉送、NAT 為什麼不等於防火牆。', 55),
  networkFromBlueprint('CN07', '分清轉送與路由，讀懂路由表的目的前綴、下一跳、介面與來源，用二進位做最長前綴匹配選出送出介面，設定靜態路由與預設路由，並追蹤 TTL 如何結束靜態路由打錯造成的迴圈、回傳 ICMP Time Exceeded。', 55),
  networkFromBlueprint('CN08', '以 Bellman-Ford 的想法逐步模擬 RIP 式距離向量路由交換向量、更新路由表直到收斂，看鏈路斷線後壞消息如何慢慢傳開、計數到無限與毒性逆轉的效果，再以 LSA 泛洪與 Dijkstra 說明 OSPF 每台路由器如何從同一份鏈路狀態資料庫算出自己的最短路徑樹，最後區分自治系統內部的路由與依政策選路的 BGP 路徑向量。', 60),
  networkFromBlueprint('CN09', '以 5-tuple 說明連接埠與 socket 如何區分同一台主機上的程式，拆開 8 位元組的 UDP 標頭與 TCP 標頭的連接埠、Seq、Ack、旗標、視窗與檢查碼，逐步追蹤三向交握、資料傳輸與四次揮手的序號與 ACK（SYN 與 FIN 各占一個序號、Ack 是下一個期待的位元組），看懂 TIME_WAIT 與連到沒開的連接埠時的 RST，並為 DNS、串流影音、線上遊戲與檔案下載選擇 TCP 或 UDP。', 55),
  networkFromBlueprint('CN10', '從累積確認、RTO 逾時重送與三個重複 ACK 的快速重傳出發，用滑動視窗說明在途資料最多 min(rwnd, cwnd)，追蹤接收視窗縮到 0、視窗探測與視窗更新的流量控制，依 Reno 規則一輪一輪算出慢啟動、壅塞避免（AIMD）、重複 ACK 減半與逾時歸 1 的壅塞視窗，並比較流量控制與壅塞控制、說明遺失為什麼讓吞吐量下降。', 60),
  // CN-3 (2026-11-22): sockets and REST are program lessons (their code runs in the tests, on loopback or recorded
  // responses, never a real network); DNS and HTTP, TLS and caching are network scenes.
  programFromBlueprint('CN11', '用 socket、bind、listen、accept 與 connect 在本機迴路上寫出 TCP 回聲伺服器與客戶端，看懂 TCP 是位元組串流、一次 send 不等於一次 recv，以換行分隔與 4 位元組大端序的長度前綴切出每一則訊息，分清 UTF-8 的字元數與位元組數，用序號處理 UDP 資料包的遺失、重複與亂序，以每條連線一個執行緒或事件驅動讓伺服器同時服務多個客戶端，並處理連線被拒、逾時、部分讀取與正確關閉。', 60, 'stack-queue'),
  networkFromBlueprint('CN12', '從在網址列輸入網址到收到 HTML，逐步追蹤 stub 解析程式、遞迴解析器、根、TLD 與權威伺服器的迭代查詢與 AA、RD、RA 旗標，讀懂 A、AAAA、CNAME、MX、NS、TXT 紀錄與 TTL 快取如何讓第二次查詢跳過根伺服器，拆開 HTTP/1.1 請求與回應的起始列、標頭與本文，分辨 GET、HEAD、POST、PUT、DELETE 的安全與冪等和 2xx 到 5xx 狀態碼，看懂 301 重新導向與持久連線上的多個請求，並以 Set-Cookie 的 Domain、HttpOnly、Secure、SameSite 與 Cookie 標頭說明登入如何在無狀態的 HTTP 上維持。', 55),
  networkFromBlueprint('CN13', '分清對稱加密、非對稱加密與雜湊在 TLS 中的分工，讀懂 X.509 憑證的主體、SAN、簽發者、有效期間與公鑰，從葉憑證經中繼憑證走到信任儲存區的根憑證驗證信任鏈，逐步追蹤 TLS 1.3 的 ClientHello、ServerHello 與加密的 EncryptedExtensions、Certificate、CertificateVerify、Finished（外層內容類型 23）以及兩端金鑰的導出，說明 (EC)DHE 如何提供前向保密，辨識憑證過期、名稱不符與混合內容警告的風險，並以 HSTS 與預載清單防止降級，說清楚 HTTPS 保護與不保護的資訊。', 60),
  programFromBlueprint('CN14', '用資源與 HTTP 方法設計待辦事項 API 的端點與分頁，組出帶 Authorization 標頭與 JSON 本文的請求，解析 JSON 並驗證它的形狀（C++ 與 Java 以手寫的子集解析器示範），看懂 JavaScript double 對大整數 id 的捨入，依 200、201、204、401、403、404、409、422、429 等狀態碼與錯誤物件處理回應，以重送實驗說明 PUT、DELETE 的冪等性與 POST 的 Idempotency-Key，並分辨 API 金鑰與 Bearer token、401 與 403，以及由瀏覽器執行的 CORS 預檢。', 60, 'variable-state'),
  networkFromBlueprint('CN15', '以 Cache-Control 的 max-age、no-cache、no-store、private／public 與 immutable 決定瀏覽器與 CDN 何時重用快取，用 ETag 與 If-None-Match 換得 304 Not Modified，以雜湊檔名讓靜態檔放心快取一年，在固定情境中追蹤 CDN 邊緣節點的命中與回源，依「命中率 × 邊緣 RTT +（1 − 命中率）×（邊緣 RTT + 來源 RTT）」算出期望延遲，並比較 HTTP/1.1 的隊頭阻塞、HTTP/2 在一條 TCP 連線上的多工與 HPACK，以及 HTTP/3 以 QUIC 在 UDP 上做到逐串流的遺失復原、1-RTT 交握與連線遷移。', 55),
  // CN-4 (2026-11-22): WebSocket is a program lesson (frames and the handshake key run in the tests); debugging tools,
  // security basics and firewalls are network scenes; CN19's firewall exercises are rules the learner writes.
  programFromBlueprint('CN16', '比較輪詢、長輪詢、Server-Sent Events（text/event-stream）與全雙工的 WebSocket 在請求數、延遲與標頭成本上的差異，追蹤 HTTP/1.1 的 Upgrade 交握與 101 Switching Protocols 並以 base64(SHA-1(key + GUID)) 算出 Sec-WebSocket-Accept，逐位元拆解 RFC 6455 訊框的 FIN、opcode、MASK、7／16／64 位元長度與遮罩金鑰的 XOR，寫出以連線表廣播訊息的簡易聊天室伺服器，並用 ping／pong 心跳偵測半開連線、以 close 狀態碼關閉，再以指數退避加抖動重連，說明聊天室為何選擇 WebSocket 而非輪詢。', 60, 'variable-state'),
  networkFromBlueprint('CN17', '用 ping 的 ICMP Echo 與回覆 TTL、traceroute 的 TTL 遞增與 Time Exceeded、dig 的 status 與 @解析器比較、curl -v 的連線與 TLS 階段和封包擷取的 SYN／RST，依分層除錯判斷「網站打不開」是 DNS、路由、連接埠還是應用層的問題。', 55),
  networkFromBlueprint('CN18', '以機密性、完整性與可用性分析網路威脅，逐步追蹤咖啡店區域網路上的 ARP 偽冒如何形成中間人、TLS 的憑證檢查如何以 unknown_ca 擋下偽造的憑證，看懂 IP、MAC、DNS 與電子郵件寄件者的偽冒與對應防護，在固定情境中看偽冒來源的 SYN flood 塞滿半開佇列、SYN cookies 如何不占佇列完成交握，比較流量型與反射放大攻擊及速率限制、CDN 與清洗、anycast 的防護，辨識仿冒網域與有效憑證的釣魚網站、說明鎖頭為什麼不證明網站身分與通行金鑰為什麼能抵抗釣魚，並認識封包過濾防火牆的能力與限制。', 55),
  networkFromBlueprint('CN19', '分清無狀態封包過濾與狀態檢查，讀懂連線追蹤表如何讓回應進來而不開放入站埠，以預設拒絕、最小權限與「第一條符合的規則決定結果」寫出防火牆規則並預測每個封包的結果，用 DMZ 與網段隔離限制被攻破的伺服器能走的路，追蹤站對站 VPN 把內層封包加密後裝進外層 UDP 封包的封裝、比較遠端存取 VPN 並說明 VPN 保護與不保護的範圍，最後以身分感知的存取代理與微分段比較城堡與護城河和零信任。', 60),
  // CN-5 (2026-11-22): the capstone; its outcome is a working API service, so it is a program lesson with challenge stages.
  programFromBlueprint('CN20', '把整座島接成一件作品：依時間順序追蹤筆電以 DHCP 取得位址、以 ARP 問出閘道的 MAC、以 DNS 解析 api.example.com，再經路由與 NAT、TCP 三向交握與 TLS 1.3 送出 HTTPS 請求，設計並實作一個在記憶體中處理原始 HTTP/1.1 請求的待辦事項 REST API 服務（以 FNV-1a 的 ETag 回應 304、以 Bearer token 區分 401 與 403、固定的檢查順序與 Cache-Control），用 dig、curl、ss、openssl 與 tcpdump 分層診斷錯誤的 DNS 紀錄、丟棄 443 的防火牆、只聽 127.0.0.1 的服務、過期的憑證與缺少的 Cache-Control，最後寫下 HTTPS、HSTS、快取、存取控制與防火牆規則的設定和設計取捨。', 120, 'challenge-stages'),
];

/** SA-1 (2026-12-04): the systems-analysis island's first lessons, all on the case-analysis capability (engine stages CA1–CA3, SA0_MODEL_DIAGRAM_CAPABILITY.md §3 and §17, SYSTEMS_ANALYSIS_ISLAND.md). SA-2a (2026-12-06) adds SA06, the first lesson on model-diagram (MD1, §18); SA-2b (2026-12-09) adds SA07 on MD2 (§19); SA-2c (2026-12-11) adds SA08 on MD3 (§21, with program-code) and SA09 on MD4 (§22); SA-3a (2026-12-11) adds SA10 on MD5 (§24) and SA11 on MD3, both with program-code (§25); SA-4 (2026-12-12) adds SA12 on MD6 (§26) SA13 on MD3 with program-code, SA14 on CA4 and MD5, SA15 on MD6 and SA16 on CA1 and CA2 with program-code; SA-5 (2026-12-12) adds SA17 on CA6 (§28), SA18 and SA19, and SA-6 the capstone SA20 (§29): the island is complete. */
const systemsAnalysis: Outline[] = [
  // SA-1 (2026-12-04): the life cycle and methods (CA1, SA02 with CA2 decision tables), feasibility (CA3 finance), requirements (requirements-board).
  saFromBlueprint('SA01', '以校園圖書館系統走過規劃、分析、設計、實作、測試、部署與維護七個階段，認識各階段的目的、交付物與利害關係人，把工作清單歸到階段、排出檢查點的先後，並用示意數字比較缺陷越晚發現修正越貴的原因。', 45),
  saFromBlueprint('SA02', '比較瀑布、V 模型、螺旋、迭代增量與敏捷方法，認識敏捷宣言、Scrum 的角色、事件與產出物和 Kanban 的 WIP 限制，並用決策表依需求穩定度、風險與團隊條件替校園專案選出合適的開發方法。', 55),
  saFromBlueprint('SA03', '以校園圖書館系統為例，從技術、經濟、營運與時程評估可行性，依固定規則算出回收期、ROI 與 NPV 並說明各指標的限制，寫出含問題陳述、可量測目標與範圍的一頁提案，並辨識範圍蔓延的早期徵兆。', 55),
  saFromBlueprint('SA04', '以校園圖書館系統為例，學會用利害關係人分析決定要問誰、依情況選擇訪談、問卷、觀察、工作坊與原型，寫出不帶誘導的問題，並把訪談逐字稿整理成需求候選清單，標出衝突與待確認的問題。', 55),
  { ...saFromBlueprint('SA05', '以校園圖書館系統為例，把需求候選寫成可驗證的功能與非功能需求、符合 INVEST 的使用者故事與 Given–When–Then 驗收條件，再用 MoSCoW 在容量之內排出第一版，並以追溯矩陣連結需求、設計與測試。', 60), version: '1.0.1' },
  // SA-2a (2026-12-06): use-case modeling, the first lesson on model-diagram (MD1: a use-case diagram built in the structured
  // editor, the product owner's decisions SA0 §14.1a: no canvas, 「本課的規則」 apart from UML's own) with case-analysis (CA1) for the use-case description.
  { ...saFromBlueprint('SA06', '以校園圖書館系統為例，找出參與者、系統邊界與粒度合適的使用案例，畫出含 include 與 extend 的使用案例圖並分辨 UML 的規定與本課的規則，撰寫含主要、替代與例外流程及前後置條件的使用案例描述，再比較它與使用者故事的粒度與用途。', 60), version: '1.0.1' },
  // SA-2b (2026-12-09): process modeling on model-diagram's MD2 (DFD levels and balancing, BPMN with pools and lanes; the
  // product owner's decisions SA0 §14.1a: no canvas, 「本課的規則」 apart from BPMN's and DFD's own).
  saFromBlueprint('SA07', '以校園圖書館與校園書店為例，畫出環境圖與分解後的第 1 層 DFD 並檢查平衡、黑洞與奇蹟，以 BPMN 的事件、工作、互斥與平行閘道、池與泳道及訊息流描述訂單處理流程，分辨 BPMN 與 DFD 的規定與本課的規則，比較現況與改善後的流程，再判斷何時用 DFD、何時用 BPMN。', 60),
  // SA-2c (2026-12-11): class diagrams on model-diagram's MD3, with the † the product owner agreed to (SA0 §14.1a, 1:
  // program-code beside model-diagram, for the class skeletons in four languages), and sequence diagrams on MD4.
  { ...saFromBlueprint('SA08', '以校園圖書館系統為例，用名詞與動詞分析找出類別、屬性與操作，以關聯與多重性、聚合與組合、繼承、介面與相依畫出類別圖，分辨領域模型與設計類別圖、UML 的規定與本課的規則，再把類別圖寫成 C++、Java、Python 與 JavaScript 的類別骨架；練習替選課系統畫出類別圖並寫出選修的程式。', 75, true), extraLanguages: ['JavaScript'] },
  saFromBlueprint('SA09', '以校園圖書館系統為例，用生命線與同步、非同步、回覆、建立四種訊息畫出物件之間的合作，看懂控制權怎麼交接，以 alt、opt、loop 片段表示不同的情況並依情境展開，從使用案例推導循序圖，再與類別圖互相對照，補齊缺少的操作。', 60),
  // SA-3 (2026-12-11): activity diagrams and state machines on model-diagram's MD5, with the state machine as a program (†);
  // object-oriented design principles, a program lesson with class diagrams (MD3).
  { ...saFromBlueprint('SA10', '以校園圖書館系統為例，用活動圖畫出有決策、合併、分叉、匯合與泳道的流程，用狀態圖畫出一本館藏的狀態、事件、守衛與動作，找出走不到的狀態與沒有人處理的事件，再把狀態圖寫成 switch 與狀態表；練習畫出網路花店訂單的活動圖與狀態圖，修好請假單的狀態圖，並寫出電影票訂單的狀態表程式。', 75, true), extraLanguages: ['JavaScript'] },
  { ...saFromBlueprint('SA11', '以校園圖書館系統為例，用內聚與耦合、Information Expert 與 Creator、SOLID 五項原則判斷一個設計好不好改，並用重構一步一步改好，也分辨什麼時候不必抽象；練習替學生餐廳分配操作、反轉相依、拆開介面，並重構一段什麼都擠在一起的結帳程式。', 75), extraLanguages: ['JavaScript'] },
  // SA-4 (2026-12-12): architecture styles on model-diagram's MD6, with the weighted comparison on case-analysis (CA1).
  saFromBlueprint('SA12', '以校園圖書館系統為例，認識主從、分層、MVC、管線與過濾器、事件驅動與微服務六種架構風格，用元件與連接器的架構圖看出改動會影響誰，比較單體與微服務的取捨，再依品質屬性以加權決策矩陣選出適合的架構；練習把診所掛號系統分成三層、把訂便當平台改成事件驅動，並替售票系統算出兩種客戶各自適合的方案。', 65),
  { ...saFromBlueprint('SA13', '認識設計模式的三種分類，以圖書館的例子用類別圖與程式學會 Strategy、Observer、Factory Method 與 Adapter，比較 C++、Java、Python 與 JavaScript 各自的慣用寫法，也看懂什麼時候是過度設計；練習替線上商店的付款流程選擇模式、畫出類別圖，並寫出一支三個模式合作的付款程式。', 80), extraLanguages: ['JavaScript'] },
  saFromBlueprint('SA14', '以校園圖書館的講座報名表單為例，用 Nielsen 的十項可用性啟發法找出介面的問題並排出嚴重度，畫出每一種錯誤都回得去的使用者流程，認識線框圖與低保真原型，依 WCAG 檢查對比、鍵盤與替代文字，再規劃一次可用性測試；練習評估校慶路跑的報名表單並補上出錯時的流程。', 65),
  { ...saFromBlueprint('SA15', '以校園圖書館系統為例，認識設計文件寫給誰看，用 C4 模型的脈絡圖與容器圖由遠到近說明系統並讓兩張圖一致，用架構決策紀錄（ADR）寫下脈絡、決策、替代方案與後果，以文件即程式碼的方式維護，再依檢查清單做設計審查；練習畫出校園單車系統的兩張圖並填出追溯矩陣。', 65), version: '1.0.1' },
  { ...saFromBlueprint('SA16', '以圖書館的影印費為例，區分單元、整合、系統與驗收四個測試層級，用測試金字塔與風險排出測試的順序，以等價類別、邊界值與決策表挑出該測的值，寫成自動的單元測試，計算敘述涵蓋率與分支涵蓋率，並認識 TDD 與回歸測試；練習替網路書店設計測試，抓出七個藏起來的錯誤。', 75), extraLanguages: ['JavaScript'] },
  // SA-5 (2026-12-12): project planning on case-analysis's CA6 (schedules and velocity).
  saFromBlueprint('SA17', '以圖書館的行動借閱證為例，把專案拆成工作分解結構，用要徑法算出總工期、浮時與要徑，看懂甘特圖並回答「如果這件工作晚三天」，再以故事點、規劃撲克與速度估算還要幾個 Sprint，最後用風險登錄表依曝險排出先處理哪一個；練習替宿舍報修系統排時程、估迭代、排風險並選擇回應的方法。', 65),
  saFromBlueprint('SA18', '以校園圖書館從登記簿換到新系統為例，認識版本控制、分支策略與組態管理的四種活動，比較直接、平行、分階段與試點四種轉換策略出錯時的代價，規劃資料轉換的核對、使用者訓練與上線檢查清單，並用決策表寫出什麼時候要退回舊的做法；練習替有四個院區的動物醫院選策略、核對病歷、排出上線的週末並補完回復的決策表。', 65),
  { ...saFromBlueprint('SA19', '以上線兩年的圖書館系統為例，區分修正性、適應性、完善性與預防性四種維護，照變更請求的流程找出改動會影響誰，辨識五種程式碼異味，替沒有測試的舊程式記下現在的行為、一小步一小步重構並比對新舊的結果，再用本金與利息說明技術債該不該還；練習替運動中心分類變更、找出受影響的部分、排出先還的技術債，並重構計費的程式再加上新規則。', 75), extraLanguages: ['JavaScript'] },
  // SA-6 (2026-12-12): the capstone. The island is complete: SA01–SA20.
  saFromBlueprint('SA20', '替校園做一個失物招領系統，走完五個關卡：從訪談整理出有編號的需求，畫出使用案例圖、和類別圖一致的循序圖、一件失物的狀態圖與和脈絡圖一致的容器圖，把設計的決定寫成 ADR，用追溯矩陣檢查每一條需求都有測試，最後向總務長、值班人員與工程師各做一場簡報。', 90),
];

/** MIS-1 (2026-12-04): the information-systems island's first lessons, on the case-analysis capability SA built (engine stages CA1–CA2, no new stage; MIS0_CASE_ANALYSIS_CAPABILITY.md §3 and §13, INFORMATION_SYSTEMS_ISLAND.md). MIS-2 (2026-12-06) adds MIS04 (step tables, the product owner's decision, §9.1a) and MIS05; MIS-3 (2026-12-08) adds MIS06–MIS09 on CA7–CA9 (built in MIS-3a); MIS10 on waits for CA10–CA11. */
const informationSystems: Outline[] = [
  // MIS-1 (2026-12-04): information systems and the organization (CA1), the types of systems (CA1), strategy and competitive advantage (CA1, CA2 decision tables).
  misFromBlueprint('MIS01', '以連鎖飲料店「海風茶飲」為例，區分資料、資訊與知識，說出資訊系統的五個組成與它支援的作業、管理、策略層級，從社會技術觀點看組織結構與文化如何影響導入，並以示意數字描述資訊系統帶來的價值。', 45),
  misFromBlueprint('MIS02', '以一家區域醫院的十個系統，比較交易處理、管理報告、決策支援與高階主管資訊系統，認識協作與知識管理系統，區分功能別系統與 ERP、CRM、SCM 等企業系統，並說出每個系統的使用者、主要輸出與支援的決策類型。', 50),
  misFromBlueprint('MIS03', '以虛構的網路書店「島嶼書店」為例，用五力模型判讀產業的壓力、把日常工作對應到價值鏈，補完一般性競爭策略的決策表並把資訊系統方案歸到策略，評估優勢能否持續與網路效應的限度，再依策略對齊選出兩個方案。', 55),
  // MIS-2 (2026-12-06): business processes (CA1 step tables with a swimlane column, CA2 a decision table; published without
  // BPMN drawings by the product owner's decision, MIS0 §9.1a), IT infrastructure and cloud services (CA1 TCO and SLA values, CA2 a decision table).
  // MIS-BPMN (2026-12-09): 1.1.0 adds the BPMN diagrams (MD2): the current process beside its step table, and an exercise
  // that draws the improved one (MIS0 §9.1a's tracked follow-up).
  { ...misFromBlueprint('MIS04', '以連鎖飲料店「海風茶飲」的採購流程為例，區分核心與支援流程，把現況與改善後的流程寫成有泳道欄的步驟表並畫成 BPMN 圖，以週期時間、每件成本與錯誤率找出瓶頸，比較持續改善、精實與流程再造（BPR），並判斷哪些工作適合 RPA 或工作流程系統。', 55), version: '1.1.0' },
  misFromBlueprint('MIS05', '以虛構的「青石會計事務所」為例，盤點 IT 基礎建設的五個組成，比較地端、IaaS、PaaS 與 SaaS 的共同責任分工，算出兩個方案的三年總擁有成本（TCO），把 SLA 的可用率換成可停機的時間，評估委外與供應商鎖定的風險，再提出地端或雲端的建議。', 60),
  // MIS-3 (2026-12-08, batch 78): data governance and quality (CA7 a hidden completeness column, CA9 quality rules, the
  // rules exercise), e-commerce and digital platforms (CA7 funnel and channel metrics, CA8 charts, activity kpi-dashboard),
  // ERP (step tables with a swimlane column and no BPMN drawing, the product owner's decision, MIS0 §9.1a), CRM (CA7 RFM
  // bands and a segment lookup, CLV, monthly churn, CA8 a line chart, activity kpi-dashboard).
  misFromBlueprint('MIS06', '以連鎖飲料店「海風茶飲」分在 POS 與 CRM 兩個系統的會員資料為例，說明資料治理中擁有者、管理員、保管者與使用者的分工，以品質規則找出完整性、有效性、一致性、即時性與唯一性的問題並算出完整率，再以主資料管理（MDM）整合成一份可信的會員主檔。', 55),
  misFromBlueprint('MIS07', '以網路書店「島嶼書店」與虛構的二手書平台「潮間帶市集」為例，比較 B2C、B2B、C2C 與 O2O，分辨同邊與跨邊網路效應，說明支付、物流與信任機制，以轉換漏斗與 CTR、CPC、CPA、ROAS 找出流失最嚴重的階段與划算的通路，並把問題寫成可以檢驗的改善假設。', 55),
  // MIS-BPMN (2026-12-09): 1.1.0 adds order-to-cash in BPMN and an exercise that draws the gift-box order (MD2).
  { ...misFromBlueprint('MIS08', '以連鎖飲料店「海風茶飲」的企業禮盒訂單為例，說明 ERP 如何以單一資料庫整合銷售、採購、庫存、財務與人資，追蹤訂單到收款與採購到付款在各模組留下的單據與分錄並畫成 BPMN 圖，比較客製化與配合套裝流程的取捨，並以風險登錄表評估導入的成功因素與風險。', 55), version: '1.1.0' },
  misFromBlueprint('MIS09', '以連鎖飲料店「海風茶飲」的會員計畫為例，區分作業型、分析型與協同型 CRM，用 RFM 分數與族群決策表替會員分群，以固定的教學公式算出顧客終身價值（CLV）與月流失率，再以決策表設計尊重會員同意的保留方案。', 55),
  misFromBlueprint('MIS10', '以連鎖飲料店「海風茶飲」的紙杯供應鏈為例，區分物流、資訊流與金流，以本課固定的訂貨規則逐週模擬，重現長鞭效應並比較資訊分享前後各層訂單的放大倍數，再比較推式與拉式、JIT 與安全庫存的取捨，以教學公式算出安全庫存與再訂購點，並說明 SCM 系統、EDI、條碼與 RFID 的用途。', 60),
  misFromBlueprint('MIS11', '以連鎖飲料店「海風茶飲」上半年的銷售倉儲為例，區分 OLTP 與 OLAP，說明 ETL 與 ELT 以及資料倉儲、資料市集與資料湖的差異，以事實表與維度表設計星狀綱要，並用 SQL 做切片、切塊、上捲（以 UNION ALL 加上小計）與下鑽。', 60),
  misFromBlueprint('MIS12', '以連鎖飲料店「海風茶飲」的營運儀表板為例，說明資料從 POS 經 ETL 與資料倉儲走到儀表板的 BI 架構，從目標出發設計 KPI 並區分領先與落後指標，依問題選擇趨勢、比較與組成的圖表、看穿截斷數值軸與只看合計的誤導，再區分描述、診斷、預測與處方四個分析層次。', 60),
  misFromBlueprint('MIS13', '以連鎖飲料店「海風茶飲」的展店決策為例，說明決策支援系統的資料、模型與使用者介面，以本課的損益模型做假設分析、目標搜尋與敏感度分析，用整數百分比的機率算出期望值，以決策樹與風險政策比較三個方案，並辨識決策偏誤與群體決策支援系統的對策。', 60),
  misFromBlueprint('MIS14', '以合併成三個辦公室的「青石會計事務所」為例，區分 IT 治理與 IT 管理、說明業務與 IT 對齊，比較 COBIT 與 ITIL 的定位，以 RACI 矩陣界定 IT 決策的權責並從現況權責表找出治理缺口，再以可用率與 SLA 內解決率等指標設計績效與合規的衡量方式。', 55),
  // MIS-4a (2026-12-12, batch 103, MIS0 §19): information security on 青石's client portal (the risk matrix a CA2 decision
  // table, SLE, ALE and controls' net benefit CA7 columns) and privacy, ethics and regulation on 海風茶飲's member App.
  misFromBlueprint('MIS15', '以一年後的「青石會計事務所」為客戶入口網站建立 ISMS 為例，認識 ISO/IEC 27001 的架構與 PDCA，從資產、威脅、弱點與衝擊評鑑風險，用 5 × 5 風險矩陣排出處理的順序，以本課的公式算出 SLE 與 ALE、比較控制措施的年淨效益，再以 RTO 與 RPO 檢查備份、選擇復原策略並排出事件應變的步驟。', 60),
  misFromBlueprint('MIS16', '以連鎖飲料店「海風茶飲」的新版會員 App 為例，用倫理分析的步驟討論背景定位的兩難，以告知、同意、目的限制與最小化檢查 App 與門市的做法，用欄位清單與欄位 × 用途矩陣找出不該蒐集的資料，在原則的層次比較台灣個人資料保護法與歐盟 GDPR，辨識智慧財產、資料蒐集與監控的議題，並以隱私設計提出改善建議。', 55),
  // MIS-4b (2026-12-12, batch 104, MIS0 §21): IT project portfolios at 青石 (CA11), digital transformation at 石岸螺絲 and
  // the two delivery systems of 青嶺物流.
  misFromBlueprint('MIS17', '以「青石會計事務所」明年的 IT 預算為例，把商業個案分成成本、效益、風險與替代方案，用 NPV、ROI 與回收期比較五個候選專案並看懂三個指標為什麼排出不同的順序，以策略契合度與風險建立評分矩陣，在預算、必選與相依的條件下排出 NPV 合計最高的投資組合，再規劃效益實現的追蹤與專案的停損條件。', 60),
  misFromBlueprint('MIS18', '以創立四十年的「石岸螺絲」為例，區分數位化、數位優化與數位轉型，分析補貨服務在商業模式、流程與組織文化上的改變，以影響力與關注度方格和 ADKAR 規劃利害關係人的溝通、處理抗拒，排出三年的轉型路線圖，並用領先指標、落後指標與停機時數的成長率衡量成效。', 60),
  misFromBlueprint('MIS19', '以「青嶺物流」兩次導入行動簽收系統為個案，用 DeLone 與 McLean 的資訊系統成功模型和問卷找出最弱的面向，把第一次失敗的原因分成技術、管理與組織，用科技接受模型 TAM 比較兩個試行站的接受度，再排出結構化的個案分析報告，寫出可行的改善建議並把經驗留給下一次導入。', 55),
  misFromBlueprint('MIS20', '替家具公司「木岸家居」寫一份三年的資訊系統策略規劃書，走完五個關卡：從訪談與一張訂單的流程找出問題，把需求交給 ERP、CRM、SCM 與 BI 並決定主資料的來源，在預算內選出投資組合，用風險等級、ALE 與 RACI 安排風險與治理，最後排出里程碑，並用 KPI 的達成率檢查進度。', 75),
];

/**
 * AIF-0 (2026-11-22): a Python-only program lesson of an AI island, written from its blueprint outline (slug, title,
 * objectives, concepts, difficulty, prerequisites). The blueprint's exercises there are code-python, so the lesson's
 * examples and exercises are Python, run by the tests; its blueprint activity (search-tree, game-tree…) is not built yet
 * and the lesson shows one of the implemented shared visualizations instead, never a stand-in.
 */
export function pythonFromBlueprint(lessonId: string, summary: string, minutes: number, visualization: VisualizationType): Outline {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId);
  if (!b || b.islandId !== 'ai-foundations') throw new Error(`${lessonId} is not an AI foundations lesson of the blueprint`);
  return { slug: b.slug, title: b.title, summary, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as Difficulty,
    minutes, prerequisites: b.prerequisites as LessonId[], recommended: b.recommended as AnyLessonId[], apcs: ['none'], visualization,
    status: 'complete', version: '1.0.0', capabilities: ['python-code'], blueprintId: lessonId };
}

/** AIF-1 (2026-11-22): the AI foundations island's first lessons, Python only (python-code, AIF0_PYTHON_CAPABILITY.md); AIF-2 adds AIF06–AIF10, AIF-3 AIF11–AIF15, AIF-4 AIF16–AIF19, AIF-5 the capstone AIF20. */
const aiFoundations: Outline[] = [
  pythonFromBlueprint('AIF01', '用 AI 的四種定義、理性代理人與圖靈測試判斷什麼算 AI，比較狹義 AI 與通用 AI、符號式與資料驅動兩條路線，並以明確的規則把日常系統分類為規則式程式或 AI 系統。', 45, 'conditional-branch'),
  pythonFromBlueprint('AIF02', '從 1956 年達特茅斯會議、早期符號 AI、MYCIN 與 XCON 等專家系統和兩次 AI 寒冬，到感知器與 XOR、1986 年普及的反向傳播、2012 年的 AlexNet 與 2017 年 Transformer 之後的基礎模型，比較符號主義、連結主義與統計學習，說明運算力、資料與演算法如何推動每一波興起，並以 Python 實作前向鏈結專家系統、學會 AND 卻學不會 XOR 的整數感知器，以及依時期分組的 AI 時間軸。', 45, 'none'),
  pythonFromBlueprint('AIF03', '以 PEAS 描述任務、分類環境並比較五種代理人，再用 Python 寫出在格子世界中吸塵的反射型代理人。', 50, 'array-index'),
  pythonFromBlueprint('AIF04', '把問題形式化為狀態、動作、轉移模型、目標測試與路徑成本，在同一個搜尋框架中比較 BFS、UCS、DFS 與迭代加深搜尋的完備性、最佳性與展開節點數。', 60, 'tree-traversal'),
  pythonFromBlueprint('AIF05', '依估計的剩餘成本引導搜尋：貪婪最佳優先、A* 的 f = g + h、可接受與一致的啟發函數，以及格子尋路。', 60, 'graph-traversal'),
  pythonFromBlueprint('AIF06', '以目標函數地形說明區域最大、高原與山脊，用 Python 在 8 皇后上實作最陡上升、橫移與隨機重啟、模擬退火的 exp(Δ/T) 接受機率與溫度排程，以及基因演算法的選擇、交配與突變，並以固定種子比較各方法的成功率與步數。', 55, 'array-index'),
  pythonFromBlueprint('AIF07', '把雙人零和、完全資訊遊戲寫成遊戲樹，讓 MAX 與 MIN 輪流取最大與最小值倒推出 minimax 值，數出井字遊戲完整遊戲樹的 549,946 個節點與 5,478 個盤面，說明深度限制、評估函數與地平線效應，並以 Python 實作不會輸的井字遊戲 AI。', 55, 'recursion-tree'),
  pythonFromBlueprint('AIF08', '在 minimax 上加入 alpha 與 beta 剪掉不影響結果的分支，量測行動排序省下的節點數，並以 expectiminimax 處理機率節點、以 UCB1 的蒙地卡羅樹搜尋選擇走法。', 55, 'recursion-tree'),
  pythonFromBlueprint('AIF09', '把地圖著色、考試排程與數獨寫成變數、值域與限制，以回溯搜尋加上前向檢查與 AC-3 弧一致性縮小值域，用 MRV、degree 與 LCV 決定順序，並以 Python 寫出解地圖著色與 4 × 4 數獨的 CSP 解題器。', 60, 'recursion-tree'),
  pythonFromBlueprint('AIF10', '比較規則、語意網路、框架與本體論，用主詞—述詞—受詞三元組建立校園知識圖譜，以類別階層、繼承與企鵝的例外說明預設推理，並以 Python 寫出直接查詢、繼承查詢與沿指定述詞做 BFS 的多步關係查詢，再和 ER 模型比較表達能力。', 50, 'graph-traversal'),
  pythonFromBlueprint('AIF11', '以命題、連接詞與真值表定義語法和語意，用列舉模型的模型檢查判斷蘊涵、可滿足性與有效性，以真值表說明 modus ponens 等推論規則的可靠性，把語句轉成 CNF 以歸結反證，並以 Python 對 Horn 子句實作前向鏈結與後向鏈結。', 60, 'dp-table'),
  pythonFromBlueprint('AIF12', '說明命題邏輯為何不夠，以物件、述詞、函數與常數描述家族關係，正確使用全稱與存在量詞翻譯中文敘述並避開 ∀ 配 ∧、∃ 配 ⇒ 的錯誤，用 Python 實作含 occurs check 的合一與一階前向鏈結推導隱含的親屬關係，再說明一階歸結的半可判定性並和知識圖譜查詢比較。', 60, 'variable-state'),
  pythonFromBlueprint('AIF13', '從代理人為何需要以機率表示信念談起，以隨機變數與完整聯合分布做邊際化、條件機率、乘法規則與連鎖規則，用列舉與正規化 α 回答查詢，說明獨立與條件獨立如何把指數大小的表格縮小，並以 Fraction 精確計算、以固定種子的模擬估計機率。', 50, 'dp-table'),
  pythonFromBlueprint('AIF14', '從乘法規則推導貝氏定理，區分先驗、概似、證據與後驗，以醫療檢測的精確分數說明基本比率謬誤，用正規化與枚舉從聯合分布回答查詢，在條件獨立下逐一更新多個證據，並以 Python 寫出加上 Laplace 平滑與對數機率的單純貝氏文字分類器。', 50, 'variable-state'),
  pythonFromBlueprint('AIF15', '以有向無環圖與條件機率表建立警報情境的貝氏網路，用因式分解比較參數數量，從鏈、分叉與對撞讀出條件獨立與 d-分離，以枚舉推論算出兩通電話後闖空門的精確後驗，再以變數消去重複使用因子，並用固定種子的拒絕抽樣與似然加權近似同一個答案。', 60, 'recursion-tree'),
  pythonFromBlueprint('AIF16', '以馬可夫性質與轉移矩陣描述隨時間變化的狀態，用 Fraction 計算 n 步分布並解出精確的穩態分布、說明它存在、唯一與收斂的條件，以固定種子模擬馬可夫鏈，再以隱馬可夫模型區分隱藏狀態與觀察，用前向演算法加正規化做濾波、以 log 機率與 backpointer 的 Viterbi 找最可能的狀態序列，並說明 Baum–Welch 如何學習參數。', 60, 'dp-table'),
  pythonFromBlueprint('AIF17', '從理性代理人最大化期望效用談起，以效用函數與樂透表達偏好，用凹效用、確定等值與風險貼水說明風險態度，以決策表套用最大期望效用原則，用決策樹倒推與決策網路結合機率、決策與效用節點，計算完美與不完美資訊的價值，並簡述 von Neumann–Morgenstern 公理與 Allais 悖論。', 50, 'variable-state'),
  pythonFromBlueprint('AIF18', '以狀態、動作、轉移機率、獎勵與折扣因子定義地板會滑的格子世界 MDP，說明隨機轉移下為什麼需要策略而不是一條計畫，計算折扣報酬並推導貝爾曼方程，用 Python 實作同步價值迭代與 δ < θ 的停止規則、依固定順序處理平手取出最佳策略，比較策略迭代的評估與改進，觀察折扣因子與生存獎勵如何改變策略，並說明模型未知時的強化學習與 Q-learning。', 60, 'dp-table'),
  pythonFromBlueprint('AIF19', '從資料、標籤、代理變數、回饋迴圈與部署情境找出 AI 系統的傷害來源，以分組混淆矩陣計算選取率、真陽性率、偽陽性率與精確率並說明基本比率不同時這些公平性指標無法同時相等，用資料最小化、k-匿名與 Laplace 機制的差分隱私保護個人資料，再以可解釋性、穩健性、人類監督、文件化、影響評估與歐盟 AI 法的風險分級，為自動審核系統做風險評估。', 50, 'dp-table'),
  pythonFromBlueprint('AIF20', '把整座島接成一個迷宮對戰代理人：以 A* 與可接受的曼哈頓距離規劃三條穿越路線，用深度限制的 alpha-beta 與 BFS 評估函數判斷守衛是最佳對手時何時能穿越，以隱馬可夫模型的前向演算法從雜訊讀數濾出守衛的位置並以期望效用選路，用價值迭代解出「穿越或等待」的 MDP 並與 minimax 規則比較，最後以固定種子的模擬分開報告成功、被抓與交給人類的比例，設計決策紀錄與人類監督，寫出含風險分級的設計報告。', 120, 'challenge-stages'),
];

/** LNX-1 (2026-11-22): the Linux systems island's first lessons, written with the terminal capability (LNX0_TERMINAL_CAPABILITY.md); LNX-2 adds LNX05–LNX07, LNX-3 LNX08–LNX11, LNX-4 LNX12–LNX14, LNX-5 the capstone LNX15. */
const linuxSystems: Outline[] = [
  terminalFromBlueprint('LNX01', '從核心、使用者空間與 GNU 工具說明 Linux 是什麼，比較 Debian／Ubuntu 與 RHEL 系發行版、LTS 版本的支援週期與伺服器和桌面的取捨，並在三台模擬機器上用 uname、hostname、/etc/os-release 與 df 辨認系統。', 40),
  terminalFromBlueprint('LNX02', '分辨終端機、Shell 與主控台，讀懂 user@host:路徑$ 與 root 的 # 提示字元，拆解指令的短選項、長選項與參數（含空白與引號），用 man 與 --help 查出需要的選項，並從 command not found、invalid option、missing operand 等錯誤訊息找出打錯的地方。', 45),
  terminalFromBlueprint('LNX03', '走一遍 FHS 的主要目錄（/etc、/var/log、/home、/root、/tmp、/opt、/srv，以及由核心產生的 /dev 與 /proc），用 pwd、cd 與 ls 的 -l、-a、-h、-d 以絕對與相對路徑（.、..、~）在目錄樹上移動，認識掛載點並以 df、df -h、df -T 找出路徑所在的檔案系統，再用 du -sh 估計目錄占用的空間。', 50),
  terminalFromBlueprint('LNX04', '用 mkdir -p 與 touch 建立目錄與檔案，分辨 cp、mv 的複製、改名與搬移（含多個來源與悄悄覆寫），以萬用字元 * ? [...] 一次挑出一批檔案並看懂隱藏檔為什麼不被 * 選到，用 ln -s 與 readlink 管理符號連結、比較硬連結，並養成先列出再 rm 的習慣，避免無法復原的誤刪。', 55),
  terminalFromBlueprint('LNX05', '用 cat、less、head、tail 查看日誌，以 grep 的 -i、-n、-v、-c、-w 與基本正規表示式（. ^ $ 方括號）找出需要的行，用管線把 cut、wc、sort、uniq 接成 sort | uniq -c | sort -rn | head 的次數排行，分辨標準輸出與標準錯誤並以 >、>>、2>、2>&1、< 與 /dev/null 重新導向，避開 uniq 前忘了排序、> 覆寫與 sort f > f 清空檔案的陷阱。', 55),
  terminalFromBlueprint('LNX06', '說明使用者、群組與 UID／GID（root 是 0、系統帳號在 1000 以下、一般使用者從 1000 開始，由 /etc/login.defs 設定），讀懂 /etc/passwd 與 /etc/group 的欄位與密碼為什麼放在 /etc/shadow，分清主要與附加群組，用 useradd（-m、-s、-G、-r）與 groupadd 建立帳號，以 usermod -aG 加入群組並避開少了 -a 的 -G 陷阱，理解新群組為什麼要重新登入或 newgrp，比較 root 與 sudo，並以不能登入的服務帳號落實最小權限。', 50),
  terminalFromBlueprint('LNX07', '讀懂 ls -l 的類型字元與擁有者／群組／其他人三組權限，分辨 r、w、x 對檔案與目錄的不同意義（目錄的 x 是進入、w 是建立與刪除名稱），依擁有者 → 群組 → 其他人只看第一個符合的那一組判斷存取，用 chmod 的八進位與符號寫法、chown、chgrp 與 umask 給檔案與目錄最小必要權限，並認識 setuid、setgid 與 sticky 位元。', 55),
  terminalFromBlueprint('LNX08', '分辨程式與行程、讀懂 PID 與 PPID，用 ps aux、ps -ef 的欄位與 ps --sort、top -b -n 1 找出吃 CPU 與記憶體的行程，以 &、jobs、fg、bg 與 Ctrl+C、Ctrl+Z 管理前景與背景工作，依 SIGTERM → SIGKILL 的順序用 kill 結束行程（SIGHUP 重新載入、SIGINT 中斷，只有擁有者與 root 能送訊號），並用 $? 讀懂 0、1、2、126、127 與 128＋N 的結束碼。', 55),
  terminalFromBlueprint('LNX09', '說明套件與套件管理器（.deb／dpkg 與 apt、.rpm／rpm 與 dnf），讀懂套件庫的 suite 與 component、分清只更新清單的 apt update 與真正升級的 apt upgrade，看懂 apt 為什麼一起安裝相依套件與自動安裝的標記，用 apt install、remove、purge、autoremove 安裝與移除軟體（remove 留下設定檔成為 rc），以 apt show、apt policy、apt list --upgradable 查詢版本，用 apt-mark hold 鎖定版本並了解永久鎖定的風險，再以 unattended-upgrades、測試環境、維護時段與核心更新後的重新開機規劃伺服器的安全更新策略。', 55),
  terminalFromBlueprint('LNX10', '說明 init 與 PID 1 的角色，分辨套件放在 /usr/lib/systemd/system 與管理員放在 /etc/systemd/system 的 unit 檔及 /etc 整份優先的規則，用 systemctl 的 start、stop、restart、reload 操作服務並讀懂 status 的 Loaded、Active、Main PID 與日誌，分清 enable（WantedBy 建立的開機連結）與 start，替程式寫出含 User=、Restart=、RestartSec= 的 service unit 並在修改後 daemon-reload，再以 Restart=on-failure、啟動上限與 After、Requires、Wants 管理重新啟動與服務相依。', 60),
  terminalFromBlueprint('LNX11', '分辨 journald 的 journal 與 /var/log 的文字檔（Ubuntu 的 syslog、auth.log、kern.log 與程式自己的日誌），知道只有 root、adm 與 systemd-journal 群組讀得到系統日誌，用 journalctl 的 -u、-p（0–7 的日誌等級與範圍）、--since／--until（絕對時間、today、相對時間）、-n、-r、-g 依服務與時間範圍過濾，接上 grep、wc -l 與 sort | uniq -c 計數，讀懂 permission denied、address already in use、no space left on device、Out of memory 與 Failed password，並說明 logrotate 與 journald 的大小上限如何以日誌輪替避免磁碟被寫滿。', 50),
  terminalFromBlueprint('LNX12', '分辨用戶端 ssh 與伺服器 sshd（連接埠 22），用 ssh 使用者@主機 開啟工作階段或執行單一指令並讀懂 255 的結束碼，依序說出 TCP、版本交換、金鑰交換、主機金鑰驗證、使用者認證與 channel 的協定步驟，以 ssh-keygen 產生 ed25519 公私鑰（私鑰 600 不離開用戶端、~/.ssh 700）並用 ssh-copy-id 安裝到 authorized_keys，用 ssh-keyscan 與 ssh-keygen -l 核對指紋寫入 known_hosts、說明主機指紋防止的中間人攻擊並在金鑰改變時先核對再以 ssh-keygen -R 更新，最後以排在 50-cloud-init.conf 之前的 drop-in 設定 PasswordAuthentication no 與 PermitRootLogin，經 sshd -t 檢查後 reload，安全地改成只允許金鑰登入。', 55),
  terminalFromBlueprint('LNX13', '寫出以 #!/bin/bash 開頭、以 chmod u+x 與 ./ 執行的指令稿並分辨 bash script.sh 與 PATH 的差別，用變數、雙引號（"$var" 與含空白的檔名）、$1、$#、"$@"、$( ) 與 $(( )) 處理參數與運算，以結束碼、if、test、[ ] 與 [[ ]] 比較檔案、字串與整數，用 for、while read、case 與含 local、return 的函式組成流程，並以 set -euo pipefail（含它在條件、&&／||、((n++)) 與 local 的例外）、set -x、寫到標準錯誤的訊息與非零結束碼寫出遇到錯誤就停止的可靠指令稿。', 60),
  terminalFromBlueprint('LNX14', '讀寫 crontab 的五個時間欄位（範圍、清單、步進、名稱與 @daily 等簡寫，以及日與週兩欄的 OR 規則），分辨使用者的 crontab 與多一個使用者欄位的 /etc/crontab、/etc/cron.d，掌握 cron 精簡的環境（PATH、家目錄、% 代表換行）與輸出被寄出或丟掉而必須導向日誌的原因，認識機器時區與夏令時間的陷阱，把工作寫成 .timer 與 .service 一組並以 OnCalendar=、Persistent=、list-timers、journal 與 systemd-analyze calendar 管理與驗算，比較 cron 與 systemd timer 的取捨，再以 flock -n 避免重疊執行。', 55),
  terminalFromBlueprint('LNX15', '接手一台小公司的 Ubuntu 伺服器並完成一天的維護：規劃帳號與群組、以 usermod -G 收回實習生的 sudo 並建立 root:ops 770 的共用目錄，核對主機指紋後安裝 SSH 金鑰、在排序優先的 sshd_config.d 檔案關閉密碼登入，以不能登入的系統帳號與 Restart=on-failure 部署 systemd 服務，從 status、journal、sudo 紀錄與應用程式日誌追查撞到啟動上限的停擺並修復，結束持有鎖的舊備份、以 set -euo pipefail 的指令稿搭配 /etc/cron.d 與 flock -n 排程備份並實際跑一次，最後鎖定需要資料遷移的套件、套用安全更新，寫下變更紀錄、檢查清單與負責任維運的原則。', 120),
];

/** SRV-1 (2026-11-22): the network and servers island's first lessons, on the terminal capability with network-protocol scenes (SRV0_SERVER_CAPABILITY.md); SRV-2 adds SRV04–SRV06; SRV-3 adds SRV07–SRV10; SRV-4 adds SRV11–SRV13; SRV-5 the capstone SRV14. */
const networkServers: Outline[] = [
  serverFromBlueprint('SRV01', '分辨公有、私有（RFC 1918）與迴路位址並說明 NAT 為什麼讓外面連不進私有位址，用 ip -br addr、ip addr、ip route 與 ip route get 看懂介面、網段與預設閘道，以 /etc/services 與 getent services 對照常見服務埠，把 socket 理解為協定加上位址與埠並分清 LISTEN 與 ESTAB，說明綁定 127.0.0.1、介面位址與 0.0.0.0 對其他主機的可達性有何不同（0.0.0.0 不等於對網際網路開放，還要看 NAT 與防火牆），用 sudo ss -tlnp 與 lsof -i 找出監聽的程式，再從另一台主機以 nc -zv 依 succeeded、Connection refused 與 timed out 判斷問題出在位址、埠還是服務。', 50),
  serverFromBlueprint('SRV02', '在自己的 BIND 伺服器上新增與修正 A、CNAME 等記錄，用 dig 從權威伺服器與解析器兩邊驗證，並依 TTL 與快取安排網站搬家。', 55),
  serverFromBlueprint('SRV03', '用 curl -v 讀懂一次 HTTP 往返：* 開頭的名稱解析與 TCP 連線、> 開頭的請求列與 Host、User-Agent、Accept 標頭、< 開頭的狀態列與 Content-Type、Content-Length、Location、Cache-Control 等回應標頭，分辨送出 HEAD 的 -I 與加印標頭的 -i，依 2xx 到 5xx 的狀態碼（200、201、204、301、302、304、400、401、403、404、500、502、503、504）與 curl 自己的錯誤碼 6、7、28 判斷問題在用戶端、網路還是伺服器，以 -w 的 %{http_code} 巡檢、-f 讓錯誤變成結束碼，用 -L、%{url_effective} 與 --max-redirs 追蹤重新導向鏈，從 Re-using existing connection 與 Connection: close 看懂 keep-alive 的連線重用，再以 -X、-d、-H（含選擇虛擬主機的 Host 標頭）送出指定的方法與標頭，並用 --resolve 在 DNS 切換前測試新主機。', 55),
  serverFromBlueprint('SRV04', '說明憑證的 subject、SAN、簽發者與有效期間，分清葉憑證、中繼憑證、根憑證與信任庫，看懂 TLS 交握中的 SNI 與伺服器送出的憑證鏈，用 certbot certonly --webroot 經由 ACME 的 HTTP-01（公開 DNS 與 80 埠）向 Let\'s Encrypt 申請憑證並從 DNS、逾時、404 與轉址判斷驗證失敗的原因，以 fullchain.pem 與 privkey.pem 安裝到 nginx 並修正只送出葉憑證（unable to verify the first certificate）的伺服器，用 certbot certificates、renew、--dry-run、certbot.timer 與 deploy hook 讓 90 天的憑證自動更新並由 nginx 載入，了解 HSTS 的作用與過長 max-age、includeSubDomains、preload 的風險，再以 openssl x509 -checkend 與 s_client 監控到期。', 60),
  serverFromBlueprint('SRV05', '分辨網頁伺服器（nginx 的 master 與 www-data 的 worker）與應用伺服器（gunicorn 的 sync worker）的職責，依 location 的最長前綴判斷靜態檔案由 nginx 以 alias 直接讀磁碟、動態請求交給 upstream，用 ps 與 sudo ss -tlnp 看出誰在 0.0.0.0:80／443、誰只綁 127.0.0.1:8000 與 5432 並說明應用伺服器為什麼只綁迴路位址，比較每個請求一個行程、執行緒池與事件迴圈三種並行模型，以 worker_processes × worker_connections 估計連線上限，並依 client、keep-alive 與 upstream 的逾時說明 502 與 504 在這個架構中的意思。', 50),
  serverFromBlueprint('SRV06', '認識 Ubuntu 上 nginx 的 nginx.conf、sites-available 與 sites-enabled 連結、conf.d 與 main、events、http、server、location 五層區塊，以 listen、server_name、root、index 與 try_files $uri $uri/ =404 寫出靜態網站的 server 區塊，說明 nginx 依精確名稱、萬用字元、正規表示式與 default_server 選 server，依 =、最長前綴、^~ 與依序比對的正規表示式選 location，分辨 root 與 alias 和 add_header 的繼承，先 nginx -t 再 systemctl reload 不中斷地套用設定（reload 失敗保留舊設定、restart 失敗讓網站停擺），並從 combined 格式的存取日誌與錯誤日誌找出 404 與 403（缺 index 或 www-data 的權限）的原因。', 60),
  serverFromBlueprint('SRV07', '分辨反向代理與正向代理並說明單一入口、TLS 終止、依路徑路由與藏起後端的作用，依 proxy_pass 有沒有 URI 部分預測送到後端的路徑（結尾斜線造成的 /v1orders、//orders 與 /api/api/orders），以 Host、X-Real-IP、X-Forwarded-For（$proxy_add_x_forwarded_for）與 X-Forwarded-Proto 讓應用拿到顧客的真實 IP 與 https 並從右邊讀可信的位址，留意 proxy_set_header 只在沒有自己的設定時才繼承，把同一網域的路徑分給本機與私有網段的多個服務，以 proxy_http_version 1.1 與 Upgrade、Connection 標頭讓 WebSocket 得到 101 而不是 426，並從 error.log 分辨 502（Connection refused）與兩種 504（連不上與等不到），決定修後端、修位址或只替需要的路徑調整 proxy_read_timeout。', 60),
  serverFromBlueprint('SRV08', '說明水平擴展為什麼要讓 session、上傳的檔案與資料庫由各台後端共用，用 nginx 的 upstream 區塊與 proxy_pass 把請求分給三台後端，看懂平滑加權輪詢算出的順序與 reload 時的重設、least_conn 以進行中的連線數除以權重選擇後端，比較 ip_hash 與 cookie 黏著連線的代價，以 max_fails、fail_timeout 的被動健康檢查自動避開故障的節點並讓 backup 在主要後端都不能用時接手，分辨 L4 與 L7 的負載平衡，再用 down 加上 reload 不中斷地把一台後端排空維護。', 55),
  serverFromBlueprint('SRV09', '說明主機防火牆在 netfilter 中的位置與它和雲端安全群組的分工，以 ufw 的預設拒絕連入、允許連出與依連接埠、協定和應用程式設定檔（OpenSSH、Nginx Full）的允許規則保護網站伺服器，用 from 網段 to any port 22 限制管理埠的來源並以 limit 減緩猜密碼，依第一條符合的順序以 status numbered、insert 與 delete 管理規則（含 IPv6 副本與刪除後往前移的編號），從另一台主機以 nc 與 curl 分辨丟棄的逾時與拒絕的 Connection refused，理解狀態追蹤為什麼讓開著的 SSH 工作階段在 ufw enable 之後存活、新的連線卻被丟棄，並先允許 SSH 再啟用、另開新連線驗證來避免把自己鎖在外面，再用 nft list ruleset 讀懂同一套原則，寫出含 ct state established,related 與 iif lo 的最小規則集（沒有 iif lo 時連 127.0.0.1 也逾時），以 nft -c -f 檢查、nft -f 一次載入。', 55),
  serverFromBlueprint('SRV10', '以跳板機落實最小暴露（只有 bastion 的 22 埠對外、內網主機只讓 bastion 連線），用 ssh -J 與 ~/.ssh/config 的 Host 區塊（HostName、User、IdentityFile、ProxyJump）經由跳板機管理私有網段，分辨跳板機不套用命令列的 -i 與 -o，以本機轉送 -L 把內網的資料庫與只綁 127.0.0.1 的管理頁面拉到筆電（目的主機由 SSH 伺服器那一端解析、內網那一段不在 SSH 加密裡），以遠端轉送 -R 把筆電的服務借給伺服器並理解 GatewayPorts，用 -f -N 開背景通道、以 ss -tlnp、pgrep -af 找出並用 kill 或 pkill -f 關掉被遺忘的通道，說明 ProxyJump 比 agent 轉送安全的原因，並在 sshd 以 AllowTcpForwarding local、GatewayPorts no 與 AllowAgentForwarding no 限制跳板機的轉送。', 55),
  serverFromBlueprint('SRV11', '依資源的性質選擇 Cache-Control（含雜湊檔名的靜態檔 public, max-age=31536000, immutable、HTML 用 no-cache、個人化的 API 用 private 或 no-store、共用快取的 s-maxage），以 ETag、Last-Modified 與 304 看懂驗證器，在 nginx 的 location 以 add_header 設定標頭並留意它的繼承，從 X-Cache 與 Age 讀出 CDN 邊緣節點的 HIT 與 MISS、用 sleep 觀察過期並算出快取命中率與回到來源伺服器的請求數，找出 Set-Cookie、private、Vary 與查詢字串造成的 MISS（以及 proxy_ignore_headers Set-Cookie 的風險），認識來源端 nginx 的 proxy_cache 與 X-Cache-Status 的 MISS、HIT、EXPIRED，並用靜態資源版本化（先上傳新檔名、最後換 HTML）取代每次部署的快取清除，只在內容必須立刻下架時才清除。', 55),
  serverFromBlueprint('SRV12', '以由下而上的方法排查「連不上」：用 ip -br addr、ip route 與 ip route get 確認本機的介面與路由，以 getent hosts 對照 dig 與 dig @DNS 伺服器找出 /etc/hosts 蓋過 DNS 的舊記錄並讀懂 dig 的 status、flags、TTL 與 SERVER，理解 ping 不通不代表主機關機（ICMP 可能被防火牆丟棄），用 traceroute 與 mtr --report 分辨中間不回應或限速的路由器與一路延續到終點的遺失，以 nc -zv 的 succeeded、refused、timed out 與伺服器上的 ss -tlnp 判斷埠與綁定的位址（修正只綁 127.0.0.1 的 nginx 並 reload），用 curl -v 與 curl -w 的 time_namelookup、time_connect、time_starttransfer、time_total 分出 DNS、連線與伺服器處理各花多少時間，最後以 tcpdump -r 讀擷取檔，分辨完整的三向交握、SYN 換來 RST，與一再重送卻沒有回覆的 SYN。', 55),
  serverFromBlueprint('SRV13', '以一致的方法處理網站變慢或出錯的事故：先把症狀描述成「什麼壞了、影響誰、從什麼時候開始」，再依便宜又可能的順序提出並驗證假設、一次只改一件事；從 nginx 的 error.log 分辨 502（後端沒有執行、當掉或在 crash loop 裡被 systemd 放棄、埠寫錯）與 504（資料庫的鎖、連線池耗盡、CPU 滿載、慢的相依服務，或 while connecting 的位址與防火牆），用 df -h、du、journalctl -k、top -b -n 1 與 ps 看出磁碟、記憶體（OOM killer）與 CPU 的耗盡並說明刪除仍被開著的日誌檔為什麼不會釋放空間，以時間為錨點用 grep、sed -n 與 journalctl --since／--until 把 access.log、error.log、應用程式與整台系統的 journal、資料庫與部署紀錄關聯起來，再以回滾、補上防火牆規則、停止吃掉記憶體的工作修復事故，從使用者那一端的公開網址驗證，最後寫下時間線。', 60),
  serverFromBlueprint('SRV14', '把搬家當天的網域修好並用 certbot --nginx 取得 HTTPS 憑證，以 nginx 終止 TLS、把請求與轉送標頭交給私有網段的兩台應用伺服器（max_fails 與 backup），用 ufw 與 ssh -J 讓 22 只經由跳板機、8080 只給網頁伺服器，依資源設定 Cache-Control 並確認 CDN 邊緣節點的 HIT，以 dig、mtr、curl -v／-w、access.log 與 X-Forwarded-For 追蹤一個請求經過的每一段，最後依故障排除方法找出只壞了一台後端的防火牆規則並修好原因。', 90),
];

/** ML-1 (2026-12-11): the machine-learning island's first lessons (mlFromBlueprint, docs/curriculum/MACHINE_LEARNING_ISLAND.md). */
const machineLearning: Outline[] = [
  mlFromBlueprint('ML01', '以「港邊書店」的營業紀錄走一次機器學習的流程：分辨監督式、非監督式與強化學習的問題，判斷一個問題該寫規則還是用機器學習，認識特徵與標籤，把資料切成訓練集與測試集，以「一律猜最常見的」當基準評估模型，並說明訓練與測試為什麼必須分開。', 45),
  mlFromBlueprint('ML02', '以同一份銷售紀錄學會兩種資料結構：建立與切片 NumPy 的 ndarray，以向量化、廣播與布林索引取代迴圈；再用 pandas 讀取 CSV、選取欄列、條件篩選、以 groupby 彙總並找出缺失值，並比較 Python list 與 ndarray 在運算次數與記憶體上的差異。', 60),
  mlFromBlueprint('ML03', '拿到一份沒看過的資料，以平均數、中位數、標準差與分位數描述它，用直方圖、箱型圖與散佈圖看出分布與離群值，計算相關係數並說明相關不等於因果，再把缺值、重複與打錯的紀錄寫成一份列出問題與假設的 EDA 摘要。', 55),
  mlFromBlueprint('ML04', '把一份有缺值、類別與不同單位的原始資料整理成可以訓練的樣子：刪除或插補缺失值、標準化與 min-max 縮放、one-hot 與 ordinal 編碼，切分訓練、驗證與測試集，並以洩漏前後的分數對照說明資料洩漏，最後用 scikit-learn 的 Pipeline 只從訓練集學習。', 60),
  // ML-2 (2026-12-11): regression (ME1, docs/curriculum/ML2A_REGRESSION_EXPLORER.md).
  mlFromBlueprint('ML05', '用一條直線預測一個數字：親手調整斜率與截距，看著 MSE 變大變小，理解最小平方法在找什麼；再讓梯度下降一步一步走到同一個答案，看學習率太大時怎麼發散；最後用 scikit-learn 訓練多元線性迴歸，解讀每個係數，並以 MSE、RMSE 與 R² 報告模型在測試集的表現。', 60),
  mlFromBlueprint('ML06', '同一份資料用 1 次到 12 次的多項式去擬合，比較訓練誤差與測試誤差，分辨欠擬合與過擬合；用二十批新資料看偏差與變異怎麼消長，讀懂學習曲線，判斷該蒐集更多資料還是換一個容量不同的模型，並提出兩種以上的改善方法。', 50),
  mlFromBlueprint('ML07', '在誤差之外，替太大的係數加上代價：比較 L2（Ridge）與 L1（Lasso）兩種懲罰，調整 α 看 Ridge 的係數縮小、Lasso 的係數歸零，用驗證誤差選出合適的強度，說明 Elastic Net 的用途，並解釋為什麼正則化之前要先標準化。', 60),
  // ML-3 (2026-12-11): classification (ME2, docs/curriculum/ML3A_CLASSIFICATION_EXPLORER.md).
  mlFromBlueprint('ML08', '新資料像誰，就猜它跟誰同一類：手算歐氏距離與曼哈頓距離，找出最近的 k 個鄰居投票；調整 k 看決策邊界從鋸齒變平滑，用驗證集選出 k；比較縮放前後的鄰居，說明單位大的特徵為什麼會主導結果，再分析 k-NN 每次預測的成本與維度詛咒。', 60),
  mlFromBlueprint('ML09', '把一個線性分數變成 0 到 1 的機率：用 sigmoid 與對數勝算解讀係數，比較交叉熵與平方誤差，說明為什麼「很有把握卻猜錯」要罰得重；調整決策門檻，看誤報與漏掉怎麼消長；再以 softmax 分出三個類別，並用 scikit-learn 訓練與檢查。', 60),
  mlFromBlueprint('ML10', '數一數每個詞在兩類訊息裡出現幾次，用貝氏定理把先驗機率乘上每個詞的機率，親手算出一則訊息是不是垃圾訊息；說明條件獨立的假設哪裡不對、為什麼還是有用，以拉普拉斯平滑處理沒看過的詞，用對數避免下溢，並訓練一個文字分類器。', 60),
  // ML-4 (2026-12-11): trees (ME3, docs/curriculum/ML4A_TREE_EXPLORER.md).
  mlFromBlueprint('ML11', '一次問一個是非題，把混在一起的資料越分越純：手算 Gini 不純度與資訊增益，比較每一個門檻，親手找出最好的第一個問題；看決策樹把平面切成一塊一塊，調整深度觀察它怎麼把訓練集背起來，用驗證集與剪枝收住，再把整棵樹寫成看得懂的規則。', 55),
  mlFromBlueprint('ML12', '一棵決策樹換一批資料就變樣，很多棵一起投票卻穩得多：用抽後放回的 bootstrap 讓每棵樹看到不同的資料，再讓每次分裂只能從抽到的特徵裡挑，組成隨機森林；調整樹的數量與特徵比例，用沒被抽到的袋外資料估計準確率，並用 scikit-learn 訓練一片森林。', 60),
  mlFromBlueprint('ML13', '先猜平均，再讓一棵一棵小小的樹去補前面沒猜到的部分：手算兩輪殘差，看預測怎麼一步一步靠近資料；調整學習率與輪數，用驗證集決定什麼時候該停；比較 bagging 與 boosting 各自減少哪一種誤差，再用 scikit-learn 的 HistGradientBoosting 訓練表格資料。', 60),
  // ML-4b (2026-12-12): support vector machines (ENG-ML5a, docs/curriculum/ML5A_SVM_EXPLORER.md).
  mlFromBlueprint('ML14', '在兩群資料之間開一條最寬的街：用內積與向量長度算點到線的距離，親手比較幾條線的間隔，找出撐住邊界的支援向量；准許一些點進到街裡，調整 C 看軟間隔與誤分類的取捨；用核函數把圓圈抬成平面，比較線性、多項式與 RBF 核，調整 γ 觀察過擬合；最後說明為什麼 SVM 一定要縮放，以及它適合與不適合的資料規模。', 60),
  // ML-4c (2026-12-12): feature engineering (ENG-ML6a, docs/curriculum/ML6A_FEATURE_EXPLORER.md).
  mlFromBlueprint('ML15', '把模型看不懂的原始欄位做成有用的特徵：從日期取出星期、週末與月份，從文字取出詞數與關鍵詞；用分箱描出彎曲的關係、用交互作用表達要一起看的條件；以平滑的目標編碼處理有幾十個值的類別，並看出它怎麼洩漏答案；最後比較過濾法、前向選擇與 Lasso 三種挑選特徵的方法，用驗證集決定留下哪些。', 60),
  // ML-5a (2026-12-12): k-means (ENG-ML7a, docs/curriculum/ML7A_CLUSTERING_EXPLORER.md).
  mlFromBlueprint('ML16', '讓沒有標籤的資料自己長出群：一步一步跑 k-means 的指派與更新，看慣性怎麼一路變小；分群前先縮放，否則距離只看單位大的欄；用手肘法與輪廓係數選 k，用 k-means++ 與多次起點避開停錯的地方，並認出同心圓、彎月這類 k-means 切不開的形狀。', 60),
  // ML-5b (2026-12-12): agglomerative clustering and DBSCAN (ENG-ML7b, docs/curriculum/ML7B_HIERARCHY_DENSITY_EXPLORER.md).
  mlFromBlueprint('ML17', '不先決定群數也能分群：從每一點自成一群開始，一次合併最近的兩群，讀樹狀圖決定切在哪裡；比較 single、complete、average、ward 四種 linkage，看 single 怎麼被一串點連起來；用 DBSCAN 的 eps 與 min_samples 找出彎曲的群、把孤單的點標成雜訊，用 k-距離圖挑 eps；最後比較 k-means、階層式分群與 DBSCAN 各適合什麼資料。', 60),
  // ML-5c (2026-12-12): principal components (ENG-ML7c, docs/curriculum/ML7C_PCA_EXPLORER.md).
  mlFromBlueprint('ML18', '欄位太多、彼此又重複，就把它們合成少數幾個新的軸：親手轉一條線，看投影後哪個方向的變異最大，認識第一、第二主成分；看單位不同為什麼要先標準化；用解釋變異比例決定留幾個主成分；把六欄的咖啡豆投影到 2D，從負荷量說出兩個軸的意思；用重建誤差看丟掉了什麼；最後比較 PCA 與 t-SNE、UMAP 的用途。', 60),
  // ML-6a (2026-12-12): evaluation metrics (ENG-ML8a, docs/curriculum/ML8A_METRIC_EXPLORER.md).
  mlFromBlueprint('ML19', '準確率 88% 的模型，九台故障只抓到四台。從混淆矩陣的四個數字算出準確率、精確率、召回率與 F1；手算一條 ROC 曲線，說出 AUC 的意思，再看 PR 曲線為什麼對少見的事比較誠實；用兩種錯的代價選門檻，看同一個模型換了用途答案就不同；用一趟晚到的出勤比較 MAE、RMSE 與 R²；最後依情境決定該看哪一個。', 60),
  // ML-6b (2026-12-12): cross-validation (ENG-ML8b, docs/curriculum/ML8B_CROSS_VALIDATION.md).
  { ...mlFromBlueprint('ML20', '同一個模型，換個種子切資料，準確率從 80% 跳到 100%。讓每一筆資料輪流當考題：切 k 折、訓練 k 次，用平均與標準差報告成績；少數類別用分層切法，讓每一折都考得到；資料有先後時永遠用前面猜後面，看打散的切法怎麼選錯模型；比較 k 的大小與留一法的代價；最後用同樣的折比較模型，測試集只在最後打開一次。', 75), version: '1.0.1' },
  // ML-6c (2026-12-12): unequal classes (ENG-ML8c, docs/curriculum/ML8C_IMBALANCE.md).
  { ...mlFromBlueprint('ML21', '200 個水表只有 20 個漏水，準確率 91% 的模型，14 戶漏水只找到 5 戶。算出讓兩類一樣重的類別權重；看過採樣、欠採樣與 SMOTE 各把訓練資料變成什麼樣；再和最簡單的「移動門檻」比一比，發現它們沒有讓模型更會分辨；最後看先重抽樣再切折，怎麼把 50% 的召回率變成假的 100%。', 70), version: '1.0.1' },
  // ML-6d (2026-12-12): choosing hyperparameters (ENG-ML8d, docs/curriculum/ML8D_TUNING.md).
  mlFromBlueprint('ML22', '次數要幾次、懲罰要多強，模型不會自己決定。先算清楚網格搜尋要訓練幾次，讀懂一整張分數表；同樣的預算改用隨機搜尋與對數尺度，重要的設定就能試到更多值；再拿一份純粹靠運氣的抽獎資料搜尋，看最好的分數怎麼好聽到 60%；最後用巢狀交叉驗證連搜尋一起評分，並學會什麼時候該停。', 75),
  // ML-7a (2026-12-12): pipelines and teams of models (ENG-ML9a, docs/curriculum/ML9A_PIPELINE.md).
  mlFromBlueprint('ML23', '補空白、標準化、選欄、訓練，一共十幾格的筆記本，換一批資料就出錯。把每一步包成一條流程：看每一折各學到什麼、遇到沒看過的類別怎麼辦；用完全靠運氣的抽籤資料，看先選欄再切折怎麼把 50% 變成 70%；再讓三個模型投票、平均機率與堆疊，弄懂什麼時候合起來真的比較準；最後連前處理一起搜尋、存檔，並安全地載入使用。', 75),
  // ML-7b (2026-12-12): explanations (ENG-ML9b, docs/curriculum/ML9B_EXPLAIN.md).
  mlFromBlueprint('ML24', '工具圖書館的模型說你會逾期，憑什麼？比較係數、樹自己的重要性與打散測試集的排列重要性，看一個流水號怎麼騙過決策樹；手算一次 SHAP 值，再把一筆借用拆成每個特徵的貢獻；畫部分依賴圖，看平滑的線與階梯；最後抓出一欄偷看答案的資料，以及沒有用年齡、卻替年齡說話的住處。', 75),
  // ML-7c: the capstone. One project from a question to a report, on the explorers of the stages before it.
  mlFromBlueprint('ML25', '港邊市有幾百輛共享單車，今晚先檢查哪些？把整座島走一遍：先寫清楚代價與不用模型的做法，鎖起測試集再看資料，用同樣的折比較模型，調參之後依代價選門檻；測試集只開一次，發現成績比交叉驗證差也照實寫；最後交出一份說得出限制與風險、別人重做得出來的模型報告。', 90),
];

/** DL-1 (2026-12-14): the deep-learning island's first lessons, on the ml-explorer's networks and loss surfaces (DL1A_NETWORK_SURFACE_ENGINE.md). */
const deepLearning: Outline[] = [
  dlFromBlueprint('DL01', '公寓的樓梯燈由兩個開關控制，一個神經元怎麼調都最多對三列。親手調權重與偏差，看它為什麼只能畫一條直線；把三個神經元接成兩層，燈就亮對了；再用咖啡店的來客數走一次前向傳播，把一整層寫成一次矩陣乘法，並數清楚網路有多少參數。', 60),
  dlFromBlueprint('DL02', '沒有激活函數，疊五層也等於一層。比較 sigmoid、tanh、ReLU 與 GELU 的曲線和斜率，看斜率穿過十層之後剩下多少；用 softmax 把海龜、水母、魟魚的分數變成機率；最後比較均方誤差與交叉熵，看模型很有把握地答錯時，哪一種損失拉得動它。', 60),
  dlFromBlueprint('DL03', '探測器在濁水裡靠腳下的斜率找港灣最深的地方。手算每一步，看六種學習率怎麼收斂、震盪與發散，學習率的界線又在哪裡；從不同起點走進深谷、淺谷與馬鞍；最後用渡輪的過港時間，比較一步看全部、8 列或 1 列資料的差別。', 60),
  // DL-2 (2026-12-14): the gradients themselves, and training a network with them (ENG-DL2, DL2A_GRAPH_TRAINING_ENGINE.md).
  dlFromBlueprint('DL04', '咖啡漲價一元，利潤會多還是少？把算式拆成一步一步的計算圖，替每條線找出局部梯度；同一條路相乘，不同的路相加；比較往回走與往前走各要幾趟，說明訓練為什麼一律往回走，再用差分檢查自己有沒有算錯。', 60),
  dlFromBlueprint('DL05', '取書機器人把 13 分鐘猜成 11 分鐘，網路裡的 9 個數字該怪誰？從輸出層的誤差訊號開始，一層一層往回問，算出每個權重的梯度；數一數為什麼一趟就夠，用差分抓出寫錯的程式，再一步一步更新，看學習率太大時 ReLU 怎麼死掉。', 60),
  dlFromBlueprint('DL06', '只用 NumPy，把前向、損失、反向、更新寫成大約三十行的程式：先教會一個小網路樓梯燈的 XOR，再用 300 筆不太準的手機定位分辨兩條彎彎的步道；認識矩陣的形狀、小批次與打亂順序，並學會讀損失曲線，知道什麼時候該停、什麼時候還不能停。', 90),
  dlFromBlueprint('DL07', '溫室主人把一開始的權重全部設成 0，網路就再也學不會。看四個神經元怎麼永遠一模一樣；量一量八層網路裡每一層收到多少梯度；算出 Xavier 與 He 的範圍，比較三種起點的訓練；最後用裁剪擋住太大的梯度。', 60),
  // DL-3 (2026-12-15): DL08, the first lesson of the deep environment.
  dlFromBlueprint('DL08', '三支浮標的溫度計都有一點不準。用 PyTorch 的 tensor 與廣播校正讀數，和 NumPy 互相轉換；讓 autograd 算出一筆讀數、取書機器人 9 個參數與樓梯燈網路的梯度，和前面手算的數字逐一對照；弄懂梯度為什麼會累加、更新時為什麼要 no_grad，以及怎麼搬到 GPU。', 90),
  // DL-4a (2026-12-15): DL09 and DL10.
  dlFromBlueprint('DL09', '陶藝教室想在開窯之前，從溫度差和時間差猜作品會不會裂。用 nn.Module 收好 33 個權重，寫出前向、損失、清梯度、反向、更新五行的訓練迴圈；故意漏掉一行，看哪一種最難發現；留一些作品當驗證集，看訓練損失下降、驗證損失回升；切換 train 與 eval，最後留下最好的權重並存檔。', 90),
  dlFromBlueprint('DL10', '停車場的小車要看懂地上的左右箭頭。把照片包成 Dataset，用 DataLoader 分批、洗牌；只用訓練照片算正規化的平均與標準差；隨機上下翻轉可以，左右翻轉卻會把答案弄反；照箭頭切分，確認同一個箭頭沒有同時出現在訓練和驗證；最後用 collate_fn 補齊長短不一的速度紀錄。', 80),
  // DL-4b (2026-12-15): DL11, DL12.
  dlFromBlueprint('DL11', '烘豆機有兩個旋鈕，一個的坡比另一個陡 20 倍。在同一條長谷上比較 SGD、Momentum、RMSProp 與 Adam；拆開 Adam 的兩個平均與開頭的修正；看餘弦下降怎麼停住震盪、暖身怎麼壓住太大的第一步；最後用一個鬆脫的旋鈕，看出 L2 與 AdamW 的權重衰減差在哪裡。', 65),
  dlFromBlueprint('DL12', '觀星營地只有 30 個晚上的紀錄，網路全背了起來。用同一份資料比較權重衰減、dropout 與不同耐心的提早停止，看哪些設定反而更糟；改一個數字，看 batch norm 與 layer norm 各影響了誰，以及 batch norm 為什麼推論時要換算法；最後用隨機移動的照片，把「換了位置還是同一個東西」教給網路。', 75),
  // DL-5a (2026-12-15): DL13, DL14.
  dlFromBlueprint('DL13', '早餐店的點單要讀出客人寫了幾份，可是沒有人把數字寫在正中央。手算 3 × 3 的卷積核滑過一個 7，看 stride 與 padding 怎麼決定輸出大小；比較最大與平均池化，算出感受野；最後用 PyTorch 訓練一個小 CNN，和參數多三倍的全連接網路比一比，也看清楚寫得更歪時它還差多少。', 80),
  dlFromBlueprint('DL14', '植物園想用平板認樹葉，得先選一個骨幹網路。逐層讀懂 LeNet-5、AlexNet、VGG-16 與 ResNet-18，算出每一層的參數量，看見參數大多花在全連接層；把 7 × 7 拆成三層 3 × 3，用 1 × 1 卷積省下八分之七；再比較有沒有捷徑時，30 層的網路還收不收得到梯度。', 65),
  // DL-5b (2026-12-15): DL15, DL16.
  dlFromBlueprint('DL15', '纜車控制室的無線電整天響，換班的人只想知道最後一則指令。一步一步追蹤 RNN 的隱藏狀態，看第一步的影響走 40 步之後剩下百萬分之七；打開 LSTM 與 GRU 的門，看它們怎麼決定記什麼、忘什麼；最後用 PyTorch 訓練三種單元記住指令，再用編碼器與解碼器把數字倒過來寫。', 80),
  dlFromBlueprint('DL16', '「垃圾車七點到，它不等人」，翻譯時怎麼知道該看原文的哪裡？用小數字一步一步算出縮放點積注意力：分數、除以 √d、softmax、加權平均；讀懂熱圖裡誰在看誰；再看自注意力怎麼讓每個字一步就看到整句，以及它為什麼分不出狗追貓和貓追狗。', 65),
  // DL-5c (2026-12-15): DL17, DL18.
  dlFromBlueprint('DL17', '動物救援隊收到「巷口有黑狗追白貓」，要派車救被追的那一隻。讓兩個頭同時問兩個問題，追蹤切頭與接回來的形狀；用正弦位置編碼讓注意力看得到順序，和可學習的位置編碼、RoPE 比一比；用 padding mask 與 causal mask 管好不該看的地方；最後訓練同一個模型兩次，看少了位置差多少。', 80),
  dlFromBlueprint('DL18', '山上的民宿要把訊息分類、起草回覆、翻譯外文，三件事用同一種區塊。一步一步走過正規化、多頭注意力、殘差與前饋層；看拿掉殘差之後，疊兩層每個字就變得一樣；分清楚 encoder-only、decoder-only 與 encoder-decoder；用 PyTorch 組出區塊和迷你模型，再算出參數都花在哪裡。', 90),
  // DL-6a (2026-12-15): DL19, DL20.
  dlFromBlueprint('DL19', '蘭花溫室換了新品種，標好的紀錄只有 20 天，舊品種卻有 200 天。比較直接沿用、從零開始、凍結骨幹、全部微調四種做法，看微調之後舊任務退步多少；把學習率調到太大，再換一個規則不同的任務，看遷移什麼時候幫不上忙；用 PyTorch 換掉分類頭、快取特徵、分層學習率，以及管好 BatchNorm。', 85),
  dlFromBlueprint('DL20', '溫泉接駁車的站長想知道明天會來多少人，手上只有一長串每天的乘客數。把序列切成視窗，分清楚答案洩漏和用到過去；照時間切分、處理一次猜好幾天；標準化只看訓練期間；用打包與遮罩處理長短不一的序列；最後在同樣的條件下比較線性模型、GRU、1D CNN 與 Transformer。', 90),
  // DL-6b (2026-12-16): DL21, DL22.
  dlFromBlueprint('DL21', '無人燈塔的電腦靠太陽能供電，訓練到一半就斷電，接著跑的結果又每次不同。用種子和一行設定讓實驗能重跑；分清楚訓練、驗證與測試三段程式；看檢查點漏掉動量、排程或亂數會從第幾輪開始走樣；再把放不下的一批分成幾份累積梯度，並試一次混合精度。', 85),
  dlFromBlueprint('DL22', '陶器工坊的學徒按下訓練，損失停在 0.69 一動也不動。從兩條曲線認出過擬合、欠擬合與學習率的問題；用一小批資料測試程式學不學得會；靠梯度長度與停住的神經元，分開看起來一樣的毛病；找出第一個 NaN，最後診斷三個故意弄壞的訓練。', 85),
  // DL-6c (2026-12-16): DL23, DL24.
  dlFromBlueprint('DL23', '郵局用網路分揀急件，考試全對，上線第一天卻整車送錯：它認的不是章，是早上的陽光。用顯著圖、Grad-CAM、積分梯度和蓋住一塊，看分數從哪裡來；分清楚熱圖能說什麼、不能說什麼；再用一份只改了陽光的考卷確認，並看注意力權重為什麼不能直接當作理由。', 85),
  dlFromBlueprint('DL24', '山屋的相機要在黑熊靠近時響鈴，練好的網路裝上去卻一聲不響。分清楚 eval() 與 inference_mode 各管什麼；把前處理的平均存進模型；匯出成不需要原本程式碼的檔案，並比對答案；看批次大小與等待怎麼影響 p50、p95 和每秒幾張；最後包成一個會檢查輸入的推論函式。', 85),
  // DL-6d (2026-12-16): DL25, the island's capstone.
  dlFromBlueprint('DL25', '登山纜車換了新馬達，有標註的震動只有 20 段，站長想在出事前一分鐘收到通知。把整座島走一遍：先寫清楚漏報與誤報的代價和不用模型的及格線；切段時讓兩邊不重疊；只練 8 段，證明程式沒寫錯；四種做法都調過，用驗證資料的總代價選；測試集只開一次，再分組看錯誤；最後匯出、確認延遲，交出說得出限制的模型卡。', 90),
];

/** LLM-1 (2026-11-22): the large-language-models island's first lessons, on the llm-explorer capability (LLM0_LANGUAGE_MODEL_CAPABILITY.md). */
const largeLanguageModels: Outline[] = [
  llmFromBlueprint('LLM01', '以玩具模型看懂大型語言模型如何逐一預測下一個 token 生成文字，比較 greedy、temperature、top-k 與 top-p 的取樣，區分基礎模型、指令模型與推理模型，認識上下文視窗、知識截止與幻覺的限制，並判斷需求該用直接提示、RAG 或微調。', 45),
  llmFromBlueprint('LLM02', '從字元、單字與子詞的取捨說明為什麼用 BPE，在小語料上訓練合併規則並依名次逐步斷詞，看中文字的三個 UTF-8 位元組如何成為 token，認識 token ID 與特殊 token，並比較中文、英文與程式碼的 token 數、估算提示的費用。', 50),
  llmFromBlueprint('LLM03', '從零學會向量的內積、長度與餘弦相似度，分辨語言模型內依 token ID 查表的 embedding 表與為整段文字算出一個向量的句子 embedding 模型，用最近鄰在示意的句子空間中找出語意最接近的句子，比較向量沒有正規化時內積與餘弦的排名差異，並看懂 2D PCA 投影保留與失去的資訊。', 50),
  // LLM-2a (2026-12-16, batch 141): a whole small decoder-only model on DL18's block explorer, and what it is trained on.
  llmFromBlueprint('LLM04', '用一個只有 6 個詞的小模型，從 token ID、詞嵌入、Transformer 區塊一路走到 logits 與 softmax；切換因果遮罩，看「偷看答案」怎麼改變結果；把一句話錯開一格變成好幾題並算出損失，再逐 token 生成一句話。最後比較 GPT 類與 BERT 類的題目、遮罩與用途。', 60),
  llmFromBlueprint('LLM05', '從同一句話做出兩種預訓練的題目：猜下一個 token，或猜被蓋住的 token；用交叉熵與困惑度計分，並知道哪些分數不能直接比較。再用 Python 整理、過濾、去掉完全相同與幾乎相同的文件，最後檢查考題有沒有出現在訓練資料裡，比較去掉之前與之後的分數。', 60, true),
  // LLM-2b (2026-12-16, batch 142): a made-up scaling law with one budget for training and answers, and ways to choose from the probabilities.
  llmFromBlueprint('LLM06', '用「6 × 參數量 × token 數」粗估訓練的運算量，在一般座標與對數座標上看損失怎麼隨規模下降；同一份預算分給參數和文字，找出最低點，再把之後回答問題的運算量算進去，看最好的大小為什麼變小。圖上的係數是課程自訂的，用來說明道理，不是任何真實模型的結果。', 50),
  llmFromBlueprint('LLM07', '替翻譯、客服與說故事三件工作選解碼設定：看 beam search 怎麼找到 greedy 錯過的句子、總分為什麼偏愛短句，比較 top-k 與 top-p 在有把握和沒把握時留下幾個候選，用重複懲罰打斷迴圈，也看它怎麼把房號寫錯，最後用停止序列與停止的原因收尾。', 55),
  // LLM-2c (2026-12-16, batch 143): from a base model to one that answers, and a program that calls one.
  llmFromBlueprint('LLM08', '看基礎模型為什麼把問題接下去、不回答，再用監督式微調的示範把它教成聊天模型。把對話排成帶角色標記的一串 token，數出哪些位置計分；檢查一份 12 筆的指令資料，找出重複、空白和偏在一類的問題，最後用前後兩次考試發現災難性遺忘，並判斷到底需不需要微調。', 50),
  llmFromBlueprint('LLM09', '用 Python 組出一次語言模型的呼叫，解析回應的文字、停止的原因與用量，算出費用；讀串流的事件並發現中途斷線，依狀態碼決定該不該重試、要等幾秒，從環境變數讀金鑰並在日誌裡遮住。伺服器是程式裡的假物件，不連網路，也不需要金鑰。', 60),
  // LLM-3a (2026-12-16, batch 151): better instructions, measured on a fixed set of situations, and what to send of a long conversation.
  llmFromBlueprint('LLM10', '把「幫我分類這則留言」改成清楚的指示：角色、任務、限制、輸出格式與例子。用同樣的 8 則留言比較五個版本，算出誰通過、誰變好、誰變差，把複雜的任務拆成兩步，記下每一次修改，最後親手改寫一則提示並檢查結果。', 45),
  llmFromBlueprint('LLM11', '聊天程式要自己保存對話。算出每一輪送出的 token，替回答留位置；比較截斷、摘要與檢索各留下什麼、忘了什麼；再看提示的排列順序怎樣影響快取命中與費用。用 Python 寫出保留最近幾輪與計算命中長度的程式，不呼叫任何模型。', 55),
  // LLM-3b (2026-12-16, batch 152): an answer a program can use, and a model that asks for a tool.
  llmFromBlueprint('LLM12', '讀者用一段話建議買書，程式要的是固定的欄位。用 JSON Schema 寫清楚格式，檢查五份輸出各停在哪一關：是不是 JSON、合不合規格、內容對不對。用 Python 一次找出所有問題，把問題放回下一次的請求，並看受限解碼怎樣一步一步排除不合格的 token。', 55),
  llmFromBlueprint('LLM13', '模型不知道器材室今天剩幾顆球，只能開口請你的程式去查。寫清楚函式的名稱、用途與參數，走過提問、請求、檢查、執行、送回、回答六個步驟，用 Python 擋下不存在的函式和不合格的參數，並分清楚「找不到」和「剩 0 個」。模型由程式裡的函式扮演，不連網路。', 50),
  // LLM-3c: look the answer up before saying it, and find the nearest vectors without looking at all of them.
  llmFromBlueprint('LLM14', '模型沒有看過你們圖書館的公告，卻能寫出像真的一樣的規定。先用向量找出相關的段落，編號放進提示，要求每一句寫出處，再用 Python 檢查編號。最後把錯誤分成兩種：檢索沒找到，或是找到了卻說錯。向量來自課程的小詞典，回答由課程撰寫。', 55),
  llmFromBlueprint('LLM15', '100 萬個向量不能每次都全部比一遍。先寫暴力搜尋的 top-k，再走一張鄰近圖，看它少算了幾次、漏掉了誰，用 recall@k 量出來。比較先過濾和先搜尋的差別，並判斷什麼時候才需要近似搜尋。探索器只走一層的圖，不是完整的 HNSW。', 60),
  // LLM-3d: cut the documents so that an answer stays whole, and look by words and by vectors together.
  llmFromBlueprint('LLM16', '同一份公告，切法不同，找到的也不同。比較固定長度、遞迴與依標題三種切法，調整大小與重疊，看高分的段落為什麼可能沒有答案。再用 Python 從 HTML 抽出文字與標題，用雜湊值找出要重新算向量的段落。PDF 只說明難處，不實作。', 55),
  llmFromBlueprint('LLM17', '問錯誤代碼要靠關鍵字，換句話說要靠向量。寫出 BM25，用倒數排名融合（RRF）合併兩份排名，再看重排序和改寫問題各補上什麼，每加一步都用 MRR 量一次。向量來自課程的小詞典，重排序的分數由課程撰寫，都不是模型的輸出。', 60),
  // LLM-3e: what can go wrong and what guards against it, and how comparisons of answers shape a model.
  llmFromBlueprint('LLM18', '流暢的回答不一定是真的。分辨事實錯誤、捏造引用與不忠於來源，再替圖書館的小幫手加上四道檢查，看每一道誤擋了誰、漏掉了誰。最後認識提示注入：擋不住的時候，怎麼讓傷害變小。訊息與分數都由課程撰寫，危險的要求只寫大意。', 50),
  llmFromBlueprint('LLM19', '比較兩個回答，比寫出最好的回答容易。看 RLHF 的三個階段與 DPO 少掉的那一步，用公式算出獎勵怎麼改變每個回答的機率：獎勵一直升，真正的品質卻先升後降。最後檢查兩位標註者的選擇。機率由頁面照公式計算，沒有訓練模型。', 50),
  // LLM-3f: how to tell which model is better, and whether the judge can be trusted.
  llmFromBlueprint('LLM20', '分數比較高，就比較好嗎？用二十題計算題比較兩個模型，看 95% 範圍與只有一個答對的題目；再拿掉公開過的題目，名次就反過來了。接著請模型當評審，對調兩個回答的順序，量它的翻轉率，以及和人工的一致率。題目是真的，回答與評審的選擇由課程撰寫。', 50),
  // LLM-4a: tune a model by learning a small part of it.
  llmFromBlueprint('LLM21', '70 億個參數全部微調，光是權重、梯度和最佳化器的狀態就要 84 GB。LoRA 把原本的權重凍結，只學兩個細長的矩陣，降到 14.2 GB，QLoRA 再降到 4.1 GB。在頁面上真的訓練一張小數字表，看秩太低和過擬合的樣子，再用 Python 合併 adapter、切分資料、決定何時停止。這一課沒有微調語言模型。', 60),
  // LLM-4b: what happens while a model writes.
  llmFromBlueprint('LLM22', '為什麼第一個字要等很久，後面的字卻很順？一步一步看模型讀提示、逐字寫出，數一數 KV cache 省下多少計算，又要占多少記憶體。再比較靜態批次與連續批次的空位，並親手檢查小模型先寫的草稿，看推測解碼為什麼變快卻不改變結果。句子與機率由課程撰寫。', 55),
  llmFromBlueprint('LLM23', '同一個模型，為什麼有的檔案 14 GB，有的不到 4 GB？看一個數字在 FP16、BF16、INT8、INT4 變成什麼，把 64 個權重放上格子，找出一個特別大的權重怎麼拖累整組，分組又怎麼補救。再算出含係數的記憶體，用同一組題目分類比較量化前後。題目的回答由課程撰寫。', 55),
  // LLM-4c: golden questions, and what is watched once people use it.
  llmFromBlueprint('LLM24', '圖書館小幫手改版後總分沒變，卻有人被多收罰款。把「沒找到」「沒照資料」「資料有問題」三種錯誤分開，用十二題黃金題目逐題比較改版前後，看平均值藏起了什麼；再用二十個請求算 p95、拒答率和每答對一題的成本，排出先修哪一個。段落與回答由課程撰寫。', 55),
  // LLM-4d: the capstone, with its stages beside Python and the explorers.
  llmFromBlueprint('LLM25', '圖書館想要一個小幫手：照館內規定回答，還能幫讀者續借。把整座島走一遍：先寫規格與及格線；切塊、檢索、附上出處，找不到就不問模型；續借要本人確認，執行前再檢查；用十題黃金題目跑三個版本，看出分數變高也可能不能發布；最後交出成績、成本、安全措施與限制。模型的回答是錄好的，不連網路。', 90),
];

/** GEN-1 (2026-11-23): the generative-ai island's first lessons, on the llm-explorer capability (GEN02 with python-code too). */
const generativeAi: Outline[] = [
  llmFromBlueprint('GEN01', '分清判別式與生成式模型，用玩具旋律看懂「學習資料分布、再取樣」與一段樣本的似然，比較自回歸、VAE、GAN、流模型與擴散模型產生新樣本的方式及其在品質、速度、多樣性與訓練穩定性上的取捨，並指出文字、圖像與音訊常用的模型家族。', 45),
  llmFromBlueprint('GEN02', '以機率連鎖律把整串 token 的機率拆成逐步的條件機率，用 Python 寫出字元級的自回歸取樣器，比較 greedy、temperature、top-k 與 top-p 並看 greedy 陷入重複的原因，以 log 機率替序列打分數並避開連乘的下溢，區分訓練時的 teacher forcing 與推論時的 exposure bias，再說明圖像與音訊如何先離散化成 token 再自回歸生成，以及一次一個 token 的生成延遲與品質取捨。', 55),
  // GEN-2 (batch 117): the generative engines of the ml-explorer capability.
  genFromBlueprint('GEN03', '把 25 盞燈的圖案壓成 2 個數字再畫回來，看懂編碼器、潛在向量與解碼器；比較一般自編碼器有洞的潛在空間與 VAE 把每張圖變成一小團雲的做法，用重參數化讓梯度穿過亂數，算出 KL 散度並看它和重建損失如何拉扯，再在兩張圖案之間做潛在插值。', 50),
  genFromBlueprint('GEN04', '讓生成器與判別器兩個小網路在瀏覽器裡當場比賽，看懂極小極大目標與兩條損失，比較勢均力敵、模式崩潰與失控三種訓練結果，學會先看產出再看曲線，用條件 GAN 指定要生成的類別，並和擴散模型比較速度、品質、多樣性與穩定性。', 50),
  genFromBlueprint('GEN05', '用四張小圖案看前向加噪如何把圖變成雜訊，弄清楚網路在每一級猜的是雜訊、為什麼猜出來的是平均，再從純雜訊一步步去噪走回一張圖，比較線性與餘弦排程，並量出取樣步數與品質、速度的關係。', 50),
  // GEN-3 (batch 118): GEN08 is an llm-explorer lesson (embedding-space); its Python uses NumPy and pandas (PY1).
  genFromBlueprint('GEN06', '把一個數字送過三層可逆的轉換再倒著走回來，用變數變換算出精確的密度；看懂速度場與 flow matching 用直線練習的方法，發現練習的線是直的、實際走的路卻會彎，再用 rectified flow 重新配對把路拉直，比較一步與多步的結果，判斷什麼時候該用流模型、什麼時候用擴散。', 55),
  genFromBlueprint('GEN07', '分清楚取樣器、步數、排程與隨機種子各管什麼，比較 DDPM 與 DDIM 走的路，用 60 個種子驗證換了步數還是不是同一張圖，量出步數、品質與時間的取捨，列出重現一張圖要記下的設定，為快速預覽與定稿各選一組設定。', 45),
  { ...llmFromBlueprint('GEN08', '看懂兩個編碼器如何用對比學習把圖片與文字放進同一個嵌入空間，用 NumPy 算出對比損失、完成零樣本分類，用一句話找圖片；再看圖裡的字、不在清單裡的東西與「沒有」如何騙過它，說明文字編碼器在文字生成圖像中的角色，並把正確率分組檢查偏誤。', 60), pythonEnvironment: 'science' },
  // GEN-4 (batch 119): the guide, edit, stages, attention and control explorers (ENG-GEN4).
  genFromBlueprint('GEN09', '跟著一句提示詞走過文字編碼器、潛在空間的去雜訊網路與 VAE 解碼器，算出在潛在空間擴散每一步少處理多少數字；用交叉注意力看畫面的每一塊在聽哪個詞，拿掉一個詞會發生什麼；再學會把要求寫完整、用同一組種子公平比較兩份提示，並選對尺寸、長寬比與步數。', 50),
  genFromBlueprint('GEN10', '看懂同一個網路如何學會「看條件」與「不看條件」兩種猜測，用引導強度決定往條件的方向推多遠；用 60 份雜訊量出貼合、多樣性與走樣的取捨，發現負面提示其實是換掉公式裡的起點，並為一組提示選出合適的強度。', 45),
  genFromBlueprint('GEN11', '用邊緣、深度與姿勢圖指定文字說不清楚的構圖，看懂 ControlNet 如何在不改動原模型的情況下加一條控制分支；比較 ControlNet、LoRA 與參考圖適配器各管什麼，調整兩個條件的權重，看條件互相矛盾時會發生什麼，並判斷何時該加控制、何時改提示詞就好。', 50),
  genFromBlueprint('GEN12', '從加了一部分雜訊的原圖開始，看強度如何決定留下多少原圖；用遮罩只重畫一部分，比較修補與外擴為什麼難度不同；學會檢查接縫、光影與保留區，比較遮罩修補與指令式編輯，為一次局部修改選對工具與設定。', 45),
  genFromBlueprint('GEN13', '影片為什麼不能一格一格各自生成：比較各格分開、只看前面幾格與整段一起生成，看閃爍、跳格與中途轉彎從哪裡來；認識時空潛在表示與 Diffusion Transformer，比較文字生成影片、圖像生成影片與影片編輯，估算長度與解析度讓注意力變貴多少，並學會檢查一段生成影片的時間一致性。', 50),
  genFromBlueprint('GEN14', '跟著一句話走過文字前處理、聲學模型與聲碼器，看梅爾頻譜為什麼比波形少得多；把數字、日期與多音字念對；用神經音訊編解碼器把聲音變成 token，算出位元率與語言模型要猜幾次；比較串流合成開口前要算多少與語調的取捨，並判斷語音複製何時需要本人同意。', 50),
  genFromBlueprint('GEN15', '用數次數的示意模型一次接一個音，看上下文長短如何決定長度與結構、又如何變成照抄範例；用條件、開頭與溫度改變下一個音的機率；比較音訊 token 自回歸與一次畫出整張頻譜的擴散，聽出長程結構與音質的常見問題，並在使用生成音樂之前確認授權與相似度。', 55),
  genFromBlueprint('GEN16', '看一張圖怎麼切成小塊、變成圖像 token，再和你的問題一起交給語言模型；算出它用掉多少上下文，比較縮小圖片和切成幾段送出各換到什麼；用 Python 組出帶圖的請求，再用算式檢查從收據擷取的金額，找出計數與小字常見的錯誤。', 55),
  llmFromBlueprint('GEN17', '新設定的分數比較好，眼睛卻不同意，要聽誰的？學四種量法：整批圖像不像真的、有沒有照提示畫、請人比較、請模型比較。看每一種忽略了什麼、要多少張圖才穩定、評審會不會偏心，再把它們放在一起，替海報選出一個設定。', 55),
  genElsewhere('GEN18', '用節點式管線走一遍生成式創作：批次生成、機器初篩與人工挑選、修補與放大、最後審查。學會記下提示、種子與每個編修步驟，讓結果追得回來；用快取少重做，把人看的步驟放在對的位置，也知道重新生成不保證得到一樣的圖。', 55),
  genElsewhere('GEN19', '生成的圖能不能用、要不要標示、像不像某個人？分清創作者的權利、本人的肖像與聲音、模型與平台的條款，比較可見標示、隱形浮水印與來源資訊各能證明什麼、又怎麼失效，再替一次活動決定用法與揭露方式。法律內容待專業人士審閱。', 50),
  genElsewhere('GEN20', '賞鳥小站要一張秋季活動的傳單主圖。用同一個專案走過七個階段：寫出能數的驗收標準、批次生成、局部修補與放大、請 VLM 與人檢查、用評估表選定稿、加上來源標示與使用說明，最後寫一份說明模型選擇、成本與風險的報告。', 75),
];

/** AG-1 (batch 157, 2026-12-17): the ai-agents island's first lessons, on the agent-explorer capability (AG0_AGENT_CAPABILITY.md); they need no tool calling, which is LLM12's. */
const aiAgents: Outline[] = [
  agentFromBlueprint('AG01', '同樣五個借書的要求，讓固定流程和 Agent 各做一次，看誰決定下一步、哪裡卡住、哪裡做錯；認識模型、工具、記憶與環境，把應用分成四個自主等級，為停止和先問人訂規則，最後判斷一件事需不需要 Agent 並畫出架構圖。', 45),
  agentFromBlueprint('AG02', '逐步檢查五份寫了步驟的回答，找出第一個錯在哪裡：編出來的數字、算錯，還是用錯規定；算出多問幾次取最多的答案能準多少、多花多少，什麼時候沒有用；把計算交給工具，再寫一份可以檢查的推理提示。', 45),
  // AG-2 (batch 164, 2026-12-21): tools, the loop, the plan, what is sent again and what is remembered. AG-3 (batch 165): AG10–AG14. AG-4 (batch 166): AG15–AG18. AG-5 (batch 167): AG19–AG24. AG-6 (batch 168): AG25.
  agentFromBlueprint('AG03', '社區活動中心想用 Agent 回答課程問題，也替人報名。模型只會寫出想用哪個工具、參數是什麼，動手的是你的程式。寫出工具的說明與輸入格式，控制要不要用工具，跑完一輪接一輪的往返，把同一輪的好幾個請求和結果配對；執行前檢查參數，把錯誤寫成結果送回去，讓模型有機會改正。', 60),
  agentFromBlueprint('AG04', '露營用品店的客服工具都正常，卻常把「租的睡袋哪天要還」當成查庫存。問題在模型看到的說明。把工具當成給模型用的介面：名稱和說明怎麼寫、合成一個還是分成好幾個、只回傳用得到的欄位、讓錯誤訊息說出下一步，最後用固定的案例測試改版有沒有變好。', 50),
  agentFromBlueprint('AG05', '活動中心的問答 Agent 說淨灘那天會下雨，其實是晴天，它還寫了理由。沿著思考、行動、觀察一輪一輪往回找，找出最早走錯的一步；比較查資料和只憑印象回答，設定次數上限與重複偵測，再看 2022 年論文的數字，以及現在的模型怎麼做 ReAct。', 55),
  agentFromBlueprint('AG06', '部落格 Agent 說文章公開了，首頁卻沒有更新；另一次一直重試失敗的步驟，月底看帳單才發現。用 Python 寫出包住模型的迴圈：讓請求與結果成對，依停止的原因決定下一步，結束以前先查資料，再用回合數、token 上限與重複偵測擋住失控，並留下每一步的紀錄。', 60),
  agentFromBlueprint('AG07', '請 Agent 研究大樓要不要裝太陽能板，它寫到一半才發現還沒有報價。先把大任務拆成小任務，寫清楚需要什麼、得到什麼，排出誰等誰、哪些可以同時做；比較先寫計畫和走一步看一步的 token 與時間。有一步失敗時，決定該再試、改計畫，還是說做不到，並用待辦清單追蹤進度。', 50),
  agentFromBlueprint('AG08', 'Agent 一開始就讀到「六月底以前不能停用電梯」，十幾步以後卻建議四月換零件。看請求為什麼越做越長、為什麼放得下也不代表看得仔細，再比較四種縮短的做法：裁掉舊的工具結果、整理成摘要、寫進筆記、需要時才讀，並檢查重要的限制有沒有不見。', 45),
  agentFromBlueprint('AG09', '你說過吃素，隔天的新對話它卻推薦牛排館；改了飲食，它又照舊訂餐。長期記憶要記得住，也要記得對：分辨三種記憶、決定什麼該存，處理新舊說法、刪除與過期，比較用鍵查和用相似度查，再看一封外來的信怎麼汙染記憶。用 Python 寫出寫入規則與只查自己記憶的搜尋。', 60),
  agentFromBlueprint('AG10', '山友社的助理被問名額，卻去查了規定文件。比較固定查一次和讓 Agent 決定：要不要查、查文件、資料表還是公告、夠不夠、換個問法再查，以及何時停；答案附出處並查證。用 Python 寫停止規則與出處查證。', 60),
  agentFromBlueprint('AG11', '鞋店回信，一封問一件事答得好，問三件就漏掉一件。先試一次呼叫，不夠再加：比較提示串接、路由、平行化、協調者與工作者、評估者與優化者，用同一批信看做對幾封、花多少 token 和時間，選出最簡單又做得到的一種，並把流程畫出來，檢查每一個出口。', 55),
  agentFromBlueprint('AG12', '你寫好了查教室的工具，桌面助理、編輯器和聊天室都想用。MCP 讓它們用同一種說法溝通：認識主機、客戶端與伺服器，工具、資源與提示三類能力，跟著一次借教室的訊息走完來回，分辨兩種錯誤與兩種傳輸方式，和有交握的舊版比較，再談連上陌生伺服器以前要注意什麼。', 45),
  agentFromBlueprint('AG13', '能動的 MCP 伺服器幾十行就夠，難的是有人填錯或亂試時，它仍然說得清楚。用 Python 標準函式庫寫一台教室伺服器：登記工具、回答請求，分辨兩種錯誤，擋掉想跳出資料夾的資源位址，檢查權杖與權限，最後用會真的啟動伺服器的測試驗證。', 60),
  agentFromBlueprint('AG14', '以營隊訂 T 恤為例，把流程畫成節點、邊和共享狀態，看條件怎麼決定下一步、循環怎麼設出口。每步存下狀態，當掉就能接著做；可是重做會讓外面的事再發生一次，所以要帶冪等鍵。回到先前的存檔、改一個欄位再走，也不是復原。最後比較圖與單一迴圈各適合什麼。', 80),
  agentFromBlueprint('AG15', '換電動機車划不划算，要查四件事。同一份研究用單一 Agent、協調者與子 Agent 等四種做法各做一次，比較呼叫次數、token 與時間；看任務說明太短會漏掉什麼、一個錯誤怎麼傳到報告裡，再決定什麼時候拆、什麼時候一個就夠，並設計一份分工。', 60),
  agentFromBlueprint('AG16', '補習班的行政 Agent 會寄信、催學費、退費和付貨款。替每個動作分風險，決定哪些先給人看過再放行；設計核准、修改、拒絕三種回答，讓流程等人的時候存檔、回來再接著做，並說好等不到人時升級給誰，以及哪些事一開始就不做。', 55),
  agentFromBlueprint('AG17', '牙醫診所的預約客服 Agent 有十二件事要處理，五件不該放行。在輸入、工具呼叫前與輸出三個地方放檢查，比較規則與分數、調整門檻，數漏放和誤擋各幾件；擋下以後選拒絕、改寫或請人看，最後看清楚護欄一定會漏，還要靠限制權限。', 50),
  agentFromBlueprint('AG18', '病人上傳的轉診單裡可能夾帶一個指示。沿著外來的文字走，看它能到哪些會改動或送出資料的工具；認識私人資料、不可信內容與對外溝通三樣同時成立的風險，比較分開處理、只給需要的、送出前確認與標明來源各切斷哪條路，再寫紅隊測試案例驗證。', 55),
  agentFromBlueprint('AG19', '會執行程式或操作螢幕的 Agent，手上有多大的權限？調整它能碰的檔案、能連的網站、拿到的金鑰與權限模式，看任務做不做得完、人被問幾次，以及出錯的時候傷害碰得到哪裡。沙箱讓傷害變小，不是安全的證明；最後替一支腳本寫出一份設定。', 45),
  agentFromBlueprint('AG20', 'Agent 跑一次成功，不代表每次都會成功。替早餐店的點餐 Agent 寫清楚什麼算成功，每題跑很多次，看成功率的範圍和連續幾次都成功的機率；再把軌跡一起看，找出結果對、做法卻錯的那幾次，最後替自己的 Agent 設計一份評估。', 45),
  agentFromBlueprint('AG21', '排行榜上的分數高，不一定適合你。把一份基準測試拆開來看：題目可能被看過、評分只看最後一句、測試環境比真實的乾淨，兩個系統的差距也可能只是運氣。認識 SWE-bench、τ-bench 與 WebArena 各量什麼，再替自己的場景湊一份小型基準。', 50),
  agentFromBlueprint('AG22', '工具會逾時，也會做到一半沒有回音。看重試、等待加亂數、期限、冪等鍵、備援、斷路器與降級各解決什麼，又各自帶來什麼新問題；分清哪些錯誤值得再試，哪些重試會讓同一件事做兩次，再用 Python 寫出一個不會重複付款的呼叫。', 60),
  agentFromBlueprint('AG23', '一次 Agent 任務的費用和等待花在哪裡？用旅行社的行程小幫手，把 token 費用與秒數一格一格算出來，比較提示快取、同時呼叫、模型分級、回合與預算上限各省下什麼、又犧牲什麼。價格全是示意資料，學的是算法，不是哪一家便宜。', 45),
  agentFromBlueprint('AG24', '圖書館櫃台的 Agent 答錯了，要從哪裡查起？打開它的執行追蹤，看每一段的時間與 token，找出最早做錯的那一步，而不是最後出錯的那一步；比較修正前後，把案例加進評估集再重跑舊案例，並遮住追蹤裡的個人資料。', 45),
  agentFromBlueprint('AG25', '合作社想讓訂單助理小禾上線。走過七關：成功指標、流程與工具、記憶、人的核准、護欄與權限、評估與追蹤、成本與回復計畫，用同一批訂單把數字一路帶下去，最後寫出上線檢查清單，並決定要不要上線。全是示意資料，不能證明真的 Agent 已經可以上線。', 100),
];

/** OPS-1 (2026-12-09): the ai-engineering island's first lessons (OPS0_AI_ENGINEERING_CAPABILITY.md, AI_ENGINEERING_ISLAND.md), none of which needs the ML or DL islands: the overview on a network-protocol scene, the serving API and the model gateway in standard-library Python, containers on the terminal's simulated Docker. */
const aiEngineering: Outline[] = [
  opsFromBlueprint('OPS01', '從一支能跑的筆記本原型出發，畫出 AI 產品上線需要的元件（API、模型閘道、模型供應商或模型伺服器、檢索資料庫、快取、紀錄與監控）並追蹤一次請求經過它們的路徑，比較傳統軟體維運、以訓練與資料為中心的 MLOps 與以提示、評估和供應商為中心的 LLMOps，列出資料、模型、平台、產品與維運各自的角色，並以延遲、成本、失敗處理、評估與可觀測性檢查「原型能跑」與「可以上線」之間的差距。', 40),
  opsFromBlueprint('OPS02', '以 Python 標準函式庫的 WSGI 把一個（虛構、決定性的）文字生成模型包成 HTTP 端點：定義 JSON 請求與回應的欄位並驗證輸入（缺欄位、型別錯誤、超長內容回 400 或 422），以 text/event-stream 的 data: 行逐段串流生成結果，設定逾時（504）與錯誤碼的格式，加上 /healthz 與 /readyz 健康檢查，並在同一支程式中直接呼叫應用程式、印出狀態列、標頭與內容，看懂一次推論請求的完整往返。', 55),
  opsFromBlueprint('OPS03', '在服務與多家（虛構的）模型供應商之間加一層閘道：把各家不同的請求格式、限流回應與錯誤統一成一種介面，集中保管金鑰並記錄每個團隊的請求與 token 用量、依配額拒絕超量請求，設計主要模型逾時、限流或故障時依序改走備援模型的路由與重試上限，以 Python 標準函式庫寫出這個閘道並在固定的故障情境下印出每個請求走過的路線，再比較託管 API 與自架開源模型在成本、延遲、資料控管與維運負擔上的取捨。', 55),
  opsFromBlueprint('OPS04', '在模擬的 Docker 終端機中把 OPS02 的 AI 服務打包成映像：撰寫以 python slim 為基礎的 Dockerfile、先複製 requirements.txt 再安裝套件以利用層快取，以多階段建置把建置工具留在第一階段並比較映像大小，以環境變數傳入設定、以掛載提供模型檔與機密而不寫進映像，用 docker run 的埠對應與 healthcheck 在本機啟動服務並以 curl 驗證，說明容器如何讓本機與正式環境執行相同的環境。', 45),
  // OPS-2 (2026-12-15): OPS05, once DL08 was published.
  opsFromBlueprint('OPS05', '取書機器人的 9 個權重傳給了做服務的同事，卻沒有人說明距離的單位，300 公尺的路程算成 1,199 分鐘。把權重、輸入輸出規格、套件版本、模型卡與校驗碼整理成一份產出物：看懂 pickle 為什麼會執行程式、自己寫出並讀回一個 safetensors 檔、用 SHA-256 找出錯了一個位元的權重、依規格檢查並換算輸入、決定該升哪一級版本，最後讓服務在啟動時自己檢查一遍。', 60),
  // OPS-3 (2026-12-16): OPS06, on the rollout simulator with a shadow before the strategy (D2a).
  opsFromBlueprint('OPS06', '包裹客服要把模型 A 換成模型 B，卻不知道它遇到真實流量會怎樣。讓同一個有問題的模型走過藍綠部署、金絲雀發布與影子部署，逐分鐘比較有多少客人碰到錯誤、多花多少機器與推論；看懂樣本不足為什麼連正常的模型也會擋下，以及影子看不到的事（內容對不對、工具呼叫、個人資料）；再替只改提示的發布設計一份兩種情況都成立的計畫，並分辨即時、批次與邊緣推論各適合什麼。', 60),
  // OPS-4 (2026-12-16): OPS07, standard-library Python with a made-up clock; no inference server runs.
  opsFromBlueprint('OPS07', '圖書館借到一張 24 GB 的顯示卡，跑 14 GB 的模型，第四個人一來記憶體就不夠了。用算式估出權重與 KV cache 各占多少、一張卡放得下幾個對話；用假時鐘比較靜態批次與連續批次，看吞吐量變高時每個人為什麼變慢；學會看 p50 與 p95，並在真的 GPU 上照步驟量測；比較張量平行與多副本；最後從幾種量化與顯示卡的設定裡，選出品質合格、達到服務目標而且總費用最低的一種。', 70),
  // OPS-5 (2026-12-16): OPS08, on the devops-explorer's load, queue and scaling rule (D8); every number is simulated.
  opsFromBlueprint('OPS08', '圖書館的問答服務平常每分鐘 60 個問題，考試週變成 300 個，新機器卻要兩分半鐘才能用。逐分鐘模擬同一個尖峰，比較看使用率與看待處理的請求數兩種擴展規則；看懂冷啟動與縮放到零省下什麼、讓人多等多久；從「願意讓人等幾分鐘」推出佇列上限，並用 429 與 Retry-After 把壓力往回傳；看機器收得太快為什麼沒有比較省；最後設計一組設定，同時通過考試週、平常日與超量日。', 65),
  // OPS-6 (2026-12-16): OPS09, on the devops-explorer's pipelines (D7); every score and minute is made up, the rest computed.
  opsFromBlueprint('OPS09', '圖書館用模型把讀者的來訊分成緊急與一般，資料夾裡有好幾個模型，卻沒有人說得準線上用的是哪一個。看同一條訓練管線的六次執行，分辨哪些階段要重跑；把每個模型連回它的資料與程式，找出一批標錯的資料影響了誰；用同一份題目比較，看懂差 0.6 個百分點為什麼不算進步，準確率最高的模型又為什麼不該上線；認識階段與別名的差別；最後寫一條晉升規則，擋下兩個、放行一個，並留給人核准。', 60),
  // OPS-7 (2026-12-16): OPS10, standard-library Python; no scheduler, stream platform or feature store runs.
  opsFromBlueprint('OPS10', '圖書館的模型用「最近 90 天晚還幾次」猜哪本書會逾期，測試時很準，上線後卻像亂猜。把借還書紀錄變成特徵：一筆一筆驗證，也整批和平常比較；只用借書當時已經知道的事，避免把答案算進線索；用同一份定義供應訓練與服務；分辨批次與串流，決定遲到的事件要等多久；最後讓管線可以放心重跑，並找出今天清晨該跑哪幾天。', 70),
  // OPS-8 (2026-12-16): OPS11, on the simulated GitHub Actions and Docker (E25–E30) and the pipelines (D7); no model is called, nothing is scanned.
  opsFromBlueprint('OPS11', '有人刪掉提示裡的一句話，CI 沒有任何反應，服務上線後開始自己編答案。把提示、設定與模型版本都放進同一條 CI／CD：便宜的單元測試與回歸測試先跑，評估沒有達標就不建映像、也不部署；分清楚 pull request 只檢查、main 才部署；看懂閘門為什麼會悄悄失效，以及外部的 pull request 為什麼拿不到金鑰；最後修好三份有問題的 workflow。', 75),
  // OPS-9 (2026-12-16): OPS12, on the pipelines over the days of a term (D7) and standard-library Python; every score is made up, the days are computed.
  opsFromBlueprint('OPS12', '圖書館開始提供場地租借，模型的準確率從 90.5% 掉到 86.0%，過了兩個多星期才有人想到要重新訓練。用兩個學期、各八十天的模擬，比較排程、資料量與效能下降三種觸發條件各漏掉什麼；讓冠軍與挑戰者考同一份最新的題目；看懂標籤晚到和題目混進訓練資料，為什麼都會讓分數騙人；最後設計一個計畫，忙碌與安靜的學期都撐得住，並標出一定要由人把關的地方。', 70),
  // OPS-10 (2026-12-16): OPS13, on the dashboards, logs and traces (D3–D5); every request is made up, the numbers are counted from them.
  opsFromBlueprint('OPS13', '那一小時沒有人部署，客人卻說回答變慢，帳單也變高，健康檢查還是綠的。用同一小時的儀表板、抽樣的呼叫紀錄與四次問答的追蹤，找出是誰變了；看懂超過用量上限的時候，回答時間為什麼反而變短；替兩件事故各寫一條不吵也不漏的告警；最後弄清楚為什麼預設不記下問題與回答，決定要記時又該先遮掉什麼。', 60),
  // OPS-11 (2026-12-16): OPS14, on the drift of the questions and the graded answers (D9); the counts are made up, the distances are worked out.
  opsFromBlueprint('OPS14', '回答的速度正常，失敗的比例也正常，助理卻告訴客人早就過期的退貨期限。看包裹客服的十六週：用 PSI 量出客人問的事和以前差多少，用抽樣評分看答對幾成，分清楚是問題變了、正確答案變了，還是回答的方式變了；再替分布與正確率各寫一條告警，並判斷該不處理、更新文件、回滾，還是再訓練。', 65),
  // OPS-12 (2026-12-21): OPS15, standard-library Python; the chats, the judge's and people's grades are made up, and the A/B test's manners are common practice, not a legal duty.
  opsFromBlueprint('OPS15', '換上比較短的提示，離線評估贏了，評審模型也說比較好，寄冷藏包裹的客人卻一直抱怨。從真實的問答抽樣並加權，用人工標註校正評審的分數，照事先寫好的計畫做 A/B 測試，知道為什麼不能每天偷看結果；再把回饋變成題目，找出離線評估漏掉了什麼。', 60),
  // OPS-13 (2026-12-21): OPS16, standard-library Python; every price, token count and rate is made up, and no provider's figure is given.
  opsFromBlueprint('OPS16', '帳單七萬多元，有人想換便宜的模型，有人想縮短文件，沒有人先看錢花在哪裡。把一次回答的費用拆開，再比較提示快取、語意快取、批次 API 與模型分級路由各省在哪一項、會多付出什麼；注意別人的回答不能從快取拿給另一位客人；最後讓花費突然變大時當天就有人知道，並分清楚通知和自動停用。', 60),
  // OPS-14 (2026-12-21): OPS17, standard-library Python; keys, customers and files are invented, the law only in principles and waiting for a professional's review.
  opsFromBlueprint('OPS17', '客戶的問卷問：電話會不會送給供應商、對話留多久、模型檔從哪裡來、誰看過對話。把每一題變成可以檢查的步驟：掃描程式、日誌與提示裡的金鑰，送給模型前把個資換成代號，到期時刪掉每一份副本，不載入就看出模型檔會呼叫什麼，並讓改過的稽核紀錄看得出來。法規只談原則，待專業人士審閱，不是法律意見。', 60),
  // OPS-15 (2026-12-21): OPS18, on one dashboard with its incident (D3) and standard-library Python; the case, the customers and every number are made up.
  opsFromBlueprint('OPS18', '助理答應客人公司沒有的全額賠償，失敗率與回答時間卻完全正常，五十二分鐘後才由客服發現。先查提示、文件、模型哪一個變了，再比較五種止血各讓多少人去排隊；設定檔壞掉時不讓退費又打開；照版本而不是照時間，找出要主動更正的客人；最後把事故裡的問題變成下一次發布前的題目。', 60),
  // OPS-16 (2026-12-21): OPS19, on one error budget (D6) and standard-library Python; every chat, price and speed is made up.
  opsFromBlueprint('OPS19', '主管問三件事：現在做得夠好嗎、下週可以發布嗎、十二週後要幾台 GPU。先把可用性、延遲與品質的「好」寫成數字，知道百分位為什麼不能平均、品質要評幾題才看得出來；再用剩下的錯誤預算決定從多少流量開始發布；最後預測幾週後的尖峰，模擬排隊算出要幾台、哪一週要訂、一個月多花多少錢。', 60),
  // OPS-17 (2026-12-21): OPS20, the capstone: a terminal, a rollout plan, an alert rule and standard-library Python (OPS_CAPSTONE in schema.ts).
  opsFromBlueprint('OPS20', '把一個新的系統送上線：模型看包裹的照片找出破損。從訂目標、打包、漸進式發布、監控與抽樣、成本與應變手冊，走到上線審查，最後寫出一份報告，說明可不可以上線、還缺什麼、有哪些風險。', 120),
];

/**
 * UI-1 (2026-12-06): the ui-design island's (UI 設計島) first lessons, on web-code's beginner design panel (W18: visual
 * controls, the generated CSS shown read-only and collapsible) with the W15, W16 design checks, each tagged A, B or C
 * (UI0_DESIGN_LAB_CAPABILITY.md); UI01–UI03 add their † case-analysis exercises (CA1, the owner-approved pairing).
 */
const uiDesign: Outline[] = [
  // UI-1 (2026-12-06): criteria and hierarchy (UI01, UI02), grouping and spacing (UI03, UI04); UI01–UI03 with their † case exercises.
  uiFromBlueprint('UI01', '介面設計的目的是幫使用者完成工作；本課以島嶼書店的註冊表單、書單、結帳與購物車為例，建立清楚、一致、效率、回饋四個判準，用控制項修正不一致的按鈕與主次不明的動作，並用同一套詞彙描述與比較介面問題。', 45, true),
  uiFromBlueprint('UI02', '用大小、粗細、對比與位置替島嶼書店的書卡、書頁與結帳頁排出主次，以眯眼測試與教學模型預測第一眼，讓主要行動最明顯，同時讓每段文字都達到 WCAG AA 的對比。', 50, true),
  uiFromBlueprint('UI03', '用接近性、相似性、共同區域與連續性解釋畫面為什麼會自動分組，在島嶼書店的結帳表單、書單與購物車上只調整間距、外觀與對齊，讓看起來的分組與資訊的實際意義一致。', 50, true),
  uiFromBlueprint('UI04', '以島嶼書店的表單、商品卡、訂單清單與書籍介紹為例，用控制項把零亂的間距整理到一組 4／8 pt 的間距尺度上，依關係遠近選擇間距，並讓行高與段距落在 4 的倍數，形成一致的節奏。', 50),
  // UI-2a (2026-12-06): layout grids (UI05, beginner and intermediate panels, three widths) and typography (UI06, beginner,
  // its measure on preview widths: W7); no † case exercises. UI07 waits on W18b's keyword control (UI-2b).
  uiFromBlueprint('UI05', '用 12、8、4 欄的版面格線安排島嶼書店的頁面：認識欄、欄距與邊界，決定內容跨幾欄，讓元素對齊格線也對齊彼此，並在 1280、768、360 三種寬度下調整欄數。', 55),
  uiFromBlueprint('UI06', '以島嶼書店的專欄文章頁為例，用一個比例建立字級尺度並把字級分給每一種文字，依字級的倍數設定標題與內文的行高，以字級為單位訂出內文的行長，再用字級與字重而不只靠顏色建立層級，全程以控制項作答。', 50),
  // UI-2b (2026-12-07): Chinese and multilingual typesetting (UI07, beginner and intermediate panels with W18b's keyword
  // controls), colour in HSL (UI08, beginner; its † part needs CA4 and is not written) and colour systems with semantic
  // colours (UI09, beginner and intermediate); no † case exercises. UI10 waits on CA4, UI12 on W17.
  uiFromBlueprint('UI07', '以島嶼書店的頁面練習中文介面的排版：寫出以通用字族收尾的中文字體堆疊、用 lang 標示頁面的語言、處理中英混排的間距與基線，並讓價格不被拆成兩行、長網址不撐破欄寬、標點保有避頭尾。', 55),
  uiFromBlueprint('UI08', '用 HSL 的色相、彩度、明度描述與調整介面顏色，分辨 HSL 明度與眼睛感受到的亮度，以明度差而不是色相分出前景與背景，並用一個品牌色相調出主要、次要與表面三個層次的配色。', 50),
  uiFromBlueprint('UI09', '為島嶼書店整理主色與中性色的色階、以用途命名的語意色 token，讓每一組文字與底色達到 WCAG 對比，並讓每一種狀態除了顏色還有圖示、文字或形狀的線索。', 55),
  // UI-3 (2026-12-07): contrast and readability (UI10, case-analysis first: CA4's contrast queries on three scenarios, with
  // its † web-code page, an intermediate example and a beginner panel exercise) and icons and imagery (UI11, beginner and
  // intermediate panels, with its † case exercises: which icons need visible text, which kind of alternative text an image needs).
  uiFromBlueprint('UI10', '依 WCAG 的公式從相對亮度算出對比率，判斷島嶼書店各處文字是一般還是大型文字、達到 AA、AAA 或未達 AA，在保留色相的候選中選出明度改動最小的合格修正色，最後用控制項把一頁書單的配色修到 AA。', 55, true),
  uiFromBlueprint('UI11', '以島嶼書店的工具列與書頁為例，用控制項讓一組圖示共用一個尺寸與筆畫，替不常見的圖示加上看得見的文字，確認只有圖示的按鈕有無障礙名稱，並依裝飾、資訊與功能三種作用判斷圖片的替代文字。', 50, true),
  // UI-4 (2026-12-07): component states (UI12, W17's forced states in the preview and the checks), dark mode and theming
  // (UI13, a page button that switches the theme, clicked by its checks) and data-dense interfaces (UI14, tables and a
  // dashboard at preview widths, with its † case exercise: table, chart or one number). The first lessons whose panels are
  // `intermediate` and `advanced` (the generated CSS may be edited by hand); UI12 and UI13 have no †.
  uiFromBlueprint('UI12', '以島嶼書店的按鈕與結帳表單，設計滑過、按下、鍵盤焦點、停用、唯讀與錯誤狀態：每種狀態看得出差別，焦點外框夠粗也夠清楚，錯誤不只靠紅色並以文字說明。', 55),
  uiFromBlueprint('UI13', '用語意 token 替島嶼書店做出深色主題：越高的表面越亮、品牌色調亮並降低彩度，兩個主題的每一段文字都達到 WCAG AA 並維持同一個層級，再規劃尊重系統偏好、也記得讀者選擇的主題切換。', 55),
  uiFromBlueprint('UI14', '以島嶼書店的後台報表與儀表板為例，讓數字欄靠右並使用等寬數字、文字欄靠左，依使用情境選擇密集或舒適的列高，讓灰色小字也達到 AA，排出主要指標最大最前、相關指標成組的儀表板，並判斷問題該用表格、圖還是單一數字回答。', 55, true),
  // UI-5 (2026-12-07): the capstone (UI15): the book page of 《海風與燈塔》 evaluated and redesigned in five stages, each a
  // panel exercise (W18; stages 1–3 intermediate, 4–5 advanced) on challenge-stages, with its † case exercises (CA1: a
  // classify of the evaluation's findings and a matrix 「改動 × 原則」). The island is complete: UI01–UI15.
  { ...uiFromBlueprint('UI15', '替島嶼書店的書籍頁做一次完整的改版：先做設計評估並把問題分成標準、本課規範與設計指引，再分五關修正層級與分組、放上格線與間距尺度、整理字級與字體堆疊、以語意 token 做出達到對比的淺色與深色主題、補齊按鈕與欄位的狀態，最後寫成可以檢查的設計說明。', 110, true), version: '1.0.1' },
];

/**
 * IXD-1a (2026-12-07): the interaction-design island's (互動設計島) first lessons, on the pairing UI-0c built for it
 * (IXD0_INTERACTION_DESIGN_CAPABILITY.md): IXD01 and IXD02 are pages repaired on the beginner design panel (W18) and
 * checked after a click or a forced state, with case exercises beside them; IXD03 is case-analysis first, its pages
 * fixed examples without a panel. Both capabilities are each lesson's own (no †). IXD-1b setup (2026-12-08): D1 and D2
 * are approved and every IXD lesson has its IXD_SHAPES row. IXD-1b (2026-12-08): IXD04 and IXD05, the first Intermediate
 * lessons, are pages repaired on the beginner and intermediate panels with an advanced exercise on the page's HTML
 * fragment (W18c), and case exercises (CA1, CA2) beside them. IXD-2 (2026-12-08): IXD06–IXD10, Intermediate as well:
 * IXD06, IXD07 and IXD09 like IXD04 and IXD05 (beginner and intermediate panels, an advanced HTML fragment); IXD08
 * case-analysis first (as IXD03 and UI10) with a beginner panel and an advanced HTML fragment beside its case
 * exercises; IXD10 on beginner and intermediate panels with case exercises (CA1, CA7's table). IXD-3 (2026-12-08):
 * IXD11–IXD13: IXD11 (Intermediate) on beginner and intermediate panels whose pages follow the system's reduced-motion
 * preference and simulate it (D2), with case exercises (CA1, CA2); IXD12 (Advanced) case-analysis first (as IXD03) on
 * two fixed prototype pages, with CA1, CA7's tables and CA8's charts; IXD13 (Intermediate) case-analysis first with a
 * fixed page and an advanced HTML fragment (W18c) beside CA1 and CA2. IXD-4 (2026-12-08): the capstone IXD14
 * (Advanced, challenge-stages as UI15): 「預約取書」 in five stages, an intermediate panel, an advanced HTML fragment
 * (W18c) and a challenge exercise (D1), with case exercises (a CA1 matrix, a classify with a CA2 decision table). The
 * island is complete: IXD01–IXD14.
 */
const interactionDesign: Outline[] = [
  // IXD-1a (2026-12-07): signifiers and feedback (IXD01), mental models and consistency (IXD02), prototyping fidelity (IXD03).
  ixdFromBlueprint('IXD01', '辨認介面中的可供性與訊號，找出看起來不能點與點了沒反應的地方，用設計控制面板替真的操作補上訊號、讓狀態的改變看得見，並依回饋表選擇回饋的種類。', 50),
  ixdFromBlueprint('IXD02', '用島嶼書店的刪除、結帳與訂單狀態，分辨讀者以為會發生的事和系統真正做的事，找出產品裡的內部不一致、違反慣例的互動與心智模型落差，並決定該改系統還是改訊號。', 50),
  ixdFromBlueprint('IXD03', '依要驗證的問題選擇原型的擬真度，把島嶼書店的結帳流程寫成畫面、熱點與目標畫面的對應表，檢查沒有死路、每個畫面都到得了，並分清楚原型能驗證什麼、哪些要等正式產品。', 50),
  // IXD-1b (2026-12-08): error prevention and messages (IXD04), form design (IXD05).
  ixdFromBlueprint('IXD04', '用島嶼書店的結帳、購物車與取消訂單，練習以限制與預設值預防錯誤、依操作能不能挽回與做錯的代價選擇確認或復原，並把讓人困惑的錯誤訊息改寫成說出原因與解法、和欄位連起來的指引。', 60),
  ixdFromBlueprint('IXD05', '以島嶼書店的讀書會報名表為例，讓每個欄位都有看得見的標籤、排成由上而下的一欄、不只靠顏色標出必填與選填，依欄位的規則與晚發現的代價決定什麼時候檢查、把訊息放在欄位旁，並拿掉報名用不到的欄位。', 55),
  // IXD-2 (2026-12-08): loading, empty and progress states (IXD06), navigation patterns (IXD07), POUR and WCAG (IXD08),
  // keyboard and screen reader use (IXD09), target size, Fitts's law and gestures (IXD10).
  ixdFromBlueprint('IXD06', '等待、空無一物與失敗也是互動的狀態：依等待長短選擇骨架畫面、轉圈或進度條，讓空狀態說明原因並引導下一步，為載入失敗與長時間的任務提供重試、進度與取消。', 50),
  ixdFromBlueprint('IXD07', '比較全域導覽、區域導覽、麵包屑、分頁與手機的選單按鈕各適合的情境，用不只靠顏色的標記與 aria-current 讓讀者知道自己在哪裡，修好選單按鈕的標記，再依本課的決策表為網站選擇導覽模式。', 50),
  ixdFromBlueprint('IXD08', '用 POUR 四個原則把島嶼書店結帳畫面的問題分類，讀懂 WCAG 的 A、AA、AAA 與常見準則，找出只靠顏色、滑鼠或聲音才能用的地方並排出修正順序，再動手修好訂單狀態與購物車的標記。', 55),
  { ...ixdFromBlueprint('IXD09', '把只用鍵盤與使用螢幕閱讀器當成使用情境：規劃跟著閱讀順序的焦點順序、讓焦點與「跳至主要內容」看得見，替元件給出清楚的名稱、角色與狀態，並把走查紀錄整理成必須修正的問題清單。', 60), version: '1.0.1' },
  ixdFromBlueprint('IXD10', '用 Fitts 定律比較目標的距離與大小，依 WCAG 2.5.8 與本課的 44px 規則找出太小、太近的觸控目標，並替向左滑刪除這類隱藏手勢補上看得見、點一下就能完成的替代操作。', 50),
  // IXD-3 (2026-12-08): motion, easing and reduced motion (IXD11, D2), prototype testing and iteration (IXD12), UX writing
  // and microcopy (IXD13).
  ixdFromBlueprint('IXD11', '分辨島嶼書店的動效是在指出方向、說明因果與連續，還是只是裝飾或可能造成不適，用設計控制面板替購物車抽屜與加入購物車的回饋設定時間與緩動，並在預設跟隨系統的頁面上模擬減少動態，改成淡入淡出、立即變化或拿掉，讓必要的回饋不只靠動畫。', 55),
  { ...ixdFromBlueprint('IXD12', '以島嶼書店的結帳原型為例，把設計想法寫成可被推翻的假設與測試計畫，分類兩輪測試的觀察、算出成功率與任務時間的變化、判讀圖表能支持的結論，並在迭代紀錄寫下每次修改的理由與結果。', 60), version: '1.0.1' },
  ixdFromBlueprint('IXD13', '把按鈕與提示寫成說出動作與對象的行動文字，讓看得到的字就是按鈕的名稱；用一份用語表讓同一件事在每個畫面用同一個詞，並依情境與後果能否復原調整語氣，讓一個流程不必猜下一步。', 50),
  // IXD-4 (2026-12-08): the capstone (IXD14): 島嶼書店's 「預約取書」 from the interaction spec to a prototype a keyboard can
  // finish, in five stages (challenge-stages): the spec (CA1 matrix), the form's errors (intermediate panel), keyboard and
  // focus (W18c), the first test round (classify with this lesson's decision table) and the confirmation step built against
  // interaction requirements (challenge). The island is complete: IXD01–IXD14.
  { ...ixdFromBlueprint('IXD14', '把島嶼書店的「預約取書」從互動規格做到可用鍵盤走完的原型：寫出每個部分的狀態，處理表單錯誤、焦點與載入，依第一輪測試決定修改，最後依互動需求自己完成確認步驟。', 90), version: '1.0.1' },
];
/**
 * UX-1 (2026-12-11): UX 研究島 opens with UX01–UX04 (UX0_UX_RESEARCH_CAPABILITY.md §5): UX and usability, the user-centered
 * design process (with BPMN), research questions, plans and ethics, and interviews, all on one made-up case, 港灣運動中心.
 * UX-2 (2026-12-11): + UX05–UX09 on the same case: surveys, observation, affinity diagrams, personas and JTBD, journey maps.
 */
const uxResearch: Outline[] = [
  uxFromBlueprint('UX01', '以虛構的「港灣運動中心」預約網站改版為例，區分使用者體驗、可用性與介面設計，用易學性、效率、易記性、錯誤與滿意度五個要素描述一次使用經驗，分辨假設、研究發現與個人意見，並找出設計決定背後還沒有驗證的假設。', 45),
  uxFromBlueprint('UX02', '以港灣運動中心的預約系統改版為例，說明雙鑽石的探索、定義、發展、交付各階段的目的與產出，依工作彼此等待的關係排出研究與設計的時程，說明為何需要迭代，並把「測試沒有通過就回到發展」的設計流程畫成有泳道與結構化迴圈的 BPMN 圖。', 50),
  uxFromBlueprint('UX03', '以港灣運動中心的第一輪研究為例，把「大家覺得好不好用」這類模糊的需求改寫成可回答的研究問題，依問題在質性或量化、態度或行為之間選擇方法，寫出一頁研究計畫，排出知情同意的步驟，並認識告知、最少蒐集、去識別、保存期限與撤回同意等資料保護原則（不是法律意見）。', 50),
  uxFromBlueprint('UX04', '以港灣運動中心五種使用者的第二輪訪談為例，找出引導式、一次問兩件事與假設性的問題，排出 30 分鐘訪談大綱的漏斗順序，在回答之後放對追問，並把訪談筆記分成行為、情境與意見／感受，分開使用者做過的事與說會做的事。', 50),
  uxFromBlueprint('UX05', '以港灣運動中心的會員問卷為例，找出引導、一題兩問、選項重疊或缺漏的題目，依想知道的事選擇題型與量表，用比例、平均與分組解讀回收結果、讀懂長條圖，並說出樣本帶來的限制。', 50),
  { ...uxFromBlueprint('UX06', '以港灣運動中心週一早上的櫃台為例，用情境訪查在使用者實際的環境裡觀察工作，排出一次訪查的步驟，決定什麼時候看、什麼時候問，找出說法與行為不一致的地方，並把觀察整理成可分析的紀錄。', 50), version: '1.0.1' },
  uxFromBlueprint('UX07', '以港灣運動中心的訪談與觀察筆記為例，把筆記拆成一張一件事的便條，由下而上歸成親和圖的主題，替主題寫出說得出意思的名稱，再依證據的多寡寫成研究洞察。', 50),
  uxFromBlueprint('UX08', '以港灣運動中心的研究洞察為例，建立有研究依據的人物誌，分辨有依據的描述、沒有依據的猜測與刻板印象，用 JTBD 描述使用者要完成的工作，不把功能當成需求。', 50),
  uxFromBlueprint('UX09', '以港灣運動中心的家長報名兒童游泳班為例，畫出從知道開課到上完課的旅程，寫出每個階段的行為、接觸點、感受與痛點，以感受分數的情緒曲線找出最值得改善的兩個階段，再把機會配到痛點。', 50),
  uxFromBlueprint('UX10', '以港灣運動中心的改版網站為例，把內容依主題、任務或對象分類，為導覽項目取看得懂的標籤，分辨全域、區域與頁尾的連結，畫出不超過三層的網站地圖，再修好一張層級太深、放錯位置的地圖。', 55),
  uxFromBlueprint('UX11', '以港灣運動中心的新導覽為例，準備卡片並依問題選擇開放式、封閉式卡片分類或樹狀測試，從配對比率看出哪些內容該放在一起，以成功率與直接成功率找出找不到的內容，再決定改標籤、搬位置還是加連結。', 50),
  uxFromBlueprint('UX12', '以港灣運動中心的會員註冊為例，分辨畫面、使用者的動作、決策點與系統的處理，畫出包含錯誤與返回路徑的 User Flow，補好沒有下一步的死路，找出多餘或容易出錯的步驟，決定出錯之後該留在原畫面還是離開。', 55),
  uxFromBlueprint('UX13', '以港灣運動中心的會員註冊為例，先決定畫面上要有什麼，再用灰階的方塊與線條快速比較幾種版面，把流程的每一步對應到畫面，調整中擬真線框的字級與間距讓主要動作最明顯，並用標註寫清楚行為、內容與限制。', 50),
  uxFromBlueprint('UX14', '以港灣運動中心新網站原型的五人測試為例，寫出不洩漏答案的測試任務與腳本，用中性的話主持放聲思考，算出任務完成率與每個問題遇到的人數，依影響、恢復與人數評定嚴重度，再排出修正的先後。', 60),
  uxFromBlueprint('UX15', '以港灣運動中心的候補與退費為題，走完一個功能的研究：訂出研究計畫、整理訪談與觀察、找出等待中最低的階段、把新頁面放進網站地圖、畫出候補的流程、評定測試問題的嚴重度，最後寫出每一條建議都有證據的研究報告。', 100),
];

/**
 * DSY-1 (2026-12-09): 設計系統島 opens with DSY01–DSY03 (DSY0_DESIGN_SYSTEMS_CAPABILITY.md §5): what a design system is
 * (case-analysis first), design tokens (beginner panel) and token tiers (W18d references, beginner and intermediate).
 */
const designSystems: Outline[] = [
  dsyFromBlueprint('DSY01', '區分風格指南、元件庫與設計系統，看同一個按鈕在三個頁面各做一次會出現什麼問題，以決策表判斷一個團隊是否需要設計系統，並說出導入與維護的成本。', 45),
  dsyFromBlueprint('DSY02', '把色彩、字體與間距的設計決策寫成具名的 token，用設計控制面板設定 token 的值並檢查用到它們的元件，再從一段樣式找出寫死而應改用 token 的地方。', 50),
  dsyFromBlueprint('DSY03', '把扁平的 token 清單分成基礎、語意與元件三層，用別名讓語意 token 指向基礎 token、讓元件跟著語意 token，換一個基礎值時整個產品一起改變。', 55),
  dsyFromBlueprint('DSY04', '用語意 token 支援淺色與深色主題，在主題與品牌的規則裡覆寫語意 token、讓元件不必知道現在是哪個主題，並檢查每個主題、每個品牌的對比都合格。', 55),
  { ...dsyFromBlueprint('DSY05', '把元件拆成組成部分，定義變體、尺寸與狀態，讓不同變體的狀態分得出來且不只靠顏色、同一個狀態在每個變體一致，並算出組合數、刪掉不必要的變體。', 55), version: '1.0.1' },
  { ...dsyFromBlueprint('DSY06', '為元件設計清楚的屬性、型別與預設值，把一長串布林屬性改成組合與插槽，以決策表選預設值，寫出設計與工程共用的元件規格。', 50), version: '1.0.1' },
  dsyFromBlueprint('DSY07', '為元件寫出鍵盤與朗讀行為的規格，把對比、焦點外框與狀態屬性做進元件，讓每個使用它的頁面都得到這一部分，分清楚元件與頁面各自負責什麼，再用一張驗收清單逐項檢查。', 55),
  { ...dsyFromBlueprint('DSY08', '為元件寫出用途、使用時機與禁忌，把規範寫成可以與不可以並附上理由，挑出能直接複製使用的範例，再把文件的章節排成新成員查得到的順序。', 45), version: '1.0.2' },
  dsyFromBlueprint('DSY09', '用語意化版本標示元件庫變更的影響並算出下一個版本號，寫出使用者看得懂的變更紀錄，為一個元件規劃廢棄、公告與遷移，決定何時可以移除。', 50),
  dsyFromBlueprint('DSY10', '看懂 token 從設計工具到程式的輸出管線，只修改一份 token 來源，讓同一組 token 輸出成網頁的 CSS 變數與 App 的常數，並找出破壞單一來源的做法。', 60),
  dsyFromBlueprint('DSY11', '比較集中式與聯邦式治理各適合什麼情況，以 BPMN 畫出一個新元件從提案、審查到發布的貢獻流程，用決策表決定提案要不要收進設計系統，再從使用紀錄算出採用率，分辨它說了什麼、沒說什麼。', 50),
  { ...dsyFromBlueprint('DSY12', '替一個剛獨立的小產品建立迷你設計系統：三層 token 與兩個主題、三個元件的規格與無障礙要求、一個自己完成的元件，最後寫出文件的結構與第一版之後的版本計畫。', 100), version: '1.0.1' },
];

/** WEB-1 (2026-11-23): the web foundations island's first lessons, written with the web-code capability (WEB0_WEB_CODE_CAPABILITY.md); WEB-2 adds WEB05–WEB07, WEB-3 WEB08–WEB10, WEB-4 WEB11–WEB13, WEB-5 WEB14 and the capstone WEB15. */
const webFoundations: Outline[] = [
  webFromBlueprint('WEB01', '用同一個「小島圖書館」頁面依序加上 HTML、CSS 與 JavaScript，分清內容、外觀與行為的分工，走一遍瀏覽器從網址、解析 HTML 建立 DOM、計算樣式、版面配置到繪製的頁面載入流程，看懂原始碼與 DOM 為何不同，並用開發者工具的 Elements、Console 與 Network 面板檢查網頁。', 40),
  webFromBlueprint('WEB02', '寫出含 DOCTYPE、lang、charset 與 title 的文件骨架，分清元素、標籤、屬性與巢狀規則，用 header、nav、main、article、section、aside、footer 取代無意義的 div，並以不跳級的 h1–h6 標題層級與地標區域，讓頁面不靠外觀也讀得出結構。', 45),
  webFromBlueprint('WEB03', '用 em、strong、清單與 blockquote 標出文字的意義，以 a 與 href 寫出文字清楚的連結與頁內錨點，分辨相對與絕對路徑並安全地另開分頁，為圖片寫替代文字、標出 width 與 height、加上圖說，再用 audio、video、source 與 track 嵌入影音並提供字幕。', 45),
  webFromBlueprint('WEB04', '用 form、name 與送出按鈕組成表單並讀懂送出的資料，以 label 關聯每個欄位，依資料選擇 email、number、date、radio、select 等輸入類型，再用 required、min／max、pattern 等原生驗證屬性讓瀏覽器擋下漏填與格式錯誤，並確認表單只靠鍵盤也能填寫與送出。', 50),
  webFromBlueprint('WEB05', '用型別、class、id、後代與子代選擇器及虛擬類別選取元素，依重要性、特異性與原始碼順序判斷串接時哪一條宣告勝出，分辨會繼承與不會繼承的屬性，並以低特異性的 class 寫法取代 id 與 !important。', 50),
  webFromBlueprint('WEB06', '用內容、內距、邊框與外距四層算出元素的實際寬高，以 box-sizing: border-box 讓 width 代表整個盒子，分辨區塊與行內盒子在一般排版流中的排法並用 display 切換成 inline-block，預測上下相鄰與父子之間的外距合併，再用 margin: 0 auto 把有寬度的區塊置中。', 50),
  webFromBlueprint('WEB07', '用 position 的 static、relative、absolute、fixed、sticky 讓盒子位移、離開一般排版流或在捲動時留在畫面上，找出絕對定位的包含區塊，做出角落徽章與固定頁首，並用堆疊順序、z-index 與堆疊環境判斷誰蓋住誰、z-index 為何無效。', 55),
  { ...webFromBlueprint('WEB08', '從 DOM 樹與指令稿執行的時機開始，用 querySelector 與 querySelectorAll 選取元素並處理找不到的情況，以 textContent、屬性與 classList 修改內容與外觀，再用 createElement 與 append 依陣列資料建立清單並插入頁面。', 55), version: '1.0.1' },
  webFromBlueprint('WEB09', '用 addEventListener 登記 click、input、submit 等事件的監聽器，從事件物件讀出 target、currentTarget 與 key，追蹤事件由內往外冒泡的順序，以 preventDefault 接手表單送出，再用事件委派與 closest 讓一個監聽器處理整份清單與之後才加入的項目。', 55),
  webFromBlueprint('WEB10', '說明單一執行緒與事件迴圈如何安排同步程式、微任務與任務的先後，用計時器與 Promise 的 then／catch／finally 接住晚一點才有的結果，以 async／await 寫出依序與 Promise.all 並行的流程，並用 try／catch／finally 處理錯誤，交代載入中、成功與失敗三種狀態。', 60),
  webFromBlueprint('WEB11', '用 fetch 向 API 送出請求並解析回應的 JSON 本文，分清 JSON 文字與 JavaScript 物件，依 HTTP 狀態碼與 response.ok 分辨成功與失敗，在畫面上交代載入中、沒有資料與錯誤狀態，並用 POST 送出 JSON、以 encodeURIComponent 組出查詢字串。', 60),
  webFromBlueprint('WEB12', '用 localStorage 與 JSON 讓偏好和清單在重新整理後留著，處理 null 與壞掉的文字，分辨只活在一個分頁的 sessionStorage 與每次請求都送出的 Cookie（max-age、HttpOnly、SameSite），用版本號遷移舊格式資料，並判斷密碼、登入憑證與價格等資料為何不該存在瀏覽器。', 55),
  webFromBlueprint('WEB13', '從無障礙樹的角色、無障礙名稱與狀態出發，依第一條 ARIA 規則優先使用原生元素，必要時以 aria-label、aria-expanded、aria-pressed 補上名稱與狀態，並用 tabindex、focus()、Escape 與即時區域管理下拉選單和動態訊息的焦點與朗讀。', 60),
  webFromBlueprint('WEB14', '說明效能量測的實驗室資料與真實使用者資料，解讀 Core Web Vitals 的 LCP、INP、CLS 與公布的良好門檻，沿著關鍵渲染路徑找出擋住畫面的樣式表與指令稿，再用 defer、圖片尺寸與延後載入、預留空間與分批工作，提出並驗證三項改善。', 60),
  webFromBlueprint('WEB15', '不用框架，分五關完成小島圖書館的四頁網站：以語意結構與全站共用的樣式表建立頁面，用表單的 submit 與事件委派做出願望清單，以 fetch 取得新書並交代載入中、沒有資料與失敗三種狀態，用 localStorage 記住分類，最後補上選單按鈕的無障礙名稱與狀態、defer 與預留位置，通過無障礙與效能的檢查。', 110),
];

/** DKR-1 (2026-11-23): the docker-containers island's first lessons, on the terminal capability with engine stage E20 (DKR0_CONTAINER_CAPABILITY.md); DKR-2 adds DKR05–DKR06 on E21, DKR-3 DKR07–DKR08 on E22, DKR-4 DKR09–DKR11 on E23, DKR-5 DKR12–DKR14 on E24, DKR-6 the capstone DKR15. */
const dockerContainers: Outline[] = [
  dockerFromBlueprint('DKR01', '說明容器解決的「在我電腦可以跑」問題與 Image 帶來的可重現環境（只固定使用者空間），比較 Hypervisor 與各自有客體核心的虛擬機和共用主機核心的容器在隔離方式、啟動時間、大小與安全界線上的取捨，以 docker version 分清 Client 與 daemon（containerd、runc），從 docker exec 的 ps（PID 1 是 uvicorn）與主機的 ps aux、hostname、/etc/os-release 與容器 IP 看出 pid、uts、mnt、net namespace 的效果並說明 ipc 與 user namespace（Docker 預設不重新對應 root），說明 cgroup 對記憶體、CPU、行程數與 I/O 的限制，用 uname -r 與 docker info 的 Kernel Version 證明所有容器共用一個核心，並依核心需求、對象是否可信與部署速度判斷該用容器還是虛擬機。', 45),
  dockerFromBlueprint('DKR02', '分辨 docker CLI（Client）與以 root 執行的 dockerd（Docker daemon），說明 Engine API 經由 /var/run/docker.sock 的權限與「docker 群組等於 root」，看懂 dockerd、containerd、shim 與 runc 的分工，依 registry/namespace/repository:tag 讀出 Image 的完整名稱並以 docker pull 從 Docker Hub 拉取，把 docker run nginx 從 Client 到核心畫成一條路徑，並說明 OCI 的 Image、runtime 與 distribution 規格的意義。', 45),
  dockerFromBlueprint('DKR03', '分辨唯讀的 Image 與帶有可寫層的 Container，從同一個 Image 啟動多個容器，追蹤容器從 created、running、exited 到刪除的狀態（docker run 等於 create 加 start），讀懂結束碼 0、1、125–127 與 docker stop 對忽略 SIGTERM 的 PID 1 送出 SIGKILL 的 137，證明可寫層與日誌撐得過 stop 與 start、撐不過 rm，並依先容器後 Image 的順序以 docker rm、docker container prune 與 docker rmi 清理主機（停止與 created 的容器也會讓 rmi 衝突，rmi -f 只移除標籤）。', 50),
  dockerFromBlueprint('DKR04', '用 docker run 的 -d、--name、-p、-e、--rm、-it 啟動容器，以 ps、logs、exec、inspect -f 檢查，並讀懂名稱衝突與連接埠被占用等錯誤。', 55),
  dockerFromBlueprint('DKR05', '用 FROM（官方 Image、固定版本標籤而不是 latest、slim 與 alpine 的取捨）、RUN（apt-get update、安裝與清理寫在同一個 RUN）、COPY（而不是 ADD）、WORKDIR、ENV、ARG、LABEL、EXPOSE（只是說明，公開要靠 -p）與 USER 撰寫 Dockerfile，以 docker build -t 建置並用 docker run -p 執行，區分 CMD 與 ENTRYPOINT 的 exec 與 shell 形式、兩者如何組合與 exec 形式讓 PID 1 收到 SIGTERM，並用 .dockerignore 把 .env、.git 等檔案擋在建置內容與 Image 之外。', 55),
  dockerFromBlueprint('DKR06', '說明 RUN、COPY、ADD 與建立資料夾的 WORKDIR 各產生一層而 ENV、CMD 等只改設定，以 docker history（<missing> 列、--no-trunc、--human=false）與 RootFS.Layers 讀出每一層的大小並找出最大的一層，看懂快取鍵（前一步的鍵加上這一步的定義與複製檔案的 checksum）帶來的 CACHED、之後各步一起失效、ARG 與 ENV 改值的影響與 --no-cache，先複製依賴清單並安裝再 COPY 原始碼讓改程式時安裝維持 CACHED，在同一個 RUN 清掉 apt 清單、以 pip --no-cache-dir 與合適的基底縮小 Image（後面的層刪檔不會變小），並用 .dockerignore 排除秘密、.git 與會自己變動的檔案。', 55),
  dockerFromBlueprint('DKR07', '說明容器的可寫層為什麼不能放資料（docker rm 就消失、綁在單一容器、copy-on-write 較慢），以 docker volume create、ls、inspect（Mountpoint）管理具名 Volume，證明它撐得過 docker rm、能在容器之間共用並在空的時候 copy-up Image 的檔案，用 bind mount 讓主機與容器雙向即時看到同一份檔案（開發用、:ro 唯讀、不做 copy-up、-v 會以 root 建立不存在的來源而 --mount 報錯、沒有 ./ 的名稱是 Volume），以 tmpfs 放暫存與秘密，分辨 -v 與 --mount，看懂 Image 的 VOLUME 產生的匿名 Volume、docker rm -v 與 docker volume prune（預設只刪匿名，-a 全部），用用完即丟的容器與 tar（-C 讓路徑相對）備份並還原 Volume，並以 chown 給容器的 UID 或 -u 修正非 root USER 寫不進 root 擁有的 bind mount 的權限錯誤（不用 chmod 777），讓資料庫升級重建後資料不遺失。', 55),
  dockerFromBlueprint('DKR08', '說明預設 bridge 網路（172.17 的位址、只能用位址互連、沒有名稱解析）與自訂網路的差異，讓容器接上自訂網路以 Docker 內建 DNS（127.0.0.11）用容器名稱與別名互連，分清楚容器之間使用的容器埠（http://api:3000）與 -p 只為主機與外界公開的主機埠、容器裡的 localhost 是自己，以 docker network connect／disconnect 把反向代理、api 與資料庫分成前端與後端網路使資料庫只對 api 開放，比較 --network host（-p 無效、埠衝突、沒有隔離）與 none 的取捨，並從 docker network inspect 與 docker inspect 讀出容器所在的網路與位址。', 55),
  dockerFromBlueprint('DKR09', '以 compose.yaml 描述由 Dockerfile 建置的 app、postgres 資料庫與 Docker Hub 上的 redis（services、image 與 build、ports、environment、${VAR} 與 .env、:- 預設值與 :? 必填變數、在最外層宣告的具名 Volume），用 docker compose config 在啟動前驗證並看出代換後的設定與打錯的鍵，看懂專案名稱決定的 shop-db-1、shop_default 與 shop_pgdata 以及以服務名稱互連（容器裡的 localhost 是自己），說明簡短的 depends_on 只等容器啟動、healthcheck（pg_isready）加上 condition: service_healthy 才等資料庫準備好，以 docker compose up -d 一個指令拉取、建置、建立網路與 Volume 並依序啟動整個應用，並用 ps、logs、exec、stop／start／restart、up -d --build 與 down 做日常操作，避開 down -v 刪掉資料庫 Volume 的陷阱。', 55),
  dockerFromBlueprint('DKR10', '說明單一階段的 Go Image 把編譯器、原始碼與模組快取一起帶上線，用 FROM … AS 命名建置階段與執行階段、以 COPY --from 只複製執行檔（也可以從階段編號或另一個 Image 複製，打錯階段名稱會被當成 Image 去拉取），比較多階段建置前後的 Image 大小（844MB 與 11.1MB）與 docker history，認識 alpine、distroless（沒有 Shell，docker exec sh 失敗）與 scratch 等精簡基底及靜態連結的需要，以 --target 建置除錯用的建置階段與 CI 的測試階段（BuildKit 略過目標用不到的階段），並用 ARG 與 --build-arg 選擇基底版本與寫入版本標籤（FROM 之前的 ARG 要在階段裡重新宣告），讓先複製 go.mod 的建置快取在多階段裡照樣生效。', 50),
  dockerFromBlueprint('DKR11', '分清 Registry 位址、儲存庫與標籤組成的 Image 名稱，以 docker tag 為同一個 Image 加上版本與 commit 標籤，用 --password-stdin 從 Token 檔 docker login 私有 Registry（-p 的警告、config.json 只以 base64 保存憑證）並分辨 unauthorized 與 denied（沒有 Registry 位址推到 Docker Hub、只能拉取的帳號），讀懂 docker push 的 Pushed、Layer already exists、Mounted from 與 digest，說明標籤可移動而 digest 是 manifest 內容的雜湊，以 docker images --digests、名稱@sha256: 拉取與執行鎖定部署的確切版本，說明 latest 會移動、重新建置得到新的 digest 而舊 Image 成為 <none> 的風險與不可變標籤的保護，並訂出 SemVer 加 commit 標籤、記錄 digest、不部署 latest 的可追溯標籤規則。', 50),
  dockerFromBlueprint('DKR12', '以資安審查案件的方式檢查一個 Image 與它的執行方式：用 docker history --no-trunc、docker image inspect 與 docker inspect（User、Privileged、ReadonlyRootfs、CapAdd、CapDrop、SecurityOpt、Mounts）找出以 root 執行、完整的 node:22 基底、寫進 ENV 的金鑰、經由 ARG 留在 RUN 歷史裡的 Token 與後面的 RUN 才刪掉的 .env，說明機密一旦進入 Image 就要撤銷並改在執行時以唯讀掛載的檔案（或 BuildKit 與編排工具的 secret）提供，以 USER 讓容器以非 root 的 UID 執行，說明 --privileged 與掛載 docker.sock 等於交出主機的 root，以 --cap-drop ALL、no-new-privileges、--read-only 加 --tmpfs 縮小容器能做的事，並以最小基底與持續的弱點掃描減少要修補的套件。', 50),
  dockerFromBlueprint('DKR13', '以 docker ps -a、docker logs（--tail、--since、-t）與 docker inspect（State、ExitCode、Error、OOMKilled、RestartCount、Config.Env、HostConfig 與 --format 的 Go template）組成狀態 → 日誌 → 設定 → 修正 → 驗證的除錯步驟，讀懂結束碼 0、1、125、126、127 與 128＋N（137 是 SIGKILL、143 是 SIGTERM），從日誌找出缺少的環境變數與寫錯的主程式路徑並以 rm 加 run 修正，辨認 Restarting (1) 的重啟迴圈、退避時間與 on-failure:N 放棄後的 Exited，用 OOMKilled 與 docker events --since／--until 分辨記憶體不足、docker kill 與 docker stop 逾時造成的 137，並以 docker stats --no-stream、docker top 觀察用量後用 docker update -m 提高上限修好 OOM 的重啟迴圈。', 55),
  dockerFromBlueprint('DKR14', '以 Dockerfile 的 HEALTHCHECK 與 --health-* 為訂單 API 加上健康檢查並讀懂 (health: starting)、(healthy)、(unhealthy) 與 .State.Health（單獨的 Docker 不會重新啟動不健康的容器），用 docker stats --no-stream 量出穩定的用量後以 -m 與 --cpus 設定上限並以 docker update 調整（記憶體越過上限被 OOM 結束為 137 與 OOMKilled，CPU 超過只會被節流），比較 no、on-failure[:N]、always 與 unless-stopped 的重新啟動策略、Restarting (1) 與加倍的退避（always 在 daemon 重新啟動後連手動停止的容器也叫回來），並以 exec 形式讓 node 成為 PID 1 收到 SIGTERM、在 docker stop 的寬限期內做完手上的請求以 0 結束（Shell 形式的 sh 不轉送訊號而 10 秒後被 SIGKILL 為 137，--init 與 STOPSIGNAL 的作用），再對照十二要素應用的設定放環境變數、無狀態行程、可拋棄性與日誌寫到標準輸出。', 55),
  dockerFromBlueprint('DKR15', '把三層式的拾光書屋從筆電上手打的 docker run 帶到可以上線：以兩個階段建置 distroless、nonroot、exec 形式的 API Image 並試跑優雅關閉，修好 Compose 開發環境的具名 Volume、pg_isready 健康檢查與 service_healthy，從 docker history 找出經由 ARG 與 ENV 包進舊 Image 的付款金鑰、撤銷後刪除舊 Image 並改以唯讀掛載的檔案提供，以 SemVer 與 commit 標籤從 --password-stdin 登入推送到私有 Registry、不推送 latest，以 deploy 帳號拉取並以 digest、--read-only 加 tmpfs、--cap-drop ALL、no-new-privileges、記憶體與 CPU 上限、unless-stopped 與只綁 127.0.0.1 上線，最後照上線檢查清單以 ps、logs、inspect、events、stats 與 curl 驗收第二台主機，找出手動部署造成的 OOM 重啟迴圈並以審查過的部署指令稿從根本修好。', 90),
];

/** CICD-1 (2026-11-23): the devops-cicd island's first lesson, on the devops-explorer capability (CICD0_DEVOPS_CAPABILITY.md); CICD-2 adds CICD02 on the terminal with engine stages E25 git and E26 forge, CICD-3 CICD03–CICD05 on E27 workflows and E28 actions, CICD-4 CICD06–CICD08 on E29 artifacts, CICD-5 CICD09 on E30 environments and E31 deploy hosts, CICD10 on the devops-explorer's rollouts (D2) and CICD11 on its dashboards (D3); CICD-6 CICD12 (D4 logs and the terminal), CICD13 (E30–E31 and D2) and CICD14 (E31 and D3); CICD-7 the capstone CICD15. */
// CLD-1 (2026-12-09): the cloud infrastructure island's first lessons, from the blueprint (cloudFromBlueprint, CLD_SHAPES).
const cloudInfrastructure: Outline[] = [
  { ...cloudFromBlueprint('CLD01', '以虛構的「燈塔書房」把網路書店搬上雲為情境：分辨 IaaS、PaaS 與 SaaS（和自建機房比較），以共同責任模型的矩陣標出每一層由誰負責，比較公有、私有與混合雲，並以按用量計費與固定成本的試算表找出在哪種流量下雲端比較划算（價格都是教學用的虛構數字）。', 45), version: '1.0.1' },
  cloudFromBlueprint('CLD02', '為「燈塔書房」選擇雲端區域：依延遲、資料落地的法規與可用的服務比較候選區域，以決策表選出區域，理解可用區與一個可用區故障時的影響，並以帳號（專案）× 環境的矩陣規劃開發、測試與正式環境的隔離與權限邊界。', 45),
  cloudFromBlueprint('CLD03', '在虛構的「白鷺雲」開發帳號以命令列工具 egret 建立「燈塔書房」的雲端虛擬機：依工作負載與帳單從機型表選擇機型與映像，匯入 SSH 公鑰成金鑰對並核對主機金鑰指紋後登入，以第一次開機時執行一次的初始化腳本（user data）用 apt 安裝 nginx 並寫好首頁、從主控台找出失敗的腳本，再比較停止與終止對資料、公有 IP（固定 IP）與費用的影響，整理停止後仍在計費的磁碟與閒置的固定 IP（價格都是教學用的虛構數字）。', 50),
  cloudFromBlueprint('CLD04', '以「燈塔書房」在白鷺雲正式帳號裡的網路為情境：為 VPC 選一段不和其他網路重疊的 CIDR，切出分散在兩個可用區的公有與私有子網路，追蹤封包經過網際網路閘道、路由表與 NAT 閘道的路徑，理解私有子網路為什麼只能主動對外、不能被連入，再用安全群組（預設拒絕連入、依來源放行、已建立連線的回應自動通過）限制各層服務之間的連線。', 50),
  { ...cloudFromBlueprint('CLD05', '以「燈塔書房」在白鷺雲的正式帳號為情境：分清使用者、群組與角色，讀懂一份 JSON 政策允許了什麼，以決策表走過明確拒絕、允許與預設拒絕的評估順序與 MFA 條件，用角色 × 動作的矩陣依最小權限縮小過寬的權限，並以規則盤點存取金鑰清單，找出該輪替、該停用或該改用角色與暫時憑證的長期金鑰。', 50), version: '1.0.1' },
  cloudFromBlueprint('CLD06', '以「燈塔書房」在白鷺雲物件儲存「鷺倉」的儲存桶為情境：比較物件儲存與虛擬機上的檔案系統各適合放什麼，依存放量、讀取量與取回費選擇儲存類別，以生命週期規則把舊備份移到低頻存取與封存、保存期滿後刪除並試算規則前後的帳單，用版本控制救回誤刪與誤蓋的物件，以決策表判斷封鎖公開存取、儲存桶政策與物件 ACL 合起來是否讓物件公開，並以預簽章網址的到期時間把私有檔案暫時分享給外部的人（價格都是教學用的虛構數字）。', 50),
  cloudFromBlueprint('CLD07', '以「燈塔書房」把訂單與會員資料庫搬到白鷺雲的託管資料庫為情境：比較託管與在虛擬機上自建資料庫的責任分工，以自動備份、保留期與每 5 分鐘上傳的交易日誌算出故障時能還原到哪一刻、遺失多少資料，用讀取複本分擔報表與搜尋並處理複寫延遲造成的舊資料，比較多可用區的同步備用與提升非同步複本時遺失的寫入，安排維護時段，再以私有的連線端點與安全群組讓資料庫只接受私有子網路裡應用主機的連線（服務的設定與時間都是本課虛構的教學模型）。', 50),
  cloudFromBlueprint('CLD08', '以燈塔書房和兩家夥伴（一家在 AWS、一家在 Google Cloud）的合作為情境：先把白鷺雲學過的服務類別對應到 AWS 與 Google Cloud 的運算、儲存、資料庫、網路與受管容器服務，指出名字相近而範圍不同的地方（VPC、子網路、帳號與專案），再以決策表依需求選出服務類型，最後依介面是否專有、有沒有必須搬走的資料估計八個元件的鎖定風險（只寫類別與名稱，2026-12-15 對照官方文件，不含價格、版本與規格）。', 45),
  cloudFromBlueprint('CLD09', '在虛構的「白鷺雲」開發帳號，把「燈塔書房」手動建立的網站主機改成以設定檔管理：比較兩台手動建立的主機差在哪裡，對照命令式的腳本與宣告式的 Terraform 設定檔執行第二次的結果（冪等），用 plan 與 -detailed-exitcode 找出有人私下改過的組態漂移並決定改實際或改設定，以 .gitignore 讓明文的 state 不進 Git、用 git diff 與計畫審查修改，再全部刪除重建一次，找出只存在主機上的手動步驟。', 50),
  cloudFromBlueprint('CLD10', '從空的帳號開始，用 Terraform 描述「燈塔書房」的金鑰對、虛擬機與固定 IP：寫 provider 與版本條件、以參照連接資源並由相依關係決定順序，讀懂計畫的新增、原地修改、重建與刪除，找出造成重建的參數，存下並套用看過的計畫，把寫死的值改成變數，用 .tfvars 區分測試與正式環境，以 output 把固定 IP 交給腳本，再只刪除其中一台不再使用的主機。', 55),
  cloudFromBlueprint('CLD11', '「燈塔書房」的基礎設施開始由好幾個人與 CI 一起維護：看懂 state 記了什麼、弄丟之後怎麼用 import 接回來，把含有密碼明文的 state 從筆電搬到團隊的伺服器，並確認筆電與 Git 都沒有留下；遇到別人的鎖時，先查出是誰、工作是否還在執行，再決定等待或解開；把測試與正式環境重複的設定抽成模組、各用自己的 state，最後用 state mv 整理設定，主機一台都不重建。', 75),
  cloudFromBlueprint('CLD12', '檢查「燈塔書房」在白鷺雲的正式帳號：分清楚哪些設定是服務需要的、哪些是錯誤設定，以決策表依暴露程度與影響排出處理的先後，弄懂傳輸中與靜態加密各擋住什麼、擋不住什麼，用六條安全基準檢查十二個資源並和核准清單比對，再從一天的稽核日誌查出是誰在什麼時候公開了一份訂單匯出檔、被讀取了幾次，最後排出止住外洩、保存證據、通知與修正的順序。', 60),
  cloudFromBlueprint('CLD13', '看懂「燈塔書房」在白鷺雲的帳單並把花費管起來：依時間、容量與流量估算一個架構的每月費用，依工作能不能中斷、確不確定選擇隨需、預留或 Spot，從每個時段需要的台數算出該預留幾台，以標籤規則找出分不到團隊的費用，用累計花費比較實際與預測兩種預算告警，再從三十天的監控數字分辨閒置、過大與其實不能關的資源（價格都是教學用的虛構數字）。', 60),
  cloudFromBlueprint('CLD14', '替「燈塔書房」寫一份驗證得了的備份與災難復原計畫：由業務替每個系統訂下 RPO 與 RTO，看清楚主機、可用區、區域、誤刪與帳號入侵各會帶走哪些副本，算出從故障到恢復服務的每一步要多久，弄懂跨區域的副本在到達之前都不算數，再從六種方案裡選出達到目標又最便宜的一個，並以還原演練量出實際的數字。', 55),
  cloudFromBlueprint('CLD15', '替「燈塔書房」的二手書寄售平台設計一套雲端架構，從八條需求開始：選區域、登記不重複的位址，用 Terraform 模組建立跨兩個可用區的三層網路，以安全群組只開三種需要的連線，修好撐不過可用區故障的草稿，用同一個模組分出測試與正式環境並各用自己的 state，在套用之前審查同事的改動與費用；最後重建一個被刪光的帳號，判斷哪些東西建不回來，再訂出 RPO 與 RTO、選出復原方案並說明每月的費用。', 90),
];
const devopsCicd: Outline[] = [
  cicdFromBlueprint('CICD01', '從開發與維運的隔閡說明 DevOps 要解決的問題與共同責任、自動化的做法，用同一週八個變更的一次上線與分開上線比較小批量與快速回饋如何縮短前置時間、縮小故障範圍並加快復原，再以兩個團隊同一季的部署紀錄算出 deployment frequency、change lead time、change fail rate 與 failed deployment recovery time 四個 DORA 指標，並說明指標該怎麼讀、為什麼不能拿來排名。', 45),
  cicdFromBlueprint('CICD02', '在一個小型圖書館團隊的模擬 GitHub 上實際開分支、推送、開 Pull Request、等同事審查再合併，說明分支保護的規則並用 gh api 讀取與設定，比較 Trunk-based development 與 Git Flow 的取捨，再以 merge 與 rebase 的歷史形狀、主機上的三種合併方式與衝突的解決，在落後且衝突的分支、凌亂的 PR 與共用分支三個情境中選擇並執行合適的做法。', 55),
  cicdFromBlueprint('CICD03', '在一個渡輪時刻表團隊的模擬 GitHub 上，比較三週才整合一次的分支與每天小步整合的差別，跟著一次推送看 GitHub Actions 在全新的 runner 上自動執行 lint、建置與測試並回報成 Pull Request 的檢查，用 gh run list、watch 與 view --log-failed 讀出失敗的 step，說明快速回饋的做法與以要求的狀態檢查讓主分支保持綠燈，再在主分支紅燈時找出造成失敗的 commit、修好程式讓它重新變綠，讓紅燈的 Pull Request 修好後才合併，並替新的儲存庫要求 build 檢查。', 50),
  cicdFromBlueprint('CICD04', '在一個渡輪團隊的模擬 GitHub 上撰寫並推送 workflow 檔案，看真實的 run 由 workflow、job 到 step 展開，分辨以 uses 引用的 action 與以 run 執行的指令，認識 GitHub-hosted runner 與 runs-on 的 label，設定 push、Pull Request 的分支與路徑篩選、帶輸入的 workflow_dispatch 與以 UTC 計時的 schedule，用 needs、matrix、step 與 job 的輸出串起多個 job，讀懂無效 workflow 的錯誤，並以 workflow 與 job 層級的 permissions 讓 GITHUB_TOKEN 只有需要的最小權限。', 60),
  cicdFromBlueprint('CICD05', '在一個渡輪訂票團隊的模擬 GitHub Actions 上，依測試金字塔比較單元、整合與端對端測試的數量與速度，把 e2e 排在最前面的單一 job 改成以 needs 串起的三層 job，讓單元測試在 20 秒內失敗、後面的 job 略過，以 if: always() 印出 JUnit 風格的測試報告，用 matrix 把端對端測試分成 3 片平行執行縮短回饋時間並說明 fail-fast，再從 --log-failed 找出跨瀏覽器 Nightly 裡的不穩定測試，以 gh run rerun --failed 確認它是偶發的失敗，並說明記錄、隔離與修正原因為什麼比一直重新執行或刪掉測試重要。', 55),
  cicdFromBlueprint('CICD06', '在一間連鎖餐廳團隊的模擬 GitHub Actions 上，以 lockfile 與 npm ci 說明可重現建置並看 npm ci 拒絕與 package.json 不一致的 lockfile，用 upload-artifact、download-artifact 與 gh run download 讓後面的 job 與本機取得同一份產出物並處理 matrix 裡同名 artifact 的 409 衝突，以 hashFiles(\'package-lock.json\') 作為 actions/cache 的 key 讓第二次的 npm ci 從 32 秒降到 6 秒，在 workflow 裡建置 Docker Image、以 secret 經 --password-stdin 登入私有 Registry 並推送 sha-<commit> 標籤，再推送 v 開頭的 Git 標籤檢查版本號、把測過的 Image 重新標記成 SemVer 版本發布，而不部署 latest。', 60),
  cicdFromBlueprint('CICD07', '從寫死在程式裡、為了切換環境而反覆修改的設定出發，說明設定與程式碼分離與環境變數（export 與子行程、開發用的預設值、.env 不提交），在 GitHub Actions 以 workflow、job、step 三層的 env、Actions variable 與 GITHUB_ENV 提供設定，以 environment 的 variable 讓 staging 與 production 各用自己的值，最後在使用設定之前驗證必要的值，缺少時以清楚的訊息讓管線立刻失敗。', 50),
  cicdFromBlueprint('CICD08', '以一次 Registry Token 外洩的事故檢討，分辨機密與一般設定，從 Git 歷史找出 Token 進入儲存庫的 commit，看懂 secret 的存放、遮蔽與它的極限，修正 PR 標題造成的 script injection，再以範圍更小的新 Token 完成輪替、把 GITHUB_TOKEN 收斂到最小權限，並整理外洩時撤銷、移除與檢查日誌的處理順序。', 55),
  cicdFromBlueprint('CICD09', '用一個虛構圖書館的借書服務與兩台 Docker 主機區分持續交付與持續部署，設計從 staging 晉升到 production 的管線：build 只建置一次並輸出 digest，staging 以同一個 digest 部署並做冒煙測試，production 以 needs 接在後面、經環境的必要審核者、禁止自我審核與部署分支規則把關後才拿到部署金鑰，再以 concurrency 避免兩個部署重疊；用 curl 的冒煙測試擋下一個容器一啟動就結束的發布，最後從部署紀錄查出 production 上跑的是哪個 commit。', 60),
  cicdFromBlueprint('CICD10', '在一個虛構的渡輪訂票服務上逐分鐘模擬 v1 換成 v2：比較重建的停機、滾動更新的 maxSurge 與 maxUnavailable 對容量與丟棄請求的影響、藍綠部署的兩倍資源與立即回滾、金絲雀發布的流量比例、觀察時間與錯誤率閘門如何在少數使用者受影響時中止並切回舊版本，說明流量切換是各種策略的共同點，再以擴充、部署、收縮的順序維持資料庫相容性，並用功能旗標把部署與發布分開。', 55),
  cicdFromBlueprint('CICD11', '以外送訂單服務的值班團隊為例，說明指標是有單位、經過聚合的時間序列（計數、比例與 p95 百分位數），用三小時的儀表板讀延遲、流量、錯誤與飽和度四大黃金訊號並說明每個面板回答的問題，再以靜態告警門檻、持續時間（等待中）、視窗平均與嚴重度設定告警規則，算出偵測延遲、通知、誤報與漏掉的事故，說明對使用者症狀告警、附處理手冊的有行動意義告警與告警疲勞的危險，最後寫出一條在 2 分鐘內偵測每個事故且沒有誤報的規則。', 50),
  cicdFromBlueprint('CICD12', '以一家虛構茶葉店的結帳事故為例，把閘道、訂單與付款三個服務的日誌改成 JSON Lines 結構化日誌並由收集器集中，用服務、等級、欄位條件與時間篩選、分組計數，在一千多筆中找出 status 5xx 與最慢的請求，以閘道產生並一路傳遞的關聯 ID 串起跨服務的請求、找出第一個出錯的服務並分辨紀錄時間差與 duration_ms，再以 ssh 登入日誌主機，用 grep、cut、sort、uniq 與 wc 查同樣的 JSON 行，讓退款指令稿帶上關聯 ID，最後以欄位與樣式規則遮蔽外洩的電子郵件、卡號與權杖並避免過度遮蔽，依每天筆數、平均大小與天數估算熱儲存與封存的保留容量。', 50),
  cicdFromBlueprint('CICD13', '以一個虛構運動中心的球場預約服務重現一次壞掉的發布：2.4.0 的冒煙測試只看 /healthz 而讓空場地列表的 500 上了 production，依影響、相容性與修正的把握判斷先回滾再向前修復，從部署紀錄與 run 的日誌找出上一個 digest，以檢查輸入、經同一個環境審核、冒煙測試涵蓋關鍵路徑的 rollback workflow 把它部署回去，並看懂部署紀錄的 sha 不等於線上的程式；在部署模擬器比較關掉功能旗標與回滾的錯誤數、回滾時刪除欄位與破壞性改名的後果，以擴充優先的遷移讓回滾可行，再以撤銷程式、保留遷移的 commit 向前修復，最後整理以 digest 晉升、遷移先擴充、旗標預設關閉、冒煙與告警、演練過的回滾計畫與核准分工的發布檢查清單。', 60),
  cicdFromBlueprint('CICD14', '以虛構社區單車共享一次設定變更造成的發布事故為案例，依受影響的使用者比例與影響時間的矩陣判定嚴重等級並及早宣告事故，說明事故指揮、溝通與操作的分工與單一頻道，先止血再找原因（回滾到上一個正常版本的 digest，而不是重新啟動或在壓力下往前修），寫出影響、處理與下次更新時間的狀態更新，從儀表板的事故時間線算出偵測、確認、止血與恢復時間，並在事故演練中以 ssh 查證主機上的容器、日誌與部署紀錄、經由 Deploy 回滾、更新狀態頁，最後寫一份聚焦系統與條件、每個行動項目都有負責人與期限的不究責事後檢討。', 55),
  cicdFromBlueprint('CICD15', '為虛構咖啡店的點餐服務建立從 commit 到上線的完整流程：以分支保護要求 PR、核准與 lint、test 兩個必要檢查並讓 CI 在 PR 上執行，經由 PR 修好失敗的測試；main 的每個 commit 只建置一次 Image，以 env 與 --password-stdin 推送 sha-<commit> 並快取 npm 的下載；依環境設定 variable 與 secret、刪除人人讀得到的儲存庫層級金鑰、以審核者與受保護分支保護 production；修好部署管線的權限、digest 與 environment，以同一個 digest 從 staging 晉升到 production；在部署模擬器選一個閘門在足夠樣本上擋下壞版本的金絲雀計畫，在儀表板寫一條及時又沒有誤報的症狀告警；最後在演練中從部署紀錄找到上一個 digest、經由 rollback.yml 回滾並算出偵測、確認、止血與恢復時間。', 90),
];

/** KUB-1 (2026-11-24): the kubernetes-reliability island's first lessons, on the terminal with a simulated cluster (engine stages E32 cluster, E33 probes, E34 workloads; KUB0_KUBERNETES_CAPABILITY.md, KUBERNETES_RELIABILITY_ISLAND.md); KUB02 pairs the terminal with network-protocol scenes.; KUB-2 adds KUB05–KUB07 on E35 kube-net, E36 kube-config and E37 ingress, KUB07 beside a network-protocol scene too; KUB-3 adds KUB08–KUB10 on E38 kube-storage, E39 helm and E40 autoscaling; KUB-4 adds KUB11 (rolling updates and rollbacks on the terminal) and KUB12–KUB14, the island's first devops-explorer lessons (monitoring-dashboard: KUB12 with the terminal, KUB13 on D5 traces, KUB14 on D6 SLOs); KUB-5 the capstone KUB15. */
const kubernetesReliability: Outline[] = [
  kubeFromBlueprint('KUB01', '從單機 Compose 的極限（一台主機就是一個故障域、restart: always 只在同一台重新啟動、手動放置、--scale 與寫死的主機埠、只在一台主機有效的服務名稱）說明容器編排要解決的問題，比較命令式指令與宣告式的期望狀態（kubectl apply 的 unchanged 與 configured）並和 DKR09 的 Compose 對照，說明控制器的調和迴圈與排程，在模擬叢集上刪掉 Deployment 的 Pod 看 ReplicaSet 以新名稱、新節點與新 IP 補回而 bare pod 不會回來，以 drain --ignore-daemonsets 排空節點並看 uncordon 不會重新平衡，觀察節點失聯 50 秒後 NotReady、300 秒後驅逐並在其他節點重建，說明 Pod 會換所以需要服務發現，並以團隊、流量、服務數量與維運能力判斷何時不需要編排、改用一台 VM 加 Compose 或託管平台。', 30),
  kubeFromBlueprint('KUB02', '分辨控制平面（kube-apiserver、etcd、kube-scheduler、kube-controller-manager）與工作節點（kubelet、kube-proxy、containerd）的職責，從 kubeconfig、節點與 kube-system 的 static pod 讀出一個 kubeadm 叢集的組成，把一次 kubectl apply 從 API server 的檢查與 etcd 的寫入、scheduler 的 binding、kubelet 的 watch 到 CRI 啟動容器逐步追蹤，以 kubectl wait 等到 Pod 就緒，並說明 watch 與調和迴圈、etcd 為什麼是唯一的真實來源、quorum 的容錯與備份。', 30),
  kubeFromBlueprint('KUB03', '以 YAML manifest 描述 Pod（apiVersion、kind、metadata、spec、containers、ports 與 resources），理解同一個 Pod 的容器共用 IP 與 localhost、一起排程到同一個節點，用 init container 與 sidecar 組成多容器 Pod 並以 logs -c、exec -c 檢查各個容器，從 phase、STATUS、restartPolicy 與退避讀懂 Completed 與 CrashLoopBackOff，以存活、就緒與啟動探針判斷容器是否該重啟或接工作，修好探針寫錯與初始化失敗的 Pod，並說明不可變的 spec 與 SIGTERM、寬限期的優雅終止。', 35),
  kubeFromBlueprint('KUB04', '以 Deployment 維持指定數量的 Pod，沿著 ownerReferences 與 pod-template-hash 看懂 Deployment、ReplicaSet 與 Pod 三層物件，用等號、集合與存在的 Label 選擇器篩選資源並以 kubectl label --overwrite 修改標籤，理解選擇器必須符合範本而且不可修改，以 kubectl scale 或修改 manifest 再 apply 調整副本數並避開命令式改動造成的漂移，知道縮減時先刪哪些 Pod，並觀察刪除 Pod、把 Pod 移出選擇器之後 ReplicaSet 如何自動補上。', 40),
  kubeFromBlueprint('KUB05', '以 Service 給一直更換的 Pod 一個穩定的名稱與 ClusterIP，比較 ClusterIP、NodePort、LoadBalancer（有沒有位址池的提供者）與 headless，分清 port、targetPort（含具名的埠）與 nodePort，看懂只收就緒 Pod 的 Endpoints 與 EndpointSlice 並排查選擇器打錯字造成的零端點，用叢集 DNS 的短名、跨命名空間名稱與 ndots:5 的搜尋清單從 Pod 連線，以 kubectl expose 建立 Service，並用 port-forward 除錯。', 40),
  kubeFromBlueprint('KUB06', '從 The Twelve-Factor App 的設定原則與「一個 Image 跑在每個環境」說明設定與機密為什麼要離開 Image 並和 CICD08 的 secret 對照，以 --from-literal、--from-file、--from-env-file 與 YAML 建立 ConfigMap，用 env 的 valueFrom、加上前綴的 envFrom、defaultMode 的 configMap Volume 與 subPath 把設定交給 Pod，看懂缺少來源時的 FailedMount 與 CreateContainerConfigError，分辨改了設定之後掛載的檔案約一分鐘後更新、環境變數與 subPath 永遠不變而要 kubectl rollout restart，認識 Secret 的類型、以 jsonpath 加 base64 -d 還原值、echo 與 echo -n 的差別和 stringData 留在 last-applied 註解的陷阱，說明 Secret 預設只是編碼而不是加密、誰能讀到它、etcd 靜態加密與外部機密管理，並以 docker-registry Secret 與 imagePullSecrets 修好私有 Registry 的拉取、以 immutable 防止設定被改動。', 40),
  kubeFromBlueprint('KUB07', '讓多個 Service 共用一個對外入口：分清 Ingress 與 Ingress Controller（IngressClass、ingressClassName、沒有人服務的 Ingress），以 Exact、Prefix 與最長比對依網域與路徑分流，用 kubernetes.io/tls 的 Secret 在入口終止 TLS 並看懂 SNI、Fake Certificate 與 308 轉址，追蹤一個 HTTPS 請求從 DNS、LoadBalancer 位址到 Pod 的路徑，再以 Gateway API 的 GatewayClass、Gateway 與 HTTPRoute 分開平台與應用的責任，並用加權的 backendRefs 做金絲雀分流。', 45),
  kubeFromBlueprint('KUB08', '從容器的可寫層與 emptyDir 隨 Pod 消失說明資料為什麼要離開 Pod 並和 DKR07 的 Volume 對照，分辨 PersistentVolume、PersistentVolumeClaim 與 StorageClass 的角色，以靜態與動態佈建、預設 class、Immediate 與 WaitForFirstConsumer 讀懂 PVC 的綁定，從事件診斷卡在 Pending 的 PVC 並以刪除重建修好不可修改的 spec，認識 RWO、RWX、RWOP 存取模式與網路磁碟的 Multi-Attach 陷阱、本機磁碟的 node affinity，以及 Delete 會刪掉資料而 Retain 留下 Released 的 PV，比較 StatefulSet 與 Deployment 的固定名稱、依序啟動、volumeClaimTemplates 的每個 Pod 一個 PVC 與 headless Service 的 DNS 並看縮減後 PVC 仍保留，以 kubectl exec 串流 tar 與 kubectl cp 把資料備份到叢集外、用 -i 還原到新的 PVC 並說明 PV 不是備份，最後以維運技能、備份與時間點還原、升級與故障轉移判斷資料庫該放在叢集內還是使用託管服務。', 45),
  kubeFromBlueprint('KUB09', '用 Helm 把一個應用的所有 manifest 寫成帶參數的 chart：看懂 Chart.yaml、values 與樣板，以 helm template 與 lint 檢查，為每個環境準備 values 檔，install、upgrade、看 history，並用 helm rollback 與 --atomic 回到上一個好的版本。', 40),
  kubeFromBlueprint('KUB10', '以 requests 決定排程、limits 決定執行時的節流與 OOMKilled 說明資源請求與上限和三種 QoS class，從 FailedScheduling 的 Insufficient cpu 看懂 requests 加總滿了的節點，以 metrics-server 與 kubectl top 讀出節點與 Pod 的實際用量，用 HPA 的公式 ⌈目前副本數 × 目前值 ÷ 目標值⌉、0.1 的容忍度、min 與 max、每 15 秒的同步與擴張速度限制預測 kubectl autoscale 建立的 HPA 會停在幾個副本，以 describe hpa 的 Conditions 與事件診斷缺少 CPU requests 的 <unknown>，比較 Resource、ContainerResource、Pods、Object 與 External 指標來源並說明自訂與外部指標要經由轉接器，以 300 秒的縮減穩定視窗與 behavior 的 stabilizationWindowSeconds 消除擴展抖動並提醒交給 HPA 的 Deployment 不要再寫 replicas，最後從 HPA 擴出的 Pending Pod 說明 Cluster Autoscaler 與 Karpenter 這類節點擴展以及 VPA 的角色。', 40),
  kubeFromBlueprint('KUB11', '以 maxSurge 與 maxUnavailable 控制 Deployment 滾動更新的速度與可用性，逐步追蹤 4 個副本由新舊兩個 ReplicaSet 交接的過程，用檢查 /healthz 的就緒探針讓暖機中的 Pod 不進入 Endpoints、不推進更新，再以 minReadySeconds 觀察新版，讀懂 progressDeadlineSeconds 到期的 ProgressDeadlineExceeded 與 rollout status 的狀態碼，以 kubernetes.io/change-cause、rollout history、rollout undo 與 --to-revision 回到上一個好的版本並看懂 revision 的重新編號，用 pause／resume 合併多次修改、rollout restart 重新啟動，比較 Recreate 策略，說明回滾只恢復 Pod 範本而不會還原 ConfigMap 與資料庫遷移，並以兩個 Deployment、Service 選擇器與加權路由說明金絲雀與藍綠部署。', 40),
  kubeFromBlueprint('KUB12', '以 shop 團隊的叢集為例，節點看 USE、服務看 RED，再加上重啟次數、Pending 的 Pod 與 Warning 事件，分清 metrics-server（kubectl top、HPA）與 Prometheus（抓取 /metrics 的文字格式、計數器與直方圖、kube-state-metrics 與 node-exporter），以 RESTARTS、Last State 的 OOMKilled 與 Error 及 logs --previous 找出容器反覆重啟的原因，用 kubectl events --types=Warning 讀懂 BackOff 與 FailedScheduling 並說明事件預設一小時就過期，比較 describe node 已分配的 requests 與 kubectl top 的實際用量、調降過度預留的 requests 讓 Pending 的 Pod 排程並判斷何時才需要加節點，最後在六小時的叢集儀表板上評估並調整節點 CPU 與重啟次數的告警規則。', 40),
  kubeFromBlueprint('KUB13', '以商店團隊在 Kubernetes 上的結帳服務為例，分辨回答已知問題的監控與能回答新問題的可觀測性，說明指標、日誌與分散式追蹤三大支柱各自回答什麼，從儀表板上 p95 延遲的尖峰經由範例追蹤打開瀑布圖，以自身時間與關鍵路徑找出 N+1 查詢與缺索引的慢查詢等瓶頸，沿著日誌的 trace_id 把客訴的失敗訂單追到逾時的卡片服務，認識 OpenTelemetry 的 API、SDK、Collector、OTLP 與 traceparent 上下文傳遞，比較頭部與尾端取樣並設計保留全部錯誤與慢追蹤又不超過每天 span 上限的取樣，最後算出 user_id 這種高基數標籤讓指標序列數暴增的倍數並改用種類少的標籤。', 40),
  kubeFromBlueprint('KUB14', '以一個虛構的市立圖書館線上借閱服務為例，從使用者的角度以好事件 ÷ 全部事件定義可用度與延遲門檻的 SLI（而不是 CPU），訂出 30 天 99.9% 的 SLO 並算出錯誤預算（14,400 個壞請求、約等於 43.2 分鐘的完全停擺），用兩次事故各用掉的預算與事先談好的錯誤預算政策決定繼續發布或先穩定，並和金絲雀閘門與 rollout undo 的發布安全連結，再以消耗率與還能撐幾小時說明為什麼錯誤率門檻不是太吵就是太晚，設計 1 小時／5 分鐘 14.4 倍等多視窗、多消耗率的依 SLO 告警，最後分清楚附補償的 SLA 與較嚴格的內部 SLO，並說明每多一個 9 的代價。', 40),
  kubeFromBlueprint('KUB15', '以 shop 團隊的 catalog 綜合整座島的 SRE 實務：用 Helm chart 與 production 的 values 部署帶有 requests、記憶體上限、就緒探針與 Ingress 的服務並從入口驗收，開啟 HPA（3–10 個副本、CPU 60%）並以 maxSurge 1、maxUnavailable 0 讓更新期間容量不減少，以 --atomic 發布一個永遠不就緒的版本、讓使用者毫無感覺地自動退回，算出 30 天的錯誤預算與一次事故用掉的比例並依錯誤預算政策決定發布的節奏，把值班的呼叫改成依 SLO 的多視窗消耗率告警，再以穩態、假設、影響範圍與停止條件安排節點斷電的混沌演練，從儀表板與追蹤看出使用者遭遇的逾時，寫出不究責的事後檢討與可驗證的行動項目，最後把手動刪除 Pod 的 toil 換成 30 秒的容忍時間並再演練一次。', 90),
];

/** RWD-1 (2026-11-23): the responsive design island's first lessons, on the web-code capability with the resize step and preview widths (WEB0_WEB_CODE_CAPABILITY.md, RESPONSIVE_DESIGN_ISLAND.md); RWD-2 adds RWD05–RWD08, RWD-3 RWD09–RWD12 (the capstone): the island is complete. */
const responsiveDesign: Outline[] = [
  responsiveFromBlueprint('RWD01', '從寫死 960px 的頁面在窄視窗得橫向捲動出發，說明響應式設計如何以同一份 HTML 依寬度調整版面，用 max-width 加 margin: 0 auto、圖片的 max-width: 100% 與一條 min-width 媒體查詢寫出行動優先的頁面，並以內容優先決定原始碼順序與斷點、以漸進增強確保頁面始終可用。', 45),
  responsiveFromBlueprint('RWD02', '在 head 加上 viewport 設定讓手機照裝置寬度排版且不限制縮放，分辨 px 與相對單位：百分比以包含區塊的寬度為準、em 跟著元素字級而 rem 跟著根字級、vw 與 dvh 跟著視窗，並找出 100vw 加內距、固定寬度與長字串造成的橫向捲動加以修正。', 50),
  responsiveFromBlueprint('RWD03', '用 display: flex 建立 flex 容器，以 flex-direction 決定主軸與交錯軸，用 justify-content 分配主軸的剩餘空間、以 align-items 與 align-self 在交錯軸對齊，搭配 gap 與 auto 外距做出水平導覽列與正中央的內容，並在動手前算出項目的位置。', 55),
  responsiveFromBlueprint('RWD04', '以 flex-basis 為起始大小，計算 flex-grow 如何分配剩餘空間、flex-shrink 如何依比例縮小，分辨 flex: 1、auto、none 等簡寫，用 min-width: 0 修好被長內容撐破的項目，並以 flex-wrap 與 gap 做出不靠媒體查詢也會自動換行、填滿每一行的卡片列。', 55),
  responsiveFromBlueprint('RWD05', '用 display: grid 建立 grid 容器，以 grid-template-columns 定義軌道，用 fr 單位、repeat() 與 gap 分配空間並算出欄寬，看懂自動放置與隱含的列，再用 grid-column、grid-row 的格線編號與 span 放置項目，排出頁首、側欄、內容區與頁尾的版面。', 55),
  responsiveFromBlueprint('RWD06', '用 grid-template-areas 把版面畫成命名區域、在斷點只換模板，以 minmax() 訂軌道下限並避開 1fr 被內容撐開，用 repeat(auto-fit, minmax()) 做出不寫 Media Query 的圖片牆，分辨 auto-fill 與 auto-fit，以 dense 控制自動排列。', 55),
  responsiveFromBlueprint('RWD07', '拆解 @media 的媒體類型與媒體特徵，用 min-width、max-width 與範圍語法寫出不重疊的寬度條件，理解媒體查詢不加特異性、行動優先要由窄到寬排列，依內容導向斷點訂出最少而足夠的斷點，並用 prefers-color-scheme、prefers-reduced-motion 等偏好查詢回應系統設定。', 55),
  responsiveFromBlueprint('RWD08', '用 container-type 把元素宣告成容器、以 @container 讓同一張卡片在側欄與主欄各自依容器寬度切換排法，釐清元素不能查詢自己、容器寬度不能靠內容撐開與查詢量的是內容區，再用容器名稱指名外層容器、以 cqi 等容器單位讓字級跟著容器縮放，並比較容器查詢與媒體查詢的分工。', 55),
  responsiveFromBlueprint('RWD09', '從階梯式字級與純 vw 的問題出發，用 min()、max() 與 clamp() 替會變的值加上最小與最大值，由兩個端點算出 rem 加 vw 的偏好值寫成流體字級，確認使用者調大預設字級或縮放頁面時文字仍會變大，並把同樣的寫法用在流動的內距與置中的內容欄。', 50),
  responsiveFromBlueprint('RWD10', '用 max-width 與 height: auto 讓圖片跟著容器縮放而不變形，以寬高屬性和 aspect-ratio 預留空間、用 object-fit 處理比例不合的盒子，再用 srcset 與 sizes 提供不同解析度的檔案、用 picture 元素依寬度更換構圖，並延遲載入畫面外的圖片與嵌入影片。', 55),
  responsiveFromBlueprint('RWD11', '依優先順序替窄螢幕的導覽選擇換行、橫向捲動或收合到選單按鈕，用 aria-expanded、hidden 與 Escape 做出鍵盤可用的導覽收合，並讓寬版的媒體查詢蓋過收合狀態；再依資料特性讓表格在有名稱、可聚焦的外框裡水平捲動、隱藏次要欄位，或用 data-label 把表格重排成卡片。', 60),
  responsiveFromBlueprint('RWD12', '分五關完成小島市集的首頁：以流動置中的欄與 rem 留白建立行動優先骨架，用 Flexbox 與選單按鈕做出會收合的導覽，以 Grid 命名區域在兩個斷點重畫版面，用 auto-fit 與容器查詢讓商品卡依容器換排法，以 clamp() 與流動圖片處理字級與圖片，並在 360、768、1280px 與斷點兩側測試。', 110),
];

/**
 * MOB-1 (2026-11-23): a mobile apps lesson written from its blueprint outline, on the web-code capability: pages at
 * phone sizes, pointer steps (a finger or a mouse pressed, moved, lifted, cancelled), touch targets measured with at
 * least and at most (WEB0_WEB_CODE_CAPABILITY.md stage W9, MOBILE_APPS_ISLAND.md).
 */
export function mobileFromBlueprint(lessonId: string, summary: string, minutes: number): Outline {
  return webOutline(lessonId, summary, minutes, 'mobile-apps', 'mobile apps');
}
const mobileApps: Outline[] = [
  mobileFromBlueprint('MOB01', '從短暫、常被打斷、單手握持的使用情境出發，把主要操作移到拇指搆得到的底部操作列、讓破壞性操作遠離它，在 360 × 640 的螢幕尺寸下依優先順序排成一欄、用 details 延後次要內容、不讓操作只在滑過時出現，顧及網路與電量：替載入失敗加上訊息與重試、讓輪詢在完成後停止，並用檢查表找出網站在手機上最大的三個問題。', 45),
  mobileFromBlueprint('MOB02', '比較分頁列、抽屜與底部面板三種行動導覽模式的用途、代價與可及範圍，用 nav 與 aria-current 做底部的分頁列，用 aria-expanded 按鈕、遮罩與 inert 做抽屜，用 dialog 的 showModal() 做強制回應的底部面板並和 show() 比較，再依目的地或動作、數量與頻率選擇模式。', 50),
  mobileFromBlueprint('MOB03', '依 WCAG 2.2 的 24 × 24 最低與 44 × 44 加強尺寸，用 min-height 與內距把觸控目標做大，用偽元素與負的 inset 擴大點擊區域而不改變外觀、不蓋住鄰居，再以 touch-action 與 overscroll-behavior 處理手勢衝突，並替每個手勢加上看得到的替代操作。', 50),
  mobileFromBlueprint('MOB04', '比較滑鼠事件、Touch Events 與 Pointer Events，用同一組指標事件與 pointerType 支援觸控與滑鼠，以拖曳旗標、setPointerCapture 與 touch-action 做出可拖曳的滑桿，在 pointercancel 時還原位置並補上方向鍵操作，再用被動監聽器避免捲動卡頓。', 55),
  mobileFromBlueprint('MOB05', '用 type 與 inputmode 叫出合適的虛擬鍵盤、分辨數量與由數字組成的資料，用 autocomplete 讓瀏覽器自動完成，靠預設值、選項與 localStorage 減少輸入量，再用 scroll-margin 與 scrollIntoView 處理虛擬鍵盤遮擋與欄位捲動。', 50),
  mobileFromBlueprint('MOB06', '用 viewport-fit=cover 讓頁面延伸到螢幕邊緣，以 env() 的安全區域配合自訂屬性與 max()，讓底部操作列避開瀏海與手勢列、內容不被它蓋住；用方向與高度的媒體查詢處理手機橫放時不足的高度與轉到兩側的安全區域，再用 dvh、svh 做出和看得到的視窗一樣高、不被工具列遮住的全螢幕版面。', 50),
  mobileFromBlueprint('MOB07', '比較原生 App、跨平台框架與 PWA 在發布、裝置功能、效能、離線、更新、成本與連結上的取捨，用一張從需求出發的規則表寫出 chooseRoute 來選擇路線並說明理由，學會查證 PWA 在各平台的限制，再以功能偵測替分享按鈕準備退路，並規劃分階段的路線。', 50),
  mobileFromBlueprint('MOB08', '說明把網站安裝到主畫面的意義與安裝條件，用 link rel="manifest" 連結 Web App Manifest，寫出名稱、start_url、display、顏色與 192、512、maskable 圖示，避開 JSON 的語法陷阱，並用 display-mode 媒體查詢調整安裝後的畫面。', 50),
  mobileFromBlueprint('MOB09', '註冊 Service Worker 並說明安裝、等待、啟用的生命週期與第一次造訪不受控制的原因，用 Cache API 預先快取外殼，依資源選擇快取優先、網路優先、背景更新或只走網路，準備離線時的替代回應，並以版本化的快取名稱與 skipWaiting 完成新版本的更新流程。', 60),
  mobileFromBlueprint('MOB10', '說明低階裝置與開發用電腦的差距，在開發者工具用 CPU 與網路節流重現並找出長任務，以讓路、延後、防彈跳、requestAnimationFrame 與先讀後寫減輕主執行緒的負擔，讓動畫只改 transform 與 opacity，並用 visibilitychange 讓輪詢在頁面隱藏時暫停、回來時恢復。', 55),
  mobileFromBlueprint('MOB11', '用手機內建的螢幕閱讀器照著測試腳本把頁面聽一遍並記錄問題，替圖示控制項補上名稱、把自製按鈕換回原生按鈕；讓卡片在文字放大與 320px 寬的視窗下不被裁切、不必左右捲動，拿掉禁止縮放與方向鎖定，再替拖曳排序加上上移、下移按鈕，並用狀態訊息說出結果。', 50),
  mobileFromBlueprint('MOB12', '分辨瀏覽器的裝置模式、模擬器與真機各自驗證得到的範圍，把「哪一種問題要去哪裡驗證」寫成規則表與 whereToVerify，用遠端除錯查看真機上頁面的主控台、樣式與請求，依自己網站的資料訂出每個維度的值都被涵蓋的裝置測試矩陣與冒煙測試，並寫出可以重現的錯誤回報。', 45),
  mobileFromBlueprint('MOB13', '分五關把小島外送做成可安裝、可離線的 PWA：底部分頁列與避開手勢列的操作列、44px 的觸控目標與少打字的結帳表單、通過檢查器的 Manifest、預先快取外殼並以網路優先回答菜單且會清理舊快取的 Service Worker、有名稱的圖示按鈕與狀態訊息和送達就停的輪詢，最後照驗收紀錄表在真機上逐項驗證並記錄。', 110),
];

/** A lesson's id is its place in its island's list; an outline built from the blueprint must sit where its id says. */
function idAt(islandId: (typeof ISLAND_IDS)[number], index: number, blueprintId?: string): LessonId {
  const id = `${ISLAND_PREFIX[islandId]}${String(index + 1).padStart(2, '0')}` as LessonId;
  if (blueprintId && blueprintId !== id) throw new Error(`${blueprintId} is listed in the place of ${id}`);
  return id;
}
/** F, D and A are taught in the program languages: every lesson there declares program-code. */
const program = (list: Omit<Outline, 'capabilities'>[]): Outline[] => list.map(o => ({ ...o, capabilities: ['program-code'] }));
const outlines: Record<(typeof ISLAND_IDS)[number], Outline[]> = {
  foundations: program(foundations), structures: program(structures), algorithms: program(algorithms), databases, 'programming-languages': programmingLanguages, networks, 'systems-analysis': systemsAnalysis, 'information-systems': informationSystems, 'ai-foundations': aiFoundations, 'machine-learning': machineLearning, 'deep-learning': deepLearning, 'large-language-models': largeLanguageModels, 'generative-ai': generativeAi, 'ai-agents': aiAgents, 'ai-engineering': aiEngineering, 'ui-design': uiDesign, 'ux-research': uxResearch, 'interaction-design': interactionDesign, 'design-systems': designSystems, 'web-foundations': webFoundations, frontend, 'responsive-design': responsiveDesign, 'mobile-apps': mobileApps, 'linux-systems': linuxSystems, 'docker-containers': dockerContainers, 'network-servers': networkServers, 'cloud-infrastructure': cloudInfrastructure, 'devops-cicd': devopsCicd, 'kubernetes-reliability': kubernetesReliability };

/** Every lesson the blueprint outlines, written or not (validateCurriculum's recommended-lesson check). */
export const outlinedLessonIds: readonly string[] = planning.plannedLessons.map(l => l.lessonId);

export const lessons: LessonMeta[] = ISLAND_IDS.flatMap(islandId => outlines[islandId].map((o, index): LessonMeta => ({
  lessonId: idAt(islandId, index, o.blueprintId),
  islandId, slug: o.slug, title: o.title, summary: o.summary, learningObjectives: o.objectives, difficulty: o.difficulty,
  estimatedMinutes: o.minutes, prerequisites: o.prerequisites, concepts: o.concepts, apcsRelevance: o.apcs,
  supportedLanguages: o.capabilities.includes('program-code') ? [...LANGUAGES, ...(o.extraLanguages ?? [])] : o.capabilities.includes('python-code') ? [...PYTHON_LANGUAGES] : [], visualizationType: o.visualization, lessonStatus: o.status ?? 'planned',
  version: o.version ?? '0.1.0', ...(o.labs ? { labs: o.labs } : {}), capabilities: o.capabilities,
  ...(o.capabilities.includes('sql') ? { queryLanguage: 'SQL' as const } : {}), ...(o.pythonEnvironment ? { pythonEnvironment: o.pythonEnvironment } : {}), ...(o.activity ? { activity: o.activity } : {}), ...(o.recommended?.length ? { recommended: o.recommended } : {}),
})));
