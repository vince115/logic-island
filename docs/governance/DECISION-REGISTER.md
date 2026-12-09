# 待決策登記（DECISION-REGISTER）

> 更新日期：2026-12-09（Asia/Taipei）｜驗證基準：`origin/main` `8d5e695`（Merge PR #144；盤點從 `aea99f0` 開始，期間 #144 由負責的 Session 合併）｜資訊來源：BRANCH-INVENTORY、PR 狀態、WORKTREE_LIFECYCLE、Session 記憶中的使用者決策紀錄。
>
> 只列需要使用者（產品負責人）決定的事。Agent 不代為決定；決定後在「決定」欄記錄日期與內容，並把後續動作移到 DEVELOPMENT-QUEUE。

| ID | 事項 | 為什麼需要決策 | 選項 | 建議 | 決定 |
|---|---|---|---|---|---|
| D-01 | 主工作目錄停在舊分支 `nav/unified-sidebar`，有 12 個未提交檔（`src/*` 6 檔，2026-11-02 修改） | 切回 main 需要處理這些變更；規範禁止 stash／reset 他人變更 | (a) 確認變更已無用 → 使用者自行 `git checkout main`（變更已備份為 patch）；(b) 保留現狀，所有工作在 worktree | (a)：主目錄回到 main，之後新 worktree 數量才有意義 | |
| D-02 | 刪除已合併的分支（本機 140、遠端 139）與已取代的 WIP（E 類 12 個） | WORKTREE_LIFECYCLE §4「不刪除已合併的 branch」；刪除遠端分支是對外操作 | (a) 修改規範，允許刪除已證實合併的分支（保留 tag 或 bundle）；(b) 維持不刪 | (a)，先打 bundle；只刪 A 與 E 類 | |
| D-03 | 啟用 P9 世界（P9.8c 共用 canvas）與首頁切換 | 改變 Production 行為；有 release gate 文件 | 依 `P9_8C_RELEASE_GATE.md` 跑閘門後啟用／維持關閉 | 課程收斂前維持關閉 | |
| D-04 | P8 A1-P Preview 驗收 | Vercel SSO 擋住 Preview；需要使用者的 Vercel 設定 | 開放 Preview 存取／放棄 A1-P 改以本機驗收 | 若 D-03 維持關閉，A1-P 一併暫停 | |
| D-05 | `origin/trials/mvp`（結構檢查、免費練習、自動發布工具）未合併 | 涉及題目發布與私有題庫 | 重新以 main 為基準開 PR 並跑 leak scan／放棄 | 待 Exam Engine 恢復時重開 PR，不直接合併 | |
| D-06 | 訪客在線人口 #44（Draft，衝突） | Upstash 資料庫、環境變數、Firewall、隱私文字 | 建資料庫並啟用／維持 Draft／關閉 | 維持 Draft 至課程收斂後 | |
| D-07 | 停滯 PR：#7（P6 發布紀錄，衝突）、#17（P9 提案）、#19（P9 島嶼視覺標準）、#35（手機版面，衝突）；P9.7 可行性報告不在 main | 文件是否保留為歷史紀錄、程式修正是否重做 | 合併文件 PR 作為歷史／關閉；#35 依現在的 P9.8 版面重做或關閉 | 文件類合併保存（#17、#19；#7 同步後），#35 關閉後若問題仍在再開新 PR | |
| D-08 | T.3J 公開快照之前的舊歷史分支（12 個，含未發布試題與 M3 GLB 原型） | 只存在本機；PUBLIC repo 推送即洩漏 | 打 bundle 移到備份目錄後刪除本機分支／原樣保留 | 打 bundle（已完成）後刪除，原型參考改用 bundle | |
| D-09 | ML 島的教學方式 | 記憶中標記為待使用者決定 | — | 在 ML-0 能力規劃前決定 | |
| D-10 | 已完成任務的 Claude Session 封存（見最終報告的 Session 清單） | 封存由使用者在側欄操作 | 封存／保留 | 封存「建議封存」列 | |
