import type { FirewallPacket, NetworkScene, NodeTable, ProtocolHeader } from '@/lib/network/model';
import type { LessonContent } from '../schema';

/*
 * CLD04 VPC 與雲端網路 (CLD-2). A network-protocol lesson (packet-journey) on 「燈塔書房」, the made-up online bookshop of
 * CLD01–CLD02, building its production network in the made-up provider 「白鷺雲」 (account lighthouse-prod, region
 * egret-central-1, zones 1a and 1b; the network service is 「鷺網」). No real vendor: the internet gateway's one-to-one
 * address mapping, the three extra reserved addresses per subnet and the security-group behaviour are this course's model
 * of 白鷺雲, and the text says so. Private addresses are RFC 1918 (VPC 10.40.0.0/16, office 192.168.50.0/24 over VPN);
 * public ones are RFC 5737 documentation addresses.
 *
 * Plan: public-a 10.40.0.0/24, public-b 10.40.1.0/24, app-a 10.40.8.0/22, app-b 10.40.12.0/22, db-a 10.40.20.0/26,
 * db-b 10.40.20.64/26; the two public subnets are 10.40.0.0/23, the two app subnets 10.40.8.0/21. Route tables:
 * rt-public (local, 0.0.0.0/0 → igw-lh01), rt-app-a (local, 192.168.50.0/24 → vgw-lh01, 0.0.0.0/0 → ngw-lh01a),
 * rt-app-b (the same with ngw-lh01b), rt-db (local only). Three scenes: a customer's request through the internet gateway,
 * the load balancer and an app host to the database and back; two app hosts going out through one NAT gateway (port
 * translation, an unsolicited packet dropped); security groups written with group sources (allowed, replies allowed by
 * connection tracking, silent drops). The exercises are not read off the scenes: a /21 host of a future subnet (subnetOf:
 * 10.40.24.0, 10.40.31.255, 2046; 白鷺雲 leaves 2043), the target rt-app-a picks for a destination no scene shows
 * (longest prefix → ngw-lh01a), the NAT row a reply to 203.0.113.40:40002 reaches (through the gateway's mapping →
 * 10.40.9.27:51000), and two security groups rewritten from group sources to prefixes in the firewall language (the
 * scenes' rules name groups; the exercises need 10.40.0.0/23 and 10.40.8.0/21 and an established rule).
 */

const tcp = (from: number, to: number, flags: string): ProtocolHeader => ({ layer: 'transport', protocol: 'TCP', fields: [
  { name: '來源連接埠', value: String(from) }, { name: '目的連接埠', value: String(to) }, { name: '旗標', value: flags }] });
const ip = (from: string, to: string): ProtocolHeader => ({ layer: 'network', protocol: 'IPv4', fields: [{ name: '來源 IP', value: from }, { name: '目的 IP', value: to }] });

const ROUTE_HEAD = ['目的地', '目標', '說明'];
const LOCAL = ['10.40.0.0/16', 'local', 'VPC 內部的位址，直接送達'];
const rtPublic = (node: string): NodeTable => ({ node, name: '路由表 rt-public（public-a、public-b）', head: ROUTE_HEAD, rows: [LOCAL, ['0.0.0.0/0', 'igw-lh01', '其他位址交給網際網路閘道']] });
const rtAppA = (node: string): NodeTable => ({ node, name: '路由表 rt-app-a（app-a）', head: ROUTE_HEAD, rows: [
  LOCAL, ['192.168.50.0/24', 'vgw-lh01', '辦公室的網路，經 VPN 閘道'], ['0.0.0.0/0', 'ngw-lh01a', '其他位址交給同一個可用區的 NAT 閘道']] });
const rtDb = (node: string): NodeTable => ({ node, name: '路由表 rt-db（db-a、db-b）', head: ROUTE_HEAD, rows: [LOCAL] });
const IGW_MAP_HEAD = ['公有位址', '私有位址', '資源'];
const MAP_LB = ['203.0.113.20', '10.40.0.10', '負載平衡器（public-a）'], MAP_NAT = ['203.0.113.40', '10.40.0.30', 'NAT 閘道 ngw-lh01a（public-a）'];

// ---- scene 1: public entry, private back end ------------------------------------------------------------------------
const igwMap = (rows: string[][]): NodeTable => ({ node: 'igw', name: '公有位址對應', head: IGW_MAP_HEAD, rows });
/** Sections 3 and 6: a customer's request to the load balancer, the app host and the database, and the reply. */
const entry: NetworkScene = {
  id: 'cld04-entry', title: '從顧客到資料庫：公有入口、私有後端', model: 'tcp-ip',
  description: '顧客（198.51.100.25）打開燈塔書房的網站。網域名稱查到的是負載平衡器的公有位址 203.0.113.20；負載平衡器在公有子網路 public-a（私有位址 10.40.0.10），把請求轉給私有子網路 app-a 的應用主機 app-a-1（10.40.8.15:8080），應用主機再查詢私有子網路 db-a 的白鷺資料庫（10.40.20.10:5432）。表格是封包離開那個節點時所用的路由表，以及網際網路閘道的位址對應（本課的白鷺雲模型：資源的網卡上只有私有位址，公有位址由網際網路閘道一對一換成私有位址）。三向交握與 TLS 的細節省略：每一段連線只畫第一個區段（SYN）與它的回應（SYN, ACK），請求與網頁的內容寫在說明裡。',
  nodes: [
    { id: 'customer', label: '顧客的瀏覽器', kind: 'host', addresses: ['198.51.100.25'] },
    { id: 'igw', label: '網際網路閘道 igw-lh01', kind: 'router', addresses: ['連接 vpc-lh-prod 與網際網路'] },
    { id: 'lb', label: '負載平衡器（public-a）', kind: 'server', addresses: ['私有 10.40.0.10', '公有 203.0.113.20'] },
    { id: 'app', label: '應用主機 app-a-1（app-a）', kind: 'server', addresses: ['10.40.8.15/22'] },
    { id: 'db', label: '白鷺資料庫（db-a）', kind: 'server', addresses: ['10.40.20.10/26'] },
  ],
  messages: [
    { id: 'in-igw', from: 'customer', to: 'igw', label: '顧客 → 203.0.113.20:443', headers: [tcp(50500, 443, 'SYN'), ip('198.51.100.25', '203.0.113.20')],
      note: '顧客只知道公有位址 203.0.113.20，這是網際網路上的路由器找得到的位址。封包經過網際網路，到達燈塔書房 VPC 的入口：網際網路閘道 `igw-lh01`。私有位址 10.40.0.10 在網際網路上不能路由，顧客也不需要知道它。',
      tables: [igwMap([MAP_LB, MAP_NAT])] },
    { id: 'igw-lb', from: 'igw', to: 'lb', label: '閘道 → 負載平衡器（目的換成 10.40.0.10）', headers: [tcp(50500, 443, 'SYN'), ip('198.51.100.25', '10.40.0.10')],
      note: '網際網路閘道查位址對應，把目的 203.0.113.20 換成負載平衡器的私有位址 10.40.0.10，交進 VPC。來源仍是顧客的 198.51.100.25，所以負載平衡器知道要回給誰。沒有公有位址的資源（例如應用主機），對應表裡沒有它，外面根本沒有位址可以指向它。',
      tables: [igwMap([MAP_LB, MAP_NAT])] },
    { id: 'lb-app', from: 'lb', to: 'app', label: '負載平衡器 → app-a-1:8080', headers: [tcp(41000, 8080, 'SYN'), ip('10.40.0.10', '10.40.8.15')],
      note: '負載平衡器處理完 HTTPS，另外開一條連線把請求轉給應用主機的 8080。目的 10.40.8.15 符合 rt-public 的 10.40.0.0/16 與 0.0.0.0/0 兩列，依最長前綴選 /16 的 `local`：VPC 裡的子網路之間不需要另外設定路由，鷺網會直接送到，即使 app-a 是私有子網路。',
      tables: [rtPublic('lb')] },
    { id: 'app-db', from: 'app', to: 'db', label: 'app-a-1 → 資料庫:5432', headers: [tcp(51200, 5432, 'SYN'), ip('10.40.8.15', '10.40.20.10')],
      note: '應用主機查詢會員資料。rt-app-a 有三列：10.40.20.10 不在辦公室的 192.168.50.0/24，符合 10.40.0.0/16 與 0.0.0.0/0，選較長的 `local`，直接送到 db-a。0.0.0.0/0 那一列只處理 VPC 與辦公室以外的位址。',
      tables: [rtAppA('app')] },
    { id: 'db-app', from: 'db', to: 'app', label: '資料庫 → app-a-1（回應）', headers: [tcp(5432, 51200, 'SYN, ACK'), ip('10.40.20.10', '10.40.8.15')],
      note: '資料庫回應這條連線（之後的區段帶著查詢結果）。rt-db 只有 `local` 一列：資料庫可以回應 VPC 裡的主機，卻沒有任何通往網際網路的路由，連 NAT 閘道都沒有。會員資料庫不需要主動連外，這樣即使有人在它上面執行了惡意程式，也沒有路可以把資料直接送出去。',
      tables: [rtDb('db')] },
    { id: 'app-lb', from: 'app', to: 'lb', label: 'app-a-1 → 負載平衡器（回應）', headers: [tcp(8080, 41000, 'SYN, ACK'), ip('10.40.8.15', '10.40.0.10')],
      note: '應用主機回應負載平衡器（之後的區段帶著產生的網頁），目的 10.40.0.10 同樣走 `local`。應用主機只和 VPC 裡的位址往來，從頭到尾不需要公有位址。' },
    { id: 'lb-igw', from: 'lb', to: 'igw', label: '負載平衡器 → 顧客（往閘道）', headers: [tcp(443, 50500, 'SYN, ACK'), ip('10.40.0.10', '198.51.100.25')],
      note: '負載平衡器回應顧客。目的 198.51.100.25 只符合 rt-public 的 0.0.0.0/0，目標是網際網路閘道 `igw-lh01`。公有子網路的「公有」就是指這一列：它的路由表有一條通往網際網路閘道的路由。少了這一列，負載平衡器即使有公有位址，回應也出不去。',
      tables: [rtPublic('lb')] },
    { id: 'igw-customer', from: 'igw', to: 'customer', label: '閘道 → 顧客（來源換回 203.0.113.20）', headers: [tcp(443, 50500, 'SYN, ACK'), ip('203.0.113.20', '198.51.100.25')],
      note: '網際網路閘道把來源 10.40.0.10 換回公有位址 203.0.113.20 再送上網際網路。顧客看到的回應來自它當初連的位址，連線才對得上；VPC 裡的私有位址從頭到尾沒有離開過白鷺雲。',
      tables: [igwMap([MAP_LB, MAP_NAT])] },
  ],
};

