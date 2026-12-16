/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §2): the help of every egret command (egret … --help, egret help …).
 * egret is the made-up CLI of the made-up provider 白鷺雲; its syntax is its own, not any real vendor's.
 */

const AFTER = ['', '加上 --help 看每個指令的說明，例如 egret vm create --help。'];
export const EGRET_HELP: Readonly<Record<string, readonly string[]>> = {
  egret: [
    '用法：egret 指令 [子指令] [選項]',
    '白鷺雲的命令列工具（模擬環境：帳號、虛擬機、磁碟與 IP 都是模擬的，價格是教學用的虛構數字）。',
    '', '指令：',
    '  account                  顯示這台機器設定的帳號、區域與可用區',
    '  vm                       虛擬機：images、types、create、list、show、stop、start、terminate、resize、console',
    '  keypair                  金鑰對：import、list、delete',
    '  disk                     磁碟：list、delete',
    '  ip                       固定 IP：allocate、list、attach、detach、release',
    '  billing                  目前每小時與每月的費用',
    ...AFTER,
  ],
  'egret account': ['用法：egret account', '顯示這台機器設定的帳號、區域與可用區（新的虛擬機建在這個可用區）。'],
  'egret vm': [
    '用法：egret vm 子指令 [選項]', '管理虛擬機。', '', '子指令：',
    '  images                   列出可以用的映像（作業系統與登入的使用者）',
    '  types                    列出機型：vCPU、記憶體、每小時的價格與適合的工作',
    '  create                   建立並啟動一台虛擬機',
    '  list                     列出虛擬機與它們的狀態、公有與私有 IP',
    '  show VM                  一台虛擬機的細節',
    '  stop VM                  停止（磁碟保留，公有 IP 釋出）',
    '  start VM                 啟動停止的虛擬機（新的公有 IP）',
    '  terminate VM             終止（虛擬機消失，根磁碟預設一起刪除）',
    '  resize VM --type 機型    改變停止中的虛擬機的機型',
    '  console VM               開機的主控台輸出（主機金鑰指紋、初始化腳本的輸出）',
    ...AFTER,
  ],
  'egret vm images': ['用法：egret vm images', '列出映像：名稱（建立時用 --image 指定）、作業系統，以及用金鑰登入的使用者。'],
  'egret vm types': ['用法：egret vm types', '列出機型：vCPU 數、記憶體、執行中每小時的價格（元）與適合的工作。停止的虛擬機不收機型的費用，只收磁碟。'],
  'egret vm create': [
    '用法：egret vm create --name 名稱 --image 映像 --type 機型 [--key 金鑰對] [--user-data 檔案] [--disk-size GB] [--keep-disk] [--tag 鍵=值]…',
    '建立並啟動一台虛擬機。名稱也是它的主機名稱（小寫英文、數字與連字號）。',
    '虛擬機得到一個私有 IP（10.0.1.0/24，一直不變）與一個公有 IP（203.0.113.0/24，停止後再啟動會換一個）。',
    '--key 把金鑰對的公鑰放進登入使用者的 ~/.ssh/authorized_keys；映像關閉了密碼登入，沒有金鑰對就沒有人能登入。',
    '--user-data 的檔案是以 #!/bin/bash 或 #!/bin/sh 開頭的指令稿，第一次開機時由 cloud-init 以 root 在 / 執行一次；輸出寫在 /var/log/cloud-init-output.log，egret vm console 也看得到。',
    '', '選項：',
    '  --name 名稱              虛擬機的名稱（必填）',
    '  --image 映像             egret vm images 列出的名稱（必填）',
    '  --type 機型              egret vm types 列出的機型（必填）',
    '  --key 金鑰對             egret keypair import 匯入的金鑰對',
    '  --user-data 檔案         第一次開機時執行的指令稿',
    '  --disk-size GB           根磁碟的大小，8 到 1000（預設 20）',
    '  --keep-disk              終止時保留根磁碟（預設會一起刪除）',
    '  --tag 鍵=值              標籤，可以重複',
  ],
  'egret vm list': ['用法：egret vm list', '列出虛擬機：ID、名稱、機型、映像、狀態（running、stopped、terminated）、公有 IP 與私有 IP。終止的虛擬機還會列出一段時間。'],
  'egret vm show': ['用法：egret vm show VM', '一台虛擬機的細節（VM 是名稱或 ID）：機型與價格、映像、金鑰對、IP、根磁碟、初始化腳本的結果、主機金鑰的指紋與標籤。'],
  'egret vm stop': ['用法：egret vm stop VM', '停止執行中的虛擬機：磁碟上的資料保留，不再收機型的費用（磁碟照收）；臨時的公有 IP 會釋出，再啟動時換一個（綁定的固定 IP 不變）。'],
  'egret vm start': ['用法：egret vm start VM', '啟動停止的虛擬機：同一個磁碟再開機，開機時啟動的服務會再啟動；初始化腳本不會再執行。'],
  'egret vm terminate': ['用法：egret vm terminate VM', '終止虛擬機，無法復原：虛擬機消失，根磁碟與上面的資料一起刪除（建立時加了 --keep-disk 的根磁碟會保留，之後仍要付磁碟的費用）。'],
  'egret vm resize': ['用法：egret vm resize VM --type 機型', '改變虛擬機的機型。虛擬機要先停止；下一次啟動時就是新的 vCPU 與記憶體。'],
  'egret vm console': ['用法：egret vm console VM', '印出虛擬機開機的主控台輸出：cloud-init 設定的主機名稱與金鑰、SSH 主機金鑰的指紋（第一次連線前可以拿來核對），以及初始化腳本的輸出。'],
  'egret keypair': ['用法：egret keypair import|list|delete', '管理金鑰對：只匯入公鑰，私鑰一直留在你的電腦上。', '', '子指令：', '  import --name 名稱 --public-key-file 檔案', '  list', '  delete 名稱', ...AFTER],
  'egret keypair import': ['用法：egret keypair import --name 名稱 --public-key-file 檔案', '匯入 OpenSSH 的公鑰（例如 ssh-keygen 產生的 ~/.ssh/id_ed25519.pub）成為金鑰對，印出它的指紋（與 ssh-keygen -l 相同）。不要匯入私鑰。'],
  'egret keypair list': ['用法：egret keypair list', '列出金鑰對的名稱、類型與指紋。'],
  'egret keypair delete': ['用法：egret keypair delete 名稱', '刪除金鑰對；已經用它建立的虛擬機的 authorized_keys 不受影響。'],
  'egret disk': ['用法：egret disk list|delete', '管理磁碟（每台虛擬機有一個根磁碟）。', '', '子指令：', '  list', '  delete 磁碟ID', ...AFTER],
  'egret disk list': ['用法：egret disk list', '列出磁碟：大小、狀態（in-use 是某台虛擬機的根磁碟，available 是保留下來的磁碟）、所屬的虛擬機，以及終止時是否刪除。'],
  'egret disk delete': ['用法：egret disk delete 磁碟ID', '刪除 available 的磁碟與上面的資料，無法復原。使用中的根磁碟要先終止它的虛擬機。'],
  'egret ip': ['用法：egret ip allocate|list|attach|detach|release', '管理固定 IP（198.51.100.0/24）：綁定之後停止、再啟動都不會改變。沒有綁在執行中的虛擬機上時要收費。', '', '子指令：', '  allocate', '  list', '  attach IP --vm VM', '  detach IP', '  release IP', ...AFTER],
  'egret ip allocate': ['用法：egret ip allocate', '配置一個固定 IP。'],
  'egret ip list': ['用法：egret ip list', '列出固定 IP 與綁定的虛擬機。'],
  'egret ip attach': ['用法：egret ip attach IP --vm VM', '把固定 IP 綁到虛擬機：執行中的虛擬機立刻改用它，原本的臨時公有 IP 釋出。'],
  'egret ip detach': ['用法：egret ip detach IP', '解除綁定：執行中的虛擬機換到一個新的臨時公有 IP；固定 IP 仍在帳號裡（閒置時收費）。'],
  'egret ip release': ['用法：egret ip release IP', '把沒有綁定的固定 IP 還給白鷺雲，不再收費。'],
  'egret billing': ['用法：egret billing', '依帳號目前的資源估算費用：執行中的虛擬機依機型每小時收費，停止的不收；每個磁碟依大小每月收費（不論虛擬機有沒有在執行）；沒有綁在執行中虛擬機上的固定 IP 每小時收費。一個月以 730 小時計。'],
};

