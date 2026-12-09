# 互動設計島完成後的一致性稽核：3D 世界與課綱、IXD 地景、IXD 的已知限制（2026-12-08）

> 範圍：互動設計島（IXD）14／14 發布之後（main `b9aeed6`，Production 314／520）的三件事——3D 世界與課綱、區域頁、側欄、課程開放狀態與完成狀態的一致性（§1），IXD 的 3D 地景能不能做、要誰決定（§2），以及 IXD 完成報告列出的四項限制的分類（§3）。本文件只讀程式與資料、不改任何 3D 資產、地圖座標、`mapState`、GLB 或旗標；數字都由登錄計算（稽核腳本見 §4）。

## 0. 結論

- **IXD 不是特例。** 已發布課程的 22 座主題島裡，只有基礎程式、資料結構、演算法、資料庫應用 4 座有「建成」的地景（`mapState: 'built'`）；另外 **18 座**（PL、CN、SA、MIS、AIF、LLM、GEN、UI、IXD、WEB、FE、RWD、MOB、LNX、DKR、SRV、CICD、KUB）不論已發布幾堂，地圖上都是同一種 18–22 格的「規劃中」地形（`tier: outline`）。這是 2026-11-20 的設計（`src/lib/world/island-registry.ts`：地景跟著登錄的 `mapState`，不跟著課程），也符合負責人的規則「不得讓『是否已有教材』直接決定使用哪一種 3D 模型」。
- **Production 沒有區域 3D 世界。** `/world/*` 與 `/cs`、`/ai`、`/design` 等區域頁只在旗標建置存在（`LOGIC_ISLAND_REGIONAL_WORLD=1`、`LOGIC_ISLAND_P9_PROTOTYPE=1`），Production 皆為 404；Production 的 3D 只有首頁的五座島（基礎、資料結構、演算法、資料庫、互動實驗島）。所以在 Production 上，這 18 座島的「不一致」是「沒有 3D 呈現」，而不是「3D 畫錯」：它們的入口是 `/curriculum#island-<id>`、`/regions/<region>` 的 2D 頁與側欄，三者都正確列出已開放的課。
- **真正的不一致只有一項，已修：** 部分開放的島（SA 6/20、MIS 5/20、LLM 3/25、GEN 2/20）在學習者完成所有已開放的課之後顯示「〇〇島全部完成！」（KNOWN_ISSUES P2）。修正在獨立的 PR（branch `progress/island-open-lessons`）：學習進度（完成／已開放）與發布進度（尚未開放的核定課數）分開顯示。
- **IXD 地景需要負責人決定（§2）**：現有引擎能畫「地標層級」的島，但那要改登錄的 `mapState`（負責人先前要求不改）、新增地形與地標元件（新的美術方向，設計群島沒有任何一座島有美術方向文件），而且只在旗標建置看得到。建議與 S2 島嶼製作一起決定，不單獨為 IXD 做。
- **IXD 的四項限制（§3）**：一項是中繼資料不一致（IXD14 宣告了沒用到的 W7，已修），一項是瀏覽器的正常行為（IXD04 的 autofocus 訊息），一項是無害的副作用（Tailwind 的 241 B），一項是工具限制（手機元素截圖的空白預覽）。沒有產品缺陷。

## 1. 3D 世界、區域頁、側欄與課綱的對照

### 1.1 每座島的狀態（由 `islandRegistry()` 與世界登錄計算）

