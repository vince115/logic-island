# 數位設計群島場景計畫：美術方向提案與批次（UI、UX、IXD、DSY）

> 2026-12-09，規劃文件，**只有文件**：沒有修改程式、測試、地圖座標、`mapState`、GLB／BLEND、旗標或 Production。依據 `origin/main` `c077683` 的樹（唯讀）。
> 來源：[POST_IXD_CONSISTENCY_AUDIT](POST_IXD_CONSISTENCY_AUDIT.md) §2.4 決定 X1 的選項 A（先寫設計群島的美術方向提案，與 P9 S2 的待決事項一起審，之後依 S2 的順序製作）。結構與用語沿用 [ARCHIPELAGO_GLB_ART_DIRECTION](ARCHIPELAGO_GLB_ART_DIRECTION.md)（以下簡稱 ART）。
> **§2 的每一項都是提案，需要負責人核准**；§3 的決定做出之前，§4 的批次都不開始。

## 0. 結論

- UI 設計島（UI01–UI15）與互動設計島（IXD01–IXD14）都已完整發布，但在 Production 沒有 3D 呈現，在旗標建置的 `/world/design` 是共用的規劃中地形（`tier: outline`）。這是登錄的設計，不是缺陷：地景跟著手寫的 `mapState`，不跟著課程。
- 現有引擎、資產管線與地圖契約足以做到 `landmark`（程序產生的過渡美術，資料庫應用島的做法）與 `glb`（基礎程式島的做法），**不需要新的渲染架構**。真正擋住的是四件負責人的事：美術方向、設計區版面、UI／IXD 的 `mapState`、建模授權（§3）。
- 建議：核准 §2 作為 UI、IXD 的方向（UX、DSY 只作參考）→ 保留格狀版面的格點、橋與碼頭，只換 UI、IXD 自己的地形 → 先做 `landmark` 層級（不建模）→ GLB 等 P9 S2（資料結構島）驗證完單島成本後再授權。

## 1. 現況（`origin/main` `c077683`）

### 1.1 三種建置下的 UI 與 IXD

| 建置 | 路由 | UI、IXD 的樣子 | 證據 |
|---|---|---|---|
| Production（旗標皆關） | `/` | 首頁 3D 只有五座島（基礎、資料結構、演算法、互動實驗、資料庫），沒有 UI、IXD | `src/app/page.tsx:39`、`src/lib/islands/data.ts:3,33,47` |
| | `/world/*`、`/design` | 404：沒有 `LOGIC_ISLAND_REGIONAL_WORLD=1` 不產生頁面；`/design` 只在 `LOGIC_ISLAND_P9_PROTOTYPE=1` 且非 Vercel Production 時產生 | `src/app/world/[region]/page.tsx:23-25,33`、`src/lib/world/flag.ts:7`、`src/app/[region]/page.tsx:17-19,29`、`src/lib/p9/flag.ts:8`；E2E `e2e/regional-world.spec.ts:26`、`e2e/p9-prototype.spec.ts:44` |
| | `/regions/design`、`/curriculum` | 卡片「N 堂已開放 · 前往課綱」；課綱列出全部課的連結；側欄課程樹可點，但**沒有** 3D 預覽卡（預覽卡只給首頁地圖上的島） | `src/components/regions/region-page.tsx:25`、`src/lib/nav/site-nav.ts:43-49`；截圖 `evidence/post-ixd/regions-design-*.png`、`curriculum-ixd-*.png` |
| P8 區域世界（`LOGIC_ISLAND_REGIONAL_WORLD=1`） | `/world/design` | 格狀地圖（lattice）：四座島各在一個格點，五座木橋，UX 有碼頭；每座島都是 19 格共用地形＋白霧＋帶島色旗的測量樁（`state: planned`、`tier: outline`）。標籤與面板是已發布的島：科目清單逐課連到 `/curriculum/<slug>`；面板說明是「學科代碼 UI／IXD」；**「查看完整課綱」連到 `/curriculum`，不是 `#island-ui-design`**（`curriculumHref` 只給資料庫島）；沒有場景內互動目標 | `src/lib/islands/regions/region-layouts.ts:116-129,161-164,177`、`lattice-layout.ts:67`（每個格點一律 `plannedSettlement`）、`src/lib/world/island-registry.ts:89-93`、`src/components/islands/hex-world/hex-landmarks.tsx:132-155`、`src/lib/world/learning-islands.ts:27-31,47-50,93-98`、`src/components/islands/learning-navigation.tsx:73`、`src/lib/islands/island-interactions.ts:14-21`；截圖 `evidence/post-ixd/world-design-ixd-*.png` |
| P9 原型（`LOGIC_ISLAND_P9_PROTOTYPE=1`） | `/design` | 四座島都畫成「建成」的島（去霧、主建地抬高、外圍樹林），不看 `mapState`；地標是 P9.3 的程序零件：UI「UI 工作室、色票塔、按鈕花園、圖示看板」，IXD「原型工坊、動態雕塑、觸控廣場、互動拱門」。最近紀錄 17 draw call、23.6k 三角形 | `src/lib/p9/built-region.ts:10-16,39-48`、`src/components/p9/landmarks/design-web.ts:28-56`、`src/lib/islands/island-landmarks.ts:44-47`、`src/components/p9/landmarks/style.ts:18`；`P9_3_ROUTES_AND_ISLAND_BUILDINGS.md:74,87`、`P9_4_WORLD_POLISH_AND_ZOOM_PAN.md:64` |

