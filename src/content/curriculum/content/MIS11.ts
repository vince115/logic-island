import type { LessonContent } from '../schema';

const sql = String.raw;

/**
 * MIS11 資料倉儲與 OLAP. An sql-playground lesson on the database island's sql and er-diagram capabilities (DB09's pair;
 * not case-analysis, MIS0 §4.2 and §9.1a item 2): OLTP and OLAP, ETL and ELT, warehouse, data mart and data lake in the
 * text and quiz; the star schema of 「海風茶飲」 (MIS01's drink-shop chain) as ER diagrams; slice, dice, roll-up (coarser
 * GROUP BY, subtotal rows with UNION ALL: SQLite has no ROLLUP) and drill-down on the SQL dataset `warehouse`, every
 * exercise also checked on the hidden `warehouse-b` (src/lib/sql/datasets.ts). Examples and exercises run in
 * tests/curriculum-sql.test.ts; the ER exercise is checked like DB08's (src/lib/er/model.ts checkRoles).
 *
 * Numbers the text, the quiz and the exercises quote, all computed with the engine (openDataset + runSql) on `warehouse`
 * (示意資料): 90 fact rows, against 6 × 6 × 5 = 180 month × store × product combinations; revenue 281,285 元 and 5,622 杯
 * in all; Q1 140,620 and Q2 140,665 (Q1 alone is 3 month rows; month × store 30 rows); 北區 180,820, 中區 55,550, 南區
 * 44,915 (180,820 ÷ 55,550 ≈ 3.26, 「三倍多」; 北區 has 3 stores, 中區 1, 南區 2); 北區's stores 中山店 66,915, 信義店
 * 59,950, 板橋店 53,955, and 中區's only store 西屯店 55,550; 果茶 by month 209, 169, 200, 242, 229, 139 杯 (most in 4 月,
 * fewest in 6 月); 北區 × Q2 珍珠奶茶 533 杯 and 29,315 元 (the most by cups and by revenue); the category subtotals 奶茶
 * 171,135 (珍珠奶茶 86,955 + 鮮奶綠 84,180), 果茶 59,400, 純茶 50,750; 冬瓜檸檬 and 安平店 have no sale (COUNT(*) 1 and
 * COUNT(f.sale_id) 0 for 冬瓜檸檬's LEFT JOIN group); AVG(revenue) per fact row 3,125.39; 281,285 ÷ 5,622 ≈ 50.03 元 a cup
 * (50 in integer division); the average of dim_product's five unit prices 49 元 (SUM ÷ COUNT(*) also 49); the quiz's
 * INNER JOIN returns 4 rows (LEFT JOIN 5, no GROUP BY 1); the first slice mistake's 北區 is 180,820 (the half-year).
 * The hidden `warehouse-b` the exercises' mistakes name: date keys 201–206, store keys 11–16 (南區 15 左營店, 16 東區店),
 * 奶茶 = 珍珠奶茶 and 烏龍拿鐵. ROLLUP, CUBE and GROUPING SETS are errors on the playground's SQLite.
 */
