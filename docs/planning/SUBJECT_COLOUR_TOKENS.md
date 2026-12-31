# 學科色彩 Token

狀態：**2026-12-29 改為「鮮明主色系」（兒童喜愛的高明度、高彩度紅橘黃綠藍紫）。Product Owner 認為原本的顏色明度太低，粉彩馬卡龍又太粉，因此取代方案 B。首頁地圖全部地點都已使用；課程頁仍只有 AI 群島樣板，等 Product Owner 決定是否推廣全站。**

## 盤點：原本的顏色從哪裡來

| 介面 | 來源 | 共用？ |
|---|---|---|
| 學科主色 | Registry：`src/content/world/islands.ts` 的 `theme.accent`（29 座學科島） | 是，唯一來源 |
| 群島主色 | `src/lib/world/region-accents.ts` 的 `REGION_ACCENT` | 是 |
| 世界地圖名牌、學科名牌、面板色點 | 上面兩者，經 `--island-accent` | 是 |
| 側欄卡片、進度條、群島總覽、課綱卡片 | 同上 | 是 |
| 學科地標（3D） | 主色塊用學科主色；牆、屋頂、機具是模型裡固定的顏色 | 部分 |
| 課程內容頁、側欄目前課程 | 全站藍 `--accent`，看不出屬於哪個學科 | **否** |
| 面板與課程頁的進度條 | 全站綠 | **否** |
| 互動實驗的分類色 | `globals.css` 的 `.tone-1`～`.tone-3`（實驗分類，不是學科） | 另一套，不變 |
| Light／Dark | `globals.css` 的 `:root` 與 `[data-theme=dark]`；學科主色本身不分深淺 | 學科色沒有深色版 |

`src/lib/islands/data.ts` 另外寫了一份近處五座島的主色，由 `tests/world.test.ts` 保證與 Registry 相同。

## 做法

- **Registry 的主色不改**，仍是學科的色相依據。Token 是同色相的鮮明版本（差距不超過 30°，有測試）。
- 每個學科只定義四個值：淺色與深色各一組背景、文字，在 `src/lib/world/tones.ts`。
- 其餘顏色只在 `src/app/globals.css` 的 `[data-tone]` 衍生一次。
- 元件用 `toneProps(學科 ID)` 套用，樣式寫 `var(--tone-bg, 原本的顏色)`。沒有 Token 的學科維持原樣，推廣時只要在 `tones.ts` 加一行。

| Token | 用途 | 衍生方式 |
|---|---|---|
| `--tone-bg` | Background | 定義值 |
| `--tone-fg` | Foreground | 定義值 |
| `--tone-border` | Border | 文字色 35% ＋ 背景 |
| `--tone-soft` | 有文字的色塊（目前所在、開始學習、側欄目前課程、課程頁學科名） | 白天為下方 `MAP_TAGS` 的馬卡龍淡底；黑夜為背景 |
| `--tone-lit`／`--tone-lit-fg` | 可按色塊的 Hover、Active | 白天為 `brick`＋白字；黑夜為鮮明底＋深字 |
| `--tone-muted` | Muted（課程資訊等大面積） | `--tone-soft` 40% ＋ 面板色 |
| `--tone-ring` | Focus Ring | 文字色 |
| `--tone-line` | 連接線、圓點、進度條；不用在文字 | 文字色 60% ＋ 背景 |

白天大面積的色塊不用鮮明底色（2026-12-29，Product Owner 指定）；鮮明色只留給圓點、線條與反白。已選取另有雙層外框與粗體，不只靠顏色。

## 色票（實測對比）

AI 群島在 `TONES`（課程頁也用），其餘在 `MAP_TONES`（只有首頁地圖，經 `mapToneProps`）。近處島嶼的科目沿用該島的顏色。

