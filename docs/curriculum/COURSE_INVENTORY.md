# 課程盤點（Phase 0，2026-11-20）

> 以 `origin/main` `36a8343` 的 Repository 實際資料重新核對（`src/content/world` 的目錄、`src/content/curriculum` 的課綱與內容），不沿用舊報告的數字。分支 `courses/batch-1`，worktree `../logic-island-courses`。

> **第一批之後（2026-11-20）**：PL01–PL05 發布，已發布 **85**、規劃中 **435**（CS 85／160；PL 5/20，程式語言島從「規劃中」變成「部分開放」）。
> **第二批之後（2026-11-20）**：PL06–PL10 發布，已發布 **90**、規劃中 **430**（CS 90／160；PL 10/20，地景仍為規劃中）。
> **SA-1 之後（2026-12-04）**：系統分析與設計島開放 SA01–SA05（系統開發生命週期、開發方法論、可行性分析與系統提案、需求擷取、需求規格與使用者故事；新能力 `case-analysis` 的引擎階段 CA1–CA3：分類、排序、矩陣、決策表與數值題，答案由情境的資料算出；`case-analysis` 與 `requirements-board` 活動改為已實作）；SA06–SA20 等 `model-diagram` 與產品負責人的決定；已發布 **279**、規劃中 **241**（CS 125／160）。
> **MIS-1 之後（2026-12-04）**：管理資訊系統島開放 MIS01–MIS03（資訊系統與組織、資訊系統的類型、資訊系統策略與競爭優勢；沿用 `case-analysis` 的引擎階段 CA1、CA2，沒有新的能力、活動或階段），程式與資訊群島八座島都已開放；MIS04 起等產品負責人對流程圖的決定（MIS0 §9.1 第 1 項），MIS06 起另等 CA7–CA11；已發布 **282**、規劃中 **238**（CS 128／160）。
> **MIS-2 之後（2026-12-06）**：管理資訊系統島再發布 MIS04–MIS05（業務流程管理與改善、IT 基礎建設與雲端服務；沿用 `case-analysis` 的引擎階段 CA1、CA2，沒有新的能力、活動或階段）；MIS04 依產品負責人的決定（MIS0 §9.1a）以有泳道欄的步驟表發布、沒有 BPMN 圖，補圖是追蹤中的後續工作；MIS06 起等 CA7–CA11；已發布 **284**、規劃中 **236**（CS 130／160）。
> **SA-2a 之後（2026-12-06）**：系統分析與設計島再發布 SA06（使用案例建模；新能力 `model-diagram` 的引擎階段 MD1：以結構化編輯器畫使用案例圖、依規則檢查，使用案例描述沿用 `case-analysis` 的 CA1；`uml-designer` 活動改為已實作）；依產品負責人的決定（SA0 §14.1a）沒有畫布或拖曳，課文與規則訊息區分「UML 的規定」與「本課的規則」；SA07 起等 MD2–MD4；已發布 **285**、規劃中 **235**（CS 131／160）。
> **UI-1 之後（2026-12-06）**：UI 設計島開放 UI01–UI04（介面設計是什麼：好介面的判準、視覺層級：大小、對比、位置、格式塔原則與分組、間距與節奏：4／8 pt 系統；`web-code` 的入門設計控制面板 W18 與設計量測 W15、W16，檢查標出 A 標準、B 本課規範、C 設計指引，UI01–UI03 另有 † 的個案分析練習），數位設計群島第一座開放的島，`visual-hierarchy` 活動改為已實作；UI-2 的 UI07 等 W18 的關鍵字控制項，UI08 起等 CA4、W17；已發布 **289**、規劃中 **231**（設計 4／56）。
> **UI-2a 之後（2026-12-06）**：UI 設計島再發布 UI05–UI06（版面格線與對齊、字體排印：字級、行高、行長；沿用 `web-code` 的設計控制面板 W18 與設計量測 W16、預覽寬度與 `resize` W7，UI05 是第一堂用中階面板的課：只用控制項作答，產生的 CSS 每條宣告註明來自哪個控制項；沒有新的能力、活動、控制項或階段，兩堂都沒有 † 的個案分析練習），新增單元「格線與字體排印」；依編號順序發布，UI07 等 W18b 的關鍵字控制項，UI10 等 CA4，UI12 等 W17；已發布 **291**、規劃中 **229**（設計 6／56）。
> **UI-2b 之後（2026-12-07）**：UI 設計島再發布 UI07–UI09（中文與多語排版、色彩基礎：色相、明度、彩度、色彩系統與語意色；沿用 `web-code` 的設計控制面板 W18 與設計量測 W15、W16，UI07 是第一堂用 W18b 關鍵字控制項的課（字體堆疊與換行屬性，入門＋中階），以 `box` 的 `op`（W9）量價格與長網址；UI08 是入門面板的 HSL，UI09 有入門與中階面板的色階與語意色；沒有新的能力、活動、控制項或階段，三堂都沒有 † 的個案分析練習，UI08 的 † 要 CA4、沒有撰寫），UI07 加入「格線與字體排印」，新增單元「色彩與對比」；依編號順序發布，UI10 等 CA4，UI11 已撰寫、排在 UI10 之後，UI12 等 W17；已發布 **294**、規劃中 **226**（設計 9／56）。
> **UI-3 之後（2026-12-07）**：UI 設計島再發布 UI10–UI11（對比與可讀性：WCAG 對比、圖示與圖像）。UI10 是第一堂以 `case-analysis` 為主的 UI 課：CA4 的對比查詢出相對亮度、對比率、一般與大型文字的 AA／AAA 等級與「保留色相、明度改動最小的合格修正」的題目，情境表格的顏色欄畫裝飾用的色塊，數字接受無條件捨去與四捨五入、等級以精確的比值判斷；它的 † 是 `web-code` 的頁面與入門面板練習。UI11 是入門＋中階面板（一組圖示的尺寸與筆畫、只有圖示的按鈕的名稱、看得見的文字、圖示的對比），加上 † 的個案分析練習（CA1：哪些圖示需要文字、圖片的替代文字是哪一種）。沒有新的能力、活動、控制項或引擎階段（CA4 是 UI-3 先建好的引擎階段，這一批只做整合）；UI10 加入「色彩與對比」，新增單元「圖示、狀態與主題」；`/learn/color-contrast` 列出 UI08–UI10 三個已發布的連結（UI13 仍是規劃中）。依編號順序發布，UI12–UI14 在 UI-4、UI15 在 UI-5；已發布 **296**、規劃中 **224**（設計 11／56）。
> **UI-4 之後（2026-12-07）**：UI 設計島再發布 UI12–UI14（元件狀態：懸停、焦點、停用、錯誤；深色模式與主題；資料密集介面：表格與儀表板）。三堂都宣告中階與進階面板，是第一批可以直接修改產生的 CSS 的課（W18 `advanced`：手寫之後控制項停用，「回到控制項」放棄手寫的修改）。UI12 是第一堂用 W17 強制狀態的已發布課：狀態切換器在預覽上方強制滑過、鍵盤焦點與按下，檢查以 `state` 步驟強制狀態再量（按鈕的狀態、兩種背景上的焦點外框、停用、唯讀與錯誤的欄位）；UI13 的頁面有自己的「深色模式」按鈕，練習的檢查以 `click` 步驟先切到深色主題再量文字對比、表面亮度的順序與深色主題的品牌藍；UI14 量數字欄靠右與等寬數字、密集與舒適的列高、灰色小字的對比與儀表板的層級，分店比較表在 320 與 600px 預覽，加上 † 的個案分析練習（CA1：表格、圖還是單一 KPI）。沒有新的能力、活動、控制項或引擎階段；UI12、UI13 加入「圖示、狀態與主題」，新增單元「資料密集介面與綜合專題」；`/learn/color-contrast` 列出 UI08–UI10 與 UI13 四個已發布的連結。依編號順序發布，UI15 在 UI-5；已發布 **299**、規劃中 **221**（設計 14／56）。
> **UI-5 之後（2026-12-07）**：UI 設計島發布 UI15（UI 設計島綜合專題：重新設計一個畫面，110 分，進階），**UI 設計島 15 堂全部開放**（島嶼由部分開放變成已開放；數位設計群島仍是部分開放，其他三座島規劃中）。UI15 是綜合專題：互動視覺化「五個關卡」（`challenge-stages`，與各島的綜合挑戰共用）列出評估與修正、格線與間距、字體、色彩對比與深色、狀態的目標與用到的課；每一關是一個設計練習（前三關中階、後兩關進階，用到 W4、W7、W15–W18：`resize`、強制狀態、`click` 切到深色），頁面已寫進前幾關的參考結果；† 的個案分析練習（CA1）是設計說明：評估紀錄的分類與「改動 × 原則」的矩陣。沒有新的能力、活動、控制項或引擎階段；UI15 加入「資料密集介面與綜合專題」（UI14–UI15）。`island-capabilities.json` 的 `ui-design` 改為 `ready`；已發布 **300**、規劃中 **220**（設計 15／56）。
> **IXD-0 之後（2026-12-07）**：互動設計島準備撰寫（登錄為 prepared、前綴 IXD，IXD01–IXD05 有 `IXD_SHAPES` 的列：沿用 UI 的 `web-code` 面板與 W5、W15、W16 的檢查，配 `case-analysis` 的 CA1、CA2；IXD03 以個案為主，頁面只有範例）。沒有發布任何課，沒有新的能力、活動或引擎階段，世界地圖上仍是規劃中；學習定位（D1）與 IXD11 的減少動態（D2）仍待產品負責人決定，列是以 D1 建議預設為前提的暫定版本，D1 決定之前不寫課（[IXD0_INTERACTION_DESIGN_CAPABILITY](IXD0_INTERACTION_DESIGN_CAPABILITY.md) §2）。已發布 **300**、規劃中 **220** 不變（設計 15／56）。
> **UI 最終驗收與 IXD-1 規劃（2026-12-07）**：UI01–UI15 在 Production（main `4907974`）通過最終驗收，UI 設計島在已核准的範圍內完成（[UI_DESIGN_ISLAND](UI_DESIGN_ISLAND.md)〈完成報告與 Production 最終驗收〉、證據 [ui-acceptance](../planning/evidence/ui-acceptance/README.md)）。IXD01–IXD03 不需要 HTML 層級的修改，改為不等 D1 先寫（IXD-1a）；IXD04、IXD05 仍等 D1（IXD-1b），D1、D2 仍待產品負責人決定（[IXD1_LESSON_MATRIX](IXD1_LESSON_MATRIX.md)）。已發布 **300**、規劃中 **220** 不變。
> **IXD-1a 之後（2026-12-07）**：互動設計島開放 IXD01–IXD03（可供性、訊號與回饋、心智模型與一致性、原型：低擬真與高擬真；三堂都是入門、50 分），數位設計群島第二座開放的島（部分開放）。IXD01、IXD02 以 `web-code` 的入門設計控制面板（W18）與設計檢查（W15、W16，標出 A 標準、B 本課規範、C 設計指引）為主，檢查多半先 `click`（W1）或強制狀態（W17，IXD01 的加入書單）再量，並各有兩個 `case-analysis` 的個案分析練習（CA1）；IXD03 以 `case-analysis` 為主（CA1、CA2：選擇題、決策表、排序、矩陣與分類），`web-code` 只放兩個固定頁面。學習者不改 HTML、不寫 CSS，三堂在 D1 的兩個選項下都成立；沒有新的能力、活動、控制項或引擎階段，引擎沒有修改；`IXD_SHAPES` 的 IXD02 列撰寫時加上 W1、W5、W15；新增單元「可供性、心智模型與原型」；`island-capabilities.json` 的 `interaction-design` 改為 `missing`（和 UI 設計島在 UI-1 到 UI-4 一樣：IXD04、IXD05 等 D1，IXD06 之後還沒有 `IXD_SHAPES` 的列，用 `ready` 或 `prepared` 會讓進度佇列把 IXD04 列成下一批），`mapState` 仍是 planned。IXD04、IXD05 仍等 D1（IXD-1b）；已發布 **303**、規劃中 **217**（設計 18／56）。
>
> **IXD-1b 準備（2026-12-08）**：負責人核准 D1（IXD 的學習者可以在漸進的模式下修改 HTML）與 D2（IXD11 跟隨系統的減少動態偏好，加上頁面層級的模擬）。新增 W18c（進階模式的 HTML 片段：學習者修改小頁面的 `index.html`，樣式與指令稿固定，沙箱不變）；IXD04–IXD14 都有了 `IXD_SHAPES` 的列；`island-capabilities.json` 的互動設計島改為 `ready`。沒有發布新課，仍是 303／520。見 [IXD2_CURRICULUM_AUDIT](IXD2_CURRICULUM_AUDIT.md)。
>
> **IXD-1b 之後（2026-12-08）**：互動設計島再發布 IXD04–IXD05（錯誤預防與錯誤訊息，60 分；表單設計，55 分；兩堂都是中級），互動設計島的第一批中級課，也是第一批用到進階 HTML 片段（W18c）的課。每一堂有三個設計練習：入門面板與中階面板各一個，只用控制項作答（IXD04 的「復原」以 W17 強制鍵盤焦點再量，IXD05 在 1280 與 360px 量一欄與標籤的位置）；進階的練習（`ixd04-x-message-markup`、`ixd05-x-markup`）只改 `index.html`，`style.css` 與 `script.js` 標示為固定：IXD04 改寫數量的錯誤訊息並以 `aria-describedby` 連到欄位，IXD05 補上電子郵件的標籤與欄位種類、以 `<fieldset>`／`<legend>` 把場次包成有名稱的群組、把「選填」寫進標籤。兩堂各有兩個 `case-analysis` 的個案分析練習（IXD04：依本課的決策表選保護方式（CA2）、八則錯誤訊息的分類（CA1）；IXD05：十一個欄位的必填、選填或拿掉（CA1）、依決策表選第一次檢查的時機（CA2））。沒有新的能力、活動、控制項或引擎階段，引擎沒有修改；兩堂的 `IXD_SHAPES` 列沒有改；新增單元「錯誤預防與表單」。已發布 **305**、規劃中 **215**（設計 20／56）。
>
> **IXD-2 之後（2026-12-08）**：互動設計島再發布 IXD06–IXD10（載入、空狀態與進度，50 分；導覽模式，50 分；無障礙原則：POUR 與 WCAG，55 分；鍵盤與螢幕閱讀器的使用情境，60 分；目標尺寸、Fitts 定律與手勢設計，50 分；五堂都是中級）。IXD06、IXD07、IXD09 和 IXD04、IXD05 一樣有入門面板、中階面板與進階的 HTML 片段（W18c）三個設計練習：IXD06 量載入中的骨架與 `aria-busy`、空狀態的下一步，進階的練習（`ixd06-x-export`）替匯出補上進度條的角色與名稱、`status` 的狀態訊息與可以用鍵盤按的「取消匯出」；IXD07 量 `aria-current` 與不只靠顏色的目前位置、麵包屑的分隔符號，進階的練習（`ixd07-x-menu-markup`）讓手機版的「選單」成為帶 `aria-expanded` 的原生按鈕；IXD09 以 W17 強制鍵盤焦點量焦點的順序與外框、「跳至主要內容」，進階的練習（`ixd09-x-cart`）修好購物車的焦點順序、跳轉與原生按鈕。IXD08 以 `case-analysis` 為主（和 IXD03 一樣）：走查問題歸到 POUR（CA1）、補完 WCAG 等級的決策表（CA2）、排出修正順序，另有訂單狀態不只靠顏色的入門面板與購物車圖示按鈕的 W18c 練習（`ixd08-x-markup`）。IXD10 只有入門與中階面板（在 360px 量五顆星至少 24×24（A，WCAG 2.5.8）與 44×44、相隔 8px（B），中階的練習在向左滑之外補上看得見的「刪除」，同樣量 44×44 與 8px（B）），個案分析練習是 Fitts 定律的 D/W 計算（CA7 的表格）與手勢的分類（CA1）。每一堂都有兩到三個個案分析練習。沒有新的能力、活動、控制項或引擎階段，引擎沒有修改；五堂的 `IXD_SHAPES` 列沒有改；新增單元「載入、空狀態與導覽」（IXD06–IXD07）與「無障礙、鍵盤與觸控」（IXD08–IXD10）。互動設計島 10／14 堂開放，仍是部分開放。已發布 **310**、規劃中 **210**（設計 25／56）。
>
> **IXD-3 之後（2026-12-08）**：互動設計島再發布 IXD11–IXD13（動效：時間、緩動與減少動態，55 分，中級；原型測試與迭代，60 分，進階；介面文案與微文案，50 分，中級）。IXD11 是第一堂照負責人核准的 D2 寫的課：入門與中階面板（購物車抽屜的時間、緩動與減少的版本；加入購物車的文字訊息（`role="status"`）與數字的跳動），每個會動的頁面預設跟隨系統的 `prefers-reduced-motion`，同一組減少的規則再寫在 `:root[data-motion="reduce"]` 底下，預覽裡有標籤的原生選單「動態」（跟隨系統（預設）／模擬減少動態）、「重設為跟隨系統」與「不會改變作業系統的設定」的說明，模擬只能加上減少；個案分析練習是八個動效的分類（CA1）、依決策表的選擇題與補完減少動態的決策表（CA2）。IXD12 以 `case-analysis` 為主（和 IXD03 一樣）：兩個固定的結帳原型頁面（沒有模式、面板與頁面練習），五個個案分析練習（第一輪觀察的分類、迭代紀錄的排序、成功率與任務時間（CA7 的表格）、兩張長條圖的判讀（CA8）、週報每一句話資料支不支持）。IXD13 以 `case-analysis` 為主（和 IXD08 一樣）：刪除書單對話框的固定頁面、改寫「取消訂單」按鈕與對話框的進階 HTML 片段（W18c，`ixd13-x-cancel-order`），四個個案分析練習（按鈕文字的分類、照用語表改寫八處的矩陣、依語氣決策表的選擇題、補完語氣的決策表）。沒有新的能力、活動、控制項或引擎階段，引擎沒有修改；三堂的 `IXD_SHAPES` 列沒有改；新增單元「動效、原型測試與介面文案」（IXD11–IXD13）。互動設計島 13／14 堂開放，仍是部分開放。已發布 **313**、規劃中 **207**（設計 28／56）。
>
> **FE-5 之後（2026-12-04）**：前端開發島 FE14–FE15 發布（串流 UI 與 AI 介面、綜合專題：Next.js 應用；`web-code` 能力新增引擎階段 W14b：每次呼叫不同的回答、串流狀態檢查、站內普通 `<a>` 的整頁載入）；**前端開發島 15 堂全部完成**，網頁與應用開發群島 55 堂全部開放；已發布 **274**、規劃中 **246**。
>
> **FE-4 之後（2026-12-04）**：前端開發島 FE10–FE13 發布（Next.js App Router 的路由與版面、Server／Client Components 與渲染策略、前端測試、可存取的元件實作；`web-code` 能力新增引擎階段 W14：Next.js App Router 的明說模型與串流回應）；已發布 **272**、規劃中 **248**。
>
> **FE-3 之後（2026-12-04）**：前端開發島 FE08–FE09 發布（Effect 與資料取得、狀態管理與資料流；`web-code` 能力新增引擎階段 W13：框架裡的測試執行器）；已發布 **268**、規劃中 **252**。
>
> **FE-2 之後（2026-12-04）**：前端開發島 FE04–FE07 發布（模組與建置工具、React 元件與 JSX、Props 與 State、事件／表單與受控元件；`web-code` 能力新增引擎階段 W12：ES 模組、TSX 與 React）；已發布 **266**、規劃中 **254**。
>
> **FE-1 之後（2026-11-23）**：前端開發島開放 FE01–FE03（為什麼需要框架與元件、TypeScript 基礎型別、TypeScript 介面／聯集與泛型；`web-code` 能力新增 TypeScript 頁面與由編譯器回答的 `types` 檢查）；已發布 **262**、規劃中 **258**。
>
> **KUB-5 之後（2026-11-24）**：Kubernetes 與可靠性工程島綜合專題 KUB15 發布，全島 15／15 完成；已發布 **259**、規劃中 **261**。
>
> **KUB-4 之後（2026-11-24）**：Kubernetes 與可靠性工程島 KUB11–KUB14 發布（KUB11 滾動更新與回滾在終端機的模擬叢集；KUB12 叢集監控、KUB13 可觀測性：指標、日誌與追蹤、KUB14 SLI、SLO 與 SLA 是 `devops-explorer` 的 `monitoring-dashboard`，新階段 D5 traces 與 D6 slo，KUB12 加上終端機）；已發布 **258**、規劃中 **262**。
>
> **KUB-3 之後（2026-11-24）**：Kubernetes 與可靠性工程島 KUB08–KUB10 發布（終端機引擎階段 E38 kube-storage、E39 helm 與 E40 autoscaling：Persistent Volume 與有狀態應用、Helm 套件管理、自動擴展）；已發布 **254**、規劃中 **266**。
>
> **KUB-2 之後（2026-11-24）**：Kubernetes 與可靠性工程島 KUB05–KUB07 發布（終端機引擎階段 E35 kube-net、E36 kube-config 與 E37 ingress：Service 與叢集 DNS、ConfigMap 與 Secret、Ingress 與 Gateway API；KUB07 加上 `network-protocol` 情境）；已發布 **251**、規劃中 **269**。
>
> **KUB-1 之後（2026-11-24）**：Kubernetes 與可靠性工程島開放 KUB01–KUB04（`terminal` 能力的模擬叢集，終端機引擎階段 E33 probes 與 E34 workloads；KUB02 加上 `network-protocol` 情境）；已發布 **248**、規劃中 **272**。
>
> **CICD-7 之後（2026-11-24）**：DevOps 與 CI/CD 島綜合專題 CICD15 發布，全島 15／15 完成；已發布 **244**、規劃中 **276**。
>
> **CICD-6 之後（2026-11-24）**：DevOps 與 CI/CD 島 CICD12–CICD14 發布（devops-explorer 的 D4 集中式日誌，加上終端機的回滾演練與事故演練）；已發布 **243**、規劃中 **277**。
>
> **CICD-5 之後（2026-11-24）**：DevOps 與 CI/CD 島 CICD09–CICD11 發布（E30 environments、E31 deploy-hosts，devops-explorer 的 D3 儀表板與告警；`monitoring-dashboard` 活動改為已實作）；已發布 **240**、規劃中 **280**。
>
> **CICD-4 之後（2026-11-24）**：DevOps 與 CI/CD 島 CICD06–CICD08 發布（終端機引擎階段 E29 artifacts：快取、產出物、runner 上的 Docker、secret 與 variable）；已發布 **237**、規劃中 **283**。
>
> **CICD-3 之後（2026-11-24）**：DevOps 與 CI/CD 島 CICD03–CICD05 發布（終端機引擎階段 E27 workflows 與 E28 actions：workflow 檔案與真的在模擬 runner 上執行的 run）；已發布 **234**、規劃中 **286**。
>
> **CICD-2 之後（2026-11-23）**：DevOps 與 CI/CD 島 CICD02 發布（終端機引擎階段 E25 git 與 E26 forge：真實的 git 物件與 gh、Pull Request、分支保護）；已發布 **231**、規劃中 **289**。
>
> **CICD-1 之後（2026-11-23）**：DevOps 與 CI/CD 島開放 CICD01（devops-explorer 能力，D1 部署紀錄與 DORA 指標；`deployment-simulator` 活動改為已實作）；已發布 **230**、規劃中 **290**。
>
> **DKR-6 之後（2026-11-23）**：Docker 容器島綜合專題 DKR15 發布，全島 15／15 完成；已發布 **229**、規劃中 **291**。
>
> **DKR-5 之後（2026-11-23）**：Docker 容器島 DKR12–DKR14 發布（引擎階段 E24 runtime：容器安全、除錯、健康檢查、資源限制與優雅關閉）；已發布 **228**、規劃中 **292**。
>
> **DKR-4 之後（2026-11-23）**：Docker 容器島 DKR09–DKR11 發布（引擎階段 E23 compose：Docker Compose、多階段建置與 Registry）；已發布 **225**、規劃中 **295**。
>
> **DKR-3 之後（2026-11-23）**：Docker 容器島 DKR07–DKR08 發布（引擎階段 E22 storage-net：Volume、bind mount 與容器網路）；已發布 **222**、規劃中 **298**（含同日 MOB-3 的 5 堂）。
>
> **MOB-3 之後（2026-11-23）**：MOB09–MOB12 與綜合專題 MOB13 發布，行動應用島 13/13 完成（`mapState` 維持 planned）；已發布 **220**、規劃中 **300**。
>
> **DKR-2 之後（2026-11-23）**：Docker 容器島 DKR05–DKR06 發布（引擎階段 E21 images：Dockerfile 建置、分層與建置快取）；已發布 **215**、規劃中 **305**。
>
> **MOB-2 之後（2026-11-23）**：行動應用島 MOB05–MOB08 發布（行動表單與虛擬鍵盤、安全區域與方向、原生／跨平台／PWA 的選擇、Manifest 與安裝）；已發布 **213**、規劃中 **307**。
>
> **DKR-1 之後（2026-11-23）**：Docker 容器島開放 DKR01–DKR04（terminal 能力，引擎階段 E20 containers）；已發布 **209**、規劃中 **311**（含同日 RWD-1 至 RWD-3、MOB-1 的 16 堂）。
>
> **MOB-1 之後（2026-11-23）**：行動應用島開放 MOB01–MOB04（行動情境與限制、行動 UI 模式、觸控目標與手勢、Pointer Events；`web-code` 能力新增指標步驟與觸控目標的至少／至多檢查）；已發布 **205**、規劃中 **315**。
>
> **RWD-3 之後（2026-11-23）**：RWD09–RWD11 與綜合專題 RWD12 發布，響應式設計島 12/12 完成（`mapState` 維持 planned）；已發布 **201**、規劃中 **319**。
>
> **RWD-2 之後（2026-11-23）**：響應式設計島 RWD05–RWD08 發布（CSS Grid 基礎與進階、Media Query 與斷點策略、Container Query）；已發布 **197**、規劃中 **323**。
>
> **RWD-1 之後（2026-11-23）**：響應式設計島開放 RWD01–RWD04（響應式原則與行動優先、viewport 與相對單位、Flexbox 基礎與進階；`web-code` 能力新增預覽寬度與 `resize` 步驟）；已發布 **193**、規劃中 **327**（含同日 GEN-1 的 2 堂）。
>
> **GEN-1 之後（2026-11-23）**：生成式 AI 島開放 GEN01–GEN02（llm-explorer，GEN02 另有 python-code）；已發布 **189**、規劃中 **331**（含同日 WEB-3 至 WEB-5）。
>
> **WEB-5 之後（2026-11-23）**：WEB14 與綜合專題 WEB15 發布，網頁基礎島 15/15 完成（`mapState` 維持 planned）；已發布 **187**、規劃中 **333**。
>
> **WEB-4 之後（2026-11-23）**：網頁基礎島 WEB11–WEB13 發布（fetch、JSON 與 API；瀏覽器儲存；語意 HTML 與 ARIA）；已發布 **185**、規劃中 **335**。
>
> **WEB-3 之後（2026-11-23）**：網頁基礎島 WEB08–WEB10 發布（JavaScript 與 DOM、事件與事件委派、非同步 JavaScript）；已發布 **182**、規劃中 **338**。
>
> **LLM-1 之後（2026-11-23）**：大型語言模型島開放 LLM01–LLM03（課程能力 LLM-0 的 llm-explorer：斷詞、取樣與 embedding 探索器，示意資料）；已發布 **179**、規劃中 **341**（含同日 WEB-1、WEB-2 的 7 堂）。
>
> **WEB-2 之後（2026-11-23）**：網頁基礎島 WEB05–WEB07 發布（CSS 選擇器與串接、盒模型、定位與堆疊）；已發布 **176**、規劃中 **344**。
>
> **WEB-1 之後（2026-11-23）**：網頁基礎島 WEB01–WEB04 發布（`web-code` 能力，WEB-0），網頁與應用開發群島第一次有已開放的課；已發布 **173**、規劃中 **347**。
>
> **SRV-5 之後（2026-11-22）**：SRV14 綜合專題發布，網路與伺服器島 14/14 完成（`mapState` 維持 planned）；已發布 **169**、規劃中 **351**。
>
> **SRV-4 之後（2026-11-22）**：網路與伺服器島 SRV11–SRV13 發布（引擎階段 E18 HTTP 快取與 CDN、E19 網路診斷工具）；已發布 **168**、規劃中 **352**。
>
> **SRV-3 之後（2026-11-22）**：網路與伺服器島 SRV07–SRV10 發布（引擎階段 E15 反向代理與負載平衡、E16 主機防火牆、E17 SSH 通道）；已發布 **165**、規劃中 **355**。
>
> **SRV-2 之後（2026-11-22）**：網路與伺服器島 SRV04–SRV06 發布（引擎階段 E13 TLS 憑證、E14 nginx）；已發布 **161**、規劃中 **359**。
>
> **SRV-1 之後（2026-11-22）**：網路與伺服器島 SRV01–SRV03 發布（terminal 能力＋network-protocol 情境；引擎階段 E10 sockets、E11 DNS、E12 HTTP）；已發布 **158**、規劃中 **362**。
>
> **LNX-5 之後（2026-11-22）**：LNX15 綜合專題發布，Linux 系統島 15/15 完成（`mapState` 維持 planned）；已發布 **155**、規劃中 **365**。
>
> **LNX-4 之後（2026-11-22）**：Linux 系統島 LNX12–LNX14 發布（引擎階段 E7 SSH、E8 Bash 指令稿直譯器、E9 cron 與 systemd timer）；已發布 **154**、規劃中 **366**。
>
> **LNX-3 之後（2026-11-22）**：Linux 系統島 LNX08–LNX11 發布（引擎階段 E4 行程與訊號、E5 apt 套件、E6 systemd 與 journal）；已發布 **151**、規劃中 **369**。
>
> **LNX-2 之後（2026-11-22）**：Linux 系統島 LNX05–LNX07 發布（引擎階段 E2 管線與重新導向、E3 使用者與群組）；已發布 **147**、規劃中 **373**。
>
> **LNX-1 之後（2026-11-22）**：Linux 系統島 LNX01–LNX04 發布（`terminal` 能力，LNX-0；引擎階段 E1），系統與雲端工程群島第一次有已開放的課；已發布 **144**、規劃中 **376**。
>
> **AIF-5 之後（2026-11-22）**：AIF20 綜合專題發布，AI 基礎島 20/20 完成（`mapState` 維持 planned）；已發布 **140**、規劃中 **380**。
>
> **AIF-4 之後（2026-11-22）**：AI 基礎島 AIF16–AIF19 發布（馬可夫鏈與 HMM、決策理論、MDP、負責任的 AI）；已發布 **139**、規劃中 **381**。
>
> **AIF-3 之後（2026-11-22）**：AI 基礎島 AIF11–AIF15 發布（命題邏輯、一階邏輯、機率基礎、貝氏定理、貝氏網路）；已發布 **135**、規劃中 **385**。
>
> **AIF-2 之後（2026-11-22）**：AI 基礎島 AIF06–AIF10 發布（區域搜尋、minimax、alpha-beta、CSP、知識表示）；已發布 **130**、規劃中 **390**。
>
> **AIF-1 之後（2026-11-22）**：AI 基礎島 AIF01–AIF05 發布（`python-code` 能力，AIF-0），AI 群島第一次有已開放的課；已發布 **125**、規劃中 **395**。
>
> **CN-5 之後（2026-11-22）**：計算機網路島 20 堂全部發布（`network-protocol` 能力，CN-0；CN11、CN14、CN16、CN20 為四語程式課），學習路線 C（網路與系統）可完整學完；已發布 **120**、規劃中 **400**（CS 120／160；程式語言島與計算機網路島的地景仍為規劃中）。之後的數字以 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 與 [COURSE_PRODUCTION_PROGRESS](COURSE_PRODUCTION_PROGRESS.md) 為準。尚未實作的互動活動見 [INTERACTIVE_LAB_ROADMAP](INTERACTIVE_LAB_ROADMAP.md)。下面 §1–§5 保留 Phase 0 盤點當時的數字；之後的數字以產生的 [COURSE_PRODUCTION_PROGRESS](COURSE_PRODUCTION_PROGRESS.md) 為準。