/** E44 (docs/curriculum/CLD0_E44_NETWORK.md §5): the pages of an account with networks; terraform creates them, egret only shows them. */
const ONLY_TERRAFORM = '網路、安全群組、負載平衡器與資料庫在模擬環境裡只能用 terraform 建立、修改與刪除。';
const SG_LIST = ['用法：egret sg list', '先列出安全群組：所在的網路，以及目前掛著它的主機、負載平衡器與資料庫。再列出每一條連入規則：放行哪一個埠，來源是位址範圍或另一個安全群組。沒有規則放行的連線一律拒絕。', ONLY_TERRAFORM];
const DB_LIST = ['用法：egret db list', '列出資料庫：機型、所在的可用區（multi_zone 的有兩個）、磁碟有沒有加密、備份保留幾天，以及建立的時間。剛建立的資料庫是空的。', ONLY_TERRAFORM];
export const NETWORK_HELP: typeof EGRET_HELP = {
  ...EGRET_HELP,
  egret: EGRET_HELP.egret.flatMap(line => line.startsWith('  billing') ? ['  sg                       安全群組：list', '  db                       資料庫：list', line] : [line]),
  'egret sg': SG_LIST, 'egret sg list': SG_LIST, 'egret db': DB_LIST, 'egret db list': DB_LIST,
  'egret billing': [...EGRET_HELP['egret billing'], '負載平衡器每小時收費；資料庫依機型每小時收費，multi_zone 有兩份，費用是兩倍。'],
};
