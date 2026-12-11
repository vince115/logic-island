# 分支保護與審核治理提案（T.3H Phase 8）

> 狀態：**提案，尚未套用**。本文件只提出設定建議，沒有修改任何 GitHub 遠端設定，也沒有建立 `.github/CODEOWNERS`。套用需要儲存庫擁有者在 GitHub 設定頁（或以擁有者身分呼叫 API）親自操作。

## 1. 目的

試煉題庫的發布安全靠三件事：帳本只能附加、已發布內容的 Hash 不變、CI 用可信的 Base 比對這兩件事。T.3H 把 CI 的 Base 改為「無法確認就失敗」（`docs/exam-system/32` §8）；分支保護則確保：

- 這些檢查一定要跑，失敗就不能合併；
- 改動帳本、清單、固定卷的 PR 一定經過人工審核；
- 歷史不能被強制改寫；
- 沒有任何自動流程能核准或發布題目。

> **2026-12-11（GOV-01）**：§2、§3 已改寫為全站的方案，取代 2026-11 的版本（不再要求人工核准與 CODEOWNERS 審核）。設定**尚未套用**，等使用者確認。

## 2. 現況盤點（2026-12-11，唯讀）

| 項目 | 實際設定 | 風險 |
|---|---|---|
| Repository | public、個人帳號、default branch `main`；協作者只有擁有者（admin）；deploy key 0、webhook 0、environment 0 | — |
| Branch protection／Ruleset | **都沒有**（`/branches/main/protection` 404、`/rulesets` 空、`/rules/branches/main` 空） | CI 沒過也能合併、可以直接 push 或 force push `main`、可以刪除 `main` |
| Required status check | 無。實際的 check context 是 `gates`（GitHub Actions，app id `15368`）；另有 Vercel 的 commit status | 合併門檻目前只靠 Coordinator 人工確認 |
| 實際使用 | 2026-12-01 起 `main` 的 first-parent 全部是 merge commit，沒有直接 push | 沒有發生過，但沒有東西擋 |
| Actions 權限 | 預設 `GITHUB_TOKEN` 唯讀；不能核准 PR；workflow 也只要 `contents: read`；不用 `pull_request_target`；第三方首次貢獻者要核准 | 允許所有 action、不強制 SHA 固定（由契約測試檢查） |
| Auto-merge、合併方式 | auto-merge 關；merge／squash／rebase 都允許；合併後不自動刪分支 | squash／rebase 會讓 D-02 的祖先判定失效 |
| Bypass | 沒有規則，所以沒有 bypass 的問題。所有 Claude Session 共用擁有者的 token | 規則擋得住失誤，擋不住有 admin token 的人刻意改規則；也無法只允許 Coordinator 合併 |
| GitHub App | Vercel 已安裝（會寫 commit status）；其權限用目前的 token 讀不到 | bypass 清單留空時，App 也不能繞過 |
| CI 取消 | 同一個 PR 的新 push 取消舊的。GOV-01 前 `main` 的新 push 也取消舊的（例：`44a8b5b` 沒有結論） | 部分 `main` commit 沒有 CI 結論 |
| 跳過 | GitHub 把**被跳過的必要 Job 視為通過**；`[skip ci]` 或有衝突的 PR 不會有 check（缺少＝不通過） | 由 §3 的 `gates` 處理 |

### 2.1 還剩下的風險

- PR 跑的是**自己那一版**的 workflow，所以改 `.github/`、`scripts/ci/` 的 PR 可以弱化自己的檢查。個人 repository 沒有 organization 的 required workflow。對策：合併前 Coordinator 一定看這兩處的 diff；契約測試 `tests/ci-gates.test.ts`、`tests/trials-ci-workflow.test.ts`。
- Vercel 在 `main` 一有 push 就部署，不等 `main` 的 CI。對策：合併前的 PR head 已同步 main 並通過 `gates`。

## 3. 已完成：`gates` 失敗封閉（GOV-01）

原本的 Job 改名 `verify`；`gates` 變成彙總 Job（needs 全部必要 Job、`if: always()`），由 `scripts/ci/gates.mjs` 判定：**每個必要 Job 都是 `success` 才通過**；failure、cancelled、timed_out、skipped、缺少結果、未宣告的 Job 都失敗。check 的名稱仍是 `gates`。新增 Job 要同時加到 needs 與 `REQUIRED`，否則契約測試失敗。步驟層級的條件只允許三個（force-push 的 fetch、宣告過的 bootstrap、上傳報告），`continue-on-error` 一律禁止。`main` 的每個 commit 各有自己的 concurrency group，不再互相取消。45 分鐘上限不變。

負向測試（GitHub Actions 實跑，drill 分支 `drill/gov-01-gates` `63ec368`，**不合併**：用假的 `ml-python` Job 出錯，搭配真的 `gates` 與判定腳本）：

| 情境 | `ml-python` | `gates` | Run |
|---|---|---|---|
| 正常 | success | **success** | 48705146787 |
| 教材輸出錯誤 | failure | failure | 48705150537 |
| 套件安裝失敗（hash 不符） | failure | failure | 48705154165 |
| 測試執行失敗 | failure | failure | 48705158087 |
| 逾時 | cancelled | failure | 48705161514 |
| 取消 | cancelled | failure | 48705165134 |
| 必要 Job 被跳過 | skipped | failure | 48705169378 |
| 被新的 run 取代 | cancelled | failure（check 綁在 commit，不會算到新的 HEAD） | 48705173052 |

契約測試的突變驗證：拿掉 `gates` 的 `if: always()`、清空 needs、給必要 Job 加 `if`、腳本加 `|| true`、加 `continue-on-error`、調高 timeout、改掉 concurrency，7 項都被攔下。真正的 ML Python Job 由 PY1 的 PR 以同樣情境再做一次。

