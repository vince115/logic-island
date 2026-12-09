import type { TerminalFile, TerminalMachine } from '@/lib/terminal/lesson';
import type { TerminalBuildTool, TerminalDocker, TerminalImage, TerminalProgram } from '@/lib/terminal/docker-lesson';
import type { LessonContent } from '../schema';

/*
 * OPS04 Containers and Docker for AI Services (OPS-1, terminal-sim; the blueprint's pipeline-diagram activity as terminal
 * content). A terminal lesson on the runtime profile (the containers profile family, engine stages E20–E24 of the DKR
 * island) that packages OPS02's serving API, genapi (a WSGI app run by gunicorn around tiny-gen-1, a deterministic teaching
 * stub, not real LLM inference), as an image: what goes into an image and what stays outside (configuration, secrets, the
 * model file); a python:3.12-slim Dockerfile with requirements.txt copied and installed before the code (layer cache: a code
 * change keeps the pip step CACHED, a requirements change reruns it, COPY . . first reruns it every time); tinytok, a made-up
 * tokenizer whose C extension needs gcc (the build fails on plain slim), installed on a single stage with build-essential
 * (295MB) and then in a multi-stage build (a venv built in the build stage, COPY --from=build /opt/venv, 144MB, no gcc in the
 * final image); .dockerignore keeping models/, .env, .git and __pycache__ out of the context; ENV for non-secret defaults,
 * -e for per-environment settings, the model and the token as read-only bind mounts (a token in -e shows in docker inspect);
 * HEALTHCHECK on /readyz with curl, docker run with -p, -e and -v, (health: starting) then (healthy), curl to /healthz,
 * /readyz and POST /v1/generate; one image ID behind a debug and a production-like container. Machines: the Docker host
 * gull-01 (user lin in the docker group; python:3.12-slim with an apt table for build-essential and curl; the build tools
 * pip install, python -m venv and the venv's pip, whose outputs are lesson data shortened from pip's; the gunicorn
 * programs, which need the model file, the token file, MODEL_PATH and API_TOKEN_FILE) with the project in four states. The
 * simulation runs no Python: what the service prints and answers is declared lesson data, a missing file is reported by the
 * simulator's own note, and the stub's answer is fixed. Host, user, shop, packages and token are made up (the token is an
 * obvious fake). Every transcript output was produced by replaying it on the engine.
 */

const dir = (path: string, owner = 'lin', mode = 0o755): TerminalFile => ({ path, kind: 'dir', mode, owner });
const file = (path: string, content: string, owner = 'lin', mode = 0o644): TerminalFile => ({ path, kind: 'file', mode, owner, content });

const PATH_ENV = 'PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin';
const BOOKWORM = 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nNAME="Debian GNU/Linux"\nVERSION_ID="12"\nVERSION="12 (bookworm)"\nVERSION_CODENAME=bookworm\nID=debian\n';

const SLIM: TerminalImage = {
  name: 'python:3.12-slim', size: 124_500_000, created: '2026-11-12 03:00:00', cmd: ['python3'], pulled: true,
  env: [PATH_ENV, 'LANG=C.UTF-8', 'GPG_KEY=7169605F62C751356D054A26A821E680E5FA6305', 'PYTHON_VERSION=3.12.7'], osRelease: BOOKWORM,
  history: [
    { createdBy: '# debian.sh --arch \'amd64\' out/ \'bookworm\' \'@1731283200\'', size: 74_800_000 },
    { createdBy: 'ENV PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' },
    { createdBy: 'ENV LANG=C.UTF-8' },
    { createdBy: 'RUN /bin/sh -c set -eux;  apt-get update;  apt-get install -y --no-install-recommends   ca-certificates  netbase  tzdata  ; rm -rf /var/lib/apt/lists/* # buildkit', size: 3_500_000 },
    { createdBy: 'ENV GPG_KEY=7169605F62C751356D054A26A821E680E5FA6305' },
    { createdBy: 'ENV PYTHON_VERSION=3.12.7' },
    { createdBy: 'RUN /bin/sh -c set -eux;   savedAptMark="$(apt-mark showmanual)"; … # buildkit', size: 46_200_000 },
    { createdBy: 'RUN /bin/sh -c set -eux;  for src in idle3 pip3 pydoc3 python3 python3-config; do  dst="$(echo "$src" | tr -d 3)"; … # buildkit', size: 0, layer: true },
    { createdBy: 'CMD ["python3"]' },
  ],
  packages: {
    apt: [
      { name: 'build-essential', version: '12.9', size: 20_000, depends: ['gcc', 'g++', 'make', 'libc6-dev'], files: [{ path: '/usr/share/doc/build-essential/copyright', content: '' }] },
      { name: 'gcc', version: '4:12.2.0-3', size: 98_000_000, files: [{ path: '/usr/bin/gcc', content: '' }] },
      { name: 'g++', version: '4:12.2.0-3', size: 52_000_000, files: [{ path: '/usr/bin/g++', content: '' }] },
      { name: 'make', version: '4.3-4.1', size: 1_600_000, files: [{ path: '/usr/bin/make', content: '' }] },
      { name: 'libc6-dev', version: '2.36-9+deb12u9', size: 12_400_000, files: [{ path: '/usr/include/stdio.h', content: '' }] },
      { name: 'curl', version: '7.88.1-10+deb12u8', size: 500_000, depends: ['libcurl4'] },
      { name: 'libcurl4', version: '7.88.1-10+deb12u8', size: 1_100_000, files: [{ path: '/usr/lib/x86_64-linux-gnu/libcurl.so.4', content: '' }] },
    ],
    // Only the pure-Python packages: tinytok is installed by the build tools below, which need gcc.
    pip: [{ name: 'gunicorn', version: '23.0.0', size: 450_000, depends: ['packaging'] }, { name: 'packaging', version: '24.2', size: 260_000 }],
    aptLists: 19_300_000,
  },
};

// pip's output, shortened (lesson data: the simulation does not run pip's build backend or gcc).
const PIP_OUTPUT = [
  'Collecting gunicorn==23.0.0 (from -r requirements.txt (line 1))',
  'Collecting tinytok==0.4.2 (from -r requirements.txt (line 2))',
  'Collecting packaging (from gunicorn==23.0.0)',
  'Building wheels for collected packages: tinytok',
  '  Building wheel for tinytok (pyproject.toml): started',
  "  Building wheel for tinytok (pyproject.toml): finished with status 'done'",
  'Successfully built tinytok',
  'Installing collected packages: tinytok, packaging, gunicorn',
  'Successfully installed gunicorn-23.0.0 packaging-24.2 tinytok-0.4.2',
].join('\n');
const PIP_NO_GCC = {
  output: [
    'Collecting gunicorn==23.0.0 (from -r requirements.txt (line 1))',
    'Collecting tinytok==0.4.2 (from -r requirements.txt (line 2))',
    'Building wheels for collected packages: tinytok',
    '  Building wheel for tinytok (pyproject.toml): started',
    "  Building wheel for tinytok (pyproject.toml): finished with status 'error'",
    "  error: command 'gcc' failed: No such file or directory",
    'ERROR: Failed building wheel for tinytok',
    'Failed to build tinytok',
  ].join('\n'), exit: 1,
};
const SITE = '/usr/local/lib/python3.12/site-packages';
const VENV_SITE = '/opt/venv/lib/python3.12/site-packages';
const installs = (site: string, bin: string) => [
  { path: `${site}/gunicorn/__init__.py`, size: 1_150_000, mode: 0o644 }, { path: `${site}/packaging/__init__.py`, size: 260_000, mode: 0o644 },
  { path: `${site}/tinytok/__init__.py`, size: 42_000, mode: 0o644 }, { path: `${site}/tinytok/_core.cpython-312-x86_64-linux-gnu.so`, size: 3_600_000, mode: 0o755 },
  { path: `${bin}/gunicorn`, size: 230 },
];
const TOOLS: TerminalBuildTool[] = [
  { command: ['pip', 'install', '--no-cache-dir', '-r', 'requirements.txt'], needs: ['requirements.txt', '/usr/bin/gcc'], missing: PIP_NO_GCC, output: PIP_OUTPUT, writes: installs(SITE, '/usr/local/bin'), seconds: 9.6 },
  {
    command: ['python', '-m', 'venv', '/opt/venv'], needs: [], seconds: 2.1,
    writes: [{ path: '/opt/venv/bin/python', size: 0 }, { path: '/opt/venv/bin/pip', size: 230 }, { path: '/opt/venv/pyvenv.cfg', size: 120, mode: 0o644 }, { path: `${VENV_SITE}/pip/__init__.py`, size: 12_400_000, mode: 0o644 }],
  },
  { command: ['/opt/venv/bin/pip', 'install', '--no-cache-dir', '-r', 'requirements.txt'], needs: ['requirements.txt', '/usr/bin/gcc', '/opt/venv/bin/pip'], missing: PIP_NO_GCC, output: PIP_OUTPUT, writes: installs(VENV_SITE, '/opt/venv/bin'), seconds: 9.6 },
];

