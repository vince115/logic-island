# DL-0b `dl-python`：PyTorch 的 CI 方案

> 日期 2026-12-14。**只有方案**：沒有安裝套件，沒有改 workflow，也沒有改測試。
> 使用者的批准與條件在 [DL-0 §4](DL0_DEEP_LEARNING_CAPABILITY.md)。協調 Session 正在向使用者確認；確認之後才動工，順序在 DL-1 之後、DL08 之前。

## 1. 環境

新增 `python/environments/deep/`，做法和 `science` 相同：`.python-version`、`requirements.in`、附雜湊的 `requirements.txt`。

| 套件 | 版本 | 大小（Linux x86_64） | 為什麼需要 |
|---|---|---|---|
| torch | `2.15.0+cpu` | 209.5 MB | 課程使用 |
| NumPy | 2.5.5 | 約 17 MB | 與 `science` 同版；課程會在 Tensor 與陣列之間轉換 |
| sympy、mpmath | 1.14.0、1.4.1 | 6.9 MB | torch 的相依 |
| networkx | 3.7 | 2.1 MB | 同上 |
| setuptools、jinja2、markupsafe、fsspec、filelock、typing-extensions | 產生鎖定檔時決定 | 合計約 1.6 MB | 同上 |

- Python 用 3.15，與 `science` 相同；torch 2.15.0 有 3.15 的 wheel。
- 來源：torch 只從官方的 CPU 索引 `https://download.pytorch.org/whl/cpu` 安裝，其餘從 PyPI。`+cpu` 這個版本名稱只存在於官方 CPU 索引，而且每個檔案都核對 SHA-256。
- torch 的中繼資料沒有列出任何 CUDA 或 NVIDIA 的相依套件。PyPI 的預設版本是 539 MB，會另外安裝 CUDA 套件，所以不用。
- 鎖定檔只收發布滿兩週的版本，沿用 `science` 的規則。例如 filelock 4.5.3 是 2026-12-13 發布的，動工時會取較早的版本。
- 不裝 torchvision、torchaudio、TensorBoard、ONNX、Transformers。
- 大小與版本來自 2026-12-14 的公開索引；除了中繼資料，沒有下載任何東西。NumPy 的大小是估計。

## 2. CI 工作

| 項目 | 做法 |
|---|---|
| 工作名稱 | `dl-python`，`ubuntu-latest`（公開 repository 免費），上限 15 分鐘 |
| 為什麼不併入 `ml-python` | 它已經用到 679／900 秒；兩份鎖定檔分開，改其中一份不會讓另一份重裝 |
| 安裝 | 兩步：torch 用 `--index-url` 指定官方 CPU 索引，其餘用 PyPI。兩步都加 `--no-deps --require-hashes --only-binary :all:`，最後 `pip check` |
| 安裝後的檢查 | `torch.version.cuda is None`、`torch.cuda.is_available()` 為否、已安裝的套件清單等於鎖定檔（多一個就失敗） |
| 快取 | `actions/setup-python` 的 pip 快取，以鎖定檔為鍵；雜湊在使用快取時也會核對 |
| `gates` | 加進 `needs` 與 `scripts/ci/gates.mjs` 的 `REQUIRED`。`tests/ci-gates.test.ts` 在兩邊不一致時會失敗；失敗、取消、略過、沒有結果都不通過 |
| 部署 | `deploy.yml` 不安裝 Python；`package.json` 與 build 都不碰它。`tests/python-environment.test.tsx` 現有的規則會延伸到新的環境 |

課程用 `pythonEnvironment: 'deep'` 宣告。只有列名的 DL 課可以使用，其他課 `import torch` 會被驗證器擋下。

## 3. 第一個 PR 驗證什麼

那時還沒有課程使用，所以測試自帶程式，**真的計算**：

| 測試 | 怎麼判定 |
|---|---|
| Tensor | 廣播、矩陣乘法、形狀，與 NumPy 及手算的結果比較 |
| Autograd | 小型網路每個參數的梯度，與中央差分比較（float64，容差依差分誤差決定）；重複呼叫 `backward()` 梯度會累加 |
| 訓練 | 固定種子，在兩類分得開的資料上訓練：損失下降、準確率達到門檻；標籤打亂後達不到 |
| 可重現 | 同一個種子跑兩次輸出相同；換種子，結論不變 |
| 預期輸出 | 一支像課文範例的程式，輸出逐字核對。印出的數字四捨五入到不受處理器影響的位數 |
| 反例 | 故意漏掉 `zero_grad()`、忘了 `backward()`、學習率正負號相反，測試都要抓到 |

數值規則沿用 [ML1B](ML1B_SCIENTIFIC_PYTHON.md)：精確、近似與不變量分開比較；單執行緒（`torch.set_num_threads(1)` 與環境變數）；`torch.use_deterministic_algorithms(True)`；測試資料遠離決策邊界；不要求不同處理器逐位一致。

## 4. 量測

| 項目 | 怎麼量 |
|---|---|
| 下載容量 | pip 的安裝報告（`--report`）列出的每個檔案大小 |
| 安裝時間 | 各步驟的起訖時間，由 GitHub 的工作紀錄讀取 |
| 冷快取與暖快取 | 冷：PR 的第一次執行（新的鎖定檔，還沒有快取）。暖：之後的執行 |
| 快取容量 | `gh cache list` 的大小；repository 的快取總量上限是 10 GB |
| Runner Minutes | 工作的起訖時間，至少 3 次 |
| 峰值記憶體 | 背景每秒讀一次 `/proc/meminfo`，取可用記憶體的最低值。這個步驟失敗只少一個數字，不影響測試的判定 |
| 測試時間 | Vitest 報告的每項時間 |

**停下來的條件**：暖快取時整個工作超過 10 分鐘、峰值記憶體超過 12 GB（runner 是 16 GB），或快取超過 1 GB。發生其中一項就先附上量測與改善方案，不升級付費服務。這三個門檻是建議值。

## 5. 步驟

1. 產生鎖定檔，開只有環境的 PR（沒有課程）。
2. 在 CI 至少跑 3 次，把 §4 的數字寫回本文件。
3. 符合門檻才交給協調 Session 合併。
4. 之後 DL08 才能宣告 `deep`。

退回的方法：還原這一個 PR 就會移除整個環境；在 DL08 之前沒有課程依賴它。