| ID | Light 背景／文字 | 對比 | Dark 背景／文字 | 對比 |
|---|---|---:|---|---:|
| `region-ai` | `#a77eff`／`#241244` | 5.68 | `#60439c`／`#efebfe` | 6.47 |
| `ai-foundations` | `#34f290`／`#004a26` | 7.10 | `#056a3a`／`#cdf5e6` | 5.69 |
| `machine-learning` | `#fec40f`／`#4d3a02` | 6.83 | `#6e5405`／`#faedd1` | 6.17 |
| `deep-learning` | `#fb5889`／`#3c0117` | 5.67 | `#942c4d`／`#fee8ec` | 6.59 |
| `large-language-models` | `#b86bff`／`#2c0d4a` | 5.21 | `#6b3a9a`／`#f1e6fe` | 6.48 |
| `generative-ai` | `#ff7f17`／`#471e00` | 5.71 | `#8a4001`／`#ffeade` | 6.42 |
| `ai-agents` | `#718afe`／`#0e1343` | 5.67 | `#3e4ea5`／`#e9eefe` | 6.39 |
| `ai-engineering` | `#11c5fe`／`#003e53` | 5.76 | `#02617f`／`#dcf3fe` | 6.06 |
| `region-cs` | `#5292fd`／`#011946` | 5.61 | `#2454a5`／`#e6effe` | 6.29 |
| `region-design` | `#fc5884`／`#3c0115` | 5.69 | `#942c49`／`#ffe8eb` | 6.63 |
| `region-web` | `#fc6422`／`#370d00` | 5.73 | `#953406`／`#fee9e2` | 6.48 |
| `region-sys` | `#16e7ff`／`#04464d` | 6.99 | `#08646e`／`#d1f7fd` | 6.03 |
| `foundations` | `#5292fd`／`#011946` | 5.61 | `#2454a5`／`#e6effe` | 6.29 |
| `structures` | `#5bf07f`／`#114920` | 7.12 | `#026b29`／`#ddf6e0` | 5.84 |
| `algorithms` | `#fd5f4f`／`#3d0202` | 5.73 | `#972f26`／`#fde9e6` | 6.54 |
| `programming-languages` | `#987afe`／`#1a0b3d` | 5.65 | `#5a459f`／`#eeecff` | 6.49 |
| `databases` | `#1dedd7`／`#024840` | 7.06 | `#07665c`／`#d2f8f1` | 6.02 |
| `networks` | `#18cefd`／`#024456` | 5.75 | `#09627a`／`#d9f4fe` | 6.03 |
| `systems-analysis` | `#fdc50e`／`#4d3a02` | 6.85 | `#6e5405`／`#faeed1` | 6.21 |
| `information-systems` | `#fe8d0f`／`#4a2502` | 5.80 | `#834606`／`#feeadd` | 6.34 |
| `ui-design` | `#fc5884`／`#3c0115` | 5.69 | `#942c49`／`#ffe8eb` | 6.63 |
| `ux-research` | `#e17ffe`／`#431f4d` | 5.62 | `#77398a`／`#f8e8fe` | 6.56 |
| `interaction-design` | `#0ce8f9`／`#03464c` | 7.02 | `#05646c`／`#d0f7fb` | 6.03 |
| `design-systems` | `#fd6328`／`#370d01` | 5.73 | `#95330a`／`#fee9e2` | 6.52 |
| `web-foundations` | `#fc6422`／`#370d00` | 5.73 | `#953406`／`#fee9e2` | 6.48 |
| `frontend` | `#10a2fe`／`#002642` | 5.62 | `#025c94`／`#e1f1ff` | 6.16 |
| `responsive-design` | `#92e955`／`#274710` | 7.02 | `#356705`／`#e3f5da` | 5.93 |
| `mobile-apps` | `#ff6197`／`#440920` | 5.67 | `#932c51`／`#fee8ed` | 6.61 |
| `linux-systems` | `#6eee73`／`#19491b` | 7.03 | `#106b1b`／`#dff6de` | 5.85 |
| `docker-containers` | `#4195fe`／`#001c40` | 5.61 | `#1457a4`／`#e5f0fe` | 6.22 |
| `network-servers` | `#11e8fc`／`#04464d` | 7.03 | `#06646d`／`#d1f7fc` | 6.04 |
| `cloud-infrastructure` | `#a772fd`／`#1d0638` | 5.70 | `#64419a`／`#f0ebfe` | 6.52 |
| `devops-cicd` | `#fd7304`／`#3e1701` | 5.75 | `#8d3d00`／`#feeae0` | 6.45 |
| `kubernetes-reliability` | `#99b0ff`／`#273366` | 5.71 | `#3d4fa5`／`#e9eefe` | 6.34 |
| `labs` | `#d37bff`／`#3b1a4a` | 5.62 | `#733b8e`／`#f6e9fe` | 6.56 |

## 地圖名牌：白天反白、黑夜加亮（2026-12-29，Product Owner 指定）

島與群島的名牌、點進去後的學科名牌，用同一套規則；海圖與星球相同：

| 時辰 | 預設 | 滑過、按下、選取 |
|---|---|---|
| 白天（清晨、中午、黃昏） | 馬卡龍淡底 `soft`＋深色字 `ink` | 積木色深底 `brick`＋白字 |
| 黑夜（傍晚，深色主題） | 上面色票的暗色底與淺色字 | 底色加亮成上面色票的鮮明底，配同色系深字 |

白天三個時辰的顏色完全相同。白字要有 4.5:1，所以黃色系的 `brick` 會偏金棕。白天的顏色在 `src/lib/world/tones.ts` 的 `MAP_TAGS`（下表），黑夜用 `mapTone`，都由 `mapTagProps` 套用。面板、航行指南與課程頁的色塊用 `--tone-soft`，規則相同。

