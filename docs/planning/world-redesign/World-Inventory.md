# 世界盤點（World Inventory）

> World Redesign P0，2026-12-28。基準：`origin/main` `fcb5104b`；正式站運行 `00c1c701`（V1.0.1），兩者的 `src` 與 `public` 沒有差異。
> 數字由程式讀取課程 Registry（`src/content/curriculum`、`src/content/world`）算出，不是抄自舊文件。

## 1. 結論

| 項目 | 數量 | 依據 |
|---|---:|---|
| 群島（課程分類） | **5** | Registry 的 region |
| 學科島 | **29** | kind = subject |
| 功能島 | **1** | 互動實驗島，kind = tool，0 課，不屬於任何群島 |
| 課程 | **520** | 520 個 ID、520 個網址代稱都不重複，全部已發布 |

**首頁的五座島不是另外五座島。** 基礎程式、資料結構、演算法、資料庫應用四座，本來就是「程式與資訊群島」8 座中的 4 座，課程 ID 與網址完全相同；第五座互動實驗島是獨立的功能島。因此「5＋5」會把四座島算兩次，正確說法是 **5 個群島、29 座學科島、1 座功能島**。

## 2. 五座舊入口與五大群島

| 首頁舊入口 | 所屬群島 | 是否共用課程 ID | 性質 | 地圖上是否重複 |
|---|---|---|---|---|
| 基礎程式島 | 程式與資訊 | 是（F01–F20） | 學科島 | 首頁一次；群島清單一次；隱藏的 P9 地圖一次 |
| 資料結構島 | 程式與資訊 | 是（D01–D20） | 學科島 | 同上 |
| 演算法島 | 程式與資訊 | 是（A01–A20） | 學科島 | 同上 |
| 資料庫應用島 | 程式與資訊 | 是（DB01–DB20） | 學科島 | 同上 |
| 互動實驗島 | 無 | 無課程 | 功能島，入口 `/learn` | 首頁一次；P9 地圖中是中央島 |

同一座島有多個入口，但只有一份課程資料與一份學習進度，沒有重複的課程。

注意一個現有的顯示差異：首頁寫「6 個互動實驗」，P9 地圖寫「12 個」。兩者都有依據（首頁只算演算法實驗，`/learn` 另有 6 個工具實驗），但使用者看到會困惑，P1 應統一。

## 3. 已經完成、但正式站沒有顯示的內容

| 內容 | 狀態 | 為什麼看不到 |
|---|---|---|
| 25 座學科島的 3D 位置 | 課程全部發布，首頁地圖沒有它們，只能由清單進入 | 首頁地圖只有五座島；登錄狀態仍是 `planned` |
| P9 世界地圖與五張群島地圖（29 座島全在） | 已合併，可操作 | 旗標 `LOGIC_ISLAND_P9_PROTOTYPE` 關閉；決策 D-03「維持關閉」 |
| P8 區域世界 `/world` | 已合併 | 旗標 `LOGIC_ISLAND_REGIONAL_WORLD` 關閉；已被 P9 取代 |
| 28 座島的程序生成地標 | 已合併 | 只有 P9 使用 |
| 共用畫布切換 | 已合併 | `LOGIC_ISLAND_P9_SHARED_CANVAS` 關閉；記憶體例外與真機驗收未完成 |
| 試煉 `/trials` | 已合併 | `LOGIC_ISLAND_TRIALS` 關閉；決策 D-05 |
| 在線人口 | Draft PR #44 | 未合併；決策 D-06；本次範圍外 |
| 資料庫島、大型語言模型島的 GLB | 在分支 `m3/mobile-marker-occlusion-fix` | 未合併 |

正式站實測：`/world`、`/cs`、`/ai`、`/trials` 都是 404；`/regions/<群島>` 是 200 的清單頁。

**沒有「只做一半」的 3D 場景**：P9 的六張場景都能開啟並操作。未完成的是驗收（真機、記憶體），不是畫面。

## 4. 資產矩陣

所有島共同具備：課程清單入口、`public/images/islands/` 的封面圖、課程頁。地標件數取自 `src/components/p9/landmarks/`；互動實驗島的地標是本次原型新做的，尚未提交。全站正式使用的島嶼 GLB 只有一個：`basics-island.v2.1.glb`，879,708 bytes、9,800 個三角形、2 種材質、無貼圖。