// ---- scene 2: going out through a NAT gateway ------------------------------------------------------------------------
const NAT_HEAD = ['轉換後位址:連接埠', '內部位址:連接埠', '遠端位址:連接埠', '協定'];
const NAT_1 = ['10.40.0.30:40001', '10.40.8.15:51000', '192.0.2.80:443', 'TCP'], NAT_2 = ['10.40.0.30:40002', '10.40.9.27:51000', '192.0.2.80:443', 'TCP'];
const natTable = (rows: string[][], changed?: number[]): NodeTable => ({ node: 'nat', name: 'NAT 轉譯表', head: NAT_HEAD, rows, ...changed ? { changed } : {} });
const natMap = (): NodeTable => ({ node: 'igw', name: '公有位址對應', head: IGW_MAP_HEAD, rows: [MAP_LB, MAP_NAT] });
/** Section 4: two app hosts (both source port 51000) download updates through ngw-lh01a; a scanner's packet is dropped. */
const natOut: NetworkScene = {
  id: 'cld04-nat-out', title: '私有子網路對外連線：NAT 閘道', model: 'tcp-ip',
  description: 'app-a 的兩台應用主機 app-a-1（10.40.8.15）與 app-a-2（10.40.9.27）都要從套件鏡像站（192.0.2.80:443）下載安全性更新，碰巧都用來源連接埠 51000。它們在私有子網路，沒有公有位址；rt-app-a 把網際網路的位址交給同一個可用區的 NAT 閘道 `ngw-lh01a`。NAT 閘道放在公有子網路 public-a，私有位址 10.40.0.30，公有位址 203.0.113.40（由網際網路閘道對應）。最後一個外部的掃描程式（192.0.2.66）想主動連進來。',
  nodes: [
    { id: 'app1', label: 'app-a-1', kind: 'server', addresses: ['10.40.8.15/22'] },
    { id: 'app2', label: 'app-a-2', kind: 'server', addresses: ['10.40.9.27/22'] },
    { id: 'nat', label: 'NAT 閘道 ngw-lh01a（public-a）', kind: 'router', addresses: ['私有 10.40.0.30', '公有 203.0.113.40'] },
    { id: 'igw', label: '網際網路閘道 igw-lh01', kind: 'router', addresses: ['連接 vpc-lh-prod 與網際網路'] },
    { id: 'mirror', label: '套件鏡像站', kind: 'server', addresses: ['192.0.2.80:443'] },
    { id: 'scanner', label: '外部的掃描程式', kind: 'host', addresses: ['192.0.2.66'] },
  ],
  messages: [
    { id: 'a1-out', from: 'app1', to: 'nat', label: 'app-a-1 → 192.0.2.80:443（交給 NAT 閘道）', headers: [tcp(51000, 443, 'SYN'), ip('10.40.8.15', '192.0.2.80')],
      note: '目的 192.0.2.80 不在 VPC、也不在辦公室的範圍，只符合 rt-app-a 的 0.0.0.0/0，目標是 `ngw-lh01a`。封包的目的位址不變，只是先交給 NAT 閘道。轉譯表還是空的。',
      tables: [rtAppA('app1'), natTable([])] },
    { id: 'nat-a1', from: 'nat', to: 'igw', label: 'NAT 閘道 → 閘道（來源改成 10.40.0.30:40001）', headers: [tcp(40001, 443, 'SYN'), ip('10.40.0.30', '192.0.2.80')],
      note: 'NAT 閘道把來源改寫成自己的位址與它分配的連接埠 40001，並在轉譯表記下這條連線。NAT 閘道自己在公有子網路，它送出的封包依 rt-public 交給網際網路閘道；這就是 NAT 閘道必須放在公有子網路的原因。',
      tables: [natTable([NAT_1], [0])] },
    { id: 'igw-a1', from: 'igw', to: 'mirror', label: '閘道 → 鏡像站（來源 203.0.113.40:40001）', headers: [tcp(40001, 443, 'SYN'), ip('203.0.113.40', '192.0.2.80')],
      note: '網際網路閘道把 NAT 閘道的私有位址 10.40.0.30 換成公有位址 203.0.113.40。鏡像站的紀錄裡只會看到 203.0.113.40，看不到 app-a-1 的 10.40.8.15。',
      tables: [natMap()] },
    { id: 'a2-out', from: 'app2', to: 'nat', label: 'app-a-2 → 192.0.2.80:443（也用連接埠 51000）', headers: [tcp(51000, 443, 'SYN'), ip('10.40.9.27', '192.0.2.80')],
      note: 'app-a-2 也連到同一個鏡像站，來源連接埠碰巧也是 51000。兩條連線轉換後的位址都是 10.40.0.30，只能靠連接埠區分。',
      tables: [natTable([NAT_1])] },
    { id: 'nat-a2', from: 'nat', to: 'igw', label: 'NAT 閘道 → 閘道（來源改成 10.40.0.30:40002）', headers: [tcp(40002, 443, 'SYN'), ip('10.40.0.30', '192.0.2.80')],
      note: 'NAT 閘道給這條連線另一個連接埠 40002，轉譯表多了一列。這和 CN06 家用路由器的連接埠轉譯（NAPT）是同一件事，只是由白鷺雲代管：不必自己維護一台 NAT 主機，費用則依時數與流量計算。',
      tables: [natTable([NAT_1, NAT_2], [1])] },
    { id: 'igw-a2', from: 'igw', to: 'mirror', label: '閘道 → 鏡像站（來源 203.0.113.40:40002）', headers: [tcp(40002, 443, 'SYN'), ip('203.0.113.40', '192.0.2.80')],
      note: '同樣換成公有位址 203.0.113.40。在鏡像站看來，兩條連線都來自 203.0.113.40，一條是 40001、一條是 40002。',
      tables: [natMap()] },
    { id: 'reply-igw', from: 'mirror', to: 'igw', label: '鏡像站回應 → 203.0.113.40:40001', headers: [tcp(443, 40001, 'SYN, ACK'), ip('192.0.2.80', '203.0.113.40')],
      note: '鏡像站回應第一條連線。它只知道 203.0.113.40:40001，回應就送到這裡。' },
    { id: 'reply-nat', from: 'igw', to: 'nat', label: '閘道 → NAT 閘道（目的換成 10.40.0.30:40001）', headers: [tcp(443, 40001, 'SYN, ACK'), ip('192.0.2.80', '10.40.0.30')],
      note: '網際網路閘道依位址對應把目的換回 NAT 閘道的私有位址 10.40.0.30，連接埠不動。',
      tables: [natMap()] },
    { id: 'reply-a1', from: 'nat', to: 'app1', label: 'NAT 閘道 → app-a-1（目的換回 10.40.8.15:51000）', headers: [tcp(443, 51000, 'SYN, ACK'), ip('192.0.2.80', '10.40.8.15')],
      note: 'NAT 閘道用「10.40.0.30:40001」查轉譯表，找到第一列，把目的改回 10.40.8.15:51000 交給 app-a-1。第二列沒有被用到；鏡像站回給 40002 的封包，會依第二列交給 app-a-2。',
      tables: [natTable([NAT_1, NAT_2])] },
    { id: 'scan', from: 'scanner', to: 'igw', label: '掃描程式 → 203.0.113.40:22', headers: [tcp(61000, 22, 'SYN'), ip('192.0.2.66', '203.0.113.40')],
      note: '外部的掃描程式想主動連到 203.0.113.40 的 22 埠。它不可能直接指定 10.40.8.15：那是私有位址，網際網路上的路由器不會轉送。它能找到的只有 NAT 閘道的公有位址。',
      tables: [natMap()] },
    { id: 'scan-drop', from: 'igw', to: 'nat', label: '閘道 → NAT 閘道：沒有對應的連線，丟棄', headers: [tcp(61000, 22, 'SYN'), ip('192.0.2.66', '10.40.0.30')],
      note: 'NAT 閘道的轉譯表裡沒有任何一列是「10.40.0.30:22」，也就是沒有內部主機先連出去，它不知道要交給誰，直接丟棄。NAT 閘道只替內部主機先開始的連線轉送回應，不提供連接埠轉送，所以私有子網路「只能對外、不能被連入」。',
      tables: [natTable([NAT_1, NAT_2])] },
  ],
};