export const MIS11: LessonContent = {
  lessonId: 'MIS11',
  motivation: '海風茶飲的 POS 每賣出一杯飲料就記下一筆交易，總部卻常問另一種問題：上半年哪一區賣得最好？哪一類飲料在南部賣得好？北區的營收高，是因為門市多，還是每家店都比較會賣？這些問題直接在 POS 的資料庫上算，會拖慢門市結帳，還得把好幾張正規化的表接起來、處理各系統不一致的代碼。資料倉儲把交易資料整理成適合分析的形狀：一張記錄「發生了多少」的事實表，加上幾張描述「何時、何地、什麼」的維度表，稱為星狀綱要。本課先分清楚 OLTP 與 OLAP、ETL 與 ELT，以及資料倉儲、資料市集與資料湖各自的角色，再在練習場的倉儲上用 SQL 做 OLAP 的四個基本動作：切片、切塊、上捲與下鑽。學完後，你能為銷售資料設計星狀綱要，並寫出依時間與地區上捲彙總的查詢。',
  sections: [
    {
      id: 'oltp-olap', title: 'OLTP 與 OLAP：記帳的系統與看帳的系統',
      blocks: [
        { type: 'p', text: '海風茶飲的門市每賣出一杯飲料，POS（銷售時點系統）就寫下一筆交易：哪一張訂單、點了什麼、甜度冰塊、怎麼付款。這類系統稱為 OLTP（Online Transaction Processing，線上交易處理）：大量而短小的讀寫，每次只動到幾列，最重要的是快、正確、不會重複扣款。總部的問題是另一種：「上半年各區域每一季的營收」「哪一類飲料在哪一區賣得好」。這類工作稱為 OLAP（Online Analytical Processing，線上分析處理）：幾乎不修改資料，卻一次讀過好幾個月、所有門市的資料，再依某些角度彙總、比較。' },
        { type: 'example', id: 'er-pos-oltp' },
        { type: 'p', text: '上圖是 POS 資料庫的一部分（簡化過）。它依 DB10 的原則正規化：門市、商品各只存一次，一張訂單有好幾筆明細，明細是弱實體（「第 2 杯」只在同一張訂單裡有意義）。這樣的設計讓結帳時的新增與更正又快又不會出現更新異常，對分析卻不友善：問一個區域的營收，要從明細接到訂單、再接到門市，還得另外知道每家門市屬於哪一區；而且 POS 通常只保留目前的狀態，門市改隸別區、商品改價之後，過去的資料就對不上了。' },
        { type: 'table', head: ['比較', 'OLTP（交易處理）', 'OLAP（分析處理）'], rows: [
          ['典型的使用者', '店員、顧客、外送平台的系統', '總部的分析人員、主管、各區經理'],
          ['典型的操作', '新增一張訂單、更新付款狀態、查一張訂單', '依時間、地區、商品彙總一段期間的資料，再比較、排名'],
          ['一次動到的資料', '少數幾列，靠主鍵或索引直接找到', '很多列（整段期間、所有門市），幾乎都是讀取'],
          ['資料的時間範圍', '目前的狀態（最新的訂單、庫存、點數）', '保留歷史，可以比較不同期間'],
          ['綱要的設計', '正規化，避免更新異常', '星狀綱要：事實表加上不正規化的維度表，查詢少幾次 JOIN'],
          ['最在意的事', '每筆交易快而正確、很多人同時寫入不衝突', '大範圍查詢的速度、資料一致而可以比較'],
        ] },
        { type: 'callout', tone: 'note', title: '資料倉儲是什麼', text: '資料倉儲（data warehouse）是專門給分析用的資料庫。常見的說法是它有四個特性：主題導向（依銷售、會員這類主題組織，而不是依某一個應用程式）、整合（POS、CRM、外送平台的代碼統一之後才放進來，MIS06 的資料品質規則在這一步發揮作用）、隨時間變化（保留每一期的資料，可以回頭比較）、不揮發（載入後只追加，不在原地修改）。分析的查詢在倉儲上執行，不會拖慢門市結帳。' },
      ],
    },
    {
      id: 'etl-elt', title: 'ETL／ELT，以及倉儲、市集與資料湖',
      blocks: [
        { type: 'p', text: '把資料從各個來源系統搬進倉儲的過程稱為 ETL：擷取（Extract）、轉換（Transform）、載入（Load）。以海風茶飲每天晚上的批次作業為例：' },
        { type: 'list', ordered: true, items: [
          '擷取：從 POS 取出前一天的訂單明細，從 CRM 取出會員資料，從外送平台下載前一天的訂單檔。',
          '轉換：統一代碼（外送平台的門市代號換成總部的門市）；依 MIS06 的品質規則清理（重複或缺漏的訂單先隔離）；把來源系統的鍵換成倉儲的代理鍵（例如 `store_key`）；算出營收；再彙總到事實表的粒度（某月、某門市、某商品）。',
          '載入：維度有新成員（新門市、新商品）時先加進維度表，再把轉換好的列追加到事實表。',
        ] },
        { type: 'p', text: 'ELT（Extract、Load、Transform）把後兩步的順序換過來：先把原始資料原封不動載入倉儲或分析平台，再在平台裡用 SQL 轉換。運算能力強、可以隨需要擴充的分析平台讓這種做法越來越常見；好處是原始資料一直留著，轉換規則改了可以直接重算。兩者的差別不在名詞，而在「轉換在哪裡做、倉儲裡放的是什麼」：' },
        { type: 'table', head: ['比較', 'ETL', 'ELT'], rows: [
          ['轉換在哪裡做', '載入之前，在另外的轉換程式或伺服器', '載入之後，在倉儲或分析平台裡（通常用 SQL）'],
          ['倉儲裡放什麼', '已經清理、整合好的資料', '原始資料，加上轉換後的表'],
          ['比較適合', '來源格式固定、目標的運算能力有限，或敏感資料必須先遮罩才能進倉儲', '資料量大、格式多變，想保留原始資料以便日後重新轉換'],
          ['要注意的事', '轉換規則改了，要重新從來源擷取', '原始資料（可能含個資）也進了平台，權限與保存期限都要管好'],
        ] },
        { type: 'p', text: '放資料的地方也有好幾種，差別在範圍與資料的形式：' },
        { type: 'table', head: ['比較', '資料倉儲', '資料市集', '資料湖'], rows: [
          ['範圍', '整個組織、跨部門的主題', '一個部門或一個主題（例如行銷）', '整個組織，什麼資料都可以先放進來'],
          ['資料的形式', '整理好的結構化資料（表格）', '從倉儲切出、或替這個部門整理的結構化資料', '原始的結構化、半結構化（JSON、紀錄檔）與非結構化資料（圖片、文件）'],
          ['綱要什麼時候決定', '寫入之前（schema-on-write）', '寫入之前', '讀取時才決定怎麼解讀（schema-on-read）'],
          ['海風茶飲的例子', '整合後的銷售、會員與庫存資料', '行銷部專用的會員與優惠券資料', '外送平台的原始訂單檔、顧客評論、商品照片'],
        ] },
        { type: 'callout', tone: 'warning', title: '資料湖不是把資料倒進去就好', text: '只有存放、沒有目錄與擁有者的資料湖，很快就沒有人知道哪個檔案是什麼、能不能相信，常被戲稱為「資料沼澤」。MIS06 的資料治理（擁有者、管理員、品質規則）在資料湖一樣需要。有些平台把資料湖與倉儲合在一起（常稱為湖倉），分工的道理仍然相同：原始資料先保存，整理好的資料給分析使用。' },
      ],
    },
    {
      id: 'star-schema', title: '星狀綱要：事實表與維度表',
      blocks: [
        { type: 'p', text: '倉儲最常見的設計是星狀綱要（star schema）：中間一張事實表（fact table），記錄業務事件的量測值；周圍幾張維度表（dimension table），描述事件發生的「何時、何地、什麼」，畫出來像一顆星。練習場的倉儲就是海風茶飲上半年銷售的星狀綱要（示意資料；為了看得清楚，只放六家門市、五項商品、六個月）：' },
        { type: 'example', id: 'er-star-sales' },
        { type: 'p', text: '設計事實表的第一步是決定粒度（grain）：一列代表什麼。這裡一列是「某個月、某家門市、某項商品」的銷售合計，度量（measure）有兩個：杯數 `quantity` 與營收 `revenue`（元）。本課的營收是教學用的簡化：營收 ＝ 杯數 × 商品單價，不考慮折扣與促銷。沒有銷售的組合就沒有那一列，所以事實表只有 90 列，比 6 個月 × 6 家門市 × 5 項商品 ＝ 180 種組合少得多。ER 圖上的實體與屬性，對應到練習場的資料表與欄位如下：' },
        { type: 'table', head: ['資料表', '角色', '欄位'], rows: [
          ['`fact_sales`', '事實表：每月、每家門市、每項商品一列', '`sale_id`（主鍵）；`date_key`、`store_key`、`product_key`（外鍵）；`quantity`、`revenue`（度量）'],
          ['`dim_date`', '日期維度（粒度是月）', '`date_key`（代理鍵）、`month`、`month_name`、`quarter`'],
          ['`dim_store`', '門市維度', '`store_key`（代理鍵）、`store`、`city`、`region`'],
          ['`dim_product`', '商品維度', '`product_key`（代理鍵）、`product`、`category`、`unit_price`'],
        ] },
        { type: 'example', id: 'sql-star-rows' },
        { type: 'p', text: '事實表本身只有數字與外鍵，看不出是哪家店、哪一種飲料。從事實表出發，沿著三個外鍵各 `JOIN` 一張維度表，就把每一列翻譯成看得懂的文字，這種查詢稱為星狀連接（star join）。維度表的主鍵是代理鍵：倉儲自己編的整數，不是 POS 的門市代碼。來源系統換了代碼，或同一家門市在兩個系統的代號不同時，倉儲的鍵都不受影響。也因為鍵只是編號，查詢時要用維度的屬性篩選（`quarter = \'Q2\'`、`region = \'南區\'`），不要寫死鍵的值：同樣的綱要放另一份資料，`date_key` 可能是 201 到 206，本課練習的隱藏檢查就是這樣的資料。' },
        { type: 'p', text: '注意 `dim_store` 裡「台北市」「北區」在好幾列重複出現。依 DB10，城市與區域可以再拆成另一張表；星狀綱要卻刻意不拆：維度表小、幾乎只被讀取，又只由 ETL 批次更新，重複帶來的更新異常容易控制，換來的是查詢少一次 `JOIN`、分析的人一看就懂。把維度再正規化、拆成好幾層表的設計稱為雪花綱要（snowflake schema），比較省空間，但查詢要多接幾張表。' },
        { type: 'callout', tone: 'tip', title: '本課需要的 SQL：JOIN 與 GROUP BY', text: '本課的查詢都由三部分組成：`JOIN … ON` 沿著外鍵接上維度表（DB05）；`WHERE` 篩選維度的屬性（DB03）；`GROUP BY` 搭配 `SUM` 依某些欄位分組加總（DB04）。分組時，`SELECT` 裡沒有包在彙總函式中的欄位，都要寫進 `GROUP BY`。還沒讀過 DB04、DB05 也可以先照著範例改寫，再回頭補。' },
        { type: 'callout', tone: 'note', title: '可加的度量與不能加的數字', text: '杯數與營收可以沿著任何維度加總：各門市加起來是區域，各月加起來是季，這種度量稱為可加的（additive）。單價就不行：把各列的 `unit_price` 加起來沒有意義，所以它放在商品維度，不是事實表的度量。比率與平均也不能直接相加或再平均，第 6 節會看到每杯的平均售價要用營收合計 ÷ 杯數合計來算。' },
      ],
    },
    {
      id: 'slice-dice', title: '切片與切塊：固定維度的值',
      blocks: [
        { type: 'p', text: '把事實表想成一個立方體：三個維度是三條邊，每一格是某月、某門市、某商品的度量，這就是常說的 OLAP 立方體（維度超過三個時道理相同）。OLAP 的四個基本動作都只是改變看這個立方體的方式，在 SQL 裡各有對應的寫法：' },
        { type: 'table', head: ['動作', '意思', 'SQL 的寫法'], rows: [
          ['切片（slice）', '固定一個維度的一個值，看剩下的維度', '`WHERE` 篩選一個維度的屬性'],
          ['切塊（dice）', '同時限定兩個以上維度的值，切出一個較小的立方體', '`WHERE` 以 `AND` 篩選兩個以上維度的屬性'],
          ['上捲（roll-up）', '沿著階層往上，看較粗的粒度（月 → 季）', '`GROUP BY` 換成較粗的欄位，或少一個分組欄'],
          ['下鑽（drill-down）', '沿著階層往下，看較細的粒度（區域 → 門市）', '`GROUP BY` 換成或加上較細的欄位'],
        ] },
        { type: 'example', id: 'sql-slice-fruit' },
        { type: 'p', text: '這個切片固定了商品維度的「果茶」，再依月份分組：果茶在 4 月賣得最多（242 杯），6 月最少（139 杯）。篩選寫在維度屬性 `category` 上，而不是寫成一串商品名稱：上半年冬瓜檸檬還沒有開賣，等它開始銷售，同一個查詢不必修改就會把它算進果茶。' },
        { type: 'example', id: 'sql-dice-north-q2' },
        { type: 'p', text: '這個切塊同時限定門市維度（北區）與日期維度（第二季），再依商品分組：北區第二季賣得最多的是珍珠奶茶，533 杯、29,315 元。兩個條件要用 `AND` 連接；寫成 `OR` 會變成「北區的全部」加上「第二季的全部」，是兩個切片合起來，不是切塊。' },
        { type: 'callout', tone: 'tip', title: '樞紐分析表做的也是同一件事', text: '試算表的樞紐分析表把維度放到列、欄與篩選區，背後做的就是切片、切塊與分組加總。懂了 SQL 的寫法，就知道樞紐表上每個數字是怎麼算出來的，也知道它什麼時候會漏掉沒有資料的成員（第 6 節）。' },
      ],
    },
    {
      id: 'rollup-drilldown', title: '上捲與下鑽：沿著階層改變粒度',
      blocks: [
        { type: 'p', text: '每個維度都有階層（hierarchy）：日期是月 → 季 → 整段期間；門市是門市 → 城市 → 區域 → 全公司；商品是商品 → 類別 → 全部商品。上捲是沿著階層往上，把細的格子合成粗的；下鑽則相反，把一格拆成較細的幾格。在 SQL 裡，兩者都只是改變 `GROUP BY` 的欄位。' },
        { type: 'example', id: 'sql-rollup-quarter' },
        { type: 'p', text: '依 `d.month` 分組會得到六個月，各一列（練習場的預設查詢「上捲：每月營收」）；把分組欄換成 `d.quarter`，六個月就上捲成兩季：第一季 140,620 元、第二季 140,665 元，兩季幾乎一樣。因為營收可加，兩季再加起來就是上半年的 281,285 元。' },
        { type: 'example', id: 'sql-rollup-region' },
        { type: 'p', text: '門市上捲到區域，北區 180,820 元，是中區 55,550 元的三倍多。但這還不能說北區的門市特別會賣，要往下鑽一層：' },
        { type: 'example', id: 'sql-drill-north' },
        { type: 'p', text: '北區有三家門市，每家在 53,955 到 66,915 元之間，和中區唯一的西屯店（55,550 元）差不多。下鑽只是在 `GROUP BY` 加上較細的欄位（`city`、`store`）。彙總的數字往下鑽一層，才分得出差異來自門市的數目，還是每家店的表現。' },
        { type: 'p', text: '報表常要同時列出細項與小計。有些 DBMS 有專門的語法（例如 `GROUP BY ROLLUP`），一次算出各層的合計；練習場的 SQLite 沒有 `ROLLUP`、`CUBE` 或 `GROUPING SETS`，做法是把不同粒度的查詢用 `UNION ALL` 接起來：每一段的欄位數與順序要相同，`UNION ALL` 把每一段的列原封不動接在一起（`UNION` 則會再去掉完全相同的列，還要多做一次比對，彙總報表通常用 `UNION ALL`）。' },
        { type: 'example', id: 'sql-subtotal-category' },
        { type: 'p', text: '三段分別是商品層、類別層與全部，各帶一個只用來排序的 `level` 欄（0、1、2）：`level = 2` 在總計列是 1、其他列是 0，所以 `ORDER BY level = 2` 讓總計排在最後；再依類別排，同一類別裡細項（0）排在小計（1）前面。奶茶類的小計 171,135 元就是珍珠奶茶 86,955 元加鮮奶綠 84,180 元，最後的合計 281,285 元等於三個小計的和。外層的 `SELECT` 沒有列出 `level`，所以它不會出現在結果裡。' },
      ],
    },
    {
      id: 'pitfalls', title: '沒有銷售的成員、平均與粒度',
      blocks: [
        { type: 'p', text: '維度表記錄所有的成員，事實表只記錄發生過的事。冬瓜檸檬是上半年還沒開賣的新品，安平店則是下半年才開幕：它們都已經在維度表裡，卻不在事實表裡。從事實表 `JOIN` 維度表，它們就消失了。報表若要列出「全部商品」或「全部門市」，要從維度表出發做 `LEFT JOIN`，再用 `COALESCE` 把沒有銷售時的 NULL 換成 0：' },
        { type: 'example', id: 'sql-unsold-product' },
        { type: 'p', text: '冬瓜檸檬那一組只有一列由 `LEFT JOIN` 補上 NULL 的列：`COUNT(f.sale_id)` 只數非 NULL 的值，所以是 0；寫成 `COUNT(*)` 會得到 1。`SUM(f.quantity)` 在這一組是 NULL，`COALESCE(…, 0)` 才把它變成 0。' },
        { type: 'p', text: '平均要先想清楚是「每什麼」。`AVG(f.revenue)` 是事實表每一列（某月、某門市、某商品）的平均營收 3,125.39 元，不是每家門市、也不是每個月的平均。每杯的平均售價要用營收合計 ÷ 杯數合計：281,285 ÷ 5,622 ≈ 50.03 元；直接平均商品維度的五個單價得到 49 元，它把一杯都沒有賣出的冬瓜檸檬也算進去，又沒有考慮每項商品各賣了幾杯。' },
        { type: 'p', text: '最後，倉儲只回答得了粒度以內的問題。這個倉儲的日期粒度是月：問「哪一週」「下午幾點」就答不出來，事實表也沒有甜度與冰塊。粒度在設計時就要依分析的需要決定，太粗答不了問題，太細則資料量大；ETL 時彙總掉的細節，只能回到來源系統去找。寫倉儲的查詢前，可以先對照這份清單：' },
        { type: 'list', ordered: true, items: [
          '先說出事實表的一列代表什麼（粒度），確定問題在粒度以內。',
          '篩選用維度的屬性（`quarter`、`region`、`category`），不寫死代理鍵或一串成員名稱。',
          '要列出全部成員時，從維度表 `LEFT JOIN` 事實表，再把 NULL 換成 0。',
          '只加總可加的度量；比率與平均用合計重新算，不把平均再平均。',
          '上捲要小計時，各段用 `UNION ALL` 接起來，並用 `ORDER BY` 排好細項與小計的位置。',
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'mis11-q-oltp', prompt: '下列哪一項工作最適合放在 OLAP（分析）系統或資料倉儲上，而不是 OLTP（交易）系統？',
      options: [
        '顧客結帳時扣除會員點數、開出發票',
        '店員查詢某一張外送訂單是否已經付款',
        '比較過去兩年各區域、各季的營收變化',
        '外送訂單進來時，通知門市開始製作',
      ],
      answer: 2, explanation: '跨兩年、依區域與季彙總的比較要一次讀很多列、幾乎不修改資料，還需要保留歷史，正是 OLAP 的工作，放在倉儲上才不會拖慢結帳。扣點數開發票、查單張訂單的付款狀態、通知門市製作，都是即時、只動到少數幾列的交易處理，要在 OLTP 系統上完成，而且要看到最新的狀態。',
    },
    {
      id: 'mis11-q-elt', prompt: '海風茶飲把外送平台每天的原始訂單檔（JSON）先原封不動放進雲端的分析平台，之後再由資料分析師在平台上用 SQL 清理、轉換成星狀綱要。這是哪一種做法？',
      options: ['ETL', 'ELT', 'OLTP', '資料市集'],
      answer: 1, explanation: '先載入（Load）原始資料、再在平台裡轉換（Transform），是 ELT；原始檔一直留著，轉換規則改了可以重算。ETL 是在載入倉儲之前，先在另外的轉換程式裡清理、整合。OLTP 是交易處理系統，不是搬資料的流程；資料市集說的是資料的範圍（某個部門或主題），也不是流程。',
    },
    {
      id: 'mis11-q-mart', prompt: '行銷部只需要會員、優惠券與銷售的資料。資訊部從企業的資料倉儲切出一份行銷部專用、整理好的資料表。這份資料最適合稱為什麼？',
      options: ['資料湖', '營運資料庫（OLTP）', '主資料（MDM）', '資料市集'],
      answer: 3, explanation: '只服務一個部門或主題、從倉儲切出的結構化資料，就是資料市集（data mart）。資料湖存的是各種形式的原始資料，讀取時才決定怎麼解讀；營運資料庫是 POS 這類處理交易的系統；主資料是會員、商品這類核心資料的唯一可信版本（MIS06），說的是資料的品質與擁有權，不是給某個部門分析用的範圍。',
    },
    {
      id: 'mis11-q-grain', prompt: '練習場的 `fact_sales` 一列是「某個月、某家門市、某項商品」的銷售合計。總部想知道「下午茶時段（14 到 17 點）賣得最多的是哪一項商品」，用這個倉儲能回答嗎？',
      options: [
        '可以：用 `WHERE` 篩選出 14 到 17 點的列再分組',
        '可以：把每月杯數依營業時數平均分配，就能推算各時段的杯數',
        '不能：事實表的粒度是月，時段的細節在 ETL 時已經彙總掉；要在倉儲保留更細的粒度，或回到 POS 的原始資料',
        '不能：資料倉儲只能回答以季為單位的問題',
      ],
      answer: 2, explanation: '倉儲只回答得了粒度以內的問題。這個事實表連日期都只到月，更沒有時段，`WHERE` 找不到不存在的欄位；把杯數平均分配到各時段是編造數字，因為各時段賣得並不一樣。倉儲不限於以季為單位，月、季、整段期間都可以上捲出來；要回答時段的問題，就得在設計時把粒度訂得更細（例如每小時），或回到來源系統找。',
    },
    {
      id: 'mis11-q-denormalized', prompt: '`dim_store` 裡「台北市」「北區」在好幾列重複出現。依 DB10 的正規化，城市與區域可以拆成另一張表。星狀綱要為什麼通常保留這種重複？',
      options: [
        '維度表小、幾乎只被讀取，又只由 ETL 批次更新，重複帶來的更新異常容易控制；換來的是查詢少一次 JOIN、分析的人容易看懂',
        '資料倉儲不需要主鍵與外鍵，所以正規化的規則不適用',
        '重複的城市與區域能讓 `SUM` 算出來的營收比較準確',
        '正規化只適用於 NoSQL 資料庫，關聯式的倉儲不需要',
      ],
      answer: 0, explanation: '正規化是為了避免同一件事存在好幾個地方、資料經常新增與修改時改了一處漏了另一處（更新異常），那是 OLTP 的需要。維度表小、主要被讀取，而且只由 ETL 統一更新，重複的代價小；不拆表讓分析查詢少一次 JOIN。倉儲仍然有主鍵與外鍵（事實表靠外鍵接上維度）；重複不會讓 `SUM` 更準確，營收的數字只在事實表；正規化本來就是關聯式資料庫的設計理論。',
    },
    {
      id: 'mis11-q-rollup', prompt: '下面的查詢依月份列出六列營收。要「上捲」成每一季的營收，應該怎麼改？',
      code: { language: 'SQL', text: 'SELECT d.month, SUM(f.revenue) AS revenue\nFROM fact_sales f\nJOIN dim_date d ON d.date_key = f.date_key\nGROUP BY d.month\nORDER BY d.month;' },
      options: [
        '加上 `WHERE d.quarter = \'Q1\'`',
        '把 `GROUP BY d.month` 改成 `GROUP BY d.month, f.store_key`',
        '把 `SELECT` 與 `GROUP BY` 的 `d.month` 都換成 `d.quarter`（`ORDER BY` 也一樣）',
        '只把 `ORDER BY d.month` 改成 `ORDER BY d.quarter`',
      ],
      answer: 2, explanation: '上捲是沿著階層往上、換成較粗的分組欄：依 `d.quarter` 分組，六個月就合成兩季（第一季 140,620 元、第二季 140,665 元）。加上 `WHERE d.quarter = \'Q1\'` 是切片，只剩第一季的三個月；再加上門市的分組欄是下鑽，列數變多；只改 `ORDER BY` 不改分組，仍然是六列，只是排法不同。',
    },
    {
      id: 'mis11-q-inner', prompt: '在練習場的倉儲（上半年冬瓜檸檬一杯都沒有賣出）執行下面的查詢，會得到幾列？',
      code: { language: 'SQL', text: 'SELECT p.product, SUM(f.quantity) AS cups\nFROM dim_product p\nJOIN fact_sales f ON f.product_key = p.product_key\nGROUP BY p.product_key, p.product;' },
      options: ['5 列', '4 列', '90 列', '1 列'],
      answer: 1, explanation: '`JOIN`（內部合併）只留下兩邊都對得上的列。冬瓜檸檬在事實表沒有任何一列，所以整組消失，五項商品只剩 4 列。雖然 `FROM` 先寫了 `dim_product`，內部合併並不會保留維度表的每一列；要得到 5 列、冬瓜檸檬是 0，要寫成 `LEFT JOIN` 並用 `COALESCE(SUM(f.quantity), 0)`。90 是事實表的列數，分組之前才有那麼多列；1 列則是沒有 `GROUP BY` 時的總計。',
    },
    {
      id: 'mis11-q-avg', prompt: '總部想知道上半年「每杯飲料平均賣多少錢」。在這個倉儲上，哪一種算法才正確？',
      options: [
        '`SELECT AVG(unit_price) FROM dim_product;`',
        '`SELECT AVG(revenue) FROM fact_sales;`',
        '`SELECT SUM(unit_price) / COUNT(*) FROM dim_product;`',
        '`SELECT SUM(revenue) * 1.0 / SUM(quantity) FROM fact_sales;`',
      ],
      answer: 3, explanation: '每杯的平均售價是營收合計除以杯數合計：281,285 ÷ 5,622 ≈ 50.03 元（乘上 1.0 避免整數除法）。平均商品維度的單價得到 49 元，把一杯都沒賣的冬瓜檸檬也算進去，又不管每項商品賣了幾杯；`SUM(unit_price) / COUNT(*)` 是同一個數字的另一種寫法，錯在同樣的地方。`AVG(revenue)` 是事實表每一列（某月、某門市、某商品）的平均營收 3,125.39 元，根本不是每杯的價格。',
    },
  ],
  sql: {
    dataset: 'warehouse',
    presets: [
      { label: '四張表各有幾列', sql: sql`SELECT 'fact_sales' AS table_name, COUNT(*) AS row_count FROM fact_sales
UNION ALL SELECT 'dim_date', COUNT(*) FROM dim_date
UNION ALL SELECT 'dim_store', COUNT(*) FROM dim_store
UNION ALL SELECT 'dim_product', COUNT(*) FROM dim_product;` },
      { label: '星狀連接：事實表接上三個維度', sql: sql`SELECT f.sale_id, d.month_name, d.quarter, s.store, s.region, p.product, p.category, f.quantity, f.revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_product p ON p.product_key = f.product_key
ORDER BY f.sale_id;` },
      { label: '切片：只看果茶，每月的杯數與營收', sql: sql`SELECT d.month_name, SUM(f.quantity) AS cups, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_product p ON p.product_key = f.product_key
WHERE p.category = '果茶'
GROUP BY d.month, d.month_name
ORDER BY d.month;` },
      { label: '上捲：每月營收（把 month 換成 quarter 試試）', sql: sql`SELECT d.month, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
GROUP BY d.month
ORDER BY d.month;` },
      { label: '下鑽：區域 → 城市 → 門市', sql: sql`SELECT s.region, s.city, s.store, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region, s.city, s.store
ORDER BY s.region, s.city, revenue DESC;` },
      { label: '小計與合計：UNION ALL', sql: sql`SELECT category, product, revenue
FROM (
  SELECT p.category AS category, p.product AS product, SUM(f.revenue) AS revenue, 0 AS level
  FROM fact_sales f JOIN dim_product p ON p.product_key = f.product_key
  GROUP BY p.category, p.product
  UNION ALL
  SELECT p.category, '小計', SUM(f.revenue), 1
  FROM fact_sales f JOIN dim_product p ON p.product_key = f.product_key
  GROUP BY p.category
  UNION ALL
  SELECT '全部', '合計', SUM(f.revenue), 2
  FROM fact_sales f
)
ORDER BY level = 2, category, level, revenue DESC;` },
      { label: '沒有銷售的成員：商品維度 LEFT JOIN 事實表', sql: sql`SELECT p.category, p.product, COUNT(f.sale_id) AS fact_rows,
  COALESCE(SUM(f.quantity), 0) AS cups, COALESCE(SUM(f.revenue), 0) AS revenue
FROM dim_product p
LEFT JOIN fact_sales f ON f.product_key = p.product_key
GROUP BY p.product_key, p.category, p.product
ORDER BY p.product_key;` },
    ],
    examples: [
      {
        id: 'sql-star-rows', title: '星狀連接：把事實表的鍵翻譯成文字', dataset: 'warehouse',
        description: '從事實表出發，沿著 date_key、store_key、product_key 各接一張維度表。每一列是「某月、某門市、某商品」的杯數與營收；這裡只看前 5 列。',
        sql: sql`SELECT f.sale_id, d.month_name, s.store, p.product, f.quantity, f.revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_product p ON p.product_key = f.product_key
ORDER BY f.sale_id
LIMIT 5;`,
        result: { columns: ['sale_id', 'month_name', 'store', 'product', 'quantity', 'revenue'], rows: [
          [1001, '1 月', '中山店', '鮮奶綠', 78, 4680],
          [1002, '1 月', '中山店', '四季春', 100, 3500],
          [1003, '1 月', '中山店', '百香綠', 47, 2350],
          [1004, '1 月', '信義店', '珍珠奶茶', 95, 5225],
          [1005, '1 月', '信義店', '四季春', 60, 2100],
        ] },
      },
      {
        id: 'sql-slice-fruit', title: '切片：只看果茶類，每月的杯數與營收', dataset: 'warehouse',
        description: '固定商品維度的一個值（category 是「果茶」），看剩下的時間維度。篩選寫在維度的屬性上，不寫商品名稱。',
        sql: sql`SELECT d.month_name, SUM(f.quantity) AS cups, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_product p ON p.product_key = f.product_key
WHERE p.category = '果茶'
GROUP BY d.month, d.month_name
ORDER BY d.month;`,
        result: { columns: ['month_name', 'cups', 'revenue'], rows: [
          ['1 月', 209, 10450],
          ['2 月', 169, 8450],
          ['3 月', 200, 10000],
          ['4 月', 242, 12100],
          ['5 月', 229, 11450],
          ['6 月', 139, 6950],
        ] },
      },
      {
        id: 'sql-dice-north-q2', title: '切塊：北區 × 第二季，各商品的杯數與營收', dataset: 'warehouse',
        description: '同時限定門市維度（region 是北區）與日期維度（quarter 是 Q2），兩個條件以 AND 連接，再依商品分組。',
        sql: sql`SELECT p.product, SUM(f.quantity) AS cups, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_product p ON p.product_key = f.product_key
WHERE s.region = '北區' AND d.quarter = 'Q2'
GROUP BY p.product_key, p.product
ORDER BY cups DESC;`,
        result: { columns: ['product', 'cups', 'revenue'], rows: [
          ['珍珠奶茶', 533, 29315],
          ['四季春', 485, 16975],
          ['百香綠', 420, 21000],
          ['鮮奶綠', 405, 24300],
        ] },
      },
      {
        id: 'sql-rollup-quarter', title: '上捲：從月到季', dataset: 'warehouse',
        description: '分組欄從 month 換成較粗的 quarter，六個月合成兩季。營收可加，所以季的營收就是三個月的和。',
        sql: sql`SELECT d.quarter, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
GROUP BY d.quarter
ORDER BY d.quarter;`,
        result: { columns: ['quarter', 'revenue'], rows: [
          ['Q1', 140620],
          ['Q2', 140665],
        ] },
      },
      {
        id: 'sql-rollup-region', title: '上捲：從門市到區域', dataset: 'warehouse',
        description: '依門市維度的 region 分組，五家有銷售的門市合成三個區域，依營收由高到低排列。',
        sql: sql`SELECT s.region, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region
ORDER BY revenue DESC;`,
        result: { columns: ['region', 'revenue'], rows: [
          ['北區', 180820],
          ['中區', 55550],
          ['南區', 44915],
        ] },
      },
      {
        id: 'sql-drill-north', title: '下鑽：北區 → 城市 → 門市', dataset: 'warehouse',
        description: '只看北區，分組欄加上較細的 city 與 store，看出北區的營收分在三家門市。',
        sql: sql`SELECT s.city, s.store, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
WHERE s.region = '北區'
GROUP BY s.city, s.store
ORDER BY revenue DESC;`,
        result: { columns: ['city', 'store', 'revenue'], rows: [
          ['台北市', '中山店', 66915],
          ['台北市', '信義店', 59950],
          ['新北市', '板橋店', 53955],
        ] },
      },
      {
        id: 'sql-subtotal-category', title: '小計與合計：沒有 ROLLUP 時用 UNION ALL', dataset: 'warehouse',
        description: '商品層、類別層與全部三種粒度各查一次，用 UNION ALL 接起來；level 欄只用來把細項、小計與合計排在正確的位置。',
        sql: sql`SELECT category, product, revenue
FROM (
  SELECT p.category AS category, p.product AS product, SUM(f.revenue) AS revenue, 0 AS level
  FROM fact_sales f JOIN dim_product p ON p.product_key = f.product_key
  GROUP BY p.category, p.product
  UNION ALL
  SELECT p.category, '小計', SUM(f.revenue), 1
  FROM fact_sales f JOIN dim_product p ON p.product_key = f.product_key
  GROUP BY p.category
  UNION ALL
  SELECT '全部', '合計', SUM(f.revenue), 2
  FROM fact_sales f
)
ORDER BY level = 2, category, level, revenue DESC;`,
        result: { columns: ['category', 'product', 'revenue'], rows: [
          ['奶茶', '珍珠奶茶', 86955],
          ['奶茶', '鮮奶綠', 84180],
          ['奶茶', '小計', 171135],
          ['果茶', '百香綠', 59400],
          ['果茶', '小計', 59400],
          ['純茶', '四季春', 50750],
          ['純茶', '小計', 50750],
          ['全部', '合計', 281285],
        ] },
      },
      {
        id: 'sql-unsold-product', title: '沒有銷售的成員：從維度表 LEFT JOIN', dataset: 'warehouse',
        description: '從商品維度出發做 LEFT JOIN，沒有賣出的冬瓜檸檬也留下來；COUNT(f.sale_id) 數事實表的列，COALESCE 把 NULL 換成 0。',
        sql: sql`SELECT p.product, COUNT(f.sale_id) AS fact_rows, COALESCE(SUM(f.quantity), 0) AS cups
FROM dim_product p
LEFT JOIN fact_sales f ON f.product_key = p.product_key
GROUP BY p.product_key, p.product
ORDER BY p.product_key;`,
        result: { columns: ['product', 'fact_rows', 'cups'], rows: [
          ['珍珠奶茶', 22, 1581],
          ['鮮奶綠', 23, 1403],
          ['四季春', 23, 1450],
          ['百香綠', 22, 1188],
          ['冬瓜檸檬', 0, 0],
        ] },
      },
    ],
    exercises: [
      {
        id: 'ex-mis11-slice', title: '切片：第二季各區域的營收',
        statement: '總部只想看第二季（`dim_date.quarter` 是 `\'Q2\'`，也就是 4 到 6 月）。請列出每個區域（`dim_store.region`）在第二季的營收合計（`fact_sales.revenue`），兩欄依序是區域與營收，依營收由高到低排列。',
        dataset: 'warehouse', hidden: ['warehouse-b'], ordered: true,
        starter: sql`SELECT s.region, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
...`,
        hints: [
          '季是日期維度的屬性，事實表裡沒有 `quarter`：先 `JOIN dim_date d ON d.date_key = f.date_key`，再寫 `WHERE d.quarter = \'Q2\'`。',
          '依區域分組加總：`GROUP BY s.region`，最後 `ORDER BY revenue DESC`。',
          '不要寫成 `f.date_key BETWEEN 4 AND 6`：鍵只是倉儲編的號碼，隱藏檢查的資料裡，日期鍵是 201 到 206。',
        ],
        solution: sql`SELECT s.region, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
WHERE d.quarter = 'Q2'
GROUP BY s.region
ORDER BY revenue DESC;`,
        alternatives: [
          sql`SELECT s.region, SUM(f.revenue)
FROM fact_sales AS f, dim_date AS d, dim_store AS s
WHERE d.date_key = f.date_key AND s.store_key = f.store_key AND d.month BETWEEN 4 AND 6
GROUP BY s.region
ORDER BY 2 DESC;`,
          sql`SELECT s.region, SUM(f.revenue) AS q2_revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
WHERE f.date_key IN (SELECT date_key FROM dim_date WHERE quarter = 'Q2')
GROUP BY s.region
ORDER BY q2_revenue DESC;`,
        ],
        mistakes: [
          { sql: sql`SELECT s.region, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region
ORDER BY revenue DESC;`, why: '沒有切片：少了第二季的條件，加總的是整個上半年（北區 180,820 元），不是第二季。切片就是用 `WHERE` 固定日期維度的一個值。' },
          { sql: sql`SELECT s.region, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
WHERE f.date_key BETWEEN 4 AND 6
GROUP BY s.region
ORDER BY revenue DESC;`, why: '寫死了代理鍵的值。練習場的 4 到 6 剛好是 4 到 6 月，可見的檢查會通過；但代理鍵只是倉儲編的號碼，隱藏檢查的資料裡日期鍵是 201 到 206，這個條件一列都選不到。要篩選維度的屬性 `quarter`（或 `month`）。' },
          { sql: sql`SELECT s.region, SUM(f.quantity) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
WHERE d.quarter = 'Q2'
GROUP BY s.region
ORDER BY revenue DESC;`, why: '加總了錯的度量：`quantity` 是杯數，題目要的是營收 `revenue`。欄位取名叫 revenue 並不會讓杯數變成營收。' },
        ],
      },
      {
        id: 'ex-mis11-dice', title: '切塊：第一季的奶茶類，各門市賣出幾杯',
        statement: '從立方體切出一小塊：只看第一季（`quarter` 是 `\'Q1\'`）而且商品類別（`dim_product.category`）是「奶茶」的銷售。請列出每家門市（`dim_store.store`）在這一塊賣出的杯數合計（`quantity`），兩欄依序是門市與杯數，依杯數由高到低排列；只列出有銷售的門市。',
        dataset: 'warehouse', hidden: ['warehouse-b'], ordered: true,
        starter: sql`SELECT s.store, SUM(f.quantity) AS cups
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
...
WHERE ...
GROUP BY s.store
ORDER BY cups DESC;`,
        hints: [
          '這一塊限定了兩個維度：日期（第一季）與商品（奶茶類），所以要接上 `dim_date`、`dim_product` 與 `dim_store` 三張維度表。',
          '兩個條件同時成立才算進這一塊，用 `AND` 連接：`WHERE d.quarter = \'Q1\' AND p.category = \'奶茶\'`。',
          '用類別篩選，不要列出商品名稱：哪些商品屬於奶茶類，要由維度表決定，隱藏檢查的資料裡奶茶類的商品不一樣。',
        ],
        solution: sql`SELECT s.store, SUM(f.quantity) AS cups
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_product p ON p.product_key = f.product_key
WHERE d.quarter = 'Q1' AND p.category = '奶茶'
GROUP BY s.store_key, s.store
ORDER BY cups DESC;`,
        alternatives: [
          sql`SELECT s.store, SUM(f.quantity) AS cups
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_product p ON p.product_key = f.product_key
WHERE d.month <= 3 AND p.category IN ('奶茶')
GROUP BY s.store
ORDER BY 2 DESC;`,
          sql`SELECT s.store, SUM(f.quantity) AS cups
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
WHERE f.date_key IN (SELECT date_key FROM dim_date WHERE quarter = 'Q1')
  AND f.product_key IN (SELECT product_key FROM dim_product WHERE category = '奶茶')
GROUP BY s.store
ORDER BY cups DESC;`,
        ],
        mistakes: [
          { sql: sql`SELECT s.store, SUM(f.quantity) AS cups
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
WHERE d.quarter = 'Q1'
GROUP BY s.store
ORDER BY cups DESC;`, why: '只限定了日期維度，是第一季的切片，不是切塊：純茶、果茶的杯數也算進去了。切塊要同時限定商品類別。' },
          { sql: sql`SELECT s.store, SUM(f.quantity) AS cups
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_product p ON p.product_key = f.product_key
WHERE d.quarter = 'Q1' AND p.product IN ('珍珠奶茶', '鮮奶綠')
GROUP BY s.store
ORDER BY cups DESC;`, why: '把奶茶類寫成一串商品名稱。練習場的奶茶類剛好是這兩項，可見的檢查會通過；隱藏檢查的資料裡奶茶類是珍珠奶茶與烏龍拿鐵，烏龍拿鐵就漏掉了。用維度的屬性 `category` 篩選，新商品加入時查詢不必修改。' },
          { sql: sql`SELECT s.store, SUM(f.quantity) AS cups
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_product p ON p.product_key = f.product_key
WHERE d.quarter = 'Q1' OR p.category = '奶茶'
GROUP BY s.store
ORDER BY cups DESC;`, why: '用了 `OR`：算進的是「第一季的全部」加上「整個上半年的奶茶」，是兩個切片的聯集。切塊的條件要同時成立，用 `AND`。' },
        ],
      },
      {
        id: 'ex-mis11-rollup', title: '上捲：各區域每一季的營收與小計',
        statement: '把月上捲到季、把門市上捲到區域：列出每個區域每一季的營收合計，並替每個區域加上一列小計（第二欄寫 `\'小計\'`，營收是這個區域整個上半年的合計）。三欄依序是區域（`region`）、季（`Q1`、`Q2` 或 `小計`）與營收，先依區域、再依第二欄，都照文字排序（`ORDER BY region, quarter`；文字排序時 `\'小計\'` 會排在 `\'Q1\'`、`\'Q2\'` 之後）。SQLite 沒有 `ROLLUP`，請用 `UNION ALL` 接上小計列。',
        dataset: 'warehouse', hidden: ['warehouse-b'], ordered: true,
        starter: sql`SELECT s.region AS region, d.quarter AS quarter, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region, d.quarter
UNION ALL
SELECT ...
ORDER BY region, quarter;`,
        hints: [
          '第一段是「區域 × 季」的格子：`GROUP BY s.region, d.quarter`。第二段是較粗的「區域」層：`GROUP BY s.region`，第二欄放固定的文字 `\'小計\'`。',
          '`UNION ALL` 的兩段欄位數與順序要相同；`ORDER BY` 寫在最後，對整個結果排序，用第一段的欄位名稱（`region`、`quarter`）或欄位位置（`1, 2`）。',
          '小計也可以從第一段的結果再加總：先把格子寫成 CTE（`WITH cell AS (…)`），再 `SELECT region, \'小計\', SUM(revenue) FROM cell GROUP BY region`。營收可加，兩種算法結果相同。',
        ],
        solution: sql`SELECT s.region AS region, d.quarter AS quarter, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region, d.quarter
UNION ALL
SELECT s.region, '小計', SUM(f.revenue)
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region
ORDER BY region, quarter;`,
        alternatives: [
          sql`WITH cell AS (
  SELECT s.region AS region, d.quarter AS quarter, SUM(f.revenue) AS revenue
  FROM fact_sales f
  JOIN dim_date d ON d.date_key = f.date_key
  JOIN dim_store s ON s.store_key = f.store_key
  GROUP BY s.region, d.quarter
)
SELECT region, quarter, revenue FROM cell
UNION ALL
SELECT region, '小計', SUM(revenue) FROM cell GROUP BY region
ORDER BY 1, 2;`,
          sql`SELECT region, quarter, revenue
FROM (
  SELECT s.region AS region, d.quarter AS quarter, SUM(f.revenue) AS revenue, 0 AS level
  FROM fact_sales f
  JOIN dim_date d ON d.date_key = f.date_key
  JOIN dim_store s ON s.store_key = f.store_key
  GROUP BY s.region, d.quarter
  UNION ALL
  SELECT s.region, '小計', SUM(f.revenue), 1
  FROM fact_sales f
  JOIN dim_store s ON s.store_key = f.store_key
  GROUP BY s.region
)
ORDER BY region, level, quarter;`,
        ],
        mistakes: [
          { sql: sql`SELECT s.region AS region, d.month AS quarter, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region, d.month
UNION ALL
SELECT s.region, '小計', SUM(f.revenue)
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region
ORDER BY region, quarter;`, why: '時間沒有上捲：依 `d.month` 分組，每個區域有六個月的列，不是兩季。把欄位取名為 quarter 不會改變分組的粒度，要依 `d.quarter` 分組。' },
          { sql: sql`SELECT s.region AS region, d.quarter AS quarter, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region, d.quarter
UNION ALL
SELECT s.region, '小計', SUM(f.revenue)
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region;`, why: '少了最後的 `ORDER BY`：`UNION ALL` 只是把第二段接在第一段後面，三列小計全部排在最後，不在各自區域的下面。每一列都對，但順序不對。' },
          { sql: sql`SELECT s.region AS region, d.quarter AS quarter, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.region, d.quarter
UNION ALL
SELECT '小計', d.quarter, SUM(f.revenue)
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
GROUP BY d.quarter
ORDER BY region, quarter;`, why: '小計上捲錯了維度：第二段依季分組，算出的是「每一季全公司的合計」，不是「每個區域整個上半年的合計」。題目的小計是把季上捲掉、保留區域。' },
        ],
      },
      {
        id: 'ex-mis11-drill', title: '下鑽到門市：南區每家門市的營收',
        statement: '依區域上捲時南區的營收最低。往下鑽到門市層級：列出南區（`dim_store.region` 是 `\'南區\'`）的每一家門市（`store`）與它上半年的營收合計。維度表裡還沒有任何銷售的門市也要列出，營收寫 0（不是 NULL）。兩欄依序是門市與營收，順序不拘。',
        dataset: 'warehouse', hidden: ['warehouse-b'], ordered: false,
        starter: sql`SELECT s.store, ... AS revenue
FROM dim_store s
...
WHERE s.region = '南區'
GROUP BY s.store_key, s.store;`,
        hints: [
          '要列出「維度表裡的每一家門市」，就從 `dim_store` 出發，`LEFT JOIN fact_sales f ON f.store_key = s.store_key`。內部合併會讓沒有銷售的門市整組消失。',
          '沒有銷售的門市，`SUM(f.revenue)` 是 NULL：用 `COALESCE(SUM(f.revenue), 0)` 換成 0。',
          '條件 `s.region = \'南區\'` 篩選的是維度表的欄位，放在 `WHERE` 不會把 LEFT JOIN 補上的列去掉；不要用 `store_key` 的值挑門市，隱藏檢查的資料裡鍵不一樣。',
        ],
        solution: sql`SELECT s.store, COALESCE(SUM(f.revenue), 0) AS revenue
FROM dim_store s
LEFT JOIN fact_sales f ON f.store_key = s.store_key
WHERE s.region = '南區'
GROUP BY s.store_key, s.store;`,
        alternatives: [
          sql`SELECT s.store,
  (SELECT COALESCE(SUM(f.revenue), 0) FROM fact_sales f WHERE f.store_key = s.store_key) AS revenue
FROM dim_store s
WHERE s.region = '南區';`,
          sql`SELECT s.store, IFNULL(SUM(f.revenue), 0) AS revenue
FROM fact_sales f
RIGHT JOIN dim_store s ON s.store_key = f.store_key
WHERE s.region = '南區'
GROUP BY s.store
ORDER BY revenue DESC;`,
        ],
        mistakes: [
          { sql: sql`SELECT s.store, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
WHERE s.region = '南區'
GROUP BY s.store;`, why: '內部合併：安平店在事實表沒有任何一列，整組消失，結果只剩鳳山店。要列出維度表的每一個成員，從維度表 `LEFT JOIN` 事實表。' },
          { sql: sql`SELECT s.store, SUM(f.revenue) AS revenue
FROM dim_store s
LEFT JOIN fact_sales f ON f.store_key = s.store_key
WHERE s.region = '南區'
GROUP BY s.store_key, s.store;`, why: '`LEFT JOIN` 對了，安平店也出現了，但它的營收是 NULL 而不是 0：沒有任何列可以加總時，`SUM` 回傳 NULL。用 `COALESCE(SUM(f.revenue), 0)`。' },
          { sql: sql`SELECT s.store, COALESCE(SUM(f.revenue), 0) AS revenue
FROM dim_store s
LEFT JOIN fact_sales f ON f.store_key = s.store_key
WHERE s.store_key IN (5, 6)
GROUP BY s.store_key, s.store;`, why: '用代理鍵挑門市。練習場的南區剛好是 5 號與 6 號，可見的檢查會通過；隱藏檢查的資料裡門市鍵是 11 到 16，這個條件一家都選不到。用維度的屬性 `region` 篩選。' },
        ],
      },
    ],
  },
  er: {
    diagrams: [
      {
        id: 'er-pos-oltp', title: 'ER 圖：POS 交易資料庫（OLTP，簡化）',
        description: '正規化的交易綱要：一家門市開立零或多張訂單；一張訂單包含一或多筆明細，明細是弱實體（明細序號只在同一張訂單裡唯一）；每筆明細恰好是一項商品。',
        model: {
          entities: [
            { id: 'store', name: '門市', attributes: [{ name: '門市代碼', key: true }, { name: '門市名稱' }, { name: '地址' }] },
            { id: 'order', name: '訂單', attributes: [{ name: '訂單編號', key: true }, { name: '結帳時間' }, { name: '付款方式' }] },
            { id: 'line', name: '訂單明細', weak: true, attributes: [{ name: '明細序號', key: true }, { name: '杯數' }, { name: '甜度' }, { name: '冰塊' }] },
            { id: 'product', name: '商品', attributes: [{ name: '商品代碼', key: true }, { name: '品名' }, { name: '單價' }] },
          ],
          relationships: [
            { id: 'issues', name: '開立', a: 'store', b: 'order', aToB: '0..N', bToA: '1..1' },
            { id: 'contains', name: '包含', a: 'order', b: 'line', aToB: '1..N', bToA: '1..1', identifying: true },
            { id: 'ordered', name: '點了', a: 'line', b: 'product', aToB: '1..1', bToA: '0..N' },
          ],
        },
        at: { store: [0, 0], order: [1, 0], line: [2, 0], product: [2, 1] },
      },
      {
        id: 'er-star-sales', title: 'ER 圖：銷售的星狀綱要（資料倉儲）',
        description: '中間的銷售事實記錄兩個度量（杯數、營收）；日期、門市、商品三個維度各對應零或多筆銷售事實，每筆銷售事實恰好對應一個日期、一家門市、一項商品。維度的階層（月 → 季、門市 → 城市 → 區域、商品 → 類別）都放在同一張維度表裡。',
        model: {
          entities: [
            { id: 'date', name: '日期', attributes: [{ name: '日期鍵', key: true }, { name: '月' }, { name: '月份名稱' }, { name: '季' }] },
            { id: 'store', name: '門市', attributes: [{ name: '門市鍵', key: true }, { name: '門市名稱' }, { name: '城市' }, { name: '區域' }] },
            { id: 'sales', name: '銷售事實', attributes: [{ name: '銷售編號', key: true }, { name: '杯數' }, { name: '營收' }] },
            { id: 'product', name: '商品', attributes: [{ name: '商品鍵', key: true }, { name: '品名' }, { name: '類別' }, { name: '單價' }] },
          ],
          relationships: [
            { id: 'on-date', name: '發生在', a: 'sales', b: 'date', aToB: '1..1', bToA: '0..N' },
            { id: 'at-store', name: '來自', a: 'sales', b: 'store', aToB: '1..1', bToA: '0..N' },
            { id: 'of-product', name: '賣出', a: 'sales', b: 'product', aToB: '1..1', bToA: '0..N' },
          ],
        },
        at: { date: [1, 0], store: [0, 1], sales: [1, 1], product: [2, 1] },
      },
    ],
    exercises: [
      {
        id: 'ex-mis11-star', title: '設計星狀綱要：島嶼書店的網路銷售',
        statement: '島嶼書店要替網路書店的銷售建一個資料倉儲，分析哪些分類的書在哪些縣市、哪幾個月賣得好。請把需求畫成星狀綱要。每一筆銷售是「一張訂單裡的一種書」，以明細編號識別，記錄本數與實收金額（扣掉折扣之後的金額）。書以 ISBN 識別，記錄分類（文學、商業、童書等）；分類直接記在書上，不另外建表。日期以日期鍵識別，記錄月份。會員以會員編號識別，記錄所在縣市；網路書店只賣給登入的會員。每一筆銷售恰好是某一天、某一種書、某一位會員；一種書、一天、一位會員都可能有零到多筆銷售（有些書還沒有賣出過）。',
        terms: [
          { id: 'sale', label: '銷售' }, { id: 'line-id', label: '明細編號' }, { id: 'copies', label: '本數' }, { id: 'amount', label: '實收金額' },
          { id: 'book', label: '書' }, { id: 'isbn', label: 'ISBN' }, { id: 'category', label: '分類' },
          { id: 'date', label: '日期' }, { id: 'date-key', label: '日期鍵' }, { id: 'month', label: '月份' },
          { id: 'member', label: '會員' }, { id: 'member-id', label: '會員編號' }, { id: 'county', label: '縣市' },
          { id: 'sold', label: '賣出' }, { id: 'on', label: '發生在' }, { id: 'buys', label: '購買' },
        ],
        answer: {
          sale: { role: 'entity' }, 'line-id': { role: 'attribute', of: 'sale', key: true },
          copies: { role: 'attribute', of: 'sale' }, amount: { role: 'attribute', of: 'sale' },
          book: { role: 'entity' }, isbn: { role: 'attribute', of: 'book', key: true }, category: { role: 'attribute', of: 'book' },
          date: { role: 'entity' }, 'date-key': { role: 'attribute', of: 'date', key: true }, month: { role: 'attribute', of: 'date' },
          member: { role: 'entity' }, 'member-id': { role: 'attribute', of: 'member', key: true }, county: { role: 'attribute', of: 'member' },
          sold: { role: 'relationship', a: 'sale', b: 'book', aToB: '1..1', bToA: '0..N' },
          on: { role: 'relationship', a: 'sale', b: 'date', aToB: '1..1', bToA: '0..N' },
          buys: { role: 'relationship', a: 'sale', b: 'member', aToB: '1..1', bToA: '0..N' },
        },
        termHints: {
          sale: '它是要量測、要加總的業務事件，每一筆都要分別記錄。它有自己的識別方式嗎？',
          'line-id': '它識別的是哪一個東西？兩筆不同的銷售會有相同的值嗎？',
          copies: '它是一筆銷售的量測值，還是一種書固定的特性？同一種書每次賣出的本數一樣嗎？',
          amount: '扣掉折扣之後的金額，會不會因為每一次銷售而不同？它屬於書，還是屬於某一筆銷售？',
          book: '它是描述銷售「賣了什麼」的維度。有很多種書、需要分別記錄嗎？有能識別它的屬性嗎？',
          isbn: '它描述哪一個東西？能唯一識別嗎？',
          category: '情境說分類直接記在哪裡？星狀綱要的維度表會把階層的上層也放在同一張表。',
          date: '它是描述銷售「什麼時候」的維度，倉儲用自己的鍵識別它。',
          'date-key': '它識別的是哪一個維度？',
          month: '月份描述的是哪一天屬於哪個月，還是某一筆銷售？上捲到月時，要從哪一張表找到它？',
          member: '它是描述銷售「賣給誰」的維度。有很多位、需要分別記錄嗎？',
          'member-id': '它識別的是哪一個東西？',
          county: '縣市描述的是會員住在哪裡，還是某一筆銷售？',
          sold: '連接哪兩個實體？分別問：一筆銷售最少、最多是幾種書？一種書最少、最多有幾筆銷售（有些書還沒賣出）？',
          on: '一筆銷售發生在幾天？一天可以沒有銷售嗎？',
          buys: '網路書店只賣給登入的會員：一筆銷售最少、最多對應幾位會員？一位會員可以還沒買過嗎？',
        },
        hints: [
          '先找出事實：要被加總的數字（本數、實收金額）屬於哪一個業務事件？那個事件就是中間的事實實體。',
          '再找出描述事件的「何時、什麼、賣給誰」，各是一個維度實體；每個維度用自己的鍵識別，維度的其他特性（分類、月份、縣市）是它的屬性。',
          '事實與每個維度之間都是一對多：每筆銷售恰好對應一個日期、一種書、一位會員；每個維度可以有零到多筆銷售。',
        ],
        explanation: '本數與實收金額是要加總的度量，屬於「銷售」這個事件，所以銷售是中間的事實實體，以明細編號識別，粒度是一張訂單裡的一種書。書、日期、會員是三個維度，各以 ISBN、日期鍵、會員編號識別；分類、月份、縣市分別是它們的屬性，上捲到分類、月份或縣市時從維度表取得，不放進事實。每筆銷售恰好一種書、一天、一位會員（1..1），每個維度可以有零到多筆銷售（0..N），三個關係都是一對多，畫出來就是以銷售為中心的星形。實收金額會因折扣而不同，所以是銷售的度量，不是書的屬性；分類若另建成實體並和書相連，就成了雪花綱要。',
        at: { date: [1, 0], book: [0, 1], sale: [1, 1], member: [2, 1] },
        mistakes: [
          { roles: { category: { role: 'entity' } },
            why: '把分類拆成另一個實體：那是把維度再正規化的雪花綱要，查詢要多接一張表。情境要求星狀綱要、分類直接記在書上，分類是「書」這個維度的屬性。' },
          { roles: { amount: { role: 'attribute', of: 'book' } },
            why: '把實收金額放在書上：同一種書每次賣出的折扣不同，實收金額是每一筆銷售的量測值，要放在事實裡才能依日期、會員加總。書的屬性只能放固定的特性，例如分類。' },
          { roles: { month: { role: 'attribute', of: 'sale' } },
            why: '把月份放進事實：月份描述的是日期，屬於日期維度。事實只放度量與指向維度的關係；上捲到月時，從日期維度取得月份。' },
          { roles: { sold: { role: 'relationship', a: 'sale', b: 'book', aToB: '1..N', bToA: '0..N' } },
            why: '讓一筆銷售對應好幾種書：粒度是「一張訂單裡的一種書」，每一筆銷售恰好一種書。一筆對應多種書時，本數與實收金額就分不出是哪一種書的，無法依分類加總。' },
          { roles: { buys: { role: 'relationship', a: 'sale', b: 'member', aToB: '0..1', bToA: '0..N' } },
            why: '讓銷售可以沒有會員：網路書店只賣給登入的會員，每一筆銷售恰好一位會員（1..1）。允許 0 會讓依縣市加總時出現不屬於任何縣市的銷售。' },
        ],
      },
    ],
  },
};