| 島 | ID／代碼 | 課程歸屬 | 課數 | 入口 | 在首頁地圖 | 3D 資產 | 建議 |
|---|---|---|---:|---|---|---|---|
| 基礎程式島 | `foundations`／F | 程式與資訊群島 | 20 | `/curriculum#island-foundations` | 是 | GLB（v2.1） | 保留；升為母島 |
| 資料結構島 | `structures`／DS | 程式與資訊群島 | 20 | `/curriculum#island-structures` | 是 | 程序生成，103 件 | 保留；橋接母島 |
| 演算法島 | `algorithms`／AL | 程式與資訊群島 | 20 | `/curriculum#island-algorithms` | 是 | 程序生成，55 件 | 保留；改由母島橋接 |
| 程式語言島 | `programming-languages`／PL | 程式與資訊群島 | 20 | `/curriculum#island-programming-languages` | 否 | 程序生成，51 件 | 保留；放進群島地圖 |
| 資料庫應用島 | `databases`／DB | 程式與資訊群島 | 20 | `/curriculum#island-databases` | 是 | 程序生成，55 件 | 保留；改搭船 |
| 計算機網路島 | `networks`／CN | 程式與資訊群島 | 20 | `/curriculum#island-networks` | 否 | 程序生成，42 件 | 保留；放進群島地圖 |
| 系統分析與設計島 | `systems-analysis`／SA | 程式與資訊群島 | 20 | `/curriculum#island-systems-analysis` | 否 | 程序生成，36 件 | 保留；放進群島地圖 |
| 管理資訊系統島 | `information-systems`／MIS | 程式與資訊群島 | 20 | `/curriculum#island-information-systems` | 否 | 程序生成，45 件 | 保留；放進群島地圖 |
| AI 基礎島 | `ai-foundations`／AIF | AI 人工智慧群島 | 20 | `/curriculum#island-ai-foundations` | 否 | 程序生成，27 件 | 保留；放進群島地圖 |
| 機器學習島 | `machine-learning`／ML | AI 人工智慧群島 | 25 | `/curriculum#island-machine-learning` | 否 | 程序生成，49 件 | 保留；放進群島地圖 |
| 深度學習島 | `deep-learning`／DL | AI 人工智慧群島 | 25 | `/curriculum#island-deep-learning` | 否 | 程序生成，89 件 | 保留；放進群島地圖 |
| 大型語言模型島 | `large-language-models`／LLM | AI 人工智慧群島 | 25 | `/curriculum#island-large-language-models` | 否 | 程序生成，40 件 | 保留；放進群島地圖 |
| 生成式 AI 島 | `generative-ai`／GEN | AI 人工智慧群島 | 20 | `/curriculum#island-generative-ai` | 否 | 程序生成，38 件 | 保留；放進群島地圖 |
| AI 代理島 | `ai-agents`／AG | AI 人工智慧群島 | 25 | `/curriculum#island-ai-agents` | 否 | 程序生成，40 件 | 保留；放進群島地圖 |
| AI 工程與 MLOps 島 | `ai-engineering`／OPS | AI 人工智慧群島 | 20 | `/curriculum#island-ai-engineering` | 否 | 程序生成，37 件 | 保留；放進群島地圖 |
| UI 設計島 | `ui-design`／UI | 數位設計群島 | 15 | `/curriculum#island-ui-design` | 否 | 程序生成，33 件 | 保留；放進群島地圖 |
| UX 研究島 | `ux-research`／UX | 數位設計群島 | 15 | `/curriculum#island-ux-research` | 否 | 程序生成，34 件 | 保留；放進群島地圖 |
| 互動設計島 | `interaction-design`／IXD | 數位設計群島 | 14 | `/curriculum#island-interaction-design` | 否 | 程序生成，35 件 | 保留；放進群島地圖 |
| 設計系統島 | `design-systems`／DSY | 數位設計群島 | 12 | `/curriculum#island-design-systems` | 否 | 程序生成，46 件 | 保留；放進群島地圖 |
| 網頁基礎島 | `web-foundations`／WEB | 網頁與應用開發群島 | 15 | `/curriculum#island-web-foundations` | 否 | 程序生成，32 件 | 保留；放進群島地圖 |
| 前端開發島 | `frontend`／FE | 網頁與應用開發群島 | 15 | `/curriculum#island-frontend` | 否 | 程序生成，35 件 | 保留；放進群島地圖 |
| 響應式設計島 | `responsive-design`／RWD | 網頁與應用開發群島 | 12 | `/curriculum#island-responsive-design` | 否 | 程序生成，47 件 | 保留；放進群島地圖 |
| 行動應用島 | `mobile-apps`／MOB | 網頁與應用開發群島 | 13 | `/curriculum#island-mobile-apps` | 否 | 程序生成，30 件 | 保留；放進群島地圖 |
| Linux 系統島 | `linux-systems`／LNX | 系統與雲端工程群島 | 15 | `/curriculum#island-linux-systems` | 否 | 程序生成，45 件 | 保留；放進群島地圖 |
| Docker 容器島 | `docker-containers`／DKR | 系統與雲端工程群島 | 15 | `/curriculum#island-docker-containers` | 否 | 程序生成，42 件 | 保留；放進群島地圖 |
| 網路與伺服器島 | `network-servers`／SRV | 系統與雲端工程群島 | 14 | `/curriculum#island-network-servers` | 否 | 程序生成，46 件 | 保留；放進群島地圖 |
| 雲端基礎設施島 | `cloud-infrastructure`／CLD | 系統與雲端工程群島 | 15 | `/curriculum#island-cloud-infrastructure` | 否 | 程序生成，49 件 | 保留；放進群島地圖 |
| DevOps 與 CI/CD 島 | `devops-cicd`／CICD | 系統與雲端工程群島 | 15 | `/curriculum#island-devops-cicd` | 否 | 程序生成，35 件 | 保留；放進群島地圖 |
| Kubernetes 與可靠性工程島 | `kubernetes-reliability`／KUB | 系統與雲端工程群島 | 15 | `/curriculum#island-kubernetes-reliability` | 否 | 程序生成，44 件 | 保留；放進群島地圖 |
| 互動實驗島 | `labs`／LAB | 無（工具島） | 0 | `/learn` | 是 | 程序生成，52 件 | 保留；獨立功能島，改搭船 |

