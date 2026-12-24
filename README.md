# Logic Island

個人專案，開發中，尚未對外公開。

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
| `pnpm build`、`pnpm start` | 建置與本機伺服器 |
| `pnpm test:e2e` | 瀏覽器測試（Playwright）；要先 `pnpm build` |
| `pnpm site:build`、`pnpm site:finish` | 靜態輸出與檢查 |

開發文件從 [CLAUDE_HANDOFF](docs/handoff/CLAUDE_HANDOFF.md) 開始看。
