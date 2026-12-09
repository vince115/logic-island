# 開發佇列（DEVELOPMENT-QUEUE）

> 更新日期：2026-12-09（Asia/Taipei）｜驗證基準：`origin/main` `8d5e695`（Merge PR #144；盤點從 `aea99f0` 開始，期間 #144 由負責的 Session 合併）｜資訊來源：BRANCH-INVENTORY、AUTONOMOUS_CURRICULUM_PROGRESS（`curriculum-queue.ts --check` 通過）、WORKSTREAM_CHECKPOINTS。
>
> 用法：新 Session 從這裡取任務，取之前在 WORKSTREAM_CHECKPOINTS 開自己的區塊（負責 Session、分支、PR），避免重複派工。課程「下一批」以產生的 AUTONOMOUS_CURRICULUM_PROGRESS 為準；本檔只排跨工作流的順序與依賴。

## 1. 工作線模型

| 工作線 | 範圍 | 同時活躍的分支上限 | 目前 |
|---|---|---|---|
| Project Coordinator | 治理文件、整合順序、main／Production 驗證 | 1（短命的 `governance/*`） | 本檔 |
| Curriculum | 五大區域的課程批次（批次編號依整合協定） | 2 | MIS-4b、DSY-1、CLD |
| Interactive Engines | 共用引擎與能力（CA、MD、W、資料探索） | 2 | CA10 #143、W18d #152（MD2 #144 已合併） |
| Platform | 3D 世界、導覽、手機版面、效能、在線人口 | 1（目前暫停） | #35、#44 待決 |
| Exam Engine | 試煉、題庫、模擬考 | 1（目前暫停） | `origin/trials/mvp` 待決 |

原則：main 是唯一整合基準；短命 feature branch，一批一個 PR，不為每堂課維護長期分支；同時活躍的功能分支 3～5 個；共用檔案（WORKSTREAM_CHECKPOINTS〈共用檔案的熱點〉）一次合併一個、後合併的同步。Curriculum 與 Interactive Engines 目前由同一組 Session 執行（引擎與用它的批次成對），不機械拆開。

## 2. 整合順序（進行中的 PR，依依賴）

```
#150 test/derived-counts ──► dsy/1-batch（DSY01–03，未推送）
#152 W18d ───────────────────┘（DSY 用 design-token 控制）
#143 CA10 ──► mis/4b-batch（MIS10–14，未推送）
#144 MD2（已合併 8d5e695）──► SA07、MIS04/MIS08 的 BPMN 加強
cld/0-registration（未推送）── 與上列無檔案依賴，但共用 lessons.ts、island-capabilities.json
```

建議順序：**#150 → #152 → #143 → mis/4b → dsy/1 → SA07 → CLD**。每一步後合併的 PR 照整合協定第 3 點併入最新 main、重跑 gates 再合併；課數變化以 `published-main.txt` 比對，不用預估。

## 3. 接下來最值得做的事（優先序）

| # | 任務 | 工作線 | 依賴 | 完成條件 |
|---|---|---|---|---|
| 1 | 依上節順序合併 #150、#152、#143（#144 已合併） | 各自的負責 Session | gates 通過 | main CI 與 Vercel 綠燈；Production 驗證新增或改動的課 |
| 2 | 推送並開 PR：`mis/4b-batch`（+5）、`dsy/1-batch`（+3 起）、`cld/0-registration` | Curriculum | #143、#150、#152 | 三個本機分支都有遠端與 PR；課數 322 → 330 以上 |
| 3 | ML 的 data-explorer 能力（ML-0） | Interactive Engines | AUTONOMOUS_CURRICULUM_PROGRESS 列為能力缺口第一 | 能力文件與 E2E；ML01–ML05 解鎖其他島的 39 堂。教學方式待 D-09 |
| 4 | 清理收斂：已合併分支（D-02）與停滯 PR（D-07） | Project Coordinator | 使用者決策 | 本機分支 < 40、Open PR 只剩進行中的 |
| 5 | SA07（MD2 已可用）與 SA08–SA20、UX 的引擎（MD3–MD6） | Curriculum＋Interactive Engines | #144（已合併） | 能力狀態從「缺少」變「已備妥」 |

## 4. 暫停中（等待決策）

- 試煉的結構發布與免費練習（D-05）、訪客在線人口（D-06）、P9 世界啟用與 A1-P（D-03、D-04）。