| 島 | 區域 | 發布狀態 | 已發布／核定 | `mapState` | 地圖畫法（tier） | GLB | 側欄與課綱的 3D 卡片 | 首頁 3D |
|---|---|---|---|---|---|---|---|---|
| 基礎程式島 F | cs | complete | 20／20 | built | glb | `basics-island-v2.1` | 有 | 有 |
| 資料結構島 DS | cs | complete | 20／20 | built | landmark | — | 有 | 有 |
| 演算法島 AL | cs | complete | 20／20 | built | landmark | — | 有 | 有 |
| 程式語言島 PL | cs | complete | 20／20 | planned | outline | — | 無 | 無 |
| 資料庫應用島 DB | cs | complete | 20／20 | built | landmark | 已宣告 `databases-island`（檔案不在 main） | 有 | 有 |
| 計算機網路島 CN | cs | complete | 20／20 | planned | outline | — | 無 | 無 |
| 系統分析與設計島 SA | cs | available | 6／20 | planned | outline | — | 無 | 無 |
| 管理資訊系統島 MIS | cs | available | 5／20 | planned | outline | — | 無 | 無 |
| AI 基礎島 AIF | ai | complete | 20／20 | planned | outline | — | 無 | 無 |
| 大型語言模型島 LLM | ai | available | 3／25 | planned | outline | 已宣告 `llm-island`（檔案不在 main） | 無 | 無 |
| 生成式 AI 島 GEN | ai | available | 2／20 | planned | outline | — | 無 | 無 |
| UI 設計島 UI | design | complete | 15／15 | planned | outline | — | 無 | 無 |
| 互動設計島 IXD | design | complete | 14／14 | planned | outline | — | 無 | 無 |
| 網頁基礎島 WEB | web | complete | 15／15 | planned | outline | — | 無 | 無 |
| 前端開發島 FE | web | complete | 15／15 | planned | outline | — | 無 | 無 |
| 響應式設計島 RWD | web | complete | 12／12 | planned | outline | — | 無 | 無 |
| 行動應用島 MOB | web | complete | 13／13 | planned | outline | — | 無 | 無 |
| Linux 系統島 LNX | sys | complete | 15／15 | planned | outline | — | 無 | 無 |
| Docker 容器島 DKR | sys | complete | 15／15 | planned | outline | — | 無 | 無 |
| 網路與伺服器島 SRV | sys | complete | 14／14 | planned | outline | — | 無 | 無 |
| DevOps 與 CI/CD 島 CICD | sys | complete | 15／15 | planned | outline | — | 無 | 無 |
| Kubernetes 與可靠性工程島 KUB | sys | complete | 15／15 | planned | outline | — | 無 | 無 |
| 機器學習、深度學習、AI 代理、AI 工程、UX 研究、設計系統、雲端基礎設施（7 座） | ai／design／sys | planned | 0／15–25 | planned | outline | — | 無 | 無 |

五個區域都有區域地圖（`MAPPED_REGION_IDS`），但只在旗標建置提供。

### 1.2 一致的地方（不需要改）

- **標籤與面板跟著發布狀態，不跟著地景。** 旗標建置的區域地圖上，已發布的島（例如 MIS、IXD）用 `written()` 建立：標籤不加「（規劃中）」，面板列出已開放的課並連到課程頁，沒有「查看課程大綱」的規劃中連結（`e2e/regional-world.spec.ts` 的 MIS、CICD、KUB 測試）。只有地形仍是規劃中的樣子。
- **沒有 3D 模型的島，側欄與課綱不放 3D 卡片與「3D 島嶼」連結**（2026-11-20，`src/lib/nav/site-nav.ts` 的 `islandPreviews()` 只收首頁地圖上的島），所以不會出現連到不存在地景的連結。
- **側欄的課程樹**：已發布的課可點，尚未開放的課以「規劃中」標示且不可點；部分開放的島標「已開放／核定」（例：`6／20 堂`）。
- **區域 2D 頁**（`/regions/<region>`）：已開放的島顯示「N 堂已開放 · 前往課綱」，規劃中的島只列大綱。

### 1.3 不一致的地方

| # | 現象 | 分類 | 處理 |
|---|---|---|---|
| 1 | 部分開放的島，完成所有已開放的課後顯示「〇〇島全部完成！」；整體課綱完成 314 堂時顯示「314 堂課全部完成！」，但還有 206 堂核定課程未開放 | 產品缺陷（KNOWN_ISSUES P2，自 `c88dfed`／`a8f5917` 起） | 已修（獨立 PR）：見 §1.4 |
| 2 | 18 座已發布課程的島在 3D 地圖上仍是規劃中地形 | 設計決定（2026-11-20）＋待負責人決定的製作工作（P9 S0 決策 3、S2） | 不在本次自行改；決策見 §2 |
| 3 | 區域 3D 世界在 Production 不存在 | 發布決定（旗標關閉，P8／P9 的啟用由負責人決定） | 不改旗標 |