## 1. 總數

5 個區域、29 座主題島（另有 1 座共用的互動實驗島）、520 堂課：**已發布 80、規劃中 440**。課程只有這兩種狀態（`contentStatusOf`：published、planned；「製作中」目前沒有任何課）。先前紀錄的 5 區域、29 島、520 課、80／440 經核對無誤。

| 區域 | 島數 | 已發布／總數 | 各島（已發布／總數） |
|---|---|---|---|
| 程式與資訊群島 cs | 8 | 80／160 | F 20/20、DS 20/20、AL 20/20、PL 0/20、DB 20/20、CN 0/20、SA 0/20、MIS 0/20 |
| AI 人工智慧群島 ai | 7 | 0／160 | AIF 0/20、ML 0/25、DL 0/25、LLM 0/25、GEN 0/20、AG 0/25、OPS 0/20 |
| 數位設計群島 design | 4 | 0／56 | UI 0/15、UX 0/15、IXD 0/14、DSY 0/12 |
| 網頁與應用開發群島 web | 4 | 0／55 | WEB 0/15、FE 0/15、RWD 0/12、MOB 0/13 |
| 系統與雲端工程群島 sys | 6 | 0／89 | LNX 0/15、DKR 0/15、SRV 0/14、CLD 0/15、CICD 0/15、KUB 0/15 |

