# 課程準備度稽核與 ML-0 決策說明（2026-12-08）

> 範圍：互動設計島完成之後（Production 314／520），剩下的 206 堂規劃中課程，每座島**實際卡在哪裡**；以及機器學習島（ML-0）的決策現況。數字都由登錄與藍圖計算：`scripts/curriculum-queue.ts --check`（[AUTONOMOUS_CURRICULUM_PROGRESS](AUTONOMOUS_CURRICULUM_PROGRESS.md) 與登錄一致）、`docs/planning/data/curriculum-blueprint.json` 的先修、`src/content/curriculum/lessons.ts` 的 `*_SHAPES` 與 `*_STAGES_BUILT`。本文件不改任何課程、能力或登錄。

## 0. 結論

- 206 堂分在 11 座島。依「卡在哪裡」分成五類（§1）：**已備妥 4 堂**（MIS06–MIS09）、**缺引擎能力**（SA、MIS10 以後、UX、DSY、CLD、OPS01–OPS04）、**缺登錄或課程形狀**（UX、DSY、CLD、OPS 還沒有 `*_SHAPES` 與島嶼準備文件）、**先修未發布**（DL、LLM04 以後、GEN03 以後、AG、OPS05 以後都在 ML 之後）、**待負責人決定**（只有 ML-0 的一個確認，§2）。
- **不是每座被擋住的島都要負責人決定。** SA 的四個架構問題已在 2026-12-06 決定（[SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §14.1a），剩下的是工程工作（MD2–MD6、CA4–CA6）；MIS 的 CA10、CA11 也是已設計好的工程工作（[MIS0](../curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md) §0、§5）；UX、DSY、CLD、OPS01–OPS04 需要的是能力設計與登錄，不是新的產品決策。
- **131 堂在 ML 之後**（ML 25、DL 25、LLM 22、GEN 18、AG 25、OPS 16）。不受 ML 影響的是 75 堂：SA07–SA20（14）、MIS06–MIS20（15）、UX（15）、DSY（12）、CLD（15）、OPS01–OPS04（4）。
- **ML-0 不缺新的架構決定。** 負責人在 2026-12-04 已批准「混合式互動教學架構」（四層 A–D），涵蓋這座島的教學方式；但這份批准是由另一個 Session 轉交給 AI 課程 Session 的，AI 課程 Session 依規則不把轉交的訊息當成負責人的批准，從 12-04 起在等負責人**親自確認一次**。這是唯一卡住 131 堂的事（§2.2）。
- 佇列的已知限制：`island-capabilities.json` 的狀態是**每座島一個**，所以 MIS 顯示「缺少」，雖然 MIS06–MIS09 已經可以寫（§3）。

## 1. 每座島的準備度

分類：**R** 已備妥（能力已建、課程形狀已登錄、先修已發布）；**E** 缺引擎能力；**S** 缺登錄或課程形狀（`*_SHAPES`、島嶼準備文件）；**P** 先修未發布；**D** 待負責人決定。一座島的不同段落可以屬於不同類別。

| 島 | 剩下 | 段落與類別 | 具體缺什麼 | 誰的工作線 |
|---|---|---|---|---|
| 系統分析與設計島 SA | 14（SA07–SA20） | SA07：**E** | MD2（流程核心、BPMN、DFD；`process-model` 活動）。四個架構決定已做（SA0 §14.1a），課程形狀表已寫好（SA0 §3），`SA_SHAPES` 只到 SA06 | 網頁／設計／SA／MIS 工作線 |
| | | SA08–SA20：**E**（依序） | MD3（類別圖、program-code 配對）、MD4（循序圖）、MD5（活動與狀態）、MD6（元件與 C4）；CA4（已建）、CA5、CA6。SA11、SA13、SA16、SA19 不帶 † 時是一般程式課，但編號即位置，要等 SA10 之前的課 | 同上 |
| 管理資訊系統島 MIS | 15（MIS06–MIS20） | MIS06–MIS09：**R** | CA7、CA8、CA9 已建，`MIS_SHAPES` 有四列，作者限制在 MIS0 §14.5；MIS08 以步驟表發布、BPMN 等 MD2（負責人 2026-12-06 的決定，同 MIS04） | 同上 |
| | | MIS10–MIS14：**E**＋**S** | CA10（供應鏈週期模擬）、MIS11 的 SQL 資料集 `warehouse`／`warehouse-b`；`MIS_SHAPES` 的列 | 同上 |
| | | MIS15–MIS19：**E**＋**S** | CA11（投資組合、`portfolio` 練習）；MIS16 發布前要有合格的專業人士審閱（MIS0 §9.1a），在那之前不得宣稱已審閱 | 同上 |
| | | MIS20：依序 | 綜合專題，用已建的階段 | 同上 |
| 機器學習島 ML | 25 | **D**（確認）→ **E** | 見 §2。能力提案 M1 `ml-explorer`、M2 CI 科學 Python | AI 課程工作線 |
| 深度學習島 DL | 25 | **P**＋**E** | DL01 需要 ML09；M4 `nn-explorer` | AI 課程工作線 |
| 大型語言模型島 LLM | 22（LLM04–LLM25） | **P** | LLM04 需要 DL18（編號即位置，LLM05 以後也要等）；M5 attention | AI 課程工作線 |
| 生成式 AI 島 GEN | 18（GEN03–GEN20） | **P** | GEN03 需要 DL01 | AI 課程工作線 |
| AI 代理島 AG | 25 | **P**＋**E** | AG01 需要 LLM10；agent trace 能力 | AI 課程工作線 |
| AI 工程與 MLOps 島 OPS | 20 | OPS01–OPS04：**E**＋**S** | 先修 SA01、LLM01、CN14 都已發布；藍圖活動是 pipeline-diagram、deployment-simulator 等，devops-explorer 的 D1／D2 可能涵蓋一部分，需要 OPS-0 的對應表 | AI 課程工作線 |
| | | OPS05–OPS20：**P** | OPS05 需要 DL08 | AI 課程工作線 |
| UX 研究島 UX | 15 | **S**＋**E** | 先修只有島內的課。UX01（case-study-board）可用 case-analysis；UX02 是 `process-model`（MD2），編號即位置，所以 UX02 以後要等 MD2；UX05、UX11（data-explorer）大概可以用 CA7／CA8。需要 UX-0（`uxFromBlueprint`、`UX_SHAPES`、島嶼準備文件） | 網頁／設計工作線 |
| 設計系統島 DSY | 12 | **S**＋**E** | DSY02–DSY04 是新的 design-token board 能力（不存在）；DSY07 可用 W5 的無障礙檢查；DSY10 pipeline-diagram；DSY11 `process-model`（MD2）。需要 DSY-0 的能力設計 | 網頁／設計工作線 |
| 雲端基礎設施島 CLD | 15 | **S**＋**E** | 島外先修 LNX12、SRV01 已發布。活動是 architecture-diagram（DB 島已有）、deployment-simulator（devops-explorer D2 已有）、case-study-board、decision-simulation、cost-calculator、pipeline-diagram；需要 CLD-0 的對應表，可能只要少量新階段 | 系統與雲端工作線（AI 課程 Session 先前負責 DKR、CICD、KUB） |

> 2026-12-09 UX-0：逐課稽核見 [UX0_UX_RESEARCH_CAPABILITY](../curriculum/UX0_UX_RESEARCH_CAPABILITY.md)。今天的引擎可寫 UX01–UX09（UX02 用 MD2 的 BPMN 子集；UX09 的旅程地圖用 case-analysis 的格狀表與 CA8 的折線圖）；UX10 等新的引擎階段 MD7（資訊架構樹）；依 01..n 規則，UX11、UX12 跟著等 UX10；UX13 的線框用設計實驗室的既有控制項（表達不了的改用 case-analysis，UX0 §4 D4），UX13–UX15 依編號跟著等 UX12。
>
> 2026-12-09 DSY-0：逐課稽核見 [DSY0_DESIGN_SYSTEMS_CAPABILITY](../curriculum/DSY0_DESIGN_SYSTEMS_CAPABILITY.md)。今天的引擎可寫 DSY01、DSY02、DSY05–DSY09（DSY10 待探針）；DSY03、DSY04 等 W18d（token 參照控制項與選擇器範圍的自訂屬性，不是新的 board 能力）；DSY11 等 MD2；依 01..n 規則，DSY12 的發布也等 DSY11。

### 1.1 網頁／設計／SA／MIS 工作線的順序（完成既有課程優先）

1. **MIS06–MIS09**（R，4 堂）：不需要新引擎，照 MIS0 §14.5 的限制寫。
2. **MD2**：同時解開 SA07、MIS04 與 MIS08 的 BPMN 補充（升 1.1.0）、UX02／UX09／UX10／UX12、DSY11 — 一個能力解開最多課。
3. **SA07** 之後依序 MD3–MD6、CA5、CA6 與 SA08–SA20；MIS 的 CA10（含 `warehouse`）、CA11 與 MIS10–MIS20。
4. UX-0、DSY-0 的能力設計（不需要負責人決定，除非設計中出現新的產品取捨）。

AI 課程工作線的島（ML、DL、LLM、GEN、AG、OPS）與 CLD 不由這條工作線開工，避免重複（§2.5）。

## 2. ML-0：機器學習島

### 2.1 原本的問題（AI 課程 Session，2026-11-22、11-24）

「機器學習島要怎麼教？」

| 選項 | 內容 | 代價 |
|---|---|---|
| (a) 只用 Python 標準函式庫，從頭實作 | 沿用 `python-code`：CI 以標準函式庫的 Python 實際執行並比對輸出 | 不增加依賴、不改 CI；但與業界工具（NumPy、scikit-learn）不同 |
| (b) 加入 NumPy／scikit-learn | 課程程式接近實務 | CI 要安裝鎖版套件；在頁面上執行要另外規劃 |

### 2.2 現況

- **負責人在 2026-12-04 的決定**（寫在給課綱工作線的指示裡，並註明要交給等待 ML 教學方式決策的 AI 課程 Session）：採用「混合式互動教學架構」——A 概念視覺化（迴歸、分類、分群、梯度下降、損失、神經網路、反向傳播、embedding、attention）；B 真實 Python 運算（評估 Pyodide、NumPy、scikit-learn；小型可重現的資料集；**不得使用預先寫死的訓練結果**）；C 輕量深度學習（輕量 JavaScript 數值運算或 TensorFlow.js，說明與正式框架的差異）；D LLM／生成式 AI（能用真實演算法的實際執行，模擬要標示為教學模擬）。限制：不要求付費 API Key、不加必要的付費服務、不放進首頁初始 bundle、依課程 lazy load、優先 Web Worker、要有逾時／取消／重設、支援手機、不降低發布閘門。「一般技術選型與可逆的實作決策可自行完成」；只有重大架構變更、不可接受的效能成本、付費服務、授權疑慮、破壞性操作才需要再問。該文也寫明 Pyodide、TensorFlow.js 是「建議評估的技術，而非強制指定的依賴」。
- 這份決定已經回答了 §2.1：不是 (a) 或 (b) 二選一，而是 A 層用 TypeScript 的決定性實作、B 層用真實的 Python 科學套件。
- **卡住的只有一件事**：這段文字是由課綱工作線的 Session 轉給 AI 課程 Session 的。AI 課程 Session 依規則不把其他 Session 轉來的訊息當成負責人的批准，從 2026-12-04 起問負責人：「FE Session 轉來的 Hybrid Interactive Learning 計畫是你的決定嗎？」（按鈕：Yes, go ahead／No, wait），一直沒有回覆。課綱工作線同樣不能代替負責人回答。

**需要負責人做的事**：在 AI 課程 Session 回答一次「是／否」。回答「是」之後，該 Session 依下面的計畫開工；回答「否」，ML 維持現狀，131 堂繼續等。

### 2.3 AI 課程 Session 的計畫（2026-12-04 的盤點，原文在該 Session 的暫存區，摘要保存於此）

| 能力 | 層 | 內容 | 解開 |
|---|---|---|---|
| M1 `ml-explorer` | A | TypeScript、決定性：有種子的資料集、線性／邏輯迴歸、梯度下降、kNN、決策樹、k-means、指標、即時圖 | ML 全島的互動活動 |
| M2 CI 科學 Python | B | CI 安裝鎖版的 NumPy、pandas、scikit-learn，實際執行課程程式並比對輸出（不是寫死的結果） | ML02 以後的 Python 程式 |
| M3 `python-run` | B | Pyodide 在 Web Worker、課程頁 lazy load、逾時／取消／重設 | 學習者在瀏覽器實際執行 |
| M4 `nn-explorer` | C | TypeScript 的小型自動微分與 MLP、optimizer、loss／accuracy 曲線 | DL01–DL07、DL11、GEN03、GEN04 |
| M5 attention | D | 擴充 `llm-explorer`：self-attention、多頭、KV cache | DL16–DL18、LLM04、LLM22 |

順序：M1＋M2 → ML-1（ML01–ML04）→ ML 其餘 → M4 → DL → GEN03／GEN04、LLM04 以後；M3 與 ML 批次平行。解開的關鍵鏈：ML01 → ML02 → ML03 → ML04 → ML05 → ML09 → **DL01**（→ GEN03）→ DL02 → DL03（→ GEN04）→ … → DL18 → **LLM04**。

### 2.4 在已批准的架構內，還沒定的技術選擇

這些屬於「一般技術選型與可逆的實作決策」，依 12-04 的授權可以由 AI 課程 Session 自行決定；列在這裡是為了讓負責人知道預設值與成本，**不是**本文件替負責人批准。

| 選擇 | 選項 | 建議的預設 | 影響的課 | 成本與執行效能 | 可逆性 |
|---|---|---|---|---|---|
| B 層的 Python 在哪裡執行 | ① 只在 CI（M2）：頁面顯示程式與 CI 驗證過的輸出，互動由 A 層負責 ② 瀏覽器內的 Pyodide（M3） ③ 兩者 | 先 ①，再以量測決定 ② 是否上線 | ML02 以後有 Python 程式的課；DL 的部分課 | ①：CI 多一個安裝鎖版 wheel 的步驟，加上執行時間（CI 目前約 30–35 分鐘、上限 45 分鐘，宜放在獨立步驟並快取）；頁面零成本。②：每堂課第一次執行要下載 Pyodide 與套件，scikit-learn 會帶入 SciPy，大小從數 MB 到數十 MB（**未量測**），手機上可能是「不可接受的效能成本」，那就要回到負責人 | ①：移除 CI 步驟即可。②：課程依賴瀏覽器執行後，要移除就得給替代方案 |
| C 層的數值運算 | TypeScript 自己的小型自動微分（M4） ／ TensorFlow.js | M4（沒有新的執行期依賴、決定性、小） | DL01–DL07、DL11、GEN03、GEN04 | M4：數十 KB 等級的課程 chunk（未量測）；TensorFlow.js 是額外的大型依賴（未量測） | 都在課程頁的 lazy chunk，可替換 |
| 資料集 | 有種子的合成資料 ／ 授權清楚的小型公開資料集 | 合成資料為主；公開資料集要先確認授權 | ML 全島 | 放在儲存庫，KB 等級 | 可替換 |
| 檢查方式 | 寫死的預期值 ／ 由引擎算出 | 由引擎或 CI 實際算出（負責人的要求：不得寫死訓練結果） | 全部 | — | — |

### 2.5 協調

- 網頁／設計／SA／MIS 工作線不碰 ML-0 的檔案與批次號（批次 60 保留給 AI 課程 Session 的第一個 ML 批次）。
- 本文件合併後，以 FYI 告知 AI 課程 Session 文件位置；回答 §2.2 的確認仍要由負責人親自在該 Session 做。

## 3. 佇列的已知限制

`scripts/curriculum-queue.ts` 的能力狀態來自 `island-capabilities.json`，**一座島一個狀態**。MIS 的狀態是 `missing`（MIS-3a 的紀錄：「`status` 維持 `missing`，由負責人決定」），所以佇列寫「目前沒有能力已備妥、先修已滿足的島嶼」，但 MIS06–MIS09 其實可以寫（`MIS_SHAPES` 有列、階段已建）。同樣，SA 寫「缺少」，但它缺的是 MD2 這個具體階段。

可能的改進（另案，不在本文件做）：佇列直接讀 `*_SHAPES` 與 `*_STAGES_BUILT`，以「下一堂的形狀已登錄、它要的階段都已建」判斷「可以寫」，而不是看整座島的狀態。這會改變自動選擇的結果（MIS06 會排在 ML 之前），屬於佇列規則的改變。

## 4. 怎麼重做

- `node --experimental-transform-types --no-warnings --import ./scripts/trials/register.mjs scripts/curriculum-queue.ts --check`：佇列文件與登錄一致。
- 各島的段落：`docs/planning/data/curriculum-blueprint.json` 的 `prerequisites` 與 `activity`；`src/content/curriculum/lessons.ts` 的 `SA_SHAPES`、`MIS_SHAPES`、`MODEL_STAGES_BUILT`、`CASE_STAGES_BUILT`。
- 等 ML 的課數：每一堂未發布的課，沿先修（加上同島的前一堂，因為編號即位置）往回找，遇到未發布的 ML 課就算。存成暫存檔、以 `scripts/trials/register.mjs` 執行（同 [POST_IXD_CONSISTENCY_AUDIT](POST_IXD_CONSISTENCY_AUDIT.md) §4）；2026-12-08 的結果是 206 堂中 131 堂。

```ts
// Which unpublished lessons wait on the machine-learning island, directly or through others,
// counting the publish order (an island's lesson n needs its lessons 1..n-1 published first).
import { catalogLessons } from '@/content/world/catalog';
const pub = new Set(catalogLessons.filter(l => l.lessonStatus === 'complete').map(l => l.lessonId as string));
const byIsland = new Map<string, string[]>();
for (const l of catalogLessons) byIsland.set(l.islandId, [...byIsland.get(l.islandId) ?? [], l.lessonId]);
const effective = new Map<string, string[]>();
for (const l of catalogLessons) {
  const own = byIsland.get(l.islandId)!, i = own.indexOf(l.lessonId);
  effective.set(l.lessonId, [...l.prerequisites, ...(i > 0 ? [own[i - 1]] : [])]);
}
const memo = new Map<string, boolean>();
const waitsOnML = (id: string, seen = new Set<string>()): boolean => {
  if (memo.has(id)) return memo.get(id)!;
  if (seen.has(id)) return false; seen.add(id);
  const r = !pub.has(id) && (id.startsWith('ML') || effective.get(id)!.some(p => !pub.has(p) && waitsOnML(p, seen)));
  memo.set(id, r); return r;
};
const open = catalogLessons.filter(l => !pub.has(l.lessonId));
const rows = new Map<string, { total: number; ml: number; first?: string; free: string[] }>();
for (const l of open) {
  const r = rows.get(l.islandId) ?? { total: 0, ml: 0, free: [] }; r.total++;
  if (waitsOnML(l.lessonId)) { r.ml++; r.first ??= l.lessonId; } else r.free.push(l.lessonId);
  rows.set(l.islandId, r);
}
let all = 0, ml = 0;
for (const [island, r] of rows) { all += r.total; ml += r.ml; console.log([island, r.total, r.ml, r.first ?? '-', r.free.slice(0, 6).join(',') + (r.free.length > 6 ? `…(${r.free.length})` : '')].join('\t')); }
console.log('unpublished', all, 'waiting on ML', ml);
```
