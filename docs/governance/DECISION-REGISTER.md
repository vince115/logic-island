# 待決策登記（DECISION-REGISTER）

> 更新日期：2026-12-11（Asia/Taipei）｜驗證基準：`origin/main` `d4e0a12`｜資訊來源：BRANCH-INVENTORY、PR 狀態、WORKTREE_LIFECYCLE、使用者 2026-12-10 的指示。
>
> 只列需要使用者（產品負責人）決定的事。Agent 不代為決定；決定後記錄日期與內容，後續動作移到 DEVELOPMENT-QUEUE。

## 已決定

| ID | 事項 | 決定（2026-12-10，使用者） | 執行紀錄 |
|---|---|---|---|
| D-02 | 清理已合併的分支與 worktree | 批准有條件清理：有效變更已整合（ancestry、patch 等價或其他可靠證據）、沒有未提交／未追蹤／未推送的有效工作、沒有獨有未整合 commit、沒有活躍 Session 或 worktree 使用、不涉及未完成工作線的依賴、符合備份規範。符合即清理，不再個別請示；不符合者保留並記錄原因 | 先打 bundle（`~/dev-hub/backups/logic-island/20261210-221638-d02-cleanup/`，301 refs，fsck 0 錯誤、還原測試通過），再以 compare-and-delete 刪除本機 153、遠端 150；worktree `web` 七項全過後移除。收斂期間合併後再清理 4 批（合計本機 162、遠端 159）。WORKTREE_LIFECYCLE 已改寫。明細見 BRANCH-INVENTORY §3 |
| D-08 | 12 個含未發布試題的舊歷史分支 | 維持隔離：禁止推送、禁止合併、禁止以 PR、公開文件或上傳 bundle 洩漏；保留本機離線備份並驗證完整性與可還原性；建立不含內容的隔離清冊；檢查公開 remote 是否已有洩漏，有則立即回報、不自行改寫公開歷史。**不批准永久刪除**分支與備份 | 清冊見 BRANCH-INVENTORY §5；備份 checksum、bundle verify、還原與 SHA 比對全部通過；公開 repository 全部 331 個 ref（含 PR ref）的歷史洩漏掃描 clean |

## 待決定

| ID | 事項 | 為什麼需要決策 | 選項 | 建議 |
|---|---|---|---|---|
| D-01 | 主工作目錄停在 2026-11-12 的舊分支 `nav/unified-sidebar`（D-08 名單之一），有 12 個未提交檔（`src/*` 6 檔 2026-11-02 修改） | 切回 main 要處理這些變更；規範禁止替他人 stash／reset。已備份 patch（`20261209-223150-main-checkout-dirty/uncommitted.patch`，2026-12-10 再比對仍一致） | (a) 使用者確認變更無用後自行 `git checkout main`；(b) 維持現狀，工作都在 worktree | (a) |
| D-03 | 啟用 P9 世界（P9.8c 共用 canvas）與首頁切換 | 改變 Production 行為 | 跑 `P9_8C_RELEASE_GATE.md` 後啟用／維持關閉 | 收斂完成前維持關閉 |
| D-04 | P8 A1-P Preview 驗收 | Vercel SSO 擋住；需要使用者的 Vercel 設定 | 開放 Preview 存取／放棄 A1-P 改本機驗收 | 與 D-03 一起決定 |
| D-05 | `origin/trials/mvp`（結構檢查、免費練習、自動發布）未合併 | 題目發布與私有題庫 | 以 main 為基準重開 PR／放棄 | 收斂後重開（EXAM-1） |
| D-06 | 訪客在線人口 #44 | Upstash、環境變數、Firewall、隱私文字 | 建資料庫並啟用／維持 Draft／關閉 | 維持 Draft |
| D-07 | 停滯 PR：#7（P6 發布紀錄，衝突）、#35（手機版面，衝突）；P9 原型分支 `p9/1-visual-prototype`、`p9/1c-camera-flight`、`p9/7-shared-canvas-proto`（含 `P9_7_SINGLE_CANVAS_FEASIBILITY.md`，不在 main）；`p8/a1p-preview-acceptance`、`preview/a1p-world` | 歷史文件是否保存、程式修正是否重做 | 文件同步後合併保存／關閉；#35 依 P9.8 版面重做或關閉 | #7 與 P9.7 報告同步後合併保存；#35 關閉 |
| D-09 | ML 島的教學方式 | 先前記錄為待使用者決定 | — | ENG-ML0 開始前決定 |
| D-10 | Claude Session 封存 | 封存由使用者在側欄操作 | PROJECT-STATUS §5 的「封存」列 | 封存 |
| D-12 | 收斂後的排程：DSY-3、CLD-3b、UX-1（開啟第 26 座島）、ENG-MD3、ENG-ML0 哪些先開 | 收斂期間暫停新工作線；UX-1 是新的課程島 | DEVELOPMENT-QUEUE §2 | 先開 DSY-3 與 ENG-MD3（既有島、能力已備妥或明確），UX-1 在 MD3 之後 |
| D-11 | D-08 分支的最終處置 | 本階段不批准永久刪除 | 維持隔離／日後刪除本機分支（保留離線 bundle） | 維持隔離 |