補充事實：
- P9.3 的設計群島地標是在**沒有美術方向文件**的情況下做的程序零件（稽核 §2.1 第 3 點；未合併的 S0 盤點 §4.2 設計列也寫「美術方向：無」）；它不寫進島嶼登錄，所以登錄對 UI、IXD 仍回報 `outline`（`island-registry.ts:93`）。同一座島在 P8 與 P9 兩個旗標世界長得不同，資料結構島今天也是如此（P8 佔位、P9.2 自己的建築）。
- `src/content/world/islands.ts:88` 的註解「no lesson is written, so no entry point」已過時（UI、IXD 已完整發布，入口由 `fromPlan` 依課程推導，`islands.ts:55-59`）。
- 釘住 `mapState: 'planned'` 的測試：`tests/world.test.ts:139-140`、`tests/ui-capability.test.ts:397`、`tests/ixd-capability.test.ts:153`；格點與橋的快照 `tests/regional-world.test.ts:272-311`。

### 1.2 三個層級要滿足的既有契約

| 層級 | 現有範例 | UI／IXD 要做到這一級需要什麼 | 必須通過的既有契約 |
|---|---|---|---|
| `outline`（現在） | 18 座已發布、尚無設計的島 | — | `validateIslandRegistry`：視覺狀態跟著 `mapState`，地圖的 `planned` 與它一致（`island-registry.ts:169-171`）；格狀快照 |
| `landmark` | 資料庫應用島（過渡美術：一個合併的頂點色網格＋一盞跟著 `useGlow` 的燈，2 draw call，`hex-database-landmarks.tsx:13-20`） | ① 世界登錄 `fromPlan(..., map)` 使 `mapState: 'built'`（`islands.ts:52-61`；負責人先前不准改）② 設計區版面讓這座島成為非 planned 的聚落：格狀產生器目前一律畫成 planned（`lattice-layout.ts:67`），所以要改版面資料（§3 決定 2）③ 新的過渡美術元件登錄到 `TRANSITIONAL`（`hex-landmarks.tsx:115`）與 `FALLBACK_ART`（`fallback-art.ts:11-14`），節點清單比照 `database-island.ts:9-14` ④ 先在 `PLANNED_GLB_ASSETS` 宣告未來 GLB 的節點名稱（`glb-island-contract.ts:77-99`） | 同上，加上 `validateRegion`：橋頭在平地、不壓地標格、道路不穿過地標（`validate-region.ts:34-45`）；`standardReport` 的地形項（自己的地形、≥3 種高度、有沙灘，`island-registry.ts:125`）；`tests/island-registry.test.ts:217`（備援清單等於元件清單） |
| `glb` | 基礎程式島 v2.1 | 以上全部，加上 GLB：`glbAssets` 一筆（sha256、bytes、`footprints`）、`IslandSpec.glb` 擺放（`hex-layout.ts:138`）、互動規格 ≥3 個目標（其中一個 `syllabus` 路由到 `/curriculum#island-<id>`）。場景內的 HTML 目標按鈕只在有 GLB 的島出現（`hex-world-explorer.tsx:174`） | GLB 合約：比例 0.6、`Island_<Name>_Root`、目標 `Landmark_/Building_/Plaza_/Dock_`、必備 `Anchor_Entry`／`Anchor_Route_Exit`、高度 Landmark ≤ 4.4、Building ≤ 3.3（`glb-island-contract.ts:13-31`）；GLB 目標與互動一一對應（`src/lib/world/island-interactions.ts:53-58`）；ART §5 管線（衍生、Khronos Validator 0／0、來源紀錄）；ART §6 暫定預算（≤ 10k 三角形、≤ 16 draw call、≤ 3 材質、≤ 1 MB，S0 決策 2：未經真機不得當硬限制） |