課數合計 520。沒有需要合併或刪除的島。

## 5. 四張結構圖

### 5.1 課程分類樹

```mermaid
flowchart LR
  ALL["全站 520 課"]
  ALL --> cs["程式與資訊群島<br/>8 島 · 160 課"]
  cs --> csL["基礎程式島 20<br/>資料結構島 20<br/>演算法島 20<br/>程式語言島 20<br/>資料庫應用島 20<br/>計算機網路島 20<br/>系統分析與設計島 20<br/>管理資訊系統島 20"]
  ALL --> ai["AI 人工智慧群島<br/>7 島 · 160 課"]
  ai --> aiL["AI 基礎島 20<br/>機器學習島 25<br/>深度學習島 25<br/>大型語言模型島 25<br/>生成式 AI 島 20<br/>AI 代理島 25<br/>AI 工程與 MLOps 島 20"]
  ALL --> design["數位設計群島<br/>4 島 · 56 課"]
  design --> designL["UI 設計島 15<br/>UX 研究島 15<br/>互動設計島 14<br/>設計系統島 12"]
  ALL --> web["網頁與應用開發群島<br/>4 島 · 55 課"]
  web --> webL["網頁基礎島 15<br/>前端開發島 15<br/>響應式設計島 12<br/>行動應用島 13"]
  ALL --> sys["系統與雲端工程群島<br/>6 島 · 89 課"]
  sys --> sysL["Linux 系統島 15<br/>Docker 容器島 15<br/>網路與伺服器島 14<br/>雲端基礎設施島 15<br/>DevOps 與 CI/CD 島 15<br/>Kubernetes 與可靠性工程島 15"]
  LAB["互動實驗島（工具，0 課）"]
```

### 5.2 現在的 3D 地理（正式站首頁）

```mermaid
flowchart LR
  F["基礎程式"] ---|木橋| D["資料結構"]
  D ---|石橋| A["演算法"]
  D ---|木橋| DB["資料庫應用"]
  A ---|石橋| L["互動實驗"]
```

![正式站首頁地圖](images/logic-live.jpg)

### 5.3 現在的網站導覽

```mermaid
flowchart TD
  H["首頁地圖 /"] --> I["島嶼面板 /?island=…"]
  H --> R["群島清單頁 /regions/…"]
  H --> C["完整課綱 /curriculum"]
  H --> L["互動實驗 /learn"]
  I --> S["課程頁 /curriculum/…"]
  R --> C
  C --> S
  S -->|情境側欄| C
```

### 5.4 三者對應

```mermaid
flowchart LR
  subgraph 分類
    CS["程式與資訊 8 島"]
    O["其他四群島 21 島"]
    T["工具 1 島"]
  end
  subgraph 首頁3D
    M4["4 座島"]
    M1["互動實驗島"]
    N["不在地圖上"]
  end
  subgraph 導覽
    P["島嶼面板"]
    Q["群島清單頁"]
    LE["/learn"]
  end
  CS -->|4 島| M4 --> P
  CS -->|另 4 島| N
  O --> N --> Q
  T --> M1 --> LE
```

問題就在這裡：同一個群島的 8 座島，4 座有 3D 位置、4 座沒有；其餘 21 座全部沒有。地圖看起來像「五座島的網站」，實際內容是 29 座。

## 6. Git 與工作階段

- 本次在隔離 worktree 的獨立分支進行，不影響 `main` 與其他 Session 的 worktree。
- 未提交的變更只有本次的本機原型（方案 B），不在這個 PR 裡。
- 情境側欄（V1.0.1，PR #378）已合併並上線，本次只讀取，沒有修改。
- 尚未關閉的 PR：#383、#382、#381、#44（Draft）、#35、#7，都不屬於本次。

重算方式：讀取上述兩個 Registry 目錄，依 region 分組並比對 ID 與網址代稱是否重複。