const stamp = (text: string) => `[2026-12-09 10:00:00 +0000] ${text}`;
const BOOT = ['[1] [INFO] Starting gunicorn 23.0.0', '[1] [INFO] Listening at: http://0.0.0.0:8080 (1)', '[1] [INFO] Using worker: sync', '[7] [INFO] Booting worker with pid: 7'].map(stamp);
const CONFIG_ERROR = [
  ...BOOT, stamp('[7] [ERROR] Exception in worker process'), 'RuntimeError: config error: MODEL_PATH and API_TOKEN_FILE must both be set',
  stamp('[7] [INFO] Worker exiting (pid: 7)'), stamp('[1] [ERROR] Worker (pid:7) exited with code 3'), stamp('[1] [ERROR] Shutting down: Master'), stamp('[1] [ERROR] Reason: Worker failed to boot.'),
].join('\n');
const MODEL = '/models/tiny-gen-1.bin', TOKEN = '/run/secrets/api_token';
// What genapi does in a container (lesson data: the simulation does not run Python). A missing file gets the simulator's own note.
const server = (gunicorn: string, site: string): TerminalProgram => ({
  command: [gunicorn, '--bind', '0.0.0.0:8080', 'serve:app'], needs: ['serve.py', gunicorn.includes('/') ? gunicorn : '/usr/local/bin/gunicorn', `${site}/tinytok/__init__.py`, MODEL, TOKEN],
  needsEnv: ['MODEL_PATH', 'API_TOKEN_FILE'], missingEnv: { output: CONFIG_ERROR, exit: 3 },
  service: true, logs: [...BOOT, stamp('[7] [INFO] tiny-gen-1 loaded from /models/tiny-gen-1.bin (teaching stub)')].map(text => ({ text, stream: 2 as const })),
  stopExit: 0, http: { port: 8080, responder: 'genapi' },
});
const DOCKER: TerminalDocker = { images: [SLIM], programs: [server('gunicorn', SITE), server('/opt/venv/bin/gunicorn', VENV_SITE)], tools: TOOLS };

const SERVE_PY = `"""genapi：以 WSGI 提供 tiny-gen-1 的文字生成。
tiny-gen-1 是教學用的決定性模擬模型，不是真實的 LLM 推論。"""
import json
import os

import tinytok

for name in ('MODEL_PATH', 'API_TOKEN_FILE'):
    if name not in os.environ:
        raise RuntimeError('config error: MODEL_PATH and API_TOKEN_FILE must both be set')
with open(os.environ['MODEL_PATH'], 'rb') as f:
    MODEL = f.read()
with open(os.environ['API_TOKEN_FILE']) as f:
    API_TOKEN = f.read().strip()
LOG_LEVEL = os.environ.get('LOG_LEVEL', 'info')


def generate(prompt):
    # 教學模擬：切好詞之後，一律回傳同一段固定的文字。
    tinytok.encode(prompt)
    return '海鷗書店本週推薦：三本關於海的書。'


def app(environ, start_response):
    path, method = environ['PATH_INFO'], environ['REQUEST_METHOD']
    if path == '/healthz':
        return reply(start_response, '200 OK', {'status': 'ok'})
    if path == '/readyz':
        return reply(start_response, '200 OK', {'status': 'ready', 'model': 'tiny-gen-1'})
    if path == '/v1/generate' and method == 'POST':
        if environ.get('HTTP_AUTHORIZATION') != f'Bearer {API_TOKEN}':
            return reply(start_response, '401 Unauthorized', {'error': 'unauthorized'})
        size = int(environ.get('CONTENT_LENGTH') or 0)
        prompt = json.loads(environ['wsgi.input'].read(size))['prompt']
        return reply(start_response, '200 OK', {'model': 'tiny-gen-1', 'text': generate(prompt)})
    return reply(start_response, '404 Not Found', {'error': 'not_found'})


def reply(start_response, status, body):
    data = json.dumps(body, ensure_ascii=False).encode()
    start_response(status, [('Content-Type', 'application/json'), ('Content-Length', str(len(data)))])
    return [data]
`;
const REQUIREMENTS = 'gunicorn==23.0.0\ntinytok==0.4.2\n';
/** A made-up file of `lines` lines (the stub's weights, Git's index, bytecode): only its size matters to the build context. */
const filler = (label: string, lines: number) => Array.from({ length: lines }, (_, i) => `# ${label} ${String(i + 1).padStart(4, '0')}`).join('\n') + '\n';

const APT_BUILD = 'RUN apt-get update && apt-get install -y --no-install-recommends build-essential curl && rm -rf /var/lib/apt/lists/*';
const HEALTH = 'HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD curl -fsS http://localhost:8080/readyz || exit 1';
const CMD = 'CMD ["gunicorn", "--bind", "0.0.0.0:8080", "serve:app"]';
const VENV_CMD = 'CMD ["/opt/venv/bin/gunicorn", "--bind", "0.0.0.0:8080", "serve:app"]';
const TAIL = `ENV PYTHONUNBUFFERED=1 LOG_LEVEL=info\nEXPOSE 8080\n${HEALTH}\n`;
const SINGLE_HEAD = `FROM python:3.12-slim\nWORKDIR /app\n${APT_BUILD}\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\n`;
const SINGLE = `${SINGLE_HEAD}${TAIL}${CMD}\n`;
const NAIVE = `FROM python:3.12-slim\nWORKDIR /app\n${APT_BUILD}\nCOPY . .\nRUN pip install --no-cache-dir -r requirements.txt\n${TAIL}${CMD}\n`;
const NOGCC = `FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\n${CMD}\n`;
const BUILD_STAGE = 'FROM python:3.12-slim AS build\nWORKDIR /build\nRUN apt-get update && apt-get install -y --no-install-recommends build-essential && rm -rf /var/lib/apt/lists/*\nRUN python -m venv /opt/venv\nCOPY requirements.txt .\nRUN /opt/venv/bin/pip install --no-cache-dir -r requirements.txt\n';
const FINAL_HEAD = '\nFROM python:3.12-slim\nWORKDIR /app\nRUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*\nCOPY --from=build /opt/venv /opt/venv\nCOPY . .\n';
const FINAL_TAIL = `${TAIL}${VENV_CMD}\n`;
const MULTI = BUILD_STAGE + FINAL_HEAD + FINAL_TAIL;
const IGNORE = 'models/\n.env\n.git\n__pycache__\n';

const ROOT = '/home/lin/genapi';
const project = (dockerfiles: [string, string][], ignore: boolean): TerminalFile[] => [
  dir(ROOT), file(`${ROOT}/serve.py`, SERVE_PY), file(`${ROOT}/requirements.txt`, REQUIREMENTS),
  file(`${ROOT}/README.md`, '# genapi\n\n文字生成服務（模型 tiny-gen-1 是教學用的決定性模擬）。\n本機開發：MODEL_PATH 與 API_TOKEN_FILE 見 .env。\n'),
  ...dockerfiles.map(([name, text]) => file(`${ROOT}/${name}`, text)), ...ignore ? [file(`${ROOT}/.dockerignore`, IGNORE)] : [],
  file(`${ROOT}/.env`, 'MODEL_PATH=./models/tiny-gen-1.bin\nAPI_TOKEN_FILE=/home/lin/secrets/api_token\nALPHA_API_KEY=sk-test-0000000000000000\n', 'lin', 0o600),
  dir(`${ROOT}/models`), file(`${ROOT}/models/tiny-gen-1.bin`, filler('tiny-gen-1 weights (teaching stub)', 80)),
  dir(`${ROOT}/.git`), file(`${ROOT}/.git/HEAD`, 'ref: refs/heads/main\n'), file(`${ROOT}/.git/index`, filler('index', 60)),
  dir(`${ROOT}/__pycache__`), file(`${ROOT}/__pycache__/serve.cpython-312.pyc`, filler('bytecode', 30)),
  dir('/home/lin/secrets', 'lin', 0o700), file('/home/lin/secrets/api_token', 'FAKE_KEY_FOR_LESSON_genapi_0000\n', 'lin', 0o600),
];
const gull = (id: string, title: string, dockerfiles: [string, string][], ignore: boolean): TerminalMachine => ({
  id, title, user: 'lin', host: 'gull-01', cwd: ROOT, profile: 'runtime', now: '2026-12-09 10:00:00', boot: '2026-12-09 06:00:00',
  files: [dir('/home', 'root'), dir('/home/lin', 'lin', 0o750), ...project(dockerfiles, ignore)],
  accounts: { groups: [{ name: 'sudo', members: ['lin'] }, { name: 'docker', gid: 988, members: ['lin'] }] },
  responders: [{
    id: 'genapi', server: 'gunicorn', routes: [
      { path: '/healthz', body: '{"status": "ok"}', type: 'application/json' },
      { path: '/readyz', body: '{"status": "ready", "model": "tiny-gen-1"}', type: 'application/json' },
      { path: '/v1/generate', methods: ['POST'], body: '{"model": "tiny-gen-1", "text": "海鷗書店本週推薦：三本關於海的書。"}', type: 'application/json' },
    ],
  }],
  docker: DOCKER,
});

const MAIN = gull('ops04-gull', 'gull-01（~/genapi：單階段與多階段的 Dockerfile，還沒有 .dockerignore）',
  [['Dockerfile', SINGLE], ['Dockerfile.naive', NAIVE], ['Dockerfile.nogcc', NOGCC], ['Dockerfile.multi', MULTI]], false);
const ORDER = gull('ops04-order', 'gull-01（~/genapi 的 Dockerfile 先複製全部檔案才安裝套件）', [['Dockerfile', NAIVE]], false);
const SLIMMING = gull('ops04-slimming', 'gull-01（~/genapi：單階段的 Dockerfile 與 .dockerignore）', [['Dockerfile', SINGLE]], true);
const LAUNCH = gull('ops04-launch', 'gull-01（~/genapi：多階段的 Dockerfile.multi 與 .dockerignore）', [['Dockerfile', SINGLE], ['Dockerfile.multi', MULTI]], true);

const heredoc = (path: string, text: string, append = false) => `cat ${append ? '>>' : '>'} ${path} <<'EOF'\n${text}EOF`;
const RUN_FLAGS = '-e MODEL_PATH=/models/tiny-gen-1.bin -e API_TOKEN_FILE=/run/secrets/api_token -v /home/lin/genapi/models:/models:ro -v /home/lin/secrets/api_token:/run/secrets/api_token:ro';
const RUN = `docker run -d --name genapi -p 8080:8080 ${RUN_FLAGS} genapi:2.0`;
const VENV_ARGV = ['/opt/venv/bin/gunicorn', '--bind', '0.0.0.0:8080', 'serve:app'];