// ---- scene 3: security groups -----------------------------------------------------------------------------------------
const SG_HEAD = ['規則', '方向', '協定', '連接埠', '來源或目的', '說明'];
const OUT_ALL = ['出站 1', '出站', '全部', '全部', '0.0.0.0/0', '白鷺雲的預設：允許所有連出'];
const NO_MATCH = ['（其他）', '入站', '全部', '全部', '—', '沒有符合的規則：拒絕'];
const sgApp = (node: string): NodeTable => ({ node, name: '安全群組 sg-app', head: SG_HEAD, rows: [
  ['入站 1', '入站', 'TCP', '8080', 'sg-lb（負載平衡器）', '負載平衡器轉來的請求'], OUT_ALL, NO_MATCH] });
const sgDb = (): NodeTable => ({ node: 'db', name: '安全群組 sg-db', head: SG_HEAD, rows: [
  ['入站 1', '入站', 'TCP', '5432', 'sg-app（應用主機）', '應用主機的資料庫查詢'], OUT_ALL, NO_MATCH] });
const CONN_HEAD = ['連線', '狀態'];
const APP_CONN_1 = ['10.40.0.10:41000 → 10.40.8.15:8080（連入）', '已建立'], APP_CONN_2 = ['10.40.8.15:51200 → 10.40.20.10:5432（連出）', '已建立'];
const conn = (node: string, name: string, rows: string[][], changed?: number[]): NodeTable => ({ node, name, head: CONN_HEAD, rows, ...changed ? { changed } : {} });
/** Section 5: the groups name other groups as sources; connection tracking lets replies in; two attempts are dropped silently. */
const groups: NetworkScene = {
  id: 'cld04-groups', title: '安全群組：誰可以連到誰', model: 'tcp-ip',
  description: '同一個 VPC 裡的四台機器各掛著一個安全群組：負載平衡器（10.40.0.10）在 sg-lb，兩台應用主機 app-a-1（10.40.8.15）與 app-b-1（10.40.13.77）在 sg-app，資料庫（10.40.20.10）在 sg-db。安全群組的來源可以直接寫另一個安全群組，表示「掛著那個群組的任何機器」。看哪些封包通過、哪些被丟掉，以及回應為什麼不需要另外寫規則。連線追蹤表是白鷺雲替每台機器記下的、已經通過的連線。',
  nodes: [
    { id: 'lb', label: '負載平衡器（sg-lb）', kind: 'server', addresses: ['10.40.0.10'] },
    { id: 'app1', label: 'app-a-1（sg-app）', kind: 'server', addresses: ['10.40.8.15'] },
    { id: 'app2', label: 'app-b-1（sg-app）', kind: 'server', addresses: ['10.40.13.77'] },
    { id: 'db', label: '白鷺資料庫（sg-db）', kind: 'server', addresses: ['10.40.20.10'] },
  ],
  messages: [
    { id: 'lb-app', from: 'lb', to: 'app1', label: '負載平衡器 → app-a-1:8080（通過）', headers: [tcp(41000, 8080, 'SYN'), ip('10.40.0.10', '10.40.8.15')],
      note: '封包到達 app-a-1 時，sg-app 檢查入站規則：TCP 8080、來源是掛著 sg-lb 的機器，負載平衡器符合入站 1，放行。白鷺雲在 app-a-1 的連線追蹤表記下這條連線。',
      tables: [sgApp('app1'), conn('app1', '連線追蹤（app-a-1）', [APP_CONN_1], [0])] },
    { id: 'app-lb', from: 'app1', to: 'lb', label: 'app-a-1 → 負載平衡器（回應，通過）', headers: [tcp(8080, 41000, 'SYN, ACK'), ip('10.40.8.15', '10.40.0.10')],
      note: '應用主機的回應是出站封包，sg-app 的出站 1 允許所有連出。到了負載平衡器那一端，這是它自己先開始的連線的回應，sg-lb 不用另外為它寫入站規則。' },
    { id: 'app-db', from: 'app1', to: 'db', label: 'app-a-1 → 資料庫:5432（通過）', headers: [tcp(51200, 5432, 'SYN'), ip('10.40.8.15', '10.40.20.10')],
      note: '應用主機查詢資料庫。sg-db 的入站 1 允許來源是 sg-app 的機器連 TCP 5432，app-a-1 掛著 sg-app，放行。app-b-1 在另一個子網路、另一個可用區，但也掛著 sg-app，同樣會被放行：安全群組看的是機器掛著哪個群組，不是它在哪個子網路。',
      tables: [sgDb(), conn('db', '連線追蹤（資料庫）', [['10.40.8.15:51200 → 10.40.20.10:5432（連入）', '已建立']], [0])] },
    { id: 'db-app', from: 'db', to: 'app1', label: '資料庫 → app-a-1（回應，通過）', headers: [tcp(5432, 51200, 'SYN, ACK'), ip('10.40.20.10', '10.40.8.15')],
      note: '資料庫的回應到達 app-a-1。sg-app 沒有任何允許「來自資料庫、來源連接埠 5432」的入站規則，卻放行了：連線追蹤表記得這條連線是 app-a-1 自己開始的，回應自動通過。這叫有狀態（stateful）的過濾，所以安全群組只要寫「誰可以開始連線」。',
      tables: [sgApp('app1'), conn('app1', '連線追蹤（app-a-1）', [APP_CONN_1, APP_CONN_2], [1])] },
    { id: 'lb-db', from: 'lb', to: 'db', label: '負載平衡器 → 資料庫:5432（被丟棄）', lost: true, headers: [tcp(41500, 5432, 'SYN'), ip('10.40.0.10', '10.40.20.10')],
      note: '負載平衡器掛的是 sg-lb，不符合 sg-db 唯一的入站規則，落到預設的拒絕。安全群組丟棄時不回任何訊息（不回 RST），送出的一方只會等到逾時，也就是 SRV01 裡 nc 的 timed out；回 refused 的話，代表封包已經到了機器，只是那個埠沒有程式在聽。',
      tables: [sgDb()] },
    { id: 'app2-app1', from: 'app2', to: 'app1', label: 'app-b-1 → app-a-1:22（被丟棄）', lost: true, headers: [tcp(52000, 22, 'SYN'), ip('10.40.13.77', '10.40.8.15')],
      note: '兩台應用主機掛著同一個 sg-app，但 sg-app 沒有一條規則允許「來源是 sg-app」，更沒有 22 埠，所以一樣被丟棄。掛同一個群組不代表彼此信任；應用主機之間不需要互連，就不要開。',
      tables: [sgApp('app1')] },
  ],
};