設計區版面同時是 P8 `/world/design`、P8 `/world` 總覽輪廓（`overviewOutlines` 縮小各區版面）與 P9 `/design`（`builtRegion` 讀 `regionLayout(id)`，`built-region.ts:40`）的來源：改版面會同時改這三處。

## 2. 美術方向提案（提案，需負責人核准）

### 2.1 共同原則（沿用 ART §1，不另立）

low-poly flat shading、約一格的建築尺度、執行時比例 0.6；頂點色調色盤＋**單一**發光材質；無貼圖；四時段光照由 `useGlow` 調整發光強度；`frameloop="demand"` 下沒有持續動畫（會動的概念一律做成靜態造型）；每座島最多一個垂直地標，輪廓不與 CS、AI 已用的重複（圓柱燈塔、圓頂、十字風車、格架、階梯金字塔、碟形，ART §1、§4）。

### 2.2 區域識別：Region C 數位設計群島

| | Region C 數位設計群島（提案） | 依據 |
|---|---|---|
| 主題 | **設計工作室街區**：畫室、展覽館、原型工坊與一條連起它們的步道 | P8 §7 的方向提案「設計工作室與創意建築：粉彩、畫板、色票塔」 |
| 材質感（只用顏色） | 畫室白牆 `#f3ede0`／暖白 `#efe2c8`、淺木 `#a77b52`、玻璃 `#9fd3ea`、粉彩陶瓦、少量六色色票（`#d81b60 #f4b400 #34a853 #4285f4 #7c5cff #ff7043`） | P9 零件套件的 `C`（`kit.ts:55-58`）與 `SWATCH`（`design-web.ts:8`），沿用不新增 |
| 地形 | **粉彩梯田**與低緩階地、沙岸、草坡；陸地 `#eea9bd`、規劃中 `#f3d0da`、木橋 `#b0627a` | P9.1 的區域地貌提案；`region-themes.ts:14`（註明仍待美術審查，`region-themes.ts:8`） |
| 夜間 | **柔和展示光**：天窗、展示櫃、看板的面光，暖白 `#ffe4c8`；不用 AI 的冷色線光 | P9.4 已在 P9 `/design` 使用（`style.ts:18`） |
| 發光材質 | 新增一個 `Soft_Emission`（與 `Warm_Emission`、`Cool_Emission` 同一個 extension 與強度基準 2）；每島只用一個 | ART §2、§5.2 的規則；只是材質，不是新渲染路徑 |
| 區域色 | accent `#d81b60`；名牌維持白底深字（該色在深色背景對比 3.27，未達 AA） | `region-accents.ts:8`、P8 §7 |

### 2.3 各島概念與地標候選