## 2. 缺少教材與內容不完整的課

- **缺少教材**：440 堂規劃中的課只有大綱（標題、目標、概念、先修、活動），沒有頁面與連結。
- **已發布但不完整**：80 堂已發布的課全部有完整內容、測驗與練習，通過課綱驗證器與新的發布閘門（見規格 §6；以它們校準）。唯一的一致性缺口：**已發布的 DB16 以規劃中的 PL02 為先修**（另有 DB14～DB16 建議 PL09、PL13、PL14），學習者會被指向一堂還不存在的課。第一批寫完 PL02 即補上。

## 3. 教材架構（可重用的部分）

| 部分 | 位置 | 說明 |
|---|---|---|
| 課程大綱與順序 | `src/content/curriculum/lessons.ts` | 有內容的島（F、D、A、DB）的課；DB 與 PL 的大綱直接取自藍圖（`fromBlueprint`、`programFromBlueprint`） |
| 教材內容 | `src/content/curriculum/content/*.ts` | 每堂一個 `LessonContent`（段落、範例、測驗、練習、視覺化設定） |
| 課程能力 | `schema.ts` `LESSON_CAPABILITIES` | `program-code`、`sql`、`er-diagram`、`normalization`、`query-plan`、`transaction-timeline`、`driver-code`、`protocol-sequence`、`architecture-diagram`、`visualization` |
| 驗證 | `validateCurriculum`、`tests/curriculum*.test.ts`、`src/lib/curriculum/publish-gate.ts` | 欄位、順序、引用、最低數量；範例與練習實際執行（C++、Java、Python、JavaScript、SQL） |
| 共用視覺化 | `registry.ts`、`simulate.ts`、`simulate-algorithms.ts` | 變數、迴圈、陣列、函式呼叫、遞迴、各種資料結構與演算法的逐步 trace |
| 互動實驗（`/learn`） | `src/content/world/labs.ts` | 已實作：六個演算法實驗、色彩與無障礙、Flexbox、CSS Grid、Responsive Layout、Mobile Navigation、Linux Terminal；規劃中：Accessibility Checker、Embedding、Prompt、RAG、Docker、Network Request、CI/CD |
| 路由與導覽 | `src/app/curriculum/[slug]`、`src/lib/nav/site-nav.ts`、`/regions/[region]` | 已發布的課自動產生頁面與側欄連結；規劃中的課只顯示、不連結 |