| ID | 白天預設底／字 | 對比 | 白天反白底（白字） | 對比 |
|---|---|---:|---|---:|
| `region-ai` | `#e2d9ff`／`#352556` | 10.06 | `#8853e4` | 4.77 |
| `ai-foundations` | `#bceecb`／`#003c1d` | 9.75 | `#07844a` | 4.76 |
| `machine-learning` | `#f4ddab`／`#3e2d00` | 9.98 | `#9c6800` | 4.78 |
| `deep-learning` | `#fed3db`／`#521a2a` | 10.10 | `#d82a69` | 4.71 |
| `large-language-models` | `#e8d7fe`／`#3b2352` | 10.06 | `#994ddb` | 4.73 |
| `generative-ai` | `#ffd6bf`／`#502100` | 10.02 | `#b75805` | 4.76 |
| `ai-agents` | `#d5dfff`／`#222b5b` | 10.12 | `#5063f0` | 4.79 |
| `ai-engineering` | `#b8e8ff`／`#003649` | 9.87 | `#027da3` | 4.70 |
| `region-cs` | `#cee1ff`／`#152f5b` | 9.96 | `#1a6cee` | 4.75 |
| `region-design` | `#ffd3d9`／`#521a28` | 10.13 | `#d92964` | 4.72 |
| `region-web` | `#ffd5c6`／`#521e08` | 10.07 | `#c84807` | 4.79 |
| `region-sys` | `#a8edf8`／`#00383f` | 9.85 | `#0b7f8d` | 4.74 |
| `foundations` | `#cee1ff`／`#152f5b` | 9.96 | `#1a6cee` | 4.75 |
| `structures` | `#c1edc6`／`#043b15` | 9.87 | `#008635` | 4.71 |
| `algorithms` | `#ffd4cd`／`#531b15` | 10.13 | `#db2d24` | 4.76 |
| `programming-languages` | `#dfdbfe`／`#312657` | 10.16 | `#7e56e9` | 4.78 |
| `databases` | `#abefe4`／`#003933` | 9.92 | `#098175` | 4.76 |
| `networks` | `#b2eaff`／`#003646` | 9.97 | `#037d9b` | 4.76 |
| `systems-analysis` | `#f3deab`／`#3e2e00` | 9.93 | `#946c00` | 4.77 |
| `information-systems` | `#ffd7b9`／`#4c2400` | 10.05 | `#af5f08` | 4.71 |
| `ui-design` | `#ffd3d9`／`#521a28` | 10.13 | `#d92964` | 4.72 |
| `ux-research` | `#f4d2fe`／`#42204c` | 10.05 | `#ab43c8` | 4.81 |
| `interaction-design` | `#a8eef5`／`#00383d` | 9.93 | `#07808a` | 4.70 |
| `design-systems` | `#fed5c8`／`#521d0a` | 10.11 | `#cc4608` | 4.72 |
| `web-foundations` | `#ffd5c6`／`#521e08` | 10.07 | `#c84807` | 4.79 |
| `frontend` | `#c6e4ff`／`#003356` | 9.92 | `#0278c0` | 4.72 |
| `responsive-design` | `#ccebbc`／`#1c3904` | 9.89 | `#458208` | 4.72 |
| `mobile-apps` | `#ffd2dd`／`#511a2d` | 10.10 | `#d62a71` | 4.74 |
| `linux-systems` | `#c4edc3`／`#0d3b11` | 9.84 | `#0b861f` | 4.73 |
| `docker-containers` | `#cce2fe`／`#0e305a` | 9.99 | `#0771de` | 4.74 |
| `network-servers` | `#a8eef7`／`#00383e` | 9.93 | `#047f8a` | 4.76 |
| `cloud-infrastructure` | `#e4d9ff`／`#362455` | 10.17 | `#8d52e3` | 4.72 |
| `devops-cicd` | `#fed6c2`／`#511f00` | 10.10 | `#be5402` | 4.71 |
| `kubernetes-reliability` | `#d4dfff`／`#212c5b` | 10.02 | `#4e65f1` | 4.71 |
| `labs` | `#efd4fe`／`#3f214e` | 10.08 | `#a547d0` | 4.76 |

## 推廣前要決定的事

- 五大群島：天藍 `#5292fd`、紫 `#a77eff`、桃紅 `#fc5884`、橘 `#fc6422`、青 `#16e7ff`。
- 平面海圖與星球的 3D 都換成鮮明版，換算式相同（`src/lib/world/vivid.ts`）。
- 課綱總覽與群島總覽的卡片還用 Registry 主色，等選定後一起換。