| 島 | 概念與地形 | 地標候選（對應課） | 唯一的垂直地標（輪廓） | 色彩 | 夜間 |
|---|---|---|---|---|---|
| **UI** 設計（`#d81b60`，與區域 accent 相同） | **排版工作室**：三層梯田（大中小三種層級），保留現有的岬角（`extend: [1]`） | ① **UI 工作室**：正立面是一面版面螢幕（標題列、側欄、內容塊）— UI01、UI02、UI15 ② **色票扇塔** — UI08、UI09、UI10、UI13 ③ **格線廣場**：地面鋪 12 欄格線與 4／8 間距磚 — UI04、UI05 ④ **字體排印牆**：字級階梯與中英兩種字形的看板 — UI06、UI07 ⑤ **狀態按鈕花園**：同一顆按鈕的預設、滑過、焦點（有外框）、停用並排 — UI12；UI11 的圖示看板、UI14 的儀表看板做裝飾 | 色票扇塔：細桿上六片錯開角度的色票板，**扇形** | 主體暖白＋淺木；accent 只在屋頂帶與色票；六色色票 | 工作室螢幕面光、塔頂一盞點光 |
| **IXD** 互動設計（`#00acc1`） | **互動設計實驗室**：一條使用者流程步道從橋頭爬上兩層平台，中段是一段緩坡（呼應無障礙）；保留現有的海灣（`trim: [4]`） | ① **互動設計實驗室**（主建築，門前一塊由紙模到螢幕的原型看板）— IXD03、IXD12、IXD14 ② **使用者流程步道**：分岔、路標與回頭路標記的步道，起點小廣場 — IXD02、IXD05、IXD07 ③ **互動元件工坊**：放大的開關、核取方塊與表單欄位，觸控目標大小對比 — IXD04、IXD05、IXD10 ④ **回饋與狀態轉換裝置** — IXD01、IXD06、IXD11 ⑤ **無障礙設計館**：寬門、坡道入口、觸覺導引磚、焦點外框造型的門框 — IXD08、IXD09、IXD13 | 回饋與狀態轉換裝置：細桿與三層錯開的**旋臂**，臂端是「載入／成功／錯誤」三色燈；靜態，正好呼應 IXD11 的減少動態 | 主體暖白；accent 在屋頂與臂端；燈號用色票的黃、綠、橘紅 | 三盞臂端點光、實驗室看板面光 |
| **UX** 研究（`#8e24aa`，規劃中 0／15） | **田野研究站**：低矮草坡與長廊 | 研究中心（觀察長廊與單向玻璃帶）— UX01、UX02、UX06；訪談亭 — UX04、UX05；親和圖便利貼牆 — UX07、UX08；旅程步道與分類路標 — UX09–UX12；Wireframe 測試室 — UX13、UX14 | **無高塔**：以長廊與玻璃帶的水平輪廓辨識（同 GEN、OPS 的做法） | 暖白＋紫色窗框 | 長廊的玻璃帶 |
| **DSY** 設計系統（`#6d4c41`，規劃中 0／12） | **元件工廠與標準局**：規整的方格台地 | 展示館（相同模組方塊組成）— DSY01、DSY08；Token 圖騰 — DSY02–DSY04；元件架（解剖、變體、狀態）— DSY05–DSY07；版本碼頭（帶版號的貨箱與廢棄區）— DSY09、DSY11；Token 輸出坊 — DSY10 | Token 圖騰：由大到小的色盤**疊盤** | 淺木與深木＋六色盤 | 圖騰頂端點光、展示館窗光 |

與 P9.3 原型的對照：UI 的工作室、色票塔、按鈕花園與 IXD 的原型工坊（＝實驗室）、動態雕塑（＝回饋裝置）沿用；新增 UI 格線廣場、字體排印牆與 IXD 流程步道、元件工坊、無障礙設計館；P9.3 放在 DSY 的「字體牆」改歸 UI（字體是 UI06、UI07 教的）；IXD 的「互動拱門」降為步道起點的裝飾，以免與 DSY 的疊盤、UI 的扇形之外再多一個醒目輪廓。UX、DSY 兩欄只是讓四座島的輪廓能一起比對，**不構成製作排程**。