### 1.4 完成狀態的修正（摘要）

`IslandProgress` 現在分開三個數：**已開放**（`lessonIds`，學習進度的分母不變）、**學習者已完成**、**尚未開放的核定課數**（`unopenedCount`，由世界目錄計算）。狀態由 `islandProgressState(done, open, unopened)` 決定：

| 狀態 | 條件 | 顯示 |
|---|---|---|
| `none` | 沒有開放的課 | 「〇〇島：尚未開放課程」與規劃中的堂數，沒有進度條 |
| `learning` | 有開放的課沒完成 | 「〇〇島：已完成 d／o 堂」，有規劃中的課時加上「目前開放 o 堂，另有 u 堂規劃中」 |
| `open-complete` | 開放的課都完成、仍有核定課程未開放 | 「已完成所有目前開放的課程」與「還有 u 堂規劃中，開放後再繼續」 |
| `complete` | 整個核定課綱都開放而且完成 | 「〇〇島全部完成！」（或呼叫端的文字，例如「520 堂課全部完成！」） |

進度資料（`localStorage` 的 `logic-island.progress`）的格式與內容都不變；學習進度的分母仍是已開放的課，未開放的課只以文字並列，不併入分母。

## 2. IXD 的 3D 地景

### 2.1 為什麼 IXD 還是規劃中的地景

1. `mapState` 只有在世界登錄（`src/content/world/islands.ts`）以 `fromPlan(..., map)` 給一座島「首頁地圖上的位置與建築」時才是 `built`；IXD 和其他 17 座後來開放的島都沒有，所以是 `planned`。這是刻意的：地景是登錄的屬性，不跟著課程數改變（`island-registry.ts` 第 89 行、第 169 行的註解；`validateIslandRegistry` 檢查兩者一致）。
2. 設計群島的區域地圖（`REGION_LAYOUTS.design`）是格狀提案（lattice map，「proposed for art review」），四座島都是同一個規劃中的形狀。
3. 美術方向只寫到 CS 8 座與 AI 7 座（`docs/planning/ARCHIPELAGO_GLB_ART_DIRECTION.md`），系統群島有地標概念（`P6_SYSTEMS_CLOUD_REGION.md`）；**設計群島與網頁群島沒有任何美術方向文件。**
4. 島嶼的實際製作（S2）還在等負責人決定 P9 S1 §11 的事項（第一座是資料結構島的 L5 原型、首頁是否換地形、建模授權）。

### 2.2 現有基礎設施能做到什麼（不新增場景引擎）

| 層級 | 現有支援 | 要給 IXD 需要改什麼 | 是否在既有授權內 |
|---|---|---|---|
| `outline`（現在） | 是 | — | 是 |
| `landmark`（同資料結構島、演算法島） | 是：手寫的地塊規格（`IslandSpec`）＋以 three.js 基本形體畫的佔位地標元件（`hex-landmarks.tsx`，註明「只供版面審查」） | ① 世界登錄給 IXD 一個 `map` 項目，使 `mapState` 變成 `built`；② 設計區域地圖改成手寫座標與地形；③ 新的地標元件（新美術） | **否**：負責人先前要求不改 `mapState`、島嶼座標；S0 決策 3 要的是完整主題世界而不是佔位地標；新的美術方向需要決定 |
| `glb`（同基礎程式島） | 是：多 GLB 資產系統（S1）、GLB 合約、互動目標 | 以上全部，加上一個新的 GLB 模型 | **否**：建模與資產製作未授權（「不重新建模」） |

另外，地景只在旗標建置看得到；Production 的學習者不會因此看到任何改變。

### 2.3 IXD 現在的入口