// ---- exercises ------------------------------------------------------------------------------------------------------
const SYNTAX = '規則語法（同 CN19）：每行一條，「allow|deny tcp|udp|icmp|any from 來源 to 目的 [port 埠或埠範圍] [established]」，來源與目的寫 any、一個 IPv4 位址或前綴（例如 10.40.0.0/24），port 指目的連接埠，established 只符合已建立連線的封包；「default allow」或「default deny」設定都不符合時的結果，不寫就是 deny。由上往下比對，第一條符合的規則決定結果。安全群組換成這個語言的寫法：預設拒絕連入寫成 default deny；每一條入站規則寫成一條 allow；來源寫成那些機器所在子網路的前綴（這個語言不能寫安全群組的名稱）；白鷺雲自動放行回應的行為，寫成一條 established 的 allow。';
/** Inbound packets to the app hosts (sg-app). */
const appPackets: FirewallPacket[] = [
  { label: 'public-a 的負載平衡器連 app-a-1 的 8080', protocol: 'tcp', src: '10.40.0.10', dst: '10.40.8.15', port: 8080, state: 'new' },
  { label: 'public-b 的負載平衡器連 app-b-1 的 8080', protocol: 'tcp', src: '10.40.1.10', dst: '10.40.13.77', port: 8080, state: 'new' },
  { label: '負載平衡器連 app-a-1 的 SSH（TCP 22）', protocol: 'tcp', src: '10.40.0.10', dst: '10.40.8.15', port: 22, state: 'new' },
  { label: 'app-b-1 連 app-a-1 的 8080', protocol: 'tcp', src: '10.40.13.77', dst: '10.40.8.15', port: 8080, state: 'new' },
  { label: '辦公室的電腦經 VPN 直接連 app-a-1 的 8080', protocol: 'tcp', src: '192.168.50.20', dst: '10.40.8.15', port: 8080, state: 'new' },
  { label: '鏡像站回應 app-a-1 的下載（已建立的連線）', protocol: 'tcp', src: '192.0.2.80', dst: '10.40.8.15', port: 51000, state: 'established' },
  { label: '資料庫回應 app-b-1 的查詢（已建立的連線）', protocol: 'tcp', src: '10.40.20.10', dst: '10.40.13.77', port: 51200, state: 'established' },
];
/** Inbound packets to the database (sg-db). */
const dbPackets: FirewallPacket[] = [
  { label: 'app-a-1 連資料庫的 5432', protocol: 'tcp', src: '10.40.8.15', dst: '10.40.20.10', port: 5432, state: 'new' },
  { label: 'app-b-1 連資料庫的 5432', protocol: 'tcp', src: '10.40.13.77', dst: '10.40.20.10', port: 5432, state: 'new' },
  { label: '負載平衡器連資料庫的 5432', protocol: 'tcp', src: '10.40.0.10', dst: '10.40.20.10', port: 5432, state: 'new' },
  { label: 'NAT 閘道 ngw-lh01b 連資料庫的 5432', protocol: 'tcp', src: '10.40.1.30', dst: '10.40.20.10', port: 5432, state: 'new' },
  { label: '辦公室的電腦經 VPN 直接連資料庫的 5432', protocol: 'tcp', src: '192.168.50.20', dst: '10.40.20.10', port: 5432, state: 'new' },
  { label: 'app-a-1 連資料庫主機的 SSH（TCP 22）', protocol: 'tcp', src: '10.40.8.15', dst: '10.40.20.10', port: 22, state: 'new' },
];
const APP_RULES = 'default deny\nallow tcp from 10.40.0.0/23 to any port 8080\nallow tcp from any to any established';
const DB_RULES = 'default deny\nallow tcp from 10.40.8.0/21 to 10.40.20.10 port 5432';