節點名稱（提案，供 `PLANNED_GLB_ASSETS` 預先宣告）：
- UI：`Island_UiDesign_Root`、`Building_UiStudio`、`Landmark_SwatchTower`、`Plaza_LayoutGrid`、`Building_TypeWall`、`Plaza_StateGarden`。
- IXD：`Island_InteractionDesign_Root`、`Building_InteractionLab`、`Plaza_FlowTrailhead`、`Building_ComponentWorkshop`、`Landmark_FeedbackMobile`、`Building_AccessibilityHall`。
- 兩座都加 `Anchor_Entry`、`Anchor_Route_Exit`；步道本身是引擎產生的道路（`spurs`），GLB 不含地形（ART §5 步驟 1）。

### 2.4 剪影與地圖可讀性規則

1. **四種輪廓**：扇形（UI）、旋臂（IXD）、疊盤（DSY）、無高塔的長廊（UX）。每島最多一個垂直地標，其餘是水平建築、廣場與地形改造。
2. **高度與佔地**：垂直地標 ≤ 4.4 GLB 單位、建築 ≤ 3.3（`glb-island-contract.ts:29`）；佔地 ≤ 1 格（大型 ≤ 2 格），不壓道路、橋頭與碼頭。`landmark` 層級的程序美術**也用同樣的上限**，換成 GLB 時取景不變。
3. **最小島寬**：區域全景時桌機 ≥ 180 px、手機 ≥ 88 px（`e2e/regional-world.spec.ts:298`）。在這個大小只要求看得出主地標與主建築：主地標站在最高的平台（建地 0），accent 只在上三分之一；次要建築不高於主地標的一半；小零件合併成裝飾。
4. **顏色不扛辨識**：UI 的 accent 與區域 accent 相同，所以四座島靠輪廓而不是靠粉紅分辨；主體用區域的暖白與淺木，避免整區變成一片粉色。
5. **名牌**：地標不得遮住鄰島名牌（設計區 `labelReach` 8.5，`region-layouts.ts:163`）；名牌不改樣式。
6. **夜間**只靠發光強度，不加動畫；白天的發光幾乎看不到（`glowStrength`，`style.ts:28`）。

## 3. 需要負責人決定的事

| # | 決定 | 選項 | 建議 | 可逆性 |
|---|---|---|---|---|
| 1 | **美術方向核准**（§2，含區域色與 `Soft_Emission`） | (a) 核准為 UI、IXD 的製作方向，UX、DSY 只作參考 (b) 要求修改 (c) 延到 S4 設計區輪次 | (a) | 完全可逆（文件） |
| 2 | **設計區地圖版面** | (a) 保留格狀：四個格點、五座橋、UX 碼頭、相機都不動（已審、已被快照釘住），只讓 UI、IXD 換成自己的地形 (b) 手放座標，像 CS 一樣重新構圖 (c) 不動 | (a)：與 P9.3 `builtRegion` 的原則一致（中心、輪廓、橋、相機不變），改動最小 | 資料層級；回退是還原 `region-layouts.ts` 的設計區一筆。會連帶改變 `/world` 總覽的設計區輪廓與 P9 `/design`（同源） |
| 3 | **UI、IXD 是否取得 `map` 項目**（`mapState` 變 `built`；負責人先前不准改） | (a) 維持 planned：P8 `/world/design` 停在 `outline`，新地景只能在審查頁看 (b) 只為 UI、IXD 各加 `map` 項目，**在該島地景驗收的那一批才改**；同步改 `types.ts:68-72` 的註解（`built` 從「首頁地圖上的島」改成「在自己的區域地圖上有核准設計的島」）與四個釘住的測試 (c) 18 座一次改 | (b)：登錄是 3D 世界唯一的島嶼來源（`island-registry.ts:19-31`），不改它，登錄就永遠回報 `outline`；只限 UI、IXD，其餘 16 座不跟著改 | 兩行資料＋測試，完全可逆 |
| 4 | **層級** | (a) `landmark`：程序產生的過渡美術，先宣告節點名稱 (b) 直接 `glb` (c) 只改 P9 `/design` 的 P9.3 零件（不動 `mapState` 與版面，但登錄仍是 `outline`，且要改 P9 檔案） | (a)；`glb` 留到 D4 | (a) 移除一筆 `TRANSITIONAL` 就回到 `outline`；(b) 檔案可移除，製作成本不可回收 |
| 5 | **建模授權** | (a) 暫不授權，停在 `landmark` (b) 授權 UI、IXD 各一個 GLB（ART §5 管線） (c) 另外授權沿用 `m3/*` 的 Blender 管線（S0 決策 8 目前只准唯讀評估） | (a)，等 S2 量出單島實際成本後再考慮 (b) | BLEND 存資產保全庫、不覆蓋原檔；GLB 另存新版本號 |
| 6 | **與 P9 S2 的順序**（S0 §8：S2 先做資料結構島；S4 區域順序 AI、系統、設計、網頁） | (a) D0–D3 與 S2 並行（不建模，不碰 CS 檔案），D4 排在 S2 之後 (b) 設計區完全照 S4 原順序 (c) 設計區排到 S2 之前 | (a)。這等於把設計區的 `landmark` 層級提前到 AI、系統之前，理由是美術方向先就緒與負責人的優先順序，**不是課程數** | 排程，可逆 |