- **Production**（沒有區域 3D 世界）：區域頁 `/regions/design` 的 IXD 卡片標「已開放」，連結「14 堂已開放 · 前往課綱」；`/curriculum#island-interaction-design` 列出 14 堂的連結；側欄的課程樹 14 堂都可點。2026-12-08 以桌機（1440×1000）與手機（iPhone 13）截圖，網站錯誤 0：`evidence/post-ixd/regions-design-{desktop,mobile}.png`、`evidence/post-ixd/curriculum-ixd-{desktop,mobile}.png`。
- **旗標建置**（`LOGIC_ISLAND_REGIONAL_WORLD=1`）：設計區域地圖上 IXD 的標籤與面板已經是已發布的島，選擇 IXD 會打開科目清單，列出 14 堂並連到課程頁（`written()` → `UNITS['interaction-design']`），沒有「查看課程大綱」的規劃中連結；地形仍是規劃中的樣子。這次的完成狀態修正也套用到這個面板（`unopened`）。截圖：`evidence/post-ixd/world-design-ixd-{desktop,mobile}.png`。

### 2.4 需要負責人決定的事

**決定 X1：IXD（與其他 17 座已開放課程的島）的地景要怎麼做？**

| 選項 | 內容 | 成本與影響 | 可逆性 |
|---|---|---|---|
| A（建議） | 先為設計群島（UI、UX、IXD、DSY）寫美術方向提案（文件，不建模），與 S2 的待決事項一起審；之後依 S2 的順序製作，IXD 不插隊 | 文件工作約半天；不改程式、不改 Production | 完全可逆 |
| B | 只為 IXD 做 `landmark` 層級：改 `mapState`、手寫地形、佔位地標 | 約 1–2 天；改登錄與地圖，違反先前「不改 `mapState`／座標」的指示，且與 S0 決策 3（完整主題世界）方向不同；只在旗標建置可見 | 可逆（還原登錄與版面），但會留下一座與其他 17 座不同標準的島 |
| C | 為 IXD 建 GLB 模型 | 需要建模授權、美術方向、資產審查；數天 | 資產可移除，但製作成本不可回收 |

建議的美術方向題材（負責人提出、非必做）：互動設計實驗室、使用者流程步道、互動元件工坊、回饋與狀態轉換裝置、無障礙設計館。

選項 A 的提案（2026-12-09，文件，未核准）：[DESIGN_ARCHIPELAGO_SCENE_PLAN](DESIGN_ARCHIPELAGO_SCENE_PLAN.md)——設計群島的美術方向、六項需要負責人決定的事（美術方向、設計區版面、UI／IXD 的 `map` 項目、層級、建模授權、與 P9 S2 的順序）與批次 D0–D5。X1 仍等負責人決定。

## 3. IXD 完成報告的四項限制

| # | 限制 | 分類 | 證據 | 處理 |
|---|---|---|---|---|
| 1 | IXD04 的範例頁在主控台記錄「Blocked autofocusing on a &lt;button&gt; element in a cross-origin subframe.」 | **無害的已知副作用**（瀏覽器的政策，不是產品缺陷） | 練習頁在沙箱 `srcdoc` 框裡執行（不允許同源），Chromium 對跨來源子框擋下**文件載入時**的 `autofocus` 處理並記下這則訊息；這是瀏覽器的政策，載入時本來也不該把焦點移進預覽框。這與對話框打開時的焦點無關：`showModal()` 的對話框聚焦步驟仍會把焦點交給有 `autofocus` 的「保留訂單」：`tests/curriculum-webcode.test.ts` 在 Chromium、以網站同一個沙箱屬性執行 IXD04 的範例，「對話框打開時，焦點在『保留訂單』」這一條每次 CI 都通過 | 不改沙箱、不改範例。課文沒有提到 `autofocus` 的載入行為，不需要補充 |
| 2 | IXD14 的能力列宣告了 W7（預覽寬度與 `resize`），但課程沒有用到 | **中繼資料不一致** | IXD14 的範例與練習沒有 `widths`、`viewport` 或 `resize` 步驟；`stages` 只在建置時檢查「已建」，不影響執行或載入 | 已修：從 `IXD_SHAPES.IXD14` 拿掉 W7，`tests/ixd-capability.test.ts` 與兩份 IXD 文件同步 |
| 3 | Tailwind 掃到 IXD11 課文裡像 class 的字，多產生 241 B 沒用到的 CSS | **無害的副作用** | 一次性、241 B（壓縮前），不影響外觀或行為 | 不改 Tailwind 設定（指示：不為了可忽略的 CSS 增量改設定） |
| 4 | 手機的元素截圖高過畫面時，預覽框是空白 | **工具限制**（Chromium 不繪製畫面外的 iframe） | 同一元素在畫面內的截圖（`-view`）有內容；驗收的 E2E 與 DOM 檢查都通過 | 已以畫面內截圖補上（`docs/planning/evidence/ixd-acceptance/`）；不是產品問題 |

