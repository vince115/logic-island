# Claude Code 接手入口

## 1.0 結案時的交接（2026-12-23）

> 下面這一節是現況。再往下的內容寫於 2026-10-29，只當作歷史與檔案地圖。

| 想知道 | 看哪裡 |
|---|---|
| 現在的版本、進行中的工作、待決定的事 | [PROJECT-STATUS](../governance/PROJECT-STATUS.md)（只由 Coordinator 修改） |
| 1.0 能不能發布、還缺什麼 | [RELEASE_READINESS](RELEASE_READINESS.md) |
| 對外的說明 | [RELEASE_NOTES_1_0](RELEASE_NOTES_1_0.md) |
| 安全檢查與已接受的風險 | [SECURITY_REVIEW_1_0](SECURITY_REVIEW_1_0.md) |
| 實機與螢幕報讀器要怎麼測 | [RELEASE_DEVICE_MATRIX](RELEASE_DEVICE_MATRIX.md) §4、§5 |
| 法規課的審閱資料 | [GEN19](GEN19_LEGAL_REVIEW.md)、[MIS16、OPS17、AIF19](MIS16_OPS17_LEGAL_REVIEW.md) |
| 已知問題 | [KNOWN_ISSUES](KNOWN_ISSUES.md) |
| 1.0 之後做什麼 | [POST_1_0_ROADMAP](../planning/POST_1_0_ROADMAP.md) |

- **課程凍結在 520 堂**，不新增第 521 堂。
- **正式站**是 Cloudflare 靜態網站。網站還沒有對外公開，網址不寫進 repository、PR、Issue 或 Release；需要時看 repository 變數 `PRODUCTION_ORIGIN`（使用者 2026-12-24）。README 保持精簡，不列課程數、成果或版本公告；版本只用 tag，不發布公開的 GitHub Release，除非使用者要求。main 的必要檢查通過後自動部署；只改文件與測試時不會重新部署，`/version.json` 會維持上一個改到網站的 commit。
- **怎麼改東西**：feature branch → PR → `gates` 通過 → Coordinator 合併。main 受規則集保護，不能直接推送。
- **關閉的功能不要順手打開**：試煉（`LOGIC_ISLAND_TRIALS`）、多區域世界（`LOGIC_ISLAND_REGIONAL_WORLD`）、P9 世界（`LOGIC_ISLAND_P9_PROTOTYPE`）、訪客人數（PR #44）。它們在瀏覽器的測試平常是略過的，啟用前要先用那個設定建置並跑完（D-28）。
- **網站上的版號**寫在 `src/components/header.tsx` 的 `SITE_VERSION`。

---

> **2026-12-09 起的現況入口是 [docs/governance/PROJECT-STATUS.md](../governance/PROJECT-STATUS.md)。** 本檔以下內容寫於 2026-10-29（當時沒有 Git），保留為歷史與檔案地圖，不代表目前狀態。

> 盤點日期：2026-10-29，Asia/Taipei。以當日檔案與隔離檢查為準；本輪僅新增交接文件，未修復功能、變更資產或部署。

## 先記住五件事

1. 根目錄 `/Users/vincelo/dev-hub/github/vince115/logic-island`（原 `logic-lab`，專案已由 LogicLab 更名為 Logic Island）**沒有 .git**；不要假造branch／HEAD／remote，不自動init。
2. 六教材及引擎存在、unit／DOM／Python／C++測試通過，但當前lint／TS／build失敗；不是可立即交付的乾淨基線。
3. `/islands` 已有R3F三島**原創幾何原型**；正式Blender GLB載入與子節點路由尚未做。
4. v2.1於2026-10-29正式批准為Phase D候選資產（有條件）；不重做或覆蓋。Phase D實作計畫已提出但尚未批准開始，E–J（含AI群島H／I／J）僅為Planned，見 [ROADMAP](ROADMAP.md)。
5. GLB／BLEND／PNG／美術文件在Codex私有絕對路徑，不在repo；換機必須先按inventory核對與經批准複製。

## 建議閱讀順序