export const OPS04: LessonContent = {
  lessonId: 'OPS04',
  motivation: 'OPS02 的 genapi 在林同學（使用者 lin）的筆電上跑得很好：Python 3.12、gunicorn、一個要用 gcc 編譯 C 擴充的分詞套件 tinytok、放在 models/ 的模型檔 tiny-gen-1，還有一個讓呼叫端驗證身分的權杖檔。要把它放上伺服器時，問題一個接一個：伺服器的 Python 是 3.11、沒有 gcc 所以 tinytok 裝不起來、模型檔的路徑不一樣、有人為了方便把權杖寫進設定檔一起上傳。容器把「執行環境」打包成映像（Image）：Python、套件與程式碼都固定在映像裡，同一個映像在本機、測試機與正式環境啟動時內容一模一樣，只有從外面給的設定、機密與模型檔不同。這一課在模擬的 Docker 主機 gull-01 上替 genapi 寫 Dockerfile，用層快取讓改程式碼時不必重裝套件，用多階段建置把 gcc 留在建置階段、讓映像從 295MB 縮到 144MB，用環境變數與唯讀掛載提供設定、權杖與模型檔，最後以埠對應與健康檢查啟動服務並用 curl 驗證。',
  sections: [
    {
      id: 'ops04-s-why', title: '為什麼 AI 服務需要容器',
      blocks: [
        { type: 'p', text: '「在我的電腦上可以跑」在 AI 服務特別常見，因為它依賴的東西比一般網站多：特定版本的 Python 與套件、需要編譯器或系統函式庫的原生擴充（分詞器、數值運算）、體積很大的模型檔、呼叫端或模型供應商的金鑰，以及像 MODEL_PATH、LOG_LEVEL 這類每個環境不同的設定。只要其中一項在伺服器上不一樣，服務就可能起不來，或更糟：起得來，但行為不同。' },
        { type: 'p', text: '映像（Image）是一份唯讀的檔案系統範本加上啟動設定：作業系統的基本檔案、Python 執行環境、安裝好的套件、程式碼，以及「啟動時執行什麼」。容器（Container）是由映像啟動的一個執行個體，有自己的行程、網路與一層可寫的檔案系統；同一個映像可以同時啟動很多個容器。從程式到服務的流程是：寫 Dockerfile → `docker build` 建出映像 → `docker run` 從映像啟動容器。' },
        { type: 'table', head: ['東西', '放在哪裡', '原因'], rows: [
          ['程式碼（serve.py）、相依套件、Python 執行環境', '映像', '每個環境都要一模一樣；改了就建新的映像、給新的標籤'],
          ['不機密的設定：LOG_LEVEL、MODEL_PATH', 'Dockerfile 的 `ENV` 給預設值，`docker run -e` 依環境覆蓋', '同一個映像在本機用 debug、正式環境用 warning'],
          ['機密：呼叫端的權杖、供應商的金鑰', '執行時以唯讀掛載的檔案提供（`-v 來源:/run/secrets/…:ro`）', '寫進映像或 ENV，任何拿到映像或能執行 `docker inspect` 的人都看得到'],
          ['模型檔（tiny-gen-1.bin）', '執行時唯讀掛載（`-v ~/genapi/models:/models:ro`）', '模型常有數百 MB 到數 GB，更新頻率也和程式不同；放在外面，換模型不必重建映像'],
          ['日誌', '寫到標準輸出與標準錯誤', '`docker logs` 與日誌收集工具直接讀得到（DKR14 的十二要素原則）'],
        ] },
        { type: 'p', text: 'gull-01 是這一課的 Docker 主機（Docker CE 27，使用者 lin 在 docker 群組），`~/genapi` 是 OPS02 的服務：`serve.py` 是 WSGI 應用，以 gunicorn 執行，提供 `/healthz`（行程活著）、`/readyz`（模型已載入）與 `POST /v1/generate`。模型 tiny-gen-1 是教學用的決定性模擬，不是真實的 LLM 推論：不論提示是什麼都回傳同一段文字。tinytok 與它的版本都是課程虛構的套件。模擬環境不會真的執行 Python、pip 或 gcc：pip 印出的內容、服務的日誌與回應是課程宣告的資料（pip 的訊息經過簡化），但建置的步驟、快取、映像大小、掛載與檢查都由模擬的 Docker 實際計算。' },
      ],
    },
    {
      id: 'ops04-s-dockerfile', title: '第一個 Dockerfile：先裝套件，再複製程式碼',
      blocks: [
        { type: 'p', text: '`~/genapi/Dockerfile` 從官方的 `python:3.12-slim` 開始：寫出 Python 的版本與 slim 變體，不用會移動的 latest（DKR05）。`WORKDIR /app` 設定工作目錄；接著用一個 RUN 安裝 build-essential（gcc、make 等編譯工具，tinytok 需要）與 curl（健康檢查用），並在同一個 RUN 刪掉 apt 的套件清單；然後先只複製 `requirements.txt`、用 `pip install --no-cache-dir -r requirements.txt` 安裝套件，最後才 `COPY . .` 複製程式碼。ENV 給不機密的預設值，EXPOSE 記下服務的埠，HEALTHCHECK 第五節再談，CMD 用 exec 形式讓 gunicorn 成為 PID 1。' },
        { type: 'example', id: 'ops04-build' },
        { type: 'p', text: 'BuildKit 的步驟編號 `[1/6]` 到 `[6/6]` 是會產生檔案系統層（layer）的指令：FROM、WORKDIR、RUN 與 COPY；ENV、EXPOSE、HEALTHCHECK、CMD 只改映像的設定。建好的 genapi:1.0 是 295MB，是基底 125MB 的兩倍多，`docker history` 顯示最大的一層是安裝編譯工具的 RUN（166MB），pip 安裝的套件只有 5MB。第三節會把這 166MB 拿掉。' },
        { type: 'p', text: '層快取（build cache）讓第二次建置快很多：每一步有一個快取鍵，由上一步的鍵加上這一步的內容決定（COPY 還包括被複製檔案的內容）。鍵和上次相同就直接沿用結果、印出 CACHED；某一步變了，它和它之後的每一步都要重新執行。所以 Dockerfile 的順序要「越少變動的越上面」：基底、系統套件、Python 套件，最後才是天天在改的程式碼。' },
        { type: 'example', id: 'ops04-cache' },
        { type: 'p', text: '讀過濾後的輸出時，步驟的下一行是 CACHED 就是沿用快取；沒有 CACHED（或出現 `DONE 9.8s` 這種執行時間）就是重新執行了。改了 serve.py：`COPY requirements.txt .` 的檔案沒變，pip install 仍然 CACHED，只有 `COPY . .` 重新執行，幾秒內就建好。改了 requirements.txt：從 `[4/6]` 開始失效，pip install 重新執行（模擬的 pip 要 9.8 秒，真實的 tinytok 還要編譯）。最後用 Dockerfile.naive 建置，它先 `COPY . .` 再 pip install：同樣只改了 serve.py，pip install 也跟著重跑，因為它上面那一步的快取鍵包含了 serve.py 的內容。' },
        { type: 'callout', tone: 'warning', title: '先 COPY . . 再 pip install，每次改程式都要重裝套件', text: '`COPY . .` 寫在 `RUN pip install` 前面時，專案裡任何一個檔案改了（程式碼、README，甚至模型檔），pip install 的快取就失效。AI 服務的套件常有編譯步驟或很大的 wheel，每次建置都多等好幾分鐘，CI 的時間與流量也跟著增加。固定的寫法是：`COPY requirements.txt .`、`RUN pip install …`，然後才 `COPY . .`。' },
      ],
    },
    {
      id: 'ops04-s-multistage', title: '多階段建置：編譯工具只留在建置階段',
      blocks: [
        { type: 'p', text: 'slim 映像拿掉了編譯器。tinytok 在 PyPI 上只有原始碼（課程的設定），安裝時要用 gcc 編譯 C 擴充，所以在沒有 build-essential 的 slim 上，pip install 會失敗：' },
        { type: 'example', id: 'ops04-gcc' },
        { type: 'p', text: '在同一個映像裡裝 build-essential 雖然能建置成功，但 gcc、g++ 與標頭檔從此永遠跟著映像：每台主機都要多下載 166MB，容器裡也多了一套攻擊者可以利用的編譯工具，而服務執行時根本用不到它們。多階段建置（multi-stage build）把 Dockerfile 分成好幾個以 FROM 開始的階段：第一個階段 `FROM python:3.12-slim AS build` 裝編譯工具、建立虛擬環境 `/opt/venv` 並把套件裝進去；第二個階段從乾淨的 `python:3.12-slim` 開始，只用 `COPY --from=build /opt/venv /opt/venv` 把裝好的虛擬環境複製過來。最後的映像只包含最後一個階段的層，建置階段的 gcc 不會出現在裡面。' },
        { type: 'example', id: 'ops04-multi' },
        { type: 'p', text: 'BuildKit 的輸出把兩個階段分開編號：`[build 1/6]` 到 `[build 6/6]` 與 `[stage-1 1/5]` 到 `[stage-1 5/5]`（沒有命名的最後階段叫 stage-1）。`docker images` 顯示單階段的 1.0 是 295MB，多階段的 2.0 只有 144MB；`docker history` 裡看不到 166MB 的編譯工具層，取而代之的是 17.5MB 的 `COPY --from=build`（虛擬環境，其中 pip 本身約 12MB）。在 2.0 裡 `ls /usr/bin/gcc` 找不到檔案，`/opt/venv/bin` 裡有 gunicorn。' },
        { type: 'list', items: [
          '用虛擬環境的理由：套件全部裝在 /opt/venv 一個資料夾裡，一行 `COPY --from` 就能整包帶走；CMD 直接寫 `/opt/venv/bin/gunicorn`（或在最後階段加 `ENV PATH=/opt/venv/bin:$PATH`）。',
          '兩個階段要用同一個基底（同一版 Python、同一版 Debian）：虛擬環境與編譯好的 `.so` 綁定 Python 的版本與 C 函式庫，從 python:3.12 編譯、搬到 3.11 或 Alpine 的 musl 上就無法載入。',
          '`requirements.txt` 仍然先於程式碼複製：建置階段根本不需要 serve.py，所以改程式碼只會讓最後階段的 `COPY . .` 重跑，整個建置階段都是 CACHED。',
          '最後階段只裝執行時需要的東西：這裡是健康檢查用的 curl（1.6MB）。需要除錯建置階段時，可以用 `docker build --target build` 只建到那個階段（DKR10）。',
        ] },
        { type: 'callout', tone: 'tip', title: '比較大小時看 docker images，不是建置內容', text: '建置內容（`transferring context`）只是送給建置器的檔案，映像大小則是所有層加起來。縮小映像依序看三件事：基底選 slim、同一個 RUN 裡清掉 apt 清單並用 `--no-cache-dir`、把只有建置時需要的工具留在建置階段。用 `docker history` 找出最大的層，通常就知道該從哪裡下手。' },
      ],
    },
    {
      id: 'ops04-s-config', title: '設定、機密與模型檔：不要寫進映像',
      blocks: [
        { type: 'p', text: '目前的 Dockerfile 用 `COPY . .` 複製整個資料夾。專案裡除了程式碼，還有本機開發用的 `.env`（裡面有供應商 alpha 的測試金鑰）、Git 的資料夾、Python 的位元組碼，以及 models/ 裡的模型檔。沒有 `.dockerignore` 時，它們全都會進入映像：任何能 `docker pull` 這個映像的人都讀得到 .env；模型檔讓映像變大，而且每換一次模型就得重建、重新推送整個映像。' },
        { type: 'example', id: 'ops04-ignore' },
        { type: 'p', text: '加上 `.dockerignore`（`models/`、`.env`、`.git`、`__pycache__`）之後，建置內容從 8.463kB 降到 3.735kB，`/app` 只剩程式需要的檔案。它也影響快取：被排除的檔案不參與 `COPY . .` 的快取鍵，更新本機的模型檔不會再讓 `COPY . .` 失效。模型與權杖改在執行時提供，方法依資料的性質而不同：' },
        { type: 'table', head: ['方法', '適合', '要注意'], rows: [
          ['Dockerfile 的 `ENV LOG_LEVEL=info`', '不機密的預設值', '寫在映像的設定裡，`docker image inspect` 與 `docker history` 都看得到'],
          ['`docker run -e LOG_LEVEL=debug`', '每個環境不同、但不機密的設定', '存在容器的設定裡，能執行 `docker inspect` 的人都看得到'],
          ['`-v ~/secrets/api_token:/run/secrets/api_token:ro`', '機密：權杖、金鑰、憑證', '程式從檔案讀取（serve.py 讀 API_TOKEN_FILE 指向的檔案）；主機上的檔案權限要收緊（600），容器以非 root 執行時要讓那個 UID 讀得到（DKR07）'],
          ['`-v ~/genapi/models:/models:ro`', '模型檔與其他大型唯讀資料', '容器內的路徑要和 MODEL_PATH 一致；`:ro` 讓容器無法改寫或刪除模型'],
          ['`COPY` 進映像', '程式碼與相依套件', '不要用在機密與模型：之後的 `RUN rm` 刪不掉已經存在下層的檔案（DKR05）'],
        ] },
        { type: 'callout', tone: 'warning', title: '環境變數不是保險箱', text: '`docker run -e API_TOKEN=…` 很方便，但權杖會出現在 `docker inspect` 的 Config.Env、容器裡每個行程的環境（`/proc/<pid>/environ`），也常被除錯日誌或錯誤回報整包印出；寫在 Dockerfile 的 ENV 或 ARG 更糟，會永久留在映像的設定與 history 裡。機密用唯讀掛載的檔案提供，程式只透過環境變數知道「檔案在哪裡」（API_TOKEN_FILE）。正式的編排平台（Docker Compose 與 Kubernetes 的 secrets）也是把機密掛成檔案。' },
      ],
    },
    {
      id: 'ops04-s-run', title: '在本機啟動：-p、-e、-v 與健康檢查',
      blocks: [
        { type: 'p', text: '`docker run` 的旗標把映像需要的外部條件一一接上：`-d` 在背景執行、`--name genapi` 命名，`-p 8080:8080` 把主機的 8080 轉到容器的 8080（EXPOSE 只是文件，不會公開任何埠），兩個 `-e` 告訴程式模型檔與權杖檔在容器裡的路徑，兩個 `-v 主機路徑:容器路徑:ro` 以唯讀的 bind mount 把它們放到那些路徑。少了任何一項，服務就起不來或連不到。' },
        { type: 'p', text: 'Dockerfile 的 `HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD curl -fsS http://localhost:8080/readyz || exit 1` 讓 Docker 定期在容器裡執行 curl：`-f` 讓 4xx、5xx 也算失敗，結束碼 0 是健康，連續 3 次（預設的 retries）失敗就是 unhealthy。它檢查的是 OPS02 的 `/readyz`（模型已載入、可以接請求），不是只表示行程還活著的 `/healthz`；start period 給模型載入的時間，這段時間內的失敗不算數。slim 沒有 curl，所以最後階段特地裝了它（也可以改用 Python 寫的小檢查程式）。不改映像時，`docker run` 的 `--health-cmd`、`--health-interval` 等旗標可以覆蓋 HEALTHCHECK，`--no-healthcheck` 則關掉它（DKR14）。' },
        { type: 'example', id: 'ops04-run' },
        { type: 'p', text: '第一次啟動沒有任何 `-e`：gunicorn 的 worker 在匯入 serve.py 時就因為缺少設定而失敗，容器以結束碼 3 停止，`docker logs` 印出 `config error`。設定好之後容器在 Up，狀態先是 `(health: starting)`，第一次檢查（start period 內每 5 秒一次）通過後變成 `(healthy)`。`/healthz` 與 `/readyz` 都回 200；`POST /v1/generate` 帶上 `Authorization: Bearer` 權杖（用 `$(cat …)` 從檔案讀，不必把權杖打在指令裡），得到 tiny-gen-1 的固定回應。在容器裡寫入 /models 得到 Read-only file system，`docker inspect` 的 Mounts 顯示兩個 RW 為 false 的 bind mount。' },
        { type: 'callout', tone: 'note', title: '模擬環境的簡化', text: '這裡的服務行為是課程宣告的資料：/v1/generate 的回應固定（模擬環境不會檢查權杖，也不會真的執行 tiny-gen-1），模型檔或權杖檔不存在時，日誌是模擬環境自己的說明（真實的 gunicorn 會印出 FileNotFoundError 的 traceback 並以 3 結束）。從主機連線時，模擬環境也不會模擬模型載入的那幾秒，所以啟動後立刻 curl 就有回應；真實的服務在 /readyz 回 200 之前，可能拒絕連線或回 503。' },
      ],
    },
    {
      id: 'ops04-s-parity', title: '同一個映像，從本機到正式環境',
      blocks: [
        { type: 'p', text: '容器讓「本機能跑」接近「正式環境也能跑」的關鍵是：部署的不是程式碼，而是同一個映像。CI 建出 genapi:2.0 之後，本機測試、測試機與正式環境都啟動這個映像（同一個映像 ID，推送到 Registry 之後是同一個 digest）；各環境只用 `-e` 與 `-v` 給不同的設定、權杖與模型。下面在 gull-01 上啟動兩個容器：一個是本機除錯用的 genapi（LOG_LEVEL=debug、主機埠 8080），一個模擬正式環境的 genapi-prod（LOG_LEVEL=warning、主機埠 8081）。' },
        { type: 'example', id: 'ops04-parity' },
        { type: 'p', text: '`docker inspect -f \'{{.Name}} {{.Image}}\'` 顯示兩個容器的映像是同一個 sha256：裡面的 Python 3.12.7、gunicorn 23.0.0、tinytok 0.4.2 與 serve.py 完全相同。差別只在容器的設定：`docker exec … env` 看到不同的 LOG_LEVEL。正式環境的權杖與模型會換成正式環境自己的檔案，但掛載到相同的容器路徑，程式不必知道它在哪一台主機上。' },
        { type: 'list', items: [
          '用不會重複使用的標籤（2.0、2.0.1 或 Git 的 commit）標記每次建置，部署時寫明標籤；需要逐位元組相同時用 digest（DKR11）。',
          'Dockerfile 的 FROM 寫出版本（python:3.12-slim）。同一個標籤仍會隨修補版本更新，要完全重現就固定 digest，並由 CI 定期更新。',
          'requirements.txt 釘選每個套件的版本（`==`），否則今天和下個月建出來的映像會裝到不同的版本。',
          '設定的「名稱」寫進程式與文件（MODEL_PATH、API_TOKEN_FILE、LOG_LEVEL），值由各環境提供；程式缺少必要的設定時要立刻失敗並說清楚，而不是用錯的預設值繼續跑。',
        ] },
        { type: 'callout', tone: 'warning', title: '容器不會讓所有東西都一樣', text: '容器共用主機的 Linux 核心：核心版本、CPU 架構（amd64 的映像不能直接在 arm64 上跑，要建多架構映像）、GPU 驅動程式（使用 GPU 的模型服務還需要主機上的驅動程式，以及讓容器使用 GPU 的執行環境元件）、主機的記憶體與 CPU 上限都在映像之外。另外，掛載進來的模型檔與設定也是環境的一部分：映像相同、模型檔不同，回應就不同，所以模型檔同樣要有版本（例如 tiny-gen-1 的檔名或 checksum），和映像標籤一起記錄在部署紀錄裡。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  terminal: {
    machines: [MAIN, ORDER, SLIMMING, LAUNCH],
    examples: [
      {
        id: "ops04-build", title: "建置單階段的 genapi:1.0", machine: "ops04-gull",
        description: "讀 Dockerfile，建置 genapi:1.0（只列出 BuildKit 的步驟），比較映像與基底的大小，並用 docker history 找出最大的層。",
        steps: [
          { command: "cat Dockerfile", output: "FROM python:3.12-slim\nWORKDIR /app\nRUN apt-get update && apt-get install -y --no-install-recommends build-essential curl && rm -rf /var/lib/apt/lists/*\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nENV PYTHONUNBUFFERED=1 LOG_LEVEL=info\nEXPOSE 8080\nHEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD curl -fsS http://localhost:8080/readyz || exit 1\nCMD [\"gunicorn\", \"--bind\", \"0.0.0.0:8080\", \"serve:app\"]" },
          { command: "docker build -t genapi:1.0 . 2>&1 | grep -E '^#[0-9]+ \\[[0-9]'", output: "#4 [1/6] FROM docker.io/library/python:3.12-slim@sha256:4d149e714356bd8635b7a0269e2e6179b38d77ae054fdd2915a537de312deac5\n#6 [2/6] WORKDIR /app\n#7 [3/6] RUN apt-get update && apt-get install -y --no-install-recommends build-essential curl && rm -rf /var/lib/apt/lists/*\n#8 [4/6] COPY requirements.txt .\n#9 [5/6] RUN pip install --no-cache-dir -r requirements.txt\n#10 [6/6] COPY . ." },
          { command: "docker images", output: "REPOSITORY   TAG         IMAGE ID       CREATED                  SIZE\ngenapi       1.0         fe1a34e10cd0   Less than a second ago   295MB\npython       3.12-slim   2f6dcae1cf7e   3 weeks ago              125MB" },
          { command: "docker history --format '{{.Size}}\\t{{.CreatedBy}}' genapi:1.0 | head -n 9", output: "0B\tCMD [\"gunicorn\" \"--bind\" \"0.0.0.0:8080\" \"ser…\n0B\tHEALTHCHECK &{[\"CMD-SHELL\" \"curl -fsS http:/…\n0B\tEXPOSE map[8080/tcp:{}]\n0B\tENV PYTHONUNBUFFERED=1 LOG_LEVEL=info\n8.43kB\tCOPY . . # buildkit\n5.05MB\tRUN /bin/sh -c pip install --no-cache-dir -r…\n32B\tCOPY requirements.txt . # buildkit\n166MB\tRUN /bin/sh -c apt-get update && apt-get ins…\n0B\tWORKDIR /app" },
        ],
      },
      {
        id: "ops04-cache", title: "層快取：改程式碼與改套件清單", machine: "ops04-gull",
        description: "改了 serve.py，pip install 仍是 CACHED；改了 requirements.txt，pip install 重新執行；先 COPY . . 的 Dockerfile.naive 連改程式碼都要重裝。",
        steps: [
          { command: "docker build -q -t genapi:1.0 .", output: "sha256:fe1a34e10cd0e0980d8b592b875e655a98bab7dc282c9b8f1a6f000b27904910" },
          { command: "docker build -q -f Dockerfile.naive -t genapi:naive .", output: "sha256:34388683973b5dcd7ffaeccf4444cd65a497c101e74921a118bbc134885953b7" },
          { command: "echo '# 1.0.1：調整日誌格式' >> serve.py", output: "" },
          { command: "docker build -t genapi:1.0.1 . 2>&1 | grep -E '^#[0-9]+ (\\[[0-9]|CACHED|DONE [1-9])'", output: "#4 [1/6] FROM docker.io/library/python:3.12-slim@sha256:4d149e714356bd8635b7a0269e2e6179b38d77ae054fdd2915a537de312deac5\n#6 [2/6] WORKDIR /app\n#6 CACHED\n#7 [3/6] RUN apt-get update && apt-get install -y --no-install-recommends build-essential curl && rm -rf /var/lib/apt/lists/*\n#7 CACHED\n#8 [4/6] COPY requirements.txt .\n#8 CACHED\n#9 [5/6] RUN pip install --no-cache-dir -r requirements.txt\n#9 CACHED\n#10 [6/6] COPY . ." },
          { command: "echo '# 2026-12 重新確認版本' >> requirements.txt", output: "" },
          { command: "docker build -t genapi:1.0.2 . 2>&1 | grep -E '^#[0-9]+ (\\[[0-9]|CACHED|DONE [1-9])'", output: "#4 [1/6] FROM docker.io/library/python:3.12-slim@sha256:4d149e714356bd8635b7a0269e2e6179b38d77ae054fdd2915a537de312deac5\n#6 [2/6] WORKDIR /app\n#6 CACHED\n#7 [3/6] RUN apt-get update && apt-get install -y --no-install-recommends build-essential curl && rm -rf /var/lib/apt/lists/*\n#7 CACHED\n#8 [4/6] COPY requirements.txt .\n#9 [5/6] RUN pip install --no-cache-dir -r requirements.txt\n#9 DONE 9.8s\n#10 [6/6] COPY . ." },
          { command: "echo '# 1.0.3：修正錯字' >> serve.py", output: "" },
          { command: "docker build -f Dockerfile.naive -t genapi:naive . 2>&1 | grep -E '^#[0-9]+ (\\[[0-9]|CACHED|DONE [1-9])'", output: "#4 [1/5] FROM docker.io/library/python:3.12-slim@sha256:4d149e714356bd8635b7a0269e2e6179b38d77ae054fdd2915a537de312deac5\n#6 [2/5] WORKDIR /app\n#6 CACHED\n#7 [3/5] RUN apt-get update && apt-get install -y --no-install-recommends build-essential curl && rm -rf /var/lib/apt/lists/*\n#7 CACHED\n#8 [4/5] COPY . .\n#9 [5/5] RUN pip install --no-cache-dir -r requirements.txt\n#9 DONE 9.8s" },
        ],
      },
      {
        id: "ops04-gcc", title: "slim 沒有 gcc", machine: "ops04-gull",
        description: "Dockerfile.nogcc 沒有安裝 build-essential，tinytok 的 C 擴充編譯不起來，建置停在 pip install。",
        steps: [
          { command: "cat requirements.txt", output: "gunicorn==23.0.0\ntinytok==0.4.2" },
          { command: "cat Dockerfile.nogcc", output: "FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nCMD [\"gunicorn\", \"--bind\", \"0.0.0.0:8080\", \"serve:app\"]" },
          { command: "docker build -f Dockerfile.nogcc -t genapi:nogcc . 2>&1 | tail -n 20", output: "------\n > [4/5] RUN pip install --no-cache-dir -r requirements.txt:\n0.133 Collecting gunicorn==23.0.0 (from -r requirements.txt (line 1))\n0.167 Collecting tinytok==0.4.2 (from -r requirements.txt (line 2))\n0.200 Building wheels for collected packages: tinytok\n0.233   Building wheel for tinytok (pyproject.toml): started\n0.267   Building wheel for tinytok (pyproject.toml): finished with status 'error'\n0.300   error: command 'gcc' failed: No such file or directory\n0.333 ERROR: Failed building wheel for tinytok\n0.367 Failed to build tinytok\n------\nDockerfile.nogcc:4\n--------------------\n   2 |     WORKDIR /app\n   3 |     COPY requirements.txt .\n   4 | >>> RUN pip install --no-cache-dir -r requirements.txt\n   5 |     COPY . .\n   6 |     CMD [\"gunicorn\", \"--bind\", \"0.0.0.0:8080\", \"serve:app\"]\n--------------------\nERROR: failed to solve: process \"/bin/sh -c pip install --no-cache-dir -r requirements.txt\" did not complete successfully: exit code: 1" },
          { command: "docker images genapi", output: "REPOSITORY   TAG       IMAGE ID   CREATED   SIZE" },
        ],
      },
      {
        id: "ops04-multi", title: "多階段建置 genapi:2.0", machine: "ops04-gull",
        description: "建置階段安裝 build-essential、建立虛擬環境並安裝套件，最後階段只複製 /opt/venv；比較兩個映像的大小、history 與裡面有沒有 gcc。",
        steps: [
          { command: "cat Dockerfile.multi", output: "FROM python:3.12-slim AS build\nWORKDIR /build\nRUN apt-get update && apt-get install -y --no-install-recommends build-essential && rm -rf /var/lib/apt/lists/*\nRUN python -m venv /opt/venv\nCOPY requirements.txt .\nRUN /opt/venv/bin/pip install --no-cache-dir -r requirements.txt\n\nFROM python:3.12-slim\nWORKDIR /app\nRUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*\nCOPY --from=build /opt/venv /opt/venv\nCOPY . .\nENV PYTHONUNBUFFERED=1 LOG_LEVEL=info\nEXPOSE 8080\nHEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD curl -fsS http://localhost:8080/readyz || exit 1\nCMD [\"/opt/venv/bin/gunicorn\", \"--bind\", \"0.0.0.0:8080\", \"serve:app\"]" },
          { command: "docker build -q -t genapi:1.0 .", output: "sha256:fe1a34e10cd0e0980d8b592b875e655a98bab7dc282c9b8f1a6f000b27904910" },
          { command: "docker build -f Dockerfile.multi -t genapi:2.0 . 2>&1 | grep -E '^#[0-9]+ \\['", output: "#1 [internal] load build definition from Dockerfile.multi\n#2 [internal] load metadata for docker.io/library/python:3.12-slim\n#3 [internal] load .dockerignore\n#4 [build 1/6] FROM docker.io/library/python:3.12-slim@sha256:4d149e714356bd8635b7a0269e2e6179b38d77ae054fdd2915a537de312deac5\n#5 [stage-1 1/5] FROM docker.io/library/python:3.12-slim@sha256:4d149e714356bd8635b7a0269e2e6179b38d77ae054fdd2915a537de312deac5\n#6 [internal] load build context\n#7 [build 2/6] WORKDIR /build\n#8 [build 3/6] RUN apt-get update && apt-get install -y --no-install-recommends build-essential && rm -rf /var/lib/apt/lists/*\n#9 [build 4/6] RUN python -m venv /opt/venv\n#10 [build 5/6] COPY requirements.txt .\n#11 [build 6/6] RUN /opt/venv/bin/pip install --no-cache-dir -r requirements.txt\n#12 [stage-1 2/5] WORKDIR /app\n#13 [stage-1 3/5] RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*\n#14 [stage-1 4/5] COPY --from=build /opt/venv /opt/venv\n#15 [stage-1 5/5] COPY . ." },
          { command: "docker images genapi", output: "REPOSITORY   TAG       IMAGE ID       CREATED                  SIZE\ngenapi       1.0       fe1a34e10cd0   Less than a second ago   295MB\ngenapi       2.0       28c68bc54025   Less than a second ago   144MB" },
          { command: "docker history --format '{{.Size}}\\t{{.CreatedBy}}' genapi:2.0 | head -n 8", output: "0B\tCMD [\"/opt/venv/bin/gunicorn\" \"--bind\" \"0.0.…\n0B\tHEALTHCHECK &{[\"CMD-SHELL\" \"curl -fsS http:/…\n0B\tEXPOSE map[8080/tcp:{}]\n0B\tENV PYTHONUNBUFFERED=1 LOG_LEVEL=info\n8.46kB\tCOPY . . # buildkit\n17.5MB\tCOPY --from=build /opt/venv /opt/venv # buil…\n1.6MB\tRUN /bin/sh -c apt-get update && apt-get ins…\n0B\tWORKDIR /app" },
          { command: "docker run --rm genapi:1.0 ls /usr/bin/gcc", output: "/usr/bin/gcc" },
          { command: "docker run --rm genapi:2.0 ls /usr/bin/gcc", output: "ls: cannot access '/usr/bin/gcc': No such file or directory" },
          { command: "docker run --rm genapi:2.0 ls /opt/venv/bin", output: "gunicorn\npip\npython" },
        ],
      },
      {
        id: "ops04-ignore", title: ".dockerignore 擋住金鑰與模型檔", machine: "ops04-gull",
        description: "沒有 .dockerignore 時，.env 與 models/ 都進了映像；加上 .dockerignore 之後建置內容變小，映像裡也沒有它們。",
        steps: [
          { command: "docker build -f Dockerfile.multi -t genapi:2.0 . 2>&1 | grep 'transferring context'", output: "#3 transferring context: 2B done\n#6 transferring context: 8.463kB done" },
          { command: "docker run --rm genapi:2.0 ls -a /app", output: ".\n..\n.env\n.git\nDockerfile\nDockerfile.multi\nDockerfile.naive\nDockerfile.nogcc\nREADME.md\n__pycache__\nmodels\nrequirements.txt\nserve.py" },
          { command: "docker run --rm genapi:2.0 cat .env", output: "MODEL_PATH=./models/tiny-gen-1.bin\nAPI_TOKEN_FILE=/home/lin/secrets/api_token\nALPHA_API_KEY=sk-test-0000000000000000" },
          { command: "printf 'models/\\n.env\\n.git\\n__pycache__\\n' > .dockerignore", output: "" },
          { command: "docker build -f Dockerfile.multi -t genapi:2.0 . 2>&1 | grep 'transferring context'", output: "#3 transferring context: 30B done\n#6 transferring context: 3.735kB done" },
          { command: "docker run --rm genapi:2.0 ls -a /app", output: ".\n..\n.dockerignore\nDockerfile\nDockerfile.multi\nDockerfile.naive\nDockerfile.nogcc\nREADME.md\nrequirements.txt\nserve.py" },
          { command: "docker image inspect -f '{{json .Config.Env}}' genapi:2.0", output: "[\"PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\",\"LANG=C.UTF-8\",\"GPG_KEY=7169605F62C751356D054A26A821E680E5FA6305\",\"PYTHON_VERSION=3.12.7\",\"PYTHONUNBUFFERED=1\",\"LOG_LEVEL=info\"]" },
        ],
      },
      {
        id: "ops04-run", title: "以 -p、-e、-v 啟動並等待健康檢查", machine: "ops04-gull",
        description: "沒有設定時服務啟動失敗；以環境變數與唯讀掛載提供模型與權杖後，容器從 health: starting 變成 healthy，用 curl 呼叫三個端點。",
        steps: [
          { command: "printf 'models/\\n.env\\n.git\\n__pycache__\\n' > .dockerignore", output: "" },
          { command: "docker build -q -f Dockerfile.multi -t genapi:2.0 .", output: "sha256:44dc89dd36e62b903d92ee172b5bdd8ada2b22fdd9b899174577309dc14a2d5a" },
          { command: "docker run -d --name genapi -p 8080:8080 genapi:2.0", output: "a4567dc10355b65d4a78c149dd1a0a93608ee21b30d4ce1a269938c1d32c1c54" },
          { command: "docker ps -a --format '{{.Names}}\\t{{.Status}}'", output: "genapi\tExited (3) Less than a second ago" },
          { command: "docker logs genapi 2>&1 | tail -n 5", output: "RuntimeError: config error: MODEL_PATH and API_TOKEN_FILE must both be set\n[2026-12-09 10:00:00 +0000] [7] [INFO] Worker exiting (pid: 7)\n[2026-12-09 10:00:00 +0000] [1] [ERROR] Worker (pid:7) exited with code 3\n[2026-12-09 10:00:00 +0000] [1] [ERROR] Shutting down: Master\n[2026-12-09 10:00:00 +0000] [1] [ERROR] Reason: Worker failed to boot." },
          { command: "docker rm genapi", output: "genapi" },
          { command: RUN, output: "9f5fda83dafcda913deac5d7aa3341d0afa4fd79a5430104ed5d0c87e0f07b82" },
          { command: "docker ps --format '{{.Names}}\\t{{.Status}}'", output: "genapi\tUp Less than a second (health: starting)" },
          { command: "sleep 5", output: "" },
          { command: "docker ps --format '{{.Names}}\\t{{.Status}}'", output: "genapi\tUp 5 seconds (healthy)" },
          { command: "curl -s localhost:8080/healthz", output: "{\"status\": \"ok\"}" },
          { command: "curl -i localhost:8080/readyz", output: "HTTP/1.1 200 OK\nServer: gunicorn\nDate: Wed, 09 Dec 2026 10:00:05 GMT\nContent-Type: application/json\nContent-Length: 42\nConnection: keep-alive\n\n{\"status\": \"ready\", \"model\": \"tiny-gen-1\"}" },
          { command: "curl -s -X POST localhost:8080/v1/generate -H \"Authorization: Bearer $(cat ~/secrets/api_token)\" -H 'Content-Type: application/json' -d '{\"prompt\": \"推薦一本書\"}'", output: "{\"model\": \"tiny-gen-1\", \"text\": \"海鷗書店本週推薦：三本關於海的書。\"}" },
          { command: "docker logs genapi 2>&1 | tail -n 1", output: "[2026-12-09 10:00:00 +0000] [7] [INFO] tiny-gen-1 loaded from /models/tiny-gen-1.bin (teaching stub)" },
          { command: "docker exec genapi touch /models/new.bin", output: "touch: cannot touch '/models/new.bin': Read-only file system" },
          { command: "docker inspect -f '{{range .Mounts}}{{.Source}} -> {{.Destination}} RW={{.RW}}{{println}}{{end}}' genapi", output: "/home/lin/genapi/models -> /models RW=false\n/home/lin/secrets/api_token -> /run/secrets/api_token RW=false\n" },
        ],
      },
      {
        id: "ops04-parity", title: "同一個映像，兩種環境", machine: "ops04-gull",
        description: "從同一個 genapi:2.0 啟動除錯用與模擬正式環境的兩個容器，映像 ID 相同，只有環境變數與主機埠不同。",
        steps: [
          { command: "docker build -q -f Dockerfile.multi -t genapi:2.0 .", output: "sha256:28c68bc54025e337c73531a88c57f885757755073b4128c807a095632155f3d9" },
          { command: `docker run -d --name genapi -p 8080:8080 -e LOG_LEVEL=debug ${RUN_FLAGS} genapi:2.0`, output: "a4567dc10355b65d4a78c149dd1a0a93608ee21b30d4ce1a269938c1d32c1c54" },
          { command: `docker run -d --name genapi-prod -p 8081:8080 -e LOG_LEVEL=warning ${RUN_FLAGS} genapi:2.0`, output: "0c135a49381e0f545d570d083ee6c62e5f0cff0bc5577e6292a28e4341c1ccbb" },
          { command: "docker inspect -f '{{.Name}} {{.Image}}' genapi genapi-prod", output: "/genapi sha256:28c68bc54025e337c73531a88c57f885757755073b4128c807a095632155f3d9\n/genapi-prod sha256:28c68bc54025e337c73531a88c57f885757755073b4128c807a095632155f3d9" },
          { command: "docker exec genapi env | grep LOG_LEVEL", output: "LOG_LEVEL=debug" },
          { command: "docker exec genapi-prod env | grep LOG_LEVEL", output: "LOG_LEVEL=warning" },
          { command: "curl -s localhost:8081/readyz", output: "{\"status\": \"ready\", \"model\": \"tiny-gen-1\"}" },
        ],
      },
    ],
    exercises: [
      {
        id: 'ops04-order', title: '調整順序並加上 .dockerignore', machine: 'ops04-order',
        statement: '~/genapi 的 Dockerfile 先 `COPY . .` 才 `RUN pip install`，每次改 serve.py 都要重裝套件；專案也沒有 .dockerignore，models/ 與 .env 都被送進建置內容。請做兩件事：（1）改寫 `~/genapi/Dockerfile`，在 pip install 之前只複製 `requirements.txt`（`COPY requirements.txt .`），pip install 之後才 `COPY . .`，其餘指令不變；（2）新增 `~/genapi/.dockerignore`，排除 `models/`、`.env`、`.git` 與 `__pycache__`。最後建置成 `genapi:1.1`。模型檔與 .env 本機還要用，不能刪除或修改。終端機沒有編輯器：用 `cat > Dockerfile <<\'EOF\'` 一行一行輸入，最後一行輸入 `EOF`。',
        checks: [
          { kind: 'build', context: ROOT, change: 'serve.py', cached: ['RUN pip install'], rebuilt: ['COPY . .'] },
          { kind: 'build', context: ROOT, change: 'models/tiny-gen-1.bin', cached: ['RUN pip install', 'COPY . .'] },
          { kind: 'build', context: ROOT, change: '.env', cached: ['COPY . .'] },
          { kind: 'image', name: 'genapi:1.1', cmd: ['gunicorn', '--bind', '0.0.0.0:8080', 'serve:app'], port: 8080 },
          { kind: 'unchanged', path: `${ROOT}/models/tiny-gen-1.bin` },
          { kind: 'unchanged', path: `${ROOT}/.env` },
        ],
        solution: [heredoc('Dockerfile', SINGLE_HEAD), heredoc('Dockerfile', `${TAIL}${CMD}\n`, true), `printf '${IGNORE.replace(/\n/g, '\\n')}' > .dockerignore`, 'docker build -t genapi:1.1 .'],
        mistakes: [
          { commands: [`printf '${IGNORE.replace(/\n/g, '\\n')}' > .dockerignore`, 'docker build -t genapi:1.1 .'], why: '只加了 .dockerignore，Dockerfile 仍然先 COPY . . 再 pip install：改 serve.py 時 pip install 還是重新執行' },
          { commands: [heredoc('Dockerfile', SINGLE_HEAD), heredoc('Dockerfile', `${TAIL}${CMD}\n`, true), 'docker build -t genapi:1.1 .'], why: '順序改好了，但沒有 .dockerignore：模型檔與 .env 仍然在建置內容裡，換模型就讓 COPY . . 失效，.env 的金鑰也進了映像' },
          { commands: [heredoc('Dockerfile', SINGLE_HEAD), heredoc('Dockerfile', `${TAIL}${CMD}\n`, true), "printf '.env\\n.git\\n__pycache__\\n' > .dockerignore", 'docker build -t genapi:1.1 .'], why: '.dockerignore 漏了 models/：模型檔仍然被複製進映像，更新模型時 COPY . . 失效' },
          { commands: [heredoc('Dockerfile', SINGLE_HEAD), heredoc('Dockerfile', `${TAIL}${CMD}\n`, true), `printf '${IGNORE.replace(/\n/g, '\\n')}' > .dockerignore`], why: '檔案都改好了卻沒有重新建置，本機還沒有 genapi:1.1' },
        ],
        hints: [
          '正確的順序：FROM、WORKDIR、安裝系統套件的 RUN、`COPY requirements.txt .`、`RUN pip install --no-cache-dir -r requirements.txt`、`COPY . .`，然後是 ENV、EXPOSE、HEALTHCHECK、CMD。先 `cat Dockerfile` 抄下其餘的行。',
          '`.dockerignore` 和 Dockerfile 放在同一個資料夾，每行一個樣式：`printf \'models/\\n.env\\n.git\\n__pycache__\\n\' > .dockerignore`。',
          '寫完用 `cat Dockerfile` 檢查，再 `docker build -t genapi:1.1 .`；可以 `echo \'# x\' >> serve.py` 後再建置一次，看 pip install 是不是 CACHED。',
        ],
        explanation: '`COPY requirements.txt .` 在 pip install 前面時，pip install 的快取鍵只取決於 requirements.txt，改 serve.py 只讓最後的 `COPY . .` 重跑。.dockerignore 讓 models/、.env、.git 與 __pycache__ 不進入建置內容：映像裡沒有金鑰與模型檔，更新它們也不會讓 `COPY . .` 失效。只做其中一件都不夠：沒有調整順序，改程式碼仍要重裝；沒有 .dockerignore 或漏了 models/，更新模型就讓 COPY . . 重跑，.env 也會被打包；改好檔案而沒有建置，就沒有 genapi:1.1。',
      },
      {
        id: 'ops04-multistage', title: '用多階段建置縮小映像', machine: 'ops04-slimming',
        statement: '~/genapi 的單階段映像帶著 166MB 的編譯工具。新增 `~/genapi/Dockerfile.multi`，分成兩個階段：（1）建置階段 `FROM python:3.12-slim AS build`，工作目錄 `/build`，用一個 RUN 以 apt-get 安裝 build-essential（同一個 RUN 先 update、最後刪掉 /var/lib/apt/lists），`RUN python -m venv /opt/venv`，複製 requirements.txt，再 `RUN /opt/venv/bin/pip install --no-cache-dir -r requirements.txt`；（2）最後階段從 `python:3.12-slim` 開始，工作目錄 `/app`，用一個 RUN 安裝 curl（健康檢查要用，同樣在一個 RUN 裡 update 與清理），`COPY --from=build /opt/venv /opt/venv`，`COPY . .`，保留原本 Dockerfile 的 ENV、EXPOSE 與 HEALTHCHECK，CMD 改成 exec 形式的 `/opt/venv/bin/gunicorn --bind 0.0.0.0:8080 serve:app`。建置成 `genapi:2.0`，映像要小於 150MB。兩個階段可以分兩次輸入：`cat > Dockerfile.multi <<\'EOF\'` 寫建置階段，`cat >> Dockerfile.multi <<\'EOF\'` 接著寫最後階段。',
        checks: [
          { kind: 'image', name: 'genapi:2.0', cmd: VENV_ARGV, port: 8080, workdir: '/app', layers: 8, maxSize: 150_000_000 },
          { kind: 'image', name: 'genapi:2.0', env: 'LOG_LEVEL=info' },
        ],
        solution: [heredoc('Dockerfile.multi', BUILD_STAGE), heredoc('Dockerfile.multi', FINAL_HEAD, true), heredoc('Dockerfile.multi', FINAL_TAIL, true), 'docker build -f Dockerfile.multi -t genapi:2.0 .'],
        mistakes: [
          { commands: [heredoc('Dockerfile.multi', BUILD_STAGE), heredoc('Dockerfile.multi', FINAL_HEAD.replace('FROM python:3.12-slim', 'FROM build'), true), heredoc('Dockerfile.multi', FINAL_TAIL, true), 'docker build -f Dockerfile.multi -t genapi:2.0 .'], why: '最後階段寫成 `FROM build`：它繼承了建置階段的每一層，gcc 與 build-essential 又回到映像裡，大小超過 150MB' },
          { commands: [heredoc('Dockerfile.multi', BUILD_STAGE), heredoc('Dockerfile.multi', FINAL_HEAD.replace('COPY --from=build /opt/venv /opt/venv\n', ''), true), heredoc('Dockerfile.multi', FINAL_TAIL, true), 'docker build -f Dockerfile.multi -t genapi:2.0 .'], why: '少了 `COPY --from=build /opt/venv /opt/venv`：建置階段裝好的套件沒有帶到最後的映像，/opt/venv/bin/gunicorn 不存在（映像少了一層）' },
          { commands: [heredoc('Dockerfile.multi', BUILD_STAGE), heredoc('Dockerfile.multi', FINAL_HEAD.replace(/RUN apt-get update[^\n]*\n/, ''), true), heredoc('Dockerfile.multi', FINAL_TAIL, true), 'docker build -f Dockerfile.multi -t genapi:2.0 .'], why: '最後階段沒有安裝 curl：HEALTHCHECK 的 curl 在容器裡找不到，健康檢查永遠失敗（映像少了一層）' },
          { commands: ['docker build -t genapi:2.0 .'], why: '直接把單階段的 Dockerfile 建置成 2.0：編譯工具仍在映像裡（295MB），CMD 也不是虛擬環境裡的 gunicorn' },
        ],
        hints: [
          '先 `cat Dockerfile`：建置階段的 apt-get 那一行可以照抄（拿掉 curl），最後四行（ENV、EXPOSE、HEALTHCHECK、CMD）也可以照抄，只把 CMD 的程式改成 `/opt/venv/bin/gunicorn`。',
          '最後階段的 FROM 是 `python:3.12-slim`，不是 `build`；從建置階段只拿 `/opt/venv`：`COPY --from=build /opt/venv /opt/venv`。',
          '建置時要指定檔案：`docker build -f Dockerfile.multi -t genapi:2.0 .`，再用 `docker images genapi` 看大小。',
        ],
        explanation: '建置階段有 gcc，pip 才能編譯 tinytok，套件全部裝在 /opt/venv。最後階段從乾淨的 slim 開始，只複製 /opt/venv 與程式碼，再裝一個 1.6MB 的 curl 給健康檢查用，映像約 144MB，共 8 層（基底 4 層加上 WORKDIR、curl、COPY --from 與 COPY . .）。`FROM build` 會把建置階段的 gcc 一起繼承；少了 COPY --from，虛擬環境不在映像裡；少了 curl，健康檢查無法執行；單階段的 Dockerfile 則根本沒有拿掉編譯工具。',
      },
      {
        id: 'ops04-launch', title: '在本機啟動 genapi 並通過健康檢查', machine: 'ops04-launch',
        statement: '用 `~/genapi/Dockerfile.multi` 建置 `genapi:2.0`，然後在背景啟動名為 `genapi` 的容器：主機的 8080 對應容器的 8080；環境變數 `MODEL_PATH=/models/tiny-gen-1.bin` 與 `API_TOKEN_FILE=/run/secrets/api_token`；把主機的 `/home/lin/genapi/models` 唯讀掛載到容器的 `/models`，把 `/home/lin/secrets/api_token` 唯讀掛載到 `/run/secrets/api_token`（權杖不要放進環境變數）。等健康檢查通過（`docker ps` 顯示 healthy；start period 內每 5 秒檢查一次，可以 `sleep 5`），再用 `curl` 確認 `http://localhost:8080/readyz`。',
        checks: [
          { kind: 'container', name: 'genapi', state: 'running', image: 'genapi:2.0', port: '8080:8080', env: 'MODEL_PATH=/models/tiny-gen-1.bin', health: 'healthy' },
          { kind: 'container', name: 'genapi', env: 'API_TOKEN_FILE=/run/secrets/api_token' },
          { kind: 'http', url: 'http://localhost:8080/readyz', status: 200, body: '"status": "ready"' },
        ],
        solution: ['docker build -f Dockerfile.multi -t genapi:2.0 .', RUN, 'sleep 5', 'docker ps', 'curl -s localhost:8080/readyz'],
        mistakes: [
          { commands: ['docker build -f Dockerfile.multi -t genapi:2.0 .', RUN.replace('-e API_TOKEN_FILE=/run/secrets/api_token', '-e API_TOKEN=FAKE_KEY_FOR_LESSON_genapi_0000').replace(' -v /home/lin/secrets/api_token:/run/secrets/api_token:ro', ''), 'sleep 5'], why: '把權杖直接放進環境變數：serve.py 讀的是 API_TOKEN_FILE 指向的檔案，沒有這個變數就以 config error 結束（結束碼 3），而且權杖會出現在 docker inspect 裡' },
          { commands: ['docker build -f Dockerfile.multi -t genapi:2.0 .', RUN.replace(' -v /home/lin/genapi/models:/models:ro', ''), 'sleep 5'], why: '沒有掛載模型：容器裡沒有 /models/tiny-gen-1.bin，服務啟動就結束' },
          { commands: ['docker build -f Dockerfile.multi -t genapi:2.0 .', RUN.replace('/home/lin/genapi/models:/models:ro', '/home/lin/genapi/models:/app/models:ro'), 'sleep 5'], why: '模型掛載到 /app/models，但 MODEL_PATH 說在 /models：兩者不一致，程式找不到模型檔' },
          { commands: ['docker build -f Dockerfile.multi -t genapi:2.0 .', RUN.replace(' -p 8080:8080', ''), 'sleep 5', 'curl -s localhost:8080/readyz'], why: '少了 -p 8080:8080：容器健康，但主機的 8080 沒有轉到容器，curl 連不上' },
          { commands: ['docker build -f Dockerfile.multi -t genapi:2.0 .', RUN, 'curl -s localhost:8080/readyz'], why: '沒有等健康檢查：剛啟動的容器還在 health: starting，第一次檢查要 5 秒後才執行' },
        ],
        hints: [
          '旗標的形狀：`-e 名稱=值`、`-v 主機路徑:容器路徑:ro`、`-p 主機埠:容器埠`，映像名稱放在所有旗標之後。',
          '容器路徑要和環境變數一致：MODEL_PATH 是 /models/tiny-gen-1.bin，所以 models 資料夾掛到 /models。',
          '啟動失敗時先 `docker logs genapi` 讀原因，修好後 `docker rm genapi` 再重新 `docker run`。',
        ],
        explanation: '`-e` 告訴 serve.py 模型與權杖在容器裡的路徑，兩個 `:ro` 的 bind mount 把主機的檔案放到那些路徑，`-p 8080:8080` 讓主機連得到。HEALTHCHECK 在 start period 內每 5 秒用 curl 檢查 /readyz，第一次成功就變成 healthy。把權杖放進環境變數不但不安全，serve.py 也不認得；沒有掛載模型或掛到和 MODEL_PATH 不同的路徑，服務在啟動時就結束；沒有 -p，容器本身健康但主機連不到；不等 5 秒，健康狀態還是 starting。',
      },
    ],
  },
  quiz: [
    {
      id: 'ops04-q1', prompt: '一個 Dockerfile 依序是 `FROM python:3.12-slim`、`WORKDIR /app`、`COPY . .`、`RUN pip install --no-cache-dir -r requirements.txt`、`CMD [...]`。只修改了 serve.py 之後重新建置，會發生什麼事？',
      options: ['只有 COPY . . 重新執行，pip install 沿用快取', '兩步都重新執行：pip install 的上一層變了', '整個建置從 FROM 開始重做，連基底都重新下載', 'pip install 沿用快取，因為它的快取只看 requirements.txt 有沒有改'],
      answer: 1,
      explanation: '每一步的快取鍵包含上一步的鍵；COPY . . 複製的 serve.py 變了，它的鍵就變了，後面的 pip install 也跟著失效。FROM 與 WORKDIR 沒變，仍然 CACHED，不會整個重做；pip install 是否重跑不只看 requirements.txt，還要看它上面的層。要讓它沿用快取，得先只複製 requirements.txt 再安裝。',
    },
    {
      id: 'ops04-q2', prompt: '多階段建置的最後一個階段寫的是 `FROM build`（build 是第一個階段的名稱，裡面裝了 build-essential）。和 `FROM python:3.12-slim` 相比，結果有什麼不同？',
      options: ['沒有差別，Docker 只會保留 COPY --from 複製的檔案', '建置會失敗，最後階段不能從另一個階段開始', '建置階段的層全被繼承，gcc 又回到映像裡', '映像會更小，因為最後階段不必再從 Registry 下載基底'],
      answer: 2,
      explanation: 'FROM 一個階段，就是以那個階段的檔案系統為起點，build-essential 的 166MB 都在裡面。多階段建置縮小映像，是因為最後階段從乾淨的基底開始、只用 COPY --from 拿需要的東西；FROM 另一個階段是合法的寫法（DKR10 的 test 階段就是這樣），只是不適合當最後的映像；基底已在本機，大小也不會因此變小。',
    },
    {
      id: 'ops04-q3', prompt: 'genapi 需要呼叫端的權杖。下列哪一種做法最適合把權杖交給正式環境的容器？',
      options: ['唯讀掛載權杖檔，以 API_TOKEN_FILE 指出路徑', '在 Dockerfile 寫 `ENV API_TOKEN=…`，部署時就不會忘記設定', '用 `ARG API_TOKEN` 與 `--build-arg` 在建置時傳入，執行時就不會留下', '把權杖寫在專案的 .env，再用 `COPY . .` 一起複製進映像'],
      answer: 0,
      explanation: '掛載的檔案只在執行時存在，不在映像裡，`:ro` 也讓容器改不了它；環境變數只放路徑。ENV 會留在映像的設定裡；ARG 的值會被使用它的 RUN 記在 docker history；COPY 進映像的 .env，任何拿到映像的人都讀得到，之後再刪也刪不掉下層的內容。',
    },
    {
      id: 'ops04-q4', prompt: '執行 `docker run -d --name genapi -p 8080:8080 -e MODEL_PATH=/models/tiny-gen-1.bin -e API_TOKEN_FILE=/run/secrets/api_token -v /home/lin/genapi/models:/app/models:ro -v /home/lin/secrets/api_token:/run/secrets/api_token:ro genapi:2.0` 之後容器立刻結束。最可能的原因是什麼？',
      options: ['-p 的主機埠與容器埠必須不同，8080:8080 會讓 docker-proxy 衝突', '`:ro` 讓服務連讀取模型檔都不行，要改成讀寫掛載', '權杖檔不能掛載到 /run/secrets，那是 Docker 保留的路徑', '模型掛在 /app/models，MODEL_PATH 卻指向 /models'],
      answer: 3,
      explanation: '掛載的容器路徑必須和程式讀取的路徑一致：這裡模型在 /app/models/tiny-gen-1.bin，程式卻開 /models/tiny-gen-1.bin，第四個選項才是原因。主機埠與容器埠相同是最常見的寫法，不會衝突；`:ro` 只禁止寫入，讀取沒有問題；/run/secrets 只是放機密檔案的慣用位置（Compose 的 secrets 也掛在那裡），自己用 -v 掛載完全可以。',
    },
    {
      id: 'ops04-q5', prompt: 'Dockerfile 有 `HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD curl -fsS http://localhost:8080/readyz || exit 1`。為什麼檢查 /readyz 而不是 /healthz？',
      options: ['/healthz 只能從主機呼叫，容器裡用 localhost 連不到', '/readyz 代表模型已載入、能處理請求', 'curl 的 -f 選項只對 /readyz 這種路徑有效', '/readyz 不經過網路，所以檢查比較快也比較省資源'],
      answer: 1,
      explanation: 'OPS02 的 /healthz 只說明行程還在，/readyz 才表示模型已載入、可以處理推論；健康檢查要反映服務能不能用。兩個端點在容器裡都能用 localhost 呼叫，`-f` 對任何網址都有效（讓 4xx、5xx 算失敗），/readyz 一樣是一次 HTTP 請求。',
    },
    {
      id: 'ops04-q6', prompt: '同一個 genapi:2.0 映像在本機以 `-e LOG_LEVEL=debug` 啟動、在正式環境以 `-e LOG_LEVEL=warning` 啟動。下列哪一項仍然可能讓兩邊的行為不同？',
      options: ['容器裡的 Python 版本', 'tinytok 的版本', '掛載進來的模型檔內容', 'serve.py 的程式碼'],
      answer: 2,
      explanation: 'Python、套件與程式碼都在映像的層裡，同一個映像 ID 就保證它們相同。模型檔是執行時從主機掛載的，不屬於映像：兩邊掛了不同版本的模型，回應就可能不同，所以模型檔也要有版本並記錄在部署紀錄裡。主機的核心、CPU 架構與 GPU 驅動同樣在映像之外。',
    },
  ],
};