## 4. 先修與跨島引用

- 先修（`prerequisites`）必須是已發布、而且排在前面的課；建議課（`recommended`）只是提示。
- 跨島、跨區域引用只指向較前面的區域或島（cs → ai → design → web；sys 依 P6 規則），避免循環。
- 有內容的島依世界目錄的順序排列：PL（CS 第 4 島）排在 DB（第 5 島）之前，DB16 → PL02 才合法。

## 5. 建議製作順序

1. **程式語言島 PL01–PL20**：先修只依賴已發布的基礎程式島，完全重用 `program-code`；同時補上 DB16 的先修缺口。（第一批 PL01–PL05）
2. **計算機網路 CN、Linux LNX**：先新增 capability（協定往返、終端機與設定檔），再開課；可重用 `protocol-sequence` 與 Linux Terminal Simulator。
3. 之後依學習路線完整度排列，讓學習者能完整學完一條路線（路線清單見 `learning-paths.json`）。

## 6. 課程開放與 3D 視覺狀態分離（第一批發布時決定）

一座島「有沒有已發布的課」與「3D 地圖怎麼畫它」是兩件事，分開記錄：

| 狀態 | 欄位 | 由誰決定 | 影響 |
|---|---|---|---|
| 課程開放 | `IslandConfig.status`（planned／available／complete） | 由已寫好的課自動推導 | 課綱、側欄、島嶼面板的課程與單元、區域頁的「已開放」計數、DB16 → PL02 這類先修連結 |
| 3D 地景 | `IslandConfig.mapState`（built／planned） | 手動設定（`src/content/world/islands.ts`），不由課程推導 | 區域地圖的地形（規劃中的霧與標記）、世界總覽的低細節島、`island-registry` 的 `visualSpec`、home map 的橋 |

- 程式語言島：`status: 'available'`（5/20），`mapState: 'planned'`：仍是原本的規劃地景，沒有 GLB、沒有重新建模、座標不變。
- 規則：課程全部規劃中的島一定畫成規劃中（地景可以落後課程，不能超前）；`validateIslandRegistry` 檢查地圖實際畫的狀態與 `mapState` 一致；`validateIslandLinks` 的「橋只連地圖上的島」改看 `mapState`。
- 要讓一座島換成自己的地景（模型選版、建模、GLB 整合）是另外的授權階段，完成時才把 `mapState` 改成 `built`。
- 尚未合併的 P9 分支（`p9/1c-camera-flight`、`p9/1c-seamless-navigation`、`p9/8a-navigation-continuity` 等）沒有新增以課程狀態決定地景的程式；它們的區域標題計數來自頁面資料，rebase 到 main 後會顯示「5 座已開放 · 3 座規劃中」，若其 E2E 寫死「4 座已開放」或把程式語言島當成規劃中的範例，需改用 `mapState` 或改選計算機網路島。

規格與佇列見 [COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md)，進度見 [COURSE_PRODUCTION_PROGRESS](COURSE_PRODUCTION_PROGRESS.md)。