## 4. 怎麼重做這份稽核

- 島嶼狀態表（§1.1）：在任何 checkout 把下面的程式存成暫存檔（例如 `zz-audit.mts`，不提交），以 `node --experimental-transform-types --no-warnings --import ./scripts/trials/register.mjs zz-audit.mts` 執行。2026-12-08 在 main `b9aeed6` 的樹上執行，結果就是 §1.1 的表。

```ts
// For every island of the island registry: publication (registry status, published/total),
// the 3D world's state and tier, its region map, GLB, the sidebar preview card, the home map, and the curriculum anchor.
import { islandRegistry } from '@/lib/world/island-registry';
import { getIsland, orderedRegions } from '@/content/world';
import { islandPreviews } from '@/lib/nav/site-nav';
import { isMappedRegion } from '@/lib/islands/regions/region-layouts';
import { islands as homeIslands, databaseIsland } from '@/lib/islands/data';
const previews = islandPreviews();
const home = new Set([...homeIslands, databaseIsland].map(i => i.id));
const rows = islandRegistry().map(e => {
  const r = getIsland(e.islandId)!;
  return { id: e.islandId, code: r.code, region: e.regionId ?? 'hub', mapped: e.regionId ? isMappedRegion(e.regionId) : true,
    status: e.publicationStatus, pub: e.lessons.published, total: e.lessons.planned, mapState: r.mapState,
    state: e.visualSpec.state, tier: e.visualSpec.tier, glb: e.assetSpec.glb?.id ?? (e.assetSpec.declared ? `declared:${e.assetSpec.declared.id}` : '-'),
    tiles: e.visualSpec.terrain.tiles, preview: e.islandId in previews ? 'card' : '-', home: home.has(e.islandId) ? 'home' : '-',
    entry: r.entryPoints.map(x => x.id).join('+') || '-', targets: e.interactionSpec?.targets?.length ?? 0 };
});
console.log(['id','code','region','mapped','status','pub/total','mapState','state','tier','glb','tiles','preview','home','entry','targets'].join('\t'));
for (const x of rows) console.log([x.id, x.code, x.region, x.mapped, x.status, `${x.pub}/${x.total}`, x.mapState, x.state, x.tier, x.glb, x.tiles, x.preview, x.home, x.entry, x.targets].join('\t'));
console.log('regions mapped:', orderedRegions.map(r => `${r.id}:${isMappedRegion(r.id)}`).join(' '));
```

- Production 的路由（2026-12-08）：`curl -s -o /dev/null -w '%{http_code}'`：`/world`、`/world/design`、`/design`、`/cs` 是 404；`/regions/design`、`/curriculum`、`/curriculum/interaction-design-capstone` 是 200。
- 截圖：`evidence/post-ixd/` 的六張。Production 的四張以 Playwright 的 Chromium 對 Production 截取（桌機 1440×1000、手機 iPhone 13，減少動態）；地圖的兩張在旗標建置的檢查副本截取（`LOGIC_ISLAND_REGIONAL_WORLD=1`，同一次執行的 `regional-world.spec.ts` 42 passed／8 skipped）。