S2 本身的待決事項仍在：S1 §11 第 3 項（S2 的新地形是否進首頁）與第 4 項（S2 的節點名稱與建模授權），見 `P9_S1_ENGINE_GENERALIZATION.md:246` 起；稽核 §2.1 第 4 點記為未決。建議同一次審查一起決定。

## 4. 批次計畫

每批一個 feature branch（自 `main`）、一個 PR，可單獨回退；依 `WORKTREE_LIFECYCLE` 開 worktree；測試依 `TESTING_STATUS` 在隔離副本執行。

### 4.1 每一批都不碰的東西

- `p9/*` 分支與 P9 原型檔案（`src/components/p9/**`、`src/lib/p9/**`）；只有決定 4 選 (c) 才另開批次動它們。
- 其他區域與島的座標與地形（CS、AI、WEB、SYS 的版面，`src/lib/islands/islands-world.ts`），設計區 UX、DSY 的格點與地形，橋與碼頭。
- 旗標與 Vercel 環境變數（`LOGIC_ISLAND_*`）、部署、合併到 Production 的啟用。
- Production 首頁地圖（`src/app/page.tsx`、`src/lib/islands/data.ts`、`HOME_MAP_INTERACTIONS`）與側欄預覽卡。
- 既有 GLB／BLEND 原檔（`public/models/islands/basics-island.v2.1.glb`、`docs/assets/*`、`m3/*`）；不執行任何歷史 Blender 腳本。
- 其他 16 座島的 `mapState`；課程內容。

### 4.2 批次