export const CLD04: LessonContent = {
  lessonId: 'CLD04',
  motivation: '在雲端建第一台主機時，畫面除了問區域與帳號，還會問「要放進哪一個 VPC、哪一個子網路、掛哪一個安全群組」。很多人一路按預設值，結果資料庫拿到公有位址、對整個網際網路開放 5432；或是反過來，主機放進私有子網路之後連不到更新伺服器，卻不知道少的是哪一條路由。網路的位址範圍一旦用了，事後幾乎改不掉，和辦公室或其他環境重疊，之後就接不起來。本課延續燈塔書房搬上白鷺雲的例子，在正式帳號裡規劃一個 VPC：選一段不重疊的 CIDR、切出分散在兩個可用區的公有與私有子網路；追蹤顧客的請求怎麼經過網際網路閘道與負載平衡器到達私有的應用主機與資料庫，應用主機怎麼經過 NAT 閘道主動對外、外面卻連不進來；最後用安全群組決定每一層只接受誰的連線。',
  sections: [
    {
      id: 'cld04-vpc', title: 'VPC：在雲端畫出自己的網路',
      blocks: [
        { type: 'p', text: 'VPC（Virtual Private Cloud，虛擬私有雲）是在雲端供應商的機房裡切出來、只屬於你的一段虛擬網路。白鷺雲的 VPC 服務叫「鷺網」：建立 VPC 時要決定它屬於哪個帳號、哪個區域，以及它的位址範圍；之後的虛擬機、負載平衡器與資料庫，都放進這個 VPC 的某個子網路裡。不同 VPC 之間預設互不相通，即使在同一個帳號裡也一樣。和上一課一樣，白鷺雲、鷺網與本課的位址、名稱都是虛構的教學資料；各家供應商的名詞與細節不完全相同，實際使用時要查該供應商的文件。' },
        { type: 'table', head: ['名詞', '是什麼', '燈塔書房的設定'], rows: [
          ['VPC', '一段私有的虛擬網路，屬於一個帳號、一個區域', '`vpc-lh-prod`，在 `lighthouse-prod` 帳號、`egret-central-1` 區域'],
          ['CIDR', 'VPC 的位址範圍，寫成「網路位址/前綴長度」', '10.40.0.0/16（10.40.0.0 到 10.40.255.255，共 65,536 個位址）'],
          ['子網路（subnet）', 'VPC 位址範圍裡的一小段，放在某一個可用區', 'public-a、app-a、db-a 在 `egret-central-1a`；public-b、app-b、db-b 在 `egret-central-1b`'],
          ['路由表（route table）', '決定子網路裡送出的封包交給誰', '公有、應用、資料庫子網路各用不同的路由表'],
          ['網際網路閘道（internet gateway）', 'VPC 與網際網路之間的出入口，一個 VPC 一個', '`igw-lh01`'],
          ['NAT 閘道（NAT gateway）', '讓私有子網路的主機主動連到網際網路', '每個可用區一個：`ngw-lh01a`、`ngw-lh01b`'],
          ['安全群組（security group）', '掛在每台機器上的有狀態防火牆', 'sg-lb、sg-app、sg-db'],
        ] },
        { type: 'p', text: 'VPC 的位址要用 RFC 1918 的私有位址：10.0.0.0/8、172.16.0.0/12 或 192.168.0.0/16（SRV01 介紹過公有與私有位址，CN05 有切子網路的算法）。私有位址在網際網路上不會被路由，任何組織都能在內部重複使用；網際網路上的人要連進來，靠的是另外對應的公有位址，下一節會看到。所以 VPC 的 CIDR 不需要、也不應該使用自己沒有擁有的公有位址。' },
        { type: 'p', text: '選範圍時要先列出所有可能接起來的網路。燈塔書房的辦公室用 192.168.50.0/24，之後要透過 VPN 讓辦公室連到白鷺雲；開發帳號已經有一個 VPC 用 10.30.0.0/16；管理帳號的共用服務 VPC 用 10.10.0.0/16。兩個網路要互相連通時，路由表必須能分辨「這個位址在對面」，位址範圍重疊就分不出來，也就接不起來。正式環境的 VPC 因此選 10.40.0.0/16：和這三段都不重疊，/16 也留了足夠的空間切出更多子網路。' },
        { type: 'callout', tone: 'warning', title: '「先隨便用預設的範圍，之後再改」', text: 'VPC 建好、主機開始使用之後，位址範圍幾乎改不掉：每台主機的位址、每個安全群組的規則、每一張路由表都和它綁在一起，要改等於整個網路重建、主機一台台搬家。最常見的後果是每個帳號的 VPC 都用了同一段預設範圍（例如都是 10.0.0.0/16），等到要用 VPN 接辦公室、或要讓兩個 VPC 互通時，才發現位址重疊、接不起來。規劃時就把組織裡每個網路的範圍登記在同一張表上，新的 VPC 只從沒用過的段落挑。' },
      ],
    },
    {
      id: 'cld04-subnets', title: '切子網路：位址規劃與可用區',
      blocks: [
        { type: 'p', text: '子網路把 VPC 的位址分成幾段，每一段放在一個可用區。分段的依據是「誰可以被網際網路連到、誰需要主動連外」：放負載平衡器的公有子網路、放應用主機的私有子網路，以及放資料庫、完全不連外的私有子網路。每一種都在兩個可用區各切一個，上一課說過，一個可用區故障時，另一個可用區的那一組還能繼續服務。燈塔書房的規劃如下：' },
        { type: 'table', head: ['子網路', '可用區', 'CIDR', '位址範圍', '放什麼', '路由表'], rows: [
          ['public-a', 'egret-central-1a', '10.40.0.0/24', '10.40.0.0–10.40.0.255', '負載平衡器、NAT 閘道 ngw-lh01a', 'rt-public'],
          ['public-b', 'egret-central-1b', '10.40.1.0/24', '10.40.1.0–10.40.1.255', '負載平衡器、NAT 閘道 ngw-lh01b', 'rt-public'],
          ['app-a', 'egret-central-1a', '10.40.8.0/22', '10.40.8.0–10.40.11.255', '應用主機', 'rt-app-a'],
          ['app-b', 'egret-central-1b', '10.40.12.0/22', '10.40.12.0–10.40.15.255', '應用主機', 'rt-app-b'],
          ['db-a', 'egret-central-1a', '10.40.20.0/26', '10.40.20.0–10.40.20.63', '白鷺資料庫（主要）', 'rt-db'],
          ['db-b', 'egret-central-1b', '10.40.20.64/26', '10.40.20.64–10.40.20.127', '白鷺資料庫（備用）', 'rt-db'],
        ] },
        { type: 'p', text: '大小依用途決定。應用主機會隨流量自動增減，給 /22（1,024 個位址）；公有子網路只放少數幾個負載平衡器與 NAT 閘道，/24 就夠；資料庫只有兩三個位址，/26（64 個位址）就夠。各段之間刻意留了空隙：10.40.2.0 到 10.40.7.255、10.40.16.0 之後都還沒用，之後要加新的一層（例如批次工作的主機）時，可以再切一段連續的範圍，不必拆掉現有的子網路。' },
        { type: 'p', text: '/22 的算法和 CN05 一樣，只是邊界落在第三段：前綴 22 表示前 22 位元是網路位元，第三段只有前 6 位屬於網路，區塊大小是 2² ＝ 4，所以第三段從 4 的倍數開始，涵蓋 4 個數字，第四段全部是主機位元。app-a 的 10.40.8.0/22 就是第三段 8、9、10、11，到 10.40.11.255 為止。再看一個 /24 的例子：負載平衡器 10.40.1.37/24 所在的子網路是 10.40.1.0，廣播位址 10.40.1.255，依 CN05 的算法可用主機 2⁸ − 2 ＝ 254 個。同一個 VPC 裡的子網路不能重疊，也都必須在 VPC 的 CIDR 之內。' },
        { type: 'p', text: '雲端的子網路還會比 CN05 的算法再少幾個可用位址。白鷺雲（本課的設定）在每個子網路除了網路位址與廣播位址，還保留緊接在網路位址後面的 3 個：第一個給 VPC 的路由器（也就是子網路的預設閘道），第二個給 VPC 內建的 DNS，第三個保留給供應商日後使用。所以 public-b 的 10.40.1.0/24 能分給資源的位址是 256 − 5 ＝ 251 個，第一個可以用的是 10.40.1.4。各家供應商保留的數量不同，規劃小的子網路時要查清楚，/28 這種只有 16 個位址的子網路，扣掉之後所剩無幾。' },
        { type: 'callout', tone: 'tip', title: '子網路切得太小，比切得太大麻煩', text: '子網路建好之後同樣很難改大。應用主機自動擴充到一半，卻因為子網路的位址用完而開不出新主機，是很常見的事故：自動擴充會在尖峰時一口氣要很多位址，而升級時新舊兩批主機也會同時存在。VPC 用 /16 有 65,536 個位址，空間通常不是問題，給會自動增減的那一層多留一點，比事後搬家便宜得多。' },
      ],
    },
    {
      id: 'cld04-routing', title: '路由表：公有子網路與私有子網路差在哪裡',
      blocks: [
        { type: 'p', text: '每個子網路都關聯一張路由表，子網路裡的機器送出的封包，由鷺網依這張表決定交給誰。路由表的每一列是「目的地 → 目標」，比對方式和 CN07 的路由器一樣是最長前綴匹配：所有符合的列中，前綴最長的勝出，和列的順序無關。每張路由表都自動有一列 `10.40.0.0/16 → local`，表示 VPC 裡的位址直接送達，所以同一個 VPC 的子網路之間不必另外設定路由。' },
        { type: 'table', head: ['路由表', '關聯的子網路', '目的地 → 目標'], rows: [
          ['rt-public', 'public-a、public-b', '10.40.0.0/16 → local；0.0.0.0/0 → igw-lh01'],
          ['rt-app-a', 'app-a', '10.40.0.0/16 → local；192.168.50.0/24 → vgw-lh01（辦公室的 VPN）；0.0.0.0/0 → ngw-lh01a'],
          ['rt-app-b', 'app-b', '10.40.0.0/16 → local；192.168.50.0/24 → vgw-lh01；0.0.0.0/0 → ngw-lh01b'],
          ['rt-db', 'db-a、db-b', '10.40.0.0/16 → local（只有這一列）'],
        ] },
        { type: 'p', text: '「公有子網路」與「私有子網路」不是建立子網路時勾選的屬性，而是由它的路由表決定：路由表有一列把 0.0.0.0/0 指向網際網路閘道的，就是公有子網路；沒有的就是私有子網路。公有子網路裡的機器若再有一個公有位址，就能和網際網路雙向往來。在本課的白鷺雲模型裡，機器的網卡上只有私有位址，公有位址是記在網際網路閘道上的對應：封包進來時，閘道把目的的公有位址換成私有位址；封包出去時，再把來源換回公有位址。下面的情境追蹤一個顧客的請求從網際網路一路到資料庫，再回到顧客：' },
        { type: 'example', id: 'cld04-entry' },
        { type: 'p', text: '整個過程中，只有負載平衡器有公有位址。應用主機與資料庫都在私有子網路，網際網路閘道的對應表裡沒有它們，外面的人連可以指向的位址都沒有；它們只接受負載平衡器從 VPC 裡面轉來的請求。這就是「公有入口、私有後端」：對外只開一個經過設計的入口，其他機器都留在裡面。' },
        { type: 'callout', tone: 'warning', title: '「子網路取名 public、機器掛上公有位址，就連得到網際網路」', text: '名稱只是標示，路由表才是事實。把一個子網路取名為 public-c，路由表卻沒有 0.0.0.0/0 → 網際網路閘道，裡面的機器即使有公有位址，回應也出不去，連線一樣建立不起來；反過來，一個取名為 private 的子網路，只要有人把它關聯到 rt-public，裡面有公有位址的機器就直接暴露在網際網路上。檢查一個子網路是公有還是私有，要看它實際關聯的路由表。' },
      ],
    },
    {
      id: 'cld04-nat', title: 'NAT 閘道：只能出去，不能進來',
      blocks: [
        { type: 'p', text: '應用主機在私有子網路，卻還是需要主動連到外面：下載作業系統的安全性更新、呼叫外部的付款服務、把錯誤回報送到監控服務。它們沒有公有位址，私有位址又不能在網際網路上路由，這時要用 NAT 閘道。它做的事和 CN06 家用路由器的連接埠轉譯一樣：把內部主機的來源位址與連接埠換成自己的，記在轉譯表裡，回應回來時再依表換回去。差別是 NAT 閘道由白鷺雲代管，會自動擴充處理量，不必自己顧一台 NAT 主機。' },
        { type: 'p', text: '要讓 NAT 閘道運作，三件事缺一不可：NAT 閘道放在公有子網路（它自己要能經過網際網路閘道出去）、它有一個公有位址、私有子網路的路由表把 0.0.0.0/0 指向它。下面的情境裡，app-a 的兩台主機經過 `ngw-lh01a` 下載更新，最後有一個外部的掃描程式想連進來：' },
        { type: 'example', id: 'cld04-nat-out' },
        { type: 'p', text: '注意封包一路被改寫了兩次：NAT 閘道把 10.40.8.15:51000 換成 10.40.0.30:40001，網際網路閘道再把 10.40.0.30 換成公有位址 203.0.113.40。回應則反過來，先由網際網路閘道換回 10.40.0.30，再由 NAT 閘道依轉譯表找回原本的主機與連接埠。轉譯表的項目只有在內部主機先送出封包時才會建立，所以外面的人無從主動連進私有子網路：這就是「只能對外、不能被連入」。' },
        { type: 'p', text: '資料庫子網路走得更遠：rt-db 連通往 NAT 閘道的路由都沒有，資料庫既不能被連入，也不能主動連外。資料庫的版本更新由白鷺資料庫這個受管服務在供應商那一側處理，它自己不需要上網；少一條路由，就少一條資料被送出去的路。哪一層需要連外，就只給那一層路由。' },
        { type: 'callout', tone: 'warning', title: '「一個 NAT 閘道就夠了，兩個可用區共用」', text: 'NAT 閘道屬於它所在的那個可用區。只在 egret-central-1a 放一個，再讓 rt-app-a 與 rt-app-b 都指向它，平常可以運作，也省下一個 NAT 閘道的時數費用；但 1a 故障時，1b 的應用主機雖然還在、負載平衡器也還能把顧客的請求送給它們，主動連外的請求（付款、更新）卻全部失敗，因為它們的預設路由指向一個已經停擺的可用區。平常跨可用區的流量通常也要另外計費。做法是每個可用區各放一個 NAT 閘道，各自的路由表指向自己可用區的那一個，這正是 rt-app-a 與 rt-app-b 分成兩張的原因。' },
      ],
    },
    {
      id: 'cld04-groups-section', title: '安全群組：每一層只接受該接受的連線',
      blocks: [
        { type: 'p', text: '路由決定封包「走不走得到」，安全群組決定封包「准不准進來」。安全群組是掛在每台機器（精確地說是機器的網路介面）上的防火牆，同一個群組可以掛在很多台機器上。白鷺雲的安全群組有幾個特性（本課的設定，與常見的做法相同）：' },
        { type: 'table', head: ['特性', '意思', '燈塔書房的例子'], rows: [
          ['預設拒絕連入', '沒有任何規則允許的入站封包一律丟棄', '新建的 sg-db 沒有規則時，誰都連不到資料庫'],
          ['只有允許規則', '規則只能寫「允許什麼」，沒有拒絕規則，所以規則的順序不重要', 'sg-app 只有一條：允許 sg-lb 連 TCP 8080'],
          ['依來源放行', '來源可以寫位址前綴，也可以寫另一個安全群組，表示掛著那個群組的任何機器', 'sg-db 允許來源 sg-app，新開的應用主機自動符合'],
          ['有狀態', '已經通過的連線會被記下，它的回應自動放行，不必另外寫規則', '應用主機連出去下載更新，回應不需要入站規則'],
          ['預設允許連出', '出站規則預設允許所有連出，可以再收緊', '本課只設定入站規則'],
        ] },
        { type: 'example', id: 'cld04-groups' },
        { type: 'p', text: '來源寫安全群組，比寫子網路的前綴精確。sg-db 寫「來源 sg-app」，就只有掛著 sg-app 的應用主機能連；若寫成應用子網路的前綴 10.40.8.0/21，以後有人在應用子網路裡開了一台別的用途的機器，它也連得到資料庫。同樣地，sg-app 若寫成公有子網路的前綴 10.40.0.0/23，同在公有子網路的 NAT 閘道也符合。練習用的規則語言（CN19 的語言）只能寫位址，所以練習裡寫的是前綴；設計真正的安全群組時，能寫群組就寫群組。' },
        { type: 'p', text: '安全群組只管自己那台機器的進出；有些供應商另外提供子網路層級、無狀態、依順序比對的規則清單（常稱為網路存取控制清單，network ACL），可以當作第二道防線。本課只用安全群組：規則少、有狀態、依群組放行，日常的存取控制都在這一層完成。' },
        { type: 'callout', tone: 'warning', title: '「資料庫在私有子網路，安全群組開 0.0.0.0/0 也沒關係」', text: '私有子網路只擋住網際網路，擋不住 VPC 裡面與 VPN 另一頭的機器。sg-db 若允許來源 0.0.0.0/0 的 5432，負載平衡器、NAT 閘道、VPC 裡任何一台被入侵的機器，以及辦公室經 VPN 連進來的每一台電腦，都能直接嘗試登入資料庫。路由、子網路與安全群組是好幾道各自獨立的防線，每一道都應該只開需要的：資料庫只接受應用主機的 5432。' },
      ],
    },
    {
      id: 'cld04-design', title: '組合起來：公有入口、私有後端的檢查清單',
      blocks: [
        { type: 'p', text: '把前面的設計整理成一張表，每一層都回答同樣的四個問題：放在哪種子網路、有沒有公有位址、連得到外面嗎、誰可以連進來。' },
        { type: 'table', head: ['層', '子網路', '公有位址', '主動連外', '可以連進來的'], rows: [
          ['負載平衡器', '公有（public-a、public-b）', '有（203.0.113.20）', '經網際網路閘道', '任何人的 TCP 443（sg-lb）'],
          ['NAT 閘道', '公有（每個可用區一個）', '有（203.0.113.40 與另一個）', '經網際網路閘道', '只有內部主機先開始的連線的回應'],
          ['應用主機', '私有（app-a、app-b）', '沒有', '經同一個可用區的 NAT 閘道', '只有負載平衡器的 TCP 8080（sg-app）'],
          ['資料庫', '私有（db-a、db-b），沒有對外路由', '沒有', '不能', '只有應用主機的 TCP 5432（sg-db）'],
        ] },
        { type: 'p', text: '連不上的時候，依封包經過的順序一段一段檢查，和 SRV01 用 nc 判斷 succeeded、refused、timed out 的想法相同：' },
        { type: 'list', ordered: true, items: [
          '位址對不對：連的是公有位址還是私有位址？從網際網路連私有位址，一定到不了。',
          '路由：來源子網路的路由表有沒有一列符合目的地？目標是不是對的閘道（公有子網路是網際網路閘道，私有子網路是同一個可用區的 NAT 閘道）？',
          '安全群組：目的地那台機器的安全群組有沒有允許這個來源與連接埠？被安全群組丟棄的封包不會有任何回應，看起來是逾時（timed out）。',
          '服務本身：如果得到的是 refused，封包已經到了機器，問題在那個埠沒有程式在聽，或程式只綁了 127.0.0.1（SRV01）。',
        ] },
        { type: 'callout', tone: 'note', title: '要從辦公室管理私有子網路的主機', text: '應用主機沒有公有位址，工程師也就無法從網際網路直接 SSH 進去，這是設計的目的，不是缺點。需要登入時，常見的做法是經過 VPN（rt-app-a 的 192.168.50.0/24 → vgw-lh01 那一列）或一台專門的跳板機，並且只在安全群組開放給那個來源；依上一課的帳號規劃，正式環境的變更平常由部署流程進行，人工登入走有時限的緊急存取。為了方便而把 22 埠開給 0.0.0.0/0，就把整個「私有後端」的設計拆掉了。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'cld04-q-cidr', prompt: '燈塔書房的辦公室用 192.168.50.0/24（之後要用 VPN 接到白鷺雲），開發帳號的 VPC 是 10.30.0.0/16，管理帳號的共用服務 VPC 是 10.10.0.0/16。正式環境的新 VPC 該用哪一段 CIDR？',
      options: [
        '192.168.0.0/16：範圍最大，以後怎麼切都不怕不夠',
        '10.30.0.0/16：和開發環境一樣，設定可以直接照抄',
        '10.40.0.0/16：和三段既有的網路都不重疊',
        '203.0.113.0/24：用公有位址，網際網路才連得到裡面',
      ],
      answer: 2, explanation: '10.40.0.0/16 是私有位址，不和 192.168.50.0/24、10.30.0.0/16、10.10.0.0/16 重疊，以後接 VPN 或讓 VPC 互通時，路由表分得出每個位址在哪一邊，/16 也留了切子網路的空間。第一個選項包含了辦公室的 192.168.50.0/24，VPN 一接就分不清封包該送往哪一邊；第二個選項和開發環境重疊，兩邊以後無法互通，「照抄」的方便換來永遠接不起來；第四個選項不對，能不能從網際網路連到，靠的是網際網路閘道與公有位址的對應，VPC 用自己沒有擁有的公有位址，反而會讓真正使用那段位址的網站變得連不到。',
    },
    {
      id: 'cld04-q-reserved', prompt: 'db-a 是 10.40.20.0/26。在白鷺雲裡，這個子網路最多能分出幾個位址給資源使用？',
      options: [
        '62 個：64 個位址扣掉網路位址與廣播位址',
        '59 個：再扣掉白鷺雲保留在網路位址後面的 3 個',
        '64 個：雲端的子網路沒有廣播，全部都能分出去',
        '254 個：子網路至少是 /24，/26 會自動放大',
      ],
      answer: 1, explanation: '/26 有 2⁶ ＝ 64 個位址；扣掉網路位址 10.40.20.0 與廣播位址 10.40.20.63 剩 62 個，白鷺雲再保留 10.40.20.1（VPC 的路由器）、10.40.20.2（DNS）與 10.40.20.3，剩 59 個，第一個能用的是 10.40.20.4。第一個選項是 CN05 的算法，在雲端還要扣供應商保留的位址；第三個選項不對，白鷺雲一樣保留網路位址與廣播位址；第四個選項不對，子網路的大小就是建立時寫的 /26，不會自動放大。',
    },
    {
      id: 'cld04-q-public', prompt: '下列哪一項，才真正讓 public-a 成為「公有子網路」？',
      options: [
        '子網路的名稱叫 public-a，主控台上也標示為公開',
        '裡面的負載平衡器有一個公有位址 203.0.113.20',
        '它的 CIDR 是 10.40.0.0/24，比應用子網路小',
        '它關聯的路由表有一列 0.0.0.0/0 指向網際網路閘道',
      ],
      answer: 3, explanation: '公有與私有由路由表決定：只有路由表把 0.0.0.0/0 交給網際網路閘道，子網路裡的機器才能和網際網路往來。第一個選項的名稱只是標示；第二個選項的公有位址是必要條件之一，但若路由表沒有那一列，回應出不去，連線一樣建立不起來；第三個選項的大小和公有或私有無關，私有子網路一樣可以切成 /24。',
    },
    {
      id: 'cld04-q-nat-place', prompt: '一位工程師覺得 NAT 閘道「放在私有子網路比較安全」，就把它建在 app-a 裡，並讓 rt-app-a 的 0.0.0.0/0 指向它。結果會怎樣？',
      options: [
        '還是連不出去：app-a 沒有任何一列通往網際網路閘道',
        '一切正常，而且外面的人更難攻擊 NAT 閘道，比原本的設計安全',
        '應用主機連得出去，但外面的人從此也能經過 NAT 閘道連進應用主機',
        '白鷺雲會自動替 NAT 閘道加上一條通往網際網路閘道的專屬路由',
      ],
      answer: 0, explanation: 'NAT 閘道改寫來源之後，還要把封包送出去；它所在的 app-a 用 rt-app-a，0.0.0.0/0 指向的是它自己，沒有任何一列通往網際網路閘道，封包出不去。所以 NAT 閘道必須放在公有子網路。第二個選項以為只要放進私有子網路就安全，卻忽略了它根本無法運作；第三個選項不對，NAT 閘道不論放在哪裡，都不會替外面主動來的連線轉送；第四個選項是想像出來的行為，路由只會照路由表走。',
    },
    {
      id: 'cld04-q-stateful', prompt: 'sg-app 的入站規則只有一條：允許 sg-lb 連 TCP 8080。app-a-1 經 NAT 閘道向鏡像站 192.0.2.80:443 下載更新，鏡像站的回應到達 app-a-1 時會怎樣？',
      options: [
        '被擋下：要再加一條入站規則，允許來源 192.0.2.80 的 TCP 443',
        '被擋下：要把入站規則的來源改成 0.0.0.0/0，回應才進得來',
        '放行：連線是 app-a-1 自己開始的，安全群組記得它，回應自動通過',
        '放行：NAT 閘道本身就是防火牆，會替 app-a-1 檢查回應的內容',
      ],
      answer: 2, explanation: '安全群組是有狀態的：app-a-1 主動連出時，連線被記在連線追蹤表裡，屬於這條連線的回應自動放行，不需要入站規則。第一個選項把回應當成新的連入連線，而且回應的目的連接埠是 51000，不是 443；第二個選項把整台主機對所有人開放，完全沒有必要；第四個選項不對，NAT 閘道只做位址轉換，不檢查內容，也不是決定回應能不能進入主機的那一層。',
    },
    {
      id: 'cld04-q-db-open', prompt: '有人把 sg-db 的入站規則設成「允許來源 0.0.0.0/0 的 TCP 5432」，理由是「資料庫在私有子網路，沒有對外路由，開多大都沒差」。這個理由對嗎？',
      options: [
        '對：私有子網路已經擋住所有連線，安全群組的規則不會被用到',
        '不對：VPC 裡與 VPN 那頭的機器都連得到，應只允許 sg-app',
        '不對：來源寫 0.0.0.0/0 會讓資料庫自動拿到公有位址，網際網路也連得到',
        '對：只要資料庫的密碼夠長，誰連得到 5432 都不重要',
      ],
      answer: 1, explanation: '私有子網路只代表網際網路連不進來；負載平衡器、NAT 閘道、VPC 裡任何一台機器，以及辦公室經 VPN 連進來的電腦，都在路由上到得了資料庫，安全群組是擋住它們的那一層。第一個選項把「網際網路連不到」誤當成「誰都連不到」；第三個選項不對，安全群組的規則不會改變位址或路由；第四個選項只靠一道防線，密碼外洩或資料庫軟體有漏洞時就沒有退路，每一層都應該只開需要的連線。',
    },
    {
      id: 'cld04-q-lb-reply', prompt: 'public-a 的負載平衡器要把網頁回給顧客 198.51.100.25。依 rt-public，這個封包交給哪一個目標？',
      options: [
        '`ngw-lh01a`：所有往網際網路的封包，都要先經過 NAT 閘道換成公有位址',
        '`local`：負載平衡器和顧客已經建立了連線，算是同一個網路',
        '`vgw-lh01`：回應要經過 VPN，才不會被網際網路上的人看到',
        '`igw-lh01`：顧客的位址只符合 0.0.0.0/0 那一列',
      ],
      answer: 3, explanation: 'rt-public 只有 10.40.0.0/16 → local 與 0.0.0.0/0 → igw-lh01 兩列，198.51.100.25 不在 VPC 的範圍，只符合 /0，交給網際網路閘道，閘道再把來源換回公有位址 203.0.113.20。第一個選項把私有子網路的做法套到公有子網路：NAT 閘道是給沒有公有位址的機器用的，負載平衡器有自己的公有位址，經過 NAT 反而會讓顧客收到來源不對的回應；第二個選項不對，local 只涵蓋 VPC 自己的位址；第三個選項不對，rt-public 沒有通往 VPN 閘道的路由，顧客也不在辦公室的網路裡。',
    },
    {
      id: 'cld04-q-nat-az', prompt: '為了省錢，燈塔書房只在 egret-central-1a 放一個 NAT 閘道，rt-app-a 與 rt-app-b 的 0.0.0.0/0 都指向它。某天 egret-central-1a 整個故障，會發生什麼事？',
      options: [
        '1b 的主機仍能服務顧客，但付款與更新等主動連外全部失敗',
        '沒有影響：NAT 閘道是白鷺雲代管的服務，會自動搬到 egret-central-1b 繼續運作',
        '網站完全無法連線：顧客的請求也要經過 NAT 閘道，NAT 閘道停了，請求就進不來了',
        '1b 的應用主機會自動改走網際網路閘道連外，只是來源位址暫時換成它們的私有位址',
      ],
      answer: 0, explanation: 'NAT 閘道屬於它所在的可用區，1a 故障它也跟著停；rt-app-b 的預設路由仍指向它，1b 的應用主機主動連外全部失敗。顧客的請求走的是網際網路閘道與 public-b 的負載平衡器，不經過 NAT 閘道，所以網站本身還在，只是結帳時呼叫付款服務會失敗。第二個選項把區域範圍的服務和可用區範圍的資源混在一起；第三個選項不對，連入的請求不經過 NAT 閘道；第四個選項不對，路由只照路由表走，而且私有位址在網際網路上也無法使用。做法是每個可用區各放一個 NAT 閘道，各自的路由表指向自己的那一個。',
    },
  ],
  network: {
    scenes: [entry, natOut, groups],
    exercises: [
      { id: 'cld04-ex-batch-subnet', task: 'subnet', address: '10.40.29.140', prefix: 21, title: '新的批次工作子網路',
        statement: '燈塔書房要在 vpc-lh-prod 加一個給批次工作主機用的子網路。新子網路裡第一台主機的位址是 10.40.29.140/21。請寫出這個子網路的網路位址、廣播位址與可用主機數。「可用主機數」照 CN05 的定義，只扣掉網路位址與廣播位址，還沒有扣白鷺雲另外保留的 3 個位址。',
        hints: ['/21 的前 21 位元是網路位元：第三段只有前 5 位屬於網路，區塊大小是 2³ ＝ 8。', '29 落在哪一個從 8 的倍數開始的區塊？主機位元有 32 − 21 ＝ 11 個。'],
        explanation: '第三段 29 ＝ 00011101，AND 11111000（248）得 00011000 ＝ 24；第四段全部是主機位元，網路位址 10.40.24.0。主機位元 11 個全設為 1：第三段 24 ＋ 7 ＝ 31、第四段 255，廣播位址 10.40.31.255。可用主機 2¹¹ − 2 ＝ 2046；在白鷺雲再扣 3 個保留位址，能分給主機的是 2043 個。10.40.24.0–10.40.31.255 落在規劃表刻意留下的空隙裡，不和現有的子網路重疊。',
        mistakes: [
          { answer: { network: '10.40.29.0', broadcast: '10.40.29.255', hosts: '254' }, why: '只看最後一段，把 /21 當成 /24：遮罩不是 255 的段從第三段就開始了。' },
          { answer: { network: '10.40.28.0', broadcast: '10.40.31.255', hosts: '1022' }, why: '用了 /22 的區塊大小 4：/21 的區塊大小是 8，29 落在 24 到 31。' },
          { answer: { network: '10.40.24.0', broadcast: '10.40.31.255', hosts: '2048' }, why: '沒有扣掉網路位址與廣播位址：2¹¹ ＝ 2048 是區塊大小。' },
          { answer: { network: '10.40.24.0', broadcast: '10.40.31.255', hosts: '2043' }, why: '已經扣了白鷺雲保留的 3 個位址：這一欄照題目的說明，只扣網路位址與廣播位址，是 2046。' },
          { answer: { network: '10.40.24.0', broadcast: '10.40.31.0', hosts: '2046' }, why: '廣播位址只改了第三段：主機位元也包含第四段的 8 位，第四段要是 255。' },
        ] },
      { id: 'cld04-ex-payment-route', task: 'table', scene: 'cld04-entry', message: 'app-db', node: 'app', table: '路由表 rt-app-a（app-a）', row: '0.0.0.0/0', column: '目標', title: '呼叫外部付款服務的路由',
        statement: '顧客結帳時，app-a-1（10.40.8.15）要呼叫外部付款服務 198.51.100.60 的 TCP 443。這個目的地沒有出現在任何一個情境裡。依「從顧客到資料庫」情境中 app-a-1 所用的路由表 rt-app-a，這個封包交給哪一個目標？請填選用的那一列的「目標」。',
        hints: ['先列出 rt-app-a 中所有符合 198.51.100.60 的列，再挑前綴最長的。', 'app-a-1 在私有子網路，又在 egret-central-1a；它的路由表指向的是哪一個可用區的閘道？'],
        explanation: '198.51.100.60 不在 10.40.0.0/16，也不在辦公室的 192.168.50.0/24，只符合 0.0.0.0/0，目標是同一個可用區的 NAT 閘道 `ngw-lh01a`。NAT 閘道把來源換成自己的位址，再經過網際網路閘道送出去；付款服務的回應會依 NAT 轉譯表回到 app-a-1。',
        mistakes: [
          { answer: { cell: 'igw-lh01' }, why: '以為私有子網路也直接交給網際網路閘道：那是 rt-public 的目標；app-a-1 沒有公有位址，必須經過 NAT 閘道。' },
          { answer: { cell: 'local' }, why: '以為 local 包含所有位址：local 只涵蓋 VPC 自己的 10.40.0.0/16。' },
          { answer: { cell: 'vgw-lh01' }, why: '把 198.51.100.60 當成符合 192.168.50.0/24：前三段不同，這一列只處理辦公室的位址。' },
          { answer: { cell: 'ngw-lh01b' }, why: '選了另一個可用區的 NAT 閘道：rt-app-a 指向同一個可用區的 ngw-lh01a，ngw-lh01b 是 rt-app-b 用的。' },
        ] },
      { id: 'cld04-ex-nat-reply', task: 'table', scene: 'cld04-nat-out', message: 'reply-a1', node: 'nat', table: 'NAT 轉譯表', row: '10.40.0.30:40002', column: '內部位址:連接埠', title: '回應要交給誰',
        statement: '在「私有子網路對外連線：NAT 閘道」情境中，鏡像站接著回應第二條連線，送到 203.0.113.40:40002。網際網路閘道與 NAT 閘道依序處理之後，這個封包最後被交給哪一個內部位址:連接埠？請用「位址:連接埠」的格式填寫（例如 10.0.0.1:80）。',
        hints: ['先看網際網路閘道的公有位址對應：203.0.113.40 會被換成哪一個私有位址？連接埠會變嗎？', '再用換過的「位址:連接埠」查 NAT 轉譯表的「轉換後位址:連接埠」欄。'],
        explanation: '網際網路閘道把目的 203.0.113.40 換成 NAT 閘道的私有位址 10.40.0.30，連接埠 40002 不變；NAT 閘道用 10.40.0.30:40002 查轉譯表，找到第二列，把目的換回 10.40.9.27:51000，交給 app-a-2。兩台主機都用 51000，靠的就是 NAT 閘道分配的 40001 與 40002 才分得開。',
        mistakes: [
          { answer: { cell: '10.40.8.15:51000' }, why: '查到了第一列：40001 才是 app-a-1 的連線，這個回應送到的是 40002。' },
          { answer: { cell: '10.40.9.27:40002' }, why: '只換了位址、沒換連接埠：40002 是 NAT 閘道分配的，app-a-2 自己用的是 51000。' },
          { answer: { cell: '10.40.0.30:40002' }, why: '只做了網際網路閘道那一次轉換：NAT 閘道還要依轉譯表把它換回內部主機。' },
          { answer: { cell: '203.0.113.40:40002' }, why: '沒有做任何轉換：公有位址只存在於網際網路閘道的對應上，VPC 裡的主機沒有這個位址。' },
        ] },
      { id: 'cld04-ex-sg-app', task: 'firewall', title: '應用主機的安全群組 sg-app', reference: APP_RULES, packets: appPackets,
        statement: `把「安全群組：誰可以連到誰」情境裡的 sg-app 改寫成練習的規則語言，判斷所有送到應用主機的入站封包。應用主機在 app-a（10.40.8.0/22）與 app-b（10.40.12.0/22）；負載平衡器在兩個可用區各有一台，分別在 public-a（10.40.0.0/24）與 public-b（10.40.1.0/24）。政策：只有負載平衡器可以連應用主機的 TCP 8080；應用主機自己開始的連線（下載更新、查詢資料庫）的回應要能進來；其他一律擋下，包括應用主機彼此互連、從辦公室跳過負載平衡器直接連，以及任何人連 SSH。${SYNTAX}`,
        hints: ['負載平衡器在兩個子網路：10.40.0.0/24 與 10.40.1.0/24 可以各寫一條，也可以合成一個 /23。', '安全群組自動放行回應；在這個語言裡要自己寫一條 established 的 allow，否則下載更新與資料庫查詢的回應都會被擋。'],
        explanation: 'default deny 對應「預設拒絕連入」；allow tcp from 10.40.0.0/23 to any port 8080 讓兩個公有子網路的負載平衡器連 8080，10.40.0.0/23 正好涵蓋 10.40.0.0 到 10.40.1.255（寫成 /24 兩條也對）；allow tcp from any to any established 對應安全群組的連線追蹤，讓鏡像站與資料庫的回應進來。負載平衡器連 22、app-b-1 連 app-a-1、辦公室直接連 8080，都沒有規則符合，依預設擋下。真正的 sg-app 寫「來源 sg-lb」更精確：/23 也包含同在公有子網路的 NAT 閘道，而 sg-lb 只包含負載平衡器。',
        mistakes: [
          { answer: { rules: 'default deny\nallow tcp from 10.40.0.0/24 to any port 8080\nallow tcp from any to any established' }, why: '只寫了 public-a：public-b 的負載平衡器被擋，egret-central-1a 故障時，剩下的那一台負載平衡器也送不進請求。' },
          { answer: { rules: 'default deny\nallow tcp from 10.40.0.0/16 to any port 8080\nallow tcp from any to any established' }, why: '來源寫成整個 VPC：應用主機彼此、資料庫也都能連 8080，只有負載平衡器能連的政策就失效了。' },
          { answer: { rules: 'default deny\nallow tcp from 10.40.0.0/23 to any port 8080' }, why: '忘了安全群組自動放行回應這件事：沒有 established，下載更新與資料庫查詢的回應都被預設擋下。' },
          { answer: { rules: 'default deny\nallow tcp from 10.40.0.0/23 to any\nallow tcp from any to any established' }, why: '沒有限制連接埠：負載平衡器（或同一個子網路裡的任何機器）也能連應用主機的 SSH。' },
          { answer: { rules: 'default deny\nallow tcp from any to any port 8080\nallow tcp from any to any established' }, why: '來源寫 any：辦公室可以跳過負載平衡器直接連應用主機，應用主機彼此也能互連。' },
        ] },
      { id: 'cld04-ex-sg-db', task: 'firewall', title: '資料庫的安全群組 sg-db', reference: DB_RULES, packets: dbPackets,
        statement: `把 sg-db 改寫成練習的規則語言，判斷所有送到資料庫 10.40.20.10 的入站封包。政策：只有應用主機（app-a 的 10.40.8.0/22 與 app-b 的 10.40.12.0/22）可以連資料庫的 TCP 5432；負載平衡器、NAT 閘道（都在 10.40.0.0/23）、辦公室經 VPN 來的電腦（192.168.50.0/24）都不可以；SSH 一律不開。資料庫不會主動對外開始任何連線。${SYNTAX}`,
        hints: ['兩個應用子網路是 10.40.8.0–10.40.11.255 與 10.40.12.0–10.40.15.255，合起來是哪一個前綴？分成兩條也可以。', '規則同時限制來源與連接埠；「都在同一個 VPC」不是放行的理由。'],
        explanation: 'allow tcp from 10.40.8.0/21 to 10.40.20.10 port 5432 涵蓋 10.40.8.0 到 10.40.15.255，正好是兩個應用子網路，也可以寫成 10.40.8.0/22 與 10.40.12.0/22 兩條；負載平衡器、NAT 閘道與辦公室的封包都不符合，依 default deny 擋下；應用主機連 22 也不符合。資料庫不主動連外，所以不需要 established 那一條（寫了也不改變這些封包的結果）。真正的 sg-db 寫「來源 sg-app」，以後在應用子網路開了別的機器，也不會自動被放行。',
        mistakes: [
          { answer: { rules: 'default deny\nallow tcp from 10.40.8.0/22 to 10.40.20.10 port 5432' }, why: '只寫了 app-a：app-b 的應用主機連不到資料庫，另一個可用區的那一半網站一查會員資料就失敗。' },
          { answer: { rules: 'default deny\nallow tcp from 10.40.0.0/16 to 10.40.20.10 port 5432' }, why: '來源寫成整個 VPC：負載平衡器與 NAT 閘道也能連資料庫，「同一個 VPC」不等於「可以信任」。' },
          { answer: { rules: 'default deny\nallow tcp from 10.40.8.0/21 to 10.40.20.10' }, why: '沒有限制連接埠：應用主機也能連資料庫主機的 SSH，多開的埠就是多一個被攻擊的入口。' },
          { answer: { rules: 'default deny\nallow tcp from 10.0.0.0/8 to 10.40.20.10 port 5432\nallow tcp from 192.168.50.0/24 to 10.40.20.10 port 5432' }, why: '讓辦公室與整個 10.0.0.0/8 直接連資料庫：工程師查資料應該經過應用程式或受控的管道，而不是從辦公室直連正式資料庫。' },
          { answer: { rules: 'default allow\ndeny tcp from 10.40.0.0/23 to any\ndeny tcp from any to any port 22' }, why: '用「預設允許、再擋掉不要的」的寫法：漏列的來源（例如辦公室）就被放行了，安全群組是預設拒絕、只寫允許的。' },
        ] },
    ],
  },
};