1. 根 `CLAUDE.md`、`AGENTS.md`：長期工作規則與此版本Next本機文件要求。
2. [PROJECT_OVERVIEW](PROJECT_OVERVIEW.md)：定位、版本、路由、env、指令。
3. [IMPLEMENTATION_STATUS](IMPLEMENTATION_STATUS.md)：Phase與人工批准分帳、Git狀態。
4. [KNOWN_ISSUES](KNOWN_ISSUES.md)：P0／P1／P2。
5. [TESTING_STATUS](TESTING_STATUS.md) 與 `evidence/actual-*.log`：目前失敗的可重現結果。
6. [ARCHITECTURE](ARCHITECTURE.md)：六教材、播放器、3D原型依賴與耦合。
7. [BLENDER_ASSET_INVENTORY](BLENDER_ASSET_INVENTORY.md)：完整資產路徑／bytes／用途／例外。
8. [NEXT_STEPS](NEXT_STEPS.md)：批准關卡與最小修復順序。
9. [ROADMAP](ROADMAP.md)：產品方向、雙群島架構、階段編號、C.1決議、Phase D–J規劃與依賴。
10. [SCENE_MODULES](SCENE_MODULES.md)：模組化 3D 場景架構規劃（未批准），說明藍圖、驗證與 D／E／F 分層。

## 核心檔案地圖

- `src/content/courses.ts`：六教材與三語固定範例，不能重建成另一套資料。
- `src/lib/engine.ts`：純Step快照、六演算法、解析與游標。
- `src/components/lab.tsx`：共用播放器；Lesson以course.slug為key重掛。
- `src/app/learn/[slug]/page.tsx`／`visualize/[slug]/page.tsx`：async params，dynamicParams=false。
- `src/lib/islands/`：原型資料、types、original-geometry registry。
- `src/components/islands/`：R3F原型／navigation／camera；缺少islands.module.css。
- `tests/`、`e2e/`：45pass／6skip；E2E22個案例僅列出。
- `package.json`／`pnpm-lock.yaml`／`pnpm-workspace.yaml`：固定依賴；不要因交接隨意更新。
- 外部資產根：`/Users/vincelo/.codex/visualizations/2026/10/28/01a181a6-111f-7253-aa8f-a6448848c162/`。
- v2候選：`basics-v2/LogicLab_Basics_Island_v2.blend`、`basics-v2/logiclab-basics-island-v2.glb`。
- v2.1 Phase D候選（2026-10-29有條件批准）：`basics-v2.1/LogicLab_Basics_Island_v2.1.blend`、`basics-v2.1/logiclab-basics-island-v2.1.glb`。

完整每檔絕對路徑與SHA見 `evidence/asset-inventory.json`；不要只憑檔名中的v2決定目前開啟版本。MCP目前場景仍叫Basics_Island_v2，但filepath實為v2.1；已核對於 `evidence/blender-current.json`。

## 第一個建議任務

先做**只讀的狀態／批准對齊**：向用戶呈現「無Git、3個品質阻擋、v2.1已存在但批准不一致」，確認是否接受現存v2.1，以及是否授權修復最小build基線。不要自行開始新的建模或Phase D。

若得到下一個程式修復授權，第一個coding工作包應只修CSS缺檔、three型別與R3F lint問題，保留六教材輸出、現有原型與資產。驗收後再處理資產選版／搬移／正式整合。

## 接手時禁止推定或執行

- 本交接任務只允許文件，不授權修改src／套件／lockfile／測試／部署／模型。新的Agent必須等待下一個具體任務。
- 不自動git init／checkout／reset／clean／commit／push，不以沒有Git為理由刪目錄重建。
- 不覆蓋來源BLEND、刪其他場景、執行歷史C1／C2／polish／seams生成腳本。這些是過程記錄，不是安全的「續作」指令。
- 不把Khronos通過／獨立Three.js viewer測試改寫成正式R3F整合通過；不把手機視窗當真機。
- 不把檔案存在、舊對話要求或C.1候選當作Phase D／部署批准。
- 不輸出秘密值。環境檔若日後出現只盤點名稱與需要的變數名稱，不貼內容。
- 不同Agent不要同時寫同一工作樹／Blender session；先約定單一寫入者與可恢復checkpoint。

## 交接依賴限制

Codex MCP與Chrome路徑不會自動移到Claude Code。Claude需要獨立設定／檢查Blender MCP，只讀確認版本與場景；本輪addon protocol仍14／server預期15，未升級。暫存測試副本可失效，關鍵結果已複製到evidence，別要求原/tmp永久存在。
