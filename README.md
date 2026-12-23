# Logic Island — 程式邏輯島

Think · Visualize · Code

用互動練習學程式與資訊科技的網站：**520 堂課、29 座島、5 個區域**，免登入，直接在瀏覽器使用。

網站：<https://logic-island.vince115.workers.dev>

| 區域 | 島數 | 課數 |
| --- | --- | --- |
| 程式與資訊群島 | 8 | 160 |
| AI 人工智慧群島 | 7 | 160 |
| 數位設計群島 | 4 | 56 |
| 網頁與應用開發群島 | 4 | 55 |
| 系統與雲端工程群島 | 6 | 89 |

每一堂課都有學習目標、課文、範例、觀念測驗與練習。練習包含逐步執行的演算法、瀏覽器內的 SQL、可編輯並自動檢查的網頁、模擬的終端機，以及機器學習的視覺化。

使用前請知道的事與已知問題，寫在 [Release Notes](docs/handoff/RELEASE_NOTES_1_0.md)。

## 在本機執行

需要 Node.js 24 與 pnpm 12.14.0：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| 指令 | 用途 |
| --- | --- |
| `pnpm lint` | ESLint |
| `pnpm test` | 單元與 DOM 測試（Vitest） |
| `pnpm build`、`pnpm start` | 一般的正式建置與本機伺服器 |
| `pnpm test:e2e` | 瀏覽器測試（Playwright，Chromium）；要先 `pnpm build` |
| `pnpm site:build`、`pnpm site:finish` | 部署用的靜態輸出與檢查 |

主要技術是 Next.js 16（App Router、靜態輸出）、React 19、TypeScript、React Three Fiber 與 Tailwind CSS。版本以 `package.json` 與 `pnpm-lock.yaml` 為準。

## 部署

網站是靜態檔案，放在 Cloudflare Workers Static Assets。main 的必要檢查通過後由 GitHub Actions 自動部署，正式站的版本寫在 [`/version.json`](https://logic-island.vince115.workers.dev/version.json)。

## 專案文件

| 想知道 | 看哪裡 |
| --- | --- |
| 目前的狀態與待決定的事 | [PROJECT-STATUS](docs/governance/PROJECT-STATUS.md) |
| 接手開發 | [CLAUDE_HANDOFF](docs/handoff/CLAUDE_HANDOFF.md)、[AGENTS.md](AGENTS.md) |
| 發布準備度與安全檢查 | [RELEASE_READINESS](docs/handoff/RELEASE_READINESS.md)、[SECURITY_REVIEW_1_0](docs/handoff/SECURITY_REVIEW_1_0.md) |
| 已知問題 | [KNOWN_ISSUES](docs/handoff/KNOWN_ISSUES.md) |
| 1.0 之後的規劃 | [POST_1_0_ROADMAP](docs/planning/POST_1_0_ROADMAP.md) |
| 舊版 README（2026-10-28） | [README_2026-10-28](docs/handoff/README_2026-10-28.md) |
