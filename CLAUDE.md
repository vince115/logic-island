# Logic Island（程式邏輯島）— Agent 指引

- 先讀 [專案狀態總入口](docs/governance/PROJECT-STATUS.md)（進度、分支、佇列、待決策；2026-12-09 起），再讀 [交接入口](docs/handoff/CLAUDE_HANDOFF.md)、[實作與批准狀態](docs/handoff/IMPLEMENTATION_STATUS.md)、[已知問題](docs/handoff/KNOWN_ISSUES.md)。實際檔案與當前任務授權優先，不能由舊報告推定已通過或已批准。
- 遵守根目錄 [AGENTS.md](AGENTS.md)。本案 Next.js 版本有特殊API／規約，寫程式前讀安裝內 `node_modules/next/dist/docs/` 的相關指南。
- 使用 TypeScript strict、App Router、`@/*` alias與專案鎖定的pnpm／lockfile；不為交接自動升級套件。
- 教材真實來源是 `src/content/courses.ts`，純快照引擎是 `src/lib/engine.ts`，共用播放器是 `src/components/lab.tsx`。固定程式範例與動畫輸入分離，保護六份教材路由與結果。
- 3D原型與正式GLB整合是不同階段。模型選版、建模、資產搬移、正式整合與部署都需在當前授權範圍內；不覆蓋BLEND／GLB原檔、不盲跑歷史生成腳本。
- 開始工作先核對Git與檔案狀態，不假設已有repository／branch，不自動init、reset、clean、commit、push。多Agent採單一寫入者與可恢復checkpoint。
- 工作目錄依 [WORKTREE_LIFECYCLE](docs/handoff/WORKTREE_LIFECYCLE.md)：公開主repository只有 `~/dev-hub/github/vince115/logic-island` 一處，額外的worktree一律用 `git wt new <名稱> <branch>`（即 `scripts/worktree.sh`）建在 `~/dev-hub/.worktrees/logic-island/<名稱>`，不在主目錄同層建立 `logic-island-*` 資料夾。開工先 `git wt list`，優先重用既有目錄與feature branch，平行任務才另開；同一branch同時只由一個Session修改，標為 `IN USE` 的目錄不進去寫；主目錄有未提交變更時不切換branch；不修改、搬移或清理其他Session的worktree／scratch副本；自己建立且PR已合併的worktree用 `git wt remove` 清理（七項安全檢查全過才移除，不用 `--force`、`rm -rf`），未合併的工作不為整理而刪除，搬移只用 `git wt move`；私有題庫、備份與BLEND原檔放在worktree之外的固定位置。
- 測試依 [TESTING_STATUS](docs/handoff/TESTING_STATUS.md) 執行；區分列出測試、DOM、瀏覽器、模擬手機與真機。可能寫cache／build輸出的檢查，先說明並避免污染既有工作目錄。
- 文件用繁體中文，技術名稱／路徑／指令保持原文；重要結論附證據，不輸出API Key、Token、密碼或其他秘密值。

## 模型、Effort 與 Token 用量（使用者 2026-12-21）

用足以完成工作的最低模型與 Effort；**預設 Sonnet + Medium**。每個主要階段開始前先分級：

| 級別 | 工作 | 使用 |
|---|---|---|
| 0 固定步驟 | Git 狀態、複製、備份、checksum、CI 狀態、跑測試與建置、重新產生文件、計算課數 | Shell 或既有腳本，不另外派 Agent 推理 |
| 1 例行 | 檔案盤點、文件更新、進度摘要、機械式修改、唯讀檢查 | Haiku，Low |
| 2 一般開發 | 寫課、課程登錄、一般功能、Unit／E2E 測試、一般 UI 修正、單純的衝突 | Sonnet，Low 或 Medium |
| 3 複雜開發 | 複雜互動視覺化、共用引擎、跨瀏覽器疑難、效能、複雜狀態、不單純的整合衝突 | Sonnet High，或 Opus Medium／High |
| 4 關鍵判斷 | 資安架構、沙盒隔離、資料遺失風險、重大架構、困難的根因分析、高風險遷移 | Opus High；更高的 Effort 要有理由 |

- **升級**只因為：工作確實複雜、資安或資料風險高、多次嘗試失敗、證據互相矛盾、架構後果不明、目前模型已證實做不到。檔案多或指令跑得久不是理由。
- **降級**：複雜階段一結束就重新分級；文件、Git 與跑測試不沿用高 Effort。
- **Subagent**：沒有指定時會沿用主 Session 的模型，所以每次都要指定 `model`（`haiku`／`sonnet`／`opus`），需要時指定 `effort`；`fork` 一律沿用主 Session，不能用來降級。不要每個平行 Agent 都用 Opus。只給相關檔案、需求與驗收條件。
- **主 Session**：使用者可用 `/model`、`/effort` 或桌面 App 的選單切換。Agent 若有 Session 管理工具可以提出切換，但 App 可能詢問或拒絕；只有工具回報成功才能說已切換。不能切換時，改用指定模型的 Subagent，並在 [WORKSTREAM_CHECKPOINTS](docs/handoff/WORKSTREAM_CHECKPOINTS.md) 自己的區塊寫「下一階段建議：模型＋Effort＋理由」。
- **不得擅自**修改全域設定、憑證或 API Provider，也不安裝第三方模型路由工具。
- **省 Token**：先搜尋再讀需要的行，不重讀沒變的大檔；長紀錄存檔、只報摘要；沒有相關改動就不重跑已通過的測試；不連續輪詢 CI；不重複做全專案盤點。**不得**為了省 Token 略過安全檢查、必要的回歸測試、品質關卡或教材正確性查證。
- **自主執行**：已批准的任務依「實作 → 驗證 → commit → push → PR → 合併 → 正式站驗收 → 下一批」進行，不逐步等待批准；上面「不自動 commit、push」指未獲授權的工作。合併仍依 [PROJECT-STATUS](docs/governance/PROJECT-STATUS.md) §1 由 Coordinator 進行。只在真正的阻礙、破壞性操作或需要使用者決定的重大事項停下。
- **階段回報**（簡短）：級別、實際模型與 Effort（查得到才寫）、升降級理由、委派的工作、Token 用量（有數據才寫，不估算）、下一階段建議。