| 批次 | 前提 | 範圍 | 會動的檔案 | 這一批特有的驗收 |
|---|---|---|---|---|
| **D0** 美術方向審查 | 無 | 本文件與 S2 待決事項一起審；把決定 1–6 以日期與原文記入 §3 | 本文件（移入 `docs/planning/`）；核准後在 ART 加一節「Region C」指向本文件 | 每個決定都有負責人原文；沒有任何程式變更 |
| **D0b**（選做，不需美術決定） 面板的完整課綱連結 | 無 | 旗標世界的科目清單「查看完整課綱」改連到該島的 `/curriculum#island-<id>`（目前只有資料庫島如此） | `src/lib/world/learning-islands.ts`、E2E | UI、IXD 面板的連結 href 正確；Production 頁面逐位元組不變 |
| **D1** 設計區版面 | 決定 2 | 讓設計區可以由個別島帶自己的 `IslandSpec`（在 `IslandPlacement` 加選填的地形規格，或把設計區改寫成 `assembleLayout`，格點、橋 id、碼頭不變）；**第一步輸出逐格相同**，UI、IXD 仍是 planned | `src/lib/islands/regions/region-layouts.ts`（必要時 `lattice-layout.ts`、`schema.ts`）、單元測試 | `tests/regional-world.test.ts:272-311` 快照不變；`validateRegion` 0；`/world/design`、`/world`、P9 `/design` 逐像素相同；`tests/world-data.test.ts` 指紋不變 |
| **D2** UI `landmark` | D0、D1、決定 3 (b)、4 (a) | UI 自己的地形（≥3 種高度、沙灘、一處崖壁；三個橋頭留在平地）、道路與廣場；過渡美術（一個合併網格＋一個 `useGlow` 燈）；`fromPlan('ui-design', …, { landmark, links: [] })`；`PLANNED_GLB_ASSETS` 宣告 `ui-design-island` | `region-layouts.ts`（UI 一筆）、`src/content/world/islands.ts:89`、新檔 `src/lib/islands/ui-island.ts`（節點清單）與 `src/components/islands/hex-world/hex-ui-landmarks.tsx`、`hex-landmarks.tsx`（`TRANSITIONAL` 一筆）、`fallback-art.ts`、`glb-island-contract.ts`、釘住 planned 的測試 | 登錄 `{ state: 'open', tier: 'landmark' }`；`standardReport` 地形項通過；新增 draw call ≤ 2；P9 `/design` 的差異截圖記錄（P9 的 UI 仍畫 P9.3 零件） |
| **D3** IXD `landmark` | 同 D2（與 D2 互不依賴） | 同 D2，IXD 的地形含步道與緩坡；宣告 `interaction-design-island` | 同上，IXD 對應的檔案（`islands.ts:91`、`ixd-island.ts`、`hex-ixd-landmarks.tsx`） | 同 D2 |
| **D4** GLB（每島一批） | 決定 5 (b)、S2 完成、該島 D2／D3 已驗收 | Blender 5.2.2 LTS 建模（BLEND 在 worktree 之外的資產保全庫）；ART §5 的匯出、衍生、驗證、來源紀錄；`glbAssets` 一筆並自 `PLANNED_GLB_ASSETS` 移除；`IslandSpec.glb` 擺放；互動規格 ≥3 目標（`syllabus` 路由＋說明）；過渡美術降為備援 | `public/models/islands/<id>.v1.0.glb`（新檔）、`docs/assets/<id>.*.json`、`asset-registry.ts`、`island-interactions.ts`、`region-layouts.ts`、測試 | GLB 合約與節點契約測試；名牌 `data-model-source` 由 `geometry` 變 `glb`；載入失敗顯示過渡美術；四時段無 console error；ART §6 暫定預算內 |
| D5（之後） UX、DSY | 負責人排程 | 同 D1–D4 的做法 | — | 何時做由負責人排，不因開課觸發（§5） |

### 4.3 共同驗收（D1–D4 每一批）