## 3.1 Ruleset 方案（待使用者確認）

```json
{
  "name": "main-protection",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true,
        "allowed_merge_methods": ["merge"] } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [{ "context": "gates", "integration_id": 15368 }] } }
  ]
}
```

| 規則 | 影響 |
|---|---|
| 必須經 PR | 任何 Session 都不能直接 push `main`。目前就是這樣做，流程不變 |
| `gates` 必須通過，且只認 GitHub Actions 的 | 失敗、取消、還沒跑完都不能合併。Vercel 不列為必要（它的用量或登入問題不該擋合併） |
| 合併前必須跟上 main | 每合併一個，其他 PR 就要同步並重跑 CI（約 25–35 分鐘），約每小時 2 個 PR。現行協定本來就要求 |
| 禁止 force push、刪除 main | 只管 `main`，功能分支不受影響 |
| 討論串要先解決 | 有未解決的 review comment 就不能合併。目前沒有人工 review，幾乎沒有影響 |
| 只允許 merge commit | 與 Coordinator 的做法一致，D-02 的祖先判定才可靠 |
| 不要求 approval、簽章、linear history、Merge Queue；bypass 空白 | 單人開發不會被鎖死；擁有者也不能繞過，只能暫停規則 |

相容性：public repository 的 Ruleset 免費。`gh pr merge --merge --match-head-commit` 在條件滿足時照常可用，不需要 `--admin`。Vercel 只讀取 push，不寫 `main`，部署照舊。

啟用順序：先合併 GOV-01，再建立規則（`gh api -X POST repos/vince115/logic-island/rulesets --input ruleset.json`）。

啟用後驗收：(1) 讀回規則與上表一致；(2) CI 還在跑的 PR 顯示 BLOCKED；(3) 通過且同步的 PR 能合併；(4) Vercel 部署成功。不以真的 push 到 `main` 測試。

回復（約 1 分鐘）：Settings → Rules → Rulesets → `main-protection` → Disabled；或 `gh api -X DELETE repos/vince115/logic-island/rulesets/<id>`。不影響任何程式或歷史。

什麼情況會卡住：GitHub Actions 故障、`gates` 改名、workflow 本身壞掉。前兩者暫停規則；workflow 壞掉可以在修正它的 PR 裡通過（PR 跑自己那一版）。

## 4. CODEOWNERS

建議內容在 `docs/exam-system/governance/CODEOWNERS.proposed`，涵蓋：

- 帳本、已發布 Hash、評量清單、固定卷版本、`papers.ts`、`generated/`、`batches/`；
- `src/lib/trials/`、`schema.ts`、`scripts/trials/`；
- `.github/` 與本治理資料夾。

人工確認後再複製到 `.github/CODEOWNERS`。

## 5. 帳本與清單變更的審核要求

改動下列檔案的 PR，審核人要逐項確認：

| 檔案 | 審核要點 |
|---|---|
| `ledger.json` | 只有附加；新紀錄有 `seq` 與 `eventId`；發布紀錄指向一筆真人核准（`reviewers` 不是 synthetic）；撤回紀錄指向被撤回的發布；CI 的 `trials-ledger.json` 為 ok |
| `published-hashes.json` | 只因發布或撤回而變；既有 57 筆不變 |
| `assessment-manifest.json` | 只有附加；`trials-integrity.json` 為 ok，並列出 `--base` 比對結果 |
| `paper-versions.json` | 只有附加；新版本對應一次人工修改的 `papers.ts`；官方原卷不得以同一 id 缺題改版 |
| `papers.ts` | 改編練習卷有自己的 id、`adaptedFrom`、標題不含「原卷」；退場有日期與原因 |

審核時一併檢查 CI artifact `trials-ci-base.json`：它記錄這次比對用的 Base 與判斷方式（strategy）。

## 6. Workflow 權限（最小權限）

| 項目 | 建議 | 目前狀態 |
|---|---|---|
| `permissions` | `contents: read` | 已是 |
| `actions/checkout` | `persist-credentials: false` | T.3H 已加 |
| `pull_request_target` | 不使用 | 未使用；Base 解析遇到這類事件也會失敗 |
| 預設 `GITHUB_TOKEN` 權限（儲存庫設定） | Read repository contents | 已是（2026-12-11 讀取） |
| 「Allow GitHub Actions to create and approve pull requests」 | 關閉 | 已關閉（2026-12-11 讀取） |
| 第三方 Action 版本 | 固定到 commit SHA | T.3I 已固定，來源與查證方式見 `ACTION_PINS.md`；Action 原始碼未逐行審查 |
| Artifact 保存 | 14 天，只含 id、hash、計數與日期 | T.3H 已設 `retention-days: 14` |

## 7. 不自動發布

- 沒有任何 workflow 寫入帳本、核准或發布題目，CI 只讀。
- 發布只能在本機執行 `scripts/trials/publish.ts`，前提是帳本裡有真人核准，再經 PR 審核合併。
- 不設定以排程或機器人觸發的發布；不啟用 auto-merge 處理帳本 PR。
- AI 審查結果（queue 的 `aiReview`）只是排序建議，不是核准。

## 8. 待人工決策（Pending）

- [ ] 啟用 §3.1 的 Ruleset（GOV-01、D-15）
- [x] 第三方 Action 的固定 SHA（T.3I，`ACTION_PINS.md`；更新時須人工查證）
- CODEOWNERS 與人工核准：使用者 2026-12-11 決定不強制；`CODEOWNERS.proposed` 保留備用