1. **入口**：選取 UI／IXD 時科目清單列出 15／14 堂並逐課連到 `/curriculum/<slug>`，沒有「規劃中」字樣；UX、DSY 仍是規劃中，唯一連結是 `/regions/design#island-<id>`（`e2e/regional-world.spec.ts:197-209`）。
2. **導覽**：名牌可聚焦、Enter 聚焦島、Escape 逐層返回、方向鍵平移（`regional-world.spec.ts:211-226,318`）；沒有 WebGL 時清單導覽可用；側欄課程樹、麵包屑、`/regions/design` 不變。
3. **名牌與標記**：每區名牌不重疊、島寬桌機 ≥ 180 px／手機 ≥ 88 px（`regional-world.spec.ts:276,298`）、圖釘 44 px（`:239`）；UX、DSY 的島色旗仍在。
4. **相機取景**：設計區相機預設（azimuth 0、`labelReach` 8.5）不變；聚焦 UI、IXD 時主地標完整入鏡（桌機與手機）。
5. **手機**：Playwright `iPhone 13` 專案（`playwright.config.ts:17`）與 375 px 寬，無橫向捲動；雙指縮放與平移（`regional-world.spec.ts:356`）。
6. **效能**：`/`、`/curriculum`、`/regions/design`、課程頁的初始 JavaScript 逐檔相同（TESTING_STATUS 的量法）；`/world/design` 的 draw call 與三角形對 D1 前的基準，且不超過同一建置 `?stress=glb`（只在 `LOGIC_ISLAND_WORLD_REVIEW=1` 的審查建置，`regional-world-explorer.tsx:46-56,153`）的數字與暫定預算（桌機 150／手機 100 draw call，P8 §8.4）；以 `perf/regions.perf.ts` 量首幀與幀時間——它的固定路由沒有 `/world/design`（`perf/regions.perf.ts:20-26`），D1 先加一個量測路由並量現況。
7. **截圖**：桌機 1440×1000 與 iPhone 13，四時段（ART §5 步驟 14）：`/world/design` 全景、聚焦 UI、聚焦 IXD、`/world` 總覽；P9 `/design` 前後各一組。
8. **旗標關閉的 Production 不變**：預設建置 `/world/*`、`/design` 仍是 404；首頁逐像素相同；`validateIslandRegistry()` 為空；`tests/island-registry.test.ts:226`（只有基礎程式島通過全部可檢查項）依實際結果更新而不是放寬。

## 5. 不做的事

- 不建模、不執行 Blender 或歷史生成腳本、不搬移 `m3/*` 的資產、不覆蓋任何 BLEND／GLB 原檔（D4 需另外授權）。
- 不新增場景引擎、渲染路徑或世界架構；只用既有的 `IslandSpec`、過渡美術、GLB 資產登錄與互動規格。唯一的新東西是一個發光材質（提案）。
- 不改 Production 首頁、側欄預覽卡、旗標與 Vercel 設定；不部署、不自行合併。
- 不改其他區域或其他島的座標、地形、`mapState`；不為 IXD 單獨插隊（稽核選項 B 的問題：留下一座與其他島不同標準的島）。
- 不改課程內容與課程狀態。

**規則：不得讓「是否已有教材」直接決定使用哪一種 3D 模型。** 在本計畫裡的意思：
- 層級由版面與資產決定（`tier`：有 GLB → `glb`，非 planned → `landmark`，否則 `outline`，`island-registry.ts:93`），`mapState` 由人手寫（`types.ts:68-72`、`islands.ts:57`）；不寫任何由 `status` 或 `lessonStatus` 推導層級、地形或資產的程式。
- UX、DSY 開課時地圖不變；它們的地景照 S0 決策 3（規劃中的島也要完整地形與主題建築，只是互動只給說明）在負責人排定時製作。
- 先做 UI、IXD 是負責人的排程決定（決定 6），依據是美術方向已就緒；`tests/world.test.ts:123` 一類「開課不改地圖」的測試保留。

## 6. 無法確認的事

- 負責人「不改 `mapState`、島嶼座標」的原始指示只見於稽核 §2.2 的轉述，沒有找到原文。
- S0 決策（含決策 3 與 S4 順序）出自 `P9_ISLAND_VISUAL_STANDARD.md`：它在 `p9/s0-island-visual-standard`（PR #19）與主目錄的未追蹤檔案，**不在 `origin/main`**；`main` 上的 S1 報告引用它。
- S1 §11 第 3、4 項之後是否已決定：`main` 的文件沒有紀錄。
- `/world/design` 目前的 draw call 與三角形：最近的數字是 P8 原型的 19／12,216（`P8_MULTI_REGION_3D_WORLD_ARCHITECTURE.md:388`，加上島色旗之前）；本次沒有重新量測，也沒有真機數字。
- `m3/*` 分支不在 remote（`git branch -r` 沒有），其管線內容只能引用 S1 §10.4 的描述。
